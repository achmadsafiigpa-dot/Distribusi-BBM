import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FIREBASE_CONFIG } from "./firebase-config.js";

const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));

function showFatalError(err) {
  console.error(err);
  if ($("#conn")) $("#conn").textContent = "Error";
  const b = $("#banner");
  if (b) {
    b.hidden = false;
    b.textContent = "Terjadi kesalahan script: " + (err?.message || String(err));
  }
}

window.addEventListener("error", e => showFatalError(e.error || e.message));
window.addEventListener("unhandledrejection", e => showFatalError(e.reason));

let app, db;
try {
  app = initializeApp(FIREBASE_CONFIG);
  db = getFirestore(app);
} catch (err) {
  showFatalError(err);
}

const COL_REQ = "requests";
const COL_TRUCKS = "trucks";
const COL_APPROVALS = "master_approvals";
const COL_ASSISTANTS = "master_assistants";
const COL_KORLAP = "master_korlap";
const COL_UNITS = "master_units";
const COL_PADDOCKS = "master_paddocks";
const COL_DIST_LOGS = "distribution_logs";

/* ---------- Manajemen Sesi Login ---------- */
const SESSION_APPROVER_KEY = "bbm_active_approver";
const SESSION_KORLAP_KEY = "bbm_active_korlap";
const SESSION_DRIVER_KEY = "bbm_active_driver";
const SESSION_ASSISTANT_KEY = "bbm_active_assistant";
const SEEN_KORLAP_NOTIF_KEY = "bbm_seen_korlap_req_ids";
const SEEN_DRIVER_NOTIF_KEY = "bbm_seen_driver_req_ids";

function readSession(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || "null"); } catch { return null; }
}
function writeSession(key, val) {
  try {
    if (!val) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(val));
  } catch {}
}
function readSeenSet(key) {
  try { return new Set(JSON.parse(sessionStorage.getItem(key) || "[]")); } catch { return new Set(); }
}
function writeSeenSet(key, setVal) {
  try { sessionStorage.setItem(key, JSON.stringify([...setVal])); } catch {}
}

const getActiveApprover = () => readSession(SESSION_APPROVER_KEY);
const setActiveApprover = v => writeSession(SESSION_APPROVER_KEY, v);
const getActiveKorlap = () => readSession(SESSION_KORLAP_KEY);
const setActiveKorlap = v => writeSession(SESSION_KORLAP_KEY, v);
const getActiveDriver = () => readSession(SESSION_DRIVER_KEY);
const setActiveDriver = v => writeSession(SESSION_DRIVER_KEY, v);
const getActiveAssistant = () => readSession(SESSION_ASSISTANT_KEY);
const setActiveAssistant = v => writeSession(SESSION_ASSISTANT_KEY, v);

const DEFAULT_LOKASI = ["F1", "F2", "F3", "F4", "F5"];
const JENIS_UNIT = ["Heavy Equipment", "Light Vehicle", "Secondary/Tertiary Tank", "Lainnya"];
const SHIFTS = ["Pagi", "Siang", "Malam"];
const sIdx = s => { const i = SHIFTS.indexOf(s); return i < 0 ? 9 : i; };
const L = n => Number(n || 0).toLocaleString("id-ID") + " L";

function today() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function fmtDate(s) {
  if (!s) return "-";
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
function fmtShort(s) {
  if (!s) return "-";
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
function waNum(p) {
  let d = String(p || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  return d;
}

let toastT;
function toast(msg) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, 3200);
}

let requests = [], trucks = [], approvals = [], assistants = [], korlaps = [], unitCatalog = [], paddockCatalog = [], distLogs = [];
let isDbReady = false;
let initialSnapshotDone = false;
let prevReqIds = new Set();

const state = {
  date: tomorrow(),
  shift: "Semua",
  driverDate: today(),
  recapDate: "",
  recapStatus: "Semua",
  recapDivisi: "Semua",
  selectedReqIds: new Set(),
  approvalSelectedIds: new Set(),
  lastSubmittedBatchId: "",
  lastShareLink: "",
  lastShareText: "",
  lastShareWaUrl: "",
  lastShareTargetName: ""
};

function getLokasiList() {
  const fromPaddock = paddockCatalog.map(p => String(p.paddock || p.lokasi || "").trim()).filter(Boolean);
  return [...new Set([...DEFAULT_LOKASI, ...fromPaddock])].sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
}

function getBlocksByLokasi(lok) {
  const target = String(lok || "").trim().toLowerCase();
  const blocks = paddockCatalog
    .filter(p => !target || String(p.paddock || p.lokasi || "").trim().toLowerCase() === target)
    .map(p => String(p.block || "").trim())
    .filter(Boolean);
  return [...new Set(blocks)].sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
}

function reqSort(a, b) {
  return sIdx(a.shift) - sIdx(b.shift) ||
    String(a.jam || "").localeCompare(String(b.jam || "")) ||
    String(a.lokasi || "").localeCompare(String(b.lokasi || "")) ||
    String(a.block || "").localeCompare(String(b.block || ""), "id", { numeric: true });
}

function stopSort(a, b) {
  return sIdx(a.shift) - sIdx(b.shift) ||
    (Number(a.urutan) || 0) - (Number(b.urutan) || 0) ||
    String(a.jam || "").localeCompare(String(b.jam || ""));
}

function isRejectedByApprover(r) {
  return String(r?.approvalStatus || "").trim().toLowerCase() === "ditolak";
}

/* ---------- Parsing Hash & Kontrol Navigasi per Role ---------- */
function parseHashRoute() {
  const raw = (location.hash || "#form").replace(/^#/, "");
  const [pathPart, queryPart = ""] = raw.split("?");
  const tab = pathPart || "form";
  const params = new URLSearchParams(queryPart);
  const codesParam = (params.get("codes") || "").split(",").map(s => s.trim()).filter(Boolean);
  const batchParam = (params.get("batch") || "").trim();
  const divParam = (params.get("divisi") || "").trim();
  const dateParam = (params.get("date") || "").trim();
  const truckParam = (params.get("truck") || "").trim();
  return { tab, codesParam, batchParam, divParam, dateParam, truckParam };
}

const TABS = ["form", "rute", "analisa", "master", "armada", "approval", "driver"];
function showTab() {
  const { tab, dateParam } = parseHashRoute();
  if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    state.driverDate = dateParam;
  }

  const activeAp = getActiveApprover();
  const activeDr = getActiveDriver();
  const activeKl = getActiveKorlap();

  let active = TABS.includes(tab) ? tab : "form";

  if (activeAp || tab === "approval") {
    active = "approval";
    if (tab !== "approval") history.replaceState(null, "", "#approval");
  } else if (activeDr || tab === "driver") {
    active = "driver";
    const expectedHash = `#driver?date=${encodeURIComponent(state.driverDate)}${activeDr?.truckId ? `&truck=${encodeURIComponent(activeDr.truckId)}` : ""}`;
    if (!location.hash.startsWith("#driver")) {
      history.replaceState(null, "", expectedHash);
    }
  }

  const isLockedSingleView = (active === "approval") || (active === "driver");
  if ($("#mainTabs")) $("#mainTabs").hidden = isLockedSingleView;

  const btnLogoutStaff = $("#btnLogoutStaff");
  if (btnLogoutStaff) {
    btnLogoutStaff.hidden = !activeKl;
    btnLogoutStaff.textContent = activeKl ? `Keluar Korlap (${activeKl.nama})` : "Keluar Akun";
  }

  const subEl = $("#brandSub");
  if (subEl) {
    if (active === "approval") subEl.textContent = "Portal Persetujuan Permintaan BBM · Akses Khusus Approver Divisi";
    else if (active === "driver") subEl.textContent = `Halaman Perintah Harian Driver · Tanggal ${fmtDate(state.driverDate)}`;
    else if (activeKl) subEl.textContent = `Korlap Aktif: ${activeKl.nama} · Akses Rute, Master, Armada & Rekap`;
    else subEl.textContent = "Permintaan multi-unit per asisten/mandor · Approval divisi · Rute fuel truck & rekap distribusi";
  }

  TABS.forEach(t => {
    const el = $("#view-" + t);
    if (el) el.hidden = t !== active;
  });
  document.querySelectorAll("nav.tabs a").forEach(a => {
    if (a.dataset.tab === active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  if (active === "form") renderAssistantFormView();
  if (active === "approval") renderApprovalView();
  if (active === "driver") renderDriverView();
  if (active === "rute") renderKorlapProtectedTab("rute");
  if (active === "master") renderKorlapProtectedTab("master");
  if (active === "armada") renderKorlapProtectedTab("armada");
  if (active === "analisa") renderAnalysisView();
}
window.addEventListener("hashchange", showTab);

/* ---------- Sistem Notifikasi Korlap & Fuel Truck ---------- */
function getUnreadKorlapRequests() {
  const seen = readSeenSet(SEEN_KORLAP_NOTIF_KEY);
  return [...requests]
    .filter(r => r.status !== "Batal" && !seen.has(r.id))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}

function getUnreadDriverRequests(truckId, focusDate) {
  if (!truckId) return [];
  const seen = readSeenSet(SEEN_DRIVER_NOTIF_KEY);
  return [...requests]
    .filter(r =>
      r.truckId === truckId &&
      (!focusDate || r.tanggal === focusDate) &&
      r.status !== "Batal" &&
      !seen.has(r.id)
    )
    .sort(stopSort);
}

function renderKorlapNotificationBanner() {
  const el = $("#korlapNotifBanner");
  if (!el) return;
  const activeKl = getActiveKorlap();
  if (!activeKl) {
    el.innerHTML = "";
    return;
  }
  const unread = getUnreadKorlapRequests();
  if (!unread.length) {
    el.innerHTML = "";
    return;
  }
  const preview = unread.slice(0, 5).map(r =>
    `<li><b>${esc(r.unit)}</b> (${esc(L(r.liter))}) · ${esc(r.divisi)} / ${esc(r.asisten)} · ${esc(fmtShort(r.tanggal))} ${esc(r.shift)} ${esc(r.jam)} · <span class="loc">${esc(r.lokasi)}</span> ${esc(r.block)}</li>`
  ).join("");

  el.innerHTML = `
    <div class="card" style="margin-bottom:12px;padding:12px;border-left:4px solid var(--ok,#16a34a)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <b>Notifikasi Permintaan BBM Baru Masuk:</b> <span class="chip st-Approved">${unread.length} permintaan baru</span>
        </div>
        <button type="button" class="btn sm" id="btnAckKorlapNotif">Tandai Semua Sudah Dibaca</button>
      </div>
      <ul style="margin:8px 0 0;padding-left:18px;font-size:13px">${preview}</ul>
    </div>
  `;
}

function handleIncomingRealtimeNotifications(newDocs) {
  if (!initialSnapshotDone) {
    prevReqIds = new Set(newDocs.map(d => d.id));
    initialSnapshotDone = true;
    return;
  }

  const newlyAdded = newDocs.filter(d => !prevReqIds.has(d.id) && d.status !== "Batal");
  prevReqIds = new Set(newDocs.map(d => d.id));
  if (!newlyAdded.length) return;

  const activeKl = getActiveKorlap();
  if (activeKl) {
    toast(`🔔 ${newlyAdded.length} permintaan BBM baru masuk dari divisi/asisten`);
  }

  const activeDr = getActiveDriver();
  if (activeDr) {
    const forMyTruck = newlyAdded.filter(r => r.truckId === activeDr.truckId && r.tanggal === (state.driverDate || today()));
    if (forMyTruck.length) {
      toast(`🔔 Penambahan ${forMyTruck.length} request baru pada Fuel Truck ${activeDr.nomor}`);
    }
  }
}

/* ---------- Gerbang Login Korlap ---------- */
function korlapLoginCardHtml(contextTitle) {
  return `
    <div class="panel" style="max-width:440px;margin:20px auto">
      <h2>Login Korlap Distribusi BBM</h2>
      <p class="sub">Menu <b>${esc(contextTitle)}</b> hanya dapat diakses oleh akun Korlap Distribusi BBM.</p>
      <form class="korlapLoginForm" style="display:grid;gap:12px">
        <div class="field">
          <label>Username Korlap <span class="req">*</span></label>
          <input class="mono login-kl-user" placeholder="Masukkan username korlap" required>
        </div>
        <div class="field">
          <label>PIN / Password <span class="req">*</span></label>
          <input type="password" class="mono login-kl-pin" placeholder="Masukkan PIN" required>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="submit" class="btn primary">Login Korlap</button>
          <span class="note loginKlMsg" style="color:var(--bad)"></span>
        </div>
      </form>
    </div>
  `;
}

function renderKorlapProtectedTab(tabKey) {
  const titles = {
    rute: "Rute & Perintah Kerja",
    master: "Master & Approval",
    armada: "Database Fuel Truck"
  };
  const gate = \$(`#korlapGate-${tabKey}`);
  const ws = \$(`#korlapWorkspace-${tabKey}`);
  if (!gate || !ws) return;

  const activeKl = getActiveKorlap();
  if (!activeKl) {
    ws.hidden = true;
    gate.hidden = false;
    gate.innerHTML = korlapLoginCardHtml(titles[tabKey] || tabKey);
    return;
  }

  gate.hidden = true;
  ws.hidden = false;

  if (tabKey === "rute") renderRouteContent(activeKl);
  if (tabKey === "master") renderMasterTables();
  if (tabKey === "armada") renderTrucks();
}

/* ---------- Gerbang Login Asisten / Mandor ---------- */
function renderAssistantFormView() {
  const gate = \$("#assistantGate");
  const ws = \$("#assistantWorkspace");
  if (!gate || !ws) return;

  const activeAs = getActiveAssistant();
  if (!activeAs) {
    ws.hidden = true;
    gate.hidden = false;
    gate.innerHTML = `
      <div class="panel" style="max-width:460px;margin:20px auto">
        <h2>Login Asisten / Mandor Divisi</h2>
        <p class="sub">Masuk menggunakan akun Asisten atau Mandor divisi Anda untuk mengajukan Form Permintaan BBM.</p>
        <form id="assistantLoginForm" style="display:grid;gap:12px">
          <div class="field">
            <label for="login-as-user">Username Asisten / Mandor <span class="req">*</span></label>
            <input id="login-as-user" class="mono" placeholder="Masukkan username asisten/mandor" required>
          </div>
          <div class="field">
            <label for="login-as-pin">PIN / Password <span class="req">*</span></label>
            <input id="login-as-pin" type="password" class="mono" placeholder="Masukkan PIN" required>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <button type="submit" class="btn primary">Login Asisten / Mandor</button>
            <span class="note" id="loginAsMsg" style="color:var(--bad)"></span>
          </div>
        </form>
      </div>
    `;
    return;
  }

  gate.hidden = true;
  ws.hidden = false;

  if ($("#f-divisi")) $("#f-divisi").value = activeAs.divisi || "";
  if ($("#f-asisten")) $("#f-asisten").value = activeAs.nama || "";
  if (\$("#f-kontak") && !$("#f-kontak").value) $("#f-kontak").value = activeAs.kontak || "";
  if ($("#activeAsBadge")) $("#activeAsBadge").textContent = `${activeAs.nama} (${activeAs.role || "Asisten"} · ${activeAs.divisi})`;
  renderApprovalBanner();
}

/* ---------- Segmented Controls & Area / Paddock Block Options ---------- */
function seg(el, name, items, checked) {
  if (!el) return;
  el.innerHTML = items.map((v, i) =>
    `<input type="radio" name="${name}" id="${name}-${i}" value="${esc(v)}" ${v === checked ? "checked" : ""}><label for="${name}-${i}">${esc(v)}</label>`
  ).join("");
}
seg(\$("#seg-shift"), "shift", SHIFTS, "Pagi");
seg(\$("#seg-rshift"), "rshift", ["Semua", ...SHIFTS], "Semua");

function refreshLocationAndBlockSelects() {
  const lokList = getLokasiList();
  if (\$("#t-area")) {
    const prevArea = \$("#t-area").value;
    \$("#t-area").innerHTML = `<option value="">Semua Area</option>` + lokList.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join("");
    if (lokList.includes(prevArea)) \$("#t-area").value = prevArea;
  }

  if (unitRowsBody) {
    [...unitRowsBody.querySelectorAll("tr")].forEach(tr => {
      const selLok = tr.querySelector(".u-lok");
      const inpBlock = tr.querySelector(".u-block");
      if (selLok) {
        const curLok = selLok.value || lokList[0] || "F1";
        selLok.innerHTML = lokList.map(l => `<option value="${esc(l)}" ${l === curLok ? "selected" : ""}>${esc(l)}</option>`).join("");
        if (!lokList.includes(curLok) && lokList.length) selLok.value = lokList[0];
      }
      if (inpBlock) {
        inpBlock.setAttribute("list", "paddockBlockList");
      }
    });
  }
  renderPaddockBlockDatalist();
}

function renderPaddockBlockDatalist() {
  let dl = \$("#paddockBlockList");
  if (!dl) {
    dl = document.createElement("datalist");
    dl.id = "paddockBlockList";
    document.body.appendChild(dl);
  }
  const items = [...new Set(paddockCatalog.map(p => String(p.block || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  dl.innerHTML = items.map(b => `<option value="${esc(b)}"></option>`).join("");
}

refreshLocationAndBlockSelects();

/* ---------- Multi-Unit Rows (No. Yonyou Opsional Saat Submit) ---------- */
const unitRowsBody = \$("#unitRowsBody");
function updateUnitSummary() {
  if (!unitRowsBody) return;
  const rows = [...unitRowsBody.querySelectorAll("tr")];
  const sum = rows.reduce((acc, tr) => acc + Number(tr.querySelector(".u-liter")?.value || 0), 0);
  if ($("#unitCount")) $("#unitCount").textContent = rows.length;
  if ($("#totalLiter")) $("#totalLiter").textContent = L(sum);
}

function renderUnitDatalist() {
  const dl = \$("#unitCatalogList");
  if (!dl) return;
  const sorted = [...unitCatalog].sort((a, b) => String(a.unitKode || "").localeCompare(String(b.unitKode || ""), "id", { numeric: true }));
  dl.innerHTML = sorted.map(u => {
    const label = [u.jenisUnit, u.deskripsi, u.divisi].filter(Boolean).join(" · ");
    return `<option value="${esc(u.unitKode)}">${esc(label)}</option>`;
  }).join("");
}

function createUnitRow(prefill = {}) {
  if (!unitRowsBody) return;
  const lokList = getLokasiList();
  const chosenLok = prefill.lokasi || lokList[0] || "F1";
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input class="mono u-yonyou" placeholder="Opsional / isi setelah submit" value="${esc(prefill.noYonyou || "")}"></td>
    <td><input list="unitCatalogList" class="mono u-unit" placeholder="Cari / pilih unit" value="${esc(prefill.unit || "")}" required></td>
    <td>
      <select class="u-jenis">
        ${JENIS_UNIT.map(j => `<option value="\${esc(j)}" ${prefill.jenisUnit === j ? "selected" : ""}>${esc(j)}</option>`).join("")}
      </select>
    </td>
    <td><input class="u-op" placeholder="Operator" value="${esc(prefill.operator || "")}" required></td>
    <td><input type="number" min="1" step="1" class="mono u-liter" placeholder="250" value="${esc(prefill.liter || "")}" required></td>
    <td>
      <select class="u-lok">
        ${lokList.map(l => `<option value="\${esc(l)}" ${chosenLok === l ? "selected" : ""}>${esc(l)}</option>`).join("")}
      </select>
    </td>
    <td><input list="paddockBlockList" class="mono u-block" placeholder="Pilih / ketik block" value="${esc(prefill.block || "")}" required></td>
    <td><input type="time" class="mono u-jam" value="${esc(prefill.jam || "07:30")}" required></td>
    <td><input class="u-cat" placeholder="Keterangan" value="${esc(prefill.catatan || "")}"></td>
    <td><button type="button" class="btn sm ghost danger u-del" title="Hapus baris">✕</button></td>
  `;
  const inpUnit = tr.querySelector(".u-unit");
  const selJenis = tr.querySelector(".u-jenis");
  const selLok = tr.querySelector(".u-lok");
  const inpBlock = tr.querySelector(".u-block");

  inpUnit?.addEventListener("change", () => {
    const val = inpUnit.value.trim().toUpperCase();
    const found = unitCatalog.find(u => String(u.unitKode || "").trim().toUpperCase() === val);
    if (found && found.jenisUnit && selJenis) {
      selJenis.value = found.jenisUnit;
    }
  });

  selLok?.addEventListener("change", () => {
    const blocks = getBlocksByLokasi(selLok.value);
    if (blocks.length === 1 && inpBlock && !inpBlock.value) {
      inpBlock.value = blocks[0];
    }
  });

  tr.querySelector(".u-del")?.addEventListener("click", () => {
    if (unitRowsBody.children.length <= 1) {
      toast("Minimal harus ada 1 baris unit.");
      return;
    }
    tr.remove();
    updateUnitSummary();
  });
  tr.querySelectorAll("input,select").forEach(el => el.addEventListener("input", updateUnitSummary));
  unitRowsBody.appendChild(tr);
  updateUnitSummary();
}
createUnitRow();

\$("#btnAddRow")?.addEventListener("click", () => createUnitRow());
\$("#btnAdd3")?.addEventListener("click", () => {
  createUnitRow(); createUnitRow(); createUnitRow();
});

/* ---------- Sync Dropdown Options ---------- */
function getApprovalByDivisi(div) {
  return approvals.find(a => (a.divisi || "").toLowerCase() === (div || "").toLowerCase());
}

function renderApprovalBanner() {
  const div = \$("#f-divisi")?.value || "";
  const ap = getApprovalByDivisi(div);
  const infoEl = \$("#approvalInfo");
  if (!infoEl) return;
  if (!div) {
    infoEl.innerHTML = `<span>Approver divisi: <b>—</b></span><span class="chip st-Pending">Status awal: Menunggu Approval</span>`;
    return;
  }
  if (ap) {
    infoEl.innerHTML =
      `<span>Approver <b>${esc(ap.divisi)}</b>: <b>${esc(ap.approverNama)}</b> ${ap.jabatan ? `(\${esc(ap.jabatan)})` : ""} ${ap.kontak ? `<span class="mono">· \${esc(ap.kontak)}</span>` : ""}</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  } else {
    infoEl.innerHTML =
      `<span>Divisi <b>${esc(div)}</b> belum punya data approver di menu <b>Master &amp; Approval</b>.</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  }
}

function renderSelectOptions() {
  const asDivSel = \$("#as-divisi");
  const allDivs = [...new Set([
    ...approvals.map(a => a.divisi),
    ...assistants.map(a => a.divisi)
  ].filter(Boolean))].sort((a, b) => a.localeCompare(b, "id"));

  if (asDivSel) {
    const prevAsDiv = asDivSel.value;
    asDivSel.innerHTML = `<option value="">— pilih divisi —</option>` +
      allDivs.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    if (allDivs.includes(prevAsDiv)) asDivSel.value = prevAsDiv;
  }
  renderApprovalBanner();
}

/* ---------- Submit Request (No. Yonyou Boleh Kosong Saat Submit) ---------- */
const reqForm = \$("#reqForm");
function enforceMinTomorrowDate() {
  const fTgl = \$("#f-tanggal");
  if (!fTgl) return;
  const minTgl = tomorrow();
  fTgl.min = minTgl;
  if (!fTgl.value || fTgl.value < minTgl) {
    fTgl.value = minTgl;
  }
}
enforceMinTomorrowDate();

reqForm?.addEventListener("reset", () => {
  setTimeout(() => {
    enforceMinTomorrowDate();
    renderAssistantFormView();
    if (unitRowsBody) {
      unitRowsBody.innerHTML = "";
      createUnitRow();
    }
    if ($("#formMsg")) $("#formMsg").textContent = "";
  }, 0);
});

function makeKode(tgl, idx) {
  const ymd = (tgl || tomorrow()).replace(/-/g, "").slice(2);
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "0");
  return `BBM-${ymd}-${rnd}-${idx + 1}`;
}

reqForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const activeAs = getActiveAssistant();
  if (!activeAs) {
    toast("Silakan login akun Asisten / Mandor terlebih dahulu.");
    renderAssistantFormView();
    return;
  }

  const fd = new FormData(reqForm);
  const tanggal = String(fd.get("tanggal") || "").trim();
  const divisi = String(activeAs.divisi || "").trim();
  const asisten = String(activeAs.nama || "").trim();
  const kontak = String(fd.get("kontak") || activeAs.kontak || "").trim();
  const shift = String(fd.get("shift") || "").trim();

  const minAllowedDate = tomorrow();
  if (!tanggal || tanggal < minAllowedDate) {
    if (\$("#formMsg")) {
      \$("#formMsg").style.color = "var(--bad)";
      \$("#formMsg").textContent = `Tanggal permintaan tidak boleh hari ini atau tanggal mundur. Minimal tanggal ${fmtShort(minAllowedDate)}.`;
    }
    toast("Permintaan hanya bisa untuk besok (H+1) atau setelahnya");
    return;
  }

  const rows = unitRowsBody ? [...unitRowsBody.querySelectorAll("tr")] : [];
  const unitItems = [];
  for (let i = 0; i < rows.length; i++) {
    const tr = rows[i];
    const item = {
      noYonyou: (tr.querySelector(".u-yonyou")?.value || "").trim().toUpperCase(),
      unit: (tr.querySelector(".u-unit")?.value || "").trim().toUpperCase(),
      jenisUnit: (tr.querySelector(".u-jenis")?.value || "Heavy Equipment").trim(),
      operator: (tr.querySelector(".u-op")?.value || "").trim(),
      liter: Number(tr.querySelector(".u-liter")?.value),
      lokasi: (tr.querySelector(".u-lok")?.value || "").trim(),
      block: (tr.querySelector(".u-block")?.value || "").trim(),
      jam: (tr.querySelector(".u-jam")?.value || "").trim(),
      catatan: (tr.querySelector(".u-cat")?.value || "").trim()
    };
    if (!item.unit || !item.operator || !(item.liter > 0) || !item.lokasi || !item.block || !item.jam) {
      if (\$("#formMsg")) {
        \$("#formMsg").style.color = "var(--bad)";
        \$("#formMsg").textContent = `Lengkapi data wajib (Unit, Operator, Liter, Lokasi, Block, Jam) pada baris unit ke-${i + 1}.`;
      }
      return;
    }
    unitItems.push(item);
  }

  if (!divisi || !asisten || !kontak || !shift) {
    if (\$("#formMsg")) {
      \$("#formMsg").style.color = "var(--bad)";
      \$("#formMsg").textContent = "Lengkapi nomor kontak dan shift.";
    }
    return;
  }

  const ap = getApprovalByDivisi(divisi);
  const batchId = "BATCH-" + Date.now();
  const batch = writeBatch(db);
  const createdAt = new Date().toISOString();

  unitItems.forEach((u, idx) => {
    const kode = makeKode(tanggal, idx);
    const ref = doc(db, COL_REQ, kode);
    batch.set(ref, {
      kode,
      batchId,
      tanggal,
      divisi,
      asisten,
      kontak,
      shift,
      ...u,
      yonyouUpdatedAt: u.noYonyou ? createdAt : "",
      yonyouUpdatedBy: u.noYonyou ? `${asisten} (${divisi})` : "",
      approvalStatus: "Menunggu Approval",
      approverNama: ap ? ap.approverNama : "",
      approvedBy: "",
      approvalAt: "",
      status: "Menunggu",
      batalReason: "",
      batalAt: "",
      truckId: "",
      urutan: 0,
      createdAt
    });
  });

  const btn = \$("#btnSubmit");
  if (btn) btn.disabled = true;
  try {
    await batch.commit();
    state.lastSubmittedBatchId = batchId;
    if ($("#btnPrintLastBps")) $("#btnPrintLastBps").hidden = false;

    const totalL = unitItems.reduce((s, x) => s + x.liter, 0);
    if (\$("#formMsg")) {
      \$("#formMsg").style.color = "var(--ok)";
      \$("#formMsg").textContent = `Terkirim ${unitItems.length} unit (${L(totalL)}) untuk ${asisten} · ${divisi}. No. Yonyou bisa diisi/diupdate setelah submit.`;
    }
    if (unitRowsBody) {
      unitRowsBody.innerHTML = "";
      createUnitRow();
    }
    toast(`${unitItems.length} permintaan unit berhasil dikirim`);
  } catch (err) {
    if (\$("#formMsg")) {
      \$("#formMsg").style.color = "var(--bad)";
      \$("#formMsg").textContent = "Gagal menyimpan ke Firebase: " + err.message;

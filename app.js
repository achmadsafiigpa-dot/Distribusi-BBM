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
  const gate = $(`#korlapGate-${tabKey}`);
  const ws = $(`#korlapWorkspace-${tabKey}`);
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
  const gate = $("#assistantGate");
  const ws = $("#assistantWorkspace");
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
  if ($("#f-kontak") && !$("#f-kontak").value) $("#f-kontak").value = activeAs.kontak || "";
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
seg($("#seg-shift"), "shift", SHIFTS, "Pagi");
seg($("#seg-rshift"), "rshift", ["Semua", ...SHIFTS], "Semua");

function refreshLocationAndBlockSelects() {
  const lokList = getLokasiList();
  if ($("#t-area")) {
    const prevArea = $("#t-area").value;
    $("#t-area").innerHTML = `<option value="">Semua Area</option>` + lokList.map(l => `<option value="${esc(l)}">${esc(l)}</option>`).join("");
    if (lokList.includes(prevArea)) $("#t-area").value = prevArea;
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
  let dl = $("#paddockBlockList");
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
const unitRowsBody = $("#unitRowsBody");
function updateUnitSummary() {
  if (!unitRowsBody) return;
  const rows = [...unitRowsBody.querySelectorAll("tr")];
  const sum = rows.reduce((acc, tr) => acc + Number(tr.querySelector(".u-liter")?.value || 0), 0);
  if ($("#unitCount")) $("#unitCount").textContent = rows.length;
  if ($("#totalLiter")) $("#totalLiter").textContent = L(sum);
}

function renderUnitDatalist() {
  const dl = $("#unitCatalogList");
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
        ${JENIS_UNIT.map(j => `<option value="${esc(j)}" ${prefill.jenisUnit === j ? "selected" : ""}>${esc(j)}</option>`).join("")}
      </select>
    </td>
    <td><input class="u-op" placeholder="Operator" value="${esc(prefill.operator || "")}" required></td>
    <td><input type="number" min="1" step="1" class="mono u-liter" placeholder="250" value="${esc(prefill.liter || "")}" required></td>
    <td>
      <select class="u-lok">
        ${lokList.map(l => `<option value="${esc(l)}" ${chosenLok === l ? "selected" : ""}>${esc(l)}</option>`).join("")}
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

$("#btnAddRow")?.addEventListener("click", () => createUnitRow());
$("#btnAdd3")?.addEventListener("click", () => {
  createUnitRow(); createUnitRow(); createUnitRow();
});

/* ---------- Sync Dropdown Options ---------- */
function getApprovalByDivisi(div) {
  return approvals.find(a => (a.divisi || "").toLowerCase() === (div || "").toLowerCase());
}

function renderApprovalBanner() {
  const div = $("#f-divisi")?.value || "";
  const ap = getApprovalByDivisi(div);
  const infoEl = $("#approvalInfo");
  if (!infoEl) return;
  if (!div) {
    infoEl.innerHTML = `<span>Approver divisi: <b>—</b></span><span class="chip st-Pending">Status awal: Menunggu Approval</span>`;
    return;
  }
  if (ap) {
    infoEl.innerHTML =
      `<span>Approver <b>${esc(ap.divisi)}</b>: <b>${esc(ap.approverNama)}</b> ${ap.jabatan ? `(${esc(ap.jabatan)})` : ""} ${ap.kontak ? `<span class="mono">· ${esc(ap.kontak)}</span>` : ""}</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  } else {
    infoEl.innerHTML =
      `<span>Divisi <b>${esc(div)}</b> belum punya data approver di menu <b>Master &amp; Approval</b>.</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  }
}

function renderSelectOptions() {
  const asDivSel = $("#as-divisi");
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
const reqForm = $("#reqForm");
function enforceMinTomorrowDate() {
  const fTgl = $("#f-tanggal");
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
    if ($("#formMsg")) {
      $("#formMsg").style.color = "var(--bad)";
      $("#formMsg").textContent = `Tanggal permintaan tidak boleh hari ini atau tanggal mundur. Minimal tanggal ${fmtShort(minAllowedDate)}.`;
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
      if ($("#formMsg")) {
        $("#formMsg").style.color = "var(--bad)";
        $("#formMsg").textContent = `Lengkapi data wajib (Unit, Operator, Liter, Lokasi, Block, Jam) pada baris unit ke-${i + 1}.`;
      }
      return;
    }
    unitItems.push(item);
  }

  if (!divisi || !asisten || !kontak || !shift) {
    if ($("#formMsg")) {
      $("#formMsg").style.color = "var(--bad)";
      $("#formMsg").textContent = "Lengkapi nomor kontak dan shift.";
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

  const btn = $("#btnSubmit");
  if (btn) btn.disabled = true;
  try {
    await batch.commit();
    state.lastSubmittedBatchId = batchId;
    if ($("#btnPrintLastBps")) $("#btnPrintLastBps").hidden = false;

    const totalL = unitItems.reduce((s, x) => s + x.liter, 0);
    if ($("#formMsg")) {
      $("#formMsg").style.color = "var(--ok)";
      $("#formMsg").textContent = `Terkirim ${unitItems.length} unit (${L(totalL)}) untuk ${asisten} · ${divisi}. No. Yonyou bisa diisi/diupdate setelah submit.`;
    }
    if (unitRowsBody) {
      unitRowsBody.innerHTML = "";
      createUnitRow();
    }
    toast(`${unitItems.length} permintaan unit berhasil dikirim`);
  } catch (err) {
    if ($("#formMsg")) {
      $("#formMsg").style.color = "var(--bad)";
      $("#formMsg").textContent = "Gagal menyimpan ke Firebase: " + err.message;
    }
  } finally {
    if (btn) btn.disabled = false;
  }
});

$("#btnPrintLastBps")?.addEventListener("click", () => {
  if (!state.lastSubmittedBatchId) return;
  const items = requests.filter(r => r.batchId === state.lastSubmittedBatchId).sort(reqSort);
  if (items.length) printBpsDocument(items);
});

function truckById(id) { return trucks.find(t => t.id === id); }

/* ---------- Update No. Yonyou Setelah Submit ---------- */
async function updateYonyouNumber(reqId, actorLabel) {
  const r = requests.find(x => x.id === reqId);
  if (!r) return;
  const inputVal = window.prompt(
    `Input / Update No. Yonyou untuk Unit ${r.unit} (${r.kode || r.id})\nTanggal: ${fmtShort(r.tanggal)} · Divisi: ${r.divisi}`,
    r.noYonyou || ""
  );
  if (inputVal === null) return;
  const cleanYY = inputVal.trim().toUpperCase();
  const nowIso = new Date().toISOString();
  const byWho = actorLabel || getActiveKorlap()?.nama || getActiveAssistant()?.nama || getActiveDriver()?.driver || "Petugas";

  await updateDoc(doc(db, COL_REQ, reqId), {
    noYonyou: cleanYY,
    yonyouUpdatedAt: nowIso,
    yonyouUpdatedBy: byWho
  });

  const logId = `DIST-${r.id}`;
  if (distLogs.some(d => d.id === logId || d.logId === logId)) {
    await updateDoc(doc(db, COL_DIST_LOGS, logId), { noYonyou: cleanYY || "-" });
  }

  toast(cleanYY ? `No. Yonyou ${cleanYY} disimpan untuk ${r.unit}` : `No. Yonyou ${r.unit} dikosongkan`);
}

function renderRecent() {
  const el = $("#recent");
  if (!el) return;
  const list = [...requests].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))).slice(0, 15);
  if (!list.length) {
    el.innerHTML = `<li class="empty" style="display:block">Belum ada permintaan masuk.</li>`;
    return;
  }
  el.innerHTML = list.map(r => {
    const t = truckById(r.truckId);
    const apChipClass = r.approvalStatus === "Disetujui" ? "st-Approved" : (r.approvalStatus === "Ditolak" ? "st-Ditolak" : "st-Pending");
    return `<li>
      <span class="r1"><span class="mono">${esc(r.unit)}</span> · <span class="mono">${esc(r.noYonyou || "Belum ada Yonyou")}</span> · ${esc(L(r.liter))}</span>
      <span style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
        <span class="chip ${apChipClass}">${esc(r.approvalStatus || "Menunggu")}</span>
        <span class="chip st-${esc(r.status)}">${esc(r.status)}</span>
        <button type="button" class="btn sm ghost" data-edit-yonyou="${esc(r.id)}">${r.noYonyou ? "Edit Yonyou" : "+ Yonyou"}</button>
        <button type="button" class="btn sm ghost" data-print-bps-batch="${esc(r.batchId || r.id)}">BPS</button>
      </span>
      <span class="r2">${esc(fmtShort(r.tanggal))} · ${esc(r.shift)} ${esc(r.jam)} · <span class="loc">${esc(r.lokasi)}</span> ${esc(r.block)} · ${esc(r.asisten)} (${esc(r.divisi)})${t ? ` · <b>${esc(t.nomor)}</b>` : ""}${r.status === "Batal" && r.batalReason ? ` · <span style="color:var(--bad)">Batal: ${esc(r.batalReason)}</span>` : ""}</span>
    </li>`;
  }).join("");
}

/* ---------- Selesai & Batal Permintaan (Sinkron ke Rekap & Log) ---------- */
async function markDistributionDone(reqId, actorLabel) {
  const r = requests.find(x => x.id === reqId);
  if (!r) return;
  if (r.status === "Selesai") return toast("Item ini sudah berstatus Selesai.");
  if (isRejectedByApprover(r)) return toast("Permintaan yang ditolak approver tidak dapat diproses.");

  const nowIso = new Date().toISOString();
  const who = actorLabel || "Operator";
  const t = truckById(r.truckId);
  const qty = Number(r.liter || 0);

  await updateDoc(doc(db, COL_REQ, reqId), {
    status: "Selesai",
    completedAt: nowIso,
    completedBy: who
  });

  const logId = `DIST-${r.id}`;
  await setDoc(doc(db, COL_DIST_LOGS, logId), {
    logId,
    kode: r.kode || r.id,
    noYonyou: r.noYonyou || "-",
    tanggal: r.tanggal,
    shift: r.shift,
    jam: r.jam,
    divisi: r.divisi,
    asisten: r.asisten,
    unit: r.unit,
    jenisUnit: r.jenisUnit || "-",
    operator: r.operator || "-",
    lokasi: r.lokasi,
    block: r.block,
    liter: qty,
    truckId: t ? t.id : (r.truckId || "-"),
    truckNomor: t ? t.nomor : (r.truckId || "-"),
    driverNama: t ? t.driver : "-",
    completedBy: who,
    completedAt: nowIso
  });

  if (t && typeof t.muatanAktual === "number") {
    const nextLoad = Math.max(0, Number(t.muatanAktual || 0) - qty);
    await updateDoc(doc(db, COL_TRUCKS, t.id), { muatanAktual: nextLoad });
  }

  toast(`Unit ${r.unit} (${L(qty)}) ditandai Selesai & masuk rekap`);
}

async function cancelDistribution(reqId, actorLabel) {
  const r = requests.find(x => x.id === reqId);
  if (!r) return;
  const reason = window.prompt(`Masukkan keterangan pembatalan untuk unit ${r.unit} (${r.kode || r.id}):`);
  if (reason === null) return;
  const cleanReason = reason.trim();
  if (!cleanReason) return toast("Keterangan batal wajib diisi.");

  await updateDoc(doc(db, COL_REQ, reqId), {
    status: "Batal",
    truckId: "",
    urutan: 0,
    batalReason: cleanReason,
    batalBy: actorLabel || "Korlap",
    batalAt: new Date().toISOString()
  });
  toast(`Permintaan unit ${r.unit} dibatalkan & tercatat di rekap`);
}

async function topUpTruck(truckId, actorLabel) {
  const t = truckById(truckId);
  if (!t) return;
  const curLoad = Number(t.muatanAktual ?? 0);
  const kap = Number(t.kapasitas || 0);
  const addStr = window.prompt(
    `Top-Up Muatan Fuel Truck ${t.nomor}\nKapasitas Tangki: ${L(kap)}\nMuatan Aktual Saat Ini: ${L(curLoad)}\n\nMasukkan jumlah Liter Top-Up (atau angka total muatan baru diawali "="):`
  );
  if (addStr === null) return;
  const trimmed = addStr.trim();
  if (!trimmed) return;

  let nextLoad = trimmed.startsWith("=") ? Number(trimmed.slice(1)) : (curLoad + Number(trimmed));
  if (!Number.isFinite(nextLoad) || nextLoad < 0) return toast("Nilai liter top-up tidak valid.");
  if (kap > 0 && nextLoad > kap) return toast(`Muatan (${L(nextLoad)}) melebihi kapasitas tangki (${L(kap)}).`);

  await updateDoc(doc(db, COL_TRUCKS, t.id), {
    muatanAktual: nextLoad,
    lastTopUpAt: new Date().toISOString(),
    lastTopUpBy: actorLabel || "Korlap"
  });
  toast(`Muatan aktual ${t.nomor} diperbarui menjadi ${L(nextLoad)}`);
}

const rDate = $("#r-date");
if (rDate) {
  rDate.value = state.date;
  rDate.addEventListener("change", () => { state.date = rDate.value || tomorrow(); renderKorlapProtectedTab("rute"); });
}
$("#seg-rshift")?.addEventListener("change", e => {
  if (e.target?.value) { state.shift = e.target.value; renderKorlapProtectedTab("rute"); }
});

function dayReqs(includeBatal) {
  return requests.filter(r =>
    r.tanggal === state.date &&
    (state.shift === "Semua" || r.shift === state.shift) &&
    (includeBatal || r.status !== "Batal")
  );
}
const usable = t => t.status !== "Perbaikan";
function totalPlannedLoad(tid, shift) {
  return requests.filter(r => r.tanggal === state.date && r.truckId === tid && r.status !== "Batal" && (!shift || r.shift === shift))
    .reduce((s, r) => s + Number(r.liter || 0), 0);
}

function canApproveItem(reqItem, activeAcc) {
  if (!activeAcc || !reqItem) return false;
  return String(activeAcc.divisi || "").trim().toLowerCase() === String(reqItem.divisi || "").trim().toLowerCase();
}

function resolveApproverName(reqItem) {
  const activeAcc = getActiveApprover();
  if (activeAcc && activeAcc.approverNama) return activeAcc.approverNama;
  const ap = reqItem ? getApprovalByDivisi(reqItem.divisi) : null;
  if (ap && ap.approverNama) return ap.approverNama;
  if (reqItem && reqItem.approverNama) return reqItem.approverNama;
  return "Approver Divisi";
}

async function setApproval(reqId, approvalStatus, requireSession = false) {
  const r = requests.find(x => x.id === reqId);
  if (requireSession) {
    const activeAcc = getActiveApprover();
    if (!activeAcc) return toast("Silakan login akun approver terlebih dahulu.");
    if (!canApproveItem(r, activeAcc)) {
      return toast(`Akun Anda (${activeAcc.divisi}) tidak berwenang untuk divisi ${r?.divisi || "-"}.`);
    }
  }
  const actorName = resolveApproverName(r);
  const patch = {
    approvalStatus,
    approvedBy: actorName,
    approvalAt: new Date().toISOString()
  };
  if (String(approvalStatus).toLowerCase() === "ditolak") {
    patch.truckId = "";
    patch.urutan = 0;
  }
  await updateDoc(doc(db, COL_REQ, reqId), patch);
  toast(`Status approval diubah ke ${approvalStatus} (${actorName})`);
}

async function bulkSetApproval(reqIds, approvalStatus, requireSession = false) {
  if (!reqIds.length) return;
  const activeAcc = getActiveApprover();
  if (requireSession && !activeAcc) return toast("Silakan login akun approver terlebih dahulu.");
  const validIds = requireSession
    ? reqIds.filter(id => canApproveItem(requests.find(x => x.id === id), activeAcc))
    : reqIds;
  if (!validIds.length) return toast("Tidak ada item yang sesuai divisi akun Anda.");

  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  const isRejected = String(approvalStatus).toLowerCase() === "ditolak";
  validIds.forEach(id => {
    const r = requests.find(x => x.id === id);
    const upd = {
      approvalStatus,
      approvedBy: resolveApproverName(r),
      approvalAt: nowIso
    };
    if (isRejected) {
      upd.truckId = "";
      upd.urutan = 0;
    }
    batch.update(doc(db, COL_REQ, id), upd);
  });
  await batch.commit();
  toast(`${validIds.length} item diupdate ke "${approvalStatus}"`);
}

function buildApprovalLink(items) {
  const codes = items.map(r => r.kode || r.id).filter(Boolean);
  const base = `${location.origin}${location.pathname}`;
  return `${base}#approval?codes=${encodeURIComponent(codes.join(","))}`;
}

function buildDriverDailyLink(truckId, dateStr) {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#driver?date=${encodeURIComponent(dateStr)}&truck=${encodeURIComponent(truckId)}`;
}

function buildApprovalRecapMessage(items, link) {
  const first = items[0] || {};
  const divisi = first.divisi || "-";
  const ap = getApprovalByDivisi(divisi);
  const approverLabel = (ap && ap.approverNama) || first.approverNama || "Approver Divisi";
  const totalLiter = items.reduce((s, r) => s + Number(r.liter || 0), 0);

  const lines = [
    "*PENGAJUAN APPROVAL DISTRIBUSI BBM*",
    `Kepada: ${approverLabel}`,
    `Divisi: ${divisi}`,
    `Tanggal: ${fmtDate(first.tanggal || state.date)}`,
    `Shift: ${state.shift === "Semua" ? ([...new Set(items.map(i => i.shift))].join(", ") || "-") : state.shift}`,
    `Jumlah Unit: ${items.length} unit (${L(totalLiter)})`,
    "",
    "*Rincian List yang Dimintakan Approval:*"
  ];

  items.forEach((r, idx) => {
    lines.push(`${idx + 1}. [Yonyou: ${r.noYonyou || "-"} | ${r.kode || r.id}] Unit *${r.unit}* · ${L(r.liter)} · ${r.lokasi} Blok ${r.block} (${r.jam}) · Asisten: ${r.asisten}`);
  });

  lines.push("");
  lines.push("*Klik link khusus untuk login & memproses list ini:*");
  lines.push(link);
  return lines.join("\n");
}

function generateApprovalShare(items) {
  if (!items.length) return toast("Pilih minimal 1 permintaan untuk diajukan approval.");
  const first = items[0];
  const ap = getApprovalByDivisi(first.divisi);
  const link = buildApprovalLink(items);
  const recapText = buildApprovalRecapMessage(items, link);
  const phone = waNum((ap && ap.kontak) || "");
  const waUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(recapText)}`
    : `https://wa.me/?text=${encodeURIComponent(recapText)}`;

  state.lastShareLink = link;
  state.lastShareText = recapText;
  state.lastShareWaUrl = waUrl;
  state.lastShareTargetName = ap ? `${ap.approverNama} (${ap.divisi})` : (first.divisi || "Approver");
  renderApprovalShareBox();
  toast(`Link & rekap disiapkan untuk ${items.length} unit`);
}

function renderApprovalShareBox() {
  const box = $("#approvalShareBox");
  if (!box) return;
  const live = dayReqs(false).sort(reqSort);
  const selectedItems = live.filter(r => state.selectedReqIds.has(r.id));

  if (!state.lastShareLink && !selectedItems.length) {
    box.innerHTML = "";
    return;
  }

  const selTotalL = selectedItems.reduce((s, r) => s + Number(r.liter || 0), 0);
  box.innerHTML = `
    <div class="card" style="margin-bottom:12px;padding:12px">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px">
        <div>
          <b>Paket Permintaan Terpilih:</b> <span class="mono">${selectedItems.length}</span> unit (${esc(L(selTotalL))})
          ${selectedItems.length ? `<button type="button" class="btn primary sm" id="btnBuatLinkTerpilih" style="margin-left:8px">Buat Link &amp; Rekap WA (${selectedItems.length})</button>` : ""}
          ${selectedItems.length ? `<button type="button" class="btn sm" id="btnPrintBpsTerpilih">Print BPS Terpilih (${selectedItems.length})</button>` : ""}
          ${selectedItems.length ? `<button type="button" class="btn sm ghost" id="btnBersihkanPilihan">Batal Pilih</button>` : ""}
        </div>
      </div>
      ${state.lastShareLink ? `
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line,#e2e8f0)">
          <div style="margin-bottom:6px"><b>Link Khusus List Approval</b> · Target: <b>${esc(state.lastShareTargetName)}</b></div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">
            <input type="text" readonly value="${esc(state.lastShareLink)}" class="mono" style="flex:1;min-width:240px;padding:6px 8px">
            <button type="button" class="btn sm" id="btnSalinLinkApproval">Salin Link</button>
            <button type="button" class="btn sm" id="btnSalinRekapWA">Salin Pesan Rekap</button>
            <a class="btn primary sm" href="${esc(state.lastShareWaUrl)}" target="_blank" rel="noopener">Kirim ke WA Approver</a>
          </div>
          <textarea rows="6" readonly style="width:100%;font-size:12px;padding:8px">${esc(state.lastShareText)}</textarea>
        </div>
      ` : ""}
    </div>
  `;
}

/* ---------- Blokir Assign / Auto-Route Jika Ditolak Approver ---------- */
async function assign(reqId, truckId) {
  const r = requests.find(x => x.id === reqId);
  if (!r) return;
  if (truckId && isRejectedByApprover(r)) {
    toast(`Unit ${r.unit} ditolak approver sehingga tidak bisa diatur rute.`);
    renderKorlapProtectedTab("rute");
    return;
  }
  if (!truckId) {
    await updateDoc(doc(db, COL_REQ, reqId), { truckId: "", status: "Menunggu", urutan: 0 });
    return;
  }
  const max = requests.filter(x => x.tanggal === r.tanggal && x.truckId === truckId && x.shift === r.shift)
    .reduce((m, x) => Math.max(m, x.urutan || 0), 0);
  await updateDoc(doc(db, COL_REQ, reqId), { truckId, status: "Dijadwalkan", urutan: max + 1 });
}

async function autoRoute() {
  const pool = trucks.filter(usable);
  if (!pool.length) return toast("Tambahkan fuel truck berstatus Aktif/Standby terlebih dahulu.");
  const pending = dayReqs(false).filter(r => (!r.truckId || !truckById(r.truckId)) && !isRejectedByApprover(r)).sort(reqSort);
  if (!pending.length) return toast("Tidak ada permintaan yang memenuhi syarat (non-ditolak) untuk diatur rutenya.");

  const load = {};
  const key = (t, s) => t + "|" + s;
  pool.forEach(t => SHIFTS.forEach(s => { load[key(t.id, s)] = totalPlannedLoad(t.id, s); }));

  const plan = [];
  for (const r of pending) {
    const need = Number(r.liter || 0);
    const fits = pool.filter(t => (Number(t.kapasitas) || Infinity) - load[key(t.id, r.shift)] >= need);
    if (!fits.length) continue;
    const pref = a => (a.area === r.lokasi ? 0 : !a.area ? 1 : 2) + (a.status === "Standby" ? 0.5 : 0);
    fits.sort((a, b) => pref(a) - pref(b) || load[key(a.id, r.shift)] - load[key(b.id, r.shift)]);
    const chosen = fits[0];
    load[key(chosen.id, r.shift)] += need;
    plan.push([r, chosen.id]);
  }

  const batch = writeBatch(db);
  const groups = {};
  plan.forEach(([r, tid]) => { (groups[key(tid, r.shift)] ||= { tid, shift: r.shift, add: [] }).add.push(r); });
  Object.values(groups).forEach(g => {
    const existing = requests.filter(x => x.tanggal === state.date && x.truckId === g.tid && x.shift === g.shift && x.status !== "Batal" && !isRejectedByApprover(x));
    const all = [...existing.map(x => ({ ...x })), ...g.add.map(x => ({ ...x, _new: true }))].sort(reqSort);
    all.forEach((x, i) => {
      const ref = doc(db, COL_REQ, x.id);
      if (x._new) batch.update(ref, { truckId: g.tid, status: "Dijadwalkan", urutan: i + 1 });
      else if ((x.urutan || 0) !== i + 1) batch.update(ref, { urutan: i + 1 });
    });
  });
  await batch.commit();
  toast(`${plan.length} unit dijadwalkan otomatis`);
}
$("#btnAuto")?.addEventListener("click", autoRoute);

function workOrderText(t, stops) {
  const est = stops.filter(r => r.status !== "Selesai").reduce((s, r) => s + Number(r.liter || 0), 0);
  const muatan = Number(t.muatanAktual ?? 0);
  const driverLink = buildDriverDailyLink(t.id, state.date);
  const lines = [
    "PERINTAH KERJA FUEL TRUCK",
    `${t.nomor}${t.plat ? " (" + t.plat + ")" : ""} · Driver: ${t.driver} ${t.hp || ""}`,
    `Tanggal: ${fmtDate(state.date)}${state.shift !== "Semua" ? " · Shift " + state.shift : ""}`,
    `Kapasitas: ${L(t.kapasitas)} · Muatan Aktual: ${L(muatan)} · Estimasi Pendistribusian: ${L(est)} (${stops.length} titik)`,
    `Link Update Driver (${state.date}): ${driverLink}`,
    ""
  ];
  stops.forEach((r, i) => {
    lines.push(`${i + 1}. [${r.shift}] ${r.jam} | Yonyou: ${r.noYonyou || "-"} | ${r.lokasi} · Block ${r.block} | Unit ${r.unit} | ${L(r.liter)} (${r.status})`);
    lines.push(`   Op: ${r.operator} · Asisten: ${r.asisten} (${r.divisi}) ${r.kontak} · Approval: ${r.approvalStatus || "-"}`);
  });
  return lines.join("\n");
}

function printWorkOrderDocument(t, stops) {
  const est = stops.filter(r => r.status !== "Selesai").reduce((s, r) => s + Number(r.liter || 0), 0);
  const muatan = Number(t.muatanAktual ?? 0);
  const w = window.open("", "_blank", "width=920,height=720");
  if (!w) return toast("Izinkan pop-up browser untuk mencetak perintah kerja.");

  const rowsHtml = stops.map((r, i) => `
    <tr>
      <td style="text-align:center">${i + 1}</td>
      <td>${esc(r.noYonyou || "-")}</td>
      <td>${esc(r.shift)} · ${esc(r.jam)}</td>
      <td><b>${esc(r.lokasi)}</b> · Block ${esc(r.block)}</td>
      <td><b>${esc(r.unit)}</b><br><small>${esc(r.jenisUnit || "-")}</small></td>
      <td>${esc(r.operator)}</td>
      <td>${esc(r.asisten)}<br><small>${esc(r.divisi)}</small></td>
      <td style="text-align:right"><b>${Number(r.liter || 0).toLocaleString("id-ID")}</b></td>
      <td>${esc(r.status)}</td>
      <td></td>
    </tr>
  `).join("");

  w.document.write(`<!doctype html>
  <html lang="id"><head><meta charset="utf-8"><title>Perintah Kerja ${esc(t.nomor)}</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;margin:20px}
    h2{margin:0 0 6px;font-size:16px;text-transform:uppercase}
    .meta{width:100%;border-collapse:collapse;margin:8px 0 14px}
    .meta td{padding:3px 6px;vertical-align:top}
    table.grid{width:100%;border-collapse:collapse;margin-bottom:18px}
    table.grid th,table.grid td{border:1px solid #222;padding:6px 7px;vertical-align:top}
    table.grid th{background:#e8eef5;text-align:left}
    .sign{width:100%;border-collapse:collapse;margin-top:24px;text-align:center}
    .sign td{width:33.3%;padding:6px}
    .box{height:58px}
    @media print{@page{margin:12mm}}
  </style></head><body>
    <h2>PERINTAH KERJA DISTRIBUSI BBM · FUEL TRUCK</h2>
    <table class="meta">
      <tr>
        <td style="width:165px"><b>No. Fuel Truck / Plat</b></td><td>: ${esc(t.nomor)} ${t.plat ? `(${esc(t.plat)})` : ""}</td>
        <td style="width:165px"><b>Hari / Tanggal</b></td><td>: ${esc(fmtDate(state.date))}</td>
      </tr>
      <tr>
        <td><b>Nama Driver / HP</b></td><td>: ${esc(t.driver)} (${esc(t.hp || "-")})</td>
        <td><b>Kapasitas Tangki</b></td><td>: ${esc(L(t.kapasitas))}</td>
      </tr>
      <tr>
        <td><b>Muatan Aktual</b></td><td>: <b>${esc(L(muatan))}</b></td>
        <td><b>Estimasi Distribusi</b></td><td>: <b>${esc(L(est))}</b> (${stops.length} titik)</td>
      </tr>
    </table>

    <table class="grid">
      <thead>
        <tr>
          <th style="width:30px;text-align:center">No</th>
          <th style="width:90px">No. Yonyou</th>
          <th style="width:82px">Shift / Jam</th>
          <th style="width:115px">Lokasi / Block</th>
          <th style="width:105px">No. Unit</th>
          <th style="width:100px">Operator</th>
          <th style="width:120px">Asisten / Divisi</th>
          <th style="width:70px;text-align:right">Qty (L)</th>
          <th style="width:75px">Status</th>
          <th style="width:75px">Paraf</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr>
          <td colspan="7" style="text-align:right"><b>TOTAL ESTIMASI PENDISTRIBUSIAN</b></td>
          <td style="text-align:right"><b>${Number(est).toLocaleString("id-ID")} L</b></td>
          <td colspan="2"></td>
        </tr>
      </tbody>
    </table>

    <table class="sign">
      <tr>
        <td>Korlap Distribusi BBM,<div class="box"></div>( ________________________ )</td>
        <td>Driver Fuel Truck,<div class="box"></div>( ${esc(t.driver)} )</td>
        <td>Warehouse,<div class="box"></div>( ________________________ )</td>
      </tr>
    </table>
    <script>window.onload = function(){ window.print(); };<\/script>
  </body></html>`);
  w.document.close();
}

function printBpsDocument(items) {
  if (!items || !items.length) return;
  const first = items[0];
  const ap = getApprovalByDivisi(first.divisi);
  const totalLiter = items.reduce((s, r) => s + Number(r.liter || 0), 0);
  const w = window.open("", "_blank", "width=920,height=740");
  if (!w) return toast("Izinkan pop-up browser untuk mencetak BPS.");

  const minRows = Math.max(5, items.length);
  let rowsHtml = "";
  for (let i = 0; i < minRows; i++) {
    const r = items[i];
    if (r) {
      rowsHtml += `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td><b>${esc(r.unit)}</b><br><small>Yonyou: ${esc(r.noYonyou || "-")}</small></td>
          <td>${esc(r.jenisUnit || "-")}</td>
          <td>${esc(r.lokasi)} · Block ${esc(r.block)} (${esc(r.shift)} ${esc(r.jam)})</td>
          <td style="text-align:right"><b>${Number(r.liter || 0).toLocaleString("id-ID")}</b></td>
          <td>${esc(r.catatan || `Op: ${r.operator}`)}</td>
        </tr>`;
    } else {
      rowsHtml += `
        <tr>
          <td style="text-align:center">${i + 1}</td>
          <td>&nbsp;</td><td></td><td></td><td></td><td></td>
        </tr>`;
    }
  }

  w.document.write(`<!doctype html>
  <html lang="id"><head><meta charset="utf-8"><title>BPS - ${esc(first.divisi || "")}</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;margin:22px}
    h2{margin:0 0 12px;font-size:15px;letter-spacing:.3px}
    .meta{border-collapse:collapse;margin-bottom:14px}
    .meta td{padding:3px 8px 3px 0}
    table.bps{width:100%;border-collapse:collapse;margin-bottom:16px}
    table.bps th,table.bps td{border:1px solid #222;padding:6px 8px;vertical-align:middle}
    table.bps th{background:#d9e8f5;text-align:center;font-weight:bold}
    .sign{width:100%;border-collapse:collapse;margin:18px 0 22px;text-align:center}
    .sign td{width:33.3%;border:1px solid #222;padding:6px}
    .sign .space{height:58px}
    table.matrix{width:85%;border-collapse:collapse;font-size:11px}
    table.matrix th,table.matrix td{border:1px solid #444;padding:4px 7px;text-align:left}
    table.matrix th{background:#f1f5f9}
    @media print{@page{margin:12mm}}
  </style></head><body>
    <h2>BON PERMINTAAN SOLAR (BPS)</h2>
    <table class="meta">
      <tr><td style="width:130px"><b>Tanggal</b></td><td>: ${esc(fmtDate(first.tanggal))}</td></tr>
      <tr><td><b>Departemen / Divisi</b></td><td>: ${esc(first.divisi || "-")}</td></tr>
      <tr><td><b>No. Batch / Kode</b></td><td>: ${esc(first.batchId || first.kode || "-")}</td></tr>
    </table>

    <table class="bps">
      <thead>
        <tr>
          <th style="width:36px">No</th>
          <th style="width:130px">No Unit / Yonyou</th>
          <th style="width:140px">Jenis Unit</th>
          <th style="width:185px">Lokasi Pengisian</th>
          <th style="width:130px">Quantity (Liter) yang diminta</th>
          <th>Keterangan Pekerjaan</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr>
          <td colspan="4" style="text-align:right"><b>TOTAL QUANTITY (LITER)</b></td>
          <td style="text-align:right"><b>${Number(totalLiter).toLocaleString("id-ID")} L</b></td>
          <td></td>
        </tr>
      </tbody>
    </table>

    <table class="sign">
      <tr>
        <td><b>Requestor</b></td>
        <td><b>Approval 1 (Dept. / Divisi)</b></td>
        <td><b>Approval 2 (Warehouse)</b></td>
      </tr>
      <tr>
        <td><div class="space"></div>( ${esc(first.asisten || "________________________")} )</td>
        <td><div class="space"></div>( ${esc(first.approvedBy || (ap && ap.approverNama) || "________________________")} )<br><small>Status: ${esc(first.approvalStatus || "Menunggu Approval")}</small></td>
        <td><div class="space"></div>( Warehouse Coordinator )</td>
      </tr>
    </table>

    <table class="matrix">
      <thead>
        <tr>
          <th>Pengisian untuk</th>
          <th>Requestor</th>
          <th>Approval</th>
          <th>Approval</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Secondary/Tertiary Tank</td>
          <td>Fuel Assistant</td>
          <td>Warehouse Coordinator</td>
          <td></td>
        </tr>
        <tr>
          <td>Heavy Equipment</td>
          <td>KTU / Asisten</td>
          <td>Department Manager</td>
          <td>Warehouse Coordinator</td>
        </tr>
        <tr>
          <td>Light Vehicle</td>
          <td>GA Coordinator</td>
          <td>GA Manager</td>
          <td>Warehouse Coordinator</td>
        </tr>
      </tbody>
    </table>
    <script>window.onload = function(){ window.print(); };<\/script>
  </body></html>`);
  w.document.close();
}

function truckOptions(sel, r) {
  if (isRejectedByApprover(r)) {
    return `<option value="" selected disabled>Ditolak Approver (Terkunci)</option>`;
  }
  return `<option value="">— pilih fuel truck —</option>` + trucks.filter(usable).map(t => {
    const sisa = (Number(t.kapasitas) || 0) - totalPlannedLoad(t.id, r.shift);
    return `<option value="${esc(t.id)}" ${t.id === sel ? "selected" : ""}>${esc(t.nomor)} · ${esc(t.driver)} · sisa kap ${esc(L(sisa))}</option>`;
  }).join("");
}

function renderRouteContent(activeKl) {
  renderKorlapNotificationBanner();

  if ($("#dateLabel")) {
    $("#dateLabel").textContent = `${fmtDate(state.date)} (${state.shift === "Semua" ? "semua shift" : "shift " + state.shift}) · Korlap: ${activeKl.nama}`;
  }
  const all = dayReqs(true);
  const live = all.filter(r => r.status !== "Batal");
  const un = live.filter(r => (!r.truckId || !truckById(r.truckId)) && !isRejectedByApprover(r)).sort(reqSort);
  const rejected = live.filter(r => isRejectedByApprover(r)).sort(reqSort);
  const done = live.filter(r => r.status === "Selesai");

  if ($("#stats")) {
    $("#stats").innerHTML = `
      <div class="stat"><span class="label">Permintaan Aktif</span><b>${live.length}</b></div>
      <div class="stat"><span class="label">Total Liter</span><b>${esc(L(live.reduce((s, r) => s + Number(r.liter || 0), 0)))}</b></div>
      <div class="stat ${un.length ? "alert" : ""}"><span class="label">Belum dijadwalkan</span><b>${un.length}</b></div>
      <div class="stat"><span class="label">Ditolak Approver</span><b>${rejected.length}</b></div>
      <div class="stat"><span class="label">Selesai diisi</span><b>${done.length}</b></div>
    `;
  }

  renderApprovalShareBox();

  if ($("#unassigned")) {
    let html = "";
    if (!un.length) {
      html += `<div class="empty">Tidak ada permintaan yang menunggu penjadwalan untuk filter ini.</div>`;
    } else {
      html += `<div class="tablewrap"><table>
        <thead><tr>
          <th style="width:32px"><input type="checkbox" id="chkAllUnassigned"></th>
          <th>No. Yonyou</th><th>Shift · Jam</th><th>Lokasi · Block</th><th>Unit</th><th style="text-align:right">Liter</th><th>Asisten &amp; Divisi</th><th>Approval</th><th>Aksi</th><th>Fuel Truck</th>
        </tr></thead>
        <tbody>${un.map(r => {
          const checked = state.selectedReqIds.has(r.id) ? "checked" : "";
          return `<tr>
            <td><input type="checkbox" data-pick-req="${esc(r.id)}" ${checked}></td>
            <td class="mono"><b>${esc(r.noYonyou || "-")}</b> <button type="button" class="btn sm ghost" data-edit-yonyou="${esc(r.id)}">Input</button></td>
            <td><b>${esc(r.shift)}</b><br><span class="mono">${esc(r.jam)}</span></td>
            <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
            <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">Op: ${esc(r.operator)}</span></td>
            <td class="num">${esc(L(r.liter))}</td>
            <td><b>${esc(r.asisten)}</b><br><span class="muted">${esc(r.divisi)}</span></td>
            <td><span class="chip ${r.approvalStatus === "Disetujui" ? "st-Approved" : "st-Pending"}">${esc(r.approvalStatus || "Menunggu Approval")}</span></td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm" data-share-single="${esc(r.id)}">Link &amp; WA</button>
              <button type="button" class="btn sm ghost" data-print-bps-single="${esc(r.id)}">BPS</button>
              <button type="button" class="btn sm ghost danger" data-cancel-req="${esc(r.id)}">Batal</button>
            </td>
            <td><select data-assign="${esc(r.id)}">${truckOptions("", r)}</select></td>
          </tr>`;
        }).join("")}</tbody></table></div>`;
    }

    if (rejected.length) {
      html += `
        <div style="margin-top:14px">
          <div class="muted" style="margin-bottom:6px"><b>Ditolak Approver (Terkunci — Tidak Bisa Diatur Rute):</b></div>
          <div class="tablewrap"><table>
            <thead><tr>
              <th>No. Yonyou</th><th>Shift · Jam</th><th>Lokasi · Block</th><th>Unit</th><th style="text-align:right">Liter</th><th>Divisi / Asisten</th><th>Status</th><th>Aksi</th>
            </tr></thead>
            <tbody>${rejected.map(r => `
              <tr>
                <td class="mono">${esc(r.noYonyou || "-")}</td>
                <td><b>${esc(r.shift)}</b> <span class="mono">${esc(r.jam)}</span></td>
                <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
                <td class="mono"><b>${esc(r.unit)}</b></td>
                <td class="num">${esc(L(r.liter))}</td>
                <td><b>${esc(r.divisi)}</b> · ${esc(r.asisten)}</td>
                <td><span class="chip st-Ditolak">Ditolak</span></td>
                <td><button type="button" class="btn sm ghost danger" data-cancel-req="${esc(r.id)}">Batal</button></td>
              </tr>
            `).join("")}</tbody>
          </table></div>
        </div>
      `;
    }

    $("#unassigned").innerHTML = html;
  }

  const cards = [];
  const idle = [];
  const broken = [];

  trucks.forEach(t => {
    if (t.status === "Perbaikan") broken.push(t);
    const stops = live.filter(r => r.truckId === t.id && !isRejectedByApprover(r)).sort(stopSort);
    const kap = Number(t.kapasitas) || 0;
    const muatanAktual = Number(t.muatanAktual ?? 0);
    const estDist = stops.filter(r => r.status !== "Selesai").reduce((a, r) => a + Number(r.liter || 0), 0);
    const overActual = estDist > muatanAktual;
    const pct = kap ? Math.min(100, Math.round(muatanAktual / kap * 100)) : 0;
    const txt = workOrderText(t, stops);
    const wa = waNum(t.hp);
    const dLink = buildDriverDailyLink(t.id, state.date);

    if (!stops.length && usable(t)) idle.push(t);
    if (!stops.length && !usable(t)) return;

    cards.push(`<article class="truck">
      <div class="truck-head">
        <span class="ftno">${esc(t.nomor)}</span>
        <div class="drv"><b>${esc(t.driver)}</b><span>${esc(t.hp)}${t.plat ? " · " + esc(t.plat) : ""}</span></div>
        <span class="chip st-${esc(t.status || "Aktif")}">${esc(t.status || "Aktif")}</span>
        <div class="gauge">
          <div class="bar"><i class="${muatanAktual > kap && kap ? "over" : ""}" style="width:${pct}%"></i></div>
          <div class="txt"><span>Stok tangki ${esc(L(muatanAktual))}</span><span>Kapasitas ${kap ? esc(L(kap)) : "-"}</span></div>
        </div>
      </div>

      <div class="fuel-metrics">
        <div class="fuel-metric"><span>Kapasitas</span><b>${esc(L(kap))}</b></div>
        <div class="fuel-metric"><span>Muatan Aktual</span><b>${esc(L(muatanAktual))}</b></div>
        <div class="fuel-metric ${overActual ? "warn" : ""}"><span>Estimasi Distribusi</span><b>${esc(L(estDist))}</b></div>
      </div>

      <ol class="stops">${stops.map((r, i) => `
        <li class="${r.status === "Selesai" ? "done" : ""}">
          <span class="no">${i + 1}</span>
          <div>
            <div class="s1"><span class="jam">${esc(r.jam)}</span><span class="loc">${esc(r.lokasi)}</span><span class="mono">Block ${esc(r.block)}</span><span class="mono"><b>${esc(r.unit)}</b></span><span class="mono" style="font-size:11px">[${esc(r.noYonyou || "No Yonyou")} · <a href="#" data-edit-yonyou="${esc(r.id)}">Yonyou</a>]</span><span class="lit">${esc(L(r.liter))}</span></div>
            <div class="s2">Op <b>${esc(r.operator)}</b> · ${esc(r.asisten)} (${esc(r.divisi)}) · <span class="chip ${r.approvalStatus === "Disetujui" ? "st-Approved" : "st-Pending"}">${esc(r.approvalStatus || "Menunggu Approval")}</span></div>
          </div>
          <div class="stop-act">
            <button type="button" class="btn sm ghost" data-unassign="${esc(r.id)}">Lepas</button>
            <button type="button" class="btn sm ghost danger" data-cancel-req="${esc(r.id)}">Batal</button>
            ${r.status === "Selesai"
              ? `<span class="chip st-Selesai">✓ Selesai</span>`
              : `<button type="button" class="btn sm" data-done-korlap="${esc(r.id)}">Selesai</button>`
            }
          </div>
        </li>`).join("")}</ol>

      <div class="truck-foot" style="flex-wrap:wrap">
        <button type="button" class="btn primary sm" data-topup-truck="${esc(t.id)}">Top-Up Muatan</button>
        <button type="button" class="btn sm" data-print-wo="${esc(t.id)}">Print Perintah Kerja</button>
        <button type="button" class="btn sm" data-copy="${esc(t.id)}">Salin teks</button>
        <button type="button" class="btn sm ghost" data-copy-driver-link="${esc(dLink)}">Link Driver (${esc(fmtShort(state.date))})</button>
        ${wa ? `<a class="btn sm" href="https://wa.me/${esc(wa)}?text=${esc(encodeURIComponent(txt))}" target="_blank" rel="noopener">Kirim WA driver</a>` : ""}
      </div>
    </article>`);
  });

  if ($("#routeCards")) $("#routeCards").innerHTML = cards.join("") || `<div class="empty">Belum ada rute aktif untuk tanggal ini.</div>`;
  if ($("#idleTrucks")) {
    const parts = [];
    if (idle.length) parts.push("Tersedia tanpa rute: " + idle.map(t => `<b>${esc(t.nomor)}</b> (${esc(t.driver)})`).join(", "));
    if (broken.length) parts.push("Perbaikan / Workshop: " + broken.map(t => `<b>${esc(t.nomor)}</b> (masuk: ${esc(fmtShort(t.workshopDate))}${t.workshopNote ? " · " + esc(t.workshopNote) : ""})`).join(", "));
    $("#idleTrucks").innerHTML = parts.join(" &nbsp;|&nbsp; ");
  }
  window.__wo = Object.fromEntries(trucks.map(t => [t.id, () => workOrderText(t, live.filter(r => r.truckId === t.id && !isRejectedByApprover(r)).sort(stopSort))]));
  window.__woStops = Object.fromEntries(trucks.map(t => [t.id, live.filter(r => r.truckId === t.id && !isRejectedByApprover(r)).sort(stopSort)]));
}

/* ---------- Halaman Fuel Truck Per Tanggal (Fokus 1 FT + Notifikasi Request Baru) ---------- */
function renderDriverView() {
  const view = $("#view-driver");
  if (!view) return;

  if (!isDbReady && !requests.length && !trucks.length) {
    view.innerHTML = `<div class="panel"><div class="empty">Memuat data perintah kerja driver…</div></div>`;
    return;
  }

  const { truckParam } = parseHashRoute();
  const focusDate = state.driverDate || today();
  const activeDriver = getActiveDriver();

  if (!activeDriver) {
    const truckOpts = trucks.map(t =>
      `<option value="${esc(t.id)}" ${t.id.toLowerCase() === truckParam.toLowerCase() ? "selected" : ""}>${esc(t.nomor)} — ${esc(t.driver)}</option>`
    ).join("");

    view.innerHTML = `
      <div class="panel" style="max-width:440px;margin:20px auto">
        <h2>Login Akun Driver Fuel Truck</h2>
        <p class="sub">Fokus Perintah Harian Tanggal: <b>${esc(fmtDate(focusDate))}</b></p>
        <form id="driverLoginForm" style="display:grid;gap:12px">
          <div class="field">
            <label for="login-dr-truck">Pilih Fuel Truck <span class="req">*</span></label>
            <select id="login-dr-truck" required>
              <option value="">— pilih fuel truck —</option>
              ${truckOpts}
            </select>
          </div>
          <div class="field">
            <label for="login-dr-user">Username Driver <span class="req">*</span></label>
            <input id="login-dr-user" class="mono" placeholder="Username driver" required>
          </div>
          <div class="field">
            <label for="login-dr-pin">PIN / Password <span class="req">*</span></label>
            <input id="login-dr-pin" type="password" class="mono" placeholder="PIN driver" required>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <button type="submit" class="btn primary">Masuk Perintah Harian</button>
            <span class="note" id="loginDrMsg" style="color:var(--bad)"></span>
          </div>
        </form>
      </div>
    `;
    return;
  }

  const t = truckById(activeDriver.truckId) || activeDriver;
  const dailyStops = requests
    .filter(r => r.tanggal === focusDate && r.truckId === t.id && r.status !== "Batal" && !isRejectedByApprover(r))
    .sort(stopSort);

  const unreadDriver = getUnreadDriverRequests(t.id, focusDate);
  const muatanAktual = Number(t.muatanAktual ?? 0);
  const estSisa = dailyStops.filter(r => r.status !== "Selesai").reduce((s, r) => s + Number(r.liter || 0), 0);
  const doneCount = dailyStops.filter(r => r.status === "Selesai").length;

  view.innerHTML = `
    <div class="panel">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
        <div>
          <h2 style="margin:0 0 4px">Perintah Kerja Harian · ${esc(t.nomor)}</h2>
          <div class="muted">Driver: <b>${esc(t.driver)}</b> · Selesai: <b>${doneCount}/${dailyStops.length}</b> titik</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <label class="muted" for="dr-focus-date">Tanggal:</label>
          <input type="date" id="dr-focus-date" class="mono" value="${esc(focusDate)}">
          <button type="button" class="btn sm ghost" id="btnLogoutDriver">Keluar Akun</button>
        </div>
      </div>

      ${unreadDriver.length ? `
        <div class="card" style="margin-top:12px;padding:10px 12px;border-left:4px solid var(--ok,#16a34a)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <b>Notifikasi Penambahan Request (${esc(t.nomor)}):</b> ${unreadDriver.length} titik baru pada <b>${esc(fmtShort(focusDate))}</b>
            </div>
            <button type="button" class="btn sm" id="btnAckDriverNotif">Tandai Dibaca</button>
          </div>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:13px">
            ${unreadDriver.map(r => `<li>Unit <b>${esc(r.unit)}</b> · ${esc(L(r.liter))} · ${esc(r.shift)} ${esc(r.jam)} · <span class="loc">${esc(r.lokasi)}</span> ${esc(r.block)}</li>`).join("")}
          </ul>
        </div>
      ` : ""}

      <div class="fuel-metrics" style="margin-top:12px">
        <div class="fuel-metric"><span>Kapasitas Tangki</span><b>${esc(L(t.kapasitas))}</b></div>
        <div class="fuel-metric"><span>Muatan Aktual</span><b>${esc(L(muatanAktual))}</b></div>
        <div class="fuel-metric"><span>Estimasi Sisa Distribusi</span><b>${esc(L(estSisa))}</b></div>
      </div>

      ${!dailyStops.length
        ? `<div class="empty" style="margin-top:12px">Tidak ada titik pengisian untuk tanggal <b>${esc(fmtDate(focusDate))}</b> pada unit ${esc(t.nomor)}.</div>`
        : `<div class="tablewrap" style="margin-top:12px"><table>
            <thead>
              <tr>
                <th>No</th><th>Shift · Jam</th><th>No. Yonyou</th><th>Lokasi · Block</th><th>Unit &amp; Operator</th><th style="text-align:right">Liter</th><th>Status</th><th>Update</th>
              </tr>
            </thead>
            <tbody>
              ${dailyStops.map((r, idx) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td><b>${esc(r.shift)}</b> <span class="mono">${esc(r.jam)}</span></td>
                  <td class="mono">
                    <b>${esc(r.noYonyou || "-")}</b>
                    <button type="button" class="btn sm ghost" data-edit-yonyou="${esc(r.id)}">${r.noYonyou ? "Edit" : "+ Input"}</button>
                  </td>
                  <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
                  <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">Op: ${esc(r.operator)}</span></td>
                  <td class="num"><b>${esc(L(r.liter))}</b></td>
                  <td><span class="chip st-${esc(r.status)}">${esc(r.status)}</span></td>
                  <td>
                    ${r.status === "Selesai"
                      ? `<span class="muted">Tercatat (${esc(r.completedBy || "Driver")})</span>`
                      : `<button type="button" class="btn primary sm" data-done-driver="${esc(r.id)}">Tandai Selesai</button>`
                    }
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table></div>`
      }
    </div>
  `;
}

function getTargetedApprovalItems() {
  if (!isDbReady && !requests.length) return [];
  const { codesParam, batchParam, divParam } = parseHashRoute();
  if (codesParam.length) {
    const setCodes = new Set(codesParam.map(c => c.toUpperCase()));
    return requests.filter(r =>
      setCodes.has(String(r.kode || "").trim().toUpperCase()) ||
      setCodes.has(String(r.id || "").trim().toUpperCase())
    ).sort(reqSort);
  }
  if (batchParam) {
    return requests.filter(r => String(r.batchId || "").trim() === batchParam).sort(reqSort);
  }
  if (divParam) {
    return requests.filter(r => (r.divisi || "").toLowerCase() === divParam.toLowerCase()).sort(reqSort);
  }
  const activeAcc = getActiveApprover();
  if (activeAcc) {
    return requests.filter(r => canApproveItem(r, activeAcc) && (r.approvalStatus || "Menunggu Approval") === "Menunggu Approval").sort(reqSort);
  }
  return requests.filter(r => (r.approvalStatus || "Menunggu Approval") === "Menunggu Approval").sort(reqSort);
}

function renderApprovalView() {
  const view = $("#view-approval");
  if (!view) return;

  if (!isDbReady && !requests.length) {
    view.innerHTML = `<div class="card" style="padding:16px"><div class="empty">Memuat data dari Firebase…</div></div>`;
    return;
  }

  const { codesParam, batchParam, divParam } = parseHashRoute();
  const items = getTargetedApprovalItems();
  const first = items[0] || {};
  const suggestedDiv = divParam || first.divisi || "";
  const activeAcc = getActiveApprover();

  if (!activeAcc) {
    const divOptions = approvals.map(a =>
      `<option value="${esc(a.id)}" ${a.divisi.toLowerCase() === suggestedDiv.toLowerCase() ? "selected" : ""}>${esc(a.divisi)} — ${esc(a.approverNama)}</option>`
    ).join("");

    view.innerHTML = `
      <div class="panel" style="max-width:460px;margin:20px auto">
        <h2>Login Akun Approver Divisi</h2>
        <p class="sub">Masuk dengan akun approver divisi untuk melihat dan menyetujui permintaan BBM (${items.length} item pada tautan ini).</p>
        ${!approvals.length
          ? `<div class="empty">Belum ada akun approver terdaftar di database. Hubungi admin warehouse.</div>`
          : `<form id="approverLoginForm" style="display:grid;gap:12px">
              <div class="field">
                <label for="login-ap-id">Akun Divisi / Approver <span class="req">*</span></label>
                <select id="login-ap-id" required>
                  <option value="">— pilih divisi &amp; approver —</option>
                  ${divOptions}
                </select>
              </div>
              <div class="field">
                <label for="login-ap-user">Username / ID Akun <span class="req">*</span></label>
                <input id="login-ap-user" class="mono" placeholder="Masukkan username approver" required>
              </div>
              <div class="field">
                <label for="login-ap-pin">PIN / Password <span class="req">*</span></label>
                <input id="login-ap-pin" type="password" class="mono" placeholder="Masukkan PIN / password" required>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <button type="submit" class="btn primary">Login Approver</button>
                <span class="note" id="loginApMsg" style="color:var(--bad)"></span>
              </div>
            </form>`
        }
      </div>
    `;
    return;
  }

  const authorizedItems = items.filter(r => canApproveItem(r, activeAcc));
  const validAuthorizedIds = new Set(authorizedItems.map(r => r.id));
  state.approvalSelectedIds = new Set([...state.approvalSelectedIds].filter(id => validAuthorizedIds.has(id)));

  const totalLiter = authorizedItems.reduce((s, r) => s + Number(r.liter || 0), 0);
  const pickedIds = authorizedItems.filter(r => state.approvalSelectedIds.has(r.id)).map(r => r.id);
  const allAuthorizedIds = authorizedItems.map(r => r.id);

  let modeLabel = `Antrean Divisi ${activeAcc.divisi}`;
  if (codesParam.length) modeLabel = `Link Khusus (${authorizedItems.length} item divisi Anda)`;
  else if (batchParam) modeLabel = `Paket Batch: ${batchParam}`;
  else if (divParam) modeLabel = `Divisi: ${divParam}`;

  view.innerHTML = `
    <div class="card" style="padding:16px">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px">
        <div>
          <h2 style="margin:0 0 4px">Persetujuan Permintaan BBM</h2>
          <div class="muted">
            Mode: <b>${esc(modeLabel)}</b> · Total Volume: <span class="mono"><b>${esc(L(totalLiter))}</b></span> (${authorizedItems.length} baris)
          </div>
          <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <span class="chip st-Approved">Akun: ${esc(activeAcc.approverNama)} · Divisi ${esc(activeAcc.divisi)}</span>
            <button type="button" class="btn sm ghost" id="btnLogoutApprover">Keluar Akun</button>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <button type="button" class="btn primary sm" id="btnApprovePicked" data-ids="${esc(pickedIds.join(","))}" ${!pickedIds.length ? "disabled" : ""}>Setujui Terpilih (${pickedIds.length})</button>
          <button type="button" class="btn sm ghost danger" id="btnRejectPicked" data-ids="${esc(pickedIds.join(","))}" ${!pickedIds.length ? "disabled" : ""}>Tolak Terpilih (${pickedIds.length})</button>
          <button type="button" class="btn primary sm" id="btnApproveAllList" data-ids="${esc(allAuthorizedIds.join(","))}" ${!allAuthorizedIds.length ? "disabled" : ""}>Setujui Semua (${allAuthorizedIds.length})</button>
          <button type="button" class="btn sm ghost danger" id="btnRejectAllList" data-ids="${esc(allAuthorizedIds.join(","))}" ${!allAuthorizedIds.length ? "disabled" : ""}>Tolak Semua</button>
        </div>
      </div>

      <div style="margin-top:12px"></div>

      ${!authorizedItems.length
        ? `<div class="empty">Tidak ada item permintaan untuk divisi <b>${esc(activeAcc.divisi)}</b> pada halaman ini.</div>`
        : `<div class="tablewrap"><table>
            <thead><tr>
              <th style="width:32px"><input type="checkbox" id="chkAllApprovalList" ${pickedIds.length === authorizedItems.length && authorizedItems.length > 0 ? "checked" : ""}></th>
              <th>No. Yonyou</th><th>Kode</th><th>Tanggal · Shift · Jam</th><th>Lokasi · Block</th><th>Unit &amp; Operator</th><th style="text-align:right">Liter</th><th>Asisten &amp; Divisi</th><th>Status Approval</th><th>Aksi</th>
            </tr></thead>
            <tbody>${authorizedItems.map(r => {
              const st = r.approvalStatus || "Menunggu Approval";
              const chipCls = st === "Disetujui" ? "st-Approved" : (st === "Ditolak" ? "st-Ditolak" : "st-Pending");
              const isPicked = state.approvalSelectedIds.has(r.id) ? "checked" : "";
              return `<tr>
                <td><input type="checkbox" data-pick-ap="${esc(r.id)}" ${isPicked}></td>
                <td class="mono"><b>${esc(r.noYonyou || "-")}</b></td>
                <td class="mono">${esc(r.kode || r.id)}</td>
                <td>${esc(fmtShort(r.tanggal))} · <b>${esc(r.shift)}</b> <span class="mono">${esc(r.jam)}</span></td>
                <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
                <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">${esc(r.jenisUnit || "-")} · Op: ${esc(r.operator)}</span></td>
                <td class="num">${esc(L(r.liter))}</td>
                <td><b>${esc(r.asisten)}</b><br><span class="muted">${esc(r.divisi)}</span></td>
                <td>
                  <span class="chip ${chipCls}">${esc(st)}</span>
                  ${r.approvedBy ? `<div class="muted">Oleh: ${esc(r.approvedBy)}</div>` : ""}
                </td>
                <td style="white-space:nowrap">
                  <button type="button" class="btn primary sm" data-ap-btn="${esc(r.id)}" data-ap-val="Disetujui">Setujui</button>
                  <button type="button" class="btn sm ghost danger" data-ap-btn="${esc(r.id)}" data-ap-val="Ditolak">Tolak</button>
                </td>
              </tr>`;
            }).join("")}</tbody>
          </table></div>`
      }
    </div>
  `;
}

/* ---------- Database Rekap Semua Permintaan + Grouping Divisi ---------- */
function syncRecapFilters() {
  const trSel = $("#an-truck");
  const divSel = $("#an-div");
  if (trSel) {
    const prev = trSel.value;
    trSel.innerHTML = `<option value="">Semua Fuel Truck</option>` +
      trucks.map(t => `<option value="${esc(t.id)}">${esc(t.nomor)} (${esc(t.driver)})</option>`).join("");
    if ([...trSel.options].some(o => o.value === prev)) trSel.value = prev;
  }
  if (divSel) {
    const prev = divSel.value;
    const divs = [...new Set([
      ...requests.map(x => x.divisi),
      ...distLogs.map(x => x.divisi),
      ...approvals.map(x => x.divisi)
    ].filter(Boolean))].sort((a, b) => a.localeCompare(b, "id"));
    divSel.innerHTML = `<option value="">Semua Divisi</option>` +
      divs.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    if ([...divSel.options].some(o => o.value === prev)) divSel.value = prev;
  }
}

function getFilteredAllRequests() {
  const from = $("#an-from")?.value || "";
  const to = $("#an-to")?.value || "";
  const tr = $("#an-truck")?.value || "";
  const dv = $("#an-div")?.value || "";
  const st = $("#an-status")?.value || "Semua";

  return requests.filter(r => {
    if (from && (r.tanggal || "") < from) return false;
    if (to && (r.tanggal || "") > to) return false;
    if (dv && (r.divisi || "").toLowerCase() !== dv.toLowerCase()) return false;
    if (tr) {
      const tObj = truckById(tr);
      const matchTruck = r.truckId === tr || (tObj && (r.truckId === tObj.id || r.truckId === tObj.nomor));
      if (!matchTruck) return false;
    }
    if (st && st !== "Semua") {
      if (st === "Ditolak Approver" && !isRejectedByApprover(r)) return false;
      else if (st !== "Ditolak Approver" && r.status !== st) return false;
    }
    return true;
  }).sort((a, b) => String(b.tanggal || "").localeCompare(String(a.tanggal || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}

function renderAnalysisView() {
  syncRecapFilters();
  const allFiltered = getFilteredAllRequests();
  const totalReq = allFiltered.length;
  const totalLiter = allFiltered.reduce((s, r) => s + Number(r.liter || 0), 0);
  const doneItems = allFiltered.filter(r => r.status === "Selesai");
  const batalItems = allFiltered.filter(r => r.status === "Batal");
  const doneLiter = doneItems.reduce((s, r) => s + Number(r.liter || 0), 0);

  if ($("#analysisStats")) {
    $("#analysisStats").innerHTML = `
      <div class="stat"><span class="label">Total Permintaan</span><b>${totalReq}</b></div>
      <div class="stat"><span class="label">Total Liter Diminta</span><b>${esc(L(totalLiter))}</b></div>
      <div class="stat"><span class="label">Selesai Distribusi</span><b>${doneItems.length} (${esc(L(doneLiter))})</b></div>
      <div class="stat ${batalItems.length ? "alert" : ""}"><span class="label">Dibatalkan</span><b>${batalItems.length}</b></div>
    `;
  }

  /* Grouping per Divisi */
  const divMap = {};
  allFiltered.forEach(r => {
    const k = r.divisi || "Tanpa Divisi";
    if (!divMap[k]) {
      divMap[k] = {
        divisi: k,
        totalReq: 0,
        totalLiter: 0,
        selesaiCount: 0,
        selesaiLiter: 0,
        batalCount: 0,
        batalLiter: 0,
        ditolakCount: 0,
        aktifCount: 0
      };
    }
    const lit = Number(r.liter || 0);
    divMap[k].totalReq += 1;
    divMap[k].totalLiter += lit;
    if (r.status === "Selesai") {
      divMap[k].selesaiCount += 1;
      divMap[k].selesaiLiter += lit;
    } else if (r.status === "Batal") {
      divMap[k].batalCount += 1;
      divMap[k].batalLiter += lit;
    } else if (isRejectedByApprover(r)) {
      divMap[k].ditolakCount += 1;
    } else {
      divMap[k].aktifCount += 1;
    }
  });

  const divList = Object.values(divMap).sort((a, b) => b.totalLiter - a.totalLiter);
  if ($("#analysisByDiv")) {
    $("#analysisByDiv").innerHTML = divList.length
      ? `<table><thead><tr>
          <th>Divisi</th>
          <th style="text-align:right">Total Req</th>
          <th style="text-align:right">Selesai</th>
          <th style="text-align:right">Batal</th>
          <th style="text-align:right">Ditolak</th>
          <th style="text-align:right">Total Liter</th>
        </tr></thead><tbody>${
          divList.map(g => `<tr>
            <td><b>${esc(g.divisi)}</b></td>
            <td class="num">${g.totalReq}</td>
            <td class="num">${g.selesaiCount} <span class="muted">(${esc(L(g.selesaiLiter))})</span></td>
            <td class="num">${g.batalCount} <span class="muted">(${esc(L(g.batalLiter))})</span></td>
            <td class="num">${g.ditolakCount}</td>
            <td class="num"><b>${esc(L(g.totalLiter))}</b></td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada data rekap permintaan untuk filter ini.</div>`;
  }

  /* Ringkasan Per Fuel Truck (dari permintaan yang sudah dijadwalkan / selesai) */
  const truckMap = {};
  allFiltered.filter(r => r.truckId).forEach(r => {
    const tObj = truckById(r.truckId);
    const label = tObj ? `${tObj.nomor} (${tObj.driver})` : r.truckId;
    if (!truckMap[label]) truckMap[label] = { label, trx: 0, selesai: 0, liter: 0 };
    truckMap[label].trx += 1;
    if (r.status === "Selesai") truckMap[label].selesai += 1;
    if (r.status !== "Batal") truckMap[label].liter += Number(r.liter || 0);
  });
  const truckList = Object.values(truckMap).sort((a, b) => b.liter - a.liter);
  if ($("#analysisByTruck")) {
    $("#analysisByTruck").innerHTML = truckList.length
      ? `<table><thead><tr><th>Fuel Truck</th><th style="text-align:right">Jadwal</th><th style="text-align:right">Selesai</th><th style="text-align:right">Liter</th></tr></thead><tbody>${
          truckList.map(x => `<tr><td class="mono"><b>${esc(x.label)}</b></td><td class="num">${x.trx}</td><td class="num">${x.selesai}</td><td class="num"><b>${esc(L(x.liter))}</b></td></tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada penugasan fuel truck pada filter ini.</div>`;
  }

  /* Tabel Database Rekap Semua Permintaan */
  if ($("#distributionLogTable")) {
    $("#distributionLogTable").innerHTML = allFiltered.length
      ? `<table><thead><tr>
          <th>Tanggal · Shift</th>
          <th>Divisi · Asisten</th>
          <th>No. Yonyou</th>
          <th>Unit &amp; Operator</th>
          <th>Lokasi · Block</th>
          <th style="text-align:right">Liter</th>
          <th>Approval</th>
          <th>Status &amp; Keterangan</th>
          <th>Aksi</th>
        </tr></thead><tbody>${
          allFiltered.map(r => {
            const tObj = truckById(r.truckId);
            const apSt = r.approvalStatus || "Menunggu Approval";
            const apCls = apSt === "Disetujui" ? "st-Approved" : (apSt === "Ditolak" ? "st-Ditolak" : "st-Pending");
            const extraInfo = r.status === "Batal"
              ? `<div class="muted" style="color:var(--bad)">Batal: ${esc(r.batalReason || "-")}</div>`
              : (r.status === "Selesai"
                ? `<div class="muted">Selesai: ${esc(r.completedBy || "-")} ${r.completedAt ? `(${esc(fmtShort(r.completedAt.slice(0, 10)))})` : ""}</div>`
                : (tObj ? `<div class="muted">FT: ${esc(tObj.nomor)}</div>` : ""));

            return `<tr>
              <td>${esc(fmtShort(r.tanggal))} · <b>${esc(r.shift)}</b> <span class="mono">${esc(r.jam)}</span></td>
              <td><b>${esc(r.divisi)}</b><br><span class="muted">${esc(r.asisten || "-")}</span></td>
              <td class="mono">
                <b>${esc(r.noYonyou || "-")}</b>
                <button type="button" class="btn sm ghost" data-edit-yonyou="${esc(r.id)}">${r.noYonyou ? "Edit" : "+ Input"}</button>
              </td>
              <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">Op: ${esc(r.operator || "-")}</span></td>
              <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
              <td class="num"><b>${esc(L(r.liter))}</b></td>
              <td><span class="chip ${apCls}">${esc(apSt)}</span></td>
              <td>
                <span class="chip st-${esc(r.status)}">${esc(r.status)}</span>
                ${extraInfo}
              </td>
              <td style="white-space:nowrap">
                ${r.status !== "Selesai" && r.status !== "Batal" && !isRejectedByApprover(r)
                  ? `<button type="button" class="btn sm" data-done-korlap="${esc(r.id)}">Selesai</button>`
                  : ""}
                ${r.status !== "Batal"
                  ? `<button type="button" class="btn sm ghost danger" data-cancel-req="${esc(r.id)}">Batal</button>`
                  : ""}
              </td>
            </tr>`;
          }).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada data permintaan yang cocok dengan filter.</div>`;
  }
}

["#an-from", "#an-to", "#an-truck", "#an-div", "#an-status"].forEach(sel => {
  $(sel)?.addEventListener("change", renderAnalysisView);
});

$("#btnExportLogsCsv")?.addEventListener("click", () => {
  const rows = getFilteredAllRequests();
  if (!rows.length) return toast("Tidak ada data untuk di-export.");
  const header = ["Tanggal", "Shift", "Jam", "Divisi", "Asisten", "No Yonyou", "Kode", "Unit", "Jenis Unit", "Operator", "Lokasi", "Block", "Liter", "Approval", "Status", "Keterangan Batal/Selesai"];
  const csvRows = [header.join(",")].concat(
    rows.map(r => {
      const note = r.status === "Batal" ? `Batal: ${r.batalReason || ""}` : (r.status === "Selesai" ? `Selesai oleh ${r.completedBy || ""}` : "");
      return [
        r.tanggal, r.shift, r.jam, r.divisi, r.asisten, r.noYonyou || "", r.kode || r.id,
        r.unit, r.jenisUnit || "", r.operator || "", r.lokasi, r.block,
        Number(r.liter || 0), r.approvalStatus || "", r.status, note
      ].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",");
    })
  );
  const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rekap-semua-permintaan-${today()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

/* ---------- Parser File Excel (.xlsx/.xls/.csv) ---------- */
async function parseSpreadsheetFile(file) {
  const name = (file?.name || "").toLowerCase();
  if (window.XLSX && (name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".csv"))) {
    const buf = await file.arrayBuffer();
    const wb = window.XLSX.read(buf, { type: "array" });
    const firstSheet = wb.Sheets[wb.SheetNames[0]];
    return window.XLSX.utils.sheet_to_json(firstSheet, { defval: "" });
  }
  const text = await file.text();
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const delim = lines[0].includes(";") ? ";" : ",";
  const splitCsv = line => {
    const out = [];
    let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === delim && !inQ) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };
  const headers = splitCsv(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9]+/g, "_"));
  return lines.slice(1).map(line => {
    const cols = splitCsv(line);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ""; });
    return obj;
  });
}

function pickCol(row, keys) {
  for (const k of keys) {
    if (row[k] !== undefined && String(row[k]).trim() !== "") return String(row[k]).trim();
  }
  return "";
}

/* Upload Excel Database Unit Pengisian */
$("#btnUploadUnitExcel")?.addEventListener("click", () => $("#fileUnitExcel")?.click());
$("#fileUnitExcel")?.addEventListener("change", async e => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    const rows = await parseSpreadsheetFile(file);
    if (!rows.length) return toast("File Excel unit kosong atau format tidak terbaca.");

    const batch = writeBatch(db);
    let count = 0;
    rows.forEach(r => {
      const unitKode = pickCol(r, ["no_unit", "unit_kode", "kode_unit", "unit", "kode"]).toUpperCase();
      if (!unitKode) return;
      const jenisUnit = pickCol(r, ["jenis_unit", "jenis", "kategori"]) || "Heavy Equipment";
      const deskripsi = pickCol(r, ["keterangan", "deskripsi", "tipe", "alat", "nama_alat"]);
      const divisi = pickCol(r, ["divisi", "departemen", "dept"]);
      const docId = unitKode.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      batch.set(doc(db, COL_UNITS, docId), { unitKode, jenisUnit, deskripsi, divisi });
      count++;
    });
    if (!count) return toast("Tidak ditemukan kolom No. Unit yang valid pada file.");
    await batch.commit();
    toast(`${count} data unit berhasil di-upload dari Excel`);
  } catch (err) {
    toast("Gagal upload Excel unit: " + err.message);
  }
});

/* Upload Excel Paddock & Block */
$("#btnUploadPaddockExcel")?.addEventListener("click", () => $("#filePaddockExcel")?.click());
$("#filePaddockExcel")?.addEventListener("change", async e => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    const rows = await parseSpreadsheetFile(file);
    if (!rows.length) return toast("File Excel paddock & block kosong.");

    const batch = writeBatch(db);
    let count = 0;
    rows.forEach(r => {
      const paddock = pickCol(r, ["paddock", "lokasi", "area", "estate", "afdeling"]).toUpperCase();
      const block = pickCol(r, ["block", "blok", "no_block", "kode_block"]).toUpperCase();
      const divisi = pickCol(r, ["divisi", "departemen", "dept"]);
      if (!paddock || !block) return;
      const docId = `${paddock}-${block}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      batch.set(doc(db, COL_PADDOCKS, docId), { paddock, lokasi: paddock, block, divisi });
      count++;
    });
    if (!count) return toast("Pastikan file Excel memiliki kolom Paddock/Lokasi dan Block.");
    await batch.commit();
    toast(`${count} data Paddock & Block berhasil di-upload dari Excel`);
  } catch (err) {
    toast("Gagal upload Excel paddock & block: " + err.message);
  }
});

/* ---------- Event Listeners Form Login ---------- */
document.addEventListener("submit", e => {
  if (e.target && e.target.id === "assistantLoginForm") {
    e.preventDefault();
    const userInput = ($("#login-as-user")?.value || "").trim().toLowerCase();
    const pinInput = ($("#login-as-pin")?.value || "").trim();
    const acc = assistants.find(a => String(a.username || "").trim().toLowerCase() === userInput);
    const msg = $("#loginAsMsg");
    if (!acc || !acc.pin || String(acc.pin).trim() !== pinInput) {
      return msg && (msg.textContent = "Username atau PIN Asisten / Mandor salah.");
    }
    setActiveAssistant({
      id: acc.id,
      nama: acc.nama,
      role: acc.role || "Asisten",
      divisi: acc.divisi,
      kontak: acc.kontak || ""
    });
    toast(`Login berhasil: ${acc.nama} (${acc.divisi})`);
    renderAssistantFormView();
  } else if (e.target && e.target.id === "approverLoginForm") {
    e.preventDefault();
    const apId = $("#login-ap-id")?.value || "";
    const userInput = ($("#login-ap-user")?.value || "").trim().toLowerCase();
    const pinInput = ($("#login-ap-pin")?.value || "").trim();
    const acc = approvals.find(a => a.id === apId);
    const msg = $("#loginApMsg");
    if (!acc) return msg && (msg.textContent = "Pilih akun divisi.");
    if (!acc.username || !acc.pin) return msg && (msg.textContent = "Username/PIN akun divisi belum diatur.");
    if (String(acc.username).trim().toLowerCase() !== userInput || String(acc.pin).trim() !== pinInput) {
      return msg && (msg.textContent = "Username atau PIN / Password salah.");
    }
    setActiveApprover({ id: acc.id, divisi: acc.divisi, approverNama: acc.approverNama, jabatan: acc.jabatan || "" });
    toast(`Login approver berhasil: ${acc.approverNama}`);
    showTab();
  } else if (e.target && e.target.classList.contains("korlapLoginForm")) {
    e.preventDefault();
    const formEl = e.target;
    const userInput = (formEl.querySelector(".login-kl-user")?.value || "").trim().toLowerCase();
    const pinInput = (formEl.querySelector(".login-kl-pin")?.value || "").trim();
    const kl = korlaps.find(k => String(k.username || "").trim().toLowerCase() === userInput);
    const msg = formEl.querySelector(".loginKlMsg");
    if (!kl || !kl.pin || String(kl.pin).trim() !== pinInput) {
      return msg && (msg.textContent = "Username atau PIN Korlap salah.");
    }
    setActiveKorlap({ id: kl.id, nama: kl.nama, username: kl.username, kontak: kl.kontak || "" });
    toast(`Login Korlap berhasil: ${kl.nama}`);
    showTab();
  } else if (e.target && e.target.id === "driverLoginForm") {
    e.preventDefault();
    const trId = $("#login-dr-truck")?.value || "";
    const userInput = ($("#login-dr-user")?.value || "").trim().toLowerCase();
    const pinInput = ($("#login-dr-pin")?.value || "").trim();
    const tr = truckById(trId);
    const msg = $("#loginDrMsg");
    if (!tr) return msg && (msg.textContent = "Pilih fuel truck.");
    if (!tr.username || !tr.pin) return msg && (msg.textContent = "Akun login driver belum diatur di database fuel truck.");
    if (String(tr.username).trim().toLowerCase() !== userInput || String(tr.pin).trim() !== pinInput) {
      return msg && (msg.textContent = "Username atau PIN driver salah.");
    }
    setActiveDriver({
      truckId: tr.id,
      nomor: tr.nomor,
      driver: tr.driver,
      kapasitas: tr.kapasitas,
      muatanAktual: tr.muatanAktual
    });
    toast(`Login Driver ${tr.nomor} (${tr.driver}) berhasil`);
    showTab();
  }
});

document.addEventListener("change", async e => {
  if (e.target && e.target.id === "dr-focus-date") {
    state.driverDate = e.target.value || today();
    const activeDr = getActiveDriver();
    const nextHash = `#driver?date=${encodeURIComponent(state.driverDate)}${activeDr?.truckId ? `&truck=${encodeURIComponent(activeDr.truckId)}` : ""}`;
    history.replaceState(null, "", nextHash);
    renderDriverView();
    return;
  }

  const pick = e.target.closest("[data-pick-req]");
  if (pick) {
    if (pick.checked) state.selectedReqIds.add(pick.dataset.pickReq);
    else state.selectedReqIds.delete(pick.dataset.pickReq);
    renderApprovalShareBox();
    return;
  }
  if (e.target && e.target.id === "chkAllUnassigned") {
    const liveUn = dayReqs(false).filter(r => (!r.truckId || !truckById(r.truckId)) && !isRejectedByApprover(r));
    if (e.target.checked) liveUn.forEach(r => state.selectedReqIds.add(r.id));
    else liveUn.forEach(r => state.selectedReqIds.delete(r.id));
    renderKorlapProtectedTab("rute");
    return;
  }
  const pickAp = e.target.closest("[data-pick-ap]");
  if (pickAp) {
    if (pickAp.checked) state.approvalSelectedIds.add(pickAp.dataset.pickAp);
    else state.approvalSelectedIds.delete(pickAp.dataset.pickAp);
    renderApprovalView();
    return;
  }
  if (e.target && e.target.id === "chkAllApprovalList") {
    const activeAcc = getActiveApprover();
    const items = getTargetedApprovalItems().filter(r => canApproveItem(r, activeAcc));
    if (e.target.checked) items.forEach(r => state.approvalSelectedIds.add(r.id));
    else items.forEach(r => state.approvalSelectedIds.delete(r.id));
    renderApprovalView();
    return;
  }
  const asSel = e.target.closest("[data-assign]");
  if (asSel) return assign(asSel.dataset.assign, asSel.value);
});

document.addEventListener("click", async e => {
  const yyTrigger = e.target.closest("[data-edit-yonyou]");
  if (yyTrigger) {
    e.preventDefault();
    const kl = getActiveKorlap();
    const asAcc = getActiveAssistant();
    const drAcc = getActiveDriver();
    const actor = kl ? `Korlap (${kl.nama})` : (asAcc ? `${asAcc.nama} (${asAcc.divisi})` : (drAcc ? `Driver ${drAcc.driver}` : "Petugas"));
    await updateYonyouNumber(yyTrigger.dataset.editYonyou, actor);
    return;
  }

  const b = e.target.closest("button");
  if (!b) return;

  if (b.id === "btnAckKorlapNotif") {
    const seen = readSeenSet(SEEN_KORLAP_NOTIF_KEY);
    requests.forEach(r => seen.add(r.id));
    writeSeenSet(SEEN_KORLAP_NOTIF_KEY, seen);
    renderKorlapNotificationBanner();
    toast("Notifikasi permintaan baru ditandai sudah dibaca");
  } else if (b.id === "btnAckDriverNotif") {
    const dr = getActiveDriver();
    const seen = readSeenSet(SEEN_DRIVER_NOTIF_KEY);
    if (dr) {
      requests.filter(r => r.truckId === dr.truckId).forEach(r => seen.add(r.id));
    }
    writeSeenSet(SEEN_DRIVER_NOTIF_KEY, seen);
    renderDriverView();
    toast("Notifikasi penambahan request ditandai sudah dibaca");
  } else if (b.id === "btnLogoutStaff") {
    setActiveKorlap(null);
    toast("Anda telah keluar dari akun Korlap");
    showTab();
  } else if (b.id === "btnLogoutAssistant") {
    setActiveAssistant(null);
    toast("Anda telah keluar dari akun Asisten / Mandor");
    renderAssistantFormView();
  } else if (b.id === "btnLogoutApprover") {
    setActiveApprover(null);
    state.approvalSelectedIds.clear();
    toast("Anda telah keluar dari akun approver");
    showTab();
  } else if (b.id === "btnLogoutDriver") {
    setActiveDriver(null);
    toast("Anda telah keluar dari akun driver");
    showTab();
  } else if (b.dataset.shareSingle) {
    const item = requests.find(x => x.id === b.dataset.shareSingle);
    if (item) generateApprovalShare([item]);
  } else if (b.id === "btnBuatLinkTerpilih") {
    const live = dayReqs(false).sort(reqSort);
    generateApprovalShare(live.filter(r => state.selectedReqIds.has(r.id)));
  } else if (b.id === "btnPrintBpsTerpilih") {
    const live = dayReqs(false).sort(reqSort);
    printBpsDocument(live.filter(r => state.selectedReqIds.has(r.id)));
  } else if (b.dataset.printBpsSingle) {
    const item = requests.find(x => x.id === b.dataset.printBpsSingle);
    if (item) printBpsDocument([item]);
  } else if (b.dataset.printBpsBatch) {
    const key = b.dataset.printBpsBatch;
    const items = requests.filter(x => x.batchId === key || x.id === key).sort(reqSort);
    if (items.length) printBpsDocument(items);
  } else if (b.dataset.printWo) {
    const t = truckById(b.dataset.printWo);
    const stops = (window.__woStops && window.__woStops[b.dataset.printWo]) || [];
    if (t) printWorkOrderDocument(t, stops);
  } else if (b.dataset.copyDriverLink) {
    await navigator.clipboard.writeText(b.dataset.copyDriverLink);
    toast("Link harian driver disalin");
  } else if (b.dataset.topupTruck) {
    const kl = getActiveKorlap();
    await topUpTruck(b.dataset.topupTruck, kl ? kl.nama : "Korlap");
  } else if (b.dataset.cancelReq) {
    const kl = getActiveKorlap();
    await cancelDistribution(b.dataset.cancelReq, kl ? kl.nama : "Korlap");
  } else if (b.dataset.doneKorlap) {
    const kl = getActiveKorlap();
    await markDistributionDone(b.dataset.doneKorlap, kl ? `Korlap (${kl.nama})` : "Korlap");
  } else if (b.dataset.doneDriver) {
    const dr = getActiveDriver();
    await markDistributionDone(b.dataset.doneDriver, dr ? `Driver ${dr.driver} (${dr.nomor})` : "Driver");
  } else if (b.id === "btnBersihkanPilihan") {
    state.selectedReqIds.clear();
    renderKorlapProtectedTab("rute");
  } else if (b.id === "btnSalinLinkApproval") {
    if (state.lastShareLink) {
      await navigator.clipboard.writeText(state.lastShareLink);
      toast("Link approval disalin");
    }
  } else if (b.id === "btnSalinRekapWA") {
    if (state.lastShareText) {
      await navigator.clipboard.writeText(state.lastShareText);
      toast("Pesan rekap WA disalin");
    }
  } else if (b.dataset.apBtn) {
    await setApproval(b.dataset.apBtn, b.dataset.apVal, true);
  } else if (b.id === "btnApprovePicked" || b.id === "btnRejectPicked") {
    const ids = (b.dataset.ids || "").split(",").map(s => s.trim()).filter(Boolean);
    await bulkSetApproval(ids, b.id === "btnApprovePicked" ? "Disetujui" : "Ditolak", true);
    state.approvalSelectedIds.clear();
  } else if (b.id === "btnApproveAllList" || b.id === "btnRejectAllList") {
    const ids = (b.dataset.ids || "").split(",").map(s => s.trim()).filter(Boolean);
    await bulkSetApproval(ids, b.id === "btnApproveAllList" ? "Disetujui" : "Ditolak", true);
    state.approvalSelectedIds.clear();
  } else if (b.dataset.unassign) {
    assign(b.dataset.unassign, "");
  } else if (b.dataset.copy) {
    const fn = window.__wo && window.__wo[b.dataset.copy];
    if (fn) { await navigator.clipboard.writeText(fn()); toast("Perintah kerja disalin"); }
  } else if (b.dataset.editAp) {
    const a = approvals.find(x => x.id === b.dataset.editAp);
    if (a) {
      $("#ap-edit-id").value = a.id;
      $("#ap-divisi").value = a.divisi || "";
      $("#ap-nama").value = a.approverNama || "";
      $("#ap-jabatan").value = a.jabatan || "";
      $("#ap-kontak").value = a.kontak || "";
      $("#ap-username").value = a.username || "";
      $("#ap-pin").value = a.pin || "";
      $("#apFormTitle").textContent = "Edit Akun Approval Divisi";
      $("#btnSaveAp").textContent = "Perbarui akun approval";
      $("#btnCancelAp").hidden = false;
      $("#ap-divisi").focus();
    }
  } else if (b.id === "btnCancelAp") {
    resetApprovalForm();
  } else if (b.dataset.delAp) {
    await deleteDoc(doc(db, COL_APPROVALS, b.dataset.delAp));
    toast("Data approval divisi dihapus");
  } else if (b.dataset.editAs) {
    const a = assistants.find(x => x.id === b.dataset.editAs);
    if (a) {
      $("#as-edit-id").value = a.id;
      $("#as-divisi").value = a.divisi || "";
      $("#as-nama").value = a.nama || "";
      $("#as-role").value = a.role || "Asisten";
      $("#as-kontak").value = a.kontak || "";
      $("#as-username").value = a.username || "";
      $("#as-pin").value = a.pin || "";
      $("#asFormTitle").textContent = "Edit Akun Asisten / Mandor";
      $("#btnSaveAs").textContent = "Perbarui asisten / mandor";
      $("#btnCancelAs").hidden = false;
      $("#as-nama").focus();
    }
  } else if (b.id === "btnCancelAs") {
    resetAssistantForm();
  } else if (b.dataset.delAs) {
    await deleteDoc(doc(db, COL_ASSISTANTS, b.dataset.delAs));
    toast("Akun asisten/mandor dihapus");
  } else if (b.dataset.editUm) {
    const u = unitCatalog.find(x => x.id === b.dataset.editUm);
    if (u) {
      $("#um-edit-id").value = u.id;
      $("#um-kode").value = u.unitKode || "";
      $("#um-jenis").value = u.jenisUnit || "Heavy Equipment";
      $("#um-desc").value = u.deskripsi || "";
      $("#um-div").value = u.divisi || "";
      $("#unitFormTitle").textContent = "Edit Database Unit";
      $("#btnSaveUm").textContent = "Perbarui unit";
      $("#btnCancelUm").hidden = false;
      $("#um-kode").focus();
    }
  } else if (b.id === "btnCancelUm") {
    resetUnitMasterForm();
  } else if (b.dataset.delUm) {
    await deleteDoc(doc(db, COL_UNITS, b.dataset.delUm));
    toast("Unit dihapus dari database");
  } else if (b.dataset.delPd) {
    await deleteDoc(doc(db, COL_PADDOCKS, b.dataset.delPd));
    toast("Data paddock & block dihapus");
  } else if (b.dataset.editKl) {
    const k = korlaps.find(x => x.id === b.dataset.editKl);
    if (k) {
      $("#kl-edit-id").value = k.id;
      $("#kl-nama").value = k.nama || "";
      $("#kl-kontak").value = k.kontak || "";
      $("#kl-username").value = k.username || "";
      $("#kl-pin").value = k.pin || "";
      $("#klFormTitle").textContent = "Edit Akun Korlap Distribusi BBM";
      $("#btnSaveKl").textContent = "Perbarui akun korlap";
      $("#btnCancelKl").hidden = false;
      $("#kl-nama").focus();
    }
  } else if (b.id === "btnCancelKl") {
    resetKorlapForm();
  } else if (b.dataset.delKl) {
    await deleteDoc(doc(db, COL_KORLAP, b.dataset.delKl));
    toast("Akun korlap dihapus");
  } else if (b.dataset.editTruck) {
    const t = trucks.find(x => x.id === b.dataset.editTruck);
    if (t) {
      $("#t-nomor").value = t.nomor || "";
      $("#t-plat").value = t.plat || "";
      $("#t-driver").value = t.driver || "";
      $("#t-hp").value = t.hp || "";
      $("#t-kap").value = t.kapasitas || "";
      $("#t-muatan").value = t.muatanAktual ?? "";
      $("#t-area").value = t.area || "";
      $("#t-status").value = t.status || "Aktif";
      $("#t-user").value = t.username || "";
      $("#t-pin").value = t.pin || "";
      $("#t-workshop-date").value = t.workshopDate || "";
      $("#t-workshop-note").value = t.workshopNote || "";
      $("#t-catatan").value = t.catatan || "";
      toggleWorkshopFields();
      $("#btnTruckCancel").hidden = false;
      $("#t-nomor").focus();
    }
  } else if (b.id === "btnTruckCancel") {
    $("#truckForm")?.reset();
    toggleWorkshopFields();
    $("#btnTruckCancel").hidden = true;
  } else if (b.dataset.delTruck) {
    await deleteDoc(doc(db, COL_TRUCKS, b.dataset.delTruck));
    toast("Fuel truck dihapus");
  }
});

function resetApprovalForm() {
  const f = $("#approvalForm");
  if (!f) return;
  f.reset();
  if ($("#ap-edit-id")) $("#ap-edit-id").value = "";
  if ($("#apFormTitle")) $("#apFormTitle").textContent = "Akun Approval per Divisi";
  if ($("#btnSaveAp")) $("#btnSaveAp").textContent = "Simpan akun approval";
  if ($("#btnCancelAp")) $("#btnCancelAp").hidden = true;
}

function resetAssistantForm() {
  const f = $("#assistantForm");
  if (!f) return;
  f.reset();
  if ($("#as-edit-id")) $("#as-edit-id").value = "";
  if ($("#asFormTitle")) $("#asFormTitle").textContent = "Akun Asisten / Mandor Divisi";
  if ($("#btnSaveAs")) $("#btnSaveAs").textContent = "Simpan asisten / mandor";
  if ($("#btnCancelAs")) $("#btnCancelAs").hidden = true;
}

function resetUnitMasterForm() {
  const f = $("#unitMasterForm");
  if (!f) return;
  f.reset();
  if ($("#um-edit-id")) $("#um-edit-id").value = "";
  if ($("#unitFormTitle")) $("#unitFormTitle").textContent = "Database Unit Pengisian BBM";
  if ($("#btnSaveUm")) $("#btnSaveUm").textContent = "Simpan unit ke database";
  if ($("#btnCancelUm")) $("#btnCancelUm").hidden = true;
}

function resetKorlapForm() {
  const f = $("#korlapForm");
  if (!f) return;
  f.reset();
  if ($("#kl-edit-id")) $("#kl-edit-id").value = "";
  if ($("#klFormTitle")) $("#klFormTitle").textContent = "Akun Korlap Distribusi BBM";
  if ($("#btnSaveKl")) $("#btnSaveKl").textContent = "Simpan akun korlap";
  if ($("#btnCancelKl")) $("#btnCancelKl").hidden = true;
}

$("#approvalForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const editId = ($("#ap-edit-id")?.value || "").trim();
  const divisi = f.divisi.value.trim();
  const approverNama = f.approverNama.value.trim();
  const jabatan = f.jabatan.value.trim();
  const kontak = f.kontak.value.trim();
  const username = (f.username?.value || "").trim();
  const pin = (f.pin?.value || "").trim();
  if (!divisi || !approverNama || !username || !pin) {
    return toast("Lengkapi Divisi, Nama Approver, Username, dan PIN.");
  }
  const newDocId = divisi.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await setDoc(doc(db, COL_APPROVALS, newDocId), { divisi, approverNama, jabatan, kontak, username, pin });
  if (editId && editId !== newDocId) await deleteDoc(doc(db, COL_APPROVALS, editId));
  resetApprovalForm();
  if ($("#apMsg")) $("#apMsg").textContent = `Tersimpan: ${divisi} → ${approverNama} (${username})`;
  toast("Akun approval divisi tersimpan");
});

$("#assistantForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const editId = ($("#as-edit-id")?.value || "").trim();
  const divisi = f.divisi.value.trim();
  const nama = f.nama.value.trim();
  const role = f.role.value.trim();
  const kontak = f.kontak.value.trim();
  const username = (f.username?.value || "").trim();
  const pin = (f.pin?.value || "").trim();
  if (!divisi || !nama || !kontak || !username || !pin) {
    return toast("Lengkapi Divisi, Nama, Kontak, Username, dan PIN Asisten/Mandor.");
  }

  if (editId) await setDoc(doc(db, COL_ASSISTANTS, editId), { divisi, nama, role, kontak, username, pin });
  else await setDoc(doc(collection(db, COL_ASSISTANTS)), { divisi, nama, role, kontak, username, pin });
  resetAssistantForm();
  if ($("#asMsg")) $("#asMsg").textContent = `Tersimpan: ${nama} (${username})`;
  toast("Akun asisten/mandor tersimpan");
});

$("#unitMasterForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const editId = ($("#um-edit-id")?.value || "").trim();
  const unitKode = f.unitKode.value.trim().toUpperCase();
  const jenisUnit = f.jenisUnit.value.trim();
  const deskripsi = f.deskripsi.value.trim();
  const divisi = f.divisi.value.trim();
  if (!unitKode) return toast("Isi No. Unit / Kode Alat.");

  const docId = unitKode.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await setDoc(doc(db, COL_UNITS, docId), { unitKode, jenisUnit, deskripsi, divisi });
  if (editId && editId !== docId) await deleteDoc(doc(db, COL_UNITS, editId));
  resetUnitMasterForm();
  if ($("#umMsg")) $("#umMsg").textContent = `Tersimpan unit: ${unitKode} (${jenisUnit})`;
  toast("Unit tersimpan ke database");
});

$("#korlapForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const editId = ($("#kl-edit-id")?.value || "").trim();
  const nama = f.nama.value.trim();
  const kontak = f.kontak.value.trim();
  const username = f.username.value.trim();
  const pin = f.pin.value.trim();
  if (!nama || !username || !pin) return toast("Lengkapi Nama, Username, dan PIN Korlap.");

  const docId = editId || username.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await setDoc(doc(db, COL_KORLAP, docId), { nama, kontak, username, pin });
  resetKorlapForm();
  if ($("#klMsg")) $("#klMsg").textContent = `Tersimpan: ${nama} (${username})`;
  toast("Akun Korlap tersimpan");
});

$("#btnSeedMaster")?.addEventListener("click", async () => {
  const batch = writeBatch(db);
  batch.set(doc(db, COL_APPROVALS, "divisi-1"), {
    divisi: "Divisi I", approverNama: "Hendra Wijaya", jabatan: "Askep Divisi I", kontak: "081234567801", username: "hendra.div1", pin: "1111"
  });
  batch.set(doc(db, COL_APPROVALS, "divisi-2"), {
    divisi: "Divisi II", approverNama: "Rudi Hartono", jabatan: "Askep Divisi II", kontak: "081234567802", username: "rudi.div2", pin: "2222"
  });
  batch.set(doc(db, COL_KORLAP, "korlap-1"), {
    nama: "Budi Santoso", kontak: "081234567890", username: "korlap.bbm", pin: "5678"
  });
  [
    { divisi: "Divisi I", nama: "Agus Setiawan", role: "Asisten", kontak: "081290001101", username: "agus.div1", pin: "1234" },
    { divisi: "Divisi I", nama: "Dedi Kurniawan", role: "Mandor", kontak: "081290001102", username: "dedi.div1", pin: "1234" },
    { divisi: "Divisi II", nama: "Eko Prasetyo", role: "Asisten", kontak: "081290001103", username: "eko.div2", pin: "1234" }
  ].forEach(a => batch.set(doc(collection(db, COL_ASSISTANTS)), a));
  [
    { id: "dt-114", unitKode: "DT-114", jenisUnit: "Heavy Equipment", deskripsi: "Dump Truck Hino", divisi: "Divisi I" },
    { id: "ex-02", unitKode: "EX-02", jenisUnit: "Heavy Equipment", deskripsi: "Excavator Komatsu PC200", divisi: "Divisi I" },
    { id: "lv-08", unitKode: "LV-08", jenisUnit: "Light Vehicle", deskripsi: "Hilux Double Cabin", divisi: "Divisi II" }
  ].forEach(u => batch.set(doc(db, COL_UNITS, u.id), { unitKode: u.unitKode, jenisUnit: u.jenisUnit, deskripsi: u.deskripsi, divisi: u.divisi }));
  [
    { id: "f1-a01", paddock: "F1", lokasi: "F1", block: "A01", divisi: "Divisi I" },
    { id: "f1-a02", paddock: "F1", lokasi: "F1", block: "A02", divisi: "Divisi I" },
    { id: "f2-c12", paddock: "F2", lokasi: "F2", block: "C12", divisi: "Divisi II" }
  ].forEach(p => batch.set(doc(db, COL_PADDOCKS, p.id), { paddock: p.paddock, lokasi: p.lokasi, block: p.block, divisi: p.divisi }));
  await batch.commit();
  toast("Contoh data Approval, Asisten, Unit, Paddock & Korlap ditambahkan");
});

function renderMasterTables() {
  if ($("#approvalTable")) {
    $("#approvalTable").innerHTML = approvals.length
      ? `<table><thead><tr><th>Divisi</th><th>Approver</th><th>Akun Login</th><th>Kontak</th><th>Aksi</th></tr></thead><tbody>${
          approvals.map(a => `<tr>
            <td><b>${esc(a.divisi)}</b></td>
            <td>${esc(a.approverNama)}<br><span class="muted">${esc(a.jabatan || "")}</span></td>
            <td class="mono">${esc(a.username || "-")}<br><span class="muted">${a.pin ? "PIN: ••••" : "Belum diatur"}</span></td>
            <td class="mono">${esc(a.kontak || "-")}</td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm ghost" data-edit-ap="${esc(a.id)}">Edit</button>
              <button type="button" class="btn sm ghost danger" data-del-ap="${esc(a.id)}">Hapus</button>
            </td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada data approval per divisi.</div>`;
  }

  if ($("#assistantTable")) {
    $("#assistantTable").innerHTML = assistants.length
      ? `<table><thead><tr><th>Nama</th><th>Divisi</th><th>Akun Login</th><th>Kontak</th><th>Aksi</th></tr></thead><tbody>${
          assistants.map(a => `<tr>
            <td><b>${esc(a.nama)}</b> <span class="muted">(${esc(a.role || "Asisten")})</span></td>
            <td>${esc(a.divisi)}</td>
            <td class="mono">${esc(a.username || "-")}<br><span class="muted">${a.pin ? "PIN: ••••" : "Belum diatur"}</span></td>
            <td class="mono">${esc(a.kontak)}</td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm ghost" data-edit-as="${esc(a.id)}">Edit</button>
              <button type="button" class="btn sm ghost danger" data-del-as="${esc(a.id)}">Hapus</button>
            </td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada akun asisten / mandor.</div>`;
  }

  if ($("#unitMasterTable")) {
    $("#unitMasterTable").innerHTML = unitCatalog.length
      ? `<table><thead><tr><th>No. Unit</th><th>Jenis Unit</th><th>Keterangan</th><th>Divisi</th><th>Aksi</th></tr></thead><tbody>${
          unitCatalog.map(u => `<tr>
            <td class="mono"><b>${esc(u.unitKode)}</b></td>
            <td>${esc(u.jenisUnit || "-")}</td>
            <td>${esc(u.deskripsi || "-")}</td>
            <td>${esc(u.divisi || "-")}</td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm ghost" data-edit-um="${esc(u.id)}">Edit</button>
              <button type="button" class="btn sm ghost danger" data-del-um="${esc(u.id)}">Hapus</button>
            </td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada database unit pengisian.</div>`;
  }

  if ($("#paddockMasterTable")) {
    const sortedPd = [...paddockCatalog].sort((a, b) =>
      String(a.paddock || a.lokasi || "").localeCompare(String(b.paddock || b.lokasi || ""), "id", { numeric: true }) ||
      String(a.block || "").localeCompare(String(b.block || ""), "id", { numeric: true })
    );
    $("#paddockMasterTable").innerHTML = sortedPd.length
      ? `<table><thead><tr><th>Paddock / Lokasi</th><th>Block</th><th>Divisi</th><th>Aksi</th></tr></thead><tbody>${
          sortedPd.map(p => `<tr>
            <td class="mono"><b>${esc(p.paddock || p.lokasi || "-")}</b></td>
            <td class="mono"><b>${esc(p.block || "-")}</b></td>
            <td>${esc(p.divisi || "-")}</td>
            <td><button type="button" class="btn sm ghost danger" data-del-pd="${esc(p.id)}">Hapus</button></td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada database Paddock &amp; Block. Gunakan tombol Upload Excel.</div>`;
  }

  if ($("#korlapTable")) {
    $("#korlapTable").innerHTML = korlaps.length
      ? `<table><thead><tr><th>Nama Korlap</th><th>Username</th><th>Kontak</th><th>Aksi</th></tr></thead><tbody>${
          korlaps.map(k => `<tr>
            <td><b>${esc(k.nama)}</b></td>
            <td class="mono">${esc(k.username)} <span class="muted">(PIN: ••••)</span></td>
            <td class="mono">${esc(k.kontak || "-")}</td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm ghost" data-edit-kl="${esc(k.id)}">Edit</button>
              <button type="button" class="btn sm ghost danger" data-del-kl="${esc(k.id)}">Hapus</button>
            </td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada akun Korlap Distribusi BBM.</div>`;
  }
}

function toggleWorkshopFields() {
  const st = $("#t-status")?.value || "Aktif";
  const wrap = $("#wrapWorkshopDate");
  const inpDate = $("#t-workshop-date");
  if (!wrap) return;
  const isRepair = st === "Perbaikan";
  wrap.hidden = !isRepair;
  if (inpDate) {
    inpDate.required = isRepair;
    if (isRepair && !inpDate.value) inpDate.value = today();
  }
}
$("#t-status")?.addEventListener("change", toggleWorkshopFields);
toggleWorkshopFields();

$("#truckForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const nomor = f.nomor.value.trim().toUpperCase();
  const plat = f.plat.value.trim().toUpperCase();
  const driver = f.driver.value.trim();
  const hp = f.hp.value.trim();
  const kapasitas = Number(f.kapasitas.value);
  const muatanAktual = f.muatanAktual.value === "" ? kapasitas : Number(f.muatanAktual.value);
  const area = f.area.value.trim();
  const status = f.status.value.trim() || "Aktif";
  const username = (f.username?.value || "").trim();
  const pin = (f.pin?.value || "").trim();
  const workshopDate = status === "Perbaikan" ? (f.workshopDate?.value || "").trim() : "";
  const workshopNote = status === "Perbaikan" ? (f.workshopNote?.value || "").trim() : "";
  const catatan = f.catatan.value.trim();

  if (!nomor || !driver || !hp || !(kapasitas > 0) || !username || !pin) {
    return toast("Lengkapi No. FT, Driver, HP, Kapasitas, Username Driver, dan PIN Driver.");
  }
  if (status === "Perbaikan" && !workshopDate) {
    return toast("Isi tanggal masuk workshop / rusak untuk unit berstatus Perbaikan.");
  }

  await setDoc(doc(db, COL_TRUCKS, nomor), {
    nomor, plat, driver, hp, kapasitas, muatanAktual, area, status,
    username, pin, workshopDate, workshopNote, catatan
  });
  f.reset();
  toggleWorkshopFields();
  if ($("#btnTruckCancel")) $("#btnTruckCancel").hidden = true;
  toast("Fuel truck & akun driver tersimpan");
});

function renderTrucks() {
  if (!$("#truckTable")) return;
  $("#truckTable").innerHTML = trucks.length
    ? `<table><thead><tr><th>No. FT</th><th>Driver &amp; Akun</th><th style="text-align:right">Kapasitas</th><th style="text-align:right">Muatan Aktual</th><th>Area</th><th>Status &amp; Workshop</th><th>Aksi</th></tr></thead><tbody>${
        trucks.map(t => `<tr>
          <td class="mono"><b>${esc(t.nomor)}</b><br><span class="muted">${esc(t.plat || "-")}</span></td>
          <td><b>${esc(t.driver)}</b> <span class="mono">(${esc(t.hp)})</span><br><span class="muted mono">User: ${esc(t.username || "-")}</span></td>
          <td class="num">${esc(L(t.kapasitas))}</td>
          <td class="num"><b>${esc(L(t.muatanAktual ?? 0))}</b></td>
          <td>${t.area ? `<span class="loc">${esc(t.area)}</span>` : `<span class="muted">Semua</span>`}</td>
          <td>
            <span class="chip st-${esc(t.status || "Aktif")}">${esc(t.status || "Aktif")}</span>
            ${t.status === "Perbaikan"
              ? `<div class="muted" style="margin-top:3px">Masuk workshop: <b>${esc(fmtShort(t.workshopDate))}</b>${t.workshopNote ? ` · ${esc(t.workshopNote)}` : ""}</div>`
              : ""
            }
          </td>
          <td style="white-space:nowrap">
            <button type="button" class="btn sm ghost" data-copy-driver-link="${esc(buildDriverDailyLink(t.id, today()))}">Link Driver</button>
            <button type="button" class="btn sm ghost" data-edit-truck="${esc(t.id)}">Edit</button>
            <button type="button" class="btn sm ghost danger" data-del-truck="${esc(t.id)}">Hapus</button>
          </td>
        </tr>`).join("")
      }</tbody></table>`
    : `<div class="empty">Belum ada fuel truck terdaftar.</div>`;
}

/* ---------- Realtime Firestore Listeners ---------- */
function renderAll() {
  try {
    refreshLocationAndBlockSelects();
    renderSelectOptions();
    renderUnitDatalist();
    renderAssistantFormView();
    renderRecent();
    renderKorlapProtectedTab("rute");
    renderKorlapProtectedTab("master");
    renderKorlapProtectedTab("armada");
    renderAnalysisView();
    const { tab } = parseHashRoute();
    if (tab === "approval" || getActiveApprover()) renderApprovalView();
    if (tab === "driver" || getActiveDriver()) renderDriverView();
  } catch (err) {
    showFatalError(err);
  }
}

function attachListener(colName, onData, afterUpdate) {
  if (!db) return;
  onSnapshot(collection(db, colName), snap => {
    const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    onData(rows);
    if (typeof afterUpdate === "function") afterUpdate(rows);
    isDbReady = true;
    if ($("#conn")) $("#conn").textContent = "● Tersambung · Firebase";
    renderAll();
  }, err => {
    showFatalError(err);
  });
}

attachListener(COL_REQ, d => { requests = d; }, handleIncomingRealtimeNotifications);
attachListener(COL_TRUCKS, d => { trucks = d; });
attachListener(COL_APPROVALS, d => { approvals = d; });
attachListener(COL_ASSISTANTS, d => { assistants = d; });
attachListener(COL_KORLAP, d => { korlaps = d; });
attachListener(COL_UNITS, d => { unitCatalog = d; });
attachListener(COL_PADDOCKS, d => { paddockCatalog = d; });
attachListener(COL_DIST_LOGS, d => { distLogs = d; });

showTab();

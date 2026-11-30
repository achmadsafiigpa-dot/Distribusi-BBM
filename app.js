import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FIREBASE_CONFIG } from "./firebase-config.js";

const app = initializeApp(FIREBASE_CONFIG);
const db = getFirestore(app);

const COL_REQ = "requests";
const COL_TRUCKS = "trucks";
const COL_APPROVALS = "master_approvals";
const COL_ASSISTANTS = "master_assistants";
const COL_KORLAP = "master_korlap";
const COL_UNITS = "master_units";
const COL_DIST_LOGS = "distribution_logs";

/* ---------- Manajemen Sesi Login (Approver, Korlap, Driver, Asisten/Mandor) ---------- */
const SESSION_APPROVER_KEY = "bbm_active_approver";
const SESSION_KORLAP_KEY = "bbm_active_korlap";
const SESSION_DRIVER_KEY = "bbm_active_driver";
const SESSION_ASSISTANT_KEY = "bbm_active_assistant";

function readSession(key){
  try { return JSON.parse(sessionStorage.getItem(key) || "null"); } catch { return null; }
}
function writeSession(key, val){
  if(!val) sessionStorage.removeItem(key);
  else sessionStorage.setItem(key, JSON.stringify(val));
}

const getActiveApprover = () => readSession(SESSION_APPROVER_KEY);
const setActiveApprover = v => writeSession(SESSION_APPROVER_KEY, v);
const getActiveKorlap = () => readSession(SESSION_KORLAP_KEY);
const setActiveKorlap = v => writeSession(SESSION_KORLAP_KEY, v);
const getActiveDriver = () => readSession(SESSION_DRIVER_KEY);
const setActiveDriver = v => writeSession(SESSION_DRIVER_KEY, v);
const getActiveAssistant = () => readSession(SESSION_ASSISTANT_KEY);
const setActiveAssistant = v => writeSession(SESSION_ASSISTANT_KEY, v);

const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const LOKASI = ["F1","F2","F3","F4","F5"];
const JENIS_UNIT = ["Heavy Equipment", "Light Vehicle", "Secondary/Tertiary Tank", "Lainnya"];
const SHIFTS = ["Pagi","Siang","Malam"];
const sIdx = s => { const i = SHIFTS.indexOf(s); return i < 0 ? 9 : i; };
const L = n => Number(n || 0).toLocaleString("id-ID") + " L";

function today(){
  const d = new Date();
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function tomorrow(){
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function fmtDate(s){
  if(!s) return "-";
  const [y,m,d] = s.split("-").map(Number);
  return new Date(y,m-1,d).toLocaleDateString("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
}
function fmtShort(s){
  if(!s) return "-";
  const [y,m,d] = s.split("-").map(Number);
  return new Date(y,m-1,d).toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
}
function waNum(p){
  let d = String(p || "").replace(/\D/g,"");
  if(d.startsWith("0")) d = "62" + d.slice(1);
  return d;
}

let toastT;
function toast(msg){
  const t = $("#toast");
  if(!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, 3200);
}

let requests = [], trucks = [], approvals = [], assistants = [], korlaps = [], unitCatalog = [], distLogs = [];
let isDbReady = false;

const state = {
  date: tomorrow(),
  shift: "Semua",
  driverDate: today(),
  selectedReqIds: new Set(),
  approvalSelectedIds: new Set(),
  lastSubmittedBatchId: "",
  lastShareLink: "",
  lastShareText: "",
  lastShareWaUrl: "",
  lastShareTargetName: ""
};

function reqSort(a, b){
  return sIdx(a.shift) - sIdx(b.shift) ||
    String(a.jam || "").localeCompare(String(b.jam || "")) ||
    String(a.lokasi || "").localeCompare(String(b.lokasi || "")) ||
    String(a.block || "").localeCompare(String(b.block || ""), "id", { numeric: true });
}

function stopSort(a, b){
  return sIdx(a.shift) - sIdx(b.shift) ||
    (Number(a.urutan) || 0) - (Number(b.urutan) || 0) ||
    String(a.jam || "").localeCompare(String(b.jam || ""));
}

/* ---------- Parsing Hash & Kontrol Navigasi per Role ---------- */
function parseHashRoute(){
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

const TABS = ["form","rute","analisa","master","armada","approval","driver"];
function showTab(){
  const { tab, dateParam } = parseHashRoute();
  if(dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)){
    state.driverDate = dateParam;
  }

  const activeAp = getActiveApprover();
  const activeDr = getActiveDriver();
  const activeKl = getActiveKorlap();

  let active = TABS.includes(tab) ? tab : "form";

  // Approver hanya boleh di #approval
  if(activeAp || tab === "approval"){
    active = "approval";
    if(tab !== "approval") history.replaceState(null, "", "#approval");
  }
  // Driver hanya boleh di #driver (fokus tanggal)
  else if(activeDr || tab === "driver"){
    active = "driver";
    if(tab !== "driver"){
      history.replaceState(null, "", `#driver?date=${encodeURIComponent(state.driverDate)}`);
    }
  }

  const isLockedSingleView = (active === "approval") || (active === "driver");
  if($("#mainTabs")) $("#mainTabs").hidden = isLockedSingleView;

  const btnLogoutStaff = $("#btnLogoutStaff");
  if(btnLogoutStaff){
    btnLogoutStaff.hidden = !activeKl;
    btnLogoutStaff.textContent = activeKl ? `Keluar Korlap (${activeKl.nama})` : "Keluar Akun";
  }

  const subEl = $("#brandSub");
  if(subEl){
    if(active === "approval") subEl.textContent = "Portal Persetujuan Permintaan BBM · Akses Khusus Approver Divisi";
    else if(active === "driver") subEl.textContent = `Halaman Perintah Harian Driver · Tanggal ${fmtDate(state.driverDate)}`;
    else if(activeKl) subEl.textContent = `Korlap Aktif: ${activeKl.nama} · Akses Rute, Master, Armada & Top-Up`;
    else subEl.textContent = "Permintaan multi-unit per asisten/mandor · Approval divisi · Rute fuel truck & log distribusi";
  }

  TABS.forEach(t => {
    const el = $("#view-" + t);
    if(el) el.hidden = t !== active;
  });
  document.querySelectorAll("nav.tabs a").forEach(a => {
    if(a.dataset.tab === active) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });

  if(active === "form") renderAssistantFormView();
  if(active === "approval") renderApprovalView();
  if(active === "driver") renderDriverView();
  if(active === "rute") renderKorlapProtectedTab("rute");
  if(active === "master") renderKorlapProtectedTab("master");
  if(active === "armada") renderKorlapProtectedTab("armada");
  if(active === "analisa") renderAnalysisView();
}
window.addEventListener("hashchange", showTab);

/* ---------- Gerbang Login Korlap untuk Tab Rute, Master & Approval, dan Database Fuel Truck ---------- */
function korlapLoginCardHtml(contextTitle){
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

function renderKorlapProtectedTab(tabKey){
  const titles = {
    rute: "Rute & Perintah Kerja",
    master: "Master & Approval",
    armada: "Database Fuel Truck"
  };
  const gate = $(`#korlapGate-${tabKey}`);
  const ws = $(`#korlapWorkspace-${tabKey}`);
  if(!gate || !ws) return;

  const activeKl = getActiveKorlap();
  if(!activeKl){
    ws.hidden = true;
    gate.hidden = false;
    gate.innerHTML = korlapLoginCardHtml(titles[tabKey] || tabKey);
    return;
  }

  gate.hidden = true;
  ws.hidden = false;

  if(tabKey === "rute") renderRouteContent(activeKl);
  if(tabKey === "master") renderMasterTables();
  if(tabKey === "armada") renderTrucks();
}

/* ---------- Gerbang Login Asisten / Mandor untuk Form Permintaan ---------- */
function renderAssistantFormView(){
  const gate = $("#assistantGate");
  const ws = $("#assistantWorkspace");
  if(!gate || !ws) return;

  const activeAs = getActiveAssistant();
  if(!activeAs){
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

  if($("#f-divisi")) $("#f-divisi").value = activeAs.divisi || "";
  if($("#f-asisten")) $("#f-asisten").value = activeAs.nama || "";
  if($("#f-kontak") && !$("#f-kontak").value) $("#f-kontak").value = activeAs.kontak || "";
  if($("#activeAsBadge")) $("#activeAsBadge").textContent = `${activeAs.nama} (${activeAs.role || "Asisten"} · ${activeAs.divisi})`;
  renderApprovalBanner();
}

/* ---------- Segmented Controls & Area Options ---------- */
function seg(el, name, items, checked){
  if(!el) return;
  el.innerHTML = items.map((v,i) =>
    `<input type="radio" name="${name}" id="${name}-${i}" value="${esc(v)}" ${v===checked?"checked":""}><label for="${name}-${i}">${esc(v)}</label>`
  ).join("");
}
seg($("#seg-shift"), "shift", SHIFTS, "Pagi");
seg($("#seg-rshift"), "rshift", ["Semua", ...SHIFTS], "Semua");
if($("#t-area")) $("#t-area").insertAdjacentHTML("beforeend", LOKASI.map(l => `<option>${l}</option>`).join(""));

/* ---------- Multi-Unit Rows (Termasuk Nomor Yonyou & Search/Dropdown Unit) ---------- */
const unitRowsBody = $("#unitRowsBody");
function updateUnitSummary(){
  if(!unitRowsBody) return;
  const rows = [...unitRowsBody.querySelectorAll("tr")];
  const sum = rows.reduce((acc, tr) => acc + Number(tr.querySelector(".u-liter")?.value || 0), 0);
  if($("#unitCount")) $("#unitCount").textContent = rows.length;
  if($("#totalLiter")) $("#totalLiter").textContent = L(sum);
}

function renderUnitDatalist(){
  const dl = $("#unitCatalogList");
  if(!dl) return;
  const sorted = [...unitCatalog].sort((a,b) => String(a.unitKode || "").localeCompare(String(b.unitKode || ""), "id", { numeric: true }));
  dl.innerHTML = sorted.map(u => {
    const label = [u.jenisUnit, u.deskripsi, u.divisi].filter(Boolean).join(" · ");
    return `<option value="${esc(u.unitKode)}">${esc(label)}</option>`;
  }).join("");
}

function createUnitRow(prefill = {}){
  if(!unitRowsBody) return;
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input class="mono u-yonyou" placeholder="YY-000123" value="${esc(prefill.noYonyou||"")}" required></td>
    <td><input list="unitCatalogList" class="mono u-unit" placeholder="Cari / pilih unit" value="${esc(prefill.unit||"")}" required></td>
    <td>
      <select class="u-jenis">
        ${JENIS_UNIT.map(j => `<option value="${esc(j)}" ${prefill.jenisUnit===j?"selected":""}>${esc(j)}</option>`).join("")}
      </select>
    </td>
    <td><input class="u-op" placeholder="Operator" value="${esc(prefill.operator||"")}" required></td>
    <td><input type="number" min="1" step="1" class="mono u-liter" placeholder="250" value="${esc(prefill.liter||"")}" required></td>
    <td>
      <select class="u-lok">
        ${LOKASI.map(l => `<option value="${l}" ${prefill.lokasi===l?"selected":""}>${l}</option>`).join("")}
      </select>
    </td>
    <td><input class="mono u-block" placeholder="C12" value="${esc(prefill.block||"")}" required></td>
    <td><input type="time" class="mono u-jam" value="${esc(prefill.jam||"07:30")}" required></td>
    <td><input class="u-cat" placeholder="Keterangan" value="${esc(prefill.catatan||"")}"></td>
    <td><button type="button" class="btn sm ghost danger u-del" title="Hapus baris">✕</button></td>
  `;
  const inpUnit = tr.querySelector(".u-unit");
  const selJenis = tr.querySelector(".u-jenis");
  inpUnit?.addEventListener("change", () => {
    const val = inpUnit.value.trim().toUpperCase();
    const found = unitCatalog.find(u => String(u.unitKode || "").trim().toUpperCase() === val);
    if(found && found.jenisUnit && selJenis){
      selJenis.value = found.jenisUnit;
    }
  });
  tr.querySelector(".u-del")?.addEventListener("click", () => {
    if(unitRowsBody.children.length <= 1){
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
function getApprovalByDivisi(div){
  return approvals.find(a => (a.divisi || "").toLowerCase() === (div || "").toLowerCase());
}

function renderApprovalBanner(){
  const div = $("#f-divisi")?.value || "";
  const ap = getApprovalByDivisi(div);
  const infoEl = $("#approvalInfo");
  if(!infoEl) return;
  if(!div){
    infoEl.innerHTML = `<span>Approver divisi: <b>—</b></span><span class="chip st-Pending">Status awal: Menunggu Approval</span>`;
    return;
  }
  if(ap){
    infoEl.innerHTML =
      `<span>Approver <b>${esc(ap.divisi)}</b>: <b>${esc(ap.approverNama)}</b> ${ap.jabatan ? `(${esc(ap.jabatan)})` : ""} ${ap.kontak ? `<span class="mono">· ${esc(ap.kontak)}</span>` : ""}</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  } else {
    infoEl.innerHTML =
      `<span>Divisi <b>${esc(div)}</b> belum punya data approver di menu <b>Master &amp; Approval</b>.</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  }
}

function renderSelectOptions(){
  const asDivSel = $("#as-divisi");
  const allDivs = [...new Set([
    ...approvals.map(a => a.divisi),
    ...assistants.map(a => a.divisi)
  ].filter(Boolean))].sort((a,b) => a.localeCompare(b, "id"));

  if(asDivSel){
    const prevAsDiv = asDivSel.value;
    asDivSel.innerHTML = `<option value="">— pilih divisi —</option>` +
      allDivs.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    if(allDivs.includes(prevAsDiv)) asDivSel.value = prevAsDiv;
  }
  renderApprovalBanner();
}

/* ---------- Submit Request (Wajib Minimal H+1 / Besok + No. Yonyou + Login Asisten) ---------- */
const reqForm = $("#reqForm");
function enforceMinTomorrowDate(){
  const fTgl = $("#f-tanggal");
  if(!fTgl) return;
  const minTgl = tomorrow();
  fTgl.min = minTgl;
  if(!fTgl.value || fTgl.value < minTgl){
    fTgl.value = minTgl;
  }
}
enforceMinTomorrowDate();

reqForm?.addEventListener("reset", () => {
  setTimeout(() => {
    enforceMinTomorrowDate();
    renderAssistantFormView();
    if(unitRowsBody){
      unitRowsBody.innerHTML = "";
      createUnitRow();
    }
    if($("#formMsg")) $("#formMsg").textContent = "";
  }, 0);
});

function makeKode(tgl, idx){
  const ymd = (tgl || tomorrow()).replace(/-/g,"").slice(2);
  const rnd = Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,"0");
  return `BBM-${ymd}-${rnd}-${idx + 1}`;
}

reqForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const activeAs = getActiveAssistant();
  if(!activeAs){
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
  if(!tanggal || tanggal < minAllowedDate){
    if($("#formMsg")){
      $("#formMsg").style.color = "var(--bad)";
      $("#formMsg").textContent = `Tanggal permintaan tidak boleh hari ini atau tanggal mundur. Minimal tanggal ${fmtShort(minAllowedDate)}.`;
    }
    toast("Permintaan hanya bisa untuk besok (H+1) atau setelahnya");
    return;
  }

  const rows = unitRowsBody ? [...unitRowsBody.querySelectorAll("tr")] : [];
  const unitItems = [];
  for(let i = 0; i < rows.length; i++){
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
    if(!item.noYonyou || !item.unit || !item.operator || !(item.liter > 0) || !item.lokasi || !item.block || !item.jam){
      if($("#formMsg")){
        $("#formMsg").style.color = "var(--bad)";
        $("#formMsg").textContent = `Lengkapi No. Yonyou dan data wajib pada baris unit ke-${i + 1}.`;
      }
      return;
    }
    unitItems.push(item);
  }

  if(!divisi || !asisten || !kontak || !shift){
    if($("#formMsg")){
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
  if(btn) btn.disabled = true;
  try {
    await batch.commit();
    state.lastSubmittedBatchId = batchId;
    if($("#btnPrintLastBps")) $("#btnPrintLastBps").hidden = false;

    const totalL = unitItems.reduce((s, x) => s + x.liter, 0);
    if($("#formMsg")){
      $("#formMsg").style.color = "var(--ok)";
      $("#formMsg").textContent = `Terkirim ${unitItems.length} unit (${L(totalL)}) untuk ${asisten} · ${divisi}.`;
    }
    if(unitRowsBody){
      unitRowsBody.innerHTML = "";
      createUnitRow();
    }
    toast(`${unitItems.length} permintaan unit berhasil dikirim`);
  } catch(err){
    if($("#formMsg")){
      $("#formMsg").style.color = "var(--bad)";
      $("#formMsg").textContent = "Gagal menyimpan ke Firebase: " + err.message;
    }
  } finally {
    if(btn) btn.disabled = false;
  }
});

$("#btnPrintLastBps")?.addEventListener("click", () => {
  if(!state.lastSubmittedBatchId) return;
  const items = requests.filter(r => r.batchId === state.lastSubmittedBatchId).sort(reqSort);
  if(items.length) printBpsDocument(items);
});

/* ---------- Recent List (Compact, di Bawah Form Permintaan) ---------- */
function truckById(id){ return trucks.find(t => t.id === id); }

function renderRecent(){
  const el = $("#recent");
  if(!el) return;
  const list = [...requests].sort((a,b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))).slice(0, 15);
  if(!list.length){
    el.innerHTML = `<li class="empty" style="display:block">Belum ada permintaan masuk.</li>`;
    return;
  }
  el.innerHTML = list.map(r => {
    const t = truckById(r.truckId);
    const apChipClass = r.approvalStatus === "Disetujui" ? "st-Approved" : (r.approvalStatus === "Ditolak" ? "st-Ditolak" : "st-Pending");
    return `<li>
      <span class="r1"><span class="mono">${esc(r.unit)}</span> · <span class="mono">${esc(r.noYonyou||"-")}</span> · ${esc(L(r.liter))}</span>
      <span style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
        <span class="chip ${apChipClass}">${esc(r.approvalStatus || "Menunggu")}</span>
        <span class="chip st-${esc(r.status)}">${esc(r.status)}</span>
        <button type="button" class="btn sm ghost" data-print-bps-batch="${esc(r.batchId || r.id)}">BPS</button>
      </span>
      <span class="r2">${esc(fmtShort(r.tanggal))} · ${esc(r.shift)} ${esc(r.jam)} · <span class="loc">${esc(r.lokasi)}</span> ${esc(r.block)} · ${esc(r.asisten)} (${esc(r.divisi)})${t ? ` · <b>${esc(t.nomor)}</b>` : ""}${r.status==="Batal" && r.batalReason ? ` · <span style="color:var(--bad)">Batal: ${esc(r.batalReason)}</span>` : ""}</span>
    </li>`;
  }).join("");
}

/* ---------- Pencatatan Log Pendistribusian Selesai & Pengurangan Muatan Aktual ---------- */
async function markDistributionDone(reqId, actorLabel){
  const r = requests.find(x => x.id === reqId);
  if(!r) return;
  if(r.status === "Selesai") return toast("Item ini sudah berstatus Selesai.");

  const nowIso = new Date().toISOString();
  const t = truckById(r.truckId);
  const qty = Number(r.liter || 0);

  await updateDoc(doc(db, COL_REQ, reqId), {
    status: "Selesai",
    completedAt: nowIso,
    completedBy: actorLabel || "Operator"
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
    completedBy: actorLabel || "Operator",
    completedAt: nowIso
  });

  if(t && typeof t.muatanAktual === "number"){
    const nextLoad = Math.max(0, Number(t.muatanAktual || 0) - qty);
    await updateDoc(doc(db, COL_TRUCKS, t.id), { muatanAktual: nextLoad });
  }

  toast(`Unit ${r.unit} (${L(qty)}) ditandai Selesai & tercatat di Database Pendistribusian`);
}

/* ---------- Pembatalan Pendistribusian (Dengan Keterangan Wajib) ---------- */
async function cancelDistribution(reqId, actorLabel){
  const r = requests.find(x => x.id === reqId);
  if(!r) return;
  const reason = window.prompt(`Masukkan keterangan pembatalan untuk unit ${r.unit} (${r.noYonyou || r.kode || r.id}):`);
  if(reason === null) return;
  const cleanReason = reason.trim();
  if(!cleanReason) return toast("Keterangan batal wajib diisi.");

  await updateDoc(doc(db, COL_REQ, reqId), {
    status: "Batal",
    truckId: "",
    urutan: 0,
    batalReason: cleanReason,
    batalBy: actorLabel || "Korlap",
    batalAt: new Date().toISOString()
  });
  toast(`Pendistribusian unit ${r.unit} dibatalkan`);
}

/* ---------- Top-Up Muatan Aktual Fuel Truck oleh Korlap ---------- */
async function topUpTruck(truckId, actorLabel){
  const t = truckById(truckId);
  if(!t) return;
  const curLoad = Number(t.muatanAktual ?? 0);
  const kap = Number(t.kapasitas || 0);
  const addStr = window.prompt(
    `Top-Up Muatan Fuel Truck ${t.nomor}\nKapasitas Tangki: ${L(kap)}\nMuatan Aktual Saat Ini: ${L(curLoad)}\n\nMasukkan jumlah Liter Top-Up (atau angka total muatan baru diawali "="):`
  );
  if(addStr === null) return;
  const trimmed = addStr.trim();
  if(!trimmed) return;

  let nextLoad = trimmed.startsWith("=") ? Number(trimmed.slice(1)) : (curLoad + Number(trimmed));
  if(!Number.isFinite(nextLoad) || nextLoad < 0) return toast("Nilai liter top-up tidak valid.");
  if(kap > 0 && nextLoad > kap) return toast(`Muatan (${L(nextLoad)}) melebihi kapasitas tangki (${L(kap)}).`);

  await updateDoc(doc(db, COL_TRUCKS, t.id), {
    muatanAktual: nextLoad,
    lastTopUpAt: new Date().toISOString(),
    lastTopUpBy: actorLabel || "Korlap"
  });
  toast(`Muatan aktual ${t.nomor} diperbarui menjadi ${L(nextLoad)}`);
}

/* ---------- Route Content (Untuk Korlap Login) ---------- */
const rDate = $("#r-date");
if(rDate){
  rDate.value = state.date;
  rDate.addEventListener("change", () => { state.date = rDate.value || tomorrow(); renderKorlapProtectedTab("rute"); });
}
$("#seg-rshift")?.addEventListener("change", e => {
  if(e.target?.value){ state.shift = e.target.value; renderKorlapProtectedTab("rute"); }
});

function dayReqs(includeBatal){
  return requests.filter(r =>
    r.tanggal === state.date &&
    (state.shift === "Semua" || r.shift === state.shift) &&
    (includeBatal || r.status !== "Batal")
  );
}
const usable = t => t.status !== "Perbaikan";
function totalPlannedLoad(tid, shift){
  return requests.filter(r => r.tanggal===state.date && r.truckId===tid && r.status!=="Batal" && (!shift || r.shift===shift))
    .reduce((s,r) => s + Number(r.liter||0), 0);
}

function canApproveItem(reqItem, activeAcc){
  if(!activeAcc || !reqItem) return false;
  return String(activeAcc.divisi || "").trim().toLowerCase() === String(reqItem.divisi || "").trim().toLowerCase();
}

function resolveApproverName(reqItem){
  const activeAcc = getActiveApprover();
  if(activeAcc && activeAcc.approverNama) return activeAcc.approverNama;
  const ap = reqItem ? getApprovalByDivisi(reqItem.divisi) : null;
  if(ap && ap.approverNama) return ap.approverNama;
  if(reqItem && reqItem.approverNama) return reqItem.approverNama;
  return "Approver Divisi";
}

async function setApproval(reqId, approvalStatus, requireSession = false){
  const r = requests.find(x => x.id === reqId);
  if(requireSession){
    const activeAcc = getActiveApprover();
    if(!activeAcc) return toast("Silakan login akun approver terlebih dahulu.");
    if(!canApproveItem(r, activeAcc)){
      return toast(`Akun Anda (${activeAcc.divisi}) tidak berwenang untuk divisi ${r?.divisi || "-"}.`);
    }
  }
  const actorName = resolveApproverName(r);
  await updateDoc(doc(db, COL_REQ, reqId), {
    approvalStatus,
    approvedBy: actorName,
    approvalAt: new Date().toISOString()
  });
  toast(`Status approval diubah ke ${approvalStatus} (${actorName})`);
}

async function bulkSetApproval(reqIds, approvalStatus, requireSession = false){
  if(!reqIds.length) return;
  const activeAcc = getActiveApprover();
  if(requireSession && !activeAcc) return toast("Silakan login akun approver terlebih dahulu.");
  const validIds = requireSession
    ? reqIds.filter(id => canApproveItem(requests.find(x => x.id === id), activeAcc))
    : reqIds;
  if(!validIds.length) return toast("Tidak ada item yang sesuai divisi akun Anda.");

  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  validIds.forEach(id => {
    const r = requests.find(x => x.id === id);
    batch.update(doc(db, COL_REQ, id), {
      approvalStatus,
      approvedBy: resolveApproverName(r),
      approvalAt: nowIso
    });
  });
  await batch.commit();
  toast(`${validIds.length} item diupdate ke "${approvalStatus}"`);
}

function buildApprovalLink(items){
  const codes = items.map(r => r.kode || r.id).filter(Boolean);
  const base = `${location.origin}${location.pathname}`;
  return `${base}#approval?codes=${encodeURIComponent(codes.join(","))}`;
}

function buildDriverDailyLink(truckId, dateStr){
  const base = `${location.origin}${location.pathname}`;
  return `${base}#driver?date=${encodeURIComponent(dateStr)}&truck=${encodeURIComponent(truckId)}`;
}

function buildApprovalRecapMessage(items, link){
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

function generateApprovalShare(items){
  if(!items.length) return toast("Pilih minimal 1 permintaan untuk diajukan approval.");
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

function renderApprovalShareBox(){
  const box = $("#approvalShareBox");
  if(!box) return;
  const live = dayReqs(false).sort(reqSort);
  const selectedItems = live.filter(r => state.selectedReqIds.has(r.id));

  if(!state.lastShareLink && !selectedItems.length){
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

async function assign(reqId, truckId){
  const r = requests.find(x => x.id === reqId);
  if(!r) return;
  if(!truckId){
    await updateDoc(doc(db, COL_REQ, reqId), { truckId:"", status:"Menunggu", urutan:0 });
    return;
  }
  const max = requests.filter(x => x.tanggal===r.tanggal && x.truckId===truckId && x.shift===r.shift)
    .reduce((m,x) => Math.max(m, x.urutan||0), 0);
  await updateDoc(doc(db, COL_REQ, reqId), { truckId, status:"Dijadwalkan", urutan:max+1 });
}

async function autoRoute(){
  const pool = trucks.filter(usable);
  if(!pool.length) return toast("Tambahkan fuel truck berstatus Aktif/Standby terlebih dahulu.");
  const pending = dayReqs(false).filter(r => (!r.truckId || !truckById(r.truckId)) && r.approvalStatus !== "Ditolak").sort(reqSort);
  if(!pending.length) return toast("Tidak ada permintaan yang perlu diatur rutenya.");

  const load = {};
  const key = (t,s) => t + "|" + s;
  pool.forEach(t => SHIFTS.forEach(s => { load[key(t.id,s)] = totalPlannedLoad(t.id, s); }));

  const plan = [];
  for(const r of pending){
    const need = Number(r.liter || 0);
    const fits = pool.filter(t => (Number(t.kapasitas) || Infinity) - load[key(t.id, r.shift)] >= need);
    if(!fits.length) continue;
    const pref = a => (a.area === r.lokasi ? 0 : !a.area ? 1 : 2) + (a.status === "Standby" ? 0.5 : 0);
    fits.sort((a,b) => pref(a)-pref(b) || load[key(a.id,r.shift)] - load[key(b.id,r.shift)]);
    const chosen = fits[0];
    load[key(chosen.id, r.shift)] += need;
    plan.push([r, chosen.id]);
  }

  const batch = writeBatch(db);
  const groups = {};
  plan.forEach(([r, tid]) => { (groups[key(tid, r.shift)] ||= { tid, shift:r.shift, add:[] }).add.push(r); });
  Object.values(groups).forEach(g => {
    const existing = requests.filter(x => x.tanggal===state.date && x.truckId===g.tid && x.shift===g.shift && x.status!=="Batal");
    const all = [...existing.map(x => ({...x})), ...g.add.map(x => ({...x, _new:true}))].sort(reqSort);
    all.forEach((x, i) => {
      const ref = doc(db, COL_REQ, x.id);
      if(x._new) batch.update(ref, { truckId:g.tid, status:"Dijadwalkan", urutan:i+1 });
      else if((x.urutan||0) !== i+1) batch.update(ref, { urutan:i+1 });
    });
  });
  await batch.commit();
  toast(`${plan.length} unit dijadwalkan otomatis`);
}
$("#btnAuto")?.addEventListener("click", autoRoute);

function workOrderText(t, stops){
  const est = stops.filter(r => r.status !== "Selesai").reduce((s,r) => s + Number(r.liter||0), 0);
  const muatan = Number(t.muatanAktual ?? 0);
  const driverLink = buildDriverDailyLink(t.id, state.date);
  const lines = [
    "PERINTAH KERJA FUEL TRUCK",
    `${t.nomor}${t.plat ? " ("+t.plat+")" : ""} · Driver: ${t.driver} ${t.hp || ""}`,
    `Tanggal: ${fmtDate(state.date)}${state.shift!=="Semua" ? " · Shift "+state.shift : ""}`,
    `Kapasitas: ${L(t.kapasitas)} · Muatan Aktual: ${L(muatan)} · Estimasi Pendistribusian: ${L(est)} (${stops.length} titik)`,
    `Link Update Driver (${state.date}): ${driverLink}`,
    ""
  ];
  stops.forEach((r,i) => {
    lines.push(`${i+1}. [${r.shift}] ${r.jam} | Yonyou: ${r.noYonyou || "-"} | ${r.lokasi} · Block ${r.block} | Unit ${r.unit} | ${L(r.liter)} (${r.status})`);
    lines.push(`   Op: ${r.operator} · Asisten: ${r.asisten} (${r.divisi}) ${r.kontak} · Approval: ${r.approvalStatus || "-"}`);
  });
  return lines.join("\n");
}

function printWorkOrderDocument(t, stops){
  const est = stops.filter(r => r.status !== "Selesai").reduce((s,r) => s + Number(r.liter||0), 0);
  const muatan = Number(t.muatanAktual ?? 0);
  const w = window.open("", "_blank", "width=920,height=720");
  if(!w) return toast("Izinkan pop-up browser untuk mencetak perintah kerja.");

  const rowsHtml = stops.map((r, i) => `
    <tr>
      <td style="text-align:center">${i + 1}</td>
      <td>${esc(r.noYonyou || "-")}</td>
      <td>${esc(r.shift)} · ${esc(r.jam)}</td>
      <td><b>${esc(r.lokasi)}</b> · Block ${esc(r.block)}</td>
      <td><b>${esc(r.unit)}</b><br><small>${esc(r.jenisUnit || "-")}</small></td>
      <td>${esc(r.operator)}</td>
      <td>${esc(r.asisten)}<br><small>${esc(r.divisi)}</small></td>
      <td style="text-align:right"><b>${Number(r.liter||0).toLocaleString("id-ID")}</b></td>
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

function printBpsDocument(items){
  if(!items || !items.length) return;
  const first = items[0];
  const ap = getApprovalByDivisi(first.divisi);
  const totalLiter = items.reduce((s, r) => s + Number(r.liter || 0), 0);
  const w = window.open("", "_blank", "width=920,height=740");
  if(!w) return toast("Izinkan pop-up browser untuk mencetak BPS.");

  const minRows = Math.max(5, items.length);
  let rowsHtml = "";
  for(let i = 0; i < minRows; i++){
    const r = items[i];
    if(r){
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

function truckOptions(sel, r){
  return `<option value="">— pilih fuel truck —</option>` + trucks.filter(usable).map(t => {
    const sisa = (Number(t.kapasitas)||0) - totalPlannedLoad(t.id, r.shift);
    return `<option value="${esc(t.id)}" ${t.id===sel?"selected":""}>${esc(t.nomor)} · ${esc(t.driver)} · sisa kap ${esc(L(sisa))}</option>`;
  }).join("");
}

function renderRouteContent(activeKl){
  if($("#dateLabel")){
    $("#dateLabel").textContent = `${fmtDate(state.date)} (${state.shift==="Semua" ? "semua shift" : "shift " + state.shift}) · Korlap: ${activeKl.nama}`;
  }
  const all = dayReqs(true);
  const live = all.filter(r => r.status !==

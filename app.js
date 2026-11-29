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

/* ---------- Persiapan Sesi / Akun Approver (Siap Disambungkan ke Fitur Login) ---------- */
const APPROVER_SESSION_KEY = "bbm_active_approver";
function getActiveApprover(){
  try {
    return JSON.parse(sessionStorage.getItem(APPROVER_SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const LOKASI = ["F1","F2","F3","F4","F5"];
const SHIFTS = ["Pagi","Siang","Malam"];
const sIdx = s => { const i = SHIFTS.indexOf(s); return i < 0 ? 9 : i; };
const L = n => Number(n || 0).toLocaleString("id-ID") + " L";

function today(){
  const d = new Date();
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
  return new Date(y,m-1,d).toLocaleDateString("id-ID",{day:"numeric",month:"short"});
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

let requests = [], trucks = [], approvals = [], assistants = [];
const state = {
  date: today(),
  shift: "Semua",
  selectedReqIds: new Set(),
  approvalSelectedIds: new Set(),
  lastShareLink: "",
  lastShareText: "",
  lastShareWaUrl: "",
  lastShareTargetName: ""
};

function seg(el, name, items, checked){
  if(!el) return;
  el.innerHTML = items.map((v,i) =>
    `<input type="radio" name="${name}" id="${name}-${i}" value="${esc(v)}" ${v===checked?"checked":""}><label for="${name}-${i}">${esc(v)}</label>`
  ).join("");
}
seg($("#seg-shift"), "shift", SHIFTS, "Pagi");
seg($("#seg-rshift"), "rshift", ["Semua", ...SHIFTS], "Semua");
if($("#t-area")) $("#t-area").insertAdjacentHTML("beforeend", LOKASI.map(l => `<option>${l}</option>`).join(""));

/* ---------- Parsing Hash & Parameter Link Khusus Approval ---------- */
function parseHashRoute(){
  const raw = (location.hash || "#form").replace(/^#/, "");
  const [pathPart, queryPart = ""] = raw.split("?");
  const tab = pathPart || "form";
  const params = new URLSearchParams(queryPart);
  const codesParam = (params.get("codes") || "").split(",").map(s => s.trim()).filter(Boolean);
  const batchParam = (params.get("batch") || "").trim();
  const divParam = (params.get("divisi") || "").trim();
  return { tab, codesParam, batchParam, divParam };
}

const TABS = ["form","rute","master","armada","approval"];
function showTab(){
  const { tab } = parseHashRoute();
  const active = TABS.includes(tab) ? tab : "form";
  TABS.forEach(t => {
    const el = $("#view-" + t);
    if(el) el.hidden = t !== active;
  });
  document.querySelectorAll("nav.tabs a").forEach(a => {
    if(a.dataset.tab === active) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  if(active === "approval") renderApprovalView();
}
window.addEventListener("hashchange", showTab);
showTab();

/* ---------- Multi-Unit Rows ---------- */
const unitRowsBody = $("#unitRowsBody");
function createUnitRow(prefill = {}){
  if(!unitRowsBody) return;
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input class="mono u-unit" placeholder="DT-114" value="${esc(prefill.unit||"")}" required></td>
    <td><input class="u-op" placeholder="Nama operator" value="${esc(prefill.operator||"")}" required></td>
    <td><input type="number" min="1" step="1" class="mono u-liter" placeholder="250" value="${esc(prefill.liter||"")}" required></td>
    <td>
      <select class="u-lok">
        ${LOKASI.map(l => `<option value="${l}" ${prefill.lokasi===l?"selected":""}>${l}</option>`).join("")}
      </select>
    </td>
    <td><input class="mono u-block" placeholder="C12 / PK-3" value="${esc(prefill.block||"")}" required></td>
    <td><input type="time" class="mono u-jam" value="${esc(prefill.jam||"07:30")}" required></td>
    <td><input class="u-cat" placeholder="Opsional" value="${esc(prefill.catatan||"")}"></td>
    <td><button type="button" class="btn sm ghost danger u-del" title="Hapus baris">✕</button></td>
  `;
  tr.querySelector(".u-del").addEventListener("click", () => {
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
function updateUnitSummary(){
  if(!unitRowsBody) return;
  const rows = [...unitRowsBody.querySelectorAll("tr")];
  const sum = rows.reduce((acc, tr) => acc + Number(tr.querySelector(".u-liter").value || 0), 0);
  if($("#unitCount")) $("#unitCount").textContent = rows.length;
  if($("#totalLiter")) $("#totalLiter").textContent = L(sum);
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

function renderSelectOptions(){
  const divSel = $("#f-divisi");
  const asDivSel = $("#as-divisi");
  const prevDiv = divSel ? divSel.value : "";

  const allDivs = [...new Set([
    ...approvals.map(a => a.divisi),
    ...assistants.map(a => a.divisi)
  ].filter(Boolean))].sort((a,b) => a.localeCompare(b, "id"));

  if(divSel){
    divSel.innerHTML = `<option value="">— pilih divisi —</option>` +
      allDivs.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    if(allDivs.includes(prevDiv)) divSel.value = prevDiv;
  }

  if(asDivSel){
    const prevAsDiv = asDivSel.value;
    asDivSel.innerHTML = `<option value="">— pilih divisi —</option>` +
      allDivs.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
    if(allDivs.includes(prevAsDiv)) asDivSel.value = prevAsDiv;
  }

  renderAssistantDropdown();
  renderApprovalBanner();
}

function renderAssistantDropdown(){
  const div = $("#f-divisi")?.value || "";
  const asSel = $("#f-asisten");
  if(!asSel) return;
  const prevAs = asSel.value;
  const list = assistants.filter(a => !div || a.divisi === div);
  asSel.innerHTML = `<option value="">— pilih asisten / mandor —</option>` +
    list.map(a => `<option value="${esc(a.nama)}" data-kontak="${esc(a.kontak||"")}" data-divisi="${esc(a.divisi||"")}">${esc(a.nama)} (${esc(a.role||"Asisten")})</option>`).join("");
  if(list.some(a => a.nama === prevAs)) asSel.value = prevAs;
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
      `<span>Divisi <b>${esc(div)}</b> belum punya data approver di tab <b>Master &amp; Approval</b>.</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  }
}

$("#f-divisi")?.addEventListener("change", () => {
  renderAssistantDropdown();
  renderApprovalBanner();
  if($("#f-kontak")) $("#f-kontak").value = "";
});

$("#f-asisten")?.addEventListener("change", e => {
  const opt = e.target.selectedOptions[0];
  if(!opt) return;
  const kontak = opt.dataset.kontak || "";
  if(kontak && $("#f-kontak")) $("#f-kontak").value = kontak;
  const div = opt.dataset.divisi || "";
  if(div && $("#f-divisi") && !$("#f-divisi").value){
    $("#f-divisi").value = div;
    renderApprovalBanner();
  }
});

/* ---------- Submit Request ---------- */
const reqForm = $("#reqForm");
if($("#f-tanggal")) $("#f-tanggal").value = today();

reqForm?.addEventListener("reset", () => {
  setTimeout(() => {
    if($("#f-tanggal")) $("#f-tanggal").value = today();
    if(unitRowsBody){
      unitRowsBody.innerHTML = "";
      createUnitRow();
    }
    renderApprovalBanner();
    if($("#formMsg")) $("#formMsg").textContent = "";
  }, 0);
});

function makeKode(tgl, idx){
  const ymd = (tgl || today()).replace(/-/g,"").slice(2);
  const rnd = Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,"0");
  return `BBM-${ymd}-${rnd}-${idx + 1}`;
}

reqForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const fd = new FormData(reqForm);
  const tanggal = String(fd.get("tanggal") || "").trim();
  const divisi = String(fd.get("divisi") || "").trim();
  const asisten = String(fd.get("asisten") || "").trim();
  const kontak = String(fd.get("kontak") || "").trim();
  const shift = String(fd.get("shift") || "").trim();

  const rows = unitRowsBody ? [...unitRowsBody.querySelectorAll("tr")] : [];
  const unitItems = [];
  for(let i = 0; i < rows.length; i++){
    const tr = rows[i];
    const item = {
      unit: tr.querySelector(".u-unit").value.trim().toUpperCase(),
      operator: tr.querySelector(".u-op").value.trim(),
      liter: Number(tr.querySelector(".u-liter").value),
      lokasi: tr.querySelector(".u-lok").value.trim(),
      block: tr.querySelector(".u-block").value.trim(),
      jam: tr.querySelector(".u-jam").value.trim(),
      catatan: tr.querySelector(".u-cat").value.trim()
    };
    if(!item.unit || !item.operator || !(item.liter > 0) || !item.lokasi || !item.block || !item.jam){
      if($("#formMsg")){
        $("#formMsg").style.color = "var(--bad)";
        $("#formMsg").textContent = `Lengkapi data wajib pada baris unit ke-${i + 1}.`;
      }
      return;
    }
    unitItems.push(item);
  }

  const missing = [];
  if(!tanggal) missing.push("tanggal");
  if(!divisi) missing.push("divisi");
  if(!asisten) missing.push("asisten/mandor");
  if(!kontak) missing.push("nomor kontak");
  if(!shift) missing.push("shift");
  if(missing.length){
    if($("#formMsg")){
      $("#formMsg").style.color = "var(--bad)";
      $("#formMsg").textContent = "Lengkapi: " + missing.join(", ") + ".";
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
      truckId: "",
      urutan: 0,
      createdAt
    });
  });

  const btn = $("#btnSubmit");
  if(btn) btn.disabled = true;
  try {
    await batch.commit();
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

/* ---------- Recent List ---------- */
function truckById(id){ return trucks.find(t => t.id === id); }

function renderRecent(){
  const el = $("#recent");
  if(!el) return;
  const list = [...requests].sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 12);
  if(!list.length){
    el.innerHTML = `<li class="empty" style="display:block">Belum ada permintaan masuk.</li>`;
    return;
  }
  el.innerHTML = list.map(r => {
    const t = truckById(r.truckId);
    const apChipClass = r.approvalStatus === "Disetujui" ? "st-Approved" : (r.approvalStatus === "Ditolak" ? "st-Ditolak" : "st-Pending");
    return `<li>
      <span class="r1"><span class="mono">${esc(r.unit)}</span> · ${esc(L(r.liter))}</span>
      <span style="display:flex;gap:4px;align-items:center">
        <span class="chip ${apChipClass}">${esc(r.approvalStatus || "Menunggu Approval")}</span>
        <span class="chip st-${esc(r.status)}">${esc(r.status)}</span>
      </span>
      <span class="r2">${esc(fmtShort(r.tanggal))} · ${esc(r.shift)} ${esc(r.jam)} · <span class="loc">${esc(r.lokasi)}</span> ${esc(r.block)} · ${esc(r.asisten)} (${esc(r.divisi)})${t ? ` · <b>${esc(t.nomor)}</b>` : ""}</span>
    </li>`;
  }).join("");
}

/* ---------- Route & Approval ---------- */
const rDate = $("#r-date");
if(rDate){
  rDate.value = state.date;
  rDate.addEventListener("change", () => { state.date = rDate.value || today(); renderRoute(); });
}
$("#seg-rshift")?.addEventListener("change", e => { state.shift = e.target.value; renderRoute(); });

function dayReqs(includeBatal){
  return requests.filter(r =>
    r.tanggal === state.date &&
    (state.shift === "Semua" || r.shift === state.shift) &&
    (includeBatal || r.status !== "Batal")
  );
}
function reqSort(a, b){
  return sIdx(a.shift) - sIdx(b.shift) ||
    String(a.jam).localeCompare(String(b.jam)) ||
    String(a.lokasi).localeCompare(String(b.lokasi)) ||
    String(a.block).localeCompare(String(b.block), "id", { numeric: true });
}
function stopSort(a, b){
  return sIdx(a.shift) - sIdx(b.shift) ||
    (a.urutan || 0) - (b.urutan || 0) ||
    String(a.jam).localeCompare(String(b.jam));
}
const usable = t => t.status !== "Perbaikan";
function loadOf(tid, shift){
  return requests.filter(r => r.tanggal===state.date && r.truckId===tid && r.status!=="Batal" && (!shift || r.shift===shift))
    .reduce((s,r) => s + Number(r.liter||0), 0);
}

function resolveApproverName(reqItem){
  const activeAcc = getActiveApprover();
  if(activeAcc && (activeAcc.nama || activeAcc.name)) return activeAcc.nama || activeAcc.name;
  const ap = reqItem ? getApprovalByDivisi(reqItem.divisi) : null;
  if(ap && ap.approverNama) return ap.approverNama;
  if(reqItem && reqItem.approverNama) return reqItem.approverNama;
  return "Approver Divisi";
}

async function setApproval(reqId, approvalStatus){
  const r = requests.find(x => x.id === reqId);
  const actorName = resolveApproverName(r);
  try {
    await updateDoc(doc(db, COL_REQ, reqId), {
      approvalStatus,
      approvedBy: actorName,
      approvalAt: new Date().toISOString()
    });
    toast(`Status approval diubah ke ${approvalStatus} (${actorName})`);
  } catch(e){ toast("Gagal update approval: " + e.message); }
}

async function bulkSetApproval(reqIds, approvalStatus){
  if(!reqIds.length) return;
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();

  reqIds.forEach(id => {
    const r = requests.find(x => x.id === id);
    const actorName = resolveApproverName(r);
    batch.update(doc(db, COL_REQ, id), {
      approvalStatus,
      approvedBy: actorName,
      approvalAt: nowIso
    });
  });

  try {
    await batch.commit();
    toast(`${reqIds.length} item diupdate ke "${approvalStatus}"`);
  } catch(e){
    toast("Gagal update batch approval: " + e.message);
  }
}

/* ---------- Pembuatan Link Khusus List Approval & Pesan Rekap WA ---------- */
function buildApprovalLink(items){
  const codes = items.map(r => r.kode || r.id).filter(Boolean);
  const base = `${location.origin}${location.pathname}`;
  return `${base}#approval?codes=${encodeURIComponent(codes.join(","))}`;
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
    lines.push(`${idx + 1}. [${r.kode || r.id}] Unit *${r.unit}* · ${L(r.liter)} · ${r.lokasi} Blok ${r.block} (${r.jam}) · Asisten: ${r.asisten}`);
  });

  lines.push("");
  lines.push("*Klik link khusus untuk memproses list ini:*");
  lines.push(link);

  return lines.join("\n");
}

function generateApprovalShare(items){
  if(!items.length){
    toast("Pilih minimal 1 permintaan untuk diajukan approval.");
    return;
  }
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
          <b>Paket Approval Terpilih:</b> <span class="mono">${selectedItems.length}</span> unit (${esc(L(selTotalL))})
          ${selectedItems.length ? `<button type="button" class="btn primary sm" id="btnBuatLinkTerpilih" style="margin-left:8px">Buat Link &amp; Rekap WA (${selectedItems.length})</button>` : ""}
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
  try {
    if(!truckId){
      await updateDoc(doc(db, COL_REQ, reqId), { truckId:"", status:"Menunggu", urutan:0 });
      return;
    }
    const max = requests.filter(x => x.tanggal===r.tanggal && x.truckId===truckId && x.shift===r.shift)
      .reduce((m,x) => Math.max(m, x.urutan||0), 0);
    await updateDoc(doc(db, COL_REQ, reqId), { truckId, status:"Dijadwalkan", urutan:max+1 });
  } catch(e){ toast("Gagal menjadwalkan: " + e.message); }
}

async function autoRoute(){
  const pool = trucks.filter(usable);
  if(!pool.length) return toast("Tambahkan fuel truck berstatus Aktif terlebih dahulu.");
  const pending = dayReqs(false).filter(r => (!r.truckId || !truckById(r.truckId)) && r.approvalStatus !== "Ditolak").sort(reqSort);
  if(!pending.length) return toast("Tidak ada permintaan yang perlu diatur rutenya.");

  const load = {};
  const key = (t,s) => t + "|" + s;
  pool.forEach(t => SHIFTS.forEach(s => { load[key(t.id,s)] = loadOf(t.id, s); }));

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
  const tot = stops.reduce((s,r) => s + Number(r.liter||0), 0);
  const lines = [
    "PERINTAH KERJA FUEL TRUCK",
    `${t.nomor}${t.plat ? " ("+t.plat+")" : ""} · Driver: ${t.driver} ${t.hp || ""}`,
    `Tanggal: ${fmtDate(state.date)}${state.shift!=="Semua" ? " · Shift "+state.shift : ""}`,
    `Total: ${L(tot)} · ${stops.length} titik`,
    ""
  ];
  stops.forEach((r,i) => {
    lines.push(`${i+1}. [${r.shift}] ${r.jam} | ${r.lokasi} · Block ${r.block} | Unit ${r.unit} | ${L(r.liter)}`);
    lines.push(`   Op: ${r.operator} · Asisten: ${r.asisten} (${r.divisi}) ${r.kontak} · Approval: ${r.approvalStatus || "-"}`);
  });
  return lines.join("\n");
}

function truckOptions(sel, r){
  return `<option value="">— pilih fuel truck —</option>` + trucks.filter(usable).map(t => {
    const sisa = (Number(t.kapasitas)||0) - loadOf(t.id, r.shift);
    return `<option value="${esc(t.id)}" ${t.id===sel?"selected":""}>${esc(t.nomor)} · ${esc(t.driver)}${t.area ? " · "+esc(t.area) : ""} · sisa ${esc(L(sisa))}</option>`;
  }).join("");
}

function renderRoute(){
  if($("#dateLabel")){
    $("#dateLabel").textContent = fmtDate(state.date) + (state.shift==="Semua" ? " · semua shift" : " · shift " + state.shift);
  }
  const all = dayReqs(true);
  const live = all.filter(r => r.status !== "Batal");
  const un = live.filter(r => !r.truckId || !truckById(r.truckId)).sort(reqSort);
  const done = live.filter(r => r.status === "Selesai");

  if($("#stats")){
    $("#stats").innerHTML = `
      <div class="stat"><span class="label">Permintaan</span><b>${live.length}</b></div>
      <div class="stat"><span class="label">Total BBM</span><b>${esc(L(live.reduce((s,r)=>s+Number(r.liter||0),0)))}</b></div>
      <div class="stat ${un.length?"alert":""}"><span class="label">Belum dijadwalkan</span><b>${un.length}</b></div>
      <div class="stat"><span class="label">Selesai diisi</span><b>${done.length}</b></div>
    `;
  }

  renderApprovalShareBox();

  if($("#unassigned")){
    if(!un.length){
      $("#unassigned").innerHTML = `<div class="empty">Tidak ada permintaan yang menunggu penjadwalan untuk filter ini.</div>`;
    } else {
      $("#unassigned").innerHTML = `<div class="tablewrap"><table>
        <thead><tr>
          <th style="width:32px" title="Pilih untuk diajukan approval"><input type="checkbox" id="chkAllUnassigned"></th>
          <th>Shift · Jam</th><th>Lokasi · Block</th><th>Unit</th><th style="text-align:right">Liter</th><th>Asisten &amp; Divisi</th><th>Approval Divisi</th><th>Aksi Approval</th><th>Fuel Truck</th>
        </tr></thead>
        <tbody>${un.map(r => {
          const ap = getApprovalByDivisi(r.divisi);
          const checked = state.selectedReqIds.has(r.id) ? "checked" : "";
          return `<tr>
            <td><input type="checkbox" data-pick-req="${esc(r.id)}" ${checked}></td>
            <td><b>${esc(r.shift)}</b><br><span class="mono">${esc(r.jam)}</span></td>
            <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
            <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">Op: ${esc(r.operator)}</span></td>
            <td class="num">${esc(L(r.liter))}</td>
            <td><b>${esc(r.asisten)}</b><br><span class="muted">${esc(r.divisi)} · <span class="mono">${esc(r.kontak)}</span></span></td>
            <td>
              <select data-ap="${esc(r.id)}" aria-label="Status approval">
                <option value="Menunggu Approval" ${(r.approvalStatus||"Menunggu Approval")==="Menunggu Approval"?"selected":""}>Menunggu Approval</option>
                <option value="Disetujui" ${r.approvalStatus==="Disetujui"?"selected":""}>Disetujui</option>
                <option value="Ditolak" ${r.approvalStatus==="Ditolak"?"selected":""}>Ditolak</option>
              </select>
              <div class="muted">${ap ? "Approver: " + esc(ap.approverNama) : "Belum ada approver"}</div>
            </td>
            <td><button type="button" class="btn sm" data-share-single="${esc(r.id)}">Link &amp; WA</button></td>
            <td><select data-assign="${esc(r.id)}">${truckOptions("", r)}</select></td>
          </tr>`;
        }).join("")}</tbody></table></div>`;
    }
  }

  const cards = [];
  const idle = [];
  trucks.forEach(t => {
    const stops = live.filter(r => r.truckId === t.id).sort(stopSort);
    if(!stops.length){ if(usable(t)) idle.push(t); return; }
    const tot = stops.reduce((a,r) => a + Number(r.liter||0), 0);
    const kap = Number(t.kapasitas) || 0;
    const pct = kap ? Math.min(100, Math.round(tot / kap * 100)) : 0;
    const txt = workOrderText(t, stops);
    const wa = waNum(t.hp);
    cards.push(`<article class="truck">
      <div class="truck-head">
        <span class="ftno">${esc(t.nomor)}</span>
        <div class="drv"><b>${esc(t.driver)}</b><span>${esc(t.hp)}${t.plat ? " · "+esc(t.plat) : ""}</span></div>
        <span class="chip st-${esc(t.status||"Aktif")}">${esc(t.status||"Aktif")}</span>
        <div class="gauge">
          <div class="bar"><i class="${tot>kap&&kap?"over":""}" style="width:${pct}%"></i></div>
          <div class="txt"><span>Muatan ${esc(L(tot))}</span><span>Kapasitas ${kap ? esc(L(kap)) : "-"}</span></div>
        </div>
      </div>
      <ol class="stops">${stops.map((r,i) => `
        <li class="${r.status==="Selesai"?"done":""}">
          <span class="no">${i+1}</span>
          <div>
            <div class="s1"><span class="jam">${esc(r.jam)}</span><span class="loc">${esc(r.lokasi)}</span><span class="mono">Block ${esc(r.block)}</span><span class="mono"><b>${esc(r.unit)}</b></span><span class="lit">${esc(L(r.liter))}</span></div>
            <div class="s2">Op <b>${esc(r.operator)}</b> · ${esc(r.asisten)} (${esc(r.divisi)}) · <span class="chip ${r.approvalStatus==="Disetujui"?"st-Approved":"st-Pending"}">${esc(r.approvalStatus||"Menunggu Approval")}</span></div>
          </div>
          <div class="stop-act">
            <button type="button" class="btn sm ghost" data-unassign="${esc(r.id)}">Lepas</button>
            <button type="button" class="btn sm" data-done="${esc(r.id)}" data-val="${r.status==="Selesai"?"Dijadwalkan":"Selesai"}">${r.status==="Selesai"?"✓ Selesai":"Selesai"}</button>
          </div>
        </li>`).join("")}</ol>
      <div class="truck-foot">
        <button type="button" class="btn primary sm" data-copy="${esc(t.id)}">Salin perintah kerja</button>
        ${wa ? `<a class="btn sm" href="https://wa.me/${esc(wa)}?text=${esc(encodeURIComponent(txt))}" target="_blank" rel="noopener">Kirim WA driver</a>` : ""}
      </div>
    </article>`);
  });
  if($("#routeCards")) $("#routeCards").innerHTML = cards.join("") || `<div class="empty">Belum ada rute aktif untuk tanggal ini.</div>`;
  if($("#idleTrucks")) $("#idleTrucks").innerHTML = idle.length ? "Tersedia tanpa rute: " + idle.map(t => `<b>${esc(t.nomor)}</b> (${esc(t.driver)})`).join(", ") : "";
  window.__wo = Object.fromEntries(trucks.map(t => [t.id, () => workOrderText(t, live.filter(r => r.truckId === t.id).sort(stopSort))]));
}

/* ---------- Tampilan Khusus #approval (Batch Approve, Pilih Item & Filter Divisi) ---------- */
function getTargetedApprovalItems(){
  const { codesParam, batchParam, divParam } = parseHashRoute();
  if(codesParam.length){
    const setCodes = new Set(codesParam);
    return requests.filter(r => setCodes.has(r.kode) || setCodes.has(r.id)).sort(reqSort);
  }
  if(batchParam){
    return requests.filter(r => r.batchId === batchParam).sort(reqSort);
  }
  if(divParam){
    return requests.filter(r => (r.divisi || "").toLowerCase() === divParam.toLowerCase()).sort(reqSort);
  }
  return requests.filter(r => (r.approvalStatus || "Menunggu Approval") === "Menunggu Approval").sort(reqSort);
}

function renderApprovalView(){
  const view = $("#view-approval");
  if(!view) return;

  const { codesParam, batchParam, divParam } = parseHashRoute();
  const items = getTargetedApprovalItems();
  const validIds = new Set(items.map(r => r.id));
  state.approvalSelectedIds = new Set([...state.approvalSelectedIds].filter(id => validIds.has(id)));

  const activeAcc = getActiveApprover();
  const first = items[0] || {};
  const ap = first.divisi ? getApprovalByDivisi(first.divisi) : null;
  const totalLiter = items.reduce((s, r) => s + Number(r.liter || 0), 0);
  const pickedIds = items.filter(r => state.approvalSelectedIds.has(r.id)).map(r => r.id);
  const allItemIds = items.map(r => r.id);

  let modeLabel = "Semua item Menunggu Approval";
  if(codesParam.length) modeLabel = `Link Khusus (${codesParam.length} item terpilih)`;
  else if(batchParam) modeLabel = `Paket Batch: ${batchParam}`;
  else if(divParam) modeLabel = `Divisi: ${divParam}`;

  view.innerHTML = `
    <div class="card" style="padding:16px">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px">
        <div>
          <h2 style="margin:0 0 4px">Persetujuan Permintaan BBM</h2>
          <div class="muted">
            Mode: <b>${esc(modeLabel)}</b>
            ${first.divisi ? ` · Divisi: <b>${esc(first.divisi)}</b>` : ""}
            ${ap ? ` · Approver Divisi: <b>${esc(ap.approverNama)}</b>` : ""}
          </div>
          <div class="muted" style="margin-top:2px">
            Akun aktif: <b>${esc((activeAcc && (activeAcc.nama || activeAcc.name)) || (ap && ap.approverNama) || "Mode Link Approver")}</b>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <button type="button" class="btn primary sm" id="btnApprovePicked" data-ids="${esc(pickedIds.join(","))}" ${!pickedIds.length?"disabled":""}>Setujui Terpilih (${pickedIds.length})</button>
          <button type="button" class="btn sm ghost danger" id="btnRejectPicked" data-ids="${esc(pickedIds.join(","))}" ${!pickedIds.length?"disabled":""}>Tolak Terpilih (${pickedIds.length})</button>
          <button type="button" class="btn primary sm" id="btnApproveAllList" data-ids="${esc(allItemIds.join(","))}" ${!allItemIds.length?"disabled":""}>Setujui Semua (${allItemIds.length})</button>
          <button type="button" class="btn sm ghost danger" id="btnRejectAllList" data-ids="${esc(allItemIds.join(","))}" ${!allItemIds.length?"disabled":""}>Tolak Semua</button>
          <a class="btn sm ghost" href="#rute">Ke Rute &amp; Perintah Kerja</a>
        </div>
      </div>

      <div style="margin-top:12px;margin-bottom:12px">
        <b>Total Volume List Ini:</b> <span class="mono">${esc(L(totalLiter))}</span> · <b>Jumlah Baris:</b> <span class="mono">${items.length}</span>
      </div>

      ${!items.length
        ? `<div class="empty">Tidak ada item permintaan yang cocok dengan link/filter approval ini.</div>`
        : `<div class="tablewrap"><table>
            <thead><tr>
              <th style="width:32px"><input type="checkbox" id="chkAllApprovalList" ${pickedIds.length === items.length && items.length > 0 ? "checked" : ""}></th>
              <th>Kode</th><th>Tanggal · Shift · Jam</th><th>Lokasi · Block</th><th>Unit &amp; Operator</th><th style="text-align:right">Liter</th><th>Asisten &amp; Divisi</th><th>Status Approval</th><th>Aksi</th>
            </tr></thead>
            <tbody>${items.map(r => {
              const st = r.approvalStatus || "Menunggu Approval";
              const chipCls = st === "Disetujui" ? "st-Approved" : (st === "Ditolak" ? "st-Ditolak" : "st-Pending");
              const apDiv = getApprovalByDivisi(r.divisi);
              const isPicked = state.approvalSelectedIds.has(r.id) ? "checked" : "";
              return `<tr>
                <td><input type="checkbox" data-pick-ap="${esc(r.id)}" ${isPicked}></td>
                <td class="mono">${esc(r.kode || r.id)}</td>
                <td>${esc(fmtShort(r.tanggal))} · <b>${esc(r.shift)}</b> <span class="mono">${esc(r.jam)}</span></td>
                <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
                <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">Op: ${esc(r.operator)}</span></td>
                <td class="num">${esc(L(r.liter))}</td>
                <td>
                  <b>${esc(r.asisten)}</b><br>
                  <span class="muted">${esc(r.divisi)}${apDiv ? ` · Approver: ${esc(apDiv.approverNama)}` : ""}</span>
                </td>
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

document.addEventListener("change", async e => {
  const pick = e.target.closest("[data-pick-req]");
  if(pick){
    if(pick.checked) state.selectedReqIds.add(pick.dataset.pickReq);
    else state.selectedReqIds.delete(pick.dataset.pickReq);
    renderApprovalShareBox();
    return;
  }
  if(e.target && e.target.id === "chkAllUnassigned"){
    const liveUn = dayReqs(false).filter(r => !r.truckId || !truckById(r.truckId));
    if(e.target.checked) liveUn.forEach(r => state.selectedReqIds.add(r.id));
    else liveUn.forEach(r => state.selectedReqIds.delete(r.id));
    renderRoute();
    return;
  }
  const pickAp = e.target.closest("[data-pick-ap]");
  if(pickAp){
    if(pickAp.checked) state.approvalSelectedIds.add(pickAp.dataset.pickAp);
    else state.approvalSelectedIds.delete(pickAp.dataset.pickAp);
    renderApprovalView();
    return;
  }
  if(e.target && e.target.id === "chkAllApprovalList"){
    const items = getTargetedApprovalItems();
    if(e.target.checked) items.forEach(r => state.approvalSelectedIds.add(r.id));
    else items.forEach(r => state.approvalSelectedIds.delete(r.id));
    renderApprovalView();
    return;
  }
  const asSel = e.target.closest("[data-assign]");
  if(asSel) return assign(asSel.dataset.assign, asSel.value);
  const apSel = e.target.closest("[data-ap]");
  if(apSel) return setApproval(apSel.dataset.ap, apSel.value);
});

document.addEventListener("click", async e => {
  const b = e.target.closest("button");
  if(!b) return;

  if(b.dataset.shareSingle){
    const item = requests.find(x => x.id === b.dataset.shareSingle);
    if(item) generateApprovalShare([item]);
  }
  else if(b.id === "btnBuatLinkTerpilih"){
    const live = dayReqs(false).sort(reqSort);
    const items = live.filter(r => state.selectedReqIds.has(r.id));
    generateApprovalShare(items);
  }
  else if(b.id === "btnBersihkanPilihan"){
    state.selectedReqIds.clear();
    renderRoute();
  }
  else if(b.id === "btnSalinLinkApproval"){
    if(state.lastShareLink){
      await navigator.clipboard.writeText(state.lastShareLink);
      toast("Link approval disalin");
    }
  }
  else if(b.id === "btnSalinRekapWA"){
    if(state.lastShareText){
      await navigator.clipboard.writeText(state.lastShareText);
      toast("Pesan rekap WA disalin");
    }
  }
  else if(b.dataset.apBtn){
    await setApproval(b.dataset.apBtn, b.dataset.apVal);
  }
  else if(b.id === "btnApprovePicked" || b.id === "btnRejectPicked"){
    const ids = (b.dataset.ids || "").split(",").map(s => s.trim()).filter(Boolean);
    const val = b.id === "btnApprovePicked" ? "Disetujui" : "Ditolak";
    await bulkSetApproval(ids, val);
    state.approvalSelectedIds.clear();
    renderApprovalView();
  }
  else if(b.id === "btnApproveAllList" || b.id === "btnRejectAllList"){
    const ids = (b.dataset.ids || "").split(",").map(s => s.trim()).filter(Boolean);
    const val = b.id === "btnApproveAllList" ? "Disetujui" : "Ditolak";
    await bulkSetApproval(ids, val);
    state.approvalSelectedIds.clear();
    renderApprovalView();
  }
  else if(b.dataset.unassign) assign(b.dataset.unassign, "");
  else if(b.dataset.done){
    await updateDoc(doc(db, COL_REQ, b.dataset.done), { status: b.dataset.val });
  }
  else if(b.dataset.copy){
    const fn = window.__wo && window.__wo[b.dataset.copy];
    if(fn){ await navigator.clipboard.writeText(fn()); toast("Perintah kerja disalin"); }
  }
  else if(b.dataset.delAp){
    await deleteDoc(doc(db, COL_APPROVALS, b.dataset.delAp));
    toast("Data approval divisi dihapus");
  }
  else if(b.dataset.delAs){
    await deleteDoc(doc(db, COL_ASSISTANTS, b.dataset.delAs));
    toast("Data asisten/mandor dihapus");
  }
  else if(b.dataset.delTruck){
    await deleteDoc(doc(db, COL_TRUCKS, b.dataset.delTruck));
    toast("Fuel truck dihapus");
  }
});

/* ---------- Master & Approval Forms ---------- */
$("#approvalForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const divisi = f.divisi.value.trim();
  const approverNama = f.approverNama.value.trim();
  const jabatan = f.jabatan.value.trim();
  const kontak = f.kontak.value.trim();
  if(!divisi || !approverNama) return;
  const docId = divisi.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await setDoc(doc(db, COL_APPROVALS, docId), { divisi, approverNama, jabatan, kontak });
  f.reset();
  if($("#apMsg")) $("#apMsg").textContent = `Tersimpan: ${divisi} → ${approverNama}`;
  toast("Approval divisi tersimpan");
});

$("#assistantForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const divisi = f.divisi.value.trim();
  const nama = f.nama.value.trim();
  const role = f.role.value.trim();
  const kontak = f.kontak.value.trim();
  if(!divisi || !nama || !kontak) return;
  const ref = doc(collection(db, COL_ASSISTANTS));
  await setDoc(ref, { divisi, nama, role, kontak });
  f.reset();
  if($("#asMsg")) $("#asMsg").textContent = `Tersimpan: ${nama} (${divisi})`;
  toast("Asisten/mandor tersimpan");
});

$("#btnSeedMaster")?.addEventListener("click", async () => {
  const batch = writeBatch(db);
  const sampleDivs = [
    { id:"divisi-1", divisi:"Divisi I", approverNama:"Hendra Wijaya", jabatan:"Askep Divisi I", kontak:"081234567801" },
    { id:"divisi-2", divisi:"Divisi II", approverNama:"Rudi Hartono", jabatan:"Askep Divisi II", kontak:"081234567802" }
  ];
  sampleDivs.forEach(d => batch.set(doc(db, COL_APPROVALS, d.id), {
    divisi:d.divisi, approverNama:d.approverNama, jabatan:d.jabatan, kontak:d.kontak
  }));
  const sampleAs = [
    { divisi:"Divisi I", nama:"Agus Setiawan", role:"Asisten", kontak:"081290001101" },
    { divisi:"Divisi I", nama:"Dedi Kurniawan", role:"Mandor", kontak:"081290001102" },
    { divisi:"Divisi II", nama:"Eko Prasetyo", role:"Asisten", kontak:"081290001103" }
  ];
  sampleAs.forEach(a => batch.set(doc(collection(db, COL_ASSISTANTS)), a));
  await batch.commit();
  toast("Contoh data Divisi, Approval & Asisten ditambahkan");
});

function renderMasterTables(){
  if($("#approvalTable")){
    $("#approvalTable").innerHTML = approvals.length
      ? `<table><thead><tr><th>Divisi</th><th>Approver</th><th>Kontak</th><th></th></tr></thead><tbody>${
          approvals.map(a => `<tr>
            <td><b>${esc(a.divisi)}</b></td>
            <td>${esc(a.approverNama)}<br><span class="muted">${esc(a.jabatan||"")}</span></td>
            <td class="mono">${esc(a.kontak||"-")}</td>
            <td><button type="button" class="btn sm ghost danger" data-del-ap="${esc(a.id)}">Hapus</button></td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada data approval per divisi.</div>`;
  }

  if($("#assistantTable")){
    $("#assistantTable").innerHTML = assistants.length
      ? `<table><thead><tr><th>Nama</th><th>Divisi</th><th>Kontak</th><th></th></tr></thead><tbody>${
          assistants.map(a => `<tr>
            <td><b>${esc(a.nama)}</b> <span class="muted">(${esc(a.role||"Asisten")})</span></td>
            <td>${esc(a.divisi)}</td>
            <td class="mono">${esc(a.kontak)}</td>
            <td><button type="button" class="btn sm ghost danger" data-del-as="${esc(a.id)}">Hapus</button></td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada data asisten / mandor.</div>`;
  }
}

/* ---------- Fleet Form & Table ---------- */
$("#truckForm")?.addEventListener("submit", async e => {
  e.preventDefault();
  const f = e.target;
  const nomor = f.nomor.value.trim().toUpperCase();
  const plat = f.plat.value.trim().toUpperCase();
  const driver = f.driver.value.trim();
  const hp = f.hp.value.trim();
  const kapasitas = Number(f.kapasitas.value);
  const area = f.area.value.trim();
  const status = f.status.value.trim() || "Aktif";
  const catatan = f.catatan.value.trim();
  if(!nomor || !driver || !hp || !(kapasitas > 0)) return;
  await setDoc(doc(db, COL_TRUCKS, nomor), { nomor, plat, driver, hp, kapasitas, area, status, catatan });
  f.reset();
  toast("Fuel truck tersimpan");
});

function renderTrucks(){
  if(!$("#truckTable")) return;
  $("#truckTable").innerHTML = trucks.length
    ? `<table><thead><tr><th>No. FT</th><th>Plat</th><th>Driver</th><th>HP</th><th style="text-align:right">Kapasitas</th><th>Area</th><th>Status</th><th></th></tr></thead><tbody>${
        trucks.map(t => `<tr>
          <td class="mono"><b>${esc(t.nomor)}</b></td>
          <td class="mono">${esc(t.plat||"-")}</td>
          <td>${esc(t.driver)}</td>
          <td class="mono">${esc(t.hp)}</td>
          <td class="num">${esc(L(t.kapasitas))}</td>
          <td>${t.area ? `<span class="loc">${esc(t.area)}</span>` : `<span class="muted">Semua</span>`}</td>
          <td><span class="chip st-${esc(t.status||"Aktif")}">${esc(t.status||"Aktif")}</span></td>
          <td><button type="button" class="btn sm ghost danger" data-del-truck="${esc(t.id)}">Hapus</button></td>
        </tr>`).join("")
      }</tbody></table>`
    : `<div class="empty">Belum ada fuel truck terdaftar.</div>`;
}

/* ---------- Realtime Firestore Listeners ---------- */
function renderAll(){
  renderSelectOptions();
  renderRecent();
  renderRoute();
  renderMasterTables();
  renderTrucks();
  const { tab } = parseHashRoute();
  if(tab === "approval") renderApprovalView();
}

onSnapshot(collection(db, COL_REQ), snap => {
  requests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if($("#conn")) $("#conn").textContent = "● Tersambung · Firebase";
  renderAll();
}, err => {
  if($("#conn")) $("#conn").textContent = "Error koneksi";
  const b = $("#banner");
  if(b){
    b.hidden = false;
    b.textContent = "Periksa firebase-config.js atau aturan Firestore: " + err.message;
  }
});

onSnapshot(collection(db, COL_TRUCKS), snap => {
  trucks = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderAll();
});

onSnapshot(collection(db, COL_APPROVALS), snap => {
  approvals = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderAll();
});

onSnapshot(collection(db, COL_ASSISTANTS), snap => {
  assistants = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderAll();
});

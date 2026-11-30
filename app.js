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

/* ---------- Manajemen Sesi Login Approver ---------- */
const APPROVER_SESSION_KEY = "bbm_active_approver";
function getActiveApprover(){
  try {
    return JSON.parse(sessionStorage.getItem(APPROVER_SESSION_KEY) || "null");
  } catch {
    return null;
  }
}
function setActiveApprover(acc){
  if(!acc) sessionStorage.removeItem(APPROVER_SESSION_KEY);
  else sessionStorage.setItem(APPROVER_SESSION_KEY, JSON.stringify(acc));
}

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

let requests = [], trucks = [], approvals = [], assistants = [];
let isDbReady = false;

const state = {
  date: tomorrow(),
  shift: "Semua",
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

/* ---------- Parsing Hash & Kontrol Akses Khusus Approver ---------- */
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
  const activeAcc = getActiveApprover();
  // Jika URL di #approval atau sedang login sebagai approver, kunci tampilan hanya di #approval
  const isApprovalLocked = (tab === "approval") || Boolean(activeAcc);
  const active = isApprovalLocked ? "approval" : (TABS.includes(tab) ? tab : "form");

  if(isApprovalLocked && tab !== "approval"){
    history.replaceState(null, "", "#approval");
  }

  const navEl = $("#mainTabs");
  if(navEl) navEl.hidden = isApprovalLocked;

  const subEl = $("#brandSub");
  if(subEl){
    subEl.textContent = isApprovalLocked
      ? "Portal Persetujuan Permintaan BBM · Akses Khusus Approver Divisi"
      : "Permintaan multi-unit per asisten/mandor · Database pilihan & approval divisi · Rute fuel truck";
  }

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

/* ---------- Multi-Unit Rows ---------- */
const unitRowsBody = $("#unitRowsBody");
function updateUnitSummary(){
  if(!unitRowsBody) return;
  const rows = [...unitRowsBody.querySelectorAll("tr")];
  const sum = rows.reduce((acc, tr) => acc + Number(tr.querySelector(".u-liter")?.value || 0), 0);
  if($("#unitCount")) $("#unitCount").textContent = rows.length;
  if($("#totalLiter")) $("#totalLiter").textContent = L(sum);
}

function createUnitRow(prefill = {}){
  if(!unitRowsBody) return;
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input class="mono u-unit" placeholder="DT-114" value="${esc(prefill.unit||"")}" required></td>
    <td>
      <select class="u-jenis">
        ${JENIS_UNIT.map(j => `<option value="${esc(j)}" ${prefill.jenisUnit===j?"selected":""}>${esc(j)}</option>`).join("")}
      </select>
    </td>
    <td><input class="u-op" placeholder="Nama operator" value="${esc(prefill.operator||"")}" required></td>
    <td><input type="number" min="1" step="1" class="mono u-liter" placeholder="250" value="${esc(prefill.liter||"")}" required></td>
    <td>
      <select class="u-lok">
        ${LOKASI.map(l => `<option value="${l}" ${prefill.lokasi===l?"selected":""}>${l}</option>`).join("")}
      </select>
    </td>
    <td><input class="mono u-block" placeholder="C12 / PK-3" value="${esc(prefill.block||"")}" required></td>
    <td><input type="time" class="mono u-jam" value="${esc(prefill.jam||"07:30")}" required></td>
    <td><input class="u-cat" placeholder="Keterangan pekerjaan" value="${esc(prefill.catatan||"")}"></td>
    <td><button type="button" class="btn sm ghost danger u-del" title="Hapus baris">✕</button></td>
  `;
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
      `<span>Divisi <b>${esc(div)}</b> belum punya data approver di tab <b>Master &amp; Approval</b>.</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  }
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

$("#f-divisi")?.addEventListener("change", () => {
  renderAssistantDropdown();
  renderApprovalBanner();
  if($("#f-kontak")) $("#f-kontak").value = "";
});

$("#f-asisten")?.addEventListener("change", e => {
  const opt = e.target.selectedOptions?.[0];
  if(!opt) return;
  const kontak = opt.dataset.kontak || "";
  if(kontak && $("#f-kontak")) $("#f-kontak").value = kontak;
  const div = opt.dataset.divisi || "";
  if(div && $("#f-divisi") && !$("#f-divisi").value){
    $("#f-divisi").value = div;
    renderApprovalBanner();
  }
});

/* ---------- Submit Request (Wajib Minimal H+1 / Besok) ---------- */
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
    if(unitRowsBody){
      unitRowsBody.innerHTML = "";
      createUnitRow();
    }
    renderApprovalBanner();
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
  const fd = new FormData(reqForm);
  const tanggal = String(fd.get("tanggal") || "").trim();
  const divisi = String(fd.get("divisi") || "").trim();
  const asisten = String(fd.get("asisten") || "").trim();
  const kontak = String(fd.get("kontak") || "").trim();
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
      unit: (tr.querySelector(".u-unit")?.value || "").trim().toUpperCase(),
      jenisUnit: (tr.querySelector(".u-jenis")?.value || "Heavy Equipment").trim(),
      operator: (tr.querySelector(".u-op")?.value || "").trim(),
      liter: Number(tr.querySelector(".u-liter")?.value),
      lokasi: (tr.querySelector(".u-lok")?.value || "").trim(),
      block: (tr.querySelector(".u-block")?.value || "").trim(),
      jam: (tr.querySelector(".u-jam")?.value || "").trim(),
      catatan: (tr.querySelector(".u-cat")?.value || "").trim()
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
    state.lastSubmittedBatchId = batchId;
    const btnBps = $("#btnPrintLastBps");
    if(btnBps) btnBps.hidden = false;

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

/* ---------- Recent List ---------- */
function truckById(id){ return trucks.find(t => t.id === id); }

function renderRecent(){
  const el = $("#recent");
  if(!el) return;
  const list = [...requests].sort((a,b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))).slice(0, 12);
  if(!list.length){
    el.innerHTML = `<li class="empty" style="display:block">Belum ada permintaan masuk.</li>`;
    return;
  }
  el.innerHTML = list.map(r => {
    const t = truckById(r.truckId);
    const apChipClass = r.approvalStatus === "Disetujui" ? "st-Approved" : (r.approvalStatus === "Ditolak" ? "st-Ditolak" : "st-Pending");
    return `<li>
      <span class="r1"><span class="mono">${esc(r.unit)}</span> · ${esc(L(r.liter))}</span>
      <span style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
        <span class="chip ${apChipClass}">${esc(r.approvalStatus || "Menunggu Approval")}</span>
        <span class="chip st-${esc(r.status)}">${esc(r.status)}</span>
        <button type="button" class="btn sm ghost" data-print-bps-batch="${esc(r.batchId || r.id)}">Print BPS</button>
      </span>
      <span class="r2">${esc(fmtShort(r.tanggal))} · ${esc(r.shift)} ${esc(r.jam)} · <span class="loc">${esc(r.lokasi)}</span> ${esc(r.block)} · ${esc(r.asisten)} (${esc(r.divisi)})${t ? ` · <b>${esc(t.nomor)}</b>` : ""}</span>
    </li>`;
  }).join("");
}

/* ---------- Route & Approval ---------- */
const rDate = $("#r-date");
if(rDate){
  rDate.value = state.date;
  rDate.addEventListener("change", () => { state.date = rDate.value || tomorrow(); renderRoute(); });
}
$("#seg-rshift")?.addEventListener("change", e => {
  if(e.target?.value){ state.shift = e.target.value; renderRoute(); }
});

function dayReqs(includeBatal){
  return requests.filter(r =>
    r.tanggal === state.date &&
    (state.shift === "Semua" || r.shift === state.shift) &&
    (includeBatal || r.status !== "Batal")
  );
}
const usable = t => t.status !== "Perbaikan";
function loadOf(tid, shift){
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
    if(!activeAcc){
      toast("Silakan login akun approver terlebih dahulu.");
      return;
    }
    if(!canApproveItem(r, activeAcc)){
      toast(`Akun Anda (${activeAcc.divisi}) tidak berwenang untuk divisi ${r?.divisi || "-"}.`);
      return;
    }
  }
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

async function bulkSetApproval(reqIds, approvalStatus, requireSession = false){
  if(!reqIds.length) return;
  const activeAcc = getActiveApprover();
  if(requireSession && !activeAcc){
    toast("Silakan login akun approver terlebih dahulu.");
    return;
  }

  const validIds = requireSession
    ? reqIds.filter(id => canApproveItem(requests.find(x => x.id === id), activeAcc))
    : reqIds;

  if(!validIds.length){
    toast(`Tidak ada item yang sesuai dengan divisi akun Anda (${activeAcc?.divisi || "-"}).`);
    return;
  }

  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();

  validIds.forEach(id => {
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
    toast(`${validIds.length} item diupdate ke "${approvalStatus}"`);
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
    lines.push(`${idx + 1}. [${r.kode || r.id}] Unit *${r.unit}* (${r.jenisUnit || "-"}) · ${L(r.liter)} · ${r.lokasi} Blok ${r.block} (${r.jam}) · Asisten: ${r.asisten}`);
  });

  lines.push("");
  lines.push("*Klik link khusus untuk login & memproses list ini:*");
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
  if(!pool.length) return toast("Tambahkan fuel truck berstatus Aktif/Standby terlebih dahulu.");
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
    lines.push(`${i+1}. [${r.shift}] ${r.jam} | ${r.lokasi} · Block ${r.block} | Unit ${r.unit} (${r.jenisUnit || "-"}) | ${L(r.liter)}`);
    lines.push(`   Op: ${r.operator} · Asisten: ${r.asisten} (${r.divisi}) ${r.kontak} · Approval: ${r.approvalStatus || "-"}`);
  });
  return lines.join("\n");
}

/* ---------- PRINT OUT 1: PERINTAH KERJA RUTE FUEL TRUCK ---------- */
function printWorkOrderDocument(t, stops){
  const tot = stops.reduce((s,r) => s + Number(r.liter||0), 0);
  const w = window.open("", "_blank", "width=900,height=700");
  if(!w) return toast("Izinkan pop-up browser untuk mencetak perintah kerja.");

  const rowsHtml = stops.map((r, i) => `
    <tr>
      <td style="text-align:center">${i + 1}</td>
      <td>${esc(r.shift)} · ${esc(r.jam)}</td>
      <td><b>${esc(r.lokasi)}</b> · Block ${esc(r.block)}</td>
      <td><b>${esc(r.unit)}</b><br><small>${esc(r.jenisUnit || "-")}</small></td>
      <td>${esc(r.operator)}</td>
      <td>${esc(r.asisten)}<br><small>${esc(r.divisi)}</small></td>
      <td style="text-align:right"><b>${Number(r.liter||0).toLocaleString("id-ID")}</b></td>
      <td>${esc(r.approvalStatus || "Menunggu Approval")}</td>
      <td></td>
    </tr>
  `).join("");

  w.document.write(`<!doctype html>
  <html lang="id"><head><meta charset="utf-8"><title>Perintah Kerja ${esc(t.nomor)}</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;margin:20px}
    h2{margin:0 0 4px;font-size:16px;text-transform:uppercase}
    .meta{width:100%;border-collapse:collapse;margin:10px 0 14px}
    .meta td{padding:3px 6px;vertical-align:top}
    table.grid{width:100%;border-collapse:collapse;margin-bottom:18px}
    table.grid th,table.grid td{border:1px solid #222;padding:6px 7px;vertical-align:top}
    table.grid th{background:#e8eef5;text-align:left}
    .sign{width:100%;border-collapse:collapse;margin-top:24px;text-align:center}
    .sign td{width:33.3%;padding:6px}
    .box{height:60px}
    @media print{@page{margin:12mm}}
  </style></head><body>
    <h2>PERINTAH KERJA DISTRIBUSI BBM · FUEL TRUCK</h2>
    <table class="meta">
      <tr>
        <td style="width:160px"><b>No. Fuel Truck / Plat</b></td><td>: ${esc(t.nomor)} ${t.plat ? `(${esc(t.plat)})` : ""}</td>
        <td style="width:150px"><b>Hari / Tanggal</b></td><td>: ${esc(fmtDate(state.date))}</td>
      </tr>
      <tr>
        <td><b>Nama Driver / HP</b></td><td>: ${esc(t.driver)} (${esc(t.hp || "-")})</td>
        <td><b>Shift</b></td><td>: ${esc(state.shift)}</td>
      </tr>
      <tr>
        <td><b>Kapasitas Tangki</b></td><td>: ${esc(L(t.kapasitas))}</td>
        <td><b>Total Muatan Rute</b></td><td>: <b>${esc(L(tot))}</b> (${stops.length} titik)</td>
      </tr>
    </table>

    <table class="grid">
      <thead>
        <tr>
          <th style="width:32px;text-align:center">No</th>
          <th style="width:85px">Shift / Jam</th>
          <th style="width:120px">Lokasi / Block</th>
          <th style="width:110px">No. Unit</th>
          <th style="width:110px">Operator</th>
          <th style="width:130px">Asisten / Divisi</th>
          <th style="width:75px;text-align:right">Qty (L)</th>
          <th style="width:95px">Status Approval</th>
          <th style="width:80px">Paraf Penerima</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
        <tr>
          <td colspan="6" style="text-align:right"><b>TOTAL BBM DIALOKASIKAN</b></td>
          <td style="text-align:right"><b>${Number(tot).toLocaleString("id-ID")} L</b></td>
          <td colspan="2"></td>
        </tr>
      </tbody>
    </table>

    <table class="sign">
      <tr>
        <td>Dibuat Oleh (Warehouse / Dispatcher),<div class="box"></div>( ________________________ )</td>
        <td>Driver Fuel Truck,<div class="box"></div>( ${esc(t.driver)} )</td>
        <td>Diperiksa Oleh,<div class="box"></div>( ________________________ )</td>
      </tr>
    </table>
    <script>window.onload = function(){ window.print(); };<\/script>
  </body></html>`);
  w.document.close();
}

/* ---------- PRINT OUT 2: FORMAT BON PERMINTAAN SOLAR (BPS) ---------- */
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
          <td><b>${esc(r.unit)}</b></td>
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
          <th style="width:120px">No Unit</th>
          <th style="width:150px">Jenis Unit</th>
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
          <th style="width:32px" title="Pilih untuk diajukan approval / print BPS"><input type="checkbox" id="chkAllUnassigned"></th>
          <th>Shift · Jam</th><th>Lokasi · Block</th><th>Unit &amp; Jenis</th><th style="text-align:right">Liter</th><th>Asisten &amp; Divisi</th><th>Approval Divisi</th><th>Aksi</th><th>Fuel Truck</th>
        </tr></thead>
        <tbody>${un.map(r => {
          const ap = getApprovalByDivisi(r.divisi);
          const checked = state.selectedReqIds.has(r.id) ? "checked" : "";
          return `<tr>
            <td><input type="checkbox" data-pick-req="${esc(r.id)}" ${checked}></td>
            <td><b>${esc(r.shift)}</b><br><span class="mono">${esc(r.jam)}</span></td>
            <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
            <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">${esc(r.jenisUnit || "-")} · Op: ${esc(r.operator)}</span></td>
            <td class="num">${esc(L(r.liter))}</td>
            <td><b>${esc(r.asisten)}</b><br><span class="muted">${esc(r.divisi)} · <span class="mono">${esc(r.kontak)}</span></span></td>
            <td>
              <span class="chip ${r.approvalStatus==="Disetujui"?"st-Approved":(r.approvalStatus==="Ditolak"?"st-Ditolak":"st-Pending")}">${esc(r.approvalStatus || "Menunggu Approval")}</span>
              <div class="muted">${ap ? "Approver: " + esc(ap.approverNama) : "Belum ada approver"}</div>
            </td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm" data-share-single="${esc(r.id)}">Link &amp; WA</button>
              <button type="button" class="btn sm ghost" data-print-bps-single="${esc(r.id)}">BPS</button>
            </td>
            <td><select data-assign="${esc(r.id)}">${truckOptions("", r)}</select></td>
          </tr>`;
        }).join("")}</tbody></table></div>`;
    }
  }

  const cards = [];
  const idle = [];
  const broken = [];
  trucks.forEach(t => {
    if(t.status === "Perbaikan"){
      broken.push(t);
    }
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
      <div class="truck-foot" style="flex-wrap:wrap">
        <button type="button" class="btn primary sm" data-print-wo="${esc(t.id)}">Print Perintah Kerja</button>
        <button type="button" class="btn sm" data-copy="${esc(t.id)}">Salin teks</button>
        ${wa ? `<a class="btn sm" href="https://wa.me/${esc(wa)}?text=${esc(encodeURIComponent(txt))}" target="_blank" rel="noopener">Kirim WA driver</a>` : ""}
      </div>
    </article>`);
  });
  if($("#routeCards")) $("#routeCards").innerHTML = cards.join("") || `<div class="empty">Belum ada rute aktif untuk tanggal ini.</div>`;
  if($("#idleTrucks")){
    const parts = [];
    if(idle.length) parts.push("Tersedia tanpa rute: " + idle.map(t => `<b>${esc(t.nomor)}</b> (${esc(t.driver)})`).join(", "));
    if(broken.length) parts.push("Perbaikan / Workshop: " + broken.map(t => `<b>${esc(t.nomor)}</b> (masuk: ${esc(fmtShort(t.workshopDate))}${t.workshopNote ? " · " + esc(t.workshopNote) : ""})`).join(", "));
    $("#idleTrucks").innerHTML = parts.join(" &nbsp;|&nbsp; ");
  }
  window.__wo = Object.fromEntries(trucks.map(t => [t.id, () => workOrderText(t, live.filter(r => r.truckId === t.id).sort(stopSort))]));
  window.__woStops = Object.fromEntries(trucks.map(t => [t.id, live.filter(r => r.truckId === t.id).sort(stopSort)]));
}

/* ---------- Tampilan Khusus #approval (Wajib Login Akun Approver, Terisolasi dari Menu Lain) ---------- */
function getTargetedApprovalItems(){
  if(!isDbReady && !requests.length) return [];
  const { codesParam, batchParam, divParam } = parseHashRoute();
  if(codesParam.length){
    const setCodes = new Set(codesParam.map(c => c.toUpperCase()));
    return requests.filter(r =>
      setCodes.has(String(r.kode || "").trim().toUpperCase()) ||
      setCodes.has(String(r.id || "").trim().toUpperCase())
    ).sort(reqSort);
  }
  if(batchParam){
    return requests.filter(r => String(r.batchId || "").trim() === batchParam).sort(reqSort);
  }
  if(divParam){
    return requests.filter(r => (r.divisi || "").toLowerCase() === divParam.toLowerCase()).sort(reqSort);
  }
  const activeAcc = getActiveApprover();
  if(activeAcc){
    return requests.filter(r => canApproveItem(r, activeAcc) && (r.approvalStatus || "Menunggu Approval") === "Menunggu Approval").sort(reqSort);
  }
  return requests.filter(r => (r.approvalStatus || "Menunggu Approval") === "Menunggu Approval").sort(reqSort);
}

function renderApprovalView(){
  const view = $("#view-approval");
  if(!view) return;

  if(!isDbReady && !requests.length){
    view.innerHTML = `<div class="card" style="padding:16px"><div class="empty">Memuat data dari Firebase…</div></div>`;
    return;
  }

  const { codesParam, batchParam, divParam } = parseHashRoute();
  const items = getTargetedApprovalItems();
  const first = items[0] || {};
  const suggestedDiv = divParam || first.divisi || "";
  const activeAcc = getActiveApprover();

  // Gerbang Login Akun Approver
  if(!activeAcc){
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

  // Filter hanya item yang sesuai divisi akun login
  const authorizedItems = items.filter(r => canApproveItem(r, activeAcc));
  const validAuthorizedIds = new Set(authorizedItems.map(r => r.id));
  state.approvalSelectedIds = new Set([...state.approvalSelectedIds].filter(id => validAuthorizedIds.has(id)));

  const totalLiter = authorizedItems.reduce((s, r) => s + Number(r.liter || 0), 0);
  const pickedIds = authorizedItems.filter(r => state.approvalSelectedIds.has(r.id)).map(r => r.id);
  const allAuthorizedIds = authorizedItems.map(r => r.id);

  let modeLabel = `Antrean Divisi ${activeAcc.divisi}`;
  if(codesParam.length) modeLabel = `Link Khusus (${authorizedItems.length} item divisi Anda)`;
  else if(batchParam) modeLabel = `Paket Batch: ${batchParam}`;
  else if(divParam) modeLabel = `Divisi: ${divParam}`;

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
          <button type="button" class="btn primary sm" id="btnApprovePicked" data-ids="${esc(pickedIds.join(","))}" ${!pickedIds.length?"disabled":""}>Setujui Terpilih (${pickedIds.length})</button>
          <button type="button" class="btn sm ghost danger" id="btnRejectPicked" data-ids="${esc(pickedIds.join(","))}" ${!pickedIds.length?"disabled":""}>Tolak Terpilih (${pickedIds.length})</button>
          <button type="button" class="btn primary sm" id="btnApproveAllList" data-ids="${esc(allAuthorizedIds.join(","))}" ${!allAuthorizedIds.length?"disabled":""}>Setujui Semua (${allAuthorizedIds.length})</button>
          <button type="button" class="btn sm ghost danger" id="btnRejectAllList" data-ids="${esc(allAuthorizedIds.join(","))}" ${!allAuthorizedIds.length?"disabled":""}>Tolak Semua</button>
        </div>
      </div>

      <div style="margin-top:12px"></div>

      ${!authorizedItems.length
        ? `<div class="empty">Tidak ada item permintaan untuk divisi <b>${esc(activeAcc.divisi)}</b> pada halaman ini.</div>`
        : `<div class="tablewrap"><table>
            <thead><tr>
              <th style="width:32px"><input type="checkbox" id="chkAllApprovalList" ${pickedIds.length === authorizedItems.length && authorizedItems.length > 0 ? "checked" : ""}></th>
              <th>Kode</th><th>Tanggal · Shift · Jam</th><th>Lokasi · Block</th><th>Unit &amp; Operator</th><th style="text-align:right">Liter</th><th>Asisten &amp; Divisi</th><th>Status Approval</th><th>Aksi</th>
            </tr></thead>
            <tbody>${authorizedItems.map(r => {
              const st = r.approvalStatus || "Menunggu Approval";
              const chipCls = st === "Disetujui" ? "st-Approved" : (st === "Ditolak" ? "st-Ditolak" : "st-Pending");
              const isPicked = state.approvalSelectedIds.has(r.id) ? "checked" : "";
              return `<tr>
                <td><input type="checkbox" data-pick-ap="${esc(r.id)}" ${isPicked}></td>
                <td class="mono">${esc(r.kode || r.id)}</td>
                <td>${esc(fmtShort(r.tanggal))} · <b>${esc(r.shift)}</b> <span class="mono">${esc(r.jam)}</span></td>
                <td><span class="loc">${esc(r.lokasi)}</span> <span class="mono">${esc(r.block)}</span></td>
                <td class="mono"><b>${esc(r.unit)}</b><br><span class="muted">${esc(r.jenisUnit || "-")} · Op: ${esc(r.operator)}</span></td>
                <td class="num">${esc(L(r.liter))}</td>
                <td>
                  <b>${esc(r.asisten)}</b><br>
                  <span class="muted">${esc(r.divisi)}</span>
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

document.addEventListener("submit", e => {
  if(e.target && e.target.id === "approverLoginForm"){
    e.preventDefault();
    const apId = $("#login-ap-id")?.value || "";
    const userInput = ($("#login-ap-user")?.value || "").trim().toLowerCase();
    const pinInput = ($("#login-ap-pin")?.value || "").trim();
    const acc = approvals.find(a => a.id === apId);
    const msg = $("#loginApMsg");
    if(!acc){
      if(msg) msg.textContent = "Pilih akun divisi.";
      return;
    }
    if(!acc.username || !acc.pin){
      if(msg) msg.textContent = "Username/PIN akun divisi ini belum diatur di Master & Approval.";
      return;
    }
    if(String(acc.username).trim().toLowerCase() !== userInput || String(acc.pin).trim() !== pinInput){
      if(msg) msg.textContent = "Username atau PIN / Password salah.";
      return;
    }
    setActiveApprover({
      id: acc.id,
      divisi: acc.divisi,
      approverNama: acc.approverNama,
      jabatan: acc.jabatan || ""
    });
    toast(`Berhasil login sebagai ${acc.approverNama} (${acc.divisi})`);
    showTab();
  }
});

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
    const activeAcc = getActiveApprover();
    const items = getTargetedApprovalItems().filter(r => canApproveItem(r, activeAcc));
    if(e.target.checked) items.forEach(r => state.approvalSelectedIds.add(r.id));
    else items.forEach(r => state.approvalSelectedIds.delete(r.id));
    renderApprovalView();
    return;
  }
  const asSel = e.target.closest("[data-assign]");
  if(asSel) return assign(asSel.dataset.assign, asSel.value);
});

document.addEventListener("click", async e => {
  const b = e.target.closest("button");
  if(!b) return;

  if(b.id === "btnLogoutApprover"){
    setActiveApprover(null);
    state.approvalSelectedIds.clear();
    toast("Anda telah keluar dari akun approver");
    renderApprovalView();
  }
  else if(b.dataset.shareSingle){
    const item = requests.find(x => x.id === b.dataset.shareSingle);
    if(item) generateApprovalShare([item]);
  }
  else if(b.id === "btnBuatLinkTerpilih"){
    const live = dayReqs(false).sort(reqSort);
    const items = live.filter(r => state.selectedReqIds.has(r.id));
    generateApprovalShare(items);
  }
  else if(b.id === "btnPrintBpsTerpilih"){
    const live = dayReqs(false).sort(reqSort);
    const items = live.filter(r => state.selectedReqIds.has(r.id));
    printBpsDocument(items);
  }
  else if(b.dataset.printBpsSingle){
    const item = requests.find(x => x.id === b.dataset.printBpsSingle);
    if(item) printBpsDocument([item]);
  }
  else if(b.dataset.printBpsBatch){
    const key = b.dataset.printBpsBatch;
    const items = requests.filter(x => x.batchId === key || x.id === key).sort(reqSort);
    if(items.length) printBpsDocument(items);
  }
  else if(b.dataset.printWo){
    const t = truckById(b.dataset.printWo);
    const stops = (window.__woStops && window.__woStops[b.dataset.printWo]) || [];
    if(t) printWorkOrderDocument(t, stops);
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
    await setApproval(b.dataset.apBtn, b.dataset.apVal, true);
  }
  else if(b.id === "btnApprovePicked" || b.id === "btnRejectPicked"){
    const ids = (b.dataset.ids || "").split(",").map(s => s.trim()).filter(Boolean);
    const val = b.id === "btnApprovePicked" ? "Disetujui" : "Ditolak";
    await bulkSetApproval(ids, val, true);
    state.approvalSelectedIds.clear();
  }
  else if(b.id === "btnApproveAllList" || b.id === "btnRejectAllList"){
    const ids = (b.dataset.ids || "").split(",").map(s => s.trim()).filter(Boolean);
    const val = b.id === "btnApproveAllList" ? "Disetujui" : "Ditolak";
    await bulkSetApproval(ids, val, true);
    state.approvalSelectedIds.clear();
  }
  else if(b.dataset.unassign) assign(b.dataset.unassign, "");
  else if(b.dataset.done){
    await updateDoc(doc(db, COL_REQ, b.dataset.done), { status: b.dataset.val });
  }
  else if(b.dataset.copy){
    const fn = window.__wo && window.__wo[b.dataset.copy];
    if(fn){ await navigator.clipboard.writeText(fn()); toast("Perintah kerja disalin"); }
  }
  else if(b.dataset.editAp){
    const a = approvals.find(x => x.id === b.dataset.editAp);
    if(a){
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
  }
  else if(b.id === "btnCancelAp"){
    resetApprovalForm();
  }
  else if(b.dataset.delAp){
    await deleteDoc(doc(db, COL_APPROVALS, b.dataset.delAp));
    toast("Data approval divisi dihapus");
  }
  else if(b.dataset.editAs){
    const a = assistants.find(x => x.id === b.dataset.editAs);
    if(a){
      $("#as-edit-id").value = a.id;
      $("#as-divisi").value = a.divisi || "";
      $("#as-nama").value = a.nama || "";
      $("#as-role").value = a.role || "Asisten";
      $("#as-kontak").value = a.kontak || "";
      $("#asFormTitle").textContent = "Edit Data Asisten / Mandor";
      $("#btnSaveAs").textContent = "Perbarui asisten / mandor";
      $("#btnCancelAs").hidden = false;
      $("#as-nama").focus();
    }
  }
  else if(b.id === "btnCancelAs"){
    resetAssistantForm();
  }
  else if(b.dataset.delAs){
    await deleteDoc(doc(db, COL_ASSISTANTS, b.dataset.delAs));
    toast("Data asisten/mandor dihapus");
  }
  else if(b.dataset.editTruck){
    const t = trucks.find(x => x.id === b.dataset.editTruck);
    if(t){
      $("#t-nomor").value = t.nomor || "";
      $("#t-plat").value = t.plat || "";
      $("#t-driver").value = t.driver || "";
      $("#t-hp").value = t.hp || "";
      $("#t-kap").value = t.kapasitas || "";
      $("#t-area").value = t.area || "";
      $("#t-status").value = t.status || "Aktif";
      $("#t-workshop-date").value = t.workshopDate || "";
      $("#t-workshop-note").value = t.workshopNote || "";
      $("#t-catatan").value = t.catatan || "";
      toggleWorkshopFields();
      $("#btnTruckCancel").hidden = false;
      $("#t-nomor").focus();
    }
  }
  else if(b.id === "btnTruckCancel"){
    $("#truckForm")?.reset();
    toggleWorkshopFields();
    $("#btnTruckCancel").hidden = true;
  }
  else if(b.dataset.delTruck){
    await deleteDoc(doc(db, COL_TRUCKS, b.dataset.delTruck));
    toast("Fuel truck dihapus");
  }
});

/* ---------- Master & Approval Forms (Tambah & Edit) ---------- */
function resetApprovalForm(){
  const f = $("#approvalForm");
  if(!f) return;
  f.reset();
  if($("#ap-edit-id")) $("#ap-edit-id").value = "";
  if($("#apFormTitle")) $("#apFormTitle").textContent = "Akun Approval per Divisi";
  if($("#btnSaveAp")) $("#btnSaveAp").textContent = "Simpan akun approval";
  if($("#btnCancelAp")) $("#btnCancelAp").hidden = true;
}

function resetAssistantForm(){
  const f = $("#assistantForm");
  if(!f) return;
  f.reset();
  if($("#as-edit-id")) $("#as-edit-id").value = "";
  if($("#asFormTitle")) $("#asFormTitle").textContent = "Pilihan Asisten / Mandor";
  if($("#btnSaveAs")) $("#btnSaveAs").textContent = "Simpan asisten / mandor";
  if($("#btnCancelAs")) $("#btnCancelAs").hidden = true;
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
  if(!divisi || !approverNama || !username || !pin){
    toast("Lengkapi Divisi, Nama Approver, Username, dan PIN.");
    return;
  }
  const newDocId = divisi.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  await setDoc(doc(db, COL_APPROVALS, newDocId), { divisi, approverNama, jabatan, kontak, username, pin });
  if(editId && editId !== newDocId){
    await deleteDoc(doc(db, COL_APPROVALS, editId));
  }
  resetApprovalForm();
  if($("#apMsg")) $("#apMsg").textContent = `Tersimpan: ${divisi} → ${approverNama} (${username})`;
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
  if(!divisi || !nama || !kontak) return;

  if(editId){
    await setDoc(doc(db, COL_ASSISTANTS, editId), { divisi, nama, role, kontak });
  } else {
    await setDoc(doc(collection(db, COL_ASSISTANTS)), { divisi, nama, role, kontak });
  }
  resetAssistantForm();
  if($("#asMsg")) $("#asMsg").textContent = `Tersimpan: ${nama} (${divisi})`;
  toast("Data asisten/mandor tersimpan");
});

$("#btnSeedMaster")?.addEventListener("click", async () => {
  const batch = writeBatch(db);
  const sampleDivs = [
    { id:"divisi-1", divisi:"Divisi I", approverNama:"Hendra Wijaya", jabatan:"Askep Divisi I", kontak:"081234567801", username:"hendra.div1", pin:"1111" },
    { id:"divisi-2", divisi:"Divisi II", approverNama:"Rudi Hartono", jabatan:"Askep Divisi II", kontak:"081234567802", username:"rudi.div2", pin:"2222" }
  ];
  sampleDivs.forEach(d => batch.set(doc(db, COL_APPROVALS, d.id), {
    divisi:d.divisi, approverNama:d.approverNama, jabatan:d.jabatan, kontak:d.kontak, username:d.username, pin:d.pin
  }));
  const sampleAs = [
    { divisi:"Divisi I", nama:"Agus Setiawan", role:"Asisten", kontak:"081290001101" },
    { divisi:"Divisi I", nama:"Dedi Kurniawan", role:"Mandor", kontak:"081290001102" },
    { divisi:"Divisi II", nama:"Eko Prasetyo", role:"Asisten", kontak:"081290001103" }
  ];
  sampleAs.forEach(a => batch.set(doc(collection(db, COL_ASSISTANTS)), a));
  await batch.commit();
  toast("Contoh data Divisi, Akun Approval & Asisten ditambahkan");
});

function renderMasterTables(){
  if($("#approvalTable")){
    $("#approvalTable").innerHTML = approvals.length
      ? `<table><thead><tr><th>Divisi</th><th>Approver</th><th>Akun Login</th><th>Kontak</th><th>Aksi</th></tr></thead><tbody>${
          approvals.map(a => `<tr>
            <td><b>${esc(a.divisi)}</b></td>
            <td>${esc(a.approverNama)}<br><span class="muted">${esc(a.jabatan||"")}</span></td>
            <td class="mono">${esc(a.username || "-")}<br><span class="muted">${a.pin ? "PIN: ••••" : "Belum diatur"}</span></td>
            <td class="mono">${esc(a.kontak||"-")}</td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm ghost" data-edit-ap="${esc(a.id)}">Edit</button>
              <button type="button" class="btn sm ghost danger" data-del-ap="${esc(a.id)}">Hapus</button>
            </td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada data approval per divisi.</div>`;
  }

  if($("#assistantTable")){
    $("#assistantTable").innerHTML = assistants.length
      ? `<table><thead><tr><th>Nama</th><th>Divisi</th><th>Kontak</th><th>Aksi</th></tr></thead><tbody>${
          assistants.map(a => `<tr>
            <td><b>${esc(a.nama)}</b> <span class="muted">(${esc(a.role||"Asisten")})</span></td>
            <td>${esc(a.divisi)}</td>
            <td class="mono">${esc(a.kontak)}</td>
            <td style="white-space:nowrap">
              <button type="button" class="btn sm ghost" data-edit-as="${esc(a.id)}">Edit</button>
              <button type="button" class="btn sm ghost danger" data-del-as="${esc(a.id)}">Hapus</button>
            </td>
          </tr>`).join("")
        }</tbody></table>`
      : `<div class="empty">Belum ada data asisten / mandor.</div>`;
  }
}

/* ---------- Fleet Form & Table (Dengan Tanggal Masuk Workshop / Rusak) ---------- */
function toggleWorkshopFields(){
  const st = $("#t-status")?.value || "Aktif";
  const wrap = $("#wrapWorkshopDate");
  const inpDate = $("#t-workshop-date");
  if(!wrap) return;
  const isRepair = st === "Perbaikan";
  wrap.hidden = !isRepair;
  if(inpDate){
    inpDate.required = isRepair;
    if(isRepair && !inpDate.value) inpDate.value = today();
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
  const area = f.area.value.trim();
  const status = f.status.value.trim() || "Aktif";
  const workshopDate = status === "Perbaikan" ? (f.workshopDate?.value || "").trim() : "";
  const workshopNote = status === "Perbaikan" ? (f.workshopNote?.value || "").trim() : "";
  const catatan = f.catatan.value.trim();

  if(!nomor || !driver || !hp || !(kapasitas > 0)) return;
  if(status === "Perbaikan" && !workshopDate){
    toast("Isi tanggal masuk workshop / rusak untuk unit berstatus Perbaikan.");
    return;
  }

  await setDoc(doc(db, COL_TRUCKS, nomor), {
    nomor, plat, driver, hp, kapasitas, area, status, workshopDate, workshopNote, catatan
  });
  f.reset();
  toggleWorkshopFields();
  if($("#btnTruckCancel")) $("#btnTruckCancel").hidden = true;
  toast("Fuel truck tersimpan");
});

function renderTrucks(){
  if(!$("#truckTable")) return;
  $("#truckTable").innerHTML = trucks.length
    ? `<table><thead><tr><th>No. FT</th><th>Plat</th><th>Driver</th><th>HP</th><th style="text-align:right">Kapasitas</th><th>Area</th><th>Status &amp; Info Workshop</th><th>Aksi</th></tr></thead><tbody>${
        trucks.map(t => `<tr>
          <td class="mono"><b>${esc(t.nomor)}</b></td>
          <td class="mono">${esc(t.plat||"-")}</td>
          <td>${esc(t.driver)}</td>
          <td class="mono">${esc(t.hp)}</td>
          <td class="num">${esc(L(t.kapasitas))}</td>
          <td>${t.area ? `<span class="loc">${esc(t.area)}</span>` : `<span class="muted">Semua</span>`}</td>
          <td>
            <span class="chip st-${esc(t.status||"Aktif")}">${esc(t.status||"Aktif")}</span>
            ${t.status === "Perbaikan"
              ? `<div class="muted" style="margin-top:3px">Masuk workshop: <b>${esc(fmtShort(t.workshopDate))}</b>${t.workshopNote ? ` · ${esc(t.workshopNote)}` : ""}</div>`
              : ""
            }
          </td>
          <td style="white-space:nowrap">
            <button type="button" class="btn sm ghost" data-edit-truck="${esc(t.id)}">Edit</button>
            <button type="button" class="btn sm ghost danger" data-del-truck="${esc(t.id)}">Hapus</button>
          </td>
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
  if(tab === "approval" || getActiveApprover()) renderApprovalView();
}

onSnapshot(collection(db, COL_REQ), snap => {
  requests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  isDbReady = true;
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

showTab();

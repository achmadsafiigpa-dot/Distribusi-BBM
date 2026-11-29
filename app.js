import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FIREBASE_CONFIG } from "./firebase-config.js";

const app = initializeApp(FIREBASE_CONFIG);
const db = getFirestore(app);
const POWER_AUTOMATE_URL = "https://default35ed75962e7349299cb74f94d604fd.19.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/11/workflows/707295f4ec9248d5ad4023761c2d9ed8/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=WrmCSFw3K9PDLPIVBlQxqMcSxQ5nELeZlnmhNrrHa6U";
const COL_REQ = "requests";
const COL_TRUCKS = "trucks";
const COL_APPROVALS = "master_approvals";
const COL_ASSISTANTS = "master_assistants";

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
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, 3200);
}

let requests = [], trucks = [], approvals = [], assistants = [];
const state = { date: today(), shift: "Semua" };

function seg(el, name, items, checked){
  el.innerHTML = items.map((v,i) =>
    `<input type="radio" name="${name}" id="${name}-${i}" value="${esc(v)}" ${v===checked?"checked":""}><label for="${name}-${i}">${esc(v)}</label>`
  ).join("");
}
seg($("#seg-shift"), "shift", SHIFTS, "Pagi");
seg($("#seg-rshift"), "rshift", ["Semua", ...SHIFTS], "Semua");
$("#t-area").insertAdjacentHTML("beforeend", LOKASI.map(l => `<option>${l}</option>`).join(""));

const TABS = ["form","rute","master","armada"];
function showTab(){
  const h = location.hash.replace("#","");
  const tab = TABS.includes(h) ? h : "form";
  TABS.forEach(t => { $("#view-"+t).hidden = t !== tab; });
  document.querySelectorAll("nav.tabs a").forEach(a => {
    if(a.dataset.tab === tab) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
}
window.addEventListener("hashchange", showTab);
showTab();

/* ---------- Multi-Unit Rows ---------- */
const unitRowsBody = $("#unitRowsBody");
function createUnitRow(prefill = {}){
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
  const rows = [...unitRowsBody.querySelectorAll("tr")];
  const sum = rows.reduce((acc, tr) => acc + Number(tr.querySelector(".u-liter").value || 0), 0);
  $("#unitCount").textContent = rows.length;
  $("#totalLiter").textContent = L(sum);
}
createUnitRow();

$("#btnAddRow").addEventListener("click", () => createUnitRow());
$("#btnAdd3").addEventListener("click", () => {
  createUnitRow(); createUnitRow(); createUnitRow();
});

/* ---------- Sync Dropdown Options ---------- */
function getApprovalByDivisi(div){
  return approvals.find(a => (a.divisi || "").toLowerCase() === (div || "").toLowerCase());
}

function renderSelectOptions(){
  const divSel = $("#f-divisi");
  const asDivSel = $("#as-divisi");
  const prevDiv = divSel.value;

  const allDivs = [...new Set([
    ...approvals.map(a => a.divisi),
    ...assistants.map(a => a.divisi)
  ].filter(Boolean))].sort((a,b) => a.localeCompare(b, "id"));

  divSel.innerHTML = `<option value="">— pilih divisi —</option>` +
    allDivs.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("");
  if(allDivs.includes(prevDiv)) divSel.value = prevDiv;

  asDivSel.innerHTML = `<option value="">— pilih divisi —</option>` +
    allDivs.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("");

  renderAssistantDropdown();
  renderApprovalBanner();
}

function renderAssistantDropdown(){
  const div = $("#f-divisi").value;
  const asSel = $("#f-asisten");
  const prevAs = asSel.value;
  const list = assistants.filter(a => !div || a.divisi === div);
  asSel.innerHTML = `<option value="">— pilih asisten / mandor —</option>` +
    list.map(a => `<option value="${esc(a.nama)}" data-kontak="${esc(a.kontak||"")}" data-divisi="${esc(a.divisi||"")}">${esc(a.nama)} (${esc(a.role||"Asisten")})</option>`).join("");
  if(list.some(a => a.nama === prevAs)) asSel.value = prevAs;
}

function renderApprovalBanner(){
  const div = $("#f-divisi").value;
  const ap = getApprovalByDivisi(div);
  if(!div){
    $("#approvalInfo").innerHTML = `<span>Approver divisi: <b>—</b></span><span class="chip st-Pending">Status awal: Menunggu Approval</span>`;
    return;
  }
  if(ap){
    $("#approvalInfo").innerHTML =
      `<span>Approver <b>${esc(ap.divisi)}</b>: <b>${esc(ap.approverNama)}</b> ${ap.jabatan ? `(${esc(ap.jabatan)})` : ""} ${ap.kontak ? `<span class="mono">· ${esc(ap.kontak)}</span>` : ""}</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  } else {
    $("#approvalInfo").innerHTML =
      `<span>Divisi <b>${esc(div)}</b> belum punya data approver di tab <b>Master &amp; Approval</b>.</span>
       <span class="chip st-Pending">Menunggu Approval</span>`;
  }
}

$("#f-divisi").addEventListener("change", () => {
  renderAssistantDropdown();
  renderApprovalBanner();
  $("#f-kontak").value = "";
});

$("#f-asisten").addEventListener("change", e => {
  const opt = e.target.selectedOptions[0];
  if(!opt) return;
  const kontak = opt.dataset.kontak || "";
  if(kontak) $("#f-kontak").value = kontak;
  const div = opt.dataset.divisi || "";
  if(div && !$("#f-divisi").value){
    $("#f-divisi").value = div;
    renderApprovalBanner();
  }
});

/* ---------- Submit Request ---------- */
const reqForm = $("#reqForm");
$("#f-tanggal").value = today();

reqForm.addEventListener("reset", () => {
  setTimeout(() => {
    $("#f-tanggal").value = today();
    unitRowsBody.innerHTML = "";
    createUnitRow();
    renderApprovalBanner();
    $("#formMsg").textContent = "";
  }, 0);
});

function makeKode(tgl, idx){
  const ymd = (tgl || today()).replace(/-/g,"").slice(2);
  const rnd = Math.random().toString(36).slice(2,6).toUpperCase().padEnd(4,"0");
  return `BBM-${ymd}-${rnd}-${idx + 1}`;
}

reqForm.addEventListener("submit", async e => {
  e.preventDefault();
  
  const createdDocs = unitItems.map((u, idx) => {
  const kode = makeKode(tanggal, idx);
  const ref = doc(db, COL_REQ, kode);
  const docData = {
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
    status: "Menunggu",
    truckId: "",
    urutan: 0,
    createdAt
  };
  batch.set(ref, docData);
  return { docId: kode, ...docData };
});

await batch.commit();

if (POWER_AUTOMATE_URL && !POWER_AUTOMATE_URL.includes("https://default35ed75962e7349299cb74f94d604fd.19.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/11/workflows/707295f4ec9248d5ad4023761c2d9ed8/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=WrmCSFw3K9PDLPIVBlQxqMcSxQ5nELeZlnmhNrrHa6U")) {
  for (const item of createdDocs) {
    try {
      await fetch(POWER_AUTOMATE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item)
      });
    } catch (err) {
      console.error("Gagal kirim ke Power Automate:", err);
    }
  }
}
  const fd = new FormData(reqForm);
  const tanggal = String(fd.get("tanggal") || "").trim();
  const divisi = String(fd.get("divisi") || "").trim();
  const asisten = String(fd.get("asisten") || "").trim();
  const kontak = String(fd.get("kontak") || "").trim();
  const shift = String(fd.get("shift") || "").trim();

  const rows = [...unitRowsBody.querySelectorAll("tr")];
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
      $("#formMsg").style.color = "var(--bad)";
      $("#formMsg").textContent = `Lengkapi data wajib pada baris unit ke-${i + 1}.`;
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
    $("#formMsg").style.color = "var(--bad)";
    $("#formMsg").textContent = "Lengkapi: " + missing.join(", ") + ".";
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
      status: "Menunggu",
      truckId: "",
      urutan: 0,
      createdAt
    });
  });

  const btn = $("#btnSubmit");
  btn.disabled = true;
  try {
    await batch.commit();
    const totalL = unitItems.reduce((s, x) => s + x.liter, 0);
    $("#formMsg").style.color = "var(--ok)";
    $("#formMsg").textContent = `Terkirim ${unitItems.length} unit (${L(totalL)}) untuk ${asisten} · ${divisi}.`;
    unitRowsBody.innerHTML = "";
    createUnitRow();
    toast(`${unitItems.length} permintaan unit berhasil dikirim`);
  } catch(err){
    $("#formMsg").style.color = "var(--bad)";
    $("#formMsg").textContent = "Gagal menyimpan ke Firebase: " + err.message;
  } finally {
    btn.disabled = false;
  }
});

/* ---------- Recent List ---------- */
function truckById(id){ return trucks.find(t => t.id === id); }

function renderRecent(){
  const el = $("#recent");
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
rDate.value = state.date;
rDate.addEventListener("change", () => { state.date = rDate.value || today(); renderRoute(); });
$("#seg-rshift").addEventListener("change", e => { state.shift = e.target.value; renderRoute(); });

function dayReqs(includeBatal){
  return requests.filter(r =>
    r.tanggal === state.date &&
    (state.shift === "Semua" || r.shift === state.shift) &&
    (includeBatal || r.status !== "Batal")
  );
}
const reqSort = (a,b) =>
  sIdx(a.shift)-sIdx(b.shift) ||
  String(a.jam).localeCompare(String(b.jam)) ||
  String(a.lokasi).localeCompare(String(b.lokasi)) ||
  String(a.block).localeCompare(String(b.block), "id", { numeric:true });
const stopSort = (a,b) => sIdx(a.shift)-sIdx(b.shift) || (a.urutan||0)-(b.urutan||0) || String(a.jam).localeCompare(String(b.jam));
const usable = t => t.status !== "Perbaikan";
function loadOf(tid, shift){
  return requests.filter(r => r.tanggal===state.date && r.truckId===tid && r.status!=="Batal" && (!shift || r.shift===shift))
    .reduce((s,r) => s + Number(r.liter||0), 0);
}

async function setApproval(reqId, approvalStatus){
  try {
    await updateDoc(doc(db, COL_REQ, reqId), { approvalStatus });
    toast("Status approval diubah ke " + approvalStatus);
  } catch(e){ toast("Gagal update approval: " + e.message); }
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
$("#btnAuto").addEventListener("click", autoRoute);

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
  $("#dateLabel").textContent = fmtDate(state.date) + (state.shift==="Semua" ? " · semua shift" : " · shift " + state.shift);
  const all = dayReqs(true);
  const live = all.filter(r => r.status !== "Batal");
  const un = live.filter(r => !r.truckId || !truckById(r.truckId)).sort(reqSort);
  const done = live.filter(r => r.status === "Selesai");

  $("#stats").innerHTML = `
    <div class="stat"><span class="label">Permintaan</span><b>${live.length}</b></div>
    <div class="stat"><span class="label">Total BBM</span><b>${esc(L(live.reduce((s,r)=>s+Number(r.liter||0),0)))}</b></div>
    <div class="stat ${un.length?"alert":""}"><span class="label">Belum dijadwalkan</span><b>${un.length}</b></div>
    <div class="stat"><span class="label">Selesai diisi</span><b>${done.length}</b></div>
  `;

  if(!un.length){
    $("#unassigned").innerHTML = `<div class="empty">Tidak ada permintaan yang menunggu penjadwalan untuk filter ini.</div>`;
  } else {
    $("#unassigned").innerHTML = `<div class="tablewrap"><table>
      <thead><tr><th>Shift · Jam</th><th>Lokasi · Block</th><th>Unit</th><th style="text-align:right">Liter</th><th>Asisten &amp; Divisi</th><th>Approval Divisi</th><th>Fuel Truck</th></tr></thead>
      <tbody>${un.map(r => {
        const ap = getApprovalByDivisi(r.divisi);
        return `<tr>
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
          <td><select data-assign="${esc(r.id)}">${truckOptions("", r)}</select></td>
        </tr>`;
      }).join("")}</tbody></table></div>`;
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
  $("#routeCards").innerHTML = cards.join("") || `<div class="empty">Belum ada rute aktif untuk tanggal ini.</div>`;
  $("#idleTrucks").innerHTML = idle.length ? "Tersedia tanpa rute: " + idle.map(t => `<b>${esc(t.nomor)}</b> (${esc(t.driver)})`).join(", ") : "";
  window.__wo = Object.fromEntries(trucks.map(t => [t.id, () => workOrderText(t, live.filter(r => r.truckId === t.id).sort(stopSort))]));
}

document.addEventListener("change", async e => {
  const asSel = e.target.closest("[data-assign]");
  if(asSel) return assign(asSel.dataset.assign, asSel.value);
  const apSel = e.target.closest("[data-ap]");
  if(apSel) return setApproval(apSel.dataset.ap, apSel.value);
});

document.addEventListener("click", async e => {
  const b = e.target.closest("button");
  if(!b) return;
  if(b.dataset.unassign) assign(b.dataset.unassign, "");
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
$("#approvalForm").addEventListener("submit", async e => {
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
  $("#apMsg").textContent = `Tersimpan: ${divisi} → ${approverNama}`;
  toast("Approval divisi tersimpan");
});

$("#assistantForm").addEventListener("submit", async e => {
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
  $("#asMsg").textContent = `Tersimpan: ${nama} (${divisi})`;
  toast("Asisten/mandor tersimpan");
});

$("#btnSeedMaster").addEventListener("click", async () => {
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

/* ---------- Fleet Form & Table ---------- */
$("#truckForm").addEventListener("submit", async e => {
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
}

onSnapshot(collection(db, COL_REQ), snap => {
  requests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  $("#conn").textContent = "● Tersambung · Firebase";
  renderAll();
}, err => {
  $("#conn").textContent = "Error koneksi";
  const b = $("#banner");
  b.hidden = false;
  b.textContent = "Periksa firebase-config.js atau aturan Firestore: " + err.message;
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

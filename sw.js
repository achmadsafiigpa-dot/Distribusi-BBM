<!DOCTYPE html>
<html lang="id" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Fuel Management System (FMS) Terpadu — Distribusi BBM & Fuel Report GPA</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⛽</text></svg>" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
          colors: {
            slate: {50:'#020617',100:'#0f172a',200:'#1e293b',300:'#334155',400:'#475569',500:'#64748b',600:'#94a3b8',700:'#cbd5e1',800:'#e2e8f0',900:'#f8fafc',950:'#f1f5f9'},
            brand: { 500: '#0ea5e9', 600: '#0284c7' }
          }
        }
      }
    };
  </script>
  <style>
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: #090d16; }
    ::-webkit-scrollbar-thumb { background: #334155; border-radius: 9999px; }
    ::-webkit-scrollbar-thumb:hover { background: #475569; }
    .panel { background: #0f172a; border: 1px solid #1e293b; }
    .glass-card { background: #0f172a; border: 1px solid #1e293b; }
    .nav-active { background: #0284c7; color: #fff; }
    .tbl th, .tbl td { padding: 8px 10px; white-space: nowrap; vertical-align: middle; }
    .tbl th { font-size: 11px; font-weight: 600; color: #94a3b8; border-bottom: 1px solid #1e293b; }
    .tbl td { font-size: 12px; border-bottom: 1px solid rgba(30,41,59,0.65); }
    .chip { display: inline-flex; align-items: center; padding: 2px 7px; border-radius: 9999px; font-size: 10px; font-weight: 600; line-height: 1.2; white-space: nowrap; }
    input[type="date"], input[type="time"] { color-scheme: dark; }
    input[type="date"]::-webkit-calendar-picker-indicator,
    input[type="time"]::-webkit-calendar-picker-indicator {
      filter: invert(1) brightness(1.5);
      cursor: pointer;
    }

    /* ===== Tema putih ===== */
    *{color-scheme:light!important}
    body{background:#f1f5f9!important;color:#1e293b!important}
    .panel,.glass-card{background:#fff;border-color:#e2e8f0}
    ::-webkit-scrollbar-track{background:#f1f5f9}::-webkit-scrollbar-thumb{background:#cbd5e1}
    .tbl th{color:#475569;border-color:#e2e8f0}.tbl td{border-color:#e2e8f0}
    input[type="date"]::-webkit-calendar-picker-indicator,input[type="time"]::-webkit-calendar-picker-indicator{filter:none}
    .text-white{color:#0f172a!important}
    .nav-active,.nav-active *,:is([class*="bg-sky-"],[class*="bg-emerald-"],[class*="bg-rose-"],[class*="bg-indigo-"],[class*="bg-amber-"],[class*="bg-violet-"],[class*="bg-purple-"],[class*="bg-teal-"],[class*="bg-blue-"]).text-white{color:#fff!important}
    .text-sky-100,.text-sky-200,.text-sky-300,.text-sky-400{color:#0369a1!important}
    .text-emerald-100,.text-emerald-200,.text-emerald-300,.text-emerald-400{color:#047857!important}
    .bg-emerald-950{background-color:#04785714!important}
    .bg-emerald-950.text-white{color:#0f172a!important}
    .bg-emerald-950\/60{background-color:#04785714!important}
    .bg-emerald-950\/60.text-white{color:#0f172a!important}
    .text-amber-100,.text-amber-200,.text-amber-300{color:#b45309!important}
    .bg-amber-950{background-color:#b4530914!important}
    .bg-amber-950.text-white{color:#0f172a!important}
    .bg-amber-950\/60{background-color:#b4530914!important}
    .bg-amber-950\/60.text-white{color:#0f172a!important}
    .text-rose-100,.text-rose-200,.text-rose-300,.text-rose-400{color:#be123c!important}
    .bg-rose-900{background-color:#be123c14!important}
    .bg-rose-900.text-white{color:#0f172a!important}
    .bg-rose-950{background-color:#be123c14!important}
    .bg-rose-950.text-white{color:#0f172a!important}
    .bg-rose-950\/60{background-color:#be123c14!important}
    .bg-rose-950\/60.text-white{color:#0f172a!important}
    .bg-rose-950\/80{background-color:#be123c14!important}
    .bg-rose-950\/80.text-white{color:#0f172a!important}
    .text-indigo-300{color:#4338ca!important}
  </style>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen antialiased text-xs">
  <div id="toastContainer" class="fixed top-12 right-3 z-[70] flex flex-col gap-1.5 max-w-xs w-full pointer-events-none"></div>

  <div id="loginOverlay" class="fixed inset-0 z-[80] hidden bg-slate-950 flex items-center justify-center p-4">
    <div class="panel rounded-2xl w-full max-w-sm p-5 space-y-3 text-xs">
      <div class="text-base font-bold text-white">⛽ FMS Terpadu</div>
      <div id="loginMsg" class="text-slate-400"></div>
      <form id="loginForm" class="space-y-2">
        <input type="email" id="loginEmail" placeholder="Email" required autocomplete="username" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2" />
        <input type="password" id="loginPass" placeholder="Password (min. 6 karakter)" required minlength="6" autocomplete="current-password" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2" />
        <div class="flex gap-2">
          <button type="submit" class="flex-1 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 font-semibold text-white">Masuk</button>
          <button type="button" onclick="cloudRegister()" class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700">Daftar</button>
        </div>
        <button type="button" onclick="cloudReset()" class="text-sky-400 hover:underline">Lupa password</button>
      </form>
      <button id="loginLogout" onclick="cloudSignOut()" class="hidden w-full py-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700">Keluar</button>
    </div>
  </div>

  <div class="min-h-screen flex">
    <div id="sidebarBackdrop" onclick="toggleSidebar(false)" class="fixed inset-0 z-30 bg-black/60 hidden lg:hidden"></div>

    <!-- Slim 180px Collapsible Left Sidebar -->
    <aside id="sidebar" class="fixed lg:sticky top-0 left-0 z-40 h-screen w-[180px] shrink-0 panel border-r border-slate-800 flex flex-col transition-transform duration-150 -translate-x-full lg:translate-x-0">
      <div class="h-10 px-3 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-sm">⛽</span>
          <span class="font-bold text-white truncate">FMS Terpadu</span>
        </div>
        <button onclick="toggleSidebar(false)" class="lg:hidden text-slate-400 hover:text-white px-1">✕</button>
      </div>

      <nav class="p-1.5 space-y-0.5 flex-1 overflow-y-auto">
        <button data-tab="requests" class="nav-item nav-active w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-left whitespace-nowrap">📝 Request BBM</button>
        <button data-tab="approval" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">✅ Approval Mgr</button>
        <button data-tab="ktu" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">🧾 KTU &amp; BPS</button>
        <button data-tab="dispatch" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">🚚 Rute &amp; FT</button>
        <button data-tab="gi" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">📦 Good Issue <span id="giBadge" class="hidden ml-auto px-1.5 rounded-full bg-amber-500 text-slate-900 text-[10px] font-bold"></span></button>
        <button data-tab="timesheet" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">📋 Fuelman & TS</button>
        <div class="space-y-0.5">
          <button type="button" data-tab="master" onclick="toggleMasterMenu()" class="nav-item w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">
            <span>🗄️ Master DB</span>
            <span id="masterChevron" class="text-[10px] transition-transform duration-150">▸</span>
          </button>
          <div id="masterSubmenu" class="hidden pl-5 pr-1 space-y-0.5">
            <button type="button" data-master-sub="accounts" onclick="openMasterSection('accounts')" class="master-sub w-full text-left px-2 py-1 rounded-md text-[11px] text-slate-400 hover:text-white hover:bg-slate-800/70">• Akun & Divisi</button>
            <button type="button" data-master-sub="units" onclick="openMasterSection('units')" class="master-sub w-full text-left px-2 py-1 rounded-md text-[11px] text-slate-400 hover:text-white hover:bg-slate-800/70">• Database Unit</button>
            <button type="button" data-master-sub="tanks" onclick="openMasterSection('tanks')" class="master-sub w-full text-left px-2 py-1 rounded-md text-[11px] text-slate-400 hover:text-white hover:bg-slate-800/70">• Tangki &amp; FT</button>
            <button type="button" data-master-sub="roles" onclick="openMasterSection('roles')" class="master-sub w-full text-left px-2 py-1 rounded-md text-[11px] text-slate-400 hover:text-white hover:bg-slate-800/70">• Role &amp; Modul</button>
          </div>
        </div>
        <button data-tab="report" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">📈 Report Transaksi</button>
        <button data-tab="detail" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">📑 Detail Report</button>
        <button data-tab="dashboard" class="nav-item w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg font-medium text-slate-300 hover:bg-slate-800/80 text-left whitespace-nowrap">📊 Dashboard</button>
      </nav>

      <div class="p-1.5 border-t border-slate-800 flex gap-1">
        <button onclick="openExportMenu()" class="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-medium">Export</button>
        <button onclick="confirmResetState()" class="px-2 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-800/60 text-rose-200 text-[11px] font-medium" title="Reset Data">Reset</button>
      </div>
    </aside>

    <!-- Main Workspace -->
    <div class="flex-1 min-w-0 flex flex-col">
      <!-- Slim 40px Topbar -->
      <header class="sticky top-0 z-20 h-10 panel border-b border-slate-800 px-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0 overflow-x-auto no-scrollbar">
          <button onclick="toggleSidebar(true)" class="lg:hidden px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px]">☰</button>
          <span class="font-semibold text-white whitespace-nowrap" id="hdrAccountName">-</span>
          <span id="hdrRoleBadge" class="chip bg-sky-500/15 text-sky-300 border border-sky-500/30">-</span>
          <span class="chip bg-slate-800 text-slate-200 border border-slate-700 hidden sm:inline-flex">Div: <b class="ml-1 text-sky-300" id="hdrDivision">-</b></span>
          <span class="chip bg-amber-500/10 text-amber-300 border border-amber-500/30 hidden md:inline-flex">Mgr: <b class="ml-1" id="hdrManager">-</b></span>
          <span class="chip bg-slate-800 text-slate-300 border border-slate-700 hidden lg:inline-flex">Tugas: <b class="ml-1" id="hdrJobdesc">-</b></span>
          <span class="text-[11px] text-slate-400 hidden xl:inline whitespace-nowrap" id="hdrQuickStats"></span>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <select id="accountSwitcher" onchange="switchAccount(this.value)" class="bg-slate-900 border border-slate-700 text-slate-100 text-[11px] rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-sky-500"></select>
          <button onclick="openStock()" class="px-2 py-1 rounded-md bg-emerald-700 text-white text-[11px]">⛽ Cek Stock</button>
          <dialog id="stockDlg" class="bg-slate-900 text-slate-200 border border-slate-700 rounded-xl p-4 w-80 text-xs">
            <div class="flex justify-between items-center mb-2"><b class="text-sm">Stock per tangki</b><button onclick="this.closest('dialog').close()">✕</button></div>
            <div id="stockList" class="max-h-80 overflow-auto"></div></dialog>
          <button id="btnPass" onclick="openPass()" class="px-2 py-1 rounded-md bg-slate-800 border border-slate-700 text-[11px] hover:bg-slate-700">Ganti password</button>
          <dialog id="passDlg" class="bg-slate-900 text-slate-200 border border-slate-700 rounded-xl p-4 w-72 text-xs">
            <div class="font-bold text-sm mb-2">Ganti password</div><div id="passMsg" class="mb-2 text-amber-300"></div>
            <input type="password" id="passNew" placeholder="Password baru (min. 6 karakter)" autocomplete="new-password" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 mb-2" />
            <input type="password" id="passNew2" placeholder="Ulangi password baru" autocomplete="new-password" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-2 mb-3" />
            <div class="flex justify-end gap-2"><button type="button" onclick="document.getElementById('passDlg').close()" class="px-3 py-1 rounded-lg bg-slate-800">Batal</button><button type="button" onclick="savePass()" class="px-3 py-1 rounded-lg bg-sky-600 text-white">Simpan</button></div>
          </dialog>
          <button id="btnLogout" onclick="cloudSignOut()" class="hidden px-2 py-1 rounded-md bg-slate-800 border border-slate-700 text-[11px] hover:bg-slate-700">Keluar</button>
        </div>
      </header>

      <main class="p-3 space-y-3 max-w-[1600px] w-full mx-auto flex-1">
        <!-- SECTION 1: REQUEST BBM -->
        <section id="tab-requests" class="tab-panel space-y-3">
          <div class="panel rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2 text-[11px]">
              <span class="text-sm font-bold text-white">Request BBM</span>
              <span class="text-slate-500">|</span>
              <span class="text-slate-400">Requestor: <b class="text-white" id="reqInfoName">-</b></span>
              <span class="text-slate-400">Divisi: <b class="text-sky-300" id="reqInfoDiv">-</b></span>
              <span class="text-slate-400">Manager: <b class="text-amber-300" id="reqInfoManager">-</b></span>
              <span class="chip bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" id="reqInfoCounts">0 Draft • 0 Sub</span>
            </div>
            <button onclick="openNewRequestModal()" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold">+ New Request</button>
          </div>

          <div class="panel rounded-xl p-2.5 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-bold text-white">Daftar Request & Draft</div>
              <div class="flex flex-wrap items-center gap-1.5">
                <input type="text" id="reqSearch" oninput="renderRequestsTable()" placeholder="Cari dok, unit, LC..." class="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] w-44" />
                <select id="reqStatusFilter" onchange="renderRequestsTable()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px]">
                  <option value="ALL">Semua</option>
                  <option value="DRAFT">Draft</option>
                  <option value="PENDING_APPROVAL">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="YONYOU_LINKED">Yonyou</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <button type="button" onclick="exportRequestsExcel(filteredRequests(), 'permintaan_bbm')" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold">⬇ Excel Permintaan</button>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full tbl text-left">
                <thead>
                  <tr>
                    <th>No. Dok</th>
                    <th>Tgl/Jam</th>
                    <th>Requestor / Divisi</th>
                    <th>Manager</th>
                    <th>Ringkasan Unit</th>
                    <th class="text-right">Total</th>
                    <th>Status</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody id="requestsTableBody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- SECTION 2: APPROVAL MANAGER -->
        <section id="tab-approval" class="tab-panel hidden space-y-3">
          <div class="panel rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h2 class="text-sm font-bold text-white">Approval Manager</h2>
              <span class="text-[11px] text-slate-400 hidden sm:inline">Keputusan inline per dokumen</span>
            </div>
            <label class="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
              <input type="checkbox" id="filterByActiveManager" onchange="renderApprovalTable()" class="rounded border-slate-700 bg-slate-950" />
              Filter Manager aktif
            </label>
          </div>
          <div class="panel rounded-xl p-2 overflow-x-auto">
            <table class="w-full tbl text-left">
              <thead>
                <tr>
                  <th>No. Dok</th>
                  <th>Divisi / Requestor</th>
                  <th>Manager</th>
                  <th>Unit & Mode</th>
                  <th class="text-right">Req/App</th>
                  <th>Status</th>
                  <th class="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody id="approvalTableBody"></tbody>
            </table>
          </div>
        </section>

        <!-- SECTION 3B: KTU & BPS -->
        <section id="tab-ktu" class="tab-panel hidden space-y-3">
          <div class="panel rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <h2 class="text-sm font-bold text-white">KTU — Nomor Yonyou &amp; Cetak BPS</h2>
              <span class="text-[11px] text-slate-400 hidden sm:inline">BPS bisa dicetak setelah nomor Yonyou diinput</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <input type="text" id="ktuSearch" oninput="renderKtuTable()" placeholder="Cari dok, divisi, unit..." class="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-[11px] w-44" />
              <select id="ktuFilter" onchange="renderKtuTable()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px]">
                <option value="ALL">Semua</option><option value="APPROVED">Belum Yonyou</option><option value="YONYOU_LINKED">Sudah Yonyou</option>
              </select>
            </div>
          </div>
          <div class="panel rounded-xl p-2 overflow-x-auto">
            <table class="w-full tbl text-left">
              <thead><tr><th>No. Dok</th><th>Tanggal</th><th>Divisi / Pemohon</th><th>Unit</th><th class="text-right">Approved</th><th>No. Yonyou</th><th>Status</th><th class="text-right">Aksi</th></tr></thead>
              <tbody id="ktuTableBody"></tbody>
            </table>
          </div>
        </section>

        <!-- SECTION 4: RUTE & PERINTAH KERJA FT -->
        <section id="tab-dispatch" class="tab-panel hidden space-y-3">
          <div class="panel rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-sm font-bold text-white">Rute &amp; Perintah Kerja Fuel Truck</h2>
              <input type="date" id="routeDate" onchange="setRouteDate(this.value)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px]" />
              <span class="text-[11px] text-slate-400 hidden sm:inline">Hanya unit Mobile yang sudah punya nomor Yonyou</span>
            </div>
            <button onclick="runAutoScheduleFT()" class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold">⚡ Atur Rute Otomatis</button>
          </div>
          <div id="routeStats" class="grid grid-cols-2 lg:grid-cols-4 gap-2"></div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div id="routeCards" class="lg:col-span-2 space-y-3"></div>
            <div class="space-y-3">
              <div class="panel rounded-xl p-3 space-y-2"><div class="text-xs font-bold text-white">Belum Masuk Rute (Mobile)</div><div id="routeUnsched" class="space-y-1.5 text-[11px]"></div></div>
              <div class="panel rounded-xl p-3 space-y-2"><div class="text-xs font-bold text-white">Antrean Station</div><div id="routeStation" class="space-y-1.5 text-[11px]"></div></div>
            </div>
          </div>
          <div class="panel rounded-xl p-3 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div><div class="text-xs font-bold text-white">Semua Daftar Permintaan</div><div id="whReqInfo" class="text-[11px] text-slate-400"></div></div>
              <button onclick="exportWhRequests()" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-semibold text-white">⬇ Excel (detail pengisian unit)</button>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span class="text-slate-400">Tanggal</span>
              <input type="date" id="whFrom" onchange="renderWhRequests()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
              <span class="text-slate-400">s/d</span>
              <input type="date" id="whTo" onchange="renderWhRequests()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
              <select id="whStatus" onchange="renderWhRequests()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="NODRAFT">Semua (tanpa draft)</option><option value="ALL">Semua + draft</option><option value="PENDING_APPROVAL">Pending</option><option value="APPROVED">Approved</option><option value="YONYOU_LINKED">Yonyou</option><option value="REJECTED">Rejected</option><option value="DRAFT">Draft</option></select>
              <select id="whMode" onchange="renderWhRequests()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="ALL">Mobile &amp; Station</option><option value="Mobile">Mobile</option><option value="Station">Station</option></select>
              <input type="search" id="whSearch" oninput="renderWhRequests()" placeholder="Cari dok, unit, divisi, Yonyou..." class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 w-52" />
            </div>
            <div class="overflow-x-auto max-h-[28rem]">
              <table class="w-full tbl text-left"><thead><tr><th>Tgl/Jam</th><th>No. Dok</th><th>Divisi</th><th>Unit</th><th>Operator</th><th>Mode</th><th>Lokasi / LC</th><th class="text-right">Request</th><th class="text-right">Approved</th><th class="text-right">Terisi</th><th>Tangki</th><th>Status</th><th>Yonyou / MT</th></tr></thead><tbody id="whReqBody"></tbody></table>
            </div>
          </div>
        </section>

        <!-- SECTION 5: FUELMAN (scan -> pre-ops -> pengisian) -->
        <section id="tab-timesheet" class="tab-panel hidden space-y-3">
          <div id="fmWizard" class="hidden space-y-3">
            <div id="fmSteps" class="flex flex-wrap items-center gap-2 text-[11px]"></div>

            <div id="fmStepScan" class="panel rounded-xl p-4 space-y-3 max-w-xl">
              <div class="text-sm font-bold text-white">Scan QR / barcode tangki yang dijaga</div>
              <div class="text-[11px] text-slate-400">Arahkan kamera ke barcode / QR di unit tangki atau tembak dengan scanner. Isi barcode adalah ID tangki, misalnya VT104G. Jika barcode tidak terbaca, ketik kode cadangan 6 angka yang tercetak di label tangki.</div>
              <div class="flex flex-wrap gap-2">
                <input type="text" id="fmScanInput" autocomplete="off" placeholder="Hasil scan atau kode cadangan 6 angka" class="flex-1 min-w-[10rem] bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 font-mono text-xs" />
                <button type="button" onclick="submitScan()" class="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold">Cek</button>
                <button type="button" onclick="startCameraScan()" class="px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold">📷 Kamera</button>
              </div>
              <div id="scanCam" class="hidden space-y-2"><video id="scanVideo" playsinline muted class="w-full rounded-xl bg-black"></video><button type="button" onclick="stopCameraScan()" class="px-3 py-1 rounded-lg bg-slate-800 text-xs">Tutup kamera</button></div>
              <div id="fmScanMsg" class="hidden p-2.5 rounded-lg bg-rose-950/60 border border-rose-800 text-[11px] text-rose-200"></div>
              <div id="fmAssigned" class="text-[11px] text-slate-400"></div>
              <div id="fmOpenSes" class="hidden space-y-1.5 text-[11px]"></div>
            </div>

            <form id="fmPreopsForm" class="hidden panel rounded-xl p-4 space-y-3 max-w-2xl text-[11px]">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div><div class="text-sm font-bold text-white">Pre-operation <span id="fmPreTank" class="text-sky-300 font-mono"></span></div><div id="fmPreSub" class="text-slate-400"></div></div>
                <button type="button" onclick="fmCancelPre()" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700">Ganti tangki</button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label class="space-y-1"><span class="text-slate-400">Shift</span><select id="fmShift" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5"><option value="SHIFT-1">Shift 1</option><option value="SHIFT-2">Shift 2</option></select></label>
                <label class="space-y-1"><span class="text-slate-400">1. Sounding awal</span><input type="number" step="0.1" id="fmSound" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /></label>
                <label class="space-y-1"><span class="text-slate-400">2. No. segel terpasang</span><input type="text" id="fmSeal" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /><span id="fmSealHint" class="text-slate-500"></span></label>
              </div>
              <label class="flex items-center gap-2"><input type="checkbox" id="fmSealIntact" class="rounded border-slate-600" checked /> Segel utuh, tidak ada tanda dibuka atau rusak</label>
              <div class="space-y-1"><div class="text-slate-400">3. Totalisator outlet</div><div id="fmOutletInputs" class="space-y-1.5"></div></div>
              <label class="space-y-1 block"><span class="text-slate-400">4. Totalisator inlet</span><input type="number" step="0.1" id="fmInlet" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /><span id="fmInletHint" class="text-slate-500"></span></label>
              <input type="text" id="fmPreNote" placeholder="Catatan (wajib jika ada selisih atau temuan)" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
              <div id="fmPreWarn" class="hidden p-2.5 rounded-lg bg-amber-950/60 border border-amber-700 text-amber-200"></div>
              <button type="submit" class="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white">Pre-ops selesai, mulai pengisian</button>
            </form>

            <div id="fmOps" class="hidden space-y-3">
              <div id="fmOpsHead" class="panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]"></div>
              <details id="fmOutBox" open class="panel rounded-xl">
                <summary class="px-3 py-2.5 cursor-pointer text-xs font-bold text-white flex items-center justify-between"><span>Transaksi OUT: pengisian unit</span><span id="fmOutBadge" class="text-[11px] font-normal text-slate-400"></span></summary>
                <div class="p-3 pt-0 space-y-2">
                  <div class="flex flex-wrap items-center gap-2 text-[11px]"><span class="text-slate-400">Tanggal request</span><input type="date" id="fmDate" onchange="renderFuelman()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" /><span id="fmOutHint" class="text-slate-500"></span></div>
                  <input type="search" id="fmSearch" oninput="renderFuelman()" placeholder="🔍 Cari unit / operator / blok" autocomplete="off" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm" />
                  <div id="fmOutList" class="space-y-1.5"></div>
                </div>
              </details>
              <details id="fmInBox" class="panel rounded-xl">
                <summary class="px-3 py-2.5 cursor-pointer text-xs font-bold text-white flex items-center justify-between"><span>Transaksi IN: penerimaan / topup</span><span id="fmInBadge" class="text-[11px] font-normal text-slate-400"></span></summary>
                <div class="p-3 pt-0 space-y-2">
                  <form id="topupForm" class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <label class="col-span-2 sm:col-span-4 flex items-center gap-2"><span class="text-slate-400">Material</span><select id="topupMat" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 flex-1"></select></label>
                    <input type="text" id="topupSource" placeholder="Sumber / DO" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
                    <input type="text" id="topupDoc" placeholder="No. Yonyou" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
                    <input type="number" step="0.1" min="1" id="topupLiters" placeholder="Volume (L)" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
                    <input type="text" id="topupSeal" placeholder="Segel baru" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
                    <button type="submit" class="col-span-2 sm:col-span-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white">Catat Topup</button>
                  </form>
                </div>
              </details>
            </div>
          </div>

          <div id="fmMonitor" class="hidden space-y-3">
            <div class="panel rounded-xl px-3 py-2 text-[11px] text-slate-400">Pantauan sesi dan pre-ops fuelman.</div>
            <details class="panel rounded-xl"><summary class="px-3 py-2.5 cursor-pointer text-xs font-bold text-white">Sesi &amp; pre-ops fuelman</summary><div id="monSesList" class="p-3 pt-0 space-y-1.5 text-[11px]"></div></details>
          </div>
        </section>

        <!-- SECTION 5b: GOOD ISSUE -->
        <section id="tab-gi" class="tab-panel hidden space-y-3">
          <div class="panel rounded-xl p-3 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div><div class="text-sm font-bold text-white">Good Issue (GI)</div><div class="text-[11px] text-slate-400">Setiap transaksi pengisian wajib diberi nomor GI oleh Admin WH.</div></div>
              <div class="flex flex-wrap gap-1.5 text-[11px]">
                <input type="search" id="giSearch" oninput="renderGi()" placeholder="Cari unit / tangki / GI" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="month" id="giMonth" onchange="renderGi()" style="color-scheme:dark" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <select id="giFilter" onchange="renderGi()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="WAIT">Belum GI</option><option value="DONE">Sudah GI</option><option value="ALL">Semua</option></select>
              </div>
            </div>
            <div id="giInfo" class="text-[11px] text-slate-400"></div>
            <div class="overflow-x-auto">
              <table class="w-full tbl text-left"><thead><tr><th>Waktu</th><th>Request</th><th>No. MT Yonyou</th><th>Unit</th><th>Tangki</th><th class="text-right">Liter</th><th>Petugas</th><th>No. GI</th><th>Status</th></tr></thead><tbody id="giBody"></tbody></table>
            </div>
          </div>
        </section>

        <!-- SECTION 6: MASTER DATABASE -->
        <section id="tab-master" class="tab-panel hidden space-y-3">
          <details class="panel rounded-xl p-3 text-[11px]" ontoggle="if (this.open) loadLog()"><summary class="cursor-pointer text-xs font-bold text-white">Log Aktivitas</summary>
            <div class="flex flex-wrap gap-1.5 py-2"><select id="logUser" onchange="loadLog()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"></select><input type="search" id="logQ" oninput="renderLog()" placeholder="Cari no. request / ref / unit" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" /><button onclick="loadLog()" class="px-2.5 py-1 rounded-lg bg-sky-600 text-white">Muat ulang</button></div>
            <div class="overflow-x-auto max-h-96"><table class="w-full tbl text-left"><thead><tr><th>Waktu</th><th>Akun</th><th>Aktivitas</th><th>Data</th><th>Perubahan</th></tr></thead><tbody id="logBody"></tbody></table></div></details>
          <div id="masterGrid" class="grid grid-cols-1 gap-3">
            <div id="masterCard-accounts" class="master-card panel rounded-xl p-3 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-bold text-white">Akun, Role &amp; Jobdesc (<span id="masterAccountsCount">0</span>)</div>
                <button type="button" onclick="openAccountForm()" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-semibold text-white">+ Tambah Akun</button>
              </div>
              <div id="addAccountFormModal" data-close="resetAccountForm" class="form-modal fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                <div class="glass-card rounded-2xl max-w-xl w-full p-4 space-y-3 max-h-[90vh] overflow-y-auto">
                  <div class="flex items-center justify-between"><h3 id="accFormTitle" class="text-base font-bold text-white"></h3><button type="button" onclick="resetAccountForm()" class="text-slate-400 hover:text-white">✕</button></div>
                  <form id="addAccountForm" class="grid grid-cols-2 gap-1.5 text-[11px]">
                <input type="hidden" id="accEditId" />
                <input type="text" id="accName" placeholder="Nama" required class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="email" id="accEmail" placeholder="Email login" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <select id="accRole" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"></select>
                <input type="text" id="accDivision" placeholder="Divisi" required class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="accManager" placeholder="Manager Divisi" required class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="accJobdesc" placeholder="Jobdesc (cth. Koordinator lapangan F1)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="tel" id="accPhone" placeholder="No. WhatsApp (08xx)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <div class="col-span-2 flex gap-1.5">
                  <button type="submit" id="accSubmitBtn" class="flex-1 py-1.5 rounded-lg bg-sky-600 font-semibold text-white">+ Akun</button>
                  <button type="button" id="accCancelBtn" onclick="resetAccountForm()" class="px-3 rounded-lg bg-slate-800 border border-slate-700">Batal</button>
                </div>
              </form>
                </div>
              </div>
              <div id="accRoleTabs" class="flex flex-wrap gap-1.5 text-[11px]"></div>
              <div class="overflow-x-auto max-h-96">
                <table class="w-full tbl text-left"><thead><tr><th>Nama / Email</th><th>Role</th><th>Divisi</th><th>Manager</th><th>Jobdesc</th><th></th></tr></thead><tbody id="masterAccountsBody"></tbody></table>
              </div>
            </div>

            <div id="masterCard-units" class="master-card panel rounded-xl p-3 space-y-2 hidden">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-bold text-white">Database Unit (<span id="masterUnitsCount">0</span>)</div>
                <div class="flex flex-wrap gap-1.5">
                <button type="button" onclick="openUnitForm()" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-semibold text-white">+ Tambah Unit</button>
                <label class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-[11px] font-semibold text-white cursor-pointer">
                  📥 Import Excel/CSV Asset
                  <input type="file" id="importUnitsInput" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleImportUnitsFile(event)" />
                </label>
                </div>
              </div>
              <div id="addUnitFormModal" data-close="closeUnitForm" class="form-modal fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                <div class="glass-card rounded-2xl max-w-2xl w-full p-4 space-y-3 max-h-[90vh] overflow-y-auto">
                  <div class="flex items-center justify-between"><h3 id="unitFormTitle" class="text-base font-bold text-white"></h3><button type="button" onclick="closeUnitForm()" class="text-slate-400 hover:text-white">✕</button></div>
                  <form id="addUnitForm" class="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[11px]">
                <input type="hidden" id="unitEditCode" />
                <input type="text" id="unitCode" placeholder="Kode" required class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="unitName" placeholder="Nama / Tipe Unit" required class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="unitCategory" placeholder="Jenis Alat Berat" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="unitBrand" placeholder="Brand" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="unitVra" placeholder="VRA Yonyou (opsional)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <button type="submit" id="unitSubmitBtn" class="col-span-1 sm:col-span-3 py-1.5 rounded-lg bg-emerald-600 font-semibold text-white">Simpan unit</button>
                <button type="button" onclick="closeUnitForm()" class="col-span-1 sm:col-span-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700">Batal</button>
              </form>
                </div>
              </div>
              <div id="importUnitsSummary" class="hidden rounded-lg px-2.5 py-1.5 bg-emerald-950/60 border border-emerald-700/50 text-[11px] text-emerald-200"></div>
              <div class="overflow-x-auto max-h-56">
                <table class="w-full tbl text-left"><thead><tr><th>Kode</th><th>Nama</th><th>Jenis Alat Berat</th><th>Brand</th><th>VRA Yonyou</th><th></th></tr></thead><tbody id="masterUnitsBody"></tbody></table>
              </div>
            </div>

            <div id="masterCard-tanks" class="master-card panel rounded-xl p-3 space-y-2 hidden">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-bold text-white">Tangki &amp; Fuel Truck (<span id="masterTanksCount">0</span>)</div>
                <div class="flex flex-wrap gap-1.5">
                  <button type="button" onclick="printTankLabels()" class="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-[11px] font-semibold text-white">🖨 Cetak QR Tangki</button>
                  <button type="button" onclick="openTankForm()" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[11px] font-semibold text-white">+ Tambah Tangki / FT</button>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2 text-[11px] p-2 rounded-lg bg-slate-900 border border-slate-800"><span class="text-slate-400">URL aplikasi untuk QR:</span><input type="url" id="appBaseUrl" onchange="saveAppBaseUrl(this.value)" placeholder="https://namaakun.github.io/repo/index.html" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 flex-1 min-w-[16rem] font-mono" /><span class="text-slate-500">QR berisi link <span class="font-mono">URL?tank=IDTANGKI</span>. Fuelman scan pakai kamera HP, login, lalu langsung masuk ke tangki itu.</span></div>
              <div id="tankFormModal" data-close="resetTankForm" class="form-modal fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                <div class="glass-card rounded-2xl max-w-2xl w-full p-4 space-y-3 max-h-[90vh] overflow-y-auto">
                  <div class="flex items-center justify-between"><h3 id="tankFormTitle" class="text-base font-bold text-white"></h3><button type="button" onclick="resetTankForm()" class="text-slate-400 hover:text-white">✕</button></div>
                  <form id="tankForm" class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                <input type="hidden" id="tankEditId" />
                <input type="text" id="tankId" placeholder="ID (cth. VT101G)" required class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="tankName" placeholder="Nama" required class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <select id="tankCat" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="mobile_ft">Fuel Truck (mobile)</option><option value="primer">Primer / Station</option><option value="sekunder">Sekunder</option></select>
                <input type="text" id="tankZone" placeholder="Zona utama (F1)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="tankAreas" placeholder="Area dilayani (F3,F4,F5)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="number" id="tankCap" min="0" placeholder="Kapasitas (L)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="number" id="tankStock" min="0" placeholder="Stok awal (L)" class="hidden bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="tankPlate" placeholder="Plat / No. lambung" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="text" id="tankDriver" placeholder="Nama driver" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <input type="tel" id="tankDriverPhone" placeholder="No. HP driver" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" />
                <div id="tankMatGrid" class="col-span-2 sm:col-span-4 text-[11px] space-y-1"></div>
                <div id="tankCodeRow" class="hidden col-span-2 sm:col-span-4 flex flex-wrap items-center gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800"><span class="text-slate-400">Kode cadangan barcode:</span><b id="tankCodeVal" class="font-mono text-amber-300 tracking-widest"></b><button type="button" onclick="regenTankCode()" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px]">Buat ulang</button></div>
                <select id="tankFuelmen" multiple size="3" title="Fuelman / Driver FT yang menjaga tangki ini (tahan Ctrl untuk pilih beberapa)" class="col-span-2 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"></select>
                <button type="submit" id="tankSubmitBtn" class="col-span-2 py-1.5 rounded-lg bg-emerald-600 font-semibold text-white">+ Tangki / FT</button>
                <button type="button" id="tankCancelBtn" onclick="resetTankForm()" class="col-span-2 py-1.5 rounded-lg bg-slate-800 border border-slate-700">Batal</button>
              </form>
                </div>
              </div>
              <div class="overflow-x-auto max-h-72">
                <table class="w-full tbl text-left"><thead><tr><th>ID / Nama</th><th>Kat</th><th>Area</th><th class="text-right">Kapasitas</th><th class="text-right">Stok</th><th>Driver</th><th>Segel</th><th></th></tr></thead><tbody id="masterTanksBody"></tbody></table>
              </div>
            </div>

            <div id="masterCard-roles" class="master-card panel rounded-xl p-3 space-y-2 hidden">
              <div class="text-xs font-bold text-white">Role &amp; Modul yang Bisa Dibuka</div>
              <div class="text-[11px] text-slate-400">Centang modul yang boleh dibuka tiap role. ADMIN selalu bisa membuka semua modul.</div>
              <div id="rolesMatrix" class="overflow-x-auto"></div>
            </div>
          </div>
        </section>

        <!-- SECTION 6b: REPORT TRANSAKSI & STOCK -->
        <section id="tab-report" class="tab-panel hidden space-y-3">
          <div class="panel rounded-xl p-3 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div><div class="text-sm font-bold text-white">Report Transaksi</div><div class="text-[11px] text-slate-400">Daftar transaksi berdasarkan rentang tanggal (dalam satu tahun). Bisa didownload ke Excel.</div></div>
              <div class="flex flex-wrap gap-1.5 text-[11px]">
                <button onclick="exportReportExcel()" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-white">⬇ Excel Report (sesuai filter)</button>
                <button onclick="exportAllTransactionsExcel()" class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 font-semibold text-white">⬇ Semua Transaksi</button><label class="px-2.5 py-1 rounded-lg bg-amber-700 text-white cursor-pointer">⬆ Upload histori (Admin)<input type="file" accept=".xlsx" class="hidden" onchange="importHistori(this)" /></label>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span class="text-slate-400">Dari</span>
              <input type="date" id="rptFrom" onchange="renderReport()" style="color-scheme:dark" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">
              <span class="text-slate-400">s/d</span>
              <input type="date" id="rptTo" onchange="renderReport()" style="color-scheme:dark" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">
              <select id="rptTank" onchange="renderReport()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"></select>
              <select id="rptMat" onchange="renderReport()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"></select>
              <select id="rptGi" onchange="renderReport()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="ALL">Semua status GI</option><option value="WAIT">Belum GI</option><option value="DONE">Sudah GI</option></select>
              <select id="rptType" onchange="renderReport()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"></select>
              <input type="search" id="rptQ" oninput="renderReport()" placeholder="Cari unit / ref / Yonyou / GI" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 w-48" />
            </div>
          </div>

          <label id="padUp" class="inline-block px-2.5 py-1 rounded-lg bg-slate-700 text-white text-[11px] cursor-pointer">⬆ Upload Paddock–Block LC (Admin)<input type="file" accept=".xlsx" class="hidden" onchange="uploadPaddock(this)" /></label>

          <div id="rptKpi" class="grid grid-cols-2 lg:grid-cols-4 gap-2"></div>

          <div class="panel rounded-xl p-3 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2"><div class="text-xs font-bold text-white">Detail transaksi</div><div id="rptDetailInfo" class="text-[11px] text-slate-400"></div></div>
            <div class="overflow-x-auto max-h-96"><table class="w-full tbl text-left"><thead><tr><th>Tanggal</th><th>Jam</th><th>Ref</th><th>Tangki</th><th>Material</th><th>Unit / Sumber</th><th class="text-right">HM/KM</th><th class="text-right">Masuk</th><th class="text-right">Keluar</th><th>Yonyou / MT</th><th>No. GI</th><th>Fuelman</th></tr></thead><tbody id="rptDetail"></tbody></table></div>
          </div>
        </section>

        <section id="tab-detail" class="tab-panel hidden space-y-3">
          <div class="panel rounded-xl p-3 space-y-2">
            <div class="text-sm font-bold text-white">Detail Report</div>
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span class="text-slate-400">Dari</span>
              <input type="date" id="dtlFrom" onchange="renderDetail()" style="color-scheme:dark" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">
              <span class="text-slate-400">s/d</span>
              <input type="date" id="dtlTo" onchange="renderDetail()" style="color-scheme:dark" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1">
              <select id="dtlMat" onchange="renderDetail()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"></select>
            </div>
          </div>

          <div class="panel rounded-xl p-3 text-[11px]">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2"><div class="text-xs font-bold text-white">Pemakaian per departemen / divisi</div>
              <label class="px-2.5 py-1 rounded-lg bg-sky-600 text-white cursor-pointer">⬆ Upload departemen<input type="file" accept=".xlsx" class="hidden" onchange="uploadDept(this)" /></label></div>
            <div class="max-h-64 overflow-auto"><table class="w-full tbl text-left"><thead><tr><th>Divisi</th><th>PT</th><th class="text-right">Liter</th></tr></thead><tbody id="dDept"></tbody></table></div></div>

          <div class="panel rounded-xl p-3 text-[11px]"><div class="text-xs font-bold text-white mb-1">Analisa konsumsi (liter per HM / KM)</div><div class="text-slate-400 mb-2">Standar awal (uji coba) dari histori 2026. Mengikuti periode di atas; unit butuh minimal 2 pembacaan meter.</div>
            <div class="max-h-72 overflow-auto"><table class="w-full tbl text-left"><thead><tr><th>Unit</th><th>Kategori</th><th class="text-right">Selisih HM/KM</th><th class="text-right">Liter</th><th class="text-right">L per HM/KM</th><th class="text-right">Standar</th><th>Status</th></tr></thead><tbody id="dMeter"></tbody></table></div></div>

          <div class="panel rounded-xl p-3 text-[11px]"><div class="text-xs font-bold text-white mb-1">Permintaan vs realisasi</div><div id="vsSum" class="text-slate-400 mb-2"></div>
            <div class="max-h-72 overflow-auto"><table class="w-full tbl text-left"><thead><tr><th>Tanggal</th><th>No. Request</th><th>Divisi</th><th>Unit</th><th class="text-right">Diminta</th><th class="text-right">Disetujui</th><th class="text-right">Realisasi</th><th class="text-right">Sisa</th></tr></thead><tbody id="vsBody"></tbody></table></div></div>
        </section>

        <!-- SECTION 7: DASHBOARD & HISTORI -->
        <section id="tab-dashboard" class="tab-panel hidden space-y-3">
          <div class="panel rounded-xl p-3 space-y-2 text-[11px]">
            <div class="flex flex-wrap items-center justify-between gap-2"><b class="text-sm text-white">FUEL PRIMER <span id="fpInfo" class="font-normal text-slate-400 text-[11px]"></span></b>
              <div class="flex flex-wrap gap-2 items-center"><select id="fpMat" onchange="yearDraw(true)" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="solar">Solar (B40/B50/B100)</option><option value="all">Semua BBM</option></select>
              <label><input type="checkbox" id="fpTf" onchange="yearDraw()" /> Hitung transfer</label>
              <label>Death stock (KL) <input type="number" id="fpDead" value="66" onchange="saveDead()" class="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" /></label></div></div>
            <div id="fpMonths" class="grid grid-cols-6 lg:grid-cols-12 gap-1"></div>
            <div id="fpKpi" class="grid grid-cols-2 lg:grid-cols-4 gap-2"></div></div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-3 text-[11px]">
            <div class="panel rounded-xl p-3 lg:col-span-3"><div class="flex flex-wrap justify-between items-center gap-2 mb-2"><div class="text-xs font-bold text-white">Stock per SLOC primer (KL, saat ini) <span id="fpTankSum" class="font-normal text-slate-400"></span></div><select id="slocMat" onchange="yearDraw()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px]"></select></div>
              <div id="fpTank" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-1.5"></div></div>
            <div class="panel rounded-xl p-3 lg:col-span-3"><div class="text-xs font-bold text-white mb-2">Konsumsi per bulan (KL)</div><div class="h-52"><canvas id="fpMonth"></canvas></div></div>
          </div>
          <div class="panel rounded-xl p-3 text-[11px]">
            <div class="text-xs font-bold text-white mb-2">Analisa devisi (KL) · bulan dan tahun berjalan</div>
            <div class="h-56 mb-2"><canvas id="devChart"></canvas></div>
            <div class="overflow-auto max-h-80"><table class="w-full tbl text-left"><thead><tr><th>Devisi</th><th class="text-right">Bulan dipilih</th><th class="text-right">Setahun</th><th class="text-right">Porsi</th></tr></thead><tbody id="devBody"></tbody></table></div>
          </div>
          <div class="panel rounded-xl p-3 "><div class="text-xs font-bold text-white mb-2">Konsumsi per SLOC, setahun (KL) · oranye = transfer</div><div class="h-56"><canvas id="fpSloc"></canvas></div></div>

          
          <div class="grid grid-cols-2 lg:grid-cols-5 gap-2" id="kpiGrid"></div>
          <div class="panel rounded-xl p-3 space-y-2 text-[11px]">
            <div class="text-xs font-bold text-white">Stock per material <span class="font-normal text-slate-400">(klik material untuk lihat storage)</span></div>
            <div id="dMats" class="grid grid-cols-2 sm:grid-cols-5 gap-2"></div>
            <div id="dTanks" class="overflow-x-auto"></div><div id="dNote" class="text-amber-300"></div></div>
          <div class="panel rounded-xl p-3 flex flex-wrap items-center gap-2 text-[11px]"><b class="text-xs text-white">Filter pemakaian</b>
            <select id="dMat" onchange="dashLoad()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="">Semua material</option></select>
            <select id="dPer" onchange="dashLoad()" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1"><option value="week">Minggu ini</option><option value="month" selected>Per hari (bulan dipilih)</option><option value="weekly">Per minggu (12 minggu)</option><option value="monthly">Per bulan (tahun ini)</option></select>
            <input type="month" id="dMonth" onchange="dashLoad()" style="color-scheme:dark" class="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1" /></div>
          <div class="panel rounded-xl p-3 "><div class="text-xs font-bold text-white mb-2">Trend pemakaian unit (liter)</div><div class="h-56"><canvas id="dTrend"></canvas></div></div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div class="panel rounded-xl p-3 lg:col-span-2 text-[11px]"><div class="text-xs font-bold text-white mb-2">Top 10 konsumsi unit (tanpa distribusi / transfer tangki)</div><div class="overflow-x-auto"><table class="w-full tbl text-left"><thead><tr><th>#</th><th>Unit</th><th class="text-right">Pengisian</th><th class="text-right">Liter</th></tr></thead><tbody id="dTop"></tbody></table></div></div>
            <div class="panel rounded-xl p-3"><div class="h-52"><canvas id="chartZone"></canvas></div></div>
          </div>
        </section>
      </main>
    </div>
  </div>

  <!-- MODAL: DETAIL ROW -->
  <div id="detailModal" class="fixed inset-0 z-50 hidden bg-black/75 flex items-center justify-center p-3">
    <div class="panel rounded-xl max-w-2xl w-full p-4 space-y-2.5">
      <div class="flex items-center justify-between border-b border-slate-800 pb-2">
        <div class="text-sm font-bold text-white" id="detailTitle">Detail Dokumen</div>
        <button onclick="document.getElementById('detailModal').classList.add('hidden')" class="text-slate-400 hover:text-white">✕</button>
      </div>
      <div id="detailMeta" class="text-[11px] text-slate-400"></div>
      <div class="overflow-x-auto">
        <table class="w-full tbl text-left">
          <thead><tr><th>Unit</th><th>Operator</th><th class="text-right">Req</th><th class="text-right">App</th><th>Mode</th><th>Lokasi</th><th>LC/Paddock</th></tr></thead>
          <tbody id="detailBody"></tbody>
        </table>
      </div>
    </div>
  </div>

  <!-- MODAL: APPROVAL PER UNIT -->
  <div id="approvalModal" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
    <div class="panel rounded-xl max-w-4xl w-full p-4 space-y-3 my-auto max-h-[92vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-2">
        <div>
          <div class="text-sm font-bold text-white" id="apprModalTitle">Review Approval</div>
          <div class="text-[11px] text-slate-400" id="apprModalMeta">-</div>
        </div>
        <button onclick="closeApprovalModal()" class="text-slate-400 hover:text-white text-lg px-1">✕</button>
      </div>
      <input type="hidden" id="apprReqId" />
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div class="flex gap-1.5">
          <button type="button" onclick="setAllUnitApproval('APPROVED')" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">✓ Approve Semua Unit</button>
          <button type="button" onclick="setAllUnitApproval('REJECTED')" class="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-semibold">✕ Reject Semua Unit</button>
        </div>
        <div class="text-slate-300">Total Approved: <b class="text-emerald-400" id="apprTotalLiters">0 L</b></div>
      </div>
      <div class="overflow-x-auto border border-slate-800 rounded-lg">
        <table class="w-full tbl text-left">
          <thead class="bg-slate-900/90">
            <tr>
              <th>Unit</th>
              <th>Operator</th>
              <th>Mode & Lokasi</th>
              <th class="text-right">Req (L)</th>
              <th>Approved (L)</th>
              <th>Keputusan</th>
              <th>Alasan / Catatan</th>
            </tr>
          </thead>
          <tbody id="apprLinesBody"></tbody>
        </table>
      </div>
      <div class="flex justify-end gap-2 pt-1">
        <button type="button" onclick="closeApprovalModal()" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs">Batal</button>
        <button type="button" onclick="saveUnitApprovals()" class="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs">Simpan Keputusan</button>
      </div>
    </div>
  </div>

  <!-- MODAL: INPUT YONYOU (KTU) -->
  <div id="yonyouModal" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
    <div class="panel rounded-xl max-w-3xl w-full p-4 space-y-3 my-auto max-h-[92vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-2">
        <div>
          <div class="text-sm font-bold text-white" id="ynyModalTitle">Input Nomor Dokumen Yonyou</div>
          <div class="text-[11px] text-slate-400" id="ynyModalMeta">-</div>
        </div>
        <button onclick="closeYonyouModal()" class="text-slate-400 hover:text-white text-lg px-1">✕</button>
      </div>
      <input type="hidden" id="ynyReqId" />
      <div class="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-wrap items-center gap-2 text-[11px]">
        <span class="text-slate-300 font-semibold">Terapkan 1 No. ke Semua Unit Approved:</span>
        <input type="text" id="ynyBulkInput" placeholder="Contoh: YNY-2026-9001" class="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 font-mono w-44 text-white" />
        <button type="button" onclick="applyBulkYonyou()" class="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold">Terapkan Semua</button>
      </div>
      <div class="overflow-x-auto border border-slate-800 rounded-lg">
        <table class="w-full tbl text-left">
          <thead class="bg-slate-900/90">
            <tr>
              <th>Unit</th>
              <th>Operator</th>
              <th>Lokasi</th>
              <th class="text-right">Approved (L)</th>
              <th class="w-48">No. Dokumen Yonyou</th>
            </tr>
          </thead>
          <tbody id="ynyLinesBody"></tbody>
        </table>
      </div>
      <div class="flex justify-end gap-2 pt-1">
        <button type="button" onclick="closeYonyouModal()" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs">Batal</button>
        <button type="button" onclick="saveYonyouFromModal()" class="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs">Simpan Yonyou</button>
      </div>
    </div>
  </div>

  <!-- MODAL: NEW / EDIT REQUEST -->
  <div id="newRequestModal" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
    <div class="glass-card rounded-2xl max-w-6xl w-full p-5 space-y-4 my-auto max-h-[96vh] min-h-[88vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-base sm:text-lg font-bold text-white" id="reqModalTitle">New Request BBM</h3>
          <p class="text-xs text-slate-400">Requestor: <b class="text-white" id="modalReqName">-</b> • Divisi: <b class="text-sky-300" id="modalReqDiv">-</b> • Manager: <b class="text-amber-300" id="modalReqMgr">-</b></p>
        </div>
        <button onclick="closeNewRequestModal()" class="text-slate-400 hover:text-white text-xl px-2">✕</button>
      </div>

      <form id="modalRequestForm" class="space-y-4 text-xs">
        <input type="hidden" id="editingDraftId" />
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="text-slate-400 block mb-1">Tanggal Request (Anti Back-Date)</label>
            <input type="date" id="modalReqDate" required onchange="validateBackDate()" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
            <div id="backDateMsg" class="text-[11px] text-rose-400 hidden mt-1">Tanggal tidak boleh mundur dari hari ini.</div>
          </div>
          <div>
            <label class="text-slate-400 block mb-1">Jam Permintaan Pengisian</label>
            <input type="time" id="modalReqTime" value="07:30" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
          </div>
          <div>
            <label class="text-slate-400 block mb-1">Nomor HP Bisa Dihubungi</label>
            <input type="tel" id="modalReqPhone" placeholder="0812xxxxxxxx" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" />
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="addModalLine()" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 font-semibold">+ Tambah Baris</button>
            <button type="button" onclick="addModalLines(10)" class="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-200 font-semibold">+ Tambah 10 Baris</button>
            <button type="button" id="btnClearLines" onclick="clearAllModalLines()" class="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-semibold">🗑 Hapus Semua</button>
            <button type="button" onclick="openPrevDayModal()" class="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-semibold">
              📋 Ambil Data Hari Sebelumnya
            </button>
          </div>
          <div class="text-slate-400">Total Liter: <b class="text-emerald-400" id="modalTotalLiters">0 L</b></div>
        </div>

        <div class="overflow-x-auto border border-slate-800 rounded-xl min-h-[460px] pb-56">
          <table class="w-full text-xs text-left min-w-[900px]">
            <thead class="bg-slate-900/90 text-slate-400">
              <tr>
                <th class="py-2 px-2 w-56">Nomor Unit (Contains)</th>
                <th class="py-2 px-2 w-36">Operator</th>
                <th class="py-2 px-2 w-24">Liter</th>
                <th class="py-2 px-2 w-32">Station / Mobile</th>
                <th class="py-2 px-2 w-36">Lokasi</th>
                <th class="py-2 px-2 w-28">Block LC</th>
                <th class="py-2 px-2 w-28">Paddock Agri</th>
                <th class="py-2 px-2 w-12 text-center">Hapus</th>
              </tr>
            </thead>
            <tbody id="modalLinesBody" class="divide-y divide-slate-800/70 bg-slate-950/60"></tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <button type="button" onclick="closeNewRequestModal()" class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold">Batal</button>
          <button type="button" onclick="saveRequestFromModal('DRAFT')" class="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold">Simpan Draft</button>
          <button type="button" onclick="saveRequestFromModal('SUBMIT')" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-500 hover:to-cyan-400 text-white font-bold shadow-lg">
            Submit Request
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL: CHECKLIST DATA HARI SEBELUMNYA -->
  <div id="prevDayModal" class="fixed inset-0 z-[60] hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="glass-card rounded-2xl max-w-2xl w-full p-5 space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-base font-bold text-white">Ambil Data Hari Sebelumnya</h3>
          <p class="text-xs text-slate-400">Centang unit yang akan diajukan kembali, hilangkan centang untuk yang tidak perlu.</p>
        </div>
        <button onclick="closePrevDayModal()" class="text-slate-400 hover:text-white text-lg">✕</button>
      </div>
      <div class="flex items-center justify-between text-xs">
        <button type="button" onclick="toggleAllPrevDay(true)" class="text-sky-400 hover:underline">Pilih Semua</button>
        <button type="button" onclick="toggleAllPrevDay(false)" class="text-slate-400 hover:underline">Kosongkan</button>
      </div>
      <div id="prevDayList" class="space-y-2 max-h-72 overflow-y-auto text-xs"></div>
      <div class="flex justify-end gap-2">
        <button type="button" onclick="closePrevDayModal()" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs">Batal</button>
        <button type="button" onclick="applySelectedPrevDay()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs">Masukkan Item Terpilih</button>
      </div>
    </div>
  </div>

  <!-- MODAL: EKSEKUSI FUELMAN -->
  <div id="execModal" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="glass-card rounded-2xl max-w-md w-full p-5 space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-bold text-white">Eksekusi Pengisian (Hard-Cap)</h3>
        <button onclick="closeExecModal()" class="text-slate-400 hover:text-white">✕</button>
      </div>
      <form id="execForm" class="space-y-3 text-xs">
        <input type="hidden" id="execReqId" /><input type="hidden" id="execLineIdx" />
        <div id="execInfo" class="p-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-200"></div>
        <div><label class="text-slate-400 block mb-1">Tangki / FT</label><select id="execTankId" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2"></select></div>
        <div><label class="text-slate-400 block mb-1">Material</label><select id="execMat" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2"></select></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="text-slate-400 block mb-1">Liter Keluar</label><input type="number" step="0.1" min="0.1" id="execLiters" required class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" /></div>
          <div><label class="text-slate-400 block mb-1" id="execHmLabel">HM / KM</label><input type="text" inputmode="decimal" id="execHmKm" oninput="checkMeter()" autocomplete="off" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2" /></div>
        </div>
        <div id="execMeterBox"><div id="execHmInfo" class="text-slate-400"></div><label class="flex items-center gap-2 mt-1 text-slate-300"><input type="checkbox" id="execReset" onchange="checkMeter()" /> Meter diganti / angka sebelumnya salah</label></div>
        <div id="execWarning" class="hidden p-2.5 rounded-xl bg-rose-950/60 border border-rose-700 text-rose-200"></div>
        <div class="flex justify-end gap-2">
          <button type="button" onclick="closeExecModal()" class="px-4 py-2 rounded-xl bg-slate-800">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">Konfirmasi</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODAL: TUTUP SHIFT -->
  <div id="closeShiftModal" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
    <form id="closeShiftForm" class="glass-card rounded-2xl max-w-md w-full p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between"><h3 class="text-base font-bold text-white">Tutup Shift (Post-ops)</h3><button type="button" onclick="closeCloseShift()" class="text-slate-400 hover:text-white">✕</button></div>
      <div class="grid grid-cols-2 gap-2">
        <label class="space-y-1"><span class="text-slate-400">Sounding akhir</span><input type="number" step="0.1" id="csSound" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /></label>
        <label class="space-y-1"><span class="text-slate-400">No. segel akhir</span><input type="text" id="csSeal" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /></label>
      </div>
      <div class="space-y-1"><div class="text-slate-400">Totalisator outlet akhir</div><div id="csOutlets" class="space-y-1.5"></div></div>
      <label class="space-y-1 block"><span class="text-slate-400">Totalisator inlet akhir</span><input type="number" step="0.1" id="csInlet" required class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /></label>
      <input type="text" id="csNote" placeholder="Catatan (wajib jika totalisator ≠ pengisian tercatat)" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" />
      <div id="csInfo" class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300"></div>
      <div class="flex justify-end gap-2"><button type="button" onclick="closeCloseShift()" class="px-4 py-2 rounded-xl bg-slate-800">Batal</button><button type="submit" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold">Tutup shift</button></div>
    </form>
  </div>

  <!-- MODAL: EXPORT -->
  <div id="exportModal" class="fixed inset-0 z-50 hidden bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="glass-card rounded-2xl max-w-sm w-full p-5 space-y-3 text-xs">
      <div class="flex items-center justify-between"><h3 class="text-base font-bold text-white">Export Data</h3><button onclick="document.getElementById('exportModal').classList.add('hidden')">✕</button></div>
      <button onclick="exportJSON()" class="w-full py-2.5 rounded-xl bg-sky-600 font-semibold text-white">Backup JSON</button>
      <button onclick="exportTransactionsCSV()" class="w-full py-2.5 rounded-xl bg-slate-800 border border-slate-700 font-semibold">Transaksi CSV</button>
      <button onclick="exportAllTransactionsExcel()" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white">Semua Transaksi (Excel)</button>
      <button onclick="exportRequestsExcel(state.requests.filter(r => r.status !== 'DRAFT'), 'permintaan_bbm_semua')" class="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 font-semibold text-white">Semua Permintaan + Detail Unit (Excel)</button>
    </div>
  </div>

  <script>
var qrcode=function(){var t=function(t,r){var e=t,n=g[r],o=null,i=0,a=null,u=[],f={},c=function(t,r){o=function(t){for(var r=new Array(t),e=0;e<t;e+=1){r[e]=new Array(t);for(var n=0;n<t;n+=1)r[e][n]=null}return r}(i=4*e+17),l(0,0),l(i-7,0),l(0,i-7),s(),h(),d(t,r),e>=7&&v(t),null==a&&(a=p(e,n,u)),w(a,r)},l=function(t,r){for(var e=-1;e<=7;e+=1)if(!(t+e<=-1||i<=t+e))for(var n=-1;n<=7;n+=1)r+n<=-1||i<=r+n||(o[t+e][r+n]=0<=e&&e<=6&&(0==n||6==n)||0<=n&&n<=6&&(0==e||6==e)||2<=e&&e<=4&&2<=n&&n<=4)},h=function(){for(var t=8;t<i-8;t+=1)null==o[t][6]&&(o[t][6]=t%2==0);for(var r=8;r<i-8;r+=1)null==o[6][r]&&(o[6][r]=r%2==0)},s=function(){for(var t=B.getPatternPosition(e),r=0;r<t.length;r+=1)for(var n=0;n<t.length;n+=1){var i=t[r],a=t[n];if(null==o[i][a])for(var u=-2;u<=2;u+=1)for(var f=-2;f<=2;f+=1)o[i+u][a+f]=-2==u||2==u||-2==f||2==f||0==u&&0==f}},v=function(t){for(var r=B.getBCHTypeNumber(e),n=0;n<18;n+=1){var a=!t&&1==(r>>n&1);o[Math.floor(n/3)][n%3+i-8-3]=a}for(n=0;n<18;n+=1){a=!t&&1==(r>>n&1);o[n%3+i-8-3][Math.floor(n/3)]=a}},d=function(t,r){for(var e=n<<3|r,a=B.getBCHTypeInfo(e),u=0;u<15;u+=1){var f=!t&&1==(a>>u&1);u<6?o[u][8]=f:u<8?o[u+1][8]=f:o[i-15+u][8]=f}for(u=0;u<15;u+=1){f=!t&&1==(a>>u&1);u<8?o[8][i-u-1]=f:u<9?o[8][15-u-1+1]=f:o[8][15-u-1]=f}o[i-8][8]=!t},w=function(t,r){for(var e=-1,n=i-1,a=7,u=0,f=B.getMaskFunction(r),c=i-1;c>0;c-=2)for(6==c&&(c-=1);;){for(var g=0;g<2;g+=1)if(null==o[n][c-g]){var l=!1;u<t.length&&(l=1==(t[u]>>>a&1)),f(n,c-g)&&(l=!l),o[n][c-g]=l,-1==(a-=1)&&(u+=1,a=7)}if((n+=e)<0||i<=n){n-=e,e=-e;break}}},p=function(t,r,e){for(var n=A.getRSBlocks(t,r),o=b(),i=0;i<e.length;i+=1){var a=e[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var u=0;for(i=0;i<n.length;i+=1)u+=n[i].dataCount;if(o.getLengthInBits()>8*u)throw"code length overflow. ("+o.getLengthInBits()+">"+8*u+")";for(o.getLengthInBits()+4<=8*u&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=8*u||(o.put(236,8),o.getLengthInBits()>=8*u));)o.put(17,8);return function(t,r){for(var e=0,n=0,o=0,i=new Array(r.length),a=new Array(r.length),u=0;u<r.length;u+=1){var f=r[u].dataCount,c=r[u].totalCount-f;n=Math.max(n,f),o=Math.max(o,c),i[u]=new Array(f);for(var g=0;g<i[u].length;g+=1)i[u][g]=255&t.getBuffer()[g+e];e+=f;var l=B.getErrorCorrectPolynomial(c),h=k(i[u],l.getLength()-1).mod(l);for(a[u]=new Array(l.getLength()-1),g=0;g<a[u].length;g+=1){var s=g+h.getLength()-a[u].length;a[u][g]=s>=0?h.getAt(s):0}}var v=0;for(g=0;g<r.length;g+=1)v+=r[g].totalCount;var d=new Array(v),w=0;for(g=0;g<n;g+=1)for(u=0;u<r.length;u+=1)g<i[u].length&&(d[w]=i[u][g],w+=1);for(g=0;g<o;g+=1)for(u=0;u<r.length;u+=1)g<a[u].length&&(d[w]=a[u][g],w+=1);return d}(o,n)};f.addData=function(t,r){var e=null;switch(r=r||"Byte"){case"Numeric":e=M(t);break;case"Alphanumeric":e=x(t);break;case"Byte":e=m(t);break;case"Kanji":e=L(t);break;default:throw"mode:"+r}u.push(e),a=null},f.isDark=function(t,r){if(t<0||i<=t||r<0||i<=r)throw t+","+r;return o[t][r]},f.getModuleCount=function(){return i},f.make=function(){if(e<1){for(var t=1;t<40;t++){for(var r=A.getRSBlocks(t,n),o=b(),i=0;i<u.length;i++){var a=u[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var g=0;for(i=0;i<r.length;i++)g+=r[i].dataCount;if(o.getLengthInBits()<=8*g)break}e=t}c(!1,function(){for(var t=0,r=0,e=0;e<8;e+=1){c(!0,e);var n=B.getLostPoint(f);(0==e||t>n)&&(t=n,r=e)}return r}())},f.createTableTag=function(t,r){t=t||2;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+(r=void 0===r?4*t:r)+"px;",e+='">',e+="<tbody>";for(var n=0;n<f.getModuleCount();n+=1){e+="<tr>";for(var o=0;o<f.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+t+"px;",e+=" height: "+t+"px;",e+=" background-color: ",e+=f.isDark(n,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>"},f.createSvgTag=function(t,r,e,n){var o={};"object"==typeof arguments[0]&&(t=(o=arguments[0]).cellSize,r=o.margin,e=o.alt,n=o.title),t=t||2,r=void 0===r?4*t:r,(e="string"==typeof e?{text:e}:e||{}).text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,(n="string"==typeof n?{text:n}:n||{}).text=n.text||null,n.id=n.text?n.id||"qrcode-title":null;var i,a,u,c,g=f.getModuleCount()*t+2*r,l="";for(c="l"+t+",0 0,"+t+" -"+t+",0 0,-"+t+"z ",l+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',l+=o.scalable?"":' width="'+g+'px" height="'+g+'px"',l+=' viewBox="0 0 '+g+" "+g+'" ',l+=' preserveAspectRatio="xMinYMin meet"',l+=n.text||e.text?' role="img" aria-labelledby="'+y([n.id,e.id].join(" ").trim())+'"':"",l+=">",l+=n.text?'<title id="'+y(n.id)+'">'+y(n.text)+"</title>":"",l+=e.text?'<description id="'+y(e.id)+'">'+y(e.text)+"</description>":"",l+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',l+='<path d="',a=0;a<f.getModuleCount();a+=1)for(u=a*t+r,i=0;i<f.getModuleCount();i+=1)f.isDark(a,i)&&(l+="M"+(i*t+r)+","+u+c);return l+='" stroke="transparent" fill="black"/>',l+="</svg>"},f.createDataURL=function(t,r){t=t||2,r=void 0===r?4*t:r;var e=f.getModuleCount()*t+2*r,n=r,o=e-r;return I(e,e,function(r,e){if(n<=r&&r<o&&n<=e&&e<o){var i=Math.floor((r-n)/t),a=Math.floor((e-n)/t);return f.isDark(a,i)?0:1}return 1})},f.createImgTag=function(t,r,e){t=t||2,r=void 0===r?4*t:r;var n=f.getModuleCount()*t+2*r,o="";return o+="<img",o+=' src="',o+=f.createDataURL(t,r),o+='"',o+=' width="',o+=n,o+='"',o+=' height="',o+=n,o+='"',e&&(o+=' alt="',o+=y(e),o+='"'),o+="/>"};var y=function(t){for(var r="",e=0;e<t.length;e+=1){var n=t.charAt(e);switch(n){case"<":r+="&lt;";break;case">":r+="&gt;";break;case"&":r+="&amp;";break;case'"':r+="&quot;";break;default:r+=n}}return r};return f.createASCII=function(t,r){if((t=t||1)<2)return function(t){t=void 0===t?2:t;var r,e,n,o,i,a=1*f.getModuleCount()+2*t,u=t,c=a-t,g={"██":"█","█ ":"▀"," █":"▄","  ":" "},l={"██":"▀","█ ":"▀"," █":" ","  ":" "},h="";for(r=0;r<a;r+=2){for(n=Math.floor((r-u)/1),o=Math.floor((r+1-u)/1),e=0;e<a;e+=1)i="█",u<=e&&e<c&&u<=r&&r<c&&f.isDark(n,Math.floor((e-u)/1))&&(i=" "),u<=e&&e<c&&u<=r+1&&r+1<c&&f.isDark(o,Math.floor((e-u)/1))?i+=" ":i+="█",h+=t<1&&r+1>=c?l[i]:g[i];h+="\n"}return a%2&&t>0?h.substring(0,h.length-a-1)+Array(a+1).join("▀"):h.substring(0,h.length-1)}(r);t-=1,r=void 0===r?2*t:r;var e,n,o,i,a=f.getModuleCount()*t+2*r,u=r,c=a-r,g=Array(t+1).join("██"),l=Array(t+1).join("  "),h="",s="";for(e=0;e<a;e+=1){for(o=Math.floor((e-u)/t),s="",n=0;n<a;n+=1)i=1,u<=n&&n<c&&u<=e&&e<c&&f.isDark(o,Math.floor((n-u)/t))&&(i=0),s+=i?g:l;for(o=0;o<t;o+=1)h+=s+"\n"}return h.substring(0,h.length-1)},f.renderTo2dContext=function(t,r){r=r||2;for(var e=f.getModuleCount(),n=0;n<e;n++)for(var o=0;o<e;o++)t.fillStyle=f.isDark(n,o)?"black":"white",t.fillRect(n*r,o*r,r,r)},f};t.stringToBytes=(t.stringToBytesFuncs={default:function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);r.push(255&n)}return r}}).default,t.createStringToBytes=function(t,r){var e=function(){for(var e=S(t),n=function(){var t=e.read();if(-1==t)throw"eof";return t},o=0,i={};;){var a=e.read();if(-1==a)break;var u=n(),f=n()<<8|n();i[String.fromCharCode(a<<8|u)]=f,o+=1}if(o!=r)throw o+" != "+r;return i}(),n="?".charCodeAt(0);return function(t){for(var r=[],o=0;o<t.length;o+=1){var i=t.charCodeAt(o);if(i<128)r.push(i);else{var a=e[t.charAt(o)];"number"==typeof a?(255&a)==a?r.push(a):(r.push(a>>>8),r.push(255&a)):r.push(n)}}return r}};var r,e,n,o,i,a=1,u=2,f=4,c=8,g={L:1,M:0,Q:3,H:2},l=0,h=1,s=2,v=3,d=4,w=5,p=6,y=7,B=(r=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,n=7973,i=function(t){for(var r=0;0!=t;)r+=1,t>>>=1;return r},(o={}).getBCHTypeInfo=function(t){for(var r=t<<10;i(r)-i(e)>=0;)r^=e<<i(r)-i(e);return 21522^(t<<10|r)},o.getBCHTypeNumber=function(t){for(var r=t<<12;i(r)-i(n)>=0;)r^=n<<i(r)-i(n);return t<<12|r},o.getPatternPosition=function(t){return r[t-1]},o.getMaskFunction=function(t){switch(t){case l:return function(t,r){return(t+r)%2==0};case h:return function(t,r){return t%2==0};case s:return function(t,r){return r%3==0};case v:return function(t,r){return(t+r)%3==0};case d:return function(t,r){return(Math.floor(t/2)+Math.floor(r/3))%2==0};case w:return function(t,r){return t*r%2+t*r%3==0};case p:return function(t,r){return(t*r%2+t*r%3)%2==0};case y:return function(t,r){return(t*r%3+(t+r)%2)%2==0};default:throw"bad maskPattern:"+t}},o.getErrorCorrectPolynomial=function(t){for(var r=k([1],0),e=0;e<t;e+=1)r=r.multiply(k([1,C.gexp(e)],0));return r},o.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case a:return 10;case u:return 9;case f:case c:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case a:return 12;case u:return 11;case f:return 16;case c:return 10;default:throw"mode:"+t}else{if(!(r<41))throw"type:"+r;switch(t){case a:return 14;case u:return 13;case f:return 16;case c:return 12;default:throw"mode:"+t}}},o.getLostPoint=function(t){for(var r=t.getModuleCount(),e=0,n=0;n<r;n+=1)for(var o=0;o<r;o+=1){for(var i=0,a=t.isDark(n,o),u=-1;u<=1;u+=1)if(!(n+u<0||r<=n+u))for(var f=-1;f<=1;f+=1)o+f<0||r<=o+f||0==u&&0==f||a==t.isDark(n+u,o+f)&&(i+=1);i>5&&(e+=3+i-5)}for(n=0;n<r-1;n+=1)for(o=0;o<r-1;o+=1){var c=0;t.isDark(n,o)&&(c+=1),t.isDark(n+1,o)&&(c+=1),t.isDark(n,o+1)&&(c+=1),t.isDark(n+1,o+1)&&(c+=1),0!=c&&4!=c||(e+=3)}for(n=0;n<r;n+=1)for(o=0;o<r-6;o+=1)t.isDark(n,o)&&!t.isDark(n,o+1)&&t.isDark(n,o+2)&&t.isDark(n,o+3)&&t.isDark(n,o+4)&&!t.isDark(n,o+5)&&t.isDark(n,o+6)&&(e+=40);for(o=0;o<r;o+=1)for(n=0;n<r-6;n+=1)t.isDark(n,o)&&!t.isDark(n+1,o)&&t.isDark(n+2,o)&&t.isDark(n+3,o)&&t.isDark(n+4,o)&&!t.isDark(n+5,o)&&t.isDark(n+6,o)&&(e+=40);var g=0;for(o=0;o<r;o+=1)for(n=0;n<r;n+=1)t.isDark(n,o)&&(g+=1);return e+=Math.abs(100*g/r/r-50)/5*10},o),C=function(){for(var t=new Array(256),r=new Array(256),e=0;e<8;e+=1)t[e]=1<<e;for(e=8;e<256;e+=1)t[e]=t[e-4]^t[e-5]^t[e-6]^t[e-8];for(e=0;e<255;e+=1)r[t[e]]=e;var n={glog:function(t){if(t<1)throw"glog("+t+")";return r[t]},gexp:function(r){for(;r<0;)r+=255;for(;r>=256;)r-=255;return t[r]}};return n}();function k(t,r){if(void 0===t.length)throw t.length+"/"+r;var e=function(){for(var e=0;e<t.length&&0==t[e];)e+=1;for(var n=new Array(t.length-e+r),o=0;o<t.length-e;o+=1)n[o]=t[o+e];return n}(),n={getAt:function(t){return e[t]},getLength:function(){return e.length},multiply:function(t){for(var r=new Array(n.getLength()+t.getLength()-1),e=0;e<n.getLength();e+=1)for(var o=0;o<t.getLength();o+=1)r[e+o]^=C.gexp(C.glog(n.getAt(e))+C.glog(t.getAt(o)));return k(r,0)},mod:function(t){if(n.getLength()-t.getLength()<0)return n;for(var r=C.glog(n.getAt(0))-C.glog(t.getAt(0)),e=new Array(n.getLength()),o=0;o<n.getLength();o+=1)e[o]=n.getAt(o);for(o=0;o<t.getLength();o+=1)e[o]^=C.gexp(C.glog(t.getAt(o))+r);return k(e,0).mod(t)}};return n}var A=function(){var t=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],r=function(t,r){var e={};return e.totalCount=t,e.dataCount=r,e},e={};return e.getRSBlocks=function(e,n){var o=function(r,e){switch(e){case g.L:return t[4*(r-1)+0];case g.M:return t[4*(r-1)+1];case g.Q:return t[4*(r-1)+2];case g.H:return t[4*(r-1)+3];default:return}}(e,n);if(void 0===o)throw"bad rs block @ typeNumber:"+e+"/errorCorrectionLevel:"+n;for(var i=o.length/3,a=[],u=0;u<i;u+=1)for(var f=o[3*u+0],c=o[3*u+1],l=o[3*u+2],h=0;h<f;h+=1)a.push(r(c,l));return a},e}(),b=function(){var t=[],r=0,e={getBuffer:function(){return t},getAt:function(r){var e=Math.floor(r/8);return 1==(t[e]>>>7-r%8&1)},put:function(t,r){for(var n=0;n<r;n+=1)e.putBit(1==(t>>>r-n-1&1))},getLengthInBits:function(){return r},putBit:function(e){var n=Math.floor(r/8);t.length<=n&&t.push(0),e&&(t[n]|=128>>>r%8),r+=1}};return e},M=function(t){var r=a,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+2<r.length;)t.put(o(r.substring(n,n+3)),10),n+=3;n<r.length&&(r.length-n==1?t.put(o(r.substring(n,n+1)),4):r.length-n==2&&t.put(o(r.substring(n,n+2)),7))}},o=function(t){for(var r=0,e=0;e<t.length;e+=1)r=10*r+i(t.charAt(e));return r},i=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);throw"illegal char :"+t};return n},x=function(t){var r=u,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+1<r.length;)t.put(45*o(r.charAt(n))+o(r.charAt(n+1)),11),n+=2;n<r.length&&t.put(o(r.charAt(n)),6)}},o=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);if("A"<=t&&t<="Z")return t.charCodeAt(0)-"A".charCodeAt(0)+10;switch(t){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+t}};return n},m=function(r){var e=f,n=t.stringToBytes(r),o={getMode:function(){return e},getLength:function(t){return n.length},write:function(t){for(var r=0;r<n.length;r+=1)t.put(n[r],8)}};return o},L=function(r){var e=c,n=t.stringToBytesFuncs.SJIS;if(!n)throw"sjis not supported.";!function(){var t=n("友");if(2!=t.length||38726!=(t[0]<<8|t[1]))throw"sjis not supported."}();var o=n(r),i={getMode:function(){return e},getLength:function(t){return~~(o.length/2)},write:function(t){for(var r=o,e=0;e+1<r.length;){var n=(255&r[e])<<8|255&r[e+1];if(33088<=n&&n<=40956)n-=33088;else{if(!(57408<=n&&n<=60351))throw"illegal char at "+(e+1)+"/"+n;n-=49472}n=192*(n>>>8&255)+(255&n),t.put(n,13),e+=2}if(e<r.length)throw"illegal char at "+(e+1)}};return i},D=function(){var t=[],r={writeByte:function(r){t.push(255&r)},writeShort:function(t){r.writeByte(t),r.writeByte(t>>>8)},writeBytes:function(t,e,n){e=e||0,n=n||t.length;for(var o=0;o<n;o+=1)r.writeByte(t[o+e])},writeString:function(t){for(var e=0;e<t.length;e+=1)r.writeByte(t.charCodeAt(e))},toByteArray:function(){return t},toString:function(){var r="";r+="[";for(var e=0;e<t.length;e+=1)e>0&&(r+=","),r+=t[e];return r+="]"}};return r},S=function(t){var r=t,e=0,n=0,o=0,i={read:function(){for(;o<8;){if(e>=r.length){if(0==o)return-1;throw"unexpected end of file./"+o}var t=r.charAt(e);if(e+=1,"="==t)return o=0,-1;t.match(/^\s$/)||(n=n<<6|a(t.charCodeAt(0)),o+=6)}var i=n>>>o-8&255;return o-=8,i}},a=function(t){if(65<=t&&t<=90)return t-65;if(97<=t&&t<=122)return t-97+26;if(48<=t&&t<=57)return t-48+52;if(43==t)return 62;if(47==t)return 63;throw"c:"+t};return i},I=function(t,r,e){for(var n=function(t,r){var e=t,n=r,o=new Array(t*r),i={setPixel:function(t,r,n){o[r*e+t]=n},write:function(t){t.writeString("GIF87a"),t.writeShort(e),t.writeShort(n),t.writeByte(128),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(255),t.writeByte(255),t.writeByte(255),t.writeString(","),t.writeShort(0),t.writeShort(0),t.writeShort(e),t.writeShort(n),t.writeByte(0);var r=a(2);t.writeByte(2);for(var o=0;r.length-o>255;)t.writeByte(255),t.writeBytes(r,o,255),o+=255;t.writeByte(r.length-o),t.writeBytes(r,o,r.length-o),t.writeByte(0),t.writeString(";")}},a=function(t){for(var r=1<<t,e=1+(1<<t),n=t+1,i=u(),a=0;a<r;a+=1)i.add(String.fromCharCode(a));i.add(String.fromCharCode(r)),i.add(String.fromCharCode(e));var f,c,g,l=D(),h=(f=l,c=0,g=0,{write:function(t,r){if(t>>>r!=0)throw"length over";for(;c+r>=8;)f.writeByte(255&(t<<c|g)),r-=8-c,t>>>=8-c,g=0,c=0;g|=t<<c,c+=r},flush:function(){c>0&&f.writeByte(g)}});h.write(r,n);var s=0,v=String.fromCharCode(o[s]);for(s+=1;s<o.length;){var d=String.fromCharCode(o[s]);s+=1,i.contains(v+d)?v+=d:(h.write(i.indexOf(v),n),i.size()<4095&&(i.size()==1<<n&&(n+=1),i.add(v+d)),v=d)}return h.write(i.indexOf(v),n),h.write(e,n),h.flush(),l.toByteArray()},u=function(){var t={},r=0,e={add:function(n){if(e.contains(n))throw"dup key:"+n;t[n]=r,r+=1},size:function(){return r},indexOf:function(r){return t[r]},contains:function(r){return void 0!==t[r]}};return e};return i}(t,r),o=0;o<r;o+=1)for(var i=0;i<t;i+=1)n.setPixel(i,o,e(i,o));var a=D();n.write(a);for(var u=function(){var t=0,r=0,e=0,n="",o={},i=function(t){n+=String.fromCharCode(a(63&t))},a=function(t){if(t<0);else{if(t<26)return 65+t;if(t<52)return t-26+97;if(t<62)return t-52+48;if(62==t)return 43;if(63==t)return 47}throw"n:"+t};return o.writeByte=function(n){for(t=t<<8|255&n,r+=8,e+=1;r>=6;)i(t>>>r-6),r-=6},o.flush=function(){if(r>0&&(i(t<<6-r),t=0,r=0),e%3!=0)for(var o=3-e%3,a=0;a<o;a+=1)n+="="},o.toString=function(){return n},o}(),f=a.toByteArray(),c=0;c<f.length;c+=1)u.writeByte(f[c]);return u.flush(),"data:image/gif;base64,"+u};return t}();qrcode.stringToBytesFuncs["UTF-8"]=function(t){return function(t){for(var r=[],e=0;e<t.length;e++){var n=t.charCodeAt(e);n<128?r.push(n):n<2048?r.push(192|n>>6,128|63&n):n<55296||n>=57344?r.push(224|n>>12,128|n>>6&63,128|63&n):(e++,n=65536+((1023&n)<<10|1023&t.charCodeAt(e)),r.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|63&n))}return r}(t)},function(t){"function"==typeof define&&define.amd?define([],t):"object"==typeof exports&&(module.exports=t())}(function(){return qrcode});
  </script>
  <script src="supabase-config.js"></script>
  <script>
    // ============ KONFIGURASI (diisi lewat supabase-config.js) ============
    // Isi URL dan anon key proyek Supabase untuk mode multi-user (Postgres + login email).
    // Dibiarkan kosong = mode lokal (data di browser, ada pilihan akun demo).
    const SUPABASE_URL = window.FMS_SUPABASE_URL || '', SUPABASE_KEY = window.FMS_SUPABASE_ANON_KEY || '';
    const COMPANY = { name: 'PT. Global Papua Abadi', system: 'Fuel Management System' };
    const CLOUD = !!(SUPABASE_URL && SUPABASE_KEY);
    // Email super user (mode online). Email di daftar ini otomatis menjadi ADMIN di tampilan saat login pertama.
    // Catatan: hak tulis sebenarnya dijaga RLS di database, jadi akun admin pertama dibuat lewat supabase_schema.sql.
    const SUPER_ADMIN_EMAILS = window.FMS_SUPER_ADMIN_EMAILS || []; // isi di file supabase-config.js
    const LOCAL_ADMIN = { id: 'ACC-ADMIN-1', name: 'Super Admin', username: 'admin', role: 'ADMIN', division: 'Administrator', manager: '-', jobdesc: 'Administrator sistem' };
    const ROLES = ['KTU', 'MANDOR', 'ASISTEN', 'MANAGER', 'WAREHOUSE', 'DRIVER_FT', 'FUELMAN', 'ADMIN_WH', 'ADMIN', 'MANAJEMEN'];
    const ROLE_LABEL = { KTU: 'KTU', MANDOR: 'Mandor', ASISTEN: 'Asisten', MANAGER: 'Manager', WAREHOUSE: 'Warehouse', DRIVER_FT: 'Driver FT', FUELMAN: 'Fuelman', ADMIN_WH: 'Admin WH', ADMIN: 'Admin Sistem', MANAJEMEN: 'Manajemen' };
    const OPERATOR_ROLES = ['FUELMAN', 'DRIVER_FT'];
    const MATERIALS = ['B40', 'B50', 'B100', 'Dexlite', 'Pertamax'];
    const MODULES = [
      { key: 'requests', label: 'Request BBM' }, { key: 'approval', label: 'Approval Mgr' }, { key: 'ktu', label: 'KTU & BPS' },
      { key: 'dispatch', label: 'Rute & FT' }, { key: 'timesheet', label: 'Fuelman & TS' }, { key: 'gi', label: 'Good Issue (GI)' }, { key: 'master', label: 'Master DB' }, { key: 'report', label: 'Report Transaksi' }, { key: 'dashboard', label: 'Dashboard' }
    ];
    const DEFAULT_ROLE_MODULES = {
      ADMIN: MODULES.map(m => m.key),
      MANDOR: ['requests'], ASISTEN: ['requests'],
      MANAGER: ['requests', 'approval', 'report', 'dashboard'],
      KTU: ['requests', 'ktu', 'report', 'dashboard'],
      WAREHOUSE: ['requests', 'dispatch', 'timesheet', 'report', 'dashboard'],
      FUELMAN: ['timesheet'],
      DRIVER_FT: ['dispatch', 'timesheet'],
      ADMIN_WH: ['requests', 'dispatch', 'timesheet', 'gi', 'report', 'dashboard'],
      MANAJEMEN: ['requests', 'report', 'dashboard']
    };
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const STORAGE_KEY = 'FMS_TERPADU_V3_STATE';
    try { localStorage.removeItem('FMS_TERPADU_V2_STATE'); } catch (e) { }
    const EMPTY_STATE = { activeAccountId: '', docCounterByDate: {}, accounts: [], units: [], tanks: [], requests: [], timesheets: [], transactions: [], schedules: [], sessions: [], stockReports: [], roleModules: {} };

    const DEFAULT_STATE = { activeAccountId: 'ACC-ADMIN-1', docCounterByDate: {}, accounts: [{ ...LOCAL_ADMIN }], units: [], tanks: [], requests: [], timesheets: [], sessions: [], transactions: [], schedules: [], stockReports: [], roleModules: {} };

    // ===== Multi-material per tangki =====
    function tankMats(t) { return (t.materials && t.materials.length) ? t.materials : ['B50']; }
    function matStock(t, m) { return Number((t.stockByMat || {})[m]) || 0; }
    function recalcTankStock(t) { t.stock = Number(tankMats(t).reduce((a, m) => a + matStock(t, m), 0).toFixed(2)); }
    function adjustMat(t, m, delta) {
      t.stockByMat = t.stockByMat || {};
      if (!tankMats(t).includes(m)) t.materials = [...tankMats(t), m];
      t.stockByMat[m] = Number(Math.max(0, matStock(t, m) + delta).toFixed(2));
      recalcTankStock(t);
    }
    let state = loadState();
    let chartStockInstance = null;
    let chartZoneInstance = null;

    function normalizeState(st) {
      st.accounts = (st.accounts || []).map(a => ({ email: '', jobdesc: '', ...a }));
      if (!CLOUD && !st.accounts.some(a => a.role === 'ADMIN')) st.accounts.unshift({ email: '', ...LOCAL_ADMIN });
      if (!CLOUD) {
      }
      st.tanks = (st.tanks || []).map(t => ({ areas: t.category === 'mobile_ft' ? (t.zone === 'F3' ? ['F3', 'F4', 'F5'] : [t.zone]) : [], driver: '', driverPhone: '', plate: '', fuelmanIds: [], meters: [], ...t }));
      st.roleModules = { ...structuredClone(DEFAULT_ROLE_MODULES), ...(st.roleModules || {}) };
      st.docCounterByDate = st.docCounterByDate || {};
      st.schedules = (st.schedules || []).filter(x => x && x.date && x.ftId && Array.isArray(x.stops));
      st.tanks.forEach(t => {
        if (!Array.isArray(t.materials) || !t.materials.length) t.materials = [t.material || 'B50'];
        if (!t.stockByMat || typeof t.stockByMat !== 'object' || !Object.keys(t.stockByMat).length) t.stockByMat = { [t.materials[0]]: Number(t.stock) || 0 };
      });
      ['requests', 'units', 'timesheets', 'transactions', 'sessions', 'stockReports'].forEach(k => { st[k] = st[k] || []; });
      return st;
    }
    function loadState() {
      if (CLOUD) return normalizeState(structuredClone(EMPTY_STATE));
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return normalizeState(structuredClone(DEFAULT_STATE));
        return normalizeState({ ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) });
      } catch (e) {
        return normalizeState(structuredClone(DEFAULT_STATE));
      }
    }
    function saveState() {
      if (CLOUD) { queueSync(); return; }
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
      catch (e) { showToast('Penyimpanan browser penuh / gagal: ' + e.message + '. Aktifkan Supabase agar data tersimpan online.', 'error'); }
    }
    function getActiveAccount() {
      const a = state.accounts.find(x => x.id === state.activeAccountId);
      return a || (CLOUD ? null : state.accounts[0]);
    }
    function getTodayISO() { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    function hasRole(...roles) {
      const acc = getActiveAccount();
      return !!acc && (acc.role === 'ADMIN' || roles.includes(acc.role));
    }
    function isAdminAcc() { const a = getActiveAccount(); return !!a && a.role === 'ADMIN'; }
    function isViewer() { const a = getActiveAccount(); return !!a && a.role === 'MANAJEMEN'; }
    function moduleAllowed(key) {
      if (key === 'detail') key = 'report'; // akses sama dengan Report Transaksi
      const acc = getActiveAccount();
      if (!acc) return false;
      if (acc.role === 'ADMIN' || acc.role === 'MANAJEMEN') return true; // Manajemen: lihat semua menu
      if (key === 'master') return false;
      return (state.roleModules[acc.role] || DEFAULT_ROLE_MODULES[acc.role] || []).includes(key);
    }
    function showTab(tab) {
      if (!moduleAllowed(tab)) return;
      document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('nav-active', b.dataset.tab === tab));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById('tab-' + tab).classList.remove('hidden');
      if (tab === 'dashboard') renderDashboard();
      if (tab === 'report') renderReport();
      if (tab === 'detail') renderDetail();
      if (tab === 'dispatch') renderWhRequests();
    }
    function applyModuleAccess() {
      document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('hidden', !moduleAllowed(b.dataset.tab)));
      const adm = isAdminAcc() || isViewer();
      if (!adm) { toggleMasterMenu(false); document.querySelectorAll('.master-card').forEach(c => c.classList.add('hidden')); }
      document.getElementById('masterSubmenu').parentElement.classList.toggle('hidden', !adm);
      const cur = document.querySelector('.tab-panel:not(.hidden)');
      const curKey = cur ? cur.id.replace('tab-', '') : '';
      if (!moduleAllowed(curKey)) {
        const first = MODULES.find(m => moduleAllowed(m.key));
        if (first) showTab(first.key);
      }
    }
    function requireRole(roles, actionLabel) {
      if (hasRole(...roles)) return true;
      const acc = getActiveAccount();
      showToast(`Akses ditolak: ${actionLabel} khusus peran ${roles.join('/')}. Akun aktif: ${acc?.role || '-'}.`, 'error');
      return false;
    }

    function showToast(msg, type = 'info') {
      const colors = {
        info: 'bg-slate-900 border-sky-500 text-sky-100',
        success: 'bg-emerald-950 border-emerald-500 text-emerald-100',
        warn: 'bg-amber-950 border-amber-500 text-amber-100',
        error: 'bg-rose-950 border-rose-500 text-rose-100'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto px-4 py-3 rounded-xl border text-xs font-medium shadow-xl ${colors[type] || colors.info}`;
      el.textContent = msg;
      document.getElementById('toastContainer').appendChild(el);
      setTimeout(() => el.remove(), 3800);
    }

    function toggleSidebar(open) {
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('sidebarBackdrop');
      if (open) { sb.classList.remove('-translate-x-full'); bd.classList.remove('hidden'); }
      else { sb.classList.add('-translate-x-full'); bd.classList.add('hidden'); }
    }

    function toggleMasterMenu(forceState) {
      const sub = document.getElementById('masterSubmenu');
      const chev = document.getElementById('masterChevron');
      if (!sub || !chev) return;
      const shouldOpen = typeof forceState === 'boolean' ? forceState : sub.classList.contains('hidden');
      sub.classList.toggle('hidden', !shouldOpen);
      chev.style.transform = shouldOpen ? 'rotate(90deg)' : 'rotate(0deg)';
    }

    function openMasterSection(section) {
      if (!isAdminAcc()) return showToast('Database hanya bisa diakses ADMIN', 'error');
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('nav-active'));
      const masterBtn = document.querySelector('.nav-item[data-tab="master"]');
      if (masterBtn) masterBtn.classList.add('nav-active');
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById('tab-master').classList.remove('hidden');
      toggleMasterMenu(true);

      // Tampilkan hanya section master yang dipilih
      document.querySelectorAll('.master-card').forEach(card => {
        card.classList.toggle('hidden', card.id !== 'masterCard-' + section);
      });

      // Highlight submenu aktif
      document.querySelectorAll('.master-sub').forEach(btn => {
        const active = btn.dataset.masterSub === section;
        btn.classList.toggle('text-sky-300', active);
        btn.classList.toggle('bg-slate-800/80', active);
        btn.classList.toggle('font-semibold', active);
        btn.classList.toggle('text-slate-400', !active);
      });

      toggleSidebar(false);
    }

    // Form popup (tambah / edit) di Master DB
    function setFormModal(formId, on) { document.getElementById(formId + 'Modal').classList.toggle('hidden', !on); }
    document.querySelectorAll('.form-modal').forEach(m => { document.body.appendChild(m); m.addEventListener('mousedown', e => { if (e.target === m) window[m.dataset.close](); }); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.form-modal:not(.hidden)').forEach(m => window[m.dataset.close]()); });

    // Navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        if (!moduleAllowed(tab)) return;
        showTab(tab);
        if (tab === 'master') openMasterSection(isAdminAcc() ? 'accounts' : 'units');
        else toggleSidebar(false);
      });
    });

    function switchAccount(id) {
      state.activeAccountId = id;
      saveState();
      renderAll();
      showToast(`Login sebagai ${getActiveAccount().name}`, 'info');
    }

    function renderHeaderAndRequestInfo() {
      const acc = getActiveAccount();
      if (!acc) return;
      const sel = document.getElementById('accountSwitcher');
      sel.innerHTML = state.accounts.map(a => `<option value="${esc(a.id)}" ${a.id === acc.id ? 'selected' : ''}>${esc(a.name)} (${a.role})</option>`).join('');
      document.getElementById('hdrAccountName').textContent = acc.name;
      document.getElementById('hdrRoleBadge').textContent = acc.role;
      document.getElementById('hdrDivision').textContent = acc.division;
      document.getElementById('hdrManager').textContent = acc.manager;
      document.getElementById('hdrJobdesc').textContent = acc.jobdesc || '-';
      sel.classList.toggle('hidden', CLOUD);
      document.getElementById('btnLogout').classList.toggle('hidden', !CLOUD);

      document.getElementById('reqInfoName').textContent = acc.name;
      document.getElementById('reqInfoDiv').textContent = acc.division;
      document.getElementById('reqInfoManager').textContent = acc.manager;

      const newReqBtn = document.querySelector('#tab-requests button[onclick="openNewRequestModal()"]');
      if (newReqBtn) {
        const canCreate = hasRole('MANDOR', 'ASISTEN');
        newReqBtn.disabled = !canCreate;
        newReqBtn.classList.toggle('opacity-40', !canCreate);
        newReqBtn.classList.toggle('cursor-not-allowed', !canCreate);
        newReqBtn.title = canCreate ? 'Buat request baru' : 'Khusus MANDOR / ASISTEN';
      }

      const drafts = state.requests.filter(r => r.status === 'DRAFT').length;
      const submitted = state.requests.filter(r => r.status !== 'DRAFT').length;
      document.getElementById('reqInfoCounts').textContent = `${drafts} Draft • ${submitted} Submitted`;
    }

    // Anti Back-Date
    function validateBackDate() {
      const input = document.getElementById('modalReqDate');
      const msg = document.getElementById('backDateMsg');
      const today = getTodayISO();
      input.min = today;
      if (input.value && input.value < today) {
        msg.classList.remove('hidden');
        return false;
      }
      msg.classList.add('hidden');
      return true;
    }

    // New / Edit Request Modal
    function openNewRequestModal(existingId = null) {
      if (!requireRole(['MANDOR', 'ASISTEN'], 'Buat / Edit Request')) return;
      const acc = getActiveAccount();
      document.getElementById('modalReqName').textContent = acc.name;
      document.getElementById('modalReqDiv').textContent = acc.division;
      document.getElementById('modalReqMgr').textContent = acc.manager;
      document.getElementById('modalLinesBody').innerHTML = '';

      if (existingId) {
        const req = state.requests.find(r => r.id === existingId);
        if (!req) return;
        document.getElementById('reqModalTitle').textContent = `Edit Draft — ${req.id}`;
        document.getElementById('editingDraftId').value = req.id;
        document.getElementById('modalReqDate').value = req.date < getTodayISO() ? getTodayISO() : req.date;
        document.getElementById('modalReqTime').value = req.time;
        document.getElementById('modalReqPhone').value = req.phone;
        req.lines.forEach(l => addModalLine(l));
      } else {
        document.getElementById('reqModalTitle').textContent = 'New Request BBM';
        document.getElementById('editingDraftId').value = '';
        document.getElementById('modalReqDate').value = getTodayISO();
        document.getElementById('modalReqTime').value = '07:30';
        document.getElementById('modalReqPhone').value = '';
        addModalLine();
      }
      validateBackDate();
      recalcModalTotal();
      document.getElementById('newRequestModal').classList.remove('hidden');
    }

    function closeNewRequestModal() {
      document.getElementById('newRequestModal').classList.add('hidden');
    }

    function addModalLines(n) { for (let i = 0; i < n; i++) addModalLine(); }
    function addModalLine(line = {}) {
      const tbody = document.getElementById('modalLinesBody');
      const tr = document.createElement('tr');
      tr.className = 'modal-line';
      const unitVal = line.unitCode || '';
      const unitObj = state.units.find(u => u.code === unitVal);
      const displayLabel = esc(unitObj ? `${unitObj.code} — ${unitObj.name}` : unitVal);
      const mode = line.mode || 'Mobile';
      const location = line.location || (mode === 'Station' ? 'Fuel Station' : 'F1');
      const operatorVal = line.operator || '';

      tr.innerHTML = `
        <td class="p-1.5 relative">
          <input type="text" value="${displayLabel}" placeholder="Ketik kode/nama unit..." autocomplete="off"
            onfocus="openUnitDropdown(this)" oninput="filterUnitDropdown(this)" onblur="const el=this;setTimeout(()=>{closeUnitDropdown(el);resolveUnitInput(el)},180)"
            class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 unit-input font-mono" data-code="${unitObj ? esc(unitObj.code) : ''}" required />
          <div class="unit-dropdown hidden absolute left-1.5 right-1.5 top-full z-30 mt-1 max-h-52 overflow-y-auto rounded-xl bg-slate-900 border border-sky-500/50 shadow-2xl"></div>
        </td>
        <td class="p-1.5"><input type="text" value="${operatorVal}" placeholder="Nama operator" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 line-operator" required /></td>
        <td class="p-1.5"><input type="number" step="0.5" min="1" value="${line.liters || 200}" oninput="recalcModalTotal()" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 line-liters" required /></td>
        <td class="p-1.5">
          <select onchange="onLineModeChange(this)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 line-mode">
            <option value="Mobile" ${mode === 'Mobile' ? 'selected' : ''}>Mobile</option>
            <option value="Station" ${mode === 'Station' ? 'selected' : ''}>Station</option>
          </select>
        </td>
        <td class="p-1.5">
          <select class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 line-loc">
            ${['F1','F2','F3','F4','F5','Fuel Station'].map(loc => `<option value="${loc}" ${location === loc ? 'selected' : ''}>${loc}</option>`).join('')}
          </select>
        </td>
        <td class="p-1.5"><input type="text" value="${line.blockLc || ''}" placeholder="LC-11A" list="dlLc" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 line-lc" /></td>
        <td class="p-1.5"><input type="text" value="${line.paddock || ''}" placeholder="PAD-01" list="dlPad" onchange="onPaddock(this)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 line-paddock" /></td>
        <td class="p-1.5 text-center"><button type="button" onclick="this.closest('tr').remove();recalcModalTotal()" class="text-rose-400 hover:text-rose-300 font-bold">✕</button></td>
      `;
      tbody.appendChild(tr);
      recalcModalTotal();
    }

    function onLineModeChange(sel) {
      const locSel = sel.closest('tr').querySelector('.line-loc');
      if (sel.value === 'Station') locSel.value = 'Fuel Station';
      else if (locSel.value === 'Fuel Station') locSel.value = 'F1';
    }

    function openUnitDropdown(input) {
      renderUnitDropdown(input, input.value);
      input.nextElementSibling.classList.remove('hidden');
    }
    // Unit hanya boleh yang terdaftar di Master DB: cocokkan teks yang diketik ke satu unit, selain itu tandai merah.
    function resolveUnitInput(input) {
      if (!input.isConnected) return;
      const txt = input.value.trim();
      let unit = state.units.find(u => u.code === input.dataset.code);
      if (!unit && txt) {
        const q = txt.split('—')[0].trim().toLowerCase();
        unit = state.units.find(u => u.code.toLowerCase() === q);
        if (!unit) {
          const hits = state.units.filter(u => `${u.code} ${u.name}`.toLowerCase().includes(q));
          if (hits.length === 1) unit = hits[0];
        }
      }
      if (unit) { input.dataset.code = unit.code; input.value = `${unit.code} — ${unit.name}`; }
      else input.dataset.code = '';
      const bad = !!txt && !unit;
      input.classList.toggle('border-rose-500', bad);
      input.classList.toggle('border-slate-700', !bad);
      input.title = bad ? 'Unit tidak terdaftar di Master DB' : '';
    }
    function clearAllModalLines() {
      const rows = [...document.querySelectorAll('.modal-line')];
      const filled = rows.some(tr => tr.querySelector('.unit-input').value.trim() || tr.querySelector('.line-operator').value.trim());
      if (filled && !confirm(`Hapus semua ${rows.length} baris unit?`)) return;
      document.getElementById('modalLinesBody').innerHTML = '';
      addModalLine();
      recalcModalTotal();
    }
    function filterUnitDropdown(input) {
      input.dataset.code = '';
      renderUnitDropdown(input, input.value);
      input.nextElementSibling.classList.remove('hidden');
    }
    function closeUnitDropdown(input) {
      input.nextElementSibling?.classList.add('hidden');
    }
    function renderUnitDropdown(input, query) {
      const q = (query || '').trim().toLowerCase();
      const matches = state.units.filter(u => `${u.code} ${u.name} ${u.category || ''} ${u.brand || ''} ${u.vraYonyou || ''}`.toLowerCase().includes(q));
      const dd = input.nextElementSibling;
      dd.innerHTML = matches.length ? matches.map(u => `
        <button type="button" onmousedown="selectUnitOption(this, '${u.code}', '${u.name.replace(/'/g,"\\'")}', '${(u.brand || '').replace(/'/g,"\\'")}')"
          class="w-full text-left px-3 py-2 hover:bg-sky-600/30 flex items-center justify-between border-b border-slate-800/70 last:border-0">
          <span><b class="text-sky-300">${u.code}</b> — ${esc(u.name)}</span>
          <span class="text-[10px] text-slate-400">${u.brand || u.category || '-'}</span>
        </button>
      `).join('') : `<div class="px-3 py-2 text-slate-500">Unit tidak ditemukan</div>`;
    }
    function selectUnitOption(btn, code, name) {
      const tr = btn.closest('tr');
      const input = tr.querySelector('.unit-input');
      input.value = `${code} — ${name}`;
      input.dataset.code = code;
      btn.parentElement.classList.add('hidden');
    }

    function recalcModalTotal() {
      const total = [...document.querySelectorAll('.modal-line')].reduce((s, tr) => s + ((tr.querySelector('.unit-input')?.value || '').trim() ? (parseFloat(tr.querySelector('.line-liters')?.value) || 0) : 0), 0);
      document.getElementById('modalTotalLiters').textContent = `${total.toLocaleString('id-ID')} L`;
    }

    // Prev-Day Checklist
    function openPrevDayModal() {
      const prev = state.requests.filter(r => r.status !== 'DRAFT')[0];
      const list = document.getElementById('prevDayList');
      if (!prev || !prev.lines.length) {
        list.innerHTML = `<div class="text-slate-500 py-4 text-center">Belum ada data request hari sebelumnya.</div>`;
      } else {
        list.innerHTML = prev.lines.map((l, i) => `
          <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
            <div class="flex items-center gap-2.5">
              <input type="checkbox" class="prev-chk rounded border-slate-600" data-idx="${i}" checked />
              <div>
                <div class="font-bold text-white">${esc(l.unitCode)} • <span class="text-sky-300">${esc(l.mode)}</span></div>
                <div class="text-[11px] text-slate-400">Op: ${esc(l.operator || '-')} • Lokasi: ${esc(l.location)} | LC: ${esc(l.blockLc || '-')} | Paddock: ${esc(l.paddock || '-')}</div>
              </div>
            </div>
            <span class="font-mono text-emerald-400 font-semibold">${l.liters} L</span>
          </label>
        `).join('');
      }
      document.getElementById('prevDayModal').dataset.reqId = prev?.id || '';
      document.getElementById('prevDayModal').classList.remove('hidden');
    }
    function closePrevDayModal() { document.getElementById('prevDayModal').classList.add('hidden'); }
    function toggleAllPrevDay(checked) { document.querySelectorAll('.prev-chk').forEach(c => c.checked = checked); }
    function applySelectedPrevDay() {
      const reqId = document.getElementById('prevDayModal').dataset.reqId;
      const prev = state.requests.find(r => r.id === reqId);
      if (!prev) return closePrevDayModal();
      const checkedIdxs = [...document.querySelectorAll('.prev-chk:checked')].map(c => parseInt(c.dataset.idx, 10));
      if (!checkedIdxs.length) return showToast('Pilih minimal 1 unit', 'warn');
      document.getElementById('modalLinesBody').innerHTML = '';
      checkedIdxs.forEach(i => addModalLine({ ...prev.lines[i], filledLiters: 0 }));
      closePrevDayModal();
      showToast(`${checkedIdxs.length} unit dari hari sebelumnya dimasukkan`, 'success');
    }

    function generateSequentialDocNo(dateStr) {
      const key = dateStr.replace(/-/g, '');
      const next = (state.docCounterByDate[key] || 0) + 1;
      state.docCounterByDate[key] = next;
      return `REQ-${key.slice(4)}-${String(next).padStart(3, '0')}`;
    }

    let savingReq = false;
    async function saveRequestFromModal(actionType) {
      if (savingReq) return showToast('Sedang menyimpan, mohon tunggu…', 'info');
      savingReq = true;
      try {
        await Promise.race([saveRequestInner(actionType), new Promise((_, no) => setTimeout(() => no(new Error('Tidak ada respon dari server dalam 30 detik. Cek koneksi internet atau status Supabase, lalu cek daftar request sebelum mencoba lagi.')), 30000))]);
      } catch (e) {
        console.error(e);
        showToast('Gagal menyimpan request: ' + ((e && e.message) || e) + (e && e.code ? ' [' + e.code + ']' : ''), 'error');
      } finally { savingReq = false; }
    }
    async function saveRequestInner(actionType) {
      if (!requireRole(['MANDOR', 'ASISTEN'], 'Simpan / Submit Request')) return;
      if (!validateBackDate()) return showToast('Tanggal request tidak boleh back-date (mundur dari hari ini)', 'error');
      const date = document.getElementById('modalReqDate').value;
      const time = document.getElementById('modalReqTime').value;
      const phone = document.getElementById('modalReqPhone').value.trim();
      if (!phone) return showToast('No. HP wajib diisi', 'warn');

      const unitInputs = [...document.querySelectorAll('.modal-line .unit-input')];
      unitInputs.forEach(resolveUnitInput);
      const badUnits = unitInputs.filter(i => i.value.trim() && !state.units.some(u => u.code === i.dataset.code));
      if (badUnits.length) {
        badUnits[0].focus();
        return showToast(`Unit tidak terdaftar: ${badUnits.map(i => i.value.trim()).join(', ')}. Pilih dari daftar unit.`, 'error');
      }
      const lines = [...document.querySelectorAll('.modal-line')].map(tr => {
        const inp = tr.querySelector('.unit-input');
        const code = inp.dataset.code || '';
        const operator = (tr.querySelector('.line-operator')?.value || '').trim();
        const liters = parseFloat(tr.querySelector('.line-liters').value) || 0;
        const mode = tr.querySelector('.line-mode').value;
        const location = tr.querySelector('.line-loc').value;
        const blockLc = tr.querySelector('.line-lc').value.trim();
        const paddock = tr.querySelector('.line-paddock').value.trim();
        const tank = pickTank(mode, location);
        return { unitCode: code, operator, liters, approvedLiters: liters, filledLiters: 0, mode, location, blockLc, paddock, assignedTank: tank };
      }).filter(l => l.unitCode && l.liters > 0);

      if (!lines.length) return showToast('Tambahkan minimal 1 baris unit yang valid', 'warn');

      const acc = getActiveAccount();
      const editingId = document.getElementById('editingDraftId').value;
      const isSubmit = actionType === 'SUBMIT';
      let savedDocId = editingId;

      if (editingId) {
        const idx = state.requests.findIndex(r => r.id === editingId);
        if (idx !== -1) {
          savedDocId = isSubmit && editingId.startsWith('DRAFT-') ? await nextDocNo(date) : editingId;
          state.requests[idx] = {
            ...state.requests[idx],
            id: savedDocId,
            date, time, phone,
            requestorId: acc.id, requestorName: acc.name, division: acc.division, manager: acc.manager,
            status: isSubmit ? 'PENDING_APPROVAL' : 'DRAFT',
            lines
          };
        }
      } else {
        savedDocId = isSubmit ? await nextDocNo(date) : `DRAFT-${Date.now().toString().slice(-5)}`;
        state.requests.unshift({
          id: savedDocId,
          date, time, phone,
          requestorId: acc.id, requestorName: acc.name, division: acc.division, manager: acc.manager,
          status: isSubmit ? 'PENDING_APPROVAL' : 'DRAFT',
          yonyouDoc: '', createdAt: new Date().toISOString(),
          lines
        });
      }

      saveState();
      closeNewRequestModal();
      renderAll();
      if (isSubmit) {
        showToast(`Request berhasil disubmit! No. Dokumen: ${savedDocId}`, 'success');
      } else {
        showToast('Draft request berhasil disimpan', 'info');
      }
    }

    function openDetailModal(id) {
      const r = state.requests.find(x => x.id === id);
      if (!r) return;
      document.getElementById('detailTitle').textContent = `${r.id} — ${r.status}`;
      document.getElementById('detailMeta').textContent = `${r.date} ${r.time} | ${r.division} (${r.requestorName}) | Mgr: ${r.manager} | HP: ${r.phone} | Yonyou: ${r.yonyouDoc || '-'}`;
      document.getElementById('detailBody').innerHTML = r.lines.map(l => `
        <tr>
          <td class="font-mono text-sky-300">${esc(l.unitCode)}</td>
          <td>${esc(l.operator || '-')}</td>
          <td class="text-right font-mono">${l.liters} L</td>
          <td class="text-right font-mono text-emerald-400">${l.approvedLiters ?? l.liters} L</td>
          <td>${esc(l.mode)}</td>
          <td>${esc(l.location)}</td>
          <td>${esc(l.blockLc || '-')}/${esc(l.paddock || '-')}</td>
        </tr>
      `).join('');
      document.getElementById('detailModal').classList.remove('hidden');
    }

    function deleteDraft(id) {
      if (!requireRole(['MANDOR', 'ASISTEN'], 'Hapus Draft')) return;
      state.requests = state.requests.filter(r => r.id !== id);
      saveState();
      renderAll();
      showToast('Draft dihapus', 'info');
    }

    function duplicateRequest(id) {
      if (!requireRole(['MANDOR', 'ASISTEN'], 'Duplikat Request')) return;
      const src = state.requests.find(r => r.id === id);
      if (!src) return;
      const acc = getActiveAccount();
      state.requests.unshift({
        ...structuredClone(src),
        id: `DRAFT-${Date.now().toString().slice(-5)}`,
        date: getTodayISO(),
        requestorId: acc.id, requestorName: acc.name, division: acc.division, manager: acc.manager,
        status: 'DRAFT', yonyouDoc: '', createdAt: new Date().toISOString()
      });
      saveState();
      renderAll();
      showToast('Request diduplikasi ke Draft', 'success');
    }

    function renderRequestsTable() {
      const q = (document.getElementById('reqSearch').value || '').toLowerCase();
      const st = document.getElementById('reqStatusFilter').value;
      const tbody = document.getElementById('requestsTableBody');
      const rows = state.requests.filter(r => {
        if (st !== 'ALL' && r.status !== st) return false;
        if (!q) return true;
        return [r.id, r.requestorName, r.division, ...r.lines.map(l => `${l.unitCode} ${l.operator || ''} ${l.location} ${l.blockLc} ${l.paddock}`)].join(' ').toLowerCase().includes(q);
      });

      const badge = {
        DRAFT: 'bg-slate-700/60 text-slate-200 border-slate-500/40',
        PENDING_APPROVAL: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        APPROVED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        YONYOU_LINKED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      };
      const canRequest = hasRole('MANDOR', 'ASISTEN');
      const canYonyou = hasRole('KTU');

      tbody.innerHTML = rows.map(r => {
        const isLocked = ['APPROVED', 'REJECTED', 'YONYOU_LINKED'].includes(r.status);
        const total = r.lines.reduce((s, l) => s + (l.liters || 0), 0);
        const unitCodes = r.lines.map(l => l.unitCode);
        const shownCodes = unitCodes.slice(0, 2).join(', ');
        const moreLabel = unitCodes.length > 2 ? ` +${unitCodes.length - 2}` : '';
        const summary = `<span class="font-mono text-slate-200">(${shownCodes}${moreLabel})</span> <button type="button" onclick="openDetailModal('${esc(r.id)}')" class="ml-1 text-[10px] text-sky-400 hover:text-sky-300 underline">see more</button>`;
        return `
          <tr>
            <td class="py-2 px-2 font-mono font-semibold text-white">${esc(r.id)}</td>
            <td class="py-2 px-2">${esc(r.date)} ${esc(r.time)}</td>
            <td class="py-2 px-2"><div class="font-semibold text-white">${esc(r.requestorName)}</div><div class="text-[10px] text-sky-300">${esc(r.division)}</div></td>
            <td class="py-2 px-2 text-amber-300">${esc(r.manager)}</td>
            <td class="py-2 px-2 whitespace-nowrap">${summary}</td>
            <td class="py-2 px-2 text-right font-mono font-bold text-emerald-400">${total} L</td>
            <td class="py-2 px-2"><span class="px-2 py-0.5 rounded-full border text-[10px] ${badge[r.status] || ''}">${esc(r.status)}</span></td>
            <td class="py-2 px-2 text-right whitespace-nowrap space-x-1">
              ${!isLocked && canRequest ? `<button onclick="openNewRequestModal('${esc(r.id)}')" class="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px]">Edit</button>` : (isLocked ? `<span class="px-2 py-1 rounded bg-slate-800/80 text-slate-500 text-[10px]">🔒 Terkunci</span>` : '')}
              ${isAdminAcc() && r.status !== 'DRAFT' ? `<button onclick="deleteRequest('${esc(r.id)}')" class="px-2 py-1 rounded bg-rose-800 text-white text-[10px]">Hapus</button>` : ''}
              ${r.status === 'PENDING_APPROVAL' && canRequest ? `<button onclick="followUpApproval('${esc(r.id)}')" class="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px]">Follow up approve</button>` : ''}
              ${['APPROVED', 'YONYOU_LINKED'].includes(r.status) && canYonyou && myKtu(r) ? `<button onclick="openYonyouModal('${esc(r.id)}')" class="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px]">Input Yonyou</button>` : ''}
              ${r.status === 'YONYOU_LINKED' && canYonyou && myKtu(r) ? `<button onclick="printBps('${esc(r.id)}')" class="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white text-[10px]">🖨 BPS</button>` : ''}
              ${r.status === 'DRAFT' && canRequest ? `
                <button onclick="deleteDraft('${esc(r.id)}')" class="px-2 py-1 rounded bg-rose-800 hover:bg-rose-700 text-white text-[10px]">Hapus</button>
              ` : (canRequest ? `<button onclick="duplicateRequest('${esc(r.id)}')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px]">Duplikat</button>` : '')}
            </td>
          </tr>
        `;
      }).join('') || `<tr><td colspan="8" class="py-6 text-center text-slate-500">Belum ada data</td></tr>`;
    }

    // Approval Manager
    function renderApprovalTable() {
      const acc = getActiveAccount();
      const canApprove = hasRole('MANAGER');
      const onlyMine = document.getElementById('filterByActiveManager')?.checked;
      const tbody = document.getElementById('approvalTableBody');
      const rows = state.requests.filter(r => r.status !== 'DRAFT' && myApproval(r, acc) && (!onlyMine || r.manager === acc.name || r.manager === acc.manager));
      tbody.innerHTML = rows.map(r => {
        const isLocked = ['APPROVED', 'REJECTED', 'YONYOU_LINKED'].includes(r.status);
        const reqL = r.lines.reduce((s, l) => s + (l.liters || 0), 0);
        const appL = r.lines.reduce((s, l) => s + (l.approvalStatus === 'REJECTED' ? 0 : (l.approvedLiters ?? l.liters)), 0);
        const rejCount = r.lines.filter(l => l.approvalStatus === 'REJECTED').length;
        const unitSummary = r.lines.map(l => {
          const isRej = l.approvalStatus === 'REJECTED';
          return `<span class="${isRej ? 'line-through text-rose-400' : 'text-slate-200'}">${esc(l.unitCode)}</span>`;
        }).join(', ');
        return `
          <tr>
            <td class="py-2 px-2 font-mono text-white">${esc(r.id)}</td>
            <td class="py-2 px-2">${esc(r.division)} — <b>${esc(r.requestorName)}</b></td>
            <td class="py-2 px-2 text-amber-300">${esc(r.manager)}</td>
            <td class="py-2 px-2">${unitSummary}${rejCount ? ` <span class="chip bg-rose-500/15 text-rose-300 border border-rose-500/30 ml-1">${rejCount} ditolak</span>` : ''}</td>
            <td class="py-2 px-2 text-right font-mono">${reqL} / ${appL} L</td>
            <td class="py-2 px-2"><span class="px-2 py-0.5 rounded bg-slate-800 text-[10px]">${esc(r.status)}</span></td>
            <td class="py-2 px-2 text-right whitespace-nowrap space-x-1">
              ${!isLocked && canApprove ? `
                <button onclick="openApprovalModal('${esc(r.id)}')" class="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10px]">Review Unit</button>
                <button onclick="decideApproval('${esc(r.id)}','APPROVED')" class="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px]">Approve Semua</button>
                <button onclick="decideApproval('${esc(r.id)}','REJECTED')" class="px-2 py-1 rounded bg-rose-700 hover:bg-rose-600 text-white text-[10px]">Reject</button>
              ` : `<button onclick="openDetailModal('${esc(r.id)}')" class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]">${isLocked ? '🔒 Lihat Detail' : 'Hanya Manager'}</button>`}
            </td>
          </tr>
        `;
      }).join('') || `<tr><td colspan="7" class="py-5 text-center text-slate-500">Tidak ada antrean approval</td></tr>`;
    }
    function decideApproval(id, status) {
      if (!requireRole(['MANAGER'], 'Keputusan Approval')) return;
      const r = state.requests.find(x => x.id === id);
      if (r && !myApproval(r, getActiveAccount())) return showToast('Request ini milik manager divisi lain', 'error');
      if (!r || ['APPROVED', 'REJECTED', 'YONYOU_LINKED'].includes(r.status)) {
        return showToast('Keputusan sudah final dan tidak dapat diubah', 'warn');
      }
      r.status = status; r.decidedBy = getActiveAccount().name; r.decidedAt = new Date().toISOString();
      r.lines.forEach(l => {
        l.approvalStatus = status;
        if (status === 'APPROVED') l.approvedLiters = l.liters;
        if (status === 'REJECTED') l.approvedLiters = 0;
      });
      saveState(); renderAll();
      showToast(`${id} → ${status} (terkunci)`, 'success');
    }
    function openApprovalModal(id) {
      if (!requireRole(['MANAGER'], 'Review Approval')) return;
      const r = state.requests.find(x => x.id === id);
      if (!r) return;
      if (['APPROVED', 'REJECTED', 'YONYOU_LINKED'].includes(r.status)) {
        showToast('Dokumen sudah diputuskan dan tidak bisa diedit kembali', 'warn');
        return openDetailModal(id);
      }
      document.getElementById('apprReqId').value = r.id;
      document.getElementById('apprModalTitle').textContent = `Review Approval — ${r.id}`;
      document.getElementById('apprModalMeta').textContent = `${r.date} ${r.time} | ${r.division} (${r.requestorName}) | Mgr: ${r.manager}`;
      const tbody = document.getElementById('apprLinesBody');
      tbody.innerHTML = r.lines.map((l, idx) => {
        const st = l.approvalStatus || (r.status === 'REJECTED' ? 'REJECTED' : 'APPROVED');
        const appVal = st === 'REJECTED' ? 0 : (l.approvedLiters ?? l.liters);
        return `
          <tr class="appr-line" data-idx="${idx}">
            <td class="font-mono text-sky-300 font-semibold">${esc(l.unitCode)}</td>
            <td>${esc(l.operator || '-')}</td>
            <td>${esc(l.mode)} • ${esc(l.location)}</td>
            <td class="text-right font-mono">${l.liters} L</td>
            <td><input type="number" step="0.5" min="0" max="${l.liters}" value="${appVal}" oninput="recalcApprovalTotal()" class="appr-liters w-20 bg-slate-950 border border-slate-700 rounded px-2 py-1 font-mono" ${st === 'REJECTED' ? 'disabled' : ''} /></td>
            <td>
              <select onchange="onUnitApprStatusChange(this, ${l.liters})" class="appr-status bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px]">
                <option value="APPROVED" ${st === 'APPROVED' ? 'selected' : ''}>✓ Approve</option>
                <option value="REJECTED" ${st === 'REJECTED' ? 'selected' : ''}>✕ Reject (Perbaikan)</option>
              </select>
            </td>
            <td><input type="text" value="${esc(l.rejectReason || '')}" placeholder="Misal: unit breakdown / service" class="appr-reason w-full min-w-[160px] bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px]" /></td>
          </tr>
        `;
      }).join('');
      recalcApprovalTotal();
      document.getElementById('approvalModal').classList.remove('hidden');
    }

    function closeApprovalModal() {
      document.getElementById('approvalModal').classList.add('hidden');
    }

    function onUnitApprStatusChange(sel, reqLiters) {
      const tr = sel.closest('tr');
      const inp = tr.querySelector('.appr-liters');
      if (sel.value === 'REJECTED') {
        inp.value = 0;
        inp.disabled = true;
      } else {
        inp.disabled = false;
        if (parseFloat(inp.value) === 0) inp.value = reqLiters;
      }
      recalcApprovalTotal();
    }

    function setAllUnitApproval(status) {
      const r = state.requests.find(x => x.id === document.getElementById('apprReqId').value);
      if (!r) return;
      document.querySelectorAll('#apprLinesBody .appr-line').forEach(tr => {
        const idx = parseInt(tr.dataset.idx, 10);
        const sel = tr.querySelector('.appr-status');
        sel.value = status;
        onUnitApprStatusChange(sel, r.lines[idx].liters);
      });
    }

    function recalcApprovalTotal() {
      const total = [...document.querySelectorAll('#apprLinesBody .appr-liters')].reduce((s, el) => s + (el.disabled ? 0 : (parseFloat(el.value) || 0)), 0);
      const el = document.getElementById('apprTotalLiters');
      if (el) el.textContent = `${total.toLocaleString('id-ID')} L`;
    }

    function saveUnitApprovals() {
      if (!requireRole(['MANAGER'], 'Simpan Keputusan Approval')) return;
      const r = state.requests.find(x => x.id === document.getElementById('apprReqId').value);
      if (r && !myApproval(r, getActiveAccount())) return showToast('Request ini milik manager divisi lain', 'error');
      if (!r) return;
      if (['APPROVED', 'REJECTED', 'YONYOU_LINKED'].includes(r.status)) {
        closeApprovalModal();
        return showToast('Keputusan sudah final dan tidak dapat diubah', 'warn');
      }
      let anyApproved = false;
      document.querySelectorAll('#apprLinesBody .appr-line').forEach(tr => {
        const idx = parseInt(tr.dataset.idx, 10);
        const st = tr.querySelector('.appr-status').value;
        const appL = st === 'REJECTED' ? 0 : (parseFloat(tr.querySelector('.appr-liters').value) || 0);
        const reason = tr.querySelector('.appr-reason').value.trim();
        r.lines[idx].approvalStatus = st;
        r.lines[idx].approvedLiters = appL;
        r.lines[idx].rejectReason = reason;
        if (st === 'APPROVED' && appL > 0) anyApproved = true;
      });
      r.status = anyApproved ? 'APPROVED' : 'REJECTED'; r.decidedBy = getActiveAccount().name; r.decidedAt = new Date().toISOString();
      saveState();
      closeApprovalModal();
      renderAll();
      showToast(`${r.id} → ${r.status} (terkunci)`, 'success');
    }

    // Yonyou KTU (Modal di Request BBM + Sinkronisasi)
    function openYonyouModal(id) {
      if (!requireRole(['KTU'], 'Input Nomor Dokumen Yonyou')) return;
      const r = state.requests.find(x => x.id === id); if (denyKtu(r)) return;
      if (!r) return;
      document.getElementById('ynyReqId').value = r.id;
      document.getElementById('ynyBulkInput').value = r.yonyouDoc || '';
      document.getElementById('ynyModalTitle').textContent = `Input Yonyou — ${r.id}`;
      document.getElementById('ynyModalMeta').textContent = `${r.date} ${r.time} | ${r.division} (${r.requestorName}) | Status: ${r.status}`;
      const tbody = document.getElementById('ynyLinesBody');
      tbody.innerHTML = r.lines.map((l, idx) => {
        const isRej = l.approvalStatus === 'REJECTED' || (l.approvedLiters ?? l.liters) === 0;
        const val = l.yonyouDoc || (isRej ? '' : (r.yonyouDoc || ''));
        return `
          <tr class="yny-line" data-idx="${idx}">
            <td class="font-mono font-semibold ${isRej ? 'line-through text-rose-400' : 'text-sky-300'}">${esc(l.unitCode)}</td>
            <td>${esc(l.operator || '-')}</td>
            <td>${esc(l.mode)} • ${esc(l.location)}</td>
            <td class="text-right font-mono ${isRej ? 'text-rose-400' : 'text-emerald-400'}">${isRej ? 0 : (l.approvedLiters ?? l.liters)} L</td>
            <td>
              <input type="text" value="${val}" placeholder="${isRej ? 'Unit ditolak' : 'Opsional per unit...'}"
                class="yny-line-input w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 font-mono text-[11px] ${isRej ? 'opacity-50' : ''}" ${isRej ? 'disabled' : ''} />
            </td>
          </tr>
        `;
      }).join('');
      document.getElementById('yonyouModal').classList.remove('hidden');
    }

    function closeYonyouModal() {
      document.getElementById('yonyouModal').classList.add('hidden');
    }

    function applyBulkYonyou() {
      const val = (document.getElementById('ynyBulkInput').value || '').trim().toUpperCase();
      if (!val) return showToast('Masukkan nomor Yonyou untuk diterapkan', 'warn');
      document.querySelectorAll('#ynyLinesBody .yny-line-input:not(:disabled)').forEach(inp => {
        inp.value = val;
      });
      showToast(`Nomor ${val} diterapkan ke semua unit approved`, 'info');
    }

    function saveYonyouFromModal() {
      if (!requireRole(['KTU'], 'Simpan Nomor Dokumen Yonyou')) return;
      const r = state.requests.find(x => x.id === document.getElementById('ynyReqId').value); if (denyKtu(r)) return;
      if (!r) return;
      const docs = [];
      document.querySelectorAll('#ynyLinesBody .yny-line').forEach(tr => {
        const idx = parseInt(tr.dataset.idx, 10);
        const inp = tr.querySelector('.yny-line-input');
        const v = inp && !inp.disabled ? inp.value.trim().toUpperCase() : '';
        r.lines[idx].yonyouDoc = v;
        if (v) docs.push(v);
      });
      const uniqueDocs = [...new Set(docs)];
      r.yonyouDoc = uniqueDocs.length === 1 ? uniqueDocs[0] : uniqueDocs.join(', ');
      if (uniqueDocs.length > 0) { r.status = 'YONYOU_LINKED'; r.yonyouBy = getActiveAccount().name; r.yonyouAt = new Date().toISOString(); }
      saveState();
      closeYonyouModal();
      renderAll();
      showToast(uniqueDocs.length ? `Yonyou tersimpan (${uniqueDocs.length} nomor dokumen)` : 'Nomor Yonyou dikosongkan', 'success');
    }

    function renderYonyouTable() {
      const tbody = document.getElementById('yonyouTableBody');
      if (!tbody) return;
      const rows = state.requests.filter(r => ['APPROVED', 'YONYOU_LINKED'].includes(r.status) && myKtu(r));
      tbody.innerHTML = rows.map(r => `
        <tr>
          <td class="py-2 px-2 font-mono text-white">${esc(r.id)}</td>
          <td class="py-2 px-2">${esc(r.division)}</td>
          <td class="py-2 px-2 font-mono">${r.lines.reduce((s, l) => s + l.approvedLiters, 0)} L</td>
          <td class="py-2 px-2 flex gap-1.5">
            <input id="yny-${esc(r.id)}" value="${esc(r.yonyouDoc)}" placeholder="YNY-2026-..." class="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 font-mono w-40" />
            <button onclick="saveYonyou('${esc(r.id)}')" class="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px]">Simpan</button>
          </td>
          <td class="py-2 px-2 text-emerald-300">${esc(r.status)}</td>
        </tr>
      `).join('') || `<tr><td colspan="5" class="py-5 text-center text-slate-500">Belum ada request approved</td></tr>`;
    }
    function saveYonyou(id) {
      if (!requireRole(['KTU'], 'Simpan Nomor Dokumen Yonyou')) return;
      const doc = (document.getElementById('yny-' + id)?.value || '').trim().toUpperCase();
      if (!doc) return showToast('Masukkan nomor Yonyou', 'warn');
      const r = state.requests.find(x => x.id === id); if (denyKtu(r)) return;
      r.yonyouDoc = doc; r.status = 'YONYOU_LINKED'; r.yonyouBy = getActiveAccount().name; r.yonyouAt = new Date().toISOString();
      saveState(); renderAll(); showToast(`Yonyou ${doc} tersimpan`, 'success');
    }

// ===== Rute & Perintah Kerja Fuel Truck =====
    let routeDate = getTodayISO();
    const lineKey = (rid, idx) => `${rid}#${idx}`;
    const isMobileFT = t => t.category === 'mobile_ft';
    const approvedOf = l => l.approvalStatus === 'REJECTED' ? 0 : (Number(l.approvedLiters ?? l.liters) || 0);
    const remainOf = l => Math.max(0, approvedOf(l) - (Number(l.filledLiters) || 0));
    function pickTank(mode, location) {
      if (mode === 'Station') return '';
      const fts = state.tanks.filter(isMobileFT);
      const hit = fts.find(t => (t.areas || []).includes(location)) || fts.find(t => t.zone === location) || fts[0];
      return hit ? hit.id : '';
    }
    function routeCandidates(date) {
      const out = [];
      state.requests.filter(r => r.status === 'YONYOU_LINKED' && r.date === date).forEach(r => r.lines.forEach((l, idx) => {
        if (l.mode === 'Mobile' && approvedOf(l) > 0) out.push({ r, l, idx, key: lineKey(r.id, idx) });
      }));
      return out;
    }
    const candSort = (a, b) => String(a.r.time).localeCompare(String(b.r.time)) || String(a.l.location).localeCompare(String(b.l.location)) || String(a.l.blockLc || '').localeCompare(String(b.l.blockLc || ''), 'id', { numeric: true });
    const dateSchedules = date => state.schedules.filter(x => x.date === date);
    function scheduleFor(date, ftId, create) {
      let sc = state.schedules.find(x => x.date === date && x.ftId === ftId);
      if (!sc && create) { sc = { date, ftId, stops: [] }; state.schedules.push(sc); }
      return sc;
    }
    function scheduledKeys(date) { const m = new Map(); dateSchedules(date).forEach(sc => sc.stops.forEach(k => m.set(k, sc.ftId))); return m; }
    function findCand(date, key) {
      const [rid, i] = key.split('#');
      const r = state.requests.find(x => x.id === rid);
      const l = r && r.lines[+i];
      return (r && l && r.date === date && r.status === 'YONYOU_LINKED') ? { r, l, idx: +i, key } : null;
    }
    function setRouteDate(v) { routeDate = v || getTodayISO(); renderDispatchTable(); }

    function runAutoScheduleFT() {
      if (!requireRole(['WAREHOUSE'], 'Atur Rute FT')) return;
      const date = routeDate;
      const cands = routeCandidates(date).sort(candSort);
      if (!cands.length) return showToast('Belum ada unit Mobile berstatus Yonyou pada tanggal ini', 'warn');
      const fts = state.tanks.filter(isMobileFT);
      if (!fts.length) return showToast('Belum ada Fuel Truck di Master Tangki & FT', 'warn');
      if (dateSchedules(date).length && !confirm('Rute tanggal ini sudah ada. Susun ulang dari awal? Urutan manual akan hilang.')) return;
      const planned = {}, groups = {};
      fts.forEach(t => { planned[t.id] = 0; groups[t.id] = []; });
      cands.forEach(c => {
        const need = remainOf(c.l);
        const serves = t => (t.areas || []).includes(c.l.location) || t.zone === c.l.location;
        const prefer = state.tanks.find(t => t.id === c.l.assignedTank && isMobileFT(t));
        const home = fts.find(serves) || prefer || fts[0];
        const order = [home, ...fts.filter(t => t !== home && serves(t)), ...fts.filter(t => t !== home && !serves(t))];
        const pick = order.find(t => planned[t.id] + need <= Number(t.stock || 0)) || home;
        planned[pick.id] += need;
        groups[pick.id].push(c);
        c.l.assignedTank = pick.id;
      });
      state.schedules = state.schedules.filter(x => x.date !== date);
      fts.forEach(t => { if (groups[t.id].length) state.schedules.push({ date, ftId: t.id, stops: groups[t.id].map(c => c.key) }); });
      const over = fts.filter(t => planned[t.id] > Number(t.stock || 0)).map(t => t.id);
      saveState(); renderDispatchTable();
      showToast(`${cands.length} unit disusun ke ${state.schedules.filter(x => x.date === date).length} FT` + (over.length ? ` — stok kurang: ${over.join(', ')}` : ''), over.length ? 'warn' : 'success');
    }
    function moveStop(ftId, i, dir) {
      if (!requireRole(['WAREHOUSE'], 'Ubah Urutan Rute')) return;
      const sc = scheduleFor(routeDate, ftId); const j = i + dir;
      if (!sc || j < 0 || j >= sc.stops.length) return;
      [sc.stops[i], sc.stops[j]] = [sc.stops[j], sc.stops[i]];
      saveState(); renderDispatchTable();
    }
    function assignStop(key, ftId) {
      if (!requireRole(['WAREHOUSE'], 'Ubah Rute FT')) return;
      dateSchedules(routeDate).forEach(sc => { sc.stops = sc.stops.filter(k => k !== key); });
      if (ftId) {
        scheduleFor(routeDate, ftId, true).stops.push(key);
        const c = findCand(routeDate, key); if (c) c.l.assignedTank = ftId;
      }
      state.schedules = state.schedules.filter(x => x.stops.length);
      saveState(); renderDispatchTable();
    }
    function workOrderData(ftId) {
      const tank = state.tanks.find(t => t.id === ftId);
      const sc = scheduleFor(routeDate, ftId);
      const stops = (sc ? sc.stops : []).map(k => findCand(routeDate, k)).filter(Boolean);
      return { tank, stops, total: stops.reduce((a, c) => a + remainOf(c.l), 0) };
    }
    function workOrderText(ftId) {
      const { tank, stops, total } = workOrderData(ftId);
      const lines = [`PERINTAH KERJA FUEL TRUCK — ${COMPANY.name}`, `FT: ${tank.id} ${tank.name || ''}${tank.plate ? ' (' + tank.plate + ')' : ''}`, `Driver: ${tank.driver || '-'} (${tank.driverPhone || '-'})`, `Tanggal: ${routeDate} | ${stops.length} titik | Rencana ${total} L | Stok FT ${tank.stock} L`, ''];
      stops.forEach((c, i) => {
        const u = state.units.find(x => x.code === c.l.unitCode);
        lines.push(`${i + 1}. ${c.r.time} | ${c.l.location} ${c.l.blockLc || '-'}/${c.l.paddock || '-'} | ${c.l.unitCode}${u ? ' ' + u.name : ''} | Op: ${c.l.operator || '-'} | ${remainOf(c.l)} L | Kontak: ${c.r.requestorName} ${c.r.phone}`);
      });
      return lines.join('\n');
    }
    async function copyWorkOrder(ftId) {
      try { await navigator.clipboard.writeText(workOrderText(ftId)); showToast('Perintah kerja tersalin', 'success'); }
      catch (e) { showToast('Tidak bisa menyalin otomatis. Gunakan tombol Cetak.', 'warn'); }
    }
    function whatsappWorkOrder(ftId) {
      const t = state.tanks.find(x => x.id === ftId);
      let p = String(t.driverPhone || '').replace(/\D/g, '');
      if (!p) return showToast('Nomor driver belum diisi di Master › Tangki & FT', 'warn');
      if (p.startsWith('0')) p = '62' + p.slice(1);
      window.open('https://wa.me/' + p + '?text=' + encodeURIComponent(workOrderText(ftId)), '_blank', 'noopener');
    }
    const PRINT_CSS = `body{font:12px/1.4 Arial,sans-serif;color:#000;margin:16mm 14mm}h1{font-size:16px;margin:0}h2{font-size:13px;margin:2px 0 0;font-weight:600}table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:1px solid #000;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}.r{text-align:right}.meta{border:0;width:auto}.meta td{border:0;padding:1px 10px 1px 0}.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:8px}.sign{display:flex;gap:12px;margin-top:24px}.sign div{flex:1;text-align:center}.sign .sp{height:60px}.sign .nm{border-top:1px solid #000;padding-top:3px}.note{margin-top:8px;font-size:10px;color:#444}@page{size:A4;margin:0}`;
    function openPrintWindow(title, body) {
      const w = window.open('', '_blank');
      if (!w) return showToast('Pop-up diblokir browser. Izinkan pop-up lalu coba lagi.', 'warn');
      w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${PRINT_CSS}</style></head><body>${body}</body></html>`);
      w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
    }
    function printWorkOrder(ftId) {
      const { tank, stops, total } = workOrderData(ftId);
      const rows = stops.map((c, i) => {
        const u = state.units.find(x => x.code === c.l.unitCode);
        return `<tr><td>${i + 1}</td><td>${esc(c.r.time)}</td><td>${esc(c.l.location)}<br>${esc(c.l.blockLc || '-')} / ${esc(c.l.paddock || '-')}</td><td>${esc(c.l.unitCode)}<br>${esc(u ? u.name : '')}</td><td>${esc(c.l.operator || '-')}</td><td class="r">${remainOf(c.l)}</td><td>${esc(c.r.requestorName)}<br>${esc(c.r.phone)}</td><td></td></tr>`;
      }).join('');
      openPrintWindow('Perintah Kerja ' + tank.id, `<div class="hd"><div><h1>PERINTAH KERJA FUEL TRUCK</h1><h2>${esc(COMPANY.name)}</h2></div><div class="r">Tanggal: <b>${esc(routeDate)}</b></div></div>
        <table class="meta"><tr><td>Fuel Truck</td><td>: <b>${esc(tank.id)}</b> ${esc(tank.name || '')} ${esc(tank.plate || '')}</td></tr><tr><td>Driver</td><td>: ${esc(tank.driver || '-')} (${esc(tank.driverPhone || '-')})</td></tr><tr><td>Rencana</td><td>: ${stops.length} titik, ${total} L (stok FT ${esc(tank.stock)} L)</td></tr></table>
        <table><thead><tr><th>No</th><th>Jam</th><th>Lokasi / Block</th><th>Unit</th><th>Operator</th><th>Liter</th><th>Kontak pemohon</th><th>Paraf / Realisasi (L)</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="sign"><div>Disusun<div class="sp"></div><div class="nm">Warehouse</div></div><div>Driver FT<div class="sp"></div><div class="nm">${esc(tank.driver || '')}</div></div><div>Fuelman<div class="sp"></div><div class="nm">&nbsp;</div></div></div>`);
    }

    function renderDispatchTable() {
      const dEl = document.getElementById('routeDate'); if (dEl && dEl.value !== routeDate) dEl.value = routeDate;
      const canPlan = hasRole('WAREHOUSE'), canFill = hasRole('FUELMAN', 'WAREHOUSE');
      const cands = routeCandidates(routeDate), sk = scheduledKeys(routeDate);
      const unsched = cands.filter(c => !sk.has(c.key) || !state.tanks.some(t => t.id === sk.get(c.key))).sort(candSort);
      const fts = state.tanks.filter(isMobileFT);
      const station = [];
      state.requests.filter(r => r.status === 'YONYOU_LINKED' && r.date === routeDate).forEach(r => r.lines.forEach((l, idx) => { if (l.mode === 'Station' && approvedOf(l) > 0) station.push({ r, l, idx }); }));
      const totRem = cands.reduce((a, c) => a + remainOf(c.l), 0);
      const done = cands.filter(c => remainOf(c.l) === 0).length;
      const stat = (t, v, cls) => `<div class="glass-card rounded-xl p-3"><div class="text-[11px] text-slate-400">${t}</div><div class="text-lg font-extrabold ${cls}">${v}</div></div>`;
      document.getElementById('routeStats').innerHTML = stat('Unit Mobile', cands.length, 'text-white') + stat('Sisa Liter Rencana', totRem.toLocaleString('id-ID') + ' L', 'text-emerald-400') + stat('Belum Masuk Rute', unsched.length, unsched.length ? 'text-amber-300' : 'text-slate-200') + stat('Sudah Terisi', done + ' / ' + cands.length, 'text-sky-300');

      const ftOpts = sel => '<option value="">— pilih FT —</option>' + fts.map(t => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${esc(t.id)}${t.driver ? ' · ' + esc(t.driver) : ''}</option>`).join('');
      const cards = [];
      dateSchedules(routeDate).forEach(sc => {
        const tank = state.tanks.find(t => t.id === sc.ftId); if (!tank) return;
        const stops = sc.stops.map(k => findCand(routeDate, k)).filter(Boolean);
        if (!stops.length) return;
        const total = stops.reduce((a, c) => a + remainOf(c.l), 0);
        const stock = Number(tank.stock) || 0;
        const pct = stock ? Math.min(100, Math.round(total / stock * 100)) : 100;
        const over = total > stock;
        cards.push(`<article class="panel rounded-xl overflow-hidden">
          <div class="p-3 border-b border-slate-800 flex flex-wrap items-start justify-between gap-2">
            <div><div class="text-sm font-bold text-amber-300">${esc(tank.id)} <span class="text-slate-300 font-medium text-xs">${esc(tank.name || '')}</span></div>
              <div class="text-[11px] text-slate-400">Driver: <b class="text-slate-200">${esc(tank.driver || '-')}</b> ${tank.driverPhone ? '· ' + esc(tank.driverPhone) : ''} ${tank.plate ? '· ' + esc(tank.plate) : ''}</div></div>
            <div class="text-right text-[11px]"><div class="${over ? 'text-rose-400 font-bold' : 'text-slate-300'}">Rencana ${total.toLocaleString('id-ID')} L / Stok ${stock.toLocaleString('id-ID')} L</div>
              <div class="mt-1 w-40 h-1.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${over ? 'bg-rose-500' : 'bg-sky-500'}" style="width:${pct}%"></div></div>${over ? '<div class="text-rose-400 mt-0.5">Stok FT kurang, pindahkan unit atau isi ulang</div>' : ''}</div>
          </div>
          <ol class="divide-y divide-slate-800/70">${stops.map((c, i) => {
            const rem = remainOf(c.l), u = state.units.find(x => x.code === c.l.unitCode);
            return `<li class="p-2.5 grid grid-cols-[28px_1fr_auto] gap-2.5 items-start ${rem === 0 ? 'opacity-60' : ''}">
              <span class="w-7 h-7 rounded-full ${rem === 0 ? 'bg-emerald-600' : 'bg-sky-600'} text-white text-[11px] font-bold flex items-center justify-center">${i + 1}</span>
              <div class="min-w-0 text-[11px]">
                <div class="flex flex-wrap items-center gap-x-2"><b class="font-mono text-white text-xs">${esc(c.r.time)}</b><span class="chip bg-amber-500/15 text-amber-300 border border-amber-500/30">${esc(c.l.location)}</span><span class="text-slate-300">LC ${esc(c.l.blockLc || '-')} / ${esc(c.l.paddock || '-')}</span><b class="font-mono text-sky-300">${esc(c.l.unitCode)}</b><span class="text-slate-400">${esc(u ? u.name : '')}</span></div>
                <div class="text-slate-400 mt-0.5">Operator <b class="text-slate-200">${esc(c.l.operator || '-')}</b> · ${esc(c.r.requestorName)} (${esc(c.r.division)}) ${esc(c.r.phone)} · <span class="font-mono ${rem === 0 ? 'text-emerald-400' : 'text-slate-200'}">${rem === 0 ? 'Selesai' : rem + ' L'}</span> <span class="text-slate-500">dari ${approvedOf(c.l)} L</span></div>
              </div>
              <div class="flex flex-col items-end gap-1">
                <div class="flex gap-1">
                  <button ${canPlan ? '' : 'disabled'} onclick="moveStop(this.dataset.ft,${i},-1)" data-ft="${esc(tank.id)}" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40" title="Naikkan">↑</button>
                  <button ${canPlan ? '' : 'disabled'} onclick="moveStop(this.dataset.ft,${i},1)" data-ft="${esc(tank.id)}" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40" title="Turunkan">↓</button>
                  <button ${canPlan ? '' : 'disabled'} onclick="assignStop(this.dataset.key,'')" data-key="${esc(c.key)}" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-rose-900 disabled:opacity-40" title="Lepas dari rute">✕</button>
                </div>
                <select ${canPlan ? '' : 'disabled'} onchange="assignStop(this.dataset.key,this.value)" data-key="${esc(c.key)}" class="bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-[10px] disabled:opacity-40">${ftOpts(tank.id)}</select>
                
              </div></li>`;
          }).join('')}</ol>
          <div class="p-2.5 border-t border-slate-800 flex flex-wrap gap-1.5 text-[11px]">
            <button onclick="copyWorkOrder(this.dataset.ft)" data-ft="${esc(tank.id)}" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700">Salin perintah kerja</button>
            <button onclick="whatsappWorkOrder(this.dataset.ft)" data-ft="${esc(tank.id)}" class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white">Kirim WhatsApp ke driver</button>
            <button onclick="printWorkOrder(this.dataset.ft)" data-ft="${esc(tank.id)}" class="px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-600 text-white">🖨 Cetak</button>
          </div></article>`);
      });
      document.getElementById('routeCards').innerHTML = cards.join('') || `<div class="panel rounded-xl p-6 text-center text-slate-500 text-xs">${cands.length ? 'Belum ada rute. Tekan “Atur Rute Otomatis” atau tambahkan unit dari daftar Belum Masuk Rute.' : 'Tidak ada unit Mobile berstatus Yonyou pada tanggal ' + esc(routeDate) + '. Pilih tanggal lain.'}</div>`;

      document.getElementById('routeUnsched').innerHTML = unsched.map(c => `<div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
        <div class="min-w-0"><b class="font-mono text-sky-300">${esc(c.l.unitCode)}</b> <span class="text-slate-400">${esc(c.r.time)} · ${esc(c.l.location)} · ${remainOf(c.l)} L</span></div>
        <select ${canPlan ? '' : 'disabled'} onchange="assignStop(this.dataset.key,this.value)" data-key="${esc(c.key)}" class="bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-[10px] disabled:opacity-40">${ftOpts('')}</select></div>`).join('') || '<div class="text-slate-500">Semua unit sudah masuk rute.</div>';
      document.getElementById('routeStation').innerHTML = station.map(({ r, l, idx }) => {
        const rem = remainOf(l);
        return `<div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"><div class="min-w-0"><b class="font-mono text-sky-300">${esc(l.unitCode)}</b> <span class="text-slate-400">${esc(r.time)} · ${esc(l.operator || '-')}</span></div>
          ${rem > 0 ? `<span class="font-mono text-slate-300">${rem} L</span>` : '<span class="text-emerald-400">Selesai</span>'}</div>`;
      }).join('') || '<div class="text-slate-500">Tidak ada antrean Station.</div>';
    }

    // ===== KTU & BPS =====
    function renderKtuTable() {
      const tbody = document.getElementById('ktuTableBody'); if (!tbody) return;
      const q = (document.getElementById('ktuSearch').value || '').toLowerCase();
      const f = document.getElementById('ktuFilter').value;
      const canKtu = hasRole('KTU');
      const rows = state.requests.filter(r => ['APPROVED', 'YONYOU_LINKED'].includes(r.status) && myKtu(r) && (f === 'ALL' || r.status === f)
        && (!q || [r.id, r.division, r.requestorName, r.yonyouDoc, ...r.lines.map(l => l.unitCode)].join(' ').toLowerCase().includes(q)));
      tbody.innerHTML = rows.map(r => {
        const appL = r.lines.reduce((a, l) => a + approvedOf(l), 0);
        const linked = r.status === 'YONYOU_LINKED';
        return `<tr>
          <td class="py-2 px-2 font-mono font-semibold text-white">${esc(r.id)}</td>
          <td class="py-2 px-2">${esc(r.date)} ${esc(r.time)}</td>
          <td class="py-2 px-2"><div class="font-semibold text-white">${esc(r.requestorName)}</div><div class="text-[10px] text-sky-300">${esc(r.division)}</div></td>
          <td class="py-2 px-2 font-mono">${esc(r.lines.filter(l => approvedOf(l) > 0).map(l => l.unitCode).join(', '))}</td>
          <td class="py-2 px-2 text-right font-mono text-emerald-400">${appL} L</td>
          <td class="py-2 px-2 font-mono text-slate-200">${esc(r.yonyouDoc || '-')}</td>
          <td class="py-2 px-2"><span class="px-2 py-0.5 rounded-full border text-[10px] ${linked ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-sky-500/15 text-sky-300 border-sky-500/30'}">${linked ? 'SUDAH YONYOU' : 'BELUM YONYOU'}</span></td>
          <td class="py-2 px-2 text-right whitespace-nowrap space-x-1">
            <button ${canKtu ? '' : 'disabled'} data-id="${esc(r.id)}" onclick="openYonyouModal(this.dataset.id)" class="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] disabled:opacity-40">${linked ? 'Ubah Yonyou' : 'Input Yonyou'}</button>
            <button ${canKtu && linked ? '' : 'disabled'} data-id="${esc(r.id)}" onclick="printBps(this.dataset.id)" title="${linked ? 'Cetak Bukti Permintaan Solar' : 'Input nomor Yonyou dulu'}" class="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-white text-[10px] disabled:opacity-40">🖨 Cetak BPS</button>
          </td></tr>`;
      }).join('') || '<tr><td colspan="8" class="py-5 text-center text-slate-500">Belum ada request yang disetujui manager</td></tr>';
    }
    function printBps(id) {
      if (!requireRole(['KTU'], 'Cetak BPS')) return;
      const r = state.requests.find(x => x.id === id); if (denyKtu(r)) return; if (!r) return;
      if (r.status !== 'YONYOU_LINKED' || !r.yonyouDoc) return showToast('Input nomor Yonyou dulu sebelum mencetak BPS', 'warn');
      const lines = r.lines.filter(l => approvedOf(l) > 0);
      const total = lines.reduce((a, l) => a + approvedOf(l), 0);
      const rows = lines.map((l, i) => {
        const u = state.units.find(x => x.code === l.unitCode);
        return `<tr><td>${i + 1}</td><td>${esc(l.unitCode)}</td><td>${esc(u ? u.name : '')}</td><td>${esc(l.operator || '-')}</td><td>${esc(l.mode)}</td><td>${esc(l.location)}</td><td>${esc(l.blockLc || '-')} / ${esc(l.paddock || '-')}</td><td class="r">${Number(l.liters) || 0}</td><td class="r">${approvedOf(l)}</td><td>${esc(l.yonyouDoc || r.yonyouDoc)}</td></tr>`;
      }).join('');
      const fmt = iso => iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '';
      openPrintWindow('BPS ' + r.id, `<div class="hd"><div><h1>BUKTI PERMINTAAN SOLAR (BPS)</h1><h2>${esc(COMPANY.name)}</h2></div><div class="r">No. Dokumen: <b>${esc(r.id)}</b><br>No. Yonyou: <b>${esc(r.yonyouDoc)}</b>${(() => { const g = state.transactions.filter(t => isIssueTx(t) && t.giNo && txReqId(t) === r.id).map(t => t.giNo); return g.length ? `<br>No. GI: <b>${esc(g.join(', '))}</b>` : ''; })()}</div></div>
        <table class="meta"><tr><td>Tanggal / jam pengisian</td><td>: ${esc(r.date)} / ${esc(r.time)}</td><td>Divisi</td><td>: ${esc(r.division)}</td></tr>
        <tr><td>Pemohon</td><td>: ${esc(r.requestorName)} (${esc(r.phone)})</td><td>Manager</td><td>: ${esc(r.manager)}</td></tr></table>
        <table><thead><tr><th>No</th><th>Kode Unit</th><th>Nama Unit</th><th>Operator</th><th>Mode</th><th>Lokasi</th><th>LC / Paddock</th><th>Diminta (L)</th><th>Disetujui (L)</th><th>No. Yonyou</th></tr></thead>
        <tbody>${rows}<tr><td colspan="8" class="r"><b>TOTAL DISETUJUI</b></td><td class="r"><b>${total}</b></td><td></td></tr></tbody></table>
        <div class="sign"><div>Pemohon<div class="sp"></div><div class="nm">${esc(r.requestorName)}</div></div><div>Menyetujui (Manager)<div class="sp">${r.decidedBy && r.decidedAt ? '<small>✔ Ditandatangani secara elektronik</small>' : ''}</div><div class="nm">${esc(r.decidedBy || r.manager)}<br>${esc(fmt(r.decidedAt))}</div></div><div>KTU<div class="sp">${r.yonyouBy ? '<small>✔ Ditandatangani secara elektronik</small>' : ''}</div><div class="nm">${esc(r.yonyouBy || getActiveAccount().name)}<br>${esc(fmt(r.yonyouAt))}</div></div><div>Fuelman / Penerima<div class="sp"></div><div class="nm">&nbsp;</div></div></div>
        <div class="note">Dicetak ${esc(fmt(new Date().toISOString()))} oleh ${esc(getActiveAccount().name)}.</div>`);
    }

    // ===== Good Issue (GI): satu nomor GI untuk setiap transaksi pengisian, diisi Admin WH =====
    const isIssueTx = t => t.type === 'ISSUE' && Number(t.litersOut) > 0;
    const txReqId = t => t.reqId || String(t.tx_ref || '').split('-' + (t.unit || '')).shift();
    const giYonyou = t => { const r = state.requests.find(x => x.id === txReqId(t)); const l = r && (r.lines || []).find(x => x.unitCode === t.unit); return (l && l.yonyouDoc) || t.yonyouDoc || (r && r.yonyouDoc) || ''; };
    // Semua pengeluaran wajib GI, termasuk histori dari Excel. Catatan "TIDAK BISA ..." dianggap belum GI.
    const isGiTx = t => Number(t.litersOut) > 0 && t.type !== 'TOPUP' && !isOpenTx(t);
    const hasGi = t => { const g = String(t.giNo || '').trim(); return !!g && g !== '-' && !/^TIDAK/i.test(g); };
    function renderGi() {
      const body = document.getElementById('giBody'); if (!body) return;
      const mEl = document.getElementById('giMonth'); if (!mEl.value) mEl.value = getTodayISO().slice(0, 7);
      const tabOpen = !document.getElementById('tab-gi').classList.contains('hidden');
      if (tabOpen) ensureTxRange(mEl.value, mEl.value);
      const all = state.transactions.filter(t => isGiTx(t) && String(t.date || '').startsWith(mEl.value)).sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.ts || 0) - (a.ts || 0));
      const wait = all.filter(t => !hasGi(t)).length;
      const badge = document.getElementById('giBadge'); badge.textContent = wait; badge.classList.toggle('hidden', !wait);
      if (body.contains(document.activeElement)) return;
      const f = document.getElementById('giFilter').value, q = (document.getElementById('giSearch').value || '').toLowerCase();
      const can = hasRole('ADMIN_WH');
      const rows = all.filter(t => (f === 'ALL' || (f === 'WAIT' && !hasGi(t)) || (f === 'DONE' && hasGi(t)))
        && (!q || [t.tx_ref, txReqId(t), giYonyou(t), t.unit, t.tankId, t.fuelman, t.giNo].join(' ').toLowerCase().includes(q)));
      document.getElementById('giInfo').textContent = `${rows.length.toLocaleString('id-ID')} transaksi sesuai filter, ${wait.toLocaleString('id-ID')} belum GI bulan ini${rows.length > 300 ? ' (ditampilkan 300 terbaru, pakai pencarian untuk sisanya)' : ''}.`;
      body.innerHTML = rows.slice(0, 300).map(t => {
        const st = hasGi(t) ? ['SUDAH GI', 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'] : ['BELUM GI', 'bg-amber-500/15 text-amber-300 border-amber-500/30'];
        const when = t.ts ? new Date(t.ts).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : t.date;
        return `<tr><td class="py-2 px-2 whitespace-nowrap">${esc(when)}</td><td class="py-2 px-2 font-mono text-[10px]">${esc(txReqId(t))}</td><td class="py-2 px-2 font-mono text-emerald-300 whitespace-nowrap">${esc(giYonyou(t) || '-')}</td><td class="py-2 px-2 font-mono font-semibold text-white">${esc(t.unit)}</td><td class="py-2 px-2 font-mono text-sky-300">${esc(t.tankId)}<div class="text-[10px] text-slate-400 font-sans">${esc(txMat(t))}</div></td><td class="py-2 px-2 text-right font-mono text-amber-300">${esc(t.litersOut)} L</td><td class="py-2 px-2">${esc(t.fuelman || '-')}</td><td class="py-2 px-2"><div class="flex gap-1"><input type="text" data-gi="${esc(t.tx_ref)}" value="${esc(t.giNo || '')}" placeholder="No. GI" ${can ? '' : 'disabled'} class="w-36 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 font-mono disabled:opacity-50" /><button data-id="${esc(t.tx_ref)}" onclick="saveGi(this.dataset.id)" ${can ? '' : 'disabled'} class="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] disabled:opacity-40">${t.giNo ? 'Ubah' : 'Simpan'}</button></div></td><td class="py-2 px-2"><span class="px-2 py-0.5 rounded-full border text-[10px] whitespace-nowrap ${st[1]}">${st[0]}</span></td></tr>`;
      }).join('') || '<tr><td colspan="9" class="py-5 text-center text-slate-500">Tidak ada transaksi pada filter ini</td></tr>';
    }
    function saveGi(ref) {
      if (!requireRole(['ADMIN_WH'], 'Input Good Issue')) return;
      const t = state.transactions.find(x => x.tx_ref === ref && isGiTx(x)); if (!t) return;
      const inp = [...document.querySelectorAll('#giBody [data-gi]')].find(el => el.dataset.gi === ref);
      const no = (inp ? inp.value : '').trim().toUpperCase();
      if (!no) return showToast('Nomor GI wajib diisi', 'warn');
      t.giNo = no; t.giBy = getActiveAccount().name; t.giAt = new Date().toISOString();
      saveState(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); renderAll(); showToast(`GI ${no} tersimpan untuk ${t.unit} (${t.litersOut} L)`, 'success');
    }
    // ===== FUELMAN: login -> scan barcode tangki -> pre-ops -> pengisian =====
    let fmVia = 'BARCODE', fmPending = null, fmKey = '', fmDateSet = '', scanStream = null, scanTimer = null;
    const isFuelman = () => hasRole(...OPERATOR_ROLES);
    const onTank = (t, a) => a.role === 'ADMIN' || (t.fuelmanIds || []).includes(a.id);
    const sameTxt = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
    const inDivs = (r, a) => String(a.division || '').split(',').some(d => sameTxt(d, r.division));
    const myApproval = (r, a) => a.role !== 'MANAGER' || inDivs(r, a) || sameTxt(r.manager, a.name);
    // KTU hanya boleh memproses Yonyou untuk divisi yang dipegangnya, mis. "LD, RDM"
    const myKtu = r => { const a = getActiveAccount(); return a.role !== 'KTU' || inDivs(r, a); };
    const denyKtu = r => r && !myKtu(r) && (showToast('Request ini di luar divisi KTU Anda', 'error'), true);
    function followUpApproval(id) {
      const r = state.requests.find(x => x.id === id); if (!r) return;
      const mgr = state.accounts.filter(a => a.role === 'MANAGER');
      const m = mgr.find(a => sameTxt(a.name, r.manager)) || mgr.find(a => sameTxt(a.division, r.division));
      let p = String((m && m.phone) || '').replace(/\D/g, '').replace(/^0/, '62');
      if (!p) showToast('No. WhatsApp manager belum diisi, pilih kontak manual di WhatsApp', 'warn');
      const total = r.lines.reduce((s, l) => s + (Number(l.liters) || 0), 0);
      const text = `Yth. ${m ? m.name : r.manager},\nMohon approval request BBM berikut:\nNo: ${r.id}\nTanggal: ${r.date} ${r.time}\nPemohon: ${r.requestorName} (${r.division})\nUnit: ${r.lines.map(l => `${l.unitCode} ${l.liters} L`).join(', ')}\nTotal: ${total} L\n\nLink: ${location.origin + location.pathname}`;
      window.open('https://wa.me/' + p + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }
    let fmActiveSes = '', fmScanMode = false;
    function mySessions() { const a = getActiveAccount(); return a ? state.sessions.filter(x => x.status === 'OPEN' && x.fuelmanId === a.id) : []; }
    function currentSession() { const l = mySessions(); return l.find(x => x.id === fmActiveSes) || l[0] || null; }
    function fmSwitchTo(id) { fmActiveSes = id; fmScanMode = false; fmPending = null; renderFuelman(); const s = state.sessions.find(x => x.id === id); if (s) showToast('Pindah ke tangki ' + s.tankId, 'info'); }
    function fmStartSwitch() { fmScanMode = true; fmPending = null; renderFuelman(); }
    function fmBackToOps() { fmScanMode = false; fmPending = null; renderFuelman(); }
    function lineEligible(r, l, idx, tank) {
      if (r.status !== 'YONYOU_LINKED' || approvedOf(l) <= 0) return false;
      if (tank.category === 'mobile_ft') return l.mode === 'Mobile' && scheduledKeys(r.date).get(lineKey(r.id, idx)) === tank.id;
      if (tank.category === 'primer') return l.mode === 'Station';
      return false;
    }
    const numIn = el => { const v = parseFloat(el.value); return isNaN(v) ? null : v; };

    function stopCameraScan() {
      clearInterval(scanTimer); scanTimer = null;
      if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; }
      document.getElementById('scanCam')?.classList.add('hidden');
    }
    async function startCameraScan() {
      if (!('BarcodeDetector' in window)) return showToast('Browser ini belum mendukung scan kamera. Pakai Chrome di HP, atau scanner barcode ke kolom kode.', 'warn');
      try {
        const det = new BarcodeDetector();
        scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = document.getElementById('scanVideo'); v.srcObject = scanStream; await v.play();
        document.getElementById('scanCam').classList.remove('hidden');
        scanTimer = setInterval(async () => { try { const r = await det.detect(v); if (r.length) submitScan(r[0].rawValue); } catch (e) { } }, 300);
      } catch (e) { stopCameraScan(); showToast('Kamera tidak bisa dibuka: ' + e.message, 'error'); }
    }
    function submitScan(raw) {
      if (!isFuelman()) return;
      const inp = document.getElementById('fmScanInput');
      let rawS = String(raw ?? inp.value).trim(); const um = rawS.match(/[?&]tank=([^&#\s]+)/i); if (um) { try { rawS = decodeURIComponent(um[1]); } catch (e) { rawS = um[1]; } }
      let code = rawS.toUpperCase().replace(/^FMS[:\-]/, '');
      if (!code) return;
      let tank = state.tanks.find(t => t.id === code), via = 'BARCODE';
      if (!tank && /^\d{6}$/.test(code.replace(/[\s-]/g, ''))) { code = code.replace(/[\s-]/g, ''); tank = state.tanks.find(t => t.scanCode === code); via = 'KODE'; }
      const msg = document.getElementById('fmScanMsg');
      const fail = (t, type) => { msg.textContent = t; msg.classList.remove('hidden'); showToast(t, type); };
      if (!tank) return fail(`"${code}" tidak dikenal. Barcode atau kode cadangan harus berasal dari label tangki yang dicetak dari database ini (kode dibuat per database, cetak ulang jika data berbeda).`, 'error');
      const me = getActiveAccount();
      if (!onTank(tank, me)) return fail(`Kode dikenali sebagai ${tank.id}, tetapi akun ${me.name} belum ditugaskan di tangki ini. Minta admin menambahkan Anda di Master DB › Tangki & FT › Edit › kolom petugas.`, 'error');
      const mine = mySessions().find(x => x.tankId === tank.id);
      if (mine) { stopCameraScan(); inp.value = ''; msg.classList.add('hidden'); fmSwitchTo(mine.id); return; }
      const other = state.sessions.find(x => x.status === 'OPEN' && x.tankId === tank.id);
      if (other) return fail(`${tank.id} masih dipegang ${other.fuelmanName}. Shift harus ditutup dulu.`, 'warn');
      msg.classList.add('hidden');
      stopCameraScan(); inp.value = ''; fmPending = tank.id; fmVia = via; renderFuelman();
    }
    document.getElementById('fmScanInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitScan(); } });
    function fmCancelPre() { fmPending = null; renderFuelman(); }

    function renderFuelman() {
      const acc = getActiveAccount(); if (!acc) return;
      const fman = isFuelman();
      document.getElementById('fmWizard').classList.toggle('hidden', !fman);
      document.getElementById('fmMonitor').classList.toggle('hidden', OPERATOR_ROLES.includes(acc.role));
      if (!OPERATOR_ROLES.includes(acc.role)) renderMonitor();
      if (!fman) { stopCameraScan(); return; }
      const ses = currentSession();
      if (fmPending && !state.tanks.some(t => t.id === fmPending)) fmPending = null;
      const step = fmPending ? 2 : ((ses && !fmScanMode) ? 3 : 1);
      if (step !== 1) stopCameraScan();
      const chip = (n, t) => `<span class="px-2.5 py-1 rounded-full border ${step === n ? 'bg-sky-600 border-sky-500 text-white font-semibold' : step > n ? 'bg-emerald-950 border-emerald-700 text-emerald-300' : 'bg-slate-900 border-slate-700 text-slate-400'}">${n}. ${t}</span>`;
      document.getElementById('fmSteps').innerHTML = chip(1, 'Scan tangki') + chip(2, 'Pre-ops') + chip(3, 'Pengisian');
      document.getElementById('fmStepScan').classList.toggle('hidden', step !== 1);
      document.getElementById('fmPreopsForm').classList.toggle('hidden', step !== 2);
      document.getElementById('fmOps').classList.toggle('hidden', step !== 3);
      if (step === 1) {
        const mine = state.tanks.filter(t => onTank(t, acc));
        document.getElementById('fmAssigned').textContent = acc.role === 'ADMIN' ? 'Admin: bisa membuka semua tangki.' : mine.length ? 'Tangki penugasan Anda: ' + mine.map(t => t.id).join(', ') : 'Anda belum ditugaskan ke tangki mana pun. Minta admin mengisinya di Master DB › Tangki & FT.';
      }
      {
        const box = document.getElementById('fmOpenSes'), os = mySessions();
        box.classList.toggle('hidden', step !== 1 || !os.length);
        if (step === 1 && os.length) box.innerHTML = '<div class="text-slate-400">Tangki yang sedang Anda pegang (tap untuk pindah tanpa menutup shift):</div><div class="flex flex-wrap gap-1.5">' + os.map(s => `<button type="button" data-sid="${esc(s.id)}" onclick="fmSwitchTo(this.dataset.sid)" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 font-mono">${esc(s.tankId)} · ${esc(s.shift)}</button>`).join('') + '</div><button type="button" onclick="fmBackToOps()" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700">← Kembali ke pengisian</button>';
      }
      if (step === 2) { const k = 'pre:' + fmPending; if (fmKey !== k) { fmKey = k; buildPreops(); } } else fmKey = '';
      if (step === 3) renderOps(ses);
    }

    function buildPreops() {
      const tank = state.tanks.find(t => t.id === fmPending); if (!tank) return;
      const f = document.getElementById('fmPreopsForm'); f.reset();
      document.getElementById('fmPreTank').textContent = tank.id;
      document.getElementById('fmPreSub').textContent = `${tank.name || ''} · stok tercatat ${Number(tank.stock || 0).toLocaleString('id-ID')} L`;
      document.getElementById('fmSealHint').textContent = tank.lastSeal ? 'Segel tercatat terakhir: ' + tank.lastSeal : '';
      document.getElementById('fmInletHint').textContent = tank.inletLast != null ? 'Terakhir tercatat: ' + tank.inletLast : '';
      const meters = tank.meters.length ? tank.meters : [{ id: 'OUT-1', label: 'Totalisator Outlet' }];
      document.getElementById('fmOutletInputs').innerHTML = meters.map(m => `<div class="grid grid-cols-[1fr_auto] gap-2 items-center"><div><div class="text-slate-200">${esc(m.label)}</div>${m.end ? `<div class="text-slate-500">Terakhir tercatat: ${esc(m.end)}</div>` : ''}</div><input type="number" step="0.1" data-mid="${esc(m.id)}" required class="w-36 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /></div>`).join('');
      document.getElementById('fmPreWarn').classList.add('hidden');
    }
    document.getElementById('fmPreopsForm').addEventListener('submit', e => {
      e.preventDefault();
      if (!isFuelman() || !fmPending) return;
      const tank = state.tanks.find(t => t.id === fmPending); if (!tank) return;
      const me = getActiveAccount();
      if (!onTank(tank, me)) return showToast('Anda tidak ditugaskan di tangki ini', 'error');
      if (state.sessions.some(x => x.status === 'OPEN' && x.tankId === tank.id)) return showToast('Tangki ini sedang dipegang fuelman lain', 'warn');
      const sound = numIn(document.getElementById('fmSound')), inlet = numIn(document.getElementById('fmInlet'));
      const seal = document.getElementById('fmSeal').value.trim().toUpperCase(), intact = document.getElementById('fmSealIntact').checked;
      const meters = tank.meters.length ? tank.meters : [{ id: 'OUT-1', label: 'Totalisator Outlet', start: 0, end: 0 }];
      const outlet = {}, issues = []; let ok = true;
      document.querySelectorAll('#fmOutletInputs [data-mid]').forEach(el => {
        const v = numIn(el); if (v === null) { ok = false; return; }
        outlet[el.dataset.mid] = { start: v };
        const m = meters.find(x => x.id === el.dataset.mid);
        if (m && m.end && v !== Number(m.end)) issues.push(`Totalisator outlet ${m.label}: ${v} (terakhir ${m.end})`);
      });
      if (sound === null || inlet === null || !seal || !ok) return showToast('Lengkapi semua pemeriksaan pre-ops', 'warn');
      if (tank.lastSeal && seal !== tank.lastSeal) issues.push(`Segel ${seal} berbeda dari tercatat ${tank.lastSeal}`);
      if (!intact) issues.push('Segel tidak utuh');
      if (tank.inletLast != null && inlet !== Number(tank.inletLast)) issues.push(`Totalisator inlet: ${inlet} (terakhir ${tank.inletLast})`);
      const note = document.getElementById('fmPreNote').value.trim();
      const w = document.getElementById('fmPreWarn');
      if (issues.length && !note) { w.textContent = 'Temuan: ' + issues.join('; ') + '. Isi catatan alasan lalu kirim lagi.'; w.classList.remove('hidden'); return showToast('Ada selisih atau temuan, isi catatan', 'warn'); }
      w.classList.add('hidden');
      if (!tank.meters.length) tank.meters = meters;
      tank.meters.forEach(m => { if (outlet[m.id]) m.start = outlet[m.id].start; });
      state.sessions.unshift({ id: 'SES-' + Date.now().toString(36).toUpperCase(), date: getTodayISO(), shift: document.getElementById('fmShift').value, tankId: tank.id, fuelmanId: me.id, fuelmanName: me.name, startedAt: new Date().toISOString(), status: 'OPEN', scanVia: fmVia, sounding: { start: sound }, seal: { start: seal, expected: tank.lastSeal || '', intact }, outlet, inlet: { start: inlet }, issues, note });
      fmPending = null; fmActiveSes = state.sessions[0].id; fmScanMode = false; saveState(); renderAll(); showToast('Pre-ops selesai. Pengisian dibuka.', 'success');
    });

    function renderOps(ses) {
      const tank = state.tanks.find(t => t.id === ses.tankId); if (!tank) return;
      const matLine = '<div class="text-slate-400 mt-0.5">' + tankMats(tank).map(m => `${esc(m)}: <b class="text-emerald-400">${matStock(tank, m).toLocaleString('id-ID')} L</b>`).join(' · ') + '</div>';
      const others = mySessions().filter(s => s.id !== ses.id);
      const today = getTodayISO(), dEl = document.getElementById('fmDate');
      if (fmDateSet !== ses.id) { dEl.value = today; fmDateSet = ses.id; }
      const date = dEl.value || today;
      document.getElementById('fmOpsHead').innerHTML = `<div><div class="text-sm font-bold text-white"><span class="font-mono text-sky-300">${esc(tank.id)}</span> ${esc(tank.name || '')}</div><div class="text-slate-400">${esc(ses.shift)} · mulai ${esc(new Date(ses.startedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }))} · stok <b class="text-emerald-400">${Number(tank.stock || 0).toLocaleString('id-ID')} L</b>${ses.issues.length ? ` · <span class="text-amber-300">${ses.issues.length} temuan pre-ops</span>` : ''}</div>${matLine}</div><div class="flex flex-wrap items-center gap-1.5">${others.map(s => `<button type="button" data-sid="${esc(s.id)}" onclick="fmSwitchTo(this.dataset.sid)" class="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 font-mono">↔ ${esc(s.tankId)}</button>`).join('')}<button type="button" onclick="fmStartSwitch()" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold">🔄 Ganti tangki</button><button type="button" onclick="openCloseShift()" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold">Tutup shift</button></div>`;
      const items = [];
      state.requests.filter(r => r.date === date).forEach(r => r.lines.forEach((l, idx) => { if (lineEligible(r, l, idx, tank)) items.push({ r, l, idx }); }));
      if (tank.category === 'mobile_ft') { const order = (dateSchedules(date).find(x => x.ftId === tank.id) || { stops: [] }).stops; items.sort((a, b) => order.indexOf(lineKey(a.r.id, a.idx)) - order.indexOf(lineKey(b.r.id, b.idx))); }
      else items.sort((a, b) => String(a.r.time).localeCompare(String(b.r.time)));
      const open = items.filter(i => remainOf(i.l) > 0).length;
      document.getElementById('fmOutBadge').textContent = `${open} perlu diisi`;
      document.getElementById('fmOutHint').textContent = tank.category === 'mobile_ft' ? 'Hanya unit yang sudah masuk rute FT ini' : tank.category === 'primer' ? 'Hanya unit Station yang sudah approval dan Yonyou' : 'Tangki sekunder tidak melayani request unit';
      document.getElementById('fmOutList').innerHTML = items.filter(i => { if (!(remainOf(i.l) > 0)) return false; const norm = v => String(v || '').toLowerCase().replace(/[\s-]/g, ''), q = norm(document.getElementById('fmSearch').value), u = state.units.find(x => x.code === i.l.unitCode); return !q || [i.l.unitCode, u && u.name, i.l.operator, i.l.blockLc, i.l.paddock].some(v => norm(v).includes(q)); }).map(({ r, l, idx }, n) => {
        const rem = remainOf(l), u = state.units.find(x => x.code === l.unitCode);
        return `<div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-[11px] ${rem === 0 ? 'opacity-60' : ''}"><div class="min-w-0"><b class="font-mono text-white">${n + 1}. ${esc(l.unitCode)}</b> <span class="text-slate-400">${esc(u ? u.name : '')}</span><div class="text-slate-400">${esc(r.time)} · ${esc(l.location)} · LC ${esc(l.blockLc || '-')} / ${esc(l.paddock || '-')} · Op ${esc(l.operator || '-')} · Yonyou ${esc(l.yonyouDoc || r.yonyouDoc || '-')}</div></div>${rem > 0 ? `<button data-rid="${esc(r.id)}" data-idx="${idx}" onclick="openExecModal(this.dataset.rid,+this.dataset.idx)" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold whitespace-nowrap">Isi ${rem} L</button>` : '<span class="text-emerald-400 font-semibold">Selesai</span>'}</div>`;
      }).join('') || `<div class="text-slate-500 text-[11px]">${open && document.getElementById('fmSearch').value ? 'Unit tidak ditemukan.' : tank.category === 'mobile_ft' ? 'Belum ada rute untuk FT ini pada tanggal tersebut. Hubungi Warehouse.' : 'Tidak ada unit yang perlu diisi.'}</div>`;
      { const tm = document.getElementById('topupMat'), keep = tm.value; tm.innerHTML = tankMats(tank).map(m => `<option value="${esc(m)}">${esc(m)} (${matStock(tank, m).toLocaleString('id-ID')} L)</option>`).join(''); if (tankMats(tank).includes(keep)) tm.value = keep; }
      const ins = state.transactions.filter(t => t.type === 'TOPUP' && t.tankId === tank.id && t.sessionId === ses.id);
      document.getElementById('fmInBadge').textContent = ins.length ? `${ins.length} topup shift ini` : '';
    }

    // Eksekusi pengisian
    // ===== HM / KM =====
    // Batas normal liter per HM (atau per KM), dari sebaran histori 2026 (persentil 10-90)
    const METER_STD = { 'EXCAVATOR': [3.3, 14.3], 'BULLDOZER': [4.6, 22.6], 'MOTOR GRADER': [0.9, 12.4], 'COMPACTOR': [1.6, 7.8], 'TRACTOR': [0.4, 24.4], 'IRIGATION PUMP': [5.6, 9.5], 'DUMP TRUCK': [0.23, 0.82] };
    const unitCat = code => String((state.units.find(u => u.code === code) || {}).category || '').trim().toUpperCase();
    function meterType(code) {
      const x = `${code} ${unitCat(code)}`.toUpperCase();
      if (/GENSET|GENERATOR|ALKON|CHAIN ?SAW|TANDON|WATER ?PUMP|TRAILER|LIGHTING|OTHER|DISTRIBUSI/.test(x)) return '';
      return /TRUCK|LIGHT VEHICLE|MOTOR(?! GRADER)|^LV|BUS/.test(x) ? 'KM' : 'HM';
    }
    // HM: maks. 1 angka desimal dengan KOMA. KM: angka bulat. Titik ditolak.
    function parseMeter(text, type) {
      const v = String(text).trim();
      if (!(type === 'KM' ? /^\d{1,7}$/ : /^\d{1,6}(,\d)?$/).test(v)) return NaN;
      return Number(v.replace(',', '.'));
    }
    const txOrder = t => `${t.date} ${timeOf(t)}`;
    let meterCtx = { type: 'HM', prev: 0, ready: true };
    async function initMeter(code) {
      const type = meterType(code), ctx = meterCtx = { code, type, prev: 0, ready: !type };
      const inp = document.getElementById('execHmKm');
      document.getElementById('execMeterBox').classList.toggle('hidden', !type);
      document.getElementById('execReset').checked = false;
      inp.disabled = !type; inp.placeholder = type === 'KM' ? 'contoh: 45210' : type ? 'contoh: 1234,5' : 'Tidak ada meter';
      document.getElementById('execHmLabel').textContent = type || 'HM / KM';
      document.getElementById('execHmInfo').textContent = type ? 'Memuat angka sebelumnya…' : '';
      if (!type) return;
      let list = state.transactions.filter(t => t.unit === code);
      list = list.concat(lsGet('fms_meters', []).filter(t => t.unit === code));
      if (CLOUD && sb && !offline()) {
        const { data, error } = await sb.from('fms_transactions').select('data').eq('data->>unit', code).order('tx_date', { ascending: false }).limit(200);
        if (error) { if (meterCtx === ctx) document.getElementById('execHmInfo').textContent = 'Gagal memuat angka sebelumnya. Tutup lalu buka lagi.'; return; }
        list = list.concat(data.map(r => r.data));
      }
      if (meterCtx !== ctx) return;
      const last = list.filter(t => Number(t.hmKm) > 0).sort((a, b) => txOrder(b).localeCompare(txOrder(a)))[0];
      ctx.prev = last ? Number(last.hmKm) : 0; ctx.ready = true; checkMeter();
    }
    function readMeter() {
      const { type, prev, ready } = meterCtx, reset = document.getElementById('execReset').checked;
      if (!type) return { value: 0, type };
      if (!ready) return { error: 'Angka sebelumnya belum termuat.' };
      const value = parseMeter(document.getElementById('execHmKm').value, type);
      if (!(value > 0)) return { error: type === 'KM' ? 'KM harus angka bulat, tanpa titik atau koma.' : 'HM pakai KOMA untuk desimal (1 angka), tanpa titik. Contoh: 1234,5' };
      if (!reset && value < prev) return { error: `${type} tidak boleh lebih rendah dari sebelumnya (${prev.toLocaleString('id-ID')}).` };
      const d = value - prev, jump = !reset && prev && d > (type === 'KM' ? 3000 : 500) ? Math.round(d) : 0;
      return { value, type, prev, reset, jump };
    }
    function checkMeter() {
      if (!meterCtx.type || !meterCtx.ready) return;
      const m = document.getElementById('execHmKm').value ? readMeter() : {}, el = document.getElementById('execHmInfo');
      el.textContent = m.error || `${meterCtx.type} sebelumnya: ${meterCtx.prev ? meterCtx.prev.toLocaleString('id-ID') : 'belum ada'}`;
      el.className = m.error ? 'text-rose-300' : 'text-slate-400';
    }
    function meterAnalysis(txs) {
      const by = {};
      txs.filter(t => Number(t.litersOut) > 0 && t.unit && meterType(t.unit)).forEach(t => (by[t.unit] = by[t.unit] || []).push(t));
      return Object.entries(by).map(([unit, list]) => {
        let prev = 0, pending = 0, dist = 0, liters = 0;
        list.sort((a, b) => txOrder(a).localeCompare(txOrder(b))).forEach(t => {
          const h = Number(t.hmKm) || 0; pending += Number(t.litersOut);
          if (!h) return;
          const d = h - prev;
          if (prev && !t.meterReset && d > 0 && d <= (meterType(unit) === 'KM' ? 3000 : 500)) { dist += d; liters += pending; }
          prev = h; pending = 0;
        });
        if (!dist) return null;
        const cat = unitCat(unit), std = METER_STD[cat], ratio = liters / dist;
        const status = !std ? 'Belum ada standar' : ratio > std[1] ? 'BOROS' : ratio < std[0] ? 'CEK DATA' : 'Normal';
        return { unit, cat, dist, liters, ratio, std, status };
      }).filter(Boolean).sort((a, b) => (b.status === 'BOROS') - (a.status === 'BOROS') || b.liters - a.liters);
    }
    function renderMeter() {
      const g = id => document.getElementById(id).value, n = v => v.toLocaleString('id-ID', { maximumFractionDigits: 2 });
      const rows = meterAnalysis(state.transactions.filter(t => t.date >= g('dtlFrom') && t.date <= g('dtlTo')));
      document.getElementById('dMeter').innerHTML = rows.slice(0, 200).map(r => `<tr><td class="font-mono text-sky-300">${esc(r.unit)}</td><td>${esc(r.cat || '-')}</td><td class="text-right font-mono">${n(r.dist)}</td><td class="text-right font-mono">${n(r.liters)}</td><td class="text-right font-mono">${n(r.ratio)}</td><td class="text-right font-mono">${r.std ? `${n(r.std[0])} – ${n(r.std[1])}` : '-'}</td><td class="${r.status === 'BOROS' ? 'text-rose-300 font-bold' : r.status === 'Normal' ? 'text-emerald-300' : 'text-amber-300'}">${r.status}</td></tr>`).join('') || '<tr><td colspan="7">Belum cukup data meter di periode ini</td></tr>';
    }

    function openExecModal(reqId, lineIdx) {
      const ses = currentSession();
      if (!isFuelman() || !ses) return showToast('Pengisian hanya untuk Fuelman / Driver FT setelah scan tangki dan pre-ops selesai', 'error');
      const tank = state.tanks.find(t => t.id === ses.tankId);
      const r = state.requests.find(x => x.id === reqId), l = r?.lines[lineIdx];
      if (!tank || !r || !l) return;
      if (!lineEligible(r, l, lineIdx, tank)) return showToast('Unit ini tidak termasuk daftar pengisian tangki Anda', 'error');
      const rem = remainOf(l);
      document.getElementById('execReqId').value = reqId;
      document.getElementById('execLineIdx').value = lineIdx;
      document.getElementById('execInfo').textContent = `${r.id} • ${l.unitCode} (${l.mode}) • Sisa Hard-Cap: ${rem} L`;
      document.getElementById('execTankId').innerHTML = `<option value="${esc(tank.id)}">${esc(tank.id)} (${Number(tank.stock) || 0} L)</option>`;
      document.getElementById('execTankId').disabled = true;
      { const ms = tankMats(tank), pref = ms.find(m => matStock(tank, m) > 0) || ms[0]; document.getElementById('execMat').innerHTML = ms.map(m => `<option value="${esc(m)}" ${m === pref ? 'selected' : ''}>${esc(m)} (${matStock(tank, m).toLocaleString('id-ID')} L)</option>`).join(''); }
      document.getElementById('execLiters').max = rem;
      document.getElementById('execLiters').value = rem;
      document.getElementById('execHmKm').value = '';
      initMeter(l.unitCode);
      document.getElementById('execWarning').classList.add('hidden');
      document.getElementById('execModal').classList.remove('hidden');
    }
    function closeExecModal() { document.getElementById('execModal').classList.add('hidden'); }

    document.getElementById('execForm').addEventListener('submit', e => {
      e.preventDefault();
      const w = document.getElementById('execWarning');
      const fail = m => { w.textContent = m; w.classList.remove('hidden'); };
      const ses = currentSession();
      if (!isFuelman() || !ses) return fail('Sesi fuelman tidak aktif. Scan tangki dan selesaikan pre-ops dulu.');
      const tank = state.tanks.find(t => t.id === ses.tankId);
      const idx = parseInt(document.getElementById('execLineIdx').value, 10);
      const r = state.requests.find(x => x.id === document.getElementById('execReqId').value), l = r?.lines[idx];
      if (!tank || !r || !l || !lineEligible(r, l, idx, tank)) return fail('Unit tidak termasuk daftar pengisian tangki Anda.');
      const liters = parseFloat(document.getElementById('execLiters').value), meter = readMeter();
      const rem = remainOf(l);
      if (!(liters > 0)) return fail('Liter tidak valid.');
      if (meter.error) return fail(meter.error);
      if (meter.jump && !confirm(`Selisih ${meter.type} sangat besar (${meter.jump}). Angka sudah benar?`)) return;
      if (liters > rem + 0.001) return fail(`Diblokir: melebihi batas approved (${rem} L).`);
      const mat = document.getElementById('execMat').value || tankMats(tank)[0];
      if (liters > matStock(tank, mat) + 0.001) return fail(`Diblokir: stok ${mat} di tangki ${tank.id} hanya ${matStock(tank, mat)} L.`);
      const tx = { ts: Date.now(), tx_ref: `${r.id}-${l.unitCode}-${Date.now().toString().slice(-4)}`, date: getTodayISO(), reqDate: r.date, reqId: r.id, tankId: tank.id, material: mat, shift: ses.shift, type: 'ISSUE', unit: l.unitCode, zone: l.location, blockLc: l.blockLc, hmKm: meter.value, ...(meter.reset ? { meterReset: true, note: `Meter diganti/koreksi, sebelumnya ${meter.prev}` } : {}), litersIn: 0, litersOut: liters, yonyouDoc: l.yonyouDoc || r.yonyouDoc, sessionId: ses.id, fuelman: ses.fuelmanName };
      const item = { reqId: r.id, idx, mat, liters, tx };
      if (offline() && !outboxSet([...outbox(), item])) return fail('Penyimpanan HP penuh. Catat di kertas.');
      applyFill(item);
      saveState(); closeExecModal(); renderAll(); showToast(`Pengisian ${liters} L ke ${l.unitCode} tercatat`, 'success');
    });

    // Topup (Transaksi IN)
    document.getElementById('topupForm').addEventListener('submit', e => {
      e.preventDefault();
      const ses = currentSession();
      if (!isFuelman() || !ses) return showToast('Topup hanya untuk Fuelman / Driver FT setelah pre-ops selesai', 'error');
      const tank = state.tanks.find(t => t.id === ses.tankId); if (!tank) return;
      const liters = parseFloat(document.getElementById('topupLiters').value);
      if (!(liters > 0)) return showToast('Volume tidak valid', 'warn');
      if (tank.capacity > 0 && (Number(tank.stock) || 0) + liters > tank.capacity + 0.001) return showToast(`Melebihi kapasitas tangki (${tank.capacity} L)`, 'error');
      const mat = document.getElementById('topupMat').value || tankMats(tank)[0];
      adjustMat(tank, mat, liters);
      tank.lastSeal = document.getElementById('topupSeal').value.trim().toUpperCase();
      state.transactions.unshift({ ts: Date.now(), tx_ref: `TOPUP-${Date.now().toString().slice(-6)}`, date: getTodayISO(), tankId: tank.id, material: mat, shift: ses.shift, type: 'TOPUP', unit: document.getElementById('topupSource').value.trim(), zone: tank.zone, blockLc: '-', hmKm: 0, litersIn: liters, litersOut: 0, yonyouDoc: document.getElementById('topupDoc').value.trim().toUpperCase(), sessionId: ses.id, fuelman: ses.fuelmanName });
      saveState(); renderAll(); showToast(`Topup +${liters} L tercatat`, 'success'); e.target.reset();
    });

    // Tutup shift (post-ops)
    function openCloseShift() {
      const ses = currentSession(); if (!isFuelman() || !ses) return;
      const tank = state.tanks.find(t => t.id === ses.tankId); if (!tank) return;
      document.getElementById('closeShiftForm').reset();
      document.getElementById('csSeal').value = tank.lastSeal || '';
      document.getElementById('csOutlets').innerHTML = tank.meters.map(m => `<div class="grid grid-cols-[1fr_auto] gap-2 items-center"><div><div class="text-slate-200">${esc(m.label)}</div><div class="text-slate-500">Awal shift: ${esc((ses.outlet[m.id] || {}).start ?? m.start)}</div></div><input type="number" step="0.1" data-mid="${esc(m.id)}" required class="w-36 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5" /></div>`).join('');
      document.getElementById('csInfo').textContent = `Shift ${ses.shift}, ${state.transactions.filter(t => t.sessionId === ses.id && t.litersOut > 0).length} pengisian tercatat.`;
      document.getElementById('closeShiftModal').classList.remove('hidden');
    }
    function closeCloseShift() { document.getElementById('closeShiftModal').classList.add('hidden'); }
    document.getElementById('closeShiftForm').addEventListener('submit', e => {
      e.preventDefault();
      const ses = currentSession(); if (!isFuelman() || !ses) return;
      const tank = state.tanks.find(t => t.id === ses.tankId); if (!tank) return;
      const sound = numIn(document.getElementById('csSound')), inlet = numIn(document.getElementById('csInlet'));
      const seal = document.getElementById('csSeal').value.trim().toUpperCase(), note = document.getElementById('csNote').value.trim();
      const ends = {}; let dispensed = 0, bad = false;
      document.querySelectorAll('#csOutlets [data-mid]').forEach(el => {
        const v = numIn(el), st = Number((ses.outlet[el.dataset.mid] || {}).start); if (v === null || v < st) { bad = true; return; }
        ends[el.dataset.mid] = v; dispensed += v - st;
      });
      if (sound === null || inlet === null || !seal || bad) return showToast('Lengkapi data. Totalisator akhir tidak boleh lebih kecil dari awal.', 'warn');
      if (inlet < Number(ses.inlet.start)) return showToast('Totalisator inlet akhir lebih kecil dari awal', 'warn');
      const recorded = state.transactions.filter(t => t.sessionId === ses.id).reduce((a, t) => a + (Number(t.litersOut) || 0), 0);
      const variance = Number((dispensed - recorded).toFixed(2));
      if (Math.abs(variance) > 1 && !note) return showToast(`Totalisator ${dispensed} L ≠ pengisian tercatat ${recorded} L (selisih ${variance} L). Isi catatan.`, 'warn');
      Object.entries(ends).forEach(([id, v]) => { ses.outlet[id].end = v; const m = tank.meters.find(x => x.id === id); if (m) m.end = v; });
      ses.sounding.end = sound; ses.seal.end = seal; ses.inlet.end = inlet; ses.closeNote = note; ses.variance = variance; ses.dispensed = Number(dispensed.toFixed(2)); ses.recorded = recorded;
      ses.status = 'CLOSED'; ses.closedAt = new Date().toISOString();
      tank.inletLast = inlet; tank.lastSeal = seal;
      state.timesheets.unshift({ id: 'TS-' + Date.now().toString(36).toUpperCase(), date: ses.date, shift: ses.shift, tankId: ses.tankId, fuelman: ses.fuelmanName, soundStart: ses.sounding.start, soundEnd: sound, sealStart: ses.seal.start, sealEnd: seal, sessionId: ses.id, dispensed: ses.dispensed, recorded });
      saveState(); closeCloseShift(); renderAll(); showToast('Shift ditutup. Scan tangki lagi untuk shift berikutnya.', 'success');
    });

    // Pantauan untuk non-fuelman (ADMIN, WAREHOUSE, dll): hanya lihat
    function renderMonitor() {
      const row = (t, out) => `<div class="p-2 rounded-lg bg-slate-900 border border-slate-800 flex flex-wrap justify-between gap-2"><span><b class="font-mono text-sky-300">${esc(t.tankId)}</b> · ${esc(t.date)} · ${esc(t.unit)}${t.fuelman ? ' · ' + esc(t.fuelman) : ''}</span><b class="font-mono ${out ? 'text-amber-300' : 'text-emerald-400'}">${out ? '-' + esc(t.litersOut) : '+' + esc(t.litersIn)} L</b></div>`;
      document.getElementById('monSesList').innerHTML = state.sessions.slice(0, 40).map(x => `<div class="p-2 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5"><div class="flex flex-wrap justify-between gap-2"><span><b class="font-mono text-sky-300">${esc(x.tankId)}</b> · ${esc(x.fuelmanName)} · ${esc(x.date)} ${esc(x.shift)}${x.scanVia === 'KODE' ? ' · <span class="text-amber-300">kode cadangan</span>' : ''}</span><span class="${x.status === 'OPEN' ? 'text-emerald-300' : 'text-slate-400'}">${x.status === 'OPEN' ? 'BERJALAN' : 'SELESAI'}</span></div><div class="text-slate-400">Sounding ${esc(x.sounding.start)}${x.sounding.end != null ? ' → ' + esc(x.sounding.end) : ''} · Segel ${esc(x.seal.start)}${x.seal.end ? ' → ' + esc(x.seal.end) : ''} · Inlet ${esc(x.inlet.start)}${x.inlet.end != null ? ' → ' + esc(x.inlet.end) : ''}${x.variance != null ? ` · Selisih totalisator ${esc(x.variance)} L` : ''}</div>${(x.issues || []).length ? `<div class="text-amber-300">Temuan: ${esc(x.issues.join('; '))}${x.note ? ' · ' + esc(x.note) : ''}</div>` : ''}</div>`).join('') || '<div class="text-slate-500">Belum ada sesi fuelman.</div>';
    }

// Master DB
    function populateRoleSelect() { document.getElementById('accRole').innerHTML = ROLES.map(r => `<option value="${r}">${esc(ROLE_LABEL[r])}</option>`).join(''); }
    let accRoleFilter = 'ALL';
    function setAccRoleFilter(k) { accRoleFilter = k; renderMaster(); }
    function resetAccountForm() {
      document.getElementById('addAccountForm').reset(); document.getElementById('accEditId').value = '';
      document.getElementById('accEmail').readOnly = false; document.getElementById('accRole').disabled = false;
      document.getElementById('accSubmitBtn').textContent = 'Simpan akun'; setFormModal('addAccountForm', false);
    }
    function openAccountForm() {
      if (!requireRole(['ADMIN'], 'Kelola Akun')) return;
      resetAccountForm(); if (accRoleFilter !== 'ALL') document.getElementById('accRole').value = accRoleFilter; document.getElementById('accFormTitle').textContent = 'Tambah Akun'; setFormModal('addAccountForm', true); document.getElementById('accName').focus();
    }
    async function resetPass(email) {
      if (!CLOUD || !sb || !isAdminAcc()) return showToast('Hanya Admin', 'error');
      if (!confirm(`Reset password ${email} ke ${DEFAULT_PASS}?`)) return;
      const { error } = await sb.rpc('fms_reset_password', { p_email: email });
      if (error) return showToast('Reset gagal: ' + error.message, 'error');
      showToast(`Password ${email} sekarang ${DEFAULT_PASS}`, 'success');
    }
    function editAccount(id) {
      if (!requireRole(['ADMIN'], 'Kelola Akun')) return;
      const a = state.accounts.find(x => x.id === id); if (!a) return;
      const g = (k, v) => { document.getElementById(k).value = v ?? ''; };
      g('accEditId', a.id); g('accName', a.name); g('accEmail', a.email); g('accRole', a.role); g('accDivision', a.division); g('accManager', a.manager); g('accJobdesc', a.jobdesc); g('accPhone', a.phone || '');
      document.getElementById('accEmail').readOnly = CLOUD && !!a.email;
      document.getElementById('accRole').disabled = (getActiveAccount() || {}).id === a.id;
      document.getElementById('accSubmitBtn').textContent = 'Simpan perubahan'; document.getElementById('accFormTitle').textContent = 'Edit Akun'; setFormModal('addAccountForm', true);
    }
    function deleteAccount(id) {
      if (!requireRole(['ADMIN'], 'Kelola Akun')) return;
      const a = state.accounts.find(x => x.id === id); if (!a) return;
      if ((getActiveAccount() || {}).id === id) return showToast('Akun yang sedang dipakai tidak bisa dihapus', 'warn');
      if (a.role === 'ADMIN' && state.accounts.filter(x => x.role === 'ADMIN').length < 2) return showToast('Minimal harus ada satu ADMIN', 'warn');
      if (!confirm(`Hapus akun ${a.name}?`)) return;
      state.accounts = state.accounts.filter(x => x.id !== id);
      saveState(); renderAll(); showToast('Akun dihapus', 'info');
    }
    document.getElementById('addAccountForm').addEventListener('submit', e => {
      e.preventDefault();
      if (!requireRole(['ADMIN'], 'Kelola Akun')) return;
      const g = id => document.getElementById(id).value.trim();
      const editId = g('accEditId'), email = g('accEmail').toLowerCase();
      if (CLOUD && !email) return showToast('Email wajib diisi agar akun bisa login', 'warn');
      if (email && state.accounts.some(a => (a.email || '').toLowerCase() === email && a.id !== editId)) return showToast('Email sudah terdaftar', 'warn');
      const data = { name: g('accName'), email, username: email ? email.split('@')[0] : g('accName').toLowerCase().replace(/\s+/g, '.'), role: document.getElementById('accRole').value, division: g('accDivision'), manager: g('accManager'), jobdesc: g('accJobdesc'), phone: g('accPhone') };
      if (editId) {
        const a = state.accounts.find(x => x.id === editId); if (!a) return;
        if (document.getElementById('accRole').disabled) data.role = a.role;
        if (a.role === 'ADMIN' && data.role !== 'ADMIN' && state.accounts.filter(x => x.role === 'ADMIN').length < 2) return showToast('Minimal harus ada satu ADMIN', 'warn');
        Object.assign(a, data);
      } else {
        state.accounts.push({ id: CLOUD ? safeDocId(email) : 'ACC-' + Date.now().toString().slice(-5), ...data });
      }
      saveState(); resetAccountForm(); renderAll(); showToast(editId ? 'Akun diperbarui' : 'Akun baru ditambahkan', 'success');
    });
    function toggleRoleModule(role, mod, on) {
      if (!requireRole(['ADMIN'], 'Atur Role & Modul')) return;
      if (mod === 'master' && role !== 'ADMIN') return;
      const cur = new Set(state.roleModules[role] || []);
      on ? cur.add(mod) : cur.delete(mod);
      state.roleModules[role] = MODULES.map(m => m.key).filter(k => cur.has(k));
      saveState(); renderAll(); showToast(`${role}: modul diperbarui`, 'info');
    }
    function renderRolesMatrix() {
      document.getElementById('rolesMatrix').innerHTML = `<table class="w-full tbl text-left"><thead><tr><th>Modul</th>${ROLES.map(r => `<th class="text-center">${esc(ROLE_LABEL[r] || r)}</th>`).join('')}</tr></thead><tbody>${MODULES.map(m => `<tr><td class="font-semibold text-white">${esc(m.label)}</td>${ROLES.map(r => {
        const on = r === 'ADMIN' || (m.key !== 'master' && (state.roleModules[r] || DEFAULT_ROLE_MODULES[r] || []).includes(m.key));
        return `<td class="text-center"><input type="checkbox" ${on ? 'checked' : ''} ${r === 'ADMIN' || m.key === 'master' ? 'disabled' : ''} data-role="${r}" data-mod="${m.key}" onchange="toggleRoleModule(this.dataset.role,this.dataset.mod,this.checked)" class="rounded border-slate-600" /></td>`;
      }).join('')}</tr>`).join('')}</tbody></table>`;
    }
    function renderTankMatGrid(t) {
      const el = document.getElementById('tankMatGrid'); if (!el) return;
      const sel = t ? tankMats(t) : ['B50'];
      el.innerHTML = '<div class="text-slate-400">Material yang disimpan di tangki ini dan stok per material (L). Stok material lama dikunci, stok berubah lewat transaksi.</div><div class="grid grid-cols-2 sm:grid-cols-5 gap-1.5">' + MATERIALS.map(m => { const on = sel.includes(m), has = !!t && on; return `<label class="p-1.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 block"><span class="flex items-center gap-1"><input type="checkbox" data-mat="${m}" ${on ? 'checked' : ''} class="rounded border-slate-600" onchange="this.closest('label').querySelector('[data-matstock]').disabled = !this.checked || ${has}" /> <b>${m}</b></span><input type="number" min="0" step="0.1" data-matstock="${m}" value="${has ? matStock(t, m) : ''}" ${(!on || has) ? 'disabled' : ''} placeholder="Stok (L)" class="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-1" /></label>`; }).join('') + '</div>';
    }
    function resetTankForm() {
      document.getElementById('tankForm').reset(); document.getElementById('tankEditId').value = '';
      document.getElementById('tankId').readOnly = false; document.getElementById('tankStock').disabled = false;
      document.getElementById('tankSubmitBtn').textContent = 'Simpan tangki'; renderTankMatGrid(null); setFormModal('tankForm', false);
    }
    function openTankForm() {
      if (!requireRole(['ADMIN'], 'Kelola Tangki & FT')) return;
      resetTankForm(); document.getElementById('tankFormTitle').textContent = 'Tambah Tangki / FT'; document.getElementById('tankCodeRow').classList.add('hidden'); setFormModal('tankForm', true); document.getElementById('tankId').focus();
    }
    function editTank(id) {
      if (!requireRole(['ADMIN'], 'Kelola Tangki & FT')) return;
      const t = state.tanks.find(x => x.id === id); if (!t) return;
      const g = (k, v) => { document.getElementById(k).value = v ?? ''; };
      g('tankEditId', t.id); g('tankId', t.id); g('tankName', t.name); g('tankCat', t.category); g('tankZone', t.zone); g('tankAreas', (t.areas || []).join(',')); g('tankCap', t.capacity); g('tankStock', t.stock); g('tankPlate', t.plate); g('tankDriver', t.driver); g('tankDriverPhone', t.driverPhone);
      [...document.getElementById('tankFuelmen').options].forEach(o => { o.selected = (t.fuelmanIds || []).includes(o.value); });
      document.getElementById('tankId').readOnly = true; document.getElementById('tankStock').disabled = true; renderTankMatGrid(t);
      document.getElementById('tankSubmitBtn').textContent = 'Simpan perubahan'; document.getElementById('tankFormTitle').textContent = 'Edit Tangki / FT'; document.getElementById('tankCodeRow').classList.remove('hidden'); document.getElementById('tankCodeVal').textContent = t.scanCode ? fmtCode(t.scanCode) : '(dibuat saat cetak)'; setFormModal('tankForm', true);
    }
    function deleteTank(id) {
      if (!requireRole(['ADMIN'], 'Kelola Tangki & FT')) return;
      if (!confirm(`Hapus ${id}? Rute yang memakai FT ini ikut terhapus.`)) return;
      state.tanks = state.tanks.filter(t => t.id !== id);
      state.schedules = state.schedules.filter(x => x.ftId !== id);
      saveState(); renderAll(); showToast('Tangki / FT dihapus', 'info');
    }
    document.getElementById('tankForm').addEventListener('submit', e => {
      e.preventDefault();
      if (!requireRole(['ADMIN'], 'Kelola Tangki & FT')) return;
      const g = id => document.getElementById(id).value.trim();
      const editId = g('tankEditId'), id = g('tankId').toUpperCase();
      if (!id || !g('tankName')) return showToast('ID dan nama wajib diisi', 'warn');
      if (state.tanks.some(t => t.id === id && t.id !== editId)) return showToast('ID sudah dipakai', 'warn');
      const cat = document.getElementById('tankCat').value, zone = g('tankZone').toUpperCase();
      let areas = g('tankAreas').split(',').map(x => x.trim().toUpperCase()).filter(Boolean);
      if (!areas.length && cat === 'mobile_ft' && zone) areas = [zone];
      const fuelmanIds = [...document.getElementById('tankFuelmen').selectedOptions].map(o => o.value);
      const data = { id, fuelmanIds, name: g('tankName'), category: cat, zone, areas, capacity: Number(g('tankCap')) || 0, plate: g('tankPlate'), driver: g('tankDriver'), driverPhone: g('tankDriverPhone') };
      const matsSel = [...document.querySelectorAll('#tankMatGrid [data-mat]')].filter(c => c.checked).map(c => c.dataset.mat), materials = matsSel.length ? matsSel : ['B50'];
      const newStock = {}; document.querySelectorAll('#tankMatGrid [data-matstock]').forEach(i => { if (!i.disabled && i.value !== '') newStock[i.dataset.matstock] = Number(i.value) || 0; });
      if (editId) {
        const tk = state.tanks.find(t => t.id === editId); Object.assign(tk, data, { materials }); tk.stockByMat = tk.stockByMat || {};
        Object.entries(newStock).forEach(([m, v]) => { tk.stockByMat[m] = v; }); recalcTankStock(tk);
      } else {
        const sb = {}; materials.forEach(m => { sb[m] = newStock[m] || 0; });
        const tk = { ...data, materials, stockByMat: sb, stock: 0, lastSeal: '', meters: [] }; recalcTankStock(tk); state.tanks.push(tk);
      }
      ensureTankCodes(); saveState(); resetTankForm(); renderAll(); showToast('Tangki / FT tersimpan', 'success');
    });
    function resetUnitFormFields() {
      document.getElementById('addUnitForm').reset(); document.getElementById('unitEditCode').value = ''; document.getElementById('unitCode').readOnly = false;
    }
    function openUnitForm() {
      if (!requireRole(['ADMIN'], 'Kelola Unit')) return;
      resetUnitFormFields(); document.getElementById('unitFormTitle').textContent = 'Tambah Unit'; document.getElementById('unitSubmitBtn').textContent = 'Simpan unit';
      setFormModal('addUnitForm', true); document.getElementById('unitCode').focus();
    }
    function editUnit(code) {
      if (!requireRole(['ADMIN'], 'Kelola Unit')) return;
      const u = state.units.find(x => x.code === code); if (!u) return;
      resetUnitFormFields();
      const g = (k, v) => { document.getElementById(k).value = v ?? ''; };
      g('unitEditCode', u.code); g('unitCode', u.code); g('unitName', u.name); g('unitCategory', u.category); g('unitBrand', u.brand); g('unitVra', u.vraYonyou);
      document.getElementById('unitCode').readOnly = true;
      document.getElementById('unitFormTitle').textContent = 'Edit Unit'; document.getElementById('unitSubmitBtn').textContent = 'Simpan perubahan';
      setFormModal('addUnitForm', true); document.getElementById('unitName').focus();
    }
    function closeUnitForm() { resetUnitFormFields(); setFormModal('addUnitForm', false); }
    function deleteUnit(code) {
      if (!requireRole(['ADMIN'], 'Kelola Unit')) return;
      if (!confirm(`Hapus unit ${code}? Riwayat request lama tetap menyimpan kode unitnya.`)) return;
      state.units = state.units.filter(u => u.code !== code);
      saveState(); renderAll(); showToast(`Unit ${code} dihapus`, 'info');
    }
    document.getElementById('addUnitForm').addEventListener('submit', e => {
      e.preventDefault();
      if (!requireRole(['ADMIN'], 'Kelola Unit')) return;
      const editCode = document.getElementById('unitEditCode').value;
      const ucode = document.getElementById('unitCode').value.trim().toUpperCase();
      if (!ucode) return;
      if (!editCode && state.units.some(u => u.code === ucode)) return showToast('Kode unit sudah ada', 'warn');
      const data = {
        name: document.getElementById('unitName').value.trim(),
        category: document.getElementById('unitCategory').value.trim(),
        brand: document.getElementById('unitBrand').value.trim(),
        vraYonyou: document.getElementById('unitVra').value.trim()
      };
      if (editCode) { const u = state.units.find(x => x.code === editCode); if (!u) return; Object.assign(u, data); }
      else state.units.push({ code: ucode, ...data });
      saveState(); renderAll(); showToast(editCode ? 'Unit diperbarui' : 'Unit baru ditambahkan', 'success'); closeUnitForm();
    });
    async function handleImportUnitsFile(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!requireRole(['ADMIN'], 'Import Unit')) { event.target.value = ''; return; }
      try {
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        const byCode = new Map(state.units.map(u => [String(u.code).toUpperCase(), u]));
        let added = 0, updated = 0, skipped = 0;

        // Helper untuk mencari nilai berdasarkan daftar alias exact lalu fallback contains
        const pickVal = (normObj, aliases) => {
          for (const a of aliases) {
            if (normObj[a] !== undefined && String(normObj[a]).trim() !== '') return String(normObj[a]).trim();
          }
          const keys = Object.keys(normObj);
          for (const a of aliases) {
            const hit = keys.find(k => k.includes(a) && String(normObj[k]).trim() !== '');
            if (hit) return String(normObj[hit]).trim();
          }
          return '';
        };

        rows.forEach(r => {
          const norm = {};
          Object.keys(r).forEach(k => { norm[k.toLowerCase().replace(/[^a-z0-9]/g, '')] = r[k]; });
          const code = pickVal(norm, ['kodeunit', 'nounit', 'nomorunit', 'assetcode', 'kodeasset', 'assetno', 'noasset', 'code', 'kode', 'unit']).toUpperCase();
          if (!code) { skipped++; return; }

          const name = pickVal(norm, ['namaunit', 'tipeunit', 'assetname', 'namaasset', 'description', 'deskripsi', 'model', 'name', 'nama', 'tipe']) || code;
          const category = pickVal(norm, ['jenisalatberat', 'jenisalat', 'jenisunit', 'kategoriunit', 'assetcategory', 'category', 'kategori', 'jenis', 'type']);
          const brand = pickVal(norm, ['brand', 'merk', 'merek', 'manufaktur', 'manufacturer', 'make', 'pabrikan']);
          const vraYonyou = pickVal(norm, ['vrayonyou', 'nomorvra', 'novra', 'yonyouvra', 'vra']);

          if (byCode.has(code)) {
            const existing = byCode.get(code);
            existing.name = name || existing.name;
            if (category) existing.category = category;
            if (brand) existing.brand = brand;
            if (vraYonyou) existing.vraYonyou = vraYonyou;
            updated++;
          } else {
            const item = { code, name, category, brand, vraYonyou };
            state.units.push(item);
            byCode.set(code, item);
            added++;
          }
        });

        saveState();
        renderMaster();
        const s = document.getElementById('importUnitsSummary');
        if (s) {
          s.textContent = `Import ${file.name}: ${added} unit baru, ${updated} diperbarui, ${skipped} baris kosong dilewati.`;
          s.classList.remove('hidden');
        }
        showToast(`Import asset selesai: +${added} unit baru, ${updated} diperbarui`, 'success');
      } catch (err) {
        showToast(`Gagal membaca file asset: ${err.message}`, 'error');
      } finally {
        event.target.value = '';
      }
    }
    // ===== Barcode Code 128 (set B) dan kode cadangan 6 angka untuk label tangki =====
    const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
    function code128Widths(text) {
      const vals = [...String(text)].map(ch => { const c = ch.charCodeAt(0); if (c < 32 || c > 126) throw new Error('Karakter tidak didukung barcode'); return c - 32; });
      let sum = 104; vals.forEach((v, i) => { sum += v * (i + 1); });
      return [104, ...vals, sum % 103, 106].map(v => C128[v]).join('');
    }
    function barcodeSvg(text, mw = 2, h = 60) {
      let x = 10 * mw, bar = true, bars = '';
      for (const d of code128Widths(text)) { const n = Number(d) * mw; if (bar) bars += `<rect x="${x}" y="0" width="${n}" height="${h}"/>`; x += n; bar = !bar; }
      const w = x + 10 * mw;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><rect width="${w}" height="${h}" fill="#fff"/><g fill="#000">${bars}</g></svg>`;
    }
    function newScanCode() {
      const used = new Set(state.tanks.map(t => t.scanCode)); let c;
      do { const a = new Uint32Array(1); crypto.getRandomValues(a); c = String(100000 + (a[0] % 900000)); } while (used.has(c) || state.tanks.some(t => t.id === c));
      return c;
    }
    function ensureTankCodes() { let n = 0; state.tanks.forEach(t => { if (!t.scanCode) { t.scanCode = newScanCode(); n++; } }); if (n) saveState(); return n; }
    const fmtCode = c => String(c).replace(/(\d{3})(\d{3})/, '$1 $2');
    function regenTankCode() {
      if (!requireRole(['ADMIN'], 'Kelola Tangki & FT')) return;
      const id = document.getElementById('tankEditId').value, t = state.tanks.find(x => x.id === id); if (!t) return;
      if (!confirm(`Buat ulang kode cadangan ${t.id}? Kode pada label yang sudah tercetak tidak berlaku lagi.`)) return;
      t.scanCode = newScanCode(); saveState(); document.getElementById('tankCodeVal').textContent = fmtCode(t.scanCode); showToast('Kode cadangan baru dibuat. Cetak ulang label tangki ini.', 'success');
    }
function tankGroups() {
      const out = [];
      [['primer', 'Station / Primer'], ['sekunder', 'Sekunder'], ['mobile_ft', 'Mobile (Fuel Truck)']].forEach(([cat, label]) => {
        const items = state.tanks.filter(t => t.category === cat).sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id), 'id', { numeric: true, sensitivity: 'base' }));
        if (items.length) { out.push({ hdr: `${label} (${items.length})` }); out.push(...items); }
      });
      return out;
    }
function renderMaster() {
      const adm = isAdminAcc(), canTank = adm;
      { const ue = document.getElementById('appBaseUrl'); if (ue && document.activeElement !== ue) ue.value = getAppBaseUrl(); }
      document.getElementById('masterAccountsCount').textContent = state.accounts.length;
      document.getElementById('accRoleTabs').innerHTML = [['ALL', 'Semua', state.accounts.length], ...ROLES.map(r => [r, ROLE_LABEL[r], state.accounts.filter(a => a.role === r).length])].map(([k, l, n]) => `<button type="button" data-role="${k}" onclick="setAccRoleFilter(this.dataset.role)" class="px-2.5 py-1 rounded-full border ${accRoleFilter === k ? 'bg-sky-600 border-sky-500 text-white font-semibold' : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'}">${esc(l)} <span class="${accRoleFilter === k ? 'text-sky-100' : 'text-slate-500'}">${n}</span></button>`).join('');
      const accRow = a => `<tr><td><div class="font-semibold text-white">${esc(a.name)}</div><div class="text-[10px] text-slate-400">${esc(a.email || a.username || '')}</div></td><td>${esc(ROLE_LABEL[a.role] || a.role)}</td><td class="text-sky-300">${esc(a.division)}</td><td class="text-amber-300">${esc(a.manager)}</td><td class="text-slate-300">${esc(a.jobdesc || '-')}</td><td class="whitespace-nowrap">${isAdminAcc() ? `<button data-email="${esc(a.email)}" onclick="resetPass(this.dataset.email)" class="px-2 py-1 mr-1 rounded bg-amber-700 text-white">Reset password</button>` : ''}${adm ? `<button data-id="${esc(a.id)}" onclick="editAccount(this.dataset.id)" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px]">Edit</button> <button data-id="${esc(a.id)}" onclick="deleteAccount(this.dataset.id)" class="px-2 py-0.5 rounded bg-rose-900 hover:bg-rose-800 text-[10px]">Hapus</button>` : ''}</td></tr>`;
      document.getElementById('masterAccountsBody').innerHTML = (accRoleFilter === 'ALL'
        ? ROLES.map(r => { const l = state.accounts.filter(a => a.role === r); return l.length ? `<tr><td colspan="6" class="bg-slate-900 text-sky-300 font-bold text-[11px] py-1.5">${esc(ROLE_LABEL[r])} (${l.length})</td></tr>` + l.map(accRow).join('') : ''; }).join('')
        : state.accounts.filter(a => a.role === accRoleFilter).map(accRow).join('')) || `<tr><td colspan="6" class="py-4 text-center text-slate-500">Belum ada akun ${esc(ROLE_LABEL[accRoleFilter] || '')}. Klik "+ Tambah Akun".</td></tr>`;
      populateRoleSelectOnce();
      { const fsel = document.getElementById('tankFuelmen'), keep = new Set([...fsel.selectedOptions].map(o => o.value)); fsel.innerHTML = state.accounts.filter(a => OPERATOR_ROLES.includes(a.role)).map(a => `<option value="${esc(a.id)}" ${keep.has(a.id) ? 'selected' : ''}>${esc(a.name)} (${esc(ROLE_LABEL[a.role])})</option>`).join(''); }
      renderRolesMatrix();
      const tc = document.getElementById('masterTanksCount'); if (tc) tc.textContent = state.tanks.length;
      const countEl = document.getElementById('masterUnitsCount');
      if (countEl) countEl.textContent = state.units.length;
      document.getElementById('masterUnitsBody').innerHTML = state.units.map(u => `<tr><td class="font-mono text-sky-300">${esc(u.code)}</td><td>${esc(u.name)}</td><td>${esc(u.category || '-')}</td><td>${esc(u.brand || '-')}</td><td class="font-mono text-slate-300">${esc(u.vraYonyou || '-')}</td><td class="whitespace-nowrap">${adm ? `<button data-id="${esc(u.code)}" onclick="editUnit(this.dataset.id)" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px]">Edit</button> <button data-id="${esc(u.code)}" onclick="deleteUnit(this.dataset.id)" class="px-2 py-0.5 rounded bg-rose-900 hover:bg-rose-800 text-[10px]">Hapus</button>` : ''}</td></tr>`).join('');
      document.getElementById('masterTanksBody').innerHTML = tankGroups().map(t => t.hdr ? `<tr><td colspan="8" class="bg-slate-900 text-sky-300 font-bold text-[11px] py-1.5">${esc(t.hdr)}</td></tr>` : `<tr><td><div class="font-mono text-white">${esc(t.id)}</div><div class="text-[10px] text-slate-400">${esc(t.name || '')}</div><div class="text-[10px] text-amber-300">${esc(tankMats(t).map(m => m + " " + Number(matStock(t, m)).toLocaleString("id-ID")).join(" · "))}</div><div class="text-[10px] text-slate-500">Petugas: ${esc((t.fuelmanIds || []).map(id => (state.accounts.find(a => a.id === id) || {}).name || id).join(', ') || '-')}</div></td><td>${esc(t.category)}</td><td>${esc((t.areas || []).join(', ') || t.zone || '-')}</td><td class="text-right font-mono">${Number(t.capacity || 0).toLocaleString('id-ID')}</td><td class="text-right font-mono text-emerald-400">${Number(t.stock || 0).toLocaleString('id-ID')}L</td><td>${esc(t.driver || '-')}<div class="text-[10px] text-slate-400">${esc(t.driverPhone || '')}</div></td><td class="font-mono text-slate-300">${esc(t.lastSeal || '-')}</td><td class="whitespace-nowrap">${canTank ? `<button data-id="${esc(t.id)}" onclick="printTankLabels([this.dataset.id])" title="Cetak label barcode" class="px-2 py-0.5 rounded bg-amber-700 hover:bg-amber-600 text-[10px]">QR</button> <button data-id="${esc(t.id)}" onclick="editTank(this.dataset.id)" class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px]">Edit</button> <button data-id="${esc(t.id)}" onclick="deleteTank(this.dataset.id)" class="px-2 py-0.5 rounded bg-rose-900 hover:bg-rose-800 text-[10px]">Hapus</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="8" class="py-4 text-center text-slate-500">Belum ada tangki / FT. Tambahkan lewat form di atas.</td></tr>';
    }
    let roleSelectReady = false;
    function populateRoleSelectOnce() { if (!roleSelectReady) { populateRoleSelect(); roleSelectReady = true; } }

    function renderDashboard() {
      const totalStock = state.tanks.reduce((s, t) => s + t.stock, 0);
      const totalOut = state.transactions.reduce((s, t) => s + (t.litersOut || 0), 0);
      const drafts = state.requests.filter(r => r.status === 'DRAFT').length;
      const pending = state.requests.filter(r => r.status === 'PENDING_APPROVAL').length;
      document.getElementById('kpiGrid').innerHTML = `
        <div class="glass-card rounded-2xl p-4"><div class="text-xs text-slate-400">Total Stok</div><div id="kpiStok" class="text-xl font-extrabold text-emerald-400">${Math.round(totalStock).toLocaleString('id-ID')} L</div></div>
        <div class="glass-card rounded-2xl p-4"><div class="text-xs text-slate-400">Total Keluar</div><div class="text-xl font-extrabold text-sky-300">${Math.round(totalOut).toLocaleString('id-ID')} L</div></div>
        <div class="glass-card rounded-2xl p-4"><div class="text-xs text-slate-400">Draft</div><div class="text-xl font-extrabold text-slate-200">${drafts}</div></div>
        <div class="glass-card rounded-2xl p-4"><div class="text-xs text-slate-400">Pending Approval</div><div class="text-xl font-extrabold text-amber-300">${pending}</div></div>
        <div class="glass-card rounded-2xl p-4 col-span-2 lg:col-span-1"><div class="text-xs text-slate-400">Master Unit</div><div class="text-xl font-extrabold text-indigo-300">${state.units.length}</div></div>
      `;

      dashLoad();

      const zones = ['F1','F2','F3','F4','F5','Fuel Station'];
      const ctxZ = document.getElementById('chartZone').getContext('2d');
      if (chartZoneInstance) chartZoneInstance.destroy();
      chartZoneInstance = new Chart(ctxZ, { type: 'doughnut', data: { labels: zones, datasets: [{ data: zones.map(z => state.transactions.filter(t => t.zone === z).reduce((a, b) => a + (b.litersOut || 0), 0)), backgroundColor: ['#0ea5e9','#10b981','#f59e0b','#8b5cf6','#ec4899','#64748b'] }] }, options: { responsive: true, maintainAspectRatio: false } });
    }

    function openExportMenu() { document.getElementById('exportModal').classList.remove('hidden'); }
    function exportJSON() { downloadBlob(JSON.stringify(state, null, 2), 'fms_terpadu_backup.json', 'application/json'); }
    function exportTransactionsCSV() {
      const h = ['tx_ref','date','tankId','material','type','unit','zone','blockLc','hmKm','litersIn','litersOut','yonyouDoc','giNo','fuelman','shift'];
      const lines = [h.join(','), ...state.transactions.map(t => h.map(k => `"${String(t[k] ?? '').replace(/"/g,'""')}"`).join(','))];
      downloadBlob(lines.join('\n'), 'fms_transactions.csv', 'text/csv;charset=utf-8;');
    }
    function downloadBlob(c, f, t) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c], { type: t })); a.download = f; a.click(); }
    function confirmResetState() { localStorage.removeItem(STORAGE_KEY); state = structuredClone(DEFAULT_STATE); saveState(); renderAll(); showToast('Data direset', 'info'); }

    // ============================================================
    // FITUR BARU: multi-material, QR tangki + deep link, Report Jan-Des,
    // upload/download Excel, daftar permintaan Warehouse
    // ============================================================
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const pad2 = v => String(v).padStart(2, '0');
    const fmtL = n => Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    const normMat = v => { const s = String(v ?? '').trim(); if (!s) return ''; const k = s.toLowerCase().replace(/[\s_-]+/g, ''); return MATERIALS.find(m => m.toLowerCase() === k) || s; };
    const txMat = t => t.material || ((state.tanks.find(x => x.id === t.tankId) || {}).materials || [])[0] || 'B50';
    const hkey = k => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
    const toNum = v => {
      if (typeof v === 'number') return isFinite(v) ? v : 0;
      let s = String(v ?? '').replace(/[^0-9.,\-]/g, ''); if (!s) return 0;
      if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.'); else if (s.includes(',')) s = s.replace(',', '.');
      const x = parseFloat(s); return isNaN(x) ? 0 : x;
    };
    const toNumOrNull = v => (v === '' || v === null || v === undefined) ? null : toNum(v);
    function isoDate(v) {
      if (v === null || v === undefined || v === '') return '';
      if (typeof v === 'number' && isFinite(v)) { const p = XLSX.SSF.parse_date_code(v); return p ? `${p.y}-${pad2(p.m)}-${pad2(p.d)}` : ''; }
      if (v instanceof Date) return `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}`;
      const s = String(v).trim(); let m;
      if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return `${m[1]}-${pad2(m[2])}-${pad2(m[3])}`;
      if ((m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/))) return `${m[3]}-${pad2(m[2])}-${pad2(m[1])}`;
      return '';
    }
    function mapRow(raw, alias) { const o = {}; Object.keys(raw).forEach(k => { const c = alias[hkey(k)]; if (c && (o[c] === undefined || o[c] === '')) o[c] = raw[k]; }); return o; }
    const hashStr = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
    const timeOf = t => t.ts ? new Date(t.ts).toTimeString().slice(0, 5) : (t.time || '');

    // ===== QR code tangki + link langsung =====
    const BASE_KEY = 'FMS_BASE_URL';
    function getAppBaseUrl() {
      let v = ''; try { v = localStorage.getItem(BASE_KEY) || ''; } catch (e) { }
      if (!v && /^https?:/.test(location.protocol)) v = location.origin + location.pathname;
      return String(v).trim().replace(/[?#].*$/, '');
    }
    function saveAppBaseUrl(v) { try { localStorage.setItem(BASE_KEY, String(v).trim()); } catch (e) { } showToast('URL aplikasi untuk QR tersimpan', 'success'); }
    const tankUrl = t => getAppBaseUrl() + '?tank=' + encodeURIComponent(t.id);
    function qrSvg(text) {
      const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
      const n = qr.getModuleCount(), q = 4; let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q},${r + q}h1v1h-1z`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    }
    function printTankLabels(ids) {
      if (!requireRole(['ADMIN'], 'Cetak QR Tangki')) return;
      ensureTankCodes();
      const base = getAppBaseUrl();
      if (!/^https?:\/\//i.test(base)) return showToast('Isi dulu "URL aplikasi" (https://...) di atas tabel tangki agar QR bisa dibuka dari kamera HP.', 'warn');
      const list = ids ? state.tanks.filter(t => ids.includes(t.id)) : tankGroups().filter(t => !t.hdr);
      if (!list.length) return showToast('Belum ada tangki untuk dicetak', 'warn');
      const catL = { primer: 'STATION / PRIMER', sekunder: 'SEKUNDER', mobile_ft: 'MOBILE / FUEL TRUCK' };
      const css = '.lbls{display:grid;grid-template-columns:1fr 1fr;gap:6mm}.lbl{border:1px dashed #666;padding:4mm;text-align:center;break-inside:avoid;page-break-inside:avoid}.lbl .co{font-size:9px;color:#444}.lbl .id{font:bold 26px monospace;margin-top:1mm}.lbl .nm{font-size:11px}.lbl .ct{font-size:9px;letter-spacing:1px;color:#444;margin-bottom:2mm}.lbl svg{display:block;width:42mm;height:42mm;margin:0 auto}.lbl .mt{font-size:10px;margin-top:1mm}.lbl .cd{font-size:9px;color:#444;margin-top:2mm}.lbl .code{font:bold 18px monospace;letter-spacing:4px}.lbl .ft{font-size:8px;color:#666;margin-top:1mm;word-break:break-all}';
      openPrintWindow('Label QR Tangki', `<style>${css}</style><div class="lbls">${list.map(t => `<div class="lbl"><div class="co">${esc(COMPANY.name)}</div><div class="id">${esc(t.id)}</div><div class="nm">${esc(t.name || '')}</div><div class="ct">${esc(catL[t.category] || '')}</div>${qrSvg(tankUrl(t))}<div class="mt">${esc(tankMats(t).join(' · '))}</div><div class="cd">KODE CADANGAN (jika QR tidak terbaca)</div><div class="code">${esc(fmtCode(t.scanCode))}</div><div class="ft">Scan dengan kamera HP, login, lalu isi transaksi tangki<br>${esc(tankUrl(t))}</div></div>`).join('')}</div>`);
    }
    // Link QR: ?tank=ID -> setelah login, langsung ke transaksi tangki
    let deepTank = (new URLSearchParams(location.search).get('tank') || '').toUpperCase().trim(), deepWarned = false;
    function processDeepLink() {
      if (!deepTank) return;
      const acc = getActiveAccount(); if (!acc) return;
      if (CLOUD && !cloudReady) return;
      if (!state.tanks.length) return;
      if (!isFuelman()) {
        if (!deepWarned) { deepWarned = true; showToast(`Link QR tangki ${deepTank}: masuk dengan akun Fuelman / Driver FT untuk melanjutkan transaksi.`, 'warn'); }
        return;
      }
      const id = deepTank; deepTank = '';
      try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { }
      showTab('timesheet'); submitScan(id);
    }

    // ===== Report transaksi & stock =====
    let chartRptInstance = null;
    function fillSelect(id, opts, def) {
      const el = document.getElementById(id); if (!el) return;
      const sig = JSON.stringify(opts); if (el.dataset.sig === sig) return;
      const keep = el.value; el.dataset.sig = sig;
      el.innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
      el.value = opts.some(o => o[0] === keep) ? keep : (def !== undefined ? def : opts[0][0]);
    }
    function rptFilters() {
      const g = id => { const el = document.getElementById(id); return el ? el.value : ''; };
      let from = g('rptFrom'), to = g('rptTo'); const today = getTodayISO();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) from = today.slice(0, 7) + '-01';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(to)) to = today;
      if (from > to) { const x = from; from = to; to = x; }
      if (to.slice(0, 4) !== from.slice(0, 4)) to = from.slice(0, 4) + '-12-31';
      return { from, to, year: from.slice(0, 4), m1: parseInt(from.slice(5, 7), 10), m2: parseInt(to.slice(5, 7), 10), tank: g('rptTank') || 'ALL', mat: g('rptMat') || 'ALL', type: g('rptType') || 'ALL', q: g('rptQ').trim().toLowerCase(), metric: g('rptMetric') || 'out' };
    }
    function srMonthly(f) {
      const by = {};
      state.stockReports.filter(r => String(r.date) >= f.from && String(r.date) <= f.to && (f.tank === 'ALL' || r.tankId === f.tank) && (f.mat === 'ALL' || r.material === f.mat))
        .sort((a, b) => String(a.date).localeCompare(String(b.date))).forEach(r => {
          const m = (parseInt(String(r.date).slice(5, 7), 10) || 1) - 1, k = r.tankId + '|' + r.material;
          const e = ((by[k] = by[k] || {})[m] = by[k][m] || { awal: null, akhir: null, first: '', last: '' });
          if (!e.first) { e.first = r.date; e.awal = r.awal; }
          e.last = r.date; e.akhir = r.akhir;
        });
      return by;
    }
    function rptCompute() {
      const f = rptFilters(), m1 = Math.min(f.m1, f.m2) - 1, m2 = Math.max(f.m1, f.m2) - 1;
      const mi = t => (parseInt(String(t.date).slice(5, 7), 10) || 1) - 1;
      const base = state.transactions.filter(t => String(t.date || '') >= f.from && String(t.date || '') <= f.to && (f.tank === 'ALL' || t.tankId === f.tank) && (f.mat === 'ALL' || txMat(t) === f.mat));
      const monthly = MONTHS.map((n, i) => ({ i, n, tx: 0, in: 0, out: 0 }));
      const byTank = {}, byMat = {};
      base.forEach(t => {
        const i = mi(t), a = Number(t.litersIn) || 0, b = Number(t.litersOut) || 0, mm = monthly[i];
        mm.tx++; mm.in += a; mm.out += b;
        const bt = byTank[t.tankId] = byTank[t.tankId] || { in: Array(12).fill(0), out: Array(12).fill(0) }; bt.in[i] += a; bt.out[i] += b;
        const mt = txMat(t), bm = byMat[mt] = byMat[mt] || { tx: 0, in: 0, out: 0 }; bm.tx++; bm.in += a; bm.out += b;
      });
      const gi = document.getElementById('rptGi').value;
      const detail = base.filter(t => (gi === 'ALL' || (isGiTx(t) && (gi === 'DONE') === hasGi(t))) && (f.type === 'ALL' || (f.type === 'IN' ? Number(t.litersIn) > 0 : Number(t.litersOut) > 0)) && (!f.q || [t.unit, t.tx_ref, t.yonyouDoc, t.giNo, t.fuelman, t.tankId, t.blockLc, t.zone].join(' ').toLowerCase().includes(f.q)))
        .sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.ts || 0) - (b.ts || 0));
      const sr = srMonthly(f), months = monthly.filter(m => m.i >= m1 && m.i <= m2);
      const rekon = months.map(m => {
        let awal = null, akhir = null;
        Object.values(sr).forEach(bm => { const e = bm[m.i]; if (!e) return; if (e.awal != null) awal = (awal || 0) + e.awal; if (e.akhir != null) akhir = (akhir || 0) + e.akhir; });
        const calc = awal != null ? Number((awal + m.in - m.out).toFixed(2)) : null;
        return { ...m, awal, akhir, calc, diff: (calc != null && akhir != null) ? Number((akhir - calc).toFixed(2)) : null };
      });
      const srTank = {};
      Object.entries(sr).forEach(([k, bm]) => { const tk = k.split('|')[0]; const o = srTank[tk] = srTank[tk] || Array(12).fill(null); Object.entries(bm).forEach(([i, e]) => { if (e.akhir != null) o[i] = (o[i] || 0) + e.akhir; }); });
      return { f, m1, m2, base, monthly, months, byTank, byMat, detail, sr, rekon, srTank };
    }
    const isOpenTx = t => /^\s*stock\s*awal\s*$/i.test(String(t.unit || ''));
    function rptBalance(f) {
      const srt = (x, y) => x.id.localeCompare(y.id, 'id', { numeric: true });
      if (CLOUD && sb) {
        const rows = balCache[`${f.from}|${f.to}|${f.tank}`];
        if (!rows) { fetchBalance(f); return []; }
        return rows.map(r => { const open = Number(r.open_before) + Number(r.open_range), inn = Number(r.in_sum), out = Number(r.out_sum); return { id: r.tank_id, open, in: inn, out, end: open + inn - out }; })
          .filter(r => r.open || r.in || r.out).sort(srt);
      }
      const acc = {}, get = id => acc[id] || (acc[id] = { open: 0, in: 0, out: 0 });
      state.transactions.forEach(t => {
        const d = String(t.date || ''); if (!t.tankId || (f.tank !== 'ALL' && t.tankId !== f.tank)) return;
        const e = get(t.tankId), a = Number(t.litersIn) || 0, b = Number(t.litersOut) || 0;
        if (d < f.from) e.open += a - b;
        else if (d <= f.to) { if (isOpenTx(t)) e.open += a - b; else { e.in += a; e.out += b; } }
      });
      return Object.entries(acc).map(([id, e]) => ({ id, open: e.open, in: e.in, out: e.out, end: e.open + e.in - e.out }))
        .filter(r => r.open || r.in || r.out).sort(srt);
    }
    function renderDetail() {
      const tab = document.getElementById('tab-detail'); if (!tab || tab.classList.contains('hidden')) return;
      const today = getTodayISO(), y = today.slice(0, 4);
      const eFrom = document.getElementById('dtlFrom'), eTo = document.getElementById('dtlTo');
      if (!eFrom.value) eFrom.value = CLOUD ? today.slice(0, 7) + '-01' : y + '-01-01';
      if (!eTo.value) eTo.value = CLOUD ? today : y + '-12-31';
      if (eFrom.value > eTo.value) { const x = eFrom.value; eFrom.value = eTo.value; eTo.value = x; }
      if (eTo.value.slice(0, 4) !== eFrom.value.slice(0, 4)) { eTo.value = eFrom.value.slice(0, 4) + '-12-31'; showToast('Rentang tanggal dibatasi dalam satu tahun', 'info'); }
      const mats = [...new Set([...MATERIALS, ...state.transactions.map(txMat)].filter(Boolean))];
      fillSelect('dtlMat', [['ALL', 'Semua material'], ...mats.map(m => [m, m])], 'ALL');
      ensureTxRange(eFrom.value.slice(0, 7), eTo.value.slice(0, 7));
      deptLoad(); renderMeter(); renderVs();
    }
    function renderReport() {
      renderDetail();
      const tab = document.getElementById('tab-report'); if (!tab || tab.classList.contains('hidden')) return;
      const today = getTodayISO(), nowY = today.slice(0, 4);
      const eFrom = document.getElementById('rptFrom'), eTo = document.getElementById('rptTo');
      if (!eFrom.value) eFrom.value = CLOUD ? today.slice(0, 7) + '-01' : nowY + '-01-01';
      if (!eTo.value) eTo.value = CLOUD ? today : nowY + '-12-31';
      if (eFrom.value > eTo.value) { const x = eFrom.value; eFrom.value = eTo.value; eTo.value = x; }
      if (eTo.value.slice(0, 4) !== eFrom.value.slice(0, 4)) { eTo.value = eFrom.value.slice(0, 4) + '-12-31'; showToast('Rentang tanggal dibatasi dalam satu tahun', 'info'); }
      const tankIds = [...new Set([...state.tanks.map(t => t.id), ...state.transactions.map(t => t.tankId), ...state.stockReports.map(r => r.tankId)].filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'id', { numeric: true }));
      fillSelect('rptTank', [['ALL', 'Semua tangki'], ...tankIds.map(id => [id, id])], 'ALL');
      const mats = [...new Set([...MATERIALS, ...state.transactions.map(txMat), ...state.stockReports.map(r => r.material)].filter(Boolean))];
      fillSelect('rptMat', [['ALL', 'Semua material'], ...mats.map(m => [m, m])], 'ALL');
      fillSelect('rptType', [['ALL', 'Masuk & keluar'], ['IN', 'Hanya masuk (IN)'], ['OUT', 'Hanya keluar (OUT)']], 'ALL');
      const c = rptCompute(), { f } = c;
      ensureTxRange(f.from.slice(0, 7), f.to.slice(0, 7));
      const totIn = c.base.reduce((a, t) => a + (Number(t.litersIn) || 0), 0), totOut = c.base.reduce((a, t) => a + (Number(t.litersOut) || 0), 0);
      const kpi = (t, v, cls) => `<div class="glass-card rounded-xl p-3"><div class="text-[11px] text-slate-400">${t}</div><div class="text-lg font-extrabold ${cls}">${v}</div></div>`;
      document.getElementById('rptKpi').innerHTML = kpi('Total masuk', fmtL(totIn) + ' L', 'text-emerald-400') + kpi('Total keluar', fmtL(totOut) + ' L', 'text-amber-300') + kpi('Selisih (masuk − keluar)', fmtL(totIn - totOut) + ' L', 'text-sky-300') + kpi('Jumlah transaksi', c.base.length.toLocaleString('id-ID'), 'text-white');
      const th = (h, r) => `<th class="${r ? 'text-right' : ''}">${h}</th>`, td = (v, cls) => `<td class="${cls || ''}">${v}</td>`;
      const LIM = 300, rows = c.detail.slice(-LIM).reverse();
      document.getElementById('rptDetailInfo').textContent = `${c.detail.length.toLocaleString('id-ID')} transaksi sesuai filter${c.detail.length > LIM ? `, ditampilkan ${LIM} terbaru. Download Excel untuk semuanya.` : '.'}`;
      document.getElementById('rptDetail').innerHTML = rows.map(t => `<tr>${td(esc(t.date))}${td(esc(timeOf(t) || '-'))}${td(esc(t.tx_ref), 'font-mono text-[10px]')}${td(esc(t.tankId), 'font-mono text-sky-300')}${td(esc(txMat(t)))}${td(esc(t.unit || '-'), 'font-mono')}${td(esc(t.hmKm || '-'), 'text-right font-mono')}${td(Number(t.litersIn) > 0 ? fmtL(t.litersIn) : '-', 'text-right font-mono text-emerald-400')}${td(Number(t.litersOut) > 0 ? fmtL(t.litersOut) : '-', 'text-right font-mono text-amber-300')}${td(esc(t.yonyouDoc || '-'))}${td(esc(t.giNo || '-'))}${td(esc(t.fuelman || '-'))}${isAdminAcc() ? `<td><button onclick="deleteTx('${esc(t.tx_ref)}')" class="px-2 py-0.5 rounded bg-rose-800 text-white text-[10px]">Hapus</button></td>` : ''}</tr>`).join('') || '<tr><td colspan="12" class="text-center text-slate-500 py-4">Tidak ada transaksi pada filter ini</td></tr>';
    }
    const txRow = t => [t.date, timeOf(t), t.tx_ref, t.tankId, txMat(t), Number(t.litersIn) > 0 ? 'MASUK' : 'KELUAR', t.unit || '', t.zone || '', t.blockLc || '', t.hmKm || '', Number(t.litersIn) || 0, Number(t.litersOut) || 0, t.yonyouDoc || '', t.giNo || '', t.fuelman || '', t.shift || '', t.note || ''];
    const TX_HEAD = ['Tanggal', 'Jam', 'Ref Transaksi', 'Tangki', 'Material', 'Tipe', 'Unit / Sumber', 'Zona', 'Block/LC', 'HM/KM', 'Liter Masuk', 'Liter Keluar', 'No. Yonyou / MT', 'No. GI', 'Fuelman', 'Shift', 'Catatan'];
    function sheetOf(head, rows, widths) { const ws = XLSX.utils.aoa_to_sheet([head, ...rows]); ws['!cols'] = (widths || head.map(h => Math.max(11, String(h).length + 2))).map(w => ({ wch: w })); ws['!freeze'] = { xSplit: 0, ySplit: 1 }; return ws; }
    function exportReportExcel() {
      const c = rptCompute(), { f } = c, wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, sheetOf(TX_HEAD, c.detail.map(txRow)), 'Detail_Transaksi');
      XLSX.writeFile(wb, `report_transaksi_${f.from}_sd_${f.to}.xlsx`);
      showToast(`Excel report: ${c.detail.length} transaksi`, 'success');
    }
    function exportAllTransactionsExcel() {
      const wb = XLSX.utils.book_new();
      const all = [...state.transactions].sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.ts || 0) - (b.ts || 0));
      XLSX.utils.book_append_sheet(wb, sheetOf(TX_HEAD, all.map(txRow)), 'Semua_Transaksi');
      if (state.stockReports.length) XLSX.utils.book_append_sheet(wb, sheetOf(['Tanggal', 'Tangki', 'Material', 'Stok Awal', 'Masuk', 'Keluar', 'Stok Akhir', 'Sounding', 'Catatan'], [...state.stockReports].sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.tankId).localeCompare(String(b.tankId))).map(r => [r.date, r.tankId, r.material, r.awal, r.masuk, r.keluar, r.akhir, r.sounding, r.note || ''])), 'Stock_Harian');
      XLSX.writeFile(wb, `semua_transaksi_fms_${getTodayISO()}.xlsx`);
      showToast(`Download ${all.length} transaksi`, 'success');
    }

    // ===== Permintaan: download Excel detail pengisian unit + daftar semua permintaan (Warehouse) =====
    function filteredRequests() {
      const q = (document.getElementById('reqSearch').value || '').toLowerCase(), st = document.getElementById('reqStatusFilter').value;
      return state.requests.filter(r => (st === 'ALL' || r.status === st) && (!q || [r.id, r.requestorName, r.division, ...r.lines.map(l => `${l.unitCode} ${l.operator || ''} ${l.location} ${l.blockLc} ${l.paddock}`)].join(' ').toLowerCase().includes(q)));
    }
    function issueIndex() {
      const idx = {};
      state.transactions.filter(isIssueTx).forEach(t => { const k = txReqId(t) + '|' + t.unit; (idx[k] = idx[k] || []).push(t); });
      Object.values(idx).forEach(a => a.sort((x, y) => (x.ts || 0) - (y.ts || 0)));
      return idx;
    }
    function reqLineInfo(r, l, idx) {
      const fills = idx[r.id + '|' + l.unitCode] || [], last = fills[fills.length - 1] || {};
      const u = state.units.find(x => x.code === l.unitCode) || {};
      const uniq = k => [...new Set(fills.map(t => t[k]).filter(Boolean))].join(', ');
      return { u, fills, last, req: Number(l.liters) || 0, appr: approvedOf(l), filled: Number(l.filledLiters) || fills.reduce((a, t) => a + (Number(t.litersOut) || 0), 0), tanks: uniq('tankId') || l.assignedTank || '', mats: [...new Set(fills.map(txMat))].join(', '), gi: uniq('giNo'), fuelmen: uniq('fuelman') };
    }
    function exportRequestsExcel(list, name) {
      if (!list.length) return showToast('Tidak ada permintaan pada filter ini', 'warn');
      const idx = issueIndex(), wb = XLSX.utils.book_new(), lines = [], fills = [], perUnit = {};
      list.forEach(r => r.lines.forEach((l, i) => {
        const x = reqLineInfo(r, l, idx), approval = l.approvalStatus || '';
        lines.push([r.id, r.date, r.time, r.requestorName, r.division, r.manager, r.phone || '', r.status, r.yonyouDoc || l.yonyouDoc || '', l.unitCode, x.u.name || '', x.u.category || '', l.operator || '', l.mode || '', l.location || '', l.blockLc || '', l.paddock || '', x.req, x.appr, approval, x.filled, Math.max(0, x.appr - x.filled), x.tanks, x.mats, x.fills.length, x.last.date || '', timeOf(x.last), x.last.hmKm || '', x.fuelmen, x.gi]);
        x.fills.forEach(t => fills.push([t.date, timeOf(t), t.tx_ref, r.id, l.unitCode, x.u.name || '', l.operator || '', l.location || '', l.blockLc || '', t.tankId, txMat(t), Number(t.litersOut) || 0, t.hmKm || '', t.fuelman || '', t.shift || '', r.yonyouDoc || '', t.giNo || '', t.giNo ? 'SUDAH GI' : 'MENUNGGU GI']));
        const p = perUnit[l.unitCode] = perUnit[l.unitCode] || { name: x.u.name || '', n: 0, req: 0, appr: 0, filled: 0, fills: 0 };
        p.n++; p.req += x.req; p.appr += x.appr; p.filled += x.filled; p.fills += x.fills.length;
      }));
      XLSX.utils.book_append_sheet(wb, sheetOf(['No. Dokumen', 'Tgl Request', 'Jam Request', 'Requestor', 'Divisi', 'Manager', 'No. HP', 'Status Request', 'No. Yonyou / MT', 'Kode Unit', 'Nama Unit', 'Jenis Unit', 'Operator', 'Mode', 'Lokasi', 'Block/LC', 'Paddock', 'Liter Request', 'Liter Approved', 'Status Approval Unit', 'Liter Terisi', 'Sisa (L)', 'Tangki Pengisi', 'Material', 'Jumlah Pengisian', 'Tgl Isi Terakhir', 'Jam Isi Terakhir', 'HM/KM Terakhir', 'Fuelman', 'No. GI'], lines), 'Permintaan_Detail_Unit');
      XLSX.utils.book_append_sheet(wb, sheetOf(['Tgl Isi', 'Jam Isi', 'Ref Transaksi', 'No. Dokumen', 'Kode Unit', 'Nama Unit', 'Operator', 'Lokasi', 'Block/LC', 'Tangki', 'Material', 'Liter', 'HM/KM', 'Fuelman', 'Shift', 'No. Yonyou / MT', 'No. GI', 'Status GI'], fills), 'Detail_Pengisian');
      XLSX.utils.book_append_sheet(wb, sheetOf(['Kode Unit', 'Nama Unit', 'Jumlah Request', 'Liter Request', 'Liter Approved', 'Liter Terisi', 'Jumlah Pengisian'], Object.entries(perUnit).sort((a, b) => a[0].localeCompare(b[0])).map(([c, p]) => [c, p.name, p.n, p.req, p.appr, p.filled, p.fills])), 'Rekap_Per_Unit');
      XLSX.writeFile(wb, `${name}_${getTodayISO()}.xlsx`);
      showToast(`Excel permintaan: ${lines.length} baris unit, ${fills.length} pengisian`, 'success');
    }
    function whReqList() {
      const g = id => (document.getElementById(id) || {}).value || '';
      const from = g('whFrom'), to = g('whTo'), st = g('whStatus') || 'NODRAFT', mode = g('whMode') || 'ALL', q = g('whSearch').trim().toLowerCase();
      return state.requests.filter(r => (!from || r.date >= from) && (!to || r.date <= to) && (st === 'NODRAFT' ? r.status !== 'DRAFT' : (st === 'ALL' || r.status === st))
        && (mode === 'ALL' || r.lines.some(l => l.mode === mode))
        && (!q || [r.id, r.requestorName, r.division, r.yonyouDoc, ...r.lines.map(l => `${l.unitCode} ${l.operator || ''} ${l.location} ${l.blockLc} ${l.paddock}`)].join(' ').toLowerCase().includes(q)))
        .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.time).localeCompare(String(a.time)));
    }
    function exportWhRequests() { exportRequestsExcel(whReqList(), 'permintaan_bbm_warehouse'); }
    function renderWhRequests() {
      const tab = document.getElementById('tab-dispatch'), body = document.getElementById('whReqBody'); if (!tab || !body || tab.classList.contains('hidden')) return;
      const mode = (document.getElementById('whMode') || {}).value || 'ALL', idx = issueIndex(), list = whReqList(), LIM = 300;
      const badge = { DRAFT: 'bg-slate-700/60 text-slate-200 border-slate-500/40', PENDING_APPROVAL: 'bg-amber-500/15 text-amber-300 border-amber-500/30', APPROVED: 'bg-sky-500/15 text-sky-300 border-sky-500/30', YONYOU_LINKED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-500/30' };
      const rows = []; let tReq = 0, tAppr = 0, tFill = 0;
      list.forEach(r => r.lines.forEach((l, i) => {
        if (mode !== 'ALL' && l.mode !== mode) return;
        const x = reqLineInfo(r, l, idx); tReq += x.req; tAppr += x.appr; tFill += x.filled;
        if (rows.length < LIM) rows.push(`<tr><td>${esc(r.date)} ${esc(r.time)}</td><td class="font-mono font-semibold text-white">${esc(r.id)}</td><td>${esc(r.division)}</td><td class="font-mono text-sky-300">${esc(l.unitCode)}<div class="text-[10px] text-slate-400 font-sans">${esc(x.u.name || '')}</div></td><td>${esc(l.operator || '-')}</td><td>${esc(l.mode || '-')}</td><td>${esc(l.location || '-')} · ${esc(l.blockLc || '-')}</td><td class="text-right font-mono">${fmtL(x.req)}</td><td class="text-right font-mono">${fmtL(x.appr)}</td><td class="text-right font-mono text-emerald-400">${fmtL(x.filled)}</td><td class="font-mono">${esc(x.tanks || '-')}</td><td><span class="px-2 py-0.5 rounded-full border text-[10px] ${badge[r.status] || ''}">${esc(r.status)}</span></td><td class="font-mono">${esc(r.yonyouDoc || l.yonyouDoc || '-')}</td></tr>`);
      }));
      body.innerHTML = rows.join('') || '<tr><td colspan="13" class="py-5 text-center text-slate-500">Tidak ada permintaan pada filter ini</td></tr>';
      document.getElementById('whReqInfo').textContent = `${list.length} permintaan · request ${fmtL(tReq)} L · approved ${fmtL(tAppr)} L · terisi ${fmtL(tFill)} L${rows.length >= LIM ? ` · ditampilkan ${LIM} baris pertama, download Excel untuk semuanya` : ''}`;
    }


function renderAll() {
      if (CLOUD && !getActiveAccount()) return;
      renderHeaderAndRequestInfo();
      renderRequestsTable();
      renderApprovalTable();
      renderKtuTable();
      renderDispatchTable();
      renderFuelman();
      renderGi();
      renderMaster();
      renderDashboard();
      renderReport();
      renderWhRequests();
      applyModuleAccess();
      processDeepLink();
    }

    // ============ CLOUD (Supabase Auth + Postgres + Realtime) ============
    // Setiap koleksi = satu tabel (id text, data jsonb). Kolom bantu (tx_date, tank_id, dst.) dibuat otomatis oleh database.
    const CLOUD_LISTS = {
      accounts: { col: 'fms_accounts', key: a => a.id },
      units: { col: 'fms_units', key: u => u.code },
      tanks: { col: 'fms_tanks', key: t => t.id },
      requests: { col: 'fms_requests', key: r => r.id, or: () => `req_date.gte.${reqLiveFrom},status.in.(DRAFT,PENDING_APPROVAL,APPROVED)` },
      timesheets: { col: 'fms_timesheets', key: t => t.id },
      transactions: { col: 'fms_transactions', key: t => t.tx_ref, or: () => `tx_date.gte.${txLiveFrom},is_pending.eq.true` },
      schedules: { col: 'fms_schedules', key: x => x.date + '_' + x.ftId },
      sessions: { col: 'fms_sessions', key: x => x.id },
      stockReports: { col: 'fms_stockreports', key: r => r.tankId + '_' + r.date + '_' + r.material }
    };
    const SB_SCRIPT = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';
    const safeDocId = k => String(k).trim().replace(/[\/\s#?\[\]]+/g, '_').slice(0, 200) || '_';
    function stable(v) {
      if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
      if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
      return JSON.stringify(v) ?? 'null';
    }
    let sb = null, rtChannel = null, cloudUser = null, cloudReady = false, listenersOn = false;
    let pendingFirst = new Set();
    const cloudDocs = {}, applied = {};
    // Transaksi: 14 hari terakhir + yang belum ber-GI dimuat otomatis. Bulan lama dimuat saat dibuka di Report.
    let txLiveFrom = '0000-00-00', reqLiveFrom = '0000-00-00'; const histTx = new Map(), histLoaded = new Set(); let histBusy = false;
    const isoDaysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
    const monthKeys = (k1, k2) => { const out = []; let [y, m] = k1.split('-').map(Number); const [y2, m2] = k2.split('-').map(Number); while ((y < y2 || (y === y2 && m <= m2)) && out.length < 60) { out.push(`${y}-${String(m).padStart(2, '0')}`); if (++m > 12) { m = 1; y++; } } return out; };
    async function fetchRows(col, orFilter, mod) {
      const out = [];
      for (let from = 0; ; from += 1000) {
        let q = sb.from(col).select('id,data').order('id').range(from, from + 999);
        if (orFilter) q = q.or(orFilter);
        if (mod) q = mod(q);
        const { data, error } = await q;
        if (error) throw error;
        out.push(...data);
        if (data.length < 1000) break;
      }
      return out;
    }
    async function ensureTxRange(k1, k2) {
      if (!CLOUD || !sb || !cloudReady || histBusy) return;
      const need = monthKeys(k1, k2).filter(key => key + '-01' < txLiveFrom && !histLoaded.has(key));
      if (!need.length) return;
      histBusy = true; showToast('Memuat transaksi ' + need.join(', ') + '…', 'info');
      try {
        for (const key of need) {
          const rows = await fetchRows('fms_transactions', null, q => q.gte('tx_date', key + '-01').lte('tx_date', key + '-31'));
          rows.forEach(r => histTx.set(r.id, { obj: r.data, json: stable(r.data) }));
          histLoaded.add(key);
        }
      } catch (e) { cloudError(e); } finally { histBusy = false; }
      applyCloud();
    }
    // Stock balance dihitung langsung di database dari seluruh histori (fungsi SQL fms_balance_report).
    let balCache = {}; const balPending = {};
    async function fetchBalance(f) {
      const key = `${f.from}|${f.to}|${f.tank}`;
      if (balCache[key] || balPending[key]) return;
      balPending[key] = 1;
      try { const { data, error } = await sb.rpc('fms_balance_report', { p_from: f.from, p_to: f.to, p_tank: f.tank }); if (error) throw error; balCache[key] = data || []; }
      catch (e) { cloudError(e); balCache[key] = []; } finally { delete balPending[key]; }
      renderReport();
    }
    let metaCounters = {}, metaRoles = {}, rolesApplied = null;
    let dirty = 0, syncChain = Promise.resolve();

    function showLogin(msg, hideForm, showLogout) {
      document.getElementById('loginOverlay').classList.remove('hidden');
      document.getElementById('loginMsg').textContent = msg || 'Masuk dengan email akun FMS Anda.';
      document.getElementById('loginForm').classList.toggle('hidden', !!hideForm);
      document.getElementById('loginLogout').classList.toggle('hidden', !showLogout);
    }
    function hideLogin() { document.getElementById('loginOverlay').classList.add('hidden'); }
    function authMsg(e) {
      const m = String((e && e.message) || e || '').toLowerCase();
      if (m.includes('invalid login')) return 'Email atau password salah.';
      if (m.includes('already registered') || m.includes('already been registered')) return 'Email sudah terdaftar. Silakan Masuk.';
      if (m.includes('email not confirmed')) return 'Email belum dikonfirmasi. Minta admin mematikan "Confirm email" di Supabase.';
      if (m.includes('at least') && m.includes('password')) return 'Password minimal 6 karakter.';
      if (m.includes('invalid') && m.includes('email')) return 'Format email tidak valid.';
      if (m.includes('rate limit') || m.includes('too many')) return 'Terlalu banyak percobaan. Tunggu beberapa menit.';
      if (m.includes('failed to fetch') || m.includes('network')) return 'Tidak ada koneksi internet.';
      return 'Gagal: ' + ((e && e.message) || e);
    }
    function loadScript(src) { return new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => rej(new Error('Gagal memuat ' + src)); document.head.appendChild(el); }); }
    function cloudError(e) { console.error(e); showToast('Cloud: ' + ((e && e.message) || e), 'error'); }

    async function startCloud() {
      showLogin('Menghubungkan ke Supabase…', true);
      try {
        if (!window.supabase) await loadScript(SB_SCRIPT);
        sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
        sb.auth.onAuthStateChange((ev, session) => {
          setTimeout(() => {
            if (ev === 'PASSWORD_RECOVERY') {
              const pw = prompt('Masukkan password baru (minimal 6 karakter):');
              if (pw && pw.length >= 6) sb.auth.updateUser({ password: pw }).then(r => showToast(r.error ? authMsg(r.error) : 'Password berhasil diganti', r.error ? 'error' : 'success'));
            }
            onAuth(session ? session.user : null);
          }, 0);
        });
      } catch (e) { showLogin('Tidak bisa terhubung ke Supabase: ' + e.message, true); }
    }
    function onAuth(user) {
      const changed = !!(cloudUser && user && cloudUser.email !== user.email);
      cloudUser = user;
      if (!user) { stopListeners(); showLogin(); return; }
      if (changed) stopListeners();
      showLogin('Memuat data…', true);
      startListeners();
      if (cloudReady) applyCloud();
    }
    function stopListeners() { histTx.clear(); histLoaded.clear(); balCache = {}; if (rtChannel && sb) { try { sb.removeChannel(rtChannel); } catch (e) { } } rtChannel = null; listenersOn = false; cloudReady = false; state = normalizeState(structuredClone(EMPTY_STATE)); }
    let applyTimer = null;
    function scheduleApply() { clearTimeout(applyTimer); applyTimer = setTimeout(applyCloud, 150); }
    function startListeners() {
      if (listenersOn) return;
      listenersOn = true; cloudReady = false;
      txLiveFrom = isoDaysAgo(14); reqLiveFrom = isoDaysAgo(60);
      pendingFirst = new Set([...Object.keys(CLOUD_LISTS), 'meta']);
      rtChannel = sb.channel('fms-all');
      Object.entries(CLOUD_LISTS).forEach(([list, cfg]) => {
        cloudDocs[list] = new Map(); applied[list] = new Map();
        rtChannel.on('postgres_changes', { event: '*', schema: 'public', table: cfg.col }, p => {
          if (p.eventType === 'DELETE') { cloudDocs[list].delete(p.old.id); if (list === 'transactions') histTx.delete(p.old.id); }
          else if (p.new && p.new.data) cloudDocs[list].set(p.new.id, { obj: p.new.data, json: stable(p.new.data) });
          if (list === 'transactions') balCache = {};
          if (cloudReady) scheduleApply();
        });
      });
      rtChannel.on('postgres_changes', { event: '*', schema: 'public', table: 'fms_meta' }, p => {
        if (p.new && p.new.id === 'roleModules') { metaRoles = (p.new.data && p.new.data.map) || {}; if (cloudReady) scheduleApply(); }
      });
      rtChannel.subscribe();
      const fail = (what, err) => { listenersOn = false; showLogin('Data tidak bisa dibaca (' + what + ': ' + ((err && (err.code || err.message)) || err) + '). Periksa supabase_schema.sql dan hak akses akun.', true, true); };
      Object.entries(CLOUD_LISTS).forEach(([list, cfg]) => {
        fetchRows(cfg.col, cfg.or ? cfg.or() : null).then(rows => {
          rows.forEach(r => { if (!cloudDocs[list].has(r.id)) cloudDocs[list].set(r.id, { obj: r.data, json: stable(r.data) }); });
          markFirst(list);
        }).catch(err => fail(cfg.col, err));
      });
      fetchRows('fms_meta', null).then(rows => {
        rows.forEach(r => { if (r.id === 'roleModules') metaRoles = (r.data && r.data.map) || {}; });
        markFirst('meta');
      }).catch(err => fail('fms_meta', err));
    }
    function markFirst(name) { pendingFirst.delete(name); if (!pendingFirst.size) cloudReady = true; applyCloud(); }

    const sorters = {
      requests: (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || String(b.id).localeCompare(String(a.id)),
      transactions: (a, b) => String(b.date).localeCompare(String(a.date)) || (b.ts || 0) - (a.ts || 0) || String(b.tx_ref).localeCompare(String(a.tx_ref)),
      timesheets: (a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id))
    };
    function applyCloud() {
      if (!cloudReady || dirty > 0) return;
      Object.keys(CLOUD_LISTS).forEach(list => {
        const src = new Map(cloudDocs[list]);
        if (list === 'transactions') histTx.forEach((v, id) => { if (!src.has(id)) src.set(id, v); });
        const arr = [...src.values()].map(x => structuredClone(x.obj));
        if (sorters[list]) arr.sort(sorters[list]);
        state[list] = arr;
        applied[list] = new Map([...src].map(([id, v]) => [id, v.json]));
      });
      state.docCounterByDate = { ...metaCounters };
      state.roleModules = { ...structuredClone(DEFAULT_ROLE_MODULES), ...structuredClone(metaRoles) };
      rolesApplied = stable(metaRoles);
      normalizeState(state);
      resolveSession();
      renderAll();
      afterCloud();
      loadPaddock();
    }
    function resolveSession() {
      if (!cloudUser) return;
      const email = (cloudUser.email || '').toLowerCase();
      let acc = state.accounts.find(a => (a.email || '').toLowerCase() === email);
      if (SUPER_ADMIN_EMAILS.map(e => e.toLowerCase()).includes(email)) {
        if (!acc) {
          const nm = email.split('@')[0];
          acc = { id: safeDocId(email), name: nm, email, username: nm, role: 'ADMIN', division: 'Administrator', manager: '-', jobdesc: 'Super user' };
          state.accounts.push(acc); saveState();
        } else if (acc.role !== 'ADMIN') { acc.role = 'ADMIN'; saveState(); }
      }
      if (!acc && state.accounts.length === 0) {
        const nm = email.split('@')[0];
        state.accounts.push({ id: safeDocId(email), name: nm, email, username: nm, role: 'ADMIN', division: '-', manager: '-', jobdesc: 'Administrator sistem' });
        saveState();
        showLogin('Membuat akun ADMIN pertama…', true);
        return;
      }
      if (!acc) { state.activeAccountId = ''; showLogin(`Email ${email} belum terdaftar di FMS. Minta ADMIN menambahkannya di Master DB › Akun & Role.`, true, true); return; }
      state.activeAccountId = acc.id; hideLogin();
    }
    function queueSync() {
      if (CLOUD && offline()) { showToast('Mode lapangan: hanya pengisian unit yang disimpan. Aksi ini butuh sinyal.', 'warn'); return; }
      if (isViewer()) { showToast('Akun ini hanya untuk melihat, perubahan tidak disimpan', 'warn'); setTimeout(applyCloud, 0); return; }
      dirty++;
      syncChain = syncChain.then(doSync).catch(cloudError).finally(() => { dirty--; if (dirty === 0) applyCloud(); });
    }
    async function doSync() {
      if (!cloudReady || !cloudUser) return;
      const ops = [];
      Object.entries(CLOUD_LISTS).forEach(([list, cfg]) => {
        const cur = new Map();
        (state[list] || []).forEach(o => cur.set(safeDocId(cfg.key(o)), o));
        cur.forEach((o, id) => {
          const clean = JSON.parse(JSON.stringify(o)); const js = stable(clean);
          if (applied[list].get(id) !== js) ops.push({ type: 'set', list, col: cfg.col, id, data: clean, js });
        });
        applied[list].forEach((js, id) => { if (!cur.has(id)) ops.push({ type: 'delete', list, col: cfg.col, id }); });
      });
      const byList = {};
      ops.forEach(op => { const k = op.list + '|' + op.type; (byList[k] = byList[k] || []).push(op); });
      for (const group of Object.values(byList)) {
        for (let i = 0; i < group.length; i += 500) {
          const chunk = group.slice(i, i + 500), first = chunk[0];
          if (first.type === 'set') {
            const { error } = await sb.from(first.col).upsert(chunk.map(o => ({ id: o.id, data: o.data })));
            if (error) throw error;
          } else {
            const { error } = await sb.from(first.col).delete().in('id', chunk.map(o => o.id));
            if (error) throw error;
          }
          chunk.forEach(op => {
            if (op.type === 'set') { cloudDocs[op.list].set(op.id, { obj: op.data, json: op.js }); applied[op.list].set(op.id, op.js); }
            else { cloudDocs[op.list].delete(op.id); applied[op.list].delete(op.id); }
          });
        }
      }
      const rolesJson = stable(state.roleModules);
      if (rolesJson !== stable({ ...structuredClone(DEFAULT_ROLE_MODULES), ...structuredClone(metaRoles) })) {
        const { error } = await sb.from('fms_meta').upsert({ id: 'roleModules', data: { map: JSON.parse(JSON.stringify(state.roleModules)) } });
        if (error) throw error;
        metaRoles = JSON.parse(JSON.stringify(state.roleModules));
      }
    }
    function generateSequentialDocNo(dateStr) {
      const key = dateStr.replace(/-/g, '');
      const next = (state.docCounterByDate[key] || 0) + 1;
      state.docCounterByDate[key] = next;
      return `REQ-${key.slice(4)}-${String(next).padStart(3, '0')}`;
    }
    async function nextDocNo(dateStr) {
      if (!CLOUD) return generateSequentialDocNo(dateStr);
      const key = dateStr.replace(/-/g, '');
      const { data, error } = await sb.rpc('fms_next_doc_no', { p_key: key });
      if (error) throw error;
      const n = Number(data);
      metaCounters[key] = n; state.docCounterByDate[key] = n;
      return `REQ-${key.slice(4)}-${String(n).padStart(3, '0')}`;
    }
    function cloudSignOut() {
      if (outbox().length) return showToast('Masih ada pengisian belum terkirim. Kirim dulu sebelum logout.', 'error');
      try { localStorage.removeItem('fms_snap'); localStorage.removeItem('fms_field'); } catch (e) { }
      if (sb) sb.auth.signOut();
    }
    const DEFAULT_PASS = '123456';
    function openPass(msg) {
      if (!CLOUD || !sb) return showToast('Ganti password hanya untuk mode login', 'warn');
      document.getElementById('passNew').value = document.getElementById('passNew2').value = '';
      document.getElementById('passMsg').textContent = msg || '';
      const d = document.getElementById('passDlg'); if (!d.open) d.showModal();
    }
    async function savePass() {
      const a = document.getElementById('passNew').value, b = document.getElementById('passNew2').value, m = document.getElementById('passMsg');
      if (a.length < 6) return m.textContent = 'Minimal 6 karakter.';
      if (a !== b) return m.textContent = 'Kedua password tidak sama.';
      if (a === DEFAULT_PASS) return m.textContent = 'Jangan pakai password awal.';
      const { error } = await sb.auth.updateUser({ password: a });
      if (error) return m.textContent = authMsg(error);
      document.getElementById('passDlg').close(); showToast('Password berhasil diganti', 'success');
    }
    document.getElementById('loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const { error } = await sb.auth.signInWithPassword({ email: document.getElementById('loginEmail').value.trim(), password: document.getElementById('loginPass').value });
      if (error) document.getElementById('loginMsg').textContent = authMsg(error);
      else if (document.getElementById('loginPass').value === DEFAULT_PASS) setTimeout(() => openPass('Anda masih memakai password awal. Silakan ganti.'), 1500);
    });
    async function cloudRegister() {
      const em = document.getElementById('loginEmail').value.trim(), pw = document.getElementById('loginPass').value;
      if (!em || pw.length < 6) { document.getElementById('loginMsg').textContent = 'Isi email dan password (min. 6 karakter) lalu tekan Daftar.'; return; }
      const { data, error } = await sb.auth.signUp({ email: em, password: pw });
      const msg = document.getElementById('loginMsg');
      if (error) msg.textContent = authMsg(error);
      else if (data.user && data.user.identities && data.user.identities.length === 0) msg.textContent = 'Email ini SUDAH terdaftar. Tekan Masuk (bukan Daftar). Lupa password? Tekan Lupa password.';
      else if (!data.session) msg.textContent = 'Akun dibuat, tetapi menunggu konfirmasi email. Minta admin mematikan "Confirm email" di Supabase (Authentication > Providers > Email).';
      else msg.textContent = 'Akun dibuat. Jika email ini belum didaftarkan admin di Master DB › Akun & Role, data belum bisa dibuka.';
    }
    async function cloudReset() {
      const em = document.getElementById('loginEmail').value.trim();
      if (!em) { document.getElementById('loginMsg').textContent = 'Isi email dulu, lalu tekan Lupa password.'; return; }
      const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.href.split('#')[0] });
      document.getElementById('loginMsg').textContent = error ? authMsg(error) : 'Tautan reset password dikirim ke ' + em;
    }

    const today = getTodayISO();
    ['tsDate', 'topupDate'].forEach(id => { const el = document.getElementById(id); if (el) el.value = today; });
    if (!CLOUD) { const b = document.createElement('div'); b.className = 'fixed bottom-2 left-2 z-40 px-2.5 py-1 rounded-lg bg-amber-950 border border-amber-600 text-amber-200 text-[10px] font-semibold'; b.textContent = '⚠ MODE LOKAL: data hanya di browser ini. Isi supabase-config.js agar data online.'; document.body.appendChild(b); }
    // ===== Mode lapangan (offline) untuk Fuelman / Driver FT =====
    const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
    const outbox = () => lsGet('fms_outbox', []);
    const outboxSet = v => { const ok = lsSet('fms_outbox', v); fieldBar(); return ok; };
    function offline() { return !navigator.onLine || !!lsGet('fms_field', false); }
    const fieldUser = () => { const a = getActiveAccount(); return !!a && OPERATOR_ROLES.includes(a.role); };
    function applyFill({ reqId, idx, mat, liters, tx }) {
      const tank = state.tanks.find(t => t.id === tx.tankId), r = state.requests.find(x => x.id === reqId), l = r?.lines[idx];
      if (!tank || !l || l.unitCode !== tx.unit) return false;
      adjustMat(tank, mat, -liters);
      l.filledLiters = Number(((Number(l.filledLiters) || 0) + liters).toFixed(2));
      state.transactions.unshift(structuredClone(tx));
      return true;
    }
    function fieldBar() {
      let el = document.getElementById('fieldBar');
      if (!el) { el = document.createElement('div'); el.id = 'fieldBar'; el.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:40'; document.body.appendChild(el); }
      const n = outbox().length, off = offline();
      el.innerHTML = !n && !fieldUser() ? '' : `<div class="flex items-center justify-between gap-2 p-2 rounded-xl text-xs border ${off ? 'bg-amber-950 border-amber-600 text-amber-200' : 'bg-slate-900 border-slate-700 text-slate-200'}"><span>${off ? 'MODE LAPANGAN (offline)' : 'Online'} · ${n} belum terkirim</span><button onclick="toggleField()" class="px-3 py-2 rounded-lg bg-sky-600 text-white">${lsGet('fms_field', false) ? 'Kirim / kembali online' : 'Mulai mode lapangan'}</button></div>`;
    }
    function toggleField() {
      if (!navigator.onLine) return showToast('Belum ada sinyal', 'warn');
      if (lsGet('fms_field', false)) { lsSet('fms_field', false); return location.reload(); }
      if (!lsGet('fms_snap', null)) return showToast('Data belum siap, tunggu sebentar', 'warn');
      lsSet('fms_field', true); fieldBar(); showToast('Mode lapangan aktif. Pengisian disimpan di HP.', 'success');
    }
    let flushing = false;
    async function afterCloud() {
      fieldBar();
      if (offline() || !cloudReady) return;
      if (fieldUser()) saveSnapshot();
      if (flushing || !outbox().length) return;
      flushing = true;
      try {
        // Hapus dari antrean hanya bila sudah benar-benar ada di server
        const refs = outbox().map(x => x.tx.tx_ref);
        const { data, error } = await sb.from('fms_transactions').select('data').in('data->>tx_ref', refs);
        if (error) throw error;
        const sent = new Set(data.map(r => r.data.tx_ref));
        outboxSet(outbox().filter(x => !sent.has(x.tx.tx_ref)));
        let changed = false, failed = 0;
        outbox().forEach(item => {
          if (state.transactions.some(t => t.tx_ref === item.tx.tx_ref)) return;
          if (applyFill(item)) changed = true; else failed++;
        });
        if (failed) showToast(`${failed} pengisian belum bisa dikirim (request/tangki berubah). Hubungi Admin.`, 'error');
        if (changed) { saveState(); showToast('Mengirim data lapangan…', 'success'); setTimeout(afterCloud, 4000); }
      } catch (e) { cloudError(e); }
      finally { flushing = false; }
    }
    let snapAt = 0;
    async function saveSnapshot() {
      const pick = ['activeAccountId', 'accounts', 'units', 'tanks', 'schedules', 'sessions', 'roleModules'];
      const snap = Object.fromEntries(pick.map(k => [k, state[k]]));
      const since = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      snap.requests = state.requests.filter(r => String(r.date) >= since);
      snap.transactions = state.transactions.filter(t => String(t.date) >= since);
      if (!lsSet('fms_snap', snap)) return showToast('Penyimpanan HP penuh, mode lapangan tidak siap', 'error');
      if (Date.now() - snapAt < 300000) return; snapAt = Date.now();
      const units = [...new Set(snap.requests.flatMap(r => (r.lines || []).map(l => l.unitCode)))];
      if (!units.length) return;
      const { data } = await sb.from('fms_transactions').select('data').in('data->>unit', units).order('tx_date', { ascending: false }).limit(1000);
      if (data) lsSet('fms_meters', data.map(r => r.data).filter(t => Number(t.hmKm) > 0).map(({ unit, hmKm, date, ts, time }) => ({ unit, hmKm, date, ts, time })));
    }
    function boot() {
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
      window.addEventListener('online', () => { if (!lsGet('fms_field', false) && (!sb || outbox().length)) location.reload(); else fieldBar(); });
      window.addEventListener('offline', fieldBar);
      const snap = lsGet('fms_snap', null);
      if (!offline() || !snap) return startCloud();
      state = normalizeState({ ...structuredClone(EMPTY_STATE), ...snap });
      outbox().forEach(item => { if (!state.transactions.some(t => t.tx_ref === item.tx.tx_ref)) applyFill(item); });
      hideLogin(); renderAll(); showTab('timesheet'); fieldBar();
    }
    if (CLOUD) boot(); else renderAll();
  </script>
<script>
    async function deleteTx(ref) {
      if (!isAdminAcc() || !CLOUD) return;
      const t = state.transactions.find(x => x.tx_ref === ref); if (!t) return;
      if (!confirm(`Hapus transaksi ${ref} (${t.tankId}, ${t.unit}, masuk ${t.litersIn || 0} L, keluar ${t.litersOut || 0} L)?`)) return;
      const id = safeDocId(ref);
      const { data, error } = await sb.from('fms_transactions').delete().eq('id', id).select('id');
      if (error || !data.length) return showToast('Gagal menghapus: ' + (error ? error.message : 'tidak diizinkan'), 'error');
      cloudDocs.transactions.delete(id); applied.transactions.delete(id); histTx.delete(id); balCache = {};
      state.transactions = state.transactions.filter(x => x.tx_ref !== ref);
      if (t.type !== 'IMPORT') {
        const tank = state.tanks.find(x => x.id === t.tankId);
        if (tank) adjustMat(tank, t.material, (Number(t.litersOut) || 0) - (Number(t.litersIn) || 0));
        const r = state.requests.find(x => x.id === t.reqId), l = r && t.type === 'ISSUE' && r.lines.find(x => x.unitCode === t.unit && Number(x.filledLiters) > 0);
        if (l) l.filledLiters = Math.max(0, Number(l.filledLiters) - Number(t.litersOut));
        saveState();
      }
      renderAll(); showToast('Transaksi dihapus', 'success');
    }
    async function deleteRequest(id) {
      if (!isAdminAcc()) return;
      if (CLOUD) {
        const { data, error } = await sb.from('fms_transactions').select('id').eq('data->>reqId', id).limit(1);
        if (error) return cloudError(error);
        if (data.length) return showToast('Hapus dulu transaksi pengisian request ini di Report', 'warn');
      }
      if (!confirm(`Hapus request ${id}?`)) return;
      state.requests = state.requests.filter(r => r.id !== id);
      saveState(); renderAll(); showToast('Request dihapus', 'success');
    }
    let logRows = [];
    const LOG_NAME = { fms_requests: 'request', fms_transactions: 'transaksi', fms_accounts: 'akun', fms_units: 'unit', fms_tanks: 'tangki', fms_timesheets: 'timesheet', fms_schedules: 'rute FT', fms_sessions: 'sesi fuelman', fms_stockreports: 'stock report' };
    function logAction(x) {
      const o = x.old_data || {}, n = x.new_data || {};
      if (x.action === 'DELETE') return 'Hapus ' + LOG_NAME[x.tbl];
      if (x.tbl === 'fms_requests') {
        if (o.status !== n.status) return ({ DRAFT: 'Simpan draft', PENDING_APPROVAL: 'Kirim request', APPROVED: 'Approve request', REJECTED: 'Tolak request', YONYOU_LINKED: 'Input Yonyou (KTU)' })[n.status] || 'Ubah status';
        if (JSON.stringify(o.lines || []).includes('filledLiters') && (n.lines || []).some((l, i) => l.filledLiters !== ((o.lines || [])[i] || {}).filledLiters)) return 'Update liter terisi';
      }
      if (x.tbl === 'fms_transactions') {
        if (x.action === 'INSERT') return n.type === 'ISSUE' ? 'Pengisian fuelman' : n.type === 'TOPUP' ? 'Topup / penerimaan' : 'Tambah transaksi';
        if (o.giNo !== n.giNo) return 'Input GI';
      }
      return (x.action === 'INSERT' ? 'Tambah ' : 'Edit ') + LOG_NAME[x.tbl];
    }
    function logDiff(x) {
      const o = x.old_data, n = x.new_data, short = v => String(typeof v === 'object' ? JSON.stringify(v) : v ?? '-').slice(0, 120);
      if (!o || !n) { const d = o || n; return ['date', 'tankId', 'unit', 'litersIn', 'litersOut', 'status', 'name', 'role'].filter(k => d[k]).map(k => `${k}: ${short(d[k])}`).join(', '); }
      return [...new Set([...Object.keys(o), ...Object.keys(n)])].filter(k => JSON.stringify(o[k]) !== JSON.stringify(n[k])).map(k => `${k}: ${short(o[k])} → ${short(n[k])}`).join('; ');
    }
    async function loadLog() {
      if (!CLOUD || !isAdminAcc()) return;
      const sel = document.getElementById('logUser'), who = sel.value;
      sel.innerHTML = '<option value="">Semua akun</option>' + state.accounts.filter(a => a.email).map(a => `<option value="${esc(a.email.toLowerCase())}">${esc(a.name)}</option>`).join('');
      sel.value = who;
      let q = sb.from('fms_activity_log').select('*').order('id', { ascending: false }).limit(500);
      if (who) q = q.eq('email', who);
      const { data, error } = await q;
      if (error) return cloudError(error);
      logRows = data; renderLog();
    }
    function renderLog() {
      const q = document.getElementById('logQ').value.toLowerCase();
      document.getElementById('logBody').innerHTML = logRows.filter(x => !q || JSON.stringify(x).toLowerCase().includes(q)).map(x => {
        const a = state.accounts.find(v => (v.email || '').toLowerCase() === x.email);
        return `<tr><td class="whitespace-nowrap">${esc(new Date(x.at).toLocaleString('id-ID'))}</td><td>${esc(a ? a.name : x.email || 'SQL Editor')}</td><td>${esc(logAction(x))}</td><td class="font-mono">${esc(x.doc_id)}</td><td class="text-slate-400">${esc(logDiff(x))}</td></tr>`;
      }).join('') || '<tr><td colspan="5">Belum ada log</td></tr>';
    }
  </script>
<script>
    let dashSeq = 0, dashKey = '', dashRef = null, dashStock = [], dashMat = ''; const dCharts = {};
    function dChart(id, type, labels, data, colors) {
      if (dCharts[id]) dCharts[id].destroy();
      dCharts[id] = new Chart(document.getElementById(id), { type, data: { labels, datasets: [{ label: 'Liter', data, backgroundColor: colors }] }, options: { maintainAspectRatio: false, layout: { padding: { top: 16 } }, plugins: { legend: { display: false } } } });
    }
    if (window.Chart) {
      Chart.defaults.color = '#475569'; Chart.defaults.borderColor = '#e2e8f0';
      Chart.register({ id: 'barValue', afterDatasetsDraw(ch) {
        if (ch.canvas.id !== 'fpMonth') return;
        const g = ch.ctx; g.save(); g.fillStyle = '#0f172a'; g.textAlign = 'center';
        g.font = `600 ${ch.width < 500 ? 8 : 11}px Inter, sans-serif`;
        ch.getDatasetMeta(0).data.forEach((bar, i) => { const v = ch.data.datasets[0].data[i]; if (v) g.fillText(Math.round(v).toLocaleString('id-ID'), bar.x, bar.y - 4); });
        g.restore();
      } });
    }
    const dFmt = v => Math.round(v).toLocaleString('id-ID');
    const dSum = (rows, k) => rows.reduce((o, x) => { o[k(x)] = (o[k(x)] || 0) + Number(x.qty); return o; }, {});
    // Bukan konsumsi unit: distribusi ke FT, transfer/mutasi antar tangki, stock awal, atau tujuan = ID tangki
    function isUnitUse(unit) {
      const u = String(unit || '').trim().toUpperCase(), key = v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!u || u === '-' || /DISTRIBUSI|TRANSFER|MUTASI|STOC?K\s*AWAL|TOP\s*UP/.test(u)) return false;
      return !state.tanks.some(t => key(t.id) === key(u));
    }
    function renderStock() {
      const mats = dSum(dashStock.filter(x => Number(x.qty) > 0), x => x.material);
      if (!mats[dashMat]) dashMat = '';
      document.getElementById('dMats').innerHTML = Object.entries(mats).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<button data-m="${esc(m)}" onclick="dashMat = dashMat === this.dataset.m ? '' : this.dataset.m; renderStock()" class="p-2 rounded-lg text-left bg-slate-900 border ${m === dashMat ? 'border-sky-400' : 'border-slate-800'}"><div class="text-slate-400">${esc(m)}</div><div class="font-mono text-emerald-400 text-base font-bold">${dFmt(v)} L</div></button>`).join('') || '<div class="text-slate-500">Tidak ada stock</div>';
      const rows = dashStock.filter(x => x.material === dashMat && Number(x.qty) > 0).sort((a, b) => b.qty - a.qty);
      document.getElementById('dTanks').innerHTML = !dashMat ? '' : `<table class="w-full tbl text-left"><thead><tr><th>Storage</th><th>Nama</th><th class="text-right">Liter</th><th class="text-right">%</th></tr></thead><tbody>${rows.map(x => `<tr><td class="font-mono text-sky-300">${esc(x.tank)}</td><td>${esc((state.tanks.find(t => t.id === x.tank) || {}).name || '')}</td><td class="text-right font-mono">${dFmt(x.qty)}</td><td class="text-right font-mono">${(x.qty / mats[dashMat] * 100).toFixed(1)}%</td></tr>`).join('')}</tbody></table>`;
      const neg = dashStock.filter(x => Number(x.qty) < 0);
      document.getElementById('dNote').textContent = neg.length ? `⚠ Saldo minus, tidak ikut dijumlah (cek stok awal/penerimaan): ${neg.map(x => `${x.tank} ${x.material} ${dFmt(x.qty)} L`).join(', ')}` : '';
      const kpi = document.getElementById('kpiStok'); if (kpi) kpi.textContent = dFmt(Object.values(mats).reduce((a, v) => a + v, 0)) + ' L';
    }
    const monday = iso => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
    // ===== Fuel Primer =====
    let fpData = null, fpRef = null, fpSel = 0;
    const kl = v => (v / 1000).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const isPrimer = t => /primer/i.test(String(t.category || ''));
    // Samakan penulisan devisi yang maksudnya sama (data asli tidak diubah)
    function normDevisi(v) {
      let d = String(v || '').toUpperCase().replace(/\(.*?\)/g, ' ').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim();
      if (!d || d === '-') return 'TANPA DEVISI';
      if (d.length > 30 || /ADJUST|PENERIMAAN|DRAIN|LOADING|FLUSH|GT KE|DIST?SI?TRI|DISTRI|DITSRI|TER GR|CEK ULANG|PEMBELIAN|^(FT|TR|VT|CF|SR)\d/.test(d)) return 'LAINNYA';
      if (/WISEL/.test(d)) return 'WISEL';
      if (/BRIMOB/.test(d)) return 'BRIMOB';
      if (d !== 'GPA') d = d.replace(/ (MNM|GPA)$/, '');
      if (/^(HR|GA|HR[ .\/]?GA)$/.test(d)) return 'HRGA';
      d = d.replace(/NURSERI|NURSEY/g, 'NURSERY').replace(/MEKANIKAL|MEKANIS/g, 'MECHANICAL').replace(/^PLANTING MECHANICAL$/, 'MECHANICAL PLANTING').replace(/ DAN /g, ' & ');
      const map = { 'WS': 'WORKSHOP', 'WORKSOP': 'WORKSHOP', 'WAREHOUSE': 'CENTRAL WAREHOUSE', 'WAREOUSE': 'CENTRAL WAREHOUSE', 'MILL': 'MILLS', 'IRIGASI': 'IRRIGATION', 'IRIGASI AGRI': 'IRRIGATION', 'HSE': 'EHS', 'DORMY': 'DORMITORY', 'DORMI': 'DORMITORY', 'UPKEEP': 'UPKEEP & MANURING', 'MANURING': 'UPKEEP & MANURING', 'UPKEEP MANURING': 'UPKEEP & MANURING', 'IT': 'IT/OT', 'OT': 'IT/OT', 'NURSERY/PLANTING': 'PLANTING/NURSERY' };
      return map[d] || d;
    }
    let devData = null, devYear = 0;
    async function devisiDraw(year, ok, tf, reload) {
      const body = document.getElementById('devBody');
      if (reload || !devData || devYear !== year) {
        const r = await sb.rpc('fms_dash_devisi', { p_year: year });
        if (r.error) { body.innerHTML = `<tr><td colspan="4" class="text-amber-300">Gagal memuat: ${esc(r.error.message)}. Sudah jalankan devisi.sql?</td></tr>`; return; }
        devData = r.data || []; devYear = year;
      }
      const o = {};
      devData.filter(x => ok(x.material) && (tf || !x.transfer)).forEach(x => { const k = normDevisi(x.devisi), v = o[k] = o[k] || [0, 0]; v[1] += Number(x.liters); if (x.bulan === fpSel) v[0] += Number(x.liters); });
      const rows = Object.entries(o).sort((a, b) => b[1][1] - a[1][1]), all = rows.reduce((a, r) => a + r[1][1], 0);
      body.innerHTML = rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="text-right font-mono">${kl(v[0])}</td><td class="text-right font-mono">${kl(v[1])}</td><td class="text-right">${all ? (v[1] / all * 100).toFixed(1) : 0}%</td></tr>`).join('') || '<tr><td colspan="4">Belum ada data.</td></tr>';
      const top = rows.slice(0, 10);
      dChart('devChart', 'bar', top.map(r => r[0]), top.map(r => r[1][1] / 1000), '#0e7490');
    }
    async function yearDraw(reload) {
      const tab = document.getElementById('tab-dashboard');
      if (!CLOUD || !sb || !cloudReady || !window.Chart || tab.classList.contains('hidden')) return;
      const today = getTodayISO(), year = Number(today.slice(0, 4));
      if (!fpSel) fpSel = Number(today.slice(5, 7));
      if (reload || !fpData || fpRef !== balCache) {
        fpRef = balCache;
        const [a, b, c] = await Promise.all([sb.rpc('fms_fuel_year', { p_year: year }), sb.rpc('fms_dash_stock'), sb.from('fms_meta').select('data').eq('id', 'dashboard')]);
        if (a.error || b.error) { document.getElementById('fpInfo').textContent = 'Gagal memuat. Sudah jalankan dashboard.sql?'; return; }
        fpData = { flow: a.data || [], stock: b.data || [] };
        if (c.data && c.data[0]) document.getElementById('fpDead').value = c.data[0].data.dead;
      }
      const ok = m => document.getElementById('fpMat').value === 'all' || /^B(40|50|100)$/i.test(m), tf = document.getElementById('fpTf').checked;
      const flow = fpData.flow.filter(x => ok(x.material)), stock = fpData.stock.filter(x => ok(x.material));
      const names = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const months = names.map((_, i) => flow.filter(x => x.bulan === i + 1 && (tf || !x.transfer)).reduce((a, x) => a + Number(x.liters), 0));
      const total = stock.reduce((a, x) => a + Number(x.qty), 0), dead = (Number(document.getElementById('fpDead').value) || 0) * 1000;
      const days = fpSel === Number(today.slice(5, 7)) ? Number(today.slice(8, 10)) : new Date(year, fpSel, 0).getDate();
      const use = months[fpSel - 1], rate = use / days, usable = Math.max(total - dead, 0);
      document.getElementById('fpInfo').textContent = `Update ${today}`;
      document.getElementById('fpMonths').innerHTML = names.map((n, i) => `<button onclick="fpSel=${i + 1};yearDraw()" class="py-1 rounded border ${fpSel === i + 1 ? 'bg-emerald-600 text-white border-emerald-400' : 'border-slate-700'}">${n}</button>`).join('');
      const byMat = rows => Object.entries(rows.reduce((o, x) => { o[x.material] = (o[x.material] || 0) + Number(x.qty); return o; }, {})).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
      const tag = ([m, v]) => `<span class="px-1.5 py-0.5 rounded bg-slate-800">${esc(m)} <b>${kl(v)}</b></span>`;
      const other = byMat(fpData.stock.filter(x => !ok(x.material)));
      const matSplit = `<div class="flex flex-wrap gap-1 mt-1">${byMat(stock).map(tag).join('')}</div>` + (other.length ? `<div class="flex flex-wrap items-center gap-1 mt-1 text-slate-500">Di luar total: ${other.map(tag).join('')}</div>` : '');
      document.getElementById('fpKpi').innerHTML = [['Total stock', kl(total) + ' KL', `Bisa dipakai ${kl(usable)} KL`], [`Konsumsi ${names[fpSel - 1]}`, kl(use) + ' KL', ''], ['Rata-rata', kl(rate) + ' KL/hari', `${days} hari`], ['Stock coverage', rate ? (total / rate).toFixed(1) + ' hari' : '-', rate ? `Tanpa death stock: ${(usable / rate).toFixed(1)} hari` : '']]
        .map(([t, v, n]) => `<div class="p-2 rounded-lg bg-slate-900 border border-slate-800"><div class="text-slate-400">${t}</div><div class="text-xl font-bold text-white">${v}</div><div class="text-slate-500">${n}</div>${t === 'Total stock' ? matSplit : ''}</div>`).join('');
      const per = {}; stock.forEach(x => per[x.tank] = (per[x.tank] || 0) + Number(x.qty));
      fillSelect('slocMat', [['', 'Ikuti filter atas'], ...[...new Set(fpData.stock.map(x => x.material))].filter(Boolean).sort().map(m => [m, m])], '');
      const sm = document.getElementById('slocMat').value;
      if (sm) { Object.keys(per).forEach(k => delete per[k]); fpData.stock.filter(x => x.material === sm).forEach(x => per[x.tank] = (per[x.tank] || 0) + Number(x.qty)); }
      const tanks = state.tanks.filter(isPrimer).map(t => t.id).sort(), cap = id => Number((state.tanks.find(t => t.id === id) || {}).capacity) || 0;
      const capAll = tanks.reduce((a, t) => a + cap(t), 0);
      document.getElementById('fpTank').innerHTML = tanks.map(t => {
        const v = per[t] || 0, c = cap(t), p = c ? v / c * 100 : null;
        const col = p === null ? '#94a3b8' : p > 100 ? '#7c3aed' : p < 20 ? '#dc2626' : p < 40 ? '#d97706' : '#059669';
        return `<div class="rounded-lg border border-slate-800 bg-white p-2"><div class="flex justify-between gap-1"><b class="font-mono">${esc(t)}</b><b style="color:${col}">${p === null ? '-' : Math.round(p) + '%'}</b></div><div class="h-1.5 my-1 rounded-full bg-slate-800 overflow-hidden"><div style="height:100%;width:${p === null ? 0 : Math.max(0, Math.min(p, 100))}%;background:${col}"></div></div><div class="text-slate-400"><span class="font-mono ${v < 0 ? 'text-rose-300' : 'text-white'}">${kl(v)}</span> / ${c ? kl(c) : 'belum diisi'}</div></div>`;
      }).join('');
      const capStock = tanks.reduce((a, t) => a + (cap(t) ? per[t] || 0 : 0), 0);
      document.getElementById('fpTankSum').textContent = capAll ? `· terisi ${Math.round(capStock / capAll * 100)}% dari ${kl(capAll)} KL` : '';
      dChart('fpMonth', 'bar', names, months.map(v => v / 1000), '#0e7490');
      devisiDraw(year, ok, tf, reload);
      const sl = {}; flow.forEach(x => { const o = sl[x.tank] = sl[x.tank] || [0, 0]; o[x.transfer ? 1 : 0] += Number(x.liters) / 1000; });
      const keys = Object.keys(sl).sort((a, b) => sl[b][0] + sl[b][1] - sl[a][0] - sl[a][1]);
      if (dCharts.fpSloc) dCharts.fpSloc.destroy();
      dCharts.fpSloc = new Chart(document.getElementById('fpSloc'), { type: 'bar', data: { labels: keys, datasets: [{ label: 'Konsumsi', data: keys.map(k => sl[k][0]), backgroundColor: '#0e7490' }, { label: 'Transfer', data: keys.map(k => sl[k][1]), backgroundColor: '#f97316' }] }, options: { maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true } } } });
    }
    async function saveDead() {
      if (isAdminAcc()) await sb.from('fms_meta').upsert({ id: 'dashboard', data: { dead: Number(document.getElementById('fpDead').value) || 0 } });
      yearDraw();
    }
    async function dashLoad() {
      yearDraw();
      const tab = document.getElementById('tab-dashboard');
      if (!CLOUD || !sb || !cloudReady || !window.Chart || tab.classList.contains('hidden')) return;
      const mat = document.getElementById('dMat'), per = document.getElementById('dPer').value, mEl = document.getElementById('dMonth');
      const today = getTodayISO(); if (!mEl.value) mEl.value = today.slice(0, 7);
      const key = [mat.value, per, mEl.value, today].join('|'); if (key === dashKey && dashRef === balCache) { renderStock(); return; } dashKey = key; dashRef = balCache;
      const seq = ++dashSeq;
      const back = n => { const d = new Date(today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
      const [from, to] = { week: [monday(today), today], month: [mEl.value + '-01', mEl.value + '-31'], weekly: [monday(back(77)), today], monthly: [today.slice(0, 4) + '-01-01', today] }[per];
      const mats = [...new Set([...MATERIALS, ...state.transactions.map(txMat)].filter(Boolean))].sort(), keep = mat.value;
      mat.innerHTML = '<option value="">Semua material</option>' + mats.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join(''); mat.value = keep;
      const top = document.getElementById('dTop'); top.innerHTML = '<tr><td colspan="4">Memuat…</td></tr>';
      try {
        const [a, b, tx] = await Promise.all([sb.rpc('fms_dash_stock'), sb.rpc('fms_dash_flow', { p_from: from, p_to: to, p_mat: keep }),
          fetchRows('fms_transactions', null, q => q.gte('tx_date', from).lte('tx_date', to))]);
        if (seq !== dashSeq) return;
        if (a.error || b.error) throw a.error || b.error;
        dashStock = a.data || []; renderStock();
        const t = dSum(b.data || [], x => per === 'monthly' ? x.date.slice(0, 7) : per === 'weekly' ? monday(x.date) : x.date), keys = Object.keys(t).sort();
        dChart('dTrend', 'bar', keys, keys.map(k => t[k]), '#38bdf8');
        const units = {};
        tx.map(r => r.data).filter(x => Number(x.litersOut) > 0 && isUnitUse(x.unit) && (!keep || txMat(x) === keep)).forEach(x => {
          const u = String(x.unit).trim().toUpperCase(), o = units[u] = units[u] || { n: 0, l: 0 }; o.n++; o.l += Number(x.litersOut);
        });
        top.innerHTML = Object.entries(units).sort((x, y) => y[1].l - x[1].l).slice(0, 10).map(([u, o], i) => `<tr><td>${i + 1}</td><td class="font-mono text-sky-300">${esc(u)}</td><td class="text-right font-mono">${o.n}x</td><td class="text-right font-mono">${dFmt(o.l)}</td></tr>`).join('') || '<tr><td colspan="4">Tidak ada pemakaian</td></tr>';
      } catch (e) { if (seq === dashSeq) { dashKey = ''; top.innerHTML = '<tr><td colspan="4">Gagal memuat</td></tr>'; cloudError(e); } }
    }
    function deptLoad() {
      const g = id => document.getElementById(id).value, mat = g('dtlMat');
      const dep = {};
      state.transactions.filter(t => Number(t.litersOut) > 0 && t.date >= g('dtlFrom') && t.date <= g('dtlTo') && (mat === 'ALL' || txMat(t) === mat)).forEach(t => {
        const k = (t.divisi || (state.requests.find(r => r.id === t.reqId) || {}).division || '(kosong)') + '|' + (t.pt || 'GPA');
        dep[k] = (dep[k] || 0) + Number(t.litersOut);
      });
      document.getElementById('dDept').innerHTML = Object.entries(dep).sort((x, y) => y[1] - x[1]).map(([k, v]) => { const [d, pt] = k.split('|'); return `<tr><td>${esc(d)}</td><td>${esc(pt)}</td><td class="text-right font-mono">${Math.round(v).toLocaleString('id-ID')}</td></tr>`; }).join('') || '<tr><td colspan="3">Tidak ada pemakaian</td></tr>';
    }
    function renderVs() {
      const g = id => document.getElementById(id).value, n = v => Math.round(v).toLocaleString('id-ID');
      let req = 0, app = 0, real = 0;
      const rows = state.requests.filter(r => r.date >= g('dtlFrom') && r.date <= g('dtlTo')).flatMap(r => (r.lines || []).map(l => {
        const a = { r, l, d: Number(l.liters) || 0, a: ['REJECTED', 'PENDING'].includes(r.status) ? 0 : Number(l.approvedLiters) || 0, f: Number(l.filledLiters) || 0 };
        req += a.d; app += a.a; real += a.f; return a;
      }));
      document.getElementById('vsSum').textContent = `Diminta ${n(req)} L · Disetujui ${n(app)} L · Realisasi ${n(real)} L${app ? ` (${Math.round(real / app * 100)}%)` : ''}`;
      document.getElementById('vsBody').innerHTML = rows.slice(0, 300).map(x => `<tr><td>${esc(x.r.date)}</td><td class="font-mono">${esc(x.r.id)}</td><td>${esc(x.r.division)}</td><td class="font-mono text-sky-300">${esc(x.l.unitCode)}</td><td class="text-right">${n(x.d)}</td><td class="text-right">${n(x.a)}</td><td class="text-right">${n(x.f)}</td><td class="text-right">${n(Math.max(x.a - x.f, 0))}</td></tr>`).join('') || '<tr><td colspan="8">Tidak ada request di periode ini</td></tr>';
    }
    async function openStock() {
      const el = document.getElementById('stockList'); el.textContent = 'Memuat…';
      document.getElementById('stockDlg').showModal();
      let rows = state.tanks.flatMap(t => tankMats(t).map(m => ({ tank: t.id, material: m, qty: matStock(t, m) }))), note = '';
      if (CLOUD && sb) {
        const { data, error } = await sb.rpc('fms_dash_stock');
        if (error) note = 'Gagal memuat dari server, angka di HP ini mungkin belum terbaru.'; else rows = data;
      }
      el.innerHTML = (note ? `<div class="text-amber-300 mb-1">${note}</div>` : '') + rows.filter(x => Number(x.qty) !== 0).sort((a, b) => String(a.tank).localeCompare(String(b.tank))).map(x => `<div class="flex justify-between border-b border-slate-800 py-1"><span><b class="font-mono text-sky-300">${esc(x.tank)}</b> · ${esc(x.material)}</span><b class="font-mono ${x.qty < 0 ? 'text-rose-300' : 'text-emerald-400'}">${Math.round(x.qty).toLocaleString('id-ID')} L</b></div>`).join('');
    }
    // Paddock Agri → Block LC
    let padMap = null;
    function fillPadLists() {
      const set = (id, arr) => { let d = document.getElementById(id); if (!d) { d = document.createElement('datalist'); d.id = id; document.body.appendChild(d); } d.innerHTML = [...new Set(arr)].sort().map(v => `<option value="${esc(v)}">`).join(''); };
      set('dlPad', Object.keys(padMap || {})); set('dlLc', Object.values(padMap || {}));
    }
    async function loadPaddock() {
      if (padMap || !CLOUD || !sb) return;
      const { data } = await sb.from('fms_meta').select('data').eq('id', 'paddocks');
      if (data && data[0]) { padMap = data[0].data.map; fillPadLists(); }
    }
    function onPaddock(el) {
      const lc = (padMap || {})[el.value.trim().toUpperCase()];
      if (lc) el.closest('tr').querySelector('.line-lc').value = lc;
    }
    async function uploadPaddock(input) {
      const file = input.files[0]; input.value = '';
      if (!file) return;
      if (!CLOUD || !sb || !isAdminAcc()) return showToast('Hanya Admin', 'error');
      const wb = XLSX.read(await file.arrayBuffer()), map = {};
      XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }).forEach(r => {
        const p = String(r.Paddock).trim().toUpperCase(), lc = String(r['Block LC']).trim().toUpperCase();
        if (p && lc && p !== 'UNDEFINED') map[p] = lc;
      });
      const n = Object.keys(map).length;
      if (!n) return showToast('Kolom harus berjudul "Paddock" dan "Block LC"', 'error');
      const { error } = await sb.from('fms_meta').upsert({ id: 'paddocks', data: { map } });
      if (error) return cloudError(error);
      padMap = map; fillPadLists(); showToast(`${n} paddock tersimpan`, 'success');
    }
    // Admin: masukkan file histori. ID tetap (H26-…) sehingga aman diulang bila terputus.
    async function importHistori(input) {
      const file = input.files[0]; input.value = '';
      if (!file) return;
      if (!CLOUD || !sb || !isAdminAcc()) return showToast('Hanya Admin', 'error');
      try {
        const wb = XLSX.read(await file.arrayBuffer()), ws = wb.Sheets.Transaksi_2026;
        if (!ws) return showToast('Sheet Transaksi_2026 tidak ditemukan', 'error');
        const str = v => String(v ?? '').trim(), num = v => Number(v) || 0;
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' }).filter(r => str(r.tx_ref).startsWith('H26-') && typeof r['date*'] === 'number').map(r => {
          const data = { tx_ref: str(r.tx_ref), date: new Date(Math.round((r['date*'] - 25569) * 864e5)).toISOString().slice(0, 10), tankId: str(r['tankId*']), material: str(r['material*']), type: str(r['type*']), divisi: str(r.Devisi), pt: str(r.PT), unit: str(r.unit), zone: str(r.zone), blockLc: str(r.blockLc), hmKm: num(r.hmKm), litersIn: num(r.litersIn), litersOut: num(r.litersOut), yonyouDoc: str(r.yonyouDoc), giNo: str(r.giNo), operator: str(r.Operator), fuelman: str(r.fuelman), shift: str(r.shift), note: str(r.note), imported: 'H2026' };
          if (typeof r.time === 'number') { const m = Math.round((r.time % 1) * 1440); data.time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
          return { id: data.tx_ref, data };
        });
        if (!rows.length || !confirm(`Masukkan ${rows.length.toLocaleString('id-ID')} baris histori? Pastikan SQL hapus histori lama sudah dijalankan.`)) return;
        for (let i = 0; i < rows.length; i += 500) {
          const { error } = await sb.from('fms_transactions').upsert(rows.slice(i, i + 500));
          if (error) throw new Error(`Berhenti di baris ${i + 1}: ${error.message}. Ulangi upload file yang sama.`);
          if (i % 5000 === 0) showToast(`Mengunggah ${i.toLocaleString('id-ID')} / ${rows.length.toLocaleString('id-ID')}`, 'success');
        }
        alert('Selesai. Halaman akan dimuat ulang.'); location.reload();
      } catch (e) { alert(e.message); }
    }
    async function uploadDept(input) {
      const f = input.files[0]; input.value = '';
      if (!f) return; if (!isAdminAcc()) return showToast('Khusus ADMIN', 'error');
      try {
        const wb = XLSX.read(await f.arrayBuffer()), seen = new Map();
        XLSX.utils.sheet_to_json(wb.Sheets.Unit_Departemen || wb.Sheets[wb.SheetNames[0]], { defval: '' }).forEach(r => {
          const unit = String(r['Kode Unit']).trim().toUpperCase(), departemen = String(r['Departemen']).trim(), divisi = String(r['Divisi']).trim();
          if (unit && (departemen || divisi)) seen.set(unit, { unit, departemen, divisi });
        });
        const rows = [...seen.values()]; if (!rows.length) return showToast('Kolom Departemen/Divisi masih kosong', 'warn');
        const { error } = await sb.from('fms_unit_dept').upsert(rows); if (error) throw error;
        deptLoad(); showToast(rows.length + ' unit tersimpan', 'success');
      } catch (e) { cloudError(e); }
    }
  </script>
</body>
</html>

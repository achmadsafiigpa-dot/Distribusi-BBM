// Cache tampilan aplikasi agar bisa dibuka tanpa sinyal. Data Supabase tidak di-cache.
const C = 'fms-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.allSettled(
  ['./', 'index.html', 'supabase-config.js'].map(u => c.add(u))
  .concat(['https://cdn.tailwindcss.com', 'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js', 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js']
  .map(u => fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r))))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url), own = u.origin === location.origin;
  if (q.method !== 'GET' || !(own || /cdn\.(tailwindcss|jsdelivr)/.test(u.host))) return;
  const net = () => fetch(q).then(r => { if (r.ok || r.type === 'opaque') { const x = r.clone(); caches.open(C).then(c => c.put(q, x)); } return r; });
  const hit = () => caches.match(q, { ignoreSearch: own });
  e.respondWith(own ? net().catch(hit) : hit().then(r => r || net()));
});

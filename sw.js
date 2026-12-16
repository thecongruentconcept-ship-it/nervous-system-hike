// The Nervous System Hike: offline cache. Bump V on every release.
const V='nsh-2026-12-16a';
const FILES=['/','/index.html','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 // Network first for the page so updates show up; cache as fallback offline.
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{
  // Only a real, successful copy of the app page may replace the offline copy (NSH-003):
  // never an error page (404/500), a redirect, another file opened in the tab, or a non-HTML answer.
  const p=new URL(r.url).pathname,ct=res.headers.get('content-type')||'';
  if(res.ok&&res.status===200&&res.type==='basic'&&!res.redirected&&(p==='/'||p==='/index.html')&&ct.includes('text/html')){const cp=res.clone();caches.open(V).then(c=>c.put('/index.html',cp))}
  return res}).catch(()=>caches.match('/index.html')));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r)));
});

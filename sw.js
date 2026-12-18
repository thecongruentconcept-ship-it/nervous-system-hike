/* The Nervous System Hike service worker (R3, Dec 16 2026).
   Site at /, app at /app/. Pages are network-first with an offline copy; static files are cache-first.
   NSH-003: only a real, successful HTML copy of a known page may become an offline copy: never an error page,
   a redirect, another file opened in the tab, or a non-HTML answer. */
const V='nsh-2026-12-17-simple';
const PAGES=['/','/index.html','/app/','/app/index.html','/science/','/science/index.html','/starter-pack/','/starter-pack/index.html'];
const SHELL=['/index.html','/app/index.html','/assets/site.css','/assets/fonts.css','/assets/fonts/inter-latin-400-normal.woff2','/assets/fonts/inter-latin-600-normal.woff2','/assets/fonts/inter-latin-700-normal.woff2','/assets/peaks.webp','/manifest.webmanifest','/icon-192.png','/icon-512.png','/apple-touch-icon.png'];
const keyOf=p=>p.endsWith('/')?p+'index.html':p;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 if(r.mode==='navigate'){
  const p=u.pathname,k=keyOf(p),fallback=p.startsWith('/app')?'/app/index.html':'/index.html';
  e.respondWith(fetch(r).then(res=>{const ct=res.headers.get('content-type')||'';
   if(res.ok&&res.status===200&&res.type==='basic'&&!res.redirected&&PAGES.includes(p)&&ct.includes('text/html')){const cp=res.clone();caches.open(V).then(c=>c.put(k,cp))}
   return res}).catch(()=>caches.match(PAGES.includes(p)?k:fallback).then(m=>m||caches.match(fallback))));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r)));
});

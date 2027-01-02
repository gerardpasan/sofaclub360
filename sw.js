// SofaClub360. Sube VERSION a la vez que la de app.js, index.html (?v=) y novedades.json.
const VERSION='1.5.0',CACHE='sofaclub360-'+VERSION,CARTELES='sofaclub360-carteles';
const V='?v='+VERSION;
const CORE=['./','app.css'+V,'app.js'+V,'ejemplo.js'+V,'aviso360.js'+V,'privacidad360.js'+V,'uso360.js'+V,'saludos.js'+V,'saludo360.js'+V,'premios.js'+V,'qr.js'+V,'colores360.js'+V,'saludo360.css'+V,'logo.svg','novedades.json','manifest.webmanifest','tmdb.svg','fuentes/figtree.woff2','fuentes/bricolage.woff2','icon-192.png','icon-512.png','maskable-192.png','maskable-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>null)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('sofaclub360-')&&k!==CACHE&&k!==CARTELES).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function cartel(r){
  const c=await caches.open(CARTELES),hit=await c.match(r);if(hit)return hit;
  const res=await fetch(r);
  if(res.ok||res.type==='opaque'){await c.put(r,res.clone());const ks=await c.keys();for(const k of ks.slice(0,Math.max(0,ks.length-200)))await c.delete(k)}
  return res;
}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.hostname==='image.tmdb.org'){e.respondWith(cartel(r));return}
  if(u.origin!==location.origin)return;
  if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put('./',cp))}return res}).catch(()=>caches.match('./')));return}
  e.respondWith(caches.open(CACHE).then(c=>c.match(r)).then(hit=>hit||fetch(r)));
});

// Avisos: solo llegan a quien los enciende. El destino siempre es una pantalla de la app.
const ruta=u=>/^\/\?ir=[a-z]{3,12}$/.test(u)?'.'+u:'./';
self.addEventListener('push',e=>{let d={};try{d=e.data.json()||{}}catch(x){}
  e.waitUntil(self.registration.showNotification(String(d.title||'SofaClub360').slice(0,160),{body:String(d.body||'').slice(0,300),tag:String(d.tag||'sc360').slice(0,60),icon:'icon-192.png',lang:'es',data:{url:ruta(d.url)}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL(ruta('/'+String((e.notification.data||{}).url||'').replace(/^\.?\//,'')),self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{for(const c of l){try{const w=await c.focus();await w.navigate(u);return}catch(x){}}return self.clients.openWindow(u)}))});

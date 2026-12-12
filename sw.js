// Deja la app guardada en el móvil: primero intenta la red (para recibir cambios) y, si no hay, usa la copia
const C='paso-v1';
const FILES=['./','index.html','config.js','manifest.webmanifest','fonts/archivo.woff2','fonts/marker.woff2','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith((async()=>{const c=await caches.open(C);
try{const net=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no(new Error('lento')),3500))]);if(net&&net.ok)c.put(r,net.clone());return net}
catch(err){return (await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?(await c.match('index.html'))||Response.error():Response.error())}})())});

// Service worker agresif & tanpa versi: selalu ambil versi terbaru dari jaringan, cache hanya cadangan offline.
// Tidak perlu diubah saat file lain berubah — cukup deploy ulang. Update aktif langsung (skipWaiting + clients.claim).
const V='wa-user-runtime-2',CORE=['./','./index.html','./chat.html','./pembaruan.html','./komunitas.html','./panggilan.html','./anda.html','./room.html','./lab.html','./css/base.css','./css/app.css','./css/room.css','./css/camera.css','./js/icons.js','./js/config.js','./js/base.js','./js/core.js','./js/call-popup.js','./js/call.js','./js/auth.js','./js/chat-list.js','./js/room.js','./js/camera.js','./js/demo-room.js','./js/settings.js','./js/demo.js','./js/lab.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon.svg','./icons/chat-bg.svg','./icons/logo-glyph-green.svg'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);await Promise.allSettled(CORE.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>r.ok&&c.put(u,r))));await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const k=await caches.keys();await Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)));await self.clients.claim()})())});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
// Aset same-origin: network-first (no-store); request Supabase/cross-origin tidak disentuh.
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith((async()=>{try{const x=await fetch(r,{cache:'no-store'});if(x&&x.ok){const c=x.clone();caches.open(V).then(h=>h.put(r,c)).catch(()=>{})}return x}
  catch(err){const hit=await caches.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await caches.match('./chat.html'):null);if(hit)return hit;return new Response('Offline',{status:503,statusText:'Offline'})}})())});
// Push foreground diteruskan ke UI; background ditampilkan oleh OS.
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{d={title:'WhatsApp',body:e.data?e.data.text():''}}
 e.waitUntil((async()=>{const cs=await clients.matchAll({type:'window',includeUncontrolled:true});
  const focused=cs.find(c=>c.visibilityState==='visible'&&c.focused);
  if(focused){focused.postMessage({type:'push',payload:d});return}
  try{if(self.navigator.setAppBadge&&d.data&&d.data.badge!=null){if(d.data.badge>0)await self.navigator.setAppBadge(d.data.badge);else await self.navigator.clearAppBadge()}}catch{}
  await self.registration.showNotification(d.title||'WhatsApp',{body:d.body||'',tag:d.tag,renotify:false,requireInteraction:!!d.requireInteraction,vibrate:(d.data&&d.data.type==='call')?[500,300,500,300,500]:undefined,icon:'icons/icon-192.png',badge:'icons/icon-monochrome-192.png',data:d.data||{}})})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const d=e.notification.data||{},cid=d.conversation_id;
 e.waitUntil((async()=>{const cs=await clients.matchAll({type:'window',includeUncontrolled:true});
  for(const c of cs){if('focus'in c){await c.focus();if(cid&&d.type!=='call')c.postMessage({chat:cid});return}}
  await clients.openWindow(cid?'./room.html?c='+encodeURIComponent(cid):'./')})())});

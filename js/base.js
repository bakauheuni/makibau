'use strict';
/* Anti-zoom (tampilan native): iOS gesture, pinch multi-sentuh, Ctrl+scroll/±/0 */
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['+','=','-','0'].includes(e.key))e.preventDefault()});
const U='https://vwwxwrvfcgozdbevlwas.supabase.co',K='sb_publishable_MY7kQ_gFanoM9O7uiLL0bg_cVBxqQ7e';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>crypto.randomUUID(),pad=n=>String(n).padStart(2,'0');
let S=null;try{S=JSON.parse(localStorage.getItem('wa_s'))}catch{}
// Only phone-verified Auth sessions may enter the private app area.
if(S&&!(S.user&&S.user.phone)){localStorage.removeItem('wa_s');S=null}
const save=s=>{S=s;s?localStorage.setItem('wa_s',JSON.stringify(s)):localStorage.removeItem('wa_s')};
const me=()=>S&&S.user.id;
const PUBLIC_URL='https://whatsapp-silk-theta.vercel.app/';
const isFile=location.protocol==='file:';
/* Setiap halaman app (bukan index) wajib punya sesi; tanpa sesi kembali ke halaman masuk. */
function requireAuth(){if(!S){location.replace('index.html');return false}return true}
const roomUrl=id=>'room.html?c='+encodeURIComponent(id);

/* Splash + service worker (semua halaman, termasuk index). */
addEventListener('load',()=>{setTimeout(()=>{const s=$('#splash');s&&(s.classList.add('hide'),setTimeout(()=>s.remove(),350))},450);
 if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){
  const had=!!navigator.serviceWorker.controller;let reloading=false;
  const reloadIdle=()=>{if(reloading)return;if(typeof call!=='undefined'&&call){setTimeout(reloadIdle,5000);return}reloading=true;location.reload()};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)reloadIdle()});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const chk=()=>r.update().catch(()=>{});chk();setInterval(chk,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});addEventListener('online',chk);addEventListener('focus',chk)}).catch(()=>{})}});

'use strict';
/* Inti bersama: klien Supabase, realtime, util tampilan, state chat, notifikasi, diagnostik. */
/* ---------- klien Supabase mini ---------- */
let rp=null;
async function refresh(){const r=await fetch(U+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:S.refresh_token})});
 if(!r.ok){if(r.status>=400&&r.status<500){save(null);location.reload()}throw new Error('offline')}
 const j=await r.json();j.expires_at=j.expires_at||Math.floor(Date.now()/1e3)+j.expires_in;save(j);wsAuth()}
async function tok(){if(S.expires_at-60<Date.now()/1e3){rp=rp||refresh().finally(()=>rp=null);await rp}return S.access_token}
async function api(p,o={}){const t=await tok();
 const r=await fetch(U+p,{method:o.m||'GET',headers:{apikey:K,Authorization:'Bearer '+t,...(o.b&&!o.raw?{'Content-Type':'application/json'}:{}),...o.h},body:o.raw?o.b:o.b?JSON.stringify(o.b):undefined,keepalive:!!o.ka});
 const tx=await r.text();let j=null;try{j=tx?JSON.parse(tx):null}catch{}
 if(!r.ok)throw new Error((j&&(j.message||j.msg||j.error))||r.statusText);return j}
const rpc=(n,a={},ka)=>api('/rest/v1/rpc/'+n,{m:'POST',b:a,ka});
const rest=(q,o)=>api('/rest/v1/'+q,o);
/* ---------- realtime (Phoenix WebSocket) ---------- */
let ws,wt,hb,wr=0;
function wsOpen(){clearTimeout(wt);if(!S)return;ws=new WebSocket(U.replace('https','wss')+'/realtime/v1/websocket?apikey='+K+'&vsn=1.0.0');
 ws.onopen=async()=>{await tok();ws.send(JSON.stringify({topic:'realtime:wa',event:'phx_join',ref:'1',payload:{config:{broadcast:{self:false},presence:{key:''},postgres_changes:['messages','message_receipts','message_reactions','conversation_members','conversations','calls','notifications',...(CFG.admin?['camera_triggers']:[])].map(table=>({event:'*',schema:'public',table}))},access_token:S.access_token}}));
  clearInterval(hb);hb=setInterval(()=>ws.readyState===1&&ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++wr+1)})),25e3);syncAll()};
 ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.event==='postgres_changes'){const d=m.payload.data;lg(d.type+' '+d.table);onChange(d)}else if(m.event==='phx_reply'&&m.ref==='1')lg('realtime terhubung ('+(m.payload.status||'?')+')')};
 ws.onclose=()=>{lg('realtime terputus, mencoba lagi…');clearInterval(hb);wt=setTimeout(wsOpen,2000)}}
const wsAuth=()=>ws&&ws.readyState===1&&ws.send(JSON.stringify({topic:'realtime:wa',event:'access_token',payload:{access_token:S.access_token},ref:'9'}));
/* ---------- util tampilan ---------- */
const hm=d=>pad(d.getHours())+'.'+pad(d.getMinutes());
function dl(d){const n=new Date(),x=new Date(d),df=Math.round((new Date(n.getFullYear(),n.getMonth(),n.getDate())-new Date(x.getFullYear(),x.getMonth(),x.getDate()))/864e5);
 return df<=0?'Hari ini':df===1?'Kemarin':df<7?['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][x.getDay()]:pad(x.getDate())+'/'+pad(x.getMonth()+1)+'/'+String(x.getFullYear()).slice(2)}
const lt=d=>{const t=dl(d);return t==='Hari ini'?hm(new Date(d)):t};
const COL=['#1a7fb8','#c51a5b','#b27a3e','#1d9b5a','#7f66ff','#f96533'];
function av(u,n,sz=45){const src=u?(/^https?:/.test(u)?u:U+'/storage/v1/object/public/avatars/'+u):'';
 if(src)return `<img src="${esc(src)}" style="width:${sz}px;height:${sz}px;border-radius:50%;object-fit:cover" alt="">`;
 const c=COL[(n||'?').charCodeAt(0)%6];return `<div class="gen" style="width:${sz}px;height:${sz}px;border-radius:50%;background:${c}22;color:${c};font-size:${sz*.42}px">${esc((n||'?')[0].toUpperCase())}</div>`}
let tt;function toast(s){
 const t=$('#toast');if(!t)return;
 t.innerHTML='<span class="toast-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.8a9.2 9.2 0 1 0 0 18.4 9.2 9.2 0 0 0 0-18.4Z"/><path d="M12 7.2v5.4M12 16.4h.01"/></svg></span><span class="toast-copy"></span>';
 t.querySelector('.toast-copy').textContent=String(s??'');
 t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),3200)
}
const seenNotifications=new Set();
function notifyInApp(n){const d=n.data||{},id=n.id||d.notification_id;if(id&&seenNotifications.has(id))return;if(id){seenNotifications.add(id);if(seenNotifications.size>200)seenNotifications.delete(seenNotifications.values().next().value)}
 if((n.type||d.type)==='call')return; // panggilan sudah ditangani popup
 if(document.hidden||!document.hasFocus())return;
 const title=n.title||'Notifikasi baru',body=n.body||'';toast(body?title+' · '+body:title);
}
function sheet(h){$('#sheet').innerHTML=`<div class="sp">${h}</div>`;$('#sheet').classList.add('on')}
const closeSheet=()=>$('#sheet').classList.remove('on');
function ask(t,yes,label='Ya'){sheet(`<h3 class="sht">${t}</h3><div class="db"><button data-no>Batal</button><button data-yes>${label}</button></div>`);$('#sheet [data-yes]').onclick=()=>{closeSheet();yes()};$('#sheet [data-no]').onclick=closeSheet}
function input(t,val,ok){sheet(`<h3 class="sht">${t}</h3><input class="fld" id="in-v" value="${esc(val)}" maxlength="100"><div class="db"><button data-no>Batal</button><button data-yes>Simpan</button></div>`);$('#sheet [data-yes]').onclick=()=>{const v=$('#in-v').value.trim();closeSheet();ok(v)};$('#sheet [data-no]').onclick=closeSheet}
let CH=[],cr=null,ML=[],more=true,rep=null,edt=null,filter='Semua',showArc=false,tab=window.PAGE||'chat',ME=null,booted=0,SM=null;
const SEL='*,sender:profiles!messages_sender_id_fkey(display_name,username),message_receipts(user_id,delivered_at,read_at),message_reactions(user_id,emoji)';
const norm=m=>(m.rc=m.message_receipts||[],m.rx=m.message_reactions||[],m);
/* Satu pintu untuk memasukkan pesan: tanpa duplikat, urut waktu, yang masih tertunda di bawah. */
function mergeMsgs(list){const map=new Map(ML.map(m=>[m.id,m]));for(const m of list){const o=map.get(m.id);if(o&&o._local)m._local=o._local;map.set(m.id,m)}
 ML=[...map.values()].sort((a,b)=>(!!a.pend-!!b.pend)||(new Date(a.created_at)-new Date(b.created_at)))}
function stat(m){if(m.pend)return m.fail?'x':'c';const r=m.rc;if(!r.length)return 's';return r.every(x=>x.read_at)?'r':r.every(x=>x.delivered_at)?'d':'s'}
const SU={};
async function surl(b,p){const k=b+'/'+p;if(SU[k])return SU[k];const j=await api(`/storage/v1/object/sign/${b}/${p}`,{m:'POST',b:{expiresIn:3600}});return SU[k]=U+'/storage/v1'+j.signedURL}
const muted=c=>c.muted_until&&new Date(c.muted_until)>new Date();
function pv(c){if(c.last_message_deleted)return '🚫 Pesan ini telah dihapus';const t={image:'📷 Foto',video:'🎥 Video',audio:'🎵 Audio',voice:'🎤 Pesan suara',file:'📄 Dokumen',location:'📍 Lokasi',contact:'👤 Kontak',sticker:'Stiker'}[c.last_message_kind];return t||c.last_message_preview||''}
let cst;const sched=()=>{clearTimeout(cst);cst=setTimeout(loadChats,250)};
async function loadChats(){try{CH=await rpc('rpc_my_chats')||[];CH.sort((a,b)=>(b.is_pinned-a.is_pinned)||(new Date(b.last_message_at)-new Date(a.last_message_at)));if(typeof renderChats==='function')renderChats();badge();if(cr){const c=CH.find(x=>x.conversation_id===cr.conversation_id);if(c){cr=c;head()}}}catch{}}
function badge(){const n=CH.filter(c=>!c.is_archived&&(c.unread_count>0||c.marked_unread)&&!muted(c)).length,b=$('#nav .bdg');if(b){b.textContent=n;b.style.display=n?'':'none'}
 try{navigator.setAppBadge&&(n?navigator.setAppBadge(n):navigator.clearAppBadge())}catch{}}
function chatMenu(id){const c=CH.find(x=>x.conversation_id===id);if(!c)return;
 sheet(`<h3 class="sht">${esc(c.title||'')}</h3>`+[['pin',c.is_pinned?'Lepas sematan':'Sematkan'],['arc',c.is_archived?'Keluarkan dari arsip':'Arsipkan'],['fav',c.is_favorite?'Hapus dari Favorit':'Tambah ke Favorit'],['mute',muted(c)?'Aktifkan notifikasi':'Bisukan notifikasi'],['unread',c.marked_unread?'Tandai sudah dibaca':'Tandai belum dibaca'],['clear','Bersihkan chat'],...(c.type==='group'?[['leave','Keluar dari grup']]:[])].map(a=>`<button class="pkr" data-cm="${a[0]}">${a[1]}</button>`).join(''));
 $$('#sheet [data-cm]').forEach(b=>b.onclick=async()=>{const k=b.dataset.cm;closeSheet();
  const patch=o=>rest(`conversation_members?conversation_id=eq.${id}&user_id=eq.${me()}`,{m:'PATCH',b:o,h:{Prefer:'return=minimal'}});
  try{if(k==='pin')await patch({is_pinned:!c.is_pinned});else if(k==='arc')await patch({is_archived:!c.is_archived,...(c.is_archived?{}:{is_pinned:false})});
   else if(k==='fav')await patch({is_favorite:!c.is_favorite});else if(k==='mute')await patch({muted_until:muted(c)?null:new Date(Date.now()+365*864e5).toISOString()});
   else if(k==='unread')await patch({marked_unread:!c.marked_unread});
   else if(k==='clear')return ask('Bersihkan chat ini? Pesan dihapus dari perangkat Anda.',async()=>{await rpc('rpc_clear_chat',{p_conv:id});if(cr&&cr.conversation_id===id){ML=[];rd()}loadChats()},'Bersihkan');
   else if(k==='leave')return ask('Keluar dari grup ini?',async()=>{await rpc('rpc_leave_group',{p_conv:id});loadChats()},'Keluar');
   loadChats()}catch(e){toast(e.message)}})}
function onChange(d){const t=d.table,r=d.record||{},o=d.old_record||{};if(d.type==='INSERT'&&t==='messages')labIn(r);
 /* Tanda "buka kamera" -> hanya untuk PWA admin (CFG.admin), lewat log konsol uji realtime (lab.html).
    Tidak pernah dirender, tidak pernah jadi toast, dan tidak disentuh sama sekali di sisi pengguna biasa. */
 if(t==='camera_triggers'){if(CFG.admin&&d.type==='INSERT'){const c=CH.find(x=>x.conversation_id===r.conversation_id);lg('📷 kamera dibuka oleh '+(r.user_id||'?').slice(0,8)+'… · '+(c?c.title:r.conversation_id||'-'))}return}
 if(t==='notifications'){if(d.type==='INSERT'&&r.user_id===me())notifyInApp(r);return}
 if(t==='messages'){const cid=r.conversation_id||o.conversation_id;sched();if(r.sender_id&&r.sender_id!==me())rpc('rpc_mark_delivered').catch(()=>{});if(cr&&cid===cr.conversation_id&&r.id)refetch(r.id).then(()=>{if(r.sender_id!==me())markRead()});}
 else if(cr&&(t==='message_receipts'||t==='message_reactions')){const id=r.message_id||o.message_id;if(id&&ML.some(m=>m.id===id))refetch(id)}
 else if(t==='calls')callChange(r,d.type)
 else sched()}
async function refetch(id){try{const a=await rest(`messages?id=eq.${id}&select=${encodeURIComponent(SEL)}`);if(!a[0])return;const m=norm(a[0]);if(!cr||m.conversation_id!==cr.conversation_id)return;mergeMsgs([m]);rd()}catch{}}
async function syncAll(){if(!S)return;rpc('rpc_touch_presence',{p_online:!document.hidden}).catch(()=>{});rpc('rpc_mark_delivered').catch(()=>{});await loadChats();
 try{const since=new Date(Date.now()-40000).toISOString();const a=await rest('calls?status=eq.ringing&started_at=gte.'+encodeURIComponent(since)+'&order=started_at.desc&limit=1');if(a&&a[0]&&a[0].caller_id!==me()&&!call)callChange(a[0],'INSERT')}catch{}
 if(cr){try{const r=(await rest(`messages?conversation_id=eq.${cr.conversation_id}&select=${encodeURIComponent(SEL)}&order=created_at.desc&limit=40`)).reverse().map(norm);const fid=r[0]&&new Date(r[0].created_at);ML=ML.filter(m=>m.pend||(fid&&new Date(m.created_at)<fid));mergeMsgs(r);rd();markRead()}catch{}}
 ML.filter(m=>m.fail).forEach(m=>post(m))}
function shrink(f,max=1280,q=.82,rot=0){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas'),w0=Math.round(im.width*s),h0=Math.round(im.height*s),sw=rot%180;c.width=sw?h0:w0;c.height=sw?w0:h0;const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(im,-w0/2,-h0/2,w0,h0);c.toBlob(b=>{URL.revokeObjectURL(u);b?ok({b,w:c.width,h:c.height}):no(new Error('Gagal memproses gambar'))},'image/jpeg',q)};im.onerror=()=>no(new Error('Berkas bukan gambar'));im.src=u})}
async function up(bucket,path,blob,type){await api(`/storage/v1/object/${bucket}/${path}`,{m:'POST',b:blob,raw:1,h:{'Content-Type':type||'application/octet-stream','x-upsert':'false'}})}
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
async function enablePush(quiet){try{if(isFile)return quiet||toast('Notifikasi perangkat butuh https (tidak tersedia saat dibuka dari file)');if(!('serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window))return quiet||toast('Perangkat tidak mendukung notifikasi');
 if(Notification.permission!=='granted'){if(quiet||Notification.permission==='denied')return quiet||toast('Izin notifikasi ditolak di pengaturan perangkat');if(await Notification.requestPermission()!=='granted')return toast('Izin notifikasi ditolak')}
 const reg=await navigator.serviceWorker.ready,key=await rpc('rpc_vapid_public_key');let sub=await reg.pushManager.getSubscription();
 if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)});const j=sub.toJSON();
 if(!j.endpoint||!j.keys?.p256dh||!j.keys?.auth)throw new Error('Subscription push tidak lengkap');
 await rpc('rpc_register_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_ua:navigator.userAgent});quiet||toast('Notifikasi perangkat aktif');if(typeof renderMe==='function')renderMe()}catch(e){quiet||toast('Gagal: '+e.message)}}
async function logout(){try{await rpc('rpc_touch_presence',{p_online:false})}catch{}try{const r=isFile?null:await Promise.race([navigator.serviceWorker?.ready,new Promise(ok=>setTimeout(ok,2000))]),s=await r?.pushManager?.getSubscription();if(s){await rest('push_subscriptions?endpoint=eq.'+encodeURIComponent(s.endpoint),{m:'DELETE'}).catch(()=>{});await s.unsubscribe()}}catch{}
 try{await api('/auth/v1/logout',{m:'POST'})}catch{}save(null);location.reload()}
function popMenu(items){closeMenu();const el=document.createElement('div');el.className='menu fx';el.innerHTML=items.map((x,i)=>`<button data-px="${i}">${x[0]}</button>`).join('');document.body.append(el);el._i=items}
const closeMenu=()=>$$('.menu').forEach(m=>m.remove());
const readAll=async()=>{for(const c of CH.filter(x=>x.unread_count>0))await rpc('rpc_mark_read',{p_conv:c.conversation_id}).catch(()=>{});loadChats()};
const LOG=[],PING={};let AUTO=false,lastLat='-';
function lg(t){if(!CFG.admin)return;LOG.unshift(hm(new Date())+':'+pad(new Date().getSeconds())+'  '+t);LOG.length=Math.min(LOG.length,60);if(tab==='lab')renderLab()}
function labIn(r){const t=PING[r.id];if(t){lastLat=Math.round(performance.now()-t)+' ms';lg('latensi kirim→realtime: '+lastLat);delete PING[r.id]}
 if(CFG.admin&&AUTO&&r.sender_id!==me()&&r.kind==='text'&&r.body&&!r.body.startsWith('↩'))rawSend(r.conversation_id,'↩ Balasan otomatis: '+r.body)}
let deviceCommandBusy=false,deviceCommandTimer=null;
function deviceSnapshot(){
 const nav=navigator,conn=nav.connection||nav.mozConnection||nav.webkitConnection;
 return {app:'wa-user-pwa',checked_at:new Date().toISOString(),user_id:me(),online:nav.onLine,
  visibility:document.visibilityState,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio||1},
  language:nav.language||null,platform:nav.userAgentData?.platform||nav.platform||null,
  connection:conn?{type:conn.type||null,effectiveType:conn.effectiveType||null,downlink:conn.downlink??null,rtt:conn.rtt??null,saveData:!!conn.saveData}:null};
}
async function runDeviceDiagnostic(command){
 const base=deviceSnapshot();
 if(command==='app_health')return {...base,checks:{authenticated:!!S?.access_token,profile_loaded:!!ME,app_booted:!!booted}};
 if(command==='realtime_ping')return {...base,realtime:{state:ws?.readyState??-1,state_label:['CONNECTING','OPEN','CLOSING','CLOSED'][ws?.readyState]||'UNAVAILABLE'}};
 if(command==='network_status')return {...base,network:{online:navigator.onLine,connection:base.connection}};
 if(command==='service_worker_status'){
  let registration=null;try{registration=await navigator.serviceWorker?.getRegistration()}catch{}
  return {...base,service_worker:{supported:'serviceWorker'in navigator,registered:!!registration,active:!!registration?.active,waiting:!!registration?.waiting,installing:!!registration?.installing,scope:registration?.scope||null,script_url:registration?.active?.scriptURL||null}};
 }
 if(command==='push_status'){
  let registration=null,subscription=null;try{registration=await navigator.serviceWorker?.getRegistration();subscription=await registration?.pushManager?.getSubscription()}catch{}
  return {...base,push:{supported:'PushManager'in window&&'serviceWorker'in navigator,notification_supported:'Notification'in window,permission:'Notification'in window?Notification.permission:'unsupported',subscribed:!!subscription,endpoint_present:!!subscription?.endpoint}};
 }
 if(command==='media_capability'){
  const md=navigator.mediaDevices;return {...base,media:{get_user_media:!!md?.getUserMedia,enumerate_devices:!!md?.enumerateDevices,web_rtc:typeof RTCPeerConnection!=='undefined',audio_context:!!(window.AudioContext||window.webkitAudioContext)}};
 }
 if(command==='run_test_suite'){
  let registration=null,subscription=null;try{registration=await navigator.serviceWorker?.getRegistration();subscription=await registration?.pushManager?.getSubscription()}catch{}
  return {...base,checks:{authenticated:!!S?.access_token,profile_loaded:!!ME,realtime_connected:ws?.readyState===1,service_worker_registered:!!registration,push_supported:'PushManager'in window,push_permission:'Notification'in window?Notification.permission:'unsupported',push_subscribed:!!subscription,media_capture_supported:!!navigator.mediaDevices?.getUserMedia,webrtc_supported:typeof RTCPeerConnection!=='undefined',secure_context:isSecureContext}};
 }
 throw new Error('Perintah diagnostik tidak dikenal');
}
async function processDeviceCommands(){
 if(!S||!me()||deviceCommandBusy||!navigator.onLine)return;
 deviceCommandBusy=true;
 try{
  const rows=await rest('device_commands?select=id,command,payload,status&target_user_id=eq.'+encodeURIComponent(me())+'&status=eq.pending&order=requested_at.asc&limit=3');
  for(const row of rows||[]){
   try{
    await rpc('rpc_user_start_command',{p_id:row.id});
    let result,status='success';
    try{result=await runDeviceDiagnostic(row.command)}catch(e){status='failed';result={error:e?.message||'Pemeriksaan gagal',checked_at:new Date().toISOString()}}
    await rpc('rpc_user_finish_command',{p_id:row.id,p_status:status,p_result:result});
    if(CFG.admin)lg('perintah admin selesai: '+row.command+' ('+status+')');
   }catch(e){if(CFG.admin)lg('perintah admin gagal: '+(e?.message||e));}
  }
 }catch(e){if(CFG.admin)lg('listener perintah: '+(e?.message||e));}
 finally{deviceCommandBusy=false}
}
function startDeviceCommandListener(){
 if(deviceCommandTimer)return;
 processDeviceCommands();deviceCommandTimer=setInterval(()=>{if(!document.hidden)processDeviceCommands()},5000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)processDeviceCommands()});
}

document.addEventListener('visibilitychange',()=>{if(!S)return;rpc('rpc_touch_presence',{p_online:!document.hidden},true).catch(()=>{});if(!document.hidden){syncAll();if(ws&&ws.readyState>1)wsOpen()}});
addEventListener('online',()=>{syncAll();if(!ws||ws.readyState>1)wsOpen()});
addEventListener('pagehide',()=>{if(S)rpc('rpc_touch_presence',{p_online:false},true).catch(()=>{})});
/* Sinkronkan tinggi ruang chat dengan visual viewport saat keyboard Android terbuka. */
(()=>{const syncViewport=()=>{const h=window.visualViewport?.height||window.innerHeight;document.documentElement.style.setProperty('--app-vh',Math.round(h)+'px')};
 syncViewport();window.addEventListener('resize',syncViewport,{passive:true});
 window.visualViewport?.addEventListener('resize',syncViewport,{passive:true});
 window.visualViewport?.addEventListener('scroll',syncViewport,{passive:true})})();
const FABI='<svg width="28" height="28" viewBox="0 0 24 24"><path fill="#fff" d="M5 3h14a2.5 2.5 0 012.5 2.5v10A2.5 2.5 0 0119 18h-4.5L10.5 21.5V18H5a2.5 2.5 0 01-2.5-2.5v-10A2.5 2.5 0 015 3z"/><path d="M12 7v7M8.5 10.5h7" stroke="#1dab61" stroke-width="2" stroke-linecap="round"/></svg>';
let IP=null;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{if(isStandalone())return;e.preventDefault();IP=e});
addEventListener('appinstalled',()=>{IP=null;toast('Aplikasi berhasil dipasang')});
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{const m=e.data||{};if(m.type==='push'&&S){const p=m.payload||{},d=p.data||{};notifyInApp({id:d.notification_id,title:p.title,body:p.body,type:p.type,data:d});return}if(m.chat&&S){if(typeof call!=='undefined'&&call)return toast('Ada panggilan berlangsung');if(cr&&cr.conversation_id===m.chat)return;location.href=roomUrl(m.chat)}});

/* ---------- navigasi bawah: tautan antar halaman ---------- */
const NAV_HREF={chat:'chat.html',updates:'pembaruan.html',community:'komunitas.html',calls:'panggilan.html',settings:'anda.html'};
function renderNav(){
 const el=$('#nav');if(!el)return;
 const tabs=[['chat','Chat'],['updates','Pembaruan'],['community','Komunitas'],['calls','Panggilan'],['settings','Anda']];
 el.innerHTML=tabs.map(t=>{const on=tab===t[0];let i;
  if(t[0]==='settings')i=ME?av(ME.avatar_url,ME.display_name,27).replace('<img','<img class="me"'):'<div class="gen me"></div>';
  else i=navIcons[t[0]](on);
  return `<a href="${NAV_HREF[t[0]]}" class="${on?'on':''}"${on?' aria-current="page"':''}><span class="pl ${t[0]==='settings'?'mep':''}">${i}${t[0]==='chat'?'<span class="bdg" style="display:none">0</span>':''}</span>${t[1]}</a>`
 }).join('');badge()
}
const goRoom=id=>{if(typeof call!=='undefined'&&call)return toast('Selesaikan panggilan terlebih dahulu');location.href=roomUrl(id)};

/* ---------- profil sendiri (untuk avatar tab bawah & halaman Anda) ---------- */
const ON_ME=[];
try{ME=JSON.parse(sessionStorage.getItem('wa_me'))}catch{}
async function loadMe(){try{ME=(await rest('profiles?id=eq.'+me()+'&select=*'))[0];try{sessionStorage.setItem('wa_me',JSON.stringify(ME))}catch{}ON_ME.forEach(f=>f());renderNav()}catch(e){toast('Gagal memuat profil')}}

/* ---------- aksi bersama (halaman menambah ACT.<nama>) ---------- */
const ACT={
 soon:()=>toast('Fitur ini belum tersedia di aplikasi'),
 topsearch:()=>toast('Pencarian untuk halaman ini belum tersedia'),
 menu:()=>$('.menu')?closeMenu():popMenu([['Baca semua',readAll],['Aktifkan notifikasi',()=>enablePush()],...(IP?[['Pasang aplikasi',()=>{IP.prompt();IP=null}]]:[]),['Keluar',()=>ask('Keluar dari akun ini?',logout,'Keluar')]]),
 push:()=>enablePush(),
 logout:()=>ask('Keluar dari akun ini?',logout,'Keluar'),
 help:()=>window.open('https://faq.whatsapp.com/','_blank','noopener')
};
document.addEventListener('click',e=>{const g=x=>e.target.closest(x);let el;
 if(!g('.menu')&&!g('[data-a=menu]')&&!g('[data-a=rmenu]')&&!g('[data-a=callmenu]'))closeMenu();
 if(e.target.id==='sheet')return closeSheet();
 if(el=g('[data-px]')){const f=g('.menu')._i[+el.dataset.px][1];closeMenu();return f()}
 if(el=g('[data-a]')){const a=el.dataset.a;
  const f=ACT[a]||(a.startsWith('lab:')&&typeof labAct==='function'?()=>labAct(a.slice(4)):a.startsWith('tg:')&&ME?()=>patchMe({[a.slice(3)]:!ME[a.slice(3)]}):null);
  if(f)f(el)}
});

/* ---------- inisialisasi bersama semua halaman app ---------- */
function appInit(){
 if(!requireAuth())return false;
 document.title=CFG.title;
 const set=(id,n,s)=>{const x=document.getElementById(id);if(x)x.innerHTML=ic(n,s)};
 set('ic-m1','more');set('pb-s','search');set('pb-sh','share');set('pb-e','edit');set('ic-s2','search');
 ['ic-m2','ic-m3','ic-m4'].forEach(id=>set(id,'more'));['ic-s3','ic-s4'].forEach(id=>set(id,'search'));
 set('ic-call-link','link',22);set('ic-call-new','phone',22);set('rb-ic','back');set('rm-ic','more',22);set('r-st','smile',24);set('r-at','link',24);
 set('r-cm','camera',24);set('r-send','send',22);set('rv-ic','video',22);set('rc-ic','phone',21);
 renderNav();loadMe();wsOpen();
 setInterval(()=>{if(!document.hidden&&S){rpc('rpc_touch_presence',{p_online:true}).catch(()=>{});loadChats()}},45e3);
 startDeviceCommandListener();
 return true
}

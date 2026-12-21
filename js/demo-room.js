'use strict';
/* Mode uji tampilan ruang obrolan: buka room.html?demo=1  (tambah &g=1 untuk grup).
   Berjalan sepenuhnya di browser tanpa login/Supabase. Bot membalas otomatis; ketik /bantuan untuk perintah uji.
   Tidak aktif tanpa ?demo=1, jadi aman ikut di-deploy. */
window.DEMO_ROOM=/[?&]demo=1(&|$)/.test(location.search);
if(window.DEMO_ROOM){(()=>{
 const GROUP=/[?&]g=1(&|$)/.test(location.search),CID='demo',BOT='bot',ME_ID='me';
 const BOTS=GROUP?[['bot1','Rina Ayu'],['bot2','Budi Santoso'],['bot3','Maya']]:[[BOT,'Bot Uji UI']];
 const D={msgs:[],ph:0},wait=ms=>new Promise(r=>setTimeout(r,ms)),iso=(ms=0)=>new Date(Date.now()+ms).toISOString();
 S={user:{id:ME_ID,phone:'+620000000000'},access_token:'demo',expires_at:9e9};
 ME={id:ME_ID,display_name:'Anda',username:'anda'};
 const prof=id=>{const b=BOTS.find(x=>x[0]===id);return{display_name:b?b[1]:'Anda',username:id}};
 const chatRow=()=>{const l=D.msgs[D.msgs.length-1]||{};return{conversation_id:CID,type:GROUP?'group':'direct',title:GROUP?'Grup Uji UI':'Bot Uji UI',avatar_url:null,member_count:GROUP?4:2,other_is_online:true,other_last_seen:iso(),unread_count:0,is_pinned:false,is_archived:false,last_message_at:l.created_at||iso(),last_message_kind:l.kind,last_message_preview:l.body}};
 /* gambar contoh dibuat dengan canvas */
 function pic(w,h,t,a,b){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(w*.72,h*.3,Math.min(w,h)*.12,0,7);x.fill();x.fillStyle='rgba(0,0,0,.18)';x.beginPath();x.moveTo(0,h);x.lineTo(w*.35,h*.55);x.lineTo(w*.6,h*.8);x.lineTo(w*.82,h*.6);x.lineTo(w,h);x.fill();
  x.fillStyle='#fff';x.font=`600 ${Math.round(w/14)}px sans-serif`;x.fillText(t,w*.06,h*.92);return c.toDataURL('image/jpeg',.8)}
 const IMGS=[[640,480,'Landscape 4:3','#f6a35c','#d94f70'],[480,640,'Potret 3:4','#4aa3df','#1d3f72'],[640,360,'Lebar 16:9','#6fcf97','#1b6b5a'],[400,400,'Kotak 1:1','#b07cf0','#3b2a8c']];
 let imgN=0;
 function mkImg(){const s=IMGS[imgN++%IMGS.length],path=`${CID}/${uid()}.jpg`;SU['chat-media/'+path]=pic(...s);return{path,w:s[0],h:s[1],mime:'image/jpeg'}}
 function mkDoc(){const path=`${CID}/${uid()}-Laporan.txt`;SU['chat-media/'+path]=URL.createObjectURL(new Blob(['Dokumen contoh untuk uji tampilan.'],{type:'text/plain'}));return{path,name:'Laporan-Uji-UI.txt',size:34,mime:'text/plain'}}
 function rec(o){return{id:uid(),client_id:null,conversation_id:CID,sender_id:BOT,kind:'text',body:null,payload:{},reply_to:null,created_at:iso(),edited_at:null,deleted_at:null,message_receipts:[],message_reactions:[],...o,sender:prof(o.sender_id||BOT)}}
 const clone=x=>JSON.parse(JSON.stringify(x)),find=id=>D.msgs.find(m=>m.id===id);
 /* riwayat awal */
 {const d=864e5,at=(k,h,mn)=>{const t=new Date(Date.now()-k*d);t.setHours(h,mn,0,0);return t.toISOString()},rc=[{user_id:BOT,delivered_at:iso(),read_at:iso()}],first=BOTS[0][0];
  const a=rec({sender_id:first,body:'Halo! Ini ruang uji tampilan. Ketik /bantuan untuk melihat perintah.',created_at:at(1,21,14)}),
   b=rec({sender_id:ME_ID,body:'Oke, siap dicoba 👍',created_at:at(1,21,15),message_receipts:rc}),
   c=rec({sender_id:first,kind:'image',payload:mkImg(),created_at:at(1,21,16)}),
   d2=rec({sender_id:ME_ID,kind:'image',body:'Ini foto dengan keterangan yang cukup panjang supaya terlihat bagaimana baris keterangan membungkus.',payload:mkImg(),created_at:at(0,8,2),message_receipts:rc}),
   e=rec({sender_id:first,body:'Balasan ke pesan kamu',reply_to:d2.id,created_at:at(0,8,3)}),
   f=rec({sender_id:ME_ID,deleted_at:at(0,8,5),created_at:at(0,8,4),body:'x',message_receipts:rc});
  D.msgs.push(a,b,c,d2,e,f)}
 /* ---------- server palsu: menggantikan api() ---------- */
 api=async(p,o={})=>{await wait(40);
  if(p.startsWith('/rest/v1/rpc/')){const n=p.slice(13),a=o.b||{};
   if(n==='rpc_my_chats')return[chatRow()];
   if(n==='rpc_edit_message'){const m=find(a.p_id);if(m){m.body=a.p_body;m.edited_at=iso()}return null}
   if(n==='rpc_delete_message'){const m=find(a.p_id);if(m){if(a.p_for_everyone)m.deleted_at=iso();else D.msgs.splice(D.msgs.indexOf(m),1)}return null}
   if(n==='rpc_toggle_reaction'){const m=find(a.p_message);if(m){const i=m.message_reactions.findIndex(r=>r.user_id===ME_ID&&r.emoji===a.p_emoji);i>=0?m.message_reactions.splice(i,1):m.message_reactions.push({user_id:ME_ID,emoji:a.p_emoji})}return null}
   if(n==='rpc_clear_chat'){D.msgs.length=0;return null}
   return null}
  if(p.startsWith('/rest/v1/messages')){const q=new URLSearchParams(p.split('?')[1]||'');
   if(o.m==='POST'){const b=o.b,m=rec({...b,created_at:iso()});D.msgs.push(m);onMine(m);return null}
   if(q.get('id')){const id=q.get('id').slice(3),m=find(id);return m?[clone(m)]:[]}
   let L=D.msgs.slice().sort((x,y)=>new Date(y.created_at)-new Date(x.created_at));const lt=q.get('created_at');if(lt&&lt.startsWith('lt.'))L=L.filter(m=>new Date(m.created_at)<new Date(lt.slice(3)));
   return clone(L.slice(0,+q.get('limit')||40))}
  if(p.startsWith('/rest/v1/profiles'))return[ME];
  if(p.startsWith('/storage/v1/object/')&&o.m==='POST'&&!p.includes('/sign/')){const path=p.replace('/storage/v1/object/chat-media/','');SU['chat-media/'+path]=URL.createObjectURL(o.b);return{}}
  return null};
 surl=async(b,p)=>SU[b+'/'+p]||'';
 closeRoom=()=>toast('Mode uji: tidak ada halaman lain. Hapus ?demo=1 untuk memakai aplikasi sungguhan');
 startCall=()=>toast('Panggilan tidak tersedia di mode uji');
 /* ---------- bot ---------- */
 const CANNED=['Halo! Ini balasan otomatis untuk uji tampilan 👋','Pesan diterima ✅','Coba kirim foto lewat tombol kamera 📷','Ini balasan yang agak panjang supaya terlihat bagaimana teks membungkus di dalam gelembung dan bagaimana jam serta centang diletakkan di sudut kanan bawah.','Ketik /bantuan untuk melihat semua perintah uji.','😂😂😂','Siap!'];
 const HELP='Perintah uji:\n/gambar – foto tanpa keterangan\n/caption – foto + keterangan\n/sekali – foto sekali lihat\n/dok – dokumen\n/panjang – teks panjang\n/link – teks berisi tautan\n/balas – membalas pesan kamu\n/teruskan – pesan diteruskan\n/reaksi – bot memberi reaksi\n/hapus – pesan yang lalu dihapus\n/beruntun – 5 pesan cepat';
 let cn=0,bi=0;
 const typing=(on,who)=>{const s=$('#rs');if(!s)return;if(on){s.textContent=(GROUP&&who?who+' ':'')+'sedang mengetik…';s.style.display=''}else head()};
 async function say(o,ms=900){const b=BOTS[bi++%BOTS.length];typing(1,b[1]);await wait(ms);typing(0);const m=rec({sender_id:b[0],...o});D.msgs.push(m);ML.push(norm(clone(m)));rd();sched();return m}
 async function onMine(m){
  /* centang: terkirim -> sampai -> dibaca (biru) */
  const rc=(d,r)=>{m.message_receipts=[{user_id:BOT,delivered_at:d,read_at:r}];refetch(m.id)};
  setTimeout(()=>rc(iso(),null),500);setTimeout(()=>rc(m.message_receipts[0]?.delivered_at||iso(),iso()),1300);
  await wait(900);
  const t=(m.body||'').trim().toLowerCase(),cmd=t.split(/\s+/)[0];
  if(m.kind==='image')return say({body:m.payload&&m.payload.once?'Foto sekali lihat diterima 👀':m.body?`Fotonya masuk! Keterangannya: “${m.body}”`:'Fotonya masuk 📷'});
  if(m.kind==='file')return say({body:'Dokumen diterima 📄'});
  switch(cmd){
   case '/bantuan':return say({body:HELP});
   case '/gambar':return say({kind:'image',payload:mkImg()});
   case '/caption':return say({kind:'image',payload:mkImg(),body:'Ini foto dengan keterangan 🌅'});
   case '/sekali':return say({kind:'image',payload:{...mkImg(),once:1},body:'Foto sekali lihat'});
   case '/dok':return say({kind:'file',payload:mkDoc()});
   case '/panjang':return say({body:'Ini teks panjang untuk menguji pembungkusan baris. '.repeat(8)});
   case '/link':return say({body:'Cek tautan ini: https://example.com/halaman-uji dan https://anthropic.com'});
   case '/balas':return say({body:'Ini balasan yang mengutip pesanmu ↩️',reply_to:m.id});
   case '/teruskan':return say({body:'Pesan ini ceritanya diteruskan dari orang lain',payload:{forwarded:1}});
   case '/reaksi':{await wait(300);m.message_reactions=[{user_id:BOT,emoji:'❤️'},{user_id:BOT,emoji:'😂'}];return refetch(m.id)}
   case '/hapus':{const x=await say({body:'Pesan ini akan dihapus sebentar lagi…'});await wait(1600);x.deleted_at=iso();return refetch(x.id)}
   case '/beruntun':for(let i=1;i<=5;i++)await say({body:`Pesan beruntun ${i}/5`},350);return;
  }
  return say({body:CANNED[cn++%CANNED.length]})}
 /* ---------- mulai ---------- */
 window.startDemoRoom=async()=>{roomIcons();await loadChats();await openRoom(CID);
  toast('Mode uji tampilan: ketik /bantuan');
  const pill=document.createElement('div');pill.className='demo-pill';pill.textContent='MODE UJI';document.body.appendChild(pill)};
})()}

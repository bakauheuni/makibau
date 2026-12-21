'use strict';
/* Halaman ruang chat (room.html?c=<id percakapan>). */
/* ikon khusus ruang chat */
Object.assign(P,{
 sticker:'<path class="s" d="M20.4 12.3V7.5a3.5 3.5 0 00-3.5-3.5H7.1A3.5 3.5 0 003.6 7.5v9A3.5 3.5 0 007.1 20h5.3a3.5 3.5 0 002.5-1l4.5-4.5a3.5 3.5 0 001-2.2z"/><path class="s" d="M20.3 12.6h-3.4a3.5 3.5 0 00-3.5 3.5v3.6"/><path class="s" d="M8.6 9.6v.01M14.4 9.6v.01M8.4 13.2c1.5 1.5 3.3 1.7 4.9.8"/>',
 clip:'<path class="s" transform="rotate(12 12 12)" d="M16.4 7.5v9.2a4.4 4.4 0 01-8.8 0V6.4a2.9 2.9 0 015.8 0v9.6a1.4 1.4 0 01-2.8 0V7.6"/>',
 blk:'<circle class="s" cx="12" cy="12" r="8.5"/><path class="s" d="M6 6l12 12"/>',
 fwdq:'<path class="s" d="M5 19c0-4.4 3-7.6 7.4-7.6H19M15.6 7.6l3.8 3.8-3.8 3.8M12 7.6l3.8 3.8-3.8 3.8"/>',
 cam2:'<path class="s" d="M4 8.6A2.6 2.6 0 016.6 6H8l1.2-1.8a1 1 0 01.8-.4h4a1 1 0 01.8.4L16 6h1.4A2.6 2.6 0 0120 8.6v7.8a2.6 2.6 0 01-2.6 2.6H6.6A2.6 2.6 0 014 16.4z"/><circle class="s" cx="12" cy="12.5" r="3.5"/>',
 dchev:'<path class="s" d="M6.5 6.5l5.5 5.5 5.5-5.5M6.5 12l5.5 5.5 5.5-5.5"/>'
});
const TK=(r,d)=>`<svg class="tk${r?' r':''}" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d?'<path d="M1.2 5.8l3.1 3.1L9.9 1.9M6 8.8l.1.1L14.7 1.9"/>':'<path d="M3.3 5.8l3.1 3.1L12 1.9"/>'}</svg>`;
const tk=s=>s==='c'?ic('clk',13):s==='x'?'<span style="color:#e53935;font-weight:700">!</span>':TK(s==='r',s!=='s');
const CARET='<svg class="cr" viewBox="0 0 10 6"><path d="M.6.9h8.8L5 5.4z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>';
/* ---------- ruang chat ---------- */
function head(){const c=cr;$('#rn').textContent=c.title||'';$('#rav').innerHTML=c.avatar_url?av(c.avatar_url,c.title,36):`<div class="dav">${ic(c.type==='group'?'group':'person',c.type==='group'?22:20)}</div>`;
 let s='';if(c.type==='group')s=c.member_count+' anggota';else if(c.other_is_online&&Date.now()-new Date(c.other_last_seen||0)<9e4||c.other_is_online&&!c.other_last_seen)s='online';else if(c.other_last_seen)s='terakhir dilihat '+(dl(c.other_last_seen)==='Hari ini'?'hari ini pukul ':dl(c.other_last_seen)+' ')+hm(new Date(c.other_last_seen));
 $('#rs').textContent=s;$('#rs').style.display=s?'':'none';$('#rcall').style.display=c.type==='group'?'none':''}
let roomLoadSeq=0;async function openRoom(id,push=true){const c=CH.find(x=>x.conversation_id===id);if(!c)return;const seq=++roomLoadSeq;cr=c;ML=[];more=true;rep=edt=null;lastId=null;nBelow=0;bar();head();$('#rinput').value='';sv();$('#emo').classList.remove('on');
 $('#rmsgs').innerHTML='<div class="ld">Memuat…</div>';document.body.classList.add('inroom');
 try{const r=await rest(`messages?conversation_id=eq.${id}&select=${encodeURIComponent(SEL)}&order=created_at.desc&limit=40`);if(seq!==roomLoadSeq)return;mergeMsgs(r.map(norm));more=r.length>=40}catch(e){toast('Gagal memuat: '+e.message)}
 rd(1);markRead()}
function closeRoom(){if(typeof call!=='undefined'&&call)return toast('Selesaikan panggilan terlebih dahulu');location.href='chat.html'}
let mrt;function markRead(){if(!cr||document.hidden)return;clearTimeout(mrt);mrt=setTimeout(async()=>{if(!cr)return;try{await rpc('rpc_mark_read',{p_conv:cr.conversation_id});sched()}catch{}},300)}
async function older(){if(!cr||!more||!ML.length)return;const R=$('#rmsgs'),first=ML.find(m=>!m.pend);if(!first)return;more=false;
 try{const r=await rest(`messages?conversation_id=eq.${cr.conversation_id}&created_at=lt.${encodeURIComponent(first.created_at)}&select=${encodeURIComponent(SEL)}&order=created_at.desc&limit=40`);const h=R.scrollHeight,t=R.scrollTop;mergeMsgs(r.map(norm));more=r.length>=40;rd();R.scrollTop=t+R.scrollHeight-h}catch{more=true}}
const linkify=t=>esc(t).replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener" style="color:#027eb5">$1</a>');
function quoteH(m){const q=ML.find(x=>x.id===m.reply_to);return `<div class="qt" data-q="${m.reply_to}"><b>${q?(q.sender_id===me()?'Anda':esc(q.sender?.display_name||cr.title)):'Pesan'}</b><span>${q?esc(q.deleted_at?'Pesan dihapus':q.body||(q.kind==='image'?'📷 Foto':'📄 Dokumen')):'…'}</span></div>`}
function timeH(m,ov){const mine=m.sender_id===me(),del=!!m.deleted_at;return `<span class="mt${ov?' onimg':''}">${m.edited_at&&!del?'<i class="ed">diedit</i>':''}${hm(new Date(m.created_at))}${mine&&!del?tk(stat(m)):''}</span>`}
function imgSize(p){const w=+p.w,h=+p.h;if(!w||!h){const d=Math.round(Math.min(innerWidth||390,390)*2/3);return[d,d]}const s=Math.min(innerWidth||390,390)/390,k=Math.min(260*s/w,342*s/h);return[Math.max(96,Math.round(w*k)),Math.max(96,Math.round(h*k))]}
function mh(m,i){const mine=m.sender_id===me(),k=mine?'out':'in',prev=ML[i-1];let h='';
 const newDay=!prev||dl(prev.created_at)!==dl(m.created_at);
 if(newDay)h+=`<div class="dchip">${dl(m.created_at)}</div>`;
 if(m.kind==='system')return h+`<div class="rnote tmr">${esc(m.body||'')}</div>`;
 const tail=newDay||prev.kind==='system'||prev.sender_id!==m.sender_id,del=!!m.deleted_at,p=m.payload||{};
 const g={};m.rx.forEach(r=>g[r.emoji]=(g[r.emoji]||0)+1);const rx=Object.entries(g).map(([e,n])=>e+(n>1?n:'')).join('');
 const once=!del&&m.kind==='image'&&!!p.once,img=!del&&m.kind==='image'&&!p.once,cap=img&&!!m.body,hq=img&&!!m.reply_to,[W,H]=imgSize(p);
 const gn=cr.type==='group'&&!mine&&tail?`<b class="gn" style="color:${COL[(m.sender?.display_name||'?').charCodeAt(0)%6]}">${esc(m.sender?.display_name||'')}</b>`:'';
 const fw=!del&&p.forwarded?`<div class="fwd">${ic('fwdq',14)}Diteruskan</div>`:'';
 const qt=!del&&m.reply_to?quoteH(m):'';let b;
 if(del)b=`<i class="dl">${ic('blk',16)}${mine?'Anda menghapus pesan ini':'Pesan ini telah dihapus'}</i>${timeH(m)}`;
 else if(once){b=`${gn}${qt}<button class="once-b" data-once="${m.id}">${onceIc()}<span>${mine?'Foto sekali lihat':onceSeen(m.id)?'Dibuka':'Foto'}</span></button>${timeH(m)}`}
 else if(img){const u=m._local||SU['chat-media/'+p.path];
  b=`${gn}${fw}${qt}<div class="mw" style="width:${W}px;height:${H}px"><img class="mi" ${u?`src="${u}"`:`data-p="${esc(p.path)}"`} alt="foto">${cap?'':timeH(m,1)}</div>${cap?`<div class="cp">${linkify(m.body)}${timeH(m)}</div>`:''}`}
 else{b=`${gn}${fw}${qt}`;
  if(m.kind==='file')b+=`<a class="fl" href="#" data-fp="${esc(p.path)}" data-fn="${esc(p.name||'berkas')}">📄 ${esc(p.name||'Dokumen')}</a>`;
  if(m.body)b+=linkify(m.body);b+=timeH(m)}
 const canFw=!del&&!m.pend&&!m.fail&&!p.once&&(m.kind==='image'||m.kind==='file');
 return h+`<div class="bub ${k}${tail?' tl':''}${img?` media ${cap?'cap':'nocap'}${hq?' hq':''}`:''}${m.fail?' fail':''}${rx?' hr':''}" data-id="${m.id}"${img?` style="width:${W+(hq?6:0)}px"`:''}>${b}${rx?`<span class="rx">${rx}</span>`:''}${canFw?`<button class="fwb" data-fw="${m.id}" aria-label="Teruskan">${ic('fwdq',20)}</button>`:''}</div>`}
let nBelow=0,lastId=null;
function sdnUpd(){const R=$('#rmsgs'),far=R.scrollHeight-R.scrollTop-R.clientHeight>160;if(!far)nBelow=0;$('#sdn').classList.toggle('on',far);const n=$('#sdn-n');n.textContent=nBelow>99?'99+':nBelow;n.classList.toggle('on',far&&nBelow>0)}
/* Elemen yang isinya sama dipakai ulang, jadi foto tidak berkedip dan gestur tidak terputus. */
function paint(R,html){const t=document.createElement('template');t.innerHTML=html;const key=n=>n.dataset.id||n.className+n.textContent,old=new Map([...R.children].map(n=>[key(n),n]));let i=0;
 for(const n of [...t.content.children]){const k=key(n),h=n.outerHTML,o=old.get(k),use=o&&o._h===h?o:n;old.delete(k);use._h=h;if(R.children[i]!==use)R.insertBefore(use,R.children[i]||null);i++}
 while(R.children.length>i)R.lastElementChild.remove()}
function rd(end){if(!cr)return;const R=$('#rmsgs'),t=R.scrollTop,nb=R.scrollHeight-t-R.clientHeight<120;
 const last=ML[ML.length-1];if(last&&last.id!==lastId){if(lastId&&!nb&&!end&&last.sender_id!==me()&&!last.pend)nBelow++;lastId=last.id}
 paint(R,ML.map(mh).join('')||'<div class="rnote tmr">Belum ada pesan. Sapa dulu 👋</div>');
 R.scrollTop=end||nb?R.scrollHeight:t;sdnUpd();$$('#rmsgs img[data-p]').forEach(i=>surl('chat-media',i.dataset.p).then(u=>{i.src=u}).catch(()=>{}))}
/* ---------- kirim pesan ---------- */
async function send(o){if(!cr)return;const m=norm({id:uid(),conversation_id:cr.conversation_id,sender_id:me(),kind:'text',created_at:new Date().toISOString(),reply_to:rep?rep.id:null,pend:1,payload:{},...o});m.client_id=m.id;
 rep=null;bar();ML.push(m);rd(1);await post(m)}
/* Kirim berurutan. Lampiran diunggah dulu; "sudah ada" berarti percobaan sebelumnya berhasil. */
let outbox=Promise.resolve();
function post(m){if(m.busy)return outbox;m.busy=1;m.fail=0;rd();
 return outbox=outbox.then(()=>Promise.race([deliver(m),new Promise(ok=>setTimeout(ok,15000))]))}
async function deliver(m){try{
  if(m._blob){try{await up('chat-media',m.payload.path,m._blob,m.payload.mime)}catch(e){if(!/exists|duplicate/i.test(e.message))throw e}delete m._blob}
  try{await rest('messages',{m:'POST',b:{id:m.id,client_id:m.client_id,conversation_id:m.conversation_id,sender_id:m.sender_id,kind:m.kind,body:m.body||null,payload:m.payload||{},reply_to:m.reply_to||null},h:{Prefer:'return=minimal'}})}catch(e){if(!/duplicate key/i.test(e.message))throw e}
  m.pend=0}catch(e){m.fail=1;if(navigator.onLine)toast('Gagal mengirim: '+e.message)}m.busy=0;rd();sched()}
const sv=()=>{const h=!!$('#rinput').value.trim();$('#rin').classList.toggle('has',h);$('#r-send').innerHTML=ic(h?'send':'mic',24);$('#r-send').setAttribute('aria-label',h?'Kirim':'Pesan suara')};
async function sendTxt(){const i=$('#rinput'),v=i.value.trim();if(!v)return toast('Pesan suara belum tersedia');
 if(edt){const m=edt;edt=null;bar();i.value='';sv();try{await rpc('rpc_edit_message',{p_id:m.id,p_body:v});const x=ML.find(x=>x.id===m.id);if(x){x.body=v;x.edited_at=new Date().toISOString();rd()}}catch(e){edt=m;bar();i.value=v;sv();toast(e.message)}return}
 i.value='';sv();send({body:v});i.focus()}
function bar(){const b=$('#rrep'),x=rep||edt;b.classList.toggle('on',!!x);if(x)b.innerHTML=`<div class="qt"><b>${edt?'Edit pesan':rep.sender_id===me()?'Anda':esc(rep.sender?.display_name||cr.title)}</b><span>${esc(x.body||(x.kind==='image'?'📷 Foto':'📄 Dokumen'))}</span></div><button class="ib" data-a="barx">${ic('close',20)}</button>`}


async function sendImg(f,o){if(!f||!cr)return;o=o||{};if(!o.file)return camPreview(f);   /* dari galeri/kamera bawaan: selalu lewat preview dulu */
 try{const {b,w,h}=await shrink(f,o.hd?2560:1280,o.hd?.92:.82,o.rot||0),path=`${cr.conversation_id}/${uid()}.jpg`,pl={path,w,h,mime:'image/jpeg'};if(o.hd)pl.hd=1;if(o.once)pl.once=1;
  const m=norm({id:uid(),conversation_id:cr.conversation_id,sender_id:me(),kind:'image',body:o.caption||null,created_at:new Date().toISOString(),reply_to:rep?rep.id:null,pend:1,payload:pl,_local:URL.createObjectURL(b),_blob:b});m.client_id=m.id;rep=null;bar();ML.push(m);rd(1);await post(m)}catch(e){toast(e.message)}}
async function sendDoc(f){if(!f||!cr)return;if(f.size>50*1048576)return toast('Maksimal 50 MB');const path=`${cr.conversation_id}/${uid()}-${f.name.replace(/[^\w.\-]/g,'_')}`;
 const m=norm({id:uid(),conversation_id:cr.conversation_id,sender_id:me(),kind:'file',created_at:new Date().toISOString(),pend:1,payload:{path,name:f.name,size:f.size,mime:f.type},_blob:f});m.client_id=m.id;ML.push(m);rd(1);await post(m)}
/* ---------- foto sekali lihat (penanda "sudah dibuka" disimpan di perangkat ini) ---------- */
const onceIc=()=>'<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="12" y="16.4" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">1</text></svg>';
const onceSet=()=>{try{return new Set(JSON.parse(localStorage.getItem('wa_once_seen')||'[]'))}catch{return new Set()}};
const onceSeen=id=>onceSet().has(id);
function onceMark(id){try{const s=onceSet();s.add(id);localStorage.setItem('wa_once_seen',JSON.stringify([...s].slice(-500)))}catch{}}
async function onceOpen(id){const m=ML.find(x=>x.id===id);if(!m)return;
 if(m.sender_id===me())return toast('Foto sekali lihat tidak dapat dibuka ulang oleh pengirim');
 if(onceSeen(id))return toast('Foto ini sudah dibuka');
 try{const u=m._local||await surl('chat-media',m.payload.path),d=document.createElement('div');d.className='once-v';
  d.innerHTML=`<button class="cbt" aria-label="Tutup">${ic('close',24)}</button><img src="${u}" alt="Foto">${m.body?`<div class="ocap">${linkify(m.body)}</div>`:''}`;
  d.onclick=()=>{d.remove();onceMark(id);rd()};document.body.appendChild(d)}catch(e){toast(e.message)}}
/* ---------- aksi pesan ---------- */
function mact(m){SM=m;const mine=m.sender_id===me(),del=m.deleted_at;if(del&&!mine)return;
 sheet((del?'':`<div class="rxs">${['👍','❤️','😂','😮','😢','🙏'].map(e=>`<button data-rx="${e}">${e}</button>`).join('')}</div>`)+[!del&&['reply','Balas'],!del&&m.body&&['copy','Salin'],!del&&!m.pend&&['fwd','Teruskan'],mine&&!del&&m.kind==='text'&&['edit','Edit'],['delme','Hapus untuk saya'],mine&&!del&&['delall','Hapus untuk semua orang']].filter(Boolean).map(a=>`<button class="pkr" data-ma="${a[0]}">${a[1]}</button>`).join(''))}
async function doAct(k){const m=SM;closeSheet();if(!m)return;try{
 if(k==='reply'){rep=m;bar();$('#rinput').focus()}
 else if(k==='copy'){try{await navigator.clipboard.writeText(m.body)}catch{}toast('Pesan disalin')}
 else if(k==='edit'){edt=m;rep=null;bar();$('#rinput').value=m.body;sv();$('#rinput').focus()}
 else if(k==='fwd')fwdPick(m.id)
 else if(k==='delme'){await rpc('rpc_delete_message',{p_id:m.id,p_for_everyone:false});ML=ML.filter(x=>x.id!==m.id);rd();sched()}
 else if(k==='delall')ask('Hapus pesan untuk semua orang?',async()=>{try{await rpc('rpc_delete_message',{p_id:m.id,p_for_everyone:true});await refetch(m.id);sched()}catch(e){toast(e.message)}},'Hapus')
 else if(k.startsWith('rx:')){await rpc('rpc_toggle_reaction',{p_message:m.id,p_emoji:k.slice(3)});refetch(m.id)}}catch(e){toast(e.message)}}
let FW=null;
function fwdPick(id){const m=ML.find(x=>x.id===id);if(!m||m.deleted_at)return;FW=m;
 sheet(`<h3 class="sht">Teruskan ke…</h3><div style="max-height:56vh;overflow:auto">${CH.map(c=>`<button class="pkr" data-ft="${c.conversation_id}">${esc(c.title||'')}</button>`).join('')||'<p class="subnote">Belum ada percakapan</p>'}</div>`)}
async function fwdTo(m,tid){if(!m||!tid)return;try{const p={...(m.payload||{}),forwarded:1};
 if(m.kind==='image'||m.kind==='file'){const u=await surl('chat-media',p.path),b=await (await fetch(u)).blob(),ext=(String(p.path).match(/\.[A-Za-z0-9]+$/)||[''])[0],np=`${tid}/${uid()}${m.kind==='file'?'-'+String(p.name||'berkas').replace(/[^\w.\-]/g,'_'):ext}`;await up('chat-media',np,b,p.mime||b.type);p.path=np}
 const id=uid();await rest('messages',{m:'POST',b:{id,client_id:id,conversation_id:tid,sender_id:me(),kind:m.kind,body:m.body||null,payload:p,reply_to:null},h:{Prefer:'return=minimal'}});
 toast('Pesan diteruskan');sched();if(cr&&tid===cr.conversation_id)refetch(id)}catch(e){toast('Gagal meneruskan: '+e.message)}}
Object.assign(ACT,{
 callmenu:()=>{if($('.menu'))return closeMenu();popMenu([['Panggilan suara',()=>startCall(false)],['Panggilan video',()=>startCall(true)]])},
 sdn:()=>{const R=$('#rmsgs');R.scrollTo({top:R.scrollHeight,behavior:'smooth'})},
 roomback:()=>closeRoom(),
 rmenu:()=>popMenu([['Opsi chat',()=>chatMenu(cr.conversation_id)],['Bersihkan chat',()=>ask('Bersihkan chat ini?',async()=>{await rpc('rpc_clear_chat',{p_conv:cr.conversation_id});ML=[];rd();loadChats()},'Bersihkan')]]),
 send:()=>sendTxt(),
 barx:()=>{if(edt)$('#rinput').value='';rep=edt=null;bar();sv()},
 emo:()=>{const p=$('#emo');p.classList.toggle('on');if(!p.innerHTML)p.innerHTML='😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😎 🤩 🥳 😏 😒 😞 😔 😢 😭 😤 😡 🤯 😱 🤔 🙄 😴 🤗 🙏 👍 👎 👌 🤞 👏 🙌 💪 🔥 🎉 💯 ❤️'.split(' ').map(x=>`<button data-em="${x}">${x}</button>`).join('')},
 attach:()=>sheet(`<div class="ag">${[['doc','Dokumen','#7f66ff','doc'],['cam','Kamera','#ff2e74','camera'],['img','Galeri','#bf59cf','image']].map(x=>`<button data-sh="${x[0]}"><i style="background:${x[2]}">${ic(x[3],26)}</i>${x[1]}</button>`).join('')}</div>`),
 cam:()=>camOpen()
});
document.addEventListener('click',e=>{const g=x=>e.target.closest(x);let el;
 if(el=g('#sheet [data-rx]'))return doAct('rx:'+el.dataset.rx);
 if(el=g('#sheet [data-ma]'))return doAct(el.dataset.ma);
 if(el=g('#sheet [data-sh]')){closeSheet();return el.dataset.sh==='cam'?camOpen():$('#f-'+el.dataset.sh).click()}
 if(el=g('[data-em]')){$('#rinput').value+=el.dataset.em;sv();return $('#rinput').focus()}
 if(el=g('#sheet [data-ft]')){closeSheet();return fwdTo(FW,el.dataset.ft)}
 if(el=g('[data-once]'))return onceOpen(el.dataset.once);
 if(el=g('[data-fw]'))return fwdPick(el.dataset.fw);
 if(el=g('[data-fp]')){e.preventDefault();return surl('chat-media',el.dataset.fp).then(u=>{const a=document.createElement('a');a.href=u;a.download=el.dataset.fn;a.target='_blank';a.rel='noopener';a.click()}).catch(x=>toast(x.message))}
 if(el=g('[data-q]')){const t=$(`#rmsgs [data-id="${el.dataset.q}"]`);if(t){t.scrollIntoView({block:'center',behavior:'smooth'});t.classList.add('flash');setTimeout(()=>t.classList.remove('flash'),1000)}return}
 if(g('.mi')&&g('.bub')){const i=g('.mi');if(i.src)return window.open(i.src,'_blank')}
 if(g('.bub.fail')){const m=ML.find(x=>x.id===g('.bub').dataset.id);if(m)return post(m)}
});
$('#rinput').addEventListener('input',sv);
$('#rinput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sendTxt()}});
$('#rinput').addEventListener('focus',()=>$('#emo').classList.remove('on'));
$('#f-img').onchange=e=>{sendImg(e.target.files[0]);e.target.value=''};$('#f-cam').onchange=e=>{sendImg(e.target.files[0]);e.target.value=''};
$('#f-doc').onchange=e=>{sendDoc(e.target.files[0]);e.target.value=''};
{ const R=$('#rmsgs');let b,sx,sy,sw,sd,lp;
 R.addEventListener('pointerdown',e=>{b=e.target.closest('.bub[data-id]');if(!b)return;sx=e.clientX;sy=e.clientY;sw=sd=0;lp=setTimeout(()=>{lp=0;b.dataset.lp=1;const m=ML.find(m=>m.id===b.dataset.id);m&&mact(m)},420)});
 R.addEventListener('pointermove',e=>{if(!b)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>8||Math.abs(dy)>8){clearTimeout(lp);lp=0}if(dx>10&&dx>Math.abs(dy)*1.5&&!b.querySelector('.dl')){sw=1;sd=Math.min(dx,80);b.style.transform=`translateX(${sd}px)`}});
 const end=()=>{clearTimeout(lp);if(b){b.style.transform='';if(sw&&sd>=60){const m=ML.find(m=>m.id===b.dataset.id);if(m&&!m.deleted_at){rep=m;edt=null;bar();$('#rinput').focus()}}}b=null};['pointerup','pointercancel'].forEach(t=>R.addEventListener(t,end));
 R.addEventListener('click',e=>{const t=e.target.closest('[data-lp]');if(t){e.stopImmediatePropagation();e.preventDefault();delete t.dataset.lp}},true);
 R.addEventListener('contextmenu',e=>{e.preventDefault();const t=e.target.closest('.bub[data-id]');if(t){const m=ML.find(m=>m.id===t.dataset.id);m&&mact(m)}});
 R.addEventListener('scroll',()=>{if(R.scrollTop<60)older();sdnUpd()},{passive:true})}
function roomIcons(){const set=(id,n,sz)=>{const x=document.getElementById(id);if(x)x.innerHTML=ic(n,sz)};set('r-st','sticker',27);set('r-at','clip',27);set('r-cm','cam2',27);set('sdn','dchev',20);set('rm-ic','more',24);set('rb-ic','back',24);
 $('#rcall').innerHTML=ic('phoneo',24)+CARET;$('#sdn').insertAdjacentHTML('beforeend','<span class="nb" id="sdn-n"></span>');sv()}
async function startRoom(){
 roomIcons();
 const q=new URLSearchParams(location.search),id=q.get('c')||q.get('chat');
 if(!id)return location.replace('chat.html');
 await loadChats();
 if(!CH.find(x=>x.conversation_id===id)){toast('Percakapan tidak ditemukan');return setTimeout(()=>location.replace('chat.html'),900)}
 openRoom(id)
}

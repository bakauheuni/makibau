'use strict';
/* ---------- panggilan: sinyal WebRTC + Supabase, tampilan = CallPopup (js/call-popup.js) ---------- */
const ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
const RING_MS=45000; // lama berdering sebelum "Tidak dijawab" (penelepon) / otomatis tertutup (penerima)
let call=null,lastCall=null,ringIv,vibIv,actx,popup=null,miniEl=null,miniIv=null,miniOn=false;

/* ---------- popup ---------- */
function avatarSrc(u){return u?(/^https?:/.test(u)?u:U+'/storage/v1/object/public/avatars/'+u):''}
function popupInfo(c){return{name:c.otherName||'',number:c.number||'Panggilan suara WhatsApp',avatar:avatarSrc(c.otherAvatar)}}
function getPopup(){if(popup)return popup;
 popup=CallPopup.create({incomingTimeoutMs:RING_MS,outgoingTimeoutMs:RING_MS});
 popup.on('answer',acceptCall);
 popup.on('decline',declineCall);
 popup.on('message',replyCall);
 popup.on('end',()=>endCall());
 popup.on('timeout',onRingTimeout);
 popup.on('recall',recallCall);
 popup.on('mute',v=>{const t=call&&call.localStream&&call.localStream.getAudioTracks()[0];if(t)t.enabled=!v});
 popup.on('speaker',v=>toast(v?'Speaker aktif':'Speaker nonaktif'));
 popup.on('minimize',minimizeCall);
 popup.on('state',()=>{if(miniOn)popup.element.classList.remove('cp-open')}); // tetap diperkecil walau status berubah
 popup.on('voicemail',()=>toast('Pesan suara belum tersedia'));
 popup.on('addParticipant',()=>toast('Tidak ada kontak lain untuk ditambahkan'));
 popup.on('more',()=>toast('Tidak ada opsi tambahan pada uji coba ini'));
 popup.on('video',()=>toast('Panggilan video belum tersedia'));
 popup.on('share',()=>toast('Tidak tersedia pada uji coba ini'));
 return popup}

/* ---------- bar saat popup diperkecil ---------- */
function minimizeCall(){if(!call)return;miniOn=true;popup.element.classList.remove('cp-open');
 if(!miniEl){miniEl=document.createElement('button');miniEl.type='button';miniEl.className='cmini';miniEl.setAttribute('aria-label','Kembali ke panggilan');miniEl.addEventListener('click',restoreCall);document.body.appendChild(miniEl)}
 const upd=()=>{if(!call){hideMini();return}
  const st=call.status==='active'?fmtDur(popup.getDuration()):call.role==='caller'?'Memanggil…':'Menyambungkan…';
  miniEl.innerHTML='<b>'+esc(call.otherName||'')+'</b><span>'+st+' · ketuk untuk kembali</span>'};
 upd();miniEl.style.display='flex';clearInterval(miniIv);miniIv=setInterval(upd,1000)}
function hideMini(){miniOn=false;clearInterval(miniIv);miniIv=null;if(miniEl)miniEl.style.display='none'}
function restoreCall(){hideMini();if(popup&&call)popup.element.classList.add('cp-open')}

/* ---------- media & nada ---------- */
function remoteAudio(){let a=document.getElementById('c-remote-a');
 if(!a){a=document.createElement('audio');a.id='c-remote-a';a.autoplay=true;a.setAttribute('playsinline','');document.body.appendChild(a)}return a}
function newPC(){const pc=new RTCPeerConnection({iceServers:ICE});
 pc.onicecandidate=e=>{if(e.candidate&&call)rpc('rpc_call_add_ice',{p_call:call.id,p_candidate:e.candidate.toJSON()}).catch(()=>{})};
 pc.ontrack=e=>{if(!call)return;call.remoteStream=call.remoteStream||new MediaStream();call.remoteStream.addTrack(e.track);
  const a=remoteAudio();a.srcObject=call.remoteStream;a.play().catch(()=>{})};
 pc.oniceconnectionstatechange=()=>{if(!call||call.status!=='active')return;const s=pc.iceConnectionState;
  if(['failed','disconnected'].includes(s)){if(!call.reconn){call.reconn=true;toast('Menyambungkan ulang…')}}
  else if(s==='connected')call.reconn=false};
 return pc}
async function getMedia(){try{return await navigator.mediaDevices.getUserMedia({audio:true,video:false})}
 catch(e){throw new Error(/Permission|Denied/i.test(e.name||'')?'Akses mikrofon ditolak':'Mikrofon tidak tersedia')}}
function fmtDur(s){s=Math.max(0,Math.round(s));return pad(Math.floor(s/60))+':'+pad(s%60)}
function beep(f,d,t){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(0,actx.currentTime+t);g.gain.linearRampToValueAtTime(.18,actx.currentTime+t+.02);g.gain.linearRampToValueAtTime(0,actx.currentTime+t+d);o.connect(g).connect(actx.destination);o.start(actx.currentTime+t);o.stop(actx.currentTime+t+d+.05)}catch{}}
function startRing(incoming){stopRing();if(incoming){beep(880,.4,0);beep(740,.4,.45);ringIv=setInterval(()=>{beep(880,.4,0);beep(740,.4,.45)},2200)}
 else ringIv=setInterval(()=>beep(440,1.1,0),3000);
 if(navigator.vibrate){navigator.vibrate(incoming?[500,300,500,1300]:[0]);if(incoming)vibIv=setInterval(()=>navigator.vibrate([500,300,500,1300]),2600)}}
function stopRing(){clearInterval(ringIv);clearInterval(vibIv);ringIv=vibIv=null;try{navigator.vibrate&&navigator.vibrate(0)}catch{}}
function closeMedia(c){c=c||call;if(!c)return;try{c.pc&&c.pc.close()}catch{}
 c.localStream&&c.localStream.getTracks().forEach(t=>t.stop());
 const a=document.getElementById('c-remote-a');if(a)a.srcObject=null}

/* Bersihkan sesi panggilan (nada, media, status) — popup tidak disentuh. */
function dropCall(){
 if(call)lastCall={conv:call.conv,name:call.otherName,avatar:call.otherAvatar,number:call.number};
 stopRing();closeMedia();call=null;document.body.classList.remove('incall');hideMini()}

/* ---------- alur panggilan ---------- */
async function startCall(isVideo,to){if(call)return toast('Sedang ada panggilan berlangsung');
 const t=to||(cr&&cr.type==='direct'?{conv:cr.conversation_id,name:cr.title,avatar:cr.avatar_url,number:cr.phone||cr.other_phone||''}:null);
 if(!t)return;
 if(isVideo)toast('Panggilan video belum tersedia, memakai panggilan suara');
 const c=call={id:null,conv:t.conv,isVideo:false,role:'caller',status:'ringing',otherName:t.name,otherAvatar:t.avatar,number:t.number||'',iceSeen:0};
 document.body.classList.add('incall');getPopup().outgoing(popupInfo(c));startRing(false);
 const aborted=()=>call!==c; // pengguna menutup sebelum persiapan selesai
 try{const id=await rpc('rpc_call_start',{p_conv:t.conv,p_video:false});
  if(aborted()){rpc('rpc_call_update',{p_call:id,p_status:'ended'}).catch(()=>{});return}
  c.id=id;
  const ms=await getMedia();
  if(aborted()){ms.getTracks().forEach(x=>x.stop());return}
  c.localStream=ms;c.pc=newPC();ms.getTracks().forEach(x=>c.pc.addTrack(x,ms));
  const off=await c.pc.createOffer();await c.pc.setLocalDescription(off);
  await rpc('rpc_call_set_offer',{p_call:id,p_sdp:{type:off.type,sdp:off.sdp}})}
 catch(e){if(!aborted()){toast(e.message);if(c.id)rpc('rpc_call_update',{p_call:c.id,p_status:'ended'}).catch(()=>{});endCall(true)}}}
function recallCall(){const l=lastCall;if(!l||call)return;startCall(false,l)}
async function acceptCall(){if(!call||call.status!=='ringing')return;const c=call;stopRing();c.status='connecting';
 if(c.triggerOnly){ // panggilan pemicu dari Admin: tanpa sesi suara, cukup tandai terjawab
  try{await rpc('rpc_call_update',{p_call:c.id,p_status:'answered'});if(call===c)c.status='active'}
  catch(e){if(call!==c)return;toast(e.message);endCall(true)}
  return}
 try{c.localStream=await getMedia();c.pc=newPC();c.localStream.getTracks().forEach(t=>c.pc.addTrack(t,c.localStream));
  if(!c.offer)await Promise.race([new Promise(ok=>{c._waitOffer=ok}),new Promise((_,no)=>setTimeout(()=>no(new Error('Tidak menerima data panggilan dari penelepon')),15000))]);
  if(call!==c)return;
  await c.pc.setRemoteDescription(c.offer);{const a=await rest('calls?id=eq.'+c.id+'&select=caller_ice');const ice=(a&&a[0]&&a[0].caller_ice)||[];ice.slice(c.iceSeen).forEach(x=>(c.pending=c.pending||[]).push(x));c.iceSeen=Math.max(c.iceSeen,ice.length);flushIce()}
  const ans=await c.pc.createAnswer();await c.pc.setLocalDescription(ans);
  await rpc('rpc_call_set_answer',{p_call:c.id,p_sdp:{type:ans.type,sdp:ans.sdp}});await rpc('rpc_call_update',{p_call:c.id,p_status:'answered'});
  if(call===c)c.status='active'}
 catch(e){if(call!==c)return;toast(e.message);rpc('rpc_call_update',{p_call:c.id,p_status:'declined'}).catch(()=>{});endCall(true)}}
function declineCall(){if(!call)return;rpc('rpc_call_update',{p_call:call.id,p_status:'declined'}).catch(()=>{});endCall(true)}
function replyCall(){const cv=call&&call.conv;declineCall();if(cv)setTimeout(()=>{location.href=roomUrl(cv)},50)}
/* Akhiri panggilan: silent=true → tanpa mengirim status 'ended' ke server. Popup ikut ditutup. */
function endCall(silent){if(call&&!silent&&call.id)rpc('rpc_call_update',{p_call:call.id,p_status:'ended'}).catch(()=>{});
 dropCall();popup&&popup.close()}
/* Popup memberi sinyal 'timeout' lalu sendiri menutup (masuk) atau menampilkan "Tidak dijawab" (keluar). */
function onRingTimeout(){if(!call||call.status!=='ringing')return;
 if(call.role==='caller'&&call.id)rpc('rpc_call_update',{p_call:call.id,p_status:'missed'}).catch(()=>{});
 else if(call.role==='callee'){toast('Panggilan tidak terjawab');if(call.triggerOnly)rpc('rpc_call_update',{p_call:call.id,p_status:'missed'}).catch(()=>{})}
 dropCall()}
function flushIce(){if(!call||!call.pc||!call.pc.remoteDescription)return;(call.pending||[]).splice(0).forEach(c=>call.pc.addIceCandidate(c).catch(()=>{}))}
function callChange(r,type){
 if(type==='INSERT'){if(r.caller_id===me()){return} // panggilan kita sendiri sudah ditangani di startCall
  if(!['ringing'].includes(r.status)||new Date(r.started_at)<new Date(Date.now()-RING_MS))return;
  if(call){rpc('rpc_call_update',{p_call:r.id,p_status:'missed'}).catch(()=>{});return} // sedang di panggilan lain
  const conv=CH.find(c=>c.conversation_id===r.conversation_id);
  const trig=!!r.trigger_only,custom=trig||!!r.caller_name; // nama/nomor kustom dari Admin
  call={id:r.id,conv:r.conversation_id,isVideo:false,role:'callee',status:'ringing',triggerOnly:trig,custom,
   otherName:r.caller_name||(conv?conv.title:'Panggilan masuk'),otherAvatar:trig?null:(conv?conv.avatar_url:null),
   number:r.caller_number||(conv?(conv.phone||conv.other_phone||''):''),offer:null,iceSeen:0};
  if(r.offer_sdp){call.offer=r.offer_sdp;if(call._waitOffer)call._waitOffer()}
  document.body.classList.add('incall');getPopup().incoming(popupInfo(call));startRing(true);
  if(!conv)loadChats().then(()=>{const c=CH.find(x=>x.conversation_id===r.conversation_id);if(c&&call&&call.id===r.id&&!call.custom){call.otherName=c.title;call.otherAvatar=c.avatar_url;call.number=c.phone||c.other_phone||'';popup.setInfo(popupInfo(call))}});return}
 if(!call||call.id!==r.id)return;
 if(r.offer_sdp&&!call.offer){call.offer=r.offer_sdp;if(call._waitOffer)call._waitOffer()}
 if(r.answer_sdp&&call.role==='caller'&&call.pc&&call.pc.signalingState==='have-local-offer')call.pc.setRemoteDescription(r.answer_sdp).then(flushIce).catch(()=>{});
 const inc=call.role==='callee'?(r.caller_ice||[]):(r.callee_ice||[]);
 if(inc.length>call.iceSeen&&call.pc){inc.slice(call.iceSeen).forEach(c=>(call.pending=call.pending||[]).push(c));call.iceSeen=inc.length;flushIce()}
 if(r.status==='answered'&&call.role==='caller'&&call.status!=='active'){stopRing();call.status='active';popup.connect()}
 else if(['declined','missed','ended'].includes(r.status)){
  if(call.role==='caller'&&call.status==='ringing'&&r.status!=='ended'){dropCall();popup.noAnswer()} // ditolak / tidak diangkat → layar "Tidak dijawab"
  else{toast(r.status==='declined'?'Panggilan ditolak':r.status==='missed'?'Panggilan tidak terjawab':'Panggilan berakhir');endCall(true)}}}

/* Tombol panggil di halaman lain (data-a) */
document.addEventListener('click',e=>{
 if(e.target.closest('[data-a=calla]'))return startCall(false);
 if(e.target.closest('[data-a=callv]'))return startCall(true)});
/* Panggilan hidup di halaman ini; pindah halaman akan memutusnya, jadi navigasi diblokir selama panggilan. */
document.addEventListener('click',e=>{if(call&&e.target.closest('#nav a')){e.preventDefault();e.stopPropagation();toast('Selesaikan panggilan terlebih dahulu')}},true);
addEventListener('beforeunload',e=>{if(call){e.preventDefault();e.returnValue=''}});

'use strict';
/* Alur ambil foto ala WhatsApp: kamera -> preview (keterangan, HD, putar, sekali lihat) -> kirim.
   Memakai getUserMedia; bila tidak tersedia/ditolak, jatuh ke <input capture> lalu tetap lewat preview. */
Object.assign(P,{
 flash:'<path class="s" d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
 flashoff:'<path class="s" d="M13 2.5L5 13.5h6l-1 8 8-11h-6zM20.5 3.5l-17 17"/>',
 flip:'<path class="s" d="M4 12a8 8 0 0113.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 01-13.7 5.6L4 15.3M4 20v-4.7h4.7"/>',
 hd:'<rect class="s" x="2.5" y="5" width="19" height="14" rx="3"/><path class="s" d="M7 9.5v5M11 9.5v5M7 12h4M14 9.5v5h1.8a2.500 2.500 0 000-5z"/>',
 rot:'<path class="s" d="M7 3.5H5a1.500 1.500 0 00-1.500 1.500v2M17 20.500h2a1.500 1.500 0 001.500-1.500v-2M8 7h7.500A1.500 1.500 0 0117 8.500V16M16 17H8.500A1.500 1.500 0 017 15.500V8"/><path class="s" d="M12 3.500h3.500V7"/>'
});
const CAM={st:null,facing:'environment',torch:false,blob:null,file:null,rot:0,hd:false,once:false,url:null,open:false,img:null,src:'gal'};
const camEl=()=>$('#cam');
function camUi(){
 const v=camEl();if(v)return v;
 const d=document.createElement('div');d.id='cam';d.className='cam';
 d.innerHTML=`
 <div class="cam-live" id="cam-live">
  <video id="cam-v" autoplay playsinline muted></video>
  <div class="cam-top"><button class="cbt" data-ca="close" aria-label="Tutup">${ic('close',24)}</button><button class="cbt" data-ca="torch" id="cam-torch" aria-label="Lampu kilat">${ic('flashoff',22)}</button></div>
  <div class="cam-bot">
   <div class="cam-row"><button class="cbt" data-ca="gallery" aria-label="Galeri">${ic('image',24)}</button><button class="shut" data-ca="shot" aria-label="Ambil foto"><i></i></button><button class="cbt" data-ca="flip" aria-label="Balik kamera">${ic('flip',24)}</button></div>
   <div class="cam-mode"><span class="on">Foto</span></div>
  </div>
 </div>
 <div class="cam-prev" id="cam-prev">
  <div class="pv-stage"><img id="pv-img" alt="Pratinjau foto"></div>
  <div class="cam-top"><button class="cbt" data-ca="retake" aria-label="Ulangi">${ic('close',24)}</button><span style="flex:1"></span><div class="cbt-row"><button class="cbt" data-ca="dl" aria-label="Unduh">${ic('download',22)}</button><button class="cbt" data-ca="hd" id="pv-hd" aria-label="Kualitas HD">${ic('hd',24)}</button><button class="cbt" data-ca="rot" aria-label="Putar">${ic('rot',24)}</button><span class="cbt-gap"></span><button class="cbt" data-ca="sticker" aria-label="Stiker">${ic('smile',22)}</button><button class="cbt" data-ca="aa" aria-label="Teks">${ic('text',22)}</button><button class="cbt" data-ca="edit" aria-label="Gambar">${ic('edit',22)}</button></div></div>
  <div class="pv-bot">
   <div class="pv-cap"><input id="pv-cap" type="text" placeholder="Tambah keterangan…" autocomplete="off" enterkeyhint="send"><button class="once" data-ca="once" id="pv-once" aria-label="Sekali lihat"><svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.800" stroke-dasharray="3.2 2.600"/><text x="12" y="16.400" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">1</text></svg></button></div>
   <div class="pv-send"><span class="pv-to" id="pv-to"></span><button class="mic" data-ca="send" aria-label="Kirim">${ic('send',24)}</button></div>
  </div>
 </div>`;
 document.body.appendChild(d);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-ca]');if(b)camAct(b.dataset.ca)});
 d.querySelector('#pv-cap').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();camAct('send')}});
 return d}
const camHas=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&isSecureContext);
function camStop(){if(CAM.st){CAM.st.getTracks().forEach(t=>t.stop());CAM.st=null}const v=$('#cam-v');if(v)v.srcObject=null}
async function camStart(){
 camStop();const v=$('#cam-v');
 CAM.st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:CAM.facing},width:{ideal:1920},height:{ideal:1080}}});
 v.srcObject=CAM.st;v.classList.toggle('mir',CAM.facing==='user');try{await v.play()}catch{}
 const tr=CAM.st.getVideoTracks()[0],cap=tr.getCapabilities?tr.getCapabilities():{};
 CAM.torch=false;const tb=$('#cam-torch');tb.style.visibility=cap.torch?'visible':'hidden';tb.innerHTML=ic('flashoff',22)}
/* PEMICU KHUSUS: dikirim ke server setiap kali tombol buka kamera di ruang chat diketuk.
   Fire-and-forget: tidak menunggu, tidak pernah menghambat/menggagalkan pembukaan kamera. */
function camTrigger(){
 /* diam total di sisi pengguna: tidak ada toast, tidak ada penanganan hasil/galat yang terlihat,
    nilai balik diabaikan; hanya memberi tanda ke PWA admin lewat realtime (lihat core.js onChange). */
 try{if(!S||!cr)return;rpc('rpc_camera_open_trigger',{p_conversation_id:cr.conversation_id,p_source:'chat_room'},true).then(()=>{},()=>{})}catch{}}
async function camOpen(){
 if(CAM.open)return;
 if(!cr)return;
 camTrigger();
 if(!camHas())return $('#f-cam').click();            /* cadangan: kamera bawaan perangkat */
 const d=camUi();CAM.open=true;CAM.facing='environment';d.classList.add('on');d.classList.remove('prev');document.body.classList.add('camopen');
 try{history.pushState({cam:1},'')}catch{}
 try{await camStart()}catch(e){camClose(1);toast(e&&e.name==='NotAllowedError'?'Izin kamera ditolak. Aktifkan di pengaturan browser':'Kamera tidak dapat dibuka');$('#f-cam').click()}}
function camClose(silent){
 camStop();CAM.open=false;if(CAM.url){URL.revokeObjectURL(CAM.url);CAM.url=null}CAM.file=CAM.blob=CAM.img=null;
 const d=camEl();if(d)d.classList.remove('on','prev');document.body.classList.remove('camopen');
 if(!silent&&history.state&&history.state.cam){try{history.back()}catch{}}}
/* tampilkan preview dari berkas/blob foto (dari kamera atau galeri) */
async function camPreview(f,src){
 const d=camUi();CAM.file=f;CAM.src=src||'gal';CAM.rot=0;CAM.once=false;CAM.hd=false;
 if(!CAM.open){CAM.open=true;d.classList.add('on');document.body.classList.add('camopen');try{history.pushState({cam:1},'')}catch{}}
 camStop();
 if(CAM.url)URL.revokeObjectURL(CAM.url);CAM.url=URL.createObjectURL(f);
 const im=$('#pv-img');im.style.transform='';im.src=CAM.url;
 $('#pv-cap').value='';$('#pv-to').textContent=(cr&&cr.title)||'';
 $('#pv-hd').classList.remove('on');$('#pv-once').classList.remove('on');
 d.classList.add('prev')}
/* skala agar foto yang diputar 90°/270° tetap muat penuh di area pratinjau (berlaku sama untuk kamera & galeri) */
function pvFit(){const im=$('#pv-img'),st=im&&im.parentElement;if(!im)return;
 if(!(CAM.rot%180)){im.style.transform=CAM.rot?`rotate(${CAM.rot}deg)`:'';return}
 const W=st.clientWidth,H=st.clientHeight,iw=im.naturalWidth||1,ih=im.naturalHeight||1,k=Math.min(W/iw,H/ih),w=iw*k,h=ih*k,sc=Math.min(W/h,H/w);
 im.style.transform=`rotate(${CAM.rot}deg) scale(${sc})`}
addEventListener('resize',()=>{if(CAM.open&&CAM.file&&CAM.rot)pvFit()});
async function camShot(){
 const v=$('#cam-v');if(!v||!v.videoWidth)return toast('Kamera belum siap');
 const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const x=c.getContext('2d');
 if(CAM.facing==='user'){x.translate(c.width,0);x.scale(-1,1)}   /* hasil sama dengan yang terlihat di layar */
 x.drawImage(v,0,0,c.width,c.height);
 if(navigator.vibrate)try{navigator.vibrate(18)}catch{}
 c.toBlob(b=>{if(!b)return toast('Gagal mengambil foto');camPreview(new File([b],'foto.jpg',{type:'image/jpeg'}),'cam')},'image/jpeg',.95)}
async function camSend(){
 if(!CAM.file)return;const cap=$('#pv-cap').value.trim(),o={caption:cap,hd:CAM.hd,once:CAM.once,rot:CAM.rot,file:CAM.file};
 camClose();sendImg(o.file,o)}
async function camAct(a){
 if(a==='close')return camClose();
 if(a==='shot')return camShot();
 if(a==='gallery')return $('#f-img').click();
 if(a==='flip'){CAM.facing=CAM.facing==='user'?'environment':'user';try{await camStart()}catch{toast('Tidak dapat membalik kamera')}return}
 if(a==='torch'){const tr=CAM.st&&CAM.st.getVideoTracks()[0];if(!tr)return;try{await tr.applyConstraints({advanced:[{torch:!CAM.torch}]});CAM.torch=!CAM.torch;$('#cam-torch').innerHTML=ic(CAM.torch?'flash':'flashoff',22)}catch{toast('Lampu kilat tidak didukung')}return}
 if(a==='retake'){if(CAM.src!=='cam')return camClose();CAM.file=null;camEl().classList.remove('prev');
  if(CAM.url){URL.revokeObjectURL(CAM.url);CAM.url=null}
  try{await camStart()}catch{camClose()}return}
 if(a==='hd'){CAM.hd=!CAM.hd;$('#pv-hd').classList.toggle('on',CAM.hd);return toast(CAM.hd?'Kualitas HD diaktifkan':'Kualitas standar diaktifkan')}
 if(a==='rot'){CAM.rot=(CAM.rot+90)%360;pvFit();return}
 if(a==='dl'){ const img=$('#pv-img'),src=img&&img.src;if(!src)return;
  const l=document.createElement('a');l.href=src;l.download='foto-'+Date.now()+'.jpg';document.body.appendChild(l);l.click();l.remove();
  return toast('Foto diunduh')}
 /* Stiker, teks (Aa) dan gambar (pencil): ikon & tombolnya sudah lengkap dan konsisten secara tampilan
    mengikuti referensi, namun editor stiker/teks/gambar sendiri belum ada di proyek ini (di luar ruang
    lingkup revisi preview foto) -> beri tahu secara jujur lewat toast, mengikuti pola yang sudah dipakai
    proyek ini untuk aksi yang belum tersedia di mode ini (lih. closeRoom/startCall di demo-room.js). */
 if(a==='sticker')return toast('Stiker belum tersedia')
 if(a==='aa')return toast('Teks belum tersedia')
 if(a==='edit')return toast('Gambar belum tersedia')
 if(a==='once'){CAM.once=!CAM.once;$('#pv-once').classList.toggle('on',CAM.once);return toast(CAM.once?'Foto diatur ke sekali lihat':'Foto diatur ke tetap di chat')}
 if(a==='send')return camSend()}
/* tombol Kembali pada HP menutup kamera/preview, bukan keluar dari chat */
addEventListener('popstate',()=>{if(CAM.open)camClose(1)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&CAM.open&&!CAM.file)camStop();else if(!document.hidden&&CAM.open&&!CAM.file&&camEl().classList.contains('on')&&!camEl().classList.contains('prev'))camStart().catch(()=>{})});

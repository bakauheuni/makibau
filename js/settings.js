'use strict';
/* Halaman Anda: profil, daftar pengaturan, privasi, akun. */
const SROWS=[['devices','Perangkat tertaut','Gunakan WhatsApp di perangkat lain','soon'],['key','Akun','Notifikasi keamanan, ganti nomor','acc'],['lockl','Privasi','Akun diblokir, pesan sementara','priv'],['list','Daftar','Kelola orang dan grup','soon'],['chatl','Chat','Tema, wallpaper, riwayat obrolan','soon'],['cal','Acara','Lihat dan kelola acara','soon'],['bell','Notifikasi','Pesan, grup & nada dering panggilan','push'],['usage','Penyimpanan dan data','Penggunaan jaringan, unduh otomatis','soon'],['shield','Kontrol orang tua','Pengaturan untuk keluarga Anda','soon'],['access','Aksesibilitas','Tingkatkan kontras, animasi','soon'],['globe','Bahasa Aplikasi','Bahasa Indonesia (bahasa perangkat)','soon'],['help','Bantuan dan masukan','Pusat Bantuan, hubungi kami, Kebijakan Privasi','help'],['group','Undang teman','','invite']];
const MAPPS=[['insta','Instagram','https://www.instagram.com/'],['fb','Facebook','https://www.facebook.com/'],['threads','Threads','https://www.threads.net/'],['metaai','Aplikasi Meta AI','https://www.meta.ai/']];
const srow=(i,t,s,a)=>`<div class="srow" data-a="${a}" data-k="${esc((t+' '+s).toLowerCase())}"><div class="ic">${ic(i,24)}</div><div class="tx"><div class="tt">${t}</div>${s?`<div class="st">${s}</div>`:''}</div></div>`;
function renderMe(){
 if(!ME)return;
 const n=$('#nav .me'),nm=esc(ME.display_name||'');
 $('#pbar-t').textContent=ME.display_name||'';
 $('#p-settings').innerHTML=`<div class="pcover"><button class="bubble ${ME.about?'':'prompt'}" data-a="eabout">${ME.about?esc(ME.about):'Ekspresikan diri Anda menggunakan emoji!'}</button></div>
 <div class="psheet"><div class="profile-main"><button class="pav" data-a="avup" aria-label="Ganti foto profil">${av(ME.avatar_url,ME.display_name,112)}</button><button class="pname" data-a="acc"><h2>${nm}</h2><span class="pchev">${ic('down',24)}</span></button></div></div>
 <div class="plist">
  ${SROWS.slice(0,10).map(r=>srow(...r)).join('')}
  ${CFG.admin?srow('usage','Uji realtime','Alat diagnostik koneksi dan latensi','labopen'):''}
  ${SROWS.slice(10).map(r=>srow(...r)).join('')}
  <div class="hr"></div>
  <div class="srow meta" data-a="soon" data-k="akun meta"><div class="ic">${ic('inf',24)}</div><div class="tx"><div class="tt">Akun Meta</div><div class="st">Kelola pengalaman Anda di WhatsApp, Facebook, Instagram, dan aplikasi serta perangkat Meta lainnya.</div></div></div>
  <div class="hr"></div>
  <div class="also">Juga dari Meta</div>
  <div class="apps">${MAPPS.map(x=>`<a href="${x[2]}" target="_blank" rel="noopener noreferrer"><i>${ic(x[0],28)}</i>${x[1]}</a>`).join('')}</div>
 </div>
 <div class="snone" id="snone">Tidak ada hasil</div>`;
 if($('#sheet.on [data-pv]'))privSheet();
 if($('#d-updates'))renderDemo();
 if(n)n.parentElement.innerHTML=av(ME.avatar_url,ME.display_name,27).replace('<img','<img class="me"')
}
function privSheet(){sheet(`<h3 class="sht" data-pv>Privasi</h3>
 <div class="srow sh" data-a="tg:show_last_seen"><div class="tx"><div class="tt">Terakhir dilihat dan online</div></div><span class="tgl ${ME.show_last_seen?'on':''}"></span></div>
 <div class="srow sh" data-a="tg:send_read_receipts"><div class="tx"><div class="tt">Laporan dibaca</div><div class="st">Jika dimatikan, centang biru tidak terkirim</div></div><span class="tgl ${ME.send_read_receipts?'on':''}"></span></div>`)}
const accRow=(i,t,a)=>`<div class="srow sh" data-a="${a||'soon'}"><div class="ic">${ic(i,24)}</div><div class="tx"><div class="tt">${t}</div></div></div>`;
function accPage(){
 $('#acc-page').innerHTML=`
 <div class="hdr"><button class="ib" data-a="accclose" aria-label="Kembali">${ic('back',24)}</button><h1>Akun</h1><button class="ib" data-a="menu" aria-label="Menu lainnya">${ic('more',24)}</button></div>
 <div class="list">
  ${accRow('personplus','Tambah akun')}
  <div class="hr"></div>
  <div class="also">Login dan keamanan</div>
  ${accRow('passkey','Passkey')}
  ${accRow('dots3','Kata sandi')}
  ${accRow('mail','Alamat email')}
  ${accRow('lockcheck','Verifikasi dua langkah')}
  ${accRow('shield','Notifikasi keamanan')}
  <div class="hr"></div>
  <div class="also">Akun Anda</div>
  ${accRow('at','Nama pengguna')}
  ${accRow('phoneswap','Ganti nomor telepon')}
  ${accRow('sliders','Preferensi iklan untuk Akun Meta')}
  <div class="hr"></div>
  <div class="srow sh" data-a="logout"><div class="ic" style="color:#d3174d">${ic('logout',24)}</div><div class="tx"><div class="tt" style="color:#d3174d">Logout</div></div></div>
 </div>`;
 $('#acc-page').classList.add('on')
}
function accMenu(){
 popMenu([
  [`${ic('doc',20)}<span>Minta info akun</span>`,ACT.soon],
  [`${ic('trash',20)}<span>Hapus permanen akun</span>`,ACT.soon]
 ]);
 const m=$('.menu');m.classList.add('acc');m.lastElementChild.style.color='#d3174d'
}
async function inviteFriend(){const d={title:'WhatsApp',text:'Ayo chat dengan saya di WhatsApp.',url:isFile?PUBLIC_URL:location.origin};try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);toast('Tautan undangan disalin')}}catch(e){if(e&&e.name!=='AbortError')toast('Tidak dapat membagikan tautan')}}
function settingsSearch(on){document.body.classList.toggle('ssrch',on);const i=$('#pbar-q');if(on){i.value='';i.focus()}else{i.blur();i.value='';filterSettings('')}}
function filterSettings(q){q=q.trim().toLowerCase();let c=0;$$('#p-settings .srow[data-k]').forEach(r=>{const h=!q||r.dataset.k.includes(q);r.style.display=h?'':'none';if(h)c++});$$('#p-settings .hr,#p-settings .also,#p-settings .apps,#p-settings .pcover,#p-settings .psheet').forEach(x=>x.style.display=q?'none':'');$('#snone')&&($('#snone').style.display=q&&!c?'block':'none')}
async function patchMe(o){try{await rest('profiles?id=eq.'+me(),{m:'PATCH',b:o,h:{Prefer:'return=minimal'}});Object.assign(ME,o);renderMe()}catch(e){toast(e.message)}}
async function setAvatar(f){if(!f)return;try{const {b}=await shrink(f,512),path=`${me()}/${uid()}.jpg`;await up('avatars',path,b,'image/jpeg');await patchMe({avatar_url:`${U}/storage/v1/object/public/avatars/${path}`});toast('Foto profil diperbarui')}catch(e){toast(e.message)}}
function syncPbar(){$('#pbar').classList.toggle('solid',window.scrollY>140)}
addEventListener('scroll',syncPbar,{passive:true});
$('#pbar-q').addEventListener('input',e=>filterSettings(e.target.value));
$('#f-av').onchange=e=>{setAvatar(e.target.files[0]);e.target.value=''};
Object.assign(ACT,{
 topsearch:()=>settingsSearch(true),ssearch:()=>settingsSearch(true),ssclose:()=>settingsSearch(false),
 ename:()=>input('Nama Anda',ME.display_name,v=>v&&patchMe({display_name:v})),
 eabout:()=>input('Info',ME.about,v=>v&&patchMe({about:v})),
 avup:()=>$('#f-av').click(),acc:()=>accPage(),priv:()=>privSheet(),invite:()=>inviteFriend(),
 accclose:()=>$('#acc-page').classList.remove('on'),menu:()=>{if($('.menu'))return closeMenu();accMenu()},
 labopen:()=>{location.href='lab.html'}
});

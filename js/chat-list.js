'use strict';
/* Halaman Chat: daftar percakapan, filter, chat/grup baru. */
try{filter=sessionStorage.getItem('wa_filter')||'Semua'}catch{}
function renderChips(){const n=CH.filter(c=>c.unread_count>0||c.marked_unread).length;$('#chips').innerHTML=[['Semua'],['Belum dibaca',n],['Favorit'],['Grup']].map(c=>`<button class="chip ${filter===c[0]?'on':''}" data-f="${c[0]}">${c[0]}${c[1]?' <span>'+c[1]+'</span>':''}</button>`).join('')}
function renderChats(){renderChips();const q=$('#q').value.toLowerCase();
 const L=CH.filter(c=>!!c.is_archived===showArc&&(filter==='Semua'||(filter==='Belum dibaca'&&(c.unread_count>0||c.marked_unread))||(filter==='Grup'&&c.type==='group')||(filter==='Favorit'&&c.is_favorite))&&((c.title||'')+' '+pv(c)).toLowerCase().includes(q));
 const na=CH.filter(c=>c.is_archived).length;
 const row=c=>{const u=c.unread_count>0?c.unread_count:c.marked_unread?-1:0;return `<div class="row" data-chat="${c.conversation_id}"><div class="av">${av(c.avatar_url,c.title)}</div><div class="tx"><div class="l1"><span class="nm">${esc(c.title||'(tanpa nama)')}</span><span class="tm ${u?'g':''}">${c.last_message_id?lt(c.last_message_at):''}</span></div><div class="l2"><span class="pv"><span class="t1">${esc(pv(c))}</span></span><span class="pi">${muted(c)?ic('mute',16):''}${u?`<span class="bd${u<0?' dot':''}">${u>0?u:''}</span>`:c.is_pinned?ic('pin',16):''}</span></div></div></div>`};
 let h=showArc?`<div class="arc" data-a="arcback">${ic('back',22)}Diarsipkan</div>`:'';
 if(!showArc&&na&&filter==='Semua'&&!q)h+=`<div class="arc" data-a="arc">${ic('archive',22)}<span style="flex:1">Diarsipkan</span><span style="color:var(--g);font-size:13px">${na}</span></div>`;
 h+=L.length?L.map(row).join(''):`<div class="enc" style="padding-top:60px">${q?'Tidak ada hasil':CH.length?'Tidak ada chat':'Belum ada obrolan. Ketuk tombol hijau untuk memulai chat baru.'}</div>`;
 if(!showArc&&filter==='Semua')h+=`<div class="endline"></div><div class="enc">${ic('lockl',14)}<span>Pesan Anda tersimpan aman di akun Anda</span></div>`;
 $('#clist').innerHTML=h}
/* ---------- chat baru / grup ---------- */
let G=null;
function newChat(group){G=group?{sel:new Map(),t:''}:null;
 sheet(`<h3 class="sht">${group?'Grup baru':'Chat baru'}</h3>${group?'<input class="fld" id="g-t" placeholder="Nama grup" maxlength="100">':'<button class="pkr" data-a="grp"><i style="background:#1fa855;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#fff">'+ic('group',22)+'</i>Grup baru</button>'}<input class="fld" id="u-q" placeholder="Cari nama atau username" autocapitalize="none"><div id="u-l"><div class="enc">Ketik minimal 2 huruf untuk mencari pengguna</div></div>${group?'<button class="pb" id="g-go" style="margin-top:10px">Buat grup</button>':''}`);
 let t;$('#u-q').oninput=e=>{clearTimeout(t);const q=e.target.value.trim();t=setTimeout(()=>searchU(q),250)};
 if(group)$('#g-go').onclick=mkGroup}
async function searchU(q){const l=$('#u-l');if(!l)return;if(q.length<2){l.innerHTML='<div class="enc">Ketik minimal 2 huruf untuk mencari pengguna</div>';return}
 try{const r=(await rpc('rpc_search_users',{p_q:q}))||[];l.innerHTML=r.length?r.filter(u=>u.id!==me()).map(u=>`<button class="pkr${G&&G.sel.has(u.id)?' sl':''}" data-u="${u.id}" data-n="${esc(u.display_name||u.username)}">${av(u.avatar_url,u.display_name||u.username,42)}<span>${esc(u.display_name||u.username)}<small>@${esc(u.username)} · ${esc(u.about||'')}</small></span>${G&&G.sel.has(u.id)?'<span class="ck2">✓</span>':''}</button>`).join(''):'<div class="enc">Pengguna tidak ditemukan</div>'}catch(e){l.innerHTML=`<div class="enc">${esc(e.message)}</div>`}}
async function pickU(id,n,el){if(G){G.sel.has(id)?G.sel.delete(id):G.sel.set(id,n);const q=$('#u-q').value.trim();return searchU(q)}
 try{const cid=await rpc('rpc_get_or_create_direct',{p_other:id});closeSheet();await loadChats();goRoom(cid)}catch(e){toast(e.message)}}
async function mkGroup(){const t=$('#g-t').value.trim();if(!t)return toast('Isi nama grup');if(!G.sel.size)return toast('Pilih minimal 1 anggota');
 try{const cid=await rpc('rpc_create_group',{p_title:t,p_member_ids:[...G.sel.keys()],p_avatar:null});closeSheet();await loadChats();goRoom(cid)}catch(e){toast(e.message)}}
Object.assign(ACT,{
 newchat:()=>newChat(0),grp:()=>newChat(1),
 arc:()=>{showArc=true;renderChats()},arcback:()=>{showArc=false;renderChats()},
 topsearch:()=>$('#q').focus(),
 menu:()=>{if($('.menu'))return closeMenu();
  popMenu([['Grup baru',()=>newChat(1)],['Siaran baru',ACT.soon],['Perangkat tertaut',ACT.soon],['Berbintang',ACT.soon],['Baca semua',readAll],['Acara',ACT.soon]]);
  $('.menu').classList.add('wa')}
});
document.addEventListener('click',e=>{const g=x=>e.target.closest(x);let el;
 if(el=g('#sheet [data-u]'))return pickU(el.dataset.u,el.dataset.n,el);
 if(el=g('[data-f]')){filter=el.dataset.f;try{sessionStorage.setItem('wa_filter',filter)}catch{}return renderChats()}
 if(el=g('[data-chat]'))return goRoom(el.dataset.chat)});
$('#q').addEventListener('input',renderChats);
{let p,x0,y0;const cancel=()=>{clearTimeout(p);p=0};
 $('#clist').addEventListener('pointerdown',e=>{const r=e.target.closest('[data-chat]');if(!r)return;x0=e.clientX;y0=e.clientY;p=setTimeout(()=>{p=0;r.dataset.lp=1;chatMenu(r.dataset.chat)},450)});
 $('#clist').addEventListener('pointermove',e=>{if(p&&(Math.abs(e.clientX-x0)>8||Math.abs(e.clientY-y0)>8))cancel()});['pointerup','pointercancel'].forEach(t=>$('#clist').addEventListener(t,cancel));
 $('#clist').addEventListener('click',e=>{const r=e.target.closest('[data-lp]');if(r){e.stopImmediatePropagation();e.preventDefault();delete r.dataset.lp}},true);
 $('#clist').addEventListener('contextmenu',e=>{e.preventDefault();const r=e.target.closest('[data-chat]');if(r){cancel();chatMenu(r.dataset.chat)}});}

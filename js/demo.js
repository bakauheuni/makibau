'use strict';
/* Data contoh hardcode untuk tab Pembaruan, Komunitas, Panggilan (belum ada backend). */
const DEMO={
 status:[['Rina Ayu','Hari ini 20.14'],['Budi Santoso','Hari ini 18.40'],['Tim Proyek','Hari ini 09.05'],['Maya','Kemarin 22.31']],
 viewed:[['Dimas','Kemarin 15.02']],
 channels:[['Info Teknologi','Berita gadget dan aplikasi terbaru','12 rb pengikut'],['Resep Harian','Satu resep praktis setiap hari','8,4 rb pengikut'],['Kabar Olahraga','Skor dan jadwal pertandingan','21 rb pengikut']],
 comms:[['Warga Perumahan Melati',['Pengumuman','Kerja bakti','Jual beli warga'],'3 grup'],['Alumni SMA 2004',['Pengumuman','Reuni 2027'],'2 grup'],['Komunitas Sepeda Pagi',['Pengumuman','Rute dan jadwal','Bengkel dan servis'],'3 grup']],
 calls:[['Rina Ayu','in','Hari ini 19.52',false],['Budi Santoso','missed','Hari ini 17.10',true],['Mama','out','Hari ini 12.30',false],['Dimas','out','Kemarin 21.45',true],['Maya','missed','Kemarin 08.15',false],['Tim Proyek','in','2 hari lalu 16.20',false],['Pak RT','out','3 hari lalu 10.05',false]]
};
function renderDemo(){
 const rowS=(n,t,ring)=>`<div class="row" data-a="soon"><div class="av"><span class="${ring?'ring':'ring off'}">${av(null,n,45)}</span></div><div class="tx"><div class="nm">${esc(n)}</div><div class="pv">${esc(t)}</div></div></div>`;
 if($('#d-updates'))$('#d-updates').innerHTML=`<div class="h2">Status</div>
  <div class="row" data-a="soon"><div class="av"><span class="ring off mine">${av(ME&&ME.avatar_url,ME&&ME.display_name||'Anda',45)}<b class="plus">+</b></span></div><div class="tx"><div class="nm">Status saya</div><div class="pv">Ketuk untuk menambah pembaruan status</div></div></div>
  <div class="sub">Terbaru</div>${DEMO.status.map(x=>rowS(x[0],x[1],1)).join('')}
  <div class="sub">Dilihat</div>${DEMO.viewed.map(x=>rowS(x[0],x[1],0)).join('')}
  <div class="h2 updates-channel-title">Saluran</div>
  ${DEMO.channels.map(c=>`<div class="row" data-a="soon"><div class="av">${av(null,c[0],45)}</div><div class="tx"><div class="nm">${esc(c[0])}</div><div class="pv">${esc(c[1])}</div><div class="pv sm">${esc(c[2])}</div></div><button class="fol" data-a="soon">Ikuti</button></div>`).join('')}`;
 if($('#d-community'))$('#d-community').innerHTML=`<div class="row" data-a="soon"><div class="av"><span class="rnd sq">${ic('plus',24)}</span></div><div class="tx"><div class="nm">Komunitas baru</div></div></div>
  ${DEMO.comms.map(c=>`<div class="cm"><div class="row" data-a="soon"><div class="av"><span class="sqav">${av(null,c[0],45)}</span></div><div class="tx"><div class="nm">${esc(c[0])}</div></div></div>${c[1].map((g,i)=>`<div class="row sg" data-a="soon"><div class="av">${av(null,g,36)}</div><div class="tx"><div class="nm">${esc(g)}</div><div class="pv">${i?'Pesan terakhir di grup ini':'Pengumuman dari admin'}</div></div></div>`).join('')}<div class="vall" data-a="soon">Lihat semua <span>${c[2]}</span></div></div>`).join('')}`;
 if($('#d-calls'))$('#d-calls').innerHTML=DEMO.calls.map(c=>`<div class="row" data-a="soon"><div class="av">${av(null,c[0],45)}</div><div class="tx"><div class="nm"${c[1]==='missed'?' style="color:var(--red)"':''}>${esc(c[0])}</div><div class="pv">${ic(c[1]==='out'?'out':'missed',15,c[1]==='in'?'color:var(--g);transform:rotate(180deg)':c[1]==='missed'?'color:var(--red)':'color:var(--g)')}${esc(c[2])}</div></div><button class="ib" data-a="soon" aria-label="${c[3]?'Video':'Telepon'}">${ic(c[3]?'video':'phoneo',22)}</button></div>`).join('')+`<div class="enc">${ic('lockl',14)}<span>Panggilan pribadi Anda terenkripsi ujung ke ujung</span></div>`}
ON_ME.push(renderDemo);

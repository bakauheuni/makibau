'use strict';
/* Konsol uji realtime (khusus admin, CFG.admin). */
async function rawSend(cid,body){const id=uid();PING[id]=performance.now();try{await rest('messages',{m:'POST',b:{id,client_id:id,conversation_id:cid,sender_id:me(),kind:'text',body,payload:{}},h:{Prefer:'return=minimal'}})}catch(e){delete PING[id];lg('GAGAL kirim: '+e.message)}}
function renderLab(){if(!CFG.admin||tab!=='lab')return;const open=ws&&ws.readyState===1;
 $('#p-lab').innerHTML=`<header class="hdr"><h1>Uji realtime</h1></header>
 <div class="srow"><div class="ic">${ic('globe',24)}</div><div class="tx"><div class="tt">Realtime: ${open?'<b style="color:#1d9b5a">terhubung</b>':'<b style="color:#d3174d">terputus</b>'}</div><div class="st">Latensi terakhir: ${lastLat} · Chat: ${CH.length} · Belum dibaca: ${CH.reduce((a,c)=>a+(c.unread_count||0),0)}</div></div></div>
 ${[['ping','🏓 Kirim ping & ukur latensi'],['burst','⚡ Kirim 10 pesan beruntun'],['recon','🔌 Putuskan realtime (uji sambung ulang)'],['auto',(AUTO?'✅':'⬜')+' Balas otomatis pesan dari user'],['clr','🧹 Kosongkan log']].map(x=>`<div class="srow" data-a="lab:${x[0]}"><div class="tx" style="padding-left:20px"><div class="tt">${x[1]}</div></div></div>`).join('')}
 <div class="also">Log kejadian</div><pre style="margin:0;padding:8px 16px 90px;font:12px/18px ui-monospace,monospace;white-space:pre-wrap;color:#3b4a54;user-select:text">${esc(LOG.join('\n')||'(kosong)')}</pre>`}
async function labAct(k){const c=CH[0];if(['ping','burst'].includes(k)&&!c)return toast('Belum ada percakapan');
 if(k==='ping'){lg('kirim ping…');rawSend(c.conversation_id,'🏓 ping '+new Date().toLocaleTimeString())}
 else if(k==='burst'){const t=performance.now();lg('kirim 10 pesan beruntun…');for(let i=1;i<=10;i++)await rawSend(c.conversation_id,`Uji beruntun ${i}/10`);lg('10 pesan terkirim dalam '+Math.round(performance.now()-t)+' ms')}
 else if(k==='recon'){lg('memutus koneksi (uji)…');ws&&ws.close()}else if(k==='auto'){AUTO=!AUTO;lg('balas otomatis '+(AUTO?'AKTIF':'mati'))}else if(k==='clr')LOG.length=0;
 renderLab()}

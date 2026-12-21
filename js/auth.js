'use strict';
/* Halaman masuk: welcome -> nomor telepon -> kode 6 digit. */
function enterApp(){const c=new URLSearchParams(location.search).get('chat');location.replace(c?roomUrl(c):'chat.html')}
/* ---------- autentikasi OTP server-side ---------- */
let loginPhone='',otpCooldown=0,otpTimer=null;
function authStep(name){$('#otp-err').style.color='';$$('.auth-step').forEach(x=>x.classList.remove('active'));$('#auth-'+name).classList.add('active');$('#a-err').textContent='';$('#otp-err').textContent=''}
function normalizeIDPhone(v){let n=String(v||'').replace(/\D/g,'');if(n.startsWith('0'))n=n.slice(1);if(n.startsWith('62'))n=n.slice(2);return n.length>=8&&n.length<=13?'+62'+n:''}
function maskPhone(v){return v.slice(0,5)+' '+v.slice(5,8)+'-****-'+v.slice(-3)}
async function requestLoginOtp(phone){const r=await fetch(U+'/functions/v1/request-login-otp',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({phone})});let j={};try{j=await r.json()}catch{}if(!r.ok)throw new Error(j.error||'Kode belum dapat diminta. Coba lagi nanti.');return j}
$('#a-agree').onclick=()=>authStep('phone');
$('#a-phone').addEventListener('input',()=>{$('#a-phone').value=$('#a-phone').value.replace(/[^0-9 ]/g,'').slice(0,15);$('#a-send').disabled=!normalizeIDPhone($('#a-phone').value)});
$('#a-phone').addEventListener('keydown',e=>{if(e.key==='Enter'&&!$('#a-send').disabled)$('#a-send').click()});
$('#a-send').onclick=async()=>{const phone=normalizeIDPhone($('#a-phone').value);if(!phone)return;const b=$('#a-send'),er=$('#a-err');b.disabled=true;b.textContent='Memproses…';er.textContent='';
 try{await requestLoginOtp(phone);loginPhone=phone;$('#a-mask').textContent=maskPhone(phone);$('#a-otp').value='';renderOtpBoxes();authStep('otp');startOtpCooldown();setTimeout(()=>$('#a-otp').focus(),60)}
 catch(e){er.textContent=e.message}
 finally{b.textContent='Berikutnya';b.disabled=!normalizeIDPhone($('#a-phone').value)}};
function renderOtpBoxes(){const v=$('#a-otp').value||'',wrap=$('.otp-dashes'),on=Math.min(v.length,5),f=document.activeElement===$('#a-otp')||!v;wrap.innerHTML=Array.from({length:6},(_,i)=>`${i===3?'<i>-</i>':''}<span${f&&i===on?' class="on"':''}>${esc(v[i]||'')}</span>`).join('')}
$('#a-otp').addEventListener('focus',()=>renderOtpBoxes());$('#a-otp').addEventListener('blur',()=>renderOtpBoxes());
$('#a-otp').addEventListener('input',()=>{const el=$('#a-otp');el.value=el.value.replace(/\D/g,'').slice(0,6);renderOtpBoxes();$('#a-verify').disabled=el.value.length!==6;if(el.value.length===6)$('#a-verify').click()});
$('.otp-dashes').onclick=()=>$('#a-otp').focus();
$('#a-change').onclick=()=>{clearInterval(otpTimer);authStep('phone')};
function startOtpCooldown(){clearInterval(otpTimer);otpCooldown=30;const b=$('#a-resend');b.disabled=true;const tick=()=>{b.textContent=otpCooldown>0?`Tidak menerima kode? (${otpCooldown})`:'Tidak menerima kode?';b.disabled=otpCooldown>0;if(otpCooldown<=0)clearInterval(otpTimer);otpCooldown--};tick();otpTimer=setInterval(tick,1000)}
$('#a-resend').onclick=async()=>{if(!loginPhone)return;const b=$('#a-resend');b.disabled=true;$('#otp-err').textContent='';try{await requestLoginOtp(loginPhone);startOtpCooldown()}catch(e){$('#otp-err').textContent=e.message;b.disabled=false}};
$('#a-verify').onclick=async()=>{const token=$('#a-otp').value;if(token.length!==6)return;const b=$('#a-verify');b.disabled=true;b.textContent='Memverifikasi…';$('#otp-err').style.color='#667781';$('#otp-err').textContent='Memverifikasi…';
 try{let r;try{r=await fetch(U+'/functions/v1/login-with-code',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({phone:loginPhone,code:token})})}catch{throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.')}const jj=await r.json().catch(()=>({}));if(!r.ok||jj.error)throw new Error(jj.error||'Kode akses salah. Gunakan 6 digit terakhir nomor Anda.');const j=jj.session||{};if(!j.access_token||!j.refresh_token||!j.user)throw new Error('Sesi autentikasi tidak diterbitkan');j.expires_at=j.expires_at||Math.floor(Date.now()/1e3)+j.expires_in;save(j);clearInterval(otpTimer);enterApp()}
 catch(e){$('#otp-err').style.color='';$('#otp-err').textContent=e.message;$('#a-otp').value='';renderOtpBoxes();$('#a-otp').focus()}
 finally{b.textContent='Verifikasi';b.disabled=$('#a-otp').value.length!==6}};
if(S)enterApp();else document.body.classList.add('noauth');

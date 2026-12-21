/*!
 * call-popup.js — Popup panggilan bergaya WhatsApp (tanpa dependensi)
 *
 * Pakai:
 *   <script src="call-popup.js"></script>
 *   const popup = CallPopup.create();                 // overlay layar penuh
 *   popup.on('answer',  info => { ... });
 *   popup.on('end',     r    => console.log(r.duration));
 *   popup.incoming({ name: 'Naruto', number: '+62 857-7933-9106', avatar: 'https://…/foto.jpg' });
 *
 * Mode inline (di dalam elemen tertentu, elemen induk perlu position:relative dan tinggi):
 *   CallPopup.create({ container: document.querySelector('#kotak') });
 *
 * Butuh browser dengan container query units (Chrome/Edge 105+, Safari 16+, Firefox 110+).
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  CSS — semua selektor diawali .cp-  (tidak bocor ke halaman induk)   *
   *  Satuan --cp-u = 1px pada kanvas desain 720 x 1465                   *
   * ------------------------------------------------------------------ */
  var WALL = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='420' height='420' viewBox='0 0 420 420' fill='none' stroke='%23111d26' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><circle cx='50' cy='50' r='24'/><path d='M38 50h24M50 38v24'/><path d='M140 30l8 18 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2z'/><rect x='230' y='28' width='46' height='34' rx='6'/><circle cx='253' cy='45' r='9'/><path d='M330 70c-20-14-34-30-24-44 8-10 22-6 24 6 2-12 16-16 24-6 10 14-4 30-24 44z'/><path d='M370 140l30 20-30 20z'/><circle cx='60' cy='140' r='28'/><path d='M46 144q14 16 28 0'/><circle cx='52' cy='132' r='2'/><circle cx='68' cy='132' r='2'/><path d='M150 120h60v50h-60z'/><path d='M150 138h60M170 120v-10h20v10'/><path d='M270 110c14 0 24 10 24 24s-10 24-24 24-24-10-24-24 10-24 24-24zM258 134h24M270 122v24'/><path d='M20 230h50l-8 36H28z'/><path d='M30 230c0-14 30-14 30 0'/><path d='M120 220l30 14-30 14-30-14z'/><path d='M90 236v22l30 14 30-14v-22'/><path d='M200 230a26 26 0 1 0 0 .1M200 244v-14h10'/><path d='M280 240l20-20 20 20-20 40z'/><path d='M360 230c10 0 18 8 18 18s-8 18-18 18-18-8-18-18 8-18 18-18zM352 246l6 6 10-12'/><path d='M40 330c20-20 40-20 60 0M52 342c12-10 24-10 36 0'/><circle cx='70' cy='360' r='4'/><path d='M150 320h46v46h-46zM150 343h46M173 320v46'/><path d='M240 330l26-14 26 14v30l-26 14-26-14z'/><path d='M330 320l16 30-16 30-16-30z'/><path d='M390 330l14 0M397 323v14'/><path d='M10 400h40M20 390v20M40 390v20'/><path d='M110 392q20-24 40 0 20 24 40 0'/><path d='M230 395h40M230 405h26'/></svg>";

  var CSS = [
    '.cp-root{--cp-bg:#0a131a;--cp-text:#fff;--cp-muted:#8696a0;--cp-label:#9aa6ad;--cp-avatar-bg:#cbebfa;--cp-red:#e8003d;--cp-green:#1fab60;--cp-dark:#1f2c34;',
    'position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:#000;container-type:size;',
    'font-family:Roboto,"Segoe UI",system-ui,-apple-system,Arial,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;line-height:normal;text-align:left}',
    '.cp-root.cp-inline{position:absolute;z-index:auto}',
    '.cp-root.cp-open{display:flex}',
    '.cp-root *{box-sizing:border-box;margin:0;padding:0}',
    '.cp-stage{container-type:inline-size;position:relative;overflow:hidden;background:var(--cp-bg);width:min(100cqw,calc(100cqh*720/1465));aspect-ratio:720/1465;--cp-u:calc(100cqw/720)}',
    '.cp-wall{position:absolute;inset:0;background-image:url("' + WALL + '");background-size:calc(var(--cp-u)*420) calc(var(--cp-u)*420);background-position:calc(var(--cp-u)*-20) calc(var(--cp-u)*-30)}',
    '.cp-screen{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .25s ease}',
    '.cp-screen.cp-on{opacity:1;visibility:visible}',
    '.cp-abs{position:absolute;left:0;width:100%;text-align:center}',

    /* teks umum */
    '.cp-name{top:calc(var(--cp-u)*145);height:calc(var(--cp-u)*64);line-height:calc(var(--cp-u)*64);font-size:calc(var(--cp-u)*49);font-weight:500;color:var(--cp-text);letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 calc(var(--cp-u)*40)}',
    '.cp-sub{top:calc(var(--cp-u)*222);height:calc(var(--cp-u)*40);line-height:calc(var(--cp-u)*40);font-size:calc(var(--cp-u)*30);color:var(--cp-muted);display:flex;align-items:center;justify-content:center;gap:calc(var(--cp-u)*10)}',
    '.cp-sub svg{width:calc(var(--cp-u)*29);height:calc(var(--cp-u)*29);flex:none}',

    /* avatar */
    '.cp-avatar{position:absolute;left:calc(var(--cp-u)*172);top:calc(var(--cp-u)*522);width:calc(var(--cp-u)*374);height:calc(var(--cp-u)*374);border-radius:50%;background:var(--cp-avatar-bg);overflow:hidden}',
    '.cp-avatar svg,.cp-avatar img{position:absolute;inset:0;width:100%;height:100%}',
    '.cp-avatar img{object-fit:cover}',

    /* tombol bulat + label (panggilan masuk & tidak dijawab) */
    '.cp-btn{position:absolute;width:calc(var(--cp-u)*97);height:calc(var(--cp-u)*97);border-radius:50%;display:flex;align-items:center;justify-content:center;border:0;outline:0;cursor:pointer;color:#fff;transform:translate(-50%,-50%);transition:transform .15s ease}',
    '.cp-btn:active{filter:brightness(.92)}',
    '.cp-btn:focus-visible{box-shadow:0 0 0 calc(var(--cp-u)*5) rgba(255,255,255,.45)}',
    '.cp-btn svg{width:calc(var(--cp-u)*50);height:calc(var(--cp-u)*50);fill:currentColor}',
    '.cp-red{background:var(--cp-red)}.cp-green{background:var(--cp-green)}.cp-dark{background:var(--cp-dark)}.cp-white{background:#fff;color:#111b21}',
    '.cp-lbl{position:absolute;transform:translateX(-50%);text-align:center;font-size:calc(var(--cp-u)*24.5);line-height:calc(var(--cp-u)*30);color:var(--cp-label);white-space:nowrap}',
    '.cp-xl{left:calc(var(--cp-u)*119.5)}.cp-xc{left:calc(var(--cp-u)*359.5)}.cp-xr{left:calc(var(--cp-u)*599.5)}',
    '.cp-lbl.cp-xl{left:calc(var(--cp-u)*120)}.cp-lbl.cp-xc{left:calc(var(--cp-u)*360)}.cp-lbl.cp-xr{left:calc(var(--cp-u)*600)}',

    /* panggilan masuk */
    '.cp-incoming .cp-btn{top:calc(var(--cp-u)*1298)}',
    '.cp-incoming .cp-lbl{top:calc(var(--cp-u)*1367)}',
    '.cp-incoming .cp-btn.cp-xc{touch-action:none;cursor:grab}',
    '.cp-incoming .cp-btn.cp-dragging{transition:none;cursor:grabbing}',
    '.cp-incoming .cp-lbl.cp-mid{width:calc(var(--cp-u)*240);white-space:normal}',
    '.cp-chev{position:absolute;left:50%;width:calc(var(--cp-u)*24);height:calc(var(--cp-u)*14);transform:translate(-50%,-50%);fill:none;stroke:#e9edef;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;opacity:.85;animation:cp-wave 1.4s infinite ease-in-out}',
    '.cp-chev:nth-child(1){top:calc(var(--cp-u)*1030);animation-delay:.45s}',
    '.cp-chev:nth-child(2){top:calc(var(--cp-u)*1072);animation-delay:.30s}',
    '.cp-chev:nth-child(3){top:calc(var(--cp-u)*1114);animation-delay:.15s}',
    '.cp-chev:nth-child(4){top:calc(var(--cp-u)*1157);animation-delay:0s}',
    '@keyframes cp-wave{0%,100%{opacity:.25}35%{opacity:1}}',
    '.cp-chevs{transition:opacity .15s}',

    /* tidak dijawab */
    '.cp-missed .cp-btn{top:calc(var(--cp-u)*1328)}',
    '.cp-missed .cp-lbl{top:calc(var(--cp-u)*1398)}',

    /* panggilan keluar / tersambung */
    '.cp-call .cp-circ{position:absolute;top:calc(var(--cp-u)*19);width:calc(var(--cp-u)*96);height:calc(var(--cp-u)*96);border-radius:50%;background:#1b262d;border:0;display:flex;align-items:center;justify-content:center;color:#fff;cursor:pointer}',
    '.cp-call .cp-tl{left:calc(var(--cp-u)*23)}.cp-call .cp-tr{left:calc(var(--cp-u)*601)}',
    '.cp-call .cp-circ svg{width:calc(var(--cp-u)*46);height:calc(var(--cp-u)*46)}',
    '.cp-call .cp-cname{top:calc(var(--cp-u)*28);height:calc(var(--cp-u)*46);line-height:calc(var(--cp-u)*46);font-size:calc(var(--cp-u)*31);font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 calc(var(--cp-u)*130)}',
    '.cp-call .cp-csub{top:calc(var(--cp-u)*66);height:calc(var(--cp-u)*44);font-size:calc(var(--cp-u)*26);color:#66767f;display:flex;align-items:center;justify-content:center;gap:calc(var(--cp-u)*8)}',
    '.cp-call .cp-csub svg{width:calc(var(--cp-u)*24);height:calc(var(--cp-u)*24);fill:none;stroke:#66767f;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.cp-call .cp-cname,.cp-call .cp-csub{pointer-events:none}', /* teks selebar layar menutupi tombol Perkecil/Tambah peserta tanpa ini */
    '.cp-call .cp-csub.cp-timer{color:#cfd8dc}.cp-call .cp-csub.cp-timer svg{display:none}',
    '.cp-call .cp-avatar{top:calc(var(--cp-u)*410)}',
    '.cp-panel{position:absolute;left:calc(var(--cp-u)*31);top:calc(var(--cp-u)*921);width:calc(var(--cp-u)*658);height:calc(var(--cp-u)*512);border-radius:calc(var(--cp-u)*100);background:#10181d;border:calc(var(--cp-u)*2) solid #242f36}',
    '.cp-cb{position:absolute;width:calc(var(--cp-u)*128);height:calc(var(--cp-u)*128);border-radius:50%;background:#1d262c;color:#fff;transform:translate(-50%,-50%);border:0;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .15s,color .15s}',
    '.cp-cb svg{width:calc(var(--cp-u)*46);height:calc(var(--cp-u)*46);fill:currentColor}',
    '.cp-cb.cp-dim{color:#3a464d;pointer-events:none}',
    '.cp-cb.cp-active{background:#fff;color:#111b21}',
    '.cp-cb.cp-red{background:var(--cp-red);color:#fff}',
    '.cp-cb:active{filter:brightness(.9)}',
    '.cp-cb:focus-visible,.cp-circ:focus-visible{box-shadow:0 0 0 calc(var(--cp-u)*5) rgba(255,255,255,.45)}',
    '.cp-cl{position:absolute;transform:translateX(-50%);font-size:calc(var(--cp-u)*24.5);line-height:calc(var(--cp-u)*30);color:#fff;white-space:nowrap}',
    '.cp-c1{left:calc(var(--cp-u)*150)}.cp-c2{left:calc(var(--cp-u)*360)}.cp-c3{left:calc(var(--cp-u)*570)}',
    '.cp-cb.cp-r1{top:calc(var(--cp-u)*1032)}.cp-cb.cp-r2{top:calc(var(--cp-u)*1267)}',
    '.cp-cl.cp-r1{top:calc(var(--cp-u)*1125)}.cp-cl.cp-r2{top:calc(var(--cp-u)*1360)}',

    /* bubble riwayat panggilan di chat (opsional) — skala: --cpb-u (default .5px) */
    '.cp-bubble{--cpb-u:.5px;position:relative;display:inline-block;width:calc(var(--cpb-u)*373);height:calc(var(--cpb-u)*194);background:#d9fdd3;border-radius:calc(var(--cpb-u)*28) calc(var(--cpb-u)*6) calc(var(--cpb-u)*28) calc(var(--cpb-u)*28);box-shadow:0 1px 1px rgba(11,20,26,.13);font-family:Roboto,"Segoe UI",system-ui,-apple-system,Arial,sans-serif;text-align:left}',
    '.cp-bubble *{box-sizing:border-box;margin:0;padding:0}',
    '.cp-bubble.cp-answered{height:calc(var(--cpb-u)*107)}',
    '.cp-bubble .cp-bcard{position:absolute;left:calc(var(--cpb-u)*6);top:calc(var(--cpb-u)*3);width:calc(var(--cpb-u)*361);height:calc(var(--cpb-u)*101);border-radius:calc(var(--cpb-u)*28);background:#cdf0c6}',
    '.cp-bubble .cp-bicon{position:absolute;left:calc(var(--cpb-u)*13);top:calc(var(--cpb-u)*10);width:calc(var(--cpb-u)*76);height:calc(var(--cpb-u)*76);border-radius:50%;background:#e9f8e4;display:flex;align-items:center;justify-content:center}',
    '.cp-bubble .cp-bicon svg{width:calc(var(--cpb-u)*44);height:calc(var(--cpb-u)*44)}',
    '.cp-bubble .cp-btitle{position:absolute;left:calc(var(--cpb-u)*105);top:calc(var(--cpb-u)*17);font-size:calc(var(--cpb-u)*25.5);font-weight:700;line-height:calc(var(--cpb-u)*32);color:#111b21;white-space:nowrap}',
    '.cp-bubble .cp-bsub{position:absolute;left:calc(var(--cpb-u)*105);top:calc(var(--cpb-u)*54);font-size:calc(var(--cpb-u)*25.5);line-height:calc(var(--cpb-u)*32);color:#5d6d63;white-space:nowrap}',
    '.cp-bubble .cp-btime{position:absolute;right:calc(var(--cpb-u)*16);top:calc(var(--cpb-u)*69);font-size:calc(var(--cpb-u)*22.5);line-height:calc(var(--cpb-u)*28);color:#5d6d63}',
    '.cp-bubble .cp-bdiv{position:absolute;left:0;right:0;top:calc(var(--cpb-u)*114);height:max(1px,calc(var(--cpb-u)*1.5));background:#b9dcb1}',
    '.cp-bubble .cp-bact{position:absolute;left:0;right:0;top:calc(var(--cpb-u)*116);height:calc(var(--cpb-u)*78);border:0;background:none;font-family:inherit;font-size:calc(var(--cpb-u)*27);font-weight:600;color:#0e8a55;cursor:pointer}',
    '.cp-bubble.cp-answered .cp-bdiv,.cp-bubble.cp-answered .cp-bact{display:none}',

    '@media (prefers-reduced-motion:reduce){.cp-chev{animation:none;opacity:.8}.cp-screen{transition:none}}'
  ].join('\n');

  /* ------------------------------------------------------------------ *
   *  Ikon (SVG)                                                          *
   * ------------------------------------------------------------------ */
  var P_PHONE  = 'M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z';
  var P_HANGUP = 'M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 0 1-.29-.7c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z';
  var P_MIC    = 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z';
  var DEFAULT_AVATAR = '<svg viewBox="0 0 374 374" aria-hidden="true"><circle cx="187" cy="158" r="29" fill="#0080b8"/><path d="M129 240C129 207 152 193 187.5 193S246 207 246 240q0 6-6 6H135q-6 0-6-6z" fill="#0080b8"/></svg>';
  var WA_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#8696a0" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 20.8l1.3-4.6A9.3 9.3 0 1 1 8 19.6z"/><path d="M9 7.9c.3-.4.8-.4 1 0l.9 1.6c.1.3 0 .6-.2.8l-.5.6c.9 1.5 2 2.5 3.5 3.2l.6-.6c.2-.2.5-.3.8-.1l1.7.9c.4.2.4.7.1 1.1-.7 1-1.9 1.4-3 1-3-1-5.2-3.4-6-6.1-.2-.9.4-1.7 1.1-2.4z" fill="#8696a0" stroke="none"/></svg>';

  var TEMPLATE = [
    '<div class="cp-stage"><div class="cp-wall"></div>',

    /* ---- panggilan masuk ---- */
    '<section class="cp-screen cp-incoming" data-cp-screen="incoming" aria-label="Panggilan masuk">',
    '  <div class="cp-abs cp-name" data-cp="name"></div>',
    '  <div class="cp-abs cp-sub">' + WA_ICON + '<span data-cp="number"></span></div>',
    '  <div class="cp-avatar" data-cp="avatar"></div>',
    '  <div class="cp-chevs" data-cp="chevs">' + new Array(5).join('<svg class="cp-chev" viewBox="0 0 24 14" aria-hidden="true"><polyline points="2,12 12,2 22,12"/></svg>') + '</div>',
    '  <button type="button" class="cp-btn cp-red cp-xl" data-cp="decline" aria-label="Tolak"><svg viewBox="0 0 24 24"><path d="' + P_HANGUP + '"/></svg></button>',
    '  <div class="cp-lbl cp-xl">Tolak</div>',
    '  <button type="button" class="cp-btn cp-green cp-xc" data-cp="answer" aria-label="Usap ke atas untuk menerima"><svg viewBox="0 0 24 24"><path d="' + P_PHONE + '"/></svg></button>',
    '  <div class="cp-lbl cp-mid cp-xc">Usap ke atas untuk<br>menerima</div>',
    '  <button type="button" class="cp-btn cp-dark cp-xr" data-cp="message" aria-label="Kirim pesan"><svg viewBox="0 0 48 48"><path d="M10 8h28a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H24l-9 7v-7h-5a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5z" fill="#fff" transform="translate(-0.5 -2)"/><rect x="14" y="16.5" width="20" height="3.4" rx="1.7" fill="#1f2c34"/><rect x="14" y="23.5" width="14" height="3.4" rx="1.7" fill="#1f2c34"/></svg></button>',
    '  <div class="cp-lbl cp-xr">Kirim pesan</div>',
    '</section>',

    /* ---- tidak dijawab ---- */
    '<section class="cp-screen cp-missed" data-cp-screen="missed" aria-label="Tidak dijawab">',
    '  <div class="cp-abs cp-name" data-cp="name"></div>',
    '  <div class="cp-abs cp-sub"><span>Tidak dijawab</span></div>',
    '  <div class="cp-avatar" data-cp="avatar"></div>',
    '  <button type="button" class="cp-btn cp-white cp-xl" data-cp="cancel" aria-label="Batal"><svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg></button>',
    '  <div class="cp-lbl cp-xl">Batal</div>',
    '  <button type="button" class="cp-btn cp-dark cp-xc" data-cp="voicemail" aria-label="Rekam pesan suara"><svg viewBox="0 0 24 24"><path d="' + P_MIC + '"/></svg></button>',
    '  <div class="cp-lbl cp-xc">Rekam pesan suara</div>',
    '  <button type="button" class="cp-btn cp-green cp-xr" data-cp="recall" aria-label="Telepon lagi"><svg viewBox="0 0 24 24"><path d="' + P_PHONE + '"/></svg></button>',
    '  <div class="cp-lbl cp-xr">Telepon lagi</div>',
    '</section>',

    /* ---- panggilan keluar / tersambung ---- */
    '<section class="cp-screen cp-call" data-cp-screen="call" aria-label="Panggilan suara">',
    '  <button type="button" class="cp-circ cp-tl" data-cp="minimize" aria-label="Perkecil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 3.5l6.5 6.5M4.5 10H10V4.5M20.5 20.5L14 14M19.5 14H14v5.5"/></svg></button>',
    '  <button type="button" class="cp-circ cp-tr" data-cp="addParticipant" aria-label="Tambah peserta"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg></button>',
    '  <div class="cp-abs cp-cname" data-cp="name"></div>',
    '  <div class="cp-abs cp-csub" data-cp="csub"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg><span data-cp="csubText">Terenkripsi secara end-to-end</span></div>',
    '  <div class="cp-avatar" data-cp="avatar"></div>',
    '  <div class="cp-panel"></div>',
    '  <button type="button" class="cp-cb cp-c1 cp-r1" data-cp="speaker" aria-label="Speaker" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg></button><div class="cp-cl cp-c1 cp-r1">Speaker</div>',
    '  <button type="button" class="cp-cb cp-c2 cp-r1 cp-dim" data-cp="video" aria-label="Video"><svg viewBox="0 0 24 24"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg></button><div class="cp-cl cp-c2 cp-r1">Video</div>',
    '  <button type="button" class="cp-cb cp-c3 cp-r1" data-cp="mute" aria-label="Senyapkan" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3L3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z"/></svg></button><div class="cp-cl cp-c3 cp-r1">Senyapkan</div>',
    '  <button type="button" class="cp-cb cp-c1 cp-r2" data-cp="more" aria-label="Lainnya"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><div class="cp-cl cp-c1 cp-r2">Lainnya</div>',
    '  <button type="button" class="cp-cb cp-c2 cp-r2 cp-dim" data-cp="share" aria-label="Bagikan"><svg viewBox="0 0 24 24"><path d="M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M12 7.2l3.9 3.9h-2.9v4.9h-2V11H8.1z" style="fill:#1d262c"/></svg></button><div class="cp-cl cp-c2 cp-r2">Bagikan</div>',
    '  <button type="button" class="cp-cb cp-red cp-c3 cp-r2" data-cp="end" aria-label="Akhiri"><svg viewBox="0 0 24 24"><path d="' + P_HANGUP + '"/></svg></button><div class="cp-cl cp-c3 cp-r2">Akhiri</div>',
    '</section>',
    '</div>'
  ].join('\n');

  /* ------------------------------------------------------------------ *
   *  Util                                                                *
   * ------------------------------------------------------------------ */
  var styleInjected = false;
  function injectStyle() {
    if (styleInjected || document.getElementById('cp-style')) { styleInjected = true; return; }
    var s = document.createElement('style');
    s.id = 'cp-style';
    s.textContent = CSS;
    document.head.appendChild(s);
    styleInjected = true;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(sec) { return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }

  /* ------------------------------------------------------------------ *
   *  Komponen                                                            *
   * ------------------------------------------------------------------ */
  function create(opts) {
    opts = opts || {};
    var o = {
      container: opts.container || null,   // elemen induk (mode inline); kosong = overlay layar penuh
      answerThreshold: opts.answerThreshold != null ? opts.answerThreshold : 180, // jarak geser (px kanvas 720)
      autoConnectOnAnswer: opts.autoConnectOnAnswer !== false,  // true: setelah 'answer' langsung masuk layar tersambung
      closeOnDecline: opts.closeOnDecline !== false,            // true: popup menutup setelah 'decline'
      incomingTimeoutMs: opts.incomingTimeoutMs || 0,           // >0: emit 'timeout' lalu tutup
      outgoingTimeoutMs: opts.outgoingTimeoutMs || 0            // >0: emit 'timeout' lalu tampilkan layar "Tidak dijawab"
    };

    injectStyle();
    var host = o.container || document.body;
    var root = document.createElement('div');
    root.className = 'cp-root' + (o.container ? ' cp-inline' : '');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', o.container ? 'false' : 'true');
    root.innerHTML = TEMPLATE;
    host.appendChild(root);

    var stage = root.querySelector('.cp-stage');
    var screens = {
      incoming: root.querySelector('[data-cp-screen="incoming"]'),
      missed:   root.querySelector('[data-cp-screen="missed"]'),
      call:     root.querySelector('[data-cp-screen="call"]')
    };
    function $(sel, scope) { return (scope || root).querySelector('[data-cp="' + sel + '"]'); }
    function $all(sel) { return root.querySelectorAll('[data-cp="' + sel + '"]'); }

    var state = 'idle';               // idle | incoming | outgoing | active | missed
    var info = { name: '', number: '', avatar: '' };
    var seconds = 0, tickT = null, timeoutT = null, destroyed = false;
    var handlers = {};
    var muted = false, speaker = false;

    /* ---- event emitter ---- */
    function emit(ev, data) {
      (handlers[ev] || []).slice().forEach(function (fn) {
        try { fn(data); } catch (e) { if (global.console) console.error('[CallPopup] handler "' + ev + '" error:', e); }
      });
    }
    function on(ev, fn) {
      (handlers[ev] = handlers[ev] || []).push(fn);
      return function () { off(ev, fn); };
    }
    function off(ev, fn) {
      if (!handlers[ev]) return;
      handlers[ev] = fn ? handlers[ev].filter(function (f) { return f !== fn; }) : [];
    }
    if (opts.on) Object.keys(opts.on).forEach(function (k) { on(k, opts.on[k]); });

    /* ---- tampilan ---- */
    function snapshot() { return { name: info.name, number: info.number, avatar: info.avatar }; }

    function applyInfo(i) {
      if (i) {
        if (i.name != null) info.name = String(i.name);
        if (i.number != null) info.number = String(i.number);
        if (i.avatar != null) info.avatar = String(i.avatar);
      }
      Array.prototype.forEach.call($all('name'), function (n) { n.textContent = info.name; });
      Array.prototype.forEach.call($all('number'), function (n) { n.textContent = info.number; });
      Array.prototype.forEach.call($all('avatar'), function (a) {
        a.innerHTML = '';
        if (info.avatar) {
          var img = document.createElement('img');
          img.alt = '';
          img.addEventListener('error', function () { a.innerHTML = DEFAULT_AVATAR; });
          img.src = info.avatar;
          a.appendChild(img);
        } else {
          a.innerHTML = DEFAULT_AVATAR;
        }
      });
      root.setAttribute('aria-label', info.name ? 'Panggilan dengan ' + info.name : 'Panggilan');
    }

    function showScreen(key) {
      Object.keys(screens).forEach(function (k) { screens[k].classList.toggle('cp-on', k === key); });
    }
    function clearTimers() {
      clearInterval(tickT); tickT = null;
      clearTimeout(timeoutT); timeoutT = null;
    }
    function setState(s) {
      state = s;
      root.classList.add('cp-open');
      showScreen(s === 'incoming' ? 'incoming' : s === 'missed' ? 'missed' : 'call');
      emit('state', s);
    }

    function setMutedUI(v) { muted = !!v; var b = $('mute'); b.classList.toggle('cp-active', muted); b.setAttribute('aria-pressed', muted); }
    function setSpeakerUI(v) { speaker = !!v; var b = $('speaker'); b.classList.toggle('cp-active', speaker); b.setAttribute('aria-pressed', speaker); }

    function setCallUI(mode) {
      var csub = $('csub'), txt = $('csubText'), video = $('video'), share = $('share');
      if (mode === 'ringing') {
        csub.classList.remove('cp-timer');
        txt.textContent = 'Terenkripsi secara end-to-end';
        video.classList.add('cp-dim'); share.classList.add('cp-dim');
        setMutedUI(false); setSpeakerUI(false);
      } else {
        csub.classList.add('cp-timer');
        txt.textContent = mmss(seconds);
        video.classList.remove('cp-dim'); share.classList.remove('cp-dim');
      }
    }

    /* ---- API ---- */
    function incoming(i) {
      clearTimers(); applyInfo(i); resetDrag();
      setState('incoming');
      if (o.incomingTimeoutMs > 0) {
        timeoutT = setTimeout(function () { emit('timeout', snapshot()); close(); }, o.incomingTimeoutMs);
      }
      return api;
    }
    function outgoing(i) {
      clearTimers(); applyInfo(i); seconds = 0;
      setCallUI('ringing');
      setState('outgoing');
      if (o.outgoingTimeoutMs > 0) {
        timeoutT = setTimeout(function () { emit('timeout', snapshot()); noAnswer(); }, o.outgoingTimeoutMs);
      }
      return api;
    }
    function connect() {
      if (state !== 'incoming' && state !== 'outgoing') return api;
      clearTimers(); seconds = 0;
      setCallUI('connected');
      setState('active');
      tickT = setInterval(function () { seconds++; $('csubText').textContent = mmss(seconds); }, 1000);
      emit('connect', snapshot());
      return api;
    }
    function noAnswer() {
      if (state === 'idle') return api;
      clearTimers(); setState('missed'); return api;
    }
    function end() {
      if (state === 'idle') return api;
      var result = { name: info.name, number: info.number, answered: state === 'active', duration: state === 'active' ? seconds : 0 };
      clearTimers();
      emit('end', result);
      close();
      return api;
    }
    function close() {
      clearTimers();
      var was = state;
      state = 'idle';
      root.classList.remove('cp-open');
      Object.keys(screens).forEach(function (k) { screens[k].classList.remove('cp-on'); });
      if (was !== 'idle') emit('close', snapshot());
      return api;
    }
    function destroy() {
      if (destroyed) return;
      close(); destroyed = true; handlers = {};
      if (root.parentNode) root.parentNode.removeChild(root);
    }

    /* ---- geser ke atas untuk menerima ---- */
    var ansBtn = $('answer'), chevs = $('chevs');
    var startY = null, dy = 0;
    function unit() { return stage.getBoundingClientRect().width / 720; }
    function resetDrag() {
      dy = 0; startY = null; ansBtn.classList.remove('cp-dragging');
      ansBtn.style.transform = ''; chevs.style.opacity = '';
    }
    function doAnswer() {
      emit('answer', snapshot());
      if (o.autoConnectOnAnswer) connect();
    }
    ansBtn.addEventListener('pointerdown', function (e) {
      startY = e.clientY; ansBtn.setPointerCapture(e.pointerId); ansBtn.classList.add('cp-dragging');
    });
    ansBtn.addEventListener('pointermove', function (e) {
      if (startY === null) return;
      dy = Math.max(0, Math.min(260, (startY - e.clientY) / unit()));
      ansBtn.style.transform = 'translate(-50%,-50%) translateY(' + (-dy * unit()) + 'px)';
      chevs.style.opacity = Math.max(0, 1 - dy / 90);
    });
    function endDrag() {
      if (startY === null) return;
      var ok = dy >= o.answerThreshold;
      resetDrag();
      if (ok) doAnswer();
    }
    ansBtn.addEventListener('pointerup', endDrag);
    ansBtn.addEventListener('pointercancel', endDrag);
    ansBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doAnswer(); }
    });
    ansBtn.addEventListener('click', function (e) { e.preventDefault(); }); // aktivasi lewat geser/keyboard saja

    /* ---- tombol ---- */
    function bind(name, fn) { $(name).addEventListener('click', fn); }
    bind('decline', function () { emit('decline', snapshot()); if (o.closeOnDecline) close(); });
    bind('message', function () { emit('message', snapshot()); });
    bind('cancel', function () { emit('cancel', snapshot()); close(); });
    bind('voicemail', function () { emit('voicemail', snapshot()); });
    bind('recall', function () { emit('recall', snapshot()); outgoing(); });
    bind('end', end);
    bind('speaker', function () { setSpeakerUI(!speaker); emit('speaker', speaker); });
    bind('mute', function () { setMutedUI(!muted); emit('mute', muted); });
    bind('minimize', function () { emit('minimize', snapshot()); });
    bind('addParticipant', function () { emit('addParticipant', snapshot()); });
    bind('more', function () { emit('more', snapshot()); });
    bind('video', function () { emit('video', snapshot()); });
    bind('share', function () { emit('share', snapshot()); });

    applyInfo(opts.info || null);

    var api = {
      incoming: incoming,
      outgoing: outgoing,
      connect: connect,
      noAnswer: noAnswer,
      end: end,
      close: close,
      destroy: destroy,
      on: on,
      off: off,
      setInfo: function (i) { applyInfo(i); return api; },
      setMuted: function (v) { setMutedUI(v); return api; },
      setSpeaker: function (v) { setSpeakerUI(v); return api; },
      getState: function () { return state; },
      getDuration: function () { return state === 'active' ? seconds : 0; },
      isMuted: function () { return muted; },
      isSpeakerOn: function () { return speaker; },
      element: root
    };
    return api;
  }

  /* ------------------------------------------------------------------ *
   *  Bubble riwayat panggilan untuk daftar chat (opsional)               *
   *  CallPopup.callBubble({ status:'missed'|'answered', time:'01.15',    *
   *                         duration: 12, onVoicemail: fn })             *
   * ------------------------------------------------------------------ */
  function callBubble(b) {
    b = b || {};
    injectStyle();
    var answered = b.status === 'answered';
    var d = new Date();
    var time = b.time || (pad(d.getHours()) + '.' + pad(d.getMinutes()));
    var sub = answered ? Math.floor((b.duration || 0) / 60) + ':' + pad((b.duration || 0) % 60) : 'Tidak dijawab';

    var el = document.createElement('div');
    el.className = 'cp-bubble' + (answered ? ' cp-answered' : '');
    el.innerHTML =
      '<div class="cp-bcard"><div class="cp-bicon"><svg viewBox="0 0 24 24" fill="#111b21"><path transform="translate(-0.4 2.2) scale(.78)" d="' + P_PHONE + '"/><path d="M14 3.5h6.5V10h-1.9V6.9l-4.2 4.2-1.3-1.3 4.2-4.2H14z" transform="translate(-1.2 .8)"/></svg></div>' +
      '<div class="cp-btitle">Telepon suara</div><div class="cp-bsub"></div><div class="cp-btime"></div></div>' +
      '<div class="cp-bdiv"></div><button type="button" class="cp-bact">Rekam pesan suara</button>';
    el.querySelector('.cp-bsub').textContent = sub;
    el.querySelector('.cp-btime').textContent = time;
    if (typeof b.onVoicemail === 'function') el.querySelector('.cp-bact').addEventListener('click', b.onVoicemail);
    return el;
  }

  global.CallPopup = { create: create, callBubble: callBubble, version: '1.0.0' };
})(typeof window !== 'undefined' ? window : this);

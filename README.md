# WA User PWA — versi multi-halaman

Paket ini adalah `wa-user-pwa-revisi_3` yang dipecah dari satu SPA (`js/app.js`) menjadi **halaman HTML terpisah yang saling terhubung**.
Logika aplikasi, Supabase (REST/RPC/Realtime/Storage), OTP, WebRTC, push, dan tampilan **tidak diubah**; yang berubah hanya cara file disusun dan cara berpindah halaman.

## Cara membuka tanpa deploy

Buka `index.html` langsung di **Chrome / Edge** (klik dua kali, atau tarik ke jendela browser). Tidak perlu server atau build.
Aplikasi tetap terhubung ke Supabase yang sama (Edge Function sudah `Access-Control-Allow-Origin: *`).
Atau lewat server statis mana pun: `python3 -m http.server 8000`.

## Halaman

| File | Isi |
|---|---|
| `index.html` | Masuk (welcome → nomor → 6 digit). Jika sudah punya sesi, langsung ke `chat.html` (atau ke ruang chat bila ada `?chat=<id>`) |
| `chat.html` | Daftar percakapan, pencarian, filter, chat/grup baru |
| `room.html?c=<id percakapan>` | Ruang chat: pesan, kirim foto/dokumen, balas, edit, hapus, reaksi, tombol panggilan |
| `pembaruan.html` · `komunitas.html` · `panggilan.html` | Tab contoh (data hardcode `DEMO`, seperti sebelumnya) |
| `anda.html` | Profil, pengaturan, privasi, akun, keluar |
| `lab.html` | Konsol uji realtime, hanya bila `CFG.admin = true` (di `js/config.js`) |

Halaman app tanpa sesi otomatis kembali ke `index.html`. Tab bawah adalah tautan biasa (`<a href>`).

## Struktur JavaScript

`app.js` yang satu itu dipecah per tanggung jawab (kode disalin apa adanya, hanya sambungan antar-halaman yang ditulis ulang):

| File | Dimuat di | Isi |
|---|---|---|
| `js/base.js` | semua | konstanta, sesi (`localStorage wa_s`), anti-zoom, splash, registrasi service worker |
| `js/core.js` | halaman app | klien Supabase, realtime, util, state chat, notifikasi, push, diagnostik admin, tab bawah, `appInit()` |
| `js/call-popup.js` | halaman app | tampilan popup panggilan (komponen `CallPopup`: masuk, keluar, tersambung, tidak dijawab) |
| `js/call.js` | halaman app | sinyal panggilan WebRTC + Supabase yang menggerakkan `CallPopup`; panggilan masuk berdering di halaman mana pun |
| `js/auth.js` | `index.html` | alur masuk |
| `js/chat-list.js` | `chat.html` | daftar chat, filter, tekan-tahan, chat/grup baru |
| `js/room.js` | `room.html` | ruang chat |
| `js/settings.js` | `anda.html` | profil & pengaturan |
| `js/demo.js` | 3 tab contoh | data hardcode `DEMO` |
| `js/lab.js` | `lab.html` | konsol uji admin |

Halaman menambah aksi tombolnya lewat `ACT.<nama>` (didefinisikan di `core.js`).

## Perbedaan perilaku dibanding SPA (harap dibaca)

1. **Panggilan tidak bisa dibawa pindah halaman.** Panggilan WebRTC hidup di halaman tempat ia dimulai/diterima. Selama panggilan, tab bawah dan tombol kembali diblokir (muncul toast "Selesaikan panggilan terlebih dahulu") dan browser meminta konfirmasi bila tab ditutup. Memperkecil panggilan jadi bar tetap berfungsi di halaman yang sama. Di SPA lama panggilan ikut terbawa saat berpindah tab.
2. **Realtime tersambung ulang tiap pindah halaman** (WebSocket baru + sinkronisasi daftar chat). Profil disimpan di `sessionStorage` agar avatar tab tidak berkedip.
3. **Tombol kembali di ruang chat** selalu ke `chat.html`. Filter chat terakhir diingat per tab browser.
4. **Push & service worker hanya aktif saat disajikan lewat https/http** (deploy atau server lokal), bukan saat dibuka dari `file://`. Di mode `file://` aplikasi tetap berfungsi penuh kecuali notifikasi push dan pemasangan PWA.
5. **Browser:** gunakan Chrome/Edge untuk `file://`. Firefox memperlakukan tiap file lokal sebagai origin berbeda sehingga sesi login tidak terbawa antar halaman.
6. Tautan "Undang teman" memakai `https://whatsapp-silk-theta.vercel.app/` saat dibuka dari `file://` (karena `location.origin` bernilai `null`).
7. Perbaikan kecil: tombol cari di header Panggilan sebelumnya kosong (tanpa ikon); kini ikonnya tampil.

`sw.js` diperbarui untuk multi-halaman (daftar cache, fallback offline per halaman, ketuk notifikasi membuka `room.html?c=…`). `manifest.webmanifest`, `vercel.json`, `_headers`, `icons/`, dan `supabase/` tidak berubah.

## Pengujian yang dijalankan

Chrome headless dengan Supabase di-mock (server asli tidak terjangkau dari lingkungan pembuatan), baik lewat `file://` maupun HTTP: 41 skenario lolos tanpa galat konsol: masuk, sesi, daftar chat & filter, ruang chat (muat pesan, kirim, emoji), semua tab, profil & toggle privasi, pencarian pengaturan, panggilan masuk + pemblokiran navigasi, tautan tak valid, keluar. Tampilan semua halaman identik piksel demi piksel dengan SPA asli (selain ikon cari Panggilan, poin 7).
**Belum diuji:** koneksi nyata ke Supabase/SMS, panggilan WebRTC dua perangkat, push di Android — sama seperti catatan revisi sebelumnya.

---

# Catatan revisi sebelumnya (dari paket asli)


## Panggilan (baru)
Tombol video dan telepon ada di header chat (hanya untuk chat perorangan). Memakai WebRTC asli (audio/video
sungguhan) dengan sinyal lewat Supabase Realtime — sudah diuji dua arah antara dua akun di dua perangkat
berbeda. Perlu izin kamera/mikrofon dari browser. Hanya STUN (tanpa TURN), jadi paling andal saat kedua
perangkat di jaringan Wi-Fi yang sama. Panggilan bisa diperkecil jadi bar sambil tetap chat.


## Push & in-app notifications

- The app listens to `public.notifications` over Supabase Realtime while authenticated. New notification rows are surfaced through the existing in-app toast without changing the screen layout.
- The service worker forwards push payloads to the focused app window; when no focused window exists, it displays a system notification. Notification taps focus the app and open the related conversation when `conversation_id` is present.
- Device push uses the existing `rpc_vapid_public_key`, `rpc_register_push`, `notifications` trigger, and deployed `send-push` Edge Function. No service-role key is shipped to the browser.
- Users must enable notifications from **Anda → Aktifkan notifikasi** (or the existing menu action). Permission is requested only after that user gesture. The app re-registers the current subscription on authenticated startup.
- After deploying, use HTTPS, open the deployed app, sign in, and tap **Aktifkan notifikasi** once per device/profile. Verify browser notification permission is allowed and the OS has not disabled notifications for the installed PWA/TWA.

## Deploy

Deploy the contents of this directory to the existing Vercel project/domain. Keep the existing domain and `.well-known/assetlinks.json`; do not change Android package name or signing fingerprints. Static JS/CSS, the manifest, `index.html`, and `sw.js` use `no-cache` so updates are picked up promptly.

## Notification verification

The Supabase project already has `notifications` in the Realtime publication, the `trg_notifications_push` database trigger, and the active `send-push` Edge Function. A device subscription is created only after the user grants permission. Background delivery still depends on browser/OS power and notification settings; test on a real Android device after deployment.


## Mode sesi & autentikasi OTP

PWA User sekarang memiliki dua mode: onboarding luar sesi (welcome → nomor telepon → OTP) dan aplikasi internal untuk sesi Supabase Auth yang valid. Sesi Supabase disimpan persisten di perangkat melalui mekanisme `localStorage` yang sudah digunakan aplikasi; tombol Keluar menghapus sesi lokal dan melakukan sign-out.

### OTP server-side

- PWA hanya mengirim nomor tujuan ke Edge Function `request-login-otp`.
- Edge Function mencari nomor pada `private.profile_phone_numbers`; nomor yang tidak tercatat tidak dapat menerima OTP. Respons publik untuk nomor yang tidak dikenal dibuat generik.
- Endpoint membatasi permintaan menjadi maksimal 3 kali per nomor dalam jendela 15 menit.
- Pengiriman OTP memakai Supabase Auth SMS dengan `shouldCreateUser: false`; verifikasi kode dilakukan melalui endpoint Supabase Auth `/verify` dan sesi hanya diterbitkan setelah kode benar.
- Nomor disimpan di schema `private`, tidak dapat dibaca/diubah dari client PWA. Panel Admin nantinya harus mengelola nomor melalui Edge Function tepercaya dengan service-role key di server; jangan pernah menaruh service-role key di frontend.

### Prasyarat sebelum OTP bisa digunakan akun nyata

1. Aktifkan dan konfigurasi penyedia SMS pada Supabase Dashboard → Authentication → Providers → Phone (misalnya Twilio atau penyedia yang didukung).
2. Panel Admin perlu mengisi `private.profile_phone_numbers` dengan pasangan `user_id` dan nomor E.164 yang sudah diverifikasi/ditetapkan admin, misalnya `+62813xxxxxxxx`. Jangan berikan akses tabel private ini ke browser.
3. Pastikan nomor yang dimasukkan admin memang milik pengguna yang bersangkutan. OTP membuktikan penguasaan nomor pada saat login, bukan identitas sipil pemiliknya.

Source Edge Function dan SQL migration disertakan pada folder `supabase/`. Function `request-login-otp` sudah dideploy ke project Supabase yang terhubung. Karena belum ada nomor pada registry private dan penyedia SMS belum diuji dari perangkat pengguna, pengiriman SMS end-to-end belum dapat dinyatakan berhasil.


## Admin device diagnostics
- While a user is authenticated and the PWA is visible, the app polls `device_commands` for pending commands addressed to the signed-in user every 5 seconds.
- Commands are claimed through `rpc_user_start_command()` and completed through `rpc_user_finish_command()`.
- Supported non-invasive checks: app health, realtime state, test suite, push capability/subscription state, media capability, service worker state, and network state.
- The listener does not request microphone/camera or notification permission; it only reports current capability and permission state.


## Revisi sinkronisasi dengan PWA Admin (17 Des 2026)

**File diubah:** `js/app.js`, `sw.js` (cache v11), `README.md`; **baru:** `supabase/config.toml`.

- Panggilan: ICE candidate diantre sampai remote description terpasang (sebelumnya bisa hilang → panggilan sering tidak tersambung); ICE yang dikirim Admin sebelum Terima diambil ulang saat Terima ditekan.
- Identitas pemanggil: bila percakapan baru dibuat Admin dan belum ada di daftar, nama/foto dimuat ulang dari server (sebelumnya tampil "Panggilan masuk").
- Panggilan yang berdering saat koneksi realtime terputus atau aplikasi di latar belakang kini terdeteksi saat sinkronisasi (jendela 40 detik).
- Deploy `request-login-otp` dengan `verify_jwt=false` (`supabase functions deploy request-login-otp --no-verify-jwt`); aplikasi memanggilnya sebelum login hanya dengan `apikey` publishable, sehingga verifikasi JWT gateway akan menolaknya (401).

**Status pengujian:** lolos pemeriksaan statis (`node --check`). Belum diuji: OTP SMS (butuh penyedia SMS aktif dan nomor di registry), panggilan dua perangkat, pesan realtime Admin↔User.

## Mode masuk uji privat (17 Des 2026)
Tampilan OTP 6 digit dipertahankan, tetapi **tidak ada SMS**. Langkah nomor memanggil `request-login-otp` (hanya cek registry + siapkan akun); 6 digit yang diketik adalah **6 digit terakhir nomor** dan diverifikasi sebagai password Supabase Auth (`grant_type=password`). Contoh: `+6281234567890` → kode `567890`. Menghapus nomor dari registry (Admin) memblokir login baru. Hanya untuk uji privat: kode mudah ditebak oleh siapa pun yang tahu nomornya.

## Revisi login & service worker (17 Des 2026, sesi 3)

**Penyebab login gagal:** `/auth/v1/token?grant_type=password` dengan `phone` ditolak Supabase (`422: Phone logins are disabled`) karena provider phone Auth nonaktif.

**Perbaikan:**
- `js/app.js`: tombol Verifikasi kini memanggil Edge Function `login-with-code` ({phone, code}) dan menyimpan sesi yang dikembalikan. Alur layar (nomor -> 6 digit) tidak berubah.
- Aturan: nomor WAJIB sudah didaftarkan admin; kode = 6 digit terakhir nomor (`+6281234567890` -> `567890`). Nomor belum terdaftar -> "Nomor belum terdaftar. Hubungi administrator."; kode salah -> ditolak.
- `sw.js` agresif & tanpa versi: network-first `no-store`, `skipWaiting` + `clients.claim`, cek update tiap 60 dtk/saat fokus/online, halaman reload otomatis saat versi baru aktif (ditunda saat panggilan). Tidak perlu diubah lagi tiap ada revisi. Push & notificationclick tetap.
- Function `login-with-code` sudah ter-deploy (sumber: `supabase/functions/login-with-code/index.ts`).

**Diuji (database, dibatalkan setelah uji):** obrolan Admin<->User, pesan dua arah, status terkirim/dibaca, presence, alur panggilan (offer/answer/ICE/update), perintah perangkat, VAPID key.
**Belum diuji:** tampilan di browser/perangkat nyata, panggilan WebRTC dua perangkat, push di Android.


## Revisi UI/UX mobile (17 Des 2026)

- Daftar percakapan pada tab Chat memakai area scroll internal; header, pencarian, dan filter tetap terlihat saat daftar digulir.
- Tinggi ruang chat mengikuti `visualViewport` agar header dan composer tetap berada pada posisi yang benar saat keyboard Android tampil/tertutup.
- Toast memakai ikon status konsisten, teks aman dari injeksi HTML, dan atribut live-region untuk pembaca layar.
- Perilaku menu instalasi memeriksa mode standalone dan membersihkan prompt setelah event `appinstalled`.
- Struktur database, tabel, RPC, autentikasi sesi, pesan, realtime, WebRTC, notifikasi, konfigurasi domain, dan identitas proyek dipertahankan.

## Penguatan batas percobaan login

Edge Function `request-login-otp` dan `login-with-code` kini memanggil `consume_login_otp_limit` dengan kunci SHA-256 terpisah per nomor dan per jenis endpoint. Batas mengikuti migrasi SQL yang sudah ada: maksimal 3 permintaan/percobaan per 15 menit. Migrasi `20261217_server_side_phone_otp.sql` wajib sudah diterapkan di project Supabase.

**Peringatan keamanan yang tetap berlaku:** alur login dalam paket ini masih merupakan mode uji privat, bukan OTP SMS. Kode akses diturunkan dari enam digit terakhir nomor telepon, sehingga bukan faktor autentikasi yang aman untuk produksi. Jangan gunakan untuk akun/data sensitif atau membuka pendaftaran publik. Untuk produksi, ganti dengan OTP SMS/email yang benar-benar dikirim oleh provider terverifikasi, dan aktifkan proteksi tambahan seperti rate limit berbasis IP serta pemantauan percobaan login.

## Verifikasi revisi UI/UX

- `node --check`: `js/app.js`, `js/icons.js`, `js/config.js`, dan `sw.js` lolos.
- `manifest.webmanifest`: JSON valid; display `standalone`.
- Referensi aset lokal dari `index.html`: tidak ditemukan yang hilang.
- Seluruh aset inti yang dirujuk service worker tersedia.
- Kurung kurawal CSS seimbang pada `css/base.css` dan `css/app.css`.
- Belum dapat dinyatakan lulus: pengujian visual pada perangkat Android fisik, pengujian keyboard OEM, uji dua perangkat WebRTC, push notification nyata, dan transaksi Supabase live. Semua itu membutuhkan deploy serta sesi/akun dan perangkat uji.


## Final UI audit — Android reference screens

- The phone-number screen follows the supplied WhatsApp Android reference: title, verification explanation/help link, country row, dial code + phone input, and primary action.
- The optional Meta/Instagram account tile is not rendered because this project has no real linked Meta identity or Meta OAuth integration. This avoids inventing a sample account. WhatsApp displays that row only when a linked account is available.
- The incoming-call screen uses the reference's full-screen dark treatment, centered caller identity/avatar, and separate decline, swipe-to-answer, and message actions.
- OS status/navigation bars and permission prompts remain owned by Android/Chrome; the PWA does not imitate them as page content.
- Pixel-level visual validation still requires deployment and capture on the target Android device.


## UI implementation — referensi_beranda.html

The selected reference layout has been integrated into the existing PWA shell:
- Five WhatsApp-style bottom tabs: Chat, Pembaruan, Komunitas, Panggilan, and Anda.
- Existing live chat list/search/filter behavior retained.
- Existing profile editing, privacy toggles, push settings, and logout retained within the reference-style profile page.
- Admin realtime diagnostics remain available from the profile page, not as an extra bottom tab.
- Updates/community/call-history pages use the selected visual system but do not display sample contacts or fabricated records. Call history remains empty until a real call-history backend is available.
- Existing OTP, Supabase REST/RPC, Realtime, WebRTC, push, service worker, and PWA manifest remain in place.

## Revisi halaman Anda (18 Des 2026)

Halaman **Anda** disesuaikan dengan screenshot referensi WhatsApp Android:
- Top bar tetap dengan ikon cari, bagikan, dan ubah nama; transparan di atas cover, lalu putih dengan nama profil saat digulir. Ikon cari memfilter daftar menu.
- Cover berpola doodle (`icons/doodle.svg`, ilustrasi orisinal), gelembung "Ekspresikan diri Anda menggunakan emoji!" (menampilkan Info bila sudah diisi; ketuk untuk mengubah), foto profil (ketuk untuk ganti), nama dengan panah yang membuka sheet Akun.
- Daftar menu: Perangkat tertaut, Akun, Privasi, Daftar, Chat, Acara, Notifikasi, Penyimpanan dan data, Kontrol orang tua, Aksesibilitas, Bahasa Aplikasi, Bantuan dan masukan, Undang teman, Akun Meta, lalu baris "Juga dari Meta" (Instagram, Facebook, Threads, Aplikasi Meta AI, membuka situs resminya).
- Fungsi lama dipertahankan: Privasi membuka toggle terakhir dilihat/laporan dibaca; Akun berisi ganti foto, nama, info, username, Keluar; Notifikasi mengaktifkan push; Uji realtime tetap ada untuk admin.
- Menu yang belum punya fitur nyata menampilkan toast "Fitur ini belum tersedia" dan tidak memuat data karangan.

## Data contoh tab (19 Des 2026)
Tab Pembaruan, Komunitas, dan Panggilan berisi daftar **hardcode sementara** (konstanta `DEMO` di `js/app.js`, dirender oleh `renderDemo()`). Semua nama fiktif dan semua tombol hanya menampilkan toast "Fitur ini belum tersedia". Ganti `DEMO` dengan data Supabase saat backend siap. Tab Chat tetap memakai data live.

## Mode uji tampilan ruang obrolan (bot balas otomatis)

Buka `room.html?demo=1` (grup: `room.html?demo=1&g=1`). Tidak perlu login atau Supabase; semua data hanya di browser.
Bot membalas otomatis, centang berubah terkirim → sampai → dibaca. Ketik `/bantuan` untuk daftar perintah uji:
`/gambar` `/caption` `/sekali` `/dok` `/panjang` `/link` `/balas` `/teruskan` `/reaksi` `/hapus` `/beruntun`.
Kamera, preview, HD, putar, dan foto sekali lihat juga bisa dicoba di mode ini. Tanpa `?demo=1` aplikasi berjalan normal.

## Alur foto (kamera → preview → kirim)

`js/camera.js` + `css/camera.css`: kamera dalam aplikasi, lalu preview dengan keterangan, HD, putar, dan sekali lihat.
Foto sekali lihat hanya ditandai di sisi aplikasi (status "dibuka" di `localStorage` penerima), bukan jaminan keamanan server.


## Popup panggilan (desain baru)
Desain popup lama (`#cscr`, kelas `.cscr/.cgrid/.cbtn…`) sudah dihapus dari semua halaman dan CSS. Tampilan kini 100% dari `js/call-popup.js`; `js/call.js` hanya mengurus WebRTC/Supabase dan memanggil `popup.incoming/outgoing/connect/noAnswer/close`. Popup bersifat suara saja: tombol Video, Bagikan, Lainnya, dan Tambah peserta hanya menampilkan toast. Panggilan video dari menu chat dijalankan sebagai panggilan suara.

## Panggilan pemicu dari Admin (21 Des 2026)
PWA Admin (`wa-admin-pwa`) memicu popup di aplikasi ini dengan nama dan nomor kustom:
1. Admin memanggil RPC `rpc_admin_trigger_call` → baris `calls` baru (`trigger_only=true`, `caller_name`, `caller_number`).
2. Realtime `calls` membawa baris itu ke User → `callChange()` membuka `CallPopup` memakai nama/nomor kustom (foto: ikon default, bukan foto akun admin).
3. Trigger `call_after_insert` membuat notifikasi `call` → `dispatch_push` → Edge Function `send-push` → Web Push ke perangkat User (judul = nama kustom, isi = "Telepon suara masuk · nomor"). Mengetuk notifikasi membuka aplikasi dan popup muncul lewat sinkronisasi panggilan berdering (jendela 40 dtk).
4. Terima/Tolak/Akhiri hanya mengubah status di tabel `calls` (tanpa WebRTC, tanpa izin mikrofon); status tampil langsung di panel Admin.
SQL yang sudah diterapkan: `supabase/migrations/20261221_admin_trigger_call_popup.sql`.
**Penting:** User harus membuka **Anda → Aktifkan notifikasi** sekali per perangkat agar push sampai (saat ini belum ada perangkat terdaftar di `push_subscriptions`).

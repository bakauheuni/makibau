import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Login User tanpa provider phone Auth: nomor harus terdaftar oleh admin, kode login = 6 digit terakhir nomor.
// Mengembalikan sesi lengkap (access_token, refresh_token, expires_at, user) siap disimpan PWA User.
// Deploy: verify_jwt=false (dipanggil sebelum login hanya dengan apikey publishable).
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const norm = (v: unknown) => {
  let x = String(v ?? "").replace(/[\s().-]/g, "");
  if (/^08\d{7,13}$/.test(x)) x = "+62" + x.slice(1);
  else if (/^62\d{8,13}$/.test(x)) x = "+" + x;
  return x;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const body = await req.json().catch(() => ({}));
    const phone = norm(body.phone);
    const code = String(body.code ?? "").replace(/\D/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) return reply({ error: "Nomor tidak valid. Contoh: +6281234567890." }, 400);
    if (code.length !== 6) return reply({ error: "Kode login harus 6 digit." }, 400);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("verify:" + phone));
    const keyHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data: allowed, error: limitError } = await admin.rpc("consume_login_otp_limit", { p_key_hash: keyHash });
    if (limitError) return reply({ error: "Pemeriksaan batas percobaan tidak tersedia." }, 503);
    if (!allowed) return reply({ error: "Terlalu banyak percobaan. Coba lagi setelah 15 menit." }, 429);
    const { data: userId, error: lookupError } = await admin.rpc("lookup_login_phone", { p_phone: phone });
    if (lookupError) return reply({ error: "Layanan masuk sedang tidak tersedia." }, 503);
    if (!userId) return reply({ error: "Nomor belum terdaftar. Hubungi administrator." }, 404);
    if (code !== phone.slice(-6)) return reply({ error: "Kode login salah. Gunakan 6 digit terakhir nomor Anda." }, 401);
    const { data: got, error: getError } = await admin.auth.admin.getUserById(userId);
    if (getError || !got?.user) return reply({ error: "Akun tidak ditemukan. Hubungi administrator." }, 404);
    let email = got.user.email;
    const patch: Record<string, unknown> = { password: code };
    if (!email) { email = phone.slice(1) + "@phone.manggut.app"; patch.email = email; patch.email_confirm = true; }
    if (!got.user.phone) { patch.phone = phone; patch.phone_confirm = true; }
    const { error: updError } = await admin.auth.admin.updateUserById(userId, patch);
    if (updError) return reply({ error: "Akun belum siap untuk masuk: " + updError.message }, 503);
    const pub = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: s, error: signError } = await pub.auth.signInWithPassword({ email: email!, password: code });
    if (signError || !s?.session) return reply({ error: "Kode login salah atau akun belum siap." }, 401);
    return reply({ ok: true, session: s.session });
  } catch {
    return reply({ error: "Permintaan tidak dapat diproses." }, 400);
  }
});

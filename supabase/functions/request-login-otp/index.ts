import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Mode uji privat: tidak ada SMS. Memeriksa registry nomor, lalu memastikan akun siap login
// dengan kode akses 6 digit (6 digit terakhir nomor). Deploy dengan verify_jwt=false.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const body = await req.json();
    const phone = String(body.phone ?? "").replace(/[\s()-]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) return reply({ error: "Nomor tidak valid." }, 400);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("request:" + phone));
    const keyHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data: allowed, error: limitError } = await admin.rpc("consume_login_otp_limit", { p_key_hash: keyHash });
    if (limitError) return reply({ error: "Pemeriksaan batas percobaan tidak tersedia." }, 503);
    if (!allowed) return reply({ error: "Terlalu banyak percobaan. Coba lagi setelah 15 menit." }, 429);
    const { data: userId, error: lookupError } = await admin.rpc("lookup_login_phone", { p_phone: phone });
    if (lookupError) return reply({ error: "Layanan masuk sedang tidak tersedia." }, 503);
    if (!userId) return reply({ error: "Nomor belum terdaftar. Hubungi administrator." }, 404);
    const { error: updateError } = await admin.auth.admin.updateUserById(userId, { phone, password: phone.slice(-6), phone_confirm: true });
    if (updateError) return reply({ error: "Akun belum siap untuk masuk: " + updateError.message }, 503);
    return reply({ ok: true, message: "Masukkan 6 digit kode akses." });
  } catch {
    return reply({ error: "Permintaan tidak dapat diproses." }, 400);
  }
});

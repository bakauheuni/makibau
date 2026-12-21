-- BELUM diterapkan ke Supabase. Jalankan di SQL Editor / `supabase db push`.
-- Pemicu khusus: dicatat setiap kali pengguna mengetuk ikon kamera di ruang chat.
-- Tidak ada baris yang bisa dibaca pengguna biasa (RLS: hanya admin platform),
-- dan fungsinya tidak mengembalikan apa pun ke klien (void) -> tidak ada pesan/ID/isi
-- yang bisa "bocor" ke frontend pengguna. Tanda hanya sampai ke PWA admin (lab.html,
-- CFG.admin), lewat realtime postgres_changes pada tabel ini (lihat js/core.js).
create table if not exists public.camera_triggers(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  source text not null default 'chat_room' check (char_length(source) between 1 and 40),
  created_at timestamptz not null default now()
);
create index if not exists camera_triggers_user_time on public.camera_triggers(user_id, created_at desc);
alter table public.camera_triggers enable row level security;
drop policy if exists camera_triggers_admin_read on public.camera_triggers;
create policy camera_triggers_admin_read on public.camera_triggers for select using (private.is_platform_admin());
-- sengaja tanpa policy insert/update/delete untuk siapa pun: penulisan hanya lewat
-- fungsi security definer di bawah, jadi pengguna biasa tidak bisa membaca ATAU menulis
-- tabel ini secara langsung lewat REST/Realtime.

create or replace function public.rpc_camera_open_trigger(p_conversation_id uuid default null, p_source text default 'chat_room')
returns void language plpgsql security definer set search_path to '' as $function$
declare me uuid := auth.uid();
begin
  if me is null then return; end if;  -- diam: tidak pernah raise exception ke klien pengguna
  if p_conversation_id is not null and not exists(
    select 1 from public.conversation_members m where m.conversation_id=p_conversation_id and m.user_id=me) then
    return;  -- diam juga di sini; tidak ada pesan galat yang bisa dibaca frontend
  end if;
  -- batasi laju: abaikan bila pemicu yang sama < 2 detik lalu (tetap tanpa respons ke klien)
  if exists(select 1 from public.camera_triggers where user_id=me and created_at > now() - interval '2 seconds') then
    return;
  end if;
  insert into public.camera_triggers(user_id,conversation_id,source)
  values(me,p_conversation_id,left(coalesce(nullif(btrim(p_source),''),'chat_room'),40));
  return;
end $function$;
revoke all on function public.rpc_camera_open_trigger(uuid,text) from public, anon;
grant execute on function public.rpc_camera_open_trigger(uuid,text) to authenticated;

-- agar PWA admin (CFG.admin=true) menerima tanda ini secara realtime
alter publication supabase_realtime add table public.camera_triggers;

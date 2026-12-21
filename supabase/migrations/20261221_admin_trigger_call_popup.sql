-- SUDAH diterapkan ke proyek Supabase "manggut" (vwwxwrvfcgozdbevlwas) pada 21 Des 2026.
-- Disimpan di sini sebagai dokumentasi / untuk membangun ulang proyek.
alter table public.calls
  add column if not exists caller_name text,
  add column if not exists caller_number text,
  add column if not exists trigger_only boolean not null default false;
alter table public.calls drop constraint if exists calls_caller_name_len;
alter table public.calls add constraint calls_caller_name_len check (caller_name is null or char_length(caller_name) between 1 and 80);
alter table public.calls drop constraint if exists calls_caller_number_len;
alter table public.calls add constraint calls_caller_number_len check (caller_number is null or char_length(caller_number) between 1 and 40);

create or replace function private.call_after_insert()
returns trigger language plpgsql security definer set search_path to '' as $function$
declare cname text; shown text;
begin
  select coalesce(nullif(display_name,''),username) into cname from public.profiles where id=new.caller_id;
  shown := coalesce(nullif(new.caller_name,''), cname, 'Panggilan');
  insert into public.notifications(user_id,type,conversation_id,actor_id,title,body,data)
  select m.user_id,'call',new.conversation_id,new.caller_id,shown,
         (case when new.is_video then 'Panggilan video masuk' else 'Telepon suara masuk' end)
           || coalesce(' · '||nullif(new.caller_number,''),''),
         jsonb_build_object('call_id',new.id,'conversation_id',new.conversation_id,'is_video',new.is_video,
           'caller_name',new.caller_name,'caller_number',new.caller_number,'trigger_only',new.trigger_only,
           'url','./?chat='||new.conversation_id||'&call='||new.id,'requireInteraction',true)
  from public.conversation_members m
  where m.conversation_id=new.conversation_id and m.user_id<>new.caller_id
    and not exists(select 1 from public.contacts b where b.owner_id=m.user_id and b.contact_id=new.caller_id and b.is_blocked);
  return new;
end $function$;

create or replace function public.rpc_admin_trigger_call(p_user uuid, p_name text, p_number text default null, p_video boolean default false)
returns uuid language plpgsql security definer set search_path to '' as $function$
declare me uuid := auth.uid(); cid uuid; callid uuid; nm text; num text;
begin
  if me is null or not private.is_platform_admin() then raise exception 'akses admin diperlukan'; end if;
  if p_user is null or p_user = me or not exists(select 1 from public.profiles where id=p_user)
     or exists(select 1 from public.admin_users where user_id=p_user) then raise exception 'pengguna tidak valid'; end if;
  nm := regexp_replace(btrim(coalesce(p_name,'')),'\s+',' ','g');
  if char_length(nm) < 1 or char_length(nm) > 80 then raise exception 'nama harus 1–80 karakter'; end if;
  num := btrim(coalesce(p_number,''));
  if num = '' then num := null;
  elsif num !~ '^[0-9+()\-. ]{3,40}$' then raise exception 'nomor hanya boleh angka, spasi, + ( ) - .'; end if;
  if private.is_blocked_between(me,p_user) then raise exception 'kontak memblokir atau diblokir'; end if;
  cid := private.ensure_direct(me,p_user);
  if exists(select 1 from public.calls where conversation_id=cid and caller_id=me and status='ringing' and started_at > now() - interval '60 seconds') then
    raise exception 'masih ada panggilan yang sedang berdering ke pengguna ini';
  end if;
  insert into public.calls(conversation_id,caller_id,is_video,caller_name,caller_number,trigger_only)
  values(cid,me,false,nm,num,true) returning id into callid;
  return callid;
end $function$;

create or replace function public.rpc_admin_push_devices()
returns table(user_id uuid, devices integer, last_used_at timestamptz)
language plpgsql stable security definer set search_path to '' as $function$
begin
  if auth.uid() is null or not private.is_platform_admin() then raise exception 'akses admin diperlukan'; end if;
  return query select s.user_id, count(*)::int, max(s.last_used_at) from public.push_subscriptions s group by s.user_id;
end $function$;

revoke all on function public.rpc_admin_trigger_call(uuid,text,text,boolean) from public, anon;
grant execute on function public.rpc_admin_trigger_call(uuid,text,text,boolean) to authenticated;
revoke all on function public.rpc_admin_push_devices() from public, anon;
grant execute on function public.rpc_admin_push_devices() to authenticated;

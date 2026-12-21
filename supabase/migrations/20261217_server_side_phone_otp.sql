-- Private phone registry: only service_role / trusted admin Edge Functions can access it.
create table if not exists private.profile_phone_numbers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  phone_e164 text not null unique check (phone_e164 ~ '^[+][1-9][0-9]{7,14}$'),
  updated_at timestamptz not null default now()
);
revoke all on private.profile_phone_numbers from public, anon, authenticated;
grant select,insert,update,delete on private.profile_phone_numbers to service_role;

create table if not exists private.login_otp_rate_limits (
  key_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null default 0,
  updated_at timestamptz not null default now()
);
revoke all on private.login_otp_rate_limits from public, anon, authenticated;
grant select,insert,update,delete on private.login_otp_rate_limits to service_role;

create or replace function private.consume_login_otp_limit(p_key_hash text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  insert into private.login_otp_rate_limits(key_hash,window_started_at,request_count)
  values (p_key_hash,now(),1)
  on conflict (key_hash) do update
    set window_started_at = case when private.login_otp_rate_limits.window_started_at < now()-interval '15 minutes' then now() else private.login_otp_rate_limits.window_started_at end,
        request_count = case when private.login_otp_rate_limits.window_started_at < now()-interval '15 minutes' then 1 else private.login_otp_rate_limits.request_count+1 end,
        updated_at = now()
  returning request_count into v_count;
  return v_count <= 3;
end; $$;
revoke all on function private.consume_login_otp_limit(text) from public,anon,authenticated;
grant execute on function private.consume_login_otp_limit(text) to service_role;

create or replace function public.consume_login_otp_limit(p_key_hash text)
returns boolean language sql security definer set search_path = '' as $$
  select private.consume_login_otp_limit(p_key_hash)
$$;
revoke all on function public.consume_login_otp_limit(text) from public,anon,authenticated;
grant execute on function public.consume_login_otp_limit(text) to service_role;

create or replace function public.lookup_login_phone(p_phone text)
returns uuid language sql security definer set search_path = '' as $$
  select user_id from private.profile_phone_numbers where phone_e164 = p_phone limit 1
$$;
revoke all on function public.lookup_login_phone(text) from public,anon,authenticated;
grant execute on function public.lookup_login_phone(text) to service_role;

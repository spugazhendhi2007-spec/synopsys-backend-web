-- =============================================================================
-- SIET EE (VDT) ASIC Physical Design Workshop Using Synopsys EDA Tools — Supabase Schema (v1.0)
-- Aligned with Universal Event Registration & Admin Portal Master Prompt v1.1
-- and Optional Event Accommodation Addendum.
--
-- Execute in Supabase SQL Editor on a fresh project.
-- Safe, additive, RLS-locked, private receipt storage, server-side 3s delete guard.
-- =============================================================================

create extension if not exists pgcrypto;

-- 1. Sequence for durable, never-reused Registration IDs
create sequence if not exists public.registration_code_seq start 1;

-- 2. Admin allowlist (add your approved supervisor / verifier Supabase Auth user_ids here)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  role text not null check (role in ('supervisor', 'verifier')) default 'supervisor',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_approved_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

create or replace function public.is_supervisor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and role = 'supervisor'
  );
$$;

drop policy if exists "Admins can read own admin row" on public.admin_users;
create policy "Admins can read own admin row"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid() or public.is_supervisor());

-- 3. Dynamic Event Settings (single authoritative row)
create table if not exists public.event_settings (
  id text primary key default 'synopsys-2027',
  event_name text not null default 'ASIC Physical Design Workshop Using Synopsys EDA Tools',
  is_open boolean not null default true,
  closed_reason text,
  opens_at timestamptz not null default '2026-12-26T00:00:00+05:30',
  closes_at timestamptz not null default '2027-01-18T23:59:59+05:30',
  seat_capacity integer not null default 60 check (seat_capacity > 0),
  event_fee_inr integer not null default 1000 check (event_fee_inr >= 0),
  accommodation_enabled boolean not null default true,
  accommodation_rate_per_24h integer not null default 500 check (accommodation_rate_per_24h >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

alter table public.event_settings enable row level security;

insert into public.event_settings (id)
values ('synopsys-2027')
on conflict (id) do nothing;

drop policy if exists "Anyone can read public event settings" on public.event_settings;
create policy "Anyone can read public event settings"
  on public.event_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Supervisors can update event settings" on public.event_settings;
create policy "Supervisors can update event settings"
  on public.event_settings for update
  to authenticated
  using (public.is_supervisor())
  with check (public.is_supervisor());

-- 4. Registrations (event fee strictly separated from optional accommodation request)
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  reg_id text not null unique,
  event_id text not null default 'synopsys-2027' references public.event_settings(id),

  -- Participant fields
  full_name text not null,
  email text not null,
  phone text not null,
  category text not null check (category in ('Student', 'Faculty', 'Industry Professional')),
  organization text not null,
  role_detail text not null,

  -- Event checkout (always server-computed ₹1,000, separate from accommodation)
  event_fee_inr integer not null default 1000 check (event_fee_inr >= 0),
  upi_utr text not null,
  payment_proof_path text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  rejection_reason text,
  reviewed_by text,
  reviewed_at timestamptz,

  -- Policy consent tracking
  consent_version text not null default 'v1.0-2027',
  consent_at timestamptz not null default now(),

  -- Optional Accommodation Request (billed separately: ₹500 per 24h from actual check-in)
  need_accommodation boolean not null default false,
  accommodation_check_in timestamptz,
  accommodation_check_out timestamptz,
  accommodation_periods integer not null default 0 check (accommodation_periods >= 0),
  accommodation_estimated_inr integer not null default 0 check (accommodation_estimated_inr >= 0),
  accommodation_status text not null default 'none'
    check (accommodation_status in ('none', 'requested', 'contacted', 'confirmed', 'cancelled')),
  accommodation_verified_inr integer not null default 0 check (accommodation_verified_inr >= 0),
  accommodation_note text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_registrations_email_active
  on public.registrations (event_id, lower(email))
  where status <> 'rejected';

create unique index if not exists idx_registrations_utr_unique
  on public.registrations (event_id, upper(upi_utr))
  where status <> 'rejected';

create index if not exists idx_registrations_status_created
  on public.registrations (event_id, status, created_at desc);

create index if not exists idx_registrations_accommodation
  on public.registrations (event_id, need_accommodation, accommodation_status)
  where need_accommodation = true;

alter table public.registrations enable row level security;

drop policy if exists "Admins can view registrations" on public.registrations;
create policy "Admins can view registrations"
  on public.registrations for select
  to authenticated
  using (public.is_approved_admin());

drop policy if exists "Admins can update registrations" on public.registrations;
create policy "Admins can update registrations"
  on public.registrations for update
  to authenticated
  using (public.is_approved_admin())
  with check (public.is_approved_admin());

-- Direct DELETE is intentionally blocked; must go through delete_registration_permanently RPC
drop policy if exists "Block direct deletes" on public.registrations;
create policy "Block direct deletes"
  on public.registrations for delete
  to authenticated
  using (false);

-- 5. Server-enforced 3-second Delete Confirmation Tokens
create table if not exists public.delete_tokens (
  token text primary key,
  registration_id uuid not null references public.registrations(id) on delete cascade,
  issued_by uuid not null references auth.users(id),
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  used_at timestamptz
);

alter table public.delete_tokens enable row level security;
-- No direct client policies — managed strictly via SECURITY DEFINER RPCs.

-- 6. Append-only Admin Activity Log
create table if not exists public.admin_activity_log (
  id uuid primary key default gen_random_uuid(),
  event_id text not null default 'synopsys-2027',
  registration_code text,
  actor_email text not null,
  action text not null,
  reason text,
  before_status text,
  after_status text,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_log_created
  on public.admin_activity_log (event_id, created_at desc);

alter table public.admin_activity_log enable row level security;

drop policy if exists "Admins can read activity log" on public.admin_activity_log;
create policy "Admins can read activity log"
  on public.admin_activity_log for select
  to authenticated
  using (public.is_approved_admin());

drop policy if exists "Admins can append activity log" on public.admin_activity_log;
create policy "Admins can append activity log"
  on public.admin_activity_log for insert
  to authenticated
  with check (public.is_approved_admin());

-- 7. Public-safe event status RPC (exposes counts & window, ZERO personal data)
create or replace function public.get_public_event_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  s public.event_settings;
  occupied integer;
  effective_state text;
begin
  select * into s from public.event_settings where id = 'synopsys-2027';
  select count(*) into occupied
    from public.registrations
    where event_id = 'synopsys-2027' and status in ('pending', 'verified');

  if not s.is_open then
    effective_state := 'closed_manual';
  elsif now() < s.opens_at then
    effective_state := 'scheduled';
  elsif now() > s.closes_at then
    effective_state := 'closed_deadline';
  elsif occupied >= s.seat_capacity then
    effective_state := 'full';
  else
    effective_state := 'open';
  end if;

  return jsonb_build_object(
    'eventName', s.event_name,
    'isOpen', s.is_open,
    'effectiveState', effective_state,
    'closedReason', s.closed_reason,
    'opensAt', s.opens_at,
    'closesAt', s.closes_at,
    'seatCapacity', s.seat_capacity,
    'almostFull', (effective_state = 'open' and ((occupied::numeric / greatest(s.seat_capacity, 1)::numeric) >= (25.0 / 30.0) or (s.seat_capacity - occupied) <= 5)),
    'occupiedSeats', case when ((occupied::numeric / greatest(s.seat_capacity, 1)::numeric) >= (25.0 / 30.0) or (s.seat_capacity - occupied) <= 5) then occupied else null end,
    'availableSeats', case when ((occupied::numeric / greatest(s.seat_capacity, 1)::numeric) >= (25.0 / 30.0) or (s.seat_capacity - occupied) <= 5) then greatest(0, s.seat_capacity - occupied) else null end,
    'eventFeeInr', s.event_fee_inr,
    'accommodationEnabled', s.accommodation_enabled,
    'accommodationRatePer24h', s.accommodation_rate_per_24h
  );
end;
$$;

grant execute on function public.get_public_event_status() to anon, authenticated;

-- 8. Atomic registration submission RPC (never trusts client fee or status)
create or replace function public.submit_registration(
  p_full_name text,
  p_email text,
  p_phone text,
  p_category text,
  p_organization text,
  p_role_detail text,
  p_upi_utr text,
  p_payment_proof_path text,
  p_consent_version text,
  p_need_accommodation boolean default false,
  p_accommodation_check_in timestamptz default null,
  p_accommodation_check_out timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.event_settings;
  occupied integer;
  v_reg_id text;
  v_periods integer := 0;
  v_est_accom integer := 0;
  v_accom_status text := 'none';
  v_hours numeric;
  v_row public.registrations;
begin
  select * into s from public.event_settings where id = 'synopsys-2027' for update;

  if not s.is_open then
    raise exception 'Registrations are currently closed by the organizers.';
  end if;
  if now() > s.closes_at then
    raise exception 'The registration deadline has passed.';
  end if;

  select count(*) into occupied
    from public.registrations
    where event_id = 'synopsys-2027' and status in ('pending', 'verified');

  if occupied >= s.seat_capacity then
    raise exception 'All available workshop seats are currently filled.';
  end if;

  if length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Enter a valid full name.';
  end if;
  if length(trim(coalesce(p_upi_utr, ''))) < 8 then
    raise exception 'Enter a valid UPI Transaction ID / UTR (at least 8 characters).';
  end if;
  if coalesce(p_payment_proof_path, '') = '' then
    raise exception 'Upload a valid payment screenshot.';
  end if;

  if exists (
    select 1 from public.registrations
    where event_id = 'synopsys-2027'
      and status <> 'rejected'
      and lower(email) = lower(trim(p_email))
  ) then
    raise exception 'An active registration already exists for this email address. Contact the organizers for help.';
  end if;

  if exists (
    select 1 from public.registrations
    where event_id = 'synopsys-2027'
      and status <> 'rejected'
      and upper(upi_utr) = upper(trim(p_upi_utr))
  ) then
    raise exception 'This UPI Transaction ID / UTR has already been submitted.';
  end if;

  -- Optional accommodation (completely separate from event_fee_inr!)
  if s.accommodation_enabled and coalesce(p_need_accommodation, false) then
    if p_accommodation_check_in is null or p_accommodation_check_out is null
       or p_accommodation_check_out <= p_accommodation_check_in then
      raise exception 'Select a valid accommodation check-in and check-out date/time.';
    end if;
    v_hours := extract(epoch from (p_accommodation_check_out - p_accommodation_check_in)) / 3600.0;
    v_periods := greatest(1, ceil(v_hours / 24.0)::integer);
    v_est_accom := v_periods * s.accommodation_rate_per_24h;
    v_accom_status := 'requested';
  end if;

  v_reg_id := 'SIET-SYN27-' || lpad(nextval('public.registration_code_seq')::text, 4, '0');

  insert into public.registrations (
    reg_id, event_id, full_name, email, phone, category, organization, role_detail,
    event_fee_inr, upi_utr, payment_proof_path, status,
    consent_version, consent_at,
    need_accommodation, accommodation_check_in, accommodation_check_out,
    accommodation_periods, accommodation_estimated_inr, accommodation_status
  )
  values (
    v_reg_id, 'synopsys-2027', trim(p_full_name), lower(trim(p_email)), trim(p_phone),
    p_category, trim(p_organization), trim(p_role_detail),
    s.event_fee_inr, upper(trim(p_upi_utr)), p_payment_proof_path, 'pending',
    coalesce(nullif(trim(p_consent_version), ''), 'v1.0-2027'), now(),
    (s.accommodation_enabled and coalesce(p_need_accommodation, false)),
    case when (s.accommodation_enabled and coalesce(p_need_accommodation, false)) then p_accommodation_check_in else null end,
    case when (s.accommodation_enabled and coalesce(p_need_accommodation, false)) then p_accommodation_check_out else null end,
    v_periods, v_est_accom, v_accom_status
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'regId', v_row.reg_id,
    'status', v_row.status,
    'eventFeeInr', v_row.event_fee_inr,
    'needAccommodation', v_row.need_accommodation,
    'accommodationPeriods', v_row.accommodation_periods,
    'accommodationEstimatedInr', v_row.accommodation_estimated_inr,
    'accommodationStatus', v_row.accommodation_status,
    'createdAt', v_row.created_at
  );
end;
$$;

grant execute on function public.submit_registration(
  text, text, text, text, text, text, text, text, text, boolean, timestamptz, timestamptz
) to anon, authenticated;

-- 9. Server-side 3-second Delete Safeguard RPCs
create or replace function public.request_delete_token(p_registration_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token text;
  v_issued timestamptz := now();
begin
  if not public.is_supervisor() then
    raise exception 'Only approved supervisors can permanently delete registrations.';
  end if;

  if not exists (select 1 from public.registrations where id = p_registration_id) then
    raise exception 'Registration record not found.';
  end if;

  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.delete_tokens (token, registration_id, issued_by, issued_at)
  values (v_token, p_registration_id, auth.uid(), v_issued);

  return jsonb_build_object(
    'token', v_token,
    'issuedAt', v_issued,
    'readyAfterMs', 3000
  );
end;
$$;

grant execute on function public.request_delete_token(uuid) to authenticated;

create or replace function public.delete_registration_permanently(
  p_registration_id uuid,
  p_token text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.delete_tokens;
  r public.registrations;
  v_actor_email text;
begin
  if not public.is_supervisor() then
    raise exception 'Only approved supervisors can permanently delete registrations.';
  end if;

  select * into t
    from public.delete_tokens
    where token = p_token and registration_id = p_registration_id and issued_by = auth.uid()
    for update;

  if not found then
    raise exception 'Invalid or mismatched deletion confirmation token.';
  end if;
  if t.used_at is not null then
    raise exception 'Deletion token was already used.';
  end if;
  if now() > t.expires_at then
    raise exception 'Deletion confirmation expired. Reopen the dialog and try again.';
  end if;
  if extract(epoch from (now() - t.issued_at)) < 3.0 then
    raise exception 'Please wait for the full 3-second confirmation countdown before deleting.';
  end if;

  select * into r from public.registrations where id = p_registration_id for update;
  if not found then
    raise exception 'Registration record no longer exists.';
  end if;

  select email into v_actor_email from auth.users where id = auth.uid();

  insert into public.admin_activity_log (
    event_id, registration_code, actor_email, action, reason, before_status, after_status
  )
  values (
    r.event_id, r.reg_id, coalesce(v_actor_email, 'supervisor'),
    'delete_permanent',
    coalesce(nullif(trim(p_reason), ''), 'Supervisor permanent delete'),
    r.status, 'deleted'
  );

  update public.delete_tokens set used_at = now() where token = p_token;
  delete from public.registrations where id = p_registration_id;

  return jsonb_build_object(
    'ok', true,
    'regId', r.reg_id,
    'paymentProofPath', r.payment_proof_path
  );
end;
$$;

grant execute on function public.delete_registration_permanently(uuid, text, text) to authenticated;

-- 10. Private Storage Bucket for Payment Screenshots
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs',
  'payment-proofs',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Public can upload payment proofs" on storage.objects;
create policy "Public can upload payment proofs"
  on storage.objects for insert
  to anon, authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] = 'pending'
  );

drop policy if exists "Admins can view payment proofs" on storage.objects;
create policy "Admins can view payment proofs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'payment-proofs' and public.is_approved_admin());

drop policy if exists "Supervisors can delete payment proofs" on storage.objects;
create policy "Supervisors can delete payment proofs"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'payment-proofs' and public.is_supervisor());

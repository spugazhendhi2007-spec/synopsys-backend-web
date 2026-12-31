-- =============================================================================
-- SIET · EE-VDT ASIC Physical Design Workshop Using Synopsys EDA Tools — Operator SQL Helper Snippets
-- Run individual snippets in Supabase SQL Editor AFTER running schema.sql.
-- =============================================================================

-- 1. ADD A SUPERVISOR (Full rights: verify, reject, delete, export, settings)
--    First create the user in Supabase Dashboard -> Authentication -> Users -> Add user
--    Then replace <USER_UUID> and email below:
--
-- insert into public.admin_users (user_id, email, display_name, role)
-- values ('<USER_UUID>', 'supervisor@siet.ac.in', 'Dr. P. Dhilipkumar', 'supervisor')
-- on conflict (user_id) do update set role = 'supervisor';

-- 2. ADD A VERIFIER-ONLY VOLUNTEER (Can inspect & verify/reject, NO delete/export/settings)
--
-- insert into public.admin_users (user_id, email, display_name, role)
-- values ('<USER_UUID>', 'verifier@siet.ac.in', 'Lab Verifier', 'verifier')
-- on conflict (user_id) do update set role = 'verifier';

-- 3. VIEW ALL APPROVED ADMINS
select user_id, email, display_name, role, created_at
from public.admin_users
order by created_at asc;

-- 4. CHECK LIVE EVENT & SEPARATE ACCOMMODATION SUMMARY
select
  count(*) as total_submissions,
  count(*) filter (where status = 'pending') as pending_count,
  count(*) filter (where status = 'verified') as verified_count,
  count(*) filter (where status = 'rejected') as rejected_count,
  coalesce(sum(event_fee_inr) filter (where status = 'verified'), 0) as verified_event_inr,
  coalesce(sum(event_fee_inr) filter (where status = 'pending'), 0) as pending_event_inr,
  count(*) filter (where need_accommodation = true) as accommodation_requests,
  coalesce(sum(accommodation_estimated_inr) filter (where need_accommodation = true and accommodation_status <> 'cancelled'), 0) as accom_estimated_separate_inr,
  coalesce(sum(accommodation_verified_inr) filter (where need_accommodation = true), 0) as accom_verified_separate_inr
from public.registrations
where event_id = 'synopsys-2027';

-- 5. VIEW CURRENT DYNAMIC SETTINGS
select * from public.event_settings where id = 'synopsys-2027';

-- 6. EMERGENCY CLOSE / REOPEN REGISTRATION
-- Close:
-- update public.event_settings set is_open = false, closed_reason = 'Registrations closed — seats full.', updated_at = now() where id = 'synopsys-2027';
-- Reopen:
-- update public.event_settings set is_open = true, closed_reason = null, updated_at = now() where id = 'synopsys-2027';

-- 7. UPDATE SEAT CAPACITY OR DEADLINE
-- update public.event_settings
-- set seat_capacity = 80, closes_at = '2027-01-19T23:59:59+05:30', updated_at = now()
-- where id = 'synopsys-2027';

-- 8. VERIFY PRIVATE STORAGE BUCKET EXISTS
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'payment-proofs';

-- 9. VIEW RECENT ADMIN ACTIVITY LOG
select created_at, actor_email, action, registration_code, before_status, after_status, reason
from public.admin_activity_log
where event_id = 'synopsys-2027'
order by created_at desc
limit 30;

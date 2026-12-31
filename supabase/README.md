# Supabase Backend Setup — SIET EE (VDT) ASIC Physical Design Workshop Using Synopsys EDA Tools

No Google Sheets, Google Drive, or Google Apps Script is used. All registrations, dynamic event settings, admin activity logs, and private payment screenshots live in **Supabase**.

## 5-Step Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. **Run the database schema:** Open **SQL Editor → New Query**, paste [`schema.sql`](./schema.sql), and click **Run**. This creates:
   - `event_settings` (single dynamic config row)
   - `registrations` (with separate `event_fee_inr` and optional `accommodation_*` fields)
   - `admin_users` (RLS role allowlist: `supervisor` / `verifier`)
   - `delete_tokens` (server-side 3-second permanent delete enforcement)
   - `admin_activity_log` (append-only audit trail)
   - Private `payment-proofs` Storage bucket (5 MB limit, PNG/JPG/WEBP only)
3. **Create your first supervisor account:**
   - Go to **Authentication → Users → Add user** (email + strong password).
   - Copy that user's **UUID** and run in SQL Editor:
     ```sql
     insert into public.admin_users (user_id, email, display_name, role)
     values ('<USER_UUID>', 'supervisor@siet.ac.in', 'EE (VDT) Supervisor', 'supervisor');
     ```
4. **Configure frontend environment variables:**
   - Copy `.env.example` to `.env.local` (or add the same keys in Netlify/Vercel).
   - Paste your **Project URL** into `VITE_SUPABASE_URL` and **anon public key** into `VITE_SUPABASE_ANON_KEY`.
   - **Never** put your `service_role` key in frontend code.
5. **Deploy & access the portal:**
   - Public workshop page: `/#/`
   - Registration page: `/#/register`
   - Supervisor Admin Portal: `/#/admin`

## Preview Mode
If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not set, the app runs transparently in **Local Preview Mode** with synthetic sample registrations and receipt images so you can test the entire UI, 3-second delete countdown, accommodation workflow, Quick Email copy, and real `.xlsx` Excel export before connecting Supabase.

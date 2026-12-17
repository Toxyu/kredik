-- KREDIK ownership and least-privilege RLS hardening.
-- Review against the target database before applying. This migration intentionally
-- gives borrowers no direct write access to loan principal, loan status, repayment
-- schedules, paid amounts, or balances. Those values must only change through
-- trusted server-side, audited transaction paths.

begin;

alter table public.profiles enable row level security;
alter table public.loans enable row level security;
alter table public.repayment_schedules enable row level security;

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

drop policy if exists "profiles update own non-sensitive fields" on public.profiles;
create policy "profiles update own non-sensitive fields"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Restrict which profile columns a borrower can change. Role, credit score,
-- KYC status, consent timestamp and verification decisions remain server-controlled.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, first_name, last_name, mobile_number, avatar_url)
  on public.profiles to authenticated;

drop policy if exists "loans own or admin" on public.loans;
create policy "loans own or admin"
  on public.loans for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "schedules own or admin" on public.repayment_schedules;
create policy "schedules own or admin"
  on public.repayment_schedules for select to authenticated
  using (
    exists (
      select 1
      from public.loans l
      where l.id = repayment_schedules.loan_id
        and (l.user_id = (select auth.uid()) or (select public.is_admin()))
    )
  );

-- Borrowers read only their own credit and repayment records. No client-side
-- INSERT/UPDATE/DELETE grants on these financial tables.
revoke insert, update, delete on public.loans from anon, authenticated;
revoke insert, update, delete on public.repayment_schedules from anon, authenticated;
grant select on public.profiles, public.loans, public.repayment_schedules to authenticated;

commit;

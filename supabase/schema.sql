-- KREDIK single-run Supabase migration
-- Paste this entire file into Supabase Dashboard > SQL Editor > Run.
-- It is safe for a fresh project; do not run it in place of the individual migration history.

create extension if not exists "pgcrypto";

create type loan_status as enum ('PENDING','APPROVED','DISBURSED','ACTIVE','PAID','REJECTED','DEFAULTED');
create type kyc_status as enum ('PENDING','VERIFIED','REJECTED');
create type payment_status as enum ('PENDING','COMPLETED','FAILED','REFUNDED');
create type schedule_status as enum ('PENDING','PAID','PARTIAL','OVERDUE');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role text not null default 'borrower' check (role in ('borrower','admin','loan_officer')),
  credit_score integer not null default 600 check (credit_score between 300 and 900),
  kyc_status kyc_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.loan_products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  max_amount_cents bigint not null check (max_amount_cents > 0),
  min_tenure_months integer not null check (min_tenure_months >= 1),
  max_tenure_months integer not null check (max_tenure_months between 1 and 72),
  monthly_interest_bps integer not null check (monthly_interest_bps >= 0),
  processing_fee_bps integer not null default 0,
  insurance_fee_bps integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.loan_products(id),
  amount_cents bigint not null check (amount_cents > 0),
  tenure_months integer not null check (tenure_months between 1 and 72),
  monthly_payment_cents bigint not null check (monthly_payment_cents > 0),
  outstanding_cents bigint not null check (outstanding_cents >= 0),
  status loan_status not null default 'PENDING',
  employer text,
  payroll_number text,
  ministry text,
  basic_pay_cents bigint check (basic_pay_cents >= 0),
  net_pay_cents bigint check (net_pay_cents >= 0),
  idempotency_key uuid not null unique,
  approved_by uuid references public.profiles(id),
  disbursed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.repayment_schedules (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  installment_number integer not null check (installment_number > 0),
  due_date date not null,
  principal_cents bigint not null check (principal_cents >= 0),
  interest_cents bigint not null check (interest_cents >= 0),
  fees_cents bigint not null default 0 check (fees_cents >= 0),
  penalty_cents bigint not null default 0 check (penalty_cents >= 0),
  total_due_cents bigint not null check (total_due_cents > 0),
  paid_cents bigint not null default 0 check (paid_cents >= 0),
  status schedule_status not null default 'PENDING',
  created_at timestamptz not null default now(),
  unique (loan_id, installment_number)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_cents bigint not null check (amount_cents > 0),
  method text not null check (method in ('MPESA_STK','MPESA_MANUAL','BANK','CASH')),
  status payment_status not null default 'PENDING',
  reference text,
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.kyc_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  old_value jsonb,
  new_value jsonb,
  ip inet,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.savings_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  balance_cents bigint not null default 0 check (balance_cents >= 0),
  created_at timestamptz not null default now(),
  unique (user_id)
);

create index loans_user_status_idx on public.loans(user_id, status);
create index loans_due_status_idx on public.loans(status);
create index schedules_loan_due_idx on public.repayment_schedules(loan_id, due_date, status);
create index payments_loan_idx on public.payments(loan_id);
create index payments_user_idx on public.payments(user_id);
create index audit_actor_created_idx on public.audit_logs(actor_id, created_at desc);
create index notifications_user_unread_idx on public.notifications(user_id, read_at);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$ select exists (
  select 1 from public.profiles
  where id = auth.uid() and role = 'admin'
) $$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    phone = excluded.phone;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.loan_products enable row level security;
alter table public.loans enable row level security;
alter table public.repayment_schedules enable row level security;
alter table public.payments enable row level security;
alter table public.kyc_documents enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.savings_accounts enable row level security;

create policy "profiles read own or admin" on public.profiles
for select using (auth.uid() = id or public.is_admin());
create policy "profiles update own non-sensitive fields" on public.profiles
for update using (auth.uid() = id)
with check (
  auth.uid() = id
  and role = (select role from public.profiles where id = auth.uid())
  and credit_score = (select credit_score from public.profiles where id = auth.uid())
  and kyc_status = (select kyc_status from public.profiles where id = auth.uid())
);

create policy "loan products readable" on public.loan_products for select using (active);

create policy "loans own or admin" on public.loans
for select using (auth.uid() = user_id or public.is_admin());
create policy "loans borrower insert" on public.loans
for insert with check (auth.uid() = user_id);
create policy "loans admin update" on public.loans
for update using (public.is_admin()) with check (public.is_admin());

create policy "schedules own or admin" on public.repayment_schedules
for select using (
  exists (select 1 from public.loans l where l.id = loan_id and (l.user_id = auth.uid() or public.is_admin()))
);

create policy "payments own or admin" on public.payments
for select using (auth.uid() = user_id or public.is_admin());
create policy "payments borrower insert" on public.payments
for insert with check (auth.uid() = user_id);

create policy "kyc own or admin" on public.kyc_documents
for all using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "audit admin read" on public.audit_logs
for select using (public.is_admin());
create policy "notifications own" on public.notifications
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "savings own" on public.savings_accounts
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public)
values ('kyc-docs','kyc-docs',false)
on conflict (id) do update set public = false;

create policy "kyc files own path" on storage.objects
for all using (
  bucket_id = 'kyc-docs'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'kyc-docs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create or replace function public.create_loan_with_schedule(
  p_product_code text,
  p_amount_cents bigint,
  p_tenure_months integer,
  p_employer text,
  p_payroll_number text,
  p_ministry text,
  p_basic_pay_cents bigint,
  p_net_pay_cents bigint,
  p_purpose text,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_product public.loan_products%rowtype;
  v_loan_id uuid;
  v_monthly_rate numeric;
  v_monthly_payment bigint;
  v_principal bigint;
  v_interest bigint;
  v_remaining bigint := p_amount_cents;
  v_installment integer;
  v_due date;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  select * into v_product from public.loan_products
  where code = p_product_code and active = true;
  if not found then raise exception 'invalid loan product'; end if;
  if p_amount_cents <= 0 or p_amount_cents > v_product.max_amount_cents
     or p_tenure_months < v_product.min_tenure_months
     or p_tenure_months > v_product.max_tenure_months
  then raise exception 'loan terms outside product limits'; end if;

  v_monthly_rate := v_product.monthly_interest_bps::numeric / 10000;
  v_monthly_payment := round(
    p_amount_cents * v_monthly_rate * power(1 + v_monthly_rate, p_tenure_months)
    / (power(1 + v_monthly_rate, p_tenure_months) - 1)
  )::bigint;

  if p_product_code = 'CHECKOFF' then
    if p_basic_pay_cents is null or p_net_pay_cents is null
       or p_net_pay_cents - v_monthly_payment < p_basic_pay_cents::numeric / 3
    then raise exception 'civil servant 1/3 affordability rule violated'; end if;
  end if;

  insert into public.loans (
    user_id, product_id, amount_cents, tenure_months, monthly_payment_cents,
    outstanding_cents, status, employer, payroll_number, ministry,
    basic_pay_cents, net_pay_cents, idempotency_key
  ) values (
    v_user_id, v_product.id, p_amount_cents, p_tenure_months, v_monthly_payment,
    p_amount_cents, 'PENDING', p_employer, p_payroll_number, p_ministry,
    p_basic_pay_cents, p_net_pay_cents, p_idempotency_key
  )
  on conflict (idempotency_key) do update set idempotency_key = public.loans.idempotency_key
  returning id into v_loan_id;

  if exists (select 1 from public.repayment_schedules where loan_id = v_loan_id) then
    insert into public.audit_logs(actor_id, action, old_value, new_value)
    values (v_user_id, 'loan_create_idempotent', '{}'::jsonb, jsonb_build_object('loan_id',v_loan_id));
    return v_loan_id;
  end if;

  for v_installment in 1..p_tenure_months loop
    v_due := (current_date + (v_installment || ' months')::interval)::date;
    v_interest := round(v_remaining * v_monthly_rate)::bigint;
    if v_installment = p_tenure_months then
      v_principal := v_remaining;
    else
      v_principal := least(v_remaining, greatest(0, v_monthly_payment - v_interest));
    end if;
    v_remaining := v_remaining - v_principal;

    insert into public.repayment_schedules (
      loan_id, installment_number, due_date, principal_cents, interest_cents,
      fees_cents, penalty_cents, total_due_cents
    ) values (
      v_loan_id, v_installment, v_due, v_principal, v_interest,
      case when v_installment = 1 then round(p_amount_cents * v_product.processing_fee_bps::numeric / 10000)::bigint else 0 end,
      0, v_principal + v_interest +
      case when v_installment = 1 then round(p_amount_cents * v_product.processing_fee_bps::numeric / 10000)::bigint else 0 end
    );
  end loop;

  insert into public.audit_logs(actor_id, action, old_value, new_value)
  values (
    v_user_id,
    'loan_created',
    '{}'::jsonb,
    jsonb_build_object('loan_id',v_loan_id,'amount_cents',p_amount_cents,'status','PENDING')
  );
  return v_loan_id;
end;
$$;

create or replace function public.apply_payment(
  p_loan_id uuid,
  p_amount_cents bigint,
  p_method text,
  p_reference text,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_loan public.loans%rowtype;
  v_payment_id uuid;
  v_remaining bigint := p_amount_cents;
  v_applied bigint;
  v_schedule public.repayment_schedules%rowtype;
  v_fees bigint := 0;
  v_penalty bigint := 0;
  v_interest bigint := 0;
  v_principal bigint := 0;
  v_fee_applied bigint;
  v_penalty_applied bigint;
  v_interest_applied bigint;
  v_principal_applied bigint;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  if p_amount_cents <= 0 then raise exception 'payment amount must be positive'; end if;
  select * into v_loan from public.loans where id = p_loan_id;
  if not found or (v_loan.user_id <> v_user_id and not public.is_admin())
  then raise exception 'loan not found or access denied'; end if;

  select id into v_payment_id from public.payments
  where idempotency_key = p_idempotency_key;
  if v_payment_id is not null then return v_payment_id; end if;

  insert into public.payments (
    loan_id, user_id, amount_cents, method, status, reference, idempotency_key, completed_at
  ) values (
    p_loan_id, v_loan.user_id, p_amount_cents, p_method, 'COMPLETED', p_reference,
    p_idempotency_key, now()
  )
  returning id into v_payment_id;

  for v_schedule in
    select * from public.repayment_schedules
    where loan_id = p_loan_id
    order by installment_number
    for update
  loop
    exit when v_remaining = 0;
    v_fee_applied := least(v_remaining, greatest(0, v_schedule.fees_cents));
    v_fees := v_fees + v_fee_applied;
    v_remaining := v_remaining - v_fee_applied;
    v_penalty_applied := least(v_remaining, greatest(0, v_schedule.penalty_cents));
    v_penalty := v_penalty + v_penalty_applied;
    v_remaining := v_remaining - v_penalty_applied;
    v_interest_applied := least(v_remaining, greatest(0, v_schedule.interest_cents));
    v_interest := v_interest + v_interest_applied;
    v_remaining := v_remaining - v_interest_applied;
    v_principal_applied := least(v_remaining, greatest(0, v_schedule.principal_cents));
    v_principal := v_principal + v_principal_applied;
    v_remaining := v_remaining - v_principal_applied;
    v_applied := v_fee_applied + v_penalty_applied + v_interest_applied + v_principal_applied;

    update public.repayment_schedules
    set paid_cents = paid_cents + v_applied,
    status = case
      when paid_cents + v_applied >= total_due_cents then 'PAID'
      else 'PARTIAL'
    end
    where id = v_schedule.id;
  end loop;

  update public.loans
  set outstanding_cents = greatest(0, outstanding_cents - least(p_amount_cents, v_principal)),
      status = case when outstanding_cents - least(p_amount_cents, v_principal) <= 0 then 'PAID' else status end,
      updated_at = now()
  where id = p_loan_id;

  insert into public.audit_logs(actor_id, action, old_value, new_value)
  values (
    v_user_id,
    'payment_applied',
    jsonb_build_object('outstanding_cents',v_loan.outstanding_cents),
    jsonb_build_object(
      'payment_id',v_payment_id,'fees',v_fees,'penalty',v_penalty,
      'interest',v_interest,'principal',v_principal
    )
  );
  return v_payment_id;
end;
$$;

create or replace function public.admin_decide_loan(
  p_loan_id uuid,
  p_status text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_old public.loans%rowtype;
  v_new_status loan_status;
begin
  if not public.is_admin() then raise exception 'admin role required'; end if;
  select * into v_old from public.loans where id = p_loan_id for update;
  if not found then raise exception 'loan not found'; end if;
  if p_status not in ('APPROVED','REJECTED','ACTIVE') then
    raise exception 'invalid loan status';
  end if;
  v_new_status := p_status::loan_status;

  update public.loans
  set status = v_new_status,
      approved_by = case when v_new_status = 'APPROVED' then v_actor else approved_by end,
      disbursed_at = case when v_new_status = 'ACTIVE' then now() else disbursed_at end,
      updated_at = now()
  where id = p_loan_id;

  insert into public.audit_logs(actor_id, action, old_value, new_value)
  values (
    v_actor,
    'loan_status_changed',
    jsonb_build_object('status',v_old.status,'reason',p_reason),
    jsonb_build_object('status',v_new_status,'reason',p_reason)
  );
  insert into public.notifications(user_id, title, body)
  values (
    v_old.user_id,
    'Loan status updated',
    'Your loan application status changed to ' || v_new_status::text
  );
end;
$$;
insert into public.loan_products (
  code, name, description, max_amount_cents, min_tenure_months, max_tenure_months,
  monthly_interest_bps, processing_fee_bps, insurance_fee_bps, active
) values
  ('CHECKOFF','Civil Servant Checkoff','Salary-deducted lending for verified civil servants',200000000,3,72,120,300,100,true),
  ('SALARY_ADVANCE','Salary Advance','Short-term advance against verified salary',10000000,1,1,200,200,50,true),
  ('SME','Business / SME','Working capital for registered small and medium businesses',500000000,3,72,180,300,100,true),
  ('LOGBOOK','Logbook','Secured vehicle logbook finance',300000000,3,72,150,300,100,true),
  ('AGRI','Agricultural Seasonal','Seasonal financing for agricultural cycles',200000000,3,24,140,300,100,true),
  ('EMERGENCY','Emergency','Small instant emergency credit',5000000,1,12,250,300,100,true)
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  max_amount_cents = excluded.max_amount_cents,
  min_tenure_months = excluded.min_tenure_months,
  max_tenure_months = excluded.max_tenure_months,
  monthly_interest_bps = excluded.monthly_interest_bps,
  processing_fee_bps = excluded.processing_fee_bps,
  insurance_fee_bps = excluded.insurance_fee_bps,
  active = excluded.active;
alter table public.loans
  add column if not exists purpose text not null default '',
  add column if not exists terms_accepted_at timestamptz;

alter table public.profiles
  add column if not exists consent_accepted_at timestamptz;

update public.profiles p
set consent_accepted_at = p.created_at
from auth.users u
where u.id = p.id
  and p.consent_accepted_at is null
  and nullif(u.raw_user_meta_data->>'consent_accepted_at', '') is not null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text := nullif(btrim(new.raw_user_meta_data->>'full_name'), '');
begin
  if new.raw_user_meta_data->>'consent_accepted' is distinct from 'true' then
    raise exception 'registration terms consent is required';
  end if;
  if v_full_name is null then raise exception 'full name is required'; end if;

  insert into public.profiles (id, full_name, phone, consent_accepted_at)
  values (
    new.id,
    v_full_name,
    new.raw_user_meta_data->>'phone',
    now()
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    phone = excluded.phone,
    consent_accepted_at = coalesce(public.profiles.consent_accepted_at, excluded.consent_accepted_at);
  return new;
end;
$$;

create or replace function public.prevent_profile_sensitive_field_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() = old.id and (
    new.role is distinct from old.role
    or new.credit_score is distinct from old.credit_score
    or new.kyc_status is distinct from old.kyc_status
    or new.consent_accepted_at is distinct from old.consent_accepted_at
  ) then
    raise insufficient_privilege using message = 'profile security fields cannot be changed by the account owner';
  end if;
  return new;
end;
$$;

drop trigger if exists prevent_profile_sensitive_field_changes on public.profiles;
create trigger prevent_profile_sensitive_field_changes
before update on public.profiles
for each row execute function public.prevent_profile_sensitive_field_changes();

drop policy if exists "profiles update own non-sensitive fields" on public.profiles;
create policy "profiles update own non-sensitive fields" on public.profiles
for update using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "loans borrower insert" on public.loans;
revoke insert on public.loans from anon, authenticated;

drop policy if exists "payments borrower insert" on public.payments;
revoke insert on public.payments from anon, authenticated;

drop policy if exists "savings own" on public.savings_accounts;
create policy "savings own read" on public.savings_accounts
for select using (auth.uid() = user_id);
revoke insert, update, delete on public.savings_accounts from anon, authenticated;

drop function if exists public.apply_payment(uuid, bigint, text, text, uuid);

drop function if exists public.create_loan_with_schedule(
  text, bigint, integer, text, text, text, bigint, bigint, text, uuid
);

create function public.create_loan_with_schedule(
  p_product_code text,
  p_amount_cents bigint,
  p_tenure_months integer,
  p_employer text,
  p_payroll_number text,
  p_ministry text,
  p_basic_pay_cents bigint,
  p_net_pay_cents bigint,
  p_purpose text,
  p_terms_accepted boolean,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_product public.loan_products%rowtype;
  v_existing public.loans%rowtype;
  v_loan_id uuid;
  v_monthly_rate numeric;
  v_monthly_payment bigint;
  v_principal bigint;
  v_interest bigint;
  v_remaining bigint;
  v_installment integer;
  v_due date;
  v_processing_fee bigint;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  if p_terms_accepted is distinct from true then
    raise exception 'loan terms must be accepted';
  end if;
  if p_purpose is null or length(btrim(p_purpose)) < 8 or length(p_purpose) > 1000 then
    raise exception 'loan purpose must be between 8 and 1000 characters';
  end if;
  if p_idempotency_key is null then raise exception 'idempotency key is required'; end if;

  if not exists (
    select 1 from public.profiles
    where id = v_user_id
      and kyc_status = 'VERIFIED'
      and consent_accepted_at is not null
  ) then
    raise exception 'verified KYC and registration consent are required';
  end if;

  select * into v_product
  from public.loan_products
  where code = p_product_code and active = true;
  if not found then raise exception 'invalid loan product'; end if;

  if p_amount_cents is null or p_tenure_months is null
     or p_amount_cents <= 0 or p_amount_cents > v_product.max_amount_cents
     or p_tenure_months < v_product.min_tenure_months
     or p_tenure_months > v_product.max_tenure_months
  then
    raise exception 'loan terms outside product limits';
  end if;

  v_monthly_rate := v_product.monthly_interest_bps::numeric / 10000;
  if v_monthly_rate = 0 then
    v_monthly_payment := ceil(p_amount_cents::numeric / p_tenure_months)::bigint;
  else
    v_monthly_payment := round(
      p_amount_cents * v_monthly_rate * power(1 + v_monthly_rate, p_tenure_months)
      / (power(1 + v_monthly_rate, p_tenure_months) - 1)
    )::bigint;
  end if;

  if p_product_code = 'CHECKOFF' then
    if nullif(btrim(coalesce(p_employer, '')), '') is null
       or nullif(btrim(coalesce(p_payroll_number, '')), '') is null
       or p_basic_pay_cents is null or p_basic_pay_cents <= 0
       or p_net_pay_cents is null or p_net_pay_cents < 0
       or p_net_pay_cents - v_monthly_payment < p_basic_pay_cents::numeric / 3
    then
      raise exception 'civil servant 1/3 affordability rule violated';
    end if;
  end if;

  select * into v_existing
  from public.loans
  where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.user_id <> v_user_id
       or v_existing.product_id <> v_product.id
       or v_existing.amount_cents <> p_amount_cents
       or v_existing.tenure_months <> p_tenure_months
       or v_existing.employer is distinct from p_employer
       or v_existing.payroll_number is distinct from p_payroll_number
       or v_existing.ministry is distinct from p_ministry
       or v_existing.basic_pay_cents is distinct from p_basic_pay_cents
       or v_existing.net_pay_cents is distinct from p_net_pay_cents
       or v_existing.purpose is distinct from btrim(p_purpose)
    then
      raise exception 'idempotency key was already used for a different loan application';
    end if;
    return v_existing.id;
  end if;

  insert into public.loans (
    user_id, product_id, amount_cents, tenure_months, monthly_payment_cents,
    outstanding_cents, status, employer, payroll_number, ministry,
    basic_pay_cents, net_pay_cents, purpose, terms_accepted_at, idempotency_key
  ) values (
    v_user_id, v_product.id, p_amount_cents, p_tenure_months, v_monthly_payment,
    p_amount_cents, 'PENDING', p_employer, p_payroll_number, p_ministry,
    p_basic_pay_cents, p_net_pay_cents, btrim(p_purpose), now(), p_idempotency_key
  )
  returning id into v_loan_id;

  v_remaining := p_amount_cents;
  v_processing_fee := round(
    p_amount_cents * v_product.processing_fee_bps::numeric / 10000
  )::bigint;

  for v_installment in 1..p_tenure_months loop
    v_due := (current_date + (v_installment || ' months')::interval)::date;
    v_interest := round(v_remaining * v_monthly_rate)::bigint;
    if v_installment = p_tenure_months then
      v_principal := v_remaining;
    else
      v_principal := least(v_remaining, greatest(0, v_monthly_payment - v_interest));
    end if;
    v_remaining := v_remaining - v_principal;

    insert into public.repayment_schedules (
      loan_id, installment_number, due_date, principal_cents, interest_cents,
      fees_cents, penalty_cents, total_due_cents
    ) values (
      v_loan_id, v_installment, v_due, v_principal, v_interest,
      case when v_installment = 1 then v_processing_fee else 0 end,
      0, v_principal + v_interest +
      case when v_installment = 1 then v_processing_fee else 0 end
    );
  end loop;

  insert into public.audit_logs(actor_id, action, old_value, new_value)
  values (
    v_user_id,
    'loan_created',
    '{}'::jsonb,
    jsonb_build_object(
      'loan_id', v_loan_id,
      'amount_cents', p_amount_cents,
      'status', 'PENDING',
      'terms_accepted_at', now()
    )
  );
  return v_loan_id;
end;
$$;

revoke all on function public.create_loan_with_schedule(
  text, bigint, integer, text, text, text, bigint, bigint, text, boolean, uuid
) from public, anon, authenticated;
grant execute on function public.create_loan_with_schedule(
  text, bigint, integer, text, text, text, bigint, bigint, text, boolean, uuid
) to authenticated;

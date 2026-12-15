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

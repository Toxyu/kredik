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

revoke all on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  )
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and role in ('admin', 'loan_officer')
  )
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_staff() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff() to authenticated;

create or replace function public.prevent_profile_sensitive_field_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select auth.uid()) = old.id and (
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

revoke all on function public.prevent_profile_sensitive_field_changes() from public, anon, authenticated;

drop trigger if exists prevent_profile_sensitive_field_changes on public.profiles;
create trigger prevent_profile_sensitive_field_changes
before update on public.profiles
for each row execute function public.prevent_profile_sensitive_field_changes();

drop policy if exists "profiles update own non-sensitive fields" on public.profiles;
create policy "profiles update own non-sensitive fields" on public.profiles
for update using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or staff" on public.profiles
for select using ((select auth.uid()) = id or public.is_staff());

drop policy if exists "loans own or admin" on public.loans;
create policy "loans own or staff" on public.loans
for select using (
  (select auth.uid()) = user_id
  or public.is_staff()
);

drop policy if exists "loans admin update" on public.loans;

drop policy if exists "schedules own or admin" on public.repayment_schedules;
create policy "schedules own or staff" on public.repayment_schedules
for select using (
  exists (
    select 1
    from public.loans l
    where l.id = repayment_schedules.loan_id
      and (
        l.user_id = (select auth.uid())
        or public.is_staff()
      )
  )
);

drop policy if exists "payments own or admin" on public.payments;
create policy "payments own or staff" on public.payments
for select using (
  (select auth.uid()) = user_id
  or public.is_staff()
);

drop policy if exists "audit admin read" on public.audit_logs;
create policy "audit staff read" on public.audit_logs
for select using (public.is_staff());

drop policy if exists "notifications own" on public.notifications;
create policy "notifications own" on public.notifications
for all using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

revoke update, delete, truncate on public.loans from anon, authenticated;
revoke insert, update, delete, truncate on public.payments from anon, authenticated;
revoke insert, update, delete, truncate on public.repayment_schedules from anon, authenticated;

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

drop function if exists public.admin_decide_loan(uuid, text, text);

create function public.admin_decide_loan(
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
  v_actor uuid := (select auth.uid());
  v_old public.loans%rowtype;
begin
  if v_actor is null then raise exception 'authentication required'; end if;
  if not public.is_staff() then raise exception 'loan staff role required'; end if;
  if p_status not in ('APPROVED', 'REJECTED') then
    raise exception 'approval decisions must be APPROVED or REJECTED';
  end if;

  select * into v_old
  from public.loans
  where id = p_loan_id
  for update;
  if not found then raise exception 'loan not found'; end if;
  if v_old.status <> 'PENDING' then
    raise exception 'only pending applications can be decided';
  end if;

  update public.loans
  set status = p_status::loan_status,
      approved_by = v_actor,
      disbursed_at = null,
      updated_at = now()
  where id = p_loan_id;

  insert into public.audit_logs(actor_id, action, old_value, new_value)
  values (
    v_actor,
    'loan_decision',
    jsonb_build_object('status', v_old.status, 'reason', p_reason),
    jsonb_build_object('status', p_status, 'reason', p_reason)
  );

  insert into public.notifications(user_id, title, body)
  values (
    v_old.user_id,
    'Loan decision',
    'Your loan application was ' || lower(p_status)
  );
end;
$$;

revoke all on function public.admin_decide_loan(uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_decide_loan(uuid, text, text) to authenticated;

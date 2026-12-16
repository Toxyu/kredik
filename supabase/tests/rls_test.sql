begin;

insert into auth.users (id, raw_user_meta_data)
values
  ('10000000-0000-4000-8000-000000000001', '{"full_name":"User A","consent_accepted":true}'::jsonb),
  ('20000000-0000-4000-8000-000000000002', '{"full_name":"User B","consent_accepted":true}'::jsonb);

insert into public.loan_products (
  code, name, max_amount_cents, min_tenure_months, max_tenure_months,
  monthly_interest_bps, processing_fee_bps, insurance_fee_bps
) values (
  'TEST_RLS', 'RLS Test', 1000000, 1, 12, 100, 300, 100
);

insert into public.loans (
  user_id, product_id, amount_cents, tenure_months, monthly_payment_cents,
  outstanding_cents, idempotency_key
) select
  '20000000-0000-4000-8000-000000000002',
  id,
  100000,
  12,
  10000,
  100000,
  '30000000-0000-4000-8000-000000000003'
from public.loan_products where code = 'TEST_RLS';

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

do $$
declare
  visible_count integer;
begin
  select count(*) into visible_count
  from public.loans
  where user_id = '20000000-0000-4000-8000-000000000002';
  if visible_count <> 0 then
    raise exception 'RLS denial failed: User A read User B loan';
  end if;
end;
$$;

do $$
begin
  begin
    update public.profiles
    set role = 'admin'
    where id = '10000000-0000-4000-8000-000000000001';
    raise exception 'RLS test failed: borrower changed their profile role';
  exception when insufficient_privilege then
    null;
  end;

  begin
    perform public.create_loan_with_schedule(
      'TEST_RLS', 100000, 12, null, null, null, null, null,
      'Education costs', true, '40000000-0000-4000-8000-000000000004'
    );
    raise exception 'RLS test failed: loan application accepted without verified KYC';
  exception when others then
    if sqlerrm <> 'verified KYC and registration consent are required' then raise; end if;
  end;
end;
$$;

reset role;
update public.profiles
set kyc_status = 'VERIFIED'
where id = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

do $$
begin
  begin
    perform public.create_loan_with_schedule(
      'TEST_RLS', 100000, 12, null, null, null, null, null,
      'Education costs', false, '40000000-0000-4000-8000-000000000004'
    );
    raise exception 'RLS test failed: loan application accepted without terms consent';
  exception when others then
    if sqlerrm <> 'loan terms must be accepted' then raise; end if;
  end;

  perform public.create_loan_with_schedule(
    'TEST_RLS', 100000, 12, null, null, null, null, null,
    'Education costs', true, '40000000-0000-4000-8000-000000000004'
  );

  if not exists (
    select 1 from public.loans
    where idempotency_key = '40000000-0000-4000-8000-000000000004'
      and status = 'PENDING'
      and purpose = 'Education costs'
      and terms_accepted_at is not null
  ) then
    raise exception 'RLS test failed: loan consent or application data was not recorded';
  end if;

  begin
    insert into public.loans (
      user_id, product_id, amount_cents, tenure_months, monthly_payment_cents,
      outstanding_cents, idempotency_key
    ) select
      '10000000-0000-4000-8000-000000000001', id, 100000, 12, 10000, 100000,
      '50000000-0000-4000-8000-000000000005'
    from public.loan_products where code = 'TEST_RLS';
    raise exception 'RLS test failed: borrower inserted a loan outside the guarded RPC';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.payments (
      loan_id, user_id, amount_cents, method, status, idempotency_key, completed_at
    ) select
      l.id, l.user_id, 100000, 'MPESA_STK', 'COMPLETED',
      '60000000-0000-4000-8000-000000000006', now()
    from public.loans l
    where l.idempotency_key = '40000000-0000-4000-8000-000000000004';
    raise exception 'RLS test failed: borrower inserted a completed payment directly';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

do $$
begin
  if to_regprocedure('public.apply_payment(uuid,bigint,text,text,uuid)') is not null then
    raise exception 'RLS test failed: unsafe apply_payment RPC is still installed';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

do $$
begin
  begin
    perform public.admin_decide_loan(
      (select id from public.loans limit 1),
      'ACTIVE',
      'attempted disbursement through approval'
    );
    raise exception 'RLS test failed: approval RPC accepted disbursement status';
  exception when insufficient_privilege then
    null;
  when others then
    if sqlerrm <> 'loan staff role required'
       and sqlerrm <> 'approval decisions must be APPROVED or REJECTED' then
      raise;
    end if;
  end;
end;
$$;

rollback;

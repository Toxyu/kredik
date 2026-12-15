begin;

insert into auth.users (id, raw_user_meta_data)
values
  ('10000000-0000-4000-8000-000000000001', '{"full_name":"User A"}'::jsonb),
  ('20000000-0000-4000-8000-000000000002', '{"full_name":"User B"}'::jsonb);

insert into public.profiles (id, full_name)
values
  ('10000000-0000-4000-8000-000000000001', 'User A'),
  ('20000000-0000-4000-8000-000000000002', 'User B');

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

rollback;

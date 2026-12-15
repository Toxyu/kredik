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

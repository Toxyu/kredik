-- Product floor and transparent, separately disclosed upfront charges.
ALTER TABLE "LoanProduct"
  ADD COLUMN "insuranceFeeRate" DECIMAL(6,5) NOT NULL DEFAULT 0.01000,
  ADD COLUMN "exciseDutyRate" DECIMAL(6,5) NOT NULL DEFAULT 0.20000;

ALTER TABLE "Loan"
  ADD COLUMN "insuranceFee" DECIMAL(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN "exciseDuty" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- Publish the six configured product families from the existing active catalogue.
-- Legacy monthly basis-point rates are converted to nominal annual rates for the
-- shared reducing-balance calculator. Every product has a KES 1,000 minimum.
INSERT INTO "LoanProduct"
  ("id", "code", "name", "description", "minAmount", "maxAmount",
   "annualRate", "processingFeeRate", "insuranceFeeRate", "exciseDutyRate",
   "minMonths", "maxMonths", "active", "createdAt", "updatedAt")
VALUES
  (gen_random_uuid()::text, 'CIVIL_SERVANT', 'Civil Servant Checkoff',
   'Salary-deducted lending for verified civil servants',
   1000, 2000000, 0.14400, 0.03000, 0.01000, 0.20000, 3, 72, false, now(), now()),
  (gen_random_uuid()::text, 'SALARY_ADVANCE', 'Salary Advance',
   'Short-term advance against verified salary',
   1000, 100000, 0.24000, 0.02000, 0.00500, 0.20000, 1, 1, false, now(), now()),
  (gen_random_uuid()::text, 'SME', 'Business / SME',
   'Working capital for registered small and medium businesses',
   1000, 5000000, 0.21600, 0.03000, 0.01000, 0.20000, 3, 72, false, now(), now()),
  (gen_random_uuid()::text, 'ASSET_FINANCE', 'Asset Finance (Logbook)',
   'Secured vehicle logbook finance',
   1000, 3000000, 0.18000, 0.03000, 0.01000, 0.20000, 3, 72, false, now(), now()),
  (gen_random_uuid()::text, 'AGRI', 'Agricultural Seasonal',
   'Seasonal financing for agricultural cycles',
   1000, 2000000, 0.16800, 0.03000, 0.01000, 0.20000, 3, 24, false, now(), now()),
  (gen_random_uuid()::text, 'EMERGENCY', 'Emergency',
   'Small instant emergency credit',
   1000, 50000, 0.30000, 0.03000, 0.01000, 0.20000, 1, 12, false, now(), now())
ON CONFLICT ("code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "minAmount" = EXCLUDED."minAmount",
  "maxAmount" = EXCLUDED."maxAmount",
  "annualRate" = EXCLUDED."annualRate",
  "processingFeeRate" = EXCLUDED."processingFeeRate",
  "insuranceFeeRate" = EXCLUDED."insuranceFeeRate",
  "exciseDutyRate" = EXCLUDED."exciseDutyRate",
  "minMonths" = EXCLUDED."minMonths",
  "maxMonths" = EXCLUDED."maxMonths",
  "active" = EXCLUDED."active",
  "updatedAt" = now();

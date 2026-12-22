ALTER TABLE "Loan"
  ADD COLUMN "nextOfKinNameEnc" TEXT,
  ADD COLUMN "nextOfKinPhoneEnc" TEXT,
  ADD COLUMN "witness1NameEnc" TEXT,
  ADD COLUMN "witness1PhoneEnc" TEXT,
  ADD COLUMN "witness2NameEnc" TEXT,
  ADD COLUMN "witness2PhoneEnc" TEXT,
  ADD COLUMN "contactsConsentAt" TIMESTAMP(3);

-- The API runtime role may write encrypted contacts but cannot read them.
GRANT INSERT (
  "nextOfKinNameEnc",
  "nextOfKinPhoneEnc",
  "witness1NameEnc",
  "witness1PhoneEnc",
  "witness2NameEnc",
  "witness2PhoneEnc"
) ON TABLE "Loan" TO kredik_api_runtime;

-- Consent time is returned in the API's public loan projection.
GRANT INSERT ("contactsConsentAt"), SELECT ("contactsConsentAt")
  ON TABLE "Loan" TO kredik_api_runtime;

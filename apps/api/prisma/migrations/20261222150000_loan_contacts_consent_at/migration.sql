ALTER TABLE "Loan" ADD COLUMN "contactsConsentAt" TIMESTAMP(3);

-- Consent time is returned in the API's public loan projection.
GRANT INSERT ("contactsConsentAt"), SELECT ("contactsConsentAt")
  ON TABLE "Loan" TO kredik_api_runtime;

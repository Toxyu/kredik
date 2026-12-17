-- The profiles table is keyed by auth.users.id in profiles.id (there is no user_id column).
-- RLS policies remain responsible for row ownership; these grants only enable the
-- permitted operations to reach those policies.
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, first_name, last_name, mobile_number, avatar_url)
  ON TABLE public.profiles TO authenticated;

-- The plural loans table uses user_id = auth.uid() in its existing SELECT policy.
GRANT SELECT ON TABLE public.loans TO authenticated;
GRANT SELECT ON TABLE public.repayment_schedules TO authenticated;

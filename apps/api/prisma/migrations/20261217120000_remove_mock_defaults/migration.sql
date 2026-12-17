-- Remove unverified/default credit scores and the mock payment provider.
-- New borrowers must remain unscored until a validated assessment is performed.

begin;

alter table public."User" alter column "creditScore" drop default;
alter table public."User" alter column "creditScore" drop not null;
update public."User" set "creditScore" = null where "creditScore" = 500;

alter table public."Loan" alter column "creditScore" drop not null;

alter table public.profiles alter column credit_score drop default;
alter table public.profiles alter column credit_score drop not null;
update public.profiles set credit_score = null where credit_score = 600;

alter table public."Transaction" alter column provider drop default;

do $migration$
declare
  function_definition text;
  original_definition text;
begin
  select pg_get_functiondef('public.handle_new_user()'::regprocedure)
    into function_definition;
  if function_definition is null then
    raise exception 'public.handle_new_user() was not found';
  end if;
  original_definition := function_definition;
  function_definition := replace(
    function_definition,
    'v_phone, ''borrower'', 600, ''PENDING''',
    'v_phone, ''borrower'', NULL, ''PENDING'''
  );
  if function_definition = original_definition then
    raise exception 'Expected default score expression was not found; refusing to alter the signup trigger';
  end if;
  execute function_definition;
end
$migration$;

commit;

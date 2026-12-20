-- handle_new_user() is only meant to run as the on_auth_user_created trigger.
-- Functions in the public schema are executable by everyone by default, which
-- also exposes it as /rest/v1/rpc/handle_new_user. Revoke that; the trigger
-- keeps working because Postgres checks EXECUTE when the trigger is created,
-- not each time it fires.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

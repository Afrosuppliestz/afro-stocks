-- Lets a signed-in user update their own notification_email without
-- exposing a general "update your own profile row" policy — which would
-- otherwise also let them edit their own role, username, or active status.
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

create or replace function update_own_notification_email(new_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update profiles set notification_email = new_email where id = auth.uid();
end;
$$;

grant execute on function update_own_notification_email(text) to authenticated;

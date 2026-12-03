alter table public.profiles
  add column if not exists is_admin boolean not null default false;

update public.profiles
set is_admin = true
from auth.users
where public.profiles.user_id = auth.users.id
  and lower(auth.users.email) = 'coombesrhys93@gmail.com';

drop view public.leaderboard;

create view public.leaderboard
with (security_barrier = true)
as
select user_id, username, avatar_url, xp
from public.profiles
where xp > 0;

revoke all on public.leaderboard from public, anon, authenticated;
grant select on public.leaderboard to anon, authenticated;

alter table public.profiles
  add column xp integer not null default 0,
  add constraint profiles_xp_nonnegative check (xp >= 0);

revoke all on public.profiles from anon;
grant select on public.profiles to authenticated;
revoke insert, update on public.profiles from authenticated;
grant insert (user_id, username, avatar_url, updated_at)
  on public.profiles to authenticated;
grant update (user_id, username, avatar_url, updated_at)
  on public.profiles to authenticated;

create view public.leaderboard
with (security_barrier = true)
as
select username, avatar_url, xp
from public.profiles
where xp > 0;

revoke all on public.leaderboard from public, anon, authenticated;
grant select on public.leaderboard to anon, authenticated;

create table public.episode_xp_awards (
  user_id uuid not null references auth.users (id) on delete cascade,
  media_id text not null,
  season_number integer not null,
  episode_number integer not null,
  xp_awarded integer not null default 100,
  created_at timestamptz not null default now(),
  primary key (user_id, media_id, season_number, episode_number),
  constraint episode_xp_awards_media_id_format
    check (media_id ~ '^[0-9]{1,20}$'),
  constraint episode_xp_awards_season_positive check (season_number > 0),
  constraint episode_xp_awards_episode_positive check (episode_number > 0),
  constraint episode_xp_awards_amount check (xp_awarded = 100)
);

alter table public.episode_xp_awards enable row level security;

create policy "Users can read their own episode XP awards"
  on public.episode_xp_awards for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.episode_xp_awards from anon, authenticated;
grant select on public.episode_xp_awards to authenticated;

create function public.claim_episode_xp(
  p_media_id text,
  p_season_number integer,
  p_episode_number integer
)
returns table (awarded boolean, total_xp integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  claimant_id uuid := auth.uid();
  inserted_user_id uuid;
begin
  if claimant_id is null then
    raise exception 'Sign in to claim episode XP.';
  end if;

  if p_media_id is null or p_media_id !~ '^[0-9]{1,20}$' then
    raise exception 'The anime identifier is invalid.';
  end if;

  if p_season_number is null or p_season_number < 1
     or p_episode_number is null or p_episode_number < 1 then
    raise exception 'The season or episode number is invalid.';
  end if;

  insert into public.profiles (user_id, username)
  values (
    claimant_id,
    'user_' || substr(replace(claimant_id::text, '-', ''), 1, 18)
  )
  on conflict (user_id) do nothing;

  insert into public.episode_xp_awards (
    user_id,
    media_id,
    season_number,
    episode_number
  )
  values (
    claimant_id,
    p_media_id,
    p_season_number,
    p_episode_number
  )
  on conflict (user_id, media_id, season_number, episode_number) do nothing
  returning user_id into inserted_user_id;

  if inserted_user_id is not null then
    update public.profiles
    set xp = xp + 100,
        updated_at = now()
    where user_id = claimant_id;
  end if;

  return query
  select inserted_user_id is not null, profiles.xp
  from public.profiles
  where profiles.user_id = claimant_id;
end;
$$;

revoke all on function public.claim_episode_xp(text, integer, integer)
  from public, anon;
grant execute on function public.claim_episode_xp(text, integer, integer)
  to authenticated;

create table public.anime_comments (
  id bigint generated always as identity primary key,
  anime_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_username text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint anime_comments_anime_id_format
    check (anime_id ~ '^(anilist:[0-9]{1,20}|tmdb:(tv|movie):[0-9]{1,20})$'),
  constraint anime_comments_body_length
    check (char_length(body) between 1 and 1000),
  constraint anime_comments_body_trimmed
    check (body = btrim(body))
);

create index anime_comments_anime_created_idx
  on public.anime_comments (anime_id, created_at desc, id desc);

alter table public.anime_comments enable row level security;

create policy "Anyone can read anime comments"
  on public.anime_comments for select
  using (true);

create policy "Users can delete their own anime comments"
  on public.anime_comments for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.anime_comments from public, anon, authenticated;
grant select (id, anime_id, author_username, body, created_at)
  on public.anime_comments to anon, authenticated;
grant delete on public.anime_comments to authenticated;

create function public.post_anime_comment(
  p_anime_id text,
  p_body text
)
returns table (
  id bigint,
  anime_id text,
  author_username text,
  body text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  commenter_id uuid := auth.uid();
  commenter_name text;
  comment_body text := btrim(coalesce(p_body, ''));
begin
  if commenter_id is null then
    raise exception 'Sign in to post a comment.';
  end if;

  if p_anime_id is null
     or p_anime_id !~ '^(anilist:[0-9]{1,20}|tmdb:(tv|movie):[0-9]{1,20})$' then
    raise exception 'The anime identifier is invalid.';
  end if;

  if char_length(comment_body) < 1 or char_length(comment_body) > 1000 then
    raise exception 'Comments must be between 1 and 1000 characters.';
  end if;

  insert into public.profiles (user_id, username)
  values (
    commenter_id,
    'user_' || substr(replace(commenter_id::text, '-', ''), 1, 18)
  )
  on conflict (user_id) do nothing;

  select profiles.username
  into commenter_name
  from public.profiles
  where profiles.user_id = commenter_id;

  if commenter_name is null then
    raise exception 'Could not load your profile name.';
  end if;

  return query
  insert into public.anime_comments (
    anime_id,
    user_id,
    author_username,
    body
  )
  values (
    p_anime_id,
    commenter_id,
    commenter_name,
    comment_body
  )
  returning
    anime_comments.id,
    anime_comments.anime_id,
    anime_comments.author_username,
    anime_comments.body,
    anime_comments.created_at;
end;
$$;

revoke all on function public.post_anime_comment(text, text)
  from public, anon;
grant execute on function public.post_anime_comment(text, text)
  to authenticated;

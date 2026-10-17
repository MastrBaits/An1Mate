create table public.watch_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  media_id text not null,
  progress jsonb not null default '{"last":null,"watched":{}}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, media_id),
  constraint watch_progress_is_object check (jsonb_typeof(progress) = 'object')
);

alter table public.watch_progress enable row level security;

create policy "Users can read their own watch progress"
  on public.watch_progress for select
  using ((select auth.uid()) = user_id);

create policy "Users can create their own watch progress"
  on public.watch_progress for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own watch progress"
  on public.watch_progress for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.watch_progress from anon;
grant select, insert, update on public.watch_progress to authenticated;

create table public.user_lists (
  user_id uuid primary key references auth.users (id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_lists_items_are_array check (jsonb_typeof(items) = 'array')
);

alter table public.user_lists enable row level security;

create policy "Users can read their own list"
  on public.user_lists for select
  using ((select auth.uid()) = user_id);

create policy "Users can create their own list"
  on public.user_lists for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own list"
  on public.user_lists for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.user_lists from anon;
grant select, insert, update on public.user_lists to authenticated;

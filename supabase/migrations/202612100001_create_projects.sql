create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;
revoke all on public.projects from public, anon, authenticated;
grant select on public.projects to authenticated;
grant insert (title) on public.projects to authenticated;

create policy "Read own projects"
  on public.projects for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Create own projects"
  on public.projects for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create index projects_owner_created_idx on public.projects (owner_id, created_at desc);

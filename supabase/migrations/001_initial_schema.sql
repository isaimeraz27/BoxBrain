-- BoxBrain initial schema (see docs/API-CONTRACT.md)
-- Run in Supabase SQL Editor or via: supabase db push

-- Projects: enclosure/env/requirements + optional component_links before extract
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  name text not null,
  payload jsonb not null,
  component_links jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_id_idx on public.projects (user_id);
create index if not exists projects_updated_at_idx on public.projects (updated_at desc);

-- Cached deterministic analyze results
create table if not exists public.analysis_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists analysis_snapshots_project_id_idx
  on public.analysis_snapshots (project_id, created_at desc);

-- AI design-review reports (Person 3)
create table if not exists public.ai_reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  analysis_snapshot_id uuid references public.analysis_snapshots(id) on delete set null,
  report jsonb not null,
  markdown_export text,
  source text not null check (source in ('anthropic', 'fallback')),
  created_at timestamptz not null default now()
);

create index if not exists ai_reports_project_id_idx
  on public.ai_reports (project_id, created_at desc);

-- Keep updated_at fresh on project edits
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- RLS: enabled for production; service role key bypasses RLS for server routes.
alter table public.projects enable row level security;
alter table public.analysis_snapshots enable row level security;
alter table public.ai_reports enable row level security;

-- Hackathon: permissive policies for authenticated users on their own rows.
-- Replace with stricter policies before public launch.
create policy "projects_select_own"
  on public.projects for select
  using (auth.uid() is null or user_id = auth.uid());

create policy "projects_insert_own"
  on public.projects for insert
  with check (auth.uid() is null or user_id = auth.uid());

create policy "projects_update_own"
  on public.projects for update
  using (auth.uid() is null or user_id = auth.uid());

create policy "analysis_snapshots_select_via_project"
  on public.analysis_snapshots for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and (auth.uid() is null or p.user_id = auth.uid())
    )
  );

create policy "analysis_snapshots_insert_via_project"
  on public.analysis_snapshots for insert
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and (auth.uid() is null or p.user_id = auth.uid())
    )
  );

create policy "ai_reports_select_via_project"
  on public.ai_reports for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and (auth.uid() is null or p.user_id = auth.uid())
    )
  );

create policy "ai_reports_insert_via_project"
  on public.ai_reports for insert
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_id
        and (auth.uid() is null or p.user_id = auth.uid())
    )
  );

-- ATER — planeamento financeiro informativo por projecto (sem pagamentos).
-- Executar depois de ater-platform.sql, customer-management.sql e work-teams-tasks.sql.
-- Regista estimativas e custos comunicados; não recebe nem movimenta dinheiro.
create table if not exists public.project_cost_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  category text not null default 'other' check (category in ('material','labor','transport','equipment','other')),
  description text not null check (char_length(trim(description)) between 2 and 180),
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit text not null default 'unidade' check (char_length(unit) <= 30),
  estimated_unit_cost numeric(14,2) not null default 0 check (estimated_unit_cost >= 0),
  actual_total numeric(14,2) check (actual_total is null or actual_total >= 0),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_cost_items_project_idx on public.project_cost_items(project_id, created_at desc);
alter table public.project_cost_items enable row level security;
drop policy if exists "ATER read project costs" on public.project_cost_items;
create policy "ATER read project costs" on public.project_cost_items for select to authenticated using (public.has_ater_permission('projects.read'));
drop policy if exists "ATER create project costs" on public.project_cost_items;
create policy "ATER create project costs" on public.project_cost_items for insert to authenticated with check (public.has_ater_permission('projects.update') and (created_by is null or created_by=auth.uid()));
drop policy if exists "ATER update project costs" on public.project_cost_items;
create policy "ATER update project costs" on public.project_cost_items for update to authenticated using (public.has_ater_permission('projects.update')) with check (public.has_ater_permission('projects.update'));
drop policy if exists "ATER delete project costs" on public.project_cost_items;
create policy "ATER delete project costs" on public.project_cost_items for delete to authenticated using (public.has_ater_permission('projects.update'));
grant select,insert,update,delete on public.project_cost_items to authenticated;

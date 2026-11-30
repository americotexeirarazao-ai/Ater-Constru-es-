-- ATER — activação da gestão de equipas de obra e tarefas.
-- Executar depois de ater-platform.sql e customer-management.sql.
-- Não altera pagamentos nem cria obrigações contratuais entre ATER e profissionais.

create or replace function public.has_ater_permission(required_permission text)
returns boolean
language sql stable security definer
set search_path = public, auth
as $$
  select
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'ater_admin', false)
    or exists (
      select 1 from public.ater_admin_members m
      where m.user_id = auth.uid() and m.active = true
        and (
          m.role = 'admin'
          or (m.role = 'operator' and required_permission in (
            'dashboard','professionals.read','professionals.update',
            'inquiries.read','inquiries.update','projects.read','projects.update',
            'customers.read','customers.write','teams.read','teams.write',
            'complaints.read','complaints.update','complaints.create','activity.read',
            'tasks.read','tasks.update','tasks.create',
            'reviews.read','complaints.read','complaints.update','complaints.create','activity.read','reports.read'
          ))
          or (m.role = 'moderator' and required_permission in (
            'dashboard','professionals.read','professionals.update',
            'inquiries.read','inquiries.update','reviews.read','reviews.update',
            'complaints.read','complaints.update'
          ))
        )
    );
$$;

drop policy if exists "ATER insert teams" on public.teams;
create policy "ATER insert teams" on public.teams
for insert to authenticated with check (public.has_ater_permission('teams.write'));
drop policy if exists "ATER delete teams" on public.teams;
create policy "ATER delete teams" on public.teams
for delete to authenticated using (public.has_ater_permission('teams.write'));

drop policy if exists "ATER insert team members" on public.team_members;
create policy "ATER insert team members" on public.team_members
for insert to authenticated with check (public.has_ater_permission('teams.write'));
drop policy if exists "ATER delete team members" on public.team_members;
create policy "ATER delete team members" on public.team_members
for delete to authenticated using (public.has_ater_permission('teams.write'));

drop policy if exists "ATER insert project tasks" on public.project_tasks;
create policy "ATER insert project tasks" on public.project_tasks
for insert to authenticated with check (public.has_ater_permission('tasks.create'));
drop policy if exists "ATER delete project tasks" on public.project_tasks;
create policy "ATER delete project tasks" on public.project_tasks
for delete to authenticated using (public.has_ater_permission('tasks.update'));

grant select,insert,update,delete on public.teams,public.team_members,public.project_tasks to authenticated;
revoke all on function public.has_ater_permission(text) from public, anon;
grant execute on function public.has_ater_permission(text) to authenticated;

-- ATER — gestão de ocorrências e trilho de auditoria.
-- Executar depois de work-teams-tasks.sql.
-- A auditoria guarda apenas metadados operacionais, sem descrições ou contactos.

drop policy if exists "ATER insert complaints" on public.complaints;
create policy "ATER insert complaints" on public.complaints
for insert to authenticated with check (public.has_ater_permission('complaints.create'));

drop policy if exists "ATER read activity" on public.ater_admin_activity;
create policy "ATER read activity" on public.ater_admin_activity
for select to authenticated using (public.has_ater_permission('activity.read'));

drop policy if exists "ATER write activity" on public.ater_admin_activity;
create policy "ATER write activity" on public.ater_admin_activity
for insert to authenticated with check (public.has_ater_permission('activity.write'));

create or replace function public.log_ater_operational_activity()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_action text;
  v_id text;
  v_details jsonb := '{}'::jsonb;
begin
  if tg_op = 'INSERT' then
    v_action := 'INSERT';
    v_id := new.id::text;
    if tg_table_name = 'complaints' then
      v_details := jsonb_build_object('status',new.status,'priority',new.priority);
    elsif tg_table_name = 'project_tasks' then
      v_details := jsonb_build_object('status',new.status,'priority',new.priority);
    elsif tg_table_name = 'teams' then
      v_details := jsonb_build_object('status',new.status);
    end if;
  elsif tg_op = 'UPDATE' then
    v_action := 'UPDATE';
    v_id := new.id::text;
    if tg_table_name = 'complaints' then
      if old.status is distinct from new.status then v_details := v_details || jsonb_build_object('status',new.status); end if;
      if old.priority is distinct from new.priority then v_details := v_details || jsonb_build_object('priority',new.priority); end if;
    elsif tg_table_name = 'project_tasks' then
      if old.status is distinct from new.status then v_details := v_details || jsonb_build_object('status',new.status); end if;
      if old.priority is distinct from new.priority then v_details := v_details || jsonb_build_object('priority',new.priority); end if;
    elsif tg_table_name = 'teams' then
      if old.status is distinct from new.status then v_details := v_details || jsonb_build_object('status',new.status); end if;
    end if;
    if v_details = '{}'::jsonb then return new; end if;
  else
    v_action := 'DELETE';
    v_id := old.id::text;
  end if;
  insert into public.ater_admin_activity(actor_id,action,entity_type,entity_id,details)
  values(auth.uid(),v_action,tg_table_name,v_id,v_details);
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists ater_audit_complaints on public.complaints;
create trigger ater_audit_complaints after insert or update or delete on public.complaints
for each row execute function public.log_ater_operational_activity();

drop trigger if exists ater_audit_project_tasks on public.project_tasks;
create trigger ater_audit_project_tasks after insert or update or delete on public.project_tasks
for each row execute function public.log_ater_operational_activity();

drop trigger if exists ater_audit_teams on public.teams;
create trigger ater_audit_teams after insert or update or delete on public.teams
for each row execute function public.log_ater_operational_activity();

grant select,insert,update on public.complaints to authenticated;
grant select on public.ater_admin_activity to authenticated;
revoke all on function public.log_ater_operational_activity() from public, anon, authenticated;


-- ATER — planeamento financeiro informativo por projecto (sem pagamentos).
-- Executar depois de ater-platform.sql e das migrações operacionais.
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
create index if not exists project_cost_items_project_idx on public.project_cost_items(project_id,created_at desc);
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

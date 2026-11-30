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
            'tasks.read','tasks.update','tasks.create',
            'reviews.read','complaints.read','complaints.update','reports.read'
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

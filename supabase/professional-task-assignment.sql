-- ATER — atribuição individual de etapas a profissionais.
-- Executar uma vez no Supabase SQL Editor, depois de ater-platform.sql e work-teams-tasks.sql.
-- Mantém a atribuição de equipa existente e acrescenta uma atribuição individual opcional.
alter table public.project_tasks
  add column if not exists assigned_professional_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'project_tasks_assigned_professional_id_fkey'
      and conrelid = 'public.project_tasks'::regclass
  ) then
    alter table public.project_tasks
      add constraint project_tasks_assigned_professional_id_fkey
      foreign key (assigned_professional_id)
      references public.professionals(id)
      on delete set null;
  end if;
end $$;

create index if not exists idx_project_tasks_assigned_professional
  on public.project_tasks(assigned_professional_id, created_at desc);

comment on column public.project_tasks.assigned_professional_id is
  'Profissional individualmente responsável pela etapa; distinto da atribuição colectiva à equipa.';

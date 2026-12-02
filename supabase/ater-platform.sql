-- ATER Construção e Serviços — arquitectura operacional e equipa administrativa
-- Migração aditiva. Executar UMA vez no Supabase SQL Editor.
-- Não movimenta dinheiro nem altera os pagamentos entre cliente e profissional.

create table if not exists public.ater_admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null check (role in ('admin','operator','moderator')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.has_ater_permission(required_permission text)
returns boolean
language sql stable security definer
set search_path = public, auth
as $$
  select
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'ater_admin', false)
    or exists (
      select 1 from public.ater_admin_members m
      where m.user_id = auth.uid()
        and m.active = true
        and (
          m.role = 'admin'
          or (m.role = 'operator' and required_permission in ('dashboard','professionals.read','professionals.update','inquiries.read','inquiries.update','projects.read','projects.update','customers.read','teams.read','tasks.read','tasks.update','reviews.read','complaints.read','complaints.update','reports.read'))
          or (m.role = 'moderator' and required_permission in ('dashboard','professionals.read','professionals.update','inquiries.read','inquiries.update','reviews.read','reviews.update','complaints.read','complaints.update'))
        )
    );
$$;

-- Mantém is_ater_admin() restrita à conta proprietária original.
-- As permissões de equipa são aplicadas por políticas específicas abaixo.

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  phone text not null check (char_length(trim(phone)) between 7 and 40),
  email text,
  location text not null default '',
  notes text not null default '',
  source text not null default 'manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  specialty text not null default '',
  zone text not null default '',
  description text not null default '',
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  professional_id uuid not null references public.professionals(id) on delete cascade,
  member_role text not null default 'Membro',
  created_at timestamptz not null default now(),
  unique(team_id, professional_id)
);

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 180),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_date date,
  assigned_team_id uuid references public.teams(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 2000),
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  professional_id uuid references public.professionals(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  subject text not null check (char_length(trim(subject)) between 3 and 180),
  description text not null check (char_length(trim(description)) between 5 and 5000),
  status text not null default 'open' check (status in ('open','investigating','resolved','closed')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  resolution_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ater_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  category text not null default 'system',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.ater_admin_activity (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.set_ater_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

do $$
declare t text;
begin
  foreach t in array array['ater_admin_members','customers','teams','project_tasks','complaints'] loop
    execute format('drop trigger if exists %I on public.%I',t||'_updated_at',t);
    execute format('create trigger %I before update on public.%I for each row execute function public.set_ater_updated_at()',t||'_updated_at',t);
  end loop;
end $$;

create index if not exists idx_professionals_status_created on public.professionals(status, created_at desc);
create index if not exists idx_inquiries_status_created on public.inquiries(status, created_at desc);
create index if not exists idx_customers_phone on public.customers(phone);
create index if not exists idx_team_members_team on public.team_members(team_id);
create index if not exists idx_project_tasks_project_status on public.project_tasks(project_id,status);
create index if not exists idx_reviews_professional_status on public.reviews(professional_id,status);
create index if not exists idx_complaints_status_priority on public.complaints(status,priority);
create index if not exists idx_admin_activity_created on public.ater_admin_activity(created_at desc);

alter table public.ater_admin_members enable row level security;
alter table public.customers enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.project_tasks enable row level security;
alter table public.reviews enable row level security;
alter table public.complaints enable row level security;
alter table public.ater_notifications enable row level security;
alter table public.ater_admin_activity enable row level security;

drop policy if exists "ATER members read own membership" on public.ater_admin_members;
create policy "ATER members read own membership" on public.ater_admin_members
for select to authenticated using (user_id = auth.uid() or public.has_ater_permission('team.manage'));
drop policy if exists "ATER owner manages memberships" on public.ater_admin_members;
create policy "ATER owner manages memberships" on public.ater_admin_members
for all to authenticated using (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'ater_admin',false))
with check (coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'ater_admin',false));

-- Acesso granular da equipa às áreas existentes, sem elevar operadores a proprietários.
drop policy if exists "ATER team reads professionals" on public.professionals;
create policy "ATER team reads professionals" on public.professionals
for select to authenticated using (public.has_ater_permission('professionals.read'));
drop policy if exists "ATER team updates professionals" on public.professionals;
create policy "ATER team updates professionals" on public.professionals
for update to authenticated using (public.has_ater_permission('professionals.update'))
with check (public.has_ater_permission('professionals.update'));

drop policy if exists "ATER team reads inquiries" on public.inquiries;
create policy "ATER team reads inquiries" on public.inquiries
for select to authenticated using (public.has_ater_permission('inquiries.read'));
drop policy if exists "ATER team updates inquiries" on public.inquiries;
create policy "ATER team updates inquiries" on public.inquiries
for update to authenticated using (public.has_ater_permission('inquiries.update'))
with check (public.has_ater_permission('inquiries.update'));

drop policy if exists "ATER team reads projects" on public.projects;
create policy "ATER team reads projects" on public.projects
for select to authenticated using (public.has_ater_permission('projects.read'));
drop policy if exists "ATER team updates projects" on public.projects;
create policy "ATER team updates projects" on public.projects
for update to authenticated using (public.has_ater_permission('projects.update'))
with check (public.has_ater_permission('projects.update'));

-- Operações internas: todas as tabelas permanecem privadas; permissões por função.
do $$
declare spec text[] := array[
 'customers:customers.read:customers.write',
 'teams:teams.read:teams.write',
 'team_members:teams.read:teams.write',
 'project_tasks:tasks.read:tasks.update',
 'reviews:reviews.read:reviews.update',
 'complaints:complaints.read:complaints.update',
 'ater_notifications:dashboard:dashboard',
 'ater_admin_activity:activity.read:activity.write'
];
 item text; parts text[]; tbl text;
begin
 foreach item in array spec loop
   parts := string_to_array(item,':'); tbl := parts[1];
   execute format('drop policy if exists %I on public.%I', 'ATER read '||tbl, tbl);
   execute format('create policy %I on public.%I for select to authenticated using (public.has_ater_permission(%L))','ATER read '||tbl,tbl,parts[2]);
   execute format('drop policy if exists %I on public.%I', 'ATER admin full access '||tbl, tbl);
   execute format('create policy %I on public.%I for all to authenticated using (public.has_ater_permission(%L)) with check (public.has_ater_permission(%L))','ATER admin full access '||tbl,tbl,'platform.manage','platform.manage');
   execute format('drop policy if exists %I on public.%I','ATER update '||tbl,tbl);
   execute format('create policy %I on public.%I for update to authenticated using (public.has_ater_permission(%L)) with check (public.has_ater_permission(%L))','ATER update '||tbl,tbl,parts[3],parts[3]);
 end loop;
end $$;

revoke all on function public.has_ater_permission(text) from public, anon;
grant execute on function public.has_ater_permission(text) to authenticated;
grant select, insert, update, delete on public.ater_admin_members, public.customers, public.teams, public.team_members, public.project_tasks, public.reviews, public.complaints, public.ater_notifications, public.ater_admin_activity to authenticated;
grant usage, select on sequence public.ater_admin_activity_id_seq to authenticated;

-- A conta proprietária continua a ser reconhecida pelo app_metadata.role = ater_admin.
-- Para adicionar membros, crie primeiro o utilizador em Supabase Auth e depois insira
-- (user_id, display_name, role) nesta tabela usando o SQL Editor como proprietário.
-- Não partilhe service_role nem permita que o frontend atribua funções administrativas.

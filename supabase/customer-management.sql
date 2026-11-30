-- ATER — gestão de clientes e histórico de contactos.
-- Executar depois de ater-platform.sql. Não gere pagamentos.

alter table public.inquiries add column if not exists customer_id uuid references public.customers(id) on delete set null;
create index if not exists idx_inquiries_customer_created on public.inquiries(customer_id,created_at desc);

create table if not exists public.customer_interactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  interaction_type text not null default 'note' check (interaction_type in ('call','whatsapp','meeting','email','note','follow_up')),
  summary text not null check (char_length(trim(summary)) between 2 and 2000),
  follow_up_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists idx_customer_interactions_customer_date on public.customer_interactions(customer_id,created_at desc);
alter table public.customer_interactions enable row level security;

drop policy if exists "ATER read customer interactions" on public.customer_interactions;
create policy "ATER read customer interactions" on public.customer_interactions
for select to authenticated using (public.has_ater_permission('customers.read'));
drop policy if exists "ATER insert customer interactions" on public.customer_interactions;
drop policy if exists "ATER insert customer interactions" on public.customer_interactions;
create policy "ATER insert customer interactions" on public.customer_interactions
for insert to authenticated with check (public.has_ater_permission('customers.write'));
drop policy if exists "ATER update customer interactions" on public.customer_interactions;
drop policy if exists "ATER update customer interactions" on public.customer_interactions;
create policy "ATER update customer interactions" on public.customer_interactions
for update to authenticated using (public.has_ater_permission('customers.write')) with check (public.has_ater_permission('customers.write'));
drop policy if exists "ATER delete customer interactions" on public.customer_interactions;
drop policy if exists "ATER delete customer interactions" on public.customer_interactions;
create policy "ATER delete customer interactions" on public.customer_interactions
for delete to authenticated using (public.has_ater_permission('customers.write'));
grant select,insert,update,delete on public.customer_interactions to authenticated;
grant select,insert,update,delete on public.customers to authenticated;

drop policy if exists "ATER read customers" on public.customers;
create policy "ATER read customers" on public.customers
for select to authenticated using (public.has_ater_permission('customers.read'));
drop policy if exists "ATER write customers" on public.customers;
drop policy if exists "ATER insert customers" on public.customers;
create policy "ATER insert customers" on public.customers
for insert to authenticated with check (public.has_ater_permission('customers.write'));
drop policy if exists "ATER update customers" on public.customers;
create policy "ATER update customers" on public.customers
for update to authenticated using (public.has_ater_permission('customers.write')) with check (public.has_ater_permission('customers.write'));
drop policy if exists "ATER delete customers" on public.customers;
create policy "ATER delete customers" on public.customers
for delete to authenticated using (public.has_ater_permission('customers.write'));

-- Operadores podem gerir o cadastro de clientes, conforme a matriz de permissões ATER.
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
          or (m.role = 'operator' and required_permission in ('dashboard','professionals.read','professionals.update','inquiries.read','inquiries.update','projects.read','projects.update','customers.read','customers.write','teams.read','tasks.read','tasks.update','reviews.read','complaints.read','complaints.update','reports.read'))
          or (m.role = 'moderator' and required_permission in ('dashboard','professionals.read','professionals.update','inquiries.read','inquiries.update','reviews.read','reviews.update','complaints.read','complaints.update'))
        )
    );
$$;

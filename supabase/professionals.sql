-- ATER Construção e Serviços — inscrição segura de profissionais
-- Migração aditiva: não altera as tabelas inquiries, projects ou site_services.
create sequence if not exists public.professional_code_seq start 1;

create table if not exists public.professionals (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('ATER-P' || lpad(nextval('public.professional_code_seq')::text, 4, '0')),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  phone text not null check (char_length(trim(phone)) between 7 and 40),
  specialty text not null check (char_length(trim(specialty)) between 2 and 100),
  description text not null default '' check (char_length(description) <= 3000),
  zone text not null check (char_length(trim(zone)) between 2 and 100),
  neighborhood text not null default '' check (char_length(neighborhood) <= 120),
  years_experience text not null check (years_experience in ('Menos de 1 ano','1–3 anos','Mais de 3 anos')),
  availability text not null check (availability in ('Disponível para novos trabalhos','Mediante combinação','Indisponível')),
  work_mode text not null check (work_mode in ('Trabalho individualmente','Tenho equipa própria','Posso integrar equipa')),
  photos_status text not null default 'Não indicou' check (photos_status in ('Tenho fotografias','Posso apresentar fotografias posteriormente','Não tenho fotografias','Não indicou')),
  consent_data boolean not null default false check (consent_data = true),
  consent_contact_public boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','unavailable','suspended','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_professional_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists professionals_updated_at on public.professionals;
create trigger professionals_updated_at before update on public.professionals
for each row execute function public.set_professional_updated_at();

alter table public.professionals enable row level security;

drop policy if exists "Public can register professionals" on public.professionals;
create policy "Public can register professionals" on public.professionals
for insert to anon, authenticated
with check (
  status = 'pending'
  and consent_data = true
  and char_length(trim(full_name)) between 2 and 120
  and char_length(trim(phone)) between 7 and 40
);

drop policy if exists "Admins read professionals" on public.professionals;
create policy "Admins read professionals" on public.professionals
for select to authenticated using (public.is_ater_admin());

drop policy if exists "Admins manage professionals" on public.professionals;
create policy "Admins manage professionals" on public.professionals
for all to authenticated using (public.is_ater_admin())
with check (public.is_ater_admin());

-- Não existe política de leitura pública: nomes, telefones e inscrições ficam privados.
grant insert on public.professionals to anon, authenticated;
grant select, update, delete on public.professionals to authenticated;
grant usage, select on sequence public.professional_code_seq to anon, authenticated;

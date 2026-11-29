-- Ater Construções — Supabase schema
-- Run in Supabase SQL Editor. Never put the service_role key in the website.
create extension if not exists pgcrypto;

create or replace function public.is_ater_admin()
returns boolean
language sql stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'ater_admin', false);
$$;

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 254),
  phone text,
  service text not null default 'Outro',
  message text not null check (char_length(message) between 5 and 5000),
  status text not null default 'novo' check (status in ('novo','em_analise','respondido','arquivado')),
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  location text not null default '',
  category text not null default 'Construção',
  image_url text,
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_services (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0
);

alter table public.inquiries enable row level security;
alter table public.projects enable row level security;
alter table public.site_services enable row level security;

-- A visitor may submit an enquiry, but cannot read or modify enquiries.
drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries" on public.inquiries
  for insert to anon, authenticated
  with check (
    char_length(name) between 2 and 120
    and char_length(email) <= 254
    and char_length(message) between 5 and 5000
  );
drop policy if exists "Admins manage inquiries" on public.inquiries;
create policy "Admins manage inquiries" on public.inquiries
  for all to authenticated using (public.is_ater_admin())
  with check (public.is_ater_admin());

drop policy if exists "Public reads published projects" on public.projects;
create policy "Public reads published projects" on public.projects
  for select to anon, authenticated using (published = true);
drop policy if exists "Admins manage projects" on public.projects;
create policy "Admins manage projects" on public.projects
  for all to authenticated using (public.is_ater_admin())
  with check (public.is_ater_admin());

drop policy if exists "Public reads active services" on public.site_services;
create policy "Public reads active services" on public.site_services
  for select to anon, authenticated using (active = true);
drop policy if exists "Admins manage services" on public.site_services;
create policy "Admins manage services" on public.site_services
  for all to authenticated using (public.is_ater_admin())
  with check (public.is_ater_admin());

-- Create a private admin-only bucket for project uploads. Public project image
-- delivery can later use a separate public bucket if desired.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ater-projects', 'ater-projects', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "Admins upload project images" on storage.objects;
create policy "Admins upload project images" on storage.objects
  for insert to authenticated with check (bucket_id = 'ater-projects' and public.is_ater_admin());
drop policy if exists "Admins read project images" on storage.objects;
create policy "Admins read project images" on storage.objects
  for select to authenticated using (bucket_id = 'ater-projects' and public.is_ater_admin());
drop policy if exists "Admins update project images" on storage.objects;
create policy "Admins update project images" on storage.objects
  for update to authenticated using (bucket_id = 'ater-projects' and public.is_ater_admin())
  with check (bucket_id = 'ater-projects' and public.is_ater_admin());
drop policy if exists "Admins delete project images" on storage.objects;
create policy "Admins delete project images" on storage.objects
  for delete to authenticated using (bucket_id = 'ater-projects' and public.is_ater_admin());

-- ATER — campos adicionais para o formulário profissional de pedidos.
-- Executar uma vez no Supabase SQL Editor.
alter table public.inquiries
  add column if not exists phone text,
  add column if not exists location text not null default '',
  add column if not exists neighborhood text not null default '',
  add column if not exists budget_range text not null default '',
  add column if not exists consent_contact boolean not null default false;

alter table public.inquiries drop constraint if exists inquiries_phone_length_check;
alter table public.inquiries add constraint inquiries_phone_length_check
  check (phone is null or char_length(phone) <= 40);

alter table public.inquiries drop constraint if exists inquiries_neighborhood_length_check;
alter table public.inquiries add constraint inquiries_neighborhood_length_check
  check (char_length(neighborhood) <= 120);

alter table public.inquiries drop constraint if exists inquiries_budget_range_length_check;
alter table public.inquiries add constraint inquiries_budget_range_length_check
  check (char_length(budget_range) <= 80);

grant insert on public.inquiries to anon, authenticated;

-- Exige consentimento explícito para novos pedidos enviados publicamente.
drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries" on public.inquiries
  for insert to anon, authenticated
  with check (
    consent_contact = true
    and char_length(name) between 2 and 120
    and char_length(email) <= 254
    and char_length(message) between 5 and 5000
    and (phone is null or char_length(phone) <= 40)
    and char_length(location) <= 100
    and char_length(neighborhood) <= 120
    and char_length(budget_range) <= 80
  );

-- ATER — campos complementares do perfil profissional e fotografia.
-- Executar UMA vez após supabase/professionals.sql.
alter table public.professionals
  add column if not exists email text,
  add column if not exists languages text not null default '',
  add column if not exists certifications text not null default '',
  add column if not exists profile_photo_url text,
  add column if not exists consent_photo_public boolean not null default false,
  add column if not exists headline text not null default '',
  add column if not exists skills text not null default '',
  add column if not exists work_experience text not null default '',
  add column if not exists education text not null default '',
  add column if not exists portfolio_url text,
  add column if not exists linkedin_url text;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ater-professional-photos','ater-professional-photos',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=3145728,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public professional photo upload" on storage.objects;
create policy "Public professional photo upload" on storage.objects
for insert to anon,authenticated
with check(bucket_id='ater-professional-photos' and lower(storage.extension(name)) in ('jpg','jpeg','png','webp'));


-- Directório público: só apresenta perfis aprovados com autorização de divulgação.
-- A fotografia só é devolvida quando o profissional autorizou especificamente a sua publicação.
create or replace view public.public_professionals as
select
  id, code, full_name, phone, specialty, description, zone, neighborhood,
  years_experience, availability, work_mode, created_at,
  case when consent_photo_public then profile_photo_url else null end as profile_photo_url,
  headline, skills, work_experience, education, languages, certifications,
  portfolio_url, linkedin_url
from public.professionals
where status = 'approved'
  and consent_contact_public = true;

grant select on public.public_professionals to anon, authenticated;


-- Registo de auditoria para alterações de perfis profissionais.
create table if not exists public.professional_activity (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id) on delete cascade,
  actor_id uuid,
  event_type text not null check(event_type in ('created','updated','status_changed')),
  changed_fields text[] not null default '{}',
  old_status text,
  new_status text,
  created_at timestamptz not null default now()
);
alter table public.professional_activity enable row level security;
drop policy if exists "Admins read professional activity" on public.professional_activity;
create policy "Admins read professional activity" on public.professional_activity
for select to authenticated using (public.is_ater_admin());
grant select on public.professional_activity to authenticated;

create or replace function public.log_professional_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  changed text[] := '{}';
begin
  if tg_op = 'INSERT' then
    insert into public.professional_activity(professional_id,actor_id,event_type,new_status)
    values(new.id,auth.uid(),'created',new.status);
    return new;
  end if;

  if old.full_name is distinct from new.full_name then changed := array_append(changed,'Nome'); end if;
  if old.phone is distinct from new.phone then changed := array_append(changed,'Telefone'); end if;
  if old.email is distinct from new.email then changed := array_append(changed,'Email'); end if;
  if old.specialty is distinct from new.specialty then changed := array_append(changed,'Especialidade'); end if;
  if old.headline is distinct from new.headline then changed := array_append(changed,'Título'); end if;
  if old.zone is distinct from new.zone or old.neighborhood is distinct from new.neighborhood then changed := array_append(changed,'Localização'); end if;
  if old.years_experience is distinct from new.years_experience then changed := array_append(changed,'Experiência'); end if;
  if old.availability is distinct from new.availability then changed := array_append(changed,'Disponibilidade'); end if;
  if old.work_mode is distinct from new.work_mode then changed := array_append(changed,'Modo de trabalho'); end if;
  if old.description is distinct from new.description then changed := array_append(changed,'Resumo'); end if;
  if old.skills is distinct from new.skills then changed := array_append(changed,'Competências'); end if;
  if old.work_experience is distinct from new.work_experience then changed := array_append(changed,'Histórico profissional'); end if;
  if old.education is distinct from new.education or old.certifications is distinct from new.certifications then changed := array_append(changed,'Formação/certificados'); end if;
  if old.languages is distinct from new.languages then changed := array_append(changed,'Idiomas'); end if;
  if old.profile_photo_url is distinct from new.profile_photo_url then changed := array_append(changed,'Fotografia'); end if;
  if old.portfolio_url is distinct from new.portfolio_url or old.linkedin_url is distinct from new.linkedin_url then changed := array_append(changed,'Ligações externas'); end if;
  if old.consent_contact_public is distinct from new.consent_contact_public or old.consent_photo_public is distinct from new.consent_photo_public then changed := array_append(changed,'Autorizações'); end if;
  if old.status is distinct from new.status then changed := array_append(changed,'Estado'); end if;

  if cardinality(changed)>0 then
    insert into public.professional_activity(professional_id,actor_id,event_type,changed_fields,old_status,new_status)
    values(new.id,auth.uid(),case when old.status is distinct from new.status then 'status_changed' else 'updated' end,changed,old.status,new.status);
  end if;
  return new;
end;
$$;

drop trigger if exists professionals_activity_log on public.professionals;
create trigger professionals_activity_log
after insert or update on public.professionals
for each row execute function public.log_professional_activity();

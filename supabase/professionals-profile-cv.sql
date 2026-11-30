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

-- Directório público ATER: expõe apenas perfis aprovados com consentimento expresso.
-- Executar no Supabase SQL Editor DEPOIS de professionals.sql e professionals-profile-cv.sql.
-- Mantém os campos do perfil completo e respeita separadamente o consentimento da fotografia.

create or replace view public.public_professionals as
select
  id,
  code,
  full_name,
  phone,
  specialty,
  description,
  zone,
  neighborhood,
  years_experience,
  availability,
  work_mode,
  created_at,
  case
    when consent_photo_public = true then profile_photo_url
    else null
  end as profile_photo_url,
  headline,
  skills,
  work_experience,
  education,
  languages,
  certifications,
  portfolio_url,
  linkedin_url
from public.professionals
where status = 'approved'
  and consent_contact_public = true;

grant select on public.public_professionals to anon, authenticated;

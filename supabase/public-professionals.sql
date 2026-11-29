-- Directório público ATER: expõe apenas perfis aprovados com consentimento expresso.
-- Executar no Supabase SQL Editor depois de professionals.sql.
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
  created_at
from public.professionals
where status = 'approved'
  and consent_contact_public = true;

grant select on public.public_professionals to anon, authenticated;

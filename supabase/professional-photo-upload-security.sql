-- ATER — upload protegido de fotografias de profissionais.
-- Executar depois de professionals-profile-cv.sql.
-- A partir desta migração, uploads públicos directos para o bucket são bloqueados.
-- O único caminho público permitido é a Edge Function com validação Turnstile e limite por IP.

drop policy if exists "Public professional photo upload" on storage.objects;

-- O envio directo continua bloqueado para visitantes. O painel autenticado pode
-- carregar fotografias apenas quando a conta tem permissão para actualizar profissionais.
drop policy if exists "ATER admins upload professional photos" on storage.objects;
create policy "ATER admins upload professional photos" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'ater-professional-photos'
  and lower(storage.extension(name)) in ('jpg','jpeg','png','webp')
  and public.has_ater_permission('professionals.update')
);

create table if not exists public.professional_photo_upload_limits (
  ip_hash text primary key check (char_length(ip_hash) = 64),
  window_started_at timestamptz not null default now(),
  upload_count integer not null default 0 check (upload_count >= 0)
);

alter table public.professional_photo_upload_limits enable row level security;
revoke all on public.professional_photo_upload_limits from public, anon, authenticated;

create or replace function public.consume_professional_photo_upload_limit(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare current_count integer;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  insert into public.professional_photo_upload_limits(ip_hash, window_started_at, upload_count)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
    set upload_count = case
      when public.professional_photo_upload_limits.window_started_at < now() - interval '1 hour' then 1
      else public.professional_photo_upload_limits.upload_count + 1
    end,
    window_started_at = case
      when public.professional_photo_upload_limits.window_started_at < now() - interval '1 hour' then now()
      else public.professional_photo_upload_limits.window_started_at
    end
  returning upload_count into current_count;

  delete from public.professional_photo_upload_limits
  where window_started_at < now() - interval '24 hours';

  return current_count <= 3;
end;
$$;

revoke all on function public.consume_professional_photo_upload_limit(text) from public, anon, authenticated;
grant execute on function public.consume_professional_photo_upload_limit(text) to service_role;

-- Confirmar que o bucket mantém apenas os formatos e o tamanho aprovados.
update storage.buckets
set public = true,
    file_size_limit = 3145728,
    allowed_mime_types = array['image/jpeg','image/png','image/webp']
where id = 'ater-professional-photos';

-- Diagnóstico: esta consulta deve devolver zero políticas INSERT públicas para o bucket.
select policyname, roles, cmd
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and cmd in ('INSERT','ALL')
  and ('anon' = any(roles) or 'public' = any(roles))
  and (
    coalesce(qual, '') ilike '%ater-professional-photos%'
    or coalesce(with_check, '') ilike '%ater-professional-photos%'
  );

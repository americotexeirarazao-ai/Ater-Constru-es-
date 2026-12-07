-- ATER — diagnóstico somente de leitura do estado do Supabase
-- Executar no SQL Editor DEPOIS das migrações. Não cria nem altera dados.
-- Resultado: OK / FALTA / ATENÇÃO para cada componente esperado.

with expected_tables(table_name) as (
  values
    ('inquiries'), ('projects'), ('site_services'), ('professionals'),
    ('ater_admin_members'), ('customers'), ('teams'), ('team_members'),
    ('project_tasks'), ('reviews'), ('complaints'), ('ater_notifications'),
    ('ater_admin_activity'), ('customer_interactions'), ('project_cost_items'),
    ('project_images'), ('professional_activity'), ('review_invites'), ('professional_photo_upload_limits')
),
table_state as (
  select
    e.table_name,
    c.oid is not null as table_exists,
    coalesce(c.relrowsecurity, false) as rls_enabled,
    coalesce(p.policy_count, 0) as policy_count
  from expected_tables e
  left join pg_class c
    on c.oid = to_regclass('public.' || e.table_name)
  left join lateral (
    select count(*)::integer as policy_count
    from pg_policies pol
    where pol.schemaname = 'public' and pol.tablename = e.table_name
  ) p on true
)
select
  'TABELA' as categoria,
  table_name as componente,
  case
    when not table_exists then 'FALTA'
    when not rls_enabled then 'ATENÇÃO'
    when policy_count = 0 then 'ATENÇÃO'
    else 'OK'
  end as estado,
  case
    when not table_exists then 'Migração em falta'
    when not rls_enabled then 'RLS não está activa'
    when policy_count = 0 then 'RLS activa, mas sem políticas'
    else 'RLS activa; políticas encontradas: ' || policy_count
  end as detalhe
from table_state

union all

select
  'VISTA',
  v.view_name,
  case when to_regclass('public.' || v.view_name) is null then 'FALTA' else 'OK' end,
  case when to_regclass('public.' || v.view_name) is null
    then 'Executar a migração que cria esta vista'
    else 'Vista encontrada'
  end
from (values ('public_professionals'), ('public_professional_ratings')) v(view_name)

union all

select
  'ARMAZENAMENTO',
  b.bucket_id,
  case when sb.id is null then 'FALTA' else 'OK' end,
  case when sb.id is null then 'Bucket não encontrado'
    else 'Público=' || sb.public::text || '; limite=' || coalesce(sb.file_size_limit::text, 'sem limite')
  end
from (values ('ater-professional-photos'), ('ater-projects')) b(bucket_id)
left join storage.buckets sb on sb.id = b.bucket_id

union all

select
  'FUNÇÃO',
  'has_ater_permission(text)',
  case when to_regprocedure('public.has_ater_permission(text)') is null then 'FALTA' else 'OK' end,
  case when to_regprocedure('public.has_ater_permission(text)') is null
    then 'Executar ater-platform.sql'
    else 'Função de permissões encontrada'
  end

union all

select
  'FUNÇÃO',
  'consume_professional_photo_upload_limit(text)',
  case when to_regprocedure('public.consume_professional_photo_upload_limit(text)') is null then 'FALTA' else 'OK' end,
  case when to_regprocedure('public.consume_professional_photo_upload_limit(text)') is null
    then 'Executar professional-photo-upload-security.sql'
    else 'Limitador de uploads encontrado'
  end

union all

select
  'POLÍTICA STORAGE',
  'INSERT público em ater-professional-photos',
  case when exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and cmd in ('INSERT','ALL')
      and ('anon' = any(roles) or 'public' = any(roles))
      and (coalesce(qual, '') ilike '%ater-professional-photos%'
        or coalesce(with_check, '') ilike '%ater-professional-photos%')
  ) then 'ATENÇÃO' else 'OK' end,
  case when exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and cmd in ('INSERT','ALL')
      and ('anon' = any(roles) or 'public' = any(roles))
      and (coalesce(qual, '') ilike '%ater-professional-photos%'
        or coalesce(with_check, '') ilike '%ater-professional-photos%')
  ) then 'Ainda existe uma política de escrita pública para o bucket'
  else 'Não foi encontrada política de escrita pública para o bucket'
  end


union all

select
  'POLÍTICA STORAGE',
  'Upload autenticado de fotografias pelo painel ATER',
  case when exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'ATER admins upload professional photos'
      and cmd = 'INSERT' and 'authenticated' = any(roles)
      and coalesce(with_check, '') ilike '%has_ater_permission%'
  ) then 'OK' else 'FALTA' end,
  case when exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'ATER admins upload professional photos'
      and cmd = 'INSERT' and 'authenticated' = any(roles)
      and coalesce(with_check, '') ilike '%has_ater_permission%'
  ) then 'O painel pode carregar fotos com permissão professionals.update'
  else 'Executar/actualizar professional-photo-upload-security.sql após ater-platform.sql'
  end

order by categoria, componente;

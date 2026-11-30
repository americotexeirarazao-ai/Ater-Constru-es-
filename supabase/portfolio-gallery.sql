-- ATER — galeria de projectos e carregamento de fotografias pelo painel
-- Executar UMA vez no Supabase SQL Editor depois de ater-platform.sql.

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  image_url text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_project_images_project_order on public.project_images(project_id,sort_order,created_at);
alter table public.project_images enable row level security;

drop policy if exists "Public reads images of published projects" on public.project_images;
create policy "Public reads images of published projects" on public.project_images
for select to anon,authenticated using (
  exists(select 1 from public.projects p where p.id=project_id and p.published=true)
);
drop policy if exists "ATER team manages project images" on public.project_images;
create policy "ATER team manages project images" on public.project_images
for all to authenticated using (public.has_ater_permission('projects.update'))
with check (public.has_ater_permission('projects.update'));

-- As imagens são públicas apenas para leitura; o envio e a remoção continuam restritos à equipa autorizada.
update storage.buckets set public=true,file_size_limit=8388608,
  allowed_mime_types=array['image/jpeg','image/png','image/webp']
where id='ater-projects';

drop policy if exists "ATER team uploads project images" on storage.objects;
create policy "ATER team uploads project images" on storage.objects
for insert to authenticated with check (
  bucket_id='ater-projects' and public.has_ater_permission('projects.update')
);
drop policy if exists "ATER team updates project images storage" on storage.objects;
create policy "ATER team updates project images storage" on storage.objects
for update to authenticated using (
  bucket_id='ater-projects' and public.has_ater_permission('projects.update')
) with check (bucket_id='ater-projects' and public.has_ater_permission('projects.update'));
drop policy if exists "ATER team deletes project images storage" on storage.objects;
create policy "ATER team deletes project images storage" on storage.objects
for delete to authenticated using (
  bucket_id='ater-projects' and public.has_ater_permission('projects.update')
);

-- Regista no catálogo o primeiro trabalho já apresentado na página inicial.
insert into public.projects(title,description,location,category,image_url,published,sort_order)
select
  'Revestimento e acabamento de casa de banho',
  'Trabalho real documentado com fotografias da obra, incluindo revestimento cerâmico de paredes, pavimento e execução de bancada integrada.',
  'Moçambique',
  'Acabamentos',
  'assets/portfolio/ater-projeto-banho.webp',
  true,
  1
where not exists (
  select 1 from public.projects
  where title='Revestimento e acabamento de casa de banho'
);

-- ATER — avaliações verificadas por convite e moderação administrativa.
create extension if not exists pgcrypto with schema extensions;
-- Executar depois de ater-platform.sql e professionals-profile-cv.sql.
-- ATER não recebe pagamentos; a verificação é feita por convite associado a um profissional/trabalho.

create table if not exists public.review_invites (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id) on delete cascade,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  token_hash text not null unique,
  created_by uuid,
  expires_at timestamptz not null default (now() + interval '30 days'),
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.review_invites enable row level security;
revoke all on public.review_invites from anon, authenticated;

alter table public.reviews
  add column if not exists reviewer_name text not null default 'Cliente ATER',
  add column if not exists invite_id uuid unique references public.review_invites(id) on delete set null,
  add column if not exists moderated_at timestamptz,
  add column if not exists moderated_by uuid,
  add column if not exists moderation_note text not null default '';

alter table public.reviews drop constraint if exists reviews_status_check;
alter table public.reviews add constraint reviews_status_check
  check (status in ('pending','published','rejected','flagged'));

create index if not exists idx_reviews_public_rating on public.reviews(professional_id,status,rating);
create index if not exists idx_review_invites_expiry on public.review_invites(expires_at) where used_at is null;

-- A tabela base fica reservada aos membros com permissões administrativas.
-- O público (incluindo sessões autenticadas comuns) consulta apenas a vista abaixo.
drop policy if exists "Public read published professional reviews" on public.reviews;
revoke select on public.reviews from anon, public;

create or replace function public.create_review_invite(
  p_professional_id uuid,
  p_token_hash text,
  p_inquiry_id uuid default null
) returns uuid
language plpgsql security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if not public.has_ater_permission('reviews.update') then
    raise exception 'Sem permissão para criar convites de avaliação.';
  end if;
  if p_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Código de convite inválido.';
  end if;
  if not exists(select 1 from public.professionals where id=p_professional_id and status in ('approved','unavailable')) then
    raise exception 'Profissional não encontrado ou não aprovado.';
  end if;
  if p_inquiry_id is not null and not exists(select 1 from public.inquiries where id=p_inquiry_id) then
    raise exception 'Pedido de referência não encontrado.';
  end if;
  insert into public.review_invites(professional_id,inquiry_id,token_hash,created_by)
  values(p_professional_id,p_inquiry_id,p_token_hash,auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.submit_verified_review(
  p_token text,
  p_reviewer_name text,
  p_rating integer,
  p_comment text
) returns uuid
language plpgsql security definer
set search_path = public, extensions
as $$
declare v_invite public.review_invites%rowtype; v_review uuid;
declare v_hash text;
begin
  if p_token is null or length(p_token)<32 or length(p_token)>200 then
    raise exception 'Convite inválido ou expirado.';
  end if;
  v_hash := encode(extensions.digest(p_token,'sha256'),'hex');
  select * into v_invite from public.review_invites
    where token_hash=v_hash and used_at is null and expires_at>now()
    for update;
  if not found then raise exception 'Convite inválido, já utilizado ou expirado.'; end if;
  if p_rating not between 1 and 5 then raise exception 'A classificação deve ser de 1 a 5.'; end if;
  if length(trim(coalesce(p_reviewer_name,''))) not between 2 and 80 then
    raise exception 'Indique o seu nome (2 a 80 caracteres).';
  end if;
  if length(coalesce(p_comment,''))>1500 then raise exception 'O comentário excede 1500 caracteres.'; end if;
  insert into public.reviews(professional_id,customer_id,project_id,rating,comment,status,reviewer_name,invite_id)
  values(v_invite.professional_id,null,null,p_rating,trim(coalesce(p_comment,'')),'pending',trim(p_reviewer_name),v_invite.id)
  returning id into v_review;
  update public.review_invites set used_at=now() where id=v_invite.id;
  return v_review;
end;
$$;

revoke all on function public.create_review_invite(uuid,text,uuid) from public, anon;
grant execute on function public.create_review_invite(uuid,text,uuid) to authenticated;
revoke all on function public.submit_verified_review(text,text,integer,text) from public;
grant execute on function public.submit_verified_review(text,text,integer,text) to anon, authenticated;

-- A tabela reviews contém campos internos de moderação e ligação ao convite.
-- Visitantes anónimos recebem apenas os campos explicitamente publicados nesta vista.
create or replace view public.public_professional_reviews as
select id, professional_id, reviewer_name, rating, comment, created_at
from public.reviews
where status = 'published';

revoke select on public.reviews from anon, public;
grant select on public.public_professional_reviews to anon, authenticated;

create or replace view public.public_professional_ratings as
select professional_id, count(*)::integer as review_count, round(avg(rating)::numeric,1) as average_rating
from public.reviews where status='published'
group by professional_id;
grant select on public.public_professional_ratings to anon, authenticated;

# Configuração do Supabase — ATER Construção e Serviços

Este guia descreve a configuração do backend usado pelo site público, registo de profissionais e painel administrativo.

## 1. Configurar a ligação

1. Abra o projecto no [Supabase](https://supabase.com/).
2. Em **Project Settings → API**, obtenha a **Project URL** e a chave **publishable** (ou a chave legacy **anon**).
3. No repositório, edite `supabase-config.js` na raiz e coloque esses dois valores.
4. Não use nem publique a chave `service_role`. Ela nunca deve estar no JavaScript do navegador.

O mesmo ficheiro de configuração é carregado pelo site e pelo painel administrativo.

## 2. Executar as migrações SQL

Abra **SQL Editor → New query**. Execute os ficheiros abaixo, um de cada vez, pela ordem indicada. Os ficheiros estão na pasta `supabase/`.

| Ordem | Ficheiro | Finalidade / dependência |
|---:|---|---|
| 1 | `schema.sql` | Estrutura inicial: pedidos, projectos, serviços e políticas base. |
| 2 | `professionals.sql` | Registo e tabela de profissionais. |
| 3 | `ater-platform.sql` | Equipa administrativa, permissões e estrutura operacional base. |
| 4 | `forms-upgrade.sql` | Campos e consentimento dos pedidos de orçamento; depende de `schema.sql`. |
| 5 | `professionals-profile-cv.sql` | Campos completos do perfil, consentimento de fotografia, directório público e actividade; depende de `professionals.sql`. |
| 6 | `customer-management.sql` | Clientes e histórico; depende de `ater-platform.sql`. |
| 7 | `work-teams-tasks.sql` | Equipas e tarefas; depende de `ater-platform.sql` e `customer-management.sql`. |
| 8 | `portfolio-gallery.sql` | Galeria de fotografias dos projectos; depende de `ater-platform.sql`. |
| 9 | `professional-task-assignment.sql` | Atribuição individual de tarefas; depende de `work-teams-tasks.sql` e da tabela de profissionais. |
| 10 | `project-cost-planning.sql` | Planeamento informativo de custos; depende da estrutura de projectos, clientes e tarefas. |
| 11 | `reviews-verified.sql` | Convites e moderação de avaliações; depende de `ater-platform.sql` e `professionals-profile-cv.sql`. |
| 12 | `professional-photo-upload-security.sql` | Bloqueia uploads públicos directos e permite uploads do painel apenas a membros autenticados com `professionals.update`; depende de `ater-platform.sql` e `professionals-profile-cv.sql`. Execute depois de configurar os secrets e publicar a Edge Function indicada na secção 5. |

**Importante sobre o directório:** `professionals-profile-cv.sql` cria a vista completa `public_professionals`, incluindo os campos de perfil autorizados. O ficheiro `public-professionals.sql` também contém actualmente a definição completa e pode ser executado depois da migração 5 para reaplicar/actualizar a vista. Antes de executar, confirme que está a usar a versão actual da branch `main` e que as migrações que criam as colunas já foram aplicadas.

Se já executou algumas migrações, não volte a executar tudo por rotina. Confirme primeiro o que já foi aplicado e faça cópia de segurança antes de qualquer alteração. A ordem acima é para uma instalação nova ou para completar uma instalação de forma controlada.

## 3. Criar o administrador principal

1. No Supabase, abra **Authentication → Users** e crie a conta do administrador principal.
2. Copie o email exacto dessa conta.
3. No SQL Editor, execute o comando abaixo, substituindo o email de exemplo:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('role', 'ater_admin')
where email = 'admin@exemplo.com';
```

4. Termine a sessão e volte a entrar no painel para renovar a sessão.
5. Abra [o painel ATER](https://americotexeirarazao-ai.github.io/Ater-Constru-es-/admin/).

O administrador principal pode autorizar membros da equipa no painel. Cada pessoa deve usar a sua própria conta; não partilhe a conta principal.

## 4. Directório público de profissionais

Um profissional só aparece no directório quando:
- o estado está como `approved`; **e**
- autorizou expressamente a divulgação dos seus dados de contacto (`consent_contact_public = true`).

A fotografia só aparece quando também autorizou a divulgação da fotografia (`consent_photo_public = true`). Aprovar o perfil não substitui nem altera os consentimentos. Se um perfil aprovado não aparece, confirme primeiro estes três valores no painel/Supabase.

## 5. Segurança do envio público de fotografias

O envio de fotografias de profissionais foi separado do acesso directo ao Storage. A migração `professional-photo-upload-security.sql` remove a política antiga de upload público directo, mantém o bucket com limite de 3 MB e cria um limitador por hash de IP (máximo de 3 envios por hora). Também mantém o upload do painel administrativo disponível apenas para utilizadores autenticados com a permissão `professionals.update`; visitantes anónimos não podem carregar ficheiros directamente para o bucket. A Edge Function `upload-professional-photo` valida o desafio Cloudflare Turnstile, a origem do site, o tamanho, o MIME e a assinatura real do ficheiro antes de guardar a imagem com credenciais apenas do servidor.

**Activação obrigatória antes de aceitar fotografias:**

1. Criar um widget no [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile), autorizando o hostname `americotexeirarazao-ai.github.io`.
2. Copiar a **Site Key** pública para `ATER_TURNSTILE_SITE_KEY` em `supabase-config.js`. A chave pública pode estar no site.
3. Guardar a **Secret Key** apenas nos secrets do Supabase, nunca no GitHub nem no JavaScript:
   - `TURNSTILE_SECRET_KEY` = secret key do Turnstile.
   - `TURNSTILE_EXPECTED_HOSTNAME` = `americotexeirarazao-ai.github.io`.
   - `UPLOAD_IP_HASH_SECRET` = segredo aleatório longo, diferente das outras chaves.
5. Configurar os secrets e publicar a Edge Function antes de activar o fluxo de fotografias. Depois, no Supabase, executar `supabase/professional-photo-upload-security.sql` (migração 12 da tabela acima), sempre depois de `ater-platform.sql` e `professionals-profile-cv.sql`.
6. Publicar a função a partir da raiz do repositório com Supabase CLI: `supabase functions deploy upload-professional-photo --project-ref neqkpdgcmjxqmvriiyag`. O ficheiro `supabase/config.toml` desactiva a verificação JWT automática só para esta função; a função valida origem, Turnstile e limites próprios.
7. Configurar os secrets no painel **Edge Functions → Secrets** ou com Supabase CLI. Com CLI, usar `supabase secrets set TURNSTILE_SECRET_KEY=... TURNSTILE_EXPECTED_HOSTNAME=americotexeirarazao-ai.github.io UPLOAD_IP_HASH_SECRET=...` (não colocar valores reais em commits, mensagens ou capturas de ecrã).
8. Testar: upload válido; ficheiro falso renomeado para JPG; ficheiro acima de 3 MB; token Turnstile inválido; quarto envio no mesmo período; e inscrição sem fotografia.

Até concluir estes passos, a inscrição sem fotografia continua disponível, mas o envio de fotografia fica bloqueado de propósito. Não reactivar a política antiga de upload público.

**Avaliações públicas:** a migração `reviews-verified.sql` expõe os comentários publicados através da vista `public_professional_reviews`, que contém apenas nome público, classificação, comentário e data. A tabela interna `reviews` fica reservada aos membros com permissões administrativas; visitantes e sessões autenticadas comuns só consultam os campos publicados através da vista. Se já executou uma versão anterior desta migração, execute novamente a versão actualizada do ficheiro para aplicar esta restrição.

## 6. Armazenamento de fotografias

As migrações de perfil e galeria configuram os buckets usados pela aplicação. Antes de divulgar o registo em grande escala, reveja as políticas de upload, limites de tamanho e tipos MIME, e teste o envio com uma conta visitante e com uma conta autorizada.

## 7. Diagnóstico do estado das migrações

Depois de executar as migrações, abra o ficheiro [supabase/ater-validation.sql](supabase/ater-validation.sql), copie todo o conteúdo para o SQL Editor e execute. É um diagnóstico **somente de leitura**: não cria, apaga nem altera tabelas ou dados.

Interprete os resultados assim:
- `OK`: componente encontrado e, nas tabelas, RLS activa com políticas existentes.
- `FALTA`: migração, vista ou bucket não encontrado.
- `ATENÇÃO`: tabela encontrada, mas RLS desactivada ou sem políticas.

Se aparecer `FALTA` ou `ATENÇÃO`, não tente corrigir às cegas nem desactive RLS. Envie os resultados para revisão e confirme primeiro quais migrações já foram executadas. O diagnóstico confirma a estrutura, mas não substitui testes de acesso com contas anónimas, administrador e membros de equipa.

## 8. Segurança e validação

- Mantenha Row Level Security (RLS) activa nas tabelas com dados pessoais ou operacionais.
- Nunca exponha a chave `service_role`.
- Teste permissões com uma conta anónima, administrador principal e cada função de equipa.
- Confirme que utilizadores sem permissão não conseguem consultar pedidos, clientes, actividades ou dados privados.
- Faça cópia de segurança antes de alterações de esquema.

**Nota:** publicar ficheiros na branch `main` não executa SQL no Supabase. As migrações só ficam aplicadas depois de as executar no SQL Editor e confirmar o resultado.

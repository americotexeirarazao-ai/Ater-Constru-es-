# ATER — configuração da equipa administrativa

## Migrações Supabase

Executar no SQL Editor, por esta ordem:

1. `supabase/schema.sql` (se ainda não foi executado).
2. `supabase/professionals.sql` (já executado pelo responsável da ATER).
3. `supabase/ater-platform.sql` (clientes, equipas, tarefas, avaliações, reclamações, notificações e permissões da equipa).
4. `supabase/forms-upgrade.sql` (campos adicionais e consentimento dos pedidos de orçamento).
5. `supabase/public-professionals.sql` (vista pública que só apresenta profissionais aprovados e com autorização de divulgação).

A migração é aditiva. Não elimina dados existentes. As novas tabelas ficam privadas por Row Level Security.

## Criar uma conta para um membro da equipa

1. No Supabase, abrir Authentication → Users.
2. Criar o utilizador com o email da pessoa e enviar/definir o convite de acesso.
3. Copiar o UUID do utilizador criado.
4. Entrar no painel ATER com a conta proprietária (a que tem `app_metadata.role = ater_admin`).
5. Na secção “Equipa administrativa”, inserir o UUID, nome e função.
6. Guardar. O membro deve iniciar sessão com o email e palavra-passe/convite próprios.

Não partilhar a conta principal entre membros. Nunca colocar a chave `service_role` no site.

## Funções disponíveis

- `admin`: acesso amplo à gestão operacional e aos membros da equipa.
- `operator`: gestão diária de profissionais, pedidos, projectos e tarefas; leitura das áreas atribuídas.
- `moderator`: moderação de profissionais, avaliações e reclamações.

A conta proprietária identificada por `app_metadata.role = ater_admin` mantém controlo de segurança e gestão dos membros. Os operadores e moderadores não podem atribuir funções nem gerir acessos.

## Limites comerciais e de responsabilidade

A ATER continua gratuita nesta fase. Cliente e profissional negoceiam directamente preço, materiais, prazos e pagamentos. A plataforma não recebe nem movimenta dinheiro das obras. A existência de um perfil ou avaliação não constitui garantia de competência, qualidade ou execução; a verificação e a comunicação devem ser transparentes.

## Áreas actualmente ligadas no painel

- Visão geral e pedidos de orçamento.
- Projectos publicados e rascunhos.
- Inscrições e estado dos profissionais.
- Formulário de pedidos com telefone, localização, orçamento indicativo e consentimento explícito.
- Gestão de membros da equipa e funções.

As tabelas e políticas das restantes áreas ficam preparadas na migração; os respectivos ecrãs de gestão devem ser implementados e testados por etapas antes de serem usados em produção.

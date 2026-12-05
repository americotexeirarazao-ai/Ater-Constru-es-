# Dossier do projecto — ATER Construção e Serviços

Documento de referência para manter no repositório o objectivo, as decisões, as funcionalidades, a arquitectura e os cuidados operacionais acordados durante o desenvolvimento.

**Branch de referência:** `main`  
**Site:** https://americotexeirarazao-ai.github.io/Ater-Constru-es-/  
**Repositório:** https://github.com/americotexeirarazao-ai/Ater-Constru-es-

## 1. Identidade e finalidade

A ATER Construção e Serviços é uma plataforma digital de ligação, divulgação e organização de profissionais independentes da construção civil em Moçambique. O arranque geográfico é Maputo e zonas próximas, com possibilidade de expansão para outras províncias.

A iniciativa é conduzida por um empreendedor individual; não se deve apresentar a ATER como uma sociedade comercial formalmente constituída sem confirmação documental.

### Objectivo
- Facilitar que clientes encontrem profissionais por especialidade e zona.
- Dar visibilidade a profissionais competentes e às suas experiências.
- Organizar inscrições, equipas, pedidos e informação de acompanhamento.
- Permitir que o profissional construa e partilhe um currículo profissional.

### Serviços a representar
Construção de casas, montagem de tijoleiras, reconstrução, pintura, limpeza, drenagem, planeamento de projectos de construção e outros serviços de obra que venham a ser confirmados e adicionados.

A área principal de experiência do promotor é montagem de tijoleiras. A rede pode integrar profissionais e equipas de várias especialidades.

## 2. Modelo de funcionamento — regra essencial

A ATER funciona como plataforma de ligação e visibilidade, não como empreiteiro que recebe os pagamentos dos clientes.

- O cliente e o profissional conversam e negoceiam directamente o serviço, preço, materiais, prazo e condições.
- O pagamento da obra é feito directamente entre cliente e profissional.
- A ATER não recebe, transporta, guarda nem movimenta dinheiro das obras.
- Não existe gateway de pagamento da ATER.
- O arranque foi definido sem cobrança ao profissional/cliente e sem comissão nesta fase.
- A aprovação de uma inscrição não constitui garantia de qualidade, certificação, vínculo laboral ou garantia de execução pela ATER.

Esta regra deve manter-se consistente no site, formulários, painel, textos legais e futuras funcionalidades.

## 3. Funcionalidades e páginas existentes no repositório

| Área | O que está implementado no código |
|---|---|
| Site institucional | Página principal, apresentação da ATER, serviços, projectos, contactos e páginas informativas, com interface responsiva. |
| Directório público | Pesquisa e filtros por categorias/especialidades e conteúdo do perfil; cartões apresentam apenas informação permitida. |
| Inscrição de profissionais | Formulário com dados pessoais/profissionais, especialidade, zona, experiência, disponibilidade, competências, formação, certificações, experiência detalhada, ligações e fotografia. |
| Currículo (CV) | Criador de CV sem obrigar a criar conta; guarda os dados localmente no dispositivo e permite pré-visualizar/imprimir ou guardar em PDF pelo navegador. |
| Pré-visualização do CV na inscrição | Pode ser aberta depois de indicar o nome, sem completar todos os campos nem submeter a inscrição. |
| Perfil individual | Página de perfil do profissional, partilha e apresentação de avaliações públicas permitidas. |
| Avaliações | Convites individuais de avaliação, token de utilização única com validade limitada, submissão pendente e moderação administrativa. |
| Painel administrativo | Visão geral, pedidos, projectos, inscrições e fichas de profissionais, equipas, tarefas, membros administrativos, avaliações, clientes, custos informativos, ocorrências e actividade. |
| PWA | Manifesto, ícone, service worker, cache e página offline para instalação nos navegadores compatíveis. |

### Melhorias recentes já registadas em `main`
- Separação dos campos de formação académica e certificações/qualificações no editor administrativo.
- Filtros de moderação das avaliações: todas, pendentes, publicadas, rejeitadas e sinalizadas.
- Vista pública de profissionais com campos de perfil e fotografia condicionada ao consentimento.
- Validação de fotografia no registo: ficheiros JPG/PNG/WEBP até 3 MB; URL HTTPS; escolha entre ficheiro e URL sem conflito.
- Melhorias no directório: filtros por categorias, pesquisa no conteúdo do perfil, secções omitidas quando não há dados e botão WhatsApp apenas quando existe contacto permitido.
- Melhorias na página individual: tratamento de fotografia indisponível, alternativa de partilha em navegadores sem Clipboard API e classificação limitada ao intervalo de 0 a 5.
- Pré-visualização do CV na inscrição com apenas o nome preenchido.
- Painel: pesquisa e filtros de profissionais por estado e disponibilidade; resumo dinâmico com número visível e contagem por estado.

## 4. Regras de privacidade e publicação de profissionais

Estas regras não devem ser enfraquecidas para resolver problemas de visualização:

1. O perfil só pode entrar no directório público se `status = 'approved'` **e** `consent_contact_public = true`.
2. O telefone/contacto não pode ser divulgado sem consentimento de contacto.
3. A fotografia só pode ser apresentada se `consent_photo_public = true`.
4. A aprovação administrativa nunca altera nem substitui o consentimento dado pelo profissional.
5. Os campos de consentimento no editor administrativo são apenas de leitura.
6. Dados de clientes, pedidos, membros, ocorrências e operações devem permanecer protegidos por autenticação e políticas RLS adequadas.
7. Não colocar credenciais privadas ou a chave Supabase `service_role` no frontend, em commits ou em documentação pública.

Se um profissional aprovado não aparecer no directório, verificar o estado e os consentimentos, a vista pública e as migrações aplicadas. Não alterar o consentimento para forçar a publicação.

## 5. Tecnologias e estrutura

- Frontend: HTML, CSS e JavaScript.
- Backend e autenticação: Supabase.
- Base de dados: PostgreSQL do Supabase, com migrações SQL versionadas em `supabase/`.
- Gráficos do painel: Chart.js, quando disponível no carregamento da página.
- PWA: `manifest.webmanifest`, `sw.js`, ícone e página offline.
- Publicação: GitHub Pages a partir da branch `main`.

Ficheiros principais:
- `index.html`, `styles.css`, `script.js`: página principal e experiência pública.
- `servicos.html`, `profissionais.html`, `profissional.html`, `projectos.html`, `sobre.html`, `contactos.html`: páginas públicas.
- `professionals/index.html`, `professionals/professionals.js`: inscrição profissional.
- `cv.html`, `cv.js`: criador de CV sem conta.
- `profissional.js`: perfil individual e interacções públicas.
- `avaliar.html`, `avaliar.js`: submissão de avaliação por convite.
- `admin/index.html`, `admin/admin.js`, `admin/admin.css`: painel administrativo.
- `supabase-config.js`: URL e chave pública do projecto Supabase.
- `supabase/`: migrações SQL.
- `SUPABASE_SETUP.md`: procedimento de instalação e ordem das migrações.
- `admin/README.md`: configuração e funções do painel.

## 6. Configuração do Supabase

Consultar sempre `SUPABASE_SETUP.md` antes de executar SQL. A ordem documentada para uma instalação nova é:

1. `supabase/schema.sql`
2. `supabase/professionals.sql`
3. `supabase/ater-platform.sql`
4. `supabase/forms-upgrade.sql`
5. `supabase/professionals-profile-cv.sql`
6. `supabase/customer-management.sql`
7. `supabase/work-teams-tasks.sql`
8. `supabase/portfolio-gallery.sql`
9. `supabase/professional-task-assignment.sql`
10. `supabase/project-cost-planning.sql`
11. `supabase/reviews-verified.sql`

**Atenção:** `supabase/public-professionals.sql` também contém actualmente a definição completa da vista. `professionals-profile-cv.sql` já cria essa vista; este ficheiro pode ser executado depois da migração 5 para reaplicar/actualizar a definição, desde que as colunas necessárias já existam. Confirme sempre que está a usar a versão actual da branch `main`.

Para uma instalação já em funcionamento, não repetir cegamente as migrações. Confirmar o que já foi aplicado, fazer backup e executar apenas alterações compatíveis com o estado real da base de dados.

A publicação de SQL no GitHub não executa a migração no Supabase. A execução tem de ser feita no SQL Editor e confirmada separadamente.

## 7. Acesso administrativo

- O administrador principal é identificado por `app_metadata.role = 'ater_admin'`.
- Os membros adicionais são geridos em `ater_admin_members`, com papéis previstos `admin`, `operator` e `moderator`, sujeitos às permissões e políticas RLS.
- Cada pessoa deve ter a sua própria conta.
- A interface do painel não substitui as permissões da base de dados.
- Não partilhar a conta principal nem conceder permissões SQL mais amplas para contornar erros.

Consultar `admin/README.md` e `SUPABASE_SETUP.md` para a configuração exacta.

## 8. Publicação e verificação

- Alterações de código são enviadas para a branch `main`.
- GitHub Actions constrói e publica o GitHub Pages.
- Confirmar que a execução mais recente termina com `completed / success` antes de afirmar que a alteração está online.
- Se o navegador mostrar uma versão antiga, actualizar a página e, quando necessário, fechar/reabrir o site ou limpar os dados/cache do site para forçar a actualização do service worker.
- A versão do cache PWA é controlada em `sw.js`; actualizar o nome do cache quando se alterarem recursos do app shell que necessitem de invalidação.

## 9. Estado de validação — o que não se deve presumir

Este repositório contém o código e os scripts de configuração, mas isso não prova por si só que:
- todas as migrações SQL foram executadas no projecto Supabase actualmente ligado;
- todas as políticas RLS foram testadas com contas anónimas e com cada papel;
- todos os fluxos foram testados ponta a ponta em Android, iPhone e computador;
- o armazenamento de fotografias está validado para todos os cenários;
- a aplicação foi publicada na Google Play Store.

Antes de utilização ampla com dados reais, testar registo, upload, aprovação, consentimento, publicação, pedidos, equipas, tarefas, clientes, custos, avaliações e permissões com contas de teste.

## 10. Próximas prioridades de desenvolvimento

1. Testar ponta a ponta a inscrição e publicação de profissionais com consentimentos separados.
2. Rever o painel com contas de administrador principal, admin, operador e moderador, confirmando cada permissão real.
3. Melhorar a organização visual da ficha e histórico do profissional sem expor dados privados.
4. Validar todas as áreas administrativas e mensagens de erro com o esquema Supabase efectivamente aplicado.
5. Testar instalação PWA, actualização de cache e formulários em Android.
6. Preparar política de privacidade, termos de utilização e informações de contacto antes de divulgação pública alargada.

---

**Princípio de manutenção:** preservar o modelo de intermediação da ATER, o consentimento do profissional, a privacidade dos clientes e a segurança RLS. Registar no repositório as decisões importantes e distinguir sempre código publicado de migração SQL executada.

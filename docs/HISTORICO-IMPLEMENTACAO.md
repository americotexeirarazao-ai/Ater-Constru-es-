# Histórico de implementação — ATER

Este registo complementa o [dossier do projecto](PROJECTO-ATER.md). Resume alterações relevantes já identificadas na branch `main). Não substitui a leitura do código nem prova que migrações SQL foram executadas no Supabase.

## Histórico de alterações confirmadas

| Commit | Área | Alteração registada |
|---|---|---|
| `62e69770d25e2da15a9a627f420e6656522fb505` | Página inicial | Ligação para criação de CV gratuito. |
| `1c2b0a4cf9d76251ce10948cd9d959b08480ceed` | PWA | Actualização da versão de cache do service worker. |
| `ecbd7daa1fb08a09c29d94b61b7f65ef080a412b` | Inscrição | Escape da URL da fotografia na pré-visualização. |
| `b274ad3885820bd85cf0c6d7c34e5e5f436cee5d` | CV | Validação HTTPS para fotografia por URL, validação de ficheiros e recuperação de dados locais. |
| `e6292e9c5f79eb38035575c7c45b7f7265125a4a` | PWA | Actualização da cache e inclusão do JavaScript de inscrição no app shell. |
| `fb0a68f237832873c61cb9c3435b740b361f202d` | Administração | Separação de formação académica e certificações no editor do profissional. |
| `3e192e6c516b805b8ef408e7138e37e396351a50` | Avaliações | Inclusão dos filtros de moderação. |
| `c761be5e3dc01ef790160d538169c40a21fd37f8` | Avaliações | Correcção da renderização e funcionamento dos filtros: todas, pendentes, publicadas, rejeitadas e sinalizadas. |
| `a84db2eef534e93b112413d6b93603cbab0207d3` | Supabase | Actualização do SQL da vista pública com campos completos e consentimento separado para fotografia. |
| `8ca56db7e73c597e5f4aa8d4ffc52656e12cdb8a` | Inscrição | Validação de fotografia JPG/PNG/WEBP até 3 MB e URL HTTPS; selecção de ficheiro e URL mutuamente exclusiva. |
| `5d5bf24e17c8e3d06292763607732e51bd8ffa8f` | PWA | Actualização da cache para v28. |
| `cd95a877256243bf662b220570c4aac89c1fc645` | Directório | Novos filtros de serviços: reconstrução, limpeza, drenagem e planeamento. |
| `55a017f202308ea546d4cfcd3b67c51079bdeedc` | Directório | Pesquisa melhorada pelo conteúdo do perfil e correspondência de categorias. |
| `1a83961a7ebdd05272173b9fae15eb839d9e698a` | PWA | Actualização da cache para v29. |
| `3c7019ce952a6c47566c3c1684869cd060b2e515` | Directório | Cartões mais limpos: secções sem dados e botão WhatsApp sem contacto deixam de aparecer. |
| `81796a4f76f1c8978aa7691c84d673e7d19e1603` | PWA | Actualização da cache para v30. |
| `03e16e8fd56ca71d02c7654eee7804a40686cfda` | Perfil público | Tratamento de fotografia indisponível, alternativa de partilha e classificação limitada a 0–5. |
| `0aa7e7d37874934799ff903d3d432b915e38b418` | PWA | Actualização da cache para v31. |
| `e0622f6f817d64fc68117d74dedd525d7b6969e2` | CV | Pré-visualização do CV na inscrição depois de preencher apenas o nome. |
| `581ec1e88e9d775635552d2ba0b95ab2111d7a2b` | PWA | Actualização da cache para v32. |
| `08442fadd7c23c80a0ba2217a9c88fac2af5c90b` | Administração | Resumo visual das inscrições e pesquisa/filtros por estado e disponibilidade. |
| `ed88fc38cdb7bc4ac0b9c673a53353989558295c` | Documentação | Criação do dossier central do projecto. |
| `4cbfe9dd6c2ca09e203cb5000eb84f263eed6360` | Documentação | README ligado ao dossier completo. |
| `c26987ea62f83018d8cd443d9c54806efe7dec91` | Documentação | Correcção da instrução sobre a vista SQL de profissionais públicos. |
| `46c5c2951d8b56e5d4eca6d8c0618bb04e8dc31c` | Documentação | Guia Supabase alinhado com a definição actual da vista pública. |

| `14000a97b7c7b37fe58c3cd692c50be6dbaa7328` | Administração | Consultas de profissionais e pedidos passam a carregar em blocos paginados, removendo os limites fixos de 200 e 100 registos. |
| `9c41ac438b1cb1fca0a5b194db024f1f609f93d5` | PWA | Actualização da cache para v33. |

| `f94f0fd8f13e5b8573b0e61046313edff71604ed` | Administração | Paginação também aplicada a clientes, pedidos associados, avaliações, ocorrências, custos e actividade. |
| `c85f18355fb3fefa3a5b9fbb95a2d1c8667bae0d` | Administração | Paginação aplicada a equipas, membros de equipas, profissionais aprovados, tarefas e listas de projectos. |
| `7808f50d66c6346f15e3d311588f6498b96a1250` | Administração | Históricos individuais de profissionais e clientes passam a carregar em blocos, sem limite fixo. |

| `44db4878cbf12b0da9ce29a4ebbe7b7e775973e2` | Administração | Navegação horizontal por deslize, tabelas com deslocamento próprio e ajustes de cabeçalhos e mensagens em ecrãs pequenos. |

| `d5042357316d5e28fbfe9ecfb986dd99827be158` | Administração | Mensagens de erro traduzidas para orientações práticas sobre permissões/RLS, tabelas ou colunas em falta, duplicados, relações, ligação e sessão expirada. |

## Regras de manutenção

- Trabalhar e confirmar alterações na branch `main`.
- Confirmar o commit e a execução GitHub Pages antes de anunciar uma publicação concluída.
- A existência de SQL no repositório não significa que foi aplicado no projecto Supabase.
- Não remover nem contornar consentimentos de contacto/fotografia ou políticas RLS.
- Não adicionar credenciais privadas, tokens ou chave `service_role` ao repositório.
- Registar neste histórico as próximas alterações relevantes, com commit e área afectada.

## Verificações ainda necessárias

- Testes reais de registo, aprovação e publicação com consentimentos separados.
- Testes de permissões para administrador principal, admin, operador e moderador.
- Testes de avaliações, pedidos, equipas, tarefas e clientes com RLS.
- Testes de instalação e actualização PWA em Android.
- Confirmar no Supabase quais migrações foram efectivamente executadas.



## 5 de Dezembro de 2026 — Protecção de submissões no painel
- Os formulários de edição de profissionais, acesso da equipa, clientes e início de sessão impedem submissões repetidas enquanto uma operação está em curso.
- Os botões são reactivados mesmo quando a operação falha, e os erros de rede/permissão passam a ser apresentados com diagnóstico em português.
- Não foram alteradas tabelas, políticas RLS, permissões nem autorizações de divulgação.
- Commit: `3f98c9d0598f51b0985768cbb329d431a9e94d75`.

## 5 de Dezembro de 2026 — Robustez das ocorrências administrativas
- Protegida a actualização de estado e prioridade contra cliques repetidos.
- O formulário de notas de resolução e o registo de ocorrências passaram a apresentar erros de forma controlada.
- Os botões são reactivados com `finally`, mesmo quando uma operação falha.
- Alteração aplicada em `admin/admin.js`; não altera permissões, políticas RLS nem dados existentes.

## 5 de Dezembro de 2026 — Verificações automáticas de qualidade
- Adicionado o workflow `.github/workflows/quality-checks.yml`, executado em alterações à `main`, pull requests para `main` e manualmente.
- Verifica a sintaxe de todos os ficheiros JavaScript com `node --check`.
- Valida o JSON do manifesto PWA e confirma a presença dos ficheiros essenciais da app shell.
- Estas verificações são estáticas: não substituem testes no navegador, testes reais de permissões/RLS ou validação de operações no Supabase.
- Commit do workflow: `493a605ff5124e953d028b8693bc6260e5dce48f`.

### Resultado da validação automática
- O workflow foi simplificado após a primeira definição não produzir uma execução válida.
- Execução de validação do commit `f4e8a196508d55eb4d53838f908dfbad93a051eb`: **sucesso**.
- Passaram a verificação de sintaxe dos quatro scripts principais, a leitura do manifesto JSON e a presença dos ficheiros essenciais.

### Expansão das verificações automáticas
- O workflow passou a verificar a sintaxe dos 10 ficheiros JavaScript do repositório.
- Confirma também a existência do ícone do manifesto, dos ficheiros obrigatórios e de todos os caminhos declarados na app shell do service worker.
- Execução `47530721567` no commit `4a2bf584673b88381158ad86ac28b5f858a7b82d`: **sucesso** em todas as etapas.

### Verificação de navegação interna
- O workflow também verifica se cada ligação de âncora `#...` nas páginas HTML aponta para um ID existente na própria página.
- A verificação manual do estado actual encontrou zero âncoras internas sem destino.
- Execução do workflow no commit `a92f12effbb66e398e3724e1d330fb237558cfcc`: **sucesso**.

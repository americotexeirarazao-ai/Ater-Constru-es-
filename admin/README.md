# ATER — painel e equipa administrativa

O painel está em [`/admin/`](https://americotexeirarazao-ai.github.io/Ater-Constru-es-/admin/) e utiliza a configuração Supabase partilhada em `/supabase-config.js` na raiz do repositório.

## Configuração inicial

1. Configure a Project URL e a chave publishable/anon em `supabase-config.js`.
2. Execute as migrações SQL pela ordem descrita em [`SUPABASE_SETUP.md`](../SUPABASE_SETUP.md).
3. Crie o administrador principal em **Supabase → Authentication → Users**.
4. Atribua-lhe `app_metadata.role = ater_admin`, conforme o procedimento no guia Supabase.
5. Entre no painel e teste os acessos antes de inserir dados reais.

Não configure credenciais em `admin/config.js`: o painel carrega `../supabase-config.js`. Nunca coloque a chave `service_role` no frontend.

## Funções da equipa

A estrutura de dados prevê os papéis `admin`, `operator` e `moderator`. O administrador principal mantém o controlo da autorização dos membros. Os acessos efectivos dependem da função `has_ater_permission` e das políticas RLS aplicadas no Supabase; a existência de um ecrã no painel não concede, por si só, permissão para aceder aos dados.

- **Administrador principal:** conta proprietária com `app_metadata.role = ater_admin`.
- **Admin da equipa:** membro activo com papel `admin`, conforme as permissões definidas no SQL.
- **Operador:** tarefas operacionais permitidas pela matriz SQL.
- **Moderador:** moderação permitida pela matriz SQL.

Cada membro deve ter uma conta individual. Não partilhe credenciais.

## Directório e privacidade

A aprovação de um profissional não basta para o publicar. O perfil só aparece quando está aprovado e o profissional autorizou a divulgação de contacto. A fotografia depende de consentimento separado. O painel não deve alterar esses consentimentos em nome do profissional.

## Modelo de funcionamento

A ATER facilita a ligação e organização. Cliente e profissional negoceiam directamente serviço, preço, materiais, prazos e pagamento. A ATER não recebe nem movimenta dinheiro das obras.

## Verificação antes de produção

- Testar login, logout e recuperação de sessão.
- Testar cada função com uma conta separada.
- Confirmar políticas RLS para tabelas e armazenamento.
- Testar registo, revisão, aprovação e publicação de profissionais com e sem consentimento.
- Testar pedidos, projectos, equipas, tarefas, clientes, custos e avaliações.
- Não assumir que uma área está pronta apenas por aparecer no menu: validar o fluxo completo no Supabase.

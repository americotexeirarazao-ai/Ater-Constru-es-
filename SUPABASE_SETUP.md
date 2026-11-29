# Configuração Supabase — Ater Construções

O painel de administração está em `/admin/`. Esta pasta é apenas a interface; os dados e a autenticação ficam no Supabase.

## 1. Criar o projeto
1. Crie um projeto em https://supabase.com/.
2. No projeto, abra **Project Settings → API**.
3. Copie a **Project URL** e a chave **publishable** (ou a chave legacy **anon**).
4. Edite `supabase-config.js` na raiz do repositório e substitua os dois valores de exemplo. Este ficheiro é usado pelo site público e pelo painel.

**Nunca** use a chave `service_role` no site, no GitHub ou no navegador.

## 2. Criar as tabelas e políticas
1. Abra **SQL Editor → New query**.
2. Copie todo o conteúdo de `supabase/schema.sql`.
3. Execute a consulta.
4. Confirme que as tabelas `inquiries`, `projects` e `site_services` foram criadas.

## 3. Criar o primeiro administrador
1. Em **Authentication → Users**, adicione o utilizador administrador com email e palavra-passe.
2. Abra o SQL Editor e execute, substituindo pelo email que acabou de criar:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('role', 'ater_admin')
where email = 'O-EMAIL-DO-ADMIN';
```

3. Termine e volte a iniciar sessão no painel para atualizar a sessão com o papel de administrador.
4. Em Authentication → URL Configuration, adicione `https://americotexeirarazao-ai.github.io` aos Redirect URLs, se necessário.

## 4. Abrir o painel
Depois da publicação, visite:

https://americotexeirarazao-ai.github.io/Ater-Constru-es-/admin/

## Segurança
- As políticas RLS impedem visitantes de ler pedidos ou gerir projetos.
- Apenas contas autenticadas com `app_metadata.role = ater_admin` podem consultar pedidos e gerir conteúdo.
- Os visitantes podem inserir pedidos de orçamento; não podem consultar os pedidos existentes.
- O bucket `ater-projects` é privado e reservado a administradores.
- A chave pública é concebida para estar no frontend, mas a segurança depende das políticas RLS.
- Não partilhe a service_role key. Ative proteção contra abuso/rate limits no Supabase antes de anunciar o formulário em larga escala.

## Limitações desta primeira versão
- O painel já permite iniciar sessão, consultar pedidos e adicionar projetos.
- O formulário público do site ainda precisa de ser ligado ao Supabase para gravar pedidos.
- Upload de fotografias, edição/remoção de projetos, gestão de serviços e gestão de contas serão fases seguintes.
- Antes de usar com dados reais, testar permissões com uma conta visitante e com a conta administradora.

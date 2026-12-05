# ATER Construção e Serviços

Plataforma digital que aproxima clientes e profissionais independentes da construção civil em Moçambique. A ATER começa por Maputo e zonas próximas, com possibilidade de expansão.

**Site publicado:** https://americotexeirarazao-ai.github.io/Ater-Constru-es-/

## O que já está no projecto

- Site institucional responsivo, com apresentação dos serviços e projectos.
- Registo de profissionais com perfil, especialidade, zona, experiência, disponibilidade e fotografia.
- Revisão administrativa das inscrições e directório público condicionado à aprovação **e** ao consentimento de divulgação.
- Criador de CV sem obrigar a criar conta; os dados ficam guardados localmente no dispositivo do utilizador.
- Painel administrativo com gestão de pedidos, projectos, profissionais e áreas operacionais preparadas no código.
- Integração com Supabase para autenticação e dados.
- Base PWA: manifesto e service worker para instalação nos navegadores compatíveis.

## Páginas

- [Página principal](https://americotexeirarazao-ai.github.io/Ater-Constru-es-/)
- [Criar CV gratuito](https://americotexeirarazao-ai.github.io/Ater-Constru-es-/cv.html)
- [Registo de profissionais](https://americotexeirarazao-ai.github.io/Ater-Constru-es-/professionals/)
- [Painel administrativo](https://americotexeirarazao-ai.github.io/Ater-Constru-es-/admin/)

## Como funciona o modelo ATER

A ATER divulga profissionais e facilita o contacto e a organização dos trabalhos. Cliente e profissional negoceiam directamente o serviço, preço, materiais, prazos e pagamento. Nesta fase, a ATER não recebe, guarda nem movimenta dinheiro das obras e não cobra comissão.

A aprovação de um perfil não é uma garantia de qualidade ou de execução. A publicação de dados de contacto e de fotografia depende sempre do consentimento específico do profissional.

## Configuração e publicação

1. Configure a URL e a chave pública (publishable/anon) do Supabase em `supabase-config.js`.
2. Execute as migrações pela ordem indicada em [SUPABASE_SETUP.md](SUPABASE_SETUP.md).
3. Configure utilizadores e funções administrativas conforme [admin/README.md](admin/README.md).
4. Publique pela branch `main` com GitHub Pages e confirme o resultado em **Actions**.

**Segurança:** nunca coloque a chave `service_role` no frontend ou no GitHub. A chave publishable/anon pode estar no frontend; as políticas RLS do Supabase devem proteger os dados.

## Instalação no telemóvel

Em Android, abra o site no Chrome e use **Instalar app** ou **Adicionar ao ecrã principal**, quando disponível. No iPhone, use Safari → Partilhar → Adicionar ao ecrã principal. A disponibilidade depende do navegador e dos requisitos PWA. Teste a instalação num dispositivo real depois da publicação.

## Estado e limitações importantes

O código no GitHub não significa, por si só, que todas as migrações já foram executadas no Supabase ou que todos os fluxos foram testados com contas reais. A submissão de formulários e o acesso ao painel precisam de ligação à Internet e de configuração válida do Supabase.

As áreas operacionais devem ser verificadas com os papéis e políticas RLS antes de serem usadas com dados reais. O projecto ainda precisa de testes de ponta a ponta em Android, iPhone e computador; não existe actualmente uma suite automatizada de testes no repositório.

## Documentação completa do projecto

O dossier [docs/PROJECTO-ATER.md](docs/PROJECTO-ATER.md) reúne a visão e as decisões acordadas, o modelo de funcionamento, as funcionalidades implementadas, as regras de privacidade, a estrutura técnica, a ordem das migrações e as prioridades seguintes. Consulte também [SUPABASE_SETUP.md](SUPABASE_SETUP.md) para configurar o backend e [admin/README.md](admin/README.md) para o painel.

O [histórico de implementação](docs/HISTORICO-IMPLEMENTACAO.md) regista os principais commits e melhorias já realizadas.

A [auditoria técnica](docs/AUDITORIA-TECNICA.md) regista controlos confirmados no código, riscos e testes ainda necessários.

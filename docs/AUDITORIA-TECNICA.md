# Auditoria técnica — ATER

**Data:** 5 de Dezembro de 2026  
**Âmbito:** leitura estática dos ficheiros existentes na branch `main`.  
**Limite:** esta auditoria não teve acesso ao estado interno do projecto Supabase, aos dados reais, nem a uma sessão autenticada do painel. Não é um teste de penetração nem uma certificação de segurança.

## Resultado geral

A arquitectura contém controlos importantes: RLS nas tabelas operacionais, submissão pública de inscrições apenas em estado pendente, vista pública condicionada por aprovação e consentimento, convites de avaliação com token de utilização única e separação de funções administrativas.

Há pontos que precisam de validação no Supabase real antes de considerar o sistema pronto para utilização alargada.

## Controlos confirmados no código

1. **Inscrições profissionais:** a política pública permite inserir registos com `status = 'pending'` e `consent_data = true`; não existe política de leitura pública directa da tabela privada `professionals` no ficheiro base.
2. **Directório:** a vista `public_professionals` exige `status = 'approved'` e `consent_contact_public = true`; a fotografia é devolvida apenas quando `consent_photo_public = true`.
3. **Equipa:** a função `has_ater_permission` aplica permissões por papel e a gestão de membros está reservada à conta proprietária com `app_metadata.role = 'ater_admin'`.
4. **Avaliações:** a submissão é feita por convite; a base guarda o hash SHA-256 do token, o convite expira e só pode ser utilizado uma vez; novas avaliações ficam pendentes de moderação.
5. **Custos:** a tabela de custos descreve estimativas e custos informativos, sem criar processamento de pagamentos.
6. **Galeria:** as políticas de gestão de imagens exigem autenticação e permissão de actualização de projectos.

## Riscos e validações pendentes

### 1. Upload público de fotografias de profissionais

A migração `professionals-profile-cv.sql` cria o bucket `ater-professional-photos` como público e permite INSERT de objectos para `anon` e `authenticated`, verificando bucket e extensão. O limite de tamanho e MIME é definido no bucket.

**Risco:** qualquer visitante pode tentar enviar muitos ficheiros válidos. A política actual não implementa quota por pessoa, CAPTCHA ou limitação de frequência.

**Acção recomendada:** antes de divulgação em grande escala, implementar controlo anti-abuso (por exemplo, CAPTCHA validado no servidor/Edge Function e limites de frequência), rever a política de armazenamento e monitorizar utilização. Não remover o upload público sem substituir o fluxo de inscrição.

### 2. Estado real das migrações e políticas

A leitura do repositório não confirma quais scripts foram executados no projecto Supabase ligado.

**Acção:** comparar o estado real do esquema e das políticas com os ficheiros SQL; testar com sessão anónima, administrador principal, admin de equipa, operador e moderador. Não executar novamente todas as migrações cegamente.

### 3. Directório público e consentimento

Testar quatro combinações: não aprovado; aprovado sem consentimento de contacto; aprovado com consentimento de contacto mas sem consentimento de fotografia; aprovado com ambos os consentimentos. Confirmar que telefone e fotografia só aparecem nos casos autorizados.

### 4. Paginação e contagens no painel

**Estado do código actualizado:** a paginação por blocos foi aplicada às listas principais do painel, incluindo profissionais, pedidos, clientes, avaliações, ocorrências, custos, actividade, equipas, membros, tarefas, projectos e históricos individuais.

**Validação pendente:** testar com mais registos do que o tamanho de cada bloco, confirmar que não há duplicados nem omissões entre páginas e verificar se os resumos apresentam totais globais ou apenas os registos efectivamente carregados. A leitura estática não comprova o comportamento com dados reais do Supabase.

### 5. Testes ponta a ponta

Ainda é necessário testar:
- inscrição, upload e erros de rede;
- aprovação, rejeição, suspensão e publicação;
- gestão de equipas e permissões;
- pedidos, clientes, tarefas, custos e ocorrências;
- convite, submissão e moderação de avaliações;
- instalação e actualização PWA em Android.

 
### 6. Informação pública de privacidade e condições de utilização

Os formulários incluem consentimentos, e a documentação interna descreve a utilização dos dados. Contudo, a navegação pública não contém ainda uma página autónoma de aviso de privacidade nem condições de utilização acessíveis a partir do rodapé.

**Acção:** preparar e publicar esses textos depois de confirmar a identificação/contacto do responsável pela ATER, os prazos de conservação, o procedimento para pedidos de acesso/correcção/apagamento e os canais de contacto. Não inventar dados de contacto nem afirmar conformidade legal sem revisão adequada.

## Plano de correcção por prioridade

| Prioridade | Trabalho |
|---|---|
| Alta | Validar políticas RLS e papéis no Supabase real. |
| Alta | Implementar mitigação anti-abuso para upload público. |
| Alta | Testar consentimentos e publicação do directório. |
| Média | Paginação e contagens exactas no painel. |
| Média | Testes ponta a ponta e registo dos resultados. |
| Média | Rever mensagens de erro e acessibilidade dos formulários. |

## Registo de integridade

- Esta auditoria foi feita por leitura do código em `main`.
- Não foram alteradas políticas RLS nem permissões do Supabase nesta auditoria.
- Não foi executada qualquer migração SQL.
- Os riscos acima são pontos a validar, não prova de exploração ou incidente.
- As próximas alterações devem preservar o consentimento, a privacidade e o modelo da ATER: cliente e profissional negociam e pagam directamente entre si.


## Verificação adicional — diagnóstico Supabase

Foi acrescentado `supabase/ater-validation.sql`, um diagnóstico somente de leitura para executar no SQL Editor depois das migrações. Verifica a existência das tabelas, estado de RLS, presença de políticas, vistas públicas, buckets de armazenamento e função de permissões. O guia `SUPABASE_SETUP.md` explica como interpretar os estados `OK`, `FALTA` e `ATENÇÃO`.

**Limite:** o ficheiro foi revisto estaticamente, mas ainda não foi executado no projecto Supabase real. Um resultado `OK` confirma estrutura e presença de políticas, não a correcção funcional de cada permissão.


## 5 de Dezembro de 2026 — Upload protegido de fotografias

Foi preparada uma via de upload por Edge Function para substituir o upload directo do navegador:
- a migração `professional-photo-upload-security.sql` remove a política pública antiga de INSERT no bucket e cria limitação de três uploads por hora por hash de IP;
- a função `upload-professional-photo` valida a origem, o desafio Cloudflare Turnstile, o tamanho máximo de 3 MB, o MIME declarado e a assinatura binária JPEG/PNG/WEBP;
- a função usa credenciais de servidor e devolve apenas o URL público do objecto;
- o formulário deixa de aceitar URL externo como forma de contornar a verificação.

**Estado:** código e migração enviados para `main`; ainda não implantados nem executados no projecto Supabase real. É obrigatório configurar Turnstile e secrets, executar a migração e publicar a Edge Function antes de aceitar fotografias. Até lá, inscrições sem fotografia continuam possíveis e o envio de fotografias fica bloqueado por desenho.

**Risco residual:** a inscrição do perfil continua a usar INSERT público protegido por RLS e validações de campos, mas ainda não tem rate limit/Turnstile próprio. Deve ser tratada numa etapa adicional antes de divulgação em grande escala.

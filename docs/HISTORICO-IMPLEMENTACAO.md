[object Object]

## 5 de Dezembro de 2026 — Diagnóstico do backend Supabase
- Criado `supabase/ater-validation.sql`, uma consulta somente de leitura para verificar tabelas, RLS, políticas, vistas, buckets e função de permissões.
- Actualizado `SUPABASE_SETUP.md` com instruções e interpretação dos resultados.
- O diagnóstico não executa migrações nem altera dados. Ainda precisa de ser executado no projecto Supabase real.


## 5 de Dezembro de 2026 — Protecção do upload público de fotografias
- Adicionada Edge Function `supabase/functions/upload-professional-photo/index.ts` com validação Cloudflare Turnstile, origem permitida, tamanho, MIME e assinatura real do ficheiro.
- Adicionada migração `supabase/professional-photo-upload-security.sql` para remover o INSERT público directo no bucket e limitar a três envios por hora por hash de IP.
- Adicionada configuração `supabase/config.toml` para a função validar os seus próprios controlos sem verificação JWT automática.
- O formulário de inscrição passou a enviar a fotografia pela função e deixou de aceitar URL externa que contornasse a validação.
- Documentados os passos de configuração das chaves e implantação no `SUPABASE_SETUP.md`.
- **Pendente de activação real:** configurar chaves Turnstile/secrets, executar a migração e publicar a função no projecto Supabase. Não foi possível afirmar que o backend está protegido até esses passos serem executados e testados.

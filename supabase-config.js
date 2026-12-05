// Configuração pública do Supabase para o site e o painel.
// A chave publishable/anon é destinada ao frontend; as políticas RLS protegem os dados.
// NUNCA coloque aqui a service_role key.
window.ATER_SUPABASE_URL = "https://neqkpdgcmjxqmvriiyag.supabase.co";
window.ATER_SUPABASE_ANON_KEY = "sb_publishable_j6uUWAroEstO9T6LOnb8Xw_4Zv9ZOap";

// Cloudflare Turnstile: chave pública do widget. Substituir após registar o hostname.
// A chave secreta fica apenas nos secrets da Edge Function.
window.ATER_TURNSTILE_SITE_KEY = "CONFIGURE_TURNSTILE_SITE_KEY";
window.ATER_TURNSTILE_WIDGET_ID = null;

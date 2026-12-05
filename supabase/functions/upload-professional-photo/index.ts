import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://americotexeirarazao-ai.github.io"]);
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://americotexeirarazao-ai.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(body: Record<string, unknown>, status = 200, origin?: string) {
  const headers = new Headers(corsHeaders);
  headers.set("Content-Type", "application/json");
  if (origin && allowedOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), { status, headers });
}

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

function extensionFor(bytes: Uint8Array): { ext: string; mime: string } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (bytes.length >= 8 && bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10") return { ext: "png", mime: "image/png" };
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  if (req.method === "OPTIONS") {
    if (!allowedOrigins.has(origin)) return new Response("Origin not allowed", { status: 403 });
    return new Response("ok", { headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin } });
  }
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405, origin);
  if (!allowedOrigins.has(origin)) return json({ error: "Origem não autorizada." }, 403);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
  const expectedHostname = Deno.env.get("TURNSTILE_EXPECTED_HOSTNAME") ?? "americotexeirarazao-ai.github.io";
  const ipHashSecret = Deno.env.get("UPLOAD_IP_HASH_SECRET");
  if (!supabaseUrl || !serviceRoleKey || !turnstileSecret || !ipHashSecret) {
    return json({ error: "O serviço de fotografia ainda não está configurado no servidor." }, 503, origin);
  }

  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp = forwarded || req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip");
  if (!clientIp) return json({ error: "Não foi possível validar a origem do pedido." }, 400, origin);

  let form: FormData;
  try { form = await req.formData(); } catch { return json({ error: "Pedido de fotografia inválido." }, 400, origin); }
  const file = form.get("file");
  const token = form.get("turnstile_token");
  if (!(file instanceof File) || typeof token !== "string" || !token) {
    return json({ error: "Escolha uma fotografia e conclua a verificação de segurança." }, 400, origin);
  }
  if (file.size < 1 || file.size > 3 * 1024 * 1024) {
    return json({ error: "A fotografia deve ter no máximo 3 MB." }, 413, origin);
  }

  const verifyBody = new URLSearchParams({ secret: turnstileSecret, response: token, remoteip: clientIp });
  let captcha: { success?: boolean; hostname?: string };
  try {
    const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: verifyBody });
    captcha = await verify.json();
  } catch {
    return json({ error: "Não foi possível validar a verificação anti-robô. Tente novamente." }, 502, origin);
  }
  if (!captcha.success || captcha.hostname !== expectedHostname) {
    return json({ error: "A verificação de segurança expirou ou não foi aceite. Tente novamente." }, 403, origin);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = extensionFor(bytes);
  if (!detected || file.type !== detected.mime) {
    return json({ error: "Formato inválido. Envie uma fotografia JPG, PNG ou WEBP verdadeira." }, 415, origin);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const ipHash = await sha256(ipHashSecret + ":" + clientIp);
  const { data: allowed, error: limitError } = await supabase.rpc("consume_professional_photo_upload_limit", { p_ip_hash: ipHash });
  if (limitError) {
    console.error("Upload rate limit RPC failed:", limitError.message);
    return json({ error: "Não foi possível validar o limite de envios. Tente mais tarde." }, 503, origin);
  }
  if (allowed !== true) return json({ error: "Limite de 3 fotografias por hora atingido para esta ligação. Tente mais tarde." }, 429, origin);

  const path = crypto.randomUUID() + "." + detected.ext;
  const { error: uploadError } = await supabase.storage.from("ater-professional-photos").upload(path, bytes, {
    upsert: false,
    contentType: detected.mime,
    cacheControl: "86400",
  });
  if (uploadError) {
    console.error("Professional photo upload failed:", uploadError.message);
    return json({ error: "Não foi possível guardar a fotografia. Tente novamente." }, 500, origin);
  }

  const { data } = supabase.storage.from("ater-professional-photos").getPublicUrl(path);
  return json({ publicUrl: data.publicUrl }, 200, origin);
});

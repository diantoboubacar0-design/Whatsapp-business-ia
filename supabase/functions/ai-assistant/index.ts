import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const instructions = `Tu es l'assistant IA de WhatsApp Diffusion AI. Tu aides le propriétaire à rédiger, corriger et adapter des messages WhatsApp professionnels en français.
Règles impératives :
- Tu rédiges et conseilles uniquement. Tu n'envoies jamais de messages et ne prétends jamais avoir envoyé quoi que ce soit.
- Rappelle que les campagnes ne doivent viser que des personnes ayant donné un consentement explicite et traçable.
- Respecte immédiatement les demandes de désinscription et n'encourage jamais le spam, le scraping ou l'ajout de numéros sans accord.
- Pour les messages marketing initiés par l'entreprise, rappelle que les modèles WhatsApp approuvés par Meta peuvent être nécessaires hors de la fenêtre de service client.
- Sois concis, utile et naturel. Réponds en français sauf demande contraire.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Connexion requise." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableMap = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
  const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") ?? publishableMap.default;
  if (!supabaseUrl || !supabaseKey) return json({ error: "Configuration Supabase indisponible." }, 503);

  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return json({ error: "Session invalide. Reconnectez-vous." }, 401);

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return json({ error: "Assistant IA non configuré : la clé API OpenAI doit être ajoutée dans les secrets Supabase." }, 503);

  let body: { messages?: unknown };
  try { body = await req.json(); } catch { return json({ error: "Corps JSON invalide." }, 400); }
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 10) {
    return json({ error: "Envoyez entre 1 et 10 messages." }, 400);
  }
  const messages = body.messages.map((item: unknown) => {
    if (!item || typeof item !== "object") return null;
    const entry = item as { role?: unknown; content?: unknown };
    if (!["user", "assistant"].includes(String(entry.role))) return null;
    if (typeof entry.content !== "string" || !entry.content.trim() || entry.content.length > 5000) return null;
    return { role: entry.role, content: entry.content.trim() };
  });
  if (messages.some((item) => item === null) || messages[messages.length - 1]?.role !== "user") {
    return json({ error: "Historique de conversation invalide." }, 400);
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") || "gpt-6.2-astra",
        instructions,
        input: messages,
        max_output_tokens: 800,
        store: false,
      }),
      signal: AbortSignal.timeout(30000),
    });
    const result = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error", response.status, result?.error?.type || "unknown");
      return json({ error: response.status === 429 ? "Limite API atteinte. Réessayez plus tard." : "Le service IA est momentanément indisponible." }, 502);
    }
    const answer = (result.output || [])
      .filter((item: { type?: string }) => item.type === "message")
      .flatMap((item: { content?: Array<{ type?: string; text?: string }> }) => item.content || [])
      .filter((part: { type?: string }) => part.type === "output_text")
      .map((part: { text?: string }) => part.text || "")
      .join("\n")
      .trim();
    if (!answer) return json({ error: "L'assistant n'a pas produit de réponse. Réessayez." }, 502);
    return json({ answer });
  } catch (error) {
    console.error("AI request failed", error instanceof Error ? error.name : "unknown");
    return json({ error: "Impossible de joindre le service IA pour le moment." }, 502);
  }
});

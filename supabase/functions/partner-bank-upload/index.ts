// partner-bank-upload : autorise le dépôt de l'attestation bancaire d'un partenaire CONNECTÉ, dans son
// dossier du stockage privé (partner-contracts). Jamais par le lien. Refusé si ses coordonnées bancaires
// sont déjà enregistrées. Seuls les admins peuvent relire le fichier.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { partnerCorsHeaders } from "../_shared/partner/email.ts";

const BUCKET = "partner-contracts";
const EXTENSIONS = new Set(["pdf", "jpg", "jpeg", "png"]);
const MAX_FILES = 10;

Deno.serve(async (req: Request) => {
  const corsHeaders = partnerCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = (payload: unknown, status = 200) =>
    new Response(JSON.stringify(payload), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return json({ error: "login_required" }, 401);

    const body = await req.json().catch(() => ({}));
    const extension = String(body.extension ?? "").toLowerCase();
    if (!EXTENSIONS.has(extension)) return json({ error: "invalid_type" });

    const { data: link } = await supabase
      .from("provider_users")
      .select("provider_id, providers(status, bank_submitted_at)")
      .eq("user_id", user.id)
      .maybeSingle();
    const provider = link?.providers as { status: string; bank_submitted_at: string | null } | null;
    if (!link || !provider || provider.status === "arrete") return json({ error: "not_partner" }, 403);
    if (provider.bank_submitted_at) return json({ error: "bank_locked" });

    const folder = `bank/${link.provider_id}`;
    const { data: existing } = await supabase.storage.from(BUCKET).list(folder, { limit: MAX_FILES });
    if ((existing?.length ?? 0) >= MAX_FILES) return json({ error: "too_many" });

    const path = `${folder}/${crypto.randomUUID()}.${extension}`;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("Adresse d'envoi indisponible");
    return json({ path, upload_token: data.token });
  } catch (err) {
    console.error("partner-bank-upload error:", err);
    return json({ error: "internal" }, 500);
  }
});

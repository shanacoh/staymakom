// partner-photo-upload : autorise le dépôt d'UNE photo par un partenaire sans compte (lien personnel) ou
// par la personne à qui il a transféré son lien de dépôt. Renvoie une adresse d'envoi à usage unique,
// dans le dossier du prestataire seulement. La photo ne paraît nulle part tant que l'équipe ne l'a pas
// acceptée dans « Modifications demandées ».

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { partnerCorsHeaders } from "../_shared/partner/email.ts";

const BUCKET = "experience-images";
const TOKEN_PATTERN = /^[a-f0-9]{48,64}$/;
const EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif", "avif"]);
// Garde-fou : au-delà, l'équipe doit d'abord trier ce qui est déjà arrivé.
const MAX_FILES = 200;

Deno.serve(async (req: Request) => {
  const corsHeaders = partnerCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  const json = (payload: unknown) =>
    new Response(JSON.stringify(payload), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" });

  try {
    const body = await req.json().catch(() => ({}));
    const token = String(body.token ?? "");
    const extension = String(body.extension ?? "").toLowerCase();
    if (!TOKEN_PATTERN.test(token)) return json({ error: "invalid_link" });
    if (!EXTENSIONS.has(extension)) return json({ error: "invalid_type" });

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    // Le lien personnel, sinon le lien de dépôt.
    const { data: direct } = await supabase.from("providers").select("id, status").eq("partner_link_token", token).maybeSingle();
    let provider = direct as { id: string; status: string } | null;
    if (!provider) {
      const { data: request } = await supabase.from("partner_photo_requests").select("providers(id, status)").eq("token", token).maybeSingle();
      provider = (request?.providers ?? null) as { id: string; status: string } | null;
    }
    if (!provider || provider.status === "arrete") return json({ error: "invalid_link" });

    const folder = `partner-proposals/${provider.id}`;
    const { data: existing } = await supabase.storage.from(BUCKET).list(folder, { limit: MAX_FILES });
    if ((existing?.length ?? 0) >= MAX_FILES) return json({ error: "too_many" });

    const path = `${folder}/${crypto.randomUUID()}.${extension}`;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("Adresse d'envoi indisponible");
    return json({ path, upload_token: data.token, url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl });
  } catch (err) {
    console.error("partner-photo-upload error:", err);
    return json({ error: "internal" });
  }
});

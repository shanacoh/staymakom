// partner-sign-code : le code à usage unique pour signer son contrat depuis le lien personnel.
//
// Appelable sans être connecté, avec le jeton du lien. Le lien seul ne permet jamais de signer : il
// faut aussi recevoir le code. Garde-fous :
//  - le code ne part QUE vers l'email enregistré sur la fiche du partenaire. Si la fiche n'en a aucun,
//    le partenaire le saisit une fois : il est enregistré sur sa fiche et l'équipe est prévenue ;
//  - un envoi par minute au plus ;
//  - la signature se fait ensuite avec une vraie session (la base vérifie qui signe).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { partnerCorsHeaders, partnerLang, renderPartnerEmail, sendPartnerEmail, PARTNER_SITE_URL } from "../_shared/partner/email.ts";
import { ensurePartnerAccount, sendPartnerSignCodeEmail } from "../_shared/partner/access.ts";
import { teamRecipients } from "../_shared/partner/team.ts";

const MIN_DELAY_MS = 60 * 1000;
const EMAIL_PATTERN = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const TOKEN_PATTERN = /^[a-f0-9]{48,64}$/;

// deno-lint-ignore no-explicit-any
async function warnTeam(supabase: any, provider: { id: string; name: string }, email: string) {
  const team = await teamRecipients(supabase);
  if (team.length === 0) return;
  // Email interne : même habillage, en français, vers la fiche du back-office.
  const html = renderPartnerEmail({
    lang: "fr",
    eyebrow: "Back-office",
    banner: "Email ajouté par un partenaire",
    bannerSub: provider.name,
    intro: "Sa fiche n'avait pas d'email. Il vient de le saisir depuis son lien pour recevoir son code de signature. Vérifie que c'est bien la bonne personne.",
    rows: [{ label: "Email", value: email }],
    cta: { label: "Ouvrir la fiche", url: `${PARTNER_SITE_URL}/admin/partenaires/${provider.id}` },
    contact: "Message automatique de l'espace partenaire.",
  });
  await sendPartnerEmail(team, `[Back-office] ${provider.name} a ajouté son email`, html);
}

Deno.serve(async (req: Request) => {
  const corsHeaders = partnerCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Toujours 200 : l'écran lit `error` (code court) pour afficher le bon message dans sa langue.
  const json = (payload: unknown) =>
    new Response(JSON.stringify(payload), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "method" });

  try {
    const body = await req.json().catch(() => ({}));
    const token = String(body.token ?? "");
    if (!TOKEN_PATTERN.test(token)) return json({ error: "invalid_link" });

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: provider } = await supabase
      .from("providers")
      .select("id, name, email, language, contact_name, status")
      .eq("partner_link_token", token)
      .maybeSingle();
    if (!provider || provider.status === "arrete") return json({ error: "invalid_link" });

    const onFile = String(provider.email ?? "").trim().toLowerCase();
    let email = onFile;
    if (!email) {
      const { data: users } = await supabase.from("provider_users").select("email").eq("provider_id", provider.id).order("invited_at").limit(1);
      email = String(users?.[0]?.email ?? "").trim().toLowerCase();
    }
    const typed = !email;
    if (typed) email = String(body.email ?? "").trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email) || email.length > 200) return json({ error: "email_required" });

    // Une adresse simplement saisie ne doit pas transformer le compte de quelqu'un d'autre (un client,
    // par exemple) en compte partenaire : dans ce cas c'est l'équipe qui renseigne la fiche.
    if (typed) {
      const { data: existingId, error } = await supabase.rpc("admin_find_user_id_by_email", { p_email: email });
      if (error) throw error;
      if (existingId) return json({ error: "existing_account" });
    }

    const account = await ensurePartnerAccount(supabase, provider, email, null);
    if ("refusal" in account) return json({ error: account.refusal });

    if (typed) {
      // Seulement si la fiche n'a toujours pas d'email (deux onglets ouverts, par exemple).
      const { data: saved } = await supabase.from("providers").update({ email }).eq("id", provider.id)
        .or("email.is.null,email.eq.").select("id");
      if (saved && saved.length > 0) await warnTeam(supabase, provider, email).catch((e) => console.error("warnTeam:", e));
    }

    // Un code par minute : on « prend » le droit d'envoyer seulement si le dernier est assez ancien.
    const now = new Date();
    const threshold = new Date(now.getTime() - MIN_DELAY_MS).toISOString();
    const { data: claimed } = await supabase
      .from("provider_users")
      .update({ last_link_sent_at: now.toISOString() })
      .eq("user_id", account.userId)
      .or(`last_link_sent_at.is.null,last_link_sent_at.lt.${threshold}`)
      .select("id");
    if (!claimed || claimed.length === 0) return json({ success: true, email, already_sent: true });

    const sent = await sendPartnerSignCodeEmail(supabase, {
      email,
      lang: partnerLang(body.lang ?? provider.language),
      providerName: provider.name,
      contactName: provider.contact_name,
    });
    if (!sent.ok) {
      await supabase.from("provider_users").update({ last_link_sent_at: null }).eq("user_id", account.userId);
      console.error("partner-sign-code: envoi impossible", sent.details);
      return json({ error: "not_sent" });
    }
    return json({ success: true, email });
  } catch (err) {
    console.error("partner-sign-code error:", err);
    return json({ error: "internal" });
  }
});

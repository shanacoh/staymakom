// partner-notify — les emails déclenchés par la base pour l'espace partenaire.
//
// Appelée uniquement par la base (elle présente le secret rangé dans son coffre), jamais par un
// navigateur. Quatre événements :
//  - proposal_created : un prestataire a envoyé une proposition → email à l'équipe ;
//  - terms_accepted   : un prestataire a accepté les conditions → email à l'équipe ;
//  - booking_paid     : une réservation vient de passer payée et le prestataire n'a pas encore été
//                       prévenu → email au prestataire (filet pour les paiements confirmés en retard ;
//                       d'habitude il part avec la confirmation du client) ;
//  - booking_cancelled : une réservation annoncée à un prestataire est annulée → email au prestataire ;
//  - page_validated   : un prestataire a validé sa page → email à l'équipe, qui valide et met en ligne ;
//  - bank_details     : un prestataire a saisi ses coordonnées bancaires → email à l'équipe (sans le numéro) ;
//  - rules_changed    : un prestataire a modifié ses règles (groupe, âge, délai, jours, annulation...)
//                       → email à l'équipe (elles sont déjà appliquées sur la fiche).
//
// Les deux emails à l'équipe sont internes : ils reprennent quand même l'habillage commun.
// `preview` : envoie un exemple de chaque email prestataire à l'adresse d'un admin, sans rien lire ni écrire.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { isAdminEmail, isInternalCron } from "../_shared/internal-auth.ts";
import { PARTNER_SITE_URL, partnerLang, renderPartnerEmail, sendPartnerEmail } from "../_shared/partner/email.ts";
import { buildBookingNotice, notifyProviderOfBooking } from "../_shared/partner/booking-notice.ts";

const TEAM_EMAIL = Deno.env.get("PARTNER_TEAM_EMAIL") || "shana@staymakom.com";

const PROPOSAL_TYPE_LABELS: Record<string, string> = {
  text: "Textes",
  photos: "Photos",
  price: "Prix fournisseur",
  practical_info: "Infos pratiques",
  new_experience: "Nouvelle expérience",
  note: "Demande de modification",
};

const RULE_LABELS: Record<string, string> = {
  min_party: "Minimum de personnes",
  max_party: "Maximum de personnes",
  min_age: "Âge minimum",
  lead_time_days: "Délai de réservation (jours)",
  available_days: "Jours ouverts (1 = lundi ... 7 = dimanche)",
  private_groups_only: "Groupes privés uniquement",
  know_before_you_go: "Ce que le client doit savoir",
  free_cancellation_hours: "Annulation gratuite jusqu'à (heures avant)",
};

const shownValue = (value: unknown) =>
  value === null || value === undefined || value === "" ? "vide" : Array.isArray(value) ? value.join(", ") : String(value);

// deno-lint-ignore no-explicit-any
async function notifyRulesChanged(supabase: any, id: string) {
  const { data: entry } = await supabase
    .from("partner_activity_log")
    .select("id, provider_id, experience_id, before, after, via_link, created_at, providers(name), standalone_experiences(title, title_fr)")
    .eq("id", id)
    .maybeSingle();
  if (!entry) return { sent: false, reason: "not_found" };
  const providerName = (entry.providers as { name: string } | null)?.name ?? "Un prestataire";
  const experience = (entry.standalone_experiences ?? entry.experiences2) as { title: string | null; title_fr: string | null } | null;
  const after = (entry.after ?? {}) as Record<string, unknown>;
  const before = (entry.before ?? {}) as Record<string, unknown>;
  const html = renderPartnerEmail({
    lang: "fr",
    eyebrow: "Back-office",
    banner: "Règles partenaire modifiées",
    bannerSub: "Déjà appliquées sur la fiche",
    intro: `${providerName} a modifié ses règles${entry.via_link ? " depuis son lien partenaire" : ""}. Elles limitent déjà ce que le client peut choisir. Un changement d'annulation ne vaut que pour les nouvelles réservations.`,
    rows: [
      { label: "Expérience", value: experience?.title_fr || experience?.title || "" },
      ...Object.keys(after).map((key) => ({ label: RULE_LABELS[key] ?? key, value: `${shownValue(before[key])} → ${shownValue(after[key])}` })),
    ],
    cta: { label: "Ouvrir la fiche prestataire", url: `${PARTNER_SITE_URL}/admin/partenaires/${entry.provider_id}` },
    contact: "Email interne envoyé par l'espace partenaire.",
  });
  const sent = await sendPartnerEmail([TEAM_EMAIL], `Règles modifiées : ${providerName}`, html);
  return { sent: sent.ok };
}

const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });

// deno-lint-ignore no-explicit-any
async function notifyProposalCreated(supabase: any, id: string) {
  const { data: proposal } = await supabase
    .from("partner_proposals")
    .select("id, proposal_type, section, via_link, proposed, note, providers(name), standalone_experiences!partner_proposals_experience_id_fkey(title, title_fr), hotels2(name), experiences2(title, title_fr)")
    .eq("id", id)
    .maybeSingle();
  if (!proposal) return { sent: false, reason: "not_found" };

  const experience = (proposal.standalone_experiences ?? proposal.experiences2) as { title: string | null; title_fr: string | null } | null;
  const providerName = (proposal.providers as { name: string } | null)?.name ?? "Un prestataire";
  const typeLabel = PROPOSAL_TYPE_LABELS[proposal.proposal_type] ?? proposal.proposal_type;
  const hotel = proposal.hotels2 as { name: string | null } | null;
  const subjectTitle = proposal.proposal_type === "new_experience"
    ? String(proposal.proposed?.title ?? "")
    : (experience?.title_fr || experience?.title || hotel?.name || "");

  const html = renderPartnerEmail({
    lang: "fr",
    eyebrow: "Back-office",
    banner: "Nouvelle proposition partenaire",
    bannerSub: "À valider avant toute mise en ligne",
    intro: `${providerName} vient d'envoyer une proposition. Rien n'est modifié sur le site tant qu'elle n'est pas acceptée.`,
    rows: [
      { label: "Prestataire", value: providerName },
      { label: "Type", value: typeLabel },
      { label: proposal.proposal_type === "new_experience" ? "Titre proposé" : hotel ? "Hôtel" : "Expérience", value: subjectTitle },
      { label: "Section", value: proposal.section ?? "" },
      { label: "Envoyée", value: proposal.via_link ? "depuis le lien partenaire (sans compte)" : "" },
      { label: "Message du prestataire", value: proposal.note ?? "" },
    ],
    cta: { label: "Voir la proposition", url: `${PARTNER_SITE_URL}/admin/partenaires/propositions?tab=requests` },
    contact: "Email interne envoyé par l'espace partenaire.",
  });
  const sent = await sendPartnerEmail([TEAM_EMAIL], `Proposition partenaire : ${providerName} (${typeLabel})`, html);
  return { sent: sent.ok };
}

// deno-lint-ignore no-explicit-any
async function notifyTermsAccepted(supabase: any, id: string) {
  const { data: acceptance } = await supabase
    .from("partner_terms_acceptances")
    .select("id, provider_id, version, signer_name, accepted_at, providers(name)")
    .eq("id", id)
    .maybeSingle();
  if (!acceptance) return { sent: false, reason: "not_found" };

  const providerName = (acceptance.providers as { name: string } | null)?.name ?? "Un prestataire";
  const acceptedAt = new Date(acceptance.accepted_at).toLocaleString("fr-FR", {
    timeZone: "Asia/Jerusalem", dateStyle: "long", timeStyle: "short",
  });
  const html = renderPartnerEmail({
    lang: "fr",
    eyebrow: "Back-office",
    banner: "Conditions partenaires acceptées",
    intro: `${providerName} a accepté les conditions partenaires en ligne.`,
    rows: [
      { label: "Prestataire", value: providerName },
      { label: "Version", value: String(acceptance.version) },
      { label: "Signataire", value: acceptance.signer_name },
      { label: "Date (heure d'Israël)", value: acceptedAt },
    ],
    cta: { label: "Ouvrir la fiche", url: `${PARTNER_SITE_URL}/admin/partenaires/${acceptance.provider_id}` },
    contact: "Email interne envoyé par l'espace partenaire.",
  });
  const sent = await sendPartnerEmail([TEAM_EMAIL], `Conditions acceptées : ${providerName}`, html);
  return { sent: sent.ok };
}

// deno-lint-ignore no-explicit-any
async function notifyActivity(supabase: any, id: string, kind: "page_validated" | "bank_details") {
  const { data: entry } = await supabase
    .from("partner_activity_log")
    .select("id, provider_id, after, providers(name), standalone_experiences(title, title_fr), hotels2(name), experiences2(title, title_fr)")
    .eq("id", id)
    .maybeSingle();
  if (!entry) return { sent: false, reason: "not_found" };
  const providerName = (entry.providers as { name: string } | null)?.name ?? "Un prestataire";
  const experience = (entry.standalone_experiences ?? entry.experiences2) as { title: string | null; title_fr: string | null } | null;
  const hotel = entry.hotels2 as { name: string | null } | null;
  const page = kind === "page_validated";
  const after = (entry.after ?? {}) as Record<string, unknown>;
  const html = renderPartnerEmail({
    lang: "fr",
    eyebrow: "Back-office",
    banner: page ? "Page validée par le partenaire" : "Coordonnées bancaires reçues",
    bannerSub: page ? "À toi de valider, puis de mettre en ligne" : "À vérifier avant le premier versement",
    intro: page
      ? `${providerName} a validé sa page et s'est engagé à tenir son calendrier à jour. Rien n'est publié tant que tu ne le fais pas.`
      : `${providerName} a saisi ses coordonnées bancaires. Elles sont verrouillées : seule l'équipe peut rouvrir la saisie. Le numéro de compte n'est visible que sur sa fiche.`,
    rows: page
      ? [{ label: hotel ? "Hôtel" : "Expérience", value: experience?.title_fr || experience?.title || hotel?.name || "" }]
      : [{ label: "Banque", value: String(after.bank ?? "") }, { label: "Attestation bancaire", value: after.confirmation ? "jointe" : "non jointe" }],
    cta: { label: "Ouvrir la fiche prestataire", url: `${PARTNER_SITE_URL}/admin/partenaires/${entry.provider_id}` },
    contact: "Email interne envoyé par l'espace partenaire.",
  });
  const sent = await sendPartnerEmail([TEAM_EMAIL], `${page ? "Page validée" : "Coordonnées bancaires"} : ${providerName}`, html);
  return { sent: sent.ok };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    if (!(await isInternalCron(req, supabase))) return json({ error: "Forbidden" }, 403);

    const body = await req.json().catch(() => ({}));

    if (body.event === "preview") {
      if (typeof body.to !== "string" || !(await isAdminEmail(supabase, body.to))) return json({ error: "Forbidden" }, 403);
      const lang = partnerLang(body.lang);
      const inOneWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const sample = {
        experienceTitle: lang === "fr" ? "Matin en cuisine à Tel Aviv" : lang === "he" ? "בוקר במטבח תל אביבי" : "A morning in a Tel Aviv kitchen",
        bookingDate: inOneWeek,
        timeSlot: "10:00",
        adults: 2,
        children: 1,
        customerName: "Dana Levi",
        customerLang: "fr",
        specialRequests: lang === "fr" ? "Une personne végétarienne." : lang === "he" ? "משתתף אחד צמחוני." : "One vegetarian guest.",
        bookingRef: "SM-APERCU",
      };
      const results: Record<string, boolean> = {};
      for (const kind of ["paid", "cancelled"] as const) {
        const { subject, html } = buildBookingNotice(kind, lang, sample);
        results[kind] = (await sendPartnerEmail([body.to], `[Aperçu] ${subject}`, html)).ok;
      }
      return json({ success: true, results });
    }

    if (typeof body.id !== "string") return json({ error: "id manquant" }, 400);

    switch (body.event) {
      case "proposal_created":
        return json(await notifyProposalCreated(supabase, body.id));
      case "terms_accepted":
        return json(await notifyTermsAccepted(supabase, body.id));
      case "booking_paid":
        return json(await notifyProviderOfBooking(supabase, body.id, "paid"));
      case "booking_cancelled":
        return json(await notifyProviderOfBooking(supabase, body.id, "cancelled"));
      case "rules_changed":
        return json(await notifyRulesChanged(supabase, body.id));
      case "page_validated":
      case "bank_details":
        return json(await notifyActivity(supabase, body.id, body.event));
      default:
        return json({ error: "Événement inconnu" }, 400);
    }
  } catch (err) {
    console.error("partner-notify error:", err);
    return json({ error: "Erreur interne", details: (err as Error).message }, 500);
  }
});

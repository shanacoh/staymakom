// Règles du parcours go live, sans écran ni base : quelles sections montrer, l'état d'une section,
// le bouton de l'étape en cours, l'affichage d'une valeur, la relance après 3 jours et les messages
// WhatsApp que l'équipe copie (dans la langue du prestataire). Testées dans golive.test.ts.

import { GOLIVE_TEXTS, type GoLiveTexts } from "./i18n-golive";
import type { FieldState, GoLive, GoLiveStep, ListingField, ListingKind, PartnerLang } from "./types";

export const LISTING_SECTIONS: Record<ListingKind, string[]> = {
  experience: ["story", "photos", "inclusions", "practical", "rules"],
  hotel: ["story", "photos", "rooms", "practical"],
  stay: ["story", "photos", "inclusions", "practical"],
};

/** Le type de fiche lu dans une adresse. */
export const listingKindParam = (value: string | undefined): ListingKind => (value === "hotel" || value === "stay" ? value : "experience");

/** Sections qui se proposent en texte libre (« note ») plutôt que champ par champ. */
export const NOTE_SECTIONS = new Set(["photos", "inclusions", "rooms"]);

export function fieldsOf(fields: ListingField[], section: string): ListingField[] {
  return fields.filter((field) => field.section === section);
}

/** Une section est confirmée quand plus aucun de ses champs n'est « à confirmer ». */
export function sectionState(fields: ListingField[]): FieldState {
  if (fields.some((field) => field.state === "to_confirm")) return "to_confirm";
  if (fields.some((field) => field.state === "to_fill")) return "to_fill";
  return "confirmed";
}

export function currentStep(golive: GoLive): GoLiveStep | null {
  return golive.steps.find((step) => step.key === golive.current_step) ?? null;
}

/**
 * Le go live tel qu'on l'affiche. L'étape « En ligne » n'est faite que si toutes les précédentes le
 * sont : une fiche déjà publiée sur le site ne doit pas faire croire que le parcours est fini.
 */
export function normalizeGoLive<T extends GoLive>(golive: T): T {
  const steps = golive.steps.map((step, index) =>
    step.key === "online" ? { ...step, done: step.done && golive.steps.slice(0, index).every((s) => s.done) } : step,
  );
  const current = steps.find((step) => !step.done) ?? null;
  return {
    ...golive,
    steps,
    current_step: current?.key ?? null,
    my_turn: current ? current.actor === "partner" : false,
  };
}

/** Où en est le partenaire : numéro de l'étape en cours (ou dernière étape si tout est fait) sur le total. */
export function stepPosition(golive: Pick<GoLive, "steps" | "current_step">): { index: number; total: number } {
  const total = golive.steps.length;
  const current = golive.steps.findIndex((step) => step.key === golive.current_step);
  return { index: current === -1 ? total : current + 1, total };
}

/** Vrai quand l'équipe a fini de préparer l'annonce (étape « Annonce préparée » faite). */
export function listingPrepared(golive: Pick<GoLive, "steps">): boolean {
  return golive.steps.some((step) => step.key === "prepared" && step.done);
}

/**
 * Le compteur « X sur Y préparés par notre équipe · Z pour vous » : Z est ce que l'équipe n'a pas
 * préparé, pour que X + Z = Y. Null tant que l'annonce n'est pas préparée (ou sans champ).
 */
export function preparedCounts(golive: Pick<GoLive, "steps" | "counts">): { team: number; total: number; forYou: number } | null {
  const { total, prepared_by_team: team } = golive.counts;
  if (!listingPrepared(golive) || total <= 0) return null;
  const prepared = Math.min(team, total);
  return { team: prepared, total, forYou: total - prepared };
}

/** La photo principale d'une annonce (photo de couverture, sinon la première photo), même en brouillon. */
export function listingCoverPhoto(content: Record<string, unknown> | null | undefined): string | null {
  if (!content) return null;
  if (typeof content.hero_image === "string" && content.hero_image) return content.hero_image;
  const first = Array.isArray(content.photos) ? content.photos.find((p) => typeof p === "string" && p) : null;
  return (first as string | undefined) ?? null;
}

/** La phrase du bandeau photo : en préparation, à son tour, entre les mains de l'équipe, en ligne. */
export type HeroPhase = "preparing" | "your_turn" | "team" | "live";

export function heroPhaseOf(golive: Pick<GoLive, "current_step" | "my_turn" | "steps">): HeroPhase {
  if (golive.current_step === null) return "live";
  if (golive.my_turn) return "your_turn";
  // Tant que le partenaire n'a encore rien eu à faire (on en est avant sa première étape), on prépare.
  const current = golive.steps.findIndex((step) => step.key === golive.current_step);
  const firstPartner = golive.steps.findIndex((step) => step.actor === "partner");
  return firstPartner === -1 || current < firstPartner || !listingPrepared(golive) ? "preparing" : "team";
}

/** Le lien WhatsApp vers l'équipe STAYMAKOM, avec le nom du partenaire en tête du message. */
export function teamWhatsappUrl(whatsappNumber: string, providerName: string): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`STAYMAKOM · ${providerName}`)}`;
}

export interface StepAction {
  label: string;
  to: string;
}

/**
 * Le seul bouton de l'étape « votre tour ». Signer demande un compte : par le lien, le bouton mène
 * à la connexion.
 */
export function actionFor(golive: GoLive, mode: "account" | "link", base: string, t: GoLiveTexts): StepAction | null {
  const step = currentStep(golive);
  if (!step || !golive.my_turn) return null;
  const target = golive.target;
  switch (step.key) {
    case "reviewed":
      return target ? { label: t.actions.reviewed, to: `${base}/listing/${target.kind}/${target.id}` } : null;
    case "practical":
      return target ? { label: t.actions.practical, to: `${base}/practical/${target.id}` } : null;
    case "dates":
      return target ? { label: t.actions.dates, to: `${base}/availability/${target.id}` } : null;
    case "terms":
    case "contract":
      return mode === "link"
        ? { label: t.actions.loginToSign, to: "/partner/login" }
        : { label: step.key === "terms" ? t.actions.terms : t.actions.contract, to: `${base}/sign` };
    default:
      return null;
  }
}

/** Vrai si l'étape « votre tour » n'a pas bougé depuis `days` jours. */
export function turnIsStale(golive: Pick<GoLive, "my_turn" | "turn_since">, now: Date, days = 3): boolean {
  if (!golive.my_turn || !golive.turn_since) return false;
  return now.getTime() - new Date(golive.turn_since).getTime() >= days * 24 * 60 * 60 * 1000;
}

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

/** Jours fermés (1 = lundi ... 7 = dimanche) à partir des jours ouverts. */
export function closedDaysOf(openDays: number[]): number[] {
  return ALL_DAYS.filter((day) => !openDays.includes(day));
}

export function openDaysOf(closedDays: number[]): number[] {
  return ALL_DAYS.filter((day) => !closedDays.includes(day));
}

/** Une valeur de champ en une ligne lisible, dans la langue de l'espace. */
export function formatFieldValue(field: Pick<ListingField, "key" | "value">, t: GoLiveTexts, weekdays: string[]): string {
  const v = field.value as unknown;
  if (v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) return t.empty;
  switch (field.key) {
    case "group_size": {
      const g = v as { min?: number; max?: number };
      return t.people(g.min ?? 1, g.max ?? 1);
    }
    case "min_age":
      return t.years(Number(v));
    case "lead_time_days":
      return t.daysAhead(Number(v));
    case "available_days": {
      const open = (v as number[]).map(Number);
      return open.length === 7 ? weekdays.join(", ") : open.map((d) => weekdays[d - 1]).join(", ");
    }
    case "private_groups_only":
      return v ? t.yes : t.no;
    case "free_cancellation_hours":
      return t.hoursBefore(Number(v));
    case "photos":
      return `${(v as string[]).length}`;
    case "day_contact": {
      const c = v as { name?: string; phone?: string };
      return [c.name, c.phone].filter(Boolean).join(" · ");
    }
    case "public_price": {
      const p = v as { adult?: number; child?: number };
      return [p.adult != null ? `${p.adult}` : null, p.child != null ? `${p.child}` : null].filter(Boolean).join(" / ");
    }
    case "check_in_out": {
      const c = v as { check_in?: string; check_out?: string };
      return [c.check_in, c.check_out].filter(Boolean).join(" → ");
    }
    default:
      if (Array.isArray(v)) return (v as unknown[]).join(" · ");
      // Un récit peut contenir des balises de mise en forme : on montre le texte.
      return String(v).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }
}

// ── Messages WhatsApp (copiés par l'équipe, jamais envoyés seuls) ───────────────────────────────

function langOf(language: string | null | undefined): PartnerLang {
  return language === "he" || language === "fr" ? language : "en";
}

export function partnerLinkUrl(origin: string, token: string): string {
  return `${origin.replace(/\/$/, "")}/partner/link/${token}`;
}

/** Le message qui accompagne le lien personnel. */
export function buildLinkMessage(params: { language: string | null | undefined; contactName: string | null | undefined; url: string }): string {
  const lang = langOf(params.language);
  const name = params.contactName?.trim();
  if (lang === "he") {
    return `${name ? `שלום ${name},` : "שלום,"}\nתודה על השיחה הראשונה. הכנו עבורכם דף אישי: מי אנחנו, המספרים שלנו, העמוד שהכנו לכם והחוזה. הכול כאן:\n${params.url}\nצוות STAYMAKOM`;
  }
  if (lang === "fr") {
    return `${name ? `Bonjour ${name},` : "Bonjour,"}\nMerci pour ce premier échange. Nous vous avons préparé une page personnelle : qui nous sommes, nos chiffres, votre fiche et le contrat. Tout est ici :\n${params.url}\nL'équipe STAYMAKOM`;
  }
  return `${name ? `Hello ${name},` : "Hello,"}\nThank you for this first conversation. We have prepared a personal page for you: who we are, our numbers, your listing and the contract. It is all here:\n${params.url}\nThe STAYMAKOM team`;
}

/** La relance qui nomme l'étape en attente. */
export function buildReminderMessage(params: {
  language: string | null | undefined;
  contactName: string | null | undefined;
  stepKey: string;
  url: string;
}): string {
  const lang = langOf(params.language);
  const step = GOLIVE_TEXTS[lang].steps[params.stepKey] ?? params.stepKey;
  const name = params.contactName?.trim();
  if (lang === "he") {
    return `${name ? `שלום ${name},` : "שלום,"}\nנשאר רק שלב אחד בצד שלכם כדי להתקדם: «${step}». זה לוקח כמה דקות, מהטלפון:\n${params.url}\nצוות STAYMAKOM`;
  }
  if (lang === "fr") {
    return `${name ? `Bonjour ${name},` : "Bonjour,"}\nIl reste une étape de votre côté pour avancer : « ${step} ». Cela prend quelques minutes, depuis votre téléphone :\n${params.url}\nL'équipe STAYMAKOM`;
  }
  return `${name ? `Hello ${name},` : "Hello,"}\nThere is one step left on your side to move forward: "${step}". It takes a few minutes, from your phone:\n${params.url}\nThe STAYMAKOM team`;
}

/** « 20 % », « 30 ILS par personne »... Le partenaire voit sa commission, jamais le prix client. */
export function commissionLabel(commission: NonNullable<GoLive["commission"]>, lang: string): string {
  if (commission.type === "percent") {
    const minimum = { fr: "minimum", en: "minimum", he: "מינימום" }[lang as "fr" | "en" | "he"] ?? "minimum";
    const person = { fr: "par personne", en: "per person", he: "לאדם" }[lang as "fr" | "en" | "he"] ?? "per person";
    return commission.min ? `${commission.value}% (${minimum} ${commission.min} ILS ${person})` : `${commission.value}%`;
  }
  const unit =
    commission.unit === "per_person"
      ? { fr: "par personne", en: "per person", he: "לאדם" }
      : { fr: "par réservation", en: "per booking", he: "להזמנה" };
  return `${commission.value} ILS ${unit[lang as "fr" | "en" | "he"] ?? unit.en}`;
}

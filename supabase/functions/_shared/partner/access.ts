// Accès à l'espace partenaire : fabriquer un lien de connexion à usage unique (« lien magique »)
// et l'envoyer par email dans la langue du prestataire. Pas de mot de passe.
//
// Le lien mène à la page de connexion du site avec un jeton ; c'est la page qui l'échange contre
// une session, après un clic du prestataire. Un aperçu de lien (WhatsApp, antivirus de messagerie)
// ne peut donc pas « consommer » le lien à sa place.

import { PARTNER_SITE_URL, renderPartnerEmail, sendPartnerEmail, type PartnerLang } from "./email.ts";

// deno-lint-ignore no-explicit-any
type ServiceClient = any;

export const partnerLoginPageUrl = (email?: string) =>
  `${PARTNER_SITE_URL}/partner/login${email ? `?email=${encodeURIComponent(email)}` : ""}`;

/** Lien de connexion à usage unique pour un compte existant. */
export async function createPartnerLoginLink(serviceClient: ServiceClient, email: string): Promise<string> {
  const { data, error } = await serviceClient.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const tokenHash = data?.properties?.hashed_token;
  if (!tokenHash) throw new Error("Lien de connexion introuvable dans la réponse");
  return `${PARTNER_SITE_URL}/partner/login?token_hash=${encodeURIComponent(tokenHash)}`;
}

const TEXTS: Record<PartnerLang, {
  eyebrow: string;
  inviteSubject: string;
  inviteBanner: string;
  inviteSub: string;
  inviteIntro: (provider: string) => string;
  loginSubject: string;
  loginBanner: string;
  loginIntro: string;
  hello: (name: string) => string;
  cta: string;
  footnote: string;
  contact: string;
}> = {
  en: {
    eyebrow: "Partner space",
    inviteSubject: "Your STAYMAKOM partner space is ready",
    inviteBanner: "Welcome to your partner space",
    inviteSub: "Bookings, availability and practical details in one place",
    inviteIntro: (provider) =>
      `The STAYMAKOM team has opened a partner space for ${provider}.\nYou will find your upcoming bookings, manage your availability yourself and send us any change you would like on your experiences.\n\nNo password needed: the button below logs you in.`,
    loginSubject: "Your login link to the STAYMAKOM partner space",
    loginBanner: "Your login link",
    loginIntro: "Tap the button below to open your partner space. No password needed.",
    hello: (name) => `Hello ${name},`,
    cta: "Open my space",
    footnote: "This link works once and expires quickly. You can ask for a new one at any time from the login page.",
    contact: "A question? Simply reply to this email. The STAYMAKOM team",
  },
  fr: {
    eyebrow: "Espace partenaire",
    inviteSubject: "Votre espace partenaire STAYMAKOM est prêt",
    inviteBanner: "Bienvenue dans votre espace partenaire",
    inviteSub: "Réservations, disponibilités et infos pratiques au même endroit",
    inviteIntro: (provider) =>
      `L'équipe STAYMAKOM a ouvert un espace partenaire pour ${provider}.\nVous y trouverez vos prochaines réservations, vous y gérez vous-même vos disponibilités et vous nous proposez les modifications que vous souhaitez sur vos expériences.\n\nPas de mot de passe : le bouton ci-dessous vous connecte.`,
    loginSubject: "Votre lien de connexion à l'espace partenaire STAYMAKOM",
    loginBanner: "Votre lien de connexion",
    loginIntro: "Appuyez sur le bouton ci-dessous pour ouvrir votre espace partenaire. Pas de mot de passe.",
    hello: (name) => `Bonjour ${name},`,
    cta: "Ouvrir mon espace",
    footnote: "Ce lien fonctionne une seule fois et expire rapidement. Vous pouvez en demander un nouveau à tout moment depuis la page de connexion.",
    contact: "Une question ? Répondez simplement à cet email. L'équipe STAYMAKOM",
  },
  he: {
    eyebrow: "אזור השותפים",
    inviteSubject: "אזור השותפים שלך ב-STAYMAKOM מוכן",
    inviteBanner: "ברוכים הבאים לאזור השותפים",
    inviteSub: "הזמנות, זמינות ומידע מעשי במקום אחד",
    inviteIntro: (provider) =>
      `צוות STAYMAKOM פתח אזור שותפים עבור ${provider}.\nכאן תמצאו את ההזמנות הקרובות, תנהלו בעצמכם את הזמינות ותציעו לנו שינויים בחוויות שלכם.\n\nאין צורך בסיסמה: הכפתור למטה מחבר אתכם.`,
    loginSubject: "קישור הכניסה שלך לאזור השותפים של STAYMAKOM",
    loginBanner: "קישור הכניסה שלך",
    loginIntro: "לחצו על הכפתור למטה כדי לפתוח את אזור השותפים. אין צורך בסיסמה.",
    hello: (name) => `שלום ${name},`,
    cta: "כניסה לאזור שלי",
    footnote: "הקישור תקף לשימוש אחד ופג במהירות. אפשר לבקש קישור חדש בכל עת מדף הכניסה.",
    contact: "יש שאלה? אפשר פשוט להשיב למייל הזה. צוות STAYMAKOM",
  },
};

/** Envoie l'invitation (première fois) ou un simple lien de connexion. */
export async function sendPartnerAccessEmail(
  serviceClient: ServiceClient,
  params: { kind: "invite" | "login"; email: string; lang: PartnerLang; providerName: string; contactName?: string | null },
): Promise<{ ok: boolean; details?: string }> {
  const t = TEXTS[params.lang];
  const link = await createPartnerLoginLink(serviceClient, params.email);
  const invite = params.kind === "invite";
  const html = renderPartnerEmail({
    lang: params.lang,
    eyebrow: t.eyebrow,
    banner: invite ? t.inviteBanner : t.loginBanner,
    bannerSub: invite ? t.inviteSub : undefined,
    greeting: t.hello(params.contactName?.trim() || params.providerName),
    intro: invite ? t.inviteIntro(params.providerName) : t.loginIntro,
    cta: { label: t.cta, url: link },
    footnote: t.footnote,
    contact: t.contact,
  });
  return sendPartnerEmail([params.email], invite ? t.inviteSubject : t.loginSubject, html);
}

/** Pourquoi un compte partenaire n'a pas pu être ouvert. */
export const PARTNER_ACCOUNT_REFUSALS: Record<string, string> = {
  role_conflict: "Cette adresse est déjà celle d'un compte admin ou hôtelier : elle ne peut pas devenir un compte partenaire.",
  already_linked_to_another_provider: "Cette adresse est déjà reliée à un autre prestataire.",
};

export interface PartnerAccountProvider {
  id: string;
  name: string;
  language: string | null;
  contact_name: string | null;
}

/**
 * Le compte partenaire d'une adresse : celui qui existe, sinon un nouveau (sans mot de passe), relié
 * au prestataire. Renvoie un code de refus si l'adresse ne peut pas être utilisée.
 */
export async function ensurePartnerAccount(
  serviceClient: ServiceClient,
  provider: PartnerAccountProvider,
  email: string,
  invitedBy: string | null,
): Promise<{ userId: string } | { refusal: string }> {
  const { data: existingId, error: findError } = await serviceClient.rpc("admin_find_user_id_by_email", { p_email: email });
  if (findError) throw findError;
  let userId: string | null = existingId ?? null;
  if (!userId) {
    const { data: created, error: createError } = await serviceClient.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: {
        role: "partner",
        display_name: provider.contact_name || provider.name,
        // Le profil ne connaît que « en » et « he ».
        locale: provider.language === "he" ? "he" : "en",
      },
    });
    if (createError || !created?.user) throw createError ?? new Error("Création du compte impossible");
    userId = created.user.id as string;
  }
  const { error: linkError } = await serviceClient.rpc("admin_link_partner_user", {
    p_provider_id: provider.id,
    p_user_id: userId,
    p_email: email,
    p_invited_by: invitedBy,
  });
  if (linkError) {
    const refusal = Object.keys(PARTNER_ACCOUNT_REFUSALS).find((code) => linkError.message?.includes(code));
    if (refusal) return { refusal };
    throw linkError;
  }
  return { userId };
}

/** Un code de connexion à usage unique pour un compte existant (pour signer depuis le lien). */
export async function createPartnerSignCode(serviceClient: ServiceClient, email: string): Promise<string> {
  const { data, error } = await serviceClient.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const code = data?.properties?.email_otp;
  if (!code) throw new Error("Code introuvable dans la réponse");
  return code;
}

const CODE_TEXTS: Record<PartnerLang, { subject: string; banner: string; intro: (provider: string) => string; label: string; footnote: string }> = {
  en: {
    subject: "Your code to sign the STAYMAKOM contract",
    banner: "Your signature code",
    intro: (provider) => `Here is your code to sign the STAYMAKOM contract for ${provider}. Type it on the page you have open.`,
    label: "Code",
    footnote: "This code works once and expires quickly. If you did not ask for it, ignore this email.",
  },
  fr: {
    subject: "Votre code pour signer le contrat STAYMAKOM",
    banner: "Votre code de signature",
    intro: (provider) => `Voici votre code pour signer le contrat STAYMAKOM de ${provider}. Saisissez-le sur la page que vous avez ouverte.`,
    label: "Code",
    footnote: "Ce code sert une seule fois et expire rapidement. Si vous ne l'avez pas demandé, ignorez cet email.",
  },
  he: {
    subject: "הקוד שלכם לחתימה על חוזה STAYMAKOM",
    banner: "קוד החתימה שלכם",
    intro: (provider) => `זה הקוד שלכם לחתימה על חוזה STAYMAKOM עבור ${provider}. הקלידו אותו בדף שפתחתם.`,
    label: "קוד",
    footnote: "הקוד תקף לשימוש אחד ופג במהירות. אם לא ביקשתם אותו, התעלמו מהמייל הזה.",
  },
};

/** L'email du code, dans l'habillage commun (le code dans la carte d'infos, sans bouton). */
export async function sendPartnerSignCodeEmail(
  serviceClient: ServiceClient,
  params: { email: string; lang: PartnerLang; providerName: string; contactName: string | null },
) {
  const code = await createPartnerSignCode(serviceClient, params.email);
  const c = CODE_TEXTS[params.lang];
  const t = TEXTS[params.lang];
  const html = renderPartnerEmail({
    lang: params.lang,
    eyebrow: t.eyebrow,
    banner: c.banner,
    greeting: params.contactName ? t.hello(params.contactName) : undefined,
    intro: c.intro(params.providerName),
    rows: [{ label: c.label, value: code }],
    contact: `${c.footnote}\n${t.contact}`,
  });
  return sendPartnerEmail([params.email], c.subject, html);
}

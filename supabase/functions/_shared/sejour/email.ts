// Contenus d'email propres aux séjours hôtel :
//  - les blocs ajoutés au mail de confirmation d'hôtel existant (inclus, crédit, autour de l'hôtel) ;
//  - l'email « votre crédit expérience », envoyé à part si le crédit n'était pas encore prêt
//    au moment de la confirmation (habillage de l'email modèle : bandeau désert, rouge marque).
// Jamais de mention du contenu des surprises STAYMAKOM : on ne liste que les titres des inclus
// saisis dans la fiche.

import type { EmailLang } from "../email-lang.ts";
import type { StayBooking, StayCredit } from "./credit.ts";

// deno-lint-ignore no-explicit-any
type Admin = any;

const SITE = "https://www.staymakom.com";
const HERO = "https://uqeipzfdhyjkjzvqbkeu.supabase.co/storage/v1/object/public/NL/email/confirmation-hero-desert-road.jpg";
const BRAND_RED = "#ad1414";
const CONTACT = "shana@staymakom.com";

const DATE_LOCALE: Record<EmailLang, string> = { en: "en-GB", fr: "fr-FR", he: "he-IL", es: "es-ES", ru: "ru-RU", de: "de-DE" };

const T: Record<EmailLang, {
  includes: string; creditTitle: string; creditIntro: (amount: string, date: string) => string; creditCode: string;
  creditRules: string; creditCta: string; creditPending: (amount: string) => string;
  around: string; aroundIntro: string; discover: string;
  mailTitle: string; mailEyebrow: string; mailBanner: string; mailBannerSub: (hotel: string) => string;
  dear: string; mailIntro: string; contact: string;
}> = {
  en: {
    includes: "Included in your stay",
    creditTitle: "Your experience credit",
    creditIntro: (a, d) => `${a} to spend on any STAYMAKOM experience, until ${d}.`,
    creditCode: "Your code, to enter at checkout",
    creditRules: "Single use, linked to your email address. It reduces the price up to its amount (no change given) and can't be combined with another promo code.",
    creditCta: "Browse experiences",
    creditPending: (a) => `Your ${a} experience credit code will follow by email as soon as our bank confirms your payment.`,
    around: "Around the hotel",
    aroundIntro: "The STAYMAKOM team's picks nearby.",
    discover: "Discover",
    mailTitle: "Your experience credit",
    mailEyebrow: "Experience credit",
    mailBanner: "🎁 Your experience credit",
    mailBannerSub: (h) => `With your stay at ${h}`,
    dear: "Dear",
    mailIntro: "Thank you for booking your stay with us. As promised, here is your credit to spend on our experiences, before, during or after your stay.",
    contact: "Any question? The STAYMAKOM team is here for you:",
  },
  fr: {
    includes: "Inclus dans votre séjour",
    creditTitle: "Votre crédit expérience",
    creditIntro: (a, d) => `${a} à dépenser sur toutes les expériences STAYMAKOM, jusqu'au ${d}.`,
    creditCode: "Votre code, à saisir au paiement",
    creditRules: "À usage unique, lié à votre adresse email. Il réduit le prix jusqu'à son montant (sans rendu de monnaie) et ne se cumule pas avec un autre code promo.",
    creditCta: "Voir les expériences",
    creditPending: (a) => `Le code de votre crédit expérience de ${a} vous sera envoyé par email dès que notre banque aura confirmé votre paiement.`,
    around: "Autour de l'hôtel",
    aroundIntro: "Les coups de cœur de l'équipe STAYMAKOM à proximité.",
    discover: "Découvrir",
    mailTitle: "Votre crédit expérience",
    mailEyebrow: "Crédit expérience",
    mailBanner: "🎁 Votre crédit expérience",
    mailBannerSub: (h) => `Avec votre séjour à ${h}`,
    dear: "Bonjour",
    mailIntro: "Merci d'avoir réservé votre séjour avec nous. Comme promis, voici votre crédit à dépenser sur nos expériences, avant, pendant ou après votre séjour.",
    contact: "Une question ? L'équipe STAYMAKOM est là pour vous :",
  },
  he: {
    includes: "כלול בשהייה שלך",
    creditTitle: "קרדיט החוויות שלך",
    creditIntro: (a, d) => `${a} לשימוש בכל חוויה של STAYMAKOM, עד ${d}.`,
    creditCode: "הקוד שלך, להזנה בתשלום",
    creditRules: "לשימוש חד-פעמי, משויך לכתובת המייל שלך. מפחית את המחיר עד לסכום הקרדיט (ללא החזר עודף) ואינו ניתן לשילוב עם קוד הנחה אחר.",
    creditCta: "לכל החוויות",
    creditPending: (a) => `הקוד של קרדיט החוויות שלך בסך ${a} יישלח אליך במייל ברגע שהבנק יאשר את התשלום.`,
    around: "בסביבת המלון",
    aroundIntro: "ההמלצות של צוות STAYMAKOM בסביבה.",
    discover: "לגלות",
    mailTitle: "קרדיט החוויות שלך",
    mailEyebrow: "קרדיט חוויות",
    mailBanner: "🎁 קרדיט החוויות שלך",
    mailBannerSub: (h) => `עם השהייה שלך ב${h}`,
    dear: "שלום",
    mailIntro: "תודה שהזמנת את השהייה שלך דרכנו. כפי שהבטחנו, הנה הקרדיט שלך לחוויות שלנו, לפני, במהלך או אחרי השהייה.",
    contact: "שאלה? צוות STAYMAKOM כאן בשבילך:",
  },
  es: {
    includes: "Incluido en tu estancia",
    creditTitle: "Tu crédito de experiencias",
    creditIntro: (a, d) => `${a} para gastar en cualquier experiencia STAYMAKOM, hasta el ${d}.`,
    creditCode: "Tu código, para introducir al pagar",
    creditRules: "De un solo uso, vinculado a tu email. Reduce el precio hasta su importe (sin devolución del resto) y no se combina con otro código promocional.",
    creditCta: "Ver las experiencias",
    creditPending: (a) => `El código de tu crédito de experiencias de ${a} te llegará por email en cuanto nuestro banco confirme tu pago.`,
    around: "Alrededor del hotel",
    aroundIntro: "Las recomendaciones del equipo STAYMAKOM cerca del hotel.",
    discover: "Descubrir",
    mailTitle: "Tu crédito de experiencias",
    mailEyebrow: "Crédito de experiencias",
    mailBanner: "🎁 Tu crédito de experiencias",
    mailBannerSub: (h) => `Con tu estancia en ${h}`,
    dear: "Hola",
    mailIntro: "Gracias por reservar tu estancia con nosotros. Como te prometimos, aquí tienes tu crédito para nuestras experiencias, antes, durante o después de tu estancia.",
    contact: "¿Alguna pregunta? El equipo STAYMAKOM está aquí para ti:",
  },
  ru: {
    includes: "Включено в ваше проживание",
    creditTitle: "Ваш кредит на впечатления",
    creditIntro: (a, d) => `${a} на любые впечатления STAYMAKOM, до ${d}.`,
    creditCode: "Ваш код для ввода при оплате",
    creditRules: "Одноразовый, привязан к вашему адресу электронной почты. Уменьшает цену на сумму кредита (сдача не выдаётся) и не суммируется с другим промокодом.",
    creditCta: "Смотреть впечатления",
    creditPending: (a) => `Код вашего кредита на впечатления на ${a} придёт по электронной почте, как только банк подтвердит оплату.`,
    around: "Рядом с отелем",
    aroundIntro: "Рекомендации команды STAYMAKOM поблизости.",
    discover: "Подробнее",
    mailTitle: "Ваш кредит на впечатления",
    mailEyebrow: "Кредит на впечатления",
    mailBanner: "🎁 Ваш кредит на впечатления",
    mailBannerSub: (h) => `К вашему проживанию: ${h}`,
    dear: "Здравствуйте,",
    mailIntro: "Спасибо, что забронировали проживание у нас. Как и обещали, вот ваш кредит на наши впечатления: до, во время или после поездки.",
    contact: "Есть вопросы? Команда STAYMAKOM на связи:",
  },
  de: {
    includes: "Im Aufenthalt inbegriffen",
    creditTitle: "Dein Erlebnis-Guthaben",
    creditIntro: (a, d) => `${a} für alle STAYMAKOM-Erlebnisse, gültig bis ${d}.`,
    creditCode: "Dein Code, beim Bezahlen einzugeben",
    creditRules: "Einmalig nutzbar, an deine E-Mail-Adresse gebunden. Er senkt den Preis bis zu seinem Betrag (kein Restguthaben) und ist nicht mit einem anderen Gutscheincode kombinierbar.",
    creditCta: "Erlebnisse entdecken",
    creditPending: (a) => `Der Code für dein Erlebnis-Guthaben von ${a} kommt per E-Mail, sobald unsere Bank deine Zahlung bestätigt hat.`,
    around: "Rund um das Hotel",
    aroundIntro: "Die Tipps des STAYMAKOM-Teams in der Nähe.",
    discover: "Entdecken",
    mailTitle: "Dein Erlebnis-Guthaben",
    mailEyebrow: "Erlebnis-Guthaben",
    mailBanner: "🎁 Dein Erlebnis-Guthaben",
    mailBannerSub: (h) => `Zu deinem Aufenthalt im ${h}`,
    dear: "Hallo",
    mailIntro: "Danke, dass du deinen Aufenthalt bei uns gebucht hast. Wie versprochen, hier ist dein Guthaben für unsere Erlebnisse, vor, während oder nach deinem Aufenthalt.",
    contact: "Fragen? Das STAYMAKOM-Team ist für dich da:",
  },
};

export interface NearbyItem {
  title: string;
  image: string | null;
  url: string;
}

export interface SejourEmailData {
  includes: string[];
  nearby: NearbyItem[];
  /** Montant du crédit prévu pour ce séjour (affiché quand le code n'est pas encore prêt). */
  plannedCreditAmount: number;
}

const esc = (s: string) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

const langQuery = (lang: EmailLang) => (lang === "es" || lang === "ru" || lang === "de" ? `lang=${lang}` : "");
const withLang = (url: string, lang: EmailLang) => {
  const q = langQuery(lang);
  return q ? `${url}${url.includes("?") ? "&" : "?"}${q}` : url;
};

/** Titre dans la langue de l'email (anglais pour es / ru / de). */
function pickTitle(row: { title?: string | null; title_fr?: string | null; title_he?: string | null }, lang: EmailLang): string {
  if (lang === "fr" && row.title_fr) return row.title_fr;
  if (lang === "he" && row.title_he) return row.title_he;
  return row.title || "";
}

export const formatShekels = (amount: number) => `₪${Math.round(amount).toLocaleString("en-US")}`;

export function formatCreditDate(iso: string, lang: EmailLang): string {
  return new Date(iso).toLocaleDateString(DATE_LOCALE[lang], {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem",
  });
}

export function experiencesUrl(lang: EmailLang): string {
  return withLang(`${SITE}/launch/experiences?mode=live`, lang);
}

export function hotelNameFor(booking: StayBooking, lang: EmailLang): string {
  const h = booking.hotels2;
  if (lang === "fr" && h?.name_fr) return h.name_fr;
  if (lang === "he" && h?.name_he) return h.name_he;
  return h?.name || booking.hotel_name || "";
}

/** Inclus du séjour, expériences « Autour de l'hôtel », montant prévu du crédit. */
export async function loadSejourEmailData(admin: Admin, booking: StayBooking, lang: EmailLang): Promise<SejourEmailData> {
  const [includesRes, nearbyRes, amountRes] = await Promise.all([
    booking.experience_id
      ? admin
          .from("experience2_includes")
          .select("title, title_fr, title_he, order_index, published")
          .eq("experience_id", booking.experience_id)
          .eq("published", true)
          .order("order_index", { ascending: true })
      : Promise.resolve({ data: [] }),
    booking.hotel_id
      ? admin.rpc("get_hotel_nearby_experiences", { p_hotel_id: booking.hotel_id })
      : Promise.resolve({ data: [] }),
    admin.rpc("stay_credit_amount", { p_nights: booking.nights ?? 1 }),
  ]);

  const includes = ((includesRes.data ?? []) as { title: string; title_fr: string | null; title_he: string | null }[])
    .map((i) => pickTitle(i, lang))
    .filter((t) => t.trim() !== "");

  const nearby = ((nearbyRes.data ?? []) as { slug: string; title: string; title_fr: string | null; title_he: string | null; image: string | null }[])
    .map((n) => ({
      title: pickTitle(n, lang),
      image: n.image && n.image.startsWith("http") ? n.image : null,
      url: withLang(`${SITE}/standalone-experience/${n.slug}`, lang),
    }));

  return { includes, nearby, plannedCreditAmount: Number(amountRes.data ?? 0) };
}

// ── Blocs ajoutés au mail de confirmation d'hôtel existant ─────────────────────

function includesBlock(includes: string[], lang: EmailLang): string {
  if (includes.length === 0) return "";
  return `
          <div style="background-color:#f9f9f6;border-radius:8px;padding:25px;margin-bottom:30px;">
            <h3 style="color:#1a1a1a;margin:0 0 14px;font-size:18px;font-weight:600;">${esc(T[lang].includes)}</h3>
            ${includes.map((i) => `<p style="color:#1a1a1a;font-size:15px;line-height:1.5;margin:6px 0;">✓&nbsp; ${esc(i)}</p>`).join("")}
          </div>`;
}

export function creditCardHtml(credit: StayCredit, lang: EmailLang): string {
  const t = T[lang];
  return `
          <div style="border:2px solid ${BRAND_RED};border-radius:8px;padding:25px;margin-bottom:30px;text-align:center;">
            <p style="color:${BRAND_RED};font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 8px;">🎁 ${esc(t.creditTitle)}</p>
            <p style="color:#1a1a1a;font-size:16px;line-height:1.5;margin:0 0 16px;">${esc(t.creditIntro(formatShekels(credit.discount_amount), formatCreditDate(credit.valid_until, lang)))}</p>
            <p style="color:#999;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 6px;">${esc(t.creditCode)}</p>
            <p style="display:inline-block;background:#FAF9F6;border:1px dashed ${BRAND_RED};border-radius:6px;padding:10px 22px;margin:0 0 16px;font-family:'Courier New',monospace;font-size:22px;font-weight:700;letter-spacing:0.12em;color:#1a1a1a;">${esc(credit.code)}</p>
            <p style="color:#555;font-size:13px;line-height:1.6;margin:0 0 18px;">${esc(t.creditRules)}</p>
            <a href="${experiencesUrl(lang)}" style="display:inline-block;background:${BRAND_RED};color:#ffffff;text-decoration:none;padding:13px 32px;border-radius:999px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;">${esc(t.creditCta)}</a>
          </div>`;
}

function creditPendingHtml(amount: number, lang: EmailLang): string {
  if (!amount || amount <= 0) return "";
  return `
          <div style="border:1px solid ${BRAND_RED}55;border-radius:8px;padding:18px 20px;margin-bottom:30px;">
            <p style="color:${BRAND_RED};font-size:12px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;margin:0 0 6px;">🎁 ${esc(T[lang].creditTitle)}</p>
            <p style="color:#555;font-size:14px;line-height:1.6;margin:0;">${esc(T[lang].creditPending(formatShekels(amount)))}</p>
          </div>`;
}

export function nearbyHtml(nearby: NearbyItem[], lang: EmailLang): string {
  if (nearby.length === 0) return "";
  const width = Math.floor(100 / nearby.length);
  const cells = nearby.map((n) => `
              <td width="${width}%" valign="top" style="padding:0 6px;">
                <a href="${n.url}" style="text-decoration:none;color:#1a1a1a;">
                  ${n.image ? `<img src="${esc(n.image)}" alt="${esc(n.title)}" width="100%" style="display:block;width:100%;height:auto;border-radius:6px;margin-bottom:8px;" />` : `<div style="width:100%;height:120px;background-color:#F0EEEA;border-radius:6px;margin-bottom:8px;"></div>`}
                  <p style="margin:0 0 4px;font-size:14px;font-weight:600;line-height:1.35;color:#1a1a1a;">${esc(n.title)}</p>
                  <p style="margin:0;font-size:12px;font-weight:700;color:${BRAND_RED};">${esc(T[lang].discover)} →</p>
                </a>
              </td>`).join("");
  return `
          <div style="margin-bottom:30px;">
            <h3 style="color:#1a1a1a;margin:0 0 4px;font-size:18px;font-weight:600;">${esc(T[lang].around)}</h3>
            <p style="color:#888;font-size:13px;margin:0 0 14px;">${esc(T[lang].aroundIntro)}</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 -6px;"><tr>${cells}
            </tr></table>
          </div>`;
}

/**
 * Les trois blocs du séjour, dans l'ordre : inclus, crédit (ou « à venir »), autour de l'hôtel.
 * hideCredit : email envoyé à une autre adresse que celle du client (le code reste personnel).
 */
export function sejourConfirmationBlocks(
  data: SejourEmailData,
  credit: StayCredit | null,
  lang: EmailLang,
  options: { hideCredit?: boolean } = {},
): string {
  const creditHtml = options.hideCredit
    ? ""
    : credit && credit.is_active
      ? creditCardHtml(credit, lang)
      : credit
        ? ""
        : creditPendingHtml(data.plannedCreditAmount, lang);
  return [includesBlock(data.includes, lang), creditHtml, nearbyHtml(data.nearby, lang)].join("");
}

// ── Email « votre crédit expérience » (envoyé à part) ──────────────────────────

export function stayCreditEmail(params: {
  lang: EmailLang;
  guestName: string;
  hotelName: string;
  credit: StayCredit;
  nearby: NearbyItem[];
}): { subject: string; html: string } {
  const { lang, credit } = params;
  const t = T[lang];
  const dir = lang === "he" ? ' dir="rtl"' : "";
  const html = `<!DOCTYPE html>
<html lang="${lang}"${dir}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(t.mailTitle)}</title>
  <style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');</style>
</head>
<body style="margin:0;padding:0;background:#FAF9F6;font-family:'Inter',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F6;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <tr>
          <td background="${HERO}" bgcolor="#1a1a1a" style="background-image:url('${HERO}');background-size:cover;background-position:center;padding:44px 40px;text-align:center;">
            <p style="margin:0 0 10px;color:rgba(255,255,255,0.75);font-size:11px;font-weight:700;letter-spacing:0.25em;text-transform:uppercase;text-shadow:0 2px 12px rgba(0,0,0,0.5);">${esc(t.mailEyebrow)}</p>
            <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;text-shadow:0 2px 20px rgba(0,0,0,0.5);">STAYMAKOM</h1>
          </td>
        </tr>
        <tr>
          <td style="background:#FAF9F6;padding:24px 40px;text-align:center;border-bottom:1px solid #eee;">
            <p style="margin:0;font-size:16px;font-weight:700;color:${BRAND_RED};">${esc(t.mailBanner)}</p>
            ${params.hotelName ? `<p style="margin:6px 0 0;font-size:14px;color:#666;">${esc(t.mailBannerSub(params.hotelName))}</p>` : ""}
          </td>
        </tr>
        <tr>
          <td style="padding:40px;"${dir}>
            <p style="margin:0 0 24px;font-size:16px;color:#1a1a1a;">${esc(t.dear)} <strong>${esc(params.guestName)}</strong>,</p>
            <p style="margin:0 0 32px;font-size:15px;color:#555;line-height:1.6;">${esc(t.mailIntro)}</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F6;border-radius:8px;border:1px solid #eee;margin-bottom:32px;">
              <tr><td style="padding:24px;text-align:center;">
                <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${esc(t.creditTitle)}</p>
                <p style="margin:6px 0 14px;font-size:15px;color:#1a1a1a;line-height:1.5;">${esc(t.creditIntro(formatShekels(credit.discount_amount), formatCreditDate(credit.valid_until, lang)))}</p>
                <p style="margin:0 0 6px;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${esc(t.creditCode)}</p>
                <p style="display:inline-block;margin:0 0 14px;background:#ffffff;border:1px dashed ${BRAND_RED};border-radius:6px;padding:10px 22px;font-family:'Courier New',monospace;font-size:22px;font-weight:700;letter-spacing:0.12em;color:#1a1a1a;">${esc(credit.code)}</p>
                <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">${esc(t.creditRules)}</p>
              </td></tr>
            </table>
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;"><tr><td align="center">
              <a href="${experiencesUrl(lang)}" style="display:inline-block;background:${BRAND_RED};color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:999px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;">${esc(t.creditCta)}</a>
            </td></tr></table>
            ${nearbyHtml(params.nearby, lang)}
            <p style="margin:0;font-size:14px;color:#888;line-height:1.6;">${esc(t.contact)} <a href="mailto:${CONTACT}" style="color:${BRAND_RED};text-decoration:none;">${CONTACT}</a></p>
          </td>
        </tr>
        <tr>
          <td style="background:#ffffff;padding:24px 40px;text-align:center;border-top:1px solid #eee;">
            <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#1a1a1a;">STAYMAKOM</p>
            <p style="margin:6px 0 0;font-size:12px;color:#999;">The Israel most people never find.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  return { subject: `🎁 ${t.mailTitle}: ${formatShekels(credit.discount_amount)}`, html };
}

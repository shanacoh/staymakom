// Habillage commun des emails clients STAYMAKOM, d'après l'email de référence
// (send-standalone-booking-confirmation) : photo désert avec « STAYMAKOM » en surimpression,
// bannière de contexte, cartes sur fond gris clair, bouton arrondi rouge marque, contact, pied de page.
// Uniquement de la mise en forme : chaque email garde ses propres textes et données.

export const BRAND_RED = "#ad1414";
export const BRAND_BG = "#FAF9F6";
/**
 * Même photo du désert, avec « STAYMAKOM » déjà inscrit dans l'image (public/email/ du site).
 * Une vraie image s'affiche dans toutes les messageries, alors qu'une photo posée en fond
 * (background-image) est ignorée par l'appli Gmail, Outlook… qui montraient un fond noir.
 */
export const HERO_WITH_LOGO_URL = "https://www.staymakom.com/email/email-hero-staymakom.jpg";
export const CONTACT_EMAIL ="shana@staymakom.com";

export const escapeHTML = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

export interface BrandEmailOptions {
  lang?: string;
  rtl?: boolean;
  pageTitle?: string;
  /** Petit texte de contexte (ex. « Your stay »), affiché au-dessus de la bannière, sous la photo. */
  eyebrow?: string;
  /** Bannière de contexte sous la photo (ex. « ✓ Booking Confirmed »). */
  banner: string;
  bannerSub?: string;
  /** Contenu de l'email (déjà échappé). */
  body: string;
}

/** Email complet dans l'habillage de référence. */
export function brandEmail(o: BrandEmailOptions): string {
  const dir = o.rtl ? ' dir="rtl"' : "";
  const align = o.rtl ? "right" : "left";
  return `<!DOCTYPE html>
<html lang="${escapeHTML(o.lang || "en")}"${dir}>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHTML(o.pageTitle || "Staymakom")}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
  </style>
</head>
<body style="margin:0;padding:0;background:${BRAND_BG};font-family:'Inter',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND_BG};padding:40px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="padding:0;line-height:0;font-size:0;background:#3a2f2a;">
              <img src="${HERO_WITH_LOGO_URL}" width="600" alt="STAYMAKOM" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;" />
            </td>
          </tr>
          <tr>
            <td style="background:${BRAND_BG};padding:24px 40px;text-align:center;border-bottom:1px solid #eee;">
              ${o.eyebrow ? `<p style="margin:0 0 8px;color:#999;font-size:11px;font-weight:700;letter-spacing:0.25em;text-transform:uppercase;">${o.eyebrow}</p>` : ""}
              <p style="margin:0;font-size:16px;font-weight:700;color:${BRAND_RED};">${o.banner}</p>
              ${o.bannerSub ? `<p style="margin:6px 0 0;font-size:14px;color:#666;">${o.bannerSub}</p>` : ""}
            </td>
          </tr>
          <tr>
            <td style="padding:40px;text-align:${align};"${dir}>
              ${o.body}
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;padding:24px 40px;text-align:center;border-top:1px solid #eee;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#1a1a1a;">STAYMAKOM</p>
              <p dir="ltr" style="margin:6px 0 0;font-size:12px;color:#999;">The Israel most people never find.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Salutation + phrase d'introduction. */
export function brandGreeting(greeting: string, intro?: string): string {
  return `<p style="margin:0 0 24px;font-size:16px;color:#1a1a1a;">${greeting}</p>${
    intro ? `<p style="margin:0 0 32px;font-size:15px;color:#555;line-height:1.6;">${intro}</p>` : ""
  }`;
}

/** Carte sur fond gris clair, avec un petit titre facultatif. */
export function brandCard(content: string, title?: string): string {
  return `<table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND_BG};border-radius:8px;border:1px solid #eee;margin-bottom:24px;">
                <tr>
                  <td style="padding:24px;">
                    ${title ? `<p style="margin:0 0 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${title}</p>` : ""}
                    ${content}
                  </td>
                </tr>
              </table>`;
}

/** Une information de carte : petit libellé gris, valeur en gras. */
export function brandField(label: string, value: string, opts: { last?: boolean } = {}): string {
  return `<div style="padding:10px 0;${opts.last ? "" : "border-bottom:1px solid #eee;"}">
                      <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${label}</p>
                      <p style="margin:4px 0 0;font-size:15px;font-weight:600;color:#1a1a1a;">${value}</p>
                    </div>`;
}

/** Encadré d'avertissement (annulation non remboursable, frais, taxes) : liseré rouge marque, jamais de vert. */
export function brandNotice(title: string, text?: string, extra?: string): string {
  return `<table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND_BG};border-radius:8px;border:1px solid #eee;border-left:3px solid ${BRAND_RED};margin-bottom:24px;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0;font-size:14px;font-weight:700;color:${BRAND_RED};">${title}</p>
                    ${text ? `<p style="margin:6px 0 0;font-size:13px;color:#555;line-height:1.6;">${text}</p>` : ""}
                    ${extra || ""}
                  </td>
                </tr>
              </table>`;
}

/** Bouton arrondi rouge marque ; `outline` pour un bouton secondaire. */
export function brandButton(href: string, label: string, opts: { outline?: boolean } = {}): string {
  const style = opts.outline
    ? `background:#ffffff;color:${BRAND_RED};border:1px solid ${BRAND_RED};`
    : `background:${BRAND_RED};color:#ffffff;`;
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
                <tr>
                  <td align="center">
                    <a href="${escapeHTML(href)}" style="display:inline-block;${style}text-decoration:none;padding:14px 36px;border-radius:999px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;">${label}</a>
                  </td>
                </tr>
              </table>`;
}

/** Phrase de contact avec l'adresse de l'équipe. */
export function brandContact(text: string): string {
  return `<p style="margin:16px 0 0;font-size:14px;color:#888;line-height:1.6;">
                ${text}
                <a href="mailto:${CONTACT_EMAIL}" style="color:${BRAND_RED};text-decoration:none;">${CONTACT_EMAIL}</a>
              </p>`;
}

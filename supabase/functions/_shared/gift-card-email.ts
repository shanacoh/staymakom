// Email de la carte cadeau (habillage de référence : photo désert, bannière, carte, bouton rouge).
// Un seul endroit pour fabriquer et envoyer cet email : utilisé par send-gift-card (aperçu /
// renvoi depuis le back-office) et par l'activation d'une carte payée (gift-card-payment.ts).

import { BRAND_RED, brandButton, brandContact, brandEmail, brandGreeting } from './email-brand.ts';

export type GiftCardEmailData = {
  code: string;
  amount: number;
  currency: string;
  sender_name: string;
  recipient_name?: string | null;
  message?: string | null;
  valid_until: string;
  /** Langue du site au moment de l'achat. Seuls l'hébreu et l'anglais existent pour cet email. */
  language?: string | null;
};

const escapeHTML = (str: string): string => {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const formatCurrency = (amount: number, currency: string): string => {
  const symbols: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€', GBP: '£' };
  return `${symbols[currency] || currency}${Math.round(amount).toLocaleString('en-US')}`;
};

export function buildGiftCardEmail(card: GiftCardEmailData): { subject: string; html: string } {
  const isHebrew = card.language === 'he';
  const expiresAt = new Date(card.valid_until);
  const senderName = card.sender_name;

  const messageHtml = card.message
    ? `<table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF9F6;border-radius:8px;border:1px solid #eee;margin-bottom:24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#999;">${isHebrew ? 'ההודעה שלהם' : 'Their message'}</p>
                    <p style="margin:0;font-size:16px;color:#1a1a1a;line-height:1.6;font-style:italic;">"${escapeHTML(card.message)}"</p>
                  </td>
                </tr>
              </table>`
    : '';

  const codeHtml = `<table width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${BRAND_RED};border-radius:12px;margin-bottom:24px;">
                <tr>
                  <td style="padding:28px 24px;text-align:center;">
                    <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND_RED};">${isHebrew ? 'קוד הכרטיס שלך' : 'Your gift card code'}</p>
                    <p style="margin:0 0 16px;font-size:30px;font-weight:800;color:#1a1a1a;">${formatCurrency(card.amount, card.currency || 'ILS')}</p>
                    <div style="display:inline-block;border:1px dashed ${BRAND_RED};border-radius:6px;padding:12px 24px;background:#FAF9F6;">
                      <span dir="ltr" style="font-family:'Courier New',monospace;font-size:24px;font-weight:700;letter-spacing:0.15em;color:#1a1a1a;">${escapeHTML(card.code)}</span>
                    </div>
                    <p style="margin:16px 0 0;font-size:13px;color:#555;line-height:1.6;">${isHebrew
                      ? 'השתמש/י בקוד זה בעת ביצוע ההזמנה באתר שלנו כדי לממש את המתנה שלך.'
                      : 'Use this code during checkout on our website to redeem your gift.'}</p>
                    <p style="margin:8px 0 0;font-size:12px;color:#999;">${isHebrew
                      ? `כרטיס זה תקף עד ${expiresAt.toLocaleDateString('he-IL')}`
                      : `This gift card is valid until ${expiresAt.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`}</p>
                  </td>
                </tr>
              </table>`;

  const html = brandEmail({
    lang: isHebrew ? 'he' : 'en',
    rtl: isHebrew,
    pageTitle: isHebrew ? 'כרטיס מתנה · Staymakom' : 'Gift Card · Staymakom',
    eyebrow: isHebrew ? 'כרטיס מתנה' : 'Gift card',
    banner: isHebrew ? '🎁 קיבלת מתנה!' : '🎁 You\'ve Received a Gift!',
    body: `
              ${brandGreeting(isHebrew
                ? `<strong>${escapeHTML(senderName)}</strong> שלח/ה לך כרטיס מתנה של Staymakom!`
                : `<strong>${escapeHTML(senderName)}</strong> has sent you a Staymakom gift card!`)}
              ${messageHtml}
              ${codeHtml}
              ${brandButton('https://www.staymakom.com', isHebrew ? 'גלה חוויות' : 'Discover experiences')}
              ${brandContact(isHebrew ? 'שאלות? צור/י קשר:' : 'Questions? Contact us at')}`,
  });

  const subject = isHebrew
    ? `🎁 ${senderName} שלח/ה לך מתנה מ-Staymakom!`
    : `🎁 ${senderName} sent you a Staymakom gift!`;

  return { subject, html };
}

/** Envoie l'email de la carte à une adresse. Lève une erreur si Resend refuse. */
export async function sendGiftCardEmail(
  card: GiftCardEmailData,
  to: string,
  subjectPrefix = '',
): Promise<void> {
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY manquant');
  const { subject, html } = buildGiftCardEmail(card);

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${RESEND_API_KEY}` },
    body: JSON.stringify({
      from: 'Staymakom Gifts <gifts@staymakom.com>',
      to: [to],
      reply_to: 'shana@staymakom.com',
      subject: `${subjectPrefix}${subject}`,
      html,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend: ${response.status} ${await response.text()}`);
  }
}

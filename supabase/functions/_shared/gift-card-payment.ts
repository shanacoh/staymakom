// Activation d'une carte cadeau payée.
//
// Une carte achetée sur le site naît « en attente de paiement » (pending_payment) et n'est
// pas utilisable. Dès que Revolut confirme le paiement, elle passe à « sent » (active) et les
// emails partent. Deux chemins peuvent l'activer, sans se marcher dessus :
//  - confirm-gift-card-payment : juste après le paiement, depuis la page du client ;
//  - revolut-webhook : le filet de sécurité si le client ferme la page trop tôt.
// Le passage pending_payment → sent est un seul UPDATE conditionnel : un seul des deux
// chemins le gagne, c'est lui seul qui envoie les emails (pas de doublon).

import { sendGiftCardEmail } from './gift-card-email.ts';

// deno-lint-ignore no-explicit-any
type ServiceClient = any;

export const GIFT_CARD_MIN_ILS = 100;
export const GIFT_CARD_MAX_ILS = 10000;

/** États Revolut qui valent « argent reçu » (même règle que les expériences). */
export function isPaidRevolutState(state: string): boolean {
  return state === 'COMPLETED' || state === 'AUTHORISED';
}

type ActivatedCard = {
  id: string;
  code: string;
  amount: number;
  currency: string;
  sender_name: string;
  sender_email: string;
  recipient_name: string | null;
  recipient_email: string;
  message: string | null;
  language: string | null;
  expires_at: string;
};

export type ActivationResult =
  | { outcome: 'activated'; code: string }
  | { outcome: 'already_active'; code: string }
  | { outcome: 'not_found' };

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

/** Email interne à Shana (pas un email client : format simple, comme les autres alertes). */
async function sendAdminEmail(subject: string, html: string): Promise<void> {
  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
  if (!RESEND_API_KEY) return;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'StayMakom <reservations@staymakom.com>',
        to: ['shana@staymakom.com'],
        subject,
        html,
      }),
    });
  } catch (err) {
    console.error('Gift card admin email failed:', err);
  }
}

/** Envoie la carte au destinataire, une copie à l'acheteur, et prévient Shana. */
async function sendActivationEmails(card: ActivatedCard): Promise<void> {
  const emailData = {
    code: card.code,
    amount: Number(card.amount),
    currency: card.currency || 'ILS',
    sender_name: card.sender_name,
    recipient_name: card.recipient_name,
    message: card.message,
    valid_until: card.expires_at,
    language: card.language,
  };
  const failures: string[] = [];

  try {
    await sendGiftCardEmail(emailData, card.recipient_email);
  } catch (err) {
    failures.push(`destinataire (${card.recipient_email}) : ${err instanceof Error ? err.message : err}`);
  }

  const buyerIsRecipient = card.sender_email.trim().toLowerCase() === card.recipient_email.trim().toLowerCase();
  if (!buyerIsRecipient) {
    try {
      await sendGiftCardEmail(emailData, card.sender_email, card.language === 'he' ? '[עותק] ' : '[Your copy] ');
    } catch (err) {
      failures.push(`acheteur (${card.sender_email}) : ${err instanceof Error ? err.message : err}`);
    }
  }

  const amount = `₪${Math.round(Number(card.amount)).toLocaleString('en-US')}`;
  const failureHtml = failures.length > 0
    ? `<p style="color:#ad1414;font-weight:700;">⚠️ Email non parti : ${failures.map(escapeHtml).join(' ; ')}. La carte est bien active : renvoie le code à la main.</p>`
    : '';

  await sendAdminEmail(
    `${failures.length > 0 ? '⚠️ ' : '🎁 '}Carte cadeau vendue : ${amount}`,
    `<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;background:#fff;border-radius:8px;border:1px solid #eee;">
      <h2 style="color:#1A1814;margin:0 0 16px;">🎁 Nouvelle carte cadeau payée</h2>
      ${failureHtml}
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Montant</td><td style="padding:8px 0;font-weight:700;">${amount}</td></tr>
        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Code</td><td style="padding:8px 0;font-family:monospace;">${escapeHtml(card.code)}</td></tr>
        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Acheteur</td><td style="padding:8px 0;">${escapeHtml(card.sender_name)} (${escapeHtml(card.sender_email)})</td></tr>
        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Destinataire</td><td style="padding:8px 0;">${escapeHtml(card.recipient_name || '-')} (${escapeHtml(card.recipient_email)})</td></tr>
      </table>
      <a href="https://www.staymakom.com/admin/gift-cards/${card.id}" style="display:inline-block;margin-top:20px;background:#ad1414;color:#fff;text-decoration:none;padding:10px 20px;border-radius:999px;font-size:13px;font-weight:700;">Voir dans le back-office</a>
    </div>`,
  );
}

/**
 * Active la carte liée à cette commande Revolut, à appeler UNIQUEMENT après avoir vérifié
 * chez Revolut que la commande est payée. Sans effet si la carte est déjà active.
 */
export async function activatePaidGiftCard(
  supabase: ServiceClient,
  revolutOrderId: string,
): Promise<ActivationResult> {
  const now = new Date().toISOString();
  const { data: rows, error } = await supabase
    .from('gift_cards')
    .update({ status: 'sent', payment_status: 'paid', paid_at: now, sent_at: now, delivery_date: now })
    .eq('revolut_order_id', revolutOrderId)
    .eq('status', 'pending_payment')
    .select('id, code, amount, currency, sender_name, sender_email, recipient_name, recipient_email, message, language, expires_at');

  if (error) throw error;

  if (rows && rows.length > 0) {
    const card = rows[0] as ActivatedCard;
    await sendActivationEmails(card);
    return { outcome: 'activated', code: card.code };
  }

  const { data: existing, error: readError } = await supabase
    .from('gift_cards')
    .select('code')
    .eq('revolut_order_id', revolutOrderId)
    .maybeSingle();
  if (readError) throw readError;
  return existing ? { outcome: 'already_active', code: existing.code } : { outcome: 'not_found' };
}

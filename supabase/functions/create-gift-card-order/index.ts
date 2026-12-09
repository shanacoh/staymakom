// create-gift-card-order — Edge Function
// Achat d'une carte cadeau par n'importe quel visiteur (connecté ou non).
// 1. Vérifie le formulaire (montant entre ₪100 et ₪10 000, emails, longueurs).
// 2. Crée la commande Revolut du montant exact (le prix est fixé ici, jamais par le navigateur).
// 3. Enregistre la carte « en attente de paiement » : inutilisable tant que Revolut n'a pas encaissé.
// Le code de la carte n'est PAS renvoyé ici : il n'est donné qu'après paiement
// (confirm-gift-card-payment), sinon on pourrait l'obtenir sans payer.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  createRevolutSiteOrder,
  getRevolutEnvMode,
  getRevolutMerchantPublicKey,
} from '../_shared/revolut-order.ts';
import { GIFT_CARD_MAX_ILS, GIFT_CARD_MIN_ILS } from '../_shared/gift-card-payment.ts';

const ALLOWED_ORIGINS: (string | RegExp)[] = [
  'https://staymakom.com',
  'https://www.staymakom.com',
  /\.lovable\.app$/,
  /\.lovableproject\.com$/,
  /\.vercel\.app$/,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:8080',
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  const isAllowed = ALLOWED_ORIGINS.some(o => (typeof o === 'string' ? o === origin : o.test(origin)));
  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : 'https://www.staymakom.com',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME = 100;
const MAX_MESSAGE = 150;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Code du type MK-ABCD-EFGH, tiré au hasard de façon sûre (pas de Math.random). */
function generateGiftCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, b => CODE_CHARS[b % CODE_CHARS.length]).join('');
  return `MK-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ success: false, error: 'Method not allowed' }, 405);

  try {
    const body = await req.json();

    const amount = Math.round(Number(body.amount));
    if (!Number.isFinite(amount) || amount < GIFT_CARD_MIN_ILS || amount > GIFT_CARD_MAX_ILS) {
      return json({ success: false, error_code: 'invalid_amount' }, 400);
    }

    const senderName = text(body.sender_name, MAX_NAME);
    const senderEmail = text(body.sender_email, 254);
    if (!senderName || !senderEmail || !EMAIL_REGEX.test(senderEmail)) {
      return json({ success: false, error_code: 'invalid_sender' }, 400);
    }

    const recipientEmailRaw = text(body.recipient_email, 254);
    if (recipientEmailRaw && !EMAIL_REGEX.test(recipientEmailRaw)) {
      return json({ success: false, error_code: 'invalid_recipient' }, 400);
    }
    const recipientEmail = recipientEmailRaw || senderEmail;
    const recipientName = text(body.recipient_name, MAX_NAME);
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, MAX_MESSAGE) || null : null;
    const language = typeof body.language === 'string' && /^[a-z]{2}$/.test(body.language) ? body.language : 'en';

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    const cardId = crypto.randomUUID();
    const order = await createRevolutSiteOrder({
      amount,
      currency: 'ILS',
      description: `StayMakom · Gift card ₪${amount}`,
      reference: cardId,
      customerEmail: senderEmail,
      customerName: senderName,
    });

    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    // Le code doit être unique : en cas de collision (rarissime), on en tire un autre.
    let inserted = false;
    for (let attempt = 0; attempt < 3 && !inserted; attempt++) {
      const { error } = await supabase.from('gift_cards').insert({
        id: cardId,
        code: generateGiftCode(),
        type: 'amount',
        amount,
        currency: 'ILS',
        sender_name: senderName,
        sender_email: senderEmail,
        recipient_name: recipientName,
        recipient_email: recipientEmail,
        message,
        delivery_type: 'now',
        delivery_date: now.toISOString(),
        status: 'pending_payment',
        payment_status: 'pending',
        revolut_order_id: order.orderId,
        language,
        expires_at: expiresAt.toISOString(),
      });
      if (!error) inserted = true;
      else if (error.code !== '23505') throw error;
    }
    if (!inserted) throw new Error('Could not generate a unique gift card code');

    return json({
      success: true,
      gift_card_id: cardId,
      revolut_public_id: order.publicId,
      merchant_public_key: getRevolutMerchantPublicKey(),
      environment: getRevolutEnvMode(),
      amount,
      currency: 'ILS',
    });
  } catch (err) {
    console.error('create-gift-card-order error:', err);
    return json({ success: false, error: 'internal_error' }, 500);
  }
});

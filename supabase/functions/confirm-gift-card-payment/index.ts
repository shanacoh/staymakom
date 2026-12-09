// confirm-gift-card-payment — Edge Function
// Appelée par la page carte cadeau juste après que le widget Revolut annonce un paiement réussi.
// Ne fait jamais confiance au navigateur : revérifie la commande directement chez Revolut,
// puis active la carte (et envoie les emails) si l'argent est bien reçu.
// Le webhook Revolut fait la même chose en filet de sécurité si cet appel n'arrive jamais.
// Renvoie le code de la carte uniquement si elle est payée.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { fetchRevolutOrder } from '../_shared/revolut-order.ts';
import { activatePaidGiftCard, isPaidRevolutState } from '../_shared/gift-card-payment.ts';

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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ success: false, error: 'Method not allowed' }, 405);

  try {
    const { gift_card_id } = await req.json();
    if (typeof gift_card_id !== 'string' || !UUID_REGEX.test(gift_card_id)) {
      return json({ success: false, error: 'invalid_id' }, 400);
    }

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: card, error } = await supabase
      .from('gift_cards')
      .select('code, status, payment_status, revolut_order_id')
      .eq('id', gift_card_id)
      .maybeSingle();
    if (error) throw error;
    if (!card || !card.revolut_order_id) return json({ success: false, error: 'not_found' }, 404);

    // Déjà activée (le webhook a parfois été plus rapide) : on donne le code.
    if (card.payment_status === 'paid') return json({ success: true, code: card.code });

    const order = await fetchRevolutOrder(card.revolut_order_id);
    if (!isPaidRevolutState(order.state)) {
      return json({ success: false, error: 'not_paid', state: order.state }, 409);
    }

    const result = await activatePaidGiftCard(supabase, card.revolut_order_id);
    if (result.outcome === 'not_found') return json({ success: false, error: 'not_found' }, 404);
    return json({ success: true, code: result.code });
  } catch (err) {
    console.error('confirm-gift-card-payment error:', err);
    return json({ success: false, error: 'internal_error' }, 500);
  }
});

// process-standalone-payment — Edge Function
// Crée l'ordre de paiement Revolut puis la réservation "Experience Only" en base,
// dans cet ordre (paiement d'abord), pour que standalone_bookings référence toujours
// exactement l'ordre Revolut réellement créé. Ne touche pas à process-standalone-booking.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { slotsForDate } from '../_shared/time-slot.ts';
import { loadSupplierPrices, supplierCostOf } from '../_shared/supplier-cost.ts';
import { toClientLocale } from '../_shared/translations/catalog.ts';
import { SITE_ORDER_METADATA, toRevolutPhone } from '../_shared/revolut-order.ts';
import { oneCodePerOrderViolation, singleDiscountCode } from '../_shared/discount-codes/rules.ts';

const ALLOWED_ORIGINS: (string | RegExp)[] = [
  'https://staymakom.com',
  'https://www.staymakom.com',
  /\.lovable\.app$/,
  /\.lovableproject\.com$/,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:8080',
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get('origin') || '';
  const isAllowed = ALLOWED_ORIGINS.some(o =>
    typeof o === 'string' ? o === origin : o.test(origin)
  );
  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : 'https://staymakom.com',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function getEnvMode(): 'production' | 'dev' {
  const raw = (Deno.env.get('REVOLUT_ENVIRONMENT') || Deno.env.get('ENVIRONMENT') || '').trim().toLowerCase();
  return ['production', 'prod', 'live'].includes(raw) ? 'production' : 'dev';
}

function getRevolutBaseUrl(): string {
  return getEnvMode() === 'production'
    ? 'https://merchant.revolut.com/api'
    : 'https://sandbox-merchant.revolut.com/api';
}

function getSecretKey(): string {
  const isProd = getEnvMode() === 'production';
  return Deno.env.get(isProd ? 'REVOLUT_SECRET_KEY_PROD' : 'REVOLUT_SECRET_KEY') || '';
}

function getMerchantPublicKey(): string {
  const isProd = getEnvMode() === 'production';
  return Deno.env.get(isProd ? 'REVOLUT_PUBLIC_KEY_PROD' : 'REVOLUT_PUBLIC_KEY') || '';
}

async function createRevolutOrder(params: {
  amount: number;
  currency: string;
  description: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string | null;
  customerBirthDate?: string | null;
  bookingRef: string;
}): Promise<{ orderId: string; publicId: string }> {
  const amountInCents = Math.round(params.amount * 100);

  const payload = {
    amount: amountInCents,
    currency: params.currency.toUpperCase(),
    description: params.description,
    merchant_order_ext_ref: params.bookingRef,
    customer: {
      email: params.customerEmail,
      full_name: params.customerName,
      phone: toRevolutPhone(params.customerPhone),
      date_of_birth: params.customerBirthDate || undefined,
    },
    metadata: { ...SITE_ORDER_METADATA },
  };

  const response = await fetch(`${getRevolutBaseUrl()}/orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
      'Revolut-Api-Version': '2024-09-01',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Revolut create-order failed: ${response.status} — ${errorText}`);
  }

  const data = await response.json();
  return {
    orderId: data.id,
    publicId: data.token || data.public_id,
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ success: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);
  // Commande dont le code est réservé mais pas encore enregistrée : à libérer en cas d'erreur imprévue.
  let codeHeldForBooking: string | null = null;

  try {
    const body = await req.json();
    const {
      experience_id,
      booking_date,
      time_slot,
      // Nouveau : adultes et enfants distincts. Rétrocompatibilité : si absent, party_size est utilisé.
      adults: adultsRaw,
      children: childrenRaw,
      party_size: legacyPartySize,
      customer_name,
      customer_email,
      customer_phone,
      customer_birth_date,
      selected_extras_ids,
      selected_rate_option_id,
      gift_card: giftCardPayload,
      lang,
      client_locale: clientLocaleRaw,
      special_requests: specialRequestsRaw,
    } = body;

    // Un seul code de réduction par commande (code promo OU crédit séjour) : contrôlé ici, côté
    // serveur, quelle que soit la forme de la demande. La carte cadeau (moyen de paiement) n'est pas comptée.
    const codeViolation = oneCodePerOrderViolation(body);
    if (codeViolation) {
      return new Response(JSON.stringify({ success: false, error: codeViolation, error_code: codeViolation }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const preferredLang = ['fr', 'en', 'he'].includes(lang) ? lang : null;
    // Langue de la page (es / ru / de compris) : badge dans le back-office.
    const clientLocale = toClientLocale(clientLocaleRaw);
    // « Demandes particulières » saisies au checkout : texte libre, transmis tel quel au prestataire.
    const specialRequests = typeof specialRequestsRaw === 'string' && specialRequestsRaw.trim()
      ? specialRequestsRaw.trim().slice(0, 2000)
      : null;

    const adults: number = typeof adultsRaw === 'number' ? adultsRaw : (legacyPartySize ?? 1);
    const children: number = typeof childrenRaw === 'number' ? childrenRaw : 0;
    const totalParty = adults + children;

    // ── Validation des champs requis ──────────────────────────────────────────
    if (!experience_id || !booking_date || !customer_name || !customer_email) {
      return new Response(JSON.stringify({ success: false, error: 'Champs requis manquants' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (adults < 1) {
      return new Response(JSON.stringify({ success: false, error: 'Au moins 1 adulte est requis' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Récupérer l'expérience ────────────────────────────────────────────────
    const { data: experience, error: expError } = await supabase
      .from('standalone_experiences')
      .select('id, title, base_price, base_price_child, has_child_price, base_price_type, currency, min_party, max_party, has_time_slots, time_slots, session_labels, has_rate_options, status')
      .eq('id', experience_id)
      .single();

    if (expError || !experience) {
      return new Response(JSON.stringify({ success: false, error: 'Expérience introuvable' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (experience.status !== 'published') {
      return new Response(JSON.stringify({ success: false, error: 'Expérience non disponible' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Valider la taille du groupe ───────────────────────────────────────────
    if (totalParty < experience.min_party || totalParty > experience.max_party) {
      return new Response(JSON.stringify({
        success: false,
        error: `Groupe de ${totalParty} personnes non accepté (min ${experience.min_party}, max ${experience.max_party})`,
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Valider le créneau si applicable ─────────────────────────────────────
    let validatedTimeSlot: string | null = null;
    if (experience.has_time_slots) {
      // Horaires propres à la date choisie s'il y en a (ex. Hanoukka), sinon les horaires habituels.
      const availableSlots = slotsForDate(experience.time_slots, experience.session_labels, booking_date);
      if (!time_slot || !availableSlots.includes(time_slot)) {
        return new Response(JSON.stringify({ success: false, error: 'Créneau horaire invalide ou non sélectionné' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      validatedTimeSlot = time_slot;
    }

    // ── Re-valider l'option tarifaire choisie (jamais confiance au prix du client) ─
    let selectedRateOption: { id: string; label: string; label_fr: string | null; label_he: string | null; price_adult: number; price_child: number | null } | null = null;
    if (experience.has_rate_options) {
      if (!selected_rate_option_id) {
        return new Response(JSON.stringify({ success: false, error: 'Option tarifaire invalide ou non sélectionnée' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { data: rateOptionRow } = await supabase
        .from('standalone_rate_options')
        .select('id, label, label_fr, label_he, price_adult, price_child')
        .eq('id', selected_rate_option_id)
        .eq('experience_id', experience_id)
        .eq('is_available', true)
        .maybeSingle();
      if (!rateOptionRow) {
        return new Response(JSON.stringify({ success: false, error: 'Option tarifaire invalide ou non sélectionnée' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      selectedRateOption = rateOptionRow;
    }

    // ── Calculer le prix total côté serveur (jamais confiance au client) ─────
    // Formule : adultes × prix_adulte + enfants × prix_enfant (si tarif enfant activé)
    let basePrice: number;
    if (selectedRateOption) {
      const childUnitPrice = experience.has_child_price && selectedRateOption.price_child != null
        ? selectedRateOption.price_child
        : selectedRateOption.price_adult;
      basePrice = selectedRateOption.price_adult * adults + childUnitPrice * children;
    } else if (experience.base_price_type === 'fixed') {
      basePrice = experience.base_price;
    } else if (experience.has_child_price && experience.base_price_child && children > 0) {
      basePrice = experience.base_price * adults + experience.base_price_child * children;
    } else {
      basePrice = experience.base_price * totalParty;
    }

    // ── Re-valider les extras côté serveur (jamais confiance aux prix du client) ─
    let extrasTotal = 0;
    let extrasSnapshot: Array<{ id: string; title: string; price: number }> = [];
    if (Array.isArray(selected_extras_ids) && selected_extras_ids.length > 0) {
      const { data: extrasRows } = await supabase
        .from('standalone_extras')
        .select('id, title, price')
        .eq('experience_id', experience_id)
        .eq('is_available', true)
        .in('id', selected_extras_ids);
      extrasSnapshot = extrasRows ?? [];
      extrasTotal = extrasSnapshot.reduce((s: number, e: { price: number }) => s + (e.price || 0), 0);
    }
    basePrice = basePrice + extrasTotal;

    // ── Coût fournisseur (interne, jamais renvoyé au client) ─────────────────
    // Les codes promo et cartes cadeaux réduisent notre marge, pas ce qu'on doit au prestataire.
    const supplierCost = supplierCostOf({
      adults,
      children,
      priceType: experience.base_price_type,
      hasChildPrice: !!experience.has_child_price,
      prices: await loadSupplierPrices(supabase, experience_id, selectedRateOption?.id ?? null),
      hasExtras: extrasSnapshot.length > 0,
    });

    // ── Appliquer le code promo ou le crédit séjour ───────────────────────────
    // Réservé dans la base AVANT le paiement, en une seule opération verrouillée (reserve_promo_code) :
    // vérification complète (dates, limite, une seule fois par client, crédit réservé à son propriétaire),
    // réduction calculée et utilisation enregistrée. Code refusé = commande refusée, jamais un prix faux.
    const bookingId = crypto.randomUUID();
    let promoDiscount = 0;
    const discountCode = singleDiscountCode(body);

    if (discountCode) {
      if (!customer_email) {
        return new Response(JSON.stringify({ success: false, error: 'promo_invalid', error_code: 'invalid_input' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { data: reserved, error: reserveError } = await supabase.rpc('reserve_promo_code', {
        p_code: discountCode,
        p_email: String(customer_email),
        p_booking_id: bookingId,
        p_base_price: basePrice,
      });
      if (reserveError || !reserved?.valid) {
        const reason = reserved?.error || 'not_found';
        console.warn('Code refusé (standalone):', discountCode, reason, reserveError?.message);
        return new Response(JSON.stringify({ success: false, error: 'promo_invalid', error_code: reason }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      promoDiscount = Number(reserved.amount_discounted ?? 0);
      codeHeldForBooking = bookingId;
    }

    // Commande non créée après réservation du code : le client récupère son code.
    const releaseCode = async () => {
      if (!discountCode) return;
      codeHeldForBooking = null;
      try {
        await supabase.rpc('release_promo_code_reservation', { p_booking_id: bookingId });
      } catch (releaseErr) {
        console.error('⚠️ Code non libéré (standalone):', bookingId, releaseErr);
      }
    };

    const priceAfterPromo = Math.max(0, basePrice - promoDiscount);

    // ── Appliquer la carte cadeau ─────────────────────────────────────────────
    let giftCardApplied = 0;
    if (giftCardPayload?.id && giftCardPayload?.amount_to_apply > 0) {
      const { data: gcRow } = await supabase
        .from('gift_cards')
        .select('id, amount, amount_used, status, expires_at')
        .eq('id', giftCardPayload.id)
        .maybeSingle();
      if (gcRow && gcRow.status !== 'redeemed' && new Date(gcRow.expires_at) >= new Date()) {
        const availableBalance = gcRow.amount - (gcRow.amount_used ?? 0);
        giftCardApplied = Math.min(availableBalance, priceAfterPromo, giftCardPayload.amount_to_apply);
      }
    }

    const sellPrice = Math.max(0, priceAfterPromo - giftCardApplied);

    // ── Cas carte cadeau couvre 100% : pas d'ordre Revolut nécessaire ─────────
    if (sellPrice === 0) {
      const { data: booking, error: bookingError } = await supabase
        .from('standalone_bookings')
        .insert([{
          id: bookingId,
          standalone_experience_id: experience_id,
          customer_name, customer_email,
          customer_phone: customer_phone || null,
          booking_date, time_slot: validatedTimeSlot,
          party_size: totalParty, adults_count: adults, children_count: children,
          sell_price: 0,
          supplier_cost: supplierCost,
          currency: experience.currency,
          status: 'confirmed', payment_status: 'paid',
          extras: extrasSnapshot.length > 0 ? extrasSnapshot : null,
          rate_option: selectedRateOption,
          preferred_lang: preferredLang,
          client_locale: clientLocale,
          special_requests: specialRequests,
        }])
        .select('id, confirmation_token')
        .single();

      if (bookingError || !booking) {
        await releaseCode();
        return new Response(JSON.stringify({ success: false, error: 'Impossible de créer la réservation' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      codeHeldForBooking = null;

      // Mettre à jour le solde de la carte cadeau (non-bloquant)
      if (giftCardPayload?.id && giftCardApplied > 0) {
        try {
          await supabase.from('gift_cards').update({
            amount_used: giftCardPayload.new_amount_used,
            status: giftCardPayload.is_fully_redeemed ? 'redeemed' : 'sent',
            ...(giftCardPayload.is_fully_redeemed ? { redeemed_at: new Date().toISOString() } : {}),
          }).eq('id', giftCardPayload.id);
        } catch (gcErr) {
          console.error('⚠️ Gift card update failed (non-blocking):', gcErr);
        }
      }

      return new Response(JSON.stringify({
        success: true,
        no_payment_required: true,
        booking_id: booking.id,
        confirmation_token: booking.confirmation_token,
      }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // ── Créer l'ordre Revolut AVANT la réservation ────────────────────────────
    const childSuffix = experience.has_child_price && children > 0
      ? ` (${adults} adultes + ${children} enfants)`
      : ` (${totalParty} pers.)`;
    const description = `StayMakom — ${experience.title}${childSuffix}`;
    let revolut: { orderId: string; publicId: string };

    try {
      revolut = await createRevolutOrder({
        amount: sellPrice,
        currency: experience.currency,
        description,
        customerEmail: customer_email,
        customerName: customer_name,
        customerPhone: customer_phone,
        customerBirthDate: customer_birth_date,
        bookingRef: bookingId,
      });
    } catch (err: unknown) {
      console.error('Revolut order creation error (standalone):', err);
      await releaseCode();
      return new Response(JSON.stringify({ success: false, error: 'Impossible de créer le paiement', details: getErrorMessage(err) }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ── Créer la réservation avec le paiement déjà connu (pas de fenêtre de désync) ──
    const { data: booking, error: bookingError } = await supabase
      .from('standalone_bookings')
      .insert([{
        id: bookingId,
        standalone_experience_id: experience_id,
        customer_name,
        customer_email,
        customer_phone: customer_phone || null,
        booking_date,
        time_slot: validatedTimeSlot,
        party_size: totalParty,
        adults_count: adults,
        children_count: children,
        sell_price: sellPrice,
        supplier_cost: supplierCost,
        currency: experience.currency,
        status: 'pending',
        payment_status: 'pending',
        revolut_order_id: revolut.orderId,
        revolut_public_id: revolut.publicId,
        extras: extrasSnapshot.length > 0 ? extrasSnapshot : null,
        rate_option: selectedRateOption,
        preferred_lang: preferredLang,
        client_locale: clientLocale,
        special_requests: specialRequests,
      }])
      .select('id, confirmation_token')
      .single();

    if (bookingError || !booking) {
      console.error('🚨 BOOKING_INSERT_FAILED_AFTER_ORDER_CREATED 🚨', JSON.stringify({
        bookingId,
        experience_id,
        customer_email,
        customer_name,
        revolutOrderId: revolut.orderId,
        revolutPublicId: revolut.publicId,
        error: bookingError,
        message: 'Un ordre Revolut a été créé mais la réservation standalone n\'a pas pu être enregistrée. Réconciliation manuelle requise si le client revient avec un paiement effectué.',
      }, null, 2));
      await releaseCode();
      return new Response(JSON.stringify({ success: false, error: 'Impossible de créer la réservation' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    codeHeldForBooking = null;

    // ── Mettre à jour le solde carte cadeau (utilisation partielle, non-bloquant) ──
    if (giftCardPayload?.id && giftCardApplied > 0) {
      try {
        await supabase.from('gift_cards').update({
          amount_used: giftCardPayload.new_amount_used,
          status: giftCardPayload.is_fully_redeemed ? 'redeemed' : 'sent',
          ...(giftCardPayload.is_fully_redeemed ? { redeemed_at: new Date().toISOString() } : {}),
        }).eq('id', giftCardPayload.id);
      } catch (gcErr) {
        console.error('⚠️ Gift card update failed (non-blocking):', gcErr);
      }
    }

    // L'utilisation du code est déjà enregistrée (réservée avant le paiement par reserve_promo_code).

    // ── Réponse au frontend ───────────────────────────────────────────────────
    return new Response(JSON.stringify({
      success: true,
      booking_id: booking.id,
      confirmation_token: booking.confirmation_token,
      revolut_order_id: revolut.orderId,
      revolut_public_id: revolut.publicId,
      merchant_public_key: getMerchantPublicKey(),
      environment: getEnvMode(),
      amount: sellPrice,
      currency: experience.currency,
      description,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (err: unknown) {
    console.error('process-standalone-payment unexpected error:', err);
    if (codeHeldForBooking) {
      try {
        await supabase.rpc('release_promo_code_reservation', { p_booking_id: codeHeldForBooking });
      } catch (releaseErr) {
        console.error('⚠️ Code non libéré après erreur (standalone):', codeHeldForBooking, releaseErr);
      }
    }
    return new Response(JSON.stringify({ success: false, error: 'Erreur interne', details: getErrorMessage(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

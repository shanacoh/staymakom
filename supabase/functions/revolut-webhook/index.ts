import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { fetchRevolutOrder, type RevolutOrderSummary } from '../_shared/revolut-order.ts';
import { activatePaidGiftCard, isPaidRevolutState } from '../_shared/gift-card-payment.ts';

/**
 * Envoie une alerte email à l'admin. Remplace les `console.error` muets par
 * une notification réellement vue par Shana — les logs Supabase ne sont
 * consultés par personne en pratique.
 */
async function sendAdminAlertEmail(subject: string, html: string): Promise<void> {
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
    console.error('Admin alert email failed to send:', err);
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function formatAmount(amount: number | null, currency: string | null): string {
  if (amount === null) return 'montant inconnu';
  const symbols: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€', GBP: '£' };
  return `${symbols[currency || ''] || `${currency || ''} `}${amount}`;
}

/**
 * Un paiement a réussi mais aucune réservation ne lui correspond. On l'inscrit au registre
 * (une seule ligne par commande, même si Revolut prévient deux fois), puis :
 *  - lien de paiement fait à la main dans Revolut (« hors site ») : email d'information tout de suite ;
 *  - commande créée par le site : rien tout de suite, car la réservation hôtel s'enregistre
 *    quelques secondes APRÈS le paiement. Le filet de sécurité (reconcile-standalone-bookings)
 *    revérifie 10 minutes plus tard et n'alerte que si la réservation n'est toujours pas là.
 * Renvoie une réponse d'erreur si l'inscription a échoué (Revolut réessaiera), sinon null.
 */
// deno-lint-ignore no-explicit-any
async function recordUnmatchedPayment(supabase: any, orderId: string): Promise<Response | null> {
  let order: RevolutOrderSummary | null = null;
  try {
    order = await fetchRevolutOrder(orderId);
  } catch (err) {
    // Revolut injoignable : origine inconnue, on la traite comme une commande du site pour que
    // le filet de sécurité la revérifie et alerte en cas de doute.
    console.error(`Could not read Revolut order ${orderId}:`, err);
  }

  if (order?.isAdminTest) {
    console.log(`Paid admin test order ${orderId} without booking: expected, nothing to do`);
    return null;
  }

  const origin = order && !order.isSiteOrder ? 'hors_site' : 'site';
  const { data: inserted, error } = await supabase
    .from('revolut_unmatched_payments')
    .upsert({
      order_id: orderId,
      origin,
      amount: order?.amount ?? null,
      currency: order?.currency ?? null,
      description: order?.description ?? null,
      customer_name: order?.customerName ?? null,
      customer_email: order?.customerEmail ?? null,
    }, { onConflict: 'order_id', ignoreDuplicates: true })
    .select('order_id');

  if (error) {
    console.error(`Failed to record unmatched payment ${orderId}:`, error);
    return new Response(JSON.stringify({ error: 'Database update failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const isFirstNotice = (inserted || []).length > 0;
  console.log(`Unmatched paid order ${orderId} recorded (origin=${origin}, first notice=${isFirstNotice})`);

  if (isFirstNotice && origin === 'hors_site' && order) {
    await sendAdminAlertEmail(
      `💰 Paiement reçu par lien Revolut (hors site) : ${formatAmount(order.amount, order.currency)}${order.description ? `, ${order.description}` : ''}`,
      `<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;background:#fff;border-radius:8px;border:1px solid #eee;">
        <h2 style="color:#1A1814;margin:0 0 8px;">💰 Paiement reçu hors du site</h2>
        <p style="color:#555;margin:0 0 16px;">Ce paiement vient d'un lien créé directement dans Revolut Business, pas depuis le site. Aucune réservation n'y est reliée, c'est normal. <b>Rien n'a planté.</b></p>
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="padding:8px 0;color:#888;font-size:13px;">Montant</td><td style="padding:8px 0;font-weight:700;">${formatAmount(order.amount, order.currency)}</td></tr>
          <tr><td style="padding:8px 0;color:#888;font-size:13px;">Description</td><td style="padding:8px 0;">${escapeHtml(order.description || 'non indiquée')}</td></tr>
          <tr><td style="padding:8px 0;color:#888;font-size:13px;">Client</td><td style="padding:8px 0;">${escapeHtml(order.customerName || 'non indiqué')} (${escapeHtml(order.customerEmail || 'email non indiqué')})</td></tr>
        </table>
        <p style="color:#555;margin:16px 0 0;">Si ce paiement correspond à une réservation, pense à la saisir ou à la mettre à jour dans le back-office.</p>
        <a href="https://staymakom.com/admin/bookings" style="display:inline-block;margin-top:16px;background:#ad1414;color:#fff;text-decoration:none;padding:10px 20px;border-radius:999px;font-size:13px;font-weight:700;">Ouvrir les réservations</a>
      </div>`,
    );
  }
  return null;
}

/**
 * Calcule la signature attendue selon la règle officielle Revolut.
 *
 * Revolut ne signe PAS le contenu seul : il signe la concaténation
 *   "v1" + "." + horodatage de la requête + "." + contenu brut
 * puis renvoie le résultat dans l'en-tête Revolut-Signature au format "v1=<hmac hex>".
 *
 * L'horodatage vient de l'en-tête Revolut-Request-Timestamp.
 * Doc : https://developer.revolut.com/docs/guides/merchant/monitor-and-observe/webhooks/verify-the-payload-signature
 */
async function computeExpectedSignature(
  timestamp: string,
  body: string,
  secret: string,
): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const payloadToSign = `v1.${timestamp}.${body}`;
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadToSign));
  const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
  return `v1=${hex}`;
}

/**
 * Vérifie la signature d'un webhook Revolut.
 *
 * L'en-tête peut contenir PLUSIEURS signatures séparées par des virgules — c'est le cas
 * pendant une rotation du secret de signature, où Revolut signe avec l'ancien ET le
 * nouveau secret. Il suffit qu'une seule corresponde pour que le message soit authentique.
 */
async function verifySignature(
  body: string,
  timestamp: string,
  signatureHeader: string,
  secret: string,
): Promise<boolean> {
  // Sans horodatage, la signature ne peut pas être recalculée : on refuse.
  if (!timestamp) return false;
  const expected = (await computeExpectedSignature(timestamp, body, secret)).toLowerCase();
  return signatureHeader
    .split(',')
    .map(s => s.trim().toLowerCase())
    .some(s => s === expected);
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const WEBHOOK_SECRET = Deno.env.get('REVOLUT_WEBHOOK_SIGNING_SECRET') || '';

  const rawBody = await req.text();

  if (WEBHOOK_SECRET) {
    const signatureHeader = req.headers.get('revolut-signature') || req.headers.get('x-revolut-signature') || '';
    const requestTimestamp = req.headers.get('revolut-request-timestamp') || '';
    if (signatureHeader) {
      const valid = await verifySignature(rawBody, requestTimestamp, signatureHeader, WEBHOOK_SECRET);
      if (!valid) {
        // Log détaillé : sans horodatage, la cause est un en-tête manquant ; sinon c'est
        // un secret qui ne correspond pas à celui du webhook configuré chez Revolut.
        console.error('Invalid webhook signature', JSON.stringify({
          hasTimestampHeader: !!requestTimestamp,
          signatureCount: signatureHeader.split(',').length,
          hint: requestTimestamp
            ? 'Horodatage présent : vérifier que REVOLUT_WEBHOOK_SIGNING_SECRET correspond au signing secret du webhook côté Revolut.'
            : 'En-tête Revolut-Request-Timestamp absent : impossible de recalculer la signature.',
        }));
        return new Response('Invalid signature', { status: 401 });
      }
    }
  }

  try {
    const event = JSON.parse(rawBody);
    const eventType = event.event || event.type;
    const orderId = event.order_id || event.data?.id;

    console.log(`Revolut webhook: ${eventType} for order ${orderId}`);

    if (!orderId) {
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    let paymentStatus: string | null = null;
    let paidAt: string | null = null;

    switch (eventType) {
      case 'ORDER_COMPLETED':
      case 'ORDER_AUTHORISED':
        paymentStatus = 'paid';
        paidAt = new Date().toISOString();
        break;
      case 'ORDER_PAYMENT_FAILED':
      case 'ORDER_FAILED':
      case 'ORDER_PAYMENT_DECLINED':
        paymentStatus = 'failed';
        break;
      case 'ORDER_CANCELLED':
        paymentStatus = 'refunded';
        break;
      default:
        console.log(`Unhandled event type: ${eventType}`);
    }

    if (paymentStatus) {
      // Tente la mise à jour sur une table par revolut_order_id, renvoie les lignes affectées.
      async function updateBookingTable(table: string, updateData: Record<string, unknown>, selectCols: string) {
        return await supabase
          .from(table)
          .update(updateData)
          .eq('revolut_order_id', orderId)
          .select(selectCols);
      }

      const hgUpdateData: Record<string, unknown> = { payment_status: paymentStatus };
      if (paidAt) hgUpdateData.paid_at = paidAt;

      const paymentId = event.data?.payments?.[0]?.id;
      if (paymentId) hgUpdateData.revolut_payment_id = paymentId;

      const paymentMethod = event.data?.payments?.[0]?.payment_method?.type;
      if (paymentMethod) hgUpdateData.payment_method = paymentMethod;

      // Update + récupérer les lignes affectées pour détecter les paiements orphelins
      // (paid event reçu pour un revolut_order_id qui n'a pas de booking en base).
      const { data: hgRows, error: hgError } = await updateBookingTable('bookings_hg', hgUpdateData, 'id, hg_booking_id');

      let matched = false;
      let dbError: unknown = hgError || null;

      if (hgError) {
        console.error('Failed to update bookings_hg payment status:', hgError);
      } else if (hgRows && hgRows.length > 0) {
        matched = true;
        console.log(`Updated bookings_hg payment_status=${paymentStatus} for order ${orderId}`);
      }

      // Pas trouvé (ou erreur) côté hôtel : on tente standalone_bookings (table distincte,
      // un même revolut_order_id ne peut matcher qu'une seule des deux tables).
      // standalone_bookings n'a pas de colonnes paid_at/revolut_payment_id/payment_method,
      // on ne met à jour que ce qui existe réellement sur cette table.
      if (!matched) {
        const standaloneUpdateData: Record<string, unknown> = { payment_status: paymentStatus };
        if (paymentStatus === 'paid') {
          standaloneUpdateData.status = 'confirmed';
        } else if (paymentStatus === 'refunded') {
          standaloneUpdateData.status = 'cancelled';
          standaloneUpdateData.is_cancelled = true;
          standaloneUpdateData.cancelled_at = new Date().toISOString();
        }

        // .neq('payment_status', paymentStatus) : on ne met à jour (et on n'envoie l'email
        // ci-dessous) que si l'état change réellement. Sans ce garde-fou, un webhook qui
        // arrive après que la confirmation immédiate côté client (confirm-standalone-payment)
        // ou le filet de sécurité (reconcile-standalone-bookings) a déjà confirmé la même
        // réservation renverrait un deuxième email "Nouvelle réservation" en double à Shana.
        const { data: standaloneRows, error: standaloneError } = await supabase
          .from('standalone_bookings')
          .update(standaloneUpdateData)
          .eq('revolut_order_id', orderId)
          .neq('payment_status', paymentStatus)
          .select('id, confirmation_token');

        if (standaloneError) {
          console.error('Failed to update standalone_bookings payment status:', standaloneError);
          dbError = standaloneError;
        } else if (standaloneRows && standaloneRows.length > 0) {
          matched = true;
          console.log(`Updated standalone_bookings payment_status=${paymentStatus} (status=${standaloneUpdateData.status ?? 'unchanged'}) for order ${orderId}`);

          // Notification admin quand une réservation standalone est payée
          if (paymentStatus === 'paid') {
            try {
              const bookingId = standaloneRows[0].id;

              const { data: booking } = await supabase
                .from('standalone_bookings')
                .select('customer_name, customer_email, booking_date, time_slot, party_size, sell_price, currency, standalone_experiences(title)')
                .eq('id', bookingId)
                .single();

              if (booking) {
                const exp = booking.standalone_experiences as { title: string } | null;
                const title = exp?.title || '-';
                const dateFormatted = new Date(booking.booking_date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
                const currencySymbol: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€' };
                const priceDisplay = `${currencySymbol[booking.currency] || booking.currency}${booking.sell_price}`;
                const timeDisplay = booking.time_slot ? ` à ${booking.time_slot}` : '';
                const backofficeUrl = `https://staymakom.com/admin/standalone-bookings`;

                await sendAdminAlertEmail(
                  `🎉 Nouvelle réservation : ${title}`,
                  `
                    <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;background:#fff;border-radius:8px;border:1px solid #eee;">
                      <h2 style="color:#1A1814;margin:0 0 16px;">🎉 Nouvelle réservation standalone</h2>
                      <table style="width:100%;border-collapse:collapse;">
                        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Expérience</td><td style="padding:8px 0;font-weight:600;">${title}</td></tr>
                        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Client</td><td style="padding:8px 0;">${booking.customer_name}</td></tr>
                        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Email</td><td style="padding:8px 0;">${booking.customer_email}</td></tr>
                        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Date</td><td style="padding:8px 0;">${dateFormatted}${timeDisplay}</td></tr>
                        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Participants</td><td style="padding:8px 0;">${booking.party_size} personne${booking.party_size > 1 ? 's' : ''}</td></tr>
                        <tr><td style="padding:8px 0;color:#888;font-size:13px;">Montant</td><td style="padding:8px 0;font-weight:700;color:#1A7A74;">${priceDisplay}</td></tr>
                      </table>
                      <a href="${backofficeUrl}" style="display:inline-block;margin-top:20px;background:#1A1814;color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-size:14px;">Voir dans le back office</a>
                    </div>
                  `,
                );
                console.log(`Admin notification sent for standalone booking ${bookingId}`);
              }
            } catch (notifErr) {
              console.error('Admin notification failed (non-blocking):', notifErr);
            }
          }
        } else {
          // Rien mis à jour : soit cette commande ne correspond à aucune réservation
          // (vrai paiement orphelin, voir plus bas), soit la réservation existe déjà
          // exactement dans cet état (confirmée entre-temps par un autre mécanisme) —
          // dans ce second cas, ce n'est pas une anomalie, juste un doublon silencieux.
          const { data: existing } = await supabase
            .from('standalone_bookings')
            .select('id')
            .eq('revolut_order_id', orderId)
            .maybeSingle();
          if (existing) {
            matched = true;
          }
        }
      }

      // Pas trouvé dans les deux tables historiques : ce paiement vient peut-être d'un
      // lien acompte/solde généré à la main depuis le back-office (create-booking-payment-link).
      // Ces paiements vivent dans standalone_booking_payments, une réservation pouvant en
      // accumuler plusieurs (acompte puis solde, ou plusieurs personnes qui paient leur part).
      if (!matched) {
        const { data: paymentRow, error: paymentFetchError } = await supabase
          .from('standalone_booking_payments')
          .select('id, booking_id, status')
          .eq('revolut_order_id', orderId)
          .maybeSingle();

        if (paymentFetchError) {
          dbError = paymentFetchError;
        } else if (paymentRow) {
          matched = true;

          // Idempotent : si un autre passage a déjà traité ce paiement, on ne refait rien.
          if (paymentRow.status !== paymentStatus) {
            const { error: updPaymentError } = await supabase
              .from('standalone_booking_payments')
              .update({ status: paymentStatus, paid_at: paymentStatus === 'paid' ? paidAt : null })
              .eq('id', paymentRow.id);

            if (updPaymentError) {
              dbError = updPaymentError;
            } else if (paymentStatus === 'paid') {
              // Recalcule l'état global de la réservation à partir de la somme des
              // paiements réussis : jamais un seul paiement isolé ne décide à lui seul.
              const { data: booking } = await supabase
                .from('standalone_bookings')
                .select('id, sell_price, currency, customer_name, customer_email, status, standalone_experiences(title)')
                .eq('id', paymentRow.booking_id)
                .maybeSingle();

              const { data: allPayments } = await supabase
                .from('standalone_booking_payments')
                .select('amount, status')
                .eq('booking_id', paymentRow.booking_id);

              if (booking && allPayments) {
                const totalPaid = allPayments
                  .filter((p: { status: string }) => p.status === 'paid')
                  .reduce((sum: number, p: { amount: number }) => sum + Number(p.amount), 0);
                const isFullyPaid = totalPaid >= Number(booking.sell_price);

                const { error: updBookingError } = await supabase
                  .from('standalone_bookings')
                  .update({
                    payment_status: isFullyPaid ? 'paid' : 'deposit_paid',
                    status: 'confirmed',
                  })
                  .eq('id', booking.id);

                if (updBookingError) {
                  dbError = updBookingError;
                } else {
                  const exp = booking.standalone_experiences as { title: string } | null;
                  const currencySymbol: Record<string, string> = { ILS: '₪', USD: '$', EUR: '€' };
                  const amountDisplay = `${currencySymbol[booking.currency] || booking.currency}${totalPaid}`;
                  await sendAdminAlertEmail(
                    isFullyPaid ? `✅ Solde reçu : ${exp?.title || 'Réservation'}` : `💶 Acompte reçu : ${exp?.title || 'Réservation'}`,
                    `<div style="font-family:Arial,sans-serif;padding:16px;">
                      <p><b>${isFullyPaid ? 'Réservation soldée' : 'Acompte payé'}</b> pour ${exp?.title || 'une réservation'}.</p>
                      <p>Client : ${booking.customer_name} (${booking.customer_email})</p>
                      <p>Total payé à ce jour : ${amountDisplay} sur ${currencySymbol[booking.currency] || booking.currency}${booking.sell_price}</p>
                      <a href="https://staymakom.com/admin/bookings" style="display:inline-block;margin-top:12px;background:#ad1414;color:#fff;text-decoration:none;padding:10px 20px;border-radius:999px;font-size:13px;font-weight:700;">Voir dans le back office</a>
                    </div>`,
                  );
                }
              }
            }
          }
        }
      }

      // Toujours pas trouvé : c'est peut-être l'achat d'une carte cadeau sur le site.
      // Payée → la carte devient utilisable et les emails partent (sans doublon si la page
      // du client l'a déjà fait). Échec/annulation → la carte reste « en attente », inutilisable.
      if (!matched && !dbError) {
        try {
          if (paymentStatus === 'paid') {
            const { data: pendingCard, error: pendingError } = await supabase
              .from('gift_cards')
              .select('id')
              .eq('revolut_order_id', orderId)
              .maybeSingle();
            if (pendingError) {
              dbError = pendingError;
            } else if (pendingCard) {
              matched = true;
              // Une carte vaut de l'argent : on ne croit pas le seul message reçu, on
              // redemande à Revolut si la commande est vraiment payée avant de l'activer.
              const order = await fetchRevolutOrder(orderId);
              if (isPaidRevolutState(order.state)) {
                const result = await activatePaidGiftCard(supabase, orderId);
                console.log(`Gift card for order ${orderId}: ${result.outcome}`);
              } else {
                console.warn(`Gift card order ${orderId} announced paid but Revolut says ${order.state}: not activated`);
              }
            }
          } else {
            const { data: giftCard, error: giftCardError } = await supabase
              .from('gift_cards')
              .select('id')
              .eq('revolut_order_id', orderId)
              .maybeSingle();
            if (giftCardError) dbError = giftCardError;
            else if (giftCard) matched = true;
          }
        } catch (giftCardErr) {
          dbError = giftCardErr;
        }
      }

      if (dbError) {
        // Une vraie erreur SQL est survenue (pas juste "aucune ligne trouvée") : on prévient
        // Shana par email plutôt qu'un simple log, et on répond en erreur pour que Revolut
        // réessaie ce webhook automatiquement.
        await sendAdminAlertEmail(
          `⚠️ Erreur webhook Revolut : commande ${orderId}`,
          `<div style="font-family:Arial,sans-serif;padding:16px;">
            <p>La mise à jour d'une réservation après un événement Revolut (<b>${eventType}</b>, commande <b>${orderId}</b>) a échoué en base de données.</p>
            <p>Erreur : <code>${String((dbError as { message?: string })?.message || dbError)}</code></p>
            <p>Le paiement a peut-être réussi côté Revolut sans que le statut soit mis à jour sur le site. À vérifier manuellement.</p>
          </div>`,
        );
        return new Response(JSON.stringify({ error: 'Database update failed' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (!matched) {
        if (paymentStatus !== 'paid') {
          // Paiement échoué, annulé ou commande expirée sans réservation en face : aucun
          // argent n'a été reçu, il n'y a rien à signaler.
          console.log(`No booking for ${eventType} on order ${orderId}: no money received, nothing to do`);
        } else {
          const response = await recordUnmatchedPayment(supabase, orderId);
          if (response) return response;
        }
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return new Response(JSON.stringify({ error: 'Processing failed' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});

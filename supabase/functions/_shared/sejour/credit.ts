// Crédit expérience des séjours hôtel : émission, uniquement après un paiement réellement confirmé.
//
// Pourquoi une vérification auprès de Revolut : une réservation d'hôtel est enregistrée « payée »
// dès sa création par le site (bug connu, non corrigé ici : interdit de toucher au paiement et au
// checkout). On ne s'y fie donc pas. Avant d'émettre un crédit, on relit la commande Revolut de la
// réservation (lecture seule, même outil que la tâche de rapprochement des paiements) et on exige :
//   - une commande Revolut rattachée à cette seule réservation ;
//   - l'état « payée » côté Revolut (COMPLETED, ou AUTHORISED comme le reste du site) ;
//   - un montant cohérent avec ce que la réservation dit avoir encaissé (même devise).
// Ensuite seulement la base crée le code (fonction issue_stay_credit, atomique et idempotente).

import { fetchRevolutOrder } from "../revolut-order.ts";

// deno-lint-ignore no-explicit-any
type Admin = any;

const PAID_STATES = ["COMPLETED", "AUTHORISED"];

export interface StayBooking {
  id: string;
  hg_booking_id: string | null;
  experience_id: string | null;
  hotel_id: string | null;
  hotel_name: string | null;
  customer_name: string | null;
  customer_email: string | null;
  checkin: string | null;
  checkout: string | null;
  nights: number | null;
  status: string | null;
  is_cancelled: boolean | null;
  payment_status: string | null;
  revolut_order_id: string | null;
  paid_amount: number | null;
  sell_price: number | null;
  currency: string | null;
  preferred_lang: string | null;
  client_locale: string | null;
  created_at: string;
  experiences2: { id: string; offer_type: string | null; title: string | null; title_fr: string | null; title_he: string | null } | null;
  hotels2: { id: string; name: string | null; name_fr: string | null; name_he: string | null } | null;
}

export interface StayCredit {
  id: string;
  code: string;
  discount_amount: number;
  valid_until: string;
  owner_email: string | null;
  credit_notified_at: string | null;
  is_active: boolean;
}

export const STAY_BOOKING_FIELDS =
  "id, hg_booking_id, experience_id, hotel_id, hotel_name, customer_name, customer_email, checkin, checkout, nights, status, is_cancelled, payment_status, revolut_order_id, paid_amount, sell_price, currency, preferred_lang, client_locale, created_at, experiences2(id, offer_type, title, title_fr, title_he), hotels2(id, name, name_fr, name_he)";

export function isSejourBooking(booking: Pick<StayBooking, "experiences2"> | null | undefined): boolean {
  return booking?.experiences2?.offer_type === "sejour";
}

/** Réservation de séjour par jeton de confirmation (de préférence) ou numéro HyperGuest. */
export async function findStayBooking(
  admin: Admin,
  ref: { confirmationToken?: unknown; hgBookingId?: unknown },
): Promise<StayBooking | null> {
  const byToken = typeof ref.confirmationToken === "string" && ref.confirmationToken;
  const byHg = typeof ref.hgBookingId === "string" && ref.hgBookingId;
  if (!byToken && !byHg) return null;
  const query = admin.from("bookings_hg").select(STAY_BOOKING_FIELDS);
  const { data } = byToken
    ? await query.eq("confirmation_token", ref.confirmationToken).maybeSingle()
    : await query.eq("hg_booking_id", ref.hgBookingId).maybeSingle();
  return (data as StayBooking) ?? null;
}

export async function findStayCredit(admin: Admin, bookingId: string): Promise<StayCredit | null> {
  const { data } = await admin
    .from("promo_codes")
    .select("id, code, discount_amount, valid_until, owner_email, credit_notified_at, is_active")
    .eq("kind", "stay_credit")
    .eq("source_booking_hg_id", bookingId)
    .maybeSingle();
  return (data as StayCredit) ?? null;
}

/** Raison pour laquelle le paiement n'est pas (encore) prouvé, ou null si Revolut confirme le paiement. */
export async function paymentNotConfirmedReason(admin: Admin, booking: StayBooking): Promise<string | null> {
  if (booking.is_cancelled || booking.status !== "confirmed") return "réservation non confirmée";
  if (booking.payment_status !== "paid") return "réservation non payée";
  if (!booking.revolut_order_id) return "aucune commande Revolut rattachée";

  const { count } = await admin
    .from("bookings_hg")
    .select("id", { count: "exact", head: true })
    .eq("revolut_order_id", booking.revolut_order_id);
  if ((count ?? 0) !== 1) return "commande Revolut rattachée à plusieurs réservations";

  let order;
  try {
    order = await fetchRevolutOrder(booking.revolut_order_id);
  } catch (err) {
    return `commande Revolut illisible (${err instanceof Error ? err.message : String(err)})`;
  }
  if (!PAID_STATES.includes(order.state)) return `commande Revolut à l'état ${order.state || "inconnu"}`;
  if (!order.amount || order.amount <= 0) return "commande Revolut sans montant";

  const expected = Number(booking.paid_amount ?? booking.sell_price ?? 0);
  const sameCurrency = order.currency && booking.currency && order.currency.toUpperCase() === booking.currency.toUpperCase();
  if (sameCurrency && expected > 0 && order.amount < expected * 0.98) {
    return `montant Revolut (${order.amount}) inférieur au montant de la réservation (${expected})`;
  }
  return null;
}

/**
 * Le crédit de la réservation : celui déjà émis, sinon émis maintenant si Revolut confirme le paiement.
 * Ne lève jamais d'erreur : en cas de doute, pas de crédit (la tâche automatique réessaiera).
 */
export async function ensureStayCredit(
  admin: Admin,
  booking: StayBooking,
): Promise<{ credit: StayCredit | null; reason: string | null }> {
  if (!isSejourBooking(booking)) return { credit: null, reason: "pas un séjour" };
  const existing = await findStayCredit(admin, booking.id);
  if (existing) return { credit: existing, reason: null };

  const reason = await paymentNotConfirmedReason(admin, booking);
  if (reason) return { credit: null, reason };

  const { error } = await admin.rpc("issue_stay_credit", { p_booking_id: booking.id });
  if (error) return { credit: null, reason: `émission refusée par la base : ${error.message}` };
  const credit = await findStayCredit(admin, booking.id);
  return { credit, reason: credit ? null : "aucun crédit créé (paliers ou réservation incomplets)" };
}

export async function markCreditNotified(admin: Admin, creditId: string): Promise<void> {
  await admin.from("promo_codes").update({ credit_notified_at: new Date().toISOString() }).eq("id", creditId);
}

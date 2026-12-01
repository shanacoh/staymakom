// Contenu d'un email demandé par le site, construit à partir de la réservation en base.
// Aucun accès à la base ici : testable hors ligne.

import type { EmailLang } from "../email-lang.ts";

// deno-lint-ignore no-explicit-any
export type EmailBody = Record<string, any>;

export interface BookingRecord {
  hg_booking_id: string;
  customer_name: string | null;
  customer_email: string | null;
  checkin: string;
  checkout: string;
  nights: number;
  party_size: number;
  room_name: string | null;
  board_type: string | null;
  sell_price: number;
  paid_amount: number | null;
  currency: string;
  // deno-lint-ignore no-explicit-any
  hg_raw_data: any;
  confirmation_token: string | null;
  experience_id: string | null;
  experiences2: Record<string, string | null> | null;
  hotels2: Record<string, string | null> | null;
}

/** Vrai si l'appel porte la clé de service, connue de nos seules fonctions serveur. */
export function isServiceCall(authorization: string | null, serviceKey: string): boolean {
  if (!authorization || !serviceKey) return false;
  return authorization.replace(/^Bearer\s+/i, "") === serviceKey;
}

const amount = (value: unknown): number | null => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Seul texte repris du site : le résumé d'annulation, calculé par la page. Court, et sans lien ni adresse. */
export function safePolicy(policy: unknown): { summaryText: string; isNonRefundable: boolean; deadline: string | null } | null {
  if (!policy || typeof policy !== "object") return null;
  const { summaryText, isNonRefundable, deadline } = policy as Record<string, unknown>;
  if (typeof summaryText !== "string" || !summaryText || summaryText.length > 400) return null;
  if (/:\/\/|www\.|@|[a-z0-9-]\.[a-z]{2,}/i.test(summaryText)) return null;
  return { summaryText, isNonRefundable: isNonRefundable === true, deadline: typeof deadline === "string" ? deadline : null };
}

export function buildClientEmailBody(booking: BookingRecord, request: EmailBody, lang: EmailLang): EmailBody {
  const localized = (row: Record<string, string | null> | null, base: string): string =>
    (lang === "fr" || lang === "he" ? row?.[`${base}_${lang}`] : null) || row?.[base] || "";
  const raw = booking.hg_raw_data;
  const guest = raw?.rooms?.[0]?.guests?.[0]?.name ?? raw?.leadGuest?.name;
  const remarks = [...(raw?.remarks ?? []), ...(raw?.rooms?.[0]?.ratePlans?.[0]?.remarks ?? [])].filter((r) => typeof r === "string");

  return {
    type: request.type === "cancellation" ? "cancellation" : undefined,
    to: booking.customer_email,
    guestName: (guest ? `${guest.first ?? ""} ${guest.last ?? ""}`.trim() : "") || booking.customer_name || "Guest",
    experienceTitle: localized(booking.experiences2, "title"),
    hotelName: localized(booking.hotels2, "name"),
    roomName: booking.room_name ?? "",
    boardType: booking.board_type ?? "RO",
    checkIn: booking.checkin,
    checkOut: booking.checkout,
    nights: booking.nights,
    partySize: booking.party_size,
    totalPrice: Number(booking.paid_amount ?? booking.sell_price),
    currency: booking.currency,
    bookingRef: raw?.reference?.agency ?? booking.hg_booking_id,
    hgBookingId: booking.hg_booking_id,
    remarks,
    confirmationToken: booking.confirmation_token ?? "",
    lang,
    displayTaxesTotal: amount(request.displayTaxesTotal),
    cancellationPenalty: amount(request.cancellationPenalty),
    cancellationPolicy: safePolicy(request.cancellationPolicy),
  };
}

// Qui peut faire partir l'email de confirmation (ou d'annulation) d'un hôtel, et avec quel contenu ?
//  - nos propres fonctions serveur (réservation payée, renvoi du back-office) et les admins connectés :
//    le contenu transmis est utilisé tel quel ;
//  - le site (client) : il ne fait que désigner une réservation. Destinataire et contenu viennent de la
//    base, jamais du navigateur : impossible d'inventer un email ou de choisir à qui il part.
//    Confirmation : il faut le jeton de la réservation. Annulation : il faut être connecté, propriétaire
//    de la réservation, et qu'elle soit réellement annulée.

import { getAdminEmail } from "../internal-auth.ts";
import { isAutoEmailLang, type EmailLang } from "../email-lang.ts";
import { translateRow } from "../translations/translateRow.ts";
import {
  buildClientEmailBody,
  isServiceCall,
  type BookingRecord,
  type EmailBody,
} from "./client-body.ts";

// deno-lint-ignore no-explicit-any
type ServiceClient = any;

const BOOKING_FIELDS =
  "id, user_id, hg_booking_id, customer_name, customer_email, checkin, checkout, nights, party_size, room_name, board_type, sell_price, paid_amount, currency, is_cancelled, hg_raw_data, confirmation_token, experience_id, experiences2(id, title, title_fr, title_he), hotels2(name, name_fr, name_he)";

export async function isTrustedCaller(req: Request, serviceClient: ServiceClient, serviceKey: string): Promise<boolean> {
  if (isServiceCall(req.headers.get("Authorization"), serviceKey)) return true;
  return (await getAdminEmail(req, serviceClient)) !== null;
}

async function findByToken(serviceClient: ServiceClient, token: unknown): Promise<BookingRecord | null> {
  if (typeof token !== "string" || !token) return null;
  const { data } = await serviceClient.from("bookings_hg").select(BOOKING_FIELDS).eq("confirmation_token", token).maybeSingle();
  return data && !data.is_cancelled ? data : null;
}

async function findOwnCancelled(req: Request, serviceClient: ServiceClient, hgBookingId: unknown): Promise<BookingRecord | null> {
  if (typeof hgBookingId !== "string" || !hgBookingId) return null;
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data: { user } } = await serviceClient.auth.getUser(jwt);
  if (!user) return null;
  const { data } = await serviceClient
    .from("bookings_hg")
    .select(BOOKING_FIELDS)
    .eq("hg_booking_id", hgBookingId)
    .eq("user_id", user.id)
    .eq("is_cancelled", true)
    .maybeSingle();
  return data ?? null;
}

/** Contenu de l'email demandé par le site, relu dans la base ; `null` si la demande n'est pas légitime. */
export async function resolveClientRequest(
  req: Request,
  serviceClient: ServiceClient,
  body: EmailBody,
  langs: readonly EmailLang[],
): Promise<EmailBody | null> {
  const booking = body.type === "cancellation"
    ? await findOwnCancelled(req, serviceClient, body.hgBookingId)
    : await findByToken(serviceClient, body.confirmationToken);
  if (!booking?.customer_email) return null;

  const lang = langs.find((l) => l === body.lang) ?? "en";
  if (isAutoEmailLang(lang) && booking.experiences2) {
    const translated = await translateRow(serviceClient, "experience2", booking.experiences2, lang);
    if (translated?.title) booking.experiences2 = { ...booking.experiences2, title: translated.title as string };
  }
  return buildClientEmailBody(booking, body, lang);
}

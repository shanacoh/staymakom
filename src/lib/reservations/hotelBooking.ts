/**
 * Correction d'une réservation d'hôtel (fenêtre « Modifier ») et envoi de son email de confirmation.
 * Une réservation synchronisée automatiquement garde son nom, ses voyageurs et sa chambre : seuls
 * l'email, le téléphone, la langue et les notes se corrigent. Dates et montants : mode Saisie.
 */

import { supabase } from "@/integrations/supabase/client";

export type HotelEmailLang = "fr" | "en" | "he";

export interface HotelBookingForm {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  party_size: string;
  room_name: string;
  board_type: string;
  preferred_lang: HotelEmailLang;
  internal_notes: string;
}

export interface EditableHotelBooking {
  id: string;
  source: string;
  is_cancelled: boolean;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  party_size: number;
  room_name: string | null;
  board_type: string | null;
  preferred_lang: string | null;
  internal_notes: string | null;
}

export const hotelBookingDetailsKey = (id: string | undefined) => ["admin-booking-details-hg", id];

export const isManualHotelBooking = (booking: Pick<EditableHotelBooking, "source">) => booking.source === "manual_admin";

export function hotelBookingForm(booking: EditableHotelBooking): HotelBookingForm {
  return {
    customer_name: booking.customer_name ?? "",
    customer_email: booking.customer_email ?? "",
    customer_phone: booking.customer_phone ?? "",
    party_size: String(booking.party_size),
    room_name: booking.room_name ?? "",
    board_type: booking.board_type ?? "",
    preferred_lang: booking.preferred_lang === "fr" || booking.preferred_lang === "he" ? booking.preferred_lang : "en",
    internal_notes: booking.internal_notes ?? "",
  };
}

const EMAIL_PATTERN = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

/** Message d'erreur du formulaire, ou null si tout est bon. */
export function hotelBookingFormError(form: HotelBookingForm, manual: boolean): string | null {
  const email = form.customer_email.trim();
  if (email && !EMAIL_PATTERN.test(email)) return "L'adresse email n'est pas valide";
  if (!manual) return null;
  if (!form.customer_name.trim()) return "Le nom du client ne peut pas être vide";
  if (!/^[1-9]\d*$/.test(form.party_size.trim())) return "Nombre de personnes invalide";
  return null;
}

/** Les champs à écrire : jamais ceux d'une réservation synchronisée qui viennent de l'hôtel. */
export function hotelBookingPatch(form: HotelBookingForm, manual: boolean): Record<string, unknown> {
  const contact = {
    customer_email: form.customer_email.trim() || null,
    customer_phone: form.customer_phone.trim() || null,
    preferred_lang: form.preferred_lang,
    internal_notes: form.internal_notes.trim() || null,
  };
  if (!manual) return contact;
  return {
    ...contact,
    customer_name: form.customer_name.trim(),
    party_size: parseInt(form.party_size, 10),
    room_name: form.room_name.trim() || null,
    board_type: form.board_type || null,
  };
}

export async function fetchEditableHotelBooking(id: string): Promise<EditableHotelBooking> {
  const { data, error } = await supabase
    .from("bookings_hg")
    .select("id, source, is_cancelled, customer_name, customer_email, customer_phone, party_size, room_name, board_type, preferred_lang, internal_notes")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data as unknown as EditableHotelBooking;
}

export async function saveHotelBooking(id: string, patch: Record<string, unknown>): Promise<void> {
  // .single() : si aucune ligne n'a été modifiée, c'est une erreur et non un faux succès.
  const { error } = await supabase.from("bookings_hg").update(patch as never).eq("id", id).select("id").single();
  if (error) throw error;
}

export async function sendHotelConfirmation(id: string): Promise<void> {
  const { error } = await supabase.functions.invoke("admin-resend-email", { body: { booking_id: id } });
  if (!error) return;
  // Le vrai message est dans la réponse de la fonction.
  const response = (error as { context?: Response }).context;
  const body = response && typeof response.json === "function" ? await response.json().catch(() => null) : null;
  throw new Error(body?.error ?? error.message);
}

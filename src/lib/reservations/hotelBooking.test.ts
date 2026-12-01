import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { hotelBookingForm, hotelBookingFormError, hotelBookingPatch, type EditableHotelBooking } from "./hotelBooking";

const booking: EditableHotelBooking = {
  id: "1", source: "manual_admin", is_cancelled: false, customer_name: "Client", customer_email: null, customer_phone: null,
  party_size: 2, room_name: null, board_type: null, preferred_lang: null, internal_notes: null,
};

describe("fenêtre Modifier d'une réservation d'hôtel", () => {
  it("ajoute un email sans toucher au reste", () => {
    const form = { ...hotelBookingForm(booking), customer_email: " a@b.fr " };
    expect(hotelBookingFormError(form, true)).toBeNull();
    expect(hotelBookingPatch(form, true)).toMatchObject({ customer_email: "a@b.fr", customer_name: "Client", party_size: 2, room_name: null });
  });

  it("refuse une adresse ou un nombre de personnes incorrect", () => {
    const form = hotelBookingForm(booking);
    expect(hotelBookingFormError({ ...form, customer_email: "a@b" }, true)).not.toBeNull();
    expect(hotelBookingFormError({ ...form, party_size: "0" }, true)).not.toBeNull();
    expect(hotelBookingFormError({ ...form, customer_name: " " }, true)).not.toBeNull();
  });

  it("réservation synchronisée : seulement le contact, la langue et les notes", () => {
    expect(Object.keys(hotelBookingPatch(hotelBookingForm(booking), false)).sort()).toEqual(
      ["customer_email", "customer_phone", "internal_notes", "preferred_lang"],
    );
  });
});

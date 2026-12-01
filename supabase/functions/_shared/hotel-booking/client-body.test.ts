import { describe, expect, it } from "vitest";
import { buildClientEmailBody, isServiceCall, safePolicy, type BookingRecord } from "./client-body";

const booking: BookingRecord = {
  hg_booking_id: "HG1", customer_name: "Vrai Client", customer_email: "vrai@client.com", checkin: "2026-12-19", checkout: "2026-12-20",
  nights: 1, party_size: 2, room_name: "Deluxe", board_type: "BB", sell_price: 900, paid_amount: 1000, currency: "ILS", hg_raw_data: null,
  confirmation_token: "jeton", experience_id: null, experiences2: { title: "Desert", title_fr: "Désert" }, hotels2: { name: "Setai" },
};

describe("email d'hôtel demandé par le site", () => {
  it("destinataire et contenu viennent de la base, jamais de la demande", () => {
    const out = buildClientEmailBody(booking, {
      to: "victime@mail.com", guestName: "Faux", hotelName: "Faux hôtel", totalPrice: 1, remarks: ["cliquez ici"], specialRequests: "x", preview: true,
    }, "fr");
    expect(out).toMatchObject({ to: "vrai@client.com", guestName: "Vrai Client", hotelName: "Setai", experienceTitle: "Désert", totalPrice: 1000, remarks: [] });
    expect(out.specialRequests).toBeUndefined();
    expect(out.preview).toBeUndefined();
  });

  it("résumé d'annulation : accepté s'il est simple, refusé avec un lien", () => {
    expect(safePolicy({ summaryText: "Annulation gratuite jusqu'au 12 déc. 2026. Ensuite 100 %.", isNonRefundable: false })).not.toBeNull();
    expect(safePolicy({ summaryText: "Payez sur https://faux.com" })).toBeNull();
    expect(safePolicy({ summaryText: "Payez sur faux.com/x" })).toBeNull();
    expect(safePolicy({ summaryText: "a".repeat(500) })).toBeNull();
  });

  it("clé de service : seule la bonne clé passe", () => {
    expect(isServiceCall("Bearer cle", "cle")).toBe(true);
    expect(isServiceCall("Bearer autre", "cle")).toBe(false);
    expect(isServiceCall(null, "cle")).toBe(false);
    expect(isServiceCall("Bearer ", "")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { buildHotelConfirmationEmail, shortAddress, type HotelConfirmation } from "./content";

const stay: HotelConfirmation = {
  lang: "fr",
  bookingId: "e9e5baaf-c06a-4e6e-8c03-5f0dbe1f2926",
  guestName: "Client <Test>",
  hotelName: "The Setai Tel Aviv",
  checkin: "2026-12-19",
  checkout: "2026-12-20",
  nights: 1,
  partySize: 2,
  totalPrice: 0,
  currency: "ILS",
};

describe("email de confirmation d'un hôtel saisi à la main", () => {
  it("séjour offert : pas de total ni de référence technique, mais toujours la phrase légale sur la TVA", () => {
    const { html, subject } = buildHotelConfirmationEmail(stay);
    expect(subject).toBe("✓ Votre séjour est confirmé : The Setai Tel Aviv");
    expect(html).not.toContain("Total");
    expect(html).not.toContain("₪");
    expect(html).toContain("18% de TVA payable à l'hôtel");
    expect(html).toContain("(B/2, B/3 ou B/4)");
    expect(html).not.toContain("MANUAL");
    expect(html).toContain("SM-E9E5BAAF");
    expect(html).toContain("samedi 19 décembre 2026");
  });

  it("séjour payé : le total apparaît, la formule est écrite en clair", () => {
    const { html } = buildHotelConfirmationEmail({ ...stay, totalPrice: 1500, boardType: "BB" });
    expect(html).toContain("₪1,500");
    expect(html).toContain("Petit-déjeuner inclus");
  });

  it("protège les textes saisis et lit l'hébreu de droite à gauche", () => {
    const { html } = buildHotelConfirmationEmail({ ...stay, lang: "he" });
    expect(html).toContain("Client &lt;Test&gt;");
    expect(html).toContain('dir="rtl"');
  });

  it("adresse : la rue et la ville, sans répétition", () => {
    expect(shortAddress("Raziel David 22, Tel Aviv, 6802919, Israel, IL", "Tel Aviv")).toBe("Raziel David 22, Tel Aviv");
    expect(shortAddress("Mitzpe Ramon", "Mitzpe Ramon")).toBe("Mitzpe Ramon");
    expect(shortAddress(null, null)).toBe("");
  });
});

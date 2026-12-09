import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { brandButton, brandEmail, brandNotice, HERO_WITH_LOGO_URL } from "./email-brand";

describe("habillage commun des emails clients", () => {
  it("photo désert, bannière rouge marque, police Inter, pied de page", () => {
    const html = brandEmail({ banner: "✓ Booking Confirmed", body: "<p>x</p>" });
    expect(html).toContain(HERO_WITH_LOGO_URL);
    expect(html).toContain("#ad1414");
    expect(html).toContain("Inter");
    expect(html).toContain("The Israel most people never find.");
    expect(html).not.toContain('dir="rtl"');
  });

  it("hébreu : sens de lecture de droite à gauche", () => {
    expect(brandEmail({ rtl: true, lang: "he", banner: "x", body: "" })).toContain('dir="rtl"');
  });

  it("boutons et avertissements : jamais de vert ni de doré", () => {
    const html = brandButton("https://x", "Go") + brandNotice("Non remboursable", "Texte");
    expect(html).not.toMatch(/#2e7d32|#e8f5e9|#c9a87c/i);
  });

  it("les mails clients n'utilisent plus l'ancien habillage (doré, bandeau noir)", () => {
    // L'email de la carte cadeau est fabriqué dans _shared/gift-card-email.ts (partagé entre
    // send-gift-card et l'activation après paiement).
    for (const file of [
      "../send-booking-confirmation/index.ts",
      "../send-booking-status-update/index.ts",
      "./gift-card-email.ts",
    ]) {
      const fn = file;
      const src = readFileSync(new URL(file, import.meta.url), "utf8");
      expect(src, fn).not.toMatch(/#c9a87c|#e8f5e9|MORE THAN A STAY/i);
      expect(src, fn).toContain("brandEmail(");
    }
  });
});

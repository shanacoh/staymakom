import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { discountCodesIn, ONE_CODE_PER_ORDER, oneCodePerOrderViolation, singleDiscountCode } from "./rules";

// Demandes telles qu'un client pourrait les envoyer au serveur, y compris en contournant l'écran.
const PROMO_A = { id: "p1", code: "WELCOME10" };
const PROMO_B = { id: "p2", code: "SUMMER20" };
const CREDIT_A = { id: "c1", code: "STAY-3F9A1C2D" };
const CREDIT_B = { id: "c2", code: "STAY-81B0E77A" };
const GIFT_CARD = { id: "g1", code: "MK-7H2K9P", amount_to_apply: 200 };

describe("un seul code de réduction par commande (paiement des expériences seules)", () => {
  it("deux codes promo : refusé", () => {
    expect(oneCodePerOrderViolation({ promo_code: [PROMO_A, PROMO_B] })).toBe(ONE_CODE_PER_ORDER);
    expect(oneCodePerOrderViolation({ promo_code: PROMO_A, promo_codes: [PROMO_B] })).toBe(ONE_CODE_PER_ORDER);
  });

  it("deux crédits séjour : refusé", () => {
    expect(oneCodePerOrderViolation({ promo_code: [CREDIT_A, CREDIT_B] })).toBe(ONE_CODE_PER_ORDER);
    expect(oneCodePerOrderViolation({ promo_code: CREDIT_A, stay_credit: CREDIT_B })).toBe(ONE_CODE_PER_ORDER);
  });

  it("un code promo et un crédit séjour : refusé", () => {
    expect(oneCodePerOrderViolation({ promo_code: PROMO_A, stay_credit: CREDIT_A })).toBe(ONE_CODE_PER_ORDER);
    expect(oneCodePerOrderViolation({ promo_code: [PROMO_A, CREDIT_A] })).toBe(ONE_CODE_PER_ORDER);
    expect(oneCodePerOrderViolation({ promo_code: CREDIT_A, discount_code: "WELCOME10" })).toBe(ONE_CODE_PER_ORDER);
  });

  it("un code promo avec une carte cadeau : autorisé", () => {
    expect(oneCodePerOrderViolation({ promo_code: PROMO_A, gift_card: GIFT_CARD })).toBeNull();
    expect(singleDiscountCode({ promo_code: PROMO_A, gift_card: GIFT_CARD })).toBe("WELCOME10");
  });

  it("un crédit séjour avec une carte cadeau : autorisé", () => {
    expect(oneCodePerOrderViolation({ promo_code: CREDIT_A, gift_card: GIFT_CARD })).toBeNull();
    expect(singleDiscountCode({ promo_code: CREDIT_A, gift_card: GIFT_CARD })).toBe("STAY-3F9A1C2D");
  });

  it("la carte cadeau n'est jamais comptée comme un code", () => {
    expect(discountCodesIn({ gift_card: GIFT_CARD })).toEqual([]);
    expect(oneCodePerOrderViolation({ gift_card: GIFT_CARD })).toBeNull();
  });

  it("aucun code ou un seul code : autorisé", () => {
    expect(oneCodePerOrderViolation({})).toBeNull();
    expect(oneCodePerOrderViolation({ promo_code: null })).toBeNull();
    expect(oneCodePerOrderViolation({ promo_code: PROMO_A })).toBeNull();
    expect(singleDiscountCode({ promo_code: [PROMO_A] })).toBe("WELCOME10");
  });

  it("le serveur applique la règle avant tout calcul de prix et réserve le code dans la base", () => {
    const src = readFileSync(new URL("../../process-standalone-payment/index.ts", import.meta.url), "utf8");
    const ruleAt = src.indexOf("oneCodePerOrderViolation(body)");
    expect(ruleAt).toBeGreaterThan(0);
    expect(ruleAt).toBeLessThan(src.indexOf("basePrice ="));
    expect(src).toContain("rpc('reserve_promo_code'");
    // Plus d'ancienne écriture directe de l'utilisation, sans verrou ni contrôle par client.
    expect(src).not.toContain("from('promo_code_redemptions').insert");
  });
});

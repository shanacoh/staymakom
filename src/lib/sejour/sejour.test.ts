import { describe, expect, it } from "vitest";
import {
  DEFAULT_STAY_CREDIT_TIERS,
  maxStayCredit,
  normalizeStayCreditTiers,
  stayCreditForNights,
  validateStayCreditTiers,
} from "./stayCredit";
import { checkBreakfastRate, propertyHasBreakfastRate } from "./breakfastRateCheck";
import { isSejour, normalizeOfferType } from "./offerType";

describe("crédit expérience", () => {
  const tiers = normalizeStayCreditTiers(DEFAULT_STAY_CREDIT_TIERS);

  it("1 nuit = 150, 2 nuits = 300, 3 nuits et plus = 400", () => {
    expect(stayCreditForNights(tiers, 1)).toBe(150);
    expect(stayCreditForNights(tiers, 2)).toBe(300);
    expect(stayCreditForNights(tiers, 3)).toBe(400);
    expect(stayCreditForNights(tiers, 7)).toBe(400);
    expect(maxStayCredit(tiers)).toBe(400);
  });

  it("paliers illisibles : on retombe sur les paliers par défaut", () => {
    expect(normalizeStayCreditTiers("n'importe quoi")).toEqual(DEFAULT_STAY_CREDIT_TIERS);
    expect(normalizeStayCreditTiers([{ min_nights: 0, amount: 50 }])).toEqual(DEFAULT_STAY_CREDIT_TIERS);
  });

  it("paliers triés même saisis dans le désordre", () => {
    const t = normalizeStayCreditTiers([{ min_nights: 4, amount: 500 }, { min_nights: 1, amount: 100 }]);
    expect(t.map((x) => x.min_nights)).toEqual([1, 4]);
    expect(stayCreditForNights(t, 3)).toBe(100);
  });

  it("validation de la saisie du back-office", () => {
    expect(validateStayCreditTiers(DEFAULT_STAY_CREDIT_TIERS)).toBeNull();
    expect(validateStayCreditTiers([{ min_nights: 2, amount: 300 }])).toMatch(/1 nuit/);
    expect(validateStayCreditTiers([{ min_nights: 1, amount: 0 }])).toMatch(/supérieur/);
    expect(validateStayCreditTiers([{ min_nights: 1, amount: 100 }, { min_nights: 1, amount: 200 }])).toMatch(/Deux paliers/);
  });
});

describe("type d'offre", () => {
  it("toute valeur autre que « sejour » est un package (fiches existantes)", () => {
    expect(normalizeOfferType(undefined)).toBe("package");
    expect(normalizeOfferType("sejour")).toBe("sejour");
    expect(isSejour({ offer_type: "package" })).toBe(false);
    expect(isSejour({ offer_type: "sejour" })).toBe(true);
  });
});

describe("contrôle du tarif petit-déjeuner", () => {
  const rp = (board: string, sell: number, bar?: number) => ({
    board,
    prices: { sell: { searchCurrency: sell }, ...(bar ? { bar: { searchCurrency: bar } } : {}) },
  });

  it("ne compte que la pension BB vendable", () => {
    expect(propertyHasBreakfastRate({ rooms: [{ ratePlans: [rp("RO", 500)] }] })).toBe(false);
    expect(propertyHasBreakfastRate({ rooms: [{ ratePlans: [rp("bb", 600)] }] })).toBe(true);
    // Prix de vente sous le prix public de l'hôtel : non vendable (règle du site).
    expect(propertyHasBreakfastRate({ rooms: [{ ratePlans: [rp("BB", 500, 650)] }] })).toBe(false);
    expect(propertyHasBreakfastRate(undefined)).toBe(false);
  });

  it("parcourt 30 dates et compte celles avec petit-déjeuner", async () => {
    let calls = 0;
    const search = async () => {
      calls += 1;
      return { results: [{ rooms: [{ ratePlans: [calls % 3 === 0 ? rp("BB", 700) : rp("RO", 500)] }] }] };
    };
    const res = await checkBreakfastRate(123, search as never, new Date("2027-01-01"));
    expect(calls).toBe(30);
    expect(res.datesChecked).toBe(30);
    expect(res.datesWithBreakfast).toBe(10);
    expect(res.found).toBe(true);
  });

  it("aucune date avec petit-déjeuner : introuvable", async () => {
    const search = async () => ({ results: [{ rooms: [{ ratePlans: [rp("RO", 500)] }] }] });
    const res = await checkBreakfastRate(123, search as never);
    expect(res.found).toBe(false);
  });
});

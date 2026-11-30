import { describe, expect, it } from "vitest";
import { closePeriod, datesBetween, doneInfo, missingInfo, nextDays, nextPayout, openModeOf, pageStep, payoutDate, withOpenMode, type PartnerSpace, type SpacePage } from "./space";
import type { PartnerAvailability, PartnerBooking } from "./types";

const page = (patch: Partial<SpacePage> = {}): SpacePage => ({
  kind: "experience", id: "e", slug: "e", status: "draft", title: "T", image: null, is_primary: true, photos: 2,
  has_meeting_point: false, has_price: true, has_day_contact: false, validated_at: null, team_validated_at: null, ...patch,
});
const space = (patch: Partial<PartnerSpace> = {}): PartnerSpace => ({
  pages: [page()], day_contact: { name: null, phone: null, done: false }, main_contact_done: true, tax_id: "", bank: { done: false, bank: null, last: null }, ...patch,
});
const av = (patch: Partial<PartnerAvailability> = {}): PartnerAvailability => ({
  availability_mode: "blacklist", available_days: [1, 2, 3, 4, 5, 6, 7], blocked_dates: [], whitelisted_dates: [], has_time_slots: false, time_slots: [], ...patch,
});
const booking = (date: string, amount: number | null, settled = false) =>
  ({ id: date, booking_date: date, provider_amount: amount, currency: "ILS", settled }) as unknown as PartnerBooking;

describe("espace partenaire simplifié", () => {
  it("liste ce qu'il reste à compléter", () => {
    expect(missingInfo(space())).toEqual(["meeting_point", "day_contact", "bank"]);
    expect(missingInfo(space({ pages: [page({ has_meeting_point: true, has_day_contact: true })], bank: { done: true, bank: "x", last: "123" } }))).toEqual([]);
    expect(missingInfo(space({ pages: [page({ kind: "hotel", has_meeting_point: true, has_day_contact: true })] }))).toEqual(["bank"]);
    // Une page partagée (prestataire secondaire) ne lui demande rien.
    expect(missingInfo(space({ pages: [page({ is_primary: false })] }))).toEqual(["bank"]);
  });
  it("liste ce qui est fait", () => {
    expect(doneInfo(space(), { must_accept: false })).toEqual(["photos", "price", "rules", "contract", "main_contact"]);
  });
  it("suit la page : lui, l'équipe, en ligne", () => {
    expect(pageStep(page())).toBe(0);
    expect(pageStep(page({ validated_at: "x" }))).toBe(1);
    expect(pageStep(page({ validated_at: "x", team_validated_at: "y" }))).toBe(2);
    expect(pageStep(page({ status: "published" }))).toBe(3);
  });
  it("change de mode d'ouverture sans perdre les dates", () => {
    expect(openModeOf(av())).toBe("every_day");
    expect(openModeOf(av({ available_days: [1, 2] }))).toBe("some_days");
    const dates = withOpenMode(av({ blocked_dates: ["2026-12-05"], whitelisted_dates: ["2026-12-06"] }), "dates");
    expect(openModeOf(dates)).toBe("dates");
    expect(dates.blocked_dates).toEqual(["2026-12-05"]);
    expect(withOpenMode(dates, "every_day").blocked_dates).toEqual(["2026-12-05"]);
    expect(withOpenMode(av(), "some_days").available_days).toEqual([1, 2, 3, 4, 7]);
  });
  it("ferme une période", () => {
    expect(datesBetween("2026-12-30", "2027-01-01")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
    expect(datesBetween("2027-01-02", "2027-01-01")).toEqual([]);
    expect(closePeriod(av({ blocked_dates: ["2026-12-31"] }), "2026-12-30", "2026-12-31").blocked_dates).toEqual(["2026-12-30", "2026-12-31"]);
    expect(closePeriod(av({ availability_mode: "whitelist", whitelisted_dates: ["2026-12-30", "2027-01-05"] }), "2026-12-30", "2026-12-31").whitelisted_dates).toEqual(["2027-01-05"]);
  });
  it("donne les prochains jours", () => {
    expect(nextDays("2026-11-30", 3)).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
  });
  it("calcule le prochain versement, le 15 du mois suivant", () => {
    expect(payoutDate("2026-12-03")).toBe("2027-01-15");
    expect(nextPayout([booking("2026-11-03", 100), booking("2026-11-20", 50), booking("2026-12-03", 900), booking("2026-11-21", 70, true), booking("2026-11-22", null)], "2026-11-30")).toEqual({
      date: "2026-12-15", currency: "ILS", amount: 150,
    });
    expect(nextPayout([booking("2026-11-03", 100, true)], "2026-11-30")).toBeNull();
  });
});

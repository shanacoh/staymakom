// Règles de l'espace partenaire simplifié, sans écran ni base : ce qu'il reste à compléter, où en est une
// page, le prochain versement, le mode d'ouverture du calendrier. Testées dans space.test.ts.

import { toIsoDate } from "./logic";
import type { ListingKind, PartnerAvailability, PartnerBooking, PartnerTerms } from "./types";

export interface SpacePage extends Record<string, unknown> {
  kind: ListingKind;
  id: string;
  slug: string;
  status: string;
  title: string | null;
  image: string | null;
  is_primary: boolean;
  photos: number;
  has_meeting_point: boolean;
  has_price: boolean;
  has_day_contact: boolean;
  validated_at: string | null;
  team_validated_at: string | null;
}

export interface PartnerSpace {
  pages: SpacePage[];
  day_contact: { name: string | null; phone: string | null; done: boolean };
  main_contact_done: boolean;
  tax_id: string;
  bank: { done: boolean; bank: string | null; last: string | null };
}

export const isLive = (page: Pick<SpacePage, "status">) => page.status === "published";

/** 0 = à lui de valider, 1 = à l'équipe, 2 = mise en ligne, 3 = en ligne. */
export function pageStep(page: Pick<SpacePage, "status" | "validated_at" | "team_validated_at">): 0 | 1 | 2 | 3 {
  if (isLive(page)) return 3;
  if (!page.validated_at) return 0;
  return page.team_validated_at ? 2 : 1;
}

export type InfoKey = "meeting_point" | "day_contact" | "bank";

const ownPages = (space: PartnerSpace) => space.pages.filter((page) => page.is_primary);

export function pagesWithoutMeetingPoint(space: PartnerSpace): SpacePage[] {
  return ownPages(space).filter((page) => !page.has_meeting_point);
}

/** Le contact du jour J de la fiche ou, à défaut, celui du partenaire. */
export function dayContactDone(space: PartnerSpace): boolean {
  const experiences = ownPages(space).filter((page) => page.kind === "experience");
  return space.day_contact.done || experiences.length === 0 || experiences.every((page) => page.has_day_contact);
}

/** Ce qu'il reste à compléter. Les hôtels n'ont ni point de rendez-vous ni contact du jour J. */
export function missingInfo(space: PartnerSpace): InfoKey[] {
  const missing: InfoKey[] = [];
  if (pagesWithoutMeetingPoint(space).length > 0) missing.push("meeting_point");
  if (!dayContactDone(space)) missing.push("day_contact");
  if (!space.bank.done) missing.push("bank");
  return missing;
}

export type DoneKey = "photos" | "price" | "rules" | "contract" | "main_contact" | InfoKey;

/** Ce qui est déjà fait, pour la liste à cocher. */
export function doneInfo(space: PartnerSpace, terms: Pick<PartnerTerms, "must_accept">): DoneKey[] {
  const pages = ownPages(space);
  const done: DoneKey[] = [];
  if (pages.some((page) => page.photos > 0)) done.push("photos");
  if (pages.length > 0 && pages.every((page) => page.has_price)) done.push("price");
  if (!terms.must_accept) done.push("rules", "contract");
  if (space.main_contact_done) done.push("main_contact");
  const missing = missingInfo(space);
  const experiences = pages.some((page) => page.kind === "experience");
  if (experiences && !missing.includes("meeting_point")) done.push("meeting_point");
  if (experiences && !missing.includes("day_contact")) done.push("day_contact");
  if (!missing.includes("bank")) done.push("bank");
  return done;
}

// ── Calendrier ──────────────────────────────────────────────────────────────────────────────────

export type OpenMode = "every_day" | "some_days" | "dates";

export function openModeOf(availability: PartnerAvailability): OpenMode {
  if (availability.availability_mode === "whitelist") return "dates";
  return availability.available_days.length === 7 ? "every_day" : "some_days";
}

/** Passer d'un mode à l'autre, sans perdre les dates déjà fermées ou ouvertes. */
export function withOpenMode(availability: PartnerAvailability, mode: OpenMode): PartnerAvailability {
  if (mode === "dates") return { ...availability, availability_mode: "whitelist" };
  if (mode === "every_day") return { ...availability, availability_mode: "blacklist", available_days: [1, 2, 3, 4, 5, 6, 7] };
  const days = availability.available_days;
  // « Certains jours » part d'une semaine de travail israélienne si rien n'était choisi.
  return { ...availability, availability_mode: "blacklist", available_days: days.length > 0 && days.length < 7 ? days : [1, 2, 3, 4, 7] };
}

function parse(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Les n prochains jours à partir d'aujourd'hui. */
export function nextDays(today: string, count: number): string[] {
  const start = parse(today);
  return Array.from({ length: count }, (_, i) => toIsoDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
}

/** Les dates d'une période, bornes comprises (366 au plus). */
export function datesBetween(from: string, to: string): string[] {
  if (!from || !to || from > to) return [];
  const all = nextDays(from, 366);
  return all.filter((date) => date <= to);
}

/** Fermer toute une période, quel que soit le mode. */
export function closePeriod(availability: PartnerAvailability, from: string, to: string): PartnerAvailability {
  const dates = datesBetween(from, to);
  if (availability.availability_mode === "whitelist") {
    return { ...availability, whitelisted_dates: availability.whitelisted_dates.filter((d) => !dates.includes(d)) };
  }
  return { ...availability, blocked_dates: [...new Set([...availability.blocked_dates, ...dates])].sort() };
}

// ── Versements ──────────────────────────────────────────────────────────────────────────────────

/** Le versement d'une prestation : le 15 du mois suivant. */
export function payoutDate(bookingDate: string): string {
  const date = parse(bookingDate);
  return toIsoDate(new Date(date.getFullYear(), date.getMonth() + 1, 15));
}

/** Le prochain versement à venir : sa date et son montant (réservations pas encore réglées). */
export function nextPayout(bookings: PartnerBooking[], today: string): { date: string; amount: number; currency: string } | null {
  const totals = new Map<string, number>();
  for (const b of bookings) {
    if (b.settled || b.provider_amount == null) continue;
    const date = payoutDate(b.booking_date);
    if (date < today) continue;
    const key = `${date}|${b.currency}`;
    totals.set(key, (totals.get(key) ?? 0) + b.provider_amount);
  }
  const first = [...totals.keys()].sort()[0];
  if (!first) return null;
  const [date, currency] = first.split("|");
  return { date, currency, amount: Math.round(totals.get(first)! * 100) / 100 };
}

/** Les banques israéliennes, avec leur numéro. */
export const ISRAELI_BANKS = [
  "Bank Hapoalim (12)",
  "Bank Leumi (10)",
  "Discount Bank (11)",
  "Mizrahi Tefahot (20)",
  "First International, FIBI (31)",
  "Mercantile Discount (17)",
  "Bank Yahav (04)",
  "Bank of Jerusalem (54)",
  "Bank Massad (46)",
  "One Zero (18)",
];

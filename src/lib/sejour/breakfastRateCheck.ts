// Contrôle du back-office : l'hôtel d'un séjour propose-t-il un tarif « chambre avec
// petit-déjeuner » (pension BB) sur les 30 prochains jours ?
//
// Lecture seule : on interroge la même recherche de disponibilités que le site, sans rien
// changer au calcul des prix ni à l'appel HyperGuest. Une date compte si au moins un tarif BB
// y est vendable selon les mêmes règles que la page publique (prix de vente connu, jamais
// en dessous du prix public de l'hôtel).

import { addDays, format } from "date-fns";
import type { HyperGuestSearchParams } from "@/services/hyperguest";
import { formatGuests } from "@/models/hyperguest/utils";
import { SEJOUR_BOARD_TYPE } from "./offerType";

export const BREAKFAST_CHECK_DAYS = 30;

export interface BreakfastRateCheckResult {
  found: boolean;
  datesWithBreakfast: number;
  datesChecked: number;
  checkedAt: string;
}

const priceOf = (p: { searchCurrency?: unknown; price?: unknown } | undefined): number | null => {
  if (typeof p?.searchCurrency === "number") return p.searchCurrency;
  if (typeof p?.price === "number") return p.price;
  return null;
};

/** Vrai si la réponse HyperGuest d'une date contient au moins un tarif BB vendable. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function propertyHasBreakfastRate(property: any): boolean {
  for (const room of property?.rooms ?? []) {
    for (const rp of room?.ratePlans ?? []) {
      const board = typeof rp?.board === "string" ? rp.board.toUpperCase() : null;
      if (board !== SEJOUR_BOARD_TYPE) continue;
      const sell = priceOf(rp?.prices?.sell);
      if (sell == null || sell <= 0) continue;
      const bar = priceOf(rp?.prices?.bar);
      if (bar != null && sell < bar) continue;
      return true;
    }
  }
  return false;
}

/** La recherche de disponibilités du site (searchHotelsRaw), passée par l'appelant. */
export type BreakfastSearchFn = (params: HyperGuestSearchParams) => Promise<{ results: unknown[] }>;



/** Parcourt les 30 prochains jours (1 nuit, 2 adultes) par lots de 10 dates. */
export async function checkBreakfastRate(
  propertyId: number,
  search: BreakfastSearchFn,
  today: Date = new Date(),
): Promise<BreakfastRateCheckResult> {
  const guests = formatGuests([{ adults: 2, children: [] }]);
  let datesWithBreakfast = 0;
  let datesChecked = 0;

  for (let start = 0; start < BREAKFAST_CHECK_DAYS; start += 10) {
    const batch = Array.from({ length: Math.min(10, BREAKFAST_CHECK_DAYS - start) }, (_, i) => {
      const checkIn = format(addDays(today, 1 + start + i), "yyyy-MM-dd");
      return search({ checkIn, nights: 1, guests, hotelIds: [propertyId], currency: "ILS", customerNationality: "IL" })
        .then((res) => ({ ok: true, has: propertyHasBreakfastRate((res?.results as unknown[] | undefined)?.[0]) }))
        .catch(() => ({ ok: false, has: false }));
    });
    for (const r of await Promise.all(batch)) {
      if (r.ok) datesChecked += 1;
      if (r.has) datesWithBreakfast += 1;
    }
  }

  return {
    found: datesWithBreakfast > 0,
    datesWithBreakfast,
    datesChecked,
    checkedAt: new Date().toISOString(),
  };
}

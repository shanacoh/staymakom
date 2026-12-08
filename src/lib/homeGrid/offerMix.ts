/**
 * Grille de l'accueil : mélange des deux familles d'offres selon le filtre
 * « All / Experience only / With a hotel night ».
 *
 * - "live" : les expériences seules (standalone), dans leur ordre actuel.
 * - "stay" : les expériences avec une nuit d'hôtel, dans leur ordre actuel.
 * - "all"  : les deux, entremêlées 3 expériences seules pour 1 avec hôtel (comme la maquette du 07/12/2026),
 *            chaque famille gardant son propre ordre. Quand une famille est épuisée, l'autre continue seule.
 */

export type OfferType = "all" | "live" | "stay";

export interface HomeOffer<T = any> {
  kind: "live" | "stay";
  exp: T;
}

/** Nombre d'expériences seules placées avant chaque expérience avec hôtel en mode "all". */
export const LIVE_PER_STAY = 3;

export function mixOffers<T>(live: readonly T[], stay: readonly T[], type: OfferType): HomeOffer<T>[] {
  const liveOffers = live.map((exp) => ({ kind: "live" as const, exp }));
  const stayOffers = stay.map((exp) => ({ kind: "stay" as const, exp }));
  if (type === "live") return liveOffers;
  if (type === "stay") return stayOffers;

  const mixed: HomeOffer<T>[] = [];
  let l = 0;
  let s = 0;
  while (l < liveOffers.length || s < stayOffers.length) {
    for (let i = 0; i < LIVE_PER_STAY && l < liveOffers.length; i++) mixed.push(liveOffers[l++]);
    if (s < stayOffers.length) mixed.push(stayOffers[s++]);
  }
  return mixed;
}

/** Où se trouve une offre : l'hôtel principal pour une offre avec hôtel, la fiche elle-même sinon. */
export function offerPlace(offer: HomeOffer, primaryHotel: (exp: any) => any) {
  return offer.kind === "stay" ? primaryHotel(offer.exp) : offer.exp;
}

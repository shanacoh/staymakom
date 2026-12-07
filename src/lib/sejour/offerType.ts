// Type d'offre d'une fiche « expérience hôtel » (colonne experiences2.offer_type).
//  - « package » : hôtel + activité figée (toutes les fiches historiques, valeur par défaut) ;
//  - « sejour »  : la chambre avec petit-déjeuner, sans activité payante, avec un crédit
//                   à dépenser sur nos expériences seules.

export type OfferType = "package" | "sejour";

export const OFFER_TYPES: readonly OfferType[] = ["package", "sejour"] as const;

export const OFFER_TYPE_LABELS: Record<OfferType, string> = {
  package: "Package",
  sejour: "Séjour",
};

/** Pension imposée sur une page séjour : la chambre avec petit-déjeuner, jamais la chambre seule. */
export const SEJOUR_BOARD_TYPE = "BB" as const;

export function normalizeOfferType(value: unknown): OfferType {
  return value === "sejour" ? "sejour" : "package";
}

export function isSejour(experience: unknown): boolean {
  return normalizeOfferType((experience as { offer_type?: unknown } | null | undefined)?.offer_type) === "sejour";
}

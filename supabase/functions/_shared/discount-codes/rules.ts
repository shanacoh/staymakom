// Règle « un seul code de réduction par commande » (paiement des expériences seules).
//
// Un code de réduction = un code promo OU un crédit séjour (STAY-…) : les deux sont rangés dans
// promo_codes et arrivent au serveur dans le champ `promo_code`. Une commande en porte au plus un.
// La carte cadeau n'est PAS un code de réduction mais un moyen de paiement (champ `gift_card`) :
// elle reste utilisable en plus d'un code ou d'un crédit.
//
// Contrôlé ici, côté serveur, pour qu'un client qui contourne l'écran ne puisse pas cumuler :
// on compte tous les codes reçus, quelle que soit la forme de la demande (liste, champ en plus…).
// « Une seule fois par client » est garanti par la base (reserve_promo_code + unicité code/email).

export const ONE_CODE_PER_ORDER = "one_code_per_order";

/** Champs par lesquels un code de réduction pourrait arriver. `gift_card` n'en fait pas partie. */
const DISCOUNT_CODE_FIELDS = [
  "promo_code",
  "promo_codes",
  "discount_code",
  "discount_codes",
  "stay_credit",
  "stay_credits",
  "credit_code",
  "coupon",
  "coupons",
] as const;

function codeOf(value: unknown): string | null {
  if (typeof value === "string") return value.trim() ? value.trim().toUpperCase() : null;
  if (value && typeof value === "object") {
    const code = (value as { code?: unknown }).code;
    if (typeof code === "string" && code.trim()) return code.trim().toUpperCase();
    const id = (value as { id?: unknown }).id;
    if (typeof id === "string" && id.trim()) return `id:${id.trim()}`;
  }
  return null;
}

/** Tous les codes de réduction présents dans la demande (sans la carte cadeau). */
export function discountCodesIn(body: Record<string, unknown> | null | undefined): string[] {
  if (!body || typeof body !== "object") return [];
  const codes: string[] = [];
  for (const field of DISCOUNT_CODE_FIELDS) {
    const value = body[field];
    if (value == null) continue;
    const items = Array.isArray(value) ? value : [value];
    for (const item of items) {
      const code = codeOf(item);
      if (code) codes.push(code);
    }
  }
  return codes;
}

/** null si la demande respecte la règle, sinon la raison du refus. */
export function oneCodePerOrderViolation(body: Record<string, unknown> | null | undefined): string | null {
  return discountCodesIn(body).length > 1 ? ONE_CODE_PER_ORDER : null;
}

/** Le seul code de réduction de la commande (ou null), une fois la règle vérifiée. */
export function singleDiscountCode(body: Record<string, unknown> | null | undefined): string | null {
  const promo = body?.promo_code;
  const code = codeOf(Array.isArray(promo) ? promo[0] : promo);
  return code && !code.startsWith("id:") ? code : null;
}

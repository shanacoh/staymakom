// Crédit expérience offert avec un séjour : paliers selon le nombre de nuits.
// Les paliers vivent dans admin_settings (clé « stay_credit_tiers »), modifiables dans le
// back-office. Le montant réellement émis est calculé en base (fonction stay_credit_amount) :
// ce fichier sert à l'affichage et à la saisie des paliers, avec exactement la même règle.

export interface StayCreditTier {
  /** À partir de ce nombre de nuits (le palier le plus haut atteint s'applique). */
  min_nights: number;
  /** Montant du crédit en shekels. */
  amount: number;
}

export const DEFAULT_STAY_CREDIT_TIERS: readonly StayCreditTier[] = [
  { min_nights: 1, amount: 150 },
  { min_nights: 2, amount: 300 },
  { min_nights: 3, amount: 400 },
] as const;

/** Validité du crédit : jusqu'à N jours après le check-out. */
export const STAY_CREDIT_VALIDITY_DAYS = 30;

/** Paliers propres, triés par nombre de nuits ; les paliers par défaut si rien d'exploitable. */
export function normalizeStayCreditTiers(raw: unknown): StayCreditTier[] {
  const list = Array.isArray(raw) ? raw : [];
  const byNights = new Map<number, number>();
  for (const item of list) {
    const nights = Math.floor(Number((item as StayCreditTier)?.min_nights));
    const amount = Math.round(Number((item as StayCreditTier)?.amount));
    if (!Number.isFinite(nights) || nights < 1 || !Number.isFinite(amount) || amount <= 0) continue;
    byNights.set(nights, amount);
  }
  const tiers = [...byNights.entries()]
    .sort(([a], [b]) => a - b)
    .map(([min_nights, amount]) => ({ min_nights, amount }));
  return tiers.length > 0 ? tiers : DEFAULT_STAY_CREDIT_TIERS.map((t) => ({ ...t }));
}

/** Montant du crédit pour un séjour de `nights` nuits (0 si aucun palier n'est atteint). */
export function stayCreditForNights(tiers: readonly StayCreditTier[], nights: number): number {
  const n = Math.max(1, Math.floor(nights || 1));
  let amount = 0;
  for (const tier of tiers) if (tier.min_nights <= n) amount = tier.amount;
  return amount;
}

/** Le plus gros crédit possible (« Up to ₪400 »). */
export function maxStayCredit(tiers: readonly StayCreditTier[]): number {
  return tiers.reduce((max, t) => Math.max(max, t.amount), 0);
}

/** Message d'erreur en français pour la saisie du back-office, ou null si les paliers sont valides. */
export function validateStayCreditTiers(tiers: readonly StayCreditTier[]): string | null {
  if (tiers.length === 0) return "Il faut au moins un palier.";
  const seen = new Set<number>();
  for (const t of tiers) {
    if (!Number.isInteger(t.min_nights) || t.min_nights < 1) return "Le nombre de nuits doit être un entier, 1 au minimum.";
    if (!Number.isFinite(t.amount) || t.amount <= 0) return "Chaque montant doit être supérieur à 0 ₪.";
    if (seen.has(t.min_nights)) return `Deux paliers commencent à ${t.min_nights} nuit(s).`;
    seen.add(t.min_nights);
  }
  if (!seen.has(1)) return "Il faut un palier qui commence à 1 nuit.";
  return null;
}

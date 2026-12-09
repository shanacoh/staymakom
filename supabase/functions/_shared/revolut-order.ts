// Lecture d'une commande Revolut et reconnaissance de son origine.
//
// Deux origines possibles pour un paiement reçu :
//  - « site » : la commande a été créée par le site (parcours client, lien acompte/solde du
//    back-office, saisie manuelle). Une réservation doit forcément exister en face.
//  - « hors site » : la commande a été créée directement dans Revolut Business (lien de
//    paiement fait à la main). Le site ne peut pas la relier à une réservation, c'est normal.

/** Étiquette posée sur toutes les commandes créées par le site. */
export const SITE_ORDER_METADATA = { source: 'staymakom-site' } as const;

export type RevolutOrderSummary = {
  state: string;
  amount: number | null;
  currency: string | null;
  description: string | null;
  customerName: string | null;
  customerEmail: string | null;
  isSiteOrder: boolean;
  /** Paiement d'essai lancé depuis les outils de test Revolut du back-office : jamais de réservation en face. */
  isAdminTest: boolean;
};

/**
 * Téléphone à transmettre à Revolut, ou undefined. Revolut refuse toute la commande si le
 * numéro n'est pas au format international (ex. « +0541234567 », produit par le formulaire
 * quand le client tape un numéro local). Le pays n'est pas deviné : un numéro mal formé
 * n'est simplement pas envoyé, il reste enregistré sur la réservation.
 */
export function toRevolutPhone(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  let phone = raw.replace(/[\s\-().]/g, '');
  if (phone.startsWith('+00')) phone = '+' + phone.slice(3);
  else if (phone.startsWith('00')) phone = '+' + phone.slice(2);
  return /^\+[1-9]\d{6,14}$/.test(phone) ? phone : undefined;
}

function getEnvMode(): 'production' | 'dev' {
  const raw = (Deno.env.get('REVOLUT_ENVIRONMENT') || Deno.env.get('ENVIRONMENT') || '').trim().toLowerCase();
  return ['production', 'prod', 'live'].includes(raw) ? 'production' : 'dev';
}

function getRevolutBaseUrl(): string {
  return getEnvMode() === 'production'
    ? 'https://merchant.revolut.com/api'
    : 'https://sandbox-merchant.revolut.com/api';
}

function getSecretKey(): string {
  const isProd = getEnvMode() === 'production';
  return Deno.env.get(isProd ? 'REVOLUT_SECRET_KEY_PROD' : 'REVOLUT_SECRET_KEY') || '';
}

/**
 * Vrai si la commande vient du site. Les commandes créées avant l'étiquette sont reconnues
 * à leur libellé (toujours écrit par le site) ou à leur référence de réservation.
 */
// deno-lint-ignore no-explicit-any
function detectSiteOrder(data: any): boolean {
  if (data?.metadata?.source === SITE_ORDER_METADATA.source) return true;
  if (data?.merchant_order_ext_ref) return true;
  const description = String(data?.description || '').trim();
  return /^(staymakom|acompte —|solde —)/i.test(description);
}

export async function fetchRevolutOrder(orderId: string): Promise<RevolutOrderSummary> {
  const response = await fetch(`${getRevolutBaseUrl()}/orders/${orderId}`, {
    headers: {
      'Authorization': `Bearer ${getSecretKey()}`,
      'Revolut-Api-Version': '2024-09-01',
    },
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Revolut get-order failed: ${response.status} — ${errorText}`);
  }
  const data = await response.json();
  return {
    // Revolut renvoie l'état en minuscules (« failed », « completed ») : on le met en
    // majuscules pour le comparer aux noms d'événements (COMPLETED, FAILED...).
    state: String(data.state || '').toUpperCase(),
    // Revolut compte en centimes.
    amount: typeof data.amount === 'number' ? data.amount / 100 : null,
    currency: data.currency ?? null,
    description: data.description ?? null,
    customerName: data.customer?.full_name ?? null,
    customerEmail: data.customer?.email ?? null,
    isSiteOrder: detectSiteOrder(data),
    isAdminTest: /live payment test|debug test/i.test(String(data.description || '')),
  };
}

/** Environnement Revolut actif (production ou bac à sable de test). */
export function getRevolutEnvMode(): 'production' | 'dev' {
  return getEnvMode();
}

/** Clé publique Revolut (publique par nature) dont le widget de paiement a besoin. */
export function getRevolutMerchantPublicKey(): string {
  const isProd = getEnvMode() === 'production';
  return Deno.env.get(isProd ? 'REVOLUT_PUBLIC_KEY_PROD' : 'REVOLUT_PUBLIC_KEY') || '';
}

/** Crée une commande Revolut étiquetée « site ». Montant en unités (ex. 500 = ₪500). */
export async function createRevolutSiteOrder(params: {
  amount: number;
  currency: string;
  description: string;
  reference: string;
  customerEmail?: string;
  customerName?: string;
}): Promise<{ orderId: string; publicId: string }> {
  const response = await fetch(`${getRevolutBaseUrl()}/orders`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json',
      'Revolut-Api-Version': '2024-09-01',
    },
    body: JSON.stringify({
      amount: Math.round(params.amount * 100),
      currency: params.currency.toUpperCase(),
      description: params.description,
      merchant_order_ext_ref: params.reference,
      customer: {
        email: params.customerEmail || undefined,
        full_name: params.customerName || undefined,
      },
      metadata: { ...SITE_ORDER_METADATA },
    }),
  });
  if (!response.ok) {
    throw new Error(`Revolut create-order failed: ${response.status} — ${await response.text()}`);
  }
  const data = await response.json();
  return { orderId: data.id, publicId: data.token || data.public_id };
}

// Règles des propositions envoyées aux partenaires, sans écran ni base : états, contrôles, ce qui part
// en base. Testées dans offers.test.ts ; les appels sont dans offersApi.ts.

import { BOATS_CATEGORY_ID } from "@/lib/boatsCategory";
import type { ListingKind, PartnerLang, RequestedField } from "@/lib/partner/types";
import type { ProviderCommissionType, ProviderCommissionUnit, ProviderStatus, ProviderType } from "@/lib/providers/types";

export const offersKey = ["admin-partner-offers"] as const;

export const REQUESTED_FIELD_OPTIONS: { value: RequestedField; label: string }[] = [
  { value: "meeting_point", label: "Point de rendez-vous et accès" },
  { value: "address", label: "Adresse" },
  { value: "day_contact", label: "Contact du jour J" },
  { value: "public_price", label: "Prix public" },
  { value: "photos", label: "Photos" },
  { value: "group_rules", label: "Règles du groupe (taille, âge, annulation)" },
  { value: "available_days", label: "Jours travaillés" },
];

export interface OfferProvider {
  id: string | null;
  name: string;
  provider_type: ProviderType;
  language: string | null;
  contact_name: string | null;
  email: string | null;
  whatsapp: string | null;
  commission_type: ProviderCommissionType | null;
  commission_value: number | null;
  commission_fixed_unit: ProviderCommissionUnit | null;
  commission_min: number | null;
}

export interface OfferListItem {
  kind: ListingKind;
  id: string;
  title: string;
  status: string;
}

export interface PartnerOfferRow {
  id: string;
  requested_fields: RequestedField[];
  personal_note: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
  provider: OfferProvider & { id: string; status: ProviderStatus };
  token: string | null;
  first_opened_at: string | null;
  last_seen_at: string | null;
  signed_at: string | null;
  to_resign: boolean;
  commission_ready: boolean;
  photos_status: "later" | "someone_else" | "sent" | null;
  items: OfferListItem[];
}

/** Une fiche à créer avec la proposition (en brouillon). */
export interface NewListing {
  title: string;
  lang: PartnerLang;
  text: string;
  duration: string;
  city: string;
  region_id: string | null;
  public_price: string;
  photos: string[];
}

export const EMPTY_NEW_LISTING: NewListing = { title: "", lang: "en", text: "", duration: "", city: "", region_id: null, public_price: "", photos: [] };

export type OfferDraftItem = { key: string; kind: ListingKind } & (
  | { source: "existing"; id: string; title: string; status: string }
  | { source: "new"; listing: NewListing }
);

export interface OfferDraft {
  provider: OfferProvider;
  items: OfferDraftItem[];
  requested_fields: RequestedField[];
  personal_note: string;
}

export type OfferState = "archived" | "signed" | "to_resign" | "opened" | "link" | "draft";

export function offerState(offer: Pick<PartnerOfferRow, "archived_at" | "signed_at" | "to_resign" | "first_opened_at" | "token">): OfferState {
  if (offer.archived_at) return "archived";
  if (offer.signed_at) return "signed";
  if (offer.to_resign) return "to_resign";
  if (!offer.token) return "draft";
  return offer.first_opened_at ? "opened" : "link";
}

export const OFFER_STATE_LABEL: Record<OfferState, string> = {
  archived: "Archivée",
  signed: "Signé",
  to_resign: "À signer de nouveau",
  opened: "Ouvert",
  link: "Lien créé",
  draft: "Brouillon",
};

/** Le type de fiche d'un partenaire : un hôtel montre sa page, tous les autres des expériences. */
export const listingKindOf = (type: ProviderType): ListingKind => (type === "hotel" ? "hotel" : "experience");

/** Pourquoi on ne peut pas encore enregistrer (null = c'est bon). */
export function offerProblem(draft: OfferDraft): string | null {
  const { provider, items } = draft;
  if (!provider.name.trim()) return "Choisis ou crée un partenaire.";
  if (provider.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(provider.email.trim())) return "L'email du partenaire n'est pas valide.";
  if (provider.commission_type && provider.commission_value == null) return "Indique la valeur de la commission.";
  if (provider.commission_type === "percent" && (provider.commission_value! < 0 || provider.commission_value! > 100)) return "La commission doit être entre 0 et 100 %.";
  if (items.length === 0) return "Ajoute au moins une fiche.";
  for (const item of items) {
    if (item.source === "existing") continue;
    if (!item.listing.title.trim()) return "Donne un titre à la nouvelle fiche.";
    const price = item.listing.public_price.trim().replace(",", ".");
    if (price !== "" && !(Number(price) > 0)) return "Le prix public n'est pas un nombre.";
  }
  return null;
}

/** Ce qui part en base. */
export function offerPayload(draft: OfferDraft) {
  const { provider } = draft;
  return {
    provider: {
      ...provider,
      commission_value: provider.commission_type ? provider.commission_value : null,
      commission_min: provider.commission_type === "percent" && provider.provider_type !== "hotel" ? provider.commission_min : null,
    },
    requested_fields: listingKindOf(provider.provider_type) === "hotel" ? [] : draft.requested_fields,
    personal_note: draft.personal_note,
    items: draft.items.map((item) =>
      item.source === "existing"
        ? { kind: item.kind, id: item.id }
        : {
            kind: item.kind,
            new: {
              ...item.listing,
              title: item.listing.title.trim(),
              // Adresse de page lisible : sans accents ; la base la rend unique.
              slug: item.listing.title.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase(),
              public_price: item.listing.public_price.trim().replace(",", "."),
              category_id: provider.provider_type === "boat" ? BOATS_CATEGORY_ID : null,
            },
          },
    ),
  };
}

export function offerErrorMessage(code: string): string {
  if (code.includes("already_linked:")) return `Cette fiche appartient déjà à « ${code.split("already_linked:")[1]} ».`;
  if (code.includes("provider_name_exists")) return "Un partenaire porte déjà ce nom : choisis-le dans la liste.";
  if (code.includes("wrong_kind")) return "Un hôtel montre sa page hôtel ou ses pages expérience avec hôtel, les autres partenaires montrent des expériences.";
  if (code.includes("stay_without_hotel")) return "Cette page n'est reliée à aucun hôtel : choisis l'hôtel dans sa fiche d'abord.";
  if (code.includes("items_required")) return "Ajoute au moins une fiche.";
  return code;
}

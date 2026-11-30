// Règles de la proposition partenaire, sans écran ni base : quels champs montrer avant signature, quelles
// parties sont modifiables. Testées dans offer.test.ts.

import type { ListingField, RequestedField } from "./types";

/** Pour chaque champ d'une annonce, la case « à demander » qui le concerne. */
const REQUEST_OF_FIELD: Record<string, RequestedField> = {
  meeting_point: "meeting_point",
  arrive_minutes_before: "meeting_point",
  access_note: "meeting_point",
  address: "address",
  day_contact: "day_contact",
  public_price: "public_price",
  photos: "photos",
  group_size: "group_rules",
  min_age: "group_rules",
  lead_time_days: "group_rules",
  private_groups_only: "group_rules",
  know_before_you_go: "group_rules",
  free_cancellation_hours: "group_rules",
  available_days: "available_days",
};

const SECTION_REQUESTS: Record<string, RequestedField[]> = {
  practical: ["meeting_point", "address", "day_contact", "public_price"],
  rules: ["group_rules", "available_days"],
};

function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined || value === false) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return typeof value === "object" && Object.keys(value as object).length === 0;
}

export function isRequested(requested: RequestedField[] | null, key: RequestedField): boolean {
  return requested === null || requested.includes(key);
}

/** Les champs à montrer : ceux qui ont une valeur, et les vides seulement s'ils sont demandés. */
export function visibleFields(fields: ListingField[], requested: RequestedField[] | null): ListingField[] {
  if (requested === null) return fields;
  return fields.filter((field) => {
    if (!isEmpty(field.value)) return true;
    const request = REQUEST_OF_FIELD[field.key];
    return request !== undefined && requested.includes(request);
  });
}

/** Une partie qui a son écran de saisie (infos pratiques, règles) : l'ouvre-t-on ? */
export function canFillSection(section: string, requested: RequestedField[] | null): boolean {
  if (requested === null) return true;
  return (SECTION_REQUESTS[section] ?? []).some((key) => requested.includes(key));
}

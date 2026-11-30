// Les appels du back-office pour les propositions envoyées aux partenaires : la liste, l'enregistrement
// (tout ou rien, en une seule opération en base), l'archivage, les photos. Réservé aux admins par la base.

import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { ListingKind } from "@/lib/partner/types";
import { buildImageFileName } from "@/lib/utils";
import { offerErrorMessage, offerPayload, type OfferDraft, type PartnerOfferRow } from "./offers";

const db = supabase as unknown as SupabaseClient;

export async function fetchPartnerOffers(): Promise<PartnerOfferRow[]> {
  const { data, error } = await db.rpc("admin_partner_offers");
  if (error) throw error;
  return (data ?? []) as PartnerOfferRow[];
}

/** `createLink` : crée le lien du partenaire s'il n'en a pas (un lien déjà envoyé n'est jamais remplacé). */
export async function savePartnerOffer(draft: OfferDraft, createLink: boolean): Promise<{ offer_id: string; provider_id: string }> {
  const { data, error } = await db.rpc("admin_save_partner_offer", { p: { ...offerPayload(draft), create_link: createLink } });
  if (error) throw new Error(offerErrorMessage(error.message));
  return data as { offer_id: string; provider_id: string };
}

/** Le partenaire qui utilise déjà cette adresse pour se connecter (une adresse = un seul partenaire). */
export async function fetchEmailOwner(email: string, providerId: string | null): Promise<string | null> {
  const { data, error } = await db.from("provider_users").select("provider_id, providers(name)").eq("email", email.trim().toLowerCase()).limit(1).maybeSingle();
  if (error) throw error;
  if (!data || data.provider_id === providerId) return null;
  return (data.providers as unknown as { name: string } | null)?.name ?? "un autre partenaire";
}

export async function setOfferArchived(id: string, archived: boolean): Promise<void> {
  const { error } = await db.from("partner_offers").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id);
  if (error) throw error;
}

/** Envoie une photo de fiche, renvoie son adresse. */
export async function uploadListingPhoto(kind: ListingKind, title: string, file: File): Promise<string> {
  const bucket = kind === "hotel" ? "hotel-images" : "experience-images";
  const path = buildImageFileName(title, file.name.split(".").pop());
  const { error } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

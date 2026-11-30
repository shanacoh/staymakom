// Dépôt de photos sans compte : par le lien personnel du partenaire, ou par le lien de dépôt transféré.

import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { PARTNER_PHOTO_MAX_BYTES } from "./api";
import type { ListingKind, PartnerOfferItem } from "./types";

const db = supabase as unknown as SupabaseClient;

export const MAX_PHOTOS_PER_SEND = 12;
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif";

export function photoProblem(file: File): "type" | "size" | null {
  if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) return "type";
  return file.size > PARTNER_PHOTO_MAX_BYTES ? "size" : null;
}

/** Envoie une photo avec le jeton d'un lien et renvoie son adresse. */
export async function uploadPhotoWithToken(token: string, file: File): Promise<string> {
  const extension = (file.name.split(".").pop() || "jpg").toLowerCase();
  const { data, error } = await supabase.functions.invoke("partner-photo-upload", { body: { token, extension } });
  if (error) throw error;
  if (!data?.path) throw new Error(data?.error ?? "upload");
  const { error: uploadError } = await supabase.storage.from("experience-images").uploadToSignedUrl(data.path, data.upload_token, file);
  if (uploadError) throw uploadError;
  return data.url as string;
}

export interface PhotosLinkInfo {
  provider_name: string;
  language: string | null;
  items: Pick<PartnerOfferItem, "kind" | "id" | "title" | "title_fr" | "title_he" | "image">[];
}

async function photosLink<T>(token: string, action: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db.rpc("partner_photos_link", { p_token: token, p_action: action, p_args: args });
  if (error) throw new Error(error.message);
  return data as T;
}

export const fetchPhotosLink = (token: string) => photosLink<PhotosLinkInfo>(token, "info");
export const submitPhotosByLink = (token: string, kind: ListingKind, id: string, photos: string[]) =>
  photosLink<string>(token, "submit", { kind, id, photos });
export const photosLinkUrl = (origin: string, token: string) => `${origin.replace(/\/$/, "")}/partner/photos/${token}`;

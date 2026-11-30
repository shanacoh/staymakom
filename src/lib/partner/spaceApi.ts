// Les appels de l'espace simplifié (compte obligatoire) et son cache.

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { PartnerSpace } from "./space";
import type { ListingKind } from "./types";

const db = supabase as unknown as SupabaseClient;

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

const SPACE_KEY = ["partner", "space"] as const;

export function usePartnerSpace() {
  return useQuery({ queryKey: SPACE_KEY, queryFn: () => call<PartnerSpace>("partner_space"), retry: 1 });
}

/** Recharge tout ce que l'espace affiche (pages, infos, annonces, calendriers). */
export function useRefreshSpace() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["partner"] });
}

export const validatePage = (kind: ListingKind, id: string, statement: string) =>
  call<string>("partner_validate_page", { p_kind: kind, p_target: id, p_statement: statement });

export const setMeetingPoint = (experienceId: string, text: string) =>
  call<"applied" | "proposed">("partner_set_meeting_point", { p_experience_id: experienceId, p_text: text });

export interface BankDetails {
  holder: string;
  bank: string;
  branch: string;
  account: string;
  tax_id: string;
  confirmation_path: string | null;
}

export const submitBank = (bank: BankDetails) => call<void>("partner_submit_bank", { p: bank });

export const BANK_FILE_MAX_BYTES = 10 * 1024 * 1024;

/** Dépose l'attestation bancaire dans le stockage privé et renvoie son chemin. */
export async function uploadBankConfirmation(file: File): Promise<string> {
  const extension = (file.name.split(".").pop() || "").toLowerCase();
  if (file.size > BANK_FILE_MAX_BYTES) throw new Error("size");
  const { data, error } = await supabase.functions.invoke("partner-bank-upload", { body: { extension } });
  if (error) throw error;
  if (!data?.path) throw new Error(data?.error ?? "upload");
  const { error: uploadError } = await supabase.storage.from("partner-contracts").uploadToSignedUrl(data.path, data.upload_token, file);
  if (uploadError) throw uploadError;
  return data.path as string;
}

// Données publiques des pages séjour : paliers du crédit expérience et expériences « Autour de l'hôtel ».
// Lues via deux fonctions en base (get_stay_credit_tiers, get_hotel_nearby_experiences), les mêmes
// que celles utilisées par le mail de confirmation : une seule source de vérité.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { normalizeStayCreditTiers, type StayCreditTier } from "@/lib/sejour/stayCredit";

export interface NearbyExperience {
  id: string;
  slug: string;
  title: string;
  title_fr: string | null;
  title_he: string | null;
  image: string | null;
  city: string | null;
  city_fr: string | null;
  city_he: string | null;
  base_price: number | null;
  currency: string | null;
}

export function useStayCreditTiers(enabled = true) {
  return useQuery<StayCreditTier[]>({
    queryKey: ["stay-credit-tiers"],
    enabled,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("get_stay_credit_tiers");
      if (error) throw error;
      return normalizeStayCreditTiers(data);
    },
  });
}

export function useHotelNearbyExperiences(hotelId: string | null | undefined, enabled = true) {
  return useQuery<NearbyExperience[]>({
    queryKey: ["hotel-nearby-experiences", hotelId],
    enabled: enabled && !!hotelId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("get_hotel_nearby_experiences", { p_hotel_id: hotelId });
      if (error) throw error;
      return (data ?? []) as NearbyExperience[];
    },
  });
}

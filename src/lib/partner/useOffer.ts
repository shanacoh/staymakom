import { useQuery } from "@tanstack/react-query";
import { goliveKeys, usePartnerAccess } from "./access";
import type { RequestedField } from "./types";

/** La proposition du partenaire (lien ou compte). */
export function useOffer() {
  const access = usePartnerAccess();
  return useQuery({ queryKey: goliveKeys.offer(access.scope), queryFn: access.offer, retry: false });
}

/**
 * Ce qu'on demande de remplir. Le filtre ne vaut que dans le lien (avant signature) : dans son espace,
 * le partenaire peut tout compléter. `undefined` = pas encore chargé.
 */
export function useRequestedFields(): RequestedField[] | null | undefined {
  const access = usePartnerAccess();
  const offer = useOffer();
  if (access.mode === "account" || offer.isError) return null;
  return offer.data ? offer.data.requested_fields : undefined;
}

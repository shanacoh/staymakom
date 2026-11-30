// Sur la fiche : le choix d'annulation. 24 h est déjà sélectionné ; un clic enregistre tout de suite, et
// sans clic 24 h est gardé et enregistré à la signature du contrat.

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CancellationChoice, initialCancellation, type CancellationHours } from "@/components/partner/golive/CancellationChoice";
import { Card, Hint, SectionTitle } from "@/components/partner/ui";
import { goliveKeys, usePartnerAccess } from "@/lib/partner/access";
import { usePartner } from "@/lib/partner/context";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import type { ListingField } from "@/lib/partner/types";

export function CancellationCard({ experienceId, field }: { experienceId: string; field: ListingField }) {
  const { t: base, lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const access = usePartnerAccess();
  const queryClient = useQueryClient();
  const [value, setValue] = useState(initialCancellation(field.value, field.source === "partner"));
  const [busy, setBusy] = useState(false);

  const choose = async (hours: CancellationHours) => {
    const previous = value;
    setValue(hours);
    setBusy(true);
    try {
      await access.setCancellation(experienceId, hours);
      toast.success(GOLIVE_TEXTS[lang].sectionConfirmed);
      for (const queryKey of [goliveKeys.offer(access.scope), goliveKeys.golive(access.scope), goliveKeys.listing(access.scope, "experience", experienceId)]) {
        queryClient.invalidateQueries({ queryKey });
      }
    } catch {
      setValue(previous);
      toast.error(base.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-3">
      <SectionTitle>{t.cancellationTitle}</SectionTitle>
      <CancellationChoice value={value} onChange={choose} disabled={busy} />
      <Hint>{t.cancellationHint}</Hint>
    </Card>
  );
}

// Sur la fiche : le choix d'annulation, enregistré au clic sur « Valider ».

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CancellationChoice, initialCancellation } from "@/components/partner/golive/CancellationChoice";
import { Card, Hint, Pill, PrimaryButton, SectionTitle } from "@/components/partner/ui";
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
  const chosen = field.source === "partner";
  const saved = chosen ? Number(field.value) : null;
  const [value, setValue] = useState(initialCancellation(field.value, chosen));
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await access.setCancellation(experienceId, value);
      toast.success(GOLIVE_TEXTS[lang].sectionConfirmed);
      for (const queryKey of [goliveKeys.offer(access.scope), goliveKeys.golive(access.scope), goliveKeys.listing(access.scope, "experience", experienceId)]) {
        queryClient.invalidateQueries({ queryKey });
      }
    } catch {
      toast.error(base.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-3">
      <SectionTitle aside={<Pill tone={chosen ? "strong" : "muted"}>{chosen ? GOLIVE_TEXTS[lang].stateConfirmed : GOLIVE_TEXTS[lang].stateToConfirm}</Pill>}>
        {t.cancellationTitle}
      </SectionTitle>
      <CancellationChoice value={value} onChange={setValue} disabled={busy} />
      <Hint>{t.cancellationHint}</Hint>
      {saved !== value && (
        <PrimaryButton busy={busy} onClick={save}>
          {t.cancellationSave}
        </PrimaryButton>
      )}
    </Card>
  );
}

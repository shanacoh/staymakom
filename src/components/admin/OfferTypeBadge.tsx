// Étiquette « Séjour » / « Package » d'une fiche expérience hôtel dans les listes du back-office.

import { OFFER_TYPE_LABELS, type OfferType } from "@/lib/sejour/offerType";
import { cn } from "@/lib/utils";

export function OfferTypeBadge({ offerType }: { offerType: OfferType }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        offerType === "sejour"
          ? "bg-[#ad1414]/10 text-[#ad1414]"
          : "bg-[#f3f1ee] text-[#6b665e]",
      )}
    >
      {OFFER_TYPE_LABELS[offerType]}
    </span>
  );
}

export default OfferTypeBadge;

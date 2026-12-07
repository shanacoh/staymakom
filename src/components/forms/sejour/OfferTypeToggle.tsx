// Choix « Package / Séjour » en haut du formulaire expérience hôtel.

import { OFFER_TYPE_LABELS, OFFER_TYPES, type OfferType } from "@/lib/sejour/offerType";
import { cn } from "@/lib/utils";

const HINTS: Record<OfferType, string> = {
  package: "Hôtel + activité incluse dans le prix.",
  sejour: "La chambre avec petit-déjeuner, sans activité payante, avec un crédit à dépenser sur nos expériences.",
};

interface OfferTypeToggleProps {
  value: OfferType;
  onChange: (value: OfferType) => void;
  disabled?: boolean;
}

export function OfferTypeToggle({ value, onChange, disabled }: OfferTypeToggleProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Type d'offre</p>
      <div className="inline-flex rounded-full border border-[#e9e6e1] bg-white p-0.5" role="radiogroup">
        {OFFER_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={value === type}
            disabled={disabled}
            onClick={() => onChange(type)}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-semibold transition-colors",
              value === type ? "bg-[#1a1814] text-white" : "text-[#1a1814] hover:bg-[#f3f1ee]",
            )}
          >
            {OFFER_TYPE_LABELS[type]}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{HINTS[value]}</p>
    </div>
  );
}

export default OfferTypeToggle;

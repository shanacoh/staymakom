import { cn } from "@/lib/utils";
import { t } from "@/lib/translations";
import { useLanguage } from "@/hooks/useLanguage";
import type { OfferType } from "@/lib/homeGrid/offerMix";

interface OfferTypeFilterProps {
  value: OfferType;
  onChange: (value: OfferType) => void;
  /** "regular" sous les moods, "compact" quand il est collé à l'en-tête. */
  size?: "regular" | "compact";
  /** Pleine largeur (téléphone) : les trois choix se partagent la ligne. */
  fullWidth?: boolean;
  className?: string;
}

const OPTIONS: { value: OfferType; key: "offerTypeAll" | "offerTypeExperienceOnly" | "offerTypeWithHotel" }[] = [
  { value: "all", key: "offerTypeAll" },
  { value: "live", key: "offerTypeExperienceOnly" },
  { value: "stay", key: "offerTypeWithHotel" },
];

/** Petit filtre en pilule « All / Experience only / With a hotel night » de la grille de l'accueil. */
export default function OfferTypeFilter({ value, onChange, size = "regular", fullWidth = false, className }: OfferTypeFilterProps) {
  const { locale } = useLanguage();
  const compact = size === "compact";

  return (
    <div
      role="radiogroup"
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-white p-1",
        fullWidth && "flex w-full",
        className,
      )}
    >
      {OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "whitespace-nowrap rounded-full font-medium transition-colors duration-200",
              compact ? "h-7 px-3 text-[11.5px]" : "h-8 px-3.5 text-[12.5px]",
              fullWidth && "flex-1 px-2",
              selected ? "bg-foreground text-background" : "text-foreground hover:bg-muted",
            )}
          >
            {t(locale, option.key)}
          </button>
        );
      })}
    </div>
  );
}

// Annulation gratuite pour le client : 24 h (proposé d'office) ou 48 h. Un clic suffit.

import { cn } from "@/lib/utils";
import { usePartner } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";

export type CancellationHours = 24 | 48;

/** 24 h d'office, sauf si le partenaire a déjà choisi lui-même. */
export function initialCancellation(hours: unknown, chosen: boolean): CancellationHours {
  return chosen && Number(hours) === 48 ? 48 : 24;
}

export function CancellationChoice({
  value,
  onChange,
  disabled,
  label,
}: {
  value: CancellationHours;
  onChange: (value: CancellationHours) => void;
  disabled?: boolean;
  /** Nom de la fiche, quand il y en a plusieurs. */
  label?: string;
}) {
  const { lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  return (
    <div className="space-y-2" role="radiogroup" aria-label={label ?? t.cancellationTitle}>
      {label && <p className="text-[13px] font-semibold text-neutral-900">{label}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {([24, 48] as const).map((hours) => (
          <button
            key={hours}
            type="button"
            role="radio"
            aria-checked={value === hours}
            disabled={disabled}
            onClick={() => onChange(hours)}
            className={cn(
              "rounded-[12px] border p-3.5 text-start transition-colors disabled:opacity-60",
              value === hours ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50",
            )}
          >
            <span className="block text-[14px] font-bold">{t.cancellationOption(hours)}</span>
            <span className={cn("block text-[12px] leading-snug", value === hours ? "text-white/80" : "text-neutral-500")}>
              {hours === 24 ? t.cancellation24Hint : t.cancellation48Hint}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

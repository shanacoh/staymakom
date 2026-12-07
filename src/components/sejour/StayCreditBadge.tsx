// Encart « Up to ₪400 to spend on STAYMAKOM experiences » d'une page séjour, placé près du prix.
// Le détail des paliers s'ouvre au survol (ordinateur) ou au tap (mobile).

import { useState } from "react";
import { Gift, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useStayCreditTiers } from "@/hooks/useStayCredit";
import { maxStayCredit, type StayCreditTier } from "@/lib/sejour/stayCredit";
import { tPage } from "@/lib/translations";
import { cn } from "@/lib/utils";

function tierLabel(tier: StayCreditTier, isLast: boolean): string {
  if (isLast && tier.min_nights > 1) return tPage("sejourCreditTierNightsOrMore")(tier.min_nights);
  if (tier.min_nights === 1) return tPage("sejourCreditTierOneNight");
  return tPage("sejourCreditTierNights")(tier.min_nights);
}

interface StayCreditBadgeProps {
  className?: string;
  /** Version compacte (une ligne), pour les espaces étroits. */
  compact?: boolean;
}

export function StayCreditBadge({ className, compact = false }: StayCreditBadgeProps) {
  const { data: tiers } = useStayCreditTiers();
  const [open, setOpen] = useState(false);
  if (!tiers || tiers.length === 0) return null;
  const upTo = maxStayCredit(tiers);
  if (upTo <= 0) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          aria-label={tPage("sejourCreditHowItWorks")}
          className={cn(
            "w-full flex items-center gap-2.5 rounded-lg border border-primary/25 bg-[#FAF9F6] text-start",
            compact ? "px-3 py-2" : "px-3.5 py-3",
            className,
          )}
        >
          <Gift className="h-4 w-4 shrink-0 text-primary" />
          <span className={cn("flex-1 font-semibold text-foreground", compact ? "text-xs" : "text-sm")}>
            {tPage("sejourCreditUpTo")(upTo)}
          </span>
          <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 p-4"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <p className="text-sm font-semibold mb-2">{tPage("sejourCreditTiersTitle")}</p>
        <ul className="space-y-1.5 mb-3">
          {tiers.map((tier, i) => (
            <li key={tier.min_nights} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{tierLabel(tier, i === tiers.length - 1)}</span>
              <span className="font-semibold">₪{tier.amount.toLocaleString()}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground leading-relaxed">{tPage("sejourCreditTiersNote")}</p>
      </PopoverContent>
    </Popover>
  );
}

export default StayCreditBadge;

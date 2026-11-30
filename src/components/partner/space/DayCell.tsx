// Une case de calendrier : vert = ouvert, rose = fermé, noir = réservé. Un appui change.

import { cn } from "@/lib/utils";
import { usePartner } from "@/lib/partner/context";
import { SPACE_TEXTS } from "@/lib/partner/i18n-space";

export type DayState = "open" | "closed" | "booked" | "past";

const STATE_CLASS: Record<DayState, string> = {
  open: "border-[#4B7A57] bg-[#4B7A57] text-white",
  closed: "border-[#E0A3A3] bg-[#FBEDED] text-brand",
  booked: "border-neutral-900 bg-neutral-900 text-white",
  past: "border-transparent bg-transparent text-neutral-300",
};

export function DayCell({ date, state, top, onTap, className }: { date: string; state: DayState; top?: string; onTap: () => void; className?: string }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const label = state === "past" ? date : `${date}, ${state === "open" ? t.open : state === "closed" ? t.closed : t.booked}`;
  return (
    <button
      type="button"
      disabled={state === "past"}
      aria-label={label}
      aria-pressed={state === "open"}
      onClick={onTap}
      className={cn("flex min-h-[44px] flex-col items-center justify-center rounded-[8px] border text-[14px] font-bold leading-none transition-colors", STATE_CLASS[state], className)}
    >
      {top && <span className="mb-1 text-[10px] font-medium opacity-90">{top}</span>}
      {Number(date.slice(8))}
    </button>
  );
}

export function DayLegend({ booked = true, hint }: { booked?: boolean; hint?: string }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const items: { state: Exclude<DayState, "past">; label: string }[] = [
    { state: "open", label: t.open },
    { state: "closed", label: t.closed },
    ...(booked ? [{ state: "booked" as const, label: t.booked }] : []),
  ];
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-neutral-700">
      {items.map((item) => (
        <span key={item.state} className="flex items-center gap-1.5">
          <span className={cn("h-3 w-3 rounded-[3px] border", STATE_CLASS[item.state])} aria-hidden /> {item.label}
        </span>
      ))}
      {hint && <span className="text-neutral-500">{hint}</span>}
    </div>
  );
}

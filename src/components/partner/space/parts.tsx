// Petites briques des écrans de l'espace simplifié (maquettes de Shana, 30/11/2026).

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePartner } from "@/lib/partner/context";
import { SPACE_TEXTS } from "@/lib/partner/i18n-space";
import type { AutosaveState } from "@/lib/partner/useAutosave";

export function Label({ children, aside, tone = "brand" }: { children: ReactNode; aside?: ReactNode; tone?: "brand" | "muted" }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h2 className={cn("text-[12px] font-bold uppercase tracking-[0.1em] rtl:tracking-normal", tone === "brand" ? "text-brand" : "text-neutral-500")}>{children}</h2>
      {aside && <span className="text-[12px] text-neutral-500">{aside}</span>}
    </div>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[14px] border border-[#E8E0D4] bg-white p-4", className)}>{children}</div>;
}

/** La barre « ‹ Retour · Mon calendrier » des écrans intérieurs. */
export function ScreenBar({ title }: { title: string }) {
  const { lang } = usePartner();
  return (
    <div className="-mx-4 -mt-4 mb-5 flex items-baseline gap-3 border-b border-[#E8E0D4] px-4 py-4">
      <Link to="/partner" className="inline-flex min-h-[32px] items-center gap-1 text-[15px] font-medium text-neutral-900">
        <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
        {SPACE_TEXTS[lang].back}
      </Link>
      <span className="text-[14px] text-neutral-500">{title}</span>
    </div>
  );
}

export const BLACK_BUTTON =
  "flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-neutral-900 px-5 text-center text-[15px] font-bold text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-[#D8D2C8] disabled:text-neutral-500";
export const RED_BUTTON =
  "flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-brand px-5 text-center text-[16px] font-bold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-[#D8D2C8] disabled:text-neutral-500";
export const LINE_BUTTON =
  "flex min-h-[46px] w-full items-center justify-center rounded-[12px] border border-neutral-900 bg-white px-5 text-center text-[14px] font-bold text-neutral-900 hover:bg-neutral-50";

/** Le pied « Enregistré automatiquement ». */
export function AutosaveNote({ state, onRetry }: { state: AutosaveState; onRetry: () => void }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  return (
    <p className="pt-4 text-center text-[12px] text-neutral-500" aria-live="polite">
      {state === "error" ? (
        <button type="button" onClick={onRetry} className="font-semibold text-brand underline underline-offset-4">
          {t.saveFailed}
        </button>
      ) : state === "saving" ? (
        t.saving
      ) : (
        t.autosaved
      )}
    </p>
  );
}

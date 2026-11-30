// L'aperçu illustré de l'application partenaire (calendrier, expériences, réservations), partagé entre
// /partner-exp et la page d'accueil du lien partenaire.

import { pitchText as tx, type PitchLang as Lang } from "@/content/partnerPitch";
import { cn } from "@/lib/utils";

const CALENDAR_DAYS = ["L", "M", "M", "J", "V", "S", "D"];
const CAL_STATE: ("empty" | "avail" | "booked")[] = [
  "empty", "avail", "avail", "booked", "avail", "avail", "empty",
  "avail", "avail", "booked", "booked", "avail", "avail", "avail",
  "avail", "booked", "avail", "avail", "avail", "empty", "empty",
];

export const AppMockup = ({ lang, isRTL }: { lang: Lang; isRTL: boolean }) => {
  const exps = [
    { name: tx("mockupExp1", lang), on: true },
    { name: tx("mockupExp2", lang), on: false },
    { name: tx("mockupExp3", lang), on: true },
  ];

  return (
    <div
      className="bg-black/80 backdrop-blur-md border border-white/15 rounded-2xl p-4 space-y-3 max-w-xs mx-auto w-full"
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {CALENDAR_DAYS.map((d, i) => (
          <span key={i} className="text-[9px] text-white/40 font-medium pb-1">{d}</span>
        ))}
        {CAL_STATE.map((state, i) => (
          <div
            key={i}
            className={cn(
              "aspect-square rounded-sm flex items-center justify-center text-[9px] font-medium",
              state === "avail" && "bg-emerald-500/70 text-white",
              state === "booked" && "bg-red-400/70 text-white",
              state === "empty" && "bg-white/5"
            )}
          >
            {state !== "empty" ? i + 1 : ""}
          </div>
        ))}
      </div>

      <div className="border-t border-white/10" />

      <div className="space-y-2">
        {exps.map(({ name, on }, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-white/80 truncate">{name}</span>
            <div
              className={cn(
                "w-8 h-4 rounded-full flex items-center px-0.5 transition-colors",
                on ? "bg-[#ad1414]" : "bg-white/20"
              )}
            >
              <div
                className={cn(
                  "w-3 h-3 rounded-full bg-white shadow transition-transform",
                  on ? "translate-x-4" : "translate-x-0"
                )}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10" />

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white/8 rounded-lg p-2 text-center">
          <p className="text-[9px] text-white/50 uppercase tracking-wide">{tx("mockupBookings", lang)}</p>
          <p className="text-base font-bold text-white mt-0.5">12</p>
        </div>
        <div className="bg-white/8 rounded-lg p-2 text-center">
          <p className="text-[9px] text-white/50 uppercase tracking-wide">{tx("mockupRevenue", lang)}</p>
          <p className="text-base font-bold text-[#ad1414] mt-0.5">3 060 ₪</p>
        </div>
      </div>
    </div>
  );
};

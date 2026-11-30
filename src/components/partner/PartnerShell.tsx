// Gabarit de l'espace partenaire : le logo STAYMAKOM et le choix de la langue. Plus d'onglets : tout part
// de l'accueil (compte) ou des quatre bulles (lien).

import type { ReactNode } from "react";
import { BrandWordmark } from "@/components/BrandWordmark";
import { cn } from "@/lib/utils";
import { usePartner } from "@/lib/partner/context";
import { PARTNER_LANGS } from "@/lib/partner/logic";

const SHORT_LANG = { en: "EN", fr: "FR", he: "עב" } as const;

/** Les langues de l'espace en pastilles (EN · FR · עב), la langue active en noir. */
export function LanguageSwitch() {
  const { lang, setLang, t } = usePartner();
  return (
    <div role="group" aria-label={t.language} className="flex overflow-hidden rounded-full border border-[#E8E0D4] bg-white text-[12px]" dir="ltr">
      {(["en", "fr", "he"] as const).filter((code) => PARTNER_LANGS.includes(code)).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          title={t.langNames[code]}
          onClick={() => setLang(code)}
          className={cn(
            "min-h-[32px] px-3 font-medium transition-colors",
            lang === code ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100",
          )}
        >
          {SHORT_LANG[code]}
        </button>
      ))}
    </div>
  );
}

export function PartnerBrand() {
  const { t } = usePartner();
  return (
    <div className="flex min-w-0 items-baseline gap-2.5">
      <BrandWordmark compactOnMobile={false} />
      <span className="truncate text-[12px] text-neutral-500">{t.brandSub}</span>
    </div>
  );
}

export function PartnerShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E8E0D4] bg-white">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between gap-3 px-4 sm:max-w-2xl">
          <PartnerBrand />
          <LanguageSwitch />
        </div>
      </header>
      <main className="mx-auto max-w-xl space-y-3.5 px-4 pb-16 pt-4 sm:max-w-2xl">{children}</main>
    </>
  );
}

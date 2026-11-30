// Les sections de présentation STAYMAKOM, par type de partenaire (hôtel ou expérience) : conditions en
// clair, comment ça marche, questions fréquentes.

import { pitchText } from "@/content/partnerPitch";
import { usePartner } from "@/lib/partner/context";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import type { GoLive } from "@/lib/partner/types";

const EXPERIENCE_STEPS = ["step1", "step2", "step3", "step4"] as const;

export function Eyebrow({ children, light = false }: { children: string; light?: boolean }) {
  return <p className={light ? "text-[11px] font-medium tracking-[0.16em] rtl:tracking-normal text-[#E0A3A3]" : "text-[11px] font-medium tracking-[0.16em] rtl:tracking-normal text-brand"}>{children}</p>;
}

type Kind = GoLive["kind"];

/** Les conditions en clair. */
export function TermsSection({ kind, commission }: { kind: Kind; commission: string | null }) {
  const { lang } = usePartner();
  const t = GOLIVE_TEXTS[lang].page;
  return (
    <section className="space-y-4 rounded-[18px] bg-neutral-900 p-6 text-cream sm:p-7">
      <Eyebrow light>{t.termsEyebrow}</Eyebrow>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {t.terms[kind].map((term) => (
          <li key={term.title} className="space-y-1">
            <p className="text-[15px] font-bold">{term.title}</p>
            <p className="text-[13px] leading-relaxed text-[#CFC8BB]">{term.text(commission)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Comment ça marche. */
export function HowSection({ kind }: { kind: Kind }) {
  const { lang } = usePartner();
  const t = GOLIVE_TEXTS[lang].page;
  const how = kind === "hotel" ? t.how.hotel : EXPERIENCE_STEPS.map((key) => pitchText(key, lang));
  return (
    <section className="space-y-4 pt-2">
      <Eyebrow>{t.howEyebrow}</Eyebrow>
      <ol className="grid gap-4 sm:grid-cols-2">
        {how.map((line, i) => (
          <li key={line} className="flex gap-3.5">
            <span className="text-[22px] font-bold leading-none text-brand" dir="ltr">{String(i + 1).padStart(2, "0")}</span>
            <p className="text-[14px] leading-relaxed text-neutral-700">{line}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Les questions fréquentes. */
export function FaqSection({ kind }: { kind: Kind }) {
  const { lang } = usePartner();
  const g = GOLIVE_TEXTS[lang];
  const t = g.page;
  const faq = kind === "hotel" ? t.faq.hotel : g.faq;
  return (
    <section>
      <div className="pb-2.5">
        <Eyebrow>{t.faqEyebrow}</Eyebrow>
      </div>
      {faq.map((item) => (
        <details key={item.q} className="group border-t border-[#D6D0C4] last:border-b">
          <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-neutral-900 [&::-webkit-details-marker]:hidden">
            {item.q}
            <span className="text-[18px] leading-none text-neutral-500 transition-transform group-open:rotate-45" aria-hidden>
              +
            </span>
          </summary>
          <p className="pb-4 text-[14px] leading-relaxed text-neutral-700">{item.a}</p>
        </details>
      ))}
    </section>
  );
}

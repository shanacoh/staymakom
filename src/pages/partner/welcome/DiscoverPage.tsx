// « Découvrir STAYMAKOM » : la présentation de /partner-exp en une seule page (promesse, clientèle,
// comment ça se passe), les conditions en clair et les questions fréquentes.

import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import partnersHero from "@/assets/partners-hero.jpg";
import { AppMockup } from "@/components/partners/AppMockup";
import { commissionLabel } from "@/components/partner/golive/GoLiveCard";
import { FaqSection, HowSection, TermsSection } from "@/components/partner/golive/PitchBlocks";
import { pitchText } from "@/content/partnerPitch";
import { goliveKeys, usePartnerAccess } from "@/lib/partner/access";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { BackLink } from "./BackLink";

const CARDS = [
  ["card1Title", "card1Body"],
  ["card2Title", "card2Body"],
  ["card3Title", "card3Body"],
  ["card4Title", "card4Body"],
] as const;

export default function DiscoverPage() {
  const { lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const page = GOLIVE_TEXTS[lang].page;
  const session = usePartnerSession();
  const access = usePartnerAccess();
  const golive = useQuery({ queryKey: goliveKeys.golive(access.scope), queryFn: access.golive, retry: false });
  const kind = session.provider.provider_type === "hotel" ? "hotel" : "experience";
  const commission =
    golive.data?.commission_ready && golive.data.commission ? commissionLabel(golive.data.commission, lang) : null;
  const headline = kind === "hotel" ? t.discoverHotel.headline : pitchText("slide1Headline", lang);
  const body = kind === "hotel" ? page.whyText : pitchText("slide1Body", lang);

  return (
    <div className="space-y-7">
      <BackLink />
      <section className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-[18px]">
        <img src={partnersHero} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/55" aria-hidden />
        <div className="relative space-y-4 px-5 py-16 text-white sm:px-8">
          <h1 className="whitespace-pre-line text-[28px] font-bold leading-[1.12] text-white sm:text-[36px]">{headline}</h1>
          <p className="max-w-[580px] text-[15px] leading-relaxed text-white/90">{body}</p>
          <ul className="flex flex-wrap gap-2">
            {(["pill1", "pill2", "pill3"] as const).map((key) => (
              <li key={key} className="rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-[12px] font-medium">
                {pitchText(key, lang)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {kind === "experience" && (
        <>
          <section className="space-y-4">
            <h2 className="whitespace-pre-line text-[24px] font-bold leading-tight text-neutral-900">{pitchText("slide2Headline", lang)}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {CARDS.map(([title, text]) => (
                <li key={title} className="space-y-1.5 rounded-[14px] border border-[#E8E0D4] bg-white p-4">
                  <p className="text-[15px] font-bold text-neutral-900">{pitchText(title, lang)}</p>
                  <p className="text-[13px] leading-relaxed text-neutral-600">{pitchText(text, lang)}</p>
                </li>
              ))}
            </ul>
            <p className="border-s-2 border-brand ps-4 text-[14px] leading-relaxed text-neutral-700">{pitchText("callout", lang)}</p>
          </section>

          <section className="grid items-center gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <h2 className="whitespace-pre-line text-[24px] font-bold leading-tight text-neutral-900">{pitchText("slide3Headline", lang)}</h2>
              <p className="text-[14px] leading-relaxed text-neutral-700">{pitchText("slide3Sub", lang)}</p>
              <ul className="space-y-2">
                {(["notif1", "notif2", "notif3"] as const).map((key) => (
                  <li key={key} className="flex gap-2 text-[13px] text-neutral-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden /> {pitchText(key, lang)}
                  </li>
                ))}
              </ul>
            </div>
            <AppMockup lang={lang} isRTL={lang === "he"} />
          </section>
        </>
      )}

      <HowSection kind={kind} />
      <TermsSection kind={kind} commission={commission} />
      <FaqSection kind={kind} />

      <Link
        to={`${access.base}/listings`}
        className="flex min-h-[48px] items-center justify-center rounded-full bg-neutral-900 px-7 text-[14px] font-semibold text-white hover:bg-neutral-700"
      >
        {t.nextListing}
      </Link>
    </div>
  );
}

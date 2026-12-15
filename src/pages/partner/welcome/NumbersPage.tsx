// « Nos chiffres » : la preuve sociale, en une page longue (audience, langues, voyageurs, presse, vitrine,
// réseaux). Textes : i18n-numbers.ts.
// Deux usages : la bulle du lien personnel (retour aux bulles, puis « Voir ma fiche »), et la page
// publique /partner/numbers à partager à n'importe quel partenaire (pas de retour, bouton WhatsApp
// vers STAYMAKOM avec un message prêt : « j'ai vu vos chiffres, on continue à en parler »).

import { Link } from "react-router-dom";
import heroCouple from "@/assets/partner-proof-hero.jpg";
import heroDefault from "@/assets/hero-road-desert.jpg";
import { Eyebrow } from "@/components/partner/golive/PitchBlocks";
import { resizedImageUrl } from "@/lib/imageUrl";
import { usePartnerAccess } from "@/lib/partner/access";
import { usePartner } from "@/lib/partner/context";
import { NUMBERS_TEXTS } from "@/lib/partner/i18n-numbers";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { displayText } from "@/lib/partner/logic";
import { useShowcase, type ShowcaseItem } from "@/lib/partner/useShowcase";
import { BackLink } from "./BackLink";
import { WHATSAPP_NUMBER } from "@/constants/whatsapp";

const SOCIALS = [
  { label: "Instagram", handle: "@staymakom", url: "https://www.instagram.com/staymakom" },
  { label: "TikTok", handle: "@staymakom", url: "https://tiktok.com/@staymakom" },
];

function Heading({ children }: { children: string }) {
  return <h2 className="text-[26px] font-bold leading-tight text-neutral-900">{children}</h2>;
}

function TextGrid({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.title} className="flex gap-3.5 border-t border-[#D6D0C4] pt-4">
          <div className="space-y-1">
            <p className="text-[15px] font-bold text-neutral-900">{item.title}</p>
            <p className="text-[14px] leading-relaxed text-neutral-600">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

const CARD = "relative block aspect-[4/5] overflow-hidden rounded-[14px] bg-[#E8E0D4]";

function ShowcaseCard({ item }: { item: ShowcaseItem }) {
  const { lang } = usePartner();
  return (
    <>
      <img
        src={resizedImageUrl(item.image, 600) ?? heroDefault}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" aria-hidden />
      <span className="absolute inset-x-3 bottom-3 text-[13px] font-bold leading-snug text-white">
        {displayText(item as unknown as Record<string, unknown>, "title", lang)}
      </span>
    </>
  );
}

/** Les expériences s'ouvrent ; les hôtels sont seulement montrés. */
function ShowcaseGrid({ items }: { items: ShowcaseItem[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:gap-3">
      {items.map((item) => (
        <li key={item.slug}>
          {item.kind === "hotel" ? (
            <div className={CARD}>
              <ShowcaseCard item={item} />
            </div>
          ) : (
            <a href={`/standalone-experience/${item.slug}`} target="_blank" rel="noopener noreferrer" className={`group ${CARD}`}>
              <ShowcaseCard item={item} />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function NumbersPage({ standalone = false }: { standalone?: boolean }) {
  const { lang } = usePartner();
  const t = NUMBERS_TEXTS[lang];
  const access = usePartnerAccess();
  const showcase = useShowcase();
  const experiences = showcase.data?.experiences ?? [];
  const hotels = showcase.data?.hotels ?? [];

  return (
    <div className="space-y-12">
      <div className="space-y-4">
        {!standalone && <BackLink />}
        <section className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-[18px]">
          <img src={heroCouple} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" aria-hidden />
          <div className="relative flex min-h-[520px] flex-col justify-end gap-3 px-5 pb-8 pt-40 sm:min-h-[490px] text-white sm:px-8">
            <p className="text-[13px] text-white/85">{t.heroEyebrow}</p>
            <h1 className="text-[30px] font-bold leading-[1.1] text-white sm:text-[38px]">{t.heroTitle}</h1>
            <p className="max-w-[580px] text-[15px] leading-relaxed text-white/90">{t.heroText}</p>
          </div>
        </section>
      </div>

      <dl className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
        {t.stats.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-1.5 border-t-2 border-brand pt-3">
            <dd className="text-[34px] font-bold leading-none text-brand">
              <bdi dir="ltr">{stat.value}</bdi>
            </dd>
            <dt className="order-last text-[13px] text-neutral-600">{stat.label}</dt>
          </div>
        ))}
      </dl>

      <section className="space-y-4">
        <Heading>{t.languagesTitle}</Heading>
        <p className="text-[15px] leading-relaxed text-neutral-700">{t.languagesText}</p>
        <ul className="flex flex-wrap gap-2">
          {t.languages.map((language) => (
            <li key={language} className="rounded-full border border-[#D6D0C4] bg-white px-4 py-2 text-[14px] font-medium text-neutral-900">
              {language}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-5">
        <Heading>{t.travelersTitle}</Heading>
        <TextGrid items={t.travelers} />
      </section>

      <section className="space-y-5">
        <Heading>{t.pressTitle}</Heading>
        <ul className="grid gap-3 sm:grid-cols-2">
          {t.press.map((item) => (
            <li key={item.title} className="rounded-[14px] border border-[#E8E0D4] bg-white p-5">
              <p className="text-[18px] font-bold text-neutral-900">
                <bdi dir="ltr">{item.title}</bdi>
              </p>
              <p className="text-[14px] leading-relaxed text-neutral-600">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {(experiences.length > 0 || hotels.length > 0) && (
        <section className="space-y-5">
          <div className="space-y-2">
            <Heading>{t.showcaseTitle}</Heading>
            <p className="text-[15px] leading-relaxed text-neutral-700">{t.showcaseText}</p>
          </div>
          <ShowcaseGrid items={experiences} />
          <div className="space-y-4 pt-3">
            <Eyebrow>{t.hotelsTitle}</Eyebrow>
            <ShowcaseGrid items={hotels} />
          </div>
        </section>
      )}

      <section className="space-y-4">
        <Heading>{t.socialTitle}</Heading>
        <p className="text-[15px] leading-relaxed text-neutral-700">{t.socialText}</p>
        <div className="flex flex-wrap gap-3">
          {SOCIALS.map((social) => (
            <a
              key={social.label}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-neutral-900 px-5 text-[14px] font-medium text-neutral-900 hover:bg-neutral-900 hover:text-white"
              dir="ltr"
            >
              {social.label} <span className="opacity-70">{social.handle}</span>
            </a>
          ))}
        </div>
      </section>

      {standalone ? (
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t.joinMessage)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[48px] items-center justify-center rounded-full bg-neutral-900 px-7 text-[14px] font-semibold text-white hover:bg-neutral-700"
        >
          {t.joinCta}
        </a>
      ) : (
        <Link
          to={`${access.base}/listings`}
          className="flex min-h-[48px] items-center justify-center rounded-full bg-neutral-900 px-7 text-[14px] font-semibold text-white hover:bg-neutral-700"
        >
          {WELCOME_TEXTS[lang].nextListing}
        </Link>
      )}
    </div>
  );
}

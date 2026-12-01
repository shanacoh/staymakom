// L'accueil du lien partenaire : un seul écran sur la photo du désert, un merci, le mot de l'équipe et
// quatre bulles (découvrir, chiffres, fiche, contrat). Le suivi détaillé vit dans l'espace, après
// signature.

import { Link } from "react-router-dom";
import { ArrowUpRight, BarChart3, Compass, FileSignature, Image as ImageIcon, type LucideIcon } from "lucide-react";
import heroDesert from "@/assets/hero-road-desert.jpg";
import { LanguageSwitch } from "@/components/partner/PartnerShell";
import { WHATSAPP_NUMBER } from "@/constants/whatsapp";
import { usePartnerAccess } from "@/lib/partner/access";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { teamWhatsappUrl } from "@/lib/partner/golive";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { useOffer } from "@/lib/partner/useOffer";
import { cn } from "@/lib/utils";

function Bubble({ to, icon: Icon, title, text, state, done }: { to: string; icon: LucideIcon; title: string; text: string; state?: string; done?: boolean }) {
  return (
    <Link
      to={to}
      className="group flex min-h-[92px] items-center gap-4 rounded-[18px] border border-white/25 bg-white/15 p-4 text-white backdrop-blur-md transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:min-h-[128px] sm:flex-col sm:items-start sm:justify-between sm:p-5"
    >
      <span className="flex shrink-0 items-center justify-between sm:w-full">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-neutral-900">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <ArrowUpRight className="hidden h-5 w-5 opacity-60 transition-opacity group-hover:opacity-100 rtl:-scale-x-100 sm:block" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 sm:flex-none">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[16px] font-bold leading-snug">{title}</span>
          {state && (
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", done ? "bg-white text-neutral-900" : "border border-white/50 text-white")}>
              {state}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-white/85">{text}</span>
      </span>
    </Link>
  );
}

export default function WelcomeHome() {
  const { lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const session = usePartnerSession();
  const access = usePartnerAccess();
  const offer = useOffer();
  const items = offer.data?.items ?? [];
  const kind = session.provider.provider_type === "hotel" ? "hotel" : "experience";
  const signed = !session.terms.must_accept;
  const listing = items.length > 1 ? t.bubbles.listing.many : t.bubbles.listing[items[0]?.kind === "stay" ? "experience" : kind];
  const reviewed = items.length > 0 && items.every((item) => item.reviewed);
  const note = offer.data?.personal_note;
  const spaceUrl = session.provider.email ? `/partner?email=${encodeURIComponent(session.provider.email)}` : "/partner";

  return (
    <div className="relative min-h-[100svh] overflow-hidden bg-neutral-900">
      <img src={heroDesert} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/45 to-black/40" aria-hidden />
      <div className="relative mx-auto flex min-h-[100svh] max-w-5xl flex-col px-4 pb-6 pt-4 sm:px-6">
        <header className="flex items-center justify-between gap-3">
          <span className="text-lg font-bold uppercase tracking-[-0.04em] text-white md:text-xl" dir="ltr">STAYMAKOM</span>
          <LanguageSwitch />
        </header>

        <div className="flex flex-1 flex-col justify-center gap-6 py-8 sm:gap-8">
          <div className="max-w-2xl space-y-3 text-white">
            <p className="text-[12px] text-white/85">
              <span className="uppercase tracking-[0.16em] rtl:tracking-normal">{t.eyebrow}</span> {session.provider.name}
            </p>
            <h1 className="text-[32px] font-bold leading-[1.1] tracking-[-0.01em] text-white sm:text-[44px]">{t.title}</h1>
            <p className="max-w-[560px] text-[15px] leading-relaxed text-white/90 sm:text-[16px]">{t.intro}</p>
            {note && (
              <figure className="max-w-[560px] border-s-2 border-white/70 ps-4">
                <blockquote dir="auto" className="whitespace-pre-line text-[14px] leading-relaxed">{note}</blockquote>
                <figcaption className="mt-1 text-[12px] text-white/75">{t.noteFrom}</figcaption>
              </figure>
            )}
          </div>

          <nav className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Bubble to={`${access.base}/discover`} icon={Compass} {...t.bubbles.discover} />
            <Bubble to={`${access.base}/numbers`} icon={BarChart3} {...t.bubbles.numbers} />
            <Bubble
              to={items.length === 1 ? `${access.base}/listing/${items[0].kind}/${items[0].id}` : `${access.base}/listings`}
              icon={ImageIcon}
              {...listing}
              state={offer.isLoading ? undefined : items.length === 0 ? t.statePreparing : reviewed ? t.stateReviewed : t.stateToReview}
              done={reviewed}
            />
            <Bubble
              to={`${access.base}/contract`}
              icon={FileSignature}
              {...t.bubbles.contract}
              state={signed ? t.stateSigned : session.terms.commission_ready ? t.stateToSign : t.statePreparing}
              done={signed}
            />
          </nav>

          {signed && (
            <Link
              to={spaceUrl}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-brand px-7 text-[14px] font-semibold text-white hover:bg-brand-hover sm:w-auto sm:self-start"
            >
              {t.enterSpace}
            </Link>
          )}
        </div>

        <a
          href={teamWhatsappUrl(WHATSAPP_NUMBER, session.provider.name)}
          target="_blank"
          rel="noopener noreferrer"
          className="self-center text-[13px] font-medium text-white underline underline-offset-4"
        >
          {t.whatsapp}
        </a>
      </div>
    </div>
  );
}

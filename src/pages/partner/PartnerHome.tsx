// L'accueil de l'espace partenaire, sur un seul écran (maquette de Shana) : ce qu'il a à faire, ses pages,
// ses 14 prochains jours, ses réservations, ses infos à compléter, l'équipe sur WhatsApp. Tout le reste
// tient en trois écrans : ma page, mon calendrier, mes infos.

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import heroDesert from "@/assets/hero-road-desert.jpg";
import { customerLabel } from "@/components/partner/BookingCard";
import { DayCell, DayLegend } from "@/components/partner/space/DayCell";
import { BLACK_BUTTON, Label, LINE_BUTTON, Panel } from "@/components/partner/space/parts";
import { useCalendar } from "@/components/partner/space/useCalendar";
import { Empty, PageLoader } from "@/components/partner/ui";
import { WHATSAPP_NUMBER } from "@/constants/whatsapp";
import { useAuth } from "@/contexts/AuthContext";
import { resizedImageUrl } from "@/lib/imageUrl";
import { fetchPartnerBookings, fetchPartnerExperience, hasPartnerPassword, partnerContractUrl, partnerKeys } from "@/lib/partner/api";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { teamWhatsappUrl } from "@/lib/partner/golive";
import { ACCESS_TEXTS } from "@/lib/partner/i18n-access";
import { SPACE_TEXTS } from "@/lib/partner/i18n-space";
import { displayText, revenueTotals, splitBookings, toIsoDate } from "@/lib/partner/logic";
import { isLive, missingInfo, nextDays, nextPayout, pageStep, type SpacePage } from "@/lib/partner/space";
import { usePartnerSpace } from "@/lib/partner/spaceApi";
import type { PartnerBooking, PartnerExperienceDetail, PartnerLang } from "@/lib/partner/types";
import { formatTimeSlot } from "@/lib/timeSlots";
import { cn } from "@/lib/utils";

const LOCALES: Record<PartnerLang, string> = { fr: "fr-FR", en: "en-GB", he: "he-IL" };
const shortDate = (iso: string, lang: PartnerLang, weekday = true) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(LOCALES[lang], { weekday: weekday ? "short" : undefined, day: "numeric", month: "short" });

/** « 7 980 ₪ » : les milliers séparés, la devise après. */
const money = (amount: number, currency: string) => {
  const symbols: Record<string, string> = { ILS: "₪", USD: "$", EUR: "€" };
  return `${amount.toLocaleString("fr-FR", { maximumFractionDigits: 2 }).replace(/\u202f/g, "\u00a0")}\u00a0${symbols[currency] ?? currency}`;
};

/** Les réservations déjà vues sur cet appareil : les autres portent « Nouveau ». */
const SEEN_KEY = "partnerSeenBookings";
function readSeen(): string[] | null {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "null");
  } catch {
    return null;
  }
}

export default function PartnerHome() {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const session = usePartnerSession();
  const { signOut, user } = useAuth();
  const signed = !session.terms.must_accept;
  const space = usePartnerSpace();
  const bookings = useQuery({ queryKey: partnerKeys.bookings, queryFn: fetchPartnerBookings, enabled: signed });

  if (space.isLoading || (signed && bookings.isLoading)) return <PageLoader label={base.loading} />;
  if (!space.data) return <Empty>{base.errorGeneric}</Empty>;

  const { pages } = space.data;
  const missing = missingInfo(space.data);
  const toValidate = pages.find((page) => page.is_primary && pageStep(page) === 0);
  const turn = !signed
    ? { label: t.turnSign, to: "/partner/sign" }
    : toValidate
      ? { label: t.turnPage, to: `/partner/page/${toValidate.kind}/${toValidate.id}` }
      : missing.length > 0
        ? { label: t.turnInfo(missing.length), to: "/partner/info" }
        : null;
  const noPassword = !hasPartnerPassword(user);
  const firstName = (session.provider.contact_name ?? "").trim().split(/\s+/)[0] || session.provider.name;
  const isHotel = session.provider.provider_type === "hotel";
  const editable = pages.filter((page) => page.kind === "experience" && page.is_primary);

  const openContract = async () => {
    if (!session.terms.last_acceptance_id) return;
    // L'onglet s'ouvre tout de suite (sinon le navigateur le bloque), l'adresse arrive ensuite.
    const tab = window.open("", "_blank");
    try {
      const url = await partnerContractUrl(session.terms.last_acceptance_id);
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch {
      tab?.close();
      toast.error(base.errorGeneric);
    }
  };

  return (
    <div className="space-y-7">
      <section className="relative -mx-4 -mt-4 overflow-hidden">
        <img src={heroDesert} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" aria-hidden />
        <div className="relative px-4 pb-6 pt-20 text-white">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-white/90">{session.provider.name}</p>
          <h1 className="text-[30px] font-bold leading-[1.15] text-white">
            {t.hello(firstName)}
            <br />
            {t.heroLine}
          </h1>
        </div>
      </section>

      {turn && (
        <Link to={turn.to} className="!mt-3 flex items-center justify-between gap-3 rounded-[14px] bg-brand px-4 py-3.5 text-white hover:bg-brand-hover">
          <span>
            <span className="block text-[12px] font-medium uppercase tracking-[0.08em] text-white/85 rtl:tracking-normal">{t.yourTurn}</span>
            <span className="block text-[16px] font-bold">{turn.label}</span>
          </span>
          <ChevronRight className="h-6 w-6 shrink-0 rtl:-scale-x-100" aria-hidden />
        </Link>
      )}

      {signed && noPassword && (
        <Link to="/partner/password" className="!mt-3 flex items-center justify-between gap-3 rounded-[14px] border border-neutral-900 bg-white px-4 py-3 text-neutral-900 hover:bg-neutral-50">
          <span>
            <span className="block text-[15px] font-bold">{ACCESS_TEXTS[lang].turn}</span>
            <span className="block text-[13px] text-neutral-500">{ACCESS_TEXTS[lang].createText}</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 rtl:-scale-x-100" aria-hidden />
        </Link>
      )}

      <section>
        <Label>{isHotel ? t.hotel : t.experiences}</Label>
        {pages.length === 0 ? (
          <Empty>{t.noPage}</Empty>
        ) : (
          <ul className="space-y-3">
            {pages.map((page) => (
              <li key={page.id}>{isLive(page) ? <LivePage page={page} /> : <DraftPage page={page} />}</li>
            ))}
          </ul>
        )}
      </section>

      {isHotel ? null : editable.length > 0 && <HomeCalendar pages={editable} bookings={bookings.data ?? []} />}

      {signed && <Bookings bookings={bookings.data ?? []} />}

      <section>
        <Label aside={missing.length > 0 && <span className="font-bold text-brand">{t.missing(missing.length)}</span>}>{t.infoTitle}</Label>
        <Link to="/partner/info" className="block rounded-[14px] border border-[#E8E0D4] bg-white px-4 hover:border-neutral-400">
          {missing.length === 0 ? (
            <p className="py-3.5 text-[14px] text-neutral-600">{t.infoDone}</p>
          ) : (
            <ul className="divide-y divide-[#F0EBE2]">
              {missing.map((key) => (
                <li key={key} className="flex items-center gap-3 py-3.5 text-[15px] text-neutral-900">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-brand" aria-hidden /> {t.info[key]}
                </li>
              ))}
            </ul>
          )}
        </Link>
      </section>

      <section className="space-y-3 pt-2">
        <a href={teamWhatsappUrl(WHATSAPP_NUMBER, session.provider.name)} target="_blank" rel="noopener noreferrer" className={BLACK_BUTTON}>
          {t.whatsapp}
        </a>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[13px] text-neutral-600">
          {session.terms.last_contract_pdf ? (
            <button type="button" onClick={openContract} className="underline underline-offset-4">
              {t.contractPdf}
            </button>
          ) : (
            <span />
          )}
          {session.terms.commission_label && <span>{t.commission(session.terms.commission_label)}</span>}
        </div>
        {!noPassword && (
          <Link to="/partner/password" className="me-5 text-[13px] text-neutral-500 underline underline-offset-4">
            {ACCESS_TEXTS[lang].changeTitle}
          </Link>
        )}
        <button type="button" onClick={() => signOut()} className="text-[13px] text-neutral-500 underline underline-offset-4">
          {t.logout}
        </button>
      </section>
    </div>
  );
}

function DraftPage({ page }: { page: SpacePage }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const step = pageStep(page);
  const meta = [t.draft, displayText(page, "duration", lang), displayText(page, "city", lang)].filter(Boolean);
  const steps = [t.stepYou, t.stepTeam, t.stepLive];
  return (
    <Panel className="p-0">
      <div className="flex gap-3.5 p-3.5">
        <img src={resizedImageUrl(page.image, 300) ?? heroDesert} alt="" className="h-[84px] w-[84px] shrink-0 rounded-[10px] object-cover" />
        <div className="min-w-0">
          <p className="text-[16px] font-bold leading-snug text-neutral-900">{displayText(page, "title", lang) || page.slug}</p>
          <p className="mt-0.5 text-[13px] text-neutral-500">
            {meta.map((part, i) => (
              <span key={part}>
                {i > 0 && " · "}
                <bdi>{part}</bdi>
              </span>
            ))}
          </p>
        </div>
      </div>
      <div className="space-y-4 border-t border-[#F0EBE2] p-3.5">
        <ol className="grid grid-cols-3 gap-2 text-center">
          {steps.map((label, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={label} className="flex flex-col items-center gap-1.5">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border-2 text-[12px]",
                    done ? "border-neutral-900 bg-neutral-900 text-white" : current ? "border-brand" : "border-[#D6D0C4]",
                  )}
                  aria-hidden
                >
                  {done && "✓"}
                </span>
                <span className={cn("text-[12px] leading-tight", current ? "font-bold text-neutral-900" : "text-neutral-500")}>{label}</span>
              </li>
            );
          })}
        </ol>
        <Link to={`/partner/page/${page.kind}/${page.id}`} className={step === 0 && page.is_primary ? BLACK_BUTTON : LINE_BUTTON}>
          {step === 0 && page.is_primary ? t.seeValidate : t.seePage}
        </Link>
      </div>
    </Panel>
  );
}

function LivePage({ page }: { page: SpacePage }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  return (
    <Panel className="flex items-center gap-3.5 p-3">
      <img src={resizedImageUrl(page.image, 200) ?? heroDesert} alt="" className="h-14 w-14 shrink-0 rounded-[10px] object-cover" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold leading-snug text-neutral-900">{displayText(page, "title", lang) || page.slug}</p>
        <p className="flex items-center gap-1.5 text-[13px] text-neutral-600">
          <span className="h-2 w-2 shrink-0 rounded-full bg-neutral-900" aria-hidden /> {t.liveOn}
        </p>
      </div>
      <Link to={`/partner/page/${page.kind}/${page.id}`} className="shrink-0 text-[14px] font-medium text-neutral-900 underline underline-offset-4">
        {t.view}
      </Link>
    </Panel>
  );
}

function HomeCalendar({ pages, bookings }: { pages: SpacePage[]; bookings: PartnerBooking[] }) {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const [id, setId] = useState(pages[0].id);
  const detail = useQuery({ queryKey: partnerKeys.experience(id), queryFn: () => fetchPartnerExperience(id) });
  return (
    <section>
      <Label aside={t.next14}>{t.calendar}</Label>
      {pages.length > 1 && (
        <label className="relative mb-2 inline-flex max-w-full items-center">
          <select
            aria-label={t.onePer}
            value={id}
            onChange={(e) => setId(e.target.value)}
            className="max-w-full cursor-pointer appearance-none truncate bg-transparent pe-5 text-[14px] font-bold text-neutral-900 focus:outline-none"
          >
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {displayText(page, "title", lang) || page.slug}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute end-0 h-4 w-4" aria-hidden />
        </label>
      )}
      <Panel>
        {!detail.data ? (
          <PageLoader label={base.loading} />
        ) : (
          // La clé remet le calendrier à zéro quand on change d'expérience.
          <FortnightGrid key={id} experience={detail.data} bookings={bookings} />
        )}
        <Link to={`/partner/calendar?exp=${id}`} className={cn(LINE_BUTTON, "mt-3")}>
          {t.manageDates}
        </Link>
      </Panel>
    </section>
  );
}

function FortnightGrid({ experience, bookings }: { experience: PartnerExperienceDetail; bookings: PartnerBooking[] }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const calendar = useCalendar(experience, bookings);
  const days = nextDays(calendar.today, 14);
  return (
    <>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((date) => (
          <DayCell
            key={date}
            date={date}
            state={calendar.stateOf(date)}
            top={new Date(`${date}T12:00:00`).toLocaleDateString(LOCALES[lang], { weekday: "short" }).replace(".", "")}
            onTap={() => calendar.tap(date)}
            className="min-h-[52px]"
          />
        ))}
      </div>
      <DayLegend hint={t.tapSwitch} booked={days.some((d) => calendar.stateOf(d) === "booked")} />
      {calendar.state === "error" && (
        <button type="button" onClick={calendar.retry} className="mt-2 text-[12px] font-semibold text-brand underline underline-offset-4">
          {t.saveFailed}
        </button>
      )}
    </>
  );
}

function Bookings({ bookings }: { bookings: PartnerBooking[] }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const today = toIsoDate(new Date());
  const upcoming = splitBookings(bookings, today).upcoming.slice(0, 3);
  const [total] = revenueTotals(bookings);
  const payout = nextPayout(bookings, today);
  // Ce qui n'avait pas encore été vu sur cet appareil ; rien n'est « nouveau » à la toute première visite.
  const [seen] = useState(readSeen);
  const ids = useMemo(() => bookings.map((b) => b.id), [bookings]);
  useEffect(() => {
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
    } catch {
      // Stockage indisponible : pas de pastille « Nouveau ».
    }
  }, [ids]);

  return (
    <section>
      <Label>{t.bookings}</Label>
      <p className="-mt-1 mb-3 text-[13px] leading-snug text-neutral-500">{t.bookingsHint}</p>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <Panel>
          <p className="text-[26px] font-bold leading-none text-neutral-900">{bookings.length}</p>
          <p className="mt-1.5 text-[13px] leading-tight text-neutral-500">{t.bookingsCount}</p>
        </Panel>
        <Panel>
          <p className="text-[26px] font-bold leading-none text-neutral-900" dir="ltr">
            {money(total?.total ?? 0, total?.currency ?? "ILS")}
          </p>
          <p className="mt-1.5 text-[13px] leading-tight text-neutral-500">{t.earned}</p>
        </Panel>
      </div>
      <Panel>
        {upcoming.length === 0 ? (
          <p className="text-[14px] leading-relaxed text-neutral-600">{t.noBooking}</p>
        ) : (
          <ul className="divide-y divide-[#F0EBE2]">
            {upcoming.map((b) => (
              <li key={b.id} className="space-y-0.5 py-3 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14px] text-neutral-900">
                    <strong>{shortDate(b.booking_date, lang)}</strong>
                    {b.time_slot && (
                      <>
                        {" · "}
                        <bdi dir="ltr">{formatTimeSlot(b.time_slot, lang)}</bdi>
                      </>
                    )}
                  </p>
                  {seen && !seen.includes(b.id) && (
                    <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase text-white">{t.isNew}</span>
                  )}
                </div>
                <p className="text-[14px] text-neutral-700">
                  <bdi>{customerLabel(b)}</bdi> · <bdi>{t.guests(b.party_size)}</bdi> · <bdi>{displayText(b as unknown as Record<string, unknown>, "experience_title", lang)}</bdi>
                </p>
                {b.special_requests && (
                  <p className="text-[13px] text-neutral-500">
                    {t.note} {b.special_requests}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        {payout && (
          <div className="flex items-baseline justify-between gap-3 border-t border-[#F0EBE2] pt-3 text-[14px] text-neutral-700">
            <span>{t.nextPayment}</span>
            <span>
              <strong className="text-neutral-900">
                <bdi dir="ltr">{money(payout.amount, payout.currency)}</bdi>
              </strong>{" "}
              · {shortDate(payout.date, lang, false)}
            </span>
          </div>
        )}
        {bookings.length > 0 && (
          <Link to="/partner/bookings" className="mt-3 inline-block text-[13px] font-medium text-neutral-600 underline underline-offset-4">
            {t.seeAll}
          </Link>
        )}
      </Panel>
    </section>
  );
}

// « Ma page » : la lire comme un client, proposer une modification, la valider d'un clic.

import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import DOMPurify from "dompurify";
import { toast } from "sonner";
import heroDesert from "@/assets/hero-road-desert.jpg";
import { IncludedPhotos, type IncludedItem } from "@/components/partner/golive/IncludedPhotos";
import { PhotosRequest } from "@/components/partner/golive/PhotosRequest";
import { Label, LINE_BUTTON, Panel, RED_BUTTON, ScreenBar } from "@/components/partner/space/parts";
import { Empty, Notice, PageLoader, PrimaryButton, QuietButton, TextAreaField } from "@/components/partner/ui";
import { resizedImageUrl } from "@/lib/imageUrl";
import { accountAccess, goliveKeys } from "@/lib/partner/access";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { SPACE_TEXTS } from "@/lib/partner/i18n-space";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import { displayText, formatMoney } from "@/lib/partner/logic";
import { listingKindParam } from "@/lib/partner/golive";
import { isLive, pageStep, type SpacePage } from "@/lib/partner/space";
import { usePartnerSpace, useRefreshSpace, validatePage } from "@/lib/partner/spaceApi";
import type { ListingKind } from "@/lib/partner/types";
import { cn } from "@/lib/utils";

export default function PagePage() {
  const { kind = "experience", id = "" } = useParams();
  const listingKind = listingKindParam(kind);
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const space = usePartnerSpace();
  const page = space.data?.pages.find((p) => p.id === id);
  // Une page partagée (prestataire secondaire) n'est pas à lui : pas d'aperçu ni de validation.
  const listing = useQuery({
    queryKey: goliveKeys.listing(accountAccess.scope, listingKind, id),
    queryFn: () => accountAccess.listing(listingKind, id),
    enabled: !!page?.is_primary,
    retry: false,
  });

  if (space.isLoading || listing.isLoading) return <PageLoader label={base.loading} />;
  if (!page || !listing.data) {
    return (
      <>
        <ScreenBar title={t.myPage} />
        <Empty>{page && !page.is_primary ? base.expSharedNotice : base.errorGeneric}</Empty>
      </>
    );
  }

  const c = listing.data.content;
  const hero = typeof c.hero_image === "string" && c.hero_image ? [c.hero_image] : [];
  const own = [...hero, ...((c.photos as string[] | null) ?? [])].filter((p, i, all) => p && all.indexOf(p) === i);
  // Une page « expérience avec hôtel » est complétée par les photos de l'hôtel, comme sur le site.
  const photos = listingKind === "stay" ? ((listing.data.fields.find((f) => f.key === "photos")?.value as string[] | null) ?? own) : own;
  const title = displayText(c, listingKind === "hotel" ? "name" : "title", lang) || page.slug;
  const story = displayText(c, listingKind === "hotel" ? "story" : "long_copy", lang);
  const subtitle = displayText(c, "subtitle", lang);
  const place = [displayText(c, "city", lang), displayText(c, "region", lang)].filter((v, i, all) => v && all.indexOf(v) === i).join(" · ");
  const includes = (c.includes as IncludedItem[] | null) ?? [];
  const price = (c.public_price as { adult?: number | null } | null)?.adult;
  const rows =
    listingKind !== "experience"
      ? []
      : [
          [t.duration, displayText(c, "duration", lang)],
          [t.group, GOLIVE_TEXTS[lang].people(Number(c.min_party ?? 1), Number(c.max_party ?? 1))],
          [t.yourPrice, price ? `${formatMoney(price, String(c.currency ?? "ILS"))} ${t.perPerson}` : ""],
          [t.cancellation, c.free_cancellation_hours ? GOLIVE_TEXTS[lang].hoursBefore(Number(c.free_cancellation_hours)) : ""],
        ].filter(([, value]) => value);

  return (
    <div className="space-y-6 pb-4">
      <div>
        <ScreenBar title={t.myPage} />
        <p className="-mx-4 -mt-5 bg-neutral-900 px-4 py-2.5 text-center text-[13px] font-semibold text-white">{isLive(page) ? t.livePreview : t.preview}</p>
      </div>
      {!isLive(page) && <Steps page={page} />}

      <PhotoStrip photos={photos} />

      <section className="space-y-2">
        {place && <p className="text-[13px] uppercase tracking-[0.12em] text-brand rtl:tracking-normal">{place}</p>}
        <h1 className="text-[28px] font-bold leading-[1.15] text-neutral-900">{title}</h1>
        {subtitle && <p className="text-[16px] leading-relaxed text-neutral-700">{subtitle}</p>}
        {story && (
          <div
            className="prose prose-sm max-w-none break-words text-[15px] leading-relaxed text-neutral-800"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(story) }}
          />
        )}
      </section>

      {rows.length > 0 && (
        <Panel className="py-1">
          <dl className="divide-y divide-[#F0EBE2]">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-3 text-[15px]">
                <dt className="text-neutral-500">{label}</dt>
                <dd className="text-end text-neutral-900">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}

      {includes.length > 0 && (
        <section>
          <Label>{t.included}</Label>
          <IncludedPhotos items={includes} />
        </section>
      )}

      <PhotosRequest kind={listingKind} targetId={id} />
      <SuggestEdit kind={listingKind} id={id} pending={listing.data.pending_notes.length > 0} />
      {pageStep(page) === 0 && <Validate kind={listingKind} id={id} />}
    </div>
  );
}

function Steps({ page }: { page: SpacePage }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const step = pageStep(page);
  const steps = [
    { title: t.stepYou, text: step > 0 ? t.step1Done : t.step1Text },
    { title: t.stepTeam, text: step > 1 ? t.step1Done : t.step2Text },
    { title: t.step3, text: t.step3Text },
  ];
  return (
    <Panel>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold",
                i < step ? "border-neutral-900 bg-neutral-900 text-white" : i === step ? "border-brand text-brand" : "border-[#D6D0C4] text-neutral-500",
              )}
            >
              {i < step ? "✓" : i + 1}
            </span>
            <span>
              <span className="block text-[15px] font-bold leading-tight text-neutral-900">{s.title}</span>
              <span className="block text-[13px] leading-snug text-neutral-500">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function PhotoStrip({ photos }: { photos: string[] }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const [index, setIndex] = useState(0);
  const main = photos[index] ?? null;
  return (
    <div className="space-y-2">
      <div className="relative aspect-[3/2] overflow-hidden rounded-[14px] bg-[#E8E0D4]">
        <img src={resizedImageUrl(main, 1200) ?? heroDesert} alt="" className="h-full w-full object-cover" />
        {photos.length > 0 && (
          <span className="absolute bottom-3 start-3 rounded-[6px] bg-white/85 px-2 py-1 text-[12px] text-neutral-900">{t.photosCount(photos.length)}</span>
        )}
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((url, i) => (
            <button
              key={url}
              type="button"
              aria-label={`${i + 1} / ${photos.length}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className={cn("h-14 w-20 shrink-0 overflow-hidden rounded-[8px] border-2", i === index ? "border-neutral-900" : "border-transparent")}
            >
              <img src={resizedImageUrl(url, 200) ?? url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SuggestEdit({ kind, id, pending }: { kind: ListingKind; id: string; pending: boolean }) {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const refresh = useRefreshSpace();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      await accountAccess.submitNote(kind, id, "story", text);
      toast.success(t.suggestSent);
      setText("");
      setOpen(false);
      refresh();
    } catch {
      toast.error(base.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      {open ? (
        <Panel className="space-y-3">
          <TextAreaField label={t.suggestLabel} rows={4} autoFocus value={text} onChange={setText} />
          <div className="flex gap-2">
            <PrimaryButton busy={busy} disabled={text.trim().length < 2} onClick={send}>
              {base.send}
            </PrimaryButton>
            <QuietButton onClick={() => setOpen(false)}>{base.cancel}</QuietButton>
          </div>
        </Panel>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={cn(LINE_BUTTON, "border-dashed border-neutral-400 font-medium")}>
          {t.suggest}
        </button>
      )}
      {pending && <Notice>{t.suggestPending}</Notice>}
    </div>
  );
}

function Validate({ kind, id }: { kind: ListingKind; id: string }) {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const session = usePartnerSession();
  const refresh = useRefreshSpace();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const statement = kind !== "experience" ? t.engagementHotel : t.engagement;

  if (session.terms.must_accept) return <Notice>{t.signFirst}</Notice>;

  const validate = async () => {
    setBusy(true);
    try {
      await validatePage(kind, id, statement);
      toast.success(t.validated);
      refresh();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error(base.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sticky bottom-0 -mx-4 space-y-3 border-t border-[#E8E0D4] bg-cream px-4 pb-4 pt-4">
      <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug text-neutral-900">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-neutral-900" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        {statement}
      </label>
      <button type="button" disabled={!agreed || busy} onClick={validate} className={RED_BUTTON}>
        {t.validate}
      </button>
    </section>
  );
}

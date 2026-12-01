// Aperçu de l'annonce (expérience ou hôtel), section par section, avec le bandeau
// « Aperçu, vous seul voyez cette page ». Même écran avec le lien ou avec un compte.

import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { CancellationCard } from "@/components/partner/golive/CancellationCard";
import { IncludedPhotos, type IncludedItem } from "@/components/partner/golive/IncludedPhotos";
import { ExperiencePreview } from "@/components/partner/golive/ExperiencePreview";
import { StayPreview } from "@/components/partner/golive/StayPreview";
import { SectionReview } from "@/components/partner/golive/SectionReview";
import HotelPageSections from "@/components/hotel/HotelPageSections";
import { Empty, PageLoader } from "@/components/partner/ui";
import { goliveKeys, usePartnerAccess } from "@/lib/partner/access";
import { usePartner } from "@/lib/partner/context";
import { resizedImageUrl } from "@/lib/imageUrl";
import { fieldsOf, LISTING_SECTIONS, listingKindParam } from "@/lib/partner/golive";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import type { PartnerListing } from "@/lib/partner/types";

export default function PartnerListingPage() {
  const { kind = "experience", id = "" } = useParams();
  const listingKind = listingKindParam(kind);
  const { t: base, lang } = usePartner();
  const t = GOLIVE_TEXTS[lang];
  const access = usePartnerAccess();
  const { data, isLoading, error } = useQuery({
    queryKey: goliveKeys.listing(access.scope, listingKind, id),
    queryFn: () => access.listing(listingKind, id),
    retry: false,
  });

  const back = (
    <Link to={access.base} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-600">
      <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden /> {access.mode === "link" ? WELCOME_TEXTS[lang].back : base.tabHome}
    </Link>
  );

  if (isLoading) return <PageLoader label={base.loading} />;
  if (error || !data) {
    return (
      <>
        {back}
        <Empty>{base.errorGeneric}</Empty>
      </>
    );
  }

  const slot = (section: string) =>
    LISTING_SECTIONS[listingKind].includes(section) ? (
      <SectionReview
        key={`${section}-${lang}`}
        kind={listingKind}
        targetId={id}
        section={section}
        // L'annulation a sa propre carte, en un clic.
        fields={fieldsOf(data.fields, section).filter((f) => f.key !== "free_cancellation_hours")}
        media={mediaOf(section, data)}
        notePending={data.pending_notes.some((n) => n.section === section)}
      />
    ) : null;
  const cancellation = data.fields.find((f) => f.key === "free_cancellation_hours");

  return (
    <>
      {back}
      <div className="rounded-full bg-neutral-900 px-4 py-2 text-center text-[12px] font-semibold text-white">
        {t.previewBanner}
      </div>
      {access.mode === "account" && <ListingSummary listing={data} />}
      {listingKind === "experience" ? (
        <ExperiencePreview
          content={data.content}
          slot={slot}
          cancellation={cancellation && <CancellationCard key={`${cancellation.source}-${cancellation.value}`} experienceId={id} field={cancellation} />}
        />
      ) : listingKind === "stay" ? (
        <StayPreview content={data.content} photos={(data.fields.find((f) => f.key === "photos")?.value as string[] | null) ?? []} slot={slot} />
      ) : (
        // La page hôtel publique est large : l'aperçu la montre telle quelle, dans un cadre.
        <div className="space-y-4">
          <div className="overflow-hidden rounded-[12px] border border-neutral-200 bg-white text-neutral-900">
            <HotelPageSections hotel={data.content} lang={lang} slot={(section) => <div className="not-prose">{slot(section)}</div>} />
          </div>
        </div>
      )}
      {access.mode === "link" && (
        <Link
          to={`${access.base}/contract`}
          className="flex min-h-[48px] items-center justify-center rounded-full bg-neutral-900 px-7 text-[14px] font-semibold text-white hover:bg-neutral-700"
        >
          {WELCOME_TEXTS[lang].nextContract}
        </Link>
      )}
    </>
  );
}

/** Les images dont parle une partie, montrées dedans : on comprend tout de suite de quoi il s'agit. */
function mediaOf(section: string, listing: PartnerListing) {
  if (section === "inclusions") {
    const items = (listing.content.includes as IncludedItem[] | null) ?? [];
    return items.length > 0 ? <IncludedPhotos items={items} /> : undefined;
  }
  if (section === "photos") {
    const urls = (listing.fields.find((f) => f.key === "photos")?.value as string[] | null) ?? [];
    return urls.length > 0 ? (
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {urls.map((url) => (
          <li key={url} className="aspect-[5/4] overflow-hidden rounded-[10px] bg-neutral-100">
            <img src={resizedImageUrl(url, 400) ?? url} alt="" loading="lazy" className="h-full w-full object-cover" />
          </li>
        ))}
      </ul>
    ) : undefined;
  }
  return undefined;
}

function ListingSummary({ listing }: { listing: PartnerListing }) {
  const { lang } = usePartner();
  const t = GOLIVE_TEXTS[lang];
  const total = listing.fields.length;
  const team = listing.fields.filter((f) => f.source === "staymakom" && f.state !== "to_fill").length;
  const forYou = listing.fields.filter((f) => f.state !== "confirmed").length;
  return <p className="text-center text-[12px] text-neutral-600">{t.counts(team, total, forYou)}</p>;
}

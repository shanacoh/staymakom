// Aperçu d'une page « expérience avec hôtel » pour l'hôtel, avec les blocs de la page publique
// (/experience/:slug) : photos, récit et programme, l'hôtel, la carte, les infos pratiques. Ni prix, ni
// réservation, ni suivi des visites. Tout vient de la base en une fois : marche aussi sur un brouillon.

import type { ReactNode } from "react";
import HeroSection from "@/components/experience-test/HeroSection";
import LocationMap from "@/components/experience-test/LocationMap";
import PracticalInfo from "@/components/experience-test/PracticalInfo";
import WhatsIncludedPhotos2 from "@/components/experience-test/WhatsIncludedPhotos2";
import YourStaySection from "@/components/experience-test/YourStaySection";
import { withIncludePhotos } from "@/hooks/useExperienceIncludes";
import { usePartner } from "@/lib/partner/context";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import { displayText } from "@/lib/partner/logic";

type Section = "story" | "photos" | "inclusions" | "practical";
type Row = Record<string, unknown>;

interface Props {
  content: Row;
  /** Les photos de la page, dans l'ordre (complétées par celles de l'hôtel s'il en manque). */
  photos: string[];
  slot: (section: Section) => ReactNode;
}

export function StayPreview({ content, photos, slot }: Props) {
  const { lang } = usePartner();
  const title = displayText(content, "title", lang);
  const includes = (content.includes as (Row & { id: string; icon_url: string | null })[] | null) ?? [];
  const hotel = content.hotel as (Row & { name: string | null }) | null;
  const hotelName = hotel ? displayText(hotel, "name", lang) : "";

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-[12px] border border-neutral-200 bg-white">
        <HeroSection
          photos={withIncludePhotos(photos, includes)}
          title={title}
          subtitle={displayText(content, "subtitle", lang) || undefined}
          hotelName={hotelName || undefined}
          hotelImage={(hotel?.hero_image as string | null) ?? undefined}
          city={displayText(content, "city", lang) || undefined}
          region={displayText(content, "region", lang) || undefined}
          lang={lang}
          experienceMode="stay"
        />
        <div className="border-t border-neutral-200 px-4 py-3 text-[13px] font-semibold text-neutral-700">{GOLIVE_TEXTS[lang].priceByTeam}</div>
      </div>
      {slot("story")}
      {slot("photos")}

      <div className="rounded-[12px] border border-neutral-200 bg-white px-4">
        <WhatsIncludedPhotos2 experienceId={String(content.id)} lang={lang} longCopy={displayText(content, "long_copy", lang) || undefined} items={[]} />
      </div>
      {/* Ce qui est inclus : ses photos sont dans la partie à relire elle-même. */}
      {slot("inclusions")}

      {/* Le bouton « voir l'hôtel » ferait quitter l'aperçu. */}
      {hotel?.name && (
        <div className="rounded-[12px] border border-neutral-200 bg-white px-4 [&_a]:hidden">
          <YourStaySection hotel={hotel as unknown as Parameters<typeof YourStaySection>[0]["hotel"]} lang={lang} />
        </div>
      )}
      {typeof content.latitude === "number" && typeof content.longitude === "number" && (
        <div className="overflow-hidden rounded-[12px] border border-neutral-200 bg-white p-4">
          <LocationMap latitude={content.latitude} longitude={content.longitude} hotelName={hotelName} lang={lang} />
        </div>
      )}
      <div className="rounded-[12px] border border-neutral-200 bg-white px-4">
        <PracticalInfo
          experience={content as unknown as Parameters<typeof PracticalInfo>[0]["experience"]}
          lang={lang}
          items={(content.practical as Row[] | null) ?? []}
        />
      </div>
      {slot("practical")}
    </div>
  );
}

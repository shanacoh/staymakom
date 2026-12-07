// Bloc « Autour de l'hôtel » d'une page séjour : 2 à 3 expériences seules choisies dans le
// back-office (sinon celles de la même région). Rien à afficher : le bloc disparaît.

import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { useHotelNearbyExperiences, type NearbyExperience } from "@/hooks/useStayCredit";
import { getLocalizedField, type Language } from "@/hooks/useLanguage";
import { tPage } from "@/lib/translations";

interface AroundTheHotelProps {
  hotelId: string | null | undefined;
  lang: Language;
}

export function AroundTheHotel({ hotelId, lang }: AroundTheHotelProps) {
  const { data: experiences } = useHotelNearbyExperiences(hotelId);
  if (!experiences || experiences.length === 0) return null;

  return (
    <section className="py-6 space-y-4">
      <div>
        <h2 className="font-sans text-sm sm:text-base font-bold uppercase tracking-[0.03em] text-foreground mb-1">
          {tPage("sejourAroundTheHotel")}
        </h2>
        <p className="text-muted-foreground text-sm">{tPage("sejourAroundTheHotelIntro")}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {experiences.map((exp) => (
          <NearbyCard key={exp.id} experience={exp} lang={lang} />
        ))}
      </div>
    </section>
  );
}

function NearbyCard({ experience, lang }: { experience: NearbyExperience; lang: Language }) {
  const title = (getLocalizedField(experience, "title", lang) as string) || experience.title;
  const city = (getLocalizedField(experience, "city", lang) as string) || experience.city;
  return (
    <Link
      to={`/standalone-experience/${experience.slug}`}
      className="group block rounded-xl overflow-hidden border border-border bg-background hover:shadow-md transition-shadow"
    >
      <div className="aspect-[5/4] bg-muted overflow-hidden">
        {experience.image && (
          <img
            src={experience.image}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        )}
      </div>
      <div className="p-3 space-y-1">
        <p className="text-sm font-semibold leading-snug line-clamp-2">{title}</p>
        {city && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {city}
          </p>
        )}
      </div>
    </Link>
  );
}

export default AroundTheHotel;

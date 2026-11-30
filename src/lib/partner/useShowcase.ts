// La vitrine montrée à un futur partenaire : quelques pages réellement en ligne (lecture publique,
// publiées seulement). Une page retirée du site disparaît d'ici toute seule.

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ListingKind } from "./types";

export interface ShowcaseItem {
  kind: ListingKind;
  slug: string;
  image: string | null;
  title: string;
  title_fr: string | null;
  title_he: string | null;
}

// Choix éditorial : variées (vin, cuisine, désert, mer, cheval, nuit), du nord au sud.
const EXPERIENCES = [
  "wine-chocolate-pairing-zichron-yaakov",
  "camel-trek-spice-route-mamshit",
  "cooking-class-citrus-salt-tel-aviv",
  "sunset-sail-dinner-herzliya",
  "horseback-riding-carmel-mountains",
  "archaeological-sifting-emek-tzurim-jerusalem",
];
const HOTELS = [
  "the-setai-tel-aviv-a-member-of-the-leading-hotels-of-the-world",
  "the-inbal-jerusalem",
  "beresheet-by-isrotel-exclusive",
  "mizpe-hayamim-by-isrotel-exclusive",
  "pereh-hotel",
  "kedma-by-isrotel-design",
];

export function useShowcase() {
  return useQuery({
    queryKey: ["partner", "showcase"],
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<{ experiences: ShowcaseItem[]; hotels: ShowcaseItem[] }> => {
      const [experiences, hotels] = await Promise.all([
        supabase.from("standalone_experiences").select("slug, hero_image, title, title_fr, title_he").eq("status", "published").in("slug", EXPERIENCES),
        supabase.from("hotels2").select("slug, hero_image, name, name_fr, name_he").eq("status", "published").in("slug", HOTELS),
      ]);
      if (experiences.error) throw experiences.error;
      if (hotels.error) throw hotels.error;
      const order = (list: string[]) => (a: ShowcaseItem, b: ShowcaseItem) => list.indexOf(a.slug) - list.indexOf(b.slug);
      return {
        experiences: (experiences.data ?? [])
          .map((e) => ({ kind: "experience" as const, slug: e.slug, image: e.hero_image, title: e.title ?? "", title_fr: e.title_fr, title_he: e.title_he }))
          .sort(order(EXPERIENCES)),
        hotels: (hotels.data ?? [])
          .map((h) => ({ kind: "hotel" as const, slug: h.slug, image: h.hero_image, title: h.name, title_fr: h.name_fr, title_he: h.name_he }))
          .sort(order(HOTELS)),
      };
    },
  });
}

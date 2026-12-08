import type { UiKey } from "@/lib/translations";

/* ─── Moods de l'accueil : ordre, libellés de secours, icônes et sous-titre ─────────────────── */
export const HOME_MOODS = [
  { id: "romantic-escape", en: "Romantic Escape",  fr: "Escapade Romantique",  he: "בריחה רומנטית",    slugHints: ["romantic"],                   icon: "heart",   img: "/icons/icon-romantic.png", tagline: "homeMoodTaglineRomantic" },
  { id: "family-fun",      en: "Family Fun",        fr: "En Famille",          he: "כיף משפחתי",       slugHints: ["family"],                     icon: "users",   img: "/icons/icon-family.png",   tagline: "homeMoodTaglineFamily" },
  { id: "foody-discovery", en: "Foody Discovery",   fr: "Évasion Gourmande",    he: "גילוי קולינרי",    slugHints: ["taste", "food", "culinar"],   icon: "wine",    img: "/icons/icon-foody.png",    tagline: "homeMoodTaglineFoody" },
  { id: "land-of-stories", en: "Land of Stories",  fr: "Terre d'Histoire",     he: "ארץ הסיפורים",     slugHints: ["land", "stories"],            icon: "compass", img: "/icons/icon-stories.png",  tagline: "homeMoodTaglineStories" },
  { id: "nature-outdoor",  en: "Nature & Outdoor",  fr: "Nature & Aventure",    he: "טבע ושטח",         slugHints: ["nature", "beyond", "outdoor"],icon: "leaf",    img: "/icons/icon-nature.png",   tagline: "homeMoodTaglineNature" },
  // Bateaux : saisonnier. La puce n'apparaît que si la catégorie est publiée en base ;
  // elle filtre la grille sur place comme les autres (demande uniquement, jamais de paiement).
  { id: "boats-tour",      en: "On the Water",       fr: "Prendre le Large",     he: "יוצאים לים",        slugHints: ["bateaux"],                    icon: "sailboat", img: "/icons/icon-boats.png",   tagline: "homeMoodTaglineWater" },
] as const satisfies readonly { tagline: UiKey; [key: string]: unknown }[];

export type HomeMoodConfig = (typeof HOME_MOODS)[number];

/** Un mood de l'accueil relié à sa catégorie publiée en base. */
export interface HomeMood {
  config: HomeMoodConfig;
  /** La catégorie en base (nom traduit, icône...). */
  category: any;
  /** Slug de la catégorie en base : c'est lui qui filtre la grille. */
  slug: string;
  /** Nom affiché dans la langue de la page. */
  name: string;
}

/** Relie chaque mood à sa catégorie publiée ; un mood sans catégorie publiée (Bateaux hors saison) disparaît. */
export function resolveHomeMoods(categories: any[] | undefined, lang: string): HomeMood[] {
  if (!categories) return [];
  return HOME_MOODS.flatMap((config) => {
    const category = categories.find((cat) => config.slugHints.some((hint) => cat.slug.includes(hint)));
    if (!category) return [];
    const name =
      lang === "he" ? (category.name_he || config.he) : lang === "fr" ? (category.name_fr || config.fr) : (category.name || config.en);
    return [{ config, category, slug: category.slug as string, name }];
  });
}

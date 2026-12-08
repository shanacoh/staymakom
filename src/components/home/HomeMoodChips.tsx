import { useEffect, useRef } from "react";
import {
  Heart, Users, Sparkles, Leaf, Wine, Zap, Laptop, Brain,
  Mountain, Utensils, Coffee, Sun, Moon, Star, Compass, Globe,
  Briefcase, Flame, Droplet, Wind, TreePine, Flower2, Sailboat,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocalizedNavigation } from "@/hooks/useLocalizedNavigation";
import type { HomeMood } from "./homeMoods";

const iconMap: Record<string, LucideIcon> = {
  heart: Heart, users: Users, sparkles: Sparkles, leaf: Leaf, wine: Wine,
  zap: Zap, laptop: Laptop, brain: Brain, mountain: Mountain,
  utensils: Utensils, coffee: Coffee, sun: Sun, moon: Moon, star: Star,
  compass: Compass, globe: Globe, briefcase: Briefcase, flame: Flame,
  droplet: Droplet, wind: Wind, "tree-pine": TreePine, flower: Flower2,
  sailboat: Sailboat,
};

/* Animation CSS par icône de catégorie */
const ICON_ANIM_CLASS: Record<string, string> = {
  "romantic-escape": "cat-icon-heart",
  "family-fun": "cat-icon-family",
  "foody-discovery": "cat-icon-wine",
  "land-of-stories": "cat-icon-compass",
  "nature-outdoor": "cat-icon-leaf",
};

/* Formes de surlignage « feutre » : 5 variantes irrégulières pour un effet naturel */
const HIGHLIGHT_SHAPES = [
  "rotate-[-3deg] rounded-[60%_40%_75%_25%/35%_65%_45%_55%]",
  "rotate-[2deg] rounded-[35%_65%_40%_60%/65%_40%_70%_30%]",
  "rotate-[-5deg] rounded-[70%_30%_50%_50%/40%_60%_35%_65%]",
  "rotate-[4deg] rounded-[45%_55%_65%_35%/55%_35%_60%_40%]",
  "rotate-[-2deg] rounded-[55%_45%_30%_70%/45%_65%_55%_35%]",
];

interface HomeMoodChipsProps {
  moods: HomeMood[];
  active: string | null;
  onSelect: (slug: string) => void;
  isRTL: boolean;
}

/**
 * Rangée des moods de l'accueil. Chaque puce est un vrai lien vers la page de la catégorie
 * (lu par Google) ; un clic simple choisit le mood sur place, sans changer de page.
 * Sur téléphone la rangée défile horizontalement et le mood actif se recentre.
 */
export default function HomeMoodChips({ moods, active, onSelect, isRTL }: HomeMoodChipsProps) {
  const { getLocalizedPath } = useLocalizedNavigation();
  const rowRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  // Recentre la puce active dans la rangée (seulement la rangée : la page ne bouge pas).
  useEffect(() => {
    const row = rowRef.current;
    const chip = active ? chipRefs.current[active] : null;
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  if (moods.length === 0) return null;

  return (
    <div
      ref={rowRef}
      className={cn(
        "relative flex flex-nowrap justify-start md:justify-center gap-1 sm:gap-3",
        "overflow-x-auto overflow-y-visible py-2 px-4 sm:px-6 scrollbar-hide mb-4 sm:mb-6",
        isRTL && "flex-row-reverse",
      )}
    >
      {moods.map(({ config, category, slug, name }, idx) => {
        const isSelected = active === slug;
        const isDimmed = !!active && !isSelected;
        const IconComponent: LucideIcon = (category.icon ? iconMap[category.icon] : null) ?? iconMap[config.icon] ?? Sparkles;
        const chipIcon = category.icon_image || config.img;
        const words = name.split(" ");
        const mid = Math.ceil(words.length / 2);
        const line1 = words.slice(0, mid).join(" ");
        const line2 = words.slice(mid).join(" ");

        return (
          <a
            key={config.id}
            ref={(el) => { chipRefs.current[slug] = el; }}
            href={getLocalizedPath(slug === "bateaux" ? "/boat" : `/category/${slug}`)}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              onSelect(slug);
            }}
            aria-current={isSelected ? "true" : undefined}
            className={cn(
              "cat-chip group relative flex flex-col items-center gap-2 flex-shrink-0 w-16 sm:w-[74px] py-2 px-1 rounded-2xl transition-all duration-300",
              isDimmed ? "opacity-35" : "hover:-translate-y-0.5",
            )}
          >
            {isSelected && (
              <span
                aria-hidden
                className={cn("absolute inset-x-0.5 top-0.5 bottom-0.5 bg-[#ad1414]/15", HIGHLIGHT_SHAPES[idx % HIGHLIGHT_SHAPES.length])}
              />
            )}
            {chipIcon ? (
              isSelected ? (
                <span
                  role="img"
                  aria-label={name}
                  className={cn("block w-8 h-8 sm:w-10 sm:h-10", ICON_ANIM_CLASS[config.id])}
                  style={{
                    backgroundColor: "#ad1414",
                    WebkitMaskImage: `url(${chipIcon})`,
                    maskImage: `url(${chipIcon})`,
                    WebkitMaskSize: "contain",
                    maskSize: "contain",
                    WebkitMaskRepeat: "no-repeat",
                    maskRepeat: "no-repeat",
                    WebkitMaskPosition: "center",
                    maskPosition: "center",
                  }}
                />
              ) : (
                <img src={chipIcon} alt={name} className={cn("w-8 h-8 sm:w-10 sm:h-10 object-contain", ICON_ANIM_CLASS[config.id])} />
              )
            ) : (
              <IconComponent
                className={cn("w-5 h-5 sm:w-6 sm:h-6", isSelected ? "text-[#ad1414]" : "text-stone-500", ICON_ANIM_CLASS[config.id])}
                strokeWidth={1.5}
              />
            )}
            <span
              className={cn(
                "text-[9px] sm:text-[10px] font-semibold uppercase tracking-wide text-center leading-[13px] transition-colors duration-200",
                isSelected ? "text-[#ad1414]" : "text-foreground group-hover:text-foreground/80",
              )}
            >
              {line1}{line2 && <><br />{line2}</>}
            </span>
          </a>
        );
      })}
    </div>
  );
}

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/useLanguage";
import { useLocalizedNavigation } from "@/hooks/useLocalizedNavigation";
import { t, type UiKey } from "@/lib/translations";
import V3Header from "@/components/V3Header";
import LaunchFooter from "@/components/LaunchFooter";
import { SEOHead } from "@/components/SEOHead";
import MarqueeBanner from "@/components/MarqueeBanner";
import TailoredRequestSection from "@/components/TailoredRequestSection";
import FAQSection from "@/components/FAQSection";
import HomeAboutSection from "@/components/HomeAboutSection";
import PressStrip from "@/components/PressStrip";
import Experience2CardWithPrice from "@/components/Experience2CardWithPrice";
import StandaloneExperienceCard from "@/components/StandaloneExperienceCard";
import ExperienceCardSkeleton from "@/components/ExperienceCardSkeleton";
import MobileBottomNav from "@/components/MobileBottomNav";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { trackGiftCardClicked, trackRegionFilterOpened, trackRegionFilterSelected, trackNearMeResult } from "@/lib/analytics";
import RegionFilter from "@/components/RegionFilter";
import HomeMoodChips from "@/components/home/HomeMoodChips";
import OfferTypeFilter from "@/components/home/OfferTypeFilter";
import { resolveHomeMoods } from "@/components/home/homeMoods";
import { useMoodCards } from "@/lib/moodDisplay/queries";
import { useNearMe } from "@/hooks/useNearMe";
import { useMoodAutoplay } from "@/hooks/useMoodAutoplay";
import { useScrolledPast } from "@/hooks/useScrolledPast";
import { useGridColumns } from "@/hooks/useGridColumns";
import { mixOffers, offerPlace, type HomeOffer, type OfferType } from "@/lib/homeGrid/offerMix";
import { countByRegion, filterByRegion, regionChoice as regionChoiceOf, type RegionChoice } from "@/lib/regionList/filter";
import { useRegionList } from "@/lib/regionList/queries";
import heroImage from "@/assets/hero-road-desert.jpg";
import handpickedHero from "@/assets/handpicked-hero.jpg";
import giftCardHero from "@/assets/gift-card-hero.jpg";
import BoatCard from "@/components/boats/BoatCard";
import BoatDetailModal from "@/components/boats/BoatDetailModal";
import { BOATS_CATEGORY_ID } from "@/lib/boatsCategory";
import tailoredRequestHeroV3 from "@/assets/tailored-request-hero-roadtrip.png";
import { SEO_STATIC_PAGES } from "@/config/seoStaticPages";

/** La grille montre 2 lignes complètes tant qu'on n'a pas cliqué sur « See all ». */
const GRID_ROWS = 2;

/* ─── Helper hotel principal ─────────────────────────────────────────────── */
function primaryHotel(exp: any) {
  return (
    exp.experience2_hotels
      ?.sort((a: any, b: any) => (a.position || 0) - (b.position || 0))?.[0]
      ?.hotel ?? null
  );
}

const placeOfOffer = (offer: HomeOffer) => offerPlace(offer, primaryHotel);

/* ─── Les offres d'une catégorie, par famille ─────────────────────────────── */
function standaloneInCategory(list: any[], slug: string | null, categories: any[] | undefined) {
  // Sans catégorie : jamais de bateaux, ils n'apparaissent qu'avec le mood « On the Water ».
  if (!slug) return list.filter((exp) => exp.category_id !== BOATS_CATEGORY_ID);
  const categoryId = categories?.find((c) => c.slug === slug)?.id;
  return list.filter((exp) =>
    exp.category?.slug === slug || (!!categoryId && Array.isArray(exp.category_ids) && exp.category_ids.includes(categoryId))
  );
}
function withHotelInCategory(list: any[], slug: string | null) {
  return slug ? list.filter((exp) => exp.categories?.slug === slug) : list;
}

/* ─── Composant ──────────────────────────────────────────────────────────── */
const IndexV3 = () => {
  const { lang, locale } = useLanguage();
  const ui = (key: UiKey) => t(locale, key);
  const { getLocalizedPath } = useLocalizedNavigation();
  const isRTL = lang === "he";
  const queryClient = useQueryClient();

  // ?region=<slug>&mode=stay : accueil ouvert sur une région et/ou sur les offres avec hôtel (ex. lien vers une fiche archivée).
  const [searchParams] = useSearchParams();
  const regionParam = searchParams.get("region");
  const [offerType, setOfferType] = useState<OfferType>(searchParams.get("mode") === "stay" ? "stay" : "all");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  // Les moods défilent tout seuls jusqu'à ce que la personne en choisisse un (ou touche un filtre).
  const [moodPicked, setMoodPicked] = useState(false);
  const [autoplayStopped, setAutoplayStopped] = useState(false);
  const [gridHovered, setGridHovered] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [selectedBoatId, setSelectedBoatId] = useState<string | null>(null);
  const [regionChoice, setRegionChoice] = useState<RegionChoice>(regionParam ? regionChoiceOf(regionParam) : null);
  const nearMe = useNearMe();
  const regionList = useRegionList();
  const gridColumns = useGridColumns();
  const offerFilterRef = useRef<HTMLDivElement>(null);
  const offerFilterStuck = useScrolledPast(offerFilterRef);

  /* ── Realtime ── */
  useEffect(() => {
    const channel = supabase
      .channel("v3-index-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "experiences2" }, () => {
        queryClient.invalidateQueries({ queryKey: ["v3-experiences2"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  /* ── Categories — toutes les catégories publiées (pas seulement show_on_launch)
        pour pouvoir trouver le slug DB de chaque mood et filtrer correctement ── */
  const { data: categories } = useQuery({
    queryKey: ["all-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("status", "published")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
  const moods = useMemo(() => resolveHomeMoods(categories as any[] | undefined, lang), [categories, lang]);

  /* ── Expériences avec hôtel (pas d'appel inutile en « Experience only ») ── */
  const { data: experiences2, isLoading: isLoadingExp } = useQuery({
    queryKey: ["v3-experiences2"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("experiences2")
        .select(`
          id, slug, title, title_he, title_fr,
          hero_image, photos, status, display_order,
          preferred_board_type,
          categories(slug),
          experience2_hotels(
            position, nights,
            hotel:hotels2(
              id, name, name_he, name_fr,
              city, city_he, city_fr,
              region, region_he, region_fr, region_id,
              latitude, longitude,
              hero_image, hyperguest_property_id,
              practical_info
            )
          ),
          experience2_highlight_tags(
            highlight_tags(id, slug, label_en, label_he, label_fr, display_order, is_common, icon)
          )
        `)
        .eq("status", "published")
        .eq("show_on_v3_only", false)
        .order("display_order", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data;
    },
    enabled: offerType !== "live",
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });

  /* ── Expériences seules (standalone) ── */
  const { data: standaloneExperiences, isLoading: isLoadingStandalone } = useQuery({
    queryKey: ["v3-standalone-experiences"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("standalone_experiences")
        .select("id, slug, title, title_he, title_fr, hero_image, photos, base_price, base_price_type, currency, original_price, min_party, max_party, has_child_price, base_price_child, has_time_slots, duration, duration_fr, duration_he, skipper_included, crew_included, display_order, category_id, category_ids, city, city_he, region, region_he, region_id, latitude, longitude, practical_info, show_on_v3_only, category:categories(slug), standalone_experience_highlight_tags(tag_id, position, highlight_tags(id, slug, label_en, label_he, label_fr))")
        .eq("status", "published")
        // Les bateaux sont marqués "show_on_v3_only" pour rester hors de la grille par défaut ;
        // on les charge quand même pour le mood « On the Water » (voir standaloneInCategory).
        .or(`show_on_v3_only.eq.false,category_id.eq.${BOATS_CATEGORY_ID}`)
        .order("display_order", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data as any[];
    },
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });

  /* ── Défilement automatique : seulement les moods qui ont des offres pour le filtre choisi ── */
  const isLoadingOffers = (offerType !== "stay" && isLoadingStandalone) || (offerType !== "live" && isLoadingExp);
  const rotatingMoods = useMemo(() => {
    const withOffers = moods.filter(({ slug }) =>
      (offerType !== "stay" && standaloneInCategory(standaloneExperiences ?? [], slug, categories as any[]).length > 0) ||
      (offerType !== "live" && withHotelInCategory((experiences2 as any[]) ?? [], slug).length > 0)
    );
    return (isLoadingOffers || withOffers.length === 0 ? moods : withOffers).map((m) => m.slug);
  }, [moods, offerType, standaloneExperiences, experiences2, categories, isLoadingOffers]);
  useMoodAutoplay(rotatingMoods, selectedCategory, setSelectedCategory, {
    running: !moodPicked && !autoplayStopped,
    paused: gridHovered,
  });

  const handleMoodSelect = useCallback((slug: string) => {
    setMoodPicked(true);
    setSelectedCategory(slug);
    setShowAll(false);
  }, []);
  const handleOfferTypeChange = (value: OfferType) => {
    setAutoplayStopped(true);
    setOfferType(value);
  };

  /* ── Offres de la catégorie active ── */
  const filteredStandalone = useMemo(
    () => standaloneInCategory(standaloneExperiences ?? [], selectedCategory, categories as any[]),
    [standaloneExperiences, selectedCategory, categories]
  );
  const filteredExperiences = useMemo(
    () => withHotelInCategory((experiences2 as any[]) ?? [], selectedCategory),
    [experiences2, selectedCategory]
  );

  /* ── Dans un mood, chaque carte seule prend la version écrite pour ce mood (jamais les bateaux) ── */
  const selectedMood = useMemo(() => {
    if (!selectedCategory) return null;
    const category = (categories as any[])?.find((c) => c.slug === selectedCategory);
    return category && category.id !== BOATS_CATEGORY_ID ? { id: category.id as string, slug: category.slug as string } : null;
  }, [selectedCategory, categories]);
  const { cards: standaloneCards, linkSuffix: moodLinkSuffix } = useMoodCards<any>(filteredStandalone, selectedMood);

  /* ── Availability rules (cartes avec hôtel) ── */
  const experienceIds = useMemo(
    () => (experiences2 ?? []).map((e: any) => e.id as string),
    [experiences2]
  );
  const { data: allAvailabilityRules = [] } = useQuery({
    queryKey: ["availability_rules_batch", experienceIds],
    queryFn: async () => {
      if (experienceIds.length === 0) return [];
      const { data, error } = await (supabase as any)
        .from("experience2_availability_rules")
        .select("id, experience_id, rule_type, days_of_week, date_from, date_to, specific_dates")
        .in("experience_id", experienceIds)
        .eq("is_active", true);
      if (error) throw error;
      return data ?? [];
    },
    enabled: experienceIds.length > 0,
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
  });
  const rulesMap = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const rule of allAvailabilityRules) {
      if (!map[rule.experience_id]) map[rule.experience_id] = [];
      map[rule.experience_id].push(rule);
    }
    return map;
  }, [allAvailabilityRules]);

  /* ── Mélange selon le filtre « All / Experience only / With a hotel night », puis filtre région ── */
  const offers = useMemo(
    () => mixOffers(standaloneCards, filteredExperiences, offerType),
    [standaloneCards, filteredExperiences, offerType]
  );
  const regionCounts = useMemo(() => countByRegion(offers, placeOfOffer, regionList), [offers, regionList]);
  const placedList = useMemo(
    () => filterByRegion(offers, placeOfOffer, regionChoice, nearMe.position, regionList),
    [offers, regionChoice, nearMe.position, regionList]
  );
  // 2 lignes complètes ; tout s'affiche après « See all » ou quand une région est choisie.
  const twoRows = gridColumns * GRID_ROWS;
  const expanded = showAll || !!regionChoice;
  const visibleList = expanded ? placedList : placedList.slice(0, twoRows);
  const canSeeAll = moodPicked && !expanded && placedList.length > twoRows;

  const cardBadge = (kind: HomeOffer["kind"], km?: number) => {
    const distance = km === undefined ? null : t(locale, "distanceKm")(Math.max(1, Math.round(km)));
    const type = offerType === "all" ? ui(kind === "stay" ? "cardTypeWithHotel" : "cardTypeExperience") : null;
    return [type, distance].filter(Boolean).join(" · ") || undefined;
  };

  const handleRegionChange = async (choice: RegionChoice) => {
    nearMe.clearProblem();
    setAutoplayStopped(true);
    if (choice !== "near") {
      setRegionChoice(choice);
      trackRegionFilterSelected(choice ?? "all", {
        mode: offerType,
        category: selectedCategory,
        results: filterByRegion(offers, placeOfOffer, choice, null, regionList).length,
      });
      return;
    }
    const result = await nearMe.locate();
    if (typeof result === "string") {
      trackNearMeResult(result, offerType);
      return;
    }
    trackNearMeResult("granted", offerType);
    setRegionChoice("near");
    trackRegionFilterSelected("near", {
      mode: offerType,
      category: selectedCategory,
      results: filterByRegion(offers, placeOfOffer, "near", result, regionList).length,
    });
  };

  const nearMeProblemText = nearMe.problem && {
    denied: ui("homeNearMeDenied"),
    outside: ui("homeNearMeOutside"),
    unavailable: ui("homeNearMeUnavailable"),
  }[nearMe.problem];

  const activeMood = moods.find((m) => m.slug === selectedCategory) ?? null;
  const regionConnector = regionChoice === null ? ui("homeMoodInAnywhere") : regionChoice === "near" ? "" : ui("homeMoodInRegion");

  /* ────────────────────────────────────────────── RENDER ── */
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-white" dir={isRTL ? "rtl" : "ltr"}>
      <SEOHead
        title={SEO_STATIC_PAGES.home[locale].title}
        description={SEO_STATIC_PAGES.home[locale].description}
      />

      {/* ──── HEADER blanc ; le filtre de la grille s'y colle (ordinateur) quand il sort de l'écran ──── */}
      <V3Header
        centerSlot={
          <div
            className={cn(
              "hidden md:block transition-all duration-200",
              offerFilterStuck ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"
            )}
            aria-hidden={!offerFilterStuck}
            dir={isRTL ? "rtl" : "ltr"}
          >
            <OfferTypeFilter value={offerType} onChange={handleOfferTypeChange} size="compact" />
          </div>
        }
      />

      {/* Téléphone : bandeau fin collé juste sous l'en-tête */}
      <div
        className={cn(
          "md:hidden fixed inset-x-0 top-14 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E8E0D4] px-4 py-1.5 transition-all duration-200",
          offerFilterStuck ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2 pointer-events-none"
        )}
        aria-hidden={!offerFilterStuck}
      >
        <OfferTypeFilter value={offerType} onChange={handleOfferTypeChange} size="compact" fullWidth />
      </div>

      <main className="flex-1 pb-[92px] md:pb-0 pt-14">

        {/* ──── 1. HERO : sur-titre, slogan et phrase, sans bouton ──── */}
        <section className="relative h-[30vh] md:h-[40vh] min-h-[210px] md:min-h-[300px] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${heroImage})` }}
          />
          <div className="absolute inset-0 bg-black/15" />

          <div className="relative z-10 text-center text-white px-4 sm:px-6 max-w-3xl mx-auto -translate-y-3 sm:-translate-y-4 md:-translate-y-6">
            {/* Sur-titre = titre principal (H1) de la page pour Google, même style que l'ancien
                « STAYMAKOM » rouge qu'il remplace (visible aussi sur ordinateur). */}
            <h1 className="block font-sans font-bold tracking-[-0.04em] uppercase text-xs text-[#ad1414] mb-2 opacity-0 animate-hero-fade-up">
              {ui("homeHeroEyebrow")}
            </h1>
            <h2 className="font-sans text-[26px] sm:text-4xl md:text-[52px] font-bold uppercase tracking-[0.02em] leading-[1.1] mb-2 opacity-0 animate-hero-fade-up text-[#ad1414] text-center">
              {/* Signature en anglais dans toutes les langues (lue de gauche à droite, même en hébreu) */}
              <span dir="ltr" className="whitespace-nowrap">{t("en", "homeHeroTitle1")}</span><br /><span dir="ltr" className="whitespace-nowrap">{t("en", "homeHeroTitle2")}</span>
            </h2>
            <p
              className="font-sans not-italic text-[#ad1414] max-w-xl mx-auto opacity-0 animate-hero-fade-up text-sm sm:text-base md:text-lg"
              style={{ animationDelay: "250ms" }}
            >
              {ui("homeHeroSubtitle")}
            </p>
          </div>
        </section>

        {/* ──── 2+3+4. Section unifiée : titre + moods + cartes ──── */}
        <section id="hero-cards-section" className="bg-white pt-6 pb-7 sm:pt-7 sm:pb-9">

          {/* Titre : une seule question au-dessus des moods */}
          <div className="text-center px-4 mb-3">
            <h2 className="font-sans text-sm sm:text-base font-bold uppercase tracking-[0.03em] leading-tight text-foreground">
              {ui("homeMoodQuestion")}
            </h2>
          </div>

          {/* Moods : défilent tout seuls toutes les 5 s, s'arrêtent au premier clic */}
          <HomeMoodChips moods={moods} active={selectedCategory} onSelect={handleMoodSelect} isRTL={isRTL} />

          {/* Ligne titre-phrase (mood + région) à gauche, filtre en pilule à droite */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 mb-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="min-w-0">
                <p className="text-[17px] sm:text-xl leading-snug text-foreground">
                  <span className="font-bold">{activeMood?.name}</span>
                  {regionConnector && <span className="text-foreground/70"> {regionConnector}</span>}{" "}
                  <span className="font-bold whitespace-nowrap">
                    <RegionFilter
                      appearance="inline"
                      everywhereLabel={ui("homeMoodAnywhere")}
                      value={regionChoice}
                      counts={regionCounts}
                      regionList={regionList}
                      lang={lang as "en" | "fr" | "he"}
                      isLocating={nearMe.isLocating}
                      onChange={handleRegionChange}
                      onOpen={() => trackRegionFilterOpened(offerType)}
                    />
                  </span>
                </p>
                {activeMood && (
                  <p key={activeMood.slug} className="mt-0.5 text-[13px] sm:text-sm text-muted-foreground animate-fade-in-up">
                    {ui(activeMood.config.tagline)}
                  </p>
                )}
                {regionChoice && (
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    {t(locale, "homeResultsCount")(placedList.length)}
                    <button
                      onClick={() => handleRegionChange(null)}
                      className="mx-2 underline underline-offset-4 hover:text-foreground"
                    >
                      {ui("homeClear")}
                    </button>
                  </p>
                )}
                {nearMeProblemText && (
                  <p className="mt-1 text-[12px] text-muted-foreground">{nearMeProblemText}</p>
                )}
              </div>
              <div ref={offerFilterRef} className="w-full md:w-auto shrink-0">
                <OfferTypeFilter value={offerType} onChange={handleOfferTypeChange} fullWidth className="md:hidden" />
                <OfferTypeFilter value={offerType} onChange={handleOfferTypeChange} className="hidden md:inline-flex" />
              </div>
            </div>
          </div>

          {/* Grille : 2 lignes de la catégorie active ; « See all » déplie tout sur place après un clic sur un mood */}
          <div
            className="max-w-6xl mx-auto px-4 sm:px-6"
            onMouseEnter={() => setGridHovered(true)}
            onMouseLeave={() => setGridHovered(false)}
          >
            {isLoadingOffers ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {Array.from({ length: twoRows }).map((_, i) => <ExperienceCardSkeleton key={i} />)}
              </div>
            ) : regionChoice && placedList.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-muted-foreground text-sm mb-3">{ui("homeNoMatch")}</p>
                <button onClick={() => handleRegionChange(null)} className="text-sm underline underline-offset-4 text-primary">
                  {ui("homeShowAll")}
                </button>
              </div>
            ) : placedList.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 transition-all duration-500">
                  {visibleList.map(({ item: offer, distanceKm }, idx) => {
                    const exp = offer.exp;
                    const badge = cardBadge(offer.kind, distanceKm);
                    if (offer.kind === "stay") {
                      const hotel = primaryHotel(exp);
                      return (
                        <Experience2CardWithPrice
                          key={`stay-${exp.id}`}
                          experience={exp}
                          primaryHotel={hotel}
                          hyperguestPropertyId={hotel?.hyperguest_property_id}
                          availabilityRules={rulesMap[exp.id] ?? []}
                          linkPrefix="/experience"
                          linkSuffix="context=v3"
                          index={idx}
                          badge={badge}
                        />
                      );
                    }
                    return exp.category_id === BOATS_CATEGORY_ID ? (
                      <BoatCard key={`live-${exp.id}`} boat={exp} index={idx} onSelect={setSelectedBoatId} badge={badge} />
                    ) : (
                      <StandaloneExperienceCard
                        key={`live-${exp.id}`}
                        experience={exp}
                        index={idx}
                        badge={badge}
                        linkSuffix={moodLinkSuffix}
                      />
                    );
                  })}
                </div>
                {canSeeAll && (
                  <div className="text-center mt-5">
                    <button
                      type="button"
                      onClick={() => setShowAll(true)}
                      className="inline-flex items-center gap-2 h-9 px-4 border border-border bg-white text-foreground text-[13px] font-semibold rounded-full hover:bg-muted transition-colors"
                    >
                      {ui("homeSeeAll")}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-10">
                <p className="text-muted-foreground text-sm mb-3">{ui("homeNoCategoryExperiences")}</p>
                {offerType !== "all" && (
                  <button onClick={() => setOfferType("all")} className="text-sm underline underline-offset-4 text-primary">
                    {ui("homeShowAll")}
                  </button>
                )}
              </div>
            )}
          </div>

        </section>

        <BoatDetailModal boatId={selectedBoatId} onClose={() => setSelectedBoatId(null)} />

        {/* ──── 5. YOUR TRIP, YOUR RULES ──── */}
        <TailoredRequestSection
          ctaClassName="bg-transparent text-white hover:bg-transparent hover:text-white border-0 shadow-none"
          ctaUnderlineClassName="bg-[#ad1414]/40"
          heroImage={tailoredRequestHeroV3}
        />

        {/* ──── 6. GIFT CARD ──── */}
        <section className="container py-6 md:py-9 px-4">
          <div className={`grid md:grid-cols-2 gap-5 md:gap-8 items-center max-w-4xl mx-auto ${isRTL ? "md:grid-flow-col-dense" : ""}`}>
            <div className={`relative overflow-hidden rounded-lg ${isRTL ? "md:order-2" : ""}`}>
              <img
                src={giftCardHero}
                alt="Gift Card"
                loading="lazy"
                className="w-full h-40 md:h-52 object-cover hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className={`space-y-3 ${isRTL ? "text-right md:order-1" : ""}`}>
              <h2 className="font-sans text-sm sm:text-base font-bold uppercase tracking-[0.03em] leading-tight text-foreground">
                <span>{ui("homeGiftTitle1")}</span><br /><span>{ui("homeGiftTitle2")}</span>
              </h2>
              <p className="text-muted-foreground text-[13px] max-w-md">
                {ui("giftCardSectionDesc")}
              </p>
              <Button asChild className="group rounded-full border border-border bg-transparent text-foreground hover:bg-foreground hover:text-background transition-colors duration-300 h-9 px-4 text-[13px] font-semibold shadow-none" onClick={() => trackGiftCardClicked("v3_page")}>
                <Link to={getLocalizedPath("/gift-card")}>
                  {ui("giftCardSectionCTA")}
                  <ArrowRight
                    className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-1 ${isRTL ? "mr-2 rotate-180 group-hover:-translate-x-1" : "ml-2"}`}
                  />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ──── 7. BANDEAU DÉFILANT ──── */}
        <MarqueeBanner className="bg-muted" />

        {/* ──── 8. THIS IS NOT TOURISM ──── */}
        <section className="relative py-7 sm:py-10 overflow-hidden">
          <div className="absolute inset-0">
            <img src={handpickedHero} alt="" loading="lazy" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40" />
          </div>
          <div className="container max-w-3xl relative z-10 px-4 text-center">
            <h2 className="font-sans text-sm sm:text-base font-bold uppercase tracking-[0.03em] mb-3 text-white">
              <span>{ui("homeNotTourism1")}</span><br /><span>{ui("homeNotTourism2")}</span>
            </h2>
            <div className="text-[11px] sm:text-xs md:text-sm leading-relaxed text-white/95 max-w-2xl mx-auto space-y-2">
              <p>{ui("handpickedP1")}</p>
              <p>{ui("handpickedP2")}</p>
              <p>{ui("handpickedP3")}</p>
            </div>
          </div>
        </section>

        {/* ──── 9. PRESSE ──── */}
        <PressStrip lang={lang as "en" | "fr" | "he"} />

        {/* ──── 10. Q&A ──── */}
        <FAQSection />

        {/* ──── 11. À PROPOS (texte indexable, au-dessus du pied de page) ──── */}
        <HomeAboutSection />

      </main>

      <div className="hidden md:block">
        <LaunchFooter />
      </div>

      <MobileBottomNav />
    </div>
  );
};

export default IndexV3;

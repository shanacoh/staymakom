/**
 * Page publique V2 pour afficher une expérience
 * Supporte le parcours multi-hôtels via experience2_hotels
 * Utilise experiences2 + hotels2 + intégration HyperGuest
 */
import { useRef, useState, useMemo, useCallback, useEffect, lazy, Suspense } from "react";
import { JsonLd } from "@/components/JsonLd";
import { useParams, useSearchParams } from "react-router-dom";
import { useExperience2 } from "@/hooks/useExperience2";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BookingPanel2 } from "@/components/experience/BookingPanel2";
import HeroSection from "@/components/experience-test/HeroSection";
import HotelHeroKeyFacts from "@/components/experience/HotelHeroKeyFacts";
import { buildHotelKeyFacts } from "@/lib/heroKeyFacts";

import YourStaySection from "@/components/experience-test/YourStaySection";
// Chargée à la demande : embarque Leaflet (carte interactive), inutile tant
// que cette section n'est pas affichée à l'écran.
const LocationMap = lazy(() => import("@/components/experience-test/LocationMap"));
import StickyPriceBar from "@/components/experience-test/StickyPriceBar";
import PracticalInfo from "@/components/experience-test/PracticalInfo";
import { ReviewsBlock } from "@/components/reviews/ReviewsBlock";
import { useReviewsSummary } from "@/hooks/useReviewsSummary";
import { useExperienceIncludes, withIncludePhotos } from "@/hooks/useExperienceIncludes";
import ExtrasSection2, { type SelectedExtra } from "@/components/experience-test/ExtrasSection2";
import ShareWithFriendsSection from "@/components/experience/ShareWithFriendsSection";
import OtherExperiences2 from "@/components/experience-test/OtherExperiences2";
import WhatsIncludedPhotos2 from "@/components/experience-test/WhatsIncludedPhotos2";
import StayCreditBadge from "@/components/sejour/StayCreditBadge";
import AroundTheHotel from "@/components/sejour/AroundTheHotel";
import { isSejour, SEJOUR_BOARD_TYPE } from "@/lib/sejour/offerType";

import V3Header from "@/components/V3Header";
import LaunchFooter from "@/components/LaunchFooter";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/hooks/useLanguage";
import { trackedRegionName, useRegionLabel } from "@/lib/regionList/queries";
import { SEOHead } from "@/components/SEOHead";
import { experienceSeoTitle, productNameFromSeoTitle } from "../../api/_seo/seoTitle";
import { buildBreadcrumbJsonLd } from "@/lib/breadcrumbJsonLd";
import {
  trackExperiencePageViewed,
  trackTimeOnExperiencePage,
  trackExperienceViewed,
  trackExperienceEngaged,
  trackBookClicked,
  trackHeroCtaClicked,
  type ProductLike,
} from "@/lib/analytics";
import { useSetCurrentProduct } from "@/contexts/CurrentProductContext";
import { useScrollDepth } from "@/hooks/useScrollDepth";
import { MapPin, Moon } from "lucide-react";
import { ArchivedListingRedirect } from "@/components/ArchivedListingRedirect";
import { isArchived } from "@/lib/archive/status";
import { tPage, uiGroup } from "@/lib/translations";
import { tPlace } from "@/lib/placeNames";

function toProductLike(experience: any, primaryHotel: any): ProductLike {
  return {
    slug: experience?.slug ?? null,
    title: experience?.title ?? null,
    category: experience?.categories
      ? { slug: experience.categories.slug, name: experience.categories.name }
      : null,
    city: primaryHotel?.city ?? null,
    region: trackedRegionName(primaryHotel),
    base_price: experience?.base_price ?? null,
    base_price_type: experience?.base_price_type ?? null,
    currency: experience?.currency ?? "ILS",
    is_bookable: true,
  };
}

export default function Experience2() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isLaunch = searchParams.get("context") === "launch";
  const { lang, locale } = useLanguage();
  const regionLabelOf = useRegionLabel(locale);
  const { data: experience, isLoading, error } = useExperience2(slug || null);
  const footerRef = useRef<HTMLElement>(null);
  const reviewsRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedExtras, setSelectedExtras] = useState<SelectedExtra[]>([]);
  const [stickyTop, setStickyTop] = useState(80);

  // Dynamic sticky top based on header height
  useEffect(() => {
    const updateTop = () => {
      const header = document.querySelector('header') as HTMLElement | null;
      if (header) {
        setStickyTop(header.getBoundingClientRect().height + 8);
      }
    };
    updateTop();
    window.addEventListener('resize', updateTop);
    const observer = new ResizeObserver(updateTop);
    const header = document.querySelector('header');
    if (header) observer.observe(header);
    return () => {
      window.removeEventListener('resize', updateTop);
      observer.disconnect();
    };
  }, []);

  const scrollToReviews = () => {
    reviewsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleExtra = useCallback((extra: SelectedExtra) => {
    setSelectedExtras((prev) => {
      const exists = prev.some((e) => e.id === extra.id);
      if (exists) return prev.filter((e) => e.id !== extra.id);
      return [...prev, extra];
    });
  }, []);

  const t = uiGroup("experience2");

  // ---------------------------------------------------------------------------
  // Multi-hotel parcours data (must be before any early return for hooks)
  // ---------------------------------------------------------------------------

  const parcoursHotels: {
    position: number;
    nights: number;
    notes: string | null;
    notes_he: string | null;
    hotel: any;
  }[] = ((experience as any)?.experience2_hotels || []).map((eh: any) => ({
    position: eh.position ?? 1,
    nights: eh.nights ?? 1,
    notes: eh.notes ?? null,
    notes_he: eh.notes_he ?? null,
    hotel: eh.hotels2,
  }));

  const legacyHotel = experience?.hotels2;
  const hasMultiHotel = parcoursHotels.length > 0;

  const allHotelPhotos = useMemo(() => {
    if (hasMultiHotel) {
      const photos: string[] = [];
      for (const ph of parcoursHotels) {
        if (ph.hotel?.hero_image) photos.push(ph.hotel.hero_image);
        if (Array.isArray(ph.hotel?.photos)) {
          photos.push(...ph.hotel.photos);
        }
      }
      return photos;
    }
    if (legacyHotel) {
      return [legacyHotel.hero_image, ...(legacyHotel.photos || [])].filter(Boolean) as string[];
    }
    return [];
  }, [hasMultiHotel, parcoursHotels, legacyHotel]);

  // ---------------------------------------------------------------------------
  // Reviews for rating display in hero
  // ---------------------------------------------------------------------------

  const { data: reviewsSummary } = useReviewsSummary({ scope: "experience2", entityId: experience?.id });
  const reviewsCount = reviewsSummary?.count ?? 0;
  const averageRating = reviewsSummary?.averageRating ?? null;
  const { data: includes } = useExperienceIncludes(experience?.id, "experience2");

  // ---------------------------------------------------------------------------
  // Availability rules (public, only active)
  // ---------------------------------------------------------------------------

  const { data: availabilityRules = [] } = useQuery({
    queryKey: ["availability_rules_public", experience?.id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("experience2_availability_rules")
        .select("id, rule_type, days_of_week, date_from, date_to, specific_dates, label, label_he, origin")
        .eq("experience_id", experience!.id)
        .eq("is_active", true)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Array<{
        id: string;
        rule_type: string;
        days_of_week: number[] | null;
        date_from: string | null;
        date_to: string | null;
        specific_dates: string[] | null;
        label: string | null;
        label_he: string | null;
        origin: string;
      }>;
    },
    enabled: !!experience?.id,
  });

  // Analytics: scroll depth
  useScrollDepth(`experience/${slug}`);

  // Analytics: track page view + time on page
  useEffect(() => {
    if (!experience?.slug) return;
    trackExperiencePageViewed(experience.slug, experience.title, experience.base_price);
    trackExperienceViewed(toProductLike(experience, hasMultiHotel ? parcoursHotels[0]?.hotel : legacyHotel), "hotel_experience");
    const start = Date.now();
    const handleVisChange = () => {
      if (document.visibilityState === "hidden") {
        trackTimeOnExperiencePage(experience.slug, (Date.now() - start) / 1000);
      }
    };
    document.addEventListener("visibilitychange", handleVisChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisChange);
      trackTimeOnExperiencePage(experience.slug, (Date.now() - start) / 1000);
    };
  }, [experience?.slug]);

  // experience_engaged : à 15/30/60/120s si l'onglet est visible, avec le scroll max atteint
  useEffect(() => {
    if (!experience?.slug) return;
    let maxScrollPercent = 0;
    const updateMaxScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.round((window.scrollY / docHeight) * 100);
      if (pct > maxScrollPercent) maxScrollPercent = pct;
    };
    window.addEventListener("scroll", updateMaxScroll, { passive: true });
    updateMaxScroll();

    const primaryHotelForEngagement = hasMultiHotel ? parcoursHotels[0]?.hotel : legacyHotel;
    const thresholds = [15, 30, 60, 120] as const;
    const timers = thresholds.map((seconds) =>
      setTimeout(() => {
        if (document.visibilityState === "visible") {
          trackExperienceEngaged(toProductLike(experience, primaryHotelForEngagement), "hotel_experience", seconds, maxScrollPercent);
        }
      }, seconds * 1000)
    );

    return () => {
      window.removeEventListener("scroll", updateMaxScroll);
      timers.forEach(clearTimeout);
    };
  }, [experience?.slug]);

  useSetCurrentProduct(
    experience ? toProductLike(experience, hasMultiHotel ? parcoursHotels[0]?.hotel : legacyHotel) : null,
    "hotel_experience"
  );

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <V3Header />
        <div className="pt-16 max-w-6xl mx-auto px-4 pb-16">
          {/* Hero image */}
          <Skeleton className="h-[55vh] w-full mt-4 rounded-xl" />
          <div className="grid grid-cols-1 lg:grid-cols-[65fr_35fr] gap-12 mt-10">
            {/* Left column — title, tags, description */}
            <div className="space-y-5">
              <Skeleton className="h-9 w-3/4" />
              <Skeleton className="h-5 w-1/3" />
              <div className="flex gap-2 pt-1">
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-6 w-24 rounded-full" />
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="h-px w-full" />
              <div className="space-y-3 pt-1">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-[92%]" />
                <Skeleton className="h-4 w-[97%]" />
                <Skeleton className="h-4 w-[85%]" />
                <Skeleton className="h-4 w-[60%]" />
              </div>
            </div>
            {/* Right column — booking panel */}
            <div className="border rounded-2xl p-5 space-y-4 h-fit">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <div className="flex items-center justify-between pt-1">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-5 w-1/4" />
              </div>
              <Skeleton className="h-px w-full" />
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-6 w-1/3" />
              </div>
              <Skeleton className="h-12 w-full rounded-full" />
              <Skeleton className="h-3.5 w-2/3 mx-auto" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Error / not found
  // ---------------------------------------------------------------------------

  // Une fiche archivée n'est plus visible (même pour un admin connecté) : redirection vers son mood ou sa région.
  if (error || !experience || isArchived(experience.status)) {
    return (
      <ArchivedListingRedirect kind="experience" slug={slug}>
        <div className="min-h-screen bg-background">
          <V3Header />
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center space-y-4">
              <h1 className="text-base font-semibold">{t.notFound}</h1>
              <p className="text-muted-foreground">{t.notFoundDesc}</p>
            </div>
          </div>
          <LaunchFooter />
        </div>
      </ArchivedListingRedirect>
    );
  }

  // ---------------------------------------------------------------------------
  // Derived data (after early returns, no hooks below)
  // ---------------------------------------------------------------------------

  const primaryHotel = hasMultiHotel ? parcoursHotels[0]?.hotel : legacyHotel;
  const category = experience.categories;
  const hyperguestPropertyId = primaryHotel?.hyperguest_property_id;

  // Page séjour : toujours le tarif chambre avec petit-déjeuner (mécanisme existant de la pension
  // préférée, en mode strict). Package : pension de la fiche, inchangée.
  const sejour = isSejour(experience);
  const preferredBoard: string | null = sejour
    ? SEJOUR_BOARD_TYPE
    : ((experience as any).preferred_board_type ?? null);

  // All prices are computed in ILS internally, converted at display time via CurrencyContext
  const displayCurrency = "ILS";

  // Règle des photos (affichage uniquement, rien n'est modifié dans les données) :
  // - photos propres à l'expérience = couverture, puis galerie, puis photos des inclus, sans doublon.
  // - 3 photos ou plus propres à l'expérience → uniquement les siennes.
  // - moins de 3 → les siennes d'abord, puis celles de l'hôtel du parcours, sans doublon.
  // - aucune → celles de l'hôtel, pour qu'il y ait toujours quelque chose à montrer.
  const MIN_OWN_PHOTOS = 3;
  const expPhotos: string[] = withIncludePhotos(
    Array.from(new Set([experience.hero_image, ...(experience.photos ?? [])].filter(Boolean) as string[])),
    includes
  );
  const hotelPhotos: string[] =
    allHotelPhotos.length > 0 ? allHotelPhotos : ([primaryHotel?.hero_image].filter(Boolean) as string[]);

  const photos: string[] =
    expPhotos.length >= MIN_OWN_PHOTOS
      ? expPhotos
      : Array.from(new Set([...expPhotos, ...hotelPhotos.filter(Boolean)]));

  // ---------------------------------------------------------------------------
  // Localized content
  // ---------------------------------------------------------------------------

  const title = lang === "he" ? experience.title_he || experience.title : lang === "fr" ? (experience as any).title_fr || experience.title : experience.title;
  const subtitle = lang === "he" ? experience.subtitle_he || experience.subtitle : lang === "fr" ? (experience as any).subtitle_fr || experience.subtitle : experience.subtitle;
  const primaryHotelName = lang === "he" ? primaryHotel?.name_he || primaryHotel?.name : primaryHotel?.name;
  const city = tPlace(lang === "he" ? primaryHotel?.city_he || primaryHotel?.city : primaryHotel?.city);
  const region = regionLabelOf(primaryHotel);
  const categoryName = lang === "he" ? category?.name_he || category?.name : lang === "fr" ? (category as any)?.name_fr || category?.name : category?.name;
  const longCopy = lang === "he" ? experience.long_copy_he || experience.long_copy : lang === "fr" ? (experience as any).long_copy_fr || experience.long_copy : experience.long_copy;

  // ---------------------------------------------------------------------------
  // Build hotel data for YourStaySection (per hotel)
  // ---------------------------------------------------------------------------

  const buildHotelData = (hotel: any) => {
    if (!hotel) return null;
    return {
      id: hotel.id,
      name: hotel.name,
      name_he: hotel.name_he || undefined,
      slug: hotel.slug,
      hero_image: hotel.hero_image || undefined,
      photos: hotel.photos || undefined,
      city: hotel.city || undefined,
      city_he: hotel.city_he || undefined,
      region: hotel.region || undefined,
      region_he: hotel.region_he || undefined,
      region_fr: hotel.region_fr || undefined,
      region_id: hotel.region_id || undefined,
      star_rating: hotel.star_rating ?? undefined,
      check_in_time: hotel.check_in_time || undefined,
      check_out_time: hotel.check_out_time || undefined,
      number_of_rooms: hotel.number_of_rooms ?? undefined,
      property_type: hotel.property_type || undefined,
      latitude: hotel.latitude ?? undefined,
      longitude: hotel.longitude ?? undefined,
      // Page séjour : « À propos de l'hôtel », lu dans la fiche hôtel (hotels2).
      ...(sejour && {
        story: hotel.story || undefined,
        story_fr: hotel.story_fr || undefined,
        story_he: hotel.story_he || undefined,
        highlights: hotel.highlights || undefined,
        highlights_fr: hotel.highlights_fr || undefined,
        highlights_he: hotel.highlights_he || undefined,
        amenities: hotel.amenities || undefined,
        amenities_fr: hotel.amenities_fr || undefined,
        amenities_he: hotel.amenities_he || undefined,
        description_room: hotel.description_room || undefined,
        description_room_fr: hotel.description_room_fr || undefined,
        description_room_he: hotel.description_room_he || undefined,
        description_location: hotel.description_location || undefined,
        description_location_fr: hotel.description_location_fr || undefined,
        description_location_he: hotel.description_location_he || undefined,
      }),
    };
  };


  // ---------------------------------------------------------------------------
  // Compute total nights for display
  // ---------------------------------------------------------------------------

  const totalNights = hasMultiHotel ? parcoursHotels.reduce((sum, ph) => sum + (ph.nights || 1), 0) : null;

  // ---------------------------------------------------------------------------
  // Render: Journey overview for multi-hotel
  // ---------------------------------------------------------------------------

  const renderJourneyOverview = () => {
    if (!hasMultiHotel || parcoursHotels.length <= 1) return null;

    return (
      <div className="space-y-6">
        <h2 className="font-sans text-sm sm:text-base font-bold uppercase tracking-[0.03em]">{t.yourJourney}</h2>
        {totalNights && (
          <p className="text-muted-foreground">
            {totalNights} {totalNights === 1 ? t.night : t.nights}
          </p>
        )}
        <div className="relative">
          {/* Vertical line connecting steps */}
          <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-border" />

          <div className="space-y-6">
            {parcoursHotels.map((ph, idx) => {
              const hotelName = lang === "he" ? ph.hotel?.name_he || ph.hotel?.name : ph.hotel?.name;
              const hotelCity = tPlace(lang === "he" ? ph.hotel?.city_he || ph.hotel?.city : ph.hotel?.city);
              const notes = lang === "he" ? ph.notes_he || ph.notes : ph.notes;

              return (
                <div key={ph.hotel?.id || idx} className="relative flex gap-4">
                  {/* Step indicator */}
                  <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                    {idx + 1}
                  </div>

                  <div className="flex-1 pb-2">
                    <div className="flex items-start gap-4">
                      {/* Hotel thumbnail */}
                      {ph.hotel?.hero_image && (
                        <img
                          src={ph.hotel.hero_image}
                          alt={hotelName || ""}
                          className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="space-y-1">
                        <h3 className="font-semibold text-sm text-foreground">{hotelName}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Moon className="h-4 w-4" />
                          <span>
                            {ph.nights} {ph.nights === 1 ? t.night : t.nights}
                          </span>
                          {hotelCity && (
                            <>
                              <MapPin className="h-4 w-4 ml-2" />
                              <span>{hotelCity}</span>
                            </>
                          )}
                        </div>
                        {notes && <p className="text-sm text-muted-foreground mt-1">{notes}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // Render: Hotels stay sections
  // ---------------------------------------------------------------------------

  const renderStaySections = () => {
    if (hasMultiHotel) {
      return parcoursHotels.map((ph, idx) => {
        const hotelData = buildHotelData(ph.hotel);
        if (!hotelData) return null;
        return <YourStaySection key={ph.hotel?.id || idx} hotel={hotelData} lang={lang as "en" | "he" | "fr"} showAbout={sejour} />;
      });
    }

    // Legacy single hotel
    const hotelData = buildHotelData(legacyHotel);
    if (!hotelData) return null;
    return <YourStaySection hotel={hotelData} lang={lang as "en" | "he" | "fr"} showAbout={sejour} />;
  };

  // ---------------------------------------------------------------------------
  // Render: Location maps for all hotels
  // ---------------------------------------------------------------------------

  const renderMaps = () => {
    if (hasMultiHotel) {
      return parcoursHotels
        .filter((ph) => ph.hotel?.latitude && ph.hotel?.longitude)
        .map((ph, idx) => {
          const hotelName = lang === "he" ? ph.hotel?.name_he || ph.hotel?.name : ph.hotel?.name;
          return (
            <LocationMap
              key={ph.hotel?.id || idx}
              latitude={ph.hotel.latitude}
              longitude={ph.hotel.longitude}
              hotelName={hotelName || ""}
              lang={lang as "en" | "he" | "fr"}
            />
          );
        });
    }

    // Legacy single hotel
    if (legacyHotel?.latitude && legacyHotel?.longitude) {
      return (
        <LocationMap
          latitude={legacyHotel.latitude}
          longitude={legacyHotel.longitude}
          hotelName={primaryHotelName || ""}
          lang={lang as "en" | "he" | "fr"}
        />
      );
    }

    return null;
  };

  // ---------------------------------------------------------------------------
  // Main render
  // ---------------------------------------------------------------------------

  // Titre Google de la langue : onglet, et nom du Product dans les données structurées.
  const pageSeoTitle = experienceSeoTitle({
      seoTitle: (experience as any)[`seo_title_${lang === "fr" || lang === "he" ? lang : "en"}`],
      editorialTitle: title,
      place: city,
    });

  return (
    <div className="min-h-screen flex flex-col" style={{ overflowX: 'clip' }} dir={lang === 'he' ? 'rtl' : 'ltr'}>
      <SEOHead
        title={pageSeoTitle}
        description={(experience as any)[`meta_description_${lang === "fr" || lang === "he" ? lang : "en"}`] || subtitle || undefined}
        ogImage={experience.hero_image || primaryHotel?.hero_image || undefined}
        canonicalPath={`/experience/${experience.slug}`}
      />
      <JsonLd data={{
            "@context": "https://schema.org",
            "@type": "Product",
            "name": productNameFromSeoTitle(pageSeoTitle),
            "description": experience.subtitle || undefined,
            "image": experience.hero_image || primaryHotel?.hero_image || undefined,
            "url": `https://www.staymakom.com/experience/${experience.slug}`,
            "brand": { "@type": "Brand", "name": "STAYMAKOM" },
            // Ni adresse exacte ni nom de prestataire dans les données structurées.
            ...(Number(experience.base_price) > 0 && {
              "offers": {
                "@type": "Offer",
                "price": Math.round(Number(experience.base_price)),
                "priceCurrency": experience.currency || "ILS",
                "availability": "https://schema.org/InStock",
                "url": `https://www.staymakom.com/experience/${experience.slug}`
              }
            }),
            ...(reviewsCount > 0 && averageRating != null && {
              "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": Number(averageRating.toFixed(1)),
                "reviewCount": reviewsCount
              }
            })
          }} />
      <JsonLd data={buildBreadcrumbJsonLd([
              { name: "Home", url: "https://www.staymakom.com/" },
              {
                name: "With Hotel",
                url: category?.slug
                  ? `https://www.staymakom.com/category/${category.slug}`
                  : "https://www.staymakom.com/experiences",
              },
              ...(categoryName && category?.slug
                ? [{ name: categoryName, url: `https://www.staymakom.com/category/${category.slug}` }]
                : []),
              { name: productNameFromSeoTitle(pageSeoTitle), url: `https://www.staymakom.com/experience/${experience.slug}` },
            ])} />

      <V3Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section>
          <HeroSection
        photos={photos.filter(Boolean)}
        title={title}
        subtitle={subtitle || undefined}
        hotelName={primaryHotelName}
        hotelImage={primaryHotel?.hero_image || undefined}
        city={city || undefined}
        region={region || undefined}
        latitude={primaryHotel?.latitude ?? undefined}
        longitude={primaryHotel?.longitude ?? undefined}
        lang={lang as "en" | "he" | "fr"}
        experienceId={experience.id}
        experienceType="experiences2"
        hotelId={primaryHotel?.id}
        categoryName={categoryName || undefined}
        categorySlug={category?.slug || undefined}
        categoryIcon={(category as any)?.icon || undefined}
        experienceMode="stay"
        minParty={experience.min_party || 2}
        maxParty={experience.max_party || 4}
        averageRating={averageRating}
        reviewsCount={reviewsCount}
        onScrollToReviews={scrollToReviews}
        slug={experience.slug}
        keyFacts={
          <HotelHeroKeyFacts
            lang={lang as "en" | "he" | "fr"}
            facts={buildHotelKeyFacts(
              {
                minNights: experience.min_nights,
                boardType: preferredBoard,
                cancellation_policy: experience.cancellation_policy,
                cancellation_policy_fr: (experience as any).cancellation_policy_fr,
                cancellation_policy_he: experience.cancellation_policy_he,
              },
              locale,
            )}
            // Mêmes réglages que l'encart prix du panneau de réservation et la barre du bas.
            experienceId={experience.id}
            hyperguestPropertyId={hyperguestPropertyId || null}
            preferredBoardType={preferredBoard}
            minParty={experience.min_party || 2}
            minNights={experience.min_nights || 1}
            availabilityRules={availabilityRules as any}
            onSeeDates={() => {
              trackHeroCtaClicked("see_dates", experience.slug);
              // Ordinateur : on descend jusqu'au panneau. Mobile : on ouvre la feuille de réservation.
              if (window.matchMedia("(min-width: 768px)").matches) {
                document.getElementById("booking-panel-v2")?.scrollIntoView({ behavior: "smooth" });
              } else {
                setIsSheetOpen(true);
              }
            }}
          />
        }
      />
        </section>

      {/* Contenu principal — aligned to V1 layout */}
      <div className="max-w-6xl mx-auto pb-24 md:pb-16 px-4 sm:px-6 lg:px-12 xl:px-16 my-8">
        <div className="grid md:grid-cols-[65%_35%] gap-6 lg:gap-10">
          {/* Left Column - Content */}
          <div className="space-y-10 md:space-y-12 min-w-0 overflow-x-hidden">
            {/* Journey Overview (multi-hotel) */}
            {renderJourneyOverview()}

            {/* Page séjour, mobile : crédit expérience juste sous le prix du haut de page */}
            {sejour && (
              <div className="md:hidden -mt-4">
                <StayCreditBadge />
              </div>
            )}

            {/* What's on the program */}
            <WhatsIncludedPhotos2 experienceId={experience.id} lang={lang} longCopy={longCopy || undefined} />

            {/* Extras / Add-ons */}
            <ExtrasSection2
              experienceId={experience.id}
              lang={lang}
              currency={displayCurrency}
              selectedExtras={selectedExtras}
              onToggleExtra={handleToggleExtra}
            />

            {/* Hotel stay section(s) */}
            {renderStaySections()}

            {/* Location map(s) */}
            <Suspense fallback={<Skeleton className="h-[300px] w-full rounded-xl" />}>
              {renderMaps()}
            </Suspense>

            {/* Page séjour : expériences seules conseillées autour de l'hôtel */}
            {sejour && <AroundTheHotel hotelId={primaryHotel?.id} lang={lang as "en" | "he" | "fr"} />}

            {/* Share with Friends — below map */}
            <ShareWithFriendsSection
              title={title}
              lang={lang as "en" | "he" | "fr"}
            />

            {/* Reviews */}
            <div ref={reviewsRef}>
              <ReviewsBlock
                reviews={reviewsSummary?.reviews ?? []}
                averageRating={averageRating}
                lang={lang as "fr" | "en" | "he"}
                scope="experience2"
                entityId={experience.id}
              />
            </div>

            {/* Practical Info - Things to know */}
            <PracticalInfo experience={experience} lang={lang as "en" | "he" | "fr"} />

            {/* Other Experiences */}
            <OtherExperiences2
              currentExperienceId={experience.id}
              categoryId={category?.id ?? null}
              lang={lang}
            />
          </div>

          {/* Right Column - Sticky Booking Panel (Desktop) */}
          <div className="hidden md:block pr-1 md:-mt-10">
            <div
              className="sticky flex flex-col gap-3 will-change-transform"
              style={{
                top: `${stickyTop}px`,
                maxHeight: `calc(100vh - ${stickyTop}px - 16px)`,
              }}
            >
              {/* Availability rules notice */}
              {availabilityRules.length > 0 && (
                <div className="shrink-0 rounded-lg border border-border bg-muted/40 px-4 py-3 space-y-1.5">
                  <p className="text-xs font-medium flex items-center gap-1.5 text-foreground/80">
                    <span>📅</span>
                    {tPage("experience2Availability")}
                  </p>
                  <ul className="space-y-1">
                    {availabilityRules.map((rule) => {
                      const msg = lang === "he" ? rule.label_he : rule.label;
                      if (!msg) return null;
                      return (
                        <li key={rule.id} className="text-xs text-muted-foreground flex gap-1.5">
                          <span className="text-foreground/40 shrink-0">·</span>
                          <span>{msg}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {/* Page séjour : crédit expérience près du prix */}
              {sejour && <StayCreditBadge className="shrink-0" />}

              <div id="booking-panel-v2" className="flex-1 min-h-0 flex flex-col">
                <BookingPanel2
                  experienceId={experience.id}
                  experienceTitle={lang === "he" ? experience.title_he || experience.title : experience.title}
                  experienceSlug={experience.slug}
                  hotelId={primaryHotel?.id || ""}
                  hotelName={lang === "he" ? (primaryHotel?.name_he || primaryHotel?.name || "") : (primaryHotel?.name || "")}
                  hyperguestPropertyId={hyperguestPropertyId || null}
                  preferredBoardType={preferredBoard}
                  currency={displayCurrency}
                  minParty={experience.min_party || 2}
                  maxParty={experience.max_party || 4}
                  lang={lang as "en" | "he" | "fr"}
                  selectedExtras={selectedExtras}
                  onToggleExtra={handleToggleExtra}
                  availabilityRules={availabilityRules}
                  adultsOnly={primaryHotel?.adults_only ?? false}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Mobile Sticky Price Bar — sits above bottom nav */}
        <StickyPriceBar
          experienceId={experience.id}
          currency={displayCurrency}
          lang={lang as "en" | "he" | "fr"}
          onViewDates={() => {
            trackBookClicked(toProductLike(experience, primaryHotel), "hotel_experience", "mobile_bar");
            setIsSheetOpen(true);
          }}
          footerRef={footerRef}
          hyperguestPropertyId={hyperguestPropertyId || null}
          preferredBoardType={preferredBoard}
          selectedExtrasTotal={selectedExtras.reduce((sum, e) => sum + e.price, 0)}
          minParty={experience.min_party || 2}
          minNights={experience.min_nights || 1}
          availabilityRules={availabilityRules}
        />

        {/* Mobile Booking Sheet */}
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetContent side="bottom" className="h-[85vh] sm:h-[90vh] overflow-y-auto p-0">
            <div className="p-6 space-y-4">
              {availabilityRules.length > 0 && (
                <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 space-y-1.5">
                  <p className="text-xs font-medium flex items-center gap-1.5 text-foreground/80">
                    <span>📅</span>
                    {tPage("experience2Availability")}
                  </p>
                  <ul className="space-y-1">
                    {availabilityRules.map((rule) => {
                      const msg = lang === "he" ? rule.label_he : rule.label;
                      if (!msg) return null;
                      return (
                        <li key={rule.id} className="text-xs text-muted-foreground flex gap-1.5">
                          <span className="text-foreground/40 shrink-0">·</span>
                          <span>{msg}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              {sejour && <StayCreditBadge compact />}
              <BookingPanel2
                experienceId={experience.id}
                experienceTitle={lang === "he" ? experience.title_he || experience.title : experience.title}
                experienceSlug={experience.slug}
                hotelId={primaryHotel?.id || ""}
                hotelName={lang === "he" ? (primaryHotel?.name_he || primaryHotel?.name || "") : (primaryHotel?.name || "")}
                hyperguestPropertyId={hyperguestPropertyId || null}
                // Séjour : petit-déjeuner imposé aussi sur mobile. Package : réglage inchangé (aucune pension transmise).
                {...(sejour ? { preferredBoardType: SEJOUR_BOARD_TYPE } : {})}
                currency={displayCurrency}
                minParty={experience.min_party || 2}
                maxParty={experience.max_party || 4}
                lang={lang as "en" | "he" | "fr"}
                selectedExtras={selectedExtras}
                onToggleExtra={handleToggleExtra}
                availabilityRules={availabilityRules}
                adultsOnly={primaryHotel?.adults_only ?? false}
              />
            </div>
          </SheetContent>
        </Sheet>
      </main>

      <footer ref={footerRef as React.RefObject<HTMLElement>}>
        <LaunchFooter />
      </footer>
    </div>
  );
}

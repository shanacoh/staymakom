import { useEffect, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import ScrollToTop from "@/components/ScrollToTop";
import MobileAppShell from "@/components/MobileAppShell";
import CookieConsent from "@/components/CookieConsent";
import { useCookieConsent } from "@/hooks/useCookieConsent";
import { CurrentProductProvider } from "@/contexts/CurrentProductContext";
import { trackPageViewed, trackUtmCaptured, trackSessionLanded, identifySessionLanded, computeEntrySource } from "@/lib/analytics";
import { rememberVisitSource } from "@/lib/tailorMade/visitSource";
import { whenAmplitudeStarted } from "@/lib/amplitude";
import { cleanUtmFromAddressBar } from "@/lib/cleanUtmFromUrl";
import * as amplitude from "@amplitude/unified";
import { isTrackingStarted, isUntrackedPath } from "@/lib/trackingGuard";
import { Loader2 } from "lucide-react";
import { NewsletterPopup } from "@/components/NewsletterPopup";
import WhatsAppButton from "@/components/WhatsAppButton";
import { isPartnerSpacePath } from "@/lib/partner/logic";

// ── Chemin critique : chargement immédiat ──────────────────────────────────
import IndexV3 from "./pages/IndexV3";
import WinterPause from "./pages/WinterPause";
import { isSitePauseActive } from "@/config/sitePause";
import LaunchExperiences from "./pages/LaunchExperiences";
import Experience2 from "./pages/Experience2";
import Checkout from "./pages/Checkout";
import NotFound from "./pages/NotFound";

// ── Pages publiques secondaires : chargées à la demande ───────────────────
const Index              = lazy(() => import("./pages/Index"));
const LaunchIndex        = lazy(() => import("./pages/LaunchIndex"));
const ComingSoon         = lazy(() => import("./pages/ComingSoon"));
const Category           = lazy(() => import("./pages/Category"));
const Boats              = lazy(() => import("./pages/Boats"));
const Experience         = lazy(() => import("./pages/Experience"));
const HotelOld           = lazy(() => import("./pages/HotelOld"));
const Hotel              = lazy(() => import("./pages/Hotel"));
const Auth               = lazy(() => import("./pages/Auth"));
const Account            = lazy(() => import("./pages/Account"));
const GiftCard           = lazy(() => import("./pages/GiftCard"));
const GiftCardConfirmation = lazy(() => import("./pages/GiftCardConfirmation"));
const Companies          = lazy(() => import("./pages/Companies"));
const Partners           = lazy(() => import("./pages/Partners"));
const PartnerExp         = lazy(() => import("./pages/PartnerExp"));
const PartnerForm        = lazy(() => import("./pages/PartnerForm"));
const Itineraries        = lazy(() => import("./pages/Itineraries"));
const Journal            = lazy(() => import("./pages/Journal"));
const JournalPost        = lazy(() => import("./pages/JournalPost"));
const Contact            = lazy(() => import("./pages/Contact"));
const About              = lazy(() => import("./pages/About"));
const Consulting         = lazy(() => import("./pages/Consulting"));
const Terms              = lazy(() => import("./pages/Terms"));
const Privacy            = lazy(() => import("./pages/Privacy"));
const CancellationPolicy = lazy(() => import("./pages/CancellationPolicy"));
const Cookies            = lazy(() => import("./pages/Cookies"));
const Legal              = lazy(() => import("./pages/Legal"));
const Experiences        = lazy(() => import("./pages/Experiences"));
const Experiences2       = lazy(() => import("./pages/Experiences2"));
const MobileAuthPrompt   = lazy(() => import("./pages/MobileAuthPrompt"));
const BookingConfirmationPage = lazy(() => import("./pages/BookingConfirmationPage"));
const Cart               = lazy(() => import("./pages/Cart"));

// ── Admin (chargé uniquement si connecté admin) ───────────────────────────
const AdminLayout            = lazy(() => import("@/components/admin/AdminLayout").then(m => ({ default: m.AdminLayout })));
const AdminDashboard         = lazy(() => import("./pages/admin/Dashboard"));
const AdminCategories        = lazy(() => import("./pages/admin/Categories"));
const CategoryEditor         = lazy(() => import("./pages/admin/CategoryEditor"));
const AdminHotels2           = lazy(() => import("./pages/admin/Hotels2"));
const AdminExperiences2      = lazy(() => import("./pages/admin/Experiences2"));
const AdminBookings          = lazy(() => import("./pages/admin/Reservations"));
const AdminReservationDetails = lazy(() => import("./pages/admin/ReservationDetails"));
const AdminCustomers         = lazy(() => import("./pages/admin/Customers"));
const AdminJournal           = lazy(() => import("./pages/admin/Journal"));
const JournalEditor          = lazy(() => import("./pages/admin/JournalEditor"));
const JournalArticleEditor   = lazy(() => import("./pages/admin/JournalArticleEditor"));
const JournalAction          = lazy(() => import("./pages/JournalAction"));
const JournalPreview         = lazy(() => import("./pages/JournalPreview"));
const AdminGiftCards         = lazy(() => import("./pages/admin/GiftCards"));
const AdminGiftCardDetails   = lazy(() => import("./pages/admin/GiftCardDetails"));
const AdminSettings          = lazy(() => import("./pages/admin/Settings"));
const AdminLeads             = lazy(() => import("./pages/admin/Leads"));
const AdminFavorites         = lazy(() => import("./pages/admin/Favorites"));
const DiagnosticPage         = lazy(() => import("./pages/admin/DiagnosticPage"));
const HyperGuestDebugPage    = lazy(() => import("./pages/admin/hyperguest/DebugPage"));
const HyperGuestLogsPage     = lazy(() => import("./pages/admin/hyperguest/LogsPage"));
const HyperGuestConfigPage   = lazy(() => import("./pages/admin/hyperguest/ConfigPage"));
const RevolutDebugPage       = lazy(() => import("./pages/admin/revolut/DebugPage"));
const ComingSoonAdmin        = lazy(() => import("./pages/admin/ComingSoon"));
const AdminPromoCodes        = lazy(() => import("./pages/admin/PromoCodes"));
const AdminErrors            = lazy(() => import("./pages/admin/Errors"));
const Celine30                   = lazy(() => import("./pages/Celine30"));
const ItineraireTsfat             = lazy(() => import("./pages/ItineraireTsfat"));
const HappyBirthdayMom             = lazy(() => import("./pages/HappyBirthdayMom"));
const CarrieSafed                = lazy(() => import("./pages/CarrieSafed"));
const ItineraireRebeca           = lazy(() => import("./pages/ItineraireRebeca"));
const ItineraireJade             = lazy(() => import("./pages/ItineraireJade"));
const ItineraireVern             = lazy(() => import("./pages/ItineraireVern"));
const ItineraireGalilee          = lazy(() => import("./pages/ItineraireGalilee"));
const LauraMerMorte              = lazy(() => import("./pages/LauraMerMorte"));
const NP                         = lazy(() => import("./pages/NP"));
const Ilona                      = lazy(() => import("./pages/Ilona"));
const IlonaHotels                = lazy(() => import("./pages/IlonaHotels"));
const DemandeMariage             = lazy(() => import("./pages/DemandeMariage"));
const PropositionSharon          = lazy(() => import("./pages/PropositionSharon"));
const AppartementsTelAviv        = lazy(() => import("./pages/AppartementsTelAviv"));
const EL                         = lazy(() => import("./pages/EL"));
const Vitrine                    = lazy(() => import("./pages/Vitrine"));
const ItineraireChoix            = lazy(() => import("./pages/ItineraireChoix"));
const StandaloneExperience       = lazy(() => import("./pages/StandaloneExperience"));
const StandaloneCheckout         = lazy(() => import("./pages/StandaloneCheckout"));
const StandaloneBookingConfirmation = lazy(() => import("./pages/StandaloneBookingConfirmation"));
const BookingTicket = lazy(() => import("./pages/BookingTicket"));
const PublicReviewForm           = lazy(() => import("./pages/PublicReviewForm"));
const TailorMadeQuestionnaire    = lazy(() => import("./pages/TailorMadeQuestionnaire"));
const AdminStandaloneBookingDetails = lazy(() => import("./pages/admin/StandaloneBookingDetails"));
const AdminBoatExperiences       = lazy(() => import("./pages/admin/BoatExperiences"));
const AdminProviders             = lazy(() => import("./pages/admin/Providers"));
const AdminProviderDetails      = lazy(() => import("./pages/admin/ProviderDetails"));
const AdminBoatsProfitability    = lazy(() => import("./pages/admin/BoatsProfitability"));
const AdminReviews               = lazy(() => import("./pages/admin/Reviews"));
const AdminCatalogue             = lazy(() => import("./pages/admin/Catalogue"));
const AdminCarte                 = lazy(() => import("./pages/admin/Carte"));
const AdminAutomations           = lazy(() => import("./pages/admin/Automations"));
const AdminOfferPlan             = lazy(() => import("./pages/admin/OfferPlan"));
const AdminPartnerProposals      = lazy(() => import("./pages/admin/PartnerProposals"));

// ── Espace partenaire (/partner) : chargé uniquement pour un prestataire ──
const PartnerApp                 = lazy(() => import("./pages/partner/PartnerApp"));

// ── Module Swipe Itinéraire ────────────────────────────────────────────────
const SwipePublic                = lazy(() => import("./pages/swipe/SwipePublic"));
const VoyagePublic                = lazy(() => import("./pages/voyage/VoyagePublic"));
const AdminSwipeDossiers         = lazy(() => import("./pages/admin/swipe/Dossiers"));
const AdminSwipeDossierDetail    = lazy(() => import("./pages/admin/swipe/DossierDetail"));
const AdminSwipeDossierResultats = lazy(() => import("./pages/admin/swipe/DossierResultats"));
const AdminSwipeBibliotheque     = lazy(() => import("./pages/admin/swipe/Bibliotheque"));
const AdminSwipeCategories       = lazy(() => import("./pages/admin/swipe/Categories"));
const AdminDossiersLayout        = lazy(() => import("./pages/admin/dossiers/DossiersLayout"));
const AdminDossierEmptyState     = lazy(() => import("./pages/admin/dossiers/DossierEmptyState"));
const AdminDossierVoyageDetail   = lazy(() => import("./pages/admin/dossiers/DossierVoyageDetail"));

// ── Hotel admin (chargé uniquement si connecté hotel_admin) ───────────────
const HotelAdminLayout       = lazy(() => import("@/components/hotel-admin/HotelAdminLayout").then(m => ({ default: m.HotelAdminLayout })));
const HotelAdminDashboard    = lazy(() => import("./pages/hotel-admin/Dashboard"));
const HotelProperty          = lazy(() => import("./pages/hotel-admin/Property"));
const HotelExperiences       = lazy(() => import("./pages/hotel-admin/Experiences"));
const HotelExtras            = lazy(() => import("./pages/hotel-admin/Extras"));
const HotelExtrasManagement  = lazy(() => import("./pages/hotel-admin/ExtrasManagement"));
const HotelBookings          = lazy(() => import("./pages/hotel-admin/Bookings"));
const HotelBookingDetails    = lazy(() => import("./pages/hotel-admin/BookingDetails"));
const HotelBookingEdit       = lazy(() => import("./pages/hotel-admin/BookingEdit"));
const HotelBilling           = lazy(() => import("./pages/hotel-admin/Billing"));
const HotelReviews           = lazy(() => import("./pages/hotel-admin/Reviews"));
const HotelPaymentInfo       = lazy(() => import("./pages/hotel-admin/PaymentInfo"));
const HotelContact           = lazy(() => import("./pages/hotel-admin/Contact"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Détection automatique du domaine custom vs preview Lovable
const isCustomDomain = () => !window.location.hostname.includes('lovable.app');

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
  </div>
);

const AppContent = () => {
  const location = useLocation();
  const { showBanner, acceptCookies, declineCookies } = useCookieConsent();

  useEffect(() => {
    // Back-office (/admin, /hotel-admin) : Amplitude se met en pause, y compris ses clics automatiques.
    if (isTrackingStarted()) amplitude.setOptOut(isUntrackedPath(location.pathname));
    trackPageViewed(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    rememberVisitSource();
    if (sessionStorage.getItem("staymakom_session_landed")) return;
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source") || undefined;
    const utmMedium = params.get("utm_medium") || undefined;
    const utmCampaign = params.get("utm_campaign") || undefined;
    const utmContent = params.get("utm_content") || undefined;
    const utmTerm = params.get("utm_term") || undefined;
    const referrer = document.referrer || "";
    const entrySource = computeEntrySource(utmSource, referrer);
    try {
      sessionStorage.setItem("staymakom_entry_source", entrySource);
      // UTM de l'arrivée, gardés toute la visite : joints à chaque événement jusqu'à la réservation.
      sessionStorage.setItem(
        "staymakom_utm",
        JSON.stringify({ utm_source: utmSource, utm_medium: utmMedium, utm_campaign: utmCampaign, utm_content: utmContent, utm_term: utmTerm })
      );
    } catch {}
    trackSessionLanded({
      landingPage: window.location.pathname,
      referrer,
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      utmTerm,
    });
    identifySessionLanded({
      firstTouchSource: entrySource,
      firstTouchMedium: utmMedium,
      firstTouchCampaign: utmCampaign,
      firstLandingPage: window.location.pathname,
      lastTouchSource: entrySource,
    });
    sessionStorage.setItem("staymakom_session_landed", "1");
  }, []);

  useEffect(() => {
    if (sessionStorage.getItem("staymakom_utm_tracked")) return;
    const params = new URLSearchParams(window.location.search);
    const source = params.get("utm_source") || undefined;
    const medium = params.get("utm_medium") || undefined;
    const campaign = params.get("utm_campaign") || undefined;
    const content = params.get("utm_content") || undefined;
    const term = params.get("utm_term") || undefined;
    if (source || medium || campaign || content || term) {
      trackUtmCaptured({ source, medium, campaign, content, term });
      sessionStorage.setItem("staymakom_utm_tracked", "1");
    }
  }, []);

  // Doit rester APRÈS les deux lectures des utm ci-dessus : une fois Amplitude démarré
  // (il lit aussi l'adresse de son côté), on retire les utm_* de la barre d'adresse.
  // Les utm restent mémorisés pour toute la visite (staymakom_utm, source de la visite).
  useEffect(() => {
    whenAmplitudeStarted().then(cleanUtmFromAddressBar);
  }, []);

  return (
    <CurrentProductProvider>
      <MobileAppShell />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Depuis 2026-06-28 : la racine pointe sur IndexV3 (nouvelle home).
              /v3 redirige vers / pour compatibilité avec les anciens liens.
              /launch reste accessible pour l'ancienne LaunchIndex. */}
          {/* Pause "offre d'hiver" : tant qu'elle est active (voir src/config/sitePause.ts),
              la racine affiche la page d'attente et la vraie home reste visible sur /v3. */}
          <Route path="/" element={isSitePauseActive() ? <WinterPause /> : <IndexV3 />} />
          <Route path="/coming-soon" element={<ComingSoon />} />
          <Route path="/home" element={<Index />} />
          <Route path="/v3" element={isSitePauseActive() ? <IndexV3 /> : <Navigate to="/" replace />} />
          <Route path="/vitrine" element={<Vitrine />} />
          <Route path="/votre-itineraire" element={<ItineraireChoix />} />
          <Route path="/launch" element={<LaunchIndex />} />
          <Route path="/launch/experiences" element={<LaunchExperiences />} />
          <Route path="/mobile-login" element={<MobileAuthPrompt />} />
          <Route path="/auth" element={<Auth />} />
          {/* /gift-card : achat de carte cadeau ouvert à tous, connecté ou non (Shana 09/12/2026).
              La carte n'est utilisable qu'une fois le paiement Revolut confirmé par le serveur. */}
          <Route path="/gift-card" element={<GiftCard />} />
          <Route path="/gift-card/confirmation" element={<GiftCardConfirmation />} />
          <Route path="/companies" element={<Companies />} />
          <Route path="/corporate" element={<Companies />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/Celine30" element={<Celine30 />} />
          <Route path="/itineraire-tsfat" element={<ItineraireTsfat />} />
          <Route path="/happy-birthday-mom" element={<HappyBirthdayMom />} />
          <Route path="/carrie-safed" element={<CarrieSafed />} />
          <Route path="/rebeca" element={<ItineraireRebeca />} />
          <Route path="/jade" element={<ItineraireJade />} />
          <Route path="/vern" element={<ItineraireVern />} />
          <Route path="/galilee" element={<ItineraireGalilee />} />
          <Route path="/laura-mer-morte" element={<LauraMerMorte />} />
          <Route path="/NP" element={<NP />} />
          <Route path="/ilona" element={<Ilona />} />
          <Route path="/ilona-hotels" element={<IlonaHotels />} />
          <Route path="/proposal" element={<DemandeMariage />} />
          <Route path="/sharon" element={<PropositionSharon />} />
          <Route path="/appartements-tel-aviv" element={<AppartementsTelAviv />} />
          <Route path="/EL" element={<EL />} />
          <Route path="/partner-exp" element={<PartnerExp />} />
          <Route path="/partner-form" element={<PartnerForm />} />
          <Route path="/itineraries-AJ" element={<Itineraries />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/journal/:slug" element={<JournalPost />} />
          {/* Lien « Rejeter » de l'email quotidien du Journal (page privée, jeton à usage unique). */}
          <Route path="/journal-action" element={<JournalAction />} />
          <Route path="/journal-action/apercu" element={<JournalPreview />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="/consulting" element={<Consulting />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/cancellation-policy" element={<CancellationPolicy />} />
          <Route path="/cookies" element={<Cookies />} />
          <Route path="/legal" element={<Legal />} />
          <Route path="/experiences" element={<Experiences2 />} />
          <Route path="/experiences2" element={<Experiences2 />} />
          <Route path="/experiences-old" element={<Experiences />} />
          <Route path="/category/:slug" element={<Category />} />
          <Route path="/experience/:slug" element={<Experience2 />} />
          <Route path="/experience2/:slug" element={<Experience2 />} />
          <Route path="/experience-old/:slug" element={<Experience />} />
          <Route path="/hotel/:slug" element={<Hotel />} />
          <Route path="/hotels/:slug" element={<Hotel />} />
          <Route path="/hotel-old/:slug" element={<HotelOld />} />
          <Route path="/booking/confirmation/:token" element={<BookingConfirmationPage />} />
          <Route path="/standalone-experience/:slug" element={<StandaloneExperience />} />
          <Route path="/boat" element={<Boats />} />
          <Route path="/boat/:slug" element={<StandaloneExperience />} />
          <Route path="/standalone-checkout" element={<StandaloneCheckout />} />
          <Route path="/standalone-booking/confirmation/:token" element={<StandaloneBookingConfirmation />} />
          <Route path="/billet/:token" element={<BookingTicket />} />
          <Route path="/avis/:token" element={<PublicReviewForm />} />
          <Route path="/tailor-questionnaire/:token" element={<TailorMadeQuestionnaire />} />
          <Route path="/swipe/:token" element={<SwipePublic />} />
          <Route path="/voyage/:token" element={<VoyagePublic />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/cart" element={<Cart />} />
          <Route
            path="/account"
            element={
              <ProtectedRoute allowedRoles={["customer", "admin", "hotel_admin"]}>
                <Account />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="categories/new" element={<CategoryEditor />} />
            <Route path="categories/edit/:id" element={<CategoryEditor />} />
            {/* Principal = V2 */}
            <Route path="hotels2" element={<AdminHotels2 />} />
            <Route path="hotels2/new" element={<AdminHotels2 key="new" />} />
            <Route path="hotels2/edit/:hotelId" element={<AdminHotels2 key="edit" />} />
            <Route path="offre" element={<AdminOfferPlan />} />
            <Route path="experiences2" element={<AdminExperiences2 />} />
            <Route path="experiences2/new" element={<AdminExperiences2 key="new" />} />
            <Route path="experiences2/edit/:experienceId" element={<AdminExperiences2 key="edit" />} />
            <Route path="experiences2/standalone/new" element={<AdminExperiences2 key="standalone-new" />} />
            <Route path="experiences2/standalone/edit/:experienceId" element={<AdminExperiences2 key="standalone-edit" />} />
            {/* Legacy routes → redirigées vers V2 */}
            <Route path="hotels" element={<AdminHotels2 />} />
            <Route path="hotels/new" element={<AdminHotels2 key="new" />} />
            <Route path="hotels/edit/:hotelId" element={<AdminHotels2 key="edit" />} />
            <Route path="experiences" element={<AdminExperiences2 />} />
            <Route path="experiences/new" element={<AdminExperiences2 key="new" />} />
            <Route path="experiences/edit/:experienceId" element={<AdminExperiences2 key="edit" />} />
            <Route path="bookings" element={<AdminBookings />} />
            {/* Anciennes URLs fusionnées dans la page Réservations unique — redirections
                gardées car plusieurs edge functions envoient des liens en dur vers elles. */}
            <Route path="reservations" element={<Navigate to="/admin/bookings" replace />} />
            <Route path="standalone-bookings" element={<Navigate to="/admin/bookings?tab=experiences" replace />} />
            <Route path="standalone-bookings/grid" element={<Navigate to="/admin/bookings?tab=experiences" replace />} />
            <Route path="reservations/:bookingId" element={<AdminReservationDetails />} />
            <Route path="standalone-bookings/:bookingId" element={<AdminStandaloneBookingDetails />} />
            {/* Liste et demandes bateaux : désormais dans Expériences (onglet Bateaux) et Réservations (filtre Bateaux). */}
            <Route path="boats" element={<Navigate to="/admin/experiences2?tab=boats" replace />} />
            <Route path="boats/new" element={<AdminBoatExperiences />} />
            <Route path="boats/edit/:experienceId" element={<AdminBoatExperiences />} />
            <Route path="boats/requests" element={<Navigate to="/admin/bookings?tab=experiences&boats=1&requests=1" replace />} />
            <Route path="gift-cards" element={<AdminGiftCards />} />
            <Route path="gift-cards/:id" element={<AdminGiftCardDetails />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="journal" element={<AdminJournal />} />
            <Route path="journal/new" element={<JournalEditor />} />
            <Route path="journal/edit/:id" element={<JournalEditor />} />
            <Route path="journal/article/:id" element={<JournalArticleEditor />} />
            <Route path="leads" element={<AdminLeads />} />
            <Route path="favorites" element={<AdminFavorites />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="diagnostic" element={<DiagnosticPage />} />
            <Route path="hyperguest/debug" element={<HyperGuestDebugPage />} />
            <Route path="hyperguest/logs" element={<HyperGuestLogsPage />} />
            <Route path="hyperguest/config" element={<HyperGuestConfigPage />} />
            <Route path="revolut/debug" element={<RevolutDebugPage />} />
            <Route path="dossiers" element={<AdminDossiersLayout />}>
              <Route index element={<AdminDossierEmptyState />} />
              <Route path=":dossierId" element={<AdminDossierVoyageDetail />} />
            </Route>
            {/* Anciennes routes du module swipe : conservées en lecture, non reliées au menu
                (leur contenu a été repris dans "Dossiers" et le Catalogue, chantier Dossier de voyage) */}
            <Route path="swipe/dossiers" element={<AdminSwipeDossiers />} />
            <Route path="swipe/dossiers/:dossierId" element={<AdminSwipeDossierDetail />} />
            <Route path="swipe/dossiers/:dossierId/resultats" element={<AdminSwipeDossierResultats />} />
            <Route path="swipe/bibliotheque" element={<AdminSwipeBibliotheque />} />
            <Route path="swipe/categories" element={<AdminSwipeCategories />} />
            <Route path="automations" element={<AdminAutomations />} />
            {/* Charpente de navigation : écrans pas encore construits, en attendant leur tour */}
            <Route path="carte" element={<AdminCarte />} />
            <Route path="catalogue" element={<AdminCatalogue />} />
            <Route path="partenaires" element={<AdminProviders />} />
            {/* Ancienne adresse de la liste des prestataires */}
            <Route path="partenaires/experiences" element={<Navigate to="/admin/partenaires" replace />} />
            <Route path="partenaires/propositions" element={<AdminPartnerProposals />} />
            <Route path="partenaires/:providerId" element={<AdminProviderDetails />} />
            <Route path="rentabilite/bateaux" element={<AdminBoatsProfitability />} />
            <Route path="avis" element={<AdminReviews />} />
            <Route path="promo" element={<AdminPromoCodes />} />
            <Route path="errors" element={<AdminErrors />} />
            <Route path="headquarter/sales" element={<ComingSoonAdmin title="Sales" />} />
            <Route path="headquarter/marketing" element={<ComingSoonAdmin title="Marketing" />} />
            <Route path="headquarter/operation" element={<ComingSoonAdmin title="Operation" />} />
          </Route>
          <Route
            path="/hotel-admin"
            element={
              <ProtectedRoute allowedRoles={["hotel_admin"]}>
                <HotelAdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<HotelAdminDashboard />} />
            <Route path="property" element={<HotelProperty />} />
            <Route path="experiences" element={<HotelExperiences />} />
            <Route path="bookings" element={<HotelBookings />} />
            <Route path="bookings/:bookingId" element={<HotelBookingDetails />} />
            <Route path="bookings/edit/:bookingId" element={<HotelBookingEdit />} />
            <Route path="extras" element={<HotelExtras />} />
            <Route path="extras-management" element={<HotelExtrasManagement />} />
            <Route path="billing" element={<HotelBilling />} />
            <Route path="reviews" element={<HotelReviews />} />
            <Route path="payment-info" element={<HotelPaymentInfo />} />
            <Route path="contact" element={<HotelContact />} />
          </Route>
          {/* Espace partenaire : il gère lui-même la connexion par lien et vérifie qui est là.
              Aucune de ses données ne passe par les pages du site ni par le back-office. */}
          <Route path="/partner/*" element={<PartnerApp />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

      {showBanner && !isPartnerSpacePath(location.pathname) && !location.pathname.startsWith("/billet/") && (
        <CookieConsent onAccept={acceptCookies} onDecline={declineCookies} />
      )}
      <NewsletterPopup />
      <WhatsAppButton />
    </CurrentProductProvider>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <AuthProvider>
            <CurrencyProvider>
              <AppContent />
            </CurrencyProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;

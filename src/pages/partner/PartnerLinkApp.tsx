// L'espace partenaire ouvert par le lien personnel (/partner/link/<jeton>), sans compte : l'accueil à
// quatre bulles (découvrir, chiffres, fiche, contrat) et les écrans qu'elles ouvrent. Il permet de voir
// sa fiche, confirmer ou proposer une modification, remplir ce qu'on lui demande, et lire son contrat.
// Signer demande un code reçu par email, qui ouvre une vraie session (la base le garantit : le lien
// seul ne signe pas et n'ouvre ni réservations ni revenus).

import { lazy, Suspense, useEffect, useMemo } from "react";
import { Navigate, Outlet, Route, Routes, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageLoader } from "@/components/partner/ui";
import { PartnerShell } from "@/components/partner/PartnerShell";
import { goliveKeys, linkAccess, PartnerAccessContext } from "@/lib/partner/access";
import { usePartner } from "@/lib/partner/context";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import type { PartnerSession } from "@/lib/partner/types";

const WelcomeHome = lazy(() => import("./welcome/WelcomeHome"));
const DiscoverPage = lazy(() => import("./welcome/DiscoverPage"));
const NumbersPage = lazy(() => import("./welcome/NumbersPage"));
const ListingsPage = lazy(() => import("./welcome/ListingsPage"));
const ContractPage = lazy(() => import("./welcome/ContractPage"));
const PartnerListingPage = lazy(() => import("./golive/PartnerListingPage"));
const PartnerRulesPage = lazy(() => import("./golive/PartnerRulesPage"));
const PartnerPracticalPage = lazy(() => import("./golive/PartnerPracticalPage"));
const PartnerAvailabilityPage = lazy(() => import("./golive/PartnerAvailabilityPage"));

/** Les écrans derrière les bulles gardent l'en-tête de l'espace. */
function ShellLayout() {
  return (
    <PartnerShell linkMode>
      <Outlet />
    </PartnerShell>
  );
}

/**
 * `onSession` remonte la session du lien au parent (langue, contexte), qui la fournit ensuite aux
 * écrans comme pour un compte.
 */
export default function PartnerLinkApp({ onSession }: { onSession: (session: PartnerSession | null) => void }) {
  const { token = "" } = useParams();
  const access = useMemo(() => linkAccess(token), [token]);
  const { t, lang, session } = usePartner();
  const query = useQuery({
    queryKey: goliveKeys.session(access.scope),
    queryFn: access.session,
    retry: false,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    onSession(query.data ?? null);
  }, [query.data, onSession]);

  if (query.isLoading || (query.data && !session)) return <PageLoader label={t.loading} />;
  if (query.error || !query.data) {
    const g = GOLIVE_TEXTS[lang];
    return (
      <div className="mx-auto max-w-md space-y-3 px-5 py-16 text-center">
        <h1 className="text-base font-bold text-neutral-900">{g.linkInvalidTitle}</h1>
        <p className="text-sm leading-relaxed text-neutral-600">{g.linkInvalidText}</p>
      </div>
    );
  }

  return (
    <PartnerAccessContext.Provider value={access}>
      <Suspense fallback={<PageLoader label={t.loading} />}>
        <Routes>
          <Route index element={<WelcomeHome />} />
          <Route element={<ShellLayout />}>
            <Route path="discover" element={<DiscoverPage />} />
            <Route path="numbers" element={<NumbersPage />} />
            <Route path="listings" element={<ListingsPage />} />
            <Route path="contract" element={<ContractPage token={token} />} />
            <Route path="listing/:kind/:id" element={<PartnerListingPage />} />
            <Route path="rules/:id" element={<PartnerRulesPage />} />
            <Route path="practical/:id" element={<PartnerPracticalPage />} />
            <Route path="availability/:id" element={<PartnerAvailabilityPage />} />
          </Route>
          <Route path="*" element={<Navigate to={access.base} replace />} />
        </Routes>
      </Suspense>
    </PartnerAccessContext.Provider>
  );
}

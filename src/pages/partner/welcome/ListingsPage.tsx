// « Mes fiches » : les fiches de la proposition. Une seule fiche : on l'ouvre directement.

import { Link, Navigate } from "react-router-dom";
import heroDefault from "@/assets/hero-road-desert.jpg";
import { Empty, PageLoader, Pill } from "@/components/partner/ui";
import { resizedImageUrl } from "@/lib/imageUrl";
import { usePartnerAccess } from "@/lib/partner/access";
import { usePartner } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { displayText } from "@/lib/partner/logic";
import { useOffer } from "@/lib/partner/useOffer";
import { BackLink } from "./BackLink";

export default function ListingsPage() {
  const { t: base, lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const access = usePartnerAccess();
  const offer = useOffer();

  if (offer.isLoading) return <PageLoader label={base.loading} />;
  const items = offer.data?.items ?? [];
  if (items.length === 1) return <Navigate to={`${access.base}/listing/${items[0].kind}/${items[0].id}`} replace />;

  return (
    <div className="space-y-4">
      <BackLink />
      <h1 className="text-[24px] font-bold text-neutral-900">{t.listingsTitle}</h1>
      {offer.isError ? (
        <Empty>{base.errorGeneric}</Empty>
      ) : items.length === 0 ? (
        <Empty>{t.noListing}</Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`${access.base}/listing/${item.kind}/${item.id}`} className="block overflow-hidden rounded-[18px] border border-[#E8E0D4] bg-white hover:border-neutral-400">
                <img src={resizedImageUrl(item.image, 800) ?? heroDefault} alt="" className="aspect-[3/2] w-full object-cover" />
                <span className="flex items-center justify-between gap-3 p-4">
                  <span className="text-[15px] font-bold text-neutral-900">{displayText(item as unknown as Record<string, unknown>, "title", lang)}</span>
                  <Pill tone={item.reviewed ? "strong" : "neutral"}>{item.reviewed ? t.stateReviewed : t.stateToReview}</Pill>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { usePartnerAccess } from "@/lib/partner/access";
import { usePartner } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";

/** Retour aux bulles. */
export function BackLink() {
  const { lang } = usePartner();
  const access = usePartnerAccess();
  return (
    <Link to={access.base} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-600">
      <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden /> {WELCOME_TEXTS[lang].back}
    </Link>
  );
}

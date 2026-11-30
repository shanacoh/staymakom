// « Mon contrat » depuis le lien : lecture libre, puis signature (infos légales, signature au doigt, code
// reçu par email). Une fois signé : confirmation et entrée dans l'espace.

import { Link } from "react-router-dom";
import { ContractSign } from "@/components/partner/golive/ContractSign";
import { Notice } from "@/components/partner/ui";
import { useAuth } from "@/contexts/AuthContext";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { BackLink } from "./BackLink";

export default function ContractPage({ token }: { token: string }) {
  const { lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const session = usePartnerSession();
  const { user, role } = useAuth();

  if (!session.terms.must_accept) {
    const to = user && role !== "admin" ? "/partner" : `/partner/login${session.provider.email ? `?email=${encodeURIComponent(session.provider.email)}` : ""}`;
    return (
      <div className="space-y-6">
        <BackLink />
        <section className="space-y-4 rounded-[18px] bg-neutral-900 px-6 py-12 text-center text-cream">
          <h1 className="text-[28px] font-bold leading-tight text-cream">{t.signedTitle}</h1>
          <p className="mx-auto max-w-[480px] text-[14px] leading-relaxed text-[#CFC8BB]">{t.signedText}</p>
          <Link to={to} className="inline-flex min-h-[48px] items-center rounded-full bg-brand px-7 text-[14px] font-semibold text-white hover:bg-brand-hover">
            {t.enterSpace}
          </Link>
        </section>
      </div>
    );
  }

  const adminPreview = role === "admin";
  return (
    <div className="space-y-4">
      <BackLink />
      {adminPreview && <Notice tone="urgent">{t.adminPreview}</Notice>}
      <ContractSign linkToken={token} signingDisabled={adminPreview} />
    </div>
  );
}

// « Mon contrat » depuis le lien : lecture libre, puis signature (infos légales, signature au doigt, code
// reçu par email). Une fois signé : confirmation et entrée dans l'espace.

import { Link, useNavigate } from "react-router-dom";
import { ContractSign } from "@/components/partner/golive/ContractSign";
import { PasswordForm } from "@/components/partner/PasswordForm";
import { Notice } from "@/components/partner/ui";
import { useAuth } from "@/contexts/AuthContext";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { hasPartnerPassword } from "@/lib/partner/api";
import { ACCESS_TEXTS } from "@/lib/partner/i18n-access";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { BackLink } from "./BackLink";

export default function ContractPage({ token }: { token: string }) {
  const { lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const session = usePartnerSession();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const a = ACCESS_TEXTS[lang];

  if (!session.terms.must_accept) {
    // /partner ouvre directement l'espace s'il est connecté, sinon la page de connexion.
    const to = `/partner${session.provider.email ? `?email=${encodeURIComponent(session.provider.email)}` : ""}`;
    const choosePassword = !!user && role !== "admin" && !hasPartnerPassword(user);
    return (
      <div className="space-y-6">
        <BackLink />
        <section className="space-y-4 rounded-[18px] bg-neutral-900 px-6 py-12 text-center text-cream">
          <h1 className="text-[28px] font-bold leading-tight text-cream">{t.signedTitle}</h1>
          <p className="mx-auto max-w-[480px] text-[14px] leading-relaxed text-[#CFC8BB]">{t.signedText}</p>
          {!choosePassword && <Link to={to} className="inline-flex min-h-[48px] items-center rounded-full bg-brand px-7 text-[14px] font-semibold text-white hover:bg-brand-hover">
            {t.enterSpace}
          </Link>}
        </section>
        {choosePassword && (
          <section className="space-y-4 rounded-[18px] border border-[#E8E0D4] bg-white p-6">
            <div className="space-y-1">
              <h2 className="text-[20px] font-bold text-neutral-900">{a.createTitle}</h2>
              <p className="text-[14px] leading-relaxed text-neutral-600">{a.createText}</p>
            </div>
            <PasswordForm email={user?.email} submitLabel={a.create} onDone={() => navigate("/partner")} />
            <Link to="/partner" className="block text-center text-[13px] text-neutral-500 underline underline-offset-4">
              {a.later}
            </Link>
          </section>
        )}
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

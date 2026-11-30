// Signature du contrat (/partner/sign) pour un partenaire connecté : première signature, nouvelle
// version publiée, ou commission modifiée. Le même écran que depuis le lien, sans le code. Tant que
// l'équipe n'a pas saisi la commission, on lit mais on ne signe pas.

import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { QuietButton } from "@/components/partner/ui";
import { ContractSign } from "@/components/partner/golive/ContractSign";
import { LanguageSwitch, PartnerBrand } from "@/components/partner/PartnerShell";
import { usePartner } from "@/lib/partner/context";

export default function PartnerOnboarding() {
  const { t } = usePartner();
  const { signOut } = useAuth();

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-5">
      <div className="mb-6 flex items-center justify-between">
        <PartnerBrand />
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <QuietButton className="min-h-9 px-3 text-[13px]" onClick={() => signOut()}>
            {t.logout}
          </QuietButton>
        </div>
      </div>
      <Link to="/partner" className="mb-4 inline-block text-[13px] font-medium text-neutral-600 underline underline-offset-4">
        {t.tabHome}
      </Link>
      <ContractSign />
    </div>
  );
}

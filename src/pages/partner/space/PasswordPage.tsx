// Choisir ou changer son mot de passe (compte connecté).

import { useNavigate } from "react-router-dom";
import { PasswordForm } from "@/components/partner/PasswordForm";
import { Panel, ScreenBar } from "@/components/partner/space/parts";
import { useAuth } from "@/contexts/AuthContext";
import { hasPartnerPassword } from "@/lib/partner/api";
import { usePartner } from "@/lib/partner/context";
import { ACCESS_TEXTS } from "@/lib/partner/i18n-access";

export default function PasswordPage() {
  const { lang } = usePartner();
  const t = ACCESS_TEXTS[lang];
  const { user } = useAuth();
  const navigate = useNavigate();
  const already = hasPartnerPassword(user);
  return (
    <div className="space-y-5">
      <div>
        <ScreenBar title={t.password} />
        <h1 className="text-[26px] font-bold leading-tight text-neutral-900">{already ? t.changeTitle : t.createTitle}</h1>
        {!already && <p className="mt-1 text-[15px] leading-relaxed text-neutral-600">{t.createText}</p>}
      </div>
      <Panel>
        <PasswordForm email={user?.email} submitLabel={t.save} onDone={() => navigate("/partner")} />
      </Panel>
    </div>
  );
}

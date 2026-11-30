// Choisir (ou changer) son mot de passe, une fois connecté. Le service de connexion l'enregistre chiffré :
// ni l'équipe ni la base de STAYMAKOM ne peuvent le lire.

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Notice, PrimaryButton, TextField } from "@/components/partner/ui";
import { PARTNER_PASSWORD_MIN, setPartnerPassword } from "@/lib/partner/api";
import { usePartner } from "@/lib/partner/context";
import { ACCESS_TEXTS } from "@/lib/partner/i18n-access";

export function PasswordForm({ email, submitLabel, onDone }: { email?: string | null; submitLabel: string; onDone: () => void }) {
  const { lang } = usePartner();
  const t = ACCESS_TEXTS[lang];
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await setPartnerPassword(password);
      toast.success(t.saved);
      onDone();
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      setError(code === "weak_password" ? t.weak : code === "same_password" ? t.same : t.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-3 text-start" onSubmit={save}>
      {/* Pour que le téléphone propose d'enregistrer l'email avec le mot de passe. */}
      <input type="email" autoComplete="username" value={email ?? ""} readOnly hidden />
      <div className="relative">
        <TextField
          label={t.newPassword}
          hint={t.rule}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          dir="ltr"
          minLength={PARTNER_PASSWORD_MIN}
          className="pe-20 py-2.5"
          value={password}
          onChange={setPassword}
        />
        <button type="button" onClick={() => setVisible((v) => !v)} className="absolute end-3 top-[30px] text-[12px] font-medium text-neutral-600 underline underline-offset-4">
          {visible ? t.hide : t.show}
        </button>
      </div>
      {error && <Notice tone="urgent">{error}</Notice>}
      <PrimaryButton type="submit" className="sm:w-full" busy={busy} disabled={password.length < PARTNER_PASSWORD_MIN}>
        {submitLabel}
      </PrimaryButton>
    </form>
  );
}

// Connexion à l'espace partenaire. On reste ensuite connecté sur l'appareil.
//  - D'habitude : email + mot de passe.
//  - Première visite ou mot de passe oublié : un code reçu par email.
//  - Avec le jeton du lien reçu (`?token_hash=`) : un bouton « Entrer dans mon espace ». Le jeton n'est
//    échangé contre une session qu'à ce clic, pour qu'un aperçu de lien ne le consomme pas.

import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, Hint, Notice, PrimaryButton, TextField } from "@/components/partner/ui";
import { LanguageSwitch, PartnerBrand } from "@/components/partner/PartnerShell";
import { requestPartnerLoginLink, signInWithPartnerCode, signInWithPartnerPassword, signInWithPartnerToken } from "@/lib/partner/api";
import { usePartner } from "@/lib/partner/context";
import { ACCESS_TEXTS } from "@/lib/partner/i18n-access";

export default function PartnerLogin() {
  const { t: base, lang } = usePartner();
  const t = ACCESS_TEXTS[lang];
  const [searchParams, setSearchParams] = useSearchParams();
  const tokenHash = searchParams.get("token_hash");

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"password" | "code">("password");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // La session ouverte, l'espace s'affiche tout seul (l'écran parent suit l'état de connexion).
  const run = async (action: () => Promise<void>, onError: (e: unknown) => string) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(onError(e));
    } finally {
      setBusy(false);
    }
  };

  const enterWithToken = () =>
    run(
      () => signInWithPartnerToken(tokenHash!),
      () => {
        setSearchParams(
          (previous) => {
            const next = new URLSearchParams(previous);
            next.delete("token_hash");
            return next;
          },
          { replace: true },
        );
        return base.loginTokenExpired;
      },
    );

  const enterWithPassword = (event: FormEvent) => {
    event.preventDefault();
    void run(
      () => signInWithPartnerPassword(email.trim(), password),
      (e) => ((e as { status?: number }).status === 429 ? t.tooMany : t.wrong),
    );
  };

  const sendCode = () => {
    if (!email.includes("@")) {
      setError(t.emailFirst);
      return;
    }
    void run(
      async () => {
        await requestPartnerLoginLink(email.trim());
        setStep("code");
      },
      () => base.errorGeneric,
    );
  };

  const enterWithCode = (event: FormEvent) => {
    event.preventDefault();
    void run(
      () => signInWithPartnerCode(email.trim().toLowerCase(), code),
      () => t.codeWrong,
    );
  };

  const link = "text-start text-[13px] text-neutral-600 underline underline-offset-4";

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-6">
      <div className="flex items-center justify-between">
        <PartnerBrand />
        <LanguageSwitch />
      </div>

      <div className="flex flex-1 flex-col justify-center py-10">
        <Card className="space-y-5 p-6">
          {tokenHash ? (
            <>
              <div className="space-y-2">
                <h1 className="text-[20px] font-bold tracking-tight text-neutral-900">{base.loginTokenTitle}</h1>
                <Hint>{base.loginTokenIntro}</Hint>
              </div>
              <PrimaryButton className="sm:w-full" busy={busy} onClick={enterWithToken}>
                {base.loginTokenButton}
              </PrimaryButton>
            </>
          ) : step === "password" ? (
            <form className="space-y-4" onSubmit={enterWithPassword}>
              <div className="space-y-2">
                <h1 className="text-[20px] font-bold tracking-tight text-neutral-900">{t.title}</h1>
                <Hint>{t.intro}</Hint>
              </div>
              {error && <Notice tone="urgent">{error}</Notice>}
              <TextField label={t.email} type="email" inputMode="email" autoComplete="username" dir="ltr" required className="py-2.5" value={email} onChange={setEmail} />
              <TextField label={t.password} type="password" autoComplete="current-password" dir="ltr" required className="py-2.5" value={password} onChange={setPassword} />
              <PrimaryButton type="submit" className="sm:w-full" busy={busy}>
                {t.enter}
              </PrimaryButton>
              <button type="button" disabled={busy} onClick={sendCode} className={link}>
                {t.forgot}
              </button>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={enterWithCode}>
              <div className="space-y-2">
                <h1 className="text-[20px] font-bold tracking-tight text-neutral-900">{t.codeTitle}</h1>
                <Hint>{t.codeSent(email.trim())}</Hint>
              </div>
              {error && <Notice tone="urgent">{error}</Notice>}
              <TextField
                label={t.code}
                inputMode="numeric"
                autoComplete="one-time-code"
                dir="ltr"
                autoFocus
                maxLength={10}
                className="py-3 text-center text-[22px] font-bold tracking-[0.3em]"
                value={code}
                onChange={(value) => setCode(value.replace(/\D/g, ""))}
              />
              <PrimaryButton type="submit" className="sm:w-full" busy={busy} disabled={code.length < 6}>
                {t.codeEnter}
              </PrimaryButton>
              <div className="flex flex-col gap-2">
                <button type="button" disabled={busy} onClick={sendCode} className={link}>
                  {t.resend}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("password");
                    setCode("");
                    setError(null);
                  }}
                  className={link}
                >
                  {t.backToPassword}
                </button>
              </div>
            </form>
          )}
        </Card>
        <p className="mt-6 text-center text-[12px] text-neutral-500">{base.team}</p>
      </div>
    </div>
  );
}

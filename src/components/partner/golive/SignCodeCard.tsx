// La dernière étape de la signature depuis le lien : un code à usage unique reçu par email, échangé
// contre une vraie session (c'est elle qui signe, pas le lien).

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Card, Hint, Notice, PrimaryButton, SectionTitle, TextField } from "@/components/partner/ui";
import { WHATSAPP_NUMBER } from "@/constants/whatsapp";
import { teamWhatsappUrl } from "@/lib/partner/golive";
import { requestPartnerSignCode, signInWithPartnerCode } from "@/lib/partner/api";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";

interface Props {
  token: string;
  /** Signer, une fois le code accepté. */
  onVerified: () => Promise<void>;
}

export function SignCodeCard({ token, onVerified }: Props) {
  const { lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const session = usePartnerSession();
  const [typedEmail, setTypedEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [needsEmail, setNeedsEmail] = useState(!session.provider.email);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const started = useRef(false);

  const send = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await requestPartnerSignCode({ token, email: typedEmail, lang });
      if (result.email) {
        setSentTo(result.email);
        setNeedsEmail(false);
        if (result.already_sent) setMessage(t.codeWait);
      } else if (result.error === "email_required") {
        setNeedsEmail(true);
      } else if (result.error === "not_sent" || result.error === "internal") {
        setMessage(t.codeNotSent);
      } else {
        setMessage(t.codeRefused);
      }
    } catch {
      setMessage(t.codeNotSent);
    } finally {
      setBusy(false);
    }
  };

  // Email déjà connu : le code part tout de suite, une seule fois.
  useEffect(() => {
    if (started.current || needsEmail) return;
    started.current = true;
    void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    if (!sentTo) return;
    setBusy(true);
    setMessage(null);
    try {
      await signInWithPartnerCode(sentTo, code.trim());
    } catch {
      setMessage(t.codeWrong);
      setBusy(false);
      return;
    }
    await onVerified();
    setBusy(false);
  };

  return (
    <Card className="space-y-3 border-neutral-900">
      <SectionTitle>{t.codeTitle}</SectionTitle>
      {sentTo ? (
        <form className="space-y-3" onSubmit={verify}>
          <Hint>{t.codeSent(sentTo)}</Hint>
          <TextField
            label={t.code}
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            autoFocus
            value={code}
            onChange={(value) => setCode(value.replace(/\s/g, ""))}
          />
          <PrimaryButton type="submit" busy={busy} disabled={code.trim().length < 6}>
            {t.codeValidate}
          </PrimaryButton>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-neutral-500">
            <button type="button" disabled={busy} onClick={send} className="underline underline-offset-4">
              {t.codeResend}
            </button>
            <a href={teamWhatsappUrl(WHATSAPP_NUMBER, session.provider.name)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
              {t.codeWrongAddress}
            </a>
          </div>
        </form>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          {needsEmail && (
            <>
              <Hint>{t.codeAskEmail}</Hint>
              <TextField label={t.email} type="email" autoComplete="email" dir="ltr" value={typedEmail} onChange={setTypedEmail} />
            </>
          )}
          <PrimaryButton type="submit" busy={busy} disabled={needsEmail && !typedEmail.includes("@")}>
            {t.codeSend}
          </PrimaryButton>
        </form>
      )}
      {message && <Notice>{message}</Notice>}
    </Card>
  );
}

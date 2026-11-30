// La dernière étape de la signature depuis le lien, en fenêtre : le code à usage unique reçu par email,
// échangé contre une vraie session (c'est elle qui signe, pas le lien). Rien n'est signé avant.

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Notice, PrimaryButton, TextField } from "@/components/partner/ui";
import { WHATSAPP_NUMBER } from "@/constants/whatsapp";
import { teamWhatsappUrl } from "@/lib/partner/golive";
import { requestPartnerSignCode, signInWithPartnerCode } from "@/lib/partner/api";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";

interface Props {
  token: string;
  onClose: () => void;
  /** Signer, une fois le code accepté. */
  onVerified: () => Promise<void>;
}

export function SignCodeDialog({ token, onClose, onVerified }: Props) {
  const { lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const session = usePartnerSession();
  const [typedEmail, setTypedEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [needsEmail, setNeedsEmail] = useState(!session.provider.email);
  const [refused, setRefused] = useState(false);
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
        // Adresse déjà utilisée ailleurs : réessayer ne servirait à rien si elle vient de la fiche.
        setRefused(!needsEmail);
        setMessage(t.codeRefused);
      }
    } catch {
      setMessage(t.codeNotSent);
    } finally {
      setBusy(false);
    }
  };

  // Email déjà connu : le code part dès l'ouverture, une seule fois.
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
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        dir={lang === "he" ? "rtl" : "ltr"}
        className="max-w-sm rounded-[18px] bg-white font-sans text-neutral-900"
        // Un clic à côté ne doit pas faire perdre le code en cours.
        onInteractOutside={(event) => event.preventDefault()}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-neutral-900 text-white" aria-hidden>
          <MailCheck className="h-5 w-5" />
        </span>
        <DialogTitle className="pe-6 text-start text-[19px] font-bold leading-snug text-neutral-900">{t.codeTitle}</DialogTitle>
        <DialogDescription className="text-start text-[13px] leading-relaxed text-neutral-600">
          {sentTo ? t.codeSent(sentTo) : needsEmail ? t.codeAskEmail : busy ? t.codeSending : t.codeIntro}
        </DialogDescription>

        {sentTo ? (
          <form className="space-y-4" onSubmit={verify}>
            <TextField
              label={t.code}
              inputMode="numeric"
              autoComplete="one-time-code"
              dir="ltr"
              autoFocus
              maxLength={10}
              className="py-3 text-center text-[24px] font-bold tracking-[0.3em]"
              value={code}
              onChange={(value) => setCode(value.replace(/\D/g, ""))}
            />
            <PrimaryButton type="submit" className="sm:w-full" busy={busy} disabled={code.length < 6}>
              {t.codeValidate}
            </PrimaryButton>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-neutral-500">
              <button type="button" disabled={busy} onClick={send} className="underline underline-offset-4">
                {t.codeResend}
              </button>
              <a href={teamWhatsappUrl(WHATSAPP_NUMBER, session.provider.name)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                {t.codeWrongAddress}
              </a>
            </div>
          </form>
        ) : refused ? (
          <a
            href={teamWhatsappUrl(WHATSAPP_NUMBER, session.provider.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-neutral-900 px-5 text-[13px] font-semibold text-white hover:bg-neutral-700"
          >
            {t.whatsapp}
          </a>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            {needsEmail && <TextField label={t.email} type="email" autoComplete="email" dir="ltr" autoFocus value={typedEmail} onChange={setTypedEmail} />}
            <PrimaryButton type="submit" className="sm:w-full" busy={busy} disabled={needsEmail && !typedEmail.includes("@")}>
              {t.codeSend}
            </PrimaryButton>
          </form>
        )}
        {message && <Notice tone="urgent">{message}</Notice>}
      </DialogContent>
    </Dialog>
  );
}

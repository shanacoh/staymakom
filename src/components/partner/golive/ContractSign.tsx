// Signature du contrat partenaire (hôtel ou expérience) : ses informations légales pré-remplies
// (modifiables, elles mettent à jour sa fiche, obligatoires), un résumé des termes clés, le texte
// complet consultable, nom, fonction, signature au doigt, « je suis autorisé à signer ». Depuis le lien,
// un code reçu par email ouvre la session qui signe. La base enregistre la trace (version, date et
// heure, nom, fonction, signature, utilisateur, IP, navigateur) ; le PDF part ensuite par email.

import { useState } from "react";
import { toast } from "sonner";
import { Card, Hint, Notice, PrimaryButton, SectionTitle, TextField } from "@/components/partner/ui";
import { CancellationChoice, initialCancellation, type CancellationHours } from "@/components/partner/golive/CancellationChoice";
import { SignCodeDialog } from "@/components/partner/golive/SignCodeDialog";
import { SignaturePad } from "@/components/partner/golive/SignaturePad";
import { fetchPartnerSession, finalizePartnerContract, partnerErrorCode, signPartnerContract } from "@/lib/partner/api";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { displayText } from "@/lib/partner/logic";
import { useOffer } from "@/lib/partner/useOffer";
import type { PartnerTerms } from "@/lib/partner/types";

/** Le texte du contrat avec ses variables remplies, tel qu'il sera signé. */
export function renderContract(text: string, variables: Record<string, string>): string {
  return Object.entries(variables).reduce((out, [key, value]) => out.split(`{{${key}}}`).join(value ?? ""), text);
}

/** Le modèle à signer : hôtel en anglais, expérience dans la langue affichée (anglais à défaut). */
export function contractTemplate(terms: PartnerTerms, lang: "fr" | "en" | "he"): string {
  if (terms.kind === "hotel_contract") return terms.text_en ?? "";
  return { fr: terms.text_fr, he: terms.text_he, en: terms.text_en }[lang] || terms.text_en || "";
}

interface Props {
  /** Jeton du lien, quand on signe sans être connecté. */
  linkToken?: string;
  /** Aperçu de l'équipe : tout est visible, rien ne se signe. */
  signingDisabled?: boolean;
}

export function ContractSign({ linkToken, signingDisabled = false }: Props) {
  const { t: base, lang, setSession } = usePartner();
  const t = GOLIVE_TEXTS[lang];
  const w = WELCOME_TEXTS[lang];
  const session = usePartnerSession();
  const isHotel = session.terms.kind === "hotel_contract";
  const vars = session.contract_variables;
  const [company, setCompany] = useState({
    company: vars?.company ?? "",
    registration_number: vars?.registration_number ?? "",
    address: vars?.address ?? "",
  });
  const [signerName, setSignerName] = useState(vars?.signatory_name ?? session.provider.contact_name ?? "");
  const [signerTitle, setSignerTitle] = useState(vars?.signatory_title ?? "");
  const [signature, setSignature] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [showFull, setShowFull] = useState(!!linkToken);
  // L'annulation gratuite, fiche par fiche : 24 h d'office, sauf choix déjà fait.
  const offer = useOffer();
  const experiences = isHotel ? [] : (offer.data?.items ?? []).filter((item) => item.kind === "experience");
  const [picked, setPicked] = useState<Record<string, CancellationHours>>({});
  const hoursOf = (item: (typeof experiences)[number]) => picked[item.id] ?? initialCancellation(item.cancellation_hours, !!item.cancellation_chosen);
  const [busy, setBusy] = useState(false);
  const [askingCode, setAskingCode] = useState(false);

  const terms = session.terms;
  const contractText = contractTemplate(terms, lang);
  if (terms.current_version == null || ["", "À coller", "À rédiger"].includes(contractText.trim())) {
    return <Notice>{t.contractNotReady}</Notice>;
  }

  const filled = renderContract(contractText, {
    ...(vars ?? {}),
    ...company,
    signatory_name: signerName,
    signatory_title: signerTitle,
    cancellation: experiences.map((item) => `${item.title ?? ""}: ${hoursOf(item)}h`).join(" ; "),
  } as Record<string, string>);
  const legalComplete = Object.values(company).every((value) => value.trim() !== "");
  const canSign = !signingDisabled && (isHotel || offer.isSuccess) && legalComplete && authorized && !!signature && signerName.trim().length >= 2 && signerTitle.trim().length >= 2;

  // Depuis le lien : si la session ouverte n'est pas celle de ce partenaire, on demande le code.
  const startSigning = async () => {
    if (!signature) {
      toast.error(t.signatureMissing);
      return;
    }
    if (linkToken) {
      setBusy(true);
      const connected = await fetchPartnerSession().catch(() => null);
      setBusy(false);
      if (connected?.provider.id !== session.provider.id) {
        setAskingCode(true);
        return;
      }
    }
    await sign();
  };

  const sign = async () => {
    if (!signature) return;
    setBusy(true);
    try {
      const result = await signPartnerContract({
        version: terms.current_version!,
        signerName: signerName.trim(),
        signerTitle: signerTitle.trim(),
        signature,
        authorized,
        company: { ...company, lang, cancellation: Object.fromEntries(experiences.map((item) => [item.id, hoursOf(item)])) },
      });
      // Le PDF et les emails partent en arrière-plan : la signature est déjà enregistrée.
      finalizePartnerContract(result.acceptance_id).catch(() => {});
      toast.success(t.signed);
      setSession(result.session);
    } catch (error) {
      const code = partnerErrorCode(error);
      toast.error(code.includes("terms_version_outdated") ? base.termsOutdated : code.includes("legal_required") ? w.legalMissing : base.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h1 className="text-[17px] font-semibold tracking-tight">{t.contractTitle}</h1>
        <Hint>{linkToken ? w.contractIntro : t.contractIntro}</Hint>
      </div>

      <Card className="space-y-2">
        <SectionTitle>{t.keyTerms}</SectionTitle>
        <ul className="space-y-1.5 text-[13px] leading-relaxed text-neutral-700">
          {terms.commission_ready && <li>· {t.keyCommission(vars?.commission ?? "")}</li>}
          <li>· {isHotel ? t.keyHyperguest : w.keyBookings}</li>
          <li>· {t.keyFullText}</li>
        </ul>
        <button type="button" onClick={() => setShowFull((v) => !v)} className="text-[13px] font-medium text-neutral-900 underline underline-offset-4">
          {t.readFull}
        </button>
        {showFull && (
          <div
            dir={!isHotel && lang === "he" ? "rtl" : "ltr"}
            className="max-h-[50vh] overflow-y-auto whitespace-pre-line rounded-[10px] border border-neutral-200 bg-neutral-50 p-4 text-[12px] leading-relaxed text-neutral-800"
          >
            {filled}
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <SectionTitle>{t.yourInfo}</SectionTitle>
        <p className="text-[13px] text-neutral-700">
          {isHotel ? t.hotelName : w.partner} : <strong className="text-neutral-900">{vars?.hotel_name}</strong>
        </p>
        <TextField label={t.company} value={company.company} onChange={(v) => setCompany((c) => ({ ...c, company: v }))} />
        <TextField
          label={t.registration}
          dir="ltr"
          value={company.registration_number}
          onChange={(v) => setCompany((c) => ({ ...c, registration_number: v }))}
        />
        <TextField label={t.address} value={company.address} onChange={(v) => setCompany((c) => ({ ...c, address: v }))} />
      </Card>

      {experiences.length > 0 && (
        <Card className="space-y-3">
          <SectionTitle>{w.cancellationTitle}</SectionTitle>
          {experiences.map((item) => (
            <CancellationChoice
              key={item.id}
              label={experiences.length > 1 ? displayText(item as unknown as Record<string, unknown>, "title", lang) : undefined}
              value={hoursOf(item)}
              onChange={(hours) => setPicked((current) => ({ ...current, [item.id]: hours }))}
              disabled={busy}
            />
          ))}
          <Hint>{w.cancellationHint}</Hint>
        </Card>
      )}

      {!terms.commission_ready ? (
        <Notice>{t.commissionNotReady}</Notice>
      ) : (
      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <TextField label={t.signerName} autoComplete="name" value={signerName} onChange={setSignerName} />
          <TextField label={t.signerTitle} value={signerTitle} onChange={setSignerTitle} />
        </div>
        <SignaturePad label={t.signHere} clearLabel={t.clearSignature} onChange={setSignature} />
        <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-snug text-neutral-900">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0 accent-neutral-900"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
          />
          {isHotel ? t.authorized : w.authorizedPartner}
        </label>
        {!legalComplete && <Hint>{w.legalMissing}</Hint>}
        <PrimaryButton busy={busy} disabled={!canSign} onClick={startSigning}>
          {t.sign}
        </PrimaryButton>
        <Notice>{base.termsRecord}</Notice>
      </Card>
      )}

      {askingCode && linkToken && (
        <SignCodeDialog
          token={linkToken}
          onClose={() => setAskingCode(false)}
          onVerified={async () => {
            await sign();
            // Si l'enregistrement a échoué, la session est ouverte : « Signer » réessaie sans nouveau code.
            setAskingCode(false);
          }}
        />
      )}
    </div>
  );
}

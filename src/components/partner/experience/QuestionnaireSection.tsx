// Questionnaire pratique d'une expérience.
// Le contact du jour J est appliqué directement ; tout le reste (point de rendez-vous, adresse,
// accès, arriver X minutes avant, à savoir, météo) part en proposition à valider.

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, Hint, Notice, PrimaryButton, SectionTitle, SelectField, TextAreaField, TextField } from "@/components/partner/ui";
import { goliveKeys, usePartnerAccess } from "@/lib/partner/access";
import { partnerErrorCode, partnerKeys } from "@/lib/partner/api";
import { usePartner } from "@/lib/partner/context";
import { changedFields, ownText } from "@/lib/partner/logic";
import { isRequested } from "@/lib/partner/offer";
import type { PartnerExperienceDetail, RequestedField } from "@/lib/partner/types";

const PRACTICAL_TEXT_FIELDS = ["meeting_point", "address", "access_note", "know_before_you_go", "contingency_note"] as const;

interface Props {
  experience: PartnerExperienceDetail;
  /** Ce qu'on demande de remplir (lien) ; null = tout. */
  requested?: RequestedField[] | null;
}

export function QuestionnaireSection({ experience, requested = null }: Props) {
  const all = requested === null;
  const askMeeting = isRequested(requested, "meeting_point");
  const askAddress = isRequested(requested, "address");
  const { t, lang } = usePartner();
  const access = usePartnerAccess();
  const queryClient = useQueryClient();
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: goliveKeys.experience(access.scope, experience.id) });
    queryClient.invalidateQueries({ queryKey: goliveKeys.golive(access.scope) });
    queryClient.invalidateQueries({ queryKey: partnerKeys.experience(experience.id) });
    queryClient.invalidateQueries({ queryKey: partnerKeys.experiences });
    queryClient.invalidateQueries({ queryKey: partnerKeys.proposals });
  };

  // ── Contact du jour J (direct) ──
  const [contact, setContact] = useState({
    name: experience.day_contact?.name ?? "",
    phone: experience.day_contact?.phone ?? "",
    language: experience.day_contact?.language ?? "",
  });
  const [savingContact, setSavingContact] = useState(false);
  const saveContact = async () => {
    setSavingContact(true);
    try {
      await access.setDayContact(experience.id, contact);
      toast.success(t.qDayContactSaved);
      refresh();
    } catch {
      toast.error(t.errorGeneric);
    } finally {
      setSavingContact(false);
    }
  };

  // ── Infos pratiques (proposition) ──
  const original: Record<string, string> = {
    ...Object.fromEntries(PRACTICAL_TEXT_FIELDS.map((field) => [field, ownText(experience, field, lang)])),
    arrive_minutes_before: experience.arrive_minutes_before != null ? String(experience.arrive_minutes_before) : "",
  };
  const [form, setForm] = useState(original);
  const [sending, setSending] = useState(false);
  const set = (field: string) => (value: string) => setForm((current) => ({ ...current, [field]: value }));
  const pending = experience.pending_proposals.some((p) => p.proposal_type === "practical_info");

  const submit = async () => {
    const changed = changedFields(original, form);
    if (Object.keys(changed).length === 0) {
      toast.message(t.qNothingChanged);
      return;
    }
    setSending(true);
    try {
      await access.submitProposal({ experienceId: experience.id, type: "practical_info", proposed: { ...changed, lang } });
      toast.success(t.proposalSent);
      refresh();
    } catch (error) {
      toast.error(partnerErrorCode(error).includes("no_change") ? t.qNothingChanged : t.errorGeneric);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-3">
      <Hint>{t.qIntro}</Hint>

      {experience.is_primary && isRequested(requested, "day_contact") && (
        <Card className="space-y-3">
          <div>
            <SectionTitle>{t.qDayContactTitle}</SectionTitle>
            <Hint>{t.qDayContactHint}</Hint>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <TextField label={t.qDayContactName} value={contact.name} onChange={(name) => setContact((c) => ({ ...c, name }))} />
            <TextField
              label={t.qDayContactPhone}
              type="tel"
              inputMode="tel"
              dir="ltr"
              placeholder="+972…"
              value={contact.phone}
              onChange={(phone) => setContact((c) => ({ ...c, phone }))}
            />
            <SelectField
              label={t.qDayContactLanguage}
              value={contact.language}
              onChange={(language) => setContact((c) => ({ ...c, language }))}
              options={[{ value: "", label: " " }, ...(["he", "en", "fr"] as const).map((code) => ({ value: code, label: t.langNames[code] }))]}
            />
            <div className="flex items-end justify-end">
              <PrimaryButton className="w-full sm:w-auto" busy={savingContact} onClick={saveContact}>
                {t.save}
              </PrimaryButton>
            </div>
          </div>
        </Card>
      )}

      {(askMeeting || askAddress) && <Card className="space-y-3">
        {pending && <Notice>{t.proposalPendingNotice}</Notice>}
        {askMeeting && <TextAreaField label={t.qMeetingPoint} placeholder={t.qMeetingPointHint} rows={2} value={form.meeting_point} onChange={set("meeting_point")} />}
        {/* Adresse et minutes d'avance sur la même ligne : deux champs courts. */}
        <div className={askMeeting && askAddress ? "grid grid-cols-[1fr_7rem] gap-3" : "space-y-3"}>
          {askAddress && <TextField label={t.qAddress} value={form.address} onChange={set("address")} />}
          {askMeeting && <TextField
            label={t.qArrive}
            type="number"
            inputMode="numeric"
            min={0}
            max={600}
            dir="ltr"
            value={form.arrive_minutes_before}
            onChange={set("arrive_minutes_before")}
          />}
        </div>
        {/* Les aides sont dans les cases (texte gris) : pas une ligne de plus sous chaque champ. */}
        {askMeeting && <TextAreaField label={t.qAccess} placeholder={t.qAccessHint} rows={2} value={form.access_note} onChange={set("access_note")} />}
        {all && <TextAreaField label={t.qKnow} placeholder={t.qKnowHint} rows={2} value={form.know_before_you_go} onChange={set("know_before_you_go")} />}
        {all && <TextAreaField label={t.qContingency} placeholder={t.qContingencyHint} rows={2} value={form.contingency_note} onChange={set("contingency_note")} />}
        <div className="flex justify-end">
          <PrimaryButton busy={sending} onClick={submit}>
            {t.qSubmit}
          </PrimaryButton>
        </div>
      </Card>}
    </div>
  );
}

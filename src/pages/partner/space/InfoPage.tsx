// « Mes infos » : seulement ce qui manque, puis la liste de ce qui est déjà fait.

import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Check, Paperclip } from "lucide-react";
import { Label, Panel, RED_BUTTON, ScreenBar } from "@/components/partner/space/parts";
import { Empty, PageLoader } from "@/components/partner/ui";
import { partnerErrorCode, updatePartnerProfile } from "@/lib/partner/api";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { SPACE_TEXTS } from "@/lib/partner/i18n-space";
import { displayText } from "@/lib/partner/logic";
import { doneInfo, ISRAELI_BANKS, missingInfo, pagesWithoutMeetingPoint, type PartnerSpace } from "@/lib/partner/space";
import { setMeetingPoint, submitBank, uploadBankConfirmation, usePartnerSpace, useRefreshSpace } from "@/lib/partner/spaceApi";
import { cn } from "@/lib/utils";

const INPUT =
  "min-h-[50px] w-full rounded-[12px] border border-[#E8E0D4] bg-white px-4 text-[16px] text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none";
const OTHER = "__other";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[14px] font-bold text-neutral-900">{label}</span>
      {children}
      {hint && <span className="block text-[13px] text-neutral-500">{hint}</span>}
    </label>
  );
}

export default function InfoPage() {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const session = usePartnerSession();
  const space = usePartnerSpace();

  if (space.isLoading) return <PageLoader label={base.loading} />;
  if (!space.data) return <Empty>{base.errorGeneric}</Empty>;
  const missing = missingInfo(space.data);
  const done = doneInfo(space.data, session.terms);
  const photos = space.data.pages.reduce((sum, page) => sum + page.photos, 0);

  return (
    <div className="space-y-6">
      <div>
        <ScreenBar title={t.myInfo} />
        <h1 className="text-[26px] font-bold leading-tight text-neutral-900">{t.thingsLeft(missing.length)}</h1>
        <p className="mt-1 text-[15px] leading-relaxed text-neutral-600">{missing.length > 0 ? t.thingsText : t.thingsDone}</p>
        <div className="mt-3 flex gap-1" aria-hidden>
          {Array.from({ length: done.length + missing.length }, (_, i) => (
            <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < done.length ? "bg-neutral-900" : "bg-[#E0D9CD]")} />
          ))}
        </div>
      </div>

      {/* La clé repart d'un formulaire vide quand ce qui manque a changé. */}
      {missing.length > 0 && <InfoForm key={missing.join()} space={space.data} />}

      {done.length > 0 && (
        <section>
          <Label tone="muted">{t.alreadyDone}</Label>
          <Panel className="py-1">
            <ul className="divide-y divide-[#F0EBE2]">
              {done.map((key) => (
                <li key={key} className="flex items-center justify-between gap-3 py-3 text-[15px] text-neutral-900">
                  <span>
                    {t.done[key]}
                    {key === "photos" && ` (${photos})`}
                    {key === "bank" && space.data!.bank.last && (
                      <span className="text-neutral-500" dir="ltr">
                        {" "}
                        •••{space.data!.bank.last}
                      </span>
                    )}
                  </span>
                  <Check className="h-4 w-4 text-neutral-500" aria-hidden />
                </li>
              ))}
            </ul>
          </Panel>
        </section>
      )}
    </div>
  );
}

function InfoForm({ space }: { space: PartnerSpace }) {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const session = usePartnerSession();
  const { setSession } = usePartner();
  const refresh = useRefreshSpace();
  const missing = missingInfo(space);
  const noMeeting = pagesWithoutMeetingPoint(space);
  const needsContact = missing.includes("day_contact");
  // Les coordonnées bancaires ne se saisissent qu'une fois le contrat signé.
  const needsBank = missing.includes("bank") && !session.terms.must_accept;
  const needsTaxId = space.tax_id.trim() === "";

  const [meeting, setMeeting] = useState<Record<string, string>>({});
  const [contact, setContact] = useState({ name: space.day_contact.name ?? "", phone: space.day_contact.phone ?? "" });
  const [bank, setBank] = useState({ holder: "", bank: "", other: "", branch: "", account: "", tax_id: "" });
  const [file, setFile] = useState<{ name: string; path: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const bankName = bank.bank === OTHER ? bank.other.trim() : bank.bank;
  const bankTouched = [bank.holder, bankName, bank.branch, bank.account].some((v) => v.trim() !== "") || !!file;
  const bankComplete =
    bank.holder.trim().length >= 2 && bankName.length >= 2 && /^\d{1,4}$/.test(bank.branch.trim()) && /^[A-Za-z0-9]{4,34}$/.test(bank.account.replace(/[\s-]/g, ""));
  const meetingToSave = noMeeting.filter((page) => (meeting[page.id] ?? "").trim() !== "");
  const contactToSave = needsContact && contact.name.trim() !== "" && contact.phone.trim() !== "";
  const nothing = meetingToSave.length === 0 && !contactToSave && !bankTouched;

  const attach = async (picked: File | undefined) => {
    if (!picked) return;
    setUploading(true);
    try {
      setFile({ name: picked.name, path: await uploadBankConfirmation(picked) });
    } catch {
      toast.error(t.confirmationFailed);
    } finally {
      setUploading(false);
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (bankTouched && !bankComplete) {
      toast.error(t.bankInvalid);
      return;
    }
    setBusy(true);
    try {
      for (const page of meetingToSave) await setMeetingPoint(page.id, meeting[page.id]);
      if (contactToSave) setSession(await updatePartnerProfile({ day_contact_name: contact.name.trim(), day_contact_whatsapp: contact.phone.trim() }));
      if (bankTouched) {
        await submitBank({
          holder: bank.holder.trim(),
          bank: bankName,
          branch: bank.branch.trim(),
          account: bank.account.trim(),
          tax_id: bank.tax_id.trim(),
          confirmation_path: file?.path ?? null,
        });
      }
      toast.success(t.saved);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      const code = partnerErrorCode(error);
      toast.error(code.includes("bank_locked") ? t.bankLocked : code.includes("invalid_bank") ? t.bankInvalid : base.errorGeneric);
    } finally {
      setBusy(false);
      // Même en cas d'échec partiel : l'écran montre ce qui est vraiment enregistré.
      refresh();
    }
  };

  return (
    <form className="space-y-6" onSubmit={save}>
      {(noMeeting.length > 0 || needsContact) && (
        <section>
          <Label>{t.forGuests}</Label>
          <Panel className="space-y-4">
            {noMeeting.map((page) => (
              <Field
                key={page.id}
                label={noMeeting.length > 1 ? `${t.meetingPoint} · ${displayText(page, "title", lang) || page.slug}` : t.meetingPoint}
                hint={t.meetingNote}
              >
                <input
                  className={INPUT}
                  placeholder={t.meetingHint}
                  value={meeting[page.id] ?? ""}
                  onChange={(e) => setMeeting((m) => ({ ...m, [page.id]: e.target.value }))}
                />
              </Field>
            ))}
            {needsContact && (
              <>
                <Field label={t.contactName}>
                  <input className={INPUT} placeholder={t.contactHint} autoComplete="name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} />
                </Field>
                <Field label={t.contactPhone}>
                  <input
                    className={INPUT}
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    placeholder="+972…"
                    value={contact.phone}
                    onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                  />
                </Field>
              </>
            )}
          </Panel>
        </section>
      )}

      {needsBank && (
        <section>
          <Label>{t.toGetPaid}</Label>
          <Panel className="space-y-4">
            <Field label={t.holder}>
              <input className={INPUT} placeholder={t.holderHint} autoComplete="off" value={bank.holder} onChange={(e) => setBank((b) => ({ ...b, holder: e.target.value }))} />
            </Field>
            <Field label={t.bank}>
              <select className={INPUT} value={bank.bank} onChange={(e) => setBank((b) => ({ ...b, bank: e.target.value }))}>
                <option value="">{t.chooseBank}</option>
                {ISRAELI_BANKS.map((name) => (
                  <option key={name}>{name}</option>
                ))}
                <option value={OTHER}>{t.otherBank}</option>
              </select>
            </Field>
            {bank.bank === OTHER && (
              <Field label={t.otherBankName}>
                <input className={INPUT} value={bank.other} onChange={(e) => setBank((b) => ({ ...b, other: e.target.value }))} />
              </Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label={t.branch}>
                <input className={INPUT} inputMode="numeric" dir="ltr" placeholder="000" maxLength={4} autoComplete="off" value={bank.branch} onChange={(e) => setBank((b) => ({ ...b, branch: e.target.value }))} />
              </Field>
              <Field label={t.account}>
                <input className={INPUT} dir="ltr" placeholder="000000" maxLength={40} autoComplete="off" value={bank.account} onChange={(e) => setBank((b) => ({ ...b, account: e.target.value }))} />
              </Field>
            </div>
            {needsTaxId && (
              <Field label={t.taxId}>
                <input className={INPUT} dir="ltr" placeholder={t.taxHint} value={bank.tax_id} onChange={(e) => setBank((b) => ({ ...b, tax_id: e.target.value }))} />
              </Field>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              hidden
              onChange={(e) => {
                const picked = e.target.files?.[0];
                e.target.value = "";
                void attach(picked);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInput.current?.click()}
              className="flex w-full items-center gap-2.5 rounded-[12px] border border-dashed border-neutral-400 px-4 py-3 text-start text-[14px] text-neutral-900"
            >
              <Paperclip className="h-4 w-4 shrink-0" aria-hidden />
              {uploading ? t.saving : file ? t.confirmationDone(file.name) : t.confirmation}
            </button>
            <p className="text-[13px] leading-relaxed text-neutral-500">{t.bankNote}</p>
          </Panel>
        </section>
      )}

      <button type="submit" disabled={busy || uploading || nothing} className={RED_BUTTON}>
        {t.save}
      </button>
    </form>
  );
}

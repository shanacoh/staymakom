// Créer ou modifier une proposition partenaire, sur une page : le partenaire (choisi ou créé), les fiches
// (choisies ou créées), ce qu'on lui demande, un mot personnel. Tout s'enregistre en une seule fois.

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { OfferListingPicker } from "@/components/admin/partners/OfferListingPicker";
import { ProviderPicker } from "@/components/admin/providers/ProviderPicker";
import { errorMessage } from "@/lib/catalogue/queries";
import {
  listingKindOf,
  offerProblem,
  offersKey,
  REQUESTED_FIELD_OPTIONS,
  type OfferDraft,
  type OfferProvider,
  type PartnerOfferRow,
} from "@/lib/partnerAdmin/offers";
import { fetchEmailOwner, savePartnerOffer } from "@/lib/partnerAdmin/offersApi";
import type { PartnerLang } from "@/lib/partner/types";
import { PROVIDER_LINKS_QUERY_KEY, PROVIDERS_QUERY_KEY } from "@/lib/providers/queries";
import { PROVIDER_LANGUAGE_OPTIONS, PROVIDER_TYPE_OPTIONS, type Provider, type ProviderType } from "@/lib/providers/types";

const EMPTY_PROVIDER: OfferProvider = {
  id: null,
  name: "",
  provider_type: "experience",
  language: "he",
  contact_name: null,
  email: null,
  whatsapp: null,
  commission_type: "percent",
  commission_value: null,
  commission_fixed_unit: null,
  commission_min: null,
};

const toOfferProvider = (p: Provider): OfferProvider => ({
  id: p.id,
  name: p.name,
  provider_type: p.provider_type,
  language: p.language,
  contact_name: p.contact_name,
  email: p.email,
  whatsapp: p.whatsapp,
  commission_type: p.commission_type,
  commission_value: p.commission_value == null ? null : Number(p.commission_value),
  commission_fixed_unit: p.commission_fixed_unit,
  commission_min: p.commission_min == null ? null : Number(p.commission_min),
});

/** Le brouillon du formulaire à partir d'une proposition existante. */
export function draftOfOffer(offer: PartnerOfferRow): OfferDraft {
  return {
    provider: {
      id: offer.provider.id,
      name: offer.provider.name,
      provider_type: offer.provider.provider_type,
      language: offer.provider.language,
      contact_name: offer.provider.contact_name,
      email: offer.provider.email,
      whatsapp: offer.provider.whatsapp,
      commission_type: offer.provider.commission_type,
      commission_value: offer.provider.commission_value,
      commission_fixed_unit: offer.provider.commission_fixed_unit,
      commission_min: offer.provider.commission_min,
    },
    items: offer.items.map((item) => ({ key: item.id, kind: item.kind, source: "existing" as const, id: item.id, title: item.title, status: item.status })),
    requested_fields: offer.requested_fields,
    personal_note: offer.personal_note ?? "",
  };
}

export function newOfferDraft(provider?: Provider | null): OfferDraft {
  return {
    provider: provider ? toOfferProvider(provider) : EMPTY_PROVIDER,
    items: [],
    requested_fields: REQUESTED_FIELD_OPTIONS.map((o) => o.value).filter((v) => v !== "available_days" && v !== "address"),
    personal_note: "",
  };
}

function Block({ step, title, hint, children }: { step: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          {step}. {title}
        </h2>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1.5">
      <span className="block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

const SELECT_CLASS = "h-10 w-full rounded-md border border-input bg-background px-2 text-sm";

interface Props {
  initial: OfferDraft;
  offers: PartnerOfferRow[];
  /** Vrai quand on modifie une proposition : son partenaire ne change pas. */
  existing: boolean;
  onOpenOffer: (offer: PartnerOfferRow) => void;
  onDone: () => void;
}

export function OfferForm({ initial, offers, existing, onOpenOffer, onDone }: Props) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(initial);
  const [mode, setMode] = useState<"pick" | "create">("pick");
  const { provider } = draft;
  const kind = listingKindOf(provider.provider_type);
  const problem = offerProblem(draft);
  const row = offers.find((o) => o.provider.id === provider.id);
  const signed = !!row?.signed_at;
  // Une adresse ne sert qu'à un partenaire : sinon son code de signature ne partirait pas.
  const email = (provider.email ?? "").trim().toLowerCase();
  const emailOwner = useQuery({
    queryKey: ["admin-partner-email-owner", email, provider.id],
    queryFn: () => fetchEmailOwner(email, provider.id),
    enabled: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    staleTime: 60 * 1000,
  });
  const commissionChanged =
    signed &&
    (provider.commission_type !== row!.provider.commission_type ||
      provider.commission_value !== row!.provider.commission_value ||
      provider.commission_fixed_unit !== row!.provider.commission_fixed_unit ||
      provider.commission_min !== row!.provider.commission_min);

  const setProvider = (patch: Partial<OfferProvider>) =>
    setDraft((d) => {
      const next = { ...d.provider, ...patch };
      // Changer entre hôtel et expérience vide les fiches : elles ne sont pas du même type.
      const sameKind = listingKindOf(next.provider_type) === listingKindOf(d.provider.provider_type);
      return { ...d, provider: next, items: sameKind ? d.items : [] };
    });

  const pickProvider = (picked: Provider | null) => {
    const already = picked && offers.find((o) => o.provider.id === picked.id);
    if (already) {
      toast.message(`« ${picked.name} » a déjà une proposition : la voici.`);
      onOpenOffer(already);
      return;
    }
    setDraft((d) => ({ ...d, provider: picked ? toOfferProvider(picked) : EMPTY_PROVIDER, items: [] }));
  };

  const save = useMutation({
    mutationFn: async (withLink: boolean) => {
      await savePartnerOffer(draft, withLink);
      return withLink;
    },
    onSuccess: (withLink) => {
      toast.success(withLink ? "Proposition enregistrée, lien prêt" : "Proposition enregistrée");
      onDone();
    },
    onError: (e) => toast.error(`Enregistrement impossible : ${errorMessage(e)}`),
    onSettled: () => {
      for (const queryKey of [offersKey, PROVIDERS_QUERY_KEY, PROVIDER_LINKS_QUERY_KEY, ["admin-partner-golive"], ["admin-partner-link"]]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  const choosing = !existing && mode === "pick";
  const showDetails = existing || mode === "create" || !!provider.id;

  return (
    <div className="space-y-4">
      <Block step={1} title="Le partenaire">
        {!existing && (
          <div className="flex gap-2">
            {(
              [
                ["pick", "Choisir dans la liste"],
                ["create", "Créer un partenaire"],
              ] as const
            ).map(([value, label]) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={mode === value ? "default" : "outline"}
                onClick={() => {
                  if (mode === value) return;
                  setMode(value);
                  setDraft((d) => ({ ...d, provider: EMPTY_PROVIDER, items: [] }));
                }}
              >
                {label}
              </Button>
            ))}
          </div>
        )}
        {choosing && (
          <ProviderPicker value={provider.id} allowCreate={false} placeholder="Choisir un partenaire" onChange={(_id, picked) => pickProvider(picked)} className="max-w-md" />
        )}
        {showDetails && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Nom *">
              <Input value={provider.name} onChange={(e) => setProvider({ name: e.target.value })} />
            </Field>
            <Field label="Type">
              <select className={SELECT_CLASS} value={provider.provider_type} disabled={!!provider.id} onChange={(e) => {
                const type = e.target.value as ProviderType;
                setProvider({ provider_type: type, ...(type === "hotel" && provider.commission_type === "fixed" ? { commission_type: "percent" as const, commission_fixed_unit: null } : {}) });
              }}>
                {PROVIDER_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Langue">
              <select className={SELECT_CLASS} value={provider.language ?? ""} onChange={(e) => setProvider({ language: e.target.value || null })}>
                <option value="">Non renseignée (anglais)</option>
                {PROVIDER_LANGUAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Contact">
              <Input value={provider.contact_name ?? ""} onChange={(e) => setProvider({ contact_name: e.target.value || null })} />
            </Field>
            <Field label="WhatsApp">
              <Input type="tel" value={provider.whatsapp ?? ""} onChange={(e) => setProvider({ whatsapp: e.target.value || null })} />
            </Field>
            <Field label="Email (reçoit le code de signature)">
              <Input type="email" value={provider.email ?? ""} onChange={(e) => setProvider({ email: e.target.value || null })} />
            </Field>
            <Field label="Commission">
              <div className="flex gap-2">
                <select
                  aria-label="Type de commission"
                  className={SELECT_CLASS}
                  value={provider.commission_type ?? ""}
                  onChange={(e) => {
                    const type = (e.target.value || null) as OfferProvider["commission_type"];
                    setProvider({
                      commission_type: type,
                      commission_value: type ? provider.commission_value : null,
                      commission_fixed_unit: type === "fixed" ? (provider.commission_fixed_unit ?? "per_person") : null,
                      commission_min: type === "percent" ? provider.commission_min : null,
                    });
                  }}
                >
                  <option value="">Pas encore convenue</option>
                  <option value="percent">Pourcentage</option>
                  {provider.provider_type !== "hotel" && <option value="fixed">Montant fixe</option>}
                </select>
                {provider.commission_type && (
                  <Input
                    aria-label="Valeur de la commission"
                    className="w-24"
                    type="number"
                    min={0}
                    step="any"
                    placeholder={provider.commission_type === "percent" ? "%" : "₪"}
                    value={provider.commission_value ?? ""}
                    onChange={(e) => setProvider({ commission_value: e.target.value === "" ? null : Number(e.target.value) })}
                  />
                )}
              </div>
            </Field>
            {provider.commission_type === "percent" && kind !== "hotel" && (
              <Field label="Minimum par personne (₪, facultatif)">
                <Input
                  type="number"
                  min={0}
                  step="any"
                  placeholder="aucun"
                  value={provider.commission_min ?? ""}
                  onChange={(e) => setProvider({ commission_min: Number(e.target.value) > 0 ? Number(e.target.value) : null })}
                />
              </Field>
            )}
            {provider.commission_type === "fixed" && (
              <Field label="Montant fixe">
                <select className={SELECT_CLASS} value={provider.commission_fixed_unit ?? "per_person"} onChange={(e) => setProvider({ commission_fixed_unit: e.target.value as OfferProvider["commission_fixed_unit"] })}>
                  <option value="per_person">par personne</option>
                  <option value="per_booking">par réservation</option>
                </select>
              </Field>
            )}
          </div>
        )}
        {showDetails && emailOwner.data && (
          <p className="text-xs text-destructive">
            Cette adresse est déjà celle de « {emailOwner.data} » : le code de signature ne partira pas. Mets-en une autre.
          </p>
        )}
        {showDetails && !email && (
          <p className="text-xs text-muted-foreground">Sans email, le partenaire devra saisir le sien pour recevoir son code de signature.</p>
        )}
        {showDetails && !provider.commission_type && (
          <p className="text-xs text-muted-foreground">Sans commission, le partenaire voit tout mais ne peut pas encore signer.</p>
        )}
        {commissionChanged && (
          <p className="text-xs text-destructive">Ce partenaire a déjà signé : changer la commission lui demandera de signer à nouveau.</p>
        )}
      </Block>

      <Block
        step={2}
        title={kind === "hotel" ? "Ses pages" : "Ses fiches"}
        hint={`Tout ce que tu crées ici est un brouillon : seul le partenaire le voit, par son lien. Retirer une fiche d'ici ne la supprime pas.`}
      >
        <OfferListingPicker
          kind={kind}
          providerId={provider.id}
          language={(provider.language as PartnerLang) ?? "en"}
          items={draft.items}
          onChange={(update) => setDraft((d) => ({ ...d, items: update(d.items) }))}
        />
      </Block>

      <Block
        step={3}
        title="Ce qu'on lui demande"
        hint="Les informations légales (société, numéro, adresse, signataire) sont toujours demandées, et obligatoires pour signer."
      >
        {kind === "hotel" ? (
          <p className="text-sm text-muted-foreground">L'hôtel relit les pages choisies, complète ses informations légales et signe.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {REQUESTED_FIELD_OPTIONS.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-foreground"
                  checked={draft.requested_fields.includes(o.value)}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      requested_fields: e.target.checked ? [...d.requested_fields, o.value] : d.requested_fields.filter((v) => v !== o.value),
                    }))
                  }
                />
                {o.label}
              </label>
            ))}
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" className="h-4 w-4 accent-foreground" checked disabled readOnly />
              Informations légales
            </label>
          </div>
        )}
      </Block>

      <Block step={4} title="Un mot personnel" hint="Facultatif, affiché en haut de sa page. Écris-le dans sa langue.">
        <Textarea
          rows={3}
          dir="auto"
          maxLength={2000}
          value={draft.personal_note}
          onChange={(e) => setDraft((d) => ({ ...d, personal_note: e.target.value }))}
        />
      </Block>

      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-background py-3">
        {problem && <span className="me-auto text-xs text-muted-foreground">{problem}</span>}
        <Button type="button" variant="ghost" onClick={onDone}>
          Annuler
        </Button>
        <Button type="button" variant={row?.token ? "default" : "outline"} disabled={!!problem || save.isPending} onClick={() => save.mutate(false)}>
          {save.isPending ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {!row?.token && (
          <Button type="button" disabled={!!problem || save.isPending} onClick={() => save.mutate(true)}>
            Enregistrer et créer le lien
          </Button>
        )}
      </div>
    </div>
  );
}

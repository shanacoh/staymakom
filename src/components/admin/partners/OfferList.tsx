// Les propositions envoyées aux partenaires : où en est chacune, son lien, le message WhatsApp à copier.
// Rien ne part tout seul.

import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Archive, ArchiveRestore, Copy, ExternalLink, Link2, MessageCircle, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/catalogue/queries";
import { buildLinkMessage, partnerLinkUrl } from "@/lib/partner/golive";
import { regeneratePartnerLink } from "@/lib/partnerAdmin/golive";
import { setOfferArchived } from "@/lib/partnerAdmin/offersApi";
import { offersKey, OFFER_STATE_LABEL, offerState, type OfferState, type PartnerOfferRow } from "@/lib/partnerAdmin/offers";
import { whatsappInviteUrl } from "@/lib/partnerAdmin/whatsapp";
import { providerTypeLabel, providerUrl } from "@/lib/providers/types";
import { cn } from "@/lib/utils";

const SITE = "https://staymakom.com";
const day = (iso: string) => format(parseISO(iso), "d MMM yyyy 'à' HH:mm", { locale: fr });

const STATE_CLASS: Record<OfferState, string> = {
  archived: "text-muted-foreground line-through",
  signed: "bg-black text-white",
  to_resign: "border border-destructive/40 text-destructive",
  opened: "border border-black text-black",
  link: "bg-neutral-200 text-neutral-800",
  draft: "border border-dashed border-neutral-400 text-neutral-600",
};

const PHOTOS_LABEL: Record<NonNullable<PartnerOfferRow["photos_status"]>, string> = {
  later: "plus tard (à relancer)",
  someone_else: "quelqu'un d'autre doit les envoyer",
  sent: "reçues, à voir dans « Modifications demandées »",
};

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("Copie impossible. Sélectionne le texte à la main.");
  }
}

const listingUrl = (offer: PartnerOfferRow, item: PartnerOfferRow["items"][number]) =>
  item.kind === "hotel"
    ? `/admin/hotels2/edit/${item.id}`
    : item.kind === "stay"
    ? `/admin/experiences2/edit/${item.id}`
    : offer.provider.provider_type === "boat"
      ? `/admin/boats/edit/${item.id}`
      : `/admin/experiences2/standalone/edit/${item.id}`;

export function OfferList({ offers, onEdit }: { offers: PartnerOfferRow[]; onEdit: (offer: PartnerOfferRow) => void }) {
  const [showArchived, setShowArchived] = useState(false);
  const archived = offers.filter((o) => o.archived_at);
  const shown = showArchived ? archived : offers.filter((o) => !o.archived_at);

  return (
    <div className="space-y-3">
      {shown.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {showArchived ? "Aucune proposition archivée." : "Aucune proposition pour l'instant. Crée la première avec « + Nouvelle proposition »."}
        </p>
      ) : (
        shown.map((offer) => <OfferRow key={offer.id} offer={offer} onEdit={() => onEdit(offer)} />)
      )}
      {(archived.length > 0 || showArchived) && (
        <button type="button" className="text-xs text-muted-foreground underline underline-offset-4" onClick={() => setShowArchived((v) => !v)}>
          {showArchived ? "Revenir aux propositions en cours" : `Voir les archivées (${archived.length})`}
        </button>
      )}
    </div>
  );
}

function OfferRow({ offer, onEdit }: { offer: PartnerOfferRow; onEdit: () => void }) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: offersKey });
  const { provider } = offer;
  const state = offerState(offer);
  const url = offer.token ? partnerLinkUrl(SITE, offer.token) : null;
  const message = url ? buildLinkMessage({ language: provider.language, contactName: provider.contact_name, url }) : "";
  const whatsapp = url ? whatsappInviteUrl(provider.whatsapp, message) : null;

  const createLink = useMutation({
    mutationFn: () => regeneratePartnerLink(provider.id),
    onSuccess: () => {
      toast.success("Lien créé. Tu peux copier le message WhatsApp.");
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const archive = useMutation({
    mutationFn: () => setOfferArchived(offer.id, !offer.archived_at),
    onSuccess: () => {
      toast.success(offer.archived_at ? "Proposition remise en cours" : "Proposition archivée");
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <article className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={providerUrl(provider.id)} className="text-sm font-semibold text-foreground underline-offset-2 hover:underline">
              {provider.name}
            </Link>
            <span className="text-xs text-muted-foreground">{providerTypeLabel(provider.provider_type)}</span>
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", STATE_CLASS[state])}>{OFFER_STATE_LABEL[state]}</span>
            {!offer.commission_ready && (
              <span className="rounded-full border border-destructive/40 px-2 py-0.5 text-[11px] font-medium text-destructive">
                Commission à saisir pour signer
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {offer.items.map((item, i) => (
              <span key={item.id}>
                {i > 0 && " · "}
                <Link to={listingUrl(offer, item)} className="underline underline-offset-2">
                  {item.title}
                </Link>
                {item.status !== "published" && " (brouillon)"}
              </span>
            ))}
          </p>
          {offer.photos_status && <p className="text-xs text-foreground">Photos : {PHOTOS_LABEL[offer.photos_status]}</p>}
          <p className="text-xs text-muted-foreground">
            {offer.signed_at
              ? `Signé le ${day(offer.signed_at)}`
              : offer.first_opened_at
                ? `Ouvert le ${day(offer.first_opened_at)}${offer.last_seen_at ? `, dernière visite le ${day(offer.last_seen_at)}` : ""}`
                : `Modifiée le ${day(offer.updated_at)}`}
          </p>
        </div>
        <div className="flex gap-1">
          <Button type="button" size="sm" variant="ghost" onClick={onEdit}>
            <Pencil className="mr-1.5 h-4 w-4" /> Modifier
          </Button>
          <Button type="button" size="sm" variant="ghost" className="text-muted-foreground" disabled={archive.isPending} onClick={() => archive.mutate()}>
            {offer.archived_at ? <ArchiveRestore className="mr-1.5 h-4 w-4" /> : <Archive className="mr-1.5 h-4 w-4" />}
            {offer.archived_at ? "Remettre en cours" : "Archiver"}
          </Button>
        </div>
      </div>

      {!offer.archived_at && (
        <div className="flex flex-wrap gap-2">
          {!url ? (
            <Button type="button" size="sm" disabled={createLink.isPending} onClick={() => createLink.mutate()}>
              <Link2 className="mr-1.5 h-4 w-4" /> Créer le lien
            </Button>
          ) : (
            <>
              <Button type="button" size="sm" onClick={() => copy(message, "Message WhatsApp copié")}>
                <Copy className="mr-1.5 h-4 w-4" /> Copier le message
              </Button>
              {whatsapp && (
                <Button type="button" size="sm" variant="outline" asChild>
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="mr-1.5 h-4 w-4" /> Ouvrir WhatsApp
                  </a>
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" onClick={() => copy(url, "Lien copié")}>
                Copier le lien seul
              </Button>
              <Button type="button" size="sm" variant="outline" asChild>
                <a href={`/partner/link/${offer.token}`} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-1.5 h-4 w-4" /> Voir comme le partenaire
                </a>
              </Button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

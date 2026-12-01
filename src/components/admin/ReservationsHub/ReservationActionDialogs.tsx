/**
 * Fenêtres ouvertes par les boutons « Prochaine action » de la page Réservations :
 * envoi au prestataire, réponse du prestataire, résa chez le prestataire, conversion d'une demande en réservation,
 * lien de solde, encaissement, coût fournisseur et paiement du fournisseur.
 * Une seule fenêtre à la fois, choisie d'après l'action de la ligne.
 */

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Copy, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import CreateManualStandaloneBookingDialog from "@/components/admin/CreateManualStandaloneBookingDialog";
import ProviderBookingDialog from "./ProviderBookingDialog";
import CancellationDialog from "./CancellationDialog";
import EditHotelBookingDialog from "./EditHotelBookingDialog";
import { formatCurrency } from "@/components/admin/BookingsGrid/columnTypes";
import {
  archiveRequest,
  fetchBookingContact,
  fetchRequestForAction,
  getOrCreateBalanceLink,
  linkRequestToBooking,
  markClientPaid,
  markHotelClientPaid,
  markHotelSupplierPaid,
  markDossierBalanceCollected,
  markRequestSentToProvider,
  markSupplierPaid,
  recordProviderAnswer,
  saveHotelSupplierCost,
  saveSupplierCost,
  type BalanceLink,
} from "@/lib/reservations/actions";
import { FOLLOW_UP_LANGUAGES, buildNotAvailableMessage, buildProviderMessage, buildWhatsAppLink } from "@/lib/reservations/whatsapp";
import { LOST_REASON_OPTIONS } from "@/lib/reservations/archives";
import type { LostReason, NextAction, ReservationRow } from "@/lib/reservations/types";

export interface PendingAction {
  row: ReservationRow;
  action: NextAction;
}

interface Props {
  pending: PendingAction | null;
  onClose: () => void;
  // Appelé après chaque modification enregistrée, pour rafraîchir la liste.
  onDone: () => void;
}

interface DialogProps {
  row: ReservationRow;
  onClose: () => void;
  onDone: () => void;
}

const errorToast = (error: Error) => toast.error("Action impossible", { description: error.message });

const Loading = () => (
  <div className="flex justify-center py-6">
    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
  </div>
);

function SendToProviderDialog({ row, onClose, onDone }: DialogProps) {
  const { data: request, isLoading } = useQuery({
    queryKey: ["admin-reservation-request", row.id],
    queryFn: () => fetchRequestForAction(row.id),
  });
  const provider = request?.standalone_experiences?.providers;
  const message = request ? buildProviderMessage(request) : "";

  const markSent = useMutation({
    mutationFn: () => markRequestSentToProvider(row.id),
    onSuccess: () => {
      toast.success("Demande marquée comme envoyée au prestataire");
      onDone();
      onClose();
    },
    onError: errorToast,
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Envoyer au prestataire</DialogTitle>
          <DialogDescription>
            {row.client} · {row.product}
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Loading />
        ) : provider?.whatsapp ? (
          <>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Message pour {provider.name}</Label>
              <p className="rounded-md border bg-muted/40 p-3 text-sm">{message}</p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Annuler
              </Button>
              {/* Vrai lien cliquable : le navigateur ne le bloque pas comme une fenêtre surgissante. */}
              <Button asChild>
                <a
                  href={buildWhatsAppLink(provider.whatsapp, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markSent.mutate()}
                >
                  <MessageCircle className="h-4 w-4" />
                  Ouvrir WhatsApp
                </a>
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Aucun numéro WhatsApp n'est enregistré pour le prestataire de cette expérience. Ajoute-le dans sa fiche
              (Partenaires), ou contacte-le autrement puis marque la demande comme envoyée.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Fermer
              </Button>
              <Button variant="outline" disabled={markSent.isPending} onClick={() => markSent.mutate()}>
                Marquer comme envoyée
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProviderAnswerDialog({ row, onClose, onDone }: DialogProps) {
  // Après « Pas disponible », la fenêtre reste ouverte pour proposer de prévenir le client.
  const [declined, setDeclined] = useState(false);
  const { data: request } = useQuery({
    queryKey: ["admin-reservation-request", row.id],
    queryFn: () => fetchRequestForAction(row.id),
  });
  const answer = useMutation({
    mutationFn: (available: boolean) => recordProviderAnswer(row.id, available),
    onSuccess: (_data, available) => {
      toast.success(available ? "Dispo confirmée" : "Demande fermée : pas de disponibilité");
      onDone();
      if (available) onClose();
      else setDeclined(true);
    },
    onError: errorToast,
  });

  if (declined) {
    const city = request?.preferred_city;
    const alternativesUrl =
      row.type === "boat"
        ? `https://staymakom.com/boat${city ? `?city=${encodeURIComponent(city)}` : ""}`
        : "https://staymakom.com/experiences";
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Prévenir le client</DialogTitle>
            <DialogDescription>
              La demande de {row.client} est fermée. Tu peux le prévenir et lui proposer autre chose.
            </DialogDescription>
          </DialogHeader>
          {request?.customer_phone ? (
            <div className="flex flex-wrap gap-2">
              {FOLLOW_UP_LANGUAGES.map((language) => (
                <Button key={language.value} asChild variant="outline" size="sm">
                  <a
                    href={buildWhatsAppLink(
                      request.customer_phone,
                      buildNotAvailableMessage(request.customer_name || row.client, alternativesUrl, language.value),
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp · {language.label}
                  </a>
                </Button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Pas de numéro de téléphone pour ce client.</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Réponse du prestataire</DialogTitle>
          <DialogDescription>
            {row.client} · {row.product}. Le prestataire a-t-il de la disponibilité ?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" disabled={answer.isPending} onClick={() => answer.mutate(false)}>
            Pas disponible
          </Button>
          <Button disabled={answer.isPending} onClick={() => answer.mutate(true)}>
            Dispo confirmée
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Dispo OK : le prix doit être fixé avant tout lien de paiement. On ouvre donc la création de
// réservation, préremplie avec la demande. La réservation créée s'ouvre ensuite sur sa fiche,
// où se génère le lien d'acompte ou de paiement.
function ConvertRequestDialog({ row, onClose, onDone }: DialogProps) {
  const { data: request } = useQuery({
    queryKey: ["admin-reservation-request", row.id],
    queryFn: () => fetchRequestForAction(row.id),
  });
  if (!request) return null;
  return (
    <CreateManualStandaloneBookingDialog
      open
      onOpenChange={(open) => !open && onClose()}
      duplicateFrom={{
        standalone_experience_id: request.experience_id,
        booking_date: request.requested_date || "",
        adults_count: request.adults,
        children_count: request.children,
        customer_name: request.customer_name,
        customer_email: request.customer_email,
        customer_phone: request.customer_phone,
        internal_notes:
          [
            request.party_max ? `Fourchette demandée : ${request.adults}-${request.party_max} personnes` : null,
            request.message ? `Demande initiale : ${request.message}` : null,
          ]
            .filter(Boolean)
            .join(" · ") || undefined,
      }}
      onBookingCreated={async (bookingId) => {
        try {
          await linkRequestToBooking(row.id, bookingId);
        } catch (error) {
          toast.error("Réservation créée, mais la demande n'a pas pu être marquée convertie", {
            description: (error as Error).message,
          });
        }
        onDone();
      }}
    />
  );
}

// « Archiver » : la demande quitte le flux sans être supprimée, avec un motif à choisir.
// Elle reste dans les Archives, d'où elle peut être réouverte.
function ArchiveRequestDialog({ row, onClose, onDone }: DialogProps) {
  const [reason, setReason] = useState<LostReason | "">("");
  const [note, setNote] = useState("");
  const archive = useMutation({
    mutationFn: () => archiveRequest(row.id, reason as LostReason, note.trim() || null),
    onSuccess: () => {
      toast.success("Demande archivée");
      onDone();
      onClose();
    },
    onError: errorToast,
  });
  const valid = reason !== "" && (reason !== "autre" || note.trim() !== "");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Archiver la demande</DialogTitle>
          <DialogDescription>
            {row.client} · {row.product}. Elle quitte le flux et reste consultable dans les Archives.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) archive.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="archive-reason">Motif</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as LostReason)}>
              <SelectTrigger id="archive-reason">
                <SelectValue placeholder="Choisir un motif" />
              </SelectTrigger>
              <SelectContent>
                {LOST_REASON_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="archive-note">Note {reason === "autre" ? "" : "(facultatif)"}</Label>
            <Textarea id="archive-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={!valid || archive.isPending}>
              Archiver
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BalanceLinkDialog({ row, onClose, onDone }: DialogProps) {
  const balance = (row.amount ?? 0) - row.collected;
  const [link, setLink] = useState<BalanceLink | null>(null);
  const { data: contact } = useQuery({
    queryKey: ["admin-reservation-contact", row.id],
    queryFn: () => fetchBookingContact(row.id),
  });

  const createLink = useMutation({
    mutationFn: () => getOrCreateBalanceLink(row.id, balance),
    onSuccess: (created) => {
      setLink(created);
      onDone();
    },
    onError: errorToast,
  });

  const message = link
    ? `Bonjour ${contact?.customer_name ?? row.client}, voici le lien pour régler le solde de votre réservation "${contact?.title ?? row.product}" : ${link.checkoutUrl}`
    : "";

  const copyLink = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.checkoutUrl);
      toast.success("Lien copié");
    } catch {
      toast.error("Copie impossible : sélectionne le lien et copie-le à la main");
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lien de solde</DialogTitle>
          <DialogDescription>
            {row.client} · {row.product}. Reste à payer : {formatCurrency(balance, row.currency)}.
          </DialogDescription>
        </DialogHeader>
        {link ? (
          <>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Lien de paiement · {formatCurrency(link.amount, link.currency)}
              </Label>
              <p className="break-all rounded-md border bg-muted/40 p-3 text-sm">{link.checkoutUrl}</p>
              {contact && !contact.customer_phone && (
                <p className="text-xs text-muted-foreground">
                  Pas de numéro de téléphone pour ce client : copie le lien et envoie-le par un autre moyen.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={copyLink}>
                <Copy className="h-4 w-4" />
                Copier le lien
              </Button>
              {contact?.customer_phone && (
                <Button asChild>
                  <a href={buildWhatsAppLink(contact.customer_phone, message)} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    Envoyer sur WhatsApp
                  </a>
                </Button>
              )}
            </DialogFooter>
          </>
        ) : (
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button disabled={createLink.isPending} onClick={() => createLink.mutate()}>
              {createLink.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Créer le lien de solde
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ConfirmDialog({
  row,
  onClose,
  onDone,
  title,
  question,
  confirmLabel,
  successMessage,
  run,
}: DialogProps & {
  title: string;
  question: string;
  confirmLabel: string;
  successMessage: string;
  run: () => Promise<void>;
}) {
  const mutation = useMutation({
    mutationFn: run,
    onSuccess: () => {
      toast.success(successMessage);
      onDone();
      onClose();
    },
    onError: errorToast,
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {row.client} · {row.product}. {question}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SupplierCostDialog({ row, onClose, onDone }: DialogProps) {
  const [value, setValue] = useState("");
  const cost = parseFloat(value.replace(",", "."));
  const valid = value.trim() !== "" && !Number.isNaN(cost) && cost >= 0;
  const margin = valid && row.amount !== null ? row.amount - cost : null;

  const save = useMutation({
    mutationFn: () => (row.source === "hotel" ? saveHotelSupplierCost(row.id, cost, row.amount ?? 0) : saveSupplierCost(row.id, cost)),
    onSuccess: () => {
      toast.success("Coût fournisseur enregistré");
      onDone();
      onClose();
    },
    onError: errorToast,
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) save.mutate();
          }}
        >
          <DialogHeader>
            <DialogTitle>Coût fournisseur</DialogTitle>
            <DialogDescription>
              {row.client} · {row.product}. Montant client : {formatCurrency(row.amount, row.currency)}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="supplier-cost">Ce que tu dois au fournisseur ({row.currency})</Label>
            <Input
              id="supplier-cost"
              inputMode="decimal"
              autoFocus
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0"
            />
            {margin !== null && (
              <p className="text-xs text-muted-foreground">Marge : {formatCurrency(margin, row.currency)}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={!valid || save.isPending}>
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const ReservationActionDialogs = ({ pending, onClose, onDone }: Props) => {
  if (!pending) return null;
  const { row, action } = pending;
  // La clé remonte la fenêtre à chaque nouvelle ligne, pour repartir d'un état vierge.
  const common = { row, onClose, onDone };
  const instance = row.key;

  switch (action.kind) {
    case "send_to_provider":
      return <SendToProviderDialog key={instance} {...common} />;
    case "confirm_availability":
      return <ProviderAnswerDialog key={instance} {...common} />;
    case "book_with_provider":
    case "confirm_provider_booking":
      return <ProviderBookingDialog key={instance} {...common} />;
    case "send_deposit_link":
    case "send_payment_link":
    case "convert_request":
      return <ConvertRequestDialog key={instance} {...common} />;
    case "archive_request":
      return <ArchiveRequestDialog key={instance} {...common} />;
    case "edit_hotel_booking":
      return <EditHotelBookingDialog key={instance} bookingId={row.id} onClose={onClose} onDone={onDone} />;
    case "cancel_refund":
    case "refund_client":
    case "recover_supplier":
      return <CancellationDialog key={instance} {...common} />;
    case "send_balance_link":
      return <BalanceLinkDialog key={instance} {...common} />;
    case "confirm_collection":
      if (row.source === "dossier") {
        return (
          <ConfirmDialog
            key={instance}
            {...common}
            title="Confirmer le solde"
            question={`As-tu bien reçu le solde de ${formatCurrency((row.amount ?? 0) - row.collected, row.currency)} ? Le dossier passera en « Payé ».`}
            confirmLabel="Oui, le solde est encaissé"
            successMessage="Solde confirmé"
            run={() => markDossierBalanceCollected(row.id, row.amount ?? 0)}
          />
        );
      }
      // Hôtel saisi à la main avec un acompte : pas de lien de paiement, le solde se confirme ici.
      if (row.source === "hotel" && row.collected > 0) {
        return (
          <ConfirmDialog
            key={instance}
            {...common}
            title="Confirmer le solde"
            question={`As-tu bien reçu le solde de ${formatCurrency((row.amount ?? 0) - row.collected, row.currency)} ? La réservation passera en « Payé ».`}
            confirmLabel="Oui, le solde est encaissé"
            successMessage="Solde confirmé"
            run={() => markHotelClientPaid(row.id, row.amount ?? 0)}
          />
        );
      }
      return (
        <ConfirmDialog
          key={instance}
          {...common}
          title="Confirmer l'encaissement"
          question={`As-tu bien reçu ${formatCurrency(row.amount, row.currency)} du client ? La réservation passera en « Payé ».`}
          confirmLabel="Oui, c'est encaissé"
          successMessage="Encaissement confirmé"
          run={() => (row.source === "hotel" ? markHotelClientPaid(row.id, row.amount ?? 0) : markClientPaid(row.id))}
        />
      );
    case "enter_supplier_cost":
      return <SupplierCostDialog key={instance} {...common} />;
    case "pay_supplier":
      return (
        <ConfirmDialog
          key={instance}
          {...common}
          title="Paiement du fournisseur"
          question={`As-tu bien payé ${formatCurrency(row.supplierCost, row.currency)} au fournisseur ? Cette action ne déclenche aucun virement, elle note seulement que c'est fait.`}
          confirmLabel="Oui, c'est payé"
          successMessage="Fournisseur noté comme payé"
          run={() => (row.source === "hotel" ? markHotelSupplierPaid(row.id) : markSupplierPaid(row.id))}
        />
      );
  }
};

export default ReservationActionDialogs;

/**
 * Fenêtre « Modifier » d'une réservation d'hôtel : contact du client, voyageurs, chambre, formule,
 * langue de l'email et notes, avec envoi de la confirmation au client si on le souhaite.
 * Dates et montants se corrigent dans le mode Saisie.
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RESERVATIONS_QUERY_KEY } from "@/lib/reservations/queries";
import {
  fetchEditableHotelBooking,
  hotelBookingDetailsKey,
  hotelBookingForm,
  hotelBookingFormError,
  hotelBookingPatch,
  isManualHotelBooking,
  saveHotelBooking,
  sendHotelConfirmation,
  type EditableHotelBooking,
  type HotelBookingForm,
  type HotelEmailLang,
} from "@/lib/reservations/hotelBooking";

const LANGUAGES: { value: HotelEmailLang; label: string }[] = [
  { value: "fr", label: "Français" },
  { value: "en", label: "Anglais" },
  { value: "he", label: "Hébreu" },
];

const NO_BOARD = "none";
const BOARDS = [
  { value: NO_BOARD, label: "Non précisée" },
  { value: "RO", label: "Chambre seule" },
  { value: "BB", label: "Petit-déjeuner inclus" },
  { value: "HB", label: "Demi-pension" },
  { value: "FB", label: "Pension complète" },
  { value: "AI", label: "Tout compris" },
];

interface FormProps {
  booking: EditableHotelBooking;
  onClose: () => void;
  onDone?: () => void;
}

const EditForm = ({ booking, onClose, onDone }: FormProps) => {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<HotelBookingForm>(() => hotelBookingForm(booking));
  const manual = isManualHotelBooking(booking);
  const error = hotelBookingFormError(form, manual);
  const set = (patch: Partial<HotelBookingForm>) => setForm((f) => ({ ...f, ...patch }));

  const save = useMutation({
    mutationFn: async (sendEmail: boolean) => {
      await saveHotelBooking(booking.id, hotelBookingPatch(form, manual));
      // Les modifications sont enregistrées : un email qui ne part pas ne doit pas les faire croire perdues.
      const emailError = sendEmail ? await sendHotelConfirmation(booking.id).then(() => null, (e: Error) => e.message) : null;
      return { sendEmail, emailError };
    },
    onSuccess: ({ sendEmail, emailError }) => {
      queryClient.invalidateQueries({ queryKey: hotelBookingDetailsKey(booking.id) });
      queryClient.invalidateQueries({ queryKey: RESERVATIONS_QUERY_KEY });
      onDone?.();
      if (emailError) {
        toast.error("Réservation enregistrée, mais l'email n'est pas parti", { description: emailError });
        return;
      }
      toast.success(sendEmail ? `Email de confirmation envoyé à ${form.customer_email.trim()}` : "Réservation mise à jour");
      onClose();
    },
    onError: (e: Error) => toast.error("Modification impossible", { description: e.message }),
  });

  return (
    <>
      <div className="space-y-4 py-2">
        {manual && (
          <div className="grid grid-cols-[1fr_90px] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="hotel-edit-name">Nom du client *</Label>
              <Input id="hotel-edit-name" value={form.customer_name} onChange={(e) => set({ customer_name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="hotel-edit-pax">Pers. *</Label>
              <Input id="hotel-edit-pax" type="number" min={1} value={form.party_size} onChange={(e) => set({ party_size: e.target.value })} />
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="hotel-edit-email">Email du client</Label>
            <Input id="hotel-edit-email" type="email" value={form.customer_email} onChange={(e) => set({ customer_email: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="hotel-edit-phone">Téléphone</Label>
            <Input id="hotel-edit-phone" value={form.customer_phone} onChange={(e) => set({ customer_phone: e.target.value })} />
          </div>
        </div>

        {manual && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="hotel-edit-room">Chambre</Label>
              <Input id="hotel-edit-room" placeholder="ex. Deluxe vue mer" value={form.room_name} onChange={(e) => set({ room_name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Formule</Label>
              <Select value={form.board_type || NO_BOARD} onValueChange={(v) => set({ board_type: v === NO_BOARD ? "" : v })}>
                <SelectTrigger aria-label="Formule">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BOARDS.map((b) => (
                    <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label>Langue de l'email</Label>
          <Select value={form.preferred_lang} onValueChange={(v) => set({ preferred_lang: v as HotelEmailLang })}>
            <SelectTrigger aria-label="Langue de l'email">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((l) => (
                <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="hotel-edit-notes">Notes internes <span className="font-normal text-muted-foreground">(jamais visibles du client)</span></Label>
          <Textarea id="hotel-edit-notes" rows={2} value={form.internal_notes} onChange={(e) => set({ internal_notes: e.target.value })} />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
      <DialogFooter className="gap-2">
        {!booking.is_cancelled && (
          <Button variant="outline" onClick={() => save.mutate(true)} disabled={!!error || !form.customer_email.trim() || save.isPending}>
            <Mail className="h-4 w-4" />
            Enregistrer et envoyer la confirmation
          </Button>
        )}
        <Button onClick={() => save.mutate(false)} disabled={!!error || save.isPending}>
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Enregistrer
        </Button>
      </DialogFooter>
    </>
  );
};

interface Props {
  bookingId: string;
  onClose: () => void;
  onDone?: () => void;
}

const EditHotelBookingDialog = ({ bookingId, onClose, onDone }: Props) => {
  // Toujours relue à l'ouverture : on ne part jamais d'une copie ancienne de la réservation.
  const { data: booking, isFetching, error } = useQuery({
    queryKey: ["admin-hotel-booking-edit", bookingId],
    queryFn: () => fetchEditableHotelBooking(bookingId),
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier la réservation</DialogTitle>
          <DialogDescription>
            {booking && !isManualHotelBooking(booking)
              ? "Réservation synchronisée avec l'hôtel : seuls le contact, la langue et les notes se modifient ici."
              : "Les dates et les montants se modifient dans le mode Saisie."}
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p className="text-sm text-destructive">{(error as Error).message}</p>
        ) : booking && !isFetching ? (
          <EditForm booking={booking} onClose={onClose} onDone={onDone} />
        ) : (
          <div className="flex justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EditHotelBookingDialog;

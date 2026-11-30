// Le calendrier d'une expérience, enregistré tout seul. Partagé par l'accueil (14 jours) et l'écran
// « Mon calendrier ».

import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setPartnerAvailability, partnerKeys } from "@/lib/partner/api";
import { usePartner } from "@/lib/partner/context";
import { SPACE_TEXTS } from "@/lib/partner/i18n-space";
import { bookedDates, isDateOpen, toggleDate, toIsoDate, weekdayNumber } from "@/lib/partner/logic";
import { useAutosave } from "@/lib/partner/useAutosave";
import type { PartnerBooking, PartnerExperienceDetail } from "@/lib/partner/types";
import type { DayState } from "./DayCell";

export function useCalendar(experience: PartnerExperienceDetail, bookings: PartnerBooking[]) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const queryClient = useQueryClient();
  const today = toIsoDate(new Date());
  const booked = bookedDates(bookings, experience.id);

  const autosave = useAutosave(experience.availability, async (value) => {
    const applied = await setPartnerAvailability(experience.id, value);
    // L'autre écran repart de ce qui est vraiment enregistré, sans recharger celui-ci.
    queryClient.setQueryData<PartnerExperienceDetail>(partnerKeys.experience(experience.id), (current) =>
      current ? { ...current, availability: applied } : current,
    );
    queryClient.invalidateQueries({ queryKey: partnerKeys.experiences });
  });

  const stateOf = (date: string): DayState =>
    date < today ? "past" : booked.has(date) ? "booked" : isDateOpen(autosave.value, date) ? "open" : "closed";

  const tap = (date: string) => {
    if (booked.has(date)) {
      toast.message(t.bookedDay);
      return;
    }
    if (autosave.value.availability_mode !== "whitelist" && !autosave.value.available_days.includes(weekdayNumber(date))) {
      toast.message(t.weekdayClosed);
      return;
    }
    autosave.change(toggleDate(autosave.value, date));
  };

  return { ...autosave, stateOf, tap, today };
}

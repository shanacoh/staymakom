// « Mon calendrier » : comment j'ouvre, mes jours, le mois en vert et rose, mes créneaux, mes règles. Tout
// s'enregistre tout seul.

import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import { DayCell, DayLegend } from "@/components/partner/space/DayCell";
import { AutosaveNote, BLACK_BUTTON, Label, LINE_BUTTON, Panel, ScreenBar } from "@/components/partner/space/parts";
import { useCalendar } from "@/components/partner/space/useCalendar";
import { Empty, PageLoader } from "@/components/partner/ui";
import { accountAccess, goliveKeys } from "@/lib/partner/access";
import { fetchPartnerBookings, fetchPartnerExperience, partnerKeys } from "@/lib/partner/api";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { formatPartnerMonth } from "@/lib/partner/i18n";
import { SPACE_TEXTS } from "@/lib/partner/i18n-space";
import { addTimeSlot, displayText, monthCells, removeTimeSlot, toggleWeekday } from "@/lib/partner/logic";
import { closePeriod, datesBetween, openModeOf, withOpenMode, type OpenMode } from "@/lib/partner/space";
import { usePartnerSpace } from "@/lib/partner/spaceApi";
import { useAutosave } from "@/lib/partner/useAutosave";
import type { PartnerBooking, PartnerExperienceDetail, PartnerListing, PartnerRules } from "@/lib/partner/types";
import { formatTimeSlot } from "@/lib/timeSlots";
import { cn } from "@/lib/utils";

const MODES: OpenMode[] = ["every_day", "some_days", "dates"];
// Semaine israélienne : dimanche (7) d'abord.
const WEEK = [7, 1, 2, 3, 4, 5, 6];
const SELECT = "min-h-[40px] rounded-[10px] border border-[#E8E0D4] bg-white px-3 text-[14px] text-neutral-900 focus:border-neutral-900 focus:outline-none";

export default function CalendarPage() {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const session = usePartnerSession();
  const [params, setParams] = useSearchParams();
  const space = usePartnerSpace();
  const pages = (space.data?.pages ?? []).filter((p) => p.kind === "experience" && p.is_primary);
  const id = pages.find((p) => p.id === params.get("exp"))?.id ?? pages[0]?.id ?? "";
  const detail = useQuery({ queryKey: partnerKeys.experience(id), queryFn: () => fetchPartnerExperience(id), enabled: !!id });
  const listing = useQuery({
    queryKey: goliveKeys.listing(accountAccess.scope, "experience", id),
    queryFn: () => accountAccess.listing("experience", id),
    enabled: !!id,
  });
  // Les réservations ne sont lisibles qu'une fois le contrat signé.
  const bookings = useQuery({ queryKey: partnerKeys.bookings, queryFn: fetchPartnerBookings, enabled: !session.terms.must_accept });

  if (space.isLoading) return <PageLoader label={base.loading} />;

  return (
    <div className="space-y-6">
      <div>
        <ScreenBar title={t.myCalendar} />
        <h1 className="text-[26px] font-bold leading-tight text-neutral-900">{t.datesTitle}</h1>
        <p className="mt-1 text-[15px] leading-relaxed text-neutral-600">{t.datesIntro}</p>
      </div>
      {pages.length === 0 ? (
        <Empty>{session.provider.provider_type === "hotel" ? t.noCalendar : t.noPage}</Empty>
      ) : (
        <>
          <label className="block space-y-1.5">
            <span className="text-[13px] text-neutral-500">{t.onePer}</span>
            <select
              value={id}
              onChange={(e) => setParams({ exp: e.target.value }, { replace: true })}
              className="min-h-[50px] w-full rounded-[12px] border border-neutral-900 bg-white px-4 text-[15px] font-bold text-neutral-900"
            >
              {pages.map((page) => (
                <option key={page.id} value={page.id}>
                  {displayText(page, "title", lang) || page.slug}
                </option>
              ))}
            </select>
          </label>
          {detail.isError || listing.isError ? (
            <Empty>{base.errorGeneric}</Empty>
          ) : !detail.data || !listing.data || bookings.isLoading ? (
            <PageLoader label={base.loading} />
          ) : (
            <Editor key={id} experience={detail.data} listing={listing.data} bookings={bookings.data ?? []} />
          )}
        </>
      )}
    </div>
  );
}

function Editor({ experience, listing, bookings }: { experience: PartnerExperienceDetail; listing: PartnerListing; bookings: PartnerBooking[] }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const calendar = useCalendar(experience, bookings);
  const { value, change } = calendar;
  // « Certains jours » reste choisi même si les sept jours sont cochés pendant qu'il règle sa semaine.
  const [mode, setMode] = useState<OpenMode>(() => openModeOf(value));
  let step = 0;
  const n = () => `${(step += 1)} · `;

  return (
    <div className="space-y-6">
      <section>
        <Label>{n() + t.q1}</Label>
        <div className="space-y-2" role="radiogroup" aria-label={t.q1}>
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => {
                if (mode === m) return;
                setMode(m);
                change(withOpenMode(value, m));
              }}
              className={cn(
                "block w-full rounded-[12px] border px-4 py-3 text-start",
                mode === m ? "border-neutral-900 bg-neutral-900 text-white" : "border-[#E8E0D4] bg-white text-neutral-900 hover:border-neutral-400",
              )}
            >
              <span className="block text-[15px] font-bold">{t.modes[m].title}</span>
              <span className={cn("block text-[13px]", mode === m ? "text-white/80" : "text-neutral-500")}>{t.modes[m].text}</span>
            </button>
          ))}
        </div>
      </section>

      {mode === "some_days" && (
        <section>
          <Label>{n() + t.q2}</Label>
          <Weekdays days={value.available_days} onToggle={(day) => change(toggleWeekday(value, day))} />
        </section>
      )}

      <MonthSection label={n()} calendar={calendar} />

      <ClosePeriod
        today={calendar.today}
        onClose={(from, to) => {
          change(closePeriod(value, from, to));
          toast.success(t.periodDone(datesBetween(from, to).length));
        }}
      />

      <section>
        <Label>{n() + t.q4}</Label>
        <Slots slots={value.time_slots} onRemove={(slot) => change(removeTimeSlot(value, slot))} onAdd={(input) => {
          const next = addTimeSlot(value, input);
          if (next) change(next);
          return !!next;
        }} />
      </section>

      <section>
        <Label>{n() + t.q5}</Label>
        <Rules experienceId={experience.id} listing={listing} />
      </section>

      <AutosaveNote state={calendar.state} onRetry={calendar.retry} />
    </div>
  );
}

function Weekdays({ days, onToggle }: { days: number[]; onToggle: (day: number) => void }) {
  const { t: base } = usePartner();
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {WEEK.map((day, i) => {
        const open = days.includes(day);
        return (
          <button
            key={day}
            type="button"
            aria-pressed={open}
            aria-label={base.weekdaysLong[day - 1]}
            onClick={() => onToggle(day)}
            className={cn(
              "min-h-[46px] rounded-[10px] border text-[12px] font-bold",
              open ? "border-[#4B7A57] bg-[#4B7A57] text-white" : "border-[#E0A3A3] bg-[#FBEDED] text-brand",
            )}
          >
            {base.weekdaysShort[i]}
          </button>
        );
      })}
    </div>
  );
}

function MonthSection({ label, calendar }: { label: string; calendar: ReturnType<typeof useCalendar> }) {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  // En toute fin de mois, on montre directement le mois suivant.
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    now.setDate(now.getDate() + 3);
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const monthKey = `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`;
  const move = (delta: number) =>
    setCursor(({ year, month }) => {
      const next = new Date(year, month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  const arrow = "flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E0D4] bg-white disabled:opacity-30";

  return (
    <section>
      <Label aside={t.tapSwitch}>{label + formatPartnerMonth(monthKey, lang)}</Label>
      <Panel className="p-3">
        <div className="mb-2 flex items-center justify-between">
          <button type="button" aria-label="←" disabled={monthKey <= calendar.today.slice(0, 7)} onClick={() => move(-1)} className={arrow}>
            <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </button>
          <p className="text-[14px] font-bold capitalize">{formatPartnerMonth(monthKey, lang)}</p>
          <button type="button" aria-label="→" onClick={() => move(1)} className={arrow}>
            <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {base.weekdaysShort.map((name) => (
            <span key={name} className="py-1 text-[11px] text-neutral-500">
              {name}
            </span>
          ))}
          {monthCells(cursor.year, cursor.month).map((date, i) =>
            date ? <DayCell key={date} date={date} state={calendar.stateOf(date)} onTap={() => calendar.tap(date)} /> : <span key={`empty-${i}`} />,
          )}
        </div>
        <DayLegend />
      </Panel>
    </section>
  );
}

function ClosePeriod({ today, onClose }: { today: string; onClose: (from: string, to: string) => void }) {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={LINE_BUTTON}>
        {t.closePeriod}
      </button>
    );
  }
  const input = "min-h-[46px] w-full rounded-[10px] border border-[#E8E0D4] bg-white px-3 text-[15px]";
  return (
    <Panel className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1 text-[13px] font-semibold">
          {t.periodFrom}
          <input type="date" min={today} value={from} onChange={(e) => setFrom(e.target.value)} className={input} />
        </label>
        <label className="space-y-1 text-[13px] font-semibold">
          {t.periodTo}
          <input type="date" min={from || today} value={to} onChange={(e) => setTo(e.target.value)} className={input} />
        </label>
      </div>
      <button
        type="button"
        disabled={datesBetween(from, to).length === 0}
        className={BLACK_BUTTON}
        onClick={() => {
          onClose(from, to);
          setOpen(false);
          setFrom("");
          setTo("");
        }}
      >
        {t.periodClose}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="w-full text-center text-[13px] text-neutral-500 underline underline-offset-4">
        {base.cancel}
      </button>
    </Panel>
  );
}

function Slots({ slots, onAdd, onRemove }: { slots: string[]; onAdd: (input: string) => boolean; onRemove: (slot: string) => void }) {
  const { t: base, lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const [adding, setAdding] = useState(false);
  const [input, setInput] = useState("");
  const [invalid, setInvalid] = useState(false);
  const add = () => {
    const ok = onAdd(input);
    setInvalid(!ok);
    if (!ok) return;
    setInput("");
    setAdding(false);
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {slots.map((slot) => (
          <span key={slot} className="flex min-h-[46px] items-center gap-2 rounded-full bg-neutral-900 pe-3 ps-4 text-[15px] font-bold text-white">
            <bdi dir="ltr">{formatTimeSlot(slot, lang)}</bdi>
            <button type="button" aria-label={`${base.cancel} ${slot}`} onClick={() => onRemove(slot)} className="rounded-full p-1 text-white/70 hover:text-white">
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </span>
        ))}
        {adding ? (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <input
              autoFocus
              type="time"
              dir="ltr"
              aria-label={t.addSlot}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setInvalid(false);
              }}
              className="min-h-[46px] rounded-full border border-neutral-900 bg-white px-4 text-[15px]"
            />
            <button type="submit" className="min-h-[46px] rounded-full border border-neutral-900 px-4 text-[14px] font-bold">
              OK
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="min-h-[46px] rounded-full border border-dashed border-neutral-400 px-4 text-[14px] font-medium text-neutral-900">
            {t.addSlot}
          </button>
        )}
      </div>
      {invalid && <p className="text-[12px] text-brand">{t.slotInvalid}</p>}
      {slots.length === 0 && <p className="text-[13px] text-neutral-500">{t.slotsHint}</p>}
    </div>
  );
}

type RuleDraft = Pick<PartnerRules, "min_party" | "max_party" | "min_age" | "lead_time_days" | "private_groups_only">;

function Rules({ experienceId, listing }: { experienceId: string; listing: PartnerListing }) {
  const { lang } = usePartner();
  const t = SPACE_TEXTS[lang];
  const c = listing.content;
  // L'équipe reçoit un email à chaque enregistrement des règles : on attend qu'il ait fini.
  const { value, change, state, retry } = useAutosave<RuleDraft>(
    {
      min_party: Number(c.min_party ?? 1),
      max_party: Number(c.max_party ?? 10),
      min_age: c.min_age == null ? null : Number(c.min_age),
      lead_time_days: Number(c.lead_time_days ?? 0),
      private_groups_only: Boolean(c.private_groups_only),
    },
    (rules) => accountAccess.setRules(experienceId, rules),
    2500,
  );
  const set = (patch: Partial<RuleDraft>) => change({ ...value, ...patch });
  const withCurrent = (list: number[], current: number | null) => (current == null || list.includes(current) ? list : [...list, current].sort((a, b) => a - b));
  const counts = withCurrent(withCurrent(Array.from({ length: 30 }, (_, i) => i + 1).concat([40, 50]), value.min_party), value.max_party);
  const row = "flex min-h-[56px] items-center justify-between gap-3 py-2 text-[15px] text-neutral-900";

  return (
    <Panel className="py-1">
      <div className="divide-y divide-[#F0EBE2]">
        <label className={row}>
          {t.bookAtLeast}
          <select className={SELECT} value={value.lead_time_days ?? 0} onChange={(e) => set({ lead_time_days: Number(e.target.value) })}>
            {withCurrent([0, 1, 2, 3, 7], value.lead_time_days).map((d) => (
              <option key={d} value={d}>
                {t.lead(d)}
              </option>
            ))}
          </select>
        </label>
        <div className={row}>
          <span>{t.perSlot}</span>
          <span className="flex items-center gap-2">
            <select aria-label={`${t.perSlot} min`} className={SELECT} value={value.min_party} onChange={(e) => {
              const min = Number(e.target.value);
              set({ min_party: min, max_party: Math.max(min, value.max_party) });
            }}>
              {counts.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {t.to}
            <select aria-label={`${t.perSlot} max`} className={SELECT} value={value.max_party} onChange={(e) => {
              const max = Number(e.target.value);
              set({ max_party: max, min_party: Math.min(max, value.min_party) });
            }}>
              {counts.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </span>
        </div>
        <label className={row}>
          {t.minAge}
          <select className={SELECT} value={value.min_age ?? ""} onChange={(e) => set({ min_age: e.target.value === "" ? null : Number(e.target.value) })}>
            <option value="">{t.noMin}</option>
            {withCurrent([3, 5, 6, 8, 10, 12, 14, 16, 18, 21], value.min_age).map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <div className={row}>
          <span id="private-only">{t.privateOnly}</span>
          <button
            type="button"
            role="switch"
            aria-checked={value.private_groups_only}
            aria-labelledby="private-only"
            onClick={() => set({ private_groups_only: !value.private_groups_only })}
            className={cn("flex h-8 w-14 items-center rounded-full px-1 transition-colors", value.private_groups_only ? "justify-end bg-neutral-900" : "justify-start bg-[#CFC8BB]")}
          >
            <span className="h-6 w-6 rounded-full bg-white" />
          </button>
        </div>
      </div>
      {state === "error" && (
        <button type="button" onClick={retry} className="pb-3 text-[12px] font-semibold text-brand underline underline-offset-4">
          {t.saveFailed}
        </button>
      )}
    </Panel>
  );
}

import { Link } from "react-router-dom";
import V3Header from "@/components/V3Header";
import { OptionsChecklist } from "@/components/itinerary/OptionsChecklist";
import {
  CHAPTERS,
  DATES,
  HERO_IMAGE,
  LETS_DISCUSS,
  OPTION_QUESTIONS,
  PHOTO_CREDITS,
  SERVICES,
  type Chapter,
  type Day,
  type Note,
  type Slot,
  type Stay,
} from "@/data/itineraireBenny";

// Page itinéraire de Benny, en français. Même mise en page que les itinéraires de Jade et Vern : cartes d'une journée de même hauteur,
// qui défilent au doigt sur téléphone et se rangent en grille sur ordinateur.
const CARD = "relative min-h-[17rem] w-[78%] shrink-0 snap-start overflow-hidden rounded-xl sm:w-[46%] md:w-auto";

// Sur ordinateur, une journée de 2 ou 3 moments prend toute la largeur au lieu de laisser un trou.
const DESKTOP_COLUMNS: Record<number, string> = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };

const MOMENT = "font-sans text-[10px] uppercase tracking-[0.25em]";

function OptionList({ options, light }: { options: string[]; light: boolean }) {
  return (
    <ul className="mt-2.5 space-y-1">
      {options.map((option) => (
        <li
          key={option}
          className={`flex items-start gap-2 font-sans text-[12px] leading-snug ${
            light ? "text-white/85" : "text-foreground/70"
          }`}
        >
          <span className={`mt-[7px] h-px w-3 shrink-0 ${light ? "bg-white/60" : "bg-[#ad1414]/50"}`} />
          {option}
        </li>
      ))}
    </ul>
  );
}

function SlotCard({ slot }: { slot: Slot }) {
  const light = !!slot.photo;

  return (
    <div
      className={`${CARD} flex flex-col justify-end p-4 ${
        light ? "text-white" : "border border-border bg-muted/40 text-foreground"
      }`}
    >
      {slot.photo && (
        <>
          <img src={slot.photo} alt={slot.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
        </>
      )}
      <div className="relative">
        <p className={`${MOMENT} ${light ? "text-white/75" : "text-muted-foreground"}`}>{slot.moment}</p>
        <p className="mt-1.5 font-sans text-[15px] font-bold uppercase leading-snug tracking-[0.04em]">{slot.title}</p>
        {slot.description && (
          <p className={`mt-1.5 font-sans text-[12px] leading-relaxed ${light ? "text-white/85" : "text-foreground/70"}`}>
            {slot.description}
          </p>
        )}
        {slot.options && <OptionList options={slot.options} light={light} />}
      </div>
    </div>
  );
}

function DayBlock({ day }: { day: Day }) {
  return (
    <div className="border-t border-border py-8">
      <div className="mx-auto max-w-5xl px-5">
        <p className="font-sans text-[10px] font-bold uppercase tracking-[0.25em] text-[#ad1414]">
          Jour {day.number} <span className="font-normal text-muted-foreground">· {day.date}</span>
        </p>
        <h3 className="mt-1 font-sans text-lg font-bold uppercase tracking-[0.02em] text-foreground sm:text-xl">
          {day.title}
        </h3>
      </div>

      <div className="mx-auto mt-4 max-w-5xl">
        <div className={`scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 md:grid ${DESKTOP_COLUMNS[day.slots.length] ?? "md:grid-cols-4"} md:overflow-visible`}>
          {day.slots.map((slot) => (
            <SlotCard key={`${slot.moment}-${slot.title}`} slot={slot} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Petit encadré sous le bandeau d'une étape non détaillée (Tel Aviv, Jérusalem). */
function NoteBlock({ note }: { note: Note }) {
  return (
    <div className="px-5 py-8">
      <div className="mx-auto max-w-xl rounded-xl border border-[#ad1414]/20 bg-[#fdf0ef] px-6 py-5">
        <p className="font-sans text-[10px] font-bold uppercase tracking-[0.25em] text-[#ad1414]">{note.title}</p>
        <p className="mt-2 font-sans text-[13px] leading-relaxed text-foreground/80">{note.text}</p>
        {note.link && (
          <Link
            to={note.link.href}
            className="mt-4 inline-flex rounded-full bg-[#ad1414] px-5 py-2.5 font-sans text-[11px] font-bold uppercase tracking-[0.16em] text-white transition-opacity hover:opacity-90"
          >
            {note.link.label}
          </Link>
        )}
        {note.ideasIntro && (
          <p className="mt-5 border-t border-[#ad1414]/15 pt-4 font-sans text-[13px] leading-relaxed text-foreground/80">
            {note.ideasIntro}
          </p>
        )}
        {note.ideas && (
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {note.ideas.map((idea) => (
              <li key={idea} className="flex items-start gap-2 font-sans text-[13px] leading-snug text-foreground/80">
                <span className="mt-[8px] h-px w-3 shrink-0 bg-[#ad1414]/60" />
                {idea}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Les hôtels proposés pour une étape, sous leur nom d'ambiance. */
function StaysBlock({ stays }: { stays: Stay[] }) {
  return (
    <div className="border-t border-border bg-muted/30 py-8">
      <div className="mx-auto max-w-5xl px-5">
        <p className="font-sans text-[10px] font-bold uppercase tracking-[0.25em] text-[#ad1414]">Où dormir</p>
        <h3 className="mt-1 font-sans text-lg font-bold uppercase tracking-[0.02em] text-foreground sm:text-xl">
          Notre sélection
        </h3>
      </div>
      <div className="mx-auto mt-4 max-w-5xl">
        <div className="scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 md:grid md:grid-cols-3 md:overflow-visible">
          {stays.map((stay) => (
            <div key={stay.name} className="w-[70%] shrink-0 snap-start sm:w-[42%] md:w-auto">
              <div className="aspect-[4/3] overflow-hidden rounded-xl">
                <img src={stay.photo} alt={stay.name} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <p className="mt-2.5 font-sans text-[13px] font-bold uppercase tracking-[0.06em] text-foreground">
                {stay.name}
              </p>
              <p className="mt-0.5 font-sans text-[12px] leading-relaxed text-foreground/70">{stay.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ChapterSection({ chapter }: { chapter: Chapter }) {
  // Tel Aviv et Jérusalem : un bandeau plus bas et un petit encadré. Tsfat et Kinneret : bandeau plus haut, puis les journées.
  const detailed = chapter.list.length > 0;

  return (
    <section id={chapter.id} className="scroll-mt-16">
      <div className={`relative flex items-center justify-center ${detailed ? "h-56 sm:h-72" : "h-40 sm:h-52"}`}>
        <img src={chapter.photo} alt={chapter.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative px-5 text-center text-white">
          <p className="font-sans text-[10px] uppercase tracking-[0.25em] text-white/80">
            {chapter.days} · {chapter.dates}
          </p>
          <h2 className="mt-1.5 font-sans text-2xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
            {chapter.name}
          </h2>
          {chapter.intro && <p className="mt-2 font-sans text-[13px] text-white/85">{chapter.intro}</p>}
        </div>
      </div>

      {chapter.note && <NoteBlock note={chapter.note} />}
      {chapter.list.map((day) => (
        <DayBlock key={day.number} day={day} />
      ))}
      {chapter.stays && <StaysBlock stays={chapter.stays} />}
    </section>
  );
}

const ItineraireBenny = () => {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <V3Header />

      {/* Hero */}
      <section className="relative flex h-[56vh] min-h-[360px] items-center justify-center md:h-[60vh]">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${HERO_IMAGE})` }} />
        <div className="absolute inset-0 bg-black/45" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center text-white sm:px-6">
          <p
            className="mb-4 font-sans text-xs uppercase tracking-[0.18em] text-white/75 opacity-0 animate-hero-fade-up sm:text-sm"
            style={{ animationDelay: "0ms" }}
          >
            STAYMAKOM · Itinéraire privé
          </p>
          <h1
            className="text-center font-sans text-[34px] font-bold uppercase leading-[1.05] tracking-[0.02em] text-white opacity-0 drop-shadow-lg animate-hero-fade-up sm:text-5xl md:text-6xl"
            style={{ animationDelay: "150ms" }}
          >
            12 jours en Israël
          </h1>
          <p
            className="mt-4 font-sans text-sm uppercase tracking-[0.14em] text-white/85 opacity-0 animate-hero-fade-up sm:text-base"
            style={{ animationDelay: "300ms" }}
          >
            Benny · Tel Aviv, Jérusalem, Tsfat & Kinneret
          </p>
          <p
            className="mx-auto mt-4 max-w-md font-sans text-[15px] leading-relaxed text-white/85 opacity-0 animate-hero-fade-up sm:text-lg"
            style={{ animationDelay: "450ms" }}
          >
            {DATES}. Une première version, à ajuster ensemble.
          </p>
        </div>
      </section>

      {/* Sommaire : les quatre étapes */}
      <nav className="border-b border-border">
        <div className="mx-auto grid max-w-5xl grid-cols-4 divide-x divide-border">
          {CHAPTERS.map((chapter) => (
            <a key={chapter.id} href={`#${chapter.id}`} className="group px-1 py-4 text-center">
              <p className="font-sans text-[10px] font-bold uppercase tracking-[0.06em] text-foreground transition-colors group-hover:text-[#ad1414] sm:text-sm">
                {chapter.name}
              </p>
              <p className="mt-0.5 font-sans text-[9px] uppercase tracking-[0.14em] text-muted-foreground sm:text-[10px]">
                {chapter.dates}
              </p>
            </a>
          ))}
        </div>
      </nav>

      {CHAPTERS.map((chapter) => (
        <ChapterSection key={chapter.id} chapter={chapter} />
      ))}

      {/* Tout ce qu'on réserve et organise pour eux */}
      <section className="border-t border-border px-5 py-14">
        <div className="mx-auto max-w-md text-center">
          <h2 className="font-sans text-xl font-bold uppercase tracking-[0.02em] text-foreground sm:text-2xl">
            {SERVICES.title}
          </h2>
          <div className="mx-auto mt-4 h-px w-8 bg-[#ad1414]" />
          <p className="mt-4 font-sans text-[13px] leading-relaxed text-foreground/70">{SERVICES.intro}</p>
        </div>
        <ul className="mx-auto mt-6 max-w-md divide-y divide-border border-y border-border">
          {SERVICES.list.map((service) => (
            <li key={service.title} className="py-3 text-center">
              <p className="font-sans text-[12px] font-bold uppercase tracking-[0.08em] text-foreground">
                {service.title}
              </p>
              <p className="mt-0.5 font-sans text-[12px] leading-relaxed text-foreground/70">{service.description}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Les choix à faire ensemble */}
      <section className="bg-muted/40 px-5 py-14">
        <div className="mx-auto max-w-md text-center">
          <h2 className="font-sans text-xl font-bold uppercase tracking-[0.02em] text-foreground sm:text-2xl">
            Quelques choix à faire ensemble
          </h2>
          <div className="mx-auto mt-4 h-px w-8 bg-[#ad1414]" />
          <p className="mb-6 mt-4 font-sans text-[13px] leading-relaxed text-foreground/70">
            Cochez ce qui vous tente, autant de cases que vous voulez, et envoyez-le nous. On s'occupe du reste.
          </p>
          <OptionsChecklist
            questions={OPTION_QUESTIONS}
            undecidedChoice={LETS_DISCUSS}
            commentLabel="Autre chose ?"
            commentPlaceholder="Ce que vous aimeriez nous dire ou changer..."
            buttonLabel="Envoyer mes réponses sur WhatsApp"
            whatsappIntro="Bonjour Shana ! Voici mes réponses pour l'itinéraire en Israël (Benny, du 20 au 31 décembre) :"
          />
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center">
        <p className="font-sans text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          STAYMAKOM · The Israel most people never find
        </p>
        <p className="mt-2 font-sans text-[10px] text-muted-foreground/70">{PHOTO_CREDITS}</p>
      </footer>
    </div>
  );
};

export default ItineraireBenny;

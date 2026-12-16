import { useEffect, useRef, useState, type ReactNode } from "react";
import V3Header from "@/components/V3Header";
import heroImg from "@/assets/hero-road-desert.jpg";
import { WHATSAPP_NUMBER } from "@/constants/whatsapp";
import { APPARTEMENTS, SEJOUR, type Appartement } from "@/data/appartementsTelAviv";
import { MapPin, X } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import AppartementsMap from "@/components/appartements/AppartementsMap";

// Page one-off : vitrine d'appartements proposés à un client (plusieurs prestataires).
// Le contenu est dans src/data/appartementsTelAviv.ts ; cette page ne fait que l'afficher.

const VISIBLES = APPARTEMENTS.filter((appart) => !appart.masque);

// Carrousel de photos : défilement au doigt sur mobile, flèches sur ordinateur
function PhotoCarousel({ photos, alt, eager, children }: { photos: string[]; alt: string; eager: boolean; children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => setIndex(Math.round(track.scrollLeft / track.clientWidth));
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  const go = (delta: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = (index + delta + photos.length) % photos.length;
    track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
  };

  const arrow =
    "absolute top-1/2 -translate-y-1/2 w-[34px] h-[34px] rounded-full bg-white/90 text-foreground grid place-items-center text-[17px] font-semibold opacity-90 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity";

  return (
    <div className="group relative rounded-[14px] overflow-hidden bg-muted">
      <div ref={trackRef} className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {photos.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={`${alt}, photo ${i + 1}`}
            loading={eager && i === 0 ? "eager" : "lazy"}
            className="w-full shrink-0 aspect-[4/3] object-cover snap-start"
          />
        ))}
      </div>
      {children}
      <button type="button" aria-label="Photo précédente" onClick={() => go(-1)} className={`${arrow} left-2`}>
        ‹
      </button>
      <button type="button" aria-label="Photo suivante" onClick={() => go(1)} className={`${arrow} right-2`}>
        ›
      </button>
      <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/55 text-white text-[11px] tabular-nums">
        {index + 1} / {photos.length}
      </span>
    </div>
  );
}

function AppartementCard({ appart, eager, onShowMap }: { appart: Appartement; eager: boolean; onShowMap: () => void }) {
  const message = `Bonjour, l'appartement ${appart.ref} (${appart.nom}, ${appart.quartier}) m'intéresse.`;
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  return (
    <article className="flex flex-col gap-2.5 h-full min-w-0">
      <PhotoCarousel photos={appart.photos} alt={appart.nom} eager={eager}>
        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/95 text-foreground text-[10px] font-semibold uppercase tracking-wider">
          Réf. {appart.ref}
        </span>
      </PhotoCarousel>
      <div className="grid gap-1 px-0.5">
        <h3 className="text-base font-bold leading-tight">{appart.nom}</h3>
        <button
          type="button"
          onClick={onShowMap}
          className="group/adresse flex items-start gap-1 text-left text-[13px] text-muted-foreground hover:text-foreground transition-colors"
        >
          <MapPin className="w-3.5 h-3.5 mt-[3px] shrink-0 text-[#ad1414]" aria-hidden />
          <span>
            {appart.quartier} ·{" "}
            <span className="underline decoration-dotted underline-offset-2 group-hover/adresse:decoration-solid">{appart.adresse}</span>
          </span>
        </button>
        <p className="text-[13px] font-semibold">
          {[
            `${appart.voyageurs} voyageurs`,
            `${appart.chambres} chambres`,
            appart.sallesDeBain !== undefined && `${String(appart.sallesDeBain).replace(".", ",")} salles de bain`,
            appart.surface !== undefined && `${appart.surface} m²`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      {appart.atouts.length > 0 && (
        <div className="flex flex-wrap gap-1 px-0.5">
          {appart.atouts.map((atout) => (
            <span key={atout} className="whitespace-nowrap px-2 py-px rounded-full bg-muted/60 border border-border/40 text-[11px] text-muted-foreground">
              {atout}
            </span>
          ))}
        </div>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 px-0.5 pt-0.5">
        {appart.prix ? <span className="text-base font-bold tabular-nums whitespace-nowrap">{appart.prix}</span> : <span />}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 whitespace-nowrap px-4 py-2 rounded-full bg-[#ad1414] text-white text-[13px] font-semibold hover:bg-[#8f1010] transition-colors"
        >
          Celui-ci m'intéresse
        </a>
      </div>
    </article>
  );
}

// Panneau latéral : carte centrée sur l'appartement choisi + ses infos principales
function MapPanel({ selectedRef, onSelect, onClose }: { selectedRef: string | null; onSelect: (ref: string) => void; onClose: () => void }) {
  const appart = VISIBLES.find((a) => a.ref === selectedRef);
  return (
    <Sheet open={!!appart} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" hideCloseButton className="w-full sm:max-w-[520px] p-0 flex flex-col gap-0">
        {appart && (
          <>
            <div className="relative flex-1 min-h-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer la carte"
                className="absolute top-3 right-3 z-[1000] w-9 h-9 rounded-full bg-white text-foreground shadow-md grid place-items-center hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <AppartementsMap appartements={VISIBLES} selectedRef={appart.ref} onSelect={onSelect} />
            </div>
            <div className="p-5 grid gap-1.5 border-t border-border/40">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#ad1414]">Réf. {appart.ref}</p>
              <SheetTitle className="text-lg font-bold leading-tight">{appart.nom}</SheetTitle>
              <SheetDescription className="text-[13px]">
                {appart.quartier} · {appart.adresse}
              </SheetDescription>
              <div className="flex items-center justify-between gap-3 pt-1">
                {appart.prix ? <span className="text-base font-bold tabular-nums">{appart.prix}</span> : <span />}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${appart.lat},${appart.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[13px] font-semibold text-[#ad1414] underline underline-offset-2"
                >
                  Ouvrir dans Google Maps
                </a>
              </div>
              <p className="text-[11px] text-muted-foreground pt-1">Les pastilles grises sont les autres appartements de la sélection : cliquez dessus pour passer de l'un à l'autre.</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

export default function AppartementsTelAviv() {
  const [mapRef, setMapRef] = useState<string | null>(null);
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <V3Header />

      <section className="relative min-h-[360px] flex items-end text-white">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${heroImg})` }} />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/60" />
        <div className="relative z-10 w-full max-w-[1120px] mx-auto px-5 pt-11 pb-10">
          <p className="text-[11px] font-semibold tracking-[0.28em] uppercase opacity-90">STAYMAKOM · Proposition privée</p>
          <h1 className="text-white text-[32px] sm:text-5xl lg:text-6xl font-extrabold uppercase tracking-tight leading-[1.02] my-3 [text-wrap:balance]">
            {SEJOUR.titre}
          </h1>
          <p className="text-[15px] font-light opacity-90">{SEJOUR.sousTitre}</p>
        </div>
      </section>

      <main className="w-full max-w-[1120px] mx-auto px-5 pt-10 pb-8 grid gap-8">
        <p className="text-sm text-muted-foreground max-w-[64ch]">
          {VISIBLES.length} appartements sélectionnés pour vous. Faites défiler les photos, cliquez sur une adresse pour la voir sur la carte, puis dites-nous lesquels vous plaisent.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {VISIBLES.map((appart, i) => (
            <AppartementCard key={appart.ref} appart={appart} eager={i < 3} onShowMap={() => setMapRef(appart.ref)} />
          ))}
        </div>
      </main>

      <MapPanel selectedRef={mapRef} onSelect={setMapRef} onClose={() => setMapRef(null)} />

      <footer className="text-center text-xs text-muted-foreground pt-6 pb-10">
        <strong className="text-foreground font-bold tracking-[0.2em]">STAYMAKOM</strong>
        <br />
        The Israel most people never find.
      </footer>
    </div>
  );
}

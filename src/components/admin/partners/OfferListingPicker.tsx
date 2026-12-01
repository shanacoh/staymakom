// Les fiches d'une proposition : choisir une fiche existante (brouillon ou en ligne) ou en créer une avec
// l'essentiel. Une fiche déjà rattachée à un autre partenaire est affichée mais ne peut pas être choisie.

import { useMemo, useState } from "react";
import { ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { RegionSelect } from "@/components/forms/shared/RegionSelect";
import { errorMessage } from "@/lib/catalogue/queries";
import { EMPTY_NEW_LISTING, type NewListing, type OfferDraftItem } from "@/lib/partnerAdmin/offers";
import { uploadListingPhoto } from "@/lib/partnerAdmin/offersApi";
import type { ListingKind, PartnerLang } from "@/lib/partner/types";
import { useProviderLinks, useProviders } from "@/lib/providers/queries";
import { PROVIDER_LANGUAGE_OPTIONS } from "@/lib/providers/types";

interface Props {
  kind: ListingKind;
  providerId: string | null;
  language: PartnerLang;
  items: OfferDraftItem[];
  onChange: (update: (items: OfferDraftItem[]) => OfferDraftItem[]) => void;
}

const STATUS_LABEL: Record<string, string> = { draft: "brouillon", published: "en ligne" };

const WORD: Record<ListingKind, string> = { experience: "expérience", hotel: "page hôtel", stay: "page expérience avec hôtel" };

export function OfferListingPicker({ kind, providerId, language, items, onChange }: Props) {
  const word = WORD[kind];
  const add = (item: OfferDraftItem) => onChange((current) => [...current, item]);
  const remove = (key: string) => onChange((current) => current.filter((item) => item.key !== key));
  const patch = (key: string, update: (listing: NewListing) => NewListing) =>
    onChange((current) => current.map((item) => (item.key === key && item.source === "new" ? { ...item, listing: update(item.listing) } : item)));

  return (
    <div className="space-y-3">
      {items.map((item) =>
        item.source === "existing" ? (
          <div key={item.key} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm">
            <span className="min-w-0 truncate">
              {item.title}{" "}
              <span className="text-xs text-muted-foreground">
                · {item.kind === "experience" ? "" : `${WORD[item.kind]} · `}
                {STATUS_LABEL[item.status] ?? item.status}
              </span>
            </span>
            <Button type="button" size="sm" variant="ghost" aria-label={`Retirer ${item.title}`} onClick={() => remove(item.key)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <NewListingForm key={item.key} kind={item.kind} listing={item.listing} onChange={(update) => patch(item.key, update)} onRemove={() => remove(item.key)} />
        ),
      )}

      <div className="flex flex-wrap gap-2">
        {/* Un hôtel montre ses pages « expérience avec hôtel » (ce que voit le client), sa page hôtel, ou les deux. */}
        {kind === "hotel" && <ExistingListingButton kind="stay" providerId={providerId} items={items} onAdd={add} />}
        <ExistingListingButton kind={kind} providerId={providerId} items={items} onAdd={add} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => add({ key: crypto.randomUUID(), kind, source: "new", listing: { ...EMPTY_NEW_LISTING, lang: language } })}
        >
          <Plus className="mr-1.5 h-4 w-4" /> Créer une {word}
        </Button>
      </div>
    </div>
  );
}

function ExistingListingButton({
  kind,
  providerId,
  items,
  onAdd,
}: {
  kind: ListingKind;
  providerId: string | null;
  items: OfferDraftItem[];
  onAdd: (item: OfferDraftItem) => void;
}) {
  const { links, isLoading } = useProviderLinks();
  const { providers } = useProviders();
  const [open, setOpen] = useState(false);

  const options = useMemo(() => {
    const names = new Map(providers.map((p) => [p.id, p.name]));
    const hotels = new Map(links.hotels.map((h) => [h.id, h]));
    const all: { id: string; title: string; status: string; owner: string | null; detail?: string }[] =
      kind === "hotel"
        ? links.hotels.map((h) => ({ id: h.id, title: h.name, status: h.status, owner: h.providerId }))
        : kind === "stay"
          ? // Elle appartient au prestataire de son hôtel ; sans hôtel, elle ne peut pas être proposée.
            links.hotelExperiences.flatMap((e) => {
              const hotel = e.hotelId ? hotels.get(e.hotelId) : undefined;
              return hotel ? [{ id: e.id, title: e.title, status: e.status, owner: hotel.providerId, detail: hotel.name }] : [];
            })
          : links.standalone.map((e) => ({ id: e.id, title: e.title, status: e.status, owner: e.providerId }));
    const chosen = new Set(items.map((item) => item.key));
    return all
      .filter((o) => o.status !== "archived" && !chosen.has(o.id))
      .map((o) => ({ ...o, takenBy: o.owner && o.owner !== providerId ? (names.get(o.owner) ?? "un autre partenaire") : null }))
      // D'abord les siennes, puis les libres, puis celles des autres.
      .sort((a, b) => Number(!!a.takenBy) - Number(!!b.takenBy) || Number(b.owner === providerId && !!providerId) - Number(a.owner === providerId && !!providerId));
  }, [kind, links, providers, providerId, items]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={isLoading}>
          Choisir une {WORD[kind]} existante
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 max-w-[90vw] p-0" align="start">
        <Command>
          <CommandInput placeholder="Rechercher…" />
          <CommandList>
            <CommandEmpty>Aucune fiche à ce nom.</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.id}
                  value={`${o.title} ${o.detail ?? ""} ${o.id}`}
                  disabled={!!o.takenBy}
                  className="gap-2"
                  onSelect={() => {
                    onAdd({ key: o.id, kind, source: "existing", id: o.id, title: o.title, status: o.status });
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">{o.title}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {o.takenBy ? `déjà à ${o.takenBy}` : (STATUS_LABEL[o.status] ?? o.status)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function NewListingForm({
  kind,
  listing,
  onChange,
  onRemove,
}: {
  kind: ListingKind;
  listing: NewListing;
  onChange: (update: (listing: NewListing) => NewListing) => void;
  onRemove: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const set = (patch: Partial<NewListing>) => onChange((current) => ({ ...current, ...patch }));

  const upload = async (files: File[]) => {
    setUploading(true);
    for (const file of files) {
      if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
        toast.error(`« ${file.name} » : image de 10 Mo maximum.`);
        continue;
      }
      try {
        const url = await uploadListingPhoto(kind, listing.title, file);
        onChange((current) => ({ ...current, photos: [...current.photos, url] }));
      } catch (e) {
        toast.error(`« ${file.name} » : ${errorMessage(e)}`);
      }
    }
    setUploading(false);
  };

  return (
    <div className="space-y-4 rounded-md border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{kind === "hotel" ? "Nouvelle page hôtel" : "Nouvelle expérience"} (brouillon)</p>
        <Button type="button" size="sm" variant="ghost" className="text-muted-foreground" onClick={onRemove}>
          <Trash2 className="mr-1.5 h-4 w-4" /> Retirer
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">{kind === "hotel" ? "Nom de l'hôtel *" : "Titre *"}</span>
          <Input value={listing.title} dir="auto" onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Langue du texte</span>
          <select
            className="h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
            value={listing.lang}
            onChange={(e) => set({ lang: e.target.value as PartnerLang })}
          >
            {PROVIDER_LANGUAGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Texte</span>
        <Textarea rows={5} dir="auto" value={listing.text} onChange={(e) => set({ text: e.target.value })} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        {kind === "experience" ? (
          <>
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Durée</span>
              <Input value={listing.duration} placeholder="2h30" onChange={(e) => set({ duration: e.target.value })} />
            </label>
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Prix public adulte (₪)</span>
              <Input inputMode="decimal" value={listing.public_price} onChange={(e) => set({ public_price: e.target.value })} />
            </label>
          </>
        ) : (
          <label className="space-y-1.5">
            <span className="text-sm font-medium">Ville</span>
            <Input value={listing.city} onChange={(e) => set({ city: e.target.value })} />
          </label>
        )}
        <div className="space-y-1.5">
          <Label>Région</Label>
          <RegionSelect value={listing.region_id} onChange={(region_id) => set({ region_id })} />
        </div>
      </div>
      <div className="space-y-1.5">
        <span className="text-sm font-medium">Photos</span>
        <div className="flex flex-wrap gap-2">
          {listing.photos.map((url, i) => (
            <div key={url} className="relative h-20 w-28 overflow-hidden rounded-md border border-border">
              <img src={url} alt="" className="h-full w-full object-cover" />
              {i === 0 && <span className="absolute bottom-0 start-0 bg-black/70 px-1.5 text-[10px] text-white">Couverture</span>}
              <button
                type="button"
                aria-label="Retirer cette photo"
                className="absolute end-1 top-1 rounded-full bg-black/70 p-0.5 text-white"
                onClick={() => onChange((current) => ({ ...current, photos: current.photos.filter((p) => p !== url) }))}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <label className="flex h-20 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border text-xs text-muted-foreground hover:bg-muted">
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            Ajouter
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                // Copie avant de vider le champ : la liste du navigateur est vivante.
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                void upload(files);
              }}
            />
          </label>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Le reste (traductions, inclusions, calendrier…) se complète ensuite dans la fiche complète, accessible depuis la liste des propositions.
      </p>
    </div>
  );
}

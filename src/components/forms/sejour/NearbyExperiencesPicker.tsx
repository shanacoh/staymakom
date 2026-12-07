// Choix des 2 à 3 expériences seules à conseiller « Autour de l'hôtel », dans l'ordre voulu.
// Réglage de l'hôtel (hotels2.nearby_standalone_ids) : commun à toutes ses pages, et repris dans
// le mail de confirmation. Enregistré immédiatement, à chaque modification.
// Rien de choisi : les expériences publiées de la même région que l'hôtel (3 maximum).

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const MAX_NEARBY_EXPERIENCES = 3;

interface StandaloneOption {
  id: string;
  title: string;
  status: string;
  region_id: string | null;
}

interface NearbyExperiencesPickerProps {
  hotelId: string | null;
  hotelName?: string | null;
}

export function NearbyExperiencesPicker({ hotelId, hotelName }: NearbyExperiencesPickerProps) {
  const queryClient = useQueryClient();
  const [toAdd, setToAdd] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: hotel } = useQuery({
    queryKey: ["hotel-nearby-ids", hotelId],
    enabled: !!hotelId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("hotels2")
        .select("id, region_id, nearby_standalone_ids")
        .eq("id", hotelId)
        .single();
      if (error) throw error;
      return data as { id: string; region_id: string | null; nearby_standalone_ids: string[] | null };
    },
  });

  const { data: options } = useQuery({
    queryKey: ["standalone-options-for-nearby"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("standalone_experiences")
        .select("id, title, status, region_id")
        .neq("status", "archived")
        .order("title");
      if (error) throw error;
      return (data ?? []) as StandaloneOption[];
    },
  });

  const selectedIds = hotel?.nearby_standalone_ids ?? [];
  const byId = useMemo(() => new Map((options ?? []).map((o) => [o.id, o])), [options]);
  const available = (options ?? []).filter((o) => !selectedIds.includes(o.id));
  // Les expériences de la même région que l'hôtel en premier.
  available.sort((a, b) => Number(b.region_id === hotel?.region_id) - Number(a.region_id === hotel?.region_id));

  const save = async (ids: string[]) => {
    if (!hotelId) return;
    setSaving(true);
    const { error } = await (supabase as any).from("hotels2").update({ nearby_standalone_ids: ids }).eq("id", hotelId);
    setSaving(false);
    if (error) {
      toast.error("Sélection non enregistrée : " + error.message);
      return;
    }
    queryClient.setQueryData(["hotel-nearby-ids", hotelId], { ...hotel, nearby_standalone_ids: ids });
    queryClient.invalidateQueries({ queryKey: ["hotel-nearby-experiences", hotelId] });
    toast.success("Autour de l'hôtel : sélection enregistrée");
  };

  const move = (index: number, delta: number) => {
    const next = [...selectedIds];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    void save(next);
  };

  if (!hotelId) {
    return <p className="text-xs text-muted-foreground">Ajoutez d'abord l'hôtel du séjour.</p>;
  }

  return (
    <div className="rounded-[9px] border border-[#e9e6e1] bg-white p-3 space-y-3">
      <div>
        <p className="text-sm font-semibold">Autour de l'hôtel</p>
        <p className="text-xs text-muted-foreground">
          2 à 3 expériences seules à conseiller{hotelName ? ` autour de ${hotelName}` : ""}, dans l'ordre affiché. Réglage
          commun à toutes les pages de cet hôtel, repris dans le mail de confirmation. Sans choix : les expériences
          publiées de la même région (3 maximum) ; s'il n'y en a aucune, le bloc ne s'affiche pas.
        </p>
      </div>

      {selectedIds.length > 0 ? (
        <ol className="space-y-1.5">
          {selectedIds.map((id, index) => {
            const option = byId.get(id);
            return (
              <li key={id} className="flex items-center gap-2 rounded-md border border-[#e9e6e1] px-2 py-1.5 text-sm">
                <span className="w-5 text-xs text-muted-foreground">{index + 1}.</span>
                <span className="flex-1 truncate">
                  {option?.title ?? "Expérience introuvable"}
                  {option && option.status !== "published" && (
                    <span className="ml-2 text-[10px] uppercase text-[#ad1414]">non publiée, masquée</span>
                  )}
                </span>
                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" disabled={saving || index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp className="h-3 w-3" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" disabled={saving || index === selectedIds.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown className="h-3 w-3" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" disabled={saving} onClick={() => save(selectedIds.filter((x) => x !== id))}>
                  <X className="h-3 w-3" />
                </Button>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-xs italic text-muted-foreground">Aucune expérience choisie : la région de l'hôtel est utilisée.</p>
      )}

      {selectedIds.length < MAX_NEARBY_EXPERIENCES && (
        <div className="flex gap-2">
          <Select value={toAdd} onValueChange={setToAdd} disabled={saving}>
            <SelectTrigger className="flex-1 h-8 text-xs">
              <SelectValue placeholder="Choisir une expérience seule…" />
            </SelectTrigger>
            <SelectContent>
              {available.map((o) => (
                <SelectItem key={o.id} value={o.id} className="text-xs">
                  {o.title}
                  {o.region_id && o.region_id === hotel?.region_id ? " · même région" : ""}
                  {o.status !== "published" ? " · brouillon" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            disabled={!toAdd || saving}
            onClick={() => {
              const id = toAdd;
              setToAdd("");
              void save([...selectedIds, id]);
            }}
          >
            {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
            Ajouter
          </Button>
        </div>
      )}
    </div>
  );
}

export default NearbyExperiencesPicker;

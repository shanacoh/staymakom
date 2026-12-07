// Back-office, page « Codes promo » : les crédits expérience offerts avec les séjours hôtel.
//  - les paliers (montant selon le nombre de nuits), modifiables sans toucher au code ;
//  - la liste des crédits émis : client, séjour, montant, expiration, utilisé ou non et sur quelle expérience.

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isPast } from "date-fns";
import { Gift, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useStayCreditTiers } from "@/hooks/useStayCredit";
import { validateStayCreditTiers, type StayCreditTier } from "@/lib/sejour/stayCredit";
import { cn } from "@/lib/utils";

interface StayCreditRow {
  id: string;
  code: string;
  amount: number;
  is_active: boolean;
  deactivated_reason: string | null;
  valid_until: string;
  created_at: string;
  credit_nights: number | null;
  credit_notified_at: string | null;
  owner_email: string | null;
  booking_id: string | null;
  hg_booking_id: string | null;
  customer_name: string | null;
  checkin: string | null;
  checkout: string | null;
  experience_title: string | null;
  hotel_name: string | null;
  redeemed_at: string | null;
  redeemed_amount: number | null;
  redeemed_booking_id: string | null;
  redeemed_experience_title: string | null;
}

type CreditState = "used" | "available" | "expired" | "disabled";

function creditState(row: StayCreditRow): CreditState {
  if (row.redeemed_at) return "used";
  if (!row.is_active) return "disabled";
  if (isPast(new Date(row.valid_until))) return "expired";
  return "available";
}

const STATE_LABEL: Record<CreditState, string> = {
  used: "Utilisé",
  available: "Disponible",
  expired: "Expiré",
  disabled: "Désactivé",
};

const STATE_CLASS: Record<CreditState, string> = {
  used: "bg-[#1a1814] text-white",
  available: "bg-[#ad1414]/10 text-[#ad1414]",
  expired: "bg-[#f3f1ee] text-[#6b665e]",
  disabled: "bg-[#f3f1ee] text-[#9a958d]",
};

const fmtDate = (d: string | null) => (d ? format(new Date(d), "dd/MM/yyyy") : "-");

export function StayCreditsSection() {
  return (
    <div className="space-y-6 pt-4">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
          <Gift className="h-5 w-5 text-[#ad1414]" />
          Crédits séjour
        </h2>
        <p className="text-muted-foreground text-xs mt-0.5">
          Crédit offert avec chaque séjour hôtel payé et confirmé, à dépenser sur les expériences seules jusqu'à 30 jours
          après le check-out. Code à usage unique, réservé au client, non cumulable avec un autre code promo.
        </p>
      </div>
      <StayCreditTiersEditor />
      <StayCreditsList />
    </div>
  );
}

function StayCreditTiersEditor() {
  const queryClient = useQueryClient();
  const { data: savedTiers } = useStayCreditTiers();
  const [tiers, setTiers] = useState<StayCreditTier[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (savedTiers) setTiers(savedTiers.map((t) => ({ ...t })));
  }, [savedTiers]);

  const save = useMutation({
    mutationFn: async () => {
      const clean = [...tiers].sort((a, b) => a.min_nights - b.min_nights);
      const problem = validateStayCreditTiers(clean);
      if (problem) throw new Error(problem);
      const { error: dbError } = await (supabase as any)
        .from("admin_settings")
        .upsert({ key: "stay_credit_tiers", value: JSON.stringify(clean), updated_at: new Date().toISOString() });
      if (dbError) throw dbError;
    },
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["stay-credit-tiers"] });
      toast.success("Paliers du crédit enregistrés");
    },
    onError: (e: Error) => setError(e.message),
  });

  const update = (index: number, field: keyof StayCreditTier, value: string) =>
    setTiers((prev) => prev.map((t, i) => (i === index ? { ...t, [field]: Number(value) } : t)));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Paliers du crédit</CardTitle>
        <p className="text-xs text-muted-foreground">
          Le palier le plus haut atteint s'applique. Une modification vaut pour les prochains crédits émis, pas pour ceux
          déjà envoyés.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {tiers.map((tier, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground w-10">Dès</span>
            <Input
              type="number"
              min={1}
              value={tier.min_nights}
              onChange={(e) => update(index, "min_nights", e.target.value)}
              className="w-20 h-8"
              aria-label="Nombre de nuits"
            />
            <span className="text-muted-foreground">nuit(s) :</span>
            <Input
              type="number"
              min={1}
              value={tier.amount}
              onChange={(e) => update(index, "amount", e.target.value)}
              className="w-28 h-8"
              aria-label="Montant en shekels"
            />
            <span className="text-muted-foreground">₪</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={tiers.length <= 1}
              onClick={() => setTiers((prev) => prev.filter((_, i) => i !== index))}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setTiers((prev) => [
                ...prev,
                { min_nights: (prev[prev.length - 1]?.min_nights ?? 0) + 1, amount: prev[prev.length - 1]?.amount ?? 100 },
              ])
            }
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Ajouter un palier
          </Button>
          <Button type="button" size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? "Enregistrement..." : "Enregistrer les paliers"}
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}

function StayCreditsList() {
  const { data: credits, isLoading, error } = useQuery({
    queryKey: ["admin-stay-credits"],
    queryFn: async () => {
      const { data, error: rpcError } = await (supabase.rpc as any)("admin_list_stay_credits");
      if (rpcError) throw rpcError;
      return (data ?? []) as StayCreditRow[];
    },
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Crédits émis {credits ? `(${credits.length})` : ""}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : error ? (
          <p className="text-sm text-destructive">Liste indisponible : {(error as Error).message}</p>
        ) : !credits || credits.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aucun crédit émis pour l'instant. Un crédit est créé automatiquement quand un séjour est payé et confirmé.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Séjour</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Expire le</TableHead>
                  <TableHead>État</TableHead>
                  <TableHead>Utilisé sur</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {credits.map((row) => {
                  const state = creditState(row);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="text-sm">
                        <div className="font-medium">{row.customer_name || "-"}</div>
                        <div className="text-xs text-muted-foreground">{row.owner_email}</div>
                      </TableCell>
                      <TableCell className="text-sm">
                        <div>{row.hotel_name || row.experience_title || "-"}</div>
                        <div className="text-xs text-muted-foreground">
                          {fmtDate(row.checkin)} → {fmtDate(row.checkout)}
                          {row.credit_nights ? ` · ${row.credit_nights} nuit${row.credit_nights > 1 ? "s" : ""}` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-semibold">₪{Math.round(row.amount).toLocaleString()}</TableCell>
                      <TableCell className="font-mono text-xs">{row.code}</TableCell>
                      <TableCell className="text-sm">{fmtDate(row.valid_until)}</TableCell>
                      <TableCell>
                        <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold", STATE_CLASS[state])}>
                          {STATE_LABEL[state]}
                        </span>
                        {state === "disabled" && row.deactivated_reason && (
                          <div className="text-[11px] text-muted-foreground mt-1">{row.deactivated_reason}</div>
                        )}
                        {!row.credit_notified_at && state === "available" && (
                          <div className="text-[11px] text-muted-foreground mt-1">Email du crédit en attente</div>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {row.redeemed_at ? (
                          <>
                            <div>{row.redeemed_experience_title || "Expérience"}</div>
                            <div className="text-xs text-muted-foreground">
                              {fmtDate(row.redeemed_at)} · ₪{Math.round(row.redeemed_amount ?? 0).toLocaleString()} déduits
                            </div>
                          </>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default StayCreditsSection;

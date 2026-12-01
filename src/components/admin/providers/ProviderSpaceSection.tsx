// Fiche prestataire : ce que le partenaire a fait dans son espace simplifié. Ses pages (validée par lui →
// validée par nous → en ligne) et ses coordonnées bancaires (saisies une fois, verrouillées).

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/catalogue/queries";
import type { ListingKind } from "@/lib/partner/types";
import type { Provider } from "@/lib/providers/types";
import { PROVIDERS_QUERY_KEY } from "@/lib/providers/queries";

const db = supabase as unknown as SupabaseClient;
const moment = (iso: string) => format(parseISO(iso), "d MMM yyyy 'à' HH:mm", { locale: fr });

interface PageValidation {
  id: string;
  experience_id: string | null;
  hotel_id: string | null;
  stay_id: string | null;
  validated_at: string;
  team_validated_at: string | null;
  standalone_experiences: { title: string | null; title_fr: string | null; status: string } | null;
  hotels2: { name: string; status: string } | null;
  experiences2: { title: string; status: string } | null;
}

interface BankState {
  bank_branch: string | null;
  bank_confirmation_path: string | null;
  bank_submitted_at: string | null;
}

export function ProviderSpaceSection({ provider }: { provider: Provider }) {
  const queryClient = useQueryClient();
  const key = ["admin-partner-space", provider.id];
  const { data, error } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const [pages, bank] = await Promise.all([
        db
          .from("partner_page_validations")
          .select("id, experience_id, hotel_id, stay_id, validated_at, team_validated_at, standalone_experiences(title, title_fr, status), hotels2(name, status), experiences2(title, status)")
          .eq("provider_id", provider.id)
          .order("validated_at", { ascending: false }),
        db.from("providers").select("bank_branch, bank_confirmation_path, bank_submitted_at").eq("id", provider.id).single(),
      ]);
      if (pages.error) throw pages.error;
      if (bank.error) throw bank.error;
      return { pages: (pages.data ?? []) as unknown as PageValidation[], bank: bank.data as unknown as BankState };
    },
  });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: PROVIDERS_QUERY_KEY });
  };

  const validate = useMutation({
    mutationFn: async ({ kind, id, on }: { kind: ListingKind; id: string; on: boolean }) => {
      const { error: e } = await db.rpc("admin_set_page_validation", { p_kind: kind, p_target: id, p_validated: on });
      if (e) throw e;
    },
    onSuccess: refresh,
    onError: (e) => toast.error(errorMessage(e)),
  });
  const reopen = useMutation({
    mutationFn: async () => {
      const { error: e } = await db.rpc("admin_reopen_partner_bank", { p_provider_id: provider.id });
      if (e) throw e;
    },
    onSuccess: () => {
      toast.success("Saisie rouverte : le partenaire peut entrer de nouvelles coordonnées.");
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const openConfirmation = async (path: string) => {
    const tab = window.open("", "_blank");
    const { data: signed, error: e } = await supabase.storage.from("partner-contracts").createSignedUrl(path, 300);
    if (e || !signed) {
      tab?.close();
      toast.error("Attestation introuvable");
      return;
    }
    if (tab) tab.location.href = signed.signedUrl;
  };

  const bank = data?.bank;
  return (
    <div className="space-y-4 rounded-lg border border-border bg-card p-4">
      <h3 className="text-sm font-semibold text-foreground">Ce qu'il a fait dans son espace</h3>
      {error && <p className="text-xs text-destructive">Impossible de charger : {errorMessage(error)}</p>}

      <section className="space-y-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pages validées</h4>
        {(data?.pages ?? []).length === 0 ? (
          <p className="text-xs text-muted-foreground">Il n'a pas encore validé de page.</p>
        ) : (
          <ul className="space-y-2">
            {data!.pages.map((page) => {
              const kind: ListingKind = page.hotel_id ? "hotel" : page.stay_id ? "stay" : "experience";
              const id = (page.hotel_id ?? page.stay_id ?? page.experience_id)!;
              const live = (page.hotels2?.status ?? page.experiences2?.status ?? page.standalone_experiences?.status) === "published";
              const title = page.hotels2?.name ?? page.experiences2?.title ?? page.standalone_experiences?.title_fr ?? page.standalone_experiences?.title ?? "Page";
              const url = kind === "hotel" ? `/admin/hotels2/edit/${id}` : kind === "stay" ? `/admin/experiences2/edit/${id}` : `/admin/experiences2/standalone/edit/${id}`;
              return (
                <li key={page.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm">
                  <span>
                    <Link to={url} className="underline underline-offset-2">
                      {title}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {" "}
                      · lui : {moment(page.validated_at)}
                      {page.team_validated_at && ` · nous : ${moment(page.team_validated_at)}`}
                      {live ? " · en ligne" : page.team_validated_at ? " · à mettre en ligne depuis la fiche" : ""}
                    </span>
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant={page.team_validated_at ? "ghost" : "default"}
                    disabled={validate.isPending}
                    onClick={() => validate.mutate({ kind, id, on: !page.team_validated_at })}
                  >
                    {page.team_validated_at ? "Annuler notre validation" : "Valider de notre côté"}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2 border-t border-border pt-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Coordonnées bancaires</h4>
        {!bank?.bank_submitted_at ? (
          <p className="text-xs text-muted-foreground">Pas encore saisies par le partenaire.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span>
              Saisies le {moment(bank.bank_submitted_at)} · agence {bank.bank_branch ?? "–"}
            </span>
            {bank.bank_confirmation_path ? (
              <Button type="button" size="sm" variant="outline" onClick={() => openConfirmation(bank.bank_confirmation_path!)}>
                Voir l'attestation
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">Sans attestation</span>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              disabled={reopen.isPending}
              onClick={() =>
                window.confirm("Effacer ces coordonnées pour que le partenaire en saisisse d'autres ? Vérifie d'abord par téléphone que la demande vient bien de lui.") && reopen.mutate()
              }
            >
              Rouvrir la saisie
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileText, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { draftOfOffer, newOfferDraft, OfferForm } from "@/components/admin/partners/OfferForm";
import { OfferList } from "@/components/admin/partners/OfferList";
import { Skeleton } from "@/components/ui/skeleton";
import { PartnerTermsEditor } from "@/components/admin/partners/PartnerTermsEditor";
import { ProposalCard } from "@/components/admin/partners/ProposalCard";
import { errorMessage } from "@/lib/catalogue/queries";
import { offersKey } from "@/lib/partnerAdmin/offers";
import { fetchPartnerOffers } from "@/lib/partnerAdmin/offersApi";
import { useProviders } from "@/lib/providers/queries";
import { fetchProposals, partnerAdminKeys, reviewProposal } from "@/lib/partnerAdmin/queries";

// Propositions partenaires, dans les deux sens :
//  - « Propositions envoyées » : ce que l'équipe propose à un partenaire (créer, lien, suivi) ;
//  - « Modifications demandées » : ce que les partenaires proposent. Rien n'arrive sur le site sans
//    passer par « Accepter ».
// Les textes des contrats se rédigent derrière le bouton « Textes des contrats ».

type Tab = "offers" | "requests" | "contracts";

const TAB_CLASS = (active: boolean) =>
  `border-b-2 px-3 py-2 text-sm font-medium ${active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`;

export default function AdminPartnerProposals() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (["offers", "requests", "contracts"] as Tab[]).find((t) => t === searchParams.get("tab")) ?? "offers";
  const editing = searchParams.get("edit");
  const forProvider = searchParams.get("provider");
  const [showDone, setShowDone] = useState(false);
  const [contractKind, setContractKind] = useState<"experience_terms" | "hotel_contract">("experience_terms");
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({ queryKey: partnerAdminKeys.proposals, queryFn: fetchProposals });
  const offersQuery = useQuery({ queryKey: offersKey, queryFn: fetchPartnerOffers });
  const offers = offersQuery.data ?? [];
  const { providers, isLoading: providersLoading } = useProviders();
  const proposals = useMemo(() => data ?? [], [data]);
  const pending = proposals.filter((p) => p.status === "pending");
  const done = proposals.filter((p) => p.status !== "pending");

  const review = useMutation({
    mutationFn: ({ id, decision, comment }: { id: string; decision: "accepted" | "rejected"; comment: string }) =>
      reviewProposal(id, decision, comment),
    onMutate: ({ id }) => setReviewingId(id),
    onSuccess: (_result, { decision }) => {
      toast.success(decision === "accepted" ? "Proposition acceptée et appliquée" : "Proposition refusée");
      queryClient.invalidateQueries({ queryKey: partnerAdminKeys.proposals });
      queryClient.invalidateQueries({ queryKey: partnerAdminKeys.pendingCount });
      queryClient.invalidateQueries({ queryKey: ["admin-partner-access"] });
      // Une proposition acceptée a modifié une fiche, un prix fournisseur ou créé un brouillon.
      queryClient.invalidateQueries({ queryKey: ["standalone-experience"] });
      queryClient.invalidateQueries({ queryKey: ["admin-supplier-price-signal"] });
    },
    onError: (e) => toast.error(`Action impossible : ${errorMessage(e)}`),
    onSettled: () => setReviewingId(null),
  });

  const shown = showDone ? done : pending;
  const go = (params: Record<string, string>) => setSearchParams(params);

  // ── Créer ou modifier une proposition ──
  if (editing) {
    const loading = offersQuery.isLoading || providersLoading;
    const offer =
      editing === "new" ? offers.find((o) => forProvider !== null && o.provider.id === forProvider) : offers.find((o) => o.id === editing);
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <button type="button" onClick={() => go({})} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Propositions partenaires
        </button>
        <h1 className="text-xl font-bold tracking-tight text-foreground">{offer ? `Proposition · ${offer.provider.name}` : "Nouvelle proposition"}</h1>
        {loading ? (
          <Skeleton className="h-96 w-full" aria-busy="true" />
        ) : offersQuery.error ? (
          <p className="text-sm text-destructive">Impossible de charger les propositions : {errorMessage(offersQuery.error)}</p>
        ) : editing !== "new" && !offer ? (
          <p className="text-sm text-muted-foreground">Cette proposition n'existe plus.</p>
        ) : (
          <OfferForm
            key={offer?.id ?? `new-${forProvider ?? ""}`}
            initial={offer ? draftOfOffer(offer) : newOfferDraft(providers.find((p) => p.id === forProvider))}
            offers={offers}
            existing={!!offer}
            onOpenOffer={(o) => go({ edit: o.id })}
            onDone={() => go({})}
          />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="space-y-2">
        <Link to="/admin/partenaires" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Partenaires
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-foreground">Propositions partenaires</h1>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => go({ tab: "contracts" })}>
              <FileText className="mr-1.5 h-4 w-4" /> Textes des contrats
            </Button>
            <Button type="button" onClick={() => go({ edit: "new" })}>
              <Plus className="mr-1.5 h-4 w-4" /> Nouvelle proposition
            </Button>
          </div>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-border">
        {(
          [
            { key: "offers", label: "Propositions envoyées" },
            { key: "requests", label: `Modifications demandées (${pending.length})` },
          ] as { key: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            className={`whitespace-nowrap ${TAB_CLASS(tab === t.key)}`}
            onClick={() => setSearchParams({ tab: t.key }, { replace: true })}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "contracts" ? (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold">Textes des contrats</h2>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant={contractKind === "experience_terms" ? "default" : "outline"} onClick={() => setContractKind("experience_terms")}>
              Contrat expérience
            </Button>
            <Button type="button" size="sm" variant={contractKind === "hotel_contract" ? "default" : "outline"} onClick={() => setContractKind("hotel_contract")}>
              Contrat hôtel
            </Button>
          </div>
          {contractKind === "experience_terms" && (
            <p className="text-xs text-muted-foreground">
              Au moment de signer, ce texte est précédé du nom de la société, de son numéro, de son adresse, du signataire et de la commission.
            </p>
          )}
          <PartnerTermsEditor key={contractKind} kind={contractKind} />
        </div>
      ) : tab === "offers" ? (
        offersQuery.isLoading ? (
          <Skeleton className="h-48 w-full" aria-busy="true" />
        ) : offersQuery.error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            Impossible de charger les propositions : {errorMessage(offersQuery.error)}
          </div>
        ) : (
          <OfferList offers={offers} onEdit={(offer) => go({ edit: offer.id })} />
        )
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Ce que les partenaires demandent de changer. Leurs disponibilités et leur contact du jour J sont appliqués directement ; tout le
            reste attend ta validation ici.
          </p>
          {isLoading ? (
            <Skeleton className="h-48 w-full" aria-busy="true" />
          ) : error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              Impossible de charger les demandes : {errorMessage(error)}
            </div>
          ) : shown.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {showDone ? "Aucune demande traitée pour l'instant." : "Aucune demande en attente."}
            </p>
          ) : (
            shown.map((proposal) => (
              <ProposalCard
                key={proposal.id}
                proposal={proposal}
                busy={review.isPending && reviewingId === proposal.id}
                onReview={(decision, comment) => review.mutate({ id: proposal.id, decision, comment })}
              />
            ))
          )}
          <button type="button" className="text-xs text-muted-foreground underline underline-offset-4" onClick={() => setShowDone((v) => !v)}>
            {showDone ? "Voir celles à valider" : `Voir celles déjà traitées (${done.length})`}
          </button>
        </div>
      )}
    </div>
  );
}

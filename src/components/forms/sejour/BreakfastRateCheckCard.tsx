// Indicateur « tarif petit-déjeuner trouvé / introuvable » sur les 30 prochains jours, d'un séjour.
// Lance la vérification à l'ouverture (si la dernière date de plus de 24 h) et sur demande.
// Le résultat remonte au formulaire, qui l'enregistre avec la fiche : sans tarif trouvé,
// le séjour ne peut pas être publié (contrôle aussi fait en base).

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { searchHotelsRaw } from "@/services/hyperguest";
import { BREAKFAST_CHECK_DAYS, checkBreakfastRate, type BreakfastRateCheckResult } from "@/lib/sejour/breakfastRateCheck";

const RECHECK_AFTER_MS = 24 * 60 * 60 * 1000;

interface BreakfastRateCheckCardProps {
  hyperguestPropertyId: string | null;
  /** Dernier résultat enregistré sur la fiche (ou vérifié pendant cette session). */
  result: BreakfastRateCheckResult | null;
  onResult: (result: BreakfastRateCheckResult) => void;
}

export function BreakfastRateCheckCard({ hyperguestPropertyId, result, onResult }: BreakfastRateCheckCardProps) {
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const autoChecked = useRef(false);
  const propertyId = hyperguestPropertyId ? parseInt(hyperguestPropertyId, 10) : NaN;

  const run = useCallback(async () => {
    if (!Number.isFinite(propertyId)) return;
    setChecking(true);
    setFailed(false);
    try {
      const res = await checkBreakfastRate(propertyId, searchHotelsRaw);
      if (res.datesChecked === 0) setFailed(true);
      else onResult(res);
    } catch {
      setFailed(true);
    } finally {
      setChecking(false);
    }
  }, [propertyId, onResult]);

  useEffect(() => {
    if (autoChecked.current || !Number.isFinite(propertyId)) return;
    const stale = !result || Date.now() - new Date(result.checkedAt).getTime() > RECHECK_AFTER_MS;
    if (!stale) return;
    autoChecked.current = true;
    void run();
  }, [propertyId, result, run]);

  if (!Number.isFinite(propertyId)) {
    return (
      <div className="rounded-[9px] border border-[#e9e6e1] bg-[#faf8f6] p-3 text-xs text-muted-foreground">
        Ajoutez un hôtel relié à HyperGuest pour vérifier le tarif petit-déjeuner.
      </div>
    );
  }

  const found = result?.found === true;
  return (
    <div
      className={
        found
          ? "rounded-[9px] border border-[#e9e6e1] bg-white p-3 space-y-2"
          : "rounded-[9px] border border-[#ad1414]/40 bg-[#fdf3f3] p-3 space-y-2"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {checking ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : found ? (
            <CheckCircle2 className="h-4 w-4 text-[#1a1814]" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-[#ad1414]" />
          )}
          <p className="text-sm font-semibold">
            {checking
              ? `Recherche du tarif petit-déjeuner sur ${BREAKFAST_CHECK_DAYS} jours…`
              : !result
                ? "Tarif petit-déjeuner : pas encore vérifié"
                : found
                  ? "Tarif petit-déjeuner trouvé"
                  : "Tarif petit-déjeuner introuvable"}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1.5" disabled={checking} onClick={run}>
          <RefreshCw className="h-3 w-3" />
          Vérifier
        </Button>
      </div>
      {result && !checking && (
        <p className="text-xs text-muted-foreground">
          {result.datesWithBreakfast} date{result.datesWithBreakfast > 1 ? "s" : ""} avec petit-déjeuner sur les{" "}
          {result.datesChecked} prochains jours vérifiés (1 nuit, 2 adultes) · vérifié le{" "}
          {new Date(result.checkedAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
        </p>
      )}
      {!found && !checking && (
        <p className="text-xs text-[#ad1414]">
          Sans tarif petit-déjeuner, le séjour ne peut pas être publié. Les dates sans petit-déjeuner restent indisponibles sur la page.
        </p>
      )}
      {failed && <p className="text-xs text-[#ad1414]">HyperGuest n'a pas répondu, réessayez dans un instant.</p>}
    </div>
  );
}

export default BreakfastRateCheckCard;

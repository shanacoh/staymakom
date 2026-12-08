import { useEffect } from "react";

/**
 * Fait défiler tout seul le mood actif de l'accueil : toutes les `intervalMs`, le mood suivant
 * de la liste devient actif (retour au premier après le dernier).
 * S'arrête dès que `running` passe à false (clic sur un mood) ; `paused` le suspend sans l'arrêter
 * (souris posée sur la grille, pour ne pas changer les cartes sous le curseur).
 */
export function useMoodAutoplay(
  moods: readonly string[],
  active: string | null,
  setActive: (slug: string) => void,
  { running, paused, intervalMs = 5000 }: { running: boolean; paused: boolean; intervalMs?: number },
) {
  // Premier mood actif dès que la liste est connue.
  useEffect(() => {
    if (moods.length > 0 && (active === null || (running && !moods.includes(active)))) setActive(moods[0]);
  }, [moods, active, running, setActive]);

  useEffect(() => {
    if (!running || paused || moods.length < 2) return;
    const timer = window.setTimeout(() => {
      const index = active ? moods.indexOf(active) : -1;
      setActive(moods[(index + 1) % moods.length]);
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [moods, active, setActive, running, paused, intervalMs]);
}

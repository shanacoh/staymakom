import { useEffect, useState } from "react";

/**
 * Nombre de colonnes de la grille de cartes de l'accueil selon la largeur d'écran
 * (2 sur téléphone, 3 sur tablette, 4 sur ordinateur : mêmes seuils que les classes sm / lg).
 * Sert à montrer exactement 2 lignes complètes de cartes.
 */
const TABLET = "(min-width: 640px)";
const DESKTOP = "(min-width: 1024px)";

function currentColumns(): number {
  if (typeof window === "undefined" || !window.matchMedia) return 4;
  if (window.matchMedia(DESKTOP).matches) return 4;
  if (window.matchMedia(TABLET).matches) return 3;
  return 2;
}

export function useGridColumns(): number {
  const [columns, setColumns] = useState(currentColumns);

  useEffect(() => {
    const queries = [window.matchMedia(TABLET), window.matchMedia(DESKTOP)];
    const update = () => setColumns(currentColumns());
    queries.forEach((q) => q.addEventListener("change", update));
    return () => queries.forEach((q) => q.removeEventListener("change", update));
  }, []);

  return columns;
}

import { useEffect, useState, type RefObject } from "react";

/**
 * Vrai quand l'élément est sorti de l'écran PAR LE HAUT (caché sous l'en-tête de `topOffset` px).
 * Sert au filtre « All / Experience only / With a hotel night » de l'accueil, qui vient alors
 * se coller à l'en-tête, puis reprend sa place quand on remonte.
 */
export function useScrolledPast(ref: RefObject<HTMLElement>, topOffset = 56): boolean {
  const [past, setPast] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < topOffset),
      { rootMargin: `-${topOffset}px 0px 0px 0px`, threshold: 0 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, topOffset]);

  return past;
}

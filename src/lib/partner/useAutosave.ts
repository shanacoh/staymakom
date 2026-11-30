// Enregistrement automatique : on modifie à l'écran, c'est envoyé peu après, un envoi à la fois et
// toujours la dernière valeur. En quittant l'écran, ce qui attend est envoyé.

import { useCallback, useEffect, useRef, useState } from "react";

export type AutosaveState = "idle" | "saving" | "saved" | "error";

export function useAutosave<T>(initial: T, save: (value: T) => Promise<unknown>, delayMs = 700) {
  const [value, setValue] = useState<T>(initial);
  const [state, setState] = useState<AutosaveState>("idle");
  const saveRef = useRef(save);
  saveRef.current = save;
  const pending = useRef<{ value: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const running = useRef(false);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (running.current || !pending.current) return;
    running.current = true;
    while (pending.current) {
      const next = pending.current.value;
      pending.current = null;
      setState("saving");
      try {
        await saveRef.current(next);
        setState("saved");
      } catch {
        // La valeur reste à l'écran ; un nouveau geste (ou « réessayer ») la renverra.
        if (!pending.current) {
          setState("error");
          break;
        }
      }
    }
    running.current = false;
  }, []);

  const change = useCallback(
    (next: T) => {
      setValue(next);
      pending.current = { value: next };
      setState("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), delayMs);
    },
    [flush, delayMs],
  );

  const retry = useCallback(() => {
    pending.current = pending.current ?? { value };
    void flush();
  }, [flush, value]);

  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      void flush();
    };
  }, [flush]);

  return { value, change, state, retry };
}

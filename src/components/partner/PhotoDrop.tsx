// Choisir et envoyer des photos (téléphone ou ordinateur). `upload` dépose un fichier, `submit` envoie le
// tout à l'équipe. Partagé par la fiche (lien ou compte) et par la page de dépôt transférée.

import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { Notice, PrimaryButton, QuietButton } from "@/components/partner/ui";
import { usePartner } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { MAX_PHOTOS_PER_SEND, PHOTO_ACCEPT, photoProblem } from "@/lib/partner/photoUpload";

interface Props {
  upload: (file: File) => Promise<string>;
  submit: (urls: string[]) => Promise<void>;
  onCancel?: () => void;
}

export function PhotoDrop({ upload, submit, onCancel }: Props) {
  const { t: base, lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const input = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<{ url: string; preview: string }[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const add = async (files: File[]) => {
    const kept = files.slice(0, MAX_PHOTOS_PER_SEND - photos.length);
    setMessage(null);
    setProgress({ done: 0, total: kept.length });
    for (const [i, file] of kept.entries()) {
      const problem = photoProblem(file);
      if (problem) {
        setMessage(problem === "size" ? base.pPhotosTooBig : t.photoNotImage);
      } else {
        try {
          const url = await upload(file);
          setPhotos((current) => [...current, { url, preview: URL.createObjectURL(file) }]);
        } catch {
          setMessage(t.photoFailed(file.name));
        }
      }
      setProgress({ done: i + 1, total: kept.length });
    }
    setProgress(null);
  };

  const send = async () => {
    setSending(true);
    setMessage(null);
    try {
      await submit(photos.map((p) => p.url));
      setPhotos([]);
    } catch {
      setMessage(base.errorGeneric);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-3">
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((photo) => (
            <li key={photo.url} className="relative aspect-[5/4] overflow-hidden rounded-[10px] bg-neutral-100">
              <img src={photo.preview} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label={base.cancel}
                onClick={() => setPhotos((current) => current.filter((p) => p.url !== photo.url))}
                className="absolute end-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void add(files);
        }}
      />
      <button
        type="button"
        disabled={!!progress || photos.length >= MAX_PHOTOS_PER_SEND}
        onClick={() => input.current?.click()}
        className="flex min-h-[96px] w-full flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed border-neutral-400 bg-neutral-50 px-4 py-5 text-[13px] font-medium text-neutral-900 hover:bg-neutral-100 disabled:text-neutral-400"
      >
        <ImagePlus className="h-5 w-5" aria-hidden />
        {progress ? t.photoProgress(progress.done, progress.total) : t.photoChoose}
        <span className="text-[11px] font-normal text-neutral-500">{t.photoLimits}</span>
      </button>
      {message && <Notice tone="urgent">{message}</Notice>}
      <div className="flex flex-wrap gap-2">
        <PrimaryButton busy={sending} disabled={photos.length === 0 || !!progress} onClick={send}>
          {t.photoSend(photos.length)}
        </PrimaryButton>
        {onCancel && <QuietButton onClick={onCancel}>{base.cancel}</QuietButton>}
      </div>
    </div>
  );
}

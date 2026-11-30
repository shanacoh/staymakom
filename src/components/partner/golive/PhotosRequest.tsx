// Sous les photos d'une fiche : les déposer maintenant, plus tard, ou confier ça à quelqu'un d'autre
// (un lien qui n'ouvre que le dépôt de photos). Rien n'empêche de signer.

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PhotoDrop } from "@/components/partner/PhotoDrop";
import { Notice, PrimaryButton, QuietButton } from "@/components/partner/ui";
import { goliveKeys, usePartnerAccess } from "@/lib/partner/access";
import { usePartner, usePartnerSession } from "@/lib/partner/context";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { photosLinkUrl } from "@/lib/partner/photoUpload";
import type { ListingKind } from "@/lib/partner/types";
import { useOffer } from "@/lib/partner/useOffer";

export function PhotosRequest({ kind, targetId }: { kind: ListingKind; targetId: string }) {
  const { t: base, lang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const access = usePartnerAccess();
  const session = usePartnerSession();
  const queryClient = useQueryClient();
  const offer = useOffer();
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const photos = offer.data?.photos;
  const shareUrl = photos?.token ? photosLinkUrl(window.location.origin, photos.token) : null;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: goliveKeys.offer(access.scope) });
    queryClient.invalidateQueries({ queryKey: goliveKeys.listing(access.scope, kind, targetId) });
  };
  const choose = async (choice: "later" | "someone_else") => {
    setBusy(true);
    try {
      await access.setPhotosChoice(choice);
      refresh();
    } catch {
      toast.error(base.errorGeneric);
    } finally {
      setBusy(false);
    }
  };
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.linkCopied);
    } catch {
      toast.error(base.errorGeneric);
    }
  };

  if (adding) {
    return (
      <PhotoDrop
        upload={(file) => access.uploadPhoto(session.provider.id, file)}
        submit={async (urls) => {
          await access.submitPhotos(kind, targetId, urls);
          toast.success(t.photosThanks);
          setAdding(false);
          refresh();
        }}
        onCancel={() => setAdding(false)}
      />
    );
  }

  const addButton = (label: string, quiet = false) =>
    quiet ? <QuietButton onClick={() => setAdding(true)}>{label}</QuietButton> : <PrimaryButton onClick={() => setAdding(true)}>{label}</PrimaryButton>;

  if (photos?.status === "sent") {
    return (
      <div className="space-y-2">
        <Notice>{t.photosThanks}</Notice>
        {addButton(t.photosAddMore, true)}
      </div>
    );
  }
  if (photos?.status === "someone_else" && shareUrl) {
    const message = t.photosShareMessage(session.provider.name, shareUrl);
    return (
      <div className="space-y-3 rounded-[12px] bg-neutral-100 p-4">
        <p className="text-[14px] font-semibold text-neutral-900">{t.photosShareTitle}</p>
        <p className="text-[13px] leading-relaxed text-neutral-600">{t.photosShareText}</p>
        <code className="block truncate rounded-[8px] bg-white px-3 py-2 text-[12px]" dir="ltr">
          {shareUrl}
        </code>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton onClick={() => copy(shareUrl)}>{t.photosCopyLink}</PrimaryButton>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center rounded-full border border-neutral-300 bg-white px-4 text-[13px] font-medium text-neutral-900 hover:bg-neutral-100"
          >
            {t.photosForward}
          </a>
          {addButton(t.photosAddMyself, true)}
        </div>
      </div>
    );
  }
  if (photos?.status === "later") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-neutral-100 p-4">
        <p className="text-[13px] text-neutral-700">{t.photosLaterNote}</p>
        {addButton(t.photosAdd)}
      </div>
    );
  }
  return (
    <div className="space-y-3 rounded-[12px] bg-neutral-100 p-4">
      <p className="text-[13px] leading-relaxed text-neutral-700">{t.photosRequest}</p>
      <div className="flex flex-wrap gap-2">
        {addButton(t.photosAdd)}
        <QuietButton busy={busy} onClick={() => choose("later")}>
          {t.photosLater}
        </QuietButton>
        <QuietButton busy={busy} onClick={() => choose("someone_else")}>
          {t.photosSomeoneElse}
        </QuietButton>
      </div>
    </div>
  );
}

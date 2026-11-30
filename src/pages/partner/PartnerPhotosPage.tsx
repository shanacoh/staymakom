// Le lien de dépôt transféré (/partner/photos/<jeton>) : déposer des photos, et rien d'autre.

import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PhotoDrop } from "@/components/partner/PhotoDrop";
import { LanguageSwitch, PartnerBrand } from "@/components/partner/PartnerShell";
import { Card, Empty, Notice, PageLoader } from "@/components/partner/ui";
import { PARTNER_LANG_STORAGE_KEY, usePartner } from "@/lib/partner/context";
import { GOLIVE_TEXTS } from "@/lib/partner/i18n-golive";
import { WELCOME_TEXTS } from "@/lib/partner/i18n-welcome";
import { displayText, normalizePartnerLang } from "@/lib/partner/logic";
import { fetchPhotosLink, submitPhotosByLink, uploadPhotoWithToken } from "@/lib/partner/photoUpload";

export default function PartnerPhotosPage() {
  const { token = "" } = useParams();
  const { t: base, lang, setLang } = usePartner();
  const t = WELCOME_TEXTS[lang];
  const [sentFor, setSentFor] = useState<string[]>([]);
  const info = useQuery({ queryKey: ["partner", "photos-link", token], queryFn: () => fetchPhotosLink(token), retry: false });

  // La langue du partenaire par défaut, sauf choix déjà fait sur cet appareil.
  const applied = useRef(false);
  useEffect(() => {
    const language = normalizePartnerLang(info.data?.language);
    if (applied.current || !language) return;
    applied.current = true;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(PARTNER_LANG_STORAGE_KEY);
    } catch {
      // Stockage indisponible : on suit la langue du partenaire.
    }
    if (!stored) setLang(language);
  }, [info.data, setLang]);

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-5">
      <div className="mb-6 flex items-center justify-between gap-3">
        <PartnerBrand />
        <LanguageSwitch />
      </div>
      {info.isLoading ? (
        <PageLoader label={base.loading} />
      ) : !info.data ? (
        <div className="space-y-2 py-12 text-center">
          <h1 className="text-base font-bold text-neutral-900">{GOLIVE_TEXTS[lang].linkInvalidTitle}</h1>
          <p className="text-sm text-neutral-600">{GOLIVE_TEXTS[lang].linkInvalidText}</p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2">
            <h1 className="text-[26px] font-bold leading-tight text-neutral-900">{t.photosPageTitle(info.data.provider_name)}</h1>
            <p className="text-[14px] leading-relaxed text-neutral-600">{t.photosPageText}</p>
          </div>
          {info.data.items.length === 0 && <Empty>{t.noListing}</Empty>}
          {info.data.items.map((item) => (
            <Card key={item.id} className="space-y-3">
              <h2 className="text-[15px] font-bold text-neutral-900">{displayText(item as unknown as Record<string, unknown>, "title", lang)}</h2>
              {sentFor.includes(item.id) && <Notice>{t.photosThanks}</Notice>}
              <PhotoDrop
                upload={(file) => uploadPhotoWithToken(token, file)}
                submit={async (urls) => {
                  await submitPhotosByLink(token, item.kind, item.id, urls);
                  setSentFor((current) => [...current, item.id]);
                }}
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// Les photos (ou pictos) de ce qui est inclus, montrées DANS la partie « Ce qui est inclus ».

import { icons, Sparkles, type LucideIcon } from "lucide-react";
import { usePartner } from "@/lib/partner/context";
import { displayText } from "@/lib/partner/logic";

export interface IncludedItem extends Record<string, unknown> {
  id: string;
  icon_url: string | null;
}

export function IncludedPhotos({ items }: { items: IncludedItem[] }) {
  const { lang } = usePartner();
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((item) => {
        const isImage = /^https?:\/\//.test(item.icon_url ?? "");
        const Icon = (!isImage && (icons[item.icon_url as keyof typeof icons] as LucideIcon | undefined)) || Sparkles;
        return (
          <li key={item.id} className="space-y-1.5">
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[10px] bg-neutral-100">
              {isImage ? <img src={item.icon_url!} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Icon className="h-9 w-9 text-brand" aria-hidden />}
            </div>
            <p className="text-[12px] font-semibold leading-snug text-neutral-900">{displayText(item, "title", lang)}</p>
          </li>
        );
      })}
    </ul>
  );
}

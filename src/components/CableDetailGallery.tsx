import { useLanguage } from "@/components/LanguageProvider";
import { useState } from "react";
import { cablePhotos } from "@/lib/cable-photos";
import { CablePhotoTransition } from "@/components/CablePhotoTransition";

export function CableDetailGallery() {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(0);
  const [direction, setDirection] = useState(1);
  const select = (index: number, nextDirection: number) => { setDirection(nextDirection); setSelected(index); };
  const photo = cablePhotos[selected] ?? cablePhotos[0]!;
  return <div>
    <div className="premium-surface relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-border p-6">
      <CablePhotoTransition selected={selected} direction={direction} testId="cable-detail-image" priority />
      <button type="button" aria-label={t("Foto anterior do produto")} onClick={() => select((selected + cablePhotos.length - 1) % cablePhotos.length, -1)} className="product-glass-control absolute left-3 flex size-11 items-center justify-center rounded-full">←</button>
      <button type="button" aria-label={t("Próxima foto do produto")} onClick={() => select((selected + 1) % cablePhotos.length, 1)} className="product-glass-control absolute right-3 flex size-11 items-center justify-center rounded-full">→</button>
      <span aria-live="polite" className="product-glass-control absolute bottom-4 rounded-full px-4 py-2 text-xs">{selected + 1} / {cablePhotos.length} · {t(photo.label)}</span>
    </div>
    <div role="group" aria-label={t("Fotos do produto")} className="mt-3 grid grid-cols-5 gap-2">
      {cablePhotos.map((item, index) => <button key={item.label} type="button" aria-label={`Ver foto: ${item.label}`} aria-pressed={selected === index} onClick={() => select(index, index > selected ? 1 : -1)} className={`product-glass-control min-w-0 rounded-xl p-2 ${selected === index ? "ring-1 ring-primary" : ""}`}><img src={item.image} alt="" width={1200} height={900} loading="lazy" className="h-12 w-full object-contain" /></button>)}
    </div>
    <p className="mt-3 text-xs text-muted-foreground">{t("Fotos com fundo removido e acabamento retocado.")}</p>
  </div>;
}
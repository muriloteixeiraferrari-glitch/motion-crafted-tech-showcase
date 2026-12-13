import { useState } from "react";
import { cablePhotos } from "@/lib/cable-photos";

export function CableDetailGallery() {
  const [selected, setSelected] = useState(0);
  const photo = cablePhotos[selected] ?? cablePhotos[0]!;
  return <div>
    <div className="premium-surface relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-border p-6">
      <img src={photo.image} alt={photo.alt} width={1200} height={900} fetchPriority="high" data-testid="cable-detail-image" className="h-full w-full object-contain" />
      <button type="button" aria-label="Foto anterior do produto" onClick={() => setSelected((value) => (value + cablePhotos.length - 1) % cablePhotos.length)} className="absolute left-3 flex size-10 items-center justify-center rounded-full border border-border bg-background/80 hover:bg-card">←</button>
      <button type="button" aria-label="Próxima foto do produto" onClick={() => setSelected((value) => (value + 1) % cablePhotos.length)} className="absolute right-3 flex size-10 items-center justify-center rounded-full border border-border bg-background/80 hover:bg-card">→</button>
      <span className="absolute bottom-4 text-xs text-muted-foreground">{selected + 1} / {cablePhotos.length} · {photo.label}</span>
    </div>
    <div role="group" aria-label="Fotos do produto" className="mt-3 grid grid-cols-5 gap-2">
      {cablePhotos.map((item, index) => <button key={item.label} type="button" aria-label={`Ver foto: ${item.label}`} aria-pressed={selected === index} onClick={() => setSelected(index)} className={`min-w-0 rounded-xl border p-2 ${selected === index ? "border-primary bg-primary/10" : "border-border bg-card/40"}`}><img src={item.image} alt="" width={1200} height={900} loading="lazy" className="h-12 w-full object-contain" /></button>)}
    </div>
    <p className="mt-3 text-xs text-muted-foreground">Fotos com fundo removido e acabamento retocado.</p>
  </div>;
}
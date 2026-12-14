import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cableTourFrame, CABLE_LENGTH_CM } from "@/lib/cable-tour";
import straight from "@/assets/cabo-pontas-menores.webp.asset.json";
import lightning from "@/assets/cabo-real-lightning.webp.asset.json";
import usb from "@/assets/cabo-real-usb.webp.asset.json";

export function CableTour({ startAtEnd = false }: { startAtEnd?: boolean }) {
  const { t } = useLanguage();
  const [progress, setProgress] = useState(startAtEnd ? 82 : 0);
  const viewport = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; progress: number } | null>(null);
  const reduced = useReducedMotion();
  const frame = cableTourFrame(progress);
  const move = (delta: number) => setProgress((value) => cableTourFrame(value + delta).progress);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) < 1) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1;
      const delta = Math.max(-8, Math.min(8, event.deltaX * unit * 0.035));
      setProgress((value) => cableTourFrame(value + delta).progress);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, []);

  return <div className="relative z-20 my-6" data-testid="cable-tour">
    <div ref={viewport} role="group" aria-label={t("Passeio pelo cabo de 180 cm")} data-testid="cable-tour-viewport" className="relative h-56 touch-pan-y cursor-grab select-none overflow-hidden rounded-2xl border border-border bg-background/50 active:cursor-grabbing"
      onPointerDown={(event) => { if (event.pointerType === "mouse" && event.button !== 0) return; pointer.current = { x: event.clientX, progress }; event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={(event) => { if (!pointer.current) return; setProgress(cableTourFrame(pointer.current.progress + (pointer.current.x - event.clientX) / Math.max(event.currentTarget.clientWidth, 1) * 45).progress); }}
      onPointerUp={() => { pointer.current = null; }} onPointerCancel={() => { pointer.current = null; }}>
      <div className="pointer-events-none absolute inset-x-10 top-1/2 h-8 rounded-full bg-accent/15 blur-xl" />
      <motion.img src={straight.url} alt="Representação ilustrativa do cabo inteiro de 180 cm" width={2160} height={720} loading="lazy" draggable={false} data-testid="cable-tour-image"
        animate={{ scale: frame.scale, transformOrigin: `${frame.origin}% 50%` }} transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
      <motion.img src={usb.url} alt="" width={1200} height={900} loading="lazy" draggable={false} animate={{ opacity: Math.max(0, 1 - progress / 12) }} transition={{ duration: reduced ? 0 : 0.15 }} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
      <motion.img src={lightning.url} alt="" width={1200} height={900} loading="lazy" draggable={false} animate={{ opacity: Math.max(0, 1 - Math.abs(progress - 82) / 12) }} transition={{ duration: reduced ? 0 : 0.15 }} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
      <span className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[10px] text-muted-foreground">{frame.complete ? t("Cabo inteiro · 180 cm") : progress > 82 ? t("Afastando para ver o cabo inteiro") : t("Arraste para os lados para percorrer o cabo ↔")}</span>
    </div>
    <div className="relative mt-4 border-t border-muted-foreground/40 pt-2" aria-hidden="true">
      <div className="absolute -top-1 inset-x-0 flex justify-between">{Array.from({ length: 19 }, (_, i) => <span key={i} className={`w-px bg-muted-foreground/50 ${i % 3 === 0 ? "h-2" : "h-1"}`} />)}</div>
      <div className="flex justify-between text-[9px] tabular-nums text-muted-foreground">{[0, 30, 60, 90, 120, 150, CABLE_LENGTH_CM].map((cm) => <span key={cm}>{cm === CABLE_LENGTH_CM ? `${cm} cm` : cm}</span>)}</div>
      <span className="absolute -top-1.5 h-3 w-0.5 bg-primary" style={{ left: `${frame.centimeters / CABLE_LENGTH_CM * 100}%` }} />
    </div>
    <div className="mt-4 flex items-center justify-between gap-2 text-xs">
      <button type="button" onClick={() => move(-10)} aria-label={t("Voltar pelo cabo")} className="rounded-full border border-border px-3 py-2 hover:bg-card">←</button>
      <output data-testid="cable-tour-measure" className="tabular-nums text-primary">{frame.centimeters} / 180 cm</output>
      <button type="button" onClick={() => move(10)} aria-label={t("Avançar pelo cabo")} className="rounded-full border border-border px-3 py-2 hover:bg-card">→</button>
    </div>
    <input type="range" min={0} max={100} step={1} value={progress} onChange={(event) => setProgress(Number(event.target.value))} aria-label={t("Percorrer cabo e afastar câmera")} aria-valuetext={`${frame.centimeters} de 180 centímetros${frame.complete ? ", cabo inteiro" : ""}`} className="mt-3 w-full accent-primary" />
    <button type="button" onClick={() => setProgress(frame.complete ? 0 : 100)} className="mx-auto mt-2 block text-xs text-muted-foreground underline underline-offset-4">{frame.complete ? t("Recomeçar passeio") : t("Ver os 180 cm completos")}</button>
    <p className="mt-3 text-center text-[9px] leading-relaxed text-muted-foreground">{t("Pontas em fotos reais. Cabo esticado ilustrativo; régua proporcional, não em escala real na tela.")}</p>
  </div>;
}
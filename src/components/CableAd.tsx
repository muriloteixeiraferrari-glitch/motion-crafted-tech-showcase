import { useLanguage } from "@/components/LanguageProvider";
import { Link, useHydrated } from "@tanstack/react-router";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import { cableProduct } from "@/lib/cable";
import { cablePhotos as photos } from "@/lib/cable-photos";
import { CablePhotoTransition } from "@/components/CablePhotoTransition";

export function CableAd({ onBuy }: { onBuy: () => void }) {
  const { t } = useLanguage();
  const [selected, setSelected] = useState(0);
  const [direction, setDirection] = useState(1);
  const select = (index: number, nextDirection: number) => { setDirection(nextDirection); setSelected(index); };
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.65, 1.12]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [25, 0]);

  return (
    <div ref={ref} data-testid="cable-ad" className="premium-surface relative isolate flex h-full flex-col overflow-hidden rounded-3xl border border-border p-8 md:p-10">
      <Link to="/produtos/cabo-4-em-1" aria-label={t("Ver detalhes do Altomex 4 em 1")} className="absolute inset-0 z-10 rounded-3xl focus-visible:outline-2 focus-visible:outline-primary" />
      <div className="pointer-events-none flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.2em] text-primary">{t("4 em 1 · Lightning · USB-A")}</span>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">{t("Promoção")}</span>
      </div>
      <div className="pointer-events-none relative z-20 my-6 flex h-56 items-center justify-center [perspective:900px]">
        <div className="absolute inset-x-8 top-1/2 h-10 rounded-full bg-accent/20 blur-2xl" />
        <motion.div style={{ scale: hydrated && reduced ? 1 : scale, rotateX: hydrated && reduced ? 0 : rotateX, y: hydrated && reduced ? 0 : y }} className="pointer-events-none relative h-full w-full motion-reduce:transform-none!">
          <CablePhotoTransition selected={selected} direction={direction} testId="cable-ad-image" />
        </motion.div>
        <button type="button" aria-label={t("Foto anterior do cabo")} onClick={() => select((selected + photos.length - 1) % photos.length, -1)} className="product-glass-control pointer-events-auto absolute left-0 z-20 flex size-10 items-center justify-center rounded-full">←</button>
        <button type="button" aria-label={t("Próxima foto do cabo")} onClick={() => select((selected + 1) % photos.length, 1)} className="product-glass-control pointer-events-auto absolute right-0 z-20 flex size-10 items-center justify-center rounded-full">→</button>
      </div>
      <div role="group" aria-label={t("Fotos do cabo")} className="relative z-20 mb-6 grid grid-cols-3 gap-2">
        {photos.map((item, index) => <button key={item.label} type="button" aria-label={`Mostrar foto: ${item.label}`} aria-pressed={selected === index} onClick={() => select(index, index > selected ? 1 : -1)} className={`product-glass-control flex min-w-0 flex-col items-center gap-1 rounded-xl p-2 ${selected === index ? "ring-1 ring-primary" : ""}`}>
          <img src={item.image} alt="" width={1200} height={900} loading="lazy" className="h-10 w-full object-contain" />
          <span className="text-center text-[10px] leading-tight text-muted-foreground">{t(item.label)}</span>
        </button>)}
      </div>
      <div className="pointer-events-none relative flex flex-1 flex-col">
        <h3 className="text-2xl font-semibold tracking-tight">{cableProduct.name}</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(cableProduct.desc)}</p>
        <p className="mt-2 text-[10px] text-muted-foreground">{t("Fotos com fundo removido e acabamento retocado.")}</p>
        <div className="mt-auto pt-6">
          <p className="mb-4"><span className="mr-3 text-sm text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="text-2xl font-semibold">{cableProduct.price}</span></p>
          <button type="button" onClick={onBuy} className="pointer-events-auto relative z-20 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:scale-[1.03]">{t("comprar agora →")}</button>
        </div>
      </div>
    </div>
  );
}

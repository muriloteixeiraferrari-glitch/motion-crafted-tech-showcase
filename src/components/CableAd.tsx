import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { cableProduct } from "@/lib/cable";

export function CableAd({ image, onBuy }: { image: string; onBuy: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.65, 1.12]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [25, 0]);

  return (
    <div ref={ref} data-testid="cable-ad" className="relative isolate overflow-hidden rounded-3xl border border-border bg-linear-to-br from-card to-background p-6 md:col-span-2 md:p-10">
      <Link to="/produtos/cabo-4-em-1" aria-label="Ver detalhes do Altomex 4 em 1" className="absolute inset-0 z-10 rounded-3xl focus-visible:outline-2 focus-visible:outline-primary" />
      <div className="pointer-events-none flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.2em] text-primary">4 em 1 · 1,8 m · até 65W</span>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">Preço promocional</span>
      </div>
      <div className="pointer-events-none relative my-6 flex h-40 items-center justify-center [perspective:900px] md:h-56">
        <div className="absolute inset-x-8 top-1/2 h-10 rounded-full bg-accent/20 blur-2xl" />
        <motion.img data-testid="cable-ad-image" src={image} alt="Cabo 4 em 1 esticado na horizontal — imagem ilustrativa" loading="lazy" width={1536} height={688} style={{ scale: reduced ? 1 : scale, rotateX: reduced ? 0 : rotateX, y: reduced ? 0 : y }} className="relative h-full w-full object-contain drop-shadow-[0_8px_18px_var(--glow-blue)] motion-reduce:transform-none!" />
      </div>
      <div className="pointer-events-none relative flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-xl">
          <h3 className="text-3xl font-semibold tracking-tight md:text-4xl">{cableProduct.name}</h3>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{cableProduct.desc}</p>
          <p className="mt-4 text-sm text-foreground">Conheça o cabo e veja todos os detalhes →</p>
          <p className="mt-2 text-[10px] text-muted-foreground">Visualização horizontal ilustrativa.</p>
        </div>
        <div className="shrink-0">
          <p className="mb-4"><span className="mr-3 text-sm text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="text-3xl font-semibold">{cableProduct.price}</span></p>
          <button type="button" onClick={onBuy} className="pointer-events-auto relative z-20 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition hover:scale-[1.03]">comprar agora →</button>
        </div>
      </div>
    </div>
  );
}
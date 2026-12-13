import { Link, useHydrated } from "@tanstack/react-router";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import { cableProduct } from "@/lib/cable";
import wholePhoto from "@/assets/cabo-coil.webp.asset.json";
import lightningPhoto from "@/assets/cabo-real-lightning.webp.asset.json";
import usbPhoto from "@/assets/cabo-real-usb.webp.asset.json";
import frontPhoto from "@/assets/cabo-frente.webp.asset.json";
import backPhoto from "@/assets/cabo-verso.webp.asset.json";
import { CableTour } from "@/components/CableTour";

const photos = [
  { image: wholePhoto.url, label: "Cabo inteiro", alt: "Cabo real trançado preto enrolado com pontas USB-A e Lightning" },
  { image: lightningPhoto.url, label: "Lightning e USB-C", alt: "Detalhe real da ponta Lightning e do adaptador USB-C abertos" },
  { image: usbPhoto.url, label: "USB-A e USB-C", alt: "Detalhe real da ponta USB-A e do adaptador USB-C abertos" },
  { image: frontPhoto.url, label: "Embalagem · frente", alt: "Frente da embalagem do cabo 4 em 1 sem fundo" },
  { image: backPhoto.url, label: "Embalagem · verso", alt: "Verso da embalagem do cabo 4 em 1 sem fundo" },
];

export function CableAd({ onBuy }: { onBuy: () => void }) {
  const [selected, setSelected] = useState(0);
  const photo = photos[selected] ?? photos[0]!;
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.65, 1.12]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [25, 0]);

  return (
    <div ref={ref} data-testid="cable-ad" className="premium-surface relative isolate flex h-full flex-col overflow-hidden rounded-3xl border border-border p-8 md:p-10">
      <Link to="/produtos/cabo-4-em-1" aria-label="Ver detalhes do Altomex 4 em 1" className="absolute inset-0 z-10 rounded-3xl focus-visible:outline-2 focus-visible:outline-primary" />
      <div className="pointer-events-none flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.2em] text-primary">4 em 1 · Lightning · USB-A</span>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">Promoção</span>
      </div>
      {selected === 1 || selected === 2 ? <CableTour key={selected} startAtEnd={selected === 1} /> : <div className="pointer-events-none relative my-6 flex h-56 items-center justify-center [perspective:900px]">
        <div className="absolute inset-x-8 top-1/2 h-10 rounded-full bg-accent/20 blur-2xl" />
        <motion.img data-testid="cable-ad-image" src={photo.image} alt={photo.alt} loading="lazy" width={1200} height={900} style={{ scale: hydrated && reduced ? 1 : scale, rotateX: hydrated && reduced ? 0 : rotateX, y: hydrated && reduced ? 0 : y }} className="relative h-full w-full object-contain drop-shadow-[0_8px_18px_var(--glow-blue)] motion-reduce:transform-none!" />
      </div>}
      <div role="group" aria-label="Fotos do cabo" className="relative z-20 mb-6 grid grid-cols-3 gap-2">
        {photos.map((item, index) => <button key={item.label} type="button" aria-label={`Mostrar foto: ${item.label}`} aria-pressed={selected === index} onClick={() => setSelected(index)} className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border p-2 transition focus-visible:outline-2 focus-visible:outline-primary ${selected === index ? "border-primary bg-primary/10" : "border-border bg-background/40 hover:bg-card"}`}>
          <img src={item.image} alt="" width={1200} height={900} loading="lazy" className="h-10 w-full object-contain" />
          <span className="text-center text-[10px] leading-tight text-muted-foreground">{item.label}</span>
        </button>)}
      </div>
      <div className="pointer-events-none relative flex flex-1 flex-col">
        <h3 className="text-2xl font-semibold tracking-tight">{cableProduct.name}</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{cableProduct.desc}</p>
        <p className="mt-2 text-[10px] text-muted-foreground">Fotos com fundo removido e acabamento retocado.</p>
        <div className="mt-auto pt-6">
          <p className="mb-4"><span className="mr-3 text-sm text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="text-2xl font-semibold">{cableProduct.price}</span></p>
          <button type="button" onClick={onBuy} className="pointer-events-auto relative z-20 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:scale-[1.03]">comprar agora →</button>
        </div>
      </div>
    </div>
  );
}

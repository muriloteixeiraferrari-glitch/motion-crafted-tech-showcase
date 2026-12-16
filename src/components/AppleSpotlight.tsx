import { Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { Reveal } from "@/components/Reveal";
import { cableProduct } from "@/lib/cable";

const highlights = [
  { big: "65W", small: "Potência indicada de até 65W." },
  { big: "1,8 m", small: "Cabo trançado com tira de velcro." },
  { big: "4 em 1", small: "Lightning, USB-A e USB-C." },
  { big: "30 dias", small: "Garantia anunciada pela loja." },
];

export function AppleSpotlight({ onBuy }: { onBuy: () => void }) {
  const { t, language } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.5], [0.82, 1.04]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-7, 7]);
  const glow = useTransform(scrollYProgress, [0.1, 0.5], [0.15, 0.85]);

  return (
    <section id="destaque" ref={ref} className="relative px-4 py-12 sm:px-6 lg:py-16">
      <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[2rem] bg-ink px-5 py-20 text-center text-ink-foreground sm:rounded-[2.75rem] sm:px-8 lg:py-28">
        <div aria-hidden className="soft-grid absolute inset-0 opacity-10" />
        <Reveal><p className="relative text-sm font-semibold text-primary">{t("Novo")}</p><h2 className="relative mt-3 text-5xl font-semibold tracking-tight sm:text-6xl lg:text-8xl">{cableProduct.name}</h2><p className="relative mx-auto mt-5 max-w-xl text-xl text-ink-muted sm:text-2xl">{t("Um cabo. Todos os aparelhos.")}</p></Reveal>
        <div className="relative mt-7 flex items-center justify-center gap-6 text-lg">
          <Link to="/produtos/cabo-4-em-1" search={{ lang: language }} className="apple-link">{t("Saiba mais")} <span aria-hidden>›</span></Link>
          <button type="button" onClick={onBuy} className="apple-link">{t("Comprar")} <span aria-hidden>›</span></button>
        </div>
        <div className="relative mx-auto mt-8 aspect-square max-w-xl">
          <motion.div aria-hidden style={{ opacity: glow }} className="spotlight-glow absolute inset-[5%] rounded-full" />
          <motion.img src={cableProduct.img} alt={cableProduct.name} loading="lazy" decoding="async" width={1200} height={1200} style={{ scale, rotate }} className="relative h-full w-full object-contain drop-shadow-[0_35px_50px_var(--surface-shadow)] motion-reduce:transform-none!" />
        </div>
        <div className="relative mt-10 grid grid-cols-2 gap-3 text-left lg:grid-cols-4 lg:gap-4">
          {highlights.map((highlight, index) => <Reveal key={highlight.big} delay={index * 0.07} className="h-full"><div className="h-full rounded-[1.5rem] border border-ink-border bg-ink-soft/70 p-5 backdrop-blur transition duration-500 hover:-translate-y-1 hover:border-primary/40 sm:p-6"><div className="text-3xl font-semibold tracking-tight text-primary sm:text-4xl lg:text-5xl">{t(highlight.big)}</div><p className="mt-3 text-xs leading-relaxed text-ink-muted sm:text-sm">{t(highlight.small)}</p></div></Reveal>)}
        </div>
      </div>
    </section>
  );
}

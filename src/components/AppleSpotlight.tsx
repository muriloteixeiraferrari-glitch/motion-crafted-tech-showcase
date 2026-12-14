import { Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { cableProduct } from "@/lib/cable";

const highlights = [
  { big: "65W", small: "Carga rápida de verdade." },
  { big: "1,8 m", small: "Alcance do sofá à tomada." },
  { big: "4 em 1", small: "Um cabo. Todos os aparelhos." },
  { big: "30 dias", small: "Garantia sem burocracia." },
];

export function AppleSpotlight({ onBuy }: { onBuy: () => void }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 0.5], reduce ? [1, 1] : [0.82, 1.05]);
  const rotate = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-8, 8]);
  const glow = useTransform(scrollYProgress, [0.1, 0.5], [0, 1]);

  return (
    <section ref={ref} className="relative z-10 mx-auto max-w-6xl px-6 py-24 text-center">
      <motion.p initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }} className="text-sm font-semibold text-primary">{t("Novo")}</motion.p>
      <motion.h2 initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.05, ease: [0.22, 1, 0.36, 1] }} className="mt-2 text-5xl font-semibold tracking-tight md:text-7xl">{cableProduct.name}</motion.h2>
      <motion.p initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.12 }} className="mx-auto mt-4 max-w-xl text-xl text-muted-foreground md:text-2xl">{t("Um cabo. Todos os aparelhos.")}</motion.p>
      <div className="mt-6 flex items-center justify-center gap-6 text-lg">
        <Link to="/produtos/cabo-4-em-1" className="apple-link">{t("Saiba mais")} <span aria-hidden>›</span></Link>
        <button type="button" onClick={onBuy} className="apple-link">{t("Comprar")} <span aria-hidden>›</span></button>
      </div>
      <div className="relative mx-auto mt-12 aspect-square max-w-lg">
        <motion.div aria-hidden style={{ opacity: glow }} className="spotlight-glow absolute inset-[10%] rounded-full" />
        <motion.img src={cableProduct.img} alt={cableProduct.name} loading="lazy" style={{ scale, rotate }} className="relative h-full w-full object-contain" />
      </div>
      <div className="mt-16 grid grid-cols-2 gap-4 md:grid-cols-4">
        {highlights.map((h, i) => (
          <motion.div key={h.big} initial={{ opacity: 0, y: 40, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.8, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }} className="premium-surface rounded-3xl border border-border p-6 text-left transition-transform duration-500 hover:-translate-y-1">
            <div className="bg-linear-to-r from-glow-orange to-primary bg-clip-text text-4xl font-semibold tracking-tight text-transparent md:text-5xl">{h.big}</div>
            <p className="mt-2 text-sm text-muted-foreground">{t(h.small)}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

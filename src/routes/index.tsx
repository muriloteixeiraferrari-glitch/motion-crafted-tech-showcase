import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute } from "@tanstack/react-router";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { AccountLink } from "@/components/AccountLink";
import { motion, useScroll, useTransform, useSpring, type MotionValue } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { useShop } from "@/components/ShopProvider";
import { CableAd } from "@/components/CableAd";
import { AppleSpotlight } from "@/components/AppleSpotlight";
import { ProductFinder } from "@/components/ProductFinder";
import { PromoCountdown } from "@/components/PromoCountdown";
import { StickyBuyBar } from "@/components/StickyBuyBar";
import { ComingSoon } from "@/components/ComingSoon";
import { cableProduct } from "@/lib/cable";
import { ShieldCheck, Truck, BadgePercent } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Unnixa — Tecnologia que se move com você" },
      { name: "description", content: "Fones, smartwatches e casa inteligente Unnixa. Design do futuro, desempenho de hoje." },
      { property: "og:title", content: "Unnixa — Tecnologia que se move com você" },
      { property: "og:description", content: "Fones, smartwatches e casa inteligente com design do futuro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Product = { name: string; tag: string; price: string; oldPrice?: string | undefined; desc: string; img?: string | undefined };


const benefits = [
  { t: "Garantia de 30 dias", d: "Cobertura total e troca rápida, sem burocracia.", icon: ShieldCheck },
  { t: "Frete pelo Melhor Envio", d: "Consulte preços e prazos de transportadoras para o seu CEP antes de pagar.", icon: Truck },
  { t: "Produtos com preços imperdíveis", d: "Tecnologia para o seu dia a dia, com ofertas que valem a pena.", icon: BadgePercent },
];

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 60, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Index() {
  const { t } = useLanguage();
  const { addItem } = useShop();
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, { stiffness: 80, damping: 20 });
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: hero } = useScroll({ target: heroRef, offset: ["start start", "end start"] });

  const w1 = useTransform(hero, [0, 1], [0, -300]);
  const w2 = useTransform(hero, [0, 1], [0, 260]);
  const w3 = useTransform(hero, [0, 1], [0, -120]);
  const heroFade = useTransform(hero, [0, 0.8], [1, 0]);
  const blobY = useTransform(p, [0, 1], [0, 1400]);
  const blobRot = useTransform(p, [0, 1], [0, 220]);
  const blobScale = useTransform(p, [0, 0.3, 0.6, 1], [1, 1.35, 0.8, 1.2]);
  const blob2Y = useTransform(p, [0, 1], [0, -600]);
  const blob2X = useTransform(p, [0, 1], [0, -300]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <motion.div style={{ scaleX: p }} className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-linear-to-r from-glow-orange via-glow-pink to-glow-blue" />

      {/* Floating blobs */}
      <motion.div aria-hidden style={{ y: blobY, rotate: blobRot, scale: blobScale }} className="pointer-events-none absolute left-1/2 top-[8vh] -z-0 h-[70vw] max-h-[620px] w-[60vw] max-w-[540px] -translate-x-1/2 opacity-55">
        <div className="blob inset-0" />
      </motion.div>
      <motion.div aria-hidden style={{ y: blob2Y, x: blob2X }} className="pointer-events-none absolute -right-24 top-[50vh] h-72 w-64 opacity-40">
        <div className="blob inset-0 [animation-duration:9s]" />
      </motion.div>

      <header className="store-header fixed inset-x-4 top-4 z-40 mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-[1.75rem] border border-border px-4 py-3 md:px-6">
        <a href="#" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="h-6 w-6 rounded-full bg-linear-to-br from-glow-orange via-glow-pink to-glow-blue" />
          Unnixa
        </a>
        <nav className="hidden items-center gap-7 px-4 py-2 text-xs font-medium md:flex">
          <a href="#produtos" className="text-muted-foreground transition hover:text-foreground">{t("Produtos")}</a>
          <a href="#marcas" className="text-muted-foreground transition hover:text-foreground">{t("Parceiros")}</a>
          <a href="#em-breve" className="text-muted-foreground transition hover:text-foreground">{t("Em Breve")}</a>
          <a href="#beneficios" className="text-muted-foreground transition hover:text-foreground">{t("Benefícios")}</a>
          <a href="#contato" className="text-muted-foreground transition hover:text-foreground">{t("Contato")}</a>
        </nav>
        <div className="flex shrink-0 items-center gap-2"><LanguageSwitcher /><AccountLink /><a href="#produtos" className="rounded-full bg-foreground px-3 py-2 text-sm md:px-5 font-medium text-background transition hover:opacity-90">{t("comprar")}</a></div>
      </header>

      <StickyBuyBar onBuy={() => addItem(cableProduct.id)} />

      {/* Hero */}
      <section ref={heroRef} className="store-intro relative z-10 mx-auto flex min-h-[96vh] max-w-6xl flex-col justify-center px-6 pb-16 pt-32">
        <motion.div style={{ opacity: heroFade }} className="relative">
          <motion.h1 style={{ x: w1 }} className="text-[22vw] font-semibold leading-[0.85] tracking-tighter md:text-[10rem]">
            <span className="hero-rise block" style={{ animationDelay: "0s" }}>future</span>
          </motion.h1>
          <motion.h1 style={{ x: w2 }} className="text-right text-[22vw] font-semibold leading-[0.85] tracking-tighter md:text-[10rem]">
            <span className="hero-rise block" style={{ animationDelay: "0.15s" }}>in your</span>
          </motion.h1>
          <motion.h1 style={{ x: w3 }} className="pl-[12vw] text-[22vw] font-semibold leading-[0.85] tracking-tighter md:text-[10rem]">
            <span className="hero-rise block" style={{ animationDelay: "0.3s" }}>hands</span>
          </motion.h1>

          <div className="mt-14 grid gap-8 border-t border-border pt-8 md:grid-cols-3">
            <p className="max-w-xs text-sm text-muted-foreground">{t("Tecnologia pensada para acompanhar seu ritmo — som, saúde e casa conectados em um só lugar.")}</p>
            <Stat value="+120k" label={t("clientes satisfeitos")} />
            <Stat value="+4.9★" label={t("avaliação média")} />
          </div>
        </motion.div>
      </section>

      {/* Manifesto */}
      <section className="relative z-10 mx-auto grid min-h-[45vh] max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2">
        <Reveal>
          <div className="inline-flex items-center gap-3 rounded-full border border-border bg-background/50 p-1 pl-5 text-sm backdrop-blur">{t("conheça a linha 2027")}<a href="#produtos" className="shine rounded-full bg-primary px-4 py-1.5 text-primary-foreground">{t("ver agora")}</a>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <p className="text-lg leading-relaxed text-muted-foreground">{t("Cada produto Unnixa nasce da mesma ideia:")}{" "}<span className="text-foreground">{t("a tecnologia deve prosperar")}</span>{" "}{t("e deixar só a experiência. Materiais premium, software fluido e integração total.")}</p>
        </Reveal>
      </section>

      <AppleSpotlight onBuy={() => addItem(cableProduct.id)} />

      {/* Products */}
      <section id="produtos" className="relative z-10 mx-auto max-w-6xl px-6 py-24">
        <Reveal><h2 className="mb-14 text-center text-4xl font-semibold tracking-tight md:text-6xl">{t("Nossos produtos")}</h2></Reveal>
        <Reveal className="mx-auto mb-10 max-w-xl"><PromoCountdown /></Reveal>
        <div className="mx-auto max-w-xl">
          <CableAd onBuy={() => addItem(cableProduct.id)} />
        </div>
        <Reveal className="mt-16"><ProductFinder /></Reveal>
      </section>

      <ComingSoon />

      {/* Brands */}
      <section id="marcas" className="relative z-10 border-y border-border py-10">
        <div className="flex w-max animate-marquee gap-16 text-3xl font-semibold text-muted-foreground">
          {[...Array(2)].flatMap((_, k) => ["Qualcomm", "Dolby Atmos", "Bluetooth 5.4", "Matter", "Alexa", "Google Home", "Wi‑Fi 7"].map((b) => <span key={b + k}>{b}</span>))}
        </div>
      </section>

      {/* Benefits */}
      <section id="beneficios" className="relative z-10 mx-auto max-w-6xl px-6 py-32">
        <Reveal><h2 className="mb-14 text-center text-4xl font-semibold tracking-tight md:text-5xl">{t("Por que Unnixa")}</h2></Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {benefits.map((b, i) => (
            <Reveal key={b.t} delay={i * 0.12}>
              <div className="premium-surface h-full rounded-3xl border border-border p-8 md:p-10">
                <span className="mb-8 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><b.icon aria-hidden size={24} strokeWidth={1.5} /></span>
                <h3 className="text-xl font-semibold">{t(b.t)}</h3>
                <p className="mt-3 text-sm text-muted-foreground">{t(b.d)}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section id="contato" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <Reveal>
          <div className="premium-surface relative overflow-hidden rounded-[2.5rem] border border-border p-10 text-center md:p-20">
            <div className="blob -bottom-40 left-1/2 -z-10 h-96 w-96 -translate-x-1/2 opacity-70" />
            <h2 className="text-4xl font-semibold tracking-tight md:text-6xl">{t("O futuro já chegou.")}</h2>
            <p className="mx-auto mt-4 max-w-md text-muted-foreground">{t("Fale com nosso time e receba 10% de desconto na primeira compra.")}</p>
            <a href="mailto:muriloteixeiraferrari@gmail.com" className="mt-8 inline-flex rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition hover:scale-105">{t("Falar com a Unnixa")}</a>
          </div>
        </Reveal>
        <footer className="mt-16 flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground md:flex-row">
          <span>{t("© 2026 Unnixa Tecnologia")}</span>
          <span className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-xs">
            <span aria-hidden className="text-primary">◆</span>{t("pagamento via Pix — QR Code e copia e cola")}</span>
          <span>muriloteixeiraferrari@gmail.com</span>
        </footer>
      </section>


    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-4xl font-light">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function ProductCard({ name, tag, price, oldPrice, desc, img, wide, i, onBuy }: Product & { i: number; wide?: boolean; onBuy: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [i % 2 ? 120 : 60, i % 2 ? -60 : -20]);
  const rot = useTransform(scrollYProgress, [0, 1], [-40, 40]);
  return <ProductInner refEl={ref} y={y} rot={rot} name={name} tag={tag} price={price} oldPrice={oldPrice} desc={desc} img={img} wide={wide} onBuy={onBuy} />;
}

function ProductInner({ refEl, y, rot, name, tag, price, oldPrice, desc, img, wide, onBuy }: { refEl: React.RefObject<HTMLDivElement | null>; y: MotionValue<number>; rot: MotionValue<number>; name: string; tag: string; price: string; oldPrice?: string | undefined; desc: string; img?: string | undefined; wide?: boolean | undefined; onBuy: () => void }) {
  const { t } = useLanguage();
  return (
    <motion.div
      ref={refEl}
      style={{ y }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card/60 p-8 backdrop-blur-sm ${wide ? "md:col-span-2 md:flex-row md:items-center md:gap-14" : ""}`}
    >
      <motion.div style={{ rotate: rot }} className={`relative mx-auto mb-8 h-48 w-48 shrink-0 ${wide ? "md:mb-0 md:h-64 md:w-64" : ""}`}>
        {img ? (
          <img src={img} alt={name} loading="lazy" className="h-full w-full object-contain drop-shadow-[0_0_18px_var(--glow-blue)] transition-transform duration-700 group-hover:scale-110" />
        ) : (
          <div className="blob inset-0 transition-transform duration-700 group-hover:scale-110" />
        )}
      </motion.div>
      <div className={wide ? "md:flex-1" : ""}>
        <span className="text-xs uppercase tracking-widest text-primary">{tag}</span>
        <div className="mt-2 flex items-end justify-between gap-4">
          <h3 className="text-2xl font-semibold">{name}</h3>
          <span className="shrink-0 text-lg">
            {oldPrice && <span className="mr-2 text-sm text-muted-foreground line-through">{oldPrice}</span>}
            {price}
          </span>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{desc}</p>
        <button type="button" onClick={onBuy} className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:scale-[1.03] hover:opacity-90">{t("comprar agora")}<span aria-hidden>→</span>
        </button>
      </div>
    </motion.div>
  );
}

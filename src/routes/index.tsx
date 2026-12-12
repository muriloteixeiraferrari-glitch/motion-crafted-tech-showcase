import { createFileRoute } from "@tanstack/react-router";
import { motion, useScroll, useTransform, useSpring, useReducedMotion, type MotionValue } from "framer-motion";
import { useRef, useState, type ReactNode } from "react";
import cableAsset from "@/assets/cabo-sem-fundo.png.asset.json";
import { PixCheckout, type CheckoutProduct } from "@/components/PixCheckout";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nexora — Tecnologia que se move com você" },
      { name: "description", content: "Fones, smartwatches e casa inteligente Nexora. Design do futuro, desempenho de hoje." },
      { property: "og:title", content: "Nexora — Tecnologia que se move com você" },
      { property: "og:description", content: "Fones, smartwatches e casa inteligente com design do futuro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Product = { name: string; tag: string; price: string; oldPrice?: string; desc: string; img?: string };

const products: Product[] = [
  { name: "Nexora Pulse", tag: "Fone ANC", price: "R$ 1.299", desc: "Cancelamento de ruído adaptativo, 40h de bateria e áudio espacial." },
  { name: "Nexora Orbit", tag: "Smartwatch", price: "R$ 2.199", desc: "Tela AMOLED, monitor cardíaco 24h, GPS e 14 dias de autonomia." },
  { name: "Nexora Halo", tag: "Smart Speaker", price: "R$ 899", desc: "Som 360° que preenche o ambiente e controla sua casa por voz." },
  { name: "Nexora Lens", tag: "Câmera 4K", price: "R$ 1.649", desc: "Segurança inteligente com visão noturna e detecção por IA." },
  { name: "Altomex 4 em 1", tag: "Cabo 65W", price: "R$ 24,90", oldPrice: "R$ 50,00", desc: "Cabo trançado de 1,8 m com 4 pontas, carga rápida de 65W e transferência de dados estável.", img: cableAsset.url },
];

const benefits = [
  { t: "Garantia de 2 anos", d: "Cobertura total e troca rápida, sem burocracia." },
  { t: "Frete grátis Brasil", d: "Entrega expressa para todas as capitais em até 3 dias." },
  { t: "Ecossistema conectado", d: "Todos os produtos conversam entre si em um único app." },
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
  const [checkout, setCheckout] = useState<CheckoutProduct | null>(null);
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

      <FloatingCable progress={p} />

      {/* Floating blobs */}
      <motion.div aria-hidden style={{ y: blobY, rotate: blobRot, scale: blobScale }} className="pointer-events-none absolute left-1/2 top-[8vh] -z-0 h-[70vw] max-h-[620px] w-[60vw] max-w-[540px] -translate-x-1/2">
        <div className="blob inset-0" />
      </motion.div>
      <motion.div aria-hidden style={{ y: blob2Y, x: blob2X }} className="pointer-events-none absolute -right-24 top-[50vh] h-72 w-64 opacity-80">
        <div className="blob inset-0 [animation-duration:9s]" />
      </motion.div>

      <header className="fixed inset-x-0 top-4 z-40 mx-auto flex max-w-6xl items-center justify-between gap-3 px-4">
        <a href="#" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="h-6 w-6 rounded-full bg-linear-to-br from-glow-orange via-glow-pink to-glow-blue" />
          Nexora
        </a>
        <nav className="hidden rounded-full border border-border bg-background/40 px-6 py-2 text-sm backdrop-blur-md md:flex md:gap-8">
          <a href="#produtos" className="text-muted-foreground transition hover:text-foreground">Produtos</a>
          <a href="#marcas" className="text-muted-foreground transition hover:text-foreground">Parceiros</a>
          <a href="#beneficios" className="text-muted-foreground transition hover:text-foreground">Benefícios</a>
          <a href="#contato" className="text-muted-foreground transition hover:text-foreground">Contato</a>
        </nav>
        <a href="#produtos" className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition hover:opacity-90">comprar</a>
      </header>

      {/* Hero */}
      <section ref={heroRef} className="relative z-10 mx-auto flex min-h-[110vh] max-w-6xl flex-col justify-center px-6 pt-28">
        <motion.div style={{ opacity: heroFade }} className="relative">
          <motion.h1 style={{ x: w1 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1 }} className="text-[22vw] font-semibold leading-[0.85] tracking-tighter md:text-[10rem]">
            future
          </motion.h1>
          <motion.h1 style={{ x: w2 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.15 }} className="text-right text-[22vw] font-semibold leading-[0.85] tracking-tighter md:text-[10rem]">
            in your
          </motion.h1>
          <motion.h1 style={{ x: w3 }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.3 }} className="pl-[12vw] text-[22vw] font-semibold leading-[0.85] tracking-tighter md:text-[10rem]">
            hands
          </motion.h1>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            <p className="max-w-xs text-sm text-muted-foreground">Tecnologia pensada para acompanhar seu ritmo — som, saúde e casa conectados em um só lugar.</p>
            <Stat value="+120k" label="clientes satisfeitos" />
            <Stat value="+4.9★" label="avaliação média" />
          </div>
        </motion.div>
      </section>

      {/* Manifesto */}
      <section className="relative z-10 mx-auto grid min-h-[70vh] max-w-6xl items-center gap-10 px-6 md:grid-cols-2">
        <Reveal>
          <div className="inline-flex items-center gap-3 rounded-full border border-border bg-background/50 p-1 pl-5 text-sm backdrop-blur">
            conheça a linha 2027
            <a href="#produtos" className="rounded-full bg-primary px-4 py-1.5 text-primary-foreground">ver agora</a>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Cada produto Nexora nasce da mesma ideia: <span className="text-foreground">a tecnologia deve prosperar</span> e deixar só a experiência. Materiais premium, software fluido e integração total.
          </p>
        </Reveal>
      </section>

      {/* Products */}
      <section id="produtos" className="relative z-10 mx-auto max-w-6xl px-6 py-24">
        <Reveal><h2 className="mb-14 text-4xl font-semibold tracking-tight md:text-6xl">Nossos produtos</h2></Reveal>
        <div className="grid gap-6 md:grid-cols-2">
          {products.map((pr, i) => <ProductCard key={pr.name} i={i} onBuy={() => setCheckout(pr)} wide={i === products.length - 1 && products.length % 2 === 1} {...pr} />)}
        </div>
      </section>

      {/* Brands */}
      <section id="marcas" className="relative z-10 border-y border-border py-10">
        <div className="flex w-max animate-marquee gap-16 text-3xl font-semibold text-muted-foreground">
          {[...Array(2)].flatMap((_, k) => ["Qualcomm", "Dolby Atmos", "Bluetooth 5.4", "Matter", "Alexa", "Google Home", "Wi‑Fi 7"].map((b) => <span key={b + k}>{b}</span>))}
        </div>
      </section>

      {/* Benefits */}
      <section id="beneficios" className="relative z-10 mx-auto max-w-6xl px-6 py-32">
        <Reveal><h2 className="mb-14 text-center text-4xl font-semibold tracking-tight md:text-5xl">Por que Nexora</h2></Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {benefits.map((b, i) => (
            <Reveal key={b.t} delay={i * 0.12}>
              <div className="h-full rounded-3xl border border-border bg-linear-to-b from-card to-background p-8">
                <span className="mb-10 block h-10 w-10 rounded-full bg-linear-to-br from-glow-orange to-glow-blue opacity-80" />
                <h3 className="text-xl font-semibold">{b.t}</h3>
                <p className="mt-3 text-sm text-muted-foreground">{b.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section id="contato" className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2.5rem] border border-border p-10 text-center md:p-20">
            <div className="blob -bottom-40 left-1/2 -z-10 h-96 w-96 -translate-x-1/2 opacity-70" />
            <h2 className="text-4xl font-semibold tracking-tight md:text-6xl">O futuro já chegou.</h2>
            <p className="mx-auto mt-4 max-w-md text-muted-foreground">Fale com nosso time e receba 10% de desconto na primeira compra.</p>
            <a href="mailto:contato@nexora.com.br" className="mt-8 inline-flex rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition hover:scale-105">Falar com a Nexora</a>
          </div>
        </Reveal>
        <footer className="mt-16 flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground md:flex-row">
          <span>© 2026 Nexora Tecnologia</span>
          <span className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-1.5 text-xs">
            <span aria-hidden className="text-primary">◆</span>
            pagamento via Pix — QR Code e copia e cola
          </span>
          <span>muriloteixeiraferrari@gmail.com</span>
        </footer>
      </section>

      <PixCheckout product={checkout} onOpenChange={(o) => { if (!o) setCheckout(null); }} />
    </div>
  );
}

function FloatingCable({ progress }: { progress: MotionValue<number> }) {
  const reducedMotion = useReducedMotion();
  const x = useTransform(progress, [0, 0.22, 0.5, 0.75, 1], ["64vw", "2vw", "60vw", "4vw", "62vw"]);
  const y = useTransform(progress, [0, 0.3, 0.6, 1], ["42vh", "12vh", "55vh", "20vh"]);
  const rotate = useTransform(progress, [0, 1], [-25, 320]);
  const opacity = useTransform(progress, [0, 0.2, 0.35, 0.65, 0.8, 1], [0.9, 0.9, 0, 0, 0.85, 0.6]);

  if (reducedMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
      <motion.img
        data-testid="floating-cable"
        src={cableAsset.url}
        alt=""
        fetchPriority="high"
        style={{ x, y, rotate, opacity }}
        className="absolute left-0 top-0 w-[clamp(160px,32vw,430px)] object-contain drop-shadow-[0_0_24px_var(--glow-blue)] will-change-transform"
      />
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
        <button type="button" onClick={onBuy} className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:scale-[1.03] hover:opacity-90">
          comprar agora
          <span aria-hidden>→</span>
        </button>
      </div>
    </motion.div>
  );
}

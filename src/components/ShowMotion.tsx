import { Link, useRouterState } from "@tanstack/react-router";
import { motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import AmbientParticles from "@/components/AmbientParticles";
import { useLanguage } from "@/components/LanguageProvider";
import { useShop } from "@/components/ShopProvider";
import { useLite } from "@/hooks/use-lite";
import { allProducts, type StoreProduct } from "@/lib/catalog";

const soft = { stiffness: 60, damping: 18, mass: 0.8 };
const hop = { type: "spring", stiffness: 420, damping: 11 } as const;

/** Prende o efeito à tela: dentro da página, a animação de entrada do layout desloca elementos fixos. */
export function OnScreen({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? createPortal(children, document.body) : null;
}

/** Posição do mouse de -0.5 a 0.5 na janela. Toque não altera nada. */
function useMouse() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x.set(event.clientX / window.innerWidth - 0.5);
      y.set(event.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);
  return { x: useSpring(x, soft), y: useSpring(y, soft) };
}

/** Letras que caem no lugar e pulam com o mouse. A queda é CSS (letter-drop): o título se monta mesmo antes do JavaScript. */
export function LetterDrop({ text, delay = 0, wave = false }: { text: string; delay?: number; wave?: boolean }) {
  const lite = useLite();
  const reduced = useReducedMotion() || lite;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-block whitespace-pre">
        {[...text].map((letter, index) => (
          <span key={`${text}-${index}`} className={`${index % 2 ? "letter-drop-up" : "letter-drop-down"} inline-block motion-reduce:animate-none!`} style={{ animationDelay: `${(delay + index * 0.055).toFixed(3)}s` }}>
          <motion.span
            className="inline-block motion-reduce:transform-none!"
            {...(reduced ? {} : { whileHover: { y: -16, rotate: index % 2 ? 7 : -7, scale: 1.08, transition: hop } })}
          >
            {wave && !reduced
              ? <motion.span className="inline-block" animate={{ color: ["var(--primary)", "var(--glow-pink)", "var(--primary)"] }} transition={{ duration: 3.2, delay: 1 + index * 0.16, repeat: Infinity, ease: "easeInOut" }}>{letter}</motion.span>
              : letter}
          </motion.span>
          </span>
        ))}
      </span>
    </>
  );
}

const floating = [
  { src: "/fone-inova-aberto.webp", place: "left-2 top-6 w-14 sm:left-0 sm:top-6 sm:w-[19vw] sm:max-w-60", depth: 70, spin: -12, time: 6 },
  { src: "/caixinha-fora-caixa.webp", place: "right-3 top-6 w-10 sm:right-1 sm:top-8 sm:w-[14vw] sm:max-w-48", depth: -95, spin: 10, time: 7.2 },
  { src: "/fone-inova-rosa.webp", place: "bottom-24 left-2 hidden w-[15vw] max-w-44 sm:block", depth: -60, spin: 9, time: 5.4 },
  { src: "/fone-inova-prata.webp", place: "bottom-32 right-3 hidden w-[14vw] max-w-44 sm:block", depth: 85, spin: -9, time: 6.6 },
];

/** Produtos reais flutuando no começo da página, com profundidade de mouse e de rolagem. */
export function HeroProducts() {
  const lite = useLite();
  const mouse = useMouse();
  const { scrollY } = useScroll();
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
      {lite ? floating.map((item) => <div key={item.src} className={`absolute ${item.place}`}><img src={item.src} alt="" width={800} height={772} decoding="async" className="float-y-slow h-auto w-full object-contain" /></div>) : floating.map((item, index) => <FloatingProduct key={item.src} {...item} index={index} mouse={mouse} scrollY={scrollY} />)}
    </div>
  );
}

function FloatingProduct({ src, place, depth, spin, time, index, mouse, scrollY }: (typeof floating)[number] & { index: number; mouse: { x: MotionValue<number>; y: MotionValue<number> }; scrollY: MotionValue<number> }) {
  const reduced = useReducedMotion();
  const x = useTransform(mouse.x, (value) => value * depth);
  const y = useTransform(() => mouse.y.get() * depth * 0.8 - scrollY.get() * (0.12 + index * 0.07));
  const rotate = useTransform(scrollY, [0, 800], [0, spin * 3]);
  return (
    <motion.div style={{ x, y, rotate }} className={`absolute motion-reduce:transform-none! ${place}`}>
      <motion.div initial={{ scale: 0, rotate: spin * 6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 110, damping: 11, delay: 0.35 + index * 0.13 }} className="motion-reduce:transform-none!">
        <motion.img src={src} alt="" width={800} height={772} decoding="async" {...(reduced ? {} : { animate: { y: [0, -16, 0], rotate: [-spin / 3, spin / 3, -spin / 3] } })} transition={{ duration: time, repeat: Infinity, ease: "easeInOut" }} className="h-auto w-full object-contain drop-shadow-[0_22px_28px_var(--surface-shadow)]" />
      </motion.div>
    </motion.div>
  );
}

/** Luz suave que acompanha o mouse pela página. */
export function CursorGlow() {
  const lite = useLite();
  return lite ? null : <MouseGlow />;
}

function MouseGlow() {
  const reduced = useReducedMotion();
  const mouse = useMouse();
  const left = useTransform(mouse.x, (value) => `${(value + 0.5) * 100}vw`);
  const top = useTransform(mouse.y, (value) => `${(value + 0.5) * 100}vh`);
  if (reduced) return null;
  return <OnScreen><motion.div aria-hidden style={{ left, top }} className="pointer-events-none fixed z-[1] hidden size-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--glow-orange)_20%,transparent),transparent_65%)] [@media(hover:hover)]:block" /></OnScreen>;
}

type StripProps = { items: string[]; speed?: number; outline?: boolean };

/** Faixa contínua. No celular anda só por CSS, sem JavaScript a cada quadro. */
export function VelocityStrip(props: StripProps) {
  const lite = useLite();
  return lite ? <LiteStrip {...props} /> : <ScrollStrip {...props} />;
}

function StripItems({ items, outline }: { items: string[]; outline: boolean }) {
  return <>{items.map((item) => (
    <span key={item} className={`flex items-center whitespace-nowrap text-3xl font-semibold tracking-tight sm:text-5xl ${outline ? "text-transparent [-webkit-text-stroke:1.5px_var(--primary)]" : ""}`}>
      {item}<span className="mx-7 size-3 rounded-full bg-primary" />
    </span>
  ))}</>;
}

function LiteStrip({ items, speed = 55, outline = false }: StripProps) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  return (
    <div ref={ref} aria-hidden className="overflow-hidden py-3">
      <div className="animate-marquee flex w-max" style={{ animationPlayState: visible ? "running" : "paused", animationDirection: speed < 0 ? "reverse" : "normal" }}>
        {[0, 1].map((copy) => <div key={copy} className="flex shrink-0 items-center"><StripItems items={items} outline={outline} /></div>)}
      </div>
    </div>
  );
}

/** Acelera e inclina com a rolagem, para com o mouse em cima ou fora da tela. */
function ScrollStrip({ items, speed = 55, outline = false }: StripProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const visible = useInView(ref);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { stiffness: 300, damping: 50 });
  const skewX = useTransform(velocity, [-2500, 2500], [10, -10]);
  const x = useMotionValue(0);
  useAnimationFrame((_, delta) => {
    const width = group.current?.offsetWidth ?? 0;
    if (reduced || !visible || paused.current || !width) return;
    const push = 1 + Math.min(Math.abs(velocity.get()) / 350, 6);
    const next = x.get() - (speed * push * Math.min(delta, 50)) / 1000;
    x.set(((next % width) - width) % width);
  });
  return (
    <div ref={ref} aria-hidden onPointerEnter={() => { paused.current = true; }} onPointerLeave={() => { paused.current = false; }} className="overflow-hidden py-3">
      <motion.div style={{ x, skewX }} className="flex w-max motion-reduce:transform-none!">
        {[0, 1, 2, 3].map((copy) => (
          <div key={copy} ref={copy === 0 ? group : null} className="flex shrink-0 items-center">
            <StripItems items={items} outline={outline} />
          </div>
        ))}
      </motion.div>
    </div>
  );
}

const galleryProducts = allProducts.filter((product) => product.img);

/** Vitrine de produtos. No celular é uma lista nativa de arrastar com o dedo. */
export function ProductGallery() {
  const lite = useLite();
  return lite ? <SwipeGallery /> : <PinnedGallery />;
}

function SwipeGallery() {
  const { t, language } = useLanguage();
  const { isSoldOut } = useShop();
  return (
    <section aria-label={t("Catálogo")} className="relative z-10 bg-ink py-14 text-ink-foreground">
      <p className="px-5 text-4xl font-semibold tracking-tight">{t("Catálogo")}</p>
      <div className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4">
        {galleryProducts.map((product) => (
          <Link key={product.id} to="/produtos" search={{ q: product.name, lang: language }} className="flex w-[74vw] max-w-[22rem] shrink-0 snap-center flex-col rounded-[2rem] bg-card p-6 text-foreground focus-visible:outline-2 focus-visible:outline-primary">
            <img src={product.img} alt="" loading="lazy" decoding="async" width={700} height={700} className="h-64 w-full rounded-3xl object-contain p-3" />
            <p className="mt-4 text-xs font-semibold text-primary">{t(isSoldOut(product.id) ? "Esgotado" : "Disponível para pedido")}</p>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight">{product.name}</h3>
            <p className="mt-2 text-xl font-semibold">{product.price}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Presa na tela: a rolagem para baixo leva os produtos para o lado. */
function PinnedGallery() {
  const { t, language } = useLanguage();
  const { isSoldOut } = useShop();
  const reduced = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const travel = useMotionValue(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  const x = useTransform(() => -progress.get() * travel.get());

  useEffect(() => {
    const measure = () => {
      const next = Math.max(0, (track.current?.offsetWidth ?? 0) - (frame.current?.clientWidth ?? 0));
      travel.set(next);
      setDistance(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    if (frame.current) observer.observe(frame.current);
    return () => observer.disconnect();
  }, [travel]);

  // Quem navega pelo teclado leva a vitrine até o produto em foco.
  function focusCard(index: number) {
    if (reduced || !section.current || !frame.current) return;
    frame.current.scrollLeft = 0;
    const start = section.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: start + (distance * index) / (galleryProducts.length - 1), behavior: "auto" });
  }

  return (
    <section ref={section} aria-label={t("Catálogo")} className="relative z-10" style={{ height: reduced ? "auto" : `calc(100svh + ${distance}px)` }}>
      <div ref={frame} className={`flex flex-col justify-center gap-6 bg-ink pb-8 pt-24 text-ink-foreground ${reduced ? "overflow-x-auto" : "sticky top-0 h-svh overflow-hidden"}`}>
        <div className="mx-auto flex w-full max-w-7xl items-end justify-between gap-4 px-5 sm:px-6">
          <p className="text-4xl font-semibold tracking-tight sm:text-6xl">{t("Catálogo")}</p>
          <div aria-hidden className="mb-3 h-1 w-28 overflow-hidden rounded-full bg-ink-border sm:w-56"><motion.div style={{ scaleX: progress }} className="h-full origin-left bg-primary" /></div>
        </div>
        <motion.div ref={track} style={{ x }} className="flex w-max gap-5 px-5 motion-reduce:transform-none! sm:gap-8 sm:px-[8vw]">
          {galleryProducts.map((product, index) => (
            <GalleryCard key={product.id} product={product} index={index} progress={progress} soldOut={isSoldOut(product.id)} onFocus={() => focusCard(index)} href={language} label={t} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function GalleryCard({ product, index, progress, soldOut, onFocus, href, label }: { product: StoreProduct; index: number; progress: MotionValue<number>; soldOut: boolean; onFocus: () => void; href: ReturnType<typeof useLanguage>["language"]; label: (text: string) => string }) {
  const center = index / (galleryProducts.length - 1);
  const rotate = useTransform(progress, [center - 0.35, center, center + 0.35], [14, 0, -14]);
  const scale = useTransform(progress, [center - 0.35, center, center + 0.35], [0.8, 1.06, 0.8]);
  const numberX = useTransform(progress, [center - 0.35, center + 0.35], [70, -70]);
  return (
    <Link to="/produtos" search={{ q: product.name, lang: href }} onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) onFocus(); }} className="group relative flex h-[min(60svh,34rem)] w-[74vw] max-w-[26rem] shrink-0 flex-col overflow-hidden rounded-[2rem] border border-ink-border bg-card p-6 text-foreground outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary">
      <motion.span aria-hidden style={{ x: numberX }} className="absolute -top-6 right-4 text-[11rem] font-bold leading-none text-primary/12 motion-reduce:transform-none!">{index + 1}</motion.span>
      <div className="relative min-h-0 flex-1">
        <motion.img src={product.img} alt="" loading="lazy" decoding="async" width={700} height={700} style={{ rotate, scale }} className="absolute inset-0 h-full w-full rounded-3xl object-contain p-3 motion-reduce:transform-none!" />
      </div>
      <p className="relative mt-4 text-xs font-semibold text-primary">{label(soldOut ? "Esgotado" : "Disponível para pedido")}</p>
      <h3 className="relative mt-1 text-2xl font-semibold tracking-tight">{product.name}</h3>
      <p className="relative mt-2 text-xl font-semibold">{product.price}</p>
    </Link>
  );
}

/** Texto que vai acendendo palavra por palavra conforme a leitura. */
export function ScrollFillText(props: { text: string; className?: string }) {
  const lite = useLite();
  return lite ? <p className={props.className}>{props.text}</p> : <FillText {...props} />;
}

function FillText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.55"] });
  const words = text.split(" ");
  return <p ref={ref} className={className}>{words.map((word, index) => <FillWord key={index} progress={scrollYProgress} from={index / words.length} to={(index + 1) / words.length}>{word}{index < words.length - 1 ? " " : ""}</FillWord>)}</p>;
}

function FillWord({ children, progress, from, to }: { children: ReactNode; progress: MotionValue<number>; from: number; to: number }) {
  const opacity = useTransform(progress, [from, to], [0.22, 1]);
  return <motion.span style={{ opacity }} className="motion-reduce:opacity-100!">{children}</motion.span>;
}

/** Bloco que cresce até encaixar na tela conforme a rolagem. */
export function ScrollGrow({ children }: { children: ReactNode }) {
  const lite = useLite();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useSpring(useTransform(scrollYProgress, [0, 1], [0.78, 1]), { stiffness: 120, damping: 24 });
  const rotateX = useSpring(useTransform(scrollYProgress, [0, 1], [24, 0]), { stiffness: 120, damping: 24 });
  return <div ref={ref} className="[perspective:1200px]"><motion.div style={lite ? { scale: 1, rotateX: 0 } : { scale, rotateX }} className="motion-reduce:transform-none!">{children}</motion.div></div>;
}

/** Partículas só enquanto o bloco está visível. */
export function Sparks() {
  const lite = useLite();
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  return <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">{visible && !lite && <AmbientParticles />}</div>;
}

/** Ícone que entra girando e balança com o mouse no cartão. */
export function IconPop({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  return <motion.span initial={reduced ? false : { scale: 0, rotate: -160 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 200, damping: 12, delay }} className={className}>{children}</motion.span>;
}

/** Troca de página: cortina colorida e conteúdo subindo. A primeira carga não é animada. */
export function PageTransition({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const first = useRef(pathname);
  const [moved, setMoved] = useState(false);
  useEffect(() => { if (pathname !== first.current) setMoved(true); }, [pathname]);
  const animate = !reduced && (moved || pathname !== first.current);
  return (
    <>
      <motion.div key={pathname} initial={animate ? { y: 60 } : false} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>{children}</motion.div>
      <OnScreen>{animate && <motion.div key={`cortina-${pathname}`} aria-hidden initial={{ scaleY: 1 }} animate={{ scaleY: 0 }} transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }} className="pointer-events-none fixed inset-0 z-[60] origin-top bg-linear-to-br from-glow-orange via-glow-pink to-glow-blue" />}</OnScreen>
    </>
  );
}

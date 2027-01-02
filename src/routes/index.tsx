import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, BadgePercent, CreditCard, MessageCircle, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useShop } from "@/components/ShopProvider";
import { CableAd } from "@/components/CableAd";
import { ProductFinder } from "@/components/ProductFinder";
import { AvailableProducts } from "@/components/AvailableProducts";
import { Reveal } from "@/components/Reveal";
import { Magnetic, TiltCard, WordReveal } from "@/components/MotionEffects";
import { useLite } from "@/hooks/use-lite";
import { CursorGlow, HeroProducts, IconPop, LetterDrop, OnScreen, ProductGallery, ScrollFillText, ScrollGrow, Sparks, VelocityStrip } from "@/components/ShowMotion";
import { allProducts } from "@/lib/catalog";
import { cableProduct } from "@/lib/cable";
export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Unnixa — Tecnologia que se move com você" },
    { name: "description", content: "Cabo 4 em 1, áudio e acessórios com Pix, cartão e frete real pelo Melhor Envio. Conheça a Unnixa." },
    { property: "og:title", content: "Unnixa — Tecnologia que se move com você" },
    { property: "og:description", content: "Tecnologia útil, compra simples e produtos disponíveis com Pix ou cartão." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://unnixa.com.br/" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [
    { rel: "canonical", href: "https://unnixa.com.br/" },
  ] }),
  component: Index,
});

const benefits = [
  { title: "Pagamento seguro", description: "Pix, crédito ou débito pelo Mercado Pago, sem informar os dados do cartão na loja.", icon: CreditCard },
  { title: "Entrega calculada de verdade", description: "Preço e prazo estimado pelo Melhor Envio para o seu CEP antes do pagamento.", icon: Truck },
  { title: "Garantia de 30 dias", description: "O prazo de garantia anunciado pela Unnixa para os produtos da loja.", icon: ShieldCheck },
  { title: "Atendimento direto", description: "Fale com a Unnixa por WhatsApp ou e-mail para tirar dúvidas sobre produtos e pedidos.", icon: MessageCircle },
];

function Index() {
  const { t, language } = useLanguage();
  const { addItem } = useShop();
  const lite = useLite();
  const { scrollYProgress, scrollY } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const titleScroll = useSpring(scrollY, { stiffness: 100, damping: 26 });
  const titleLeft = useTransform(titleScroll, [0, 400], ["0%", "-10%"]);
  const titleRight = useTransform(titleScroll, [0, 400], ["0%", "10%"]);
  const blobY = useTransform(progress, [0, 1], [0, 900]);
  const blobRot = useTransform(progress, [0, 1], [0, 150]);
  const blobScale = useTransform(progress, [0, 0.35, 0.7, 1], [1, 1.3, 0.85, 1.12]);
  const blob2Y = useTransform(progress, [0, 1], [0, -420]);
  const blob2X = useTransform(progress, [0, 1], [0, -200]);

  return (
    <div className="relative overflow-clip bg-background text-foreground">
      <CursorGlow />
      <OnScreen><motion.div style={{ scaleX: lite ? scrollYProgress : progress }} className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-linear-to-r from-primary via-glow-orange to-glow-pink" /></OnScreen>

      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[6vh] z-0 h-[64vw] max-h-[560px] w-[60vw] max-w-[520px] -translate-x-1/2">
        <motion.div style={lite ? { y: 0, rotate: 0, scale: 1 } : { y: blobY, rotate: blobRot, scale: blobScale }} className="blob inset-0 opacity-50 motion-reduce:transform-none!" />
      </div>
      <div aria-hidden className="pointer-events-none absolute -right-20 top-[58vh] z-0 h-64 w-56">
        <motion.div style={lite ? { y: 0, x: 0 } : { y: blob2Y, x: blob2X }} className="blob inset-0 opacity-35 [animation-duration:9s] motion-reduce:transform-none!" />
      </div>

      <section className="store-intro relative mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-6 lg:pb-24 lg:pt-14">
        <div aria-hidden className="soft-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80%] opacity-45" />
        <div aria-hidden className="pointer-events-none absolute -left-40 top-20 -z-10 size-96 rounded-full bg-primary/10 blur-3xl" />
        <HeroProducts />
        <div className="grid min-h-[calc(100svh-9rem)] items-center gap-12 lg:min-h-[min(68rem,calc(100svh-9rem))] lg:gap-16">
          <div className="relative z-10 mx-auto max-w-4xl py-8 text-center">
            <div className="hero-rise inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur">
              <Sparkles aria-hidden className="size-3.5 text-primary" />{t("Tecnologia para acompanhar o seu ritmo")}
            </div>
            <h1 className="mt-7 text-[clamp(4.2rem,10vw,8.8rem)] leading-[0.82] tracking-tighter">
              <span className="hero-rise mb-5 block text-sm font-semibold leading-normal tracking-normal sm:text-base">{t("Unnixa · Loja de cabos e acessórios de tecnologia")}</span>
              <motion.span style={{ x: lite ? 0 : titleLeft }} className="block motion-reduce:transform-none!">
                <span className="hero-rise block" style={{ animationDelay: "0.05s" }}><LetterDrop text="future" /></span>
              </motion.span>
              <motion.span style={{ x: lite ? 0 : titleRight }} className="block motion-reduce:transform-none!">
                <span className="hero-rise block" style={{ animationDelay: "0.16s" }}><LetterDrop text="in your" delay={0.2} /> <span className="text-primary"><LetterDrop text="hands" delay={0.45} wave /></span></span>
              </motion.span>
            </h1>
            <p className="hero-rise mx-auto mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl" style={{ animationDelay: "0.25s" }}>
              {t("Tecnologia útil, design que chama atenção e uma experiência de compra simples do começo à entrega.")}
            </p>
            <div className="hero-rise mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center" style={{ animationDelay: "0.34s" }}>
              <Magnetic className="w-full sm:w-auto"><a href="#produtos" className="shine inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:-translate-y-0.5 sm:w-auto">
                {t("comprar agora")}<ArrowRight aria-hidden className="size-4" />
              </a></Magnetic>
              <Magnetic className="w-full sm:w-auto"><Link to="/produtos" search={{ lang: language }} className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-border bg-card/60 px-7 py-3.5 text-sm font-medium backdrop-blur transition hover:border-primary hover:text-primary sm:w-auto">{t("Explorar produtos")}</Link></Magnetic>
            </div>
            <ul className="mt-9 flex flex-wrap justify-center gap-x-5 gap-y-3 text-xs text-muted-foreground ">
              <li className="inline-flex items-center gap-2"><CreditCard aria-hidden className="size-4 text-primary" />{t("Pix e cartão")}</li>
              <li className="inline-flex items-center gap-2"><Truck aria-hidden className="size-4 text-primary" />{t("Frete real pelo Melhor Envio")}</li>
              <li className="inline-flex items-center gap-2"><ShieldCheck aria-hidden className="size-4 text-primary" />{t("Garantia de 30 dias")}</li>
            </ul>
          </div>

        </div>
        <a href="#produtos" className="mx-auto mt-10 hidden w-fit items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition hover:text-primary lg:flex">{t("Descubra")}<span aria-hidden>↓</span></a>
      </section>

      <div className="relative z-10 border-y border-border bg-card/60 py-4">
        <VelocityStrip items={[t("Pix e cartão"), t("Frete real pelo Melhor Envio"), t("Garantia de 30 dias"), t("Atendimento direto")]} />
        <VelocityStrip items={allProducts.map((product) => product.name)} speed={-45} outline />
      </div>

      <section id="produtos" className="relative mx-auto max-w-7xl px-5 py-24 sm:px-6 lg:py-32">
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Escolha o seu")}</p><h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl"><WordReveal text={t("Nossos produtos")} /></h2><p className="mt-4 max-w-xl text-muted-foreground">{t("Informações claras, fotos reais e o preço que você realmente paga.")}</p></div>
          <Link to="/produtos" search={{ lang: language }} className="apple-link inline-flex shrink-0 items-center gap-2 text-sm font-medium">{t("Ver catálogo completo")}<ArrowRight className="size-4" /></Link>
        </Reveal>
        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-[1.18fr_.82fr]">
          <Reveal><CableAd onBuy={() => addItem(cableProduct.id)} /></Reveal>
          <div className="grid gap-6">
            <Reveal delay={0.14}>
              <div className="premium-surface relative flex h-full flex-col justify-center overflow-hidden rounded-[2rem] border border-border p-7">
                <BadgePercent aria-hidden className="size-7 text-primary" />
                <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Primeira compra")}</p>
                <h3 className="mt-2 text-2xl font-semibold">{t("BEMVINDO10: 10% de desconto")}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("Um cupom por compra e um uso por pessoa. O desconto vale para os produtos, nunca para o frete.")}</p>
              </div>
            </Reveal>
          </div>
        </div>
        <Reveal className="mt-16"><ProductFinder /></Reveal>
      </section>

      <ProductGallery />

      <AvailableProducts />

      <section id="beneficios" className="relative border-y border-border bg-secondary/35">
        <div className="mx-auto max-w-7xl px-5 py-24 sm:px-6 lg:py-32">
          <Reveal className="max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Compre com clareza")}</p><h2 className="mt-3 text-4xl font-semibold sm:text-5xl"><WordReveal text={t("Confiança em cada etapa.")} /></h2><p className="mt-4 text-muted-foreground">{t("Somente benefícios e condições que fazem parte da experiência real da Unnixa.")}</p></Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((benefit, index) => <Reveal key={benefit.title} delay={index * 0.1} direction={index % 2 ? "left" : "right"} distance={90} className="h-full"><TiltCard><article className="group h-full rounded-[1.75rem] border border-border bg-card p-6 shadow-sm transition duration-500 hover:-translate-y-1 hover:border-primary/35 hover:shadow-xl"><IconPop delay={0.25 + index * 0.1} className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary"><benefit.icon className="size-5 transition duration-500 group-hover:rotate-12 group-hover:scale-125" strokeWidth={1.6} /></IconPop><h3 className="mt-7 text-lg font-semibold">{t(benefit.title)}</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(benefit.description)}</p></article></TiltCard></Reveal>)}
          </div>
        </div>
      </section>

      <section id="sobre" className="mx-auto grid max-w-7xl gap-12 px-5 py-24 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:py-32">
        <Reveal><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Sobre a Unnixa")}</p><h2 className="mt-4 text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl"><WordReveal text={t("Tecnologia acessível, sem perder o cuidado com a experiência.")} /></h2></Reveal>
        <Reveal delay={0.1}><div className="premium-surface rounded-[2rem] border border-border p-7 sm:p-10"><ScrollFillText className="text-lg leading-relaxed" text={t("A Unnixa reúne produtos de tecnologia para simplificar a rotina. A proposta é apresentar cada item com clareza, oferecer pagamento prático e calcular a entrega com informações reais.")} /><ul className="mt-8 space-y-4 text-sm">{["Fotos e especificações dos produtos", "Preços e condições apresentados antes do pagamento", "Atendimento direto com a loja"].map((item) => <li key={item} className="flex items-center gap-3"><span aria-hidden className="size-2 rounded-full bg-primary" />{t(item)}</li>)}</ul></div></Reveal>
      </section>

      <section id="contato" className="mx-auto max-w-7xl px-5 pb-24 sm:px-6 lg:pb-32">
        <ScrollGrow><div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-16 text-center text-ink-foreground sm:px-10 lg:py-24"><div aria-hidden className="spotlight-glow absolute -bottom-40 left-1/2 size-96 -translate-x-1/2 opacity-50" /><Sparks /><p className="relative text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Fale com a Unnixa")}</p><h2 className="relative mx-auto mt-4 max-w-3xl text-4xl font-semibold sm:text-5xl lg:text-6xl"><WordReveal text={t("A tecnologia certa começa com uma boa conversa.")} /></h2><p className="relative mx-auto mt-5 max-w-xl text-ink-muted">{t("Dúvidas sobre compatibilidade, pedidos ou entrega? Estamos a uma mensagem de distância.")}</p><div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Link to="/contato" search={{ lang: language }} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground transition hover:-translate-y-0.5">{t("Ir para o contato")}<ArrowRight className="size-4" /></Link><a href="mailto:muriloteixeiraferrari@gmail.com" className="inline-flex min-h-12 items-center justify-center rounded-full border border-ink-border px-7 py-3 text-sm font-medium transition hover:border-primary hover:text-primary">{t("Enviar e-mail")}</a></div></div></ScrollGrow>
      </section>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mail, MessageCircle, PackageSearch } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { Reveal } from "@/components/Reveal";

export const Route = createFileRoute("/contato")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Contato — Unnixa" },
    { name: "description", content: "Fale com a Unnixa por WhatsApp ou e-mail sobre produtos, pedidos, entregas e reservas." },
    { property: "og:title", content: "Contato — Unnixa" },
    { property: "og:description", content: "Atendimento direto da Unnixa para produtos e pedidos." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://unnixa.com.br/contato" },
    { name: "twitter:card", content: "summary" },
  ], links: [{ rel: "canonical", href: "https://unnixa.com.br/contato" }] }),
  component: ContactPage,
});

function ContactPage() {
  const { t, language } = useLanguage();
  return <main className="mx-auto max-w-7xl px-5 pb-24 pt-8 sm:px-6 lg:pt-14">
    <Reveal className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Atendimento Unnixa")}</p><h1 className="mt-3 text-5xl font-semibold sm:text-6xl lg:text-7xl">{t("Como podemos ajudar?")}</h1><p className="mt-5 text-lg leading-relaxed text-muted-foreground">{t("Escolha o canal mais prático para falar com a loja. Para agilizar, tenha o código do pedido ou o nome do produto em mãos.")}</p></Reveal>
    <div className="mt-12 grid gap-5 md:grid-cols-3">
      <Reveal><a href="https://wa.me/5516992852287" target="_blank" rel="noopener noreferrer" className="group flex h-full flex-col rounded-[2rem] bg-ink p-7 text-ink-foreground transition duration-500 hover:-translate-y-1"><MessageCircle aria-hidden className="size-7 text-primary" /><h2 className="mt-8 text-2xl font-semibold">WhatsApp</h2><p className="mt-3 text-sm leading-relaxed text-ink-muted">{t("Converse com a Unnixa sobre compatibilidade, pedidos, entrega ou reservas.")}</p><span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold text-primary">+55 16 99285-2287<ArrowRight className="size-4 transition group-hover:translate-x-1" /></span></a></Reveal>
      <Reveal delay={0.07}><a href="mailto:muriloteixeiraferrari@gmail.com" className="group flex h-full flex-col rounded-[2rem] border border-border bg-card p-7 shadow-sm transition duration-500 hover:-translate-y-1 hover:shadow-xl"><Mail aria-hidden className="size-7 text-primary" /><h2 className="mt-8 text-2xl font-semibold">E-mail</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("Envie sua dúvida ou os detalhes do pedido para o atendimento da loja.")}</p><span className="mt-auto break-all pt-8 text-sm font-semibold text-primary">muriloteixeiraferrari@gmail.com</span></a></Reveal>
      <Reveal delay={0.14}><Link to="/conta" search={{ lang: language }} className="group flex h-full flex-col rounded-[2rem] border border-border bg-card p-7 shadow-sm transition duration-500 hover:-translate-y-1 hover:shadow-xl"><PackageSearch aria-hidden className="size-7 text-primary" /><h2 className="mt-8 text-2xl font-semibold">{t("Meus pedidos")}</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("Entre na sua conta para consultar pedidos, rastreio e solicitações de cancelamento.")}</p><span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm font-semibold text-primary">{t("Abrir minha conta")}<ArrowRight className="size-4 transition group-hover:translate-x-1" /></span></Link></Reveal>
    </div>
    <Reveal className="mt-10"><div className="premium-surface flex flex-col gap-5 rounded-[2rem] border border-border p-7 sm:p-10 md:flex-row md:items-center md:justify-between"><div><h2 className="text-2xl font-semibold">{t("Precisa saber como funcionam as compras?")}</h2><p className="mt-2 text-sm text-muted-foreground">{t("Consulte pagamento, garantia, entrega, cancelamentos e condições das reservas.")}</p></div><Link to="/politicas" search={{ lang: language }} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">{t("Ver políticas da loja")}<ArrowRight className="size-4" /></Link></div></Reveal>
  </main>;
}

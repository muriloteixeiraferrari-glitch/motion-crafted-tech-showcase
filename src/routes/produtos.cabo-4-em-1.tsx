import { useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CreditCard, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useShop } from "@/components/ShopProvider";
import { CableDetailGallery } from "@/components/CableDetailGallery";
import { CableTour } from "@/components/CableTour";
import { StickyBuyBar } from "@/components/StickyBuyBar";
import { Reveal } from "@/components/Reveal";
import { cableProduct } from "@/lib/cable";
import { availableProducts } from "@/lib/products";
import { formatBRL } from "@/lib/catalog";

export const Route = createFileRoute("/produtos/cabo-4-em-1")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Altomex 4 em 1 — Cabo 65W | Unnixa" },
    { name: "description", content: "Cabo 4 em 1 de 1,8 m com Lightning e USB-A, potência de até 65W e R$ 39,90 na promoção. Pix ou cartão." },
    { property: "og:title", content: "Cabo Altomex 4 em 1 · 1,8 m · Até 65W | Unnixa" },
    { property: "og:description", content: "Cabo trançado de 1,8 m com Lightning, USB-A e carregamento de até 65W. Veja os detalhes." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://unnixa.com.br/produtos/cabo-4-em-1" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://unnixa.com.br/produtos/cabo-4-em-1" }] }),
  component: CableDetails,
});

function CableDetails() {
  const { t, language } = useLanguage();
  const { addItem, isSoldOut } = useShop();
  const soldOut = isSoldOut(cableProduct.id);
  const buyButton = useRef<HTMLButtonElement>(null);
  const related = availableProducts.slice(0, 2);
  return (
    <main className="bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-5 pb-24 pt-6 sm:px-6 lg:pt-10">
        <Link to="/produtos" search={{ lang: language }} className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-primary"><ArrowLeft className="size-4" />{t("Voltar ao catálogo")}</Link>
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-16">
          <CableDetailGallery />
          <div className="lg:sticky lg:top-28">
            <div className="flex flex-wrap items-center gap-3"><span className="rounded-full bg-primary px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">{t("Promoção")}</span><span className="text-xs text-muted-foreground">{t(soldOut ? "Esgotado" : "Disponível para pedido")}</span></div>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">{cableProduct.name}</h1>
            <p className="mt-3 text-lg text-primary">{t("Um cabo. Todos os aparelhos.")}</p>
            <p className="mt-6 leading-relaxed text-muted-foreground">{t("Um cabo para acompanhar diferentes conexões no dia a dia. O modelo 4 em 1 tem Lightning em uma ponta e USB-A na outra, com cabo trançado preto, 1,8 m de comprimento e potência indicada de até 65W.")}</p>
            <div className="mt-8 border-y border-border py-6"><p className="flex flex-wrap items-baseline gap-3"><span className="text-sm text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="text-4xl font-semibold">{cableProduct.price}</span><span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">-20%</span></p><p className="mt-2 text-xs text-muted-foreground">{t("Frete e cupom calculados antes do pagamento.")}</p></div>
            <button ref={buyButton} type="button" disabled={soldOut} onClick={() => addItem(cableProduct.id)} className="shine mt-6 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:hover:translate-y-0"><ShoppingBag className="size-4" />{t(soldOut ? "Esgotado" : "Adicionar à sacola")}</button>
            <ul className="mt-7 space-y-4 text-sm">
              <li className="flex gap-3"><CreditCard aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" /><span><strong className="font-medium">{t("Pix, crédito ou débito")}</strong><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{t("Pagamento pelo Mercado Pago. Crédito em até 12x.")}</span></span></li>
              <li className="flex gap-3"><Truck aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" /><span><strong className="font-medium">{t("Entrega pelo Melhor Envio")}</strong><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{t("Informe seu CEP na sacola para ver o preço e o prazo estimado.")}</span></span></li>
              <li className="flex gap-3"><ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" /><span><strong className="font-medium">{t("Garantia de 30 dias")}</strong><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{t("Atendimento direto com a Unnixa em caso de problema.")}</span></span></li>
            </ul>
          </div>
        </div>

        <Reveal className="mt-16"><section className="premium-surface rounded-[2rem] border border-border p-5 sm:p-8 lg:p-12"><div className="mx-auto max-w-3xl text-center"><span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Explore o comprimento")}</span><h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{t("Percorra os 180 cm do cabo")}</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t("Arraste para os lados para ir de uma ponta à outra. A régua acompanha o percurso; no final, a câmera se afasta para mostrar o cabo inteiro.")}</p><div className="mt-8 text-left"><CableTour /></div></div></section></Reveal>

        <Reveal className="mt-8"><section className="rounded-[2rem] border border-border bg-card p-6 sm:p-10"><h2 className="text-3xl font-semibold">{t("Detalhes do cabo")}</h2><dl className="mt-9 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{[[t("Conexões"), t("4 em 1, com Lightning, USB-A e USB-C")], [t("Potência indicada"), t("Até 65W")], [t("Comprimento"), "1,8 m"], [t("Acabamento"), t("Trançado preto")], [t("Organização"), t("Tira de velcro")], [t("Modelo"), "AL-599-4IN1"]].map(([title, value]) => <div key={title} className="border-t border-border pt-4"><dt className="text-xs uppercase tracking-wider text-muted-foreground">{title}</dt><dd className="mt-2 text-lg">{value}</dd></div>)}</dl><h3 className="mt-10 text-lg font-semibold">{t("Antes de comprar")}</h3><p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t("A potência de carregamento depende do carregador, da conexão usada e do aparelho. Confira a entrada do seu dispositivo antes de comprar. Os dados acima vêm da embalagem e da foto do produto; a velocidade de transferência não foi informada.")}</p><Link to="/contato" search={{ lang: language }} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">{t("Tirar uma dúvida sobre compatibilidade")}<ArrowRight className="size-4" /></Link></section></Reveal>

        <section className="mt-20"><Reveal className="flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Unnixa Store")}</p><h2 className="mt-2 text-3xl font-semibold sm:text-4xl">{t("Você também pode gostar")}</h2></div><Link to="/produtos" search={{ lang: language }} className="apple-link hidden text-sm sm:inline-flex">{t("Ver todos")}</Link></Reveal><div className="mt-8 grid gap-5 sm:grid-cols-2">{related.map((product) => <Link key={product.id} to="/produtos" search={{ lang: language, q: product.name }} className="group grid grid-cols-[120px_minmax(0,1fr)] items-center gap-5 rounded-[1.75rem] border border-border bg-card p-4 transition hover:-translate-y-1 hover:shadow-xl sm:p-5"><div className="aspect-square rounded-2xl bg-secondary/60 p-3"><img src={product.images[0]} alt={product.name} loading="lazy" width={300} height={300} className="size-full object-contain transition group-hover:scale-105" /></div><div className="min-w-0"><span className="text-[10px] font-semibold uppercase tracking-wider text-primary">{t(isSoldOut(product.id) ? "Esgotado" : "Disponível para pedido")}</span><h3 className="mt-2 text-lg font-semibold">{product.name}</h3>{product.oldPriceCents !== undefined && <p className="mt-2 text-sm text-muted-foreground line-through">{formatBRL(product.oldPriceCents)}</p>}<p className="text-xl font-semibold">{formatBRL(product.priceCents)}</p></div></Link>)}</div></section>
      </div>
      {!soldOut && <StickyBuyBar watch={buyButton} onBuy={() => addItem(cableProduct.id)} />}
    </main>
  );
}

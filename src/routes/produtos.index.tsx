import { ColorPicker, defaultColor } from "@/components/ColorPicker";
import type { ProductColor } from "@/lib/products";
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search, ShoppingBag } from "lucide-react";
import { z } from "zod";
import { useLanguage } from "@/components/LanguageProvider";
import { StoreWhatsAppLink } from "@/components/StoreWhatsAppLink";
import { Reveal } from "@/components/Reveal";
import { TiltCard } from "@/components/MotionEffects";
import { LetterDrop } from "@/components/ShowMotion";
import { useShop } from "@/components/ShopProvider";
import { cableProduct } from "@/lib/cable";
import { allProducts, colorPhoto, formatBRL } from "@/lib/catalog";

export const Route = createFileRoute("/produtos/")({
  staticData: { sitemap: true },
  validateSearch: z.object({ q: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Catálogo — Unnixa" },
    { name: "description", content: "Explore os produtos disponíveis da Unnixa, com preços e condições claros." },
    { property: "og:title", content: "Catálogo — Unnixa" },
    { property: "og:description", content: "Produtos Unnixa disponíveis para compra com Pix ou cartão." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://unnixa.com.br/produtos" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://unnixa.com.br/produtos" }] }),
  component: CatalogPage,
});

type CatalogItem = { colors: ProductColor[] | undefined; id: string; name: string; tag: string; desc: string; image: string; priceCents: number; oldPriceCents: number | undefined; soldOut: boolean };
const catalogItems: CatalogItem[] = allProducts.flatMap((product) => {
  const image = product.img;
  return image ? [{ colors: product.colors, id: product.id, name: product.name, tag: product.tag, desc: product.desc, image, priceCents: product.priceCents, oldPriceCents: product.oldPriceCents, soldOut: product.soldOut === true }] : [];
});
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function CatalogPage() {
  const { t, language } = useLanguage();
  const { addItem, isSoldOut } = useShop();
  const [colorChoice, setColorChoice] = useState<Record<string, string>>({});
  const navigate = useNavigate();
  const search = Route.useSearch();
  const q = search.q?.trim() ?? "";
  const [query, setQuery] = useState(q);
  useEffect(() => setQuery(q), [q]);
  const filtered = catalogItems.map(item => ({ ...item, soldOut: isSoldOut(item.id) })).filter((item) => !q || normalize(`${item.name} ${item.tag} ${item.desc}`).includes(normalize(q)));

  function submit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/produtos", search: { q: query.trim(), lang: language } });
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 pb-24 pt-8 sm:px-6 lg:pt-14">
      <Reveal className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Unnixa Store")}</p><h1 className="mt-3 text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl"><LetterDrop text={t("Catálogo")} /></h1><p className="mt-5 max-w-xl text-lg text-muted-foreground">{t("Produtos disponíveis, com informações diretas para você escolher bem.")}</p></div>
        <form onSubmit={submit} role="search" className="relative w-full lg:w-80"><label htmlFor="catalog-search" className="sr-only">{t("Buscar no catálogo")}</label><Search aria-hidden className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" /><input id="catalog-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("Buscar por nome ou recurso")} className="h-13 w-full rounded-full border border-border bg-card py-3 pl-12 pr-4 text-sm outline-hidden transition focus:border-primary" /></form>
      </Reveal>
      <div className="mt-10 flex items-center justify-between gap-4 border-b border-border pb-5 text-sm text-muted-foreground"><span>{filtered.length} {t(filtered.length === 1 ? "produto" : "produtos")}</span>{q && <Link to="/produtos" search={{ lang: language }} className="text-primary underline underline-offset-4">{t("Limpar busca")}</Link>}</div>
      {filtered.length ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((item, index) => <Reveal key={item.id} delay={(index % 3) * 0.1} direction="zoom" className="h-full"><TiltCard max={5}><article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-sm transition duration-500 hover:-translate-y-1 hover:shadow-xl">
        <div className="relative aspect-[4/3] overflow-hidden bg-secondary/55 p-6"><span className="absolute left-4 top-4 z-10 rounded-full bg-primary px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-primary-foreground">{t(item.soldOut ? "Esgotado" : "Disponível para pedido")}</span><img src={colorPhoto(item.colors, colorChoice[item.id] ?? defaultColor(item.colors), defaultColor(item.colors)) ?? item.image} alt={colorChoice[item.id] ? `${item.name} (${t(colorChoice[item.id] ?? "")})` : item.name} width={700} height={700} loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "auto"} decoding="async" className="h-full w-full object-contain transition duration-700 group-hover:scale-105" /></div>
        <div className="flex flex-1 flex-col p-6"><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">{t(item.tag)}</p><h2 className="mt-2 text-2xl font-semibold">{item.name}</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(item.desc)}</p><div className="mt-auto pt-6"><p>{item.oldPriceCents !== undefined && <span className="mr-2 text-sm text-muted-foreground line-through">{formatBRL(item.oldPriceCents)}</span>}<span className="text-2xl font-semibold">{formatBRL(item.priceCents)}</span></p>{item.colors && <div className="mt-4"><ColorPicker colors={item.colors} value={colorChoice[item.id] ?? defaultColor(item.colors)} onChange={(color) => setColorChoice((choice) => ({ ...choice, [item.id]: color }))} /></div>}<div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={item.soldOut} onClick={() => addItem(item.id, colorChoice[item.id] ?? defaultColor(item.colors))} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:hover:translate-y-0"><ShoppingBag className="size-4" />{t(item.soldOut ? "Esgotado" : "Adicionar")}</button>{item.id === cableProduct.id && <Link to="/produtos/cabo-4-em-1" search={{ lang: language }} aria-label={`${t("Ver produto")}: ${item.name}`} className="grid size-11 place-items-center rounded-full border border-border transition hover:border-primary hover:text-primary"><ArrowRight className="size-4" /></Link>}</div>{item.soldOut && <StoreWhatsAppLink restock product={item.name} className="mt-2" />}</div></div>
      </article></TiltCard></Reveal>)}</div> : <div className="premium-surface mt-8 rounded-[2rem] border border-border px-6 py-20 text-center"><Search aria-hidden className="mx-auto size-8 text-primary" /><h2 className="mt-5 text-2xl font-semibold">{t("Nenhum produto encontrado")}</h2><p className="mt-3 text-muted-foreground">{t("Tente buscar por cabo, fone, carregador ou caixinha de som.")}</p><Link to="/produtos" search={{ lang: language }} className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">{t("Ver todos os produtos")}</Link></div>}
    </main>
  );
}

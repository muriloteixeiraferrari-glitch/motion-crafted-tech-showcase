import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PixCheckout } from "@/components/PixCheckout";
import { cableProduct } from "@/lib/cable";

export const Route = createFileRoute("/produtos/cabo-4-em-1")({
  head: () => ({ meta: [
    { title: "Altomex 4 em 1 — Cabo 65W | Nexora" },
    { name: "description", content: "Cabo 4 em 1 de 1,8 m com Lightning e USB-A, potência de até 65W e R$ 24,90 na promoção. Pagamento por Pix." },
    { property: "og:title", content: "Altomex 4 em 1 | Nexora" },
    { property: "og:description", content: "Cabo trançado de 1,8 m com Lightning, USB-A e carregamento de até 65W. Veja os detalhes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CableDetails,
});

function CableDetails() {
  const [checkout, setCheckout] = useState(false);
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-8">
        <Link to="/" className="text-xl font-semibold">Nexora</Link>
        <Link to="/" hash="produtos" className="text-sm text-muted-foreground transition hover:text-foreground">← Voltar aos produtos</Link>
      </header>
      <div className="mx-auto max-w-6xl px-6 pb-20 pt-8">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-border bg-card/50 p-8">
            <div className="absolute h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
            <img src={cableProduct.img} alt="Foto do cabo 4 em 1 trançado preto com tira de velcro" width={1448} height={1086} fetchPriority="high" className="relative h-full w-full object-contain" />
          </div>
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-primary">Conecte. Carregue. Continue.</span>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">{cableProduct.name}</h1>
            <p className="mt-6 leading-relaxed text-muted-foreground">Um cabo para acompanhar diferentes conexões no dia a dia. O modelo 4 em 1 tem Lightning em uma ponta e USB-A na outra, com cabo trançado preto, 1,8 m de comprimento e potência indicada de até 65W.</p>
            <p className="mt-8 flex items-center gap-4"><span className="text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="text-4xl font-semibold">{cableProduct.price}</span></p>
            <button type="button" onClick={() => setCheckout(true)} className="mt-6 rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition hover:scale-[1.03]">Comprar com Pix</button>
            <p className="mt-3 text-xs text-muted-foreground">QR Code e Pix copia e cola.</p>
          </div>
        </div>
        <section className="mt-16 rounded-3xl border border-border p-6 md:p-10">
          <h2 className="text-2xl font-semibold">Detalhes do cabo</h2>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {[["Conexões", "4 em 1, com Lightning, USB-A e USB-C"], ["Potência indicada", "Até 65W"], ["Comprimento", "1,8 m"], ["Acabamento", "Trançado preto"], ["Organização", "Tira de velcro"], ["Modelo", "AL-599-4IN1"]].map(([title, value]) => <div key={title}><dt className="text-xs uppercase tracking-wider text-muted-foreground">{title}</dt><dd className="mt-2 text-lg">{value}</dd></div>)}
          </dl>
          <h3 className="mt-10 text-lg font-semibold">Antes de comprar</h3>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">A potência de carregamento depende do carregador, da conexão usada e do aparelho. Confira a entrada do seu dispositivo antes de comprar. Os dados acima vêm da embalagem e da foto do produto; a velocidade de transferência não foi informada.</p>
          <a href="mailto:muriloteixeiraferrari@gmail.com" className="mt-5 inline-block text-sm text-primary underline underline-offset-4">Tirar uma dúvida sobre compatibilidade</a>
        </section>
      </div>
      <PixCheckout product={checkout ? cableProduct : null} onOpenChange={setCheckout} />
    </main>
  );
}
import { useLanguage } from "@/components/LanguageProvider";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useShop } from "@/components/ShopProvider";
import { cableProduct } from "@/lib/cable";
import { CableDetailGallery } from "@/components/CableDetailGallery";
import { CableTour } from "@/components/CableTour";

export const Route = createFileRoute("/produtos/cabo-4-em-1")({
  head: () => ({ meta: [
    { title: "Altomex 4 em 1 — Cabo 65W | Unnixa" },
    { name: "description", content: "Cabo 4 em 1 de 1,8 m com Lightning e USB-A, potência de até 65W e R$ 24,90 na promoção. Pagamento por Pix." },
    { property: "og:title", content: "Altomex 4 em 1 | Unnixa" },
    { property: "og:description", content: "Cabo trançado de 1,8 m com Lightning, USB-A e carregamento de até 65W. Veja os detalhes." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CableDetails,
});

function CableDetails() {
  const { t } = useLanguage();
  const { addItem } = useShop();
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-8">
        <Link to="/" className="text-xl font-semibold">Unnixa</Link>
        <div className="flex items-center gap-3"><LanguageSwitcher /><Link to="/" hash="produtos" className="text-sm text-muted-foreground transition hover:text-foreground">{t("← Voltar aos produtos")}</Link></div>
      </header>
      <div className="mx-auto max-w-6xl px-6 pb-20 pt-8">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <CableDetailGallery />
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-primary">{t("Conecte. Carregue. Continue.")}</span>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight md:text-6xl">{cableProduct.name}</h1>
            <p className="mt-6 leading-relaxed text-muted-foreground">{t("Um cabo para acompanhar diferentes conexões no dia a dia. O modelo 4 em 1 tem Lightning em uma ponta e USB-A na outra, com cabo trançado preto, 1,8 m de comprimento e potência indicada de até 65W.")}</p>
            <p className="mt-8 flex items-center gap-4"><span className="text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="text-4xl font-semibold">{cableProduct.price}</span></p>
            <button type="button" onClick={() => addItem(cableProduct.id)} className="mt-6 rounded-full bg-primary px-8 py-3 font-medium text-primary-foreground transition hover:scale-[1.03]">{t("Adicionar à sacola")}</button>
            <p className="mt-3 text-xs text-muted-foreground">{t("Informe seu endereço, escolha o frete e pague com Pix.")}</p>
          </div>
        </div>
        <section className="premium-surface mt-12 rounded-3xl border border-border p-5 md:p-10">
          <div className="mx-auto max-w-2xl">
            <span className="text-xs uppercase tracking-wider text-primary">{t("Explore o comprimento")}</span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">{t("Percorra os 180 cm do cabo")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("Arraste para os lados para ir de uma ponta à outra. A régua acompanha o percurso; no final, a câmera se afasta para mostrar o cabo inteiro.")}</p>
            <CableTour />
          </div>
        </section>
        <section className="mt-16 rounded-3xl border border-border p-6 md:p-10">
          <h2 className="text-2xl font-semibold">{t("Detalhes do cabo")}</h2>
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {[[t("Conexões"), t("4 em 1, com Lightning, USB-A e USB-C")], [t("Potência indicada"), t("Até 65W")], [t("Comprimento"), "1,8 m"], [t("Acabamento"), t("Trançado preto")], [t("Organização"), t("Tira de velcro")], [t("Modelo"), "AL-599-4IN1"]].map(([title, value]) => <div key={title}><dt className="text-xs uppercase tracking-wider text-muted-foreground">{title}</dt><dd className="mt-2 text-lg">{value}</dd></div>)}
          </dl>
          <h3 className="mt-10 text-lg font-semibold">{t("Antes de comprar")}</h3>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t("A potência de carregamento depende do carregador, da conexão usada e do aparelho. Confira a entrada do seu dispositivo antes de comprar. Os dados acima vêm da embalagem e da foto do produto; a velocidade de transferência não foi informada.")}</p>
          <a href="mailto:muriloteixeiraferrari@gmail.com" className="mt-5 inline-block text-sm text-primary underline underline-offset-4">{t("Tirar uma dúvida sobre compatibilidade")}</a>
        </section>
      </div>

    </main>
  );
}
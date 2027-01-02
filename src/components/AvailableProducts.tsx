import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import { useRef, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { useShop } from "@/components/ShopProvider";
import SpatialProductShowcase from "@/components/ui/spatial-product-showcase";
import { availableProducts, earbudImages, type AvailableProduct } from "@/lib/products";
import { formatBRL } from "@/lib/catalog";
import { StoreWhatsAppLink } from "@/components/StoreWhatsAppLink";
import { TiltCard, WordReveal } from "@/components/MotionEffects";
import { SpeakerArrivalCountdown } from "@/components/SpeakerArrivalCountdown";

export function AvailableProducts() {
  const { t } = useLanguage();
  const { addItem, isSoldOut } = useShop();
  const products = availableProducts.map(product => ({ ...product, soldOut: isSoldOut(product.id) }));
  const reduced = useReducedMotion();
  const earbuds = products.find((product) => product.id === "fone-inova-tws");
  const otherProducts = products.filter((product) => product.id !== "fone-inova-tws");
  return <section id="disponiveis" className="relative z-10 mx-auto max-w-6xl px-6 py-24">
    <motion.div initial={false} whileInView={reduced ? { opacity: 1, y: 0 } : { opacity: [0.001, 1], y: [40, 0] }} viewport={{ once: true }} transition={{ duration: reduced ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }} className="mb-14 text-center">
      <span className="soon-badge inline-flex rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-primary">{t("Disponível para pedido")}</span>
      <h2 className="mt-5 text-4xl font-semibold tracking-tight md:text-6xl"><WordReveal text={t("Disponíveis agora.")} /></h2>
      <p className="mx-auto mt-4 max-w-lg text-lg text-muted-foreground">{t("Adicione à sacola e escolha entrega ou retirada antes do pagamento.")}</p>
    </motion.div>
    {earbuds && <SpatialProductShowcase product={earbuds} onAdd={(color) => addItem(earbuds.id, color)} />}
    <div className="grid gap-6 md:grid-cols-2">
      {otherProducts.map((product, index) => <TiltCard key={product.id} radius="1.5rem" max={4}><AvailableAd product={product} index={index} onAdd={() => addItem(product.id)} /></TiltCard>)}
    </div>
  </section>;
}

function AvailableAd({ product, index, onAdd }: { product: AvailableProduct; index: number; onAdd: () => void }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [photo, setPhoto] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.75, 1]);
  const off = product.oldPriceCents === undefined ? 0 : Math.round((1 - product.priceCents / product.oldPriceCents) * 100);
  const hasDiscount = off > 0;
  return <motion.article ref={ref} data-testid="available-ad" initial={false} whileInView={reduced ? { opacity: 1, y: 0 } : { opacity: [0.001, 1], y: [60, 0] }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : (index % 2) * 0.12, ease: [0.22, 1, 0.36, 1] }} className="premium-surface relative flex h-full flex-col overflow-hidden rounded-3xl border border-border p-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs uppercase tracking-[0.2em] text-primary">{t(product.tag)}</span>
      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${product.soldOut ? "bg-secondary text-muted-foreground" : "bg-primary text-primary-foreground"}`}>{t(product.soldOut ? "Esgotado" : "Disponível para pedido")}{hasDiscount && !product.soldOut ? ` · -${off}%` : ""}</span>
    </div>
    <div className="relative my-6 flex h-64 items-center justify-center">
      <div aria-hidden className="spotlight-glow absolute inset-[15%] rounded-full opacity-70" />
      {product.effect === "buds" && earbudImages.map((image, index) => <img key={image} src={image} alt="" aria-hidden loading="lazy" width={160} height={160} className="earbud-orbit absolute left-1/2 top-1/2" style={{ animationDelay: `${-index * 4}s`, ["--r" as string]: "105px" }} />)}
      <motion.img key={photo} src={product.images[photo]} alt={product.name} loading="lazy" width={1000} height={1000} style={{ scale }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.5 }}
        className={`relative h-full w-full object-contain drop-shadow-[0_25px_35px_var(--surface-shadow)] motion-reduce:transform-none! ${product.effect === "float" ? "float-y" : product.effect === "buds" ? "float-y-slow" : ""}`} />
      {product.images.length > 1 && <button type="button" aria-label={t("Próxima foto")} onClick={() => setPhoto((photo + 1) % product.images.length)} className="product-glass-control absolute right-0 flex size-10 items-center justify-center rounded-full">→</button>}
    </div>
    {product.illustrative && <p className="mb-3 text-xs text-muted-foreground">{t("Imagem ilustrativa · aparência pode variar")}</p>}
    <h3 className="text-2xl font-semibold tracking-tight">{product.name}</h3>
    <p className="mt-2 text-sm text-muted-foreground">{t(product.desc)}</p>
    <div className="mt-auto pt-6">
      {hasDiscount && <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t(product.promo)}</p>}
      <p className="mb-4 mt-1">{hasDiscount && <span className="mr-3 text-sm text-muted-foreground line-through">{formatBRL(product.oldPriceCents ?? product.priceCents)}</span>}<span className="text-3xl font-semibold">{formatBRL(product.priceCents)}</span></p>
      <button type="button" disabled={product.soldOut} onClick={onAdd} className="shine inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground transition hover:scale-[1.03] disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:hover:scale-100"><ShoppingBag aria-hidden className="size-4" />{t(product.soldOut ? "Esgotado" : "Adicionar à sacola")}</button>
      {product.soldOut && <StoreWhatsAppLink restock product={product.name} className="mt-3 flex" />}
      {product.id === "caixa-som-inova" && product.soldOut && <SpeakerArrivalCountdown />}
    </div>
  </motion.article>;
}

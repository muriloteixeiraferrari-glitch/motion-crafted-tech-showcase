import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import {
  BatteryCharging,
  Bluetooth,
  ChevronRight,
  Music,
  Sliders,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { StoreWhatsAppLink } from "@/components/StoreWhatsAppLink";
import { ColorPicker, defaultColor } from "@/components/ColorPicker";
import { colorPhoto, formatBRL } from "@/lib/catalog";
import type { AvailableProduct } from "@/lib/products";
import earbudLeft from "@/assets/earbud-left-showcase.webp.asset.json";
import earbudRight from "@/assets/earbud-right-showcase.webp.asset.json";

export type ProductId = "left" | "right";

export interface ProductFeature {
  label: string;
  icon: LucideIcon;
}

export interface ProductData {
  id: ProductId;
  label: string;
  headline: string;
  image: string;
  features: ProductFeature[];
}

const PRODUCT_DATA: Record<ProductId, ProductData> = {
  left: {
    id: "left",
    label: "Fone esquerdo",
    headline: "Controle por toque.",
    image: earbudLeft.url,
    features: [
      { label: "Sem fio 6.0", icon: Bluetooth },
      { label: "Controle por toque", icon: Sliders },
    ],
  },
  right: {
    id: "right",
    label: "Fone direito",
    headline: "Redução de ruído.",
    image: earbudRight.url,
    features: [
      { label: "Redução de ruído", icon: Music },
      { label: "Estojo de carga", icon: BatteryCharging },
    ],
  },
};

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.09, delayChildren: 0.08 },
  },
  exit: { opacity: 0, transition: { duration: 0.18 } },
};

function itemVariants(reduced: boolean): Variants {
  return {
    hidden: { opacity: 0, y: 20, filter: "blur(10px)" },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: reduced ? { duration: 0 } : { type: "spring", stiffness: 100, damping: 20 },
    },
    exit: { opacity: 0, y: -10, filter: "blur(5px)" },
  };
}

function imageVariants(isLeft: boolean, reduced: boolean): Variants {
  return {
    initial: {
      opacity: 0,
      scale: 1.35,
      filter: "blur(15px)",
      rotate: isLeft ? -24 : 24,
      x: isLeft ? -70 : 70,
    },
    animate: {
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      rotate: 0,
      x: 0,
      transition: reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 22 },
    },
    exit: { opacity: 0, scale: 0.72, filter: "blur(16px)", transition: { duration: reduced ? 0 : 0.22 } },
  };
}

function BackgroundGradient({ isLeft }: { isLeft: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.div
          key={isLeft ? "left" : "right"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.1 }}
          className="absolute inset-0"
          style={{
            background: isLeft
              ? "radial-gradient(circle at 8% 45%, color-mix(in oklab, var(--primary) 22%, transparent), transparent 52%)"
              : "radial-gradient(circle at 92% 45%, color-mix(in oklab, var(--glow-pink) 18%, transparent), transparent 52%)",
          }}
        />
      </AnimatePresence>
    </div>
  );
}

function ProductVisual({ data, isLeft, reduced, color, photo }: { data: ProductData; isLeft: boolean; reduced: boolean; color: string | undefined; photo: string | undefined }) {
  const { t } = useLanguage();
  return (
    <motion.div layout="position" className="relative mx-auto shrink-0 pb-10">
      <motion.div
        aria-hidden
        animate={{ rotate: 360 }}
        transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        className="absolute -inset-7 rounded-full border border-dashed border-primary/30 motion-reduce:transform-none!"
      />
      <motion.div
        aria-hidden
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="spotlight-glow absolute inset-5 rounded-full opacity-50 motion-reduce:transform-none!"
      />

      <div className="relative flex size-72 items-center justify-center overflow-hidden rounded-full border border-border bg-background/40 shadow-2xl backdrop-blur-sm sm:size-80 lg:size-[26rem]">
        <motion.div
          animate={{ y: [-9, 9, -9] }}
          transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
          className="relative z-10 flex size-full items-center justify-center motion-reduce:transform-none!"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={photo ?? data.id}
              data-testid="earbud-image"
              src={photo ?? data.image}
              alt={photo && color ? `${t("Estojo de carga")} — Fone Inova TWS (${t(color)})` : `${t(data.label)} — Fone Inova TWS`}
              variants={imageVariants(isLeft, reduced)}
              initial="initial"
              animate="animate"
              exit="exit"
              loading="lazy"
              decoding="async"
              width={512}
              height={512}
              className={`size-full object-contain ${photo ? "p-12 lg:p-16" : "p-5"} drop-shadow-[0_20px_50px_var(--surface-shadow)] motion-reduce:transform-none!`}
              draggable={false}
            />
          </AnimatePresence>
        </motion.div>
      </div>

      <motion.div layout="position" className="absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap">
        <div className="flex items-center gap-2 rounded-full border border-border bg-background/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground backdrop-blur-xl">
          <span aria-hidden className="size-1.5 rounded-full bg-primary" />
          {t("Disponível para pedido")}
        </div>
      </motion.div>
    </motion.div>
  );
}

function ProductDetails({
  data,
  product,
  isLeft,
  reduced,
  onAdd,
  color,
  onColor,
}: {
  data: ProductData;
  product: AvailableProduct;
  isLeft: boolean;
  reduced: boolean;
  onAdd: () => void;
  color: string | undefined;
  onColor: (color: string) => void;
}) {
  const { t } = useLanguage();
  const item = itemVariants(reduced);
  const hasDiscount = product.oldPriceCents !== undefined && product.oldPriceCents > product.priceCents;
  const alignment = isLeft ? "lg:items-start lg:text-left" : "lg:items-end lg:text-right";

  return (
    <motion.div
      data-testid="earbud-details"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={`flex flex-col items-start text-left ${alignment}`}
    >
      <motion.h3 variants={item} className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
        {product.name}
      </motion.h3>
      <motion.p variants={item} className="mt-3 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
        {t(data.headline)}
      </motion.p>
      <motion.p variants={item} className="mt-4 max-w-md leading-relaxed text-muted-foreground">
        {t(product.desc)}
      </motion.p>

      <motion.div variants={item} className="mt-8 grid w-full gap-3 sm:grid-cols-2">
        {data.features.map((feature) => (
          <div key={feature.label} className="flex items-center gap-3 rounded-2xl border border-border bg-background/45 p-4 text-left backdrop-blur-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <feature.icon aria-hidden size={19} strokeWidth={1.6} />
            </span>
            <span className="text-sm font-medium text-foreground">{t(feature.label)}</span>
          </div>
        ))}
      </motion.div>

      <motion.div variants={item} className="mt-7">
        {hasDiscount && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{t(product.promo)}</p>}
        <p className="mt-2 flex flex-wrap items-baseline gap-3">
          {hasDiscount && <span className="text-sm text-muted-foreground line-through">{formatBRL(product.oldPriceCents ?? product.priceCents)}</span>}
          <span className="text-4xl font-semibold tracking-tight text-foreground">{formatBRL(product.priceCents)}</span>
        </p>
      </motion.div>

      {product.colors && (
        <motion.div variants={item} className="mt-6">
          <ColorPicker colors={product.colors} value={color} onChange={onColor} />
        </motion.div>
      )}

      <motion.div variants={item} className="mt-6">
        <button
          type="button"
          disabled={product.soldOut}
          onClick={onAdd}
          className="shine inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground transition hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:hover:scale-100"
        >
          {t(product.soldOut ? "Esgotado" : "Adicionar à sacola")}
          <ChevronRight aria-hidden size={17} />
        </button>
        {product.soldOut && <StoreWhatsAppLink restock product={product.name} className="mt-3 flex" />}
        <p className="mt-3 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {t("Frete e cupom calculados antes do pagamento.")}
        </p>
      </motion.div>
    </motion.div>
  );
}

function Switcher({ activeId, onToggle }: { activeId: ProductId; onToggle: (id: ProductId) => void }) {
  const { t } = useLanguage();
  const options: Array<{ id: ProductId; label: string }> = [
    { id: "left", label: "Esquerdo" },
    { id: "right", label: "Direito" },
  ];

  return (
    <div className="relative z-10 mt-14 flex justify-center">
      <div role="group" aria-label={t("Escolha o fone")} className="flex items-center gap-1 rounded-full border border-border bg-background/75 p-1.5 shadow-2xl backdrop-blur-2xl">
        {options.map((option) => (
          <motion.button
            key={option.id}
            type="button"
            data-testid={`earbud-${option.id}`}
            aria-pressed={activeId === option.id}
            onClick={() => onToggle(option.id)}
            whileTap={{ scale: 0.96 }}
            className="relative flex h-11 w-28 items-center justify-center rounded-full text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:hover:scale-100"
          >
            {activeId === option.id && (
              <motion.span
                layoutId="earbud-island-surface"
                className="absolute inset-0 rounded-full border border-border bg-card shadow-inner"
                transition={{ type: "spring", stiffness: 220, damping: 22 }}
              />
            )}
            <span className={`relative z-10 transition-colors ${activeId === option.id ? "text-foreground" : "text-muted-foreground"}`}>
              {t(option.label)}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export default function SpatialProductShowcase({ product, onAdd }: { product: AvailableProduct; onAdd: (color?: string) => void }) {
  const [activeSide, setActiveSide] = useState<ProductId>("left");
  const [color, setColor] = useState(() => defaultColor(product.colors));
  const reduced = useReducedMotion() ?? false;
  const currentData = PRODUCT_DATA[activeSide];
  const isLeft = activeSide === "left";

  return (
    <article
      aria-label={product.name}
      data-testid="spatial-product-showcase"
      className="premium-surface relative isolate mb-8 overflow-hidden rounded-[2rem] border border-border px-6 py-16 sm:px-10 lg:px-16 lg:py-20"
    >
      <BackgroundGradient isLeft={isLeft} />
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-center">
        <motion.div
          layout
          transition={{ type: "spring", bounce: 0, duration: reduced ? 0 : 0.8 }}
          className={`flex w-full flex-col items-center justify-center gap-14 lg:gap-24 ${isLeft ? "lg:flex-row" : "lg:flex-row-reverse"}`}
        >
          <ProductVisual data={currentData} isLeft={isLeft} reduced={reduced} color={color} photo={colorPhoto(product.colors, color, defaultColor(product.colors))} />
          <motion.div layout="position" className="w-full max-w-lg">
            <AnimatePresence mode="wait">
              <ProductDetails
                key={activeSide}
                data={currentData}
                product={product}
                isLeft={isLeft}
                reduced={reduced}
                onAdd={() => onAdd(color)}
                color={color}
                onColor={setColor}
              />
            </AnimatePresence>
          </motion.div>
        </motion.div>
        <Switcher activeId={activeSide} onToggle={setActiveSide} />
      </div>
    </article>
  );
}

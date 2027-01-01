import { useId, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useShop } from "@/components/ShopProvider";
import { formatBRL } from "@/lib/catalog";
import { pickHero } from "@/lib/hero-product";

const chipPlaces = ["left-0 top-[10%]", "right-0 top-[34%]", "bottom-[6%] left-[2%]"];

/** Product, price and buy button on the first screen. Motion is CSS only, so it paints from the static HTML. */
export function HeroProduct() {
  const { t } = useLanguage();
  const { addItem, isSoldOut } = useShop();
  const group = useId();
  const [chosen, setChosen] = useState<string | null>(null);
  const hero = pickHero(isSoldOut);
  const option = hero?.options.find((item) => item.key === chosen) ?? hero?.options[0];
  if (!hero || !option) return null;
  const { product } = option;

  return (
    <div data-testid="hero-product" className="relative mx-auto w-full max-w-md lg:max-w-lg">
      <div className="relative mx-auto h-52 sm:h-72 lg:h-[23rem]">
        {[0, 1.5, 3].map((delay) => <span key={delay} aria-hidden className="hero-ring" style={{ animationDelay: `-${delay}s` }} />)}
        <div aria-hidden className="spotlight-glow unnixa-breathe absolute inset-[12%] rounded-full" />
        <div className="hero-product-float relative flex h-full items-center justify-center">
          <img
            key={option.key}
            src={option.image}
            alt={`${product.name}${option.color ? ` — ${t(option.color)}` : ""}`}
            width={800}
            height={800}
            fetchPriority="high"
            className={`hero-product-in max-w-full object-contain ${option.cutout ? "size-full drop-shadow-[0_25px_30px_var(--surface-shadow)]" : "aspect-square h-[92%] w-auto rounded-[2.5rem] border border-border shadow-2xl"}`}
          />
        </div>
        {hero.chips.map((chip, index) => (
          <span key={chip} className={`unnixa-float absolute ${chipPlaces[index]} inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-1.5 text-[11px] font-medium shadow-md sm:text-xs`} style={{ animationDelay: `-${index * 1.5}s` }}>
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />{t(chip)}
          </span>
        ))}
      </div>

      <div className="premium-surface relative mt-3 rounded-[1.75rem] border border-border p-4 text-left sm:p-5">
        <h2 className="text-base font-semibold sm:text-lg">{t(product.name)}</h2>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-tight">{formatBRL(product.priceCents)}</span>
            {product.oldPriceCents !== undefined && <span className="text-xs text-muted-foreground line-through">{formatBRL(product.oldPriceCents)}</span>}
          </p>
          {hero.options.length > 1 && (
            <div role="radiogroup" aria-label={t(hero.optionsLabel)} className="flex gap-1.5">
              {hero.options.map((item) => (
                <label key={item.key} className={`inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3 text-xs font-medium transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${option.key === item.key ? "border-primary bg-primary/10" : "border-border text-muted-foreground"}`}>
                  <input type="radio" name={group} value={item.key} checked={option.key === item.key} onChange={() => setChosen(item.key)} className="sr-only" />
                  {t(item.label)}
                </label>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={() => addItem(product.id, option.color)} className="shine mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg active:scale-[0.97]">
          <ShoppingBag aria-hidden className="size-4" />{t("Adicionar à sacola")}
        </button>
      </div>
    </div>
  );
}

import { useId } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import type { ProductColor } from "@/lib/products";

/** Color chosen before the customer touches the picker. */
export function defaultColor(colors: ProductColor[] | undefined): string | undefined {
  return (colors?.find((color) => color.name === "Preto") ?? colors?.[0])?.name;
}

export function ColorPicker({ colors, value, onChange }: { colors: ProductColor[]; value: string | undefined; onChange: (color: string) => void }) {
  const { t } = useLanguage();
  const group = useId();
  return (
    <fieldset className="min-w-0 text-left">
      <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {t("Cor")}: <span className="text-foreground">{value ? t(value) : ""}</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((color) => (
          <label key={color.name} className={`flex w-20 cursor-pointer flex-col items-center gap-1 rounded-2xl border p-2 text-xs transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${value === color.name ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:border-primary/50"}`}>
            <input type="radio" name={group} value={color.name} checked={value === color.name} onChange={() => onChange(color.name)} className="sr-only" />
            <img src={color.image} alt="" width={64} height={50} loading="lazy" decoding="async" className="h-11 w-14 object-contain" />
            <span>{t(color.name)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

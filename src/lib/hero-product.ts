import { productById, type StoreProduct } from "./catalog";

export type HeroOption = { key: string; label: string; product: StoreProduct; color?: string; image: string; cutout: boolean };
export type HeroPick = { chips: [string, string, string]; optionsLabel: string; options: HeroOption[] };

function earbuds(): HeroPick {
  const product = productById("fone-inova-tws");
  const colors = [...(product?.colors ?? [])].sort((a, b) => Number(b.name === "Preto") - Number(a.name === "Preto"));
  return {
    chips: ["Sem fio 6.0", "Redução de ruído", "Estojo de carga"],
    optionsLabel: "Cor",
    // The open main photo shows the black model; the other colors use their own photo.
    options: product ? colors.map((color) => ({ key: color.name, label: color.name, product, color: color.name, image: color.name === "Preto" ? product.img ?? color.image : color.image, cutout: true })) : [],
  };
}

function chargers(soldOut: (id: string) => boolean): HeroPick {
  const choices = [{ id: "carregador-hmaston-y61-3", label: "USB-C" }, { id: "carregador-hmaston-y61-2", label: "Lightning" }];
  return {
    chips: ["Carregador de tomada", "Acompanha cabo", "Garantia de 30 dias"],
    optionsLabel: "Conexão",
    options: choices.flatMap(({ id, label }) => {
      const product = productById(id);
      return product?.img && !soldOut(id) ? [{ key: id, label, product, image: product.img, cutout: false }] : [];
    }),
  };
}

/** The first screen only offers something the visitor can buy now: earbuds first, then chargers, else nothing. */
export function pickHero(soldOut: (id: string) => boolean): HeroPick | null {
  const pick = soldOut("fone-inova-tws") ? chargers(soldOut) : earbuds();
  return pick.options.length ? pick : null;
}

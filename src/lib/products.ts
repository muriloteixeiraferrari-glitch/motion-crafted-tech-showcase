import foneCaixa from "@/assets/fone-caixa.webp.asset.json";
import caixinhaSom from "@/assets/caixinha-som.webp.asset.json";
import chargerOne from "@/assets/charger-y61-3-clean.webp.asset.json";
import chargerTwo from "@/assets/charger-y61-2-clean.webp.asset.json";
import cableLightning from "@/assets/lightning-simulated.webp.asset.json";
import cableTypeC from "@/assets/type-c-simulated.webp.asset.json";
import earbudsCase from "@/assets/earbuds-case.webp.asset.json";
import earbudLeft from "@/assets/earbud-left.webp.asset.json";
import earbudRight from "@/assets/earbud-right.webp.asset.json";

export type ProductColor = { name: string; image: string };

export type AvailableProduct = {
  id: string;
  name: string;
  tag: string;
  desc: string;
  priceCents: number;
  oldPriceCents?: number;
  soldOut?: boolean;
  promo: string;
  images: [string, ...string[]];
  illustrative?: boolean;
  effect: "buds" | "float" | "glow";
  colors?: ProductColor[];
};

export const availableProducts: AvailableProduct[] = [
  { id: "fone-inova-tws", name: "Fone Inova TWS", tag: "Sem fio 6.0 · Redução de ruído", desc: "Fone sem fio com controle por toque, redução de ruído e estojo de carga.", priceCents: 6990, oldPriceCents: 7490, promo: "Promoção", images: ["/a_clean_product_cutout_on_a_transparent_background.webp"], effect: "buds", colors: [{ name: "Prata", image: "/fone-inova-prata.webp" }, { name: "Rosa", image: "/fone-inova-rosa.webp" }, { name: "Preto", image: "/fone-inova-preto.webp" }] },
  { id: "caixa-som-inova", name: "Caixinha de som Inova", tag: "Hi-Fi · À prova d'água IPX6", desc: "Som Hi-Fi, à prova d'água IPX6 e até 10 horas de música.", priceCents: 8990, oldPriceCents: 9990, soldOut: true, promo: "Promoção", images: ["/caixinha-fora-caixa.webp", caixinhaSom.url], illustrative: true, effect: "float" },
  { id: "cabo-hmaston-lightning", name: "Cabo H'Maston Lightning", tag: "1 metro · 4.8A", desc: "Cabo de 1 metro para iPhone com carga de até 4.8A.", priceCents: 2290, promo: "Promoção", images: [cableLightning.url], illustrative: true, effect: "glow" },
  { id: "cabo-hmaston-tipo-c", name: "Cabo H'Maston Tipo-C", tag: "1 metro · 4.8A", desc: "Cabo de 1 metro USB-C com carga de até 4.8A.", priceCents: 2290, promo: "Promoção", images: [cableTypeC.url], illustrative: true, effect: "glow" },
  { id: "carregador-hmaston-y61-3", name: "Caixinha com cabo USB-C", tag: "Carregador de tomada", desc: "Carregador turbo de tomada. Acompanha cabo com USB-C em uma ponta e USB-A na outra.", priceCents: 2990, promo: "Promoção", images: ["/carregador-y61-3-com-cabo.webp", chargerOne.url], illustrative: true, effect: "glow" },
  { id: "carregador-hmaston-y61-2", name: "Caixinha com cabo Lightning", tag: "Carregador de tomada", desc: "Carregador turbo de tomada. Acompanha cabo com Lightning em uma ponta e USB-A na outra.", priceCents: 2990, promo: "Promoção", images: ["/carregador-y61-2-com-cabo.webp", chargerTwo.url], illustrative: true, effect: "glow" },
];

export const earbudImages = [earbudLeft.url, earbudRight.url];

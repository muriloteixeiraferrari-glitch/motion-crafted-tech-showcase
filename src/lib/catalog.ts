import { cableProduct } from "@/lib/cable";
import { availableProducts, type ProductColor } from "@/lib/products";

export type StoreProduct = {
  id: string;
  name: string;
  tag: string;
  price: string;
  priceCents: number;
  soldOut?: boolean;
  oldPrice?: string | undefined;
  oldPriceCents?: number | undefined;
  desc: string;
  img?: string | undefined;
  colors?: ProductColor[] | undefined;
};

export function formatBRL(cents: number): string {
  const value = (cents / 100).toFixed(2).replace(".", ",");
  return `R$ ${value.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

const additionalStoreProducts: StoreProduct[] = availableProducts.map((product) => ({
  id: product.id,
  name: product.name,
  tag: product.tag,
  price: formatBRL(product.priceCents),
  priceCents: product.priceCents,
  soldOut: product.soldOut === true,
  oldPrice: product.oldPriceCents === undefined ? undefined : formatBRL(product.oldPriceCents),
  oldPriceCents: product.oldPriceCents,
  desc: product.desc,
  img: product.images[0],
  colors: product.colors,
}));

export const allProducts: StoreProduct[] = [cableProduct, ...additionalStoreProducts];

export function productById(id: string): StoreProduct | undefined {
  return allProducts.find((product) => product.id === id);
}

/** Foto da cor escolhida. A cor inicial usa a foto principal do produto, que já é dela. */
export function colorPhoto(colors: ProductColor[] | undefined, color: string | undefined, mainColor: string | undefined): string | undefined {
  return color === mainColor ? undefined : colors?.find((option) => option.name === color)?.image;
}

/** Name saved on the order, so the chosen color reaches the store panel, the customer and the shipping label. */
export function itemName(product: StoreProduct, color?: string | undefined): string {
  return color ? `${product.name} (${color})` : product.name;
}

/** Name without the color suffix, for messages about stock, which is counted per product. */
export function productNameWithoutColor(name: string): string {
  return allProducts.find((product) => product.colors?.some((color) => itemName(product, color.name) === name))?.name ?? name;
}

export function assertColors(items: Array<{ productId: string; color?: string | undefined }>): void {
  for (const item of items) {
    const product = productById(item.productId);
    if (!product) throw new Error("Produto não encontrado");
    if (!product.colors) {
      if (item.color) throw new Error(`${product.name}: este produto não tem opção de cor.`);
    } else if (!product.colors.some((color) => color.name === item.color)) {
      throw new Error(`${product.name}: escolha a cor. Remova o produto da sacola e adicione novamente.`);
    }
  }
}

export function subtotalFor(items: Array<{ productId: string; quantity: number }>): number {
  return items.reduce((total, item) => {
    const product = productById(item.productId);
    if (!product) throw new Error("Produto não encontrado");
    return total + product.priceCents * item.quantity;
  }, 0);
}

export function assertPurchasable(items: Array<{ productId: string }>): void {
  for (const item of items) {
    const product = productById(item.productId);
    if (!product) throw new Error("Produto não encontrado");
    if (product.soldOut) throw new Error(`${product.name}: esgotado. Remova o produto da sacola para continuar.`);
  }
}

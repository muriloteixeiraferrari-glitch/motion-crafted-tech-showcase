import { cableProduct } from "@/lib/cable";
import { availableProducts } from "@/lib/products";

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
}));

export const allProducts: StoreProduct[] = [cableProduct, ...additionalStoreProducts];

export function productById(id: string): StoreProduct | undefined {
  return allProducts.find((product) => product.id === id);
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

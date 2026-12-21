import { cableProduct } from "@/lib/cable";
import { availableProducts } from "@/lib/products";

export type StoreProduct = {
  id: string;
  name: string;
  tag: string;
  price: string;
  priceCents: number;
  oldPrice?: string | undefined;
  oldPriceCents?: number | undefined;
  desc: string;
  img?: string | undefined;
};

export function formatBRL(cents: number): string {
  const value = (cents / 100).toFixed(2).replace(".", ",");
  return `R$ ${value.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export const allProducts: StoreProduct[] = [cableProduct];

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

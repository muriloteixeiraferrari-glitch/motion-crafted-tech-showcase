import { cableProduct } from "@/lib/cable";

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

export const showcaseProducts: StoreProduct[] = [
  { id: "nexora-pulse", name: "Nexora Pulse", tag: "Fone ANC", price: "R$ 1.299", priceCents: 129900, desc: "Cancelamento de ruído adaptativo, 40h de bateria e áudio espacial." },
  { id: "nexora-orbit", name: "Nexora Orbit", tag: "Smartwatch", price: "R$ 2.199", priceCents: 219900, desc: "Tela AMOLED, monitor cardíaco 24h, GPS e 14 dias de autonomia." },
  { id: "nexora-halo", name: "Nexora Halo", tag: "Smart Speaker", price: "R$ 899", priceCents: 89900, desc: "Som 360° que preenche o ambiente e controla sua casa por voz." },
  { id: "nexora-lens", name: "Nexora Lens", tag: "Câmera 4K", price: "R$ 1.649", priceCents: 164900, desc: "Segurança inteligente com visão noturna e detecção por IA." },
];

export const allProducts: StoreProduct[] = [...showcaseProducts, cableProduct];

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

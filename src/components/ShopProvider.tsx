import { motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "./LanguageProvider";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ShoppingBag as ShoppingBagIcon } from "lucide-react";
import { productById, type StoreProduct } from "@/lib/catalog";
import { getBag, updateBag } from "@/lib/bag.functions";
import type { BagItem } from "@/lib/bag";
import { reportAddToCart } from "@/lib/ads";
import { getProductAvailability } from "@/lib/availability.functions";
import { isSoldOut as unavailable } from "@/lib/availability";
export const availabilityOptions = () => queryOptions({ queryKey: ["product-availability"], queryFn: () => getProductAvailability(), staleTime: 0 });
export const bagQueryOptions = () => queryOptions({ queryKey: ["shopping-bag"], queryFn: () => getBag(), staleTime: 30_000 });
export type BagLine = BagItem & { product: StoreProduct };
type ShopContextValue = {
  isSoldOut: (id: string) => boolean; items: BagItem[]; lines: BagLine[]; count: number; subtotalCents: number; isBagOpen: boolean;
  setBagOpen: (open: boolean) => void; addItem: (id: string, color?: string) => void; setQuantity: (id: string, quantity: number, color?: string) => void;
  removeItem: (id: string, color?: string) => void; clearBag: () => void; busy: boolean; loading: boolean; retryBag: () => void; error: string | null;
};
const ShopContext = createContext<ShopContextValue | null>(null);
export function ShopProvider({ children }: { children: ReactNode }) {
  const { data: availability } = useSuspenseQuery(availabilityOptions());
  const isSoldOut = (id: string) => unavailable(id, availability);
  const hydrated = useHydrated();
  const bag = useQuery({ ...bagQueryOptions(), enabled: hydrated });
  const items = bag.data ?? [];
  const [isBagOpen, setBagOpen] = useState(false);
  const adding = useRef(false);
  const queryClient = useQueryClient();
  const save = useServerFn(updateBag);
  const mutation = useMutation({ mutationFn: save, onSuccess: (result) => { queryClient.setQueryData(["shopping-bag"], result); queryClient.invalidateQueries({ queryKey: ["shopping-bag"] }); } });
  const lines = items.flatMap((item) => { const product = productById(item.productId); return product ? [{ ...item, product: { ...product, img: product.colors?.find((color) => color.name === item.color)?.image ?? product.img, soldOut: isSoldOut(product.id) } }] : []; });
  const value: ShopContextValue = {
    isSoldOut, items, lines, count: items.reduce((n, item) => n + item.quantity, 0), subtotalCents: lines.reduce((n, line) => n + line.product.priceCents * line.quantity, 0),
    isBagOpen, setBagOpen, loading: bag.isPending, retryBag: () => { void bag.refetch(); },
    busy: mutation.isPending || bag.isPending, error: bag.isError ? "Não consegui carregar a sacola. Tente novamente." : mutation.isError ? mutation.error instanceof Error && /(?:esgotado|só há \d+ unidade|sem unidades disponíveis|Não foi possível confirmar o estoque|escolha a cor)/.test(mutation.error.message) ? mutation.error.message : "Não consegui atualizar a sacola. Tente novamente." : null,
    addItem: (productId, color) => { if (!mutation.isPending && !adding.current) { adding.current = true; setBagOpen(true); void queryClient.ensureQueryData(bagQueryOptions()).then(() => mutation.mutateAsync({ data: { action: "add", productId, color } })).then(() => { const added = productById(productId); if (added) reportAddToCart(added.priceCents); }).catch(() => { /* Query and mutation expose errors with retry controls. */ }).finally(() => { adding.current = false; }); } },
    setQuantity: (productId, quantity, color) => { if (!mutation.isPending && bag.data) mutation.mutate({ data: { action: "set", productId, color, quantity } }); },
    removeItem: (productId, color) => { if (!mutation.isPending && bag.data) mutation.mutate({ data: { action: "set", productId, color, quantity: 0 } }); },
    clearBag: () => { if (!mutation.isPending && bag.data) mutation.mutate({ data: { action: "clear" } }); },
  };
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
export function useShop() { const context = useContext(ShopContext); if (!context) throw new Error("ShopProvider necessário"); return context; }
export function BagTrigger() {
  const { t } = useLanguage();
  const { count, setBagOpen, isBagOpen, loading } = useShop();
  const reduced = useReducedMotion();
  return <span className="relative inline-flex shrink-0"><button type="button" aria-label={`${t("Abrir sacola")}, ${loading ? "…" : count} ${count === 1 ? t("item") : t("itens")}`} aria-expanded={isBagOpen} onClick={() => setBagOpen(true)} className="product-glass-control relative grid size-10 shrink-0 place-items-center rounded-full"><ShoppingBagIcon className="size-4" aria-hidden /></button><motion.span key={count} initial={reduced || count === 0 ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 480, damping: 14 }} aria-hidden className="pointer-events-none absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 py-0.5 text-[10px] font-semibold leading-4 text-primary-foreground">{loading ? "…" : count}</motion.span></span>;
}

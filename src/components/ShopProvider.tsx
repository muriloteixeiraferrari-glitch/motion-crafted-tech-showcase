import { useLanguage } from "./LanguageProvider";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ShoppingBag as ShoppingBagIcon } from "lucide-react";
import { productById, type StoreProduct } from "@/lib/catalog";
import { getBag, updateBag } from "@/lib/bag.functions";
import type { BagItem } from "@/lib/bag";
export const bagQueryOptions = () => queryOptions({ queryKey: ["shopping-bag"], queryFn: () => getBag(), staleTime: 30_000 });
export type BagLine = BagItem & { product: StoreProduct };
type ShopContextValue = {
  items: BagItem[]; lines: BagLine[]; count: number; subtotalCents: number; isBagOpen: boolean;
  setBagOpen: (open: boolean) => void; addItem: (id: string) => void; setQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void; clearBag: () => void; busy: boolean; error: string | null;
};
const ShopContext = createContext<ShopContextValue | null>(null);
export function ShopProvider({ children }: { children: ReactNode }) {
  const { data: items } = useSuspenseQuery(bagQueryOptions());
  const [isBagOpen, setBagOpen] = useState(false);
  const queryClient = useQueryClient();
  const save = useServerFn(updateBag);
  const mutation = useMutation({ mutationFn: save, onSuccess: (result) => { queryClient.setQueryData(["shopping-bag"], result); queryClient.invalidateQueries({ queryKey: ["shopping-bag"] }); } });
  const lines = items.flatMap((item) => { const product = productById(item.productId); return product ? [{ ...item, product }] : []; });
  const value: ShopContextValue = {
    items, lines, count: items.reduce((n, item) => n + item.quantity, 0), subtotalCents: lines.reduce((n, line) => n + line.product.priceCents * line.quantity, 0),
    isBagOpen, setBagOpen, busy: mutation.isPending, error: mutation.isError ? "Não consegui atualizar a sacola. Tente novamente." : null,
    addItem: (productId) => { if (!mutation.isPending) { mutation.mutate({ data: { action: "add", productId } }); setBagOpen(true); } },
    setQuantity: (productId, quantity) => { if (!mutation.isPending) mutation.mutate({ data: { action: "set", productId, quantity } }); },
    removeItem: (productId) => { if (!mutation.isPending) mutation.mutate({ data: { action: "set", productId, quantity: 0 } }); },
    clearBag: () => mutation.mutate({ data: { action: "clear" } }),
  };
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
export function useShop() { const context = useContext(ShopContext); if (!context) throw new Error("ShopProvider necessário"); return context; }
export function BagTrigger() {
  const { t } = useLanguage();
  const { count, setBagOpen, isBagOpen } = useShop();
  if (isBagOpen) return null;
  return <button type="button" aria-label={`Abrir sacola, ${count} ${count === 1 ? "item" : "itens"}`} onClick={() => setBagOpen(true)} className="fixed bottom-5 right-5 z-40 flex h-14 items-center gap-2 rounded-full border border-border bg-foreground px-5 text-sm font-medium text-background shadow-lg"><ShoppingBagIcon className="h-5 w-5" aria-hidden /><span>{t("Sacola")}</span><span className="rounded-full bg-primary px-2 py-1 text-xs text-primary-foreground">{count}</span></button>;
}

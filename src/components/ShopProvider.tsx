import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ShoppingBag as ShoppingBagIcon } from "lucide-react";
import { productById, type StoreProduct } from "@/lib/catalog";

export type BagItem = { productId: string; quantity: number };
export type BagLine = BagItem & { product: StoreProduct };

type ShopContextValue = {
  items: BagItem[];
  lines: BagLine[];
  count: number;
  subtotalCents: number;
  isBagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  addItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearBag: () => void;
};

const ShopContext = createContext<ShopContextValue | null>(null);
const STORAGE_KEY = "nexora-bag-v1";

export function ShopProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [isBagOpen, setBagOpen] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) {
        setItems(saved.flatMap((item): BagItem[] => {
          if (typeof item?.productId !== "string" || !productById(item.productId)) return [];
          const quantity = Number(item.quantity);
          return Number.isInteger(quantity) && quantity > 0
            ? [{ productId: item.productId, quantity: Math.min(quantity, 10) }]
            : [];
        }));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (storageReady) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, storageReady]);

  const lines = items.flatMap((item) => {
    const product = productById(item.productId);
    return product ? [{ ...item, product }] : [];
  });
  const value: ShopContextValue = {
    items,
    lines,
    count: items.reduce((total, item) => total + item.quantity, 0),
    subtotalCents: lines.reduce((total, line) => total + line.product.priceCents * line.quantity, 0),
    isBagOpen,
    setBagOpen,
    addItem: (productId) => {
      if (!productById(productId)) return;
      setItems((current) => {
        const existing = current.find((item) => item.productId === productId);
        if (existing) return current.map((item) => item.productId === productId ? { ...item, quantity: Math.min(10, item.quantity + 1) } : item);
        return [...current, { productId, quantity: 1 }];
      });
      setBagOpen(true);
    },
    setQuantity: (productId, quantity) => {
      if (quantity <= 0) {
        setItems((current) => current.filter((item) => item.productId !== productId));
        return;
      }
      setItems((current) => current.map((item) => item.productId === productId ? { ...item, quantity: Math.min(10, quantity) } : item));
    },
    removeItem: (productId) => setItems((current) => current.filter((item) => item.productId !== productId)),
    clearBag: () => setItems([]),
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop precisa estar dentro de ShopProvider");
  return context;
}

export function BagTrigger() {
  const { count, setBagOpen, isBagOpen } = useShop();
  const label = useMemo(() => `Abrir sacola, ${count} ${count === 1 ? "item" : "itens"}`, [count]);
  if (isBagOpen) return null;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => setBagOpen(true)}
      className="fixed bottom-5 right-5 z-40 flex h-14 items-center gap-2 rounded-full border border-border bg-foreground px-5 text-sm font-medium text-background shadow-lg transition hover:scale-[1.03]"
    >
      <ShoppingBagIcon className="h-5 w-5" aria-hidden />
      <span>Sacola</span>
      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">{count}</span>
    </button>
  );
}

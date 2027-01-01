import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useHydrated } from "@tanstack/react-router";
import { cableProduct } from "@/lib/cable";
import { useLanguage } from "@/components/LanguageProvider";

/** Phone-only buy bar, shown once the page's main buy button has scrolled out above the screen. */
export function StickyBuyBar({ onBuy, watch }: { onBuy: () => void; watch: RefObject<HTMLElement | null> }) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => {
      const passed = (watch.current?.getBoundingClientRect().bottom ?? 1) < 0;
      const atEnd = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 160;
      setShow(passed && !atEnd);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [watch]);
  if (!hydrated) return null;
  // Rendered on body: the page-enter animation would otherwise anchor this fixed bar to the page.
  return createPortal(
    <AnimatePresence>
      {show && (
        <motion.div data-testid="sticky-buy" initial={reduced ? false : { y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduced ? { opacity: 0 } : { y: 120, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
          className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 mx-auto grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-full border border-border bg-card/95 py-2 pr-2 pl-5 shadow-2xl backdrop-blur lg:hidden">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{cableProduct.name}</p>
            <p className="text-xs"><span className="mr-1 text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="font-semibold">{cableProduct.price}</span></p>
          </div>
          <button type="button" onClick={onBuy} className="shine min-h-11 shrink-0 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground active:scale-95">{t("comprar agora")}</button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

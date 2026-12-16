import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useState } from "react";
import { cableProduct } from "@/lib/cable";
import { useLanguage } from "@/components/LanguageProvider";

export function StickyBuyBar({ onBuy }: { onBuy: () => void }) {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setShow(y > 900));
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={reduced ? false : { y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduced ? { opacity: 0 } : { y: 120, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
          className="store-header fixed inset-x-4 bottom-5 z-40 mx-auto grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-full border border-border py-2 pr-2 pl-5">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{cableProduct.name}</p>
            <p className="text-xs"><span className="mr-1 text-muted-foreground line-through">{cableProduct.oldPrice}</span><span className="text-primary">{cableProduct.price}</span></p>
          </div>
          <button type="button" onClick={onBuy} className="shine shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition active:scale-95">{t("comprar agora")}</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

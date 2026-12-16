import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

export function Reveal({ children, delay = 0, className, amount = 0.2 }: { children: ReactNode; delay?: number; className?: string; amount?: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={`motion-reveal ${className ?? ""}`}
      initial={false}
      whileInView={reduced ? { y: 0, scale: 1 } : { y: [44, 0], scale: [0.985, 1] }}
      viewport={{ once: true, amount }}
      transition={{ duration: reduced ? 0 : 0.75, delay: reduced ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

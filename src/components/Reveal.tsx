import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

export function Reveal({
  children,
  delay = 0,
  className,
  amount = 0.18,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  amount?: number;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={`motion-reveal ${className ?? ""}`}
      initial={false}
      whileInView={
        reduced
          ? { y: 0, scale: 1, opacity: 1 }
          : { y: [56, 0], scale: [0.96, 1], opacity: [0.35, 1] }
      }
      viewport={{ once: true, amount }}
      transition={{
        duration: reduced ? 0 : 0.85,
        delay: reduced ? 0 : delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

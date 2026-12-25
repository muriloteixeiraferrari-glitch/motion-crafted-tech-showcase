
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

type RevealDirection = "up" | "down" | "left" | "right" | "fade" | "zoom";

export function Reveal({
  children,
  delay = 0,
  className,
  amount = 0.18,
  direction = "up",
  duration = 0.8,
  distance = 35,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  amount?: number;
  direction?: RevealDirection;
  duration?: number;
  distance?: number;
}) {
  const reduced = useReducedMotion();

  const offsets = {
    up: { x: 0, y: distance, scale: 1 },
    down: { x: 0, y: -distance, scale: 1 },
    left: { x: distance, y: 0, scale: 1 },
    right: { x: -distance, y: 0, scale: 1 },
    fade: { x: 0, y: 0, scale: 1 },
    zoom: { x: 0, y: 0, scale: 0.88 },
  };

  const initial = offsets[direction];

  return (
    <motion.div
      className={`motion-reveal ${className ?? ""}`}
      initial={
        reduced
          ? false
          : {
              opacity: 0,
              x: initial.x,
              y: initial.y,
              scale: initial.scale,
            }
      }
      whileInView={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
      }}
      viewport={{
        once: true,
        amount,
      }}
      transition={{
        duration: reduced ? 0 : duration,
        delay: reduced ? 0 : delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

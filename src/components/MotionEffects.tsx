import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { type PointerEvent, type ReactNode } from "react";

const spring = { stiffness: 180, damping: 20, mass: 0.6 };

/** Inclina o cartão em 3D e leva um brilho atrás do mouse. Não age em toque nem com movimento reduzido. */
export function TiltCard({ children, className = "", radius = "1.75rem", max = 7 }: { children: ReactNode; className?: string; radius?: string; max?: number }) {
  const reduced = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const active = useMotionValue(0);
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const glow = useSpring(active, { stiffness: 140, damping: 24 });
  const left = useTransform(px, (value) => `${value * 100}%`);
  const top = useTransform(py, (value) => `${value * 100}%`);
  const background = useMotionTemplate`radial-gradient(22rem circle at ${left} ${top}, color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%)`;

  function move(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - box.left) / box.width);
    py.set((event.clientY - box.top) / box.height);
    active.set(1);
  }
  function leave() {
    px.set(0.5);
    py.set(0.5);
    active.set(0);
  }

  return (
    <div onPointerMove={move} onPointerLeave={leave} className={`h-full [perspective:1100px] ${className}`}>
      <motion.div style={{ rotateX, rotateY }} className="relative h-full motion-reduce:transform-none!">
        {children}
        <motion.div aria-hidden style={{ background, opacity: glow, borderRadius: radius }} className="pointer-events-none absolute inset-0 z-20" />
      </motion.div>
    </div>
  );
}

/** Puxa o botão de leve na direção do mouse. */
export function Magnetic({ children, className = "", strength = 0.22 }: { children: ReactNode; className?: string; strength?: number }) {
  const reduced = useReducedMotion();
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);

  function move(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * strength);
    y.set((event.clientY - box.top - box.height / 2) * strength);
  }

  return (
    <div onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }} className={className}>
      <motion.div style={{ x, y }} whileTap={reduced ? {} : { scale: 0.96 }} className="motion-reduce:transform-none!">{children}</motion.div>
    </div>
  );
}

const word = {
  hidden: { opacity: 0, y: "0.55em", rotate: 3 },
  shown: { opacity: 1, y: "0em", rotate: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } },
};

/** Título que entra palavra por palavra quando aparece na tela. */
export function WordReveal({ text }: { text: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.span key={text} initial={reduced ? false : "hidden"} whileInView="shown" viewport={{ once: true, amount: 0.4 }} variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.07 } } }}>
      {text.split(" ").map((part, index) => (
        <span key={index}>{index > 0 && " "}<motion.span variants={word} className="inline-block origin-bottom-left">{part}</motion.span></span>
      ))}
    </motion.span>
  );
}

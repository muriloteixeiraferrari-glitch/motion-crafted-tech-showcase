import { motion, useReducedMotion } from "framer-motion";
import { cablePhotos } from "@/lib/cable-photos";

export function CablePhotoTransition({ selected, direction, testId, priority = false }: { selected: number; direction: number; testId: string; priority?: boolean }) {
  const reduced = useReducedMotion();
  return <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
    {cablePhotos.map((photo, index) => {
      const active = index === selected;
      return <motion.img key={photo.label} src={photo.image} alt={active ? photo.alt : ""} aria-hidden={!active}
        data-testid={active ? testId : undefined} width={1200} height={900}
        loading={priority && active ? "eager" : "lazy"} fetchPriority={priority && active ? "high" : "auto"}
        initial={false} animate={{ opacity: active ? 1 : 0, x: reduced || active ? 0 : (index < selected ? -direction : direction) * 70, scale: reduced || active ? 1 : 0.94, filter: active || reduced ? "blur(0px)" : "blur(6px)" }}
        transition={{ duration: reduced ? 0 : 0.52, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 h-full w-full object-contain p-4 motion-reduce:transform-none!" />;
    })}
  </div>;
}
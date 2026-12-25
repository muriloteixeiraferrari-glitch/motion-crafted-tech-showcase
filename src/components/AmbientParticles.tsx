
import { motion, useReducedMotion } from "framer-motion";

const particles = Array.from({ length: 32 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 13) % 100}%`,
  top: `${(i * 53 + 19) % 100}%`,
  delay: (i % 8) * 0.55,
  duration: 8 + (i % 7) * 1.8,
  size: 3 + (i % 5) * 2,
  distance: 18 + (i % 5) * 12,
  opacity: 0.2 + (i % 4) * 0.1,
}));

export default function AmbientParticles() {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) return null;

  return (
    <div className="ambient-particles" aria-hidden="true">
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          className="ambient-particle"
          style={{
            position: "absolute",
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(255,155,75,0.95), rgba(255,110,25,0.12))",
            boxShadow: "0 0 14px rgba(255,130,45,0.28)",
            pointerEvents: "none",
          }}
          animate={{
            x: [0, particle.distance, -particle.distance * 0.6, 0],
            y: [0, -particle.distance * 1.5, particle.distance * 0.5, 0],
            opacity: [
              particle.opacity * 0.4,
              particle.opacity,
              particle.opacity * 0.55,
              particle.opacity * 0.4,
            ],
            scale: [0.8, 1.3, 0.9, 0.8],
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

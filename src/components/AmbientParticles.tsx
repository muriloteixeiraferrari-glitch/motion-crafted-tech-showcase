import { motion, useReducedMotion } from "framer-motion";

const particles = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  top: `${(i * 53) % 100}%`,
  delay: (i % 6) * 0.7,
  duration: 7 + (i % 5) * 2,
  size: 4 + (i % 4) * 3,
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
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
          }}
          animate={{
            y: [0, -35, 12, 0],
            x: [0, 18, -12, 0],
            opacity: [0.12, 0.55, 0.2, 0.12],
            scale: [1, 1.35, 0.85, 1],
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

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Gift } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

// NATAL10 ends at the end of 31/12/2026, Brasília time (UTC-3).
const NATAL_END = Date.parse("2027-01-01T03:00:00Z");

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function PromoCountdown() {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  if (now !== null && now >= NATAL_END) return null;
  const left = now === null ? null : parts(NATAL_END - now);
  const units: Array<[string, number | undefined]> = [["dias", left?.d], ["h", left?.h], ["min", left?.m], ["s", left?.s]];
  return (
    <div className="promo-glow premium-surface relative overflow-hidden rounded-[2rem] border border-primary/40 p-6 text-center md:p-8">
      <motion.span aria-hidden animate={{ rotate: [0, -12, 12, 0] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 2 }} className="mx-auto mb-3 inline-grid size-11 place-items-center rounded-full bg-primary/15 text-primary motion-reduce:transform-none!"><Gift className="size-5" /></motion.span>
      <p className="text-xs uppercase tracking-widest text-primary">{t("Oferta de Natal")}</p>
      <h3 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{t("10% off extra com o cupom")} <span className="rounded-lg bg-primary px-2 py-0.5 text-primary-foreground">NATAL10</span></h3>
      <p className="mt-2 text-sm text-muted-foreground">{t("Válido até 31/12. Um uso por pessoa.")}</p>
      <div className="mt-5 flex justify-center gap-2" aria-label={t("Tempo restante da oferta")}>
        {units.map(([label, value]) => (
          <div key={label} className="min-w-14 rounded-2xl border border-border bg-background/60 px-3 py-2">
            <motion.div key={value} initial={{ y: -8, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: reduced ? 0 : 0.2 }} className="text-2xl font-semibold tabular-nums motion-reduce:transform-none!">{value === undefined ? "--" : String(value).padStart(2, "0")}</motion.div>
            <div className="text-[10px] uppercase text-muted-foreground">{t(label)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

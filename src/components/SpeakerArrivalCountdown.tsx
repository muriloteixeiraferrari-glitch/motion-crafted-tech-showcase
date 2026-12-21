import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Package } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { SPEAKER_ARRIVAL_AT, speakerArrivalRemaining } from "@/lib/speaker-arrival";

export function SpeakerArrivalCountdown() {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = now === null ? null : speakerArrivalRemaining(now);
  const units: Array<[string, number | undefined]> = [["dias", left?.d], ["h", left?.h], ["min", left?.m], ["s", left?.s]];
  return <div data-testid="speaker-arrival" className="promo-glow premium-surface relative mt-6 overflow-hidden rounded-[2rem] border border-primary/40 p-4 text-center sm:p-6">
    <span aria-hidden className="mx-auto mb-3 inline-grid size-11 place-items-center rounded-full bg-primary/15 text-primary"><Package className="size-5" /></span>
    <p className="text-xs uppercase tracking-widest text-primary">{t("Está chegando")}</p>
    <h4 className="mt-2 text-xl font-semibold tracking-tight">{t(left?.ended ? "Aguardando confirmação da chegada" : "Contagem para a chegada")}</h4>
    <p className="mt-2 text-xs text-muted-foreground">{t("Previsão:")} <time dateTime={SPEAKER_ARRIVAL_AT}>26/12 · 16:35</time> {t("(Brasília)")}</p>
    {!left?.ended && <div className="mt-5 grid grid-cols-4 gap-2" aria-label={t("Tempo restante para a chegada")}>
      {units.map(([label, value]) => <div key={label} className="min-w-0 rounded-2xl border border-border bg-background/60 px-1 py-2 sm:px-3">
        <motion.div key={value} initial={reduced ? false : { y: -8, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: reduced ? 0 : 0.2 }} className="text-2xl font-semibold tabular-nums">{value === undefined ? "--" : String(value).padStart(2, "0")}</motion.div>
        <div className="text-[10px] uppercase text-muted-foreground">{t(label)}</div>
      </div>)}
    </div>}
    <p className="mt-3 text-xs text-muted-foreground">{t("Disponível após confirmação da chegada.")}</p>
  </div>;
}
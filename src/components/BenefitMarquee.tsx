import { useLanguage } from "@/components/LanguageProvider";

const facts = ["Pix e cartão", "10% na primeira compra: BEMVINDO10", "Garantia de 30 dias", "Frete real pelo Melhor Envio", "Atendimento direto"];

/** Moving strip with the store's confirmed conditions. The track repeats so the loop has no visible seam. */
export function BenefitMarquee() {
  const { t } = useLanguage();
  const row = (copy: number) => (
    <ul key={copy} aria-hidden={copy > 0 || undefined} className="flex shrink-0 items-center">
      {[...facts, ...facts].map((fact, index) => (
        <li key={index} aria-hidden={index >= facts.length || undefined} className="flex items-center whitespace-nowrap px-5 text-sm font-semibold sm:text-base">
          {t(fact)}<span aria-hidden className="ml-10 size-1.5 rounded-full bg-primary-foreground/70" />
        </li>
      ))}
    </ul>
  );
  return (
    <div data-testid="benefit-marquee" className="marquee-strip relative z-10 overflow-hidden bg-primary py-3.5 text-primary-foreground">
      <div className="animate-marquee flex w-max">{[0, 1].map(row)}</div>
    </div>
  );
}

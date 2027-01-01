import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useLanguage } from "@/components/LanguageProvider";
import { formatBRL } from "@/lib/catalog";
import { estimateByPostalCode } from "@/lib/checkout.functions";
import { postalCodeDigits } from "@/lib/postal-code";

/** Real freight with only the CEP. The order still uses the quote made for the full address. */
export function BagFreight({ postalCode, onPostalCode, onPickup, disabled }: { postalCode: string; onPostalCode: (value: string) => void; onPickup: () => void; disabled: boolean }) {
  const { t } = useLanguage();
  const [invalid, setInvalid] = useState(false);
  const mutation = useMutation({ mutationFn: useServerFn(estimateByPostalCode) });
  const error = invalid ? "Informe um CEP com 8 dígitos." : mutation.isError ? "Não consegui consultar o frete agora. Tente novamente." : mutation.data?.ok === false ? mutation.data.error : null;
  function submit(event: FormEvent) {
    event.preventDefault();
    const valid = postalCodeDigits(postalCode).length === 8;
    setInvalid(!valid);
    if (valid) mutation.mutate({ data: { postalCode } });
  }
  function change(value: string) {
    const digits = postalCodeDigits(value).slice(0, 8);
    onPostalCode(digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits);
    setInvalid(false);
    mutation.reset();
  }
  return (
    <section aria-label={t("Calcular frete")} data-testid="bag-freight" className="rounded-2xl border border-border p-4">
      <form onSubmit={submit}>
        <label htmlFor="bag-cep" className="text-sm font-medium">{t("Veja o frete agora, só com o CEP")}</label>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input id="bag-cep" inputMode="numeric" autoComplete="postal-code" maxLength={9} placeholder="00000-000" value={postalCode} onChange={(event) => change(event.target.value)} className="w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-base text-foreground" />
          <button disabled={disabled || mutation.isPending} className="rounded-xl border border-primary px-4 text-sm font-medium text-primary disabled:opacity-50">{t(mutation.isPending ? "Calculando…" : "Calcular")}</button>
        </div>
      </form>
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{t(error)}</p>}
      {mutation.data?.ok && (
        <div role="status" className="mt-3 space-y-2 text-sm">
          {mutation.data.options.map((option) => (
            <p key={option.serviceId} className="flex justify-between gap-3">
              <span className="min-w-0">{option.carrier} — {option.service}<span className="block text-xs text-muted-foreground">{option.minBusinessDays === option.maxBusinessDays ? option.maxBusinessDays : `${option.minBusinessDays} a ${option.maxBusinessDays}`} {t("dias úteis após a postagem")}</span></span>
              <strong className="shrink-0">{formatBRL(option.priceCents)}</strong>
            </p>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">{t("Está em Franca-SP?")} <button type="button" disabled={disabled} onClick={onPickup} className="font-medium text-primary underline underline-offset-4">{t("Retire pessoalmente, sem frete")}</button></p>
    </section>
  );
}

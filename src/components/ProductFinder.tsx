import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sparkles, ArrowUp, Loader2 } from "lucide-react";
import { getRecommendations } from "@/lib/recommend.functions";
import { colorPhoto, productById } from "@/lib/catalog";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuth } from "@/hooks/use-auth";
import { useShop } from "@/components/ShopProvider";
import { ColorPicker, defaultColor } from "@/components/ColorPicker";

const SUGGESTIONS = [
  "Preciso carregar meu iPhone rápido",
  "Quero um cabo longo para usar na cama",
  "Um presente de tecnologia barato",
];

export function ProductFinder() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { addItem, isSoldOut } = useShop();
  const reduce = useReducedMotion();
  const [need, setNeed] = useState("");
  const [colorChoice, setColorChoice] = useState<Record<string, string>>({});
  const recommend = useServerFn(getRecommendations);
  const mutation = useMutation({ mutationFn: (text: string) => recommend({ data: { need: text, lang: language } }) });

  const submit = (text: string) => {
    const value = text.trim();
    if (!user || value.length < 3 || mutation.isPending) return;
    setNeed(value);
    mutation.mutate(value);
  };
  const result = mutation.data;
  const failed = mutation.isError || Boolean(result?.error);

  return (
    <div className="premium-surface mx-auto max-w-2xl rounded-[2rem] border border-border p-6 md:p-8">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/15 text-primary"><Sparkles className="size-5" /></span>
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight">{t("Não sabe o que escolher?")}</h3>
          <p className="text-sm text-muted-foreground">{t("Conte o que você precisa e a nossa IA indica o produto ideal.")}</p>
        </div>
      </div>
      {!user && <p className="mb-4 text-sm text-muted-foreground"><Link to="/entrar" search={(prev) => prev} className="text-primary underline">{t("Entre na sua conta para usar a IA.")}</Link></p>}
      <form onSubmit={(e) => { e.preventDefault(); submit(need); }} className="relative">
        <label htmlFor="finder-need" className="sr-only">{t("O que você procura?")}</label>
        <textarea id="finder-need" disabled={!user} value={need} maxLength={500} rows={2} onChange={(e) => setNeed(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(need); } }}
          placeholder={t("Ex.: preciso de algo para carregar celular e fone no carro")}
          className="w-full resize-none rounded-2xl border border-border bg-background/60 px-4 py-3 pr-14 text-base outline-hidden transition focus:border-primary" />
        <button type="submit" aria-label={t("Recomendar")} disabled={!user || need.trim().length < 3 || mutation.isPending}
          className="absolute right-2.5 bottom-3.5 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground transition active:scale-95 disabled:opacity-40">
          {mutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={() => submit(t(s))} disabled={!user || mutation.isPending}
            className="rounded-full border border-border bg-background/40 px-3 py-1.5 text-xs text-muted-foreground transition hover:border-primary hover:text-foreground">{t(s)}</button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        {mutation.isPending && (
          <motion.p key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-6 text-sm text-muted-foreground">{t("Pensando na melhor opção para você…")}</motion.p>
        )}
        {!mutation.isPending && failed && (
          <motion.p key="error" role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 text-sm text-destructive">
            {result?.error ?? t("Não foi possível buscar recomendações agora. Tente de novo em instantes.")}
          </motion.p>
        )}
        {user && !mutation.isPending && result && !result.error && (
          <motion.div key={mutation.submittedAt} initial={reduce ? false : { opacity: 0, y: 16, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} className="mt-6 space-y-3">
            {result.message && <p className="text-sm text-muted-foreground">{result.message}</p>}
            {result.recommendations.map((r, i) => {
              const p = productById(r.productId);
              if (!p) return null;
              return (
                <motion.div key={p.id} data-testid="recommendation" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}
                  className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-2xl border border-border bg-background/50 p-4">
                  {p.img && <img src={colorPhoto(p.colors, colorChoice[p.id] ?? defaultColor(p.colors), defaultColor(p.colors)) ?? p.img} alt={p.name} className="size-16 rounded-xl object-contain" />}
                  <div className="min-w-0">
                    <p className="font-semibold">{p.name} <span className="text-primary">{p.price}</span></p>
                    <p className="mt-1 text-sm text-muted-foreground">{r.reason}</p>
                    {p.colors && <div className="mt-3"><ColorPicker colors={p.colors} value={colorChoice[p.id] ?? defaultColor(p.colors)} onChange={(color) => setColorChoice((choice) => ({ ...choice, [p.id]: color }))} /></div>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={isSoldOut(p.id)} onClick={() => addItem(p.id, colorChoice[p.id] ?? defaultColor(p.colors))} className="rounded-full bg-primary px-4 py-1.5 text-sm text-primary-foreground transition active:scale-95 disabled:bg-secondary disabled:text-muted-foreground">{t(isSoldOut(p.id) ? "Esgotado" : "Adicionar à sacola")}</button>
                      <Link to="/produtos/cabo-4-em-1" search={(prev) => prev} className="rounded-full border border-border px-4 py-1.5 text-sm transition hover:border-primary">{t("Ver produto")}</Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { usePrerenderSafeLanguage } from "./LanguageProvider";
import { translate } from "@/lib/translations";
import { needsAnswer, onConsentChange, readChoice, saveChoices, type Purpose } from "@/lib/consent";
import { loadGoogleAds } from "@/lib/ads";

const PURPOSES: Purpose[] = ["analytics", "advertising"];
const OPEN_EVENT = "open-cookie-settings";
const POLICY_PATH = "/privacidade";

export function CookieSettingsLink({ label, className }: { label: string; className?: string }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>{label}</button>;
}

/** Cookie banner, Cookie settings and the consent-gated Google tag. Mounted once in the root shell. */
export function CookieConsent() {
  const language = usePrerenderSafeLanguage();
  const t = useCallback((text: string) => translate(text, language), [language]);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const reduced = useReducedMotion();
  const [view, setView] = useState<"closed" | "banner" | "settings">("closed");
  const [switches, setSwitches] = useState<Record<Purpose, boolean>>({ analytics: false, advertising: false });
  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const gpc = typeof navigator !== "undefined" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

  const openSettings = useCallback(() => {
    setSwitches({ analytics: readChoice("analytics") === "granted", advertising: readChoice("advertising") === "granted" });
    setView("settings");
  }, []);

  useEffect(() => {
    void loadGoogleAds();
    void needsAnswer(PURPOSES).then((needed) => { if (needed) setView((current) => (current === "closed" ? "banner" : current)); });
    const stop = onConsentChange(() => { void loadGoogleAds(); });
    window.addEventListener(OPEN_EVENT, openSettings);
    return () => { stop(); window.removeEventListener(OPEN_EVENT, openSettings); };
  }, [openSettings]);

  const open = view !== "closed";
  const modal = open && pathname !== POLICY_PATH;

  // Modal: the rest of the page is inert and cannot scroll until the visitor chooses.
  useEffect(() => {
    if (!modal) return;
    const others = Array.from(document.body.children).filter((node) => node !== container.current && !(node as HTMLElement).inert) as HTMLElement[];
    others.forEach((node) => { node.inert = true; });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => { others.forEach((node) => { node.inert = false; }); document.body.style.overflow = overflow; };
  }, [modal, view]);

  // On the policy page the panel sits at the bottom and never covers the end of the text.
  useEffect(() => {
    if (!open || modal || !panel.current) return;
    const node = panel.current;
    const apply = () => { document.body.style.paddingBottom = `${node.offsetHeight + 24}px`; };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => { observer.disconnect(); document.body.style.paddingBottom = ""; };
  }, [open, modal, view]);

  if (!open) return <div ref={container} />;

  const answer = (choice: "granted" | "denied") => { saveChoices({ analytics: choice, advertising: choice }); setView("closed"); };
  const save = () => { saveChoices({ analytics: switches.analytics ? "granted" : "denied", advertising: switches.advertising ? "granted" : "denied" }); setView("closed"); };
  const equalButton = "rounded-full border border-border bg-secondary px-5 py-3 text-sm font-medium text-foreground transition hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-primary";
  const rows: Array<{ purpose: Purpose; title: string; text: string }> = [
    { purpose: "analytics", title: "Análise de visitas, fornecida pela Lovable", text: "Mede cliques para entendermos como o site é usado." },
    { purpose: "advertising", title: "Publicidade, fornecida pelo Google", text: "Mede se nossos anúncios levaram a itens na sacola e a compras confirmadas, e usa cookies para isso." },
  ];

  return <div ref={container}>
    {modal && <div aria-hidden className="fixed inset-0 z-[90] bg-ink/45 backdrop-blur-sm" />}
    <div className={modal ? "fixed inset-0 z-[100] grid place-items-center overflow-y-auto p-4" : "fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-5"}>
      <motion.div
        ref={panel}
        tabIndex={-1}
        {...(modal ? { role: "dialog", "aria-modal": true } : { role: "region" })}
        aria-labelledby="cookie-title"
        data-testid="cookie-consent"
        initial={reduced ? false : { opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
        className="mx-auto w-full max-w-lg rounded-[2rem] border border-border bg-card p-6 shadow-2xl outline-hidden sm:p-8"
      >
        <h2 id="cookie-title" className="text-xl font-semibold tracking-tight">{view === "banner" ? t("Sua privacidade") : t("Configurações de cookies")}</h2>
        {view === "banner" ? <>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t("Contamos as visitas sem identificar você. Se aceitar, também medimos cliques e usamos cookies para medir os resultados dos nossos anúncios. Isso nos ajuda a melhorar o site e a medir nossa publicidade.")} <Link to="/privacidade" search={{ lang: language }} className="text-primary underline">{t("Política de privacidade")}</Link></p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button type="button" className={equalButton} onClick={() => answer("denied")}>{t("Rejeitar tudo")}</button>
            <button type="button" className={equalButton} onClick={() => answer("granted")}>{t("Aceitar tudo")}</button>
          </div>
          <button type="button" className="mt-4 w-full text-center text-xs text-muted-foreground underline" onClick={openSettings}>{t("Configurações de cookies")}</button>
        </> : <>
          {gpc && <p role="status" className="mt-3 text-sm text-muted-foreground">{t("O sinal de privacidade do seu navegador está ativo, então estas opções ficam desligadas.")}</p>}
          <ul className="mt-5 space-y-4 text-sm">
            <li className="rounded-2xl border border-border p-4"><p className="font-medium">{t("Necessários")}</p><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t("Sempre ativos: mantêm a sacola e o acesso à conta. Contamos as visitas sem identificar você.")}</p></li>
            {rows.map((row) => <li key={row.purpose} className="rounded-2xl border border-border p-4">
              <label className="flex items-start justify-between gap-4">
                <span><span className="font-medium">{t(row.title)}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{t(row.text)}</span></span>
                <input type="checkbox" role="switch" disabled={gpc} checked={!gpc && switches[row.purpose]} onChange={(event) => setSwitches((prev) => ({ ...prev, [row.purpose]: event.target.checked }))} className="mt-1 size-5 shrink-0 accent-primary" />
              </label>
            </li>)}
          </ul>
          <button type="button" disabled={gpc} className="mt-6 w-full rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50" onClick={save}>{t("Salvar escolhas")}</button>
          {(gpc || !PURPOSES.some((purpose) => readChoice(purpose) === null)) && <button type="button" className="mt-3 w-full text-center text-xs text-muted-foreground underline" onClick={() => setView("closed")}>{t("Fechar")}</button>}
          <p className="mt-4 text-center text-xs"><Link to="/privacidade" search={{ lang: language }} className="text-primary underline">{t("Política de privacidade")}</Link></p>
        </>}
      </motion.div>
    </div>
  </div>;
}

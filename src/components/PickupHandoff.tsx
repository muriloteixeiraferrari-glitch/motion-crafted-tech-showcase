import { useEffect, useRef } from "react";
import { useLanguage } from "./LanguageProvider";

export function PickupHandoff({ url, status }: { url: string | null; status: string | null }) {
  const { t } = useLanguage();
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (!url || status !== "paid" || opened.current === url) return;
    opened.current = url;
    const current = new URL(window.location.href);
    if (current.searchParams.has("pagamento_pedido")) {
      current.searchParams.delete("pagamento_pedido");
      window.history.replaceState(window.history.state, "", `${current.pathname}${current.search}${current.hash}`);
    }
    window.location.assign(url);
  }, [url, status]);
  if (!url || status !== "paid") return null;
  return <div role="status" className="rounded-2xl border border-primary bg-card p-4 text-sm">
    <p>{t("Pagamento confirmado. Combine a retirada pelo WhatsApp Business.")}</p>
    <a href={url} className="mt-3 block rounded-full bg-primary px-4 py-3 text-center font-medium text-primary-foreground">{t("Abrir WhatsApp para combinar retirada")}</a>
    <p className="mt-2 text-xs text-muted-foreground">{t("A mensagem já está pronta. Toque em enviar no WhatsApp.")}</p>
  </div>;
}
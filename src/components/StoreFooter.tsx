import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Mail, MessageCircle } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { CookieSettingsLink } from "./CookieConsent";

export function StoreFooter() {
  const { t, language } = useLanguage();
  const social = [
    { label: "Instagram", href: "https://www.instagram.com/unnixa_ofc/", icon: Instagram },
    { label: "Facebook", href: "https://www.facebook.com/1425602870646771", icon: Facebook },
  ];
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:py-20">
        <div>
          <Link to="/" search={{ lang: language }} className="inline-flex items-center gap-2 text-xl font-semibold"><span aria-hidden className="size-7 rounded-full bg-linear-to-br from-glow-orange via-glow-pink to-glow-blue" />Unnixa</Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-muted">{t("Tecnologia útil para o dia a dia, com compra simples, pagamento seguro e entrega calculada de verdade.")}</p>
          <div className="mt-6 flex gap-3">
            {social.map((item) => <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={`${item.label} Unnixa`} className="grid size-11 place-items-center rounded-full border border-ink-border transition hover:border-primary hover:text-primary"><item.icon className="size-4" /></a>)}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold">{t("Loja")}</h2>
          <ul className="mt-5 space-y-3 text-sm text-ink-muted">
            <li><Link to="/produtos" search={{ lang: language }} className="transition hover:text-primary">{t("Catálogo")}</Link></li>
            <li><Link to="/" hash="em-breve" search={{ lang: language }} className="transition hover:text-primary">{t("Em Breve")}</Link></li>
            <li><Link to="/conta" search={{ lang: language }} className="transition hover:text-primary">{t("Minha conta")}</Link></li>
            <li><Link to="/" hash="sobre" search={{ lang: language }} className="transition hover:text-primary">{t("Sobre a Unnixa")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">{t("Atendimento")}</h2>
          <ul className="mt-5 space-y-3 text-sm text-ink-muted">
            <li><a href="mailto:muriloteixeiraferrari@gmail.com" className="inline-flex items-start gap-2 break-all transition hover:text-primary"><Mail className="mt-0.5 size-4 shrink-0" />muriloteixeiraferrari@gmail.com</a></li>
            <li><a href="https://wa.me/5516992852287" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-primary"><MessageCircle className="size-4" />WhatsApp</a></li>
            <li><Link to="/contato" search={{ lang: language }} className="transition hover:text-primary">{t("Central de contato")}</Link></li>
            <li><Link to="/politicas" search={{ lang: language }} className="transition hover:text-primary">{t("Políticas e informações")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">{t("Pagamento e entrega")}</h2>
          <ul className="mt-5 space-y-3 text-sm text-ink-muted">
            <li>{t("Pix com QR Code e copia e cola")}</li>
            <li>{t("Crédito em até 12x ou débito")}</li>
            <li>{t("Pagamento pelo Mercado Pago")}</li>
            <li>{t("Frete calculado pelo Melhor Envio")}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <span>{t("© 2026 Unnixa Tecnologia. Todos os direitos reservados.")}</span>
          <span className="flex flex-wrap gap-x-5 gap-y-2"><Link to="/privacidade" search={{ lang: language }} className="transition hover:text-primary">{t("Política de privacidade")}</Link><CookieSettingsLink label={t("Configurações de cookies")} className="transition hover:text-primary" /></span>
        </div>
      </div>
    </footer>
  );
}

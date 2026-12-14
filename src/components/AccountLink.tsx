import { useLanguage } from "@/components/LanguageProvider";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/hooks/use-auth";

export function AccountLink() {
  const { t } = useLanguage();
  const { user, ready } = useAuth();
  if (!ready) return null;
  const cls = "rounded-full border border-border bg-background/40 px-4 py-2 text-sm backdrop-blur-md transition hover:bg-background/70";
  return user ? <Link to="/conta" className={cls}>{t("Minha conta")}</Link> : <Link to="/entrar" className={cls}>{t("Entrar")}</Link>;
}

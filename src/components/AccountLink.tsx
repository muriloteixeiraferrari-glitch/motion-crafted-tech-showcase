import { useLanguage } from "@/components/LanguageProvider";
import { Link } from "@tanstack/react-router";
import { UserRound } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export function AccountLink() {
  const { t, language } = useLanguage();
  const { user, ready } = useAuth();
  if (!ready) return <span className="size-10 shrink-0 rounded-full border border-border bg-secondary/60" aria-hidden />;
  const label = user ? t("Minha conta") : t("Entrar");
  return <Link to={user ? "/conta" : "/entrar"} search={{ lang: language }} aria-label={label} title={label} className="product-glass-control flex size-10 shrink-0 items-center justify-center rounded-full"><UserRound className="size-4" aria-hidden /></Link>;
}

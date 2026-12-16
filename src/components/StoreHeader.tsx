import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, Search, X } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { AccountLink } from "./AccountLink";
import { BagTrigger } from "./ShopProvider";

export function StoreHeader() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const reduced = useReducedMotion();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [pathname]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    void navigate({ to: "/produtos", search: { q, lang: language } });
    setMenuOpen(false);
    setSearchOpen(false);
  }

  const links = [
    { to: "/produtos" as const, label: t("Produtos") },
    { to: "/" as const, hash: "em-breve", label: t("Em Breve") },
    { to: "/" as const, hash: "beneficios", label: t("Benefícios") },
    { to: "/" as const, hash: "sobre", label: t("Sobre") },
    { to: "/contato" as const, label: t("Contato") },
  ];

  const searchForm = (mobile: boolean) => (
    <form onSubmit={submitSearch} role="search" className={mobile ? "relative w-full" : "relative hidden lg:block"}>
      <label htmlFor={mobile ? "mobile-store-search" : "desktop-store-search"} className="sr-only">{t("Buscar produtos")}</label>
      <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        id={mobile ? "mobile-store-search" : "desktop-store-search"}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("Buscar produtos")}
        className="h-10 w-full rounded-full border border-border bg-background/70 pl-10 pr-4 text-sm text-foreground outline-hidden transition placeholder:text-muted-foreground focus:border-primary focus:bg-card lg:w-40 xl:w-52"
      />
    </form>
  );

  return (
    <header className={`store-header fixed inset-x-3 top-3 z-40 mx-auto max-w-7xl rounded-[1.5rem] border border-border px-3 sm:px-4 ${scrolled ? "is-scrolled" : ""}`}>
      <div className="flex h-16 items-center gap-2">
        <Link to="/" search={{ lang: language }} className="flex shrink-0 items-center gap-2 rounded-full px-1 font-semibold tracking-tight" aria-label="Unnixa — início">
          <span aria-hidden className="size-6 rounded-full bg-linear-to-br from-glow-orange via-glow-pink to-glow-blue" />
          <span className="text-lg">Unnixa</span>
        </Link>
        <nav aria-label={t("Navegação principal")} className="mx-auto hidden items-center gap-5 lg:flex xl:gap-7">
          {links.map((link) => <Link key={link.label} to={link.to} {...(link.hash ? { hash: link.hash } : {})} search={{ lang: language }} className="text-sm text-muted-foreground transition hover:text-foreground">{link.label}</Link>)}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-0">
          {searchForm(false)}
          <button type="button" aria-label={t("Buscar produtos")} aria-expanded={searchOpen} onClick={() => { setSearchOpen(!searchOpen); setMenuOpen(false); }} className="product-glass-control grid size-10 place-items-center rounded-full lg:hidden"><Search className="size-4" /></button>
          <div className="hidden sm:block"><LanguageSwitcher /></div>
          <AccountLink />
          <BagTrigger />
          <button type="button" aria-label={menuOpen ? t("Fechar menu") : t("Abrir menu")} aria-expanded={menuOpen} onClick={() => { setMenuOpen(!menuOpen); setSearchOpen(false); }} className="product-glass-control grid size-10 place-items-center rounded-full lg:hidden">{menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}</button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {searchOpen && <motion.div initial={reduced ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden lg:hidden"><div className="flex items-center gap-2 pb-3">{searchForm(true)}<LanguageSwitcher /></div></motion.div>}
        {menuOpen && <motion.nav aria-label={t("Menu móvel")} initial={reduced ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden lg:hidden">
          <div className="grid gap-1 border-t border-border py-3">
            {links.map((link) => <Link key={link.label} to={link.to} {...(link.hash ? { hash: link.hash } : {})} search={{ lang: language }} onClick={() => setMenuOpen(false)} className="rounded-2xl px-4 py-3 text-base font-medium transition hover:bg-secondary">{link.label}</Link>)}
          </div>
        </motion.nav>}
      </AnimatePresence>
    </header>
  );
}

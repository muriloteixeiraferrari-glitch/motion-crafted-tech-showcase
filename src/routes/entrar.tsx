import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { useShop } from "@/components/ShopProvider";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/entrar")({
  staticData: { sitemap: false },
  validateSearch: z.object({ voltar: z.literal("sacola").optional().catch(undefined), criar: z.boolean().optional().catch(undefined) }),
  head: () => ({ meta: [
    { title: "Entrar — Unnixa" }, { name: "description", content: "Entre ou crie sua conta na Unnixa." },
    { property: "og:title", content: "Entrar — Unnixa" }, { property: "og:description", content: "Entre ou crie sua conta na Unnixa." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: EntrarPage,
});

const input = "mt-2 block w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-hidden transition focus:border-primary";
const btn = "min-h-12 w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:-translate-y-0.5 disabled:opacity-50";

function EntrarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { voltar, criar } = Route.useSearch();
  const { setBagOpen } = useShop();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">(criar ? "signup" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => { if (!user) return; if (voltar) { setBagOpen(true); void navigate({ to: "/", replace: true }); } else void navigate({ to: "/conta", replace: true }); }, [user, navigate, voltar, setBagOpen]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null); setNotice(null);
    try {
      if (mode === "login") {
        const { error: e } = await supabase.auth.signInWithPassword({ email, password });
        if (e) setError(e.message.includes("not confirmed") ? "Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada." : "E-mail ou senha incorretos.");
      } else if (mode === "signup") {
        const { data, error: e } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/conta", data: { full_name: name } } });
        if (e) setError(e.message.toLowerCase().includes("password") ? "A senha precisa ter pelo menos 6 caracteres e não pode ser fácil de adivinhar." : "Não consegui criar a conta. Confira o e-mail.");
        else if (!data.session) setNotice(`Enviamos um link de confirmação para ${email}. Clique nele para ativar sua conta.`);
      } else {
        const { error: e } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/redefinir-senha" });
        if (e) setError("Não consegui enviar o e-mail agora. Tente de novo.");
        else setNotice(`Se ${email} tiver conta, enviamos um link para criar uma nova senha.`);
      }
    } finally { setBusy(false); }
  }

  const title = mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Esqueci minha senha";
  return <main className="flex min-h-[75vh] items-center justify-center bg-background px-4 py-14 text-foreground">
    <div className="premium-surface w-full max-w-md rounded-[2rem] border border-border p-7 sm:p-9">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Conta Unnixa</p>
      <h1 className="mt-3 text-3xl font-semibold">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Consulte pedidos e deixe seu endereço pronto para a próxima compra.</p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        {mode === "signup" && <label className="block text-xs text-muted-foreground">Nome completo<input className={input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} autoComplete="name" /></label>}
        <label className="block text-xs text-muted-foreground">E-mail<input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        {mode !== "forgot" && <label className="block text-xs text-muted-foreground">Senha<input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
        <button className={btn} disabled={busy}>{busy ? "Aguarde…" : mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar link"}</button>
      </form>
      <div className="mt-5 space-y-2 text-center text-sm text-muted-foreground">
        {mode === "login" && <><button className="underline" onClick={() => setMode("forgot")}>Esqueci minha senha</button><p>Não tem conta? <button className="text-primary underline" onClick={() => setMode("signup")}>Criar conta</button></p></>}
        {mode !== "login" && <button className="text-primary underline" onClick={() => setMode("login")}>Voltar para entrar</button>}
      </div>
    </div>
  </main>;
}

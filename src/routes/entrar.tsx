import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/entrar")({
  head: () => ({ meta: [
    { title: "Entrar — Unnixa" }, { name: "description", content: "Entre ou crie sua conta na Unnixa." },
    { property: "og:title", content: "Entrar — Unnixa" }, { property: "og:description", content: "Entre ou crie sua conta na Unnixa." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: EntrarPage,
});

const input = "mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground";
const btn = "w-full rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50";

function EntrarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => { if (user) navigate({ to: "/conta", replace: true }); }, [user, navigate]);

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
  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16 text-foreground">
    <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-7">
      <Link to="/" className="text-sm text-muted-foreground">← Unnixa</Link>
      <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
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

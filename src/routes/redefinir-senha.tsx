import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/redefinir-senha")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Nova senha — Unnixa" }, { name: "description", content: "Crie uma nova senha para sua conta Unnixa." },
    { property: "og:title", content: "Nova senha — Unnixa" }, { property: "og:description", content: "Crie uma nova senha para sua conta Unnixa." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(null);
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) setError("O link expirou ou a senha é fraca. Peça um novo link em Entrar → Esqueci minha senha.");
    else navigate({ to: "/conta", replace: true });
  }
  return <main className="flex min-h-[75vh] items-center justify-center bg-background px-4 py-14 text-foreground">
    <form onSubmit={submit} className="premium-surface w-full max-w-md space-y-4 rounded-[2rem] border border-border p-7 sm:p-9">
      <h1 className="text-2xl font-semibold">Criar nova senha</h1>
      <label className="block text-xs text-muted-foreground">Nova senha<input type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground" /></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button disabled={busy} className="w-full rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50">{busy ? "Salvando…" : "Salvar nova senha"}</button>
    </form>
  </main>;
}

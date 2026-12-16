import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getMyOrders } from "@/lib/account.functions";
import { profileSchema, type Profile } from "@/lib/account";
import { formatBRL } from "@/lib/catalog";
import { CancellationRequest } from "@/components/CancellationRequest";
import { getStoreAccess } from "@/lib/operations.functions";
import { usePostalCode } from "@/hooks/use-postal-code";
import { orderStatusLabel, shippingStatusLabel } from "@/lib/operations";

export const Route = createFileRoute("/_authenticated/conta")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Minha conta — Unnixa" }, { name: "description", content: "Seus dados e pedidos na Unnixa." },
    { property: "og:title", content: "Minha conta — Unnixa" }, { property: "og:description", content: "Seus dados e pedidos na Unnixa." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: ContaPage,
});

const fields: Array<{ key: keyof Profile; label: string; max: number; wide?: boolean }> = [
  { key: "full_name", label: "Nome completo", max: 100, wide: true }, { key: "phone", label: "Telefone com DDD", max: 20 },
  { key: "postal_code", label: "CEP", max: 9 }, { key: "street", label: "Rua", max: 120, wide: true },
  { key: "street_number", label: "Número", max: 15 }, { key: "complement", label: "Complemento", max: 100 },
  { key: "neighborhood", label: "Bairro", max: 100 }, { key: "city", label: "Cidade", max: 100 }, { key: "state", label: "Estado (UF)", max: 2 },
];

function ContaPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchOrders = useServerFn(getMyOrders);
  const fetchAccess = useServerFn(getStoreAccess);
  const accessQuery = useQuery({ queryKey: ["store-access"], queryFn: () => fetchAccess() });
  const userQuery = useQuery({ queryKey: ["me"], queryFn: async () => (await supabase.auth.getUser()).data.user });
  const profileQuery = useQuery({ queryKey: ["profile"], queryFn: async () => {
    const { data, error } = await supabase.from("profiles").select("full_name, phone, postal_code, street, street_number, complement, neighborhood, city, state").maybeSingle();
    if (error) throw error;
    return data;
  } });
  const ordersQuery = useQuery({ queryKey: ["my-orders"], queryFn: () => fetchOrders(), refetchInterval: 60000 });
  const [form, setForm] = useState<Profile | null>(null);
  const cepInput = useRef<HTMLInputElement>(null);
  const numberInput = useRef<HTMLInputElement>(null);
  const postal = usePostalCode((found) => {
    setForm((prev) => prev ? { ...prev, ...found } : prev);
    setSaved(false);
    if (document.activeElement === cepInput.current && found.street && found.neighborhood) numberInput.current?.focus();
  });
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (profileQuery.data && !form) setForm(profileQuery.data); }, [profileQuery.data, form]);
  const save = useMutation({
    mutationFn: async (values: Profile) => {
      const user = userQuery.data;
      if (!user) throw new Error("no user");
      const { error } = await supabase.from("profiles").update({ ...values, updated_at: new Date().toISOString() }).eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => { setSaved(true); queryClient.invalidateQueries({ queryKey: ["profile"] }); },
  });
  function submit(event: FormEvent) { event.preventDefault(); if (!form) return; setSaved(false); save.mutate(profileSchema.parse(form)); }
  async function signOut() {
    await queryClient.cancelQueries(); queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/entrar", replace: true });
  }
  return <main className="mx-auto min-h-[75vh] max-w-4xl bg-background px-5 py-10 text-foreground sm:px-6">
    <div className="flex items-center justify-between gap-3"><Link to="/" className="text-sm text-muted-foreground">← Voltar à loja</Link><button onClick={signOut} className="rounded-full border border-border px-4 py-2 text-sm">Sair</button></div>
    <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Área do cliente</p>
    <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">Minha conta</h1>
    {accessQuery.data && <Link to="/loja" className="mt-4 inline-block rounded-full bg-primary px-5 py-3 text-sm text-primary-foreground">Abrir painel da loja</Link>}
    <p className="mt-1 text-sm text-muted-foreground">{userQuery.data?.email}</p>
    <section className="premium-surface mt-8 rounded-[2rem] border border-border p-6 sm:p-8">
      <h2 className="text-lg font-semibold">Meus dados e endereço</h2>
      <p className="text-sm text-muted-foreground">Usamos estes dados para preencher a entrega automaticamente.</p>
      {!form ? <p className="mt-4 text-sm text-muted-foreground">Carregando…</p> : <form onSubmit={submit} className="mt-5 grid grid-cols-2 gap-3">
        {fields.map((f) => <label key={f.key} className={`block min-w-0 text-xs text-muted-foreground ${f.wide ? "col-span-2" : ""}`}>{f.label}<input ref={f.key === "postal_code" ? cepInput : f.key === "street_number" ? numberInput : undefined} inputMode={f.key === "postal_code" ? "numeric" : undefined} value={form[f.key]} maxLength={f.max} onChange={(e) => { setSaved(false); setForm({ ...form, [f.key]: e.target.value }); if (f.key === "postal_code") void postal.lookup(e.target.value); }} className="mt-1 block w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground" /></label>)}
        {(postal.loading || postal.message) && <p role="status" className="col-span-2 text-xs text-muted-foreground">{postal.loading ? "Consultando CEP…" : postal.message}</p>}
        <div className="col-span-2 flex items-center gap-3"><button disabled={save.isPending || postal.loading} className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50">{save.isPending ? "Salvando…" : "Salvar dados"}</button>{saved && <span role="status" className="text-sm text-primary">Dados salvos.</span>}{save.isError && <span role="alert" className="text-sm text-destructive">Não consegui salvar.</span>}</div>
      </form>}
    </section>
    <section className="premium-surface mt-8 rounded-[2rem] border border-border p-6 sm:p-8">
      <h2 className="text-lg font-semibold">Meus pedidos</h2>
      {ordersQuery.isError ? <p role="alert" className="mt-4 text-sm text-destructive">Não foi possível carregar os pedidos. Tente atualizar a página.</p> : ordersQuery.isPending ? <p className="mt-4 text-sm text-muted-foreground">Carregando…</p> : !ordersQuery.data?.length ? <p className="mt-4 text-sm text-muted-foreground">Você ainda não fez pedidos com esta conta.</p> :
        <ul className="mt-4 space-y-3">{ordersQuery.data.map((o) => <li key={o.id} className="rounded-2xl border border-border p-4"><div className="flex justify-between gap-3"><strong>{o.orderCode}</strong><span>{formatBRL(o.totalCents)}</span></div><p className="text-sm text-muted-foreground">{new Date(o.createdAt).toLocaleDateString("pt-BR")} · {orderStatusLabel[o.status] ?? "Situação em análise"}</p><p className="text-sm">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>{o.shippingStatus && <p className="mt-2 text-sm text-primary">{shippingStatusLabel[o.shippingStatus] ?? "Envio atualizado pela transportadora"}</p>}{o.trackingCode && <p className="text-sm">Rastreio: <strong>{o.trackingCode}</strong></p>}{o.trackingCheckedAt && <p className="text-xs text-muted-foreground">Atualizado em {new Date(o.trackingCheckedAt).toLocaleString("pt-BR")}</p>}{o.cancellationRequestedAt && <p className="mt-2 text-sm text-muted-foreground">{o.cancelledAt ? "Cancelamento concluído pela loja." : "Cancelamento solicitado; aguardando análise da loja."} {o.refundRecordedAt ? "Conferência de devolução registrada pela loja." : "Eventual devolução do Pix será combinada com a loja."}</p>}{!o.cancellationRequestedAt && !o.cancelledAt && <CancellationRequest orderId={o.id} />}</li>)}</ul>}
    </section>
  </main>;
}

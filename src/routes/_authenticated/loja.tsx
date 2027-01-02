import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery, useQueryClient, queryOptions } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { useState } from "react";
import { getStoreOrders, actOnOrder, syncStoreTracking } from "@/lib/operations.functions";
import { StoreStockPanel } from "@/components/StoreStockPanel";
import { ProductAvailabilityPanel } from "@/components/ProductAvailabilityPanel";
import { WhatsAppPanel, whatsappPanelOptions } from "@/components/WhatsAppPanel";
import { ReservationsPanel, reservationsOptions } from "@/components/ReservationsPanel";
import { formatBRL } from "@/lib/catalog";
import { formatAddress } from "@/lib/checkout";
import { orderStatusLabel, shippingStatusLabel, canSubmitShipping } from "@/lib/operations";

const ordersOptions = (archived: boolean) => queryOptions({ queryKey: ["store-orders", archived], queryFn: () => getStoreOrders({ data: { archived } }) });
export const Route = createFileRoute("/_authenticated/loja")({
  staticData: { sitemap: false },
  validateSearch: z.object({ archived: z.boolean().optional(), reservas: z.number().optional() }),
  loaderDeps: ({ search }) => ({ archived: search.archived === true, reservas: Math.max(0, Math.floor(search.reservas ?? 0)) }),
  loader: async ({ context, deps }) => { await Promise.all([context.queryClient.ensureQueryData(ordersOptions(deps.archived)), context.queryClient.ensureQueryData(whatsappPanelOptions()), context.queryClient.ensureQueryData(reservationsOptions(deps.reservas))]); },
  head: () => ({ meta: [{ title: "Painel da loja — Unnixa" }, { name: "description", content: "Pedidos, Pix, cancelamentos e acompanhamento de envios da Unnixa." }, { property: "og:title", content: "Painel da loja — Unnixa" }, { property: "og:description", content: "Operação privada da loja Unnixa." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  errorComponent: () => <main className="mx-auto max-w-xl p-8"><h1 className="text-2xl">Acesso exclusivo do lojista</h1><p className="mt-3 text-muted-foreground">Entre com a conta autorizada para consultar os pedidos. Se já entrou, tente atualizar a página.</p><Link to="/conta" className="mt-5 inline-block text-primary">Voltar à minha conta</Link></main>,
  notFoundComponent: () => <p>Página não encontrada.</p>,
  component: StorePage,
});

type Action = "mp_refund" | "confirm_payment" | "cancel" | "record_refund" | "retry_shipping" | "archive" | "restore" | "delete";
const actionLabel: Record<Action, string> = { mp_refund: "Devolver Pix pelo Mercado Pago", confirm_payment: "Confirmar Pix conferido no banco", cancel: "Cancelar pedido", archive: "Arquivar pedido", delete: "Apagar pedido de vez", restore: "Restaurar pedido", record_refund: "Registrar Pix devolvido", retry_shipping: "Tentar envio ao carrinho" };
const actionWarning: Record<Action, string> = {
  mp_refund: "Quero devolver o valor total deste Pix ao cliente pelo Mercado Pago. Isso devolve dinheiro de verdade e não pode ser desfeito.",
  delete: "Quero apagar este pedido para sempre, com itens e histórico. Ele some de todas as listas e não pode ser recuperado. Isso não devolve Pix nem cancela etiqueta.",
  archive: "Quero tirar este pedido da lista principal, sem cancelar a compra, apagar o histórico ou alterar o Melhor Envio. Posso restaurá-lo em Arquivados.",
  restore: "Quero devolver este pedido à lista principal, mantendo sua situação atual.",
  confirm_payment: "Conferi no meu banco que o Pix correto deste pedido caiu. O comprovante sozinho não confirma pagamento.",
  cancel: "Conferi a etapa do envio. Se existe etiqueta no Melhor Envio, vou cancelá-la lá; o site não a cancela nem devolve dinheiro.",
  record_refund: "Já devolvi o Pix pelo meu banco, ou conferi que não houve pagamento a devolver. Este botão apenas registra a conferência.",
  retry_shipping: "Conferi que este pedido ainda não tem envio no Melhor Envio. Não vou pagar a etiqueta automaticamente.",
};
function StorePage() {
  const archived = Route.useSearch().archived === true;
  const reservationPage = Math.max(0, Math.floor(Route.useSearch().reservas ?? 0));
  const navigate = Route.useNavigate();
  const { data: orders } = useSuspenseQuery(ordersOptions(archived));
  const queryClient = useQueryClient();
  const act = useServerFn(actOnOrder), sync = useServerFn(syncStoreTracking);
  const [selection, setSelection] = useState<{ orderId: string; action: Action } | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const mutation = useMutation({ mutationFn: act, onSuccess: () => { setSelection(null); setAcknowledged(false); queryClient.invalidateQueries({ queryKey: ["store-orders"] }); queryClient.invalidateQueries({ queryKey: ["my-orders"] }); } });
  const refresh = useMutation({ mutationFn: sync, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["store-orders"] }); queryClient.invalidateQueries({ queryKey: ["my-orders"] }); } });
  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-10 text-foreground">
    <Link to="/conta" className="text-sm text-muted-foreground">← Minha conta</Link>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs uppercase tracking-widest text-primary">Unnixa · área privada</p><h1 className="mt-2 text-3xl font-semibold">Painel da loja</h1></div><button onClick={() => refresh.mutate({})} disabled={refresh.isPending} className="rounded-full border border-border px-5 py-3 text-sm disabled:opacity-50">{refresh.isPending ? "Atualizando…" : "Atualizar acompanhamento"}</button></div>
    <section className="mt-6 premium-surface rounded-[1.75rem] border border-border p-5"><h2 className="font-semibold">Sua operação, sem adivinhação</h2><p className="mt-2 text-sm text-muted-foreground">Pedidos com Pix do Mercado Pago são confirmados sozinhos e vão direto ao carrinho do Melhor Envio. Só confira no banco os pedidos marcados como Pix manual. A etiqueta continua sendo paga e impressa no Melhor Envio. Acompanhamento consulta a situação real da etiqueta; não mostra uma localização inventada.</p><p className="mt-2 text-sm text-muted-foreground">Acompanhamento automático a cada hora. Para consultar agora, use Atualizar acompanhamento.</p><p className="mt-2 text-sm text-muted-foreground">WhatsApp Business conectado: confira a ativação abaixo. Pix automático conectado ao Mercado Pago.</p><a href="https://melhorenvio.com.br" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-primary underline">Abrir Melhor Envio para pagar e imprimir</a></section>
    <StoreStockPanel />
    <ProductAvailabilityPanel />
    <WhatsAppPanel />
    <ReservationsPanel page={reservationPage} onPage={(page) => { void navigate({ to: ".", search: (prev) => ({ ...prev, reservas: page }) }); }} />
    <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[
      ["Pedidos recentes", orders.length], ["Conferir Pix", orders.filter((o) => o.status === "payment_reported" && !o.cancelled_at).length], ["Cancelamentos", orders.filter((o) => o.cancellation_requested_at && !o.cancelled_at).length], ["Problemas de envio", orders.filter((o) => o.shipping_cart_error || o.tracking_error).length],
    ].map(([label, count]) => <div key={label} className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold">{count}</p></div>)}</div>
    {refresh.isSuccess && <p role="status" className="mt-3 text-sm text-primary">Consulta concluída: {refresh.data.checked} envio(s).</p>}
    {(refresh.isError || mutation.isError) && <p role="alert" className="mt-3 text-sm text-destructive">{refresh.error?.message ?? mutation.error?.message}</p>}
    {selection && <form onSubmit={(e) => { e.preventDefault(); if (acknowledged) mutation.mutate({ data: { orderId: selection.orderId, action: selection.action === "mp_refund" ? "record_refund" : selection.action, acknowledged: true } }); }} className="mt-5 rounded-3xl border border-primary bg-card p-5"><h2 className="font-semibold">{actionLabel[selection.action]}</h2><label className="mt-3 flex items-start gap-3 text-sm"><input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} className="mt-1" />{actionWarning[selection.action]}</label><div className="mt-4 flex gap-3"><button disabled={!acknowledged || mutation.isPending} className="rounded-full bg-primary px-5 py-2 text-sm text-primary-foreground disabled:opacity-50">Confirmar ação</button><button type="button" onClick={() => setSelection(null)} className="text-sm text-muted-foreground">Voltar</button></div></form>}
    <nav aria-label="Lista de pedidos" className="mt-6 flex gap-3"><Link to="/loja" search={{ archived: false }} className={`rounded-full border px-5 py-2 text-sm ${!archived ? "border-primary text-primary" : "border-border"}`}>Pedidos ativos</Link><Link to="/loja" search={{ archived: true }} className={`rounded-full border px-5 py-2 text-sm ${archived ? "border-primary text-primary" : "border-border"}`}>Arquivados</Link></nav>
    <section className="mt-7 space-y-4"><h2 className="text-xl font-semibold">{archived ? "Pedidos arquivados" : "Pedidos recentes"}</h2><p className="text-xs text-muted-foreground">Até 100 pedidos mais recentes. Devoluções e cancelamentos de etiquetas continuam manuais.</p>
      {!orders.length && <p className="rounded-3xl border border-border p-6 text-muted-foreground">Nenhum pedido registrado.</p>}
      {orders.map((o) => <article key={o.id} className="premium-surface rounded-[1.75rem] border border-border p-5 sm:p-6"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{o.order_code} · {o.customer_name}</h3><strong>{formatBRL(o.total_cents)}</strong></div><p className="mt-2 text-sm text-primary">{orderStatusLabel[o.status] ?? "Situação em análise"}</p><p className="text-sm text-muted-foreground">{new Date(o.created_at).toLocaleString("pt-BR")} · {o.customer_phone}</p><p className="mt-3 text-sm">{o.order_items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}</p>{o.delivery_quotes && <p className="mt-2 text-sm text-muted-foreground">{formatAddress(o.delivery_quotes)} · {o.delivery_quotes.shipping_carrier} {o.delivery_quotes.shipping_service}</p>}
        <p className="mt-3 text-sm">Envio: {o.shipping_status ? shippingStatusLabel[o.shipping_status] ?? "Situação atualizada pelo Melhor Envio" : o.shipping_cart_id ? "No Melhor Envio; pague e imprima a etiqueta" : "Ainda não enviado ao carrinho"}</p>{o.tracking_code && <p className="text-sm">Código de rastreio: <strong>{o.tracking_code}</strong></p>}{o.tracking_checked_at && <p className="text-xs text-muted-foreground">Consultado em {new Date(o.tracking_checked_at).toLocaleString("pt-BR")}</p>}
        <p className="mt-2 text-xs text-muted-foreground">{o.mp_payment_id ? `Mercado Pago: ${o.mp_payment_status === "approved" ? "Pix recebido e confirmado automaticamente" : o.mp_payment_status === "refunded" ? "Pix devolvido" : o.mp_payment_status === "pending" ? "aguardando o cliente pagar" : o.mp_payment_status ?? "em análise"}` : o.mp_error ? "Mercado Pago não gerou o Pix; o cliente viu o Pix manual. Confira no banco." : "Pix manual (sem Mercado Pago)"}</p>{o.shipping_cart_error && <p className="mt-2 text-sm text-destructive">Não foi possível enviar ao carrinho. Confira o pedido no Melhor Envio antes de tentar novamente.</p>}{o.tracking_error && <p className="text-sm text-muted-foreground">Acompanhamento ainda indisponível. Nenhum estado de entrega foi presumido.</p>}
        {o.cancellation_requested_at && <div className="mt-3 rounded-2xl border border-border p-3 text-sm"><strong>{o.cancelled_at ? "Cancelamento concluído" : "Cancelamento solicitado"}</strong><p>{o.cancellation_reason}</p><p className="mt-1 text-muted-foreground">{o.refund_recorded_at ? "Conferência de devolução registrada pela loja" : "Conferir no banco se há Pix a devolver"}</p></div>}
        <div className="mt-4 flex flex-wrap gap-2">{([
          !o.cancelled_at && !o.cancellation_requested_at && ["awaiting_payment", "payment_reported"].includes(o.status) ? "confirm_payment" : null,
          !o.cancelled_at && o.status !== "cancelled" ? "cancel" : null,
          o.archived_at ? "restore" : "archive",
          o.archived_at ? "delete" : null,
          o.cancelled_at && !o.refund_recorded_at ? (o.mp_payment_status === "approved" ? "mp_refund" : "record_refund") : null,
          canSubmitShipping(o) ? "retry_shipping" : null,
        ] as Array<Action | null>).map((action) => action && <button key={action} onClick={() => { mutation.reset(); setAcknowledged(false); setSelection({ orderId: o.id, action }); }} className="rounded-full border border-border px-4 py-2 text-xs">{action === "cancel" && <span aria-hidden="true">× </span>}{actionLabel[action]}</button>)}</div>
        {!!o.order_events.length && <details className="mt-4 text-xs text-muted-foreground"><summary>Histórico do pedido</summary><ul className="mt-2 space-y-1">{o.order_events.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).map((event, index) => <li key={index}>{new Date(event.created_at).toLocaleString("pt-BR")} · {event.kind === "created" ? "Pedido criado" : event.kind === "cancellation_requested" ? "Cancelamento solicitado" : event.kind === "refund_recorded" ? "Conferência de devolução registrada" : event.kind.startsWith("shipping:") ? shippingStatusLabel[event.kind.slice(9)] ?? "Envio atualizado" : orderStatusLabel[event.kind] ?? "Pedido atualizado"}</li>)}</ul></details>}
      </article>)}
    </section>
  </main>;
}
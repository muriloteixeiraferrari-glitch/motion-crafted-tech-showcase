import { useState } from "react";
import { queryOptions, useSuspenseQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { X } from "lucide-react";
import { getReservations, actOnReservation, deleteReservation } from "@/lib/reservations.functions";
import { arrivalMessage, reservationPaid, canShipReservation, canUpdateReservationProgress } from "@/lib/coming-soon";
import { formatBRL } from "@/lib/catalog";
import { shippingPackages } from "@/lib/shipping";

export const reservationsOptions = (page = 0) => queryOptions({ queryKey: ["store-reservations", page], queryFn: () => getReservations({ data: { page } }) });
export function ReservationsPanel({ page, onPage }: { page: number; onPage: (page: number) => void }) {
  const { data } = useSuspenseQuery(reservationsOptions(page));
  const qc = useQueryClient();
  const act = useServerFn(actOnReservation);
  const mutation = useMutation({ mutationFn: act, onSuccess: () => qc.invalidateQueries({ queryKey: ["store-reservations"] }) });
  const [ack, setAck] = useState<string | null>(null);
  const [deleteAck, setDeleteAck] = useState<string | null>(null);
  const remove = useServerFn(deleteReservation);
  const deletion = useMutation({ mutationFn: remove, onSuccess: async () => {
    setDeleteAck(null);
    await qc.invalidateQueries({ queryKey: ["store-reservations"] });
  } });
  const labels: Record<string, string> = { awaiting_payment: "Aguardando Pix", reserved: "Pix confirmado · aguardando chegada", ready: "Produto chegou", notified: "Aviso registrado pelo lojista", label_sending: "Preparando envio", label_created: "No carrinho do Melhor Envio", label_failed: "Envio recusado", label_unknown: "Envio incerto · conferir no Melhor Envio", cancelled: "Cancelada" };
  return <section className="mt-6 space-y-4 rounded-3xl border border-border bg-card p-5">
    <h2 className="text-xl font-semibold">Reservas · Em Breve</h2>
    <p className="text-sm text-muted-foreground">Pix da reserva é só do produto. Quando chegar, confirme a chegada, combine e receba o frete do cliente. Preparar envio envia ao carrinho do Melhor Envio; pagar e imprimir a etiqueta continua manual.</p>
    <p className="text-xs text-muted-foreground">Avisar no WhatsApp abre uma mensagem para você enviar; não confirma envio sozinho. Avisos automáticos dependem de um modelo de chegada aprovado pela Meta.</p>
    {!data.rows.length && <p className="text-muted-foreground">Nenhuma reserva nesta página.</p>}
    {data.rows.map(r => {
      const paid = reservationPaid(r);
      const pack = shippingPackages[r.product_id];
      const phone = r.customer_phone.startsWith("55") ? r.customer_phone : `55${r.customer_phone}`;
      return <article key={r.id} className="rounded-2xl border border-border p-4" data-testid="store-reservation">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2"><div className="min-w-0"><h3 className="font-semibold">{r.quantity}× {r.product_name}</h3><strong>{formatBRL(r.unit_price_cents * r.quantity)}</strong></div><button type="button" aria-label={`Excluir reserva de ${r.product_name} · ${r.customer_name}`} title="Excluir reserva" disabled={mutation.isPending || deletion.isPending} onClick={() => { deletion.reset(); setDeleteAck(r.id); }} className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-destructive hover:text-destructive disabled:opacity-40"><X className="size-4" aria-hidden="true" /></button></div>
        {deleteAck === r.id && <div className="mt-3 rounded-xl border border-destructive p-3"><p className="text-sm">Excluir a reserva de {r.product_name} para {r.customer_name}? O registro será apagado para sempre. Isso não devolve pagamentos, não cancela etiquetas e não remove o produto da loja.</p><div className="mt-3 flex flex-wrap gap-3"><button type="button" disabled={mutation.isPending || deletion.isPending} onClick={() => deletion.mutate({ data: { reservationId: r.id, acknowledged: true } })} className="min-h-11 text-sm text-destructive disabled:opacity-40">{deletion.isPending ? "Excluindo reserva…" : "Excluir reserva definitivamente"}</button><button type="button" disabled={deletion.isPending} onClick={() => setDeleteAck(null)} className="min-h-11 text-sm text-muted-foreground">Manter reserva</button></div></div>}
        <p className="mt-1 text-sm text-primary">{r.mp_payment_status === "refunded" || r.mp_payment_status === "charged_back" ? "Pagamento devolvido ou contestado · não enviar" : labels[r.status] ?? "Em análise"}</p>
        <p className="mt-2 text-sm">{r.customer_name} · {r.customer_phone}</p>
        <p className="text-sm text-muted-foreground">{r.street}, {r.street_number} {r.complement} · {r.neighborhood}, {r.city}-{r.state} · CEP {r.postal_code}</p>
        <p className="mt-1 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString("pt-BR")} · {r.customer_email}</p>
        {r.shipping_cart_id && <p className="mt-2 text-sm">Envio {r.shipping_cart_id} · pague e imprima no Melhor Envio.</p>}
        {r.shipping_error && <p className="mt-2 text-sm text-destructive">Há uma pendência no envio. Confira o Melhor Envio antes de repetir.</p>}
        {!pack && <p className="mt-2 text-xs text-muted-foreground">Etiqueta bloqueada: faltam peso e medidas do pacote deste produto.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {paid && canUpdateReservationProgress(r, "mark_arrived") && <button disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { reservationId: r.id, action: "mark_arrived" } })} className="rounded-full border border-border px-4 py-2 text-sm">Confirmar que chegou</button>}
          {paid && r.arrived_at && r.whatsapp_consent && <a href={`https://wa.me/${phone}?text=${encodeURIComponent(arrivalMessage(r.customer_name, r.product_name))}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-border px-4 py-2 text-sm">Avisar chegada no WhatsApp</a>}
          {paid && canUpdateReservationProgress(r, "mark_notified") && r.arrived_at && r.whatsapp_consent && !r.notified_at && <button disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { reservationId: r.id, action: "mark_notified" } })} className="rounded-full border border-border px-4 py-2 text-sm">Já enviei o aviso</button>}
          {paid && !r.whatsapp_consent && <span className="text-xs text-muted-foreground">Cliente não autorizou aviso por WhatsApp.</span>}
          {!r.shipping_cart_id && <button disabled={!pack || !canShipReservation(r) || mutation.isPending} onClick={() => setAck(r.id)} className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-40">Criar etiqueta Melhor Envio</button>}
        </div>
        {ack === r.id && <div className="mt-3 rounded-xl border border-primary p-3"><p className="text-sm">Confirme que o produto chegou e que o frete foi combinado e recebido. Isso prepara o carrinho, sem pagar nem imprimir a etiqueta.</p><div className="mt-3 flex gap-3"><button disabled={mutation.isPending} onClick={() => { mutation.mutate({ data: { reservationId: r.id, action: "create_label" } }); setAck(null); }} className="text-sm text-primary">Confirmar e preparar envio</button><button onClick={() => setAck(null)} className="text-sm text-muted-foreground">Voltar</button></div></div>}
      </article>;
    })}
    {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
    {deletion.isError && <p role="alert" className="text-sm text-destructive">{deletion.error.message}</p>}
    <div className="flex items-center gap-4"><button disabled={page === 0} onClick={() => onPage(Math.max(0, page - 1))} className="text-sm text-primary disabled:opacity-40">Anterior</button><span className="text-xs text-muted-foreground">Página {page + 1}</span><button disabled={!data.hasMore} onClick={() => onPage(page + 1)} className="text-sm text-primary disabled:opacity-40">Próxima</button></div>
  </section>;
}

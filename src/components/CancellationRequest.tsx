import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { requestCancellation } from "@/lib/operations.functions";

export function CancellationRequest({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const queryClient = useQueryClient();
  const request = useServerFn(requestCancellation);
  const mutation = useMutation({ mutationFn: request, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["my-orders"] }); } });
  if (mutation.isSuccess) return <p role="status" className="mt-3 text-sm text-primary">Cancelamento solicitado. A loja vai conferir; eventual devolução do Pix é feita manualmente.</p>;
  return <div className="mt-3">
    {!open ? <button type="button" onClick={() => setOpen(true)} className="text-sm text-muted-foreground underline">Solicitar cancelamento</button> : <form onSubmit={(e) => { e.preventDefault(); mutation.mutate({ data: { orderId, reason } }); }} className="space-y-3">
      <label className="block text-sm">Motivo do cancelamento<textarea required minLength={5} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full rounded-xl border border-border bg-background p-3" /></label>
      <p className="text-xs text-muted-foreground">Isso não estorna o Pix nem cancela uma etiqueta já paga. A loja confere a etapa do envio e combina a devolução.</p>
      <button disabled={mutation.isPending} className="rounded-full border border-border px-4 py-2 text-sm disabled:opacity-50">{mutation.isPending ? "Enviando…" : "Enviar solicitação"}</button>
      {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
    </form>}
  </div>;
}
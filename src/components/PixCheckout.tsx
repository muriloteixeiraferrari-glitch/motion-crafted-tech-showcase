import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { orderWhatsAppUrl, type CreatedOrder } from "@/lib/checkout";
import { getOrderPaymentStatus, reportOrderPayment, startCardPayment } from "@/lib/checkout.functions";
import { CancellationRequest } from "@/components/CancellationRequest";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { pixPayloadFor, PIX_CONFIG, sanitize } from "@/lib/pix";

export type CheckoutProduct = {
  name: string;
  tag: string;
  price: string;
  oldPrice?: string | undefined;
  img?: string | undefined;
};

/** Reference label printed on the Pix receipt: "UNNIXA-ALTONEX4EM1", max 25 chars. */
function txidFor(name: string): string {
  const slug = sanitize(name, 18).replace(/[^A-Z0-9]/g, "");
  return `UNNIXA${slug}`.slice(0, 25);
}

/** qrcode ships a browser build; load it only on the client, after hydration. */
async function renderQr(text: string): Promise<string> {
  const mod = (await import("qrcode")) as unknown as {
    default?: { toDataURL: (t: string, o: object) => Promise<string> };
    toDataURL?: (t: string, o: object) => Promise<string>;
  };
  const lib = mod.default ?? mod;
  if (!lib || typeof lib.toDataURL !== "function") throw new Error("qrcode indisponível");
  return lib.toDataURL(text, {
    width: 320,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0b0b0bff", light: "#ffffffff" },
  });
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
}

const STEPS = [
  "Abra o app do seu banco e escolha pagar com Pix.",
  "Escaneie o QR Code ou cole o código no campo copia e cola.",
  "Confira o recebedor e o valor no banco antes de confirmar o Pix.",
];

export function PixCheckout({
  product,
  onOpenChange,
  order,
}: {
  product: CheckoutProduct | null;
  order?: CreatedOrder | undefined;
  onOpenChange: (open: boolean) => void;
}) {
  const report = useServerFn(reportOrderPayment);
  const reportMutation = useMutation({ mutationFn: report });
  const open = product !== null;
  const startCard = useServerFn(startCardPayment);
  const [cardStarted, setCardStarted] = React.useState(false);
  const cardMutation = useMutation({
    mutationFn: startCard,
    onSuccess: (result) => { if (result.ok) { setCardStarted(true); const tab = window.open(result.url, "_blank"); if (tab) tab.opener = null; else window.location.href = result.url; } },
  });
  const checkStatus = useServerFn(getOrderPaymentStatus);
  const queryClient = useQueryClient();
  const mp = order?.mercadoPago ?? null;
  const statusQuery = useQuery({
    queryKey: ["order-payment", order?.orderId],
    queryFn: () => checkStatus({ data: { orderId: order!.orderId } }),
    enabled: open && !!order && (!!mp || cardStarted),
    refetchInterval: (query) => (query.state.data?.status === "paid" ? false : 5000),
  });
  const paid = statusQuery.data?.status === "paid";
  React.useEffect(() => { if (paid) queryClient.invalidateQueries({ queryKey: ["my-orders"] }); }, [paid, queryClient]);
  const [qr, setQr] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const payload = React.useMemo(
    () => (mp ? mp.qrCode : product ? pixPayloadFor(product.price, order?.orderCode ?? txidFor(product.name)) : ""),
    [product, order, mp],
  );

  React.useEffect(() => {
    if (mp) {
      setQr(`data:image/png;base64,${mp.qrBase64}`);
      return;
    }
    if (!open || !payload) {
      setQr(null);
      return;
    }
    let alive = true;
    renderQr(payload)
      .then((url) => alive && setQr(url))
      .catch(() => alive && setQr(null));
    return () => {
      alive = false;
    };
  }, [open, payload, mp]);

  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[95dvh] overflow-y-auto max-w-md rounded-3xl border-border bg-card p-6 sm:p-8">
        <DialogHeader>
          <span className="text-xs uppercase tracking-widest text-primary">pagamento</span>
          <DialogTitle className="text-2xl">Pix</DialogTitle>
          <DialogDescription>
            Escaneie o QR Code ou use o copia e cola. O valor já vai preenchido.
          </DialogDescription>
        </DialogHeader>

        {product && (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-background/60 px-4 py-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{product.name}</div>
              <div className="text-xs text-muted-foreground">{product.tag}</div>
            </div>
            <div className="shrink-0 text-right">
              {product.oldPrice && (
                <div className="text-xs text-muted-foreground line-through">{product.oldPrice}</div>
              )}
              <div className="text-lg font-semibold">{product.price}</div>
            </div>
          </div>
        )}

        {order && <p className="text-xs text-muted-foreground">Entrega: {order.formattedAddress}. Total inclui produtos e frete. {mp ? "O pagamento é confirmado automaticamente pelo Mercado Pago." : "A loja confirma o pagamento após conferir o comprovante."}</p>}
        {paid && <div role="status" className="rounded-2xl border border-primary bg-primary/10 p-4 text-center"><p className="font-semibold text-primary">Pagamento confirmado!</p><p className="mt-1 text-sm text-muted-foreground">Recebemos seu Pix. Seu pedido {order?.orderCode} já está sendo preparado para envio; acompanhe em Minha conta.</p></div>}

        {order && !paid && <div className="space-y-2 rounded-2xl border border-border bg-background/60 p-4">
          <p className="text-sm font-medium">Prefere cartão de crédito ou débito?</p>
          <button type="button" onClick={() => cardMutation.mutate({ data: { orderId: order.orderId, origin: window.location.origin } })} disabled={cardMutation.isPending} className="block w-full rounded-full border border-primary px-4 py-3 text-center text-sm font-medium text-primary transition hover:bg-primary/10 disabled:opacity-60">{cardMutation.isPending ? "Abrindo Mercado Pago…" : "Pagar com cartão"}</button>
          <p className="text-xs text-muted-foreground">Abre a página segura do Mercado Pago numa nova aba. Crédito em até 12x. Depois de pagar, volte aqui: esta tela confirma sozinha.</p>
          {cardMutation.data && !cardMutation.data.ok && <p role="alert" className="text-xs text-destructive">{cardMutation.data.error}</p>}
          {cardMutation.isError && <p role="alert" className="text-xs text-destructive">Não consegui abrir o pagamento com cartão. Tente novamente.</p>}
        </div>}

        <div className="flex justify-center rounded-2xl border border-border bg-white p-4">
          {qr ? (
            <img
              src={qr}
              alt={`QR Code Pix para pagar ${product?.name ?? ""}`}
              className="h-52 w-52"
              width={208}
              height={208}
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center text-sm text-neutral-500">
              gerando QR Code…
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">
              pix copia e cola
            </span>
            <button
              type="button"
              onClick={() => {
                copyText(payload)
                  .then(() => setCopied(true))
                  .catch(() => setCopied(false));
              }}
              className="rounded-full border border-border px-3 py-1 text-xs transition hover:bg-accent/40"
            >
              {copied ? "copiado!" : "copiar"}
            </button>
          </div>
          <p className="max-h-24 overflow-y-auto break-all rounded-2xl border border-border bg-background/60 p-3 font-mono text-[10px] leading-relaxed text-muted-foreground">
            {payload}
          </p>
        </div>

        <ol className="space-y-2 text-sm text-muted-foreground">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>

        {order && mp && !paid && <div className="space-y-2"><button type="button" onClick={() => statusQuery.refetch()} disabled={statusQuery.isFetching} className="block w-full rounded-full bg-primary px-4 py-3 text-center text-sm font-medium text-primary-foreground disabled:opacity-60">{statusQuery.isFetching ? "Verificando pagamento…" : "Já paguei: verificar pagamento"}</button><p className="text-center text-xs text-muted-foreground">Esta tela confere sozinha a cada poucos segundos. Pague até {new Date(mp.expiresAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}.</p>{statusQuery.isFetched && !statusQuery.isFetching && <p role="status" className="text-center text-xs text-muted-foreground">Ainda aguardando o Pix. Se já pagou, pode levar alguns instantes.</p>}<a href={orderWhatsAppUrl(order)} target="_blank" rel="noopener noreferrer" className="block text-center text-xs text-muted-foreground underline">Falar com a loja pelo WhatsApp</a></div>}
        {order && !mp && <div className="space-y-2"><a href={orderWhatsAppUrl(order)} target="_blank" rel="noopener noreferrer" onClick={() => reportMutation.mutate({ data: { orderId: order.orderId } })} className="block rounded-full bg-primary px-4 py-3 text-center text-sm font-medium text-primary-foreground">Já paguei: enviar pedido pelo WhatsApp</a><p className="text-center text-xs text-muted-foreground">O WhatsApp abre com o pedido e endereço. Toque em enviar na conversa e anexe o comprovante. Isso não confirma o pagamento automaticamente.</p></div>}
        {order && !paid && <CancellationRequest orderId={order.orderId} />}
        {(reportMutation.isError || (reportMutation.isSuccess && !reportMutation.data.ok)) && <p role="alert" className="text-xs text-destructive">Não foi possível registrar o aviso de pagamento. Envie a mensagem pelo WhatsApp e peça à loja para conferir o pedido.</p>}

        {!mp && <p className="text-center text-xs text-muted-foreground">
          Pagou? Envie o comprovante para{" "}
          <a href={`mailto:${PIX_CONFIG.comprovanteEmail}`} className="text-foreground underline">
            {PIX_CONFIG.comprovanteEmail}
          </a>{" "}
          e a gente confirma a entrega.
        </p>}
      </DialogContent>
    </Dialog>
  );
}

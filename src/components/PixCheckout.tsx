import * as React from "react";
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

/** Reference label printed on the Pix receipt: "NEXORA-ALTONEX4EM1", max 25 chars. */
function txidFor(name: string): string {
  const slug = sanitize(name, 18).replace(/[^A-Z0-9]/g, "");
  return `NEXORA-${slug}`.slice(0, 25);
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
  "Confira o valor e confirme — o Pix cai na hora, sem taxa.",
];

export function PixCheckout({
  product,
  onOpenChange,
}: {
  product: CheckoutProduct | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [qr, setQr] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const open = product !== null;

  const payload = React.useMemo(
    () => (product ? pixPayloadFor(product.price, txidFor(product.name)) : ""),
    [product],
  );

  React.useEffect(() => {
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
  }, [open, payload]);

  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border-border bg-card p-6 sm:p-8">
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

        <p className="text-center text-xs text-muted-foreground">
          Pagou? Envie o comprovante para{" "}
          <a href={`mailto:${PIX_CONFIG.comprovanteEmail}`} className="text-foreground underline">
            {PIX_CONFIG.comprovanteEmail}
          </a>{" "}
          e a gente confirma a entrega.
        </p>
      </DialogContent>
    </Dialog>
  );
}

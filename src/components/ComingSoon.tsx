import * as Dialog from "@radix-ui/react-dialog";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useLanguage } from "@/components/LanguageProvider";
import SpatialProductShowcase from "@/components/ui/spatial-product-showcase";
import { comingSoonProducts, earbudImages, type ComingSoonProduct } from "@/lib/coming-soon";
import { createReservation, getReservationStatus } from "@/lib/reservations.functions";
import { formatBRL } from "@/lib/catalog";
import { usePostalCode } from "@/hooks/use-postal-code";

export function ComingSoon() {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const [reserving, setReserving] = useState<ComingSoonProduct | null>(null);
  const earbuds = comingSoonProducts.find((product) => product.id === "fone-inova-tws");
  const otherProducts = comingSoonProducts.filter((product) => product.id !== "fone-inova-tws");
  return <section id="em-breve" className="relative z-10 mx-auto max-w-6xl px-6 py-24">
    <motion.div initial={false} whileInView={reduced ? { opacity: 1, y: 0 } : { opacity: [0.001, 1], y: [40, 0] }} viewport={{ once: true }} transition={{ duration: reduced ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }} className="mb-14 text-center">
      <span className="soon-badge inline-flex rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-primary">{t("Em Breve")}</span>
      <h2 className="mt-5 text-4xl font-semibold tracking-tight md:text-6xl">{t("Está chegando.")}</h2>
      <p className="mx-auto mt-4 max-w-lg text-lg text-muted-foreground">{t("Reserve agora com preço de lançamento. Quando chegar, enviamos direto para você.")}</p>
    </motion.div>
    {earbuds && <SpatialProductShowcase product={earbuds} onReserve={() => setReserving(earbuds)} />}
    <div className="grid gap-6 md:grid-cols-2">
      {otherProducts.map((p, i) => <SoonAd key={p.id} product={p} index={i} onReserve={() => setReserving(p)} />)}
    </div>
    {reserving && <ReserveDialog product={reserving} onClose={() => setReserving(null)} />}
  </section>;
}

function SoonAd({ product, index, onReserve }: { product: ComingSoonProduct; index: number; onReserve: () => void }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [photo, setPhoto] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.75, 1]);
  const off = Math.round((1 - product.priceCents / product.oldPriceCents) * 100);
  return <motion.article ref={ref} data-testid="soon-ad" initial={false} whileInView={reduced ? { opacity: 1, y: 0 } : { opacity: [0.001, 1], y: [60, 0] }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : (index % 2) * 0.12, ease: [0.22, 1, 0.36, 1] }} className={`premium-surface relative flex flex-col overflow-hidden rounded-3xl border border-border p-8 ${index < 2 ? "md:col-span-1" : ""}`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs uppercase tracking-[0.2em] text-primary">{t(product.tag)}</span>
      <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">{t("Em Breve")} · -{off}%</span>
    </div>
    <div className="relative my-6 flex h-64 items-center justify-center">
      <div aria-hidden className="spotlight-glow absolute inset-[15%] rounded-full opacity-70" />
      {product.effect === "buds" && earbudImages.map((image, k) => <img key={image} src={image} alt="" aria-hidden loading="lazy" width={160} height={160} className="earbud-orbit absolute left-1/2 top-1/2" style={{ animationDelay: `${-k * 4}s`, ["--r" as string]: "105px" }} />)}
      <motion.img key={photo} src={product.images[photo]} alt={product.name} loading="lazy" width={1000} height={1000} style={{ scale }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.5 }}
        className={`relative h-full w-full object-contain drop-shadow-[0_25px_35px_var(--surface-shadow)] motion-reduce:transform-none! ${product.effect === "float" ? "float-y" : product.effect === "buds" ? "float-y-slow" : ""}`} />
      {product.images.length > 1 && <button type="button" aria-label={t("Próxima foto")} onClick={() => setPhoto((photo + 1) % product.images.length)} className="product-glass-control absolute right-0 flex size-10 items-center justify-center rounded-full">→</button>}
    </div>
    {product.illustrative && <p className="mb-3 text-xs text-muted-foreground">{t("Imagem ilustrativa · aparência pode variar")}</p>}
    <h3 className="text-2xl font-semibold tracking-tight">{product.name}</h3>
    <p className="mt-2 text-sm text-muted-foreground">{t(product.desc)}</p>
    <div className="mt-auto pt-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t(product.promo)}</p>
      <p className="mb-4 mt-1"><span className="mr-3 text-sm text-muted-foreground line-through">{formatBRL(product.oldPriceCents)}</span><span className="text-3xl font-semibold">{formatBRL(product.priceCents)}</span></p>
      <button type="button" onClick={onReserve} className="shine rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground transition hover:scale-[1.03]">{t("Reservar")}</button>
    </div>
  </motion.article>;
}

const empty = { customerName: "", customerPhone: "", customerEmail: "", customerDocument: "", postalCode: "", street: "", streetNumber: "", complement: "", neighborhood: "", city: "", state: "" };
type Field = keyof typeof empty;
const fields: Array<[Field, string, string?]> = [["customerName", "Nome completo"], ["customerPhone", "WhatsApp com DDD", "tel"], ["customerEmail", "E-mail", "email"], ["customerDocument", "CPF"], ["postalCode", "CEP"], ["street", "Rua"], ["streetNumber", "Número"], ["complement", "Complemento"], ["neighborhood", "Bairro"], ["city", "Cidade"], ["state", "UF"]];

function ReserveDialog({ product, onClose }: { product: ComingSoonProduct; onClose: () => void }) {
  const { t } = useLanguage();
  const [form, setForm] = useState(empty);
  const [requestId] = useState(() => crypto.randomUUID());
  const [acknowledged, setAcknowledged] = useState(false);
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const reserve = useServerFn(createReservation);
  const mutation = useMutation({ mutationFn: reserve });
  const cep = usePostalCode((a) => setForm((f) => ({ ...f, ...a })));
  const pix = mutation.data?.ok ? mutation.data : null;
  const status = useServerFn(getReservationStatus);
  const paid = useQuery({ queryKey: ["reservation-paid", pix?.reservationId], queryFn: () => status({ data: { reservationId: pix!.reservationId } }), enabled: !!pix, refetchInterval: (q) => (q.state.data?.paid ? false : 5000) });
  const done = paid.data?.paid;
  const [copied, setCopied] = useState(false);
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}><Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-50 bg-background/70 backdrop-blur-md" />
    <Dialog.Content className="premium-surface fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-border p-6">
      <Dialog.Title className="sr-only">{t("Reservar")} {product.name}</Dialog.Title>
      <Dialog.Description className="mt-2 mb-4 text-xs text-muted-foreground">{t("Pré-venda sem data de chegada confirmada. Pix agora só do produto; o cliente paga o frete real depois, antes do envio.")}</Dialog.Description>
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-widest text-primary">{t("Reserva")}</p><h3 className="mt-1 text-xl font-semibold">{product.name}</h3><p className="text-sm text-muted-foreground">{formatBRL(product.priceCents)} · {t("pague por Pix e garanta o seu")}</p></div><button type="button" onClick={onClose} aria-label={t("Fechar")} className="text-2xl text-muted-foreground">×</button></div>
      {paid.isError && <p role="alert" className="text-sm text-destructive">{t("Não consegui consultar o pagamento. Tente atualizar a consulta.")}<button onClick={() => { void paid.refetch(); }} className="ml-2 underline">{t("Consultar Pix")}</button></p>}
      {done ? <div role="status" className="mt-6 text-center"><p className="text-4xl">🎉</p><p className="mt-2 text-lg font-semibold">{t("Reserva feita!")}</p><p className="mt-2 text-sm text-muted-foreground">{t("Pix confirmado. Avisaremos no seu WhatsApp assim que o produto chegar.")}</p><button type="button" onClick={onClose} className="mt-5 rounded-full bg-primary px-6 py-2.5 text-sm text-primary-foreground">{t("Fechar")}</button></div> : pix ? <div className="mt-6 text-center" data-testid="reservation-pix"><p className="text-sm text-muted-foreground">{t("Pague o Pix para confirmar a reserva")}</p><p className="mt-1 text-2xl font-semibold">{formatBRL(pix.totalCents)}</p><img src={`data:image/png;base64,${pix.qrBase64}`} alt="QR Code Pix" className="mx-auto mt-4 size-52 rounded-2xl bg-foreground p-2" /><button type="button" onClick={() => { void navigator.clipboard.writeText(pix.qrCode).then(() => setCopied(true)).catch(() => setCopied(false)); }} className="mt-4 rounded-full border border-border px-5 py-2.5 text-sm">{copied ? t("Código copiado!") : t("Copiar Pix copia e cola")}</button><p className="mt-4 text-xs text-muted-foreground">{t("Aguardando pagamento… a confirmação aparece aqui sozinha. O frete é combinado quando o produto chegar.")}</p></div> :
      <form className="mt-5 grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); mutation.mutate({ data: { ...form, requestId, acknowledged: true, whatsappConsent, productId: product.id, quantity } }); }}>
        <label className="col-span-2 text-sm">{t("Quantidade")}<input type="number" min={1} max={5} value={quantity} onChange={(e) => setQuantity(Math.min(5, Math.max(1, Number(e.target.value) || 1)))} className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2" /></label>
        {fields.map(([key, label, type]) => <label key={key} className={`text-sm ${["customerName", "customerEmail", "street"].includes(key) ? "col-span-2" : ""}`}>{t(label)}<input required={key !== "complement"} type={type ?? "text"} value={form[key]} onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, [key]: v })); if (key === "postalCode") void cep.lookup(v); }} className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2" /></label>)}
        {cep.message && <p className="col-span-2 text-xs text-muted-foreground">{t(cep.message)}</p>}
        {(mutation.isError || mutation.data?.ok === false) && <p role="alert" className="col-span-2 text-sm text-destructive">{mutation.data?.ok === false ? t(mutation.data.error) : t("Confira os dados (CPF, CEP e WhatsApp) e tente de novo.")}</p>}
        <label className="col-span-2 flex items-start gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={acknowledged} onChange={e => setAcknowledged(e.target.checked)} />{t("Entendi: é uma pré-venda, sem data confirmada. Pago o produto agora e o frete quando chegar.")}</label>
        <label className="col-span-2 flex items-start gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={whatsappConsent} onChange={e => setWhatsappConsent(e.target.checked)} />{t("Quero receber o aviso de chegada no WhatsApp informado. Posso pedir para parar a qualquer momento.")}</label>
        <button disabled={mutation.isPending || !acknowledged} className="col-span-2 mt-2 rounded-full bg-primary py-3 text-sm font-medium text-primary-foreground disabled:opacity-50">{mutation.isPending ? t("Reservando…") : t("Reservar e pagar com Pix")}</button>
      </form>}
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}

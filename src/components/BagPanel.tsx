import { Link } from "@tanstack/react-router";
import { useLanguage } from "@/components/LanguageProvider";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useShop } from "./ShopProvider";
import { WhatsAppConsent } from "./WhatsAppConsent";
import { PickupHandoff } from "./PickupHandoff";
import { reportBeginCheckout, reportConfirmedPurchase } from "@/lib/ads";
import { PixCheckout } from "./PixCheckout";
import { formatBRL, itemName } from "@/lib/catalog";
import { bagFingerprint } from "@/lib/bag";
import { checkCoupon, createOrder, estimateDelivery, startCardPayment, getPickupPaymentReturn } from "@/lib/checkout.functions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { usePostalCode } from "@/hooks/use-postal-code";
import { prefillAddress } from "@/lib/account";
import { APARTMENT_REQUIRED, deliveryAddressSchema, type HomeType, type DeliveryAddress, type CreatedOrder, type ShippingQuote } from "@/lib/checkout";
import { LockKeyhole } from "lucide-react";
import { BagFreight } from "./BagFreight";
import { StoreWhatsAppLink } from "./StoreWhatsAppLink";
import { suggestionsFor } from "@/lib/suggestions";
const emptyAddress: DeliveryAddress = { customerName: "", customerPhone: "", customerDocument: "", customerEmail: "", postalCode: "", street: "", streetNumber: "", complement: "", neighborhood: "", city: "", state: "" };
const fields: Array<{ key: keyof DeliveryAddress; label: string; max: number; autoComplete: string; optional?: boolean }> = [
  { key: "customerName", label: "Nome completo", max: 100, autoComplete: "name" },
  { key: "customerPhone", label: "Telefone com DDD", max: 20, autoComplete: "tel" },
  { key: "customerDocument", label: "CPF (para a etiqueta de envio)", max: 14, autoComplete: "off" },
  { key: "customerEmail", label: "E-mail (para o Pix do Mercado Pago)", max: 120, autoComplete: "email" },
  { key: "postalCode", label: "CEP", max: 9, autoComplete: "postal-code" },
  { key: "street", label: "Rua", max: 120, autoComplete: "address-line1" },
  { key: "streetNumber", label: "Número", max: 15, autoComplete: "off" },
  { key: "complement", label: "Complemento (opcional)", max: 100, autoComplete: "address-line2", optional: true },
  { key: "neighborhood", label: "Bairro", max: 100, autoComplete: "off" },
  { key: "city", label: "Cidade", max: 100, autoComplete: "address-level2" },
  { key: "state", label: "Estado (UF)", max: 2, autoComplete: "address-level1" },
];
export function BagPanel() {
  const { t } = useLanguage();
  const shop = useShop();
  const [whatsAppAllowed, setWhatsAppAllowed] = useState(false);
  const [step, setStep] = useState<"bag" | "address">("bag");
  const [address, setAddress] = useState(emptyAddress);
  const cepInput = useRef<HTMLInputElement>(null);
  const numberInput = useRef<HTMLInputElement>(null);
  const postal = usePostalCode((found) => {
    setAddress((prev) => ({ ...prev, ...found }));
    setQuotes([]); setSelected(null);
    if (document.activeElement === cepInput.current && found.street && found.neighborhood) numberInput.current?.focus();
  });
  const [deliveryMethod, setDeliveryMethod] = useState<"shipping" | "pickup">("shipping");
  const [homeType, setHomeType] = useState<HomeType | null>(null);
  const [cardOrderCode, setCardOrderCode] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<ShippingQuote[]>([]);
  const [selected, setSelected] = useState<ShippingQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<CreatedOrder | null>(null);
  const [pixOpen, setPixOpen] = useState(false);
  const queryClient = useQueryClient();
  const calculate = useServerFn(estimateDelivery);
  const saveOrder = useServerFn(createOrder);
  const quoteMutation = useMutation({ mutationFn: calculate, onSuccess: (result) => { if (result.ok) { setQuotes(result.quotes); setSelected(result.quotes[0] ?? null); setError(null); } else setError(result.error); }, onError: () => setError("Não consegui consultar o frete agora. Tente novamente.") });
  const orderMutation = useMutation({ mutationFn: saveOrder, onSuccess: (result) => { if (result.ok) { setOrder(result.order); shop.setBagOpen(false); setPixOpen(true); queryClient.invalidateQueries({ queryKey: ["orders"] }); } else setError(result.error); }, onError: () => setError("Não consegui salvar o pedido. Tente novamente antes de pagar.") });
  const cardTab = useRef<Window | null>(null);
  const startCard = useServerFn(startCardPayment);
  const cardMutation = useMutation({ mutationFn: saveOrder, onSuccess: async (result) => { const tab = cardTab.current; cardTab.current = null; if (!result.ok) { tab?.close(); setError(result.error); return; } setOrder(result.order); if (result.order.deliveryMethod === "pickup") setCardOrderCode(result.order.orderCode); shop.setBagOpen(false); queryClient.invalidateQueries({ queryKey: ["orders"] }); const card = await startCard({ data: { orderId: result.order.orderId, origin: window.location.origin } }); if (!card.ok) { tab?.close(); setError(card.error); return; } if (tab) tab.location.href = card.url; else window.location.href = card.url; }, onError: () => { cardTab.current?.close(); cardTab.current = null; setError("Não consegui abrir o pagamento com cartão. Tente novamente ou pague com Pix."); } });
  const checkPickupReturn = useServerFn(getPickupPaymentReturn);
  useEffect(() => { const code = new URLSearchParams(window.location.search).get("pagamento_pedido"); if (code) setCardOrderCode(code); }, []);
  const pickupReturn = useQuery({ queryKey: ["pickup-return", cardOrderCode], queryFn: () => checkPickupReturn({ data: { orderCode: cardOrderCode! } }), enabled: !!cardOrderCode, refetchInterval: query => query.state.data?.status === "paid" || query.state.data?.status === "cancelled" || query.state.data?.status === null ? false : 5000 });
  const returned = pickupReturn.data;
  useEffect(() => { if (returned?.status === "paid" && returned.orderCode && returned.totalCents != null) void reportConfirmedPurchase(returned.orderCode, returned.totalCents); }, [returned]);
  const { user } = useAuth();
  useEffect(() => {
    if (step !== "address" || !user) return;
    let cancelled = false;
    supabase.from("profiles").select("full_name, phone, postal_code, street, street_number, complement, neighborhood, city, state").maybeSingle().then(({ data }) => {
      if (data && !cancelled) setAddress((prev) => ({ ...prefillAddress(prev, data), customerEmail: prev.customerEmail || user.email || "" }));
    });
    return () => { cancelled = true; };
  }, [step, user]);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discountCents: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const verifyCoupon = useServerFn(checkCoupon);
  const couponMutation = useMutation({ mutationFn: verifyCoupon, onSuccess: (r) => { if (r.ok) { setCoupon({ code: r.code, discountCents: r.discountCents }); setCouponError(null); setCouponInput(""); } else setCouponError(r.error); }, onError: () => setCouponError("Confira o código do cupom.") });
  useEffect(() => { setCoupon(null); setCouponError(null); }, [user?.id]);
  const fingerprint = bagFingerprint(shop.items);
  useEffect(() => { setQuotes([]); setSelected(null); setCoupon(null); }, [fingerprint]);
  const unavailable = shop.lines.some((line) => line.product.soldOut);
  const busy = shop.busy || quoteMutation.isPending || orderMutation.isPending || cardMutation.isPending;
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sheet.current) sheet.current.scrollTop = 0; }, [step]);
  const needsApartment = deliveryMethod === "shipping" && homeType === "apartment";
  const suggestions = suggestionsFor(shop.items.map((item) => item.productId), shop.isSoldOut);
  function goToAddress(method: "shipping" | "pickup") {
    reportBeginCheckout(shop.subtotalCents);
    setDeliveryMethod(method); setQuotes([]); setSelected(null); setError(null); setStep("address");
    // The CEP typed in the bag fills the address too.
    if (address.postalCode && !address.street) void postal.lookup(address.postalCode);
  }
  function submitAddress(event: FormEvent) {
    event.preventDefault();
    const parsed = deliveryAddressSchema.safeParse(address);
    if (!parsed.success) { setError("Confira seu nome, telefone, CPF, e-mail, CEP e endereço completo."); return; }
    if (deliveryMethod === "shipping" && !homeType) { setError("Escolha se a entrega é em casa ou apartamento."); return; }
    if (needsApartment && !parsed.data.complement) { setError(APARTMENT_REQUIRED); return; }
    setQuotes([]); setSelected(null); setError(null);
    quoteMutation.mutate({ data: { ...parsed.data, deliveryMethod, ...(deliveryMethod === "shipping" && homeType ? { homeType } : {}) } });
  }
  const actionClass = "w-full rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50";
  return <>
    {cardOrderCode && pickupReturn.data?.status && <PickupHandoff url={pickupReturn.data.pickupWhatsAppUrl} status={pickupReturn.data.status} orderCode={pickupReturn.data.orderCode} totalCents={pickupReturn.data.totalCents} />}
    <Sheet open={shop.isBagOpen} onOpenChange={shop.setBagOpen}>
      <SheetContent ref={sheet} className="flex w-full flex-col gap-5 overflow-y-auto border-border bg-card sm:max-w-lg">
        <SheetHeader><SheetTitle className="text-2xl">{step === "bag" ? t("Sua sacola") : t("Endereço e entrega")}</SheetTitle><SheetDescription>{step === "bag" ? t("Confira seus produtos antes de finalizar o pedido.") : t("Digite o CEP: rua, bairro, cidade e estado são preenchidos automaticamente. Depois, informe o número e o complemento, se houver. Se o CEP não informar algum campo, você pode completá-lo.")}</SheetDescription></SheetHeader>
        <nav aria-label={t("Etapas da compra")} className="grid grid-cols-3 gap-2 rounded-2xl bg-secondary/65 p-1.5 text-center text-[11px] font-medium text-muted-foreground"><span className={step === "bag" ? "rounded-xl bg-card px-2 py-2 text-primary shadow-sm" : "px-2 py-2"}>1 · {t("Sacola")}</span><span className={step === "address" ? "rounded-xl bg-card px-2 py-2 text-primary shadow-sm" : "px-2 py-2"}>2 · {t("Entrega")}</span><span className="px-2 py-2">3 · {t("Pagamento")}</span></nav>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />{t("O pagamento é processado pelo Mercado Pago e o frete é calculado pelo Melhor Envio.")}</p>
        {shop.error && <p role="alert" className="text-sm text-destructive">{t(shop.error)} <button type="button" onClick={shop.retryBag} className="underline">{t("Tentar novamente")}</button></p>}
        {unavailable && <p role="alert" className="text-sm text-destructive">{t("Remova o produto esgotado da sacola para continuar.")}</p>}
        {step === "bag" ? <>
          {shop.loading ? <p role="status" className="py-16 text-center text-muted-foreground">{t("Carregando sacola…")}</p> : shop.error && !shop.lines.length ? null : !shop.lines.length ? <div className="py-16 text-center"><p className="text-muted-foreground">{t("Sua sacola está vazia.")}</p><button className="mt-5 text-primary underline" onClick={() => shop.setBagOpen(false)}>{t("Continuar comprando")}</button></div> : <>
            <div className="space-y-4">{shop.lines.map((line) => { const label = itemName(line.product, line.color); return <div key={`${line.productId}:${line.color ?? ""}`} className="rounded-2xl border border-border p-4">
              <div className="flex items-center gap-3">{line.product.img && <img src={line.product.img} alt="" width={64} height={64} className="h-16 w-16 shrink-0 object-contain" />}<div className="min-w-0 flex-1"><h3 className="font-medium">{line.product.name}</h3>{line.color && <p className="text-sm text-muted-foreground">{t("Cor")}: {t(line.color)}</p>}{line.product.soldOut && <p className="text-sm font-semibold text-muted-foreground">{t("Esgotado")}</p>}<p className="text-sm text-muted-foreground">{formatBRL(line.product.priceCents)}</p></div></div>
              <div className="mt-4 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><button aria-label={`Diminuir quantidade de ${label}`} disabled={busy} onClick={() => shop.setQuantity(line.productId, line.quantity - 1, line.color)} className="h-8 w-8 rounded-full border border-border">−</button><span aria-label={`Quantidade de ${label}`}>{line.quantity}</span><button aria-label={`Aumentar quantidade de ${label}`} disabled={busy || line.product.soldOut || line.quantity >= 10} onClick={() => shop.setQuantity(line.productId, line.quantity + 1, line.color)} className="h-8 w-8 rounded-full border border-border">+</button></div><button onClick={() => shop.removeItem(line.productId, line.color)} disabled={busy} className="text-xs text-muted-foreground underline">Remover {label}</button></div>
            </div>; })}</div>
            <BagFreight key={fingerprint} postalCode={address.postalCode} onPostalCode={(postalCode) => setAddress((prev) => ({ ...prev, postalCode, street: "", neighborhood: "", city: "", state: "" }))} onPickup={() => goToAddress("pickup")} disabled={busy || unavailable} />
            {suggestions.length > 0 && <section aria-label={t("Leve também")}><h3 className="text-sm font-medium">{t("Leve também")}</h3><div className="mt-2 space-y-2">{suggestions.map((product) => <div key={product.id} className="flex items-center gap-3 rounded-2xl bg-secondary/50 p-3">{product.img && <img src={product.img} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg object-contain" />}<p className="min-w-0 flex-1 text-sm">{product.name}<span className="block text-xs text-muted-foreground">{product.price}</span></p><button type="button" disabled={busy} aria-label={`${t("Adicionar")}: ${product.name}`} onClick={() => shop.addItem(product.id)} className="min-h-10 rounded-full border border-primary px-4 text-xs font-semibold text-primary disabled:opacity-50">{t("Adicionar")}</button></div>)}</div></section>}
            <p className="text-xs leading-relaxed text-muted-foreground">{t("Primeira compra? O cupom BEMVINDO10 dá 10% nos produtos.")} {user ? t("Digite o código antes de pagar.") : <Link to="/entrar" search={(prev) => ({ ...prev, voltar: "sacola", criar: true })} onClick={() => shop.setBagOpen(false)} className="text-primary underline">{t("Crie sua conta para usar")}</Link>}</p>
            <StoreWhatsAppLink />
            <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 mt-auto space-y-3 border-t border-border bg-card px-6 pb-6 pt-4"><div className="flex justify-between"><span>{t("Subtotal")}</span><strong>{formatBRL(shop.subtotalCents)}</strong></div><p className="text-xs text-muted-foreground">{t("Frete e cupom calculados antes do pagamento.")}</p><button disabled={busy || unavailable} className={actionClass} onClick={() => goToAddress(deliveryMethod)}>{t("Finalizar pedido")}</button></div>
          </>}
        </> : <>
          <button onClick={() => setStep("bag")} disabled={busy} className="self-start text-sm text-muted-foreground underline">{t("← Voltar à sacola")}</button>
          <fieldset className="grid grid-cols-2 gap-3"><legend className="mb-3 text-sm font-medium">{t("Como deseja receber?")}</legend>{(["shipping", "pickup"] as const).map(method => <label key={method} className={`cursor-pointer rounded-2xl border p-4 text-sm transition ${deliveryMethod === method ? "border-primary bg-primary/5" : "border-border"}`}><input type="radio" name="delivery-method" checked={deliveryMethod === method} disabled={busy} onChange={() => { setDeliveryMethod(method); setQuotes([]); setSelected(null); setError(null); }} /> <span>{t(method === "pickup" ? "Retirar pessoalmente" : "Receber por entrega")}</span></label>)}</fieldset>
          {deliveryMethod === "pickup" && <p className="text-xs text-muted-foreground">{t("Retirada sem frete. Após a confirmação do pagamento, abriremos o WhatsApp Business com seu nome, endereço e pedido. Toque em enviar para combinar a retirada.")}</p>}
          <form onSubmit={submitAddress} className="space-y-3"><div className="grid grid-cols-2 gap-3">{fields.map((field) => <Fragment key={field.key}>{field.key === "complement" && deliveryMethod === "shipping" && <fieldset className="col-span-2"><legend className="text-xs text-muted-foreground">{t("Casa ou apartamento?")}</legend><div className="mt-1 grid grid-cols-2 gap-3">{(["house", "apartment"] as const).map((type) => <label key={type} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm transition ${homeType === type ? "border-primary bg-primary/5" : "border-border"}`}><input type="radio" name="home-type" required checked={homeType === type} disabled={busy} onChange={() => { setHomeType(type); setQuotes([]); setSelected(null); setError(null); }} />{t(type === "house" ? "Casa" : "Apartamento")}</label>)}</div></fieldset>}<label className={`block text-xs text-muted-foreground ${["customerName", "customerEmail", "street", "complement"].includes(field.key) ? "col-span-2" : ""}`}>{t(field.key === "complement" && needsApartment ? "Apartamento e bloco" : field.label)}<input placeholder={field.key === "complement" && needsApartment ? t("Ex.: Apto 32, Bloco B") : undefined} ref={field.key === "postalCode" ? cepInput : field.key === "streetNumber" ? numberInput : undefined} inputMode={field.key === "postalCode" ? "numeric" : undefined} name={field.key} value={address[field.key]} maxLength={field.max} required={!field.optional || (field.key === "complement" && needsApartment)} autoComplete={field.autoComplete} disabled={busy} onChange={(event) => { setAddress((prev) => ({ ...prev, [field.key]: event.target.value })); setQuotes([]); setSelected(null); if (field.key === "postalCode") void postal.lookup(event.target.value); }} className="mt-1 block w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground" /></label></Fragment>)}</div>{(postal.loading || postal.message) && <p role="status" className="text-xs text-muted-foreground">{postal.loading ? t("Consultando CEP…") : postal.message}</p>}<button className={actionClass} disabled={busy || unavailable || postal.loading || !shop.items.length}>{quoteMutation.isPending ? t(deliveryMethod === "pickup" ? "Preparando retirada…" : "Consultando Melhor Envio…") : t(deliveryMethod === "pickup" ? "Continuar com retirada" : "Calcular frete real")}</button></form>
          <WhatsAppConsent allowed={whatsAppAllowed} onAllowedChange={setWhatsAppAllowed} phone={address.customerPhone} onPhoneChange={(customerPhone)=>setAddress(prev=>({...prev,customerPhone}))} />
          {quotes.length > 0 && <fieldset className="space-y-3"><legend className="mb-3 text-sm font-medium">{t("Escolha a entrega")}</legend>{quotes.map((quote) => <label key={quote.quoteId} className="flex cursor-pointer gap-3 rounded-2xl border border-border p-4"><input type="radio" name="shipping" checked={selected?.quoteId === quote.quoteId} disabled={busy} onChange={() => setSelected(quote)} /><span className="min-w-0 flex-1"><span className="block text-sm font-medium">{quote.carrier} — {quote.service}</span><span className="mt-1 block text-xs text-muted-foreground">{quote.deliveryMethod === "pickup" ? t("Combinar local e horário pelo WhatsApp") : `${quote.minBusinessDays} a ${quote.maxBusinessDays} dias úteis após postagem`}</span></span><strong className="shrink-0 text-sm">{formatBRL(quote.priceCents)}</strong></label>)}<p className="text-xs text-muted-foreground">{t(deliveryMethod === "pickup" ? "Retirada pessoal sem cobrança de frete." : "Prazo estimado pela transportadora, não garantido. Cotação válida por 30 minutos.")}</p></fieldset>}
          {selected && <div className="space-y-3 border-t border-border pt-4"><div className="flex justify-between text-sm"><span>{t("Produtos")}</span><span>{formatBRL(shop.subtotalCents)}</span></div>{coupon ? <div className="flex items-center justify-between gap-2 text-sm text-primary"><span>Cupom {coupon.code} <button className="ml-1 text-xs text-muted-foreground underline" onClick={() => setCoupon(null)}>{t("remover")}</button></span><span>−{formatBRL(coupon.discountCents)}</span></div> : <form className="space-y-1" onSubmit={(e) => { e.preventDefault(); if (!user) return; setCouponError(null); couponMutation.mutate({ data: { code: couponInput } }); }}><label className="block text-xs text-muted-foreground">{t("Cupom de desconto (1 por compra)")}<div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-2"><input value={couponInput} maxLength={30} onChange={(e) => setCouponInput(e.target.value)} className="block w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 text-sm uppercase text-foreground" /><button disabled={!user || !couponInput.trim() || couponMutation.isPending} className="rounded-xl border border-border px-4 text-sm disabled:opacity-50">{couponMutation.isPending ? "…" : t("Aplicar")}</button></div></label>{!user && <Link to="/entrar" search={(prev) => ({ ...prev, voltar: "sacola" })} onClick={() => shop.setBagOpen(false)} className="block text-xs text-primary underline">{t("Entre na sua conta para usar um cupom.")}</Link>}{couponError && <p role="alert" className="text-xs text-destructive">{couponError}</p>}</form>}<div className="flex justify-between text-sm"><span>{t("Frete")}</span><span>{formatBRL(selected.priceCents)}</span></div><div className="flex justify-between text-lg font-semibold"><span>{t(deliveryMethod === "pickup" ? "Total para retirada" : "Total com frete")}</span><span>{formatBRL(shop.subtotalCents - (coupon?.discountCents ?? 0) + selected.priceCents)}</span></div><button className={actionClass} disabled={busy || unavailable} onClick={() => { setError(null); orderMutation.mutate({ data: { customerName: address.customerName, customerPhone: address.customerPhone, customerDocument: address.customerDocument, customerEmail: address.customerEmail, quoteId: selected.quoteId, items: shop.items, ...(coupon ? { couponCode: coupon.code } : {}) } }); }}>{orderMutation.isPending ? t("Salvando pedido…") : t("Ir para pagamento Pix")}</button><button type="button" className="block w-full rounded-full border border-primary px-4 py-3 text-center text-sm font-medium text-primary transition hover:bg-primary/10 disabled:opacity-60" disabled={busy || unavailable} onClick={() => { setError(null); const tab = window.open("", "_blank"); if (tab) tab.opener = null; cardTab.current = tab; cardMutation.mutate({ data: { customerName: address.customerName, customerPhone: address.customerPhone, customerDocument: address.customerDocument, customerEmail: address.customerEmail, quoteId: selected.quoteId, items: shop.items, ...(coupon ? { couponCode: coupon.code } : {}) } }); }}>{cardMutation.isPending ? t("Abrindo Mercado Pago…") : t("Pagar com cartão")}</button><p className="text-xs text-muted-foreground">{t("Abre a página segura do Mercado Pago numa nova aba. Crédito em até 12x ou débito.")}</p></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </>}
        {order && <button onClick={() => { shop.setBagOpen(false); setPixOpen(true); }} className="text-sm text-primary underline">Retomar Pix do pedido {order.orderCode}</button>}
      </SheetContent>
    </Sheet>
    <PixCheckout product={pixOpen && order ? { name: `Pedido ${order.orderCode}`, tag: order.shippingService, price: formatBRL(order.totalCents) } : null} order={order ?? undefined} onOpenChange={setPixOpen} />
  </>;
}

import { permitsOrdinaryAds, updateGoogleAdConsent } from "./ad-consent";

/** Verified against the Google Ads account's conversion tracking ID and each action's tag snippet. */
export const GOOGLE_ADS_ID = "AW-18633623894";
const LABELS = {
  purchase: "pZikCO7Zxs4dENaSmrVF",
  beginCheckout: "MAI4CPrQktAdENaSmrVF",
  addToCart: "ER2kCPHcnNAdENaSmrVF",
} as const;
export type AdEvent = keyof typeof LABELS;

export function conversionPayload(event: AdEvent, valueCents: number, transactionId?: string) {
  return {
    send_to: `${GOOGLE_ADS_ID}/${LABELS[event]}`,
    value: Math.round(valueCents) / 100,
    currency: "BRL",
    ...(transactionId ? { transaction_id: transactionId } : {}),
  };
}

/** Loads the Google tag only when the visitor's advertising choice (or region) permits it. */
export async function loadGoogleAds(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) return false;
  const allowed = await permitsOrdinaryAds();
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
  updateGoogleAdConsent(allowed ? "granted" : "denied");
  if (!allowed) return false;
  if (document.querySelector("script[data-google-ads]")) return true;
  window.gtag("set", "developer_id.dZjgwMW", true);
  window.gtag("js", new Date());
  window.gtag("config", GOOGLE_ADS_ID);
  const script = document.createElement("script");
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GOOGLE_ADS_ID);
  script.async = true;
  script.dataset["googleAds"] = "";
  document.head.appendChild(script);
  return true;
}

async function send(event: AdEvent, valueCents: number, transactionId?: string): Promise<boolean> {
  try {
    if (!(await loadGoogleAds()) || !(await permitsOrdinaryAds())) return false;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 800);
      window.gtag?.("event", "conversion", {
        ...conversionPayload(event, valueCents, transactionId),
        event_callback: () => { clearTimeout(timer); resolve(); },
      });
    });
    return true;
  } catch {
    return false; // Measurement must never break a purchase.
  }
}

export function reportAddToCart(valueCents: number): void { void send("addToCart", valueCents); }
export function reportBeginCheckout(valueCents: number): void { void send("beginCheckout", valueCents); }

const purchases = new Map<string, Promise<void>>();
/** Call only after the server reports the order as paid. One send per order in this browser. */
export function reportConfirmedPurchase(orderCode: string, totalCents: number): Promise<void> {
  const known = purchases.get(orderCode);
  if (known) return known;
  const key = `unnixa_ads_purchase_${orderCode}`;
  const run = (async () => {
    try { if (localStorage.getItem(key)) return; } catch { /* storage unavailable */ }
    if (await send("purchase", totalCents, orderCode)) {
      try { localStorage.setItem(key, String(Date.now())); } catch { /* storage unavailable */ }
    }
  })();
  purchases.set(orderCode, run);
  return run;
}

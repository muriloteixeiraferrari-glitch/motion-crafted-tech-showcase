import { beforeEach, describe, expect, it, vi } from "vitest";

const permitted = vi.hoisted(() => ({ value: true }));
vi.mock("@/lib/ad-consent", () => ({ permitsOrdinaryAds: () => Promise.resolve(permitted.value), updateGoogleAdConsent: () => {} }));
import { conversionPayload, reportConfirmedPurchase } from "@/lib/ads";

function sentEvents() {
  return (window.dataLayer as unknown as ArrayLike<unknown>[]).map((entry) => Array.from(entry)).filter((entry) => entry[0] === "event");
}

describe("Google Ads conversions", () => {
  beforeEach(() => {
    localStorage.clear();
    window.dataLayer = [];
    delete window.gtag;
    document.head.querySelectorAll("script[data-google-ads]").forEach((node) => node.remove());
    permitted.value = true;
  });

  it("reports a purchase with the order's real total in BRL and its order code", () => {
    expect(conversionPayload("purchase", 3526, "NEX-TESTE")).toEqual({ send_to: "AW-18633623894/pZikCO7Zxs4dENaSmrVF", value: 35.26, currency: "BRL", transaction_id: "NEX-TESTE" });
  });

  it("sends a confirmed purchase only once per order", async () => {
    await reportConfirmedPurchase("NEX-UMA-VEZ", 3526);
    await reportConfirmedPurchase("NEX-UMA-VEZ", 3526);
    expect(sentEvents()).toHaveLength(1);
    expect(localStorage.getItem("unnixa_ads_purchase_NEX-UMA-VEZ")).not.toBeNull();
  }, 5000);

  it("sends nothing and loads no tag when advertising is not permitted", async () => {
    permitted.value = false;
    await reportConfirmedPurchase("NEX-RECUSADO", 3526);
    expect(sentEvents()).toHaveLength(0);
    expect(document.querySelector("script[data-google-ads]")).toBeNull();
    expect(localStorage.getItem("unnixa_ads_purchase_NEX-RECUSADO")).toBeNull();
  });
});

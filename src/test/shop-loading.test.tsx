import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShopProvider, useShop } from "@/components/ShopProvider";
import { getBag, updateBag } from "@/lib/bag.functions";
import type { BagItem } from "@/lib/bag";
const state = vi.hoisted(() => ({ hydrated: false }));
vi.mock("@tanstack/react-router", () => ({ useHydrated: () => state.hydrated }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/components/LanguageProvider", () => ({ useLanguage: () => ({ t: (text: string) => text }) }));
vi.mock("@/lib/availability.functions", () => ({ getProductAvailability: async () => ({ "altomex-4-em-1": false }) }));
vi.mock("@/lib/bag.functions", () => ({ getBag: vi.fn(), updateBag: vi.fn() }));
function Probe() {
  const shop = useShop();
  return <><h1>Loja pública</h1><p>{shop.loading ? "Carregando" : `Quantidade: ${shop.count}`}</p><button onClick={() => shop.addItem("altomex-4-em-1")}>Adicionar</button></>;
}
function tree() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["product-availability"], { "altomex-4-em-1": false });
  return <QueryClientProvider client={client}><ShopProvider><Probe /></ShopProvider></QueryClientProvider>;
}
beforeEach(() => { vi.resetAllMocks(); state.hydrated = false; });
afterEach(cleanup);
describe("Sacola fora do caminho crítico", () => {
  it("renders public content on the server without reading the private bag", () => {
    vi.mocked(getBag).mockImplementation(() => new Promise(() => {}));
    expect(renderToString(tree())).toContain("Loja pública");
    expect(getBag).not.toHaveBeenCalled();
  });
  it("waits for the saved bag before one addition, preserving its quantity", async () => {
    state.hydrated = true;
    let finish!: (items: BagItem[]) => void;
    const pending = new Promise<BagItem[]>((resolve) => { finish = resolve; });
    vi.mocked(getBag).mockReturnValue(pending);
    vi.mocked(updateBag).mockResolvedValue([{ productId: "altomex-4-em-1", quantity: 3 }]);
    render(tree());
    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(screen.getByText("Carregando")).toBeInTheDocument();
    expect(updateBag).not.toHaveBeenCalled();
    // Later reads reflect the saved result, rather than a stale pre-mutation snapshot.
    vi.mocked(getBag).mockResolvedValue([{ productId: "altomex-4-em-1", quantity: 3 }]);
    await act(async () => { finish([{ productId: "altomex-4-em-1", quantity: 2 }]); });
    await waitFor(() => expect(screen.getByText("Quantidade: 3")).toBeInTheDocument());
    expect(updateBag).toHaveBeenCalledTimes(1);
    expect(updateBag).toHaveBeenCalledWith({ data: { action: "add", productId: "altomex-4-em-1" } }, expect.anything());
  });
});

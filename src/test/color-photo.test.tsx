import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SpatialProductShowcase from "@/components/ui/spatial-product-showcase";
import { availableProducts } from "@/lib/products";

vi.mock("@/components/LanguageProvider", () => ({ useLanguage: () => ({ t: (text: string) => text }) }));
vi.mock("@/components/StoreWhatsAppLink", () => ({ StoreWhatsAppLink: () => null }));
afterEach(cleanup);

it("mostra a foto da cor escolhida e adiciona essa cor à sacola", async () => {
  const onAdd = vi.fn();
  const fone = availableProducts.find((product) => product.id === "fone-inova-tws")!;
  render(<SpatialProductShowcase product={{ ...fone, soldOut: false }} onAdd={onAdd} />);
  const black = screen.getByTestId("earbud-image").getAttribute("src");
  for (const [color, file] of [["Rosa", "/fone-inova-rosa.webp"], ["Prata", "/fone-inova-prata.webp"]] as const) {
    fireEvent.click(screen.getByRole("radio", { name: color }));
    await waitFor(() => expect(screen.getByTestId("earbud-image")).toHaveAttribute("src", file));
    fireEvent.click(screen.getByRole("button", { name: /Adicionar à sacola/ }));
    expect(onAdd).toHaveBeenLastCalledWith(color);
  }
  fireEvent.click(screen.getByRole("radio", { name: "Preto" }));
  await waitFor(() => expect(screen.getByTestId("earbud-image")).toHaveAttribute("src", black));
});

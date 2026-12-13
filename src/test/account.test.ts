import { describe, expect, it } from "vitest";
import { orderOwnerFor, prefillAddress, type Profile } from "@/lib/account";

const profile: Profile = { full_name: "Ana", phone: "16999990000", postal_code: "14403118", street: "Rua A", street_number: "1", complement: "", neighborhood: "Centro", city: "Franca", state: "SP" };

describe("conta do cliente", () => {
  it("liga o pedido ao cliente logado", () => { expect(orderOwnerFor("u-1")).toEqual({ user_id: "u-1" }); });
  it("pedido sem conta continua sem dono", () => { expect(orderOwnerFor(null)).toEqual({ user_id: null }); });
  it("preenche só os campos vazios com o endereço salvo", () => {
    const out = prefillAddress({ customerName: "Bia", city: "", state: "" }, profile);
    expect(out).toEqual({ customerName: "Bia", city: "Franca", state: "SP" });
  });
});

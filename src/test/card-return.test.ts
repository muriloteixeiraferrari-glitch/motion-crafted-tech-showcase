import { describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => undefined }));
import { returnOrigin } from "@/lib/mercadopago.server";

describe("card checkout return address", () => {
  it("keeps the store's own domain", () => expect(returnOrigin("https://unnixa.com.br")).toBe("https://unnixa.com.br"));
  it("rejects other sites and previews", () => {
    expect(returnOrigin("https://evil.example")).toBe("https://unnixa.com.br");
    expect(returnOrigin("https://id-preview--x.lovable.app")).toBe("https://unnixa.com.br");
    expect(returnOrigin("http://unnixa.com.br")).toBe("https://unnixa.com.br");
  });
});

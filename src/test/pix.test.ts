import { describe, expect, it } from "vitest";

import {
  PIX_CONFIG,
  buildPixPayload,
  crc16,
  normalizePixKey,
  parseBRL,
  phonePixKey,
  pixPayloadFor,
  sanitize,
} from "@/lib/pix";

describe("Pix BR Code", () => {
  it("computes the CRC16-CCITT-FALSE check value", () => {
    expect(crc16("123456789")).toBe("29B1");
  });

  it("reads the prices the site shows", () => {
    expect(parseBRL("R$ 24,90")).toBe(24.9);
    expect(parseBRL("R$ 50,00")).toBe(50);
    expect(parseBRL("R$ 1.299")).toBe(1299);
    expect(parseBRL("grátis")).toBe(0);
  });

  it("strips accents and caps the fields the receipt accepts", () => {
    expect(sanitize("São Paulo", 15)).toBe("SAO PAULO");
    expect(sanitize("Nexora Tecnologia", 25)).toBe("NEXORA TECNOLOGIA");
    expect(sanitize("***", 25, true)).toBe("***");
    expect(sanitize("***", 25)).toBe("");
  });

  it("builds a static payload with the cable's promo price", () => {
    const payload = buildPixPayload({
      key: "teste@nexora.com.br",
      merchantName: "NEXORA",
      merchantCity: "SAO PAULO",
      amount: 24.9,
    });

    // payload format "01", point of initiation "11" (static)
    expect(payload.startsWith("000201010211")).toBe(true);
    // merchant account info: GUI + key, sized 40 chars
    expect(payload).toContain("26410014br.gov.bcb.pix0119teste@nexora.com.br");
    expect(payload).toContain("5303986"); // currency BRL
    expect(payload).toContain("540524.90"); // amount, 5 chars
    expect(payload).toContain("5802BR");
    expect(payload).toContain("5906NEXORA");
    expect(payload).toContain("6009SAO PAULO");
    expect(payload).toContain("62070503***");
  });

  it("closes the payload with a checksum over everything before it", () => {
    const payload = pixPayloadFor("R$ 24,90", "NEXORA-ALTONEX4EM1");
    expect(payload.slice(-8, -4)).toBe("6304");
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
    expect(payload).toContain("540524.90");
    expect(payload).toContain("NEXORAALTONEX4EM1");
    expect(payload).toContain(PIX_CONFIG.key);
  });

  it("leaves the amount out of a static payload", () => {
    const payload = buildPixPayload({
      key: "teste@nexora.com.br",
      merchantName: "NEXORA",
      merchantCity: "SAO PAULO",
    });
    expect(payload.startsWith("000201010211")).toBe(true);
    expect(payload).not.toContain("5405");
  });

  it("uses only alphanumeric characters in an explicit reference", () => {
    const payload = pixPayloadFor("R$ 24,90", "NEX-1234 AB!*_");
    expect(payload).toContain("NEX1234AB");
    expect(payload).not.toContain("NEX-1234");
  });

  it("refuses a payload without a key", () => {
    expect(() =>
      buildPixPayload({ key: "  ", merchantName: "NEXORA", merchantCity: "SAO PAULO" }),
    ).toThrow();
  });

  it("formats a phone key the way Bacen expects", () => {
    expect(phonePixKey("11 99999-9999")).toBe("+5511999999999");
    expect(phonePixKey("(11) 99999-9999")).toBe("+5511999999999");
    expect(phonePixKey("11999999999")).toBe("+5511999999999");
    expect(phonePixKey("+5511999999999")).toBe("+5511999999999");
    // DDD 55 (RS) must survive: it is both a DDD and the country code.
    expect(phonePixKey("55 55 99999-9999")).toBe("+5555999999999");
    expect(() => phonePixKey("11 9999")).toThrow();
  });

  it("normalizes only phones and leaves other key types alone", () => {
    expect(normalizePixKey("teste@nexora.com.br")).toBe("teste@nexora.com.br");
    expect(normalizePixKey("123.456.789-09")).toBe("123.456.789-09");
    expect(normalizePixKey("12345678901234")).toBe("12345678901234");
    expect(normalizePixKey("(11) 99999-9999")).toBe("+5511999999999");

    const payload = buildPixPayload({
      key: "(11) 99999-9999",
      merchantName: "NEXORA",
      merchantCity: "SAO PAULO",
      amount: 24.9,
    });
    expect(payload).toContain("0114+5511999999999");
  });

  it("uses the user's e-mail key unchanged in the store payment payload", () => {
    expect(PIX_CONFIG.key).toBe("muriloteixeiraferrari@gmail.com");
    const payload = pixPayloadFor("R$ 24,90", "NEXORA-ALTONEX4EM1");
    expect(payload).toContain("0131muriloteixeiraferrari@gmail.com");
    expect(payload).not.toContain("+5511999999999");
    expect(payload).toContain("540524.90");
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)));
    expect(PIX_CONFIG.comprovanteEmail).toBe("muriloteixeiraferrari@gmail.com");
  });

  it("prints the user's own name and city on the receipt", () => {
    expect(PIX_CONFIG.merchantName).toBe("MURILO TEIXEIRA FERRARI");
    expect(PIX_CONFIG.merchantCity).toBe("FRANCA-SP");

    const payload = pixPayloadFor("R$ 24,90", "NEXORA-ALTONEX4EM1");
    // Field 59 (merchant name, 23 chars) and field 60 (city, 9 chars).
    expect(payload).toContain("5923MURILO TEIXEIRA FERRARI");
    expect(payload).toContain("6009FRANCA-SP");
    expect(payload).not.toContain("SAO PAULO");
  });
});

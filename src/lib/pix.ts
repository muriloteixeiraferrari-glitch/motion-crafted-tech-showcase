/**
 * Pix "BR Code" (EMVCo Merchant-Presented Mode) payload builder.
 *
 * A Pix payment is requested by showing the payer a QR Code or a "copia e cola"
 * string. Both carry the same text payload: a concatenation of TLV fields
 * (ID + 2-digit length + value), closed by a CRC16-CCITT checksum.
 *
 * Reference: Bacen's BR Code / EMVCo QR Code Specification for
 * Payment Systems, Merchant-Presented Mode.
 */

/** Payment key, merchant name and city confirmed by the user. */
export const PIX_CONFIG = {
  /** E-mail key supplied by the user. */
  key: "muriloteixeiraferrari@gmail.com",
  merchantName: "MURILO TEIXEIRA FERRARI",
  merchantCity: "FRANCA-SP",
  /** Where the buyer sends the receipt: the same e-mail the user confirmed. */
  comprovanteEmail: "muriloteixeiraferrari@gmail.com",
} as const;

const CRC_POLY = 0x1021;

/** CRC16-CCITT (false): poly 0x1021, init 0xFFFF, no reflection, no final XOR. */
export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ CRC_POLY) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Formats a Brazilian phone the way Bacen expects a phone Pix key:
 * "+55DDNUMERO". Accepts "11 99999-9999", "(11) 99999-9999", "11999999999"
 * or "+5511999999999".
 */
export function phonePixKey(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  // Drop a country code the caller already typed, but never a DDD that is 55.
  if (digits.startsWith("55") && digits.length > 11) digits = digits.slice(2);
  if (digits.length < 10) throw new Error("Telefone Pix incompleto");
  return `+55${digits}`;
}

/**
 * Phones must reach the bank as "+55DDNUMERO". E-mails, CPF/CNPJ and random
 * keys pass through untouched: only a leading "+" or separators without dots
 * count as a phone, so an 11-digit CPF is never mangled.
 */
export function normalizePixKey(key: string): string {
  const raw = key.trim();
  if (!raw) throw new Error("A chave Pix é obrigatória");
  const looksLikePhone =
    raw.startsWith("+") ||
    (!raw.includes(".") && !raw.includes("@") && /[()\s]/.test(raw));
  return looksLikePhone ? phonePixKey(raw) : raw;
}

/** Tag-Length-Value: a 2-char ID, the 2-digit value length, then the value. */
function tlv(id: string, value: string): string {
  if (value.length > 99) throw new Error(`Campo ${id} excede 99 caracteres`);
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

/**
 * Pix receipts only accept plain ASCII: drop accents and anything outside
 * letters, digits, space, dot, hyphen and (optionally) asterisk.
 */
export function sanitize(text: string, max: number, allowAsterisk = false): string {
  const clean = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(allowAsterisk ? /[^A-Za-z0-9 .\-*]/g : /[^A-Za-z0-9 .\-]/g, "")
    .trim()
    .toUpperCase();
  return clean.slice(0, max);
}

/** "R$ 24,90" -> 24.9. Returns 0 for anything unparseable. */
export function parseBRL(price: string): number {
  const digits = price.replace(/[^\d,]/g, "").replace(/,/g, ".");
  const value = Number.parseFloat(digits);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** "R$ 24,90" -> "24.90", the decimal form field 54 expects. */
export function brlToCentsDecimal(price: string): string {
  return parseBRL(price).toFixed(2);
}

export type PixParams = {
  key: string;
  merchantName: string;
  merchantCity: string;
  /** Omit or pass 0 for a static QR (payer types the amount themselves). */
  amount?: number | undefined;
  description?: string | undefined;
  /** Reference label shown on the receipt. Max 25 chars, "*" allowed. */
  txid?: string | undefined;
};

/**
 * Builds the full payload, checksum included. Feed the result to a QR Code
 * renderer and to the "copia e cola" text field — it is the same string.
 */
export function buildPixPayload({
  key,
  merchantName,
  merchantCity,
  amount,
  description,
  txid,
}: PixParams): string {
  const cleanKey = normalizePixKey(key);

  const merchantAccount = tlv(
    "26",
    tlv("00", "br.gov.bcb.pix") +
      tlv("01", cleanKey) +
      (description ? tlv("02", sanitize(description, 40)) : ""),
  );

  const hasAmount = amount != null && amount > 0;
  const reference = txid === "***" || !txid ? "***" : sanitize(txid, 25).replace(/[^A-Z0-9]/g, "") || "***";

  let payload =
    tlv("00", "01") +
    // Direct-key Pix is static, including when the amount is provided.
    tlv("01", "11") +
    merchantAccount +
    tlv("52", "0000") +
    tlv("53", "986") +
    (hasAmount ? tlv("54", (amount as number).toFixed(2)) : "") +
    tlv("58", "BR") +
    tlv("59", sanitize(merchantName, 25)) +
    tlv("60", sanitize(merchantCity, 15)) +
    tlv("62", tlv("05", reference)) +
    "6304";

  payload += crc16(payload);
  return payload;
}

/** Convenience wrapper using the store's own Pix settings. */
export function pixPayloadFor(price: string, txid?: string | undefined): string {
  return buildPixPayload({
    key: PIX_CONFIG.key,
    merchantName: PIX_CONFIG.merchantName,
    merchantCity: PIX_CONFIG.merchantCity,
    amount: parseBRL(price),
    txid,
  });
}

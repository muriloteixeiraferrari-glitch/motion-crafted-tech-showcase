import { describe, expect, it } from "vitest";
import { speakerArrivalRemaining } from "@/lib/speaker-arrival";

describe("chegada da caixinha", () => {
  it("conta cinco dias desde o pedido, sem reiniciar por visita", () => {
    expect(speakerArrivalRemaining(Date.parse("2026-12-21T19:35:00Z"))).toEqual({ d: 5, h: 0, m: 0, s: 0, ended: false });
    expect(speakerArrivalRemaining(Date.parse("2026-12-22T19:35:00Z"))).toEqual({ d: 4, h: 0, m: 0, s: 0, ended: false });
  });
  it("termina em zero sem contagem negativa", () => {
    expect(speakerArrivalRemaining(Date.parse("2026-12-26T19:35:00Z"))).toEqual({ d: 0, h: 0, m: 0, s: 0, ended: true });
    expect(speakerArrivalRemaining(Date.parse("2026-12-27T19:35:00Z"))).toEqual({ d: 0, h: 0, m: 0, s: 0, ended: true });
  });
});
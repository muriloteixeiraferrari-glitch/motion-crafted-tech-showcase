import { describe, expect, it } from "vitest";
import { speakerArrivalRemaining } from "@/lib/speaker-arrival";

describe("chegada da caixinha", () => {
  it("acrescenta cinco dias à previsão anterior, sem reiniciar por visita", () => {
    expect(speakerArrivalRemaining(Date.parse("2026-12-26T19:35:00Z"))).toEqual({ d: 5, h: 0, m: 0, s: 0, ended: false });
    expect(speakerArrivalRemaining(Date.parse("2026-12-27T19:35:00Z"))).toEqual({ d: 4, h: 0, m: 0, s: 0, ended: false });
  });
  it("termina em zero sem contagem negativa", () => {
    expect(speakerArrivalRemaining(Date.parse("2026-12-31T19:35:00Z"))).toEqual({ d: 0, h: 0, m: 0, s: 0, ended: true });
    expect(speakerArrivalRemaining(Date.parse("2027-01-01T19:35:00Z"))).toEqual({ d: 0, h: 0, m: 0, s: 0, ended: true });
  });
});
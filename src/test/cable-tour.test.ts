import { describe, expect, it } from "vitest";
import { cableTourFrame } from "@/lib/cable-tour";

describe("passeio do cabo de 180 cm", () => {
  it("percorre da primeira ponta à outra com a medida correta", () => {
    expect(cableTourFrame(0).centimeters).toBe(0);
    expect(cableTourFrame(41).centimeters).toBe(90);
    expect(cableTourFrame(82).centimeters).toBe(180);
  });
  it("afasta no final para mostrar o cabo inteiro de 180 cm", () => {
    expect(cableTourFrame(82).scale).toBe(4);
    expect(cableTourFrame(91).scale).toBe(2.5);
    expect(cableTourFrame(100)).toMatchObject({ centimeters: 180, scale: 1, complete: true });
  });
  it("mantém a régua entre zero e 180 cm", () => {
    expect(cableTourFrame(-10).centimeters).toBe(0);
    expect(cableTourFrame(200).centimeters).toBe(180);
  });
});
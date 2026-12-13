import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { findPostalAddress } from "@/lib/postal-code";
import { usePostalCode } from "@/hooks/use-postal-code";

const result = { logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP", complemento: "lado par" };
afterEach(() => { vi.unstubAllGlobals(); });

describe("endereço pelo CEP", () => {
  it("consulta oito dígitos com ou sem traço e não traz número ou complemento", async () => {
    const fetcher = vi.fn().mockImplementation(async () => new Response(JSON.stringify(result)));
    vi.stubGlobal("fetch", fetcher);
    expect(await findPostalAddress("01310-100", new AbortController().signal)).toEqual({ street: "Avenida Paulista", neighborhood: "Bela Vista", city: "São Paulo", state: "SP" });
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://viacep.com.br/ws/01310100/json/");
    await findPostalAddress("01310100", new AbortController().signal);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("não consulta CEP incompleto", async () => {
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    const { result: hook } = renderHook(() => usePostalCode(vi.fn()));
    await act(async () => { await hook.current.lookup("01310"); });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("CEP desconhecido permite preenchimento manual", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"erro":true}')));
    const onAddress = vi.fn();
    const { result: hook } = renderHook(() => usePostalCode(onAddress));
    await act(async () => { await hook.current.lookup("00000000"); });
    expect(onAddress).not.toHaveBeenCalled();
    expect(hook.current.message).toContain("preencha o endereço manualmente");
    expect(hook.current.loading).toBe(false);
  });
  it("CEP genérico não inventa rua ou bairro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ ...result, logradouro: "", bairro: "" }))));
    const onAddress = vi.fn();
    const { result: hook } = renderHook(() => usePostalCode(onAddress));
    await act(async () => { await hook.current.lookup("01310100"); });
    expect(onAddress).toHaveBeenCalledWith({ street: "", neighborhood: "", city: "São Paulo", state: "SP" });
    expect(hook.current.message).toContain("Complete os campos");
  });
  it("ignora resposta antiga quando o cliente troca o CEP", async () => {
    let finish: ((response: Response) => void) | undefined;
    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => new Promise<Response>((resolve) => { finish = resolve; })));
    const onAddress = vi.fn();
    const { result: hook } = renderHook(() => usePostalCode(onAddress));
    let pending: Promise<void> | undefined;
    act(() => { pending = hook.current.lookup("01310100"); });
    await act(async () => { await hook.current.lookup("14403"); });
    await act(async () => { finish?.(new Response(JSON.stringify(result))); await pending; });
    await waitFor(() => expect(hook.current.loading).toBe(false));
    expect(onAddress).not.toHaveBeenCalled();
    expect(hook.current.message).toBe("");
  });
});

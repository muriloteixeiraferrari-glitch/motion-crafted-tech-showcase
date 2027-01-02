import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { availabilityForDisplay, isSoldOut } from '@/lib/availability';

beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it('mostra o estoque real quando o banco responde', async () => {
  const data = await availabilityForDisplay(async () => ({ 'altomex-4-em-1': false }));
  expect(isSoldOut('altomex-4-em-1', data)).toBe(false);
});
it('abre a loja com tudo esgotado quando o banco falha', async () => {
  const data = await availabilityForDisplay(async () => { throw new Error('banco pausado'); });
  expect(isSoldOut('altomex-4-em-1', data)).toBe(true);
});
it('não fica preso quando o banco nunca responde', async () => {
  vi.useFakeTimers();
  const pending = availabilityForDisplay(() => new Promise(() => {}), 4000);
  await vi.advanceTimersByTimeAsync(4000);
  expect(await pending).toEqual({});
});

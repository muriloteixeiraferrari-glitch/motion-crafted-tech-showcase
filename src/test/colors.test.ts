// @vitest-environment node
import { expect, it } from 'vitest';
import { bagChangeSchema, bagFingerprint, bagItemsSchema, changeBag } from '@/lib/bag';
import { assertColors, itemName, productById, productNameWithoutColor } from '@/lib/catalog';
import { createOrderSchema } from '@/lib/checkout';

const free = { 'fone-inova-tws': false, 'cabo-hmaston-tipo-c': false };
const add = (color?: string) => bagChangeSchema.parse({ action: 'add', productId: 'fone-inova-tws', color });

it('oferece o fone em prata, rosa e preto', () => {
  expect(productById('fone-inova-tws')?.colors?.map((c) => c.name)).toEqual(['Prata', 'Rosa', 'Preto']);
});
it('exige uma cor válida para o fone', () => {
  expect(() => changeBag([], add(), free)).toThrow('escolha a cor');
  expect(() => changeBag([], add('Verde'), free)).toThrow('escolha a cor');
});
it('mantém cada cor em uma linha da sacola', () => {
  let bag = changeBag([], add('Rosa'), free);
  bag = changeBag(bag, add('Preto'), free);
  bag = changeBag(bag, add('Rosa'), free);
  expect(bag).toEqual([{ productId: 'fone-inova-tws', quantity: 1, color: 'Preto' }, { productId: 'fone-inova-tws', quantity: 2, color: 'Rosa' }]);
  expect(changeBag(bag, { action: 'set', productId: 'fone-inova-tws', color: 'Rosa', quantity: 0 }, free)).toEqual([{ productId: 'fone-inova-tws', quantity: 1, color: 'Preto' }]);
});
it('deixa remover um fone antigo salvo sem cor, mas não finalizar com ele', () => {
  const old = bagItemsSchema.parse([{ productId: 'fone-inova-tws', quantity: 1 }]);
  expect(() => assertColors(old)).toThrow('escolha a cor');
  expect(changeBag(old, { action: 'set', productId: 'fone-inova-tws', quantity: 0 })).toEqual([]);
});
it('não mistura cores ao conferir a sacola com o pedido', () => {
  const rosa = [{ productId: 'fone-inova-tws', quantity: 1, color: 'Rosa' }];
  expect(bagFingerprint(rosa)).not.toBe(bagFingerprint([{ ...rosa[0]!, color: 'Preto' }]));
  const two = [...rosa, { productId: 'fone-inova-tws', quantity: 1, color: 'Preto' }];
  expect(bagFingerprint(two)).toBe(bagFingerprint([two[1]!, two[0]!]));
  expect(bagFingerprint([{ productId: 'cabo-hmaston-tipo-c', quantity: 1 }])).toBe('[{"productId":"cabo-hmaston-tipo-c","quantity":1}]');
});
it('leva a cor até o pedido', () => {
  const parsed = createOrderSchema.shape.items.parse([{ productId: 'fone-inova-tws', quantity: 1, color: 'Rosa' }]);
  expect(parsed[0]?.color).toBe('Rosa');
  const fone = productById('fone-inova-tws')!;
  expect(itemName(fone, 'Rosa')).toBe('Fone Inova TWS (Rosa)');
  expect(productNameWithoutColor('Fone Inova TWS (Rosa)')).toBe('Fone Inova TWS');
});
it('não aceita cor em produto sem opção de cor', () => {
  expect(() => changeBag([], { action: 'add', productId: 'cabo-hmaston-tipo-c', color: 'Rosa' }, free)).toThrow('não tem opção de cor');
});

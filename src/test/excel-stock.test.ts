import { describe, expect, it } from 'vitest';
import { excelProducts } from '@/lib/excel-sales';
import { assertStock, parseExcelStock } from '@/lib/excel-stock';
const id='altomex-4-em-1';
const rows=()=>[['NOME PRODUTO','ENTRADAS','SAÍDAS','ESTOQUE ATUAL'],...excelProducts.map(p=>[p.name,5,3,2])];
describe('estoque real do Excel',()=>{
 it('usa o saldo calculado, não as entradas',()=>{expect(parseExcelStock(rows())[id]).toBe(2);});
 it('aceita duas unidades e recusa três quando restam duas',()=>{expect(()=>assertStock([{productId:id,quantity:2}],{[id]:2})).not.toThrow();expect(()=>assertStock([{productId:id,quantity:3}],{[id]:2})).toThrow('só há 2');});
 it('soma linhas repetidas para não burlar o saldo',()=>{expect(()=>assertStock([{productId:id,quantity:2},{productId:id,quantity:1}],{[id]:2})).toThrow('só há 2');});
 it('não presume estoque quando um saldo ou produto é inválido',()=>{const values=rows();values[1]![3]='#VALUE!';expect(()=>parseExcelStock(values)).toThrow();expect(()=>assertStock([{productId:id,quantity:1}],{})).toThrow('confirmar');});
 it('saldo zero bloqueia novas unidades mas permite remoção',()=>{expect(()=>assertStock([{productId:id,quantity:1}],{[id]:0})).toThrow('sem unidades');expect(()=>assertStock([],{[id]:0})).not.toThrow();});
});

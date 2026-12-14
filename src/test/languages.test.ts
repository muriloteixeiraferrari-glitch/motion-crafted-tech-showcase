import { describe, expect, it } from 'vitest';
import { parseLanguage } from '@/lib/translations';
describe('Idiomas disponíveis',()=>{
 it('aceita português, inglês e espanhol',()=>{
  expect(parseLanguage('pt')).toBe('pt');
  expect(parseLanguage('en')).toBe('en');
  expect(parseLanguage('es')).toBe('es');
 });
 it('mantém português quando o idioma não é reconhecido',()=>{
  expect(parseLanguage(undefined)).toBe('pt');
  expect(parseLanguage('fr')).toBe('pt');
  expect(parseLanguage({lang:'en'})).toBe('pt');
 });
});

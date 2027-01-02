/* ============ EDITE AQUI ============
   preco: null mostra "Sob consulta". Para mostrar valor, use número: preco: 89.9
   trama: 0 lisa · 1 xadrez · 2 pintada · 3 mesclada */
const LOJA = { whats: '5516991811236', email: 'sisalatelie@gmail.com' };

const CORES = {
  Terracota: '#b9614a', Azul: '#6068b4', Sálvia: '#84a96f', Cru: '#ece6d6',
  Laranja: '#ee4517', Preto: '#22232a', Menta: '#b4d0a4', Musgo: '#4f6546',
};
const TRAMAS = ['Lisa', 'Xadrez', 'Pintada', 'Mesclada'];

const op = (nome, a, b, trama) => ({ nome, a, b, trama });
const PECAS = [
  { id: 'cordinha', nome: 'Cordinha de celular', texto: 'Para levar cruzada no corpo.', preco: null,
    opcoes: [op('Laranja', 'Laranja', 'Cru', 2), op('Xadrez', 'Cru', 'Preto', 1), op('Azul', 'Azul', 'Cru', 3), op('Menta', 'Menta', 'Musgo', 2)] },
  { id: 'bolsa', nome: 'Bolsa', texto: 'Corda enrolada do fundo até a alça.', preco: null,
    opcoes: [op('Cru', 'Cru', 'Terracota', 2), op('Terracota', 'Terracota', 'Cru', 3), op('Sálvia', 'Sálvia', 'Cru', 3), op('Preto', 'Preto', 'Cru', 2)] },
  { id: 'luminaria', nome: 'Luminária', texto: 'Cúpula em espiral para pendurar.', preco: null,
    opcoes: [op('Sálvia', 'Sálvia', 'Cru', 3), op('Cru', 'Cru', 'Cru', 0), op('Terracota', 'Terracota', 'Cru', 0), op('Xadrez', 'Cru', 'Preto', 1)] },
  { id: 'chaveiro', nome: 'Chaveiro', texto: 'Nó punho de macaco, com argola.', preco: null,
    opcoes: [op('Azul', 'Azul', 'Cru', 3), op('Laranja', 'Laranja', 'Cru', 2), op('Musgo', 'Musgo', 'Menta', 2), op('Xadrez', 'Cru', 'Preto', 1)] },
  { id: 'sousplat', nome: 'Sousplat', texto: 'Uma volta atrás da outra, até a borda.', preco: null,
    opcoes: [op('Terracota', 'Terracota', 'Cru', 3), op('Cru', 'Cru', 'Musgo', 2), op('Azul', 'Azul', 'Cru', 3), op('Menta', 'Menta', 'Musgo', 2)] },
  { id: 'pulseira', nome: 'Pulseira', texto: 'Trança de três cordas.', preco: null,
    opcoes: [op('Menta', 'Menta', 'Musgo', 2), op('Laranja', 'Laranja', 'Cru', 2), op('Azul', 'Azul', 'Cru', 3), op('Preto', 'Preto', 'Cru', 1)] },
];

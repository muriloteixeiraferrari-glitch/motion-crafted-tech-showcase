# Kit cabo + carregador na Unnixa

## O que o cliente vai ver
- Um segundo anúncio na vitrine, "Kit Cabo 4 em 1 + Carregador", no mesmo estilo escuro, laranja e com vidro, com animação ao rolar a página e troca suave de fotos.
- Uma página própria do kit (como a do cabo), com fotos, o que vem na caixa, a potência do carregador, a garantia de 30 dias e o botão "Adicionar à sacola".
- Um selo de economia: o preço do kit fica menor que o do cabo mais o carregador comprados separados.
- Na página do cabo, um aviso discreto: "Leve também o carregador no kit".
- Sacola, frete, cupons, Pix, cartão, envio ao Melhor Envio e WhatsApp funcionam para o kit como já funcionam para o cabo.
- Textos em português, inglês e espanhol.

## O que preciso de você antes de colocar no ar
1. Fotos reais do kit (carregador e cabo juntos). Até chegarem, a página fica pronta mas escondida.
2. Preço do kit e, se quiser, o preço "de" riscado.
3. Potência e entrada do carregador (por exemplo, 20W USB-C) e o que vem na caixa.
4. Medidas e peso do kit já embalado, para o frete sair certo. Nunca uso medidas inventadas.

## Detalhes técnicos
- Novo `src/lib/kit.ts` com o mesmo formato do `cableProduct`, e o preço em centavos e o preço exibido gerados a partir do mesmo valor. Adicionar o kit a `allProducts` em `catalog.ts`.
- Adicionar o pacote do kit em `shippingPackages` (`shipping.ts`), só com as medidas confirmadas.
- Nova rota `src/routes/produtos.kit-cabo-carregador.tsx`, reaproveitando `CablePhotoTransition` e o estilo de vidro; um componente de anúncio do kit na vitrine `index.tsx`, ao lado do `CableAd`.
- Novas frases em `translations.ts`.
- Conferir se a sacola, o pedido, o envio ao Melhor Envio e os cupons aceitam vários produtos; hoje existe só um no catálogo.
- Testes: o subtotal do kit, o kit com o cabo na mesma sacola, e o frete do kit usando o pacote certo.

/* Vitrine, sacola e pedidos pelo WhatsApp. */
const Loja = (() => {
  const $ = id => document.getElementById(id), CHAVE = 'sisalatelie-sacola';
  const zap = t => `https://wa.me/${LOJA.whats}?text=${encodeURIComponent(t)}`;
  const real = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const preco = p => p.preco == null ? 'Preço sob consulta' : real(p.preco);
  const bola = (nome, valor, a, b, marcado, rotulo) => `<label title="${rotulo}"><input type="radio" name="${nome}" value="${valor}" ${marcado ? 'checked' : ''} aria-label="${rotulo}"><i style="--a:${a};--b:${b}"></i></label>`;

  /* vitrine */
  $('grade').innerHTML = PECAS.map(p => `<article class="peca">
    <canvas data-peca="${p.id}" role="img" aria-label="Ilustração 3D: ${p.nome} de corda"></canvas>
    <h3>${p.nome}</h3><p class="texto">${p.texto}</p><p class="preco">${preco(p)}</p>
    <div class="linha"><div class="cores" role="radiogroup" aria-label="Cor de ${p.nome}">${p.opcoes.map((o, i) => bola('cor-' + p.id, i, CORES[o.a], CORES[o.b], !i, o.nome)).join('')}</div>
    <button class="por" type="button" data-por="${p.id}" aria-label="Pôr ${p.nome} na sacola">Pôr na sacola</button></div></article>`).join('');
  $('grade').addEventListener('change', e => { const id = e.target.name.slice(4); Cenas.troca(id, PECAS.find(p => p.id === id).opcoes[e.target.value]); });
  $('grade').addEventListener('click', e => { const id = e.target.dataset.por; if (id) poe(id, +document.querySelector(`[name="cor-${id}"]:checked`).value); });

  /* sacola: lista de { id, cor, n } */
  let itens = [];
  try { itens = (JSON.parse(localStorage.getItem(CHAVE)) || []).filter(i => PECAS.find(p => p.id === i.id)?.opcoes[i.cor] && i.n > 0); } catch {}
  let relogio;
  function poe(id, cor) {
    const i = itens.find(i => i.id === id && i.cor === cor); i ? i.n++ : itens.push({ id, cor, n: 1 }); mostra();
    const b = $('abre-sacola'); b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula');
    $('aviso').textContent = `${PECAS.find(p => p.id === id).nome} na sacola`; $('aviso').classList.add('on'); clearTimeout(relogio); relogio = setTimeout(() => $('aviso').classList.remove('on'), 1800);
  }
  function mostra() {
    try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch {}
    const det = itens.map(i => { const p = PECAS.find(p => p.id === i.id); return { ...i, p, o: p.opcoes[i.cor] }; });
    $('conta').textContent = itens.reduce((s, i) => s + i.n, 0);
    $('itens').innerHTML = det.map((i, k) => `<li><strong>${i.p.nome}</strong><small>${i.o.nome} · ${preco(i.p)}</small><div class="qtd"><button type="button" data-k="${k}" data-d="-1" aria-label="Tirar um: ${i.p.nome}">−</button><span>${i.n}</span><button type="button" data-k="${k}" data-d="1" aria-label="Mais um: ${i.p.nome}">+</button></div></li>`).join('');
    const todos = det.length && det.every(i => i.p.preco != null);
    $('nota').textContent = !det.length ? 'Sua sacola está vazia. Escolha uma peça para começar.' : todos ? 'Total: ' + real(det.reduce((s, i) => s + i.n * i.p.preco, 0)) : 'Preço, prazo e entrega são combinados na conversa.';
    $('finaliza').hidden = !det.length; $('finaliza').style.display = det.length ? '' : 'none';
    $('finaliza').href = zap('Olá! Quero fazer um pedido na SisalAtelie:\n' + det.map(i => `• ${i.n}x ${i.p.nome} (${i.o.nome})`).join('\n'));
  }
  $('itens').addEventListener('click', e => { const { k, d } = e.target.dataset; if (!d) return; itens[k].n += +d; if (itens[k].n < 1) itens.splice(k, 1); mostra(); document.querySelector(`#itens [data-k="${k}"][data-d="${d}"]`)?.focus(); });
  const g = $('gaveta'); $('abre-sacola').onclick = () => g.showModal(); $('fecha').onclick = () => g.close(); g.onclick = e => { if (e.target === g && e.clientX < g.getBoundingClientRect().left) g.close(); };
  mostra();

  /* monte a sua corda */
  const nomes = Object.keys(CORES);
  $('f-trama').innerHTML = TRAMAS.map((t, i) => `<label><input type="radio" name="trama" value="${i}" ${i === 2 ? 'checked' : ''}><span>${t}</span></label>`).join('');
  $('f-a').innerHTML = nomes.map(n => bola('a', n, CORES[n], CORES[n], n === 'Laranja', n)).join('');
  $('f-b').innerHTML = nomes.map(n => bola('b', n, CORES[n], CORES[n], n === 'Cru', n)).join('');
  const le = () => { const f = new FormData($('monta')); return [f.get('a'), f.get('b'), +f.get('trama')]; };
  const conta = () => { const [a, b, t] = le(), txt = t ? `${TRAMAS[t]}, ${a.toLowerCase()} com ${b.toLowerCase()}` : `Lisa, ${a.toLowerCase()}`; $('campo-b').hidden = !t; $('resumo').textContent = txt; $('pede-corda').href = zap(`Olá! Quero uma peça com esta corda: ${txt}.`); };
  $('monta').addEventListener('change', () => { conta(); Cenas.trama(...le()); }); $('monta').addEventListener('submit', e => e.preventDefault()); conta();
  $('zap').href = zap('Olá! Vim pelo site da SisalAtelie.');
})();

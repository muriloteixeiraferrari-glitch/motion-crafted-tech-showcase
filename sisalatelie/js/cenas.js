/* As cenas: abertura, peças, nó, tramas e franja. */
const Cenas = (() => {
  if (!Motor.ok) { document.documentElement.classList.add('sem-gl'); return { troca() {}, trama() {} }; }
  const { Corda, Palco, Solido, esfera, aro, placa, giro, suave, macia, calmo } = Motor;
  const TAU = Math.PI * 2, { sin, cos, PI, min, max, exp } = Math;
  const sai = x => 1 - Math.pow(1 - min(1, max(0, x)), 3), vai = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
  const $ = s => document.querySelector(s);
  let rolo = scrollY, vel = 0; addEventListener('scroll', () => { vel += (scrollY - rolo); rolo = scrollY; }, { passive: true });
  const passou = el => { const r = el.getBoundingClientRect(); return (innerHeight - r.top) / (innerHeight + r.height); }; // 0 entra, 1 sai

  /* ---- abertura: a corda costura o título ---- */
  {
    const sec = $('.abertura'), cv = sec.querySelector('canvas'), h1 = sec.querySelector('h1');
    const c = new Corda({ raio: .058, n: 420, fios: 14, passo: .85, c1: '#3a4d33', c2: '#4b6340', trama: 3, brilho: .05 }); c.solta = true;
    const folha = document.createElement('canvas');
    const escreve = p => {
      folha.width = p.w; folha.height = p.h; const x = folha.getContext('2d'), b = cv.getBoundingClientRect(); x.scale(p.k, p.k); x.fillStyle = '#f8f0d6'; x.textBaseline = 'alphabetic';
      for (const s of h1.children) {
        const r = s.getBoundingClientRect(), e = getComputedStyle(s); x.font = `${e.fontSize} ${e.fontFamily}`;
        if ('letterSpacing' in x) x.letterSpacing = e.letterSpacing;
        const m = x.measureText(s.textContent), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent;
        x.fillText(s.textContent, r.left - b.left, r.top - b.top + (r.height - a - d) / 2 + a);
      }
      p.poeTexto(folha); document.documentElement.classList.add('gl');
    };
    const P = new Palco(cv, { zona: sec, cordas: [c], amb: .95, alfa: 0,
      anima(p, t, dt) {
        const larg = p.asp * 2, cel = larg < 1.3, entra = sai(t / 2.6), sobe = min(1, max(0, scrollY / innerHeight));
        p.alfa = vai((t - .25) / 1.1);
        c.fluxo = -t * .07 - scrollY * .0011;
        // no celular cabem dois laços, como na referência; no desktop, três
        const per = max(.92, larg / 3.1), voltas = larg / per + 2.4, A = min(.5, per * .36) * entra * (1 - .75 * sobe), C = per / TAU, alto = min(.37, per * .4);
        c.raio = cel ? .04 : .058;
        c.curva((u, o) => {
          const f = (u - .5) * voltas * TAU + .95 + sin(t * .22) * .22 - sobe * 1.2, am = 1 + .1 * sin(f * .37 + t * .5);
          const g = f - .35;
          o[0] = (cel ? -.1 : 0) + C * g + A * 1.25 * am * sin(f); o[1] = -.02 - (.07 + alto * (.12 + .88 * entra) * (1 - .6 * sobe)) * am * cos(f) - o[0] * .1 + .035 * sin(t * .7 + f * .8);
          o[2] = .2 * sin(f) * (.3 + .7 * entra); p.empurra(o);
        });
      } });
    P.aoMedir = escreve;
    document.fonts.ready.then(() => Promise.all(['40px Marcellus', '40px Yesteryear'].map(f => document.fonts.load(f)))).then(() => { escreve(P); P.sujo = true; P.t = 0; Motor.acorda(); });
  }

  /* ---- peças ---- */
  const espiral = (perfil, n, k = 1) => (u, o) => { // enrola a corda por um perfil (raio, altura)
    const [r, y] = perfil(u), a = u * n * TAU; o[0] = r * cos(a); o[1] = y; o[2] = r * sin(a) * k;
  };
  const metal = { cor: '#b9b6ae', brilho: .7 };
  const MODELOS = {
    sousplat: () => { const r = .052, v = 9;
      return { cordas: [[{ raio: r, n: 1300 }, espiral(u => [.03 + sqrtU(u, v) , .0], v)]], pose: [1.02, 0], pos: 0, dur: 3 }; },
    luminaria: () => { const r = .047, v = 12.5;
      return { cordas: [[{ raio: r, n: 1500 }, espiral(u => { const a = .13 + u * 1.38; return [.86 * sin(a), .55 * cos(a) + .12 - .3 * u * u]; }, v)],
        [{ raio: .024, n: 30, c1: '#22232a', fixo: true }, (u, o) => { o[0] = 0; o[1] = .62 + u * 1.2; o[2] = 0; }]],
        solidos: [esfera(.15, .02, { cor: '#fff1d0', brilho: .2, emis: 0 }), new Solido((u, v) => { const a = -v * TAU, q = u < .15 ? u / .15 : 1; return [.065 * q * cos(a), .76 - u * .22, .065 * q * sin(a)]; }, 12, 20, { cor: '#2b2b2e', brilho: .3 })],
        pose: [.1, 0], pos: -.1, dur: 3, luz: true }; },
    bolsa: () => { const r = .05, v = 17, alca = z => suave([[-.42, .02, z * .9], [-.43, .3, z], [-.36, .68, z * .95], [0, .93, z * .8], [.36, .68, z * .95], [.43, .3, z], [.42, .02, z * .9]]);
      return { cordas: [[{ raio: r, n: 2000 }, espiral(u => u < .36 ? [.06 + u / .36 * .58, -.78] : [.64 + .1 * sin((u - .36) / .64 * 2.4), -.78 + (u - .36) / .64 * 1.06], v, .5)],
        [{ raio: .042, n: 120, atraso: .75 }, alca(.37)], [{ raio: .042, n: 120, atraso: .8 }, alca(-.37)]], pose: [.3, -.3], pos: -.06, dur: 3.2 }; },
    chaveiro: () => { const R = .37, r = .078;
      const faixa = e => (u, o) => { const a = u * 3 * TAU + .4, h = (u * 2 - 1) * 2 * r * 1.02, q = Math.sqrt(R * R - h * h * .55) - r * .5 * cos(2 * a) + .01, x = q * cos(a), y = q * sin(a); o[e] = x; o[(e + 1) % 3] = y; o[(e + 2) % 3] = h; o[1] -= .42; };
      return { cordas: [0, 1, 2].map(e => [{ raio: r, n: 300, atraso: e * .22 }, faixa(e)]).concat([[{ raio: .06, n: 160, atraso: .6 }, suave([[-.05, -.15, 0], [-.09, .2, .03], [-.16, .5, .05], [0, .72, 0], [.16, .5, -.05], [.09, .2, -.03], [.05, -.15, 0]])]]),
        solidos: [aro(.24, .026, .87, metal), aro(.085, .05, .13, metal), esfera(.3, -.42, { cor: '#3a3a3c', brilho: 0 })], pose: [.12, .5], pos: 0, dur: 2.6 }; },
    cordinha: () => ({ cordas: [[{ raio: .05, n: 520 }, suave([[-.2, .02, 0], [-.3, .25, .02], [-.62, .62, .06], [-.45, 1.03, .1], [.02, .98, .1], [.2, .66, .08], [-.02, .42, -.02], [-.24, .64, -.1], [-.02, 1.0, -.1], [.45, 1.03, -.06], [.62, .62, -.04], [.3, .25, 0], [.2, .02, 0]])]],
      solidos: [placa(.62, 1.16, .085, .1, 0, -.56, 0, { cor: '#35373a', brilho: .35 }), placa(.24, .25, .05, .1, -.14, -.16, .05, { cor: '#45474a', brilho: .4 }),
        ...[[-.19, -.11], [-.19, -.21], [-.09, -.16]].map(([x, y]) => new Solido((u, v) => { const a = -v * TAU, q = u * PI / 2; return [x + .038 * sin(q) * cos(a), y + .038 * sin(q) * sin(a), .07 + .014 * cos(q)]; }, 8, 20, { cor: '#0d0e10', brilho: .8 })),
        ...[-1, 1].map(s => new Solido((u, v) => { const a = -v * TAU, q = .062 * min(1, 9 * u, 9 * (1 - u)); return [s * .2 + q * cos(a), .08 - u * .13, q * sin(a)]; }, 20, 20, metal))], pose: [0, -.35], pos: 0, dur: 2.4 }),
    pulseira: () => ({ cordas: [0, 1, 2].map(k => [{ raio: .062, n: 620, atraso: k * .08, inverte: k === 1 }, (u, o) => { const a = u * TAU + .6, s = a * 7 + k * TAU / 3, R = .74 + .075 * sin(2 * s) * .9; o[0] = R * cos(a); o[1] = .125 * sin(s); o[2] = R * sin(a); }]), pose: [.62, 0], pos: 0, dur: 2.6 }),
  };
  function sqrtU(u, v) { return u * v * .102; }
  const pecas = {};
  document.querySelectorAll('canvas[data-peca]').forEach(cv => {
    const id = cv.dataset.peca, dado = PECAS.find(p => p.id === id), m = MODELOS[id](), o0 = dado.opcoes[0];
    const cordas = m.cordas.map(([o, f]) => {
      const inv = o.inverte, c = new Corda({ fios: 12, c1: CORES[inv ? o0.b : o0.a], c2: CORES[inv ? o0.a : o0.b], trama: inv ? 0 : o0.trama, ...o }); if (o.fixo) c.a.t = 0;
      c.curva(f); Object.assign(c, { atraso: o.atraso || 0, fixo: o.fixo, inverte: inv, cresce: o.fixo ? 1 : 0 }); return c;
    });
    let acesa = 0, quer = 0, gy = 0;
    // u da espiral não é o comprimento: cresce já anda por comprimento de corda, então a ponta corre em velocidade constante
    const p = pecas[id] = new Palco(cv, { zona: cv.closest('article'), alt: 2.5, dist: 7, cordas, solidos: m.solidos || [],
      anima(p, t, dt) {
        for (const c of cordas) if (!c.fixo) c.cresce = vai((t / m.dur - c.atraso) / (1 - min(.75, c.atraso * .8)) * 1);
        const solta = exp(-t * .7);
        gy += ((p.alvo ? p.tx * .75 : 0) - gy) * min(1, dt * 4);
        const pend = id === 'luminaria' || id === 'chaveiro' ? sin(t * 1.3) * (.03 + .16 * solta) : 0;
        p.M = giro(m.pose[0] + sin(t * .5) * .05 - (p.alvo ? p.ty * .15 : 0), m.pose[1] + sin(t * .42) * .32 + gy + solta * -1.6, pend, pend * .6, m.pos + sin(t * .8) * .012);
        if (m.luz) {
          quer = p.alvo || (t > m.dur + .2 && t < 1e9) ? 1 : 0; acesa += (quer * (p.alvo ? 1.35 : 1) - acesa) * min(1, dt * 5); if (calmo) acesa = 1;
          p.glow = acesa * .55; p.bulbo = [pend * .6, m.pos + .02, 0]; p.solidos[0].emis = acesa * .9;
        }
      } });
    if (calmo) cordas.forEach(c => c.cresce = 1);
    // só começa a enrolar quando a peça aparece de verdade
    p.visto = false; const an = p.anima; p.anima = (q, t, dt) => { if (!q.visto && !calmo) { const r = cv.getBoundingClientRect(); if (r.top < innerHeight * .82) { q.visto = true; q.t = 0; t = 0; } else { q.t = 0; return; } } an(q, t, dt); };
  });
  function troca(id, o) {
    const p = pecas[id]; if (!p) return;
    for (const c of p.cordas) if (!c.fixo) c.inverte ? c.cores(CORES[o.b], CORES[o.a], 0) : c.cores(CORES[o.a], CORES[o.b], o.trama);
    p.sujo = true; Motor.acorda();
  }

  /* ---- o nó ---- */
  {
    const sec = $('.no'), cv = sec.querySelector('canvas'), r = .055, cinza = '#d9d3d0';
    const mk = o => { const c = new Corda({ raio: r, n: 380, fios: 16, passo: .85, trama: 3, brilho: .05, ...o }); c.solta = true; return c; };
    const A = mk({ c1: '#f1f0ee', c2: '#dcdad8' }), B = mk({ c1: '#b8604a', c2: cinza }), C = mk({ c1: '#5a62b2', c2: '#bcbccb' });
    A.b = new Corda({ n: 2, c1: '#7fa868', c2: '#cfd6c6', trama: 3 }).a;
    const pts = (g, larg, t, fase) => { const s = .25 * g, d = .17, m = .12, e = .05 * sin(t * .6 + fase), x = -max(2.2, larg * .62), i = max(1, larg / 2.6);
      return [[x * 1.5, .78 + e, 0], [x * .75, .44 + e, 0], [-1.9 * s - .22, .2 + e * .4, -.02], [-1.15 * s, .07 * g, -d], [0, .19 * g, m], [.95 * s, .34 * g, d], [1.95 * s, .17 * g, d * .9], [1.95 * s, -.17 * g, d * .9], [.95 * s, -.34 * g, d], [0, -.19 * g, -m], [-1.15 * s, -.07 * g, -d], [-1.9 * s - .22, -.33 - e * .4, -.02], [x * .75, -.95 * i ** .3 - e, 0], [x * 1.5, -1.6 - e, 0]]; };
    new Palco(cv, { zona: sec, cordas: [A, B, C], amb: 1.05,
      anima(p, t) {
        const q = calmo ? .5 : passou(sec), g = 1 + 1.0 * (1 - vai((q - .12) / .4)), larg = p.asp * 2, z = min(1.3, larg * .86), gira = (q - .5) * .35;
        const ca = cos(gira), sa = sin(gira), w = larg / z, desce = -.06;
        const fA = macia(pts(g, w, t, 0)), fB = macia(pts(g, w, t, 2)), e = .0008, a = [0, 0, 0], b = [0, 0, 0];
        const fim = o => { const x = o[0] * z, y = o[1] * z; o[0] = x * ca - y * sa; o[1] = x * sa + y * ca + desce; o[2] *= z; p.empurra(o, .4, .12); };
        A.fluxo = scrollY * .0006 + t * .02; B.fluxo = C.fluxo = -A.fluxo; A.raio = B.raio = C.raio = r * z;
        A.curva((u, o) => { fA(u, o); fim(o); }); A.wipe = A.len * .5;
        for (const [c, lado] of [[B, -1], [C, 1]]) c.curva((u, o) => {
          fB(max(0, u - e), a); fB(min(1, u + e), b); let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1;
          o[0] = -((a[0] + b[0]) / 2 + ty / l * r * 1.03 * lado); o[1] = -((a[1] + b[1]) / 2 - tx / l * r * 1.03 * lado); o[2] = (a[2] + b[2]) / 2; fim(o);
        });
        sec.style.setProperty('--p', vai((q - .2) / .2));
      } });
    A.anda = () => {};
  }

  /* ---- tramas: três cordas em macro, a laranja é a do cliente ---- */
  let minha;
  {
    const sec = $('.tramas'), cv = sec.querySelector('canvas');
    const mk = o => { const c = new Corda({ n: 260, raio: .09, fios: 12, passo: 1, brilho: .09, ...o }); c.solta = true; return c; };
    minha = mk({ c1: CORES.Laranja, c2: '#f4f1ea', trama: 2, fios: 14 });
    const xad = mk({ c1: '#e6d8bd', c2: '#22232a', trama: 1, fios: 14 }), men = mk({ c1: '#b9d3a8', c2: '#3c6a4c', trama: 2, fios: 12, raio: .086 });
    const px = (x, y, z) => [(x - 368) / 500, (552 - y) / 500, z], f = .1;
    new Palco(cv, { zona: cv, cordas: [minha, xad, men], alt: 2.2, amb: 1.1,
      anima(p, t) {
        const q = calmo ? .5 : passou(sec), largo = p.asp > 1.05, dx = largo ? p.asp * 1.1 * .42 : 0, ab = (1 - vai(q / .45)) * .5, s1 = sin(t * .5) * 14, s2 = sin(t * .43 + 2) * 14, s3 = sin(t * .37 + 4) * 14;
        const M = suave([px(-60, -260, f), px(110, -40, f), px(260, 110, f), px(385 + s1, 260, .04), px(425 + s1, 410, -.05), px(400 + s1, 560, -f), px(325, 690, -f), px(190, 765 + s1, .02), px(50, 760, f), ...(largo ? [px(-60, 850, f), px(-110, 1080, 0), px(-90, 1400, 0)] : [px(-100, 715, 0), px(-320, 640, 0)])]);
        const X = suave([px(430, -260, -f), px(345, -40, -f), px(285, 100, -f), px(222 + s2, 240, -f * .6), px(212 + s2, 400, .05), px(262 + s2, 545, f), px(365, 645 + s2, f), px(500, 690 + s2, .04), px(640, 665, -f * .8), px(790, 590, -f), px(1000, 420, -f), px(1400, 60, 0)]);
        const L = suave([px(1400, 860, .08), px(1000, 690, .1), px(760, 570, f), px(640, 505 + s3, f), px(500, 478 + s3, f), px(350, 490 + s3, .02), px(215, 560, -f), px(140, 660, -f), px(140 + s3, 780, -f), px(190 + s3, 920, -.06), px(280, 1040, 0), px(420, 1150, 0), px(640, 1330, 0)]);
        const fim = (o, kx, ky) => { o[0] += dx + kx * ab; o[1] += ky * ab; p.empurra(o, .4, .14); };
        const fl = t * .035 + scrollY * .0008; minha.fluxo = fl; xad.fluxo = -fl; men.fluxo = fl;
        minha.curva((u, o) => { L(u, o); fim(o, .9, -.5); }); xad.curva((u, o) => { X(u, o); fim(o, -.1, 1.1); }); men.curva((u, o) => { M(u, o); fim(o, -1, .3); });
      } });
  }
  function trama(a, b, t) { minha.cores(CORES[a], CORES[b], t); Motor.acorda(); }

  /* ---- franja do rodapé: física de verdade ---- */
  {
    const sec = $('.rodape'), cv = sec.querySelector('canvas'), NOS = 13; let fios = [], pegos = null; const H = 2;
    const tons = [['#ece6d6', '#84a96f', 2], ['#84a96f', '#cdd6c2', 3], ['#ece6d6', '#ece6d6', 0], ['#b9614a', '#ece6d6', 2], ['#ece6d6', '#22232a', 1], ['#6e8a5f', '#9fb890', 3]];
    const P = new Palco(cv, { zona: sec, cordas: [], alt: H, amb: 1,
      aoMedir(p) {
        const larg = p.asp * H, esp = p.asp < 1.2 ? .125 : .135, n = min(46, Math.round(larg / esp)); if (fios.length === n) return;
        fios = []; const novas = [];
        for (let i = 0; i < n; i++) {
          const x = (i + .5) / n * larg - larg / 2, g = ((i + .5) / n * (p.asp < 1.2 ? 1 : 3)) % 1, comp = 1.0 + .62 * (1 - Math.abs(g * 2 - 1)), T = tons[(i * 7 + (i >> 2)) % 6];
          const c = new Corda({ n: 56, raio: .04, fios: 10, passo: .9, c1: T[0], c2: T[1], trama: T[2] }), nos = [];
          for (let j = 0; j < NOS; j++) nos.push({ x, y: 1.12 - comp * j / (NOS - 1), z: 0, a: x, b: 1.12 - comp * j / (NOS - 1), c: 0 });
          fios.push({ c, nos, l: comp / (NOS - 1), x }); novas.push(c);
        }
        const v = new Corda({ n: 120, raio: .055, fios: 14, c1: '#ece6d6', c2: '#ece6d6', trama: 0 }); v.solta = true; v.curva((u, o) => { o[0] = (u - .5) * (larg + .6); o[1] = .97 + .006 * sin(u * 40); o[2] = .03; });
        p.cordas = novas.concat(v);
      },
      anima(p, t, dt) {
        const h = min(dt, .033), vx = p.tx - (pegos?.x ?? p.tx), emp = max(-.35, min(.35, vel * .002)); pegos = { x: p.tx }; vel *= .8;
        for (const f of fios) {
          const { nos, l } = f;
          for (let j = 1; j < NOS; j++) {
            const q = nos[j], dx = q.x - q.a, dy = q.y - q.b, dz = q.z - q.c; q.a = q.x; q.b = q.y; q.c = q.z;
            const k = j / NOS, vento = sin(t * .9 + f.x * 1.6) * .22 + sin(t * 2.1 + f.x * 3) * .08;
            q.x += dx * .982 + (vento + emp * sin(f.x * .8 + 1)) * k * h * h * 2.4; q.y += dy * .982 - 6.5 * h * h + Math.abs(emp) * k * h * h * 6; q.z += dz * .97 - q.z * 2 * h * h;
            if (p.alvo) { const ex = q.x - p.tx, ey = q.y - p.ty, e2 = ex * ex + ey * ey; if (e2 < .07) { const e = Math.sqrt(e2) + .001, g = (.265 - e) * .22; q.x += ex / e * g + max(-.03, min(.03, vx * .25)); q.z -= g * .5; } }
          }
          for (let it = 0; it < 7; it++) for (let j = 1; j < NOS; j++) {
            const a = nos[j - 1], b = nos[j], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1e-6, g = (d - l) / d;
            if (j === 1) { b.x -= x * g; b.y -= y * g; b.z -= z * g; } else { const m = g * .5; a.x += x * m; a.y += y * m; a.z += z * m; b.x -= x * m; b.y -= y * m; b.z -= z * m; }
          }
          f.pts = nos.map(q => [q.x, q.y, q.z]); f.c.curva(suave(f.pts));
        }
      } });
    P.aoMedir(P);
  }
  return { troca, trama };
})();

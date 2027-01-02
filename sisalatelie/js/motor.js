/* Motor das cordas: desenha cordas trançadas em 3D (WebGL2) em vários <canvas>.
   Uma corda = uma curva + uma trama. Nenhuma biblioteca externa. */
const Motor = (() => {
  const MAXN = 2048, LADOS = 18;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glc = document.createElement('canvas');
  const gl = glc.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return { ok: false, calmo };

  /* ---------- shaders ---------- */
  const SOMBRA = `
uniform highp sampler2DShadow uSM; uniform mat4 uLP;
float sombra(vec3 p){
  vec3 q=(uLP*vec4(p,1.)).xyz*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 1.;
  float s=0.; vec2 px=1.6/vec2(textureSize(uSM,0));
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) s+=texture(uSM,vec3(q.xy+vec2(i,j)*px,q.z-.0035));
  return s/9.;
}`;
  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aG; layout(location=1) in vec3 aP; layout(location=2) in vec3 aN;
uniform highp sampler2D uR; uniform mat4 uVP,uM; uniform float uTip,uRaio,uTipo,uLen;
out vec3 vP,vN,vT,vB; out vec2 vU; out float vS;
void main(){
  vec3 p,n; vT=vec3(1,0,0); vB=vec3(0,1,0); vS=0.; vU=vec2(0);
  if(uTipo<.5){
    int i=int(aG.x+.5);
    vec4 a=texelFetch(uR,ivec2(i,0),0); vec3 N=texelFetch(uR,ivec2(i,1),0).xyz, T=texelFetch(uR,ivec2(i,2),0).xyz;
    vec3 B=cross(T,N); float th=aG.y*6.2831853;
    float fim=min(a.w,uTip-a.w)/uRaio; float r=uRaio*sqrt(clamp(1.-pow(1.-clamp(fim,0.,1.),2.),0.,1.));
    n=cos(th)*N+sin(th)*B; p=a.xyz+n*r; vT=mat3(uM)*T; vB=mat3(uM)*(cos(th)*B-sin(th)*N); vU=vec2(aG.y,0); vS=a.w;
  } else { p=aP; n=aN; }
  vec4 w=uM*vec4(p,1.); vP=w.xyz; vN=mat3(uM)*n; gl_Position=uVP*w;
}`;
  const FS = `#version 300 es
precision highp float;
in vec3 vP,vN,vT,vB; in vec2 vU; in float vS; out vec4 o;
uniform vec3 uCam,uLuz,uA1,uA2,uB1,uB2,uBulbo; uniform float uPA,uPB,uWipe,uFios,uPasso,uRaio,uFluxo,uTipo,uBrilho,uGlow,uEmis,uAmb;
${SOMBRA}
float alt(vec2 uv){
  vec2 q=vec2(uv.x+uv.y,uv.x-uv.y),c=floor(q),f=fract(q)-.5;
  vec2 g=mod(c.x+c.y,2.)<.5?f:f.yx;
  return sqrt(max(0.,1.-3.5*g.x*g.x))*(1.-1.7*g.y*g.y);
}
vec3 trama(float pt,vec3 a,vec3 b,vec2 c,float par,vec2 uv){
  float N=uFios;
  if(pt<.5) return a;
  if(pt<1.5) return par<.5?b:a;
  if(pt<2.5){ float i=mod(par<.5?c.x:c.y,N); return (par<.5? i<2. : i<1.)?b:a; }
  float p=uv.y/N*6.2831853, th=uv.x/N*6.2831853;
  float w=.5+.5*sin(th+1.3*sin(p*.5)+.7*sin(p*.75+1.)-.6);
  return mix(a,b,smoothstep(.3,.8,w));
}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vP),L=uLuz; vec3 alb; float h=1.,det=1.;
  if(uTipo<.5){
    vec2 uv=vec2(vU.x*uFios,(vS+uFluxo)*uFios/(6.2831853*uRaio)*uPasso);
    float fw=max(fwidth(vU.x)*uFios, fwidth(vS)*uFios/(6.2831853*uRaio)*uPasso);
    if(fw>1.) fw=.3; det=1.-smoothstep(.22,.75,fw);
    vec2 q=vec2(uv.x+uv.y,uv.x-uv.y),c=floor(q),f=fract(q)-.5; float par=mod(c.x+c.y,2.);
    vec2 g=par<.5?f:f.yx;
    h=alt(uv); float e=.05; float hu=(alt(uv+vec2(e,0))-alt(uv-vec2(e,0)))/(2.*e), hv=(alt(uv+vec2(0,e))-alt(uv-vec2(0,e)))/(2.*e);
    float fio=sin(g.x*44.+g.y*5.);
    N=normalize(N-.36*det*(hu*normalize(vB)+hv*normalize(vT)));
    vec3 ca=trama(uPA,uA1,uA2,c,par,uv), cb=trama(uPB,uB1,uB2,c,par,uv);
    alb=mix(cb,ca,smoothstep(.14,-.14,vS-uWipe));
    float fd=det*(1.-smoothstep(.03,.1,fw));
    alb*=1.+.10*fio*fd; alb*=mix(1.,mix(.3,1.08,smoothstep(0.,.75,h)),.25+.75*det);
  } else alb=uA1;
  float nl=dot(N,L), sh=sombra(vP+normalize(vN)*.012);
  float dif=clamp(nl*.8+.2,0.,1.)*mix(.25,1.,sh);
  float nv=clamp(dot(N,V),0.,1.);
  vec3 amb=mix(vec3(.24,.23,.25),vec3(.50,.50,.52),N.y*.5+.5)*uAmb*mix(.72,1.,sh);
  vec3 cor=alb*(amb+dif*vec3(1.02,.99,.95)*.84);
  cor+=alb*pow(1.-nv,3.)*.35;
  vec3 H=normalize(L+V); cor+=uBrilho*pow(max(dot(N,H),0.),uTipo<.5?18.:60.)*sh*mix(.3,1.,h);
  if(uGlow>0.){ vec3 d=uBulbo-vP; float l=length(d); cor+=alb*vec3(1.,.66,.3)*uGlow*(max(dot(N,d/l),0.)+.10)/(l*l*2.+.12); }
  cor+=uEmis*vec3(1.,.78,.45);
  cor=cor/(1.+max(cor-.8,0.)*.5);
  o=vec4(pow(clamp(cor,0.,1.),vec3(1./2.2)),1.);
}`;
  const VS_S = VS.replace('out vec3 vP', 'out vec3 vP');
  const FS_S = `#version 300 es
precision mediump float; out vec4 o; void main(){o=vec4(1);}`;
  const VS_T = `#version 300 es
precision highp float; layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec2 uTam; out vec2 v; out vec3 vP;
void main(){ vP=vec3(a*uTam,0.); v=a*.5+.5; gl_Position=uVP*vec4(vP,1.); }`;
  const FS_T = `#version 300 es
precision highp float; in vec2 v; in vec3 vP; uniform sampler2D uTex; uniform float uAlfa; out vec4 o; ${SOMBRA}
void main(){ vec4 t=texture(uTex,v)*uAlfa; if(t.a<.01) discard; float s=sombra(vP+vec3(0,0,.01)); o=vec4(t.rgb*mix(.72,1.,s),t.a); }`;

  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  const P = prog(VS, FS), PS = prog(VS_S, FS_S), PT = prog(VS_T, FS_T);

  /* ---------- malha compartilhada dos tubos ---------- */
  const vaoTubo = gl.createVertexArray(); gl.bindVertexArray(vaoTubo);
  {
    const v = new Float32Array(MAXN * (LADOS + 1) * 2); let k = 0;
    for (let i = 0; i < MAXN; i++) for (let j = 0; j <= LADOS; j++) { v[k++] = i; v[k++] = j / LADOS; }
    const ix = new Uint32Array((MAXN - 1) * LADOS * 6); k = 0; const w = LADOS + 1;
    for (let i = 0; i < MAXN - 1; i++) for (let j = 0; j < LADOS; j++) {
      const a = i * w + j; ix[k++] = a; ix[k++] = a + 1; ix[k++] = a + w; ix[k++] = a + 1; ix[k++] = a + w + 1; ix[k++] = a + w;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  }
  const vaoQuad = gl.createVertexArray(); gl.bindVertexArray(vaoQuad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);

  /* ---------- mapa de sombra ---------- */
  const TS = Math.min(innerWidth, innerHeight) > 700 ? 2048 : 1024;
  const sm = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sm);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, TS, TS);
  for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sm, 0);
  gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ---------- matemática ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const giro = (x, y, z = 0, px = 0, py = 0) => {
    const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    return new Float32Array([e * c, f * a + e * d * b, f * b - e * d * a, 0, -f * c, e * a - f * d * b, e * b + f * d * a, 0, d, -c * b, c * a, 0, px, py, 0, 1]);
  };
  const ID = giro(0, 0);
  const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const LUZ = norm([-.45, .8, .85]);
  const lr = norm([LUZ[2], 0, -LUZ[0]]);
  const lu = [LUZ[1] * lr[2] - LUZ[2] * lr[1], LUZ[2] * lr[0] - LUZ[0] * lr[2], LUZ[0] * lr[1] - LUZ[1] * lr[0]];
  const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

  /* ---------- corda ---------- */
  class Corda {
    constructor({ raio = .05, n = 200, fios = 12, passo = .8, c1 = '#888888', c2 = '#ffffff', trama = 0, brilho = .07 }) {
      Object.assign(this, { raio, n: Math.min(n, MAXN), fios, passo, brilho });
      this.a = { c1: hex(c1), c2: hex(c2), t: trama }; this.b = this.a; this.wipe = 1e4; this.tip = 1e4; this.cresce = 1; this.fluxo = 0; this.len = 1;
      this.d = new Float32Array(this.n * 12); this.tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, this.n, 3);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    cores(c1, c2, trama) { // a cor nova corre pela corda
      this.b = this.a; this.a = { c1: hex(c1), c2: hex(c2), t: trama }; this.wipe = calmo ? 1e4 : -.2;
    }
    curva(fn) { // fn(u, saida) com u de 0 a 1
      const { d, n } = this, w = n * 4, t = [0, 0, 0]; let s = 0;
      for (let i = 0; i < n; i++) {
        fn(i / (n - 1), t); const k = i * 4; d[k] = t[0]; d[k + 1] = t[1]; d[k + 2] = t[2];
        if (i) s += Math.hypot(d[k] - d[k - 4], d[k + 1] - d[k - 3], d[k + 2] - d[k - 2]);
        d[k + 3] = s;
      }
      this.len = s; let nx = .13, ny = .21, nz = 1;
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1) * 4, b = Math.min(n - 1, i + 1) * 4;
        let x = d[b] - d[a], y = d[b + 1] - d[a + 1], z = d[b + 2] - d[a + 2], l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
        const p = nx * x + ny * y + nz * z; nx -= p * x; ny -= p * y; nz -= p * z; l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        const k = w + i * 4, m = 2 * w + i * 4; d[k] = nx; d[k + 1] = ny; d[k + 2] = nz; d[m] = x; d[m + 1] = y; d[m + 2] = z;
      }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, 3, gl.RGBA, gl.FLOAT, d);
      return this;
    }
    anda(dt) { if (this.wipe < 1e3) { this.wipe += dt * Math.max(1.2, this.len / 1.1); if (this.wipe > this.len + .3) this.wipe = 1e4; } }
  }

  /* ---------- sólidos ---------- */
  class Solido {
    constructor(grade, linhas, cols, { cor = '#333333', brilho = .2, emis = 0, polo = [0, 1, 0] } = {}) { // grade(u,v) -> [x,y,z]
      this.cor = hex(cor); this.brilho = brilho; this.emis = emis; this.mostra = 1;
      const v = [], ix = [], e = 1e-3, w = cols + 1;
      for (let i = 0; i <= linhas; i++) for (let j = 0; j <= cols; j++) {
        const a = i / linhas, b = j / cols, p = grade(a, b), q = grade(Math.min(1, a + e), b), q0 = grade(Math.max(0, a - e), b), r = grade(a, b + e), r0 = grade(a, b - e);
        const x = q.map((k, m) => k - q0[m]), y = r.map((k, m) => k - r0[m]);
        let N = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
        if (Math.hypot(...N) < 1e-12) N = i ? polo.map(k => -k) : polo; v.push(...p, ...norm(N));
      }
      for (let i = 0; i < linhas; i++) for (let j = 0; j < cols; j++) { const a = i * w + j; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
      this.n = ix.length; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
    }
  }
  const esfera = (r, y = 0, o) => new Solido((u, v) => { const a = u * Math.PI, b = -v * 2 * Math.PI; return [r * Math.sin(a) * Math.cos(b), y + r * Math.cos(a), r * Math.sin(a) * Math.sin(b)]; }, 20, 28, o);
  const aro = (R, r, y, o) => new Solido((u, v) => { const a = u * 2 * Math.PI, b = v * 2 * Math.PI, k = R + r * Math.cos(b); return [k * Math.cos(a), y + k * Math.sin(a), r * Math.sin(b)]; }, 48, 12, o);
  const placa = (w, h, d, c, x, y, z, o) => new Solido((u, v) => { // caixa de cantos redondos
    const a = -v * 2 * Math.PI, t = Math.min(1, Math.max(0, u)) * 4; let k, zz; const b = d * .5;
    if (t < 1) { k = t; zz = b; } else if (t < 3) { const q = (t - 1) / 2 * Math.PI; k = 1; zz = b * Math.cos(q); } else { k = 4 - t; zz = -b; }
    const ins = t >= 1 && t < 3 ? b * (1 - Math.sin((t - 1) / 2 * Math.PI)) : b;
    const C = Math.cos(a), S = Math.sin(a), q = .22, px = Math.sign(C) * Math.pow(Math.abs(C), q), py = Math.sign(S) * Math.pow(Math.abs(S), q);
    return [x + px * (w / 2 - ins) * k, y + py * (h / 2 - ins) * k, z + zz];
  }, 32, 96, { polo: [0, 0, 1], ...o });

  /* ---------- palcos ---------- */
  const palcos = []; let dprMax = innerWidth < 800 ? 1.75 : 2, lentos = 0;
  class Palco {
    constructor(canvas, o) {
      Object.assign(this, { canvas, ctx: canvas.getContext('2d'), alt: 2, dist: 6, cordas: [], solidos: [], M: ID, amb: 1, glow: 0, bulbo: [0, 0, 0], visivel: false, t: 0, sujo: true, texto: null, alfa: 1, mx: 0, my: 0, forca: 0, alvo: 0, tx: 0, ty: 0 }, o);
      new IntersectionObserver(e => { this.visivel = e[e.length - 1].isIntersecting; this.sujo = true; acorda(); }, { rootMargin: '80px' }).observe(canvas);
      new ResizeObserver(() => this.mede()).observe(canvas); this.mede();
      const zona = this.zona || canvas;
      zona.addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect(); this.tx = ((e.clientX - r.left) / r.width - .5) * this.alt * this.asp; this.ty = (.5 - (e.clientY - r.top) / r.height) * this.alt;
        if (!this.alvo) { this.mx = this.tx; this.my = this.ty; } this.alvo = 1;
      }, { passive: true });
      for (const n of ['pointerleave', 'pointerup', 'pointercancel']) zona.addEventListener(n, e => { if (n === 'pointerleave' || e.pointerType !== 'mouse') this.alvo = 0; });
      palcos.push(this);
    }
    mede() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
      const k = Math.min(devicePixelRatio || 1, dprMax); this.w = Math.round(w * k); this.h = Math.round(h * k); this.k = k; this.asp = w / h;
      if (this.canvas.width !== this.w) this.canvas.width = this.w; if (this.canvas.height !== this.h) this.canvas.height = this.h;
      this.sujo = true; this.aoMedir?.(this); acorda();
    }
    empurra(p, raio = .32, f = .16) { // o ponteiro afasta a corda
      if (this.forca < .01) return; const x = p[0] - this.mx, y = p[1] - this.my, q = x * x + y * y, g = this.forca * f * Math.exp(-q / (raio * raio)), l = Math.sqrt(q) + .05;
      p[0] += x / l * g; p[1] += y / l * g; p[2] += g * .5;
    }
    poeTexto(cv) {
      this.texto ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texto);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    }
    desenha() {
      const { w, h } = this, D = this.dist, f = 2 * D / this.alt;
      if (glc.width < w || glc.height < h) { glc.width = Math.max(glc.width, w); glc.height = Math.max(glc.height, h); }
      const ne = .5, fa = 30;
      const VP = mul(new Float32Array([f / this.asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + ne) / (ne - fa), -1, 0, 0, 2 * fa * ne / (ne - fa), 0]), new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -D, 1]));
      const sx = 1 / (this.alt * .5 * Math.max(this.asp, .8) * 1.12), sy = 1 / (this.alt * .68), sz = 1 / 4;
      const LP = new Float32Array([lr[0] * sx, lu[0] * sy, -LUZ[0] * sz, 0, lr[1] * sx, lu[1] * sy, -LUZ[1] * sz, 0, lr[2] * sx, lu[2] * sy, -LUZ[2] * sz, 0, 0, 0, 0, 1]);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, TS, TS); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.u.uVP, false, LP); this.objetos(PS.u, false);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sm);
      const u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uLP, false, LP); gl.uniform1i(u.uSM, 1);
      gl.uniform3f(u.uCam, 0, 0, D); gl.uniform3fv(u.uLuz, LUZ); gl.uniform1f(u.uAmb, this.amb); gl.uniform1f(u.uGlow, this.glow); gl.uniform3fv(u.uBulbo, this.bulbo);
      this.objetos(u, true);
      if (this.texto) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(PT.p); gl.bindVertexArray(vaoQuad);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texto); gl.uniform1i(PT.u.uTex, 0); gl.uniform1i(PT.u.uSM, 1);
        gl.uniformMatrix4fv(PT.u.uVP, false, VP); gl.uniformMatrix4fv(PT.u.uLP, false, LP); gl.uniform2f(PT.u.uTam, this.alt * this.asp / 2, this.alt / 2); gl.uniform1f(PT.u.uAlfa, this.alfa);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      this.ctx.globalCompositeOperation = 'copy'; this.ctx.drawImage(glc, 0, glc.height - h, w, h, 0, 0, w, h);
    }
    objetos(u, cor) {
      gl.uniformMatrix4fv(u.uM, false, this.M); gl.uniform1i(u.uR, 0); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1f(u.uTipo, 0); gl.bindVertexArray(vaoTubo);
      if (cor) gl.uniform1f(u.uEmis, 0);
      for (const c of this.cordas) {
        if (c.cresce <= 0) continue;
        gl.bindTexture(gl.TEXTURE_2D, c.tex); const tip = c.cresce >= 1 && c.solta ? 1e4 : c.len * Math.min(1, c.cresce); gl.uniform1f(u.uTip, tip); gl.uniform1f(u.uRaio, c.raio);
        if (cor) {
          gl.uniform3fv(u.uA1, c.a.c1); gl.uniform3fv(u.uA2, c.a.c2); gl.uniform3fv(u.uB1, c.b.c1); gl.uniform3fv(u.uB2, c.b.c2);
          gl.uniform1f(u.uPA, c.a.t); gl.uniform1f(u.uPB, c.b.t); gl.uniform1f(u.uWipe, c.wipe); gl.uniform1f(u.uFios, c.fios); gl.uniform1f(u.uPasso, c.passo);
          gl.uniform1f(u.uBrilho, c.brilho); gl.uniform1f(u.uFluxo, c.fluxo % (4 * 6.2831853 * c.raio / c.passo));
        }
        gl.drawElements(gl.TRIANGLES, (c.n - 1) * LADOS * 6, gl.UNSIGNED_INT, 0);
      }
      gl.uniform1f(u.uTipo, 1);
      for (const s of this.solidos) {
        if (!s.mostra) continue;
        if (cor) { gl.uniform3fv(u.uA1, s.cor); gl.uniform1f(u.uBrilho, s.brilho); gl.uniform1f(u.uEmis, s.emis); }
        gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_INT, 0);
      }
    }
  }

  /* ---------- laço ---------- */
  let antes = 0, rodando = false;
  function quadro(agora) {
    const bruto = agora - antes, dt = Math.min(.05, bruto / 1000); antes = agora; let algum = false;
    for (const p of palcos) {
      if (!p.visivel || !p.w) continue; algum = true;
      if (calmo && !p.sujo) continue;
      p.t += dt; p.forca += (p.alvo - p.forca) * Math.min(1, dt * 5); p.mx += (p.tx - p.mx) * Math.min(1, dt * 9); p.my += (p.ty - p.my) * Math.min(1, dt * 9);
      for (const c of p.cordas) c.anda(dt);
      p.anima?.(p, calmo ? 99 : p.t, dt); p.sujo = false; p.desenha();
    }
    // aparelho lento: baixa a resolução uma vez ou duas, nunca a animação
    lentos = bruto > 30 && bruto < 400 ? lentos + 1 : Math.max(0, lentos - 1);
    if (lentos > 45 && dprMax > 1) { dprMax = Math.max(1, dprMax - .5); lentos = 0; palcos.forEach(p => p.mede()); }
    if (algum && !document.hidden) requestAnimationFrame(quadro); else rodando = false;
  }
  function acorda() { if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } }
  document.addEventListener('visibilitychange', acorda);

  /* curva suave (Catmull-Rom) por pontos [x,y,z] */
  const suave = pts => { const m = pts.length - 1; return (u, o) => {
    const t = Math.min(m - 1e-6, u * m), i = Math.floor(t), f = t - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(m, i + 2)];
    for (let k = 0; k < 3; k++) o[k] = .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f);
  }; };
  /* curva ainda mais macia (B-spline): passa perto dos pontos, sem quinas */
  const macia = pts => { const m = pts.length - 1; return (u, o) => {
    const t = Math.min(m - 1e-6, u * m), i = Math.floor(t), f = t - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(m, i + 2)], g = 1 - f;
    for (let k = 0; k < 3; k++) o[k] = (g * g * g * a[k] + (3 * f * f * f - 6 * f * f + 4) * b[k] + (-3 * f * f * f + 3 * f * f + 3 * f + 1) * c[k] + f * f * f * d[k]) / 6;
  }; };
  return { ok: true, calmo, macia, Corda, Solido, Palco, esfera, aro, placa, giro, suave, acorda };
})();

/* Puts wind in the kite at the top of the Kite page. The picture stays the picture: it is laid over the same kite in 3D, seen from the same camera,
   and the fabric between the struts is free to move. Moving the pointer, or a finger, sends a gust that travels through the cloth.
   Without WebGL 2, or with Reduce Motion on, the page shows hero.jpg as before. */
(() => {
const cv = document.getElementById('kite'), gl = cv && cv.getContext('webgl2', {alpha: false, antialias: true, powerPreference: 'low-power'});
if (!gl) return;
/* ---------- the kite and the camera of the original picture (meters) ---------- */
const SMALL = innerWidth < 760, FOCUS = [.5, .45], RATIO = 16 / 9, WIDE = 1.2; /* part of the picture kept in view, its shape, and how much wider the layers are than hero.jpg */
const NS = SMALL ? 145 : 217, NT = SMALL ? 33 : 49, CELLS = 6, SPAN = 12.2, CH = 2.5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (s, t, sag) => { const an = s * 1.22, ch = CH * Math.sqrt(clamp(1 - Math.pow(Math.abs(s) / 1.06, 2.6), .02, 1)), f = Math.abs(Math.sin(Math.PI * (s + 1) / 2 * CELLS)), T = clamp(t, 0, 1);
  const r = 5 + .17 * f * Math.sin(Math.PI * Math.pow(T, .7)) * sag + .34 * ch / CH * Math.sin(Math.PI * Math.pow(t, .65)); return [r * Math.sin(an), -1.15 * Math.pow(Math.abs(s), 2.2) - ch * t - .08 * f * Math.pow(t, 6) * ch, r * Math.cos(an) * .92] };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) };
const EYE = [-1.8, -6.6, .1], F = unit(sub([1.35, -.6, 4.75], EYE)), R = unit(cross(F, [0, 0, 1])), U = cross(R, F), LENS = 2 * 24 / 36;
/* where a point lands in hero.jpg, 0 to 1 from the top left */
const pic = p => { const q = sub(p, EYE), z = dot(q, F); return [.5 + dot(q, R) / z * LENS / 2, .5 - dot(q, U) / z * LENS / 2 * RATIO] };

/* ---------- fabric color for a given amount of light, measured from the picture's own cloth ---------- */
const TONE = [[.05, 52, 1, 0], [.12, 84, 2, 0], [.207, 112, 3, 1], [.288, 136, 3, 0], [.402, 164, 7, 0], [.561, 192, 20, 0], [.783, 218, 36, 3], [.925, 228, 51, 16], [1.09, 236, 66, 41], [1.29, 243, 83, 60], [1.52, 247, 93, 71], [2.1, 251, 122, 103], [3.2, 254, 158, 142]];
const LO = Math.log(.05), HI = Math.log(3.2), TN = 256, lut = new Uint8Array(TN * 2 * 4);
const colorOf = l => { let i = 0; while (i < TONE.length - 2 && Math.log(TONE[i + 1][0]) < l) i++; const a = TONE[i], b = TONE[i + 1], k = clamp((l - Math.log(a[0])) / (Math.log(b[0]) - Math.log(a[0])), 0, 1); return [1, 2, 3].map(c => a[c] + (b[c] - a[c]) * k) };
for (let i = 0; i < TN; i++) { const c = colorOf(LO + (HI - LO) * i / (TN - 1)); lut.set([c[0], c[1], c[2], 255], i * 4); /* second row: from red + green back to light */
  const want = i / (TN - 1) * 412; let a = LO, b = HI; for (let k = 0; k < 24; k++) { const m = (a + b) / 2, q = colorOf(m); q[0] + q[1] < want ? a = m : b = m } const v = (a - LO) / (HI - LO) * 65535; lut.set([v >> 8, v & 255, 0, 255], (TN + i) * 4) }

/* ---------- drawing ---------- */
const V = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 g;layout(location=3)in vec2 uv;
uniform sampler2D uCloth;uniform vec3 uEye,uF,uR,uU,uMove;uniform vec4 uView;uniform float uT,uIsTube;out vec2 vUV,vG;out vec3 vP;out float vH;
void main(){vec4 c=textureLod(uCloth,g,0.);float s=abs(g.x*2.-1.);vec3 q=p+n*c.x*mix(1.,.30,uIsTube);
 q+=uMove*(.6+.4*s)+vec3(0.,0.,-1.)*s*s*.075*sin(uT*.83); /* the whole kite rides the wind */
 q-=uEye;float z=dot(q,uF);vec2 k=vec2(.5+dot(q,uR)/z*${(LENS / 2).toFixed(6)},.5-dot(q,uU)/z*${(LENS / 2 * RATIO).toFixed(6)});
 k=(k-uView.xy)/uView.zw;gl_Position=vec4(k.x*2.-1.,1.-k.y*2.,(z-8.)/12.,1.);vUV=(uv-.5)/${WIDE.toFixed(3)}+.5;vG=g;vP=q;vH=c.x;}`;
const FC = `#version 300 es
precision highp float;in vec2 vUV,vG;in vec3 vP;in float vH;uniform sampler2D uPic,uCloth,uLut,uBase,uBs,uBt;uniform float uIsTube;out vec4 o;
float light(vec3 c){float k=clamp((c.r+c.g)*255./412.,0.,1.);vec2 e=vec2(k*${TN - 1}.,0.);float i=floor(e.x),f=e.x-i;vec2 a=texelFetch(uLut,ivec2(int(i),1),0).rg,b=texelFetch(uLut,ivec2(min(int(i)+1,${TN - 1}),1),0).rg;return mix((a.r*65280.+a.g*255.)/65535.,(b.r*65280.+b.g*255.)/65535.,f);}
vec3 color(float l){return texture(uLut,vec2((clamp(l,0.,1.)*${TN - 1}.+.5)/${TN}.,.25)).rgb;}
void main(){vec4 t=texture(uPic,vUV);if(uIsTube>.5){o=t;return;}
 vec4 c=texture(uCloth,vG);vec3 n=normalize(texture(uBase,vG).xyz),bs=texture(uBs,vG).xyz,bt=texture(uBt,vG).xyz;
 /* the sun is behind the cloth: where a ripple turns toward it the fabric glows, where it turns away it deepens */
 vec3 m=normalize(n-bs*c.y-bt*c.z),S=normalize(vec3(.35,-.35,1.));float a=.17+1.18*max(dot(n,S),0.),b=.17+1.18*max(dot(m,S),0.);
 float slope=dot(c.yz,vec2(.42,-1.));float turn=log(b/a)+1.55*slope/(1.+1.1*abs(slope));vec3 v=normalize(vP);float gl=pow(max(dot(reflect(v,-m),normalize(vec3(-.45,-.85,.05))),0.),18.)-pow(max(dot(reflect(v,-n),normalize(vec3(-.45,-.85,.05))),0.),18.);
 vec3 rgb=t.a>.001?t.rgb/t.a:t.rgb;float L=light(rgb),D=turn/${(HI - LO).toFixed(5)};vec3 q=rgb+color(L+D)-color(L)+vec3(.05,.13,.11)*gl;
 o=vec4(clamp(q,0.,1.)*t.a,t.a);}`;
const VS = `#version 300 es
uniform vec4 uView;out vec2 vUV;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,1.,1.);vUV=(uView.xy+vec2(q.x,1.-q.y)*uView.zw-.5)/${WIDE.toFixed(3)}+.5;}`;
const FS = `#version 300 es
precision highp float;in vec2 vUV;uniform sampler2D uPic;out vec4 o;void main(){o=vec4(texture(uPic,vUV).rgb+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.,1.);}`;
const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'shader'); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) } return {p, u} };
let cloth, sky; try { cloth = prog(V, FC); sky = prog(VS, FS) } catch (e) { console.warn(e); return }
const tex = (unit, w, h, inf, fmt, type, data, near) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, type, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, near ? gl.NEAREST : gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t };

/* ---------- the two meshes ---------- */
const mesh = (P, I) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.STATIC_DRAW); [3, 3, 2, 2].reduce((o, n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o * 4); return o + n }, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(I), gl.STATIC_DRAW); return {v, n: I.length} };
const G = (s, t) => [((s + 1) / 2 * (NS - 1) + .5) / NS, (t * (NT - 1) + .5) / NT], e = 1e-3;
const frame = (s, t) => { const a = clamp(s, -.995, .995), b = clamp(t, .012, .99), ds = sub(at(a + e, b, 1), at(a - e, b, 1)).map(v => v / 2 / e), dt = sub(at(a, b + e, 1), at(a, b - e, 1)).map(v => v / 2 / e); let n = unit(cross(ds, dt)); if (n[2] * Math.cos(s * 1.22) + n[0] * Math.sin(s * 1.22) < 0) n = n.map(v => -v); return {n, ds, dt} };
const N = new Float32Array(NS * NT * 4), Bs = N.slice(), Bt = N.slice(), free = new Float32Array(NS * NT), spots = [];
let sheet, frames; {
  const P = [], I = [], TE = 1.010; for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const s = i / (NS - 1) * 2 - 1, t = j / (NT - 1), q = at(s, j === NT - 1 ? TE : t, 1), f = frame(s, t), k = j * NS + i; P.push(...q, ...f.n, ...G(s, t), ...pic(q));
    /* gradients per meter, so a slope of the cloth tilts its normal the right way */
    const ls = dot(f.ds, f.ds), lt = dot(f.dt, f.dt); N.set(f.n, k * 4); Bs.set(f.ds.map(v => v / ls), k * 4); Bt.set(f.dt.map(v => v / lt), k * 4);
    const c = Math.abs(Math.sin(Math.PI * i / (NS - 1) * CELLS)); free[k] = Math.pow(c, .75) * Math.min(1, Math.pow(t / .38, 1.25)) * (1 - .28 * Math.pow(t, 6)) + .10 * t * t * t; spots.push(pic(q)); if (i && j) I.push(k, k - 1, k - NS, k - 1, k - NS - 1, k - NS) }
  sheet = mesh(P, I);
  const Q = [], K = [], tube = (line, rad, st) => { const M = 14, b = Q.length / 10, L = line.length; line.forEach((c, i) => { const T = unit(sub(line[Math.min(L - 1, i + 1)], line[Math.max(0, i - 1)])), x = unit(cross(T, Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), y = cross(T, x), [s, t] = st(i), n = frame(s, t).n; for (let k = 0; k < M; k++) { const a = k / M * Math.PI * 2, r = rad(i), q = c.map((v, d) => v + r * (x[d] * Math.cos(a) + y[d] * Math.sin(a))); Q.push(...q, ...n, ...G(s, t), ...pic(q)); if (i) { const o = b + i * M + k, w = b + i * M + (k + 1) % M; K.push(o, w, o - M, w, w - M, o - M) } } }); /* close the end */
      const c = line[L - 1], d = unit(sub(c, line[L - 2])), q = c.map((v, i) => v + d[i] * .03), z = Q.length / 10, [s, t] = st(L - 1); Q.push(...q, ...frame(s, t).n, ...G(s, t), ...pic(q)); for (let k = 0; k < M; k++) K.push(z, z - M + k, z - M + (k + 1) % M) };
  for (let i = 1; i < CELLS; i++) { const s = i / CELLS * 2 - 1; tube([...Array(40)].map((_, k) => { const p = at(s, k / 39 * .97, 0); return [p[0] * .985, p[1], p[2] * .985] }), k => .095 * (1 - .55 * k / 39 * .97) * 1.10 + .004, k => [s, k / 39 * .97]) }
  tube([...Array(220)].map((_, k) => at(k / 219 * 2 - 1, 0, 0)), k => .17 * (1 - .62 * Math.pow(Math.abs(k / 219 * 2 - 1), 2.2)) * 1.05 + .004, k => [k / 219 * 2 - 1, 0]); frames = mesh(Q, K) }
tex(3, NS, NT, gl.RGBA16F, gl.RGBA, gl.FLOAT, N); tex(4, NS, NT, gl.RGBA16F, gl.RGBA, gl.FLOAT, Bs); tex(5, NS, NT, gl.RGBA16F, gl.RGBA, gl.FLOAT, Bt); tex(6, TN, 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, lut, true);

/* ---------- the wind in the cloth ----------
   h height of the fabric, v its speed, a how rough the air is there. Tension pulls the cloth flat, the wind carries every ripple from the leading edge to the trailing edge */
const SZ = NS * NT, out = new Float32Array(SZ * 4), dS = SPAN / (NS - 1), dT = CH / (NT - 1), STEP = 1 / 90; let h = new Float32Array(SZ), v = h.slice(), a = h.slice(), h2 = h.slice(), v2 = h.slice(), a2 = h.slice();
const WIND = 2.5, TENSE = 3.4, gusts = [];
let time = 20, rest = 0, flat = false;
function step() {
  const back = WIND * STEP / dT, ks = TENSE * STEP / dS / dS, kt = TENSE * STEP / dT / dT, damp = Math.exp(-1.5 * STEP), fade = Math.exp(-.55 * STEP);
  for (const g of gusts) { g.life -= STEP; g.x += g.vx * STEP; g.y += g.vy * STEP; const k = Math.exp(-STEP * 2.2); g.vx *= k; g.vy *= k }
  while (gusts.length && gusts[0].life <= 0) gusts.shift();
  for (let j = 0; j < NT; j++) { const up = Math.max(0, j - back), j0 = up | 0, f = up - j0, r0 = j0 * NS, r1 = Math.min(NT - 1, j0 + 1) * NS, row = j * NS, uA = Math.max(0, j - back * .5), ja = uA | 0, fa = uA - ja, q0 = ja * NS, q1 = Math.min(NT - 1, ja + 1) * NS, n = Math.max(0, j - 1) * NS, s = Math.min(NT - 1, j + 1) * NS;
    for (let i = 0; i < NS; i++) { const k = row + i, l = i ? k - 1 : k, r = i < NS - 1 ? k + 1 : k, H = h[r0 + i] * (1 - f) + h[r1 + i] * f, W = v[r0 + i] * (1 - f) + v[r1 + i] * f;
      const lap = (h[l] + h[r] - 2 * h[k]) * ks + (h[n + i] + h[s + i] - 2 * h[k]) * kt, w = free[k]; let sp = (W + lap - H * 9 * STEP) * damp;
      v2[k] = sp; a2[k] = (a[q0 + i] * (1 - fa) + a[q1 + i] * fa) * fade; h2[k] = (H + sp * STEP) * (w > .98 ? 1 : 1 - (1 - w) * .22) } }
  for (const g of gusts) { const p = g.p * Math.min(1, g.life * 1.6), R2 = g.r * g.r, reach = g.r * 2.2; for (let k = 0; k < SZ; k++) { const q = spots[k], dx = (q[0] - g.x) * RATIO, dy = q[1] - g.y; if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue; const w = Math.exp(-(dx * dx + dy * dy) / R2); v2[k] += w * p * STEP * 34 * free[k]; a2[k] = Math.min(2, a2[k] + w * p * STEP * 26) } }
  [h, h2, v, v2, a, a2] = [h2, h, v2, v, a2, a];
}
function shape() { /* the steady breeze is a set of waves running down the cloth; a gust makes them taller there */
  if (flat) return out.fill(0);
  const T = time, sin = Math.sin; for (let j = 0; j < NT; j++) { const y = j * dT, t = j / (NT - 1), edge = t * t * t * t; for (let i = 0; i < NS; i++) { const k = j * NS + i, x = i * dS, w = free[k], lull = .55 + .45 * sin(x * .8 - T * .55 + sin(y * .9 + T * .3)), A = a[k] / (1 + a[k] * .35);
      const bend = .55 * sin(x * 1.25 + T * .23) + .25 * sin(x * 2.9 - T * .4), warp = .5 * sin(y * 1.9 - T * 1.3 + x * .7);
      /* folds, not sine waves: narrow crests with wide hollows between them */
      const p1 = 5.4 * y + bend * 2.4 + .6 * x + warp - T * 8.4, p2 = 8.6 * y - bend * 2.8 - 1.5 * x + warp - T * 13.2, p3 = 13.5 * y + 2.6 * x + bend * 3.4 - T * 21, p4 = 19 * y - 4.1 * x + bend * 2 - T * 29;
      const big = (Math.exp(1.15 * sin(p1)) - 1.36) * .0165 + (Math.exp(1.1 * sin(p2)) - 1.33) * .0082, small = sin(p3) * .0042 + sin(p4) * .0021;
      const u = h[k], soft = u / (1 + Math.abs(u) * 7);
      out[k * 4] = soft + w * (big * (.8 * lull + A * 1.7) + small * (.6 * lull + A * 3.4)) + edge * (.3 + w) * sin(3.4 * x + bend * 3 - T * 17 + 6 * t) * .009 * (.6 + A * 1.6) } }
  for (let j = 0; j < NT; j++) for (let i = 0; i < NS; i++) { const k = j * NS + i, l = i ? k - 1 : k, r = i < NS - 1 ? k + 1 : k, n = j ? k - NS : k, s = j < NT - 1 ? k + NS : k;
    out[k * 4 + 1] = (out[r * 4] - out[l * 4]) / (r - l) * (NS - 1) / 2; out[k * 4 + 2] = (out[s * 4] - out[n * 4]) / ((s - n) / NS) * (NT - 1) }
}
tex(2, NS, NT, gl.RGBA16F, gl.RGBA, gl.FLOAT, out);

/* ---------- on the page ---------- */
const calm = matchMedia('(prefers-reduced-motion:reduce)'), head = cv.parentNode; let last = 0, raf = 0, vis = true, ready = false, scale = 2, slow = 0, view = [0, 0, 1, 1], old = null, pull = [0, 0];
const size = () => { const w = cv.clientWidth, H = cv.clientHeight, s = Math.min(devicePixelRatio || 1, scale, Math.sqrt(3.2e6 / Math.max(1, w * H))), W = Math.max(2, Math.round(w * s)), Y = Math.max(2, Math.round(H * s)); if (cv.width !== W || cv.height !== Y) { cv.width = W; cv.height = Y } gl.viewport(0, 0, W, Y);
  const r = w / H, fit = r > RATIO ? [1, RATIO / r] : [r / RATIO, 1]; view = [(1 - fit[0]) * FOCUS[0], (1 - fit[1]) * FOCUS[1], fit[0], fit[1]] };
const set = (p, f) => { gl.useProgram(p.p); const u = p.u; gl.uniform4fv(u.uView, view); f && f(u) };
function draw() { size(); shape(); gl.activeTexture(gl.TEXTURE2); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NS, NT, gl.RGBA, gl.FLOAT, out);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); set(sky, u => gl.uniform1i(u.uPic, 7)); gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const mv = flat ? [0, 0, 0] : [.050 * Math.sin(time * .47) + pull[0], .03 * Math.sin(time * .39 + 1), .060 * Math.sin(time * .61 + 2) + pull[1]];
  set(cloth, u => { gl.uniform3fv(u.uEye, EYE); gl.uniform3fv(u.uF, F); gl.uniform3fv(u.uR, R); gl.uniform3fv(u.uU, U); gl.uniform3fv(u.uMove, mv); gl.uniform1f(u.uT, time); for (const [n, i] of [['uCloth', 2], ['uBase', 3], ['uBs', 4], ['uBt', 5], ['uLut', 6]]) gl.uniform1i(u[n], i);
    gl.uniform1i(u.uPic, 0); gl.uniform1f(u.uIsTube, 0); gl.bindVertexArray(sheet.v); gl.drawElements(gl.TRIANGLES, sheet.n, gl.UNSIGNED_INT, 0);
    gl.uniform1i(u.uPic, 1); gl.uniform1f(u.uIsTube, 1); gl.bindVertexArray(frames.v); gl.drawElements(gl.TRIANGLES, frames.n, gl.UNSIGNED_INT, 0) }) }
const blank = gl.createVertexArray();
const run = dt => { rest = Math.min(.1, rest + dt); while (rest >= STEP) { step(); rest -= STEP } time += dt; const k = 1 - Math.exp(-dt * 2), g = gusts.reduce((s, x) => [s[0] + x.vx * x.p, s[1] - x.vy * x.p], [0, 0]); pull = pull.map((p, i) => p + (clamp(g[i] * .06, -.16, .16) - p) * k) };
const tick = now => { raf = 0; const real = now - last; last = now; run(Math.min(50, real || 16) / 1000); if (real > 28 && real < 300) { if (++slow > 25 && scale > .7) { scale = Math.min(scale, devicePixelRatio || 1) * .8; slow = 0 } } else slow = Math.max(0, slow - 1); draw(); go() };
const go = () => { if (!raf && ready && vis && !document.hidden && !calm.matches) raf = requestAnimationFrame(tick) };
/* a gust starts at the pointer and keeps going the way the pointer was moving */
const gust = (fx, fy, vx, vy, p) => { gusts.push({x: view[0] + fx * view[2], y: view[1] + fy * view[3], vx: clamp(vx * view[2], -1.6, 1.6), vy: clamp(vy * view[3], -1.6, 1.6), p, r: .060 * Math.max(.55, Math.min(1, view[2] * 1.4)), life: 1.1}); if (gusts.length > 14) gusts.shift() };
head.addEventListener('pointermove', e => { if (calm.matches || !ready) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, n = performance.now(); if (!old || n - old.t > 160) { old = {x, y, t: n}; return } const dt = (n - old.t) / 1000, dx = x - old.x, dy = y - old.y, d = Math.hypot(dx * r.width, dy * r.height); if (d < 22 || dt < .024) return; gust(x, y, dx / dt * .55, dy / dt * .55, clamp(d / dt / 1100, .22, 1)); old = {x, y, t: n} }, {passive: true});
head.addEventListener('pointerdown', e => { if (calm.matches || !ready) return; const r = cv.getBoundingClientRect(); gust((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 0, 0, 1.3) }, {passive: true});
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
Promise.all([load('cloth.webp'), load('frame.webp'), load('sky.jpg')]).then(p => { p.forEach((im, i) => { const unit = [0, 1, 7][i]; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, i < 2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE) }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (calm.matches) return; ready = true; for (let i = 0; i < 40; i++) run(.02); draw(); cv.classList.add('on'); last = performance.now(); go() }).catch(() => {});
new IntersectionObserver(q => { vis = q[0].isIntersecting; last = performance.now(); go() }).observe(cv);
document.addEventListener('visibilitychange', () => { last = performance.now(); go() }); calm.addEventListener('change', () => { cv.classList.toggle('on', ready && !calm.matches); last = performance.now(); go() });
addEventListener('resize', () => { if (ready) draw() });
cv.addEventListener('webglcontextlost', q => { q.preventDefault(); ready = false; cv.classList.remove('on') });
window.KITE_AT = (sec, list) => { cancelAnimationFrame(raf); raf = 1; gusts.length = 0; flat = sec < 0; h.fill(0); v.fill(0); a.fill(0); time = flat ? 0 : 20; pull = [0, 0]; const todo = (list || []).slice(); for (let t = 0; t < sec; t += 1 / 60) { while (todo.length && todo[0][0] <= t) gust(...todo.shift().slice(1)); run(1 / 60) } draw() }; /* for checking one moment */
})();

/* The skateboards, built from real sizes (meters): a street board, a shaped bowl board, a small freestyle board and a downhill board.
   Every board uses the same points in the same order, so one can turn into another in the air. No brands, no wood. */
window.SKATE_GEAR = (() => {
'use strict';
const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t) }, PI = Math.PI;
/* L length, W width, wb truck to truck, nk / tk nose and tail angle, wr wheel radius, ww wheel width, ax half axle, cc concave, pn / pt how pointed the nose and square the tail */
const SPEC = {
  street: {L: .812, W: .2096, wb: .362, nk: 21, tk: 20, kr: .055, wr: .0268, ww: .031, ax: .0835, cc: .0115, pn: 2.3, pt: 2.3, flare: 0},
  park: {L: .818, W: .2170, wb: .368, nk: 21, tk: 20, kr: .055, wr: .0280, ww: .033, ax: .0865, cc: .0115, pn: 2.3, pt: 2.3, flare: 0},
  bowl: {L: .805, W: .2430, wb: .381, nk: 13, tk: 18, kr: .06, wr: .0295, ww: .035, ax: .0985, cc: .009, pn: 1.75, pt: 4.2, flare: .006},
  freestyle: {L: .735, W: .1900, wb: .318, nk: 20, tk: 20, kr: .05, wr: .0260, ww: .030, ax: .0750, cc: .005, pn: 2.7, pt: 2.7, flare: 0},
  downhill: {L: .914, W: .2400, wb: .600, nk: 5, tk: 13, kr: .08, wr: .0360, ww: .051, ax: .0900, cc: .014, pn: 2.1, pt: 2.6, flare: .012}
};
/* materials: 0 grip, 1 underside, 2 edge, 3 polished metal, 4 wheel, 5 wheel face, 6 bearing, 7 bushing, 8 dark steel */
function build(s) {
  const V = [], I = []; const add = (p, n, m, a = 0, b = 0, cx = 0, cy = 0) => { V.push(...p, ...n, m, a, b, cx, cy); return V.length / 11 - 1 };
  const nz = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => a.map((x, i) => x - b[i]);
  const TH = .0112, truckH = .053 + (s.wr - .0268) * .35, base = s.wr + truckH; /* top of the baseplate sits under the deck */
  /* the line of the deck from tail to nose: flat between the trucks, then curling up */
  const half = s.L / 2, flat = s.wb / 2 + .028; const curl = d => { /* distance past the flat */ return d };
  const along = x => { const g = Math.sign(x), a = Math.abs(x), K = (g > 0 ? s.nk : s.tk) * PI / 180, R = s.kr / Math.max(K, .01) * 1.0; if (a <= flat) return {x, y: 0, t: 0}; const d = a - flat, w = Math.min(d / R, K); let px = flat + R * Math.sin(w), py = R * (1 - Math.cos(w)); const rest = d - w * R; if (rest > 0) { px += rest * Math.cos(K); py += rest * Math.sin(K) } return {x: g * px, y: py, t: g * w} };
  const wide = x => { const g = x > 0, a = Math.abs(x), e = g ? s.pn : s.pt, st = half - s.W * (g ? .62 : .56), d = cl((a - st) / (half - st)); let w = s.W / 2 * Math.pow(Math.max(0, 1 - Math.pow(d, e)), 1 / e); w *= 1 - (g ? .035 : .05) * sm(flat * .8, half * .8, a); w += s.flare * (Math.exp(-Math.pow((a - s.wb / 2) / .05, 2)) - .4 * Math.exp(-Math.pow(x / .12, 2))); return Math.min(w, s.W / 2 * Math.pow(Math.max(0, 1 - Math.pow(d, e)), 1 / e) + s.flare) };
  const NX = 96, NZ = 14, xs = []; for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1; xs.push(half * Math.sin(u * PI / 2) * .45 + half * u * .55) }
  const deck = (x, k, off) => { const c = along(x), w = wide(x), z = k * w, cc = s.cc * Math.pow(Math.abs(z) / (s.W / 2), 2.2) * (1 - .55 * sm(flat, half, Math.abs(x))), n = [-Math.sin(c.t), Math.cos(c.t), 0]; return [c.x + n[0] * (cc + off), base + c.y + n[1] * (cc + off), z] };
  const surf = (off, up, m) => { const g = [], bev = .0022; for (let i = 0; i <= NX; i++) { const r = []; for (let j = 0; j <= NZ; j++) { const k = Math.sin((j / NZ * 2 - 1) * PI / 2) * .985, e = .0006, x = cl(xs[i], -half + 1e-5, half - 1e-5), p = deck(x, k, off), a = deck(cl(x + e, -half, half), k, off), b = deck(cl(x - e, -half, half), k, off); const tz = wide(x), dz = sub(deck(x, Math.min(1, k + .02), off), deck(x, Math.max(-1, k - .02), off)); let dx = [Math.cos(along(x).t), Math.sin(along(x).t), 0]; let n = nz(cr(dz[2] ? dz : [0, 0, 1], dx)); if (n[1] < 0 === up) n = n.map(v => -v); r.push(add(p, n, m, x / s.W * 2, k * tz / s.W * 2)) } g.push(r) } for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const [a, b, c, d] = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]]; I.push(a, b, c, a, c, d) } };
  surf(TH, true, 0); surf(0, false, 1);
  /* the edge: a rounded band around the outline, with colored layers */
  for (const sd of [-1, 1]) { const M = 6, g = []; for (let i = 0; i <= NX; i++) { const r = [], x = cl(xs[i], -half + 1e-5, half - 1e-5), e = .002, w0 = wide(cl(x - e, -half, half)), w1 = wide(cl(x + e, -half, half)); let o = nz([-(w1 - w0) / (2 * e), 0, 1]); if (i === 0) o = [-1, 0, .02]; if (i === NX) o = [1, 0, .02]; for (let k = 0; k <= M; k++) { const a = (k / M - .5) * PI, f = .5 + .5 * Math.sin(a), c = Math.cos(a), p = deck(x, sd * .985, TH * f), out = .0016 * c + wide(x) * .015; const n = nz([o[0] * c, Math.sin(a) * .8, sd * Math.abs(o[2]) * c + 1e-4 * sd]); r.push(add([p[0] + o[0] * out, p[1], p[2] + sd * Math.abs(o[2]) * out], n, 2, f, x)) } g.push(r) } for (let i = 0; i < NX; i++) for (let k = 0; k < M; k++) { const [a, b, c, d] = [g[i][k], g[i + 1][k], g[i + 1][k + 1], g[i][k + 1]]; I.push(a, b, c, a, c, d) } }
  /* round things */
  const lathe = (o, ax, prof, m, cx = 0, cy = 0, seg = 36, smooth = true) => { ax = nz(ax); const u = nz(Math.abs(ax[1]) < .9 ? cr([0, 1, 0], ax) : cr([1, 0, 0], ax)), v = cr(ax, u); for (let q = 0; q < prof.length - 1; q++) { const [r0, h0, m0] = prof[q], [r1, h1] = prof[q + 1], dr = r1 - r0, dh = h1 - h0, l = Math.hypot(dr, dh) || 1; const g = []; for (let i = 0; i <= seg; i++) { const t = i / seg * 2 * PI, e = u.map((c, k) => c * Math.cos(t) + v[k] * Math.sin(t)), n = nz(e.map((c, k) => c * dh / l - ax[k] * dr / l)), P = (r, h) => o.map((c, k) => c + e[k] * r + ax[k] * h); g.push([add(P(r0, h0), n, m0 ?? m, t, r0 / s.wr, cx, cy), add(P(r1, h1), n, m0 ?? m, t, r1 / s.wr, cx, cy)]) } for (let i = 0; i < seg; i++) I.push(g[i][0], g[i + 1][0], g[i + 1][1], g[i][0], g[i + 1][1], g[i][1]) } };
  const tube = (a, b, r, m, seg = 16) => { const d = sub(b, a), h = Math.hypot(...d); lathe(a, d, [[0, 0], [r, 0], [r, h], [0, h]], m, 0, 0, seg) };
  /* solid lofted through rounded rectangles: [center, half size y, half size x or z ...] */
  const loft = (sec, m, pw = .5) => { const M = 24, g = sec.map(([c, U, W2, a, b]) => Array.from({length: M + 1}, (_, i) => { const t = i / M * 2 * PI, x = Math.cos(t), y = Math.sin(t), X = Math.sign(x) * Math.pow(Math.abs(x), pw) * a, Y = Math.sign(y) * Math.pow(Math.abs(y), pw) * b; return c.map((q, k) => q + U[k] * X + W2[k] * Y) }));
    for (let q = 0; q < sec.length - 1; q++) { const r = []; for (let i = 0; i <= M; i++) { const nx = g[q][(i + 1) % M], pv = g[q][(i - 1 + M) % M]; let n = nz(cr(sub(nx, pv), sub(g[q + 1][i], g[q][i]))); const o = sub(g[q][i], sec[q][0]); if (n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0) n = n.map(c => -c); r.push([add(g[q][i], n, m), add(g[q + 1][i], n, m)]) } for (let i = 0; i < M; i++) I.push(r[i][0], r[i + 1][0], r[i + 1][1], r[i][0], r[i + 1][1], r[i][1]) }
    for (const [q, d] of [[0, -1], [sec.length - 1, 1]]) { let n = nz(sub(sec[Math.max(q, 1)][0], sec[Math.max(q, 1) - 1][0])).map(c => c * d); const c0 = add(sec[q][0], n, m), r = g[q].map(p => add(p, n, m)); for (let i = 0; i < M; i++) I.push(c0, r[i], r[i + 1]) } };
  for (const g of [-1, 1]) { const tx = g * s.wb / 2, ay = s.wr, hx = tx - g * .004; const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], hw = s.ax - .010;
    /* baseplate, with its raised pocket */
    loft([[[tx, base, 0], X, Z, .0405, .0275], [[tx, base - .0045, 0], X, Z, .0405, .0275], [[tx, base - .0065, 0], X, Z, .038, .025]], 3, .28);
    loft([[[tx + g * .017, base - .005, 0], X, Z, .018, .017], [[tx + g * .020, base - .020, 0], X, Z, .012, .012], [[tx + g * .021, base - .027, 0], X, Z, .008, .008]], 3, .5);
    loft([[[tx - g * .014, base - .005, 0], X, Z, .017, .020], [[tx - g * .012, base - .013, 0], X, Z, .015, .016]], 3, .5);
    /* kingpin, bushings, washers, nut */
    const k0 = [tx - g * .017, base - .010, 0], kd = nz([g * .34, -1, 0]), kp = t => k0.map((c, i) => c + kd[i] * t); tube(kp(0), kp(.047), .0048, 8, 12);
    lathe(kp(.002), kd, [[0, 0], [.0135, 0], [.0150, .003], [.0140, .012], [0, .013]], 7, 0, 0, 24); lathe(kp(.024), kd, [[0, 0], [.0125, 0], [.0135, .003], [.0105, .010], [0, .011]], 7, 0, 0, 24); lathe(kp(.0345), kd, [[0, 0], [.0125, 0], [.0125, .0015], [0, .0015]], 3, 0, 0, 20); lathe(kp(.036), kd, [[0, 0], [.0078, 0], [.0078, .007], [0, .007]], 3, 0, 0, 6);
    /* hanger: a long round beam over the axle, a triangle running down to the pivot */
    loft([-1, -.94, -.72, -.3, 0, .3, .72, .94, 1].map(q => { const f = 1 - Math.abs(q); return [[hx, ay + .0035 * f, q * hw], X, Y, mix(.0092, .0135, Math.min(1, f * 2.2)), mix(.0092, .0120, Math.min(1, f * 2.2))] }), 3, .9);
    loft([[[hx, ay + .004, 0], X, Z, .0115, hw * .74], [[hx + g * .001, ay + .012, 0], X, Z, .0110, hw * .50], [[hx + g * .003, ay + .020, 0], X, Z, .0100, hw * .30], [[hx + g * .010, ay + .029, 0], X, Z, .0090, .0135], [[hx + g * .020, ay + .036, 0], X, Z, .0070, .0080]], 3, .8);
    lathe([kp(.0185)[0], kp(.0185)[1], 0], kd, [[.0085, -.0035], [.0175, -.0035], [.0185, 0], [.0175, .0035], [.0085, .0035]], 3, 0, 0, 28);
    loft([[[kp(.0185)[0] + g * .012, kp(.0185)[1] - .001, 0], Y, Z, .0055, .016], [[hx - g * .002, ay + .006, 0], Y, Z, .009, .026]], 3, .7);
    tube([hx, ay, -s.ax - s.ww * .62], [hx, ay, s.ax + s.ww * .62], .0040, 8, 12);
    /* wheels: cast urethane, rounded lips, a set-back face and a shielded bearing */
    for (const z of [-1, 1]) { const o = [hx, ay, z * (s.ax + .004)], w = s.ww / 2, r = s.wr, A = [0, 0, z]; const f = [[.0112, -w * .62], [r * .56, -w * .72], [r * .74, -w * .98], [r * .82, -w], [r * .90, -w * .93], [r * .965, -w * .76], [r * .993, -w * .55], [r, -w * .3], [r, w * .3], [r * .993, w * .55], [r * .965, w * .76], [r * .90, w * .93], [r * .82, w]]; lathe(o, A, f, 4, hx, ay, 44);
      lathe(o, A, [[r * .82, w], [r * .76, w * .985], [r * .56, w * .84], [r * .53, w * .78], [.0114, w * .70]], 5, hx, ay, 44);
      lathe(o, A, [[.0114, w * .70], [.0108, w * .60], [.0090, w * .60], [.0060, w * .62], [.0045, w * .62]], 6, hx, ay, 28); lathe(o, A, [[0, w * .5], [.0062, w * .62], [.0062, w * .62 + .0055], [.0042, w * .62 + .007], [0, w * .62 + .007]], 3, hx, ay, 6) }
    for (const bx of [-.0268, .0268]) for (const bz of [-.0205, .0205]) { const p = deck(tx + bx, bz / (s.W / 2), TH); lathe([p[0], p[1] + .0002, p[2]], [0, 1, 0], [[.0046, 0], [.0046, .0004], [0, .0005]], 8, 0, 0, 12); lathe([tx + bx, base - .0045, bz], [0, -1, 0], [[.0050, 0], [.0050, .0045], [0, .0045]], 8, 0, 0, 6) } }
  return {V: new Float32Array(V), I: new Uint32Array(I), base, TH, s};
}
const G = {}; for (const k in SPEC) G[k] = build(SPEC[k]);
return G;
})();

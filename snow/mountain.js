/* The mountain as data, in real meters. x runs down the hill, y is up, z is to the right.
   H(x,z) is the height of the snow. PATH is the one line that goes from the summit through every discipline to the bottom. */
window.SNOW_MOUNTAIN = (() => {
const {sin, cos, sqrt, abs, min, max, floor, PI, pow, exp, atan2, hypot} = Math;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v) }, mix = (a, b, t) => a + (b - a) * t;

/* ---------- noise ---------- */
const PM = new Float32Array(65536); { let s = 20270101; for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; PM[i] = s / 4294967296 } }
const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10), p = i & 255, q = i + 1 & 255, r = (j & 255) << 8, t = (j + 1 & 255) << 8; return mix(mix(PM[r | p], PM[r | q], a), mix(PM[t | p], PM[t | q], a), b) * 2 - 1 };
const fbm = (x, y, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); const t = x; x = x * 1.6 - y * 1.2 + 7.3; y = t * 1.2 + y * 1.6 + 3.1; a *= .5 } return s };
const ridge = (x, y, o) => { let s = 0, a = .55, w = 1; for (let i = 0; i < o; i++) { let n = 1 - abs(noise(x, y)); n *= n * w; w = cl(n * 1.6); s += n * a; const t = x; x = x * 1.6 - y * 1.2 + 7.3; y = t * 1.2 + y * 1.6 + 3.1; a *= .5 } return s };

/* ---------- how steep the hill is, section by section ---------- */
const X0 = -44, X1 = 948, DX = .25, DZ = .125, NZ = 512, NX = (X1 - X0) / DX;
const STEEP = [[-60, -.05], [-8, .0], [13, .02], [20, .3], [29, .74], [100, .72], [126, .42], [240, .40], [256, .20], [354, .22], [366, .50], [436, .50], [448, .40], [476, .40], [483, .02], [492, .05], [497, .74], [520, .72], [536, .16], [566, .20], [664, .24], [676, .31], [796, .31], [806, .60], [824, .60], [831, .04], [842, .06], [858, .30], [866, .58], [892, .52], [908, .10], [1600, .05]];
const steep = x => { for (let i = 1; i < STEEP.length; i++) if (x < STEEP[i][0]) { const a = STEEP[i - 1], b = STEEP[i]; return mix(a[1], b[1], sm(a[0], b[0], x)) } return .05 };
const BX = -420, BN = 8200, BASE = new Float32Array(BN); { let y = 0; for (let i = 1; i < BN; i++) { y -= steep(BX + i * .25) * .25; BASE[i] = y } const o = BASE[floor(-BX / .25)]; for (let i = 0; i < BN; i++) BASE[i] -= o }
const base = x => { const t = cl((x - BX) * 4, 0, BN - 2), i = floor(t); return mix(BASE[i], BASE[i + 1], t - i) };

/* ---------- natural snow: gentle where it is groomed, wild on the freeride face ---------- */
const wild = x => sm(12, 30, x) * (1 - sm(112, 136, x));
const LANE = 13.5;
function land(x, z) {
  const w = wild(x), a = abs(z), side = sm(LANE, 40, a), quiet = (1 - w) * (1 - side);
  let h = fbm(x / 34 + 3.7, z / 26 + 9.1, 4) * mix(3.4, .28, quiet) * mix(1, 1.5, side);
  if (w > 0) h += w * (1 - .4 * side) * (ridge(z / 21 + 5.2, x / 88, 3) - .45) * 3.6;
  h += z > 0 ? side * (z - LANE) * .24 : -side * (a - LANE) * .30;
  if (a > 60) h += (ridge(x / 260 + 1.7, z / 230 + 4.4, 5) - .5) * 70 * sm(60, 300, a);
  return h * sm(-60, 4, x + 34) * mix(.13, 1, sm(9, 24, x));
}

/* ---------- what people build out of it ---------- */
const M = {rock: 0, groom: 0, dye: 0, ice: 0};
const lip = (x, a, b, h, p) => x < a || x > b ? 0 : h * pow((x - a) / (b - a), p);
/* a jump: ramp a to b, height h, flat deck to c, then the landing back down to d */
const jump = (x, a, b, h, p, dk, c, d) => x < a ? 0 : x <= b ? h * pow((x - a) / (b - a), p) : x < c ? dk * mix(.86, 1, sm(b, c, x)) : dk * (1 - sm(c, d, x));
const crossLine = x => 7.2 * sin((x - 268) / 92 * PI * 2.5);
const PIPE = {f: 2.7, rx: 7.02, lip: 9.68}, RY = 6.7 / (1 - sqrt(1 - pow((PIPE.lip - PIPE.f) / PIPE.rx, 2)));
const pipeWall = a => { const d = a - PIPE.f; return d <= 0 ? 0 : a >= PIPE.lip ? 6.7 : RY * (1 - sqrt(max(0, 1 - d * d / PIPE.rx / PIPE.rx))) };
/* rock standing out of the freeride face: x, z, long, wide, tall */
const ROCKS = [[47, 8.6, 6, 4, 3.6], [55, -9.5, 7, 4.5, 4], [70, 10.5, 5, 6, 5], [73, -8.2, 4, 4.4, 4.2], [92, -11, 8, 4, 4.6], [98, 11.5, 6, 5, 3.6], [62, 19, 9, 6, 7], [40, -19, 9, 6, 6], [84, 21, 10, 6, 8], [30, 15, 5, 4, 2.6]];
function build(x, z) {
  const a = abs(z); let h = 0; M.rock = M.dye = M.ice = 0; M.groom = sm(122, 136, x) * (1 - sm(LANE - 1, LANE + 1.5, a));
  if (x < 136) {
    if (x > 18) {
      for (const r of ROCKS) { const u = (x - r[0]) / r[2], v = (z - r[1]) / r[3], q = u * u + v * v; if (q < 2.2) { const n = fbm(x * .55, z * .55, 4), t = cl(1.05 - q + n * .9); if (t > 0) { const k = sm(0, .34, t); h += k * r[4] * (.66 + .42 * noise(x * .33 + 4, z * .42) + .11 * noise(x * 1.1, z * 1.1)) * (u > 0 ? 1 : .55 + .45 * exp(-u * u * 3)); M.rock = max(M.rock, sm(.0, .10, t - .03 * noise(x * 1.1, z * 1.1 + 9))) } } }
      /* the cliff */
      const w = sm(-7.5, -4.6, z) * (1 - sm(4.4, 7.6, z)); if (w > 0 && x > 58 && x < 86) { const e = 72 + 1.1 * noise(z * .5, 2.2) + .3 * noise(z * 1.9, 5); h += w * (3.3 * sm(58, 70, x) * (1 - sm(e, e + .9, x))); M.rock = max(M.rock, w * sm(e - .15, e + .1, x) * (1 - sm(e + .8, e + 1.5, x))) }
    }
  } else if (x < 256) { M.ice = .6 }
  else if (x < 364) { /* cross */
    const w = sm(262, 272, x) * (1 - sm(348, 358, x)), c = crossLine(x), d = z - c, t = -c / 7.2, o = d * Math.sign(-t || 1), s = abs(t);
    h += w * (2.5 * pow(s, 1.5) * sm(1.2, 6.2, o) * (1 - sm(8.2, 11.5, o)) + .95 * sm(.75, .2, s) * (.5 - .5 * cos((x - 268) * PI * 2 / 7.36)) * (1 - sm(6, 9, abs(d))));
    M.dye = w * .8 * (sm(.10, .04, abs(abs(d) - 5.6)))
  } else if (x < 446) { /* moguls: bumps about 3.8 m apart down the hill */
    const air = sm(398, 400.5, x) * (1 - sm(411, 413.5, x)), w = sm(369, 374, x) * (1 - sm(431, 436, x)) * (1 - sm(7.4, 9, a)) * (1 - air);
    if (w > 0) { const b = cos(PI * x / 1.9) * cos(PI * z / 1.2), n = .8 + .35 * noise(x * .45, z * .6); h += w * n * (.62 * (b > 0 ? pow(b, .8) : -.55 * pow(-b, 1.3))); M.groom *= 1 - w }
    const k = (1 - sm(1.5, 2.1, abs(a - 3.1) * 1.05)); h += k * lip(x, 400, 403.4, 1.0, 1.7); M.dye = max(M.dye, k * sm(.13, .06, abs(x - 403.15)))
  } else if (x < 546) { /* aerials: three steep kickers side by side */
    for (const q of [[0, 484, 490.6, 3.7, 3.1], [-7.2, 485.6, 490.6, 2.6, 2.7], [7.2, 484.6, 490.6, 3.2, 2.9]]) { const d = abs(z - q[0]), k = 1 - sm(1.7, 2.3, d); h += k * lip(x, q[1], q[2], q[3], q[4]); M.dye = max(M.dye, k * (sm(.14, .06, abs(x - 490.35)) + sm(.07, .03, abs(d - 1.35)) * sm(q[1], q[1] + .4, x) * (x < 490.6 ? 1 : 0))) }
    M.dye = max(M.dye, sm(.14, .06, abs(x - 496.6)) * (1 - sm(9, 9.4, a))); if (x > 499 && x < 522) M.groom *= .15
  } else if (x < 666) { /* slopestyle */
    const e = 1 - sm(5.2, 8.6, a), g = 1 - sm(3, 4.2, a);
    h += (x < 578 ? g : e) * jump(x, 568, 578, 2.5, 1.8, 2.0, 588.5, 606) + (x < 624 ? g : e) * jump(x, 613, 624, 3.1, 1.85, 2.6, 636.5, 657);
    for (const l of [577.8, 623.8]) M.dye = max(M.dye, g * sm(.15, .07, abs(x - l))); for (const l of [588.8, 636.8]) M.dye = max(M.dye, e * sm(.15, .07, abs(x - l)))
  } else if (x < 800) { /* halfpipe: 6.7 m walls, 19.4 m lip to lip */
    const w = sm(672, 684, x) * (1 - sm(788, 797, x)); h += w * (a <= PIPE.lip ? pipeWall(a) : 6.7 * (1 - sm(14.5, 27, a))); M.ice = w * (a < PIPE.lip ? 1 : 0); if (a < PIPE.lip) M.groom *= .5; else if (a < 16) M.groom = 1; M.dye = w * sm(.17, .08, abs(a - PIPE.lip - .3))
  } else { /* big air */
    const e = 1 - sm(6.2, 10.5, a), g = 1 - sm(3.6, 4.6, a);
    h += (x < 841 ? g : e) * jump(x, 829.5, 841, 4.4, 1.95, 3.6, 859, 892); M.dye = max(g * sm(.16, .07, abs(x - 840.75)), e * (sm(.17, .08, abs(x - 859.4)) + sm(.17, .08, abs(x - 867)) + sm(.17, .08, abs(x - 875))))
  }
  return h;
}
const H = (x, z) => base(x) + land(x, z) + build(x, z);

/* ---------- the fine grid near the line ---------- */
function grid() {
  const h = new Float32Array(NX * NZ), sl = new Float32Array(NX * NZ * 2), mt = new Uint8Array(NX * NZ * 4);
  /* natural snow is smooth, so it is worked out every half meter and filled in between */
  const gx = NX / 2 + 2, gz = NZ / 4 + 2, L = new Float32Array(gx * gz); for (let i = 0; i < gx; i++) for (let j = 0; j < gz; j++) L[i * gz + j] = land(X0 + i * .5, (j * 4 - 256) * DZ);
  const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))), row = new Float32Array(gz);
  for (let i = 0; i < NX; i++) { const x = X0 + i * DX, B = base(x), p = i / 2, i1 = floor(p), t = p - i1, i0 = max(0, i1 - 1), i2 = min(gx - 1, i1 + 1), i3 = min(gx - 1, i1 + 2);
    for (let j = 0; j < gz; j++) row[j] = cr(L[i0 * gz + j], L[i1 * gz + j], L[i2 * gz + j], L[i3 * gz + j], t);
    for (let j = 0; j < NZ; j++) { const q = j / 4, j1 = floor(q), k = i * NZ + j; h[k] = B + cr(row[max(0, j1 - 1)], row[j1], row[min(gz - 1, j1 + 1)], row[min(gz - 1, j1 + 2)], q - j1) + build(x, (j - 256) * DZ); mt[k * 4] = M.rock * 255; mt[k * 4 + 1] = cl(M.groom) * 255; mt[k * 4 + 2] = cl(M.dye) * 255; mt[k * 4 + 3] = M.ice * 255 } }
  for (let i = 0; i < NX; i++) { const a = max(0, i - 1) * NZ, b = min(NX - 1, i + 1) * NZ, dx = (b - a) / NZ * DX; for (let j = 0; j < NZ; j++) { const c = max(0, j - 1), d = min(NZ - 1, j + 1), k = (i * NZ + j) * 2; sl[k] = (h[b + j] - h[a + j]) / dx; sl[k + 1] = (h[i * NZ + d] - h[i * NZ + c]) / ((d - c) * DZ) } }
  return {h, sl, mt, NX, NZ, DX, DZ, X0};
}
/* the rest of the mountain, coarse */
const WG = {x0: -404, z0: -480, d: 4, nx: 460, nz: 241};
function wide() { const v = new Float32Array(WG.nx * WG.nz); for (let i = 0; i < WG.nx; i++) { const x = WG.x0 + i * 4, b = base(x); for (let j = 0; j < WG.nz; j++) { const z = WG.z0 + j * 4; v[i * WG.nz + j] = b + land(x, z) + (abs(z) > 14 && abs(z) < 34 && x > X0 && x < X1 ? build(x, z) : 0) - 300 * sm(230, 480, abs(z)) - 260 * sm(-90, -400, x) - 300 * sm(1020, 1430, x) } } return {h: v, ...WG} }

/* ---------- the line ---------- */
const marks = [['freeride', 20], ['alpine', 140], ['cross', 262], ['moguls', 368], ['aerials', 452], ['slopestyle', 548], ['halfpipe', 676], ['bigair', 806]].map(([key, x]) => ({key, x}));
const gates = []; for (let i = 0; i < 5; i++) gates.push({x: 154 + i * 21, z: (i & 1 ? 1 : -1) * 4.4, c: i & 1});
const RAIL = {a: 551.5, b: 561.5, h: .62};
const pts = []; let last = null;
const add = (x, y, z, o) => { pts.push(last = {x, y, z, air: 0, slide: 0, soft: 0, ...o}) };
const ground = (a, b, f, o = {}) => { for (let x = a; x < b; x += .1) add(x, H(x, f(x)), f(x), typeof o === 'function' ? o(x) : o) };
const air = (b, z1, trick) => { const p = last, q = pts[pts.length - 4], m = (p.y - q.y) / hypot(p.x - q.x, p.z - q.z), n = 90, X = b - p.x, y1 = H(b, z1), k = (p.y + m * X - y1) / X / X; for (let i = 1; i <= n; i++) { const t = i / n, d = X * t; add(p.x + d, p.y + m * d - k * d * d, mix(p.z, z1, t), {air: 1, at: t, trick}) } last.hit = 1 };
const weave = (xs) => x => { for (let i = 1; i < xs.length; i++) if (x < xs[i][0]) return mix(xs[i - 1][1], xs[i][1], .5 - .5 * cos(PI * cl((x - xs[i - 1][0]) / (xs[i][0] - xs[i - 1][0])))); return xs[xs.length - 1][1] };
{ const pow_ = x => ({soft: sm(8, 20, x) * (1 - sm(108, 128, x)) * .8 + .2});
  const face = weave([[-16, 5.5], [0, 5.5], [10, -3.4], [20, 2.6], [31, 4.6], [44, -3.6], [58, 1.6], [69, .4], [300, .4]]);
  ground(-14, 71.6, face, pow_); air(81.5, .8, {turns: 0});
  const low = weave([[81.5, .8], [96, 4.6], [111, -4], [126, 2.2], [139, 0], [143.5, 0], ...gates.map((g, i) => [g.x, g.z + (g.z > 0 ? -.75 : .75) * -1 * -1]), [262, 0]]);
  ground(81.6, 262, low, pow_);
  const start = weave([[262, 0], [270, crossLine(270)]]); ground(262, 270, start); ground(270, 352, crossLine); const out = weave([[352, crossLine(352)], [366, .6]]); ground(352, 366, out);
  const bumps = x => .6 * sm(366, 372, x) * cos(PI * x / 1.9) + .6 * (1 - sm(366, 372, x)); ground(366, 399, bumps); const lead = weave([[399, bumps(399)], [401, 3.1 * 0 + .1 + 2.9], [420, 3]]);
  ground(399, 403.4, lead); air(411.8, 2.4, {turns: 1, tilt: 1.57, spread: .5}); const back = weave([[411.8, 2.4], [416, .6]]); ground(411.9, 416, back); const b2 = x => .6 * cos(PI * (x - 416) / 1.9) * (1 - sm(430, 436, x)); ground(416, 440, b2);
  ground(440, 490.58, () => 0); air(507.5, 0, {turns: 2, tilt: 1.42});
  ground(507.6, RAIL.a - .6, weave([[507.6, 0], [518, 1.2], [530, -1.4], [542, 0], [560, 0]])); { const y0 = H(RAIL.a - .6, 0); for (let x = RAIL.a - .6; x < RAIL.b; x += .1) { const t = sm(RAIL.a - .6, RAIL.a + .5, x); add(x, mix(H(x, 0), railY(x), t), 0, {rail: t, slide: sm(RAIL.a, RAIL.a + 1.6, x) * (1 - sm(RAIL.b - 1.4, RAIL.b, x)) * 1.45}) } void y0 } air(RAIL.b + 1.6, 0, {turns: 0});
  ground(RAIL.b + 1.7, 577.95, () => 0); air(594, 0, {turns: 2, tilt: .5}); ground(594.1, 623.95, weave([[594, 0], [602, 1.3], [612, 0], [700, 0]])); air(643, 0, {turns: 2, tilt: 1.0});
  /* halfpipe: wall to wall, measured along the curve of the snow */
  const N = 400, arc = [0]; for (let i = 1; i <= N; i++) { const a = (i - 1) / N * PIPE.lip, b = i / N * PIPE.lip; arc.push(arc[i - 1] + hypot(b - a, pipeWall(b) - pipeWall(a))) } const C = arc[N], zOf = c => { const s = Math.sign(c), v = min(abs(c), C); let i = 1; while (i < N && arc[i] < v) i++; return s * (i - 1 + (v - arc[i - 1]) / (arc[i] - arc[i - 1])) / N * PIPE.lip };
  ground(643.1, 678, weave([[643.1, 0], [652, 1.2], [664, -1.4], [678, -1.2]]));
  let x = 678, c0 = -1.2, sg = 1; const hits = [[4.2, 1, .25], [5.0, 1, .5], [4.6, 1, .2], [3.8, 1, .4]];
  for (let k = 0; k < 4; k++) { const L = k ? 15 : 13, from = c0, to = sg * C, n = 190; for (let i = 1; i <= n; i++) { const t = i / n, u = k ? t : t * t * (2 - t), xx = x + L * (k ? t : t); const c = mix(from, to, u), z = zOf(c); add(xx, base(xx) + land(xx, z) + sm(672, 684, xx) * pipeWall(abs(z)), z, {pipe: 1}) } x += L;
    const [ht, turns, tilt] = hits[k], p = last, W = 7.5, m = 100, yb = base(x + W) + land(x + W, p.z) + 6.7 * (1 - sm(788, 797, x + W)); for (let i = 1; i <= m; i++) { const t = i / m; add(x + W * t, mix(p.y, yb, t) + ht * 4 * t * (1 - t), p.z + sg * .32 * sin(PI * t), {air: 1, at: t, pipe: 1, wall: sg, trick: {turns, tilt}}) } last.hit = .6; x += W; c0 = sg * C; sg = -sg }
  { const L = 11, n = 150; for (let i = 1; i <= n; i++) { const t = i / n, z = zOf(mix(c0, 0, sin(t * PI / 2))), xx = x + L * t; add(xx, H(xx, z), z, {pipe: 1 - t}) } x += L }
  ground(x + .1, 840.95, weave([[x, last.z], [x + 12, 1.6], [x + 26, 0], [2000, 0]])); air(870, 0, {turns: 3, tilt: .62}); ground(870.1, 930, weave([[870, 0], [886, 2.6], [904, -3.6], [922, 1.5], [940, 0]])) }
function railY(x) { return mix(H(RAIL.a, 0), H(RAIL.b, 0), (x - RAIL.a) / (RAIL.b - RAIL.a)) + RAIL.h }
/* spread the points evenly, 10 cm apart */
const P = []; { let s = 0, next = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = hypot(b.x - a.x, b.y - a.y, b.z - a.z); while (next <= s + d) { const t = d ? (next - s) / d : 0, o = {...(t < .5 ? a : b)}; for (const k of ['x', 'y', 'z', 'soft', 'slide', 'at', 'rail']) o[k] = mix(a[k] || 0, (b.air !== a.air && k === 'at' ? a[k] : b[k]) || 0, t); if (b.hit) o.hit = b.hit; P.push(o); next += .1 } s += d } }
const N = P.length, LEN = (N - 1) * .1;
/* which way it points, which way is up, how hard it is on edge */
{ const at = i => P[cl(i, 0, N - 1)], nrm = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let i = 0; i < N; i++) { const p = P[i], w = p.air ? 1 : 4; let a = at(i - w), b = at(i + w); if (!p.air) { let l = i, r = i; while (l > i - w && l > 0 && !P[l - 1].air) l--; while (r < i + w && r < N - 1 && !P[r + 1].air) r++; a = P[l]; b = P[r] } p.f = nrm([b.x - a.x, b.y - a.y, b.z - a.z]) }
  for (let i = 0; i < N; i++) { const p = P[i]; if (p.air) continue; let n;
    if (p.pipe && x_in(p.x)) { const az = abs(p.z), d = max(0, az - PIPE.f), q = d / PIPE.rx, g = d <= 0 ? 0 : RY * q / PIPE.rx / sqrt(max(.012, 1 - q * q)); n = nrm([-(base(p.x + .5) - base(p.x - .5)), 1, -Math.sign(p.z) * g]) }
    else { const e = p.rail ? .05 : .55; n = p.rail > .5 ? nrm([-(railY(p.x + .5) - railY(p.x - .5)), 1, 0]) : nrm([-(H(p.x + e, p.z) - H(p.x - e, p.z)) / 2 / e, 1, -(H(p.x, p.z + e) - H(p.x, p.z - e)) / 2 / e]) }
    const k = dot(n, p.f); p.n = nrm([n[0] - p.f[0] * k, n[1] - p.f[1] * k, n[2] - p.f[2] * k]) }
  function x_in(x) { return x > 676 && x < 794 }
  for (let i = 0; i < N; i++) if (P[i].air) { let j = i; while (j < N && P[j].air) j++; const s = P[i - 1], e = P[min(j, N - 1)], wall = P[i].wall;
    for (let k = i; k < j; k++) { const p = P[k], t = (k - i + 1) / (j - i + 1); p.at = t; if (wall) { p.n = nrm(s.n.map((v, q) => mix(v, e.n[q], t))); const lat = crs(s.f, s.n); void lat; p.f0 = s.f; p.f1 = e.f } else { let n = s.n.map((v, q) => mix(v, e.n[q], t)); const d = dot(n, p.f); p.n = nrm(n.map((v, q) => v - p.f[q] * d)) } } i = j }
  /* curve of the line, for leaning into turns */
  const raw = new Float32Array(N); for (let i = 0; i < N; i++) { const p = P[i]; if (p.air || p.rail) continue; const a = at(i - 9), b = at(i + 9); if (a.air || b.air) continue; const r = crs(p.f, p.n), d = [b.f[0] - a.f[0], b.f[1] - a.f[1], b.f[2] - a.f[2]]; raw[i] = dot(d, r) / 1.8 }
  for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let k = -10; k <= 10; k++) { const q = at(i + k); if (!q.air) { s += raw[cl(i + k, 0, N - 1)]; c++ } } P[i].k = c ? s / c : 0 } }
for (const m of marks) { m.i = P.findIndex(p => p.x >= m.x); m.s = m.i * .1 }

/* ---------- trees, only below the tree line ---------- */
const trees = []; for (let i = 0; i < 2600; i++) { const u = PM[i * 3 + 11], v = PM[i * 3 + 12], w = PM[i * 3 + 13], x = 236 + u * 760, sd = v < .5 ? -1 : 1, z = sd * (22 + pow(abs(v - .5) * 2, 1.5) * 150); if (fbm(x / 46 + 2, z / 46, 2) < -.03 + .16 * sm(420, 236, x)) continue; trees.push([x, 0, z, 3.4 + w * 5.2, u * 50 % 6.28]) } for (const t of trees) t[1] = H(t[0], t[2]) - .25;

return {H, base, land, grid, wide, P, LEN, marks, gates, RAIL, railY, trees, noise, fbm, ridge, sm, mix, cl, at: s => P[cl(Math.round(s * 10), 0, N - 1)]};
})();

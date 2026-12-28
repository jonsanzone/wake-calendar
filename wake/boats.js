/* The boats and everything that rides behind them, built from measurements in meters.
   Boats point along +x with the transom at x = 0 and the waterline at y = 0.
   Every boat is built by the same function, so one can turn into another: BOATS holds the four sets of measurements. */
(() => {
const mixn = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t); return t * t * (3 - 2 * t) };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, lerp3 = (a, b, t) => a.map((v, i) => mixn(v, b[i], t));

/* materials: color, then gloss (0 mirror, 1 matte) */
const M = {hull: [.007, .007, .008, .06], under: [.012, .012, .013, .25], chrome: [.8, .81, .82, .02], leather: [.62, .56, .47, .72], leather2: [.05, .046, .042, .6], deck: [.012, .012, .013, .12], teak: [.17, .085, .040, .6], glass: [.012, .013, .015, .03], black: [.012, .012, .013, .45], floor: [.09, .075, .06, .9], bone: [.80, .79, .76, .25], rubber: [.016, .016, .016, .9], engine: [.010, .010, .011, .10], buoy: [.70, .035, .02, .35], buoy2: [.78, .50, .06, .35], alu: [.20, .205, .215, .22]};

function Builder() {
  const v = [], I = []; let n = 0;
  const vert = (p, m) => { v.push([p, [0, 0, 0], m]); return n++ };
  /* a surface from rows of points, smooth inside, sharp at its edges */
  function grid(rows, m) { const w = rows[0].length, at = rows.map(r => r.map(p => vert(p, m)));
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const a = at[i][j], b = at[i + 1][j], c = at[i + 1][j + 1], d = at[i][j + 1]; I.push(a, b, c, a, c, d) } }
  function tube(pts, r, m, N = 10, flat = 1) { const rows = []; let u = null;
    pts.forEach((p, i) => { const d = norm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)])); if (!u) u = norm(cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])); const k = norm(cross(d, u)); u = norm(cross(k, d)); const R = typeof r === 'function' ? r(i / (pts.length - 1)) : r;
      rows.push(Array.from({length: N + 1}, (_, j) => { const t = j / N * 2 * Math.PI, c = Math.cos(t) * R, s = Math.sin(t) * R * flat; return p.map((q, a) => q + u[a] * c + k[a] * s) })) });
    const cap = (p, row) => row.map(() => p); grid([cap(pts[0], rows[0]), rows[0]], m); grid(rows, m); grid([rows[rows.length - 1], cap(pts[pts.length - 1], rows[0])], m) }
  /* a cushion: a box with round edges */
  function box(c, h, r, m, rot) { r = Math.min(r, ...h.map(x => Math.abs(x) * .999)); const K = 6, f = [];
    const go = (ax, s) => { const rows = []; for (let i = 0; i <= K; i++) { const row = []; for (let j = 0; j <= K; j++) { const e = t => { const q = t / K * 2 - 1; return Math.sign(q) * Math.pow(Math.abs(q), .45) }, q = [0, 0, 0]; q[ax] = s; q[(ax + 1) % 3] = e(i); q[(ax + 2) % 3] = e(j); const nn = norm(q.map(t => Math.sign(t) * Math.pow(Math.abs(t), 7)));
      let p = q.map((t, a) => Math.max(-1, Math.min(1, t)) * (h[a] - r)); p = p.map((t, a) => t + nn[a] * r); if (rot) p = rot(p); row.push(p.map((t, a) => t + c[a])) } rows.push(row) } f.push(rows) };
    for (const a of [0, 1, 2]) for (const s of [-1, 1]) go(a, s); f.forEach(x => grid(x, m)) }
  function done() {
    for (let i = 0; i < I.length; i += 3) { const a = v[I[i]], b = v[I[i + 1]], c = v[I[i + 2]], k = cross(sub(b[0], a[0]), sub(c[0], a[0])); for (const q of [a, b, c]) for (let j = 0; j < 3; j++) q[1][j] += k[j] }
    const D = new Float32Array(n * 10); v.forEach((q, i) => { D.set(q[0], i * 10); D.set(norm(q[1]), i * 10 + 3); D.set(q[2], i * 10 + 6) }); return {v: D, i: new Uint32Array(I)} }
  return {grid, tube, box, done};
}
const curve = (P, n = 8) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))) } } o.push(P[P.length - 1]); return o };

/* L length, B half beam, sh side height, rise bow height, dr depth, tb where the bow starts to narrow, tw tower (1) or pylon (0), th its height, plat swim platform, ws windshield, e engines */
const BOATS = {
  wake: {L: 7.3, B: 1.30, sh: .84, rise: .15, dr: .50, ch: .10, tb: .56, bp: 3.3, bq: .50, tw: 1, th: 2.28, plat: 1, ws: 1, e: [0, 0, 0], seat: 1},
  ski: {L: 6.1, B: 1.18, sh: .58, rise: .16, dr: .34, ch: .05, tb: .42, bp: 2.5, bq: .66, tw: 0, th: 1.12, plat: 1, ws: .85, e: [0, 0, 0], seat: .8},
  show: {L: 6.1, B: 1.18, sh: .58, rise: .16, dr: .34, ch: .05, tb: .42, bp: 2.5, bq: .66, tw: 0, th: 1.12, plat: .01, ws: .85, e: [1, 1, 1], seat: .8},
  race: {L: 6.4, B: 1.02, sh: .60, rise: .10, dr: .46, ch: .10, tb: .26, bp: 1.75, bq: .82, tw: 0, th: 1.05, plat: .01, ws: .5, e: [0, 1.28, 0], seat: .7}
};
const attach = P => [P.L * mixn(.42, .40, P.tw), P.th + (P.tw ? .02 : 0), 0];

function boat(P) {
  const b = Builder(), N = 52, U = Array.from({length: N + 1}, (_, i) => { const t = i / N; return 1 - Math.pow(1 - t, 1.35) }), L = P.L;
  const t1 = u => clamp((u - P.tb) / (1 - P.tb)), t2 = u => clamp((u - .5) / .5), hb = u => P.B * Math.pow(Math.max(0, 1 - Math.pow(t1(u), P.bp)), P.bq) * mixn(.95, 1, clamp(u / .3)), sy = u => P.sh + P.rise * Math.pow(u, 1.8);
  const ky = u => -P.dr + (sy(1) - .16 + P.dr) * Math.pow(t2(u), 3.1), cy = u => Math.max(ky(u), P.ch + (sy(1) * .60 - P.ch) * Math.pow(t2(u), 2.1)), cb = u => hb(u) * (.90 - .30 * t2(u) ** 1.5);
  const X = (u, y) => u * L - .42 * (1 - clamp((y + P.dr) / (sy(u) + P.dr))) * t2(u) ** 2.5;
  const kn = u => mixn(cy(u), sy(u), .56), kb = u => mixn(cb(u), hb(u), .74);
  const strip = (f, m, n = 5) => { for (const s of [-1, 1]) b.grid(U.map(u => Array.from({length: n + 1}, (_, j) => { const [y, z] = f(u, j / n); return [X(u, y), y, z * s] })), m) };
  strip((u, t) => [mixn(ky(u), cy(u), Math.pow(t, 1.12)), cb(u) * t], M.under);
  strip((u, t) => [mixn(cy(u), kn(u), t), mixn(cb(u), kb(u), t) + .050 * Math.sin(t * Math.PI) * Math.min(1, hb(u) * 2)], M.hull, 8);
  strip((u, t) => [kn(u) + .018 * t, kb(u) - .030 * t * Math.min(1, hb(u) * 2)], M.black, 1);
  strip((u, t) => [mixn(kn(u) + .018, sy(u), t), mixn(kb(u) - .03 * Math.min(1, hb(u) * 2), hb(u), t) - .035 * Math.sin(t * Math.PI) * Math.min(1, hb(u) * 2)], M.hull, 6);
  for (const s of [-1, 1]) b.tube(U.map(u => [u * L, sy(u) - .022, (hb(u) + .022) * s]), t => .024, M.chrome, 10);
  /* deck and cockpit */
  const w = u => Math.max(0, hb(u) - .20) * sm((.94 - u) / .16) * sm((u - .012) / .02), fl = u => Math.max(.10, ky(u) + .22, cy(u) + .06), wf = u => Math.min(w(u), Math.max(0, cb(u) - .10)) ;
  strip((u, t) => [sy(u) + .035 * Math.sin(Math.min(1, t * 1.2) * Math.PI / 2), mixn(hb(u), w(u), t)], M.deck, 5);
  strip((u, t) => [mixn(sy(u) + .033, Math.min(fl(u), sy(u)), t), mixn(w(u), wf(u), t)], M.leather, 4);
  strip((u, t) => [Math.min(fl(u), sy(u)), mixn(wf(u), 0, t)], M.floor, 1);
  /* transom, cut to the same section as the sides */
  { const e = [[ky(0), 0], [cy(0), cb(0)]], bul = Math.min(1, hb(0) * 2); for (let k = 1; k <= 8; k++) e.push([mixn(cy(0), kn(0), k / 8), mixn(cb(0), kb(0), k / 8) + .050 * Math.sin(k / 8 * Math.PI) * bul]); for (let k = 0; k <= 6; k++) e.push([mixn(kn(0) + .018, sy(0), k / 6), mixn(kb(0) - .03, hb(0), k / 6) - .035 * Math.sin(k / 6 * Math.PI) * bul]); e.push([sy(0) + .02, hb(0) - .03]);
    b.grid([-1, -.5, 0, .5, 1].map(t => e.map(p => [0, p[0], p[1] * t])), M.hull); b.box([.004, mixn(kn(0), sy(0), .45), 0], [.012, .012, P.B * .72], .01, M.chrome) }
  /* upholstery */
  const k = P.seat, B = P.B - .24, y0 = sy(.1);
  b.box([.55, y0 - .06, 0], [.55, .13, B * .97], .10, M.leather); b.box([.55, y0 + .06, 0], [.42, .03, B * .62], .03, M.leather2);
  b.box([1.32, .32, 0], [.24, .20 * k + .04, B * .92], .09, M.leather); b.box([1.13, .32 + .33 * k, 0], [.09, .24 * k, B * .90], .08, M.leather);
  b.box([L * .33, .30, -(B - .20)], [L * .13, .19 * k + .03, .24], .09, M.leather); b.box([L * .33, .30 + .30 * k, -(B - .02)], [L * .13, .20 * k, .07], .06, M.leather);
  b.box([L * .40, .34, B * .52], [.24, .10, .25], .08, M.leather); b.box([L * .40 - .24, .34 + .34 * k, B * .52], [.07, .30 * k, .24], .06, M.leather);
  b.box([L * .555, .34 + .1 * k, B * .50], [.22, .36 * k, .28 * B], .10, M.leather2); b.box([L * .555, .30, -B * .50], [.20, .34 * k, .28 * B], .10, M.leather2);
  for (const s of [-1, 1]) { b.box([L * .70, sy(.70) - .27, s * hb(.70) * .42], [L * .07, .09, hb(.72) * .20], .08, M.leather); b.box([L * .70, sy(.70) - .09, s * (w(.72) - .05)], [L * .07, .08, .04], .05, M.leather) }
  { const c = [L * .555 - .26, .34 + .44 * k, B * .56], r = .15; b.tube(Array.from({length: 21}, (_, i) => { const t = i / 20 * 2 * Math.PI; return [c[0] - Math.sin(t) * r * .45, c[1] + Math.sin(t) * r * .9, c[2] + Math.cos(t) * r] }), .013, M.black, 6) }
  /* windshield */
  { const S = Array.from({length: 33}, (_, i) => i / 16 - 1), base = s => { const x = L * (.50 + .125 * (1 - Math.pow(Math.abs(s), 2.6))), u = x / L; return [x, sy(u) + .035, s * (P.B - .16) * mixn(.93, 1, Math.abs(s))] }, top = s => { const p = base(s); return [p[0] - .40 * P.ws, p[1] + .35 * P.ws * mixn(1, .62, Math.pow(Math.abs(s), 5)), p[2] * .90] };
    b.grid(S.map(s => [0, .33, .66, 1].map(t => lerp3(base(s), top(s), t))), M.glass); b.tube(S.map(top), .019, M.chrome, 6); b.tube(S.map(base), .019, M.black, 6); for (const s of [-.24, .24]) b.tube([base(s), top(s)], .012, M.chrome, 6) }
  /* tower, or the pylon it folds down to */
  { const h = P.th, T = P.tw, top = [L * .40, h, 0], pl = z => [L * .42, .05, z * .02];
    for (const s of [-1, 1]) { const q = (a, bb) => lerp3(bb, a, T), H = t => lerp3(pl(s), [L * .42, h, 0], t);
      const f = [q([L * .60, sy(.6), s * P.B * .93], H(0)), q([L * .545, h * .62, s * P.B * .93], H(.35)), q([L * .455, h * .93, s * P.B * .80], H(.7)), q([L * .405, h, s * P.B * .38], H(1)), q(top, H(1))], r = [q([L * .36, sy(.36), s * P.B * .95], H(0)), q([L * .385, h * .55, s * P.B * .94], H(.3)), q([L * .435, h * .90, s * P.B * .83], H(.6)), q([L * .47, h * .905, s * P.B * .82], H(.8))];
      const rad = mixn(.024, .036, T); b.tube(curve(f), rad, M.alu, 12, .72); b.tube(curve(r), rad * .9, M.alu, 12, .72);
      b.tube([q([L * .425, h - .12, s * .62], H(.8)), q([L * .425 - .10, h - .12, s * .62], H(.8)), q([L * .425 - .34, h - .12, s * .62], H(.8)), q([L * .425 - .36, h - .12, s * .62], H(.8))], t => mixn(.004, t < .1 || t > .9 ? .075 : .098, T), M.black, 18);
      b.tube([q([L * .425 - .345, h - .12, s * .62], H(.8)), q([L * .425 - .365, h - .12, s * .62], H(.8))], mixn(.003, .086, T), M.alu, 18) }
    b.box(lerp3([L * .42, h * .5, 0], [L * .50, h + .02, 0], T), [mixn(.01, .62, T), mixn(.01, .02, T), mixn(.01, P.B * .70, T)], .02, M.black);
    b.tube([[top[0] + (T ? 0 : L * .02), h - .02, 0], [top[0] + (T ? 0 : L * .02), h + .07, 0]], .028, M.chrome, 12) }
  /* swim platform */
  b.box([-.30 * P.plat, .13, 0], [.33 * P.plat, .035, P.B * .84], .034, M.teak); b.box([-.30 * P.plat, .085, 0], [.30 * P.plat, .03, P.B * .80], .03, M.black);
  /* outboards */
  [-.58, 0, .58].forEach((z, i) => { const e = P.e[i], o = [-.02, P.sh, z], p = (x, y) => [o[0] + x * e, o[1] + y * e, z]; const S = Math.max(e, .001);
    b.box(p(-.36, .28), [.30 * S, .30 * S, .20 * S], .15 * S, M.engine); b.box(p(-.36, .02), [.27 * S, .06 * S, .185 * S], .05 * S, M.alu); b.box(p(-.34, -.42), [.12 * S, .46 * S, .06 * S], .055 * S, M.engine); b.box(p(-.08, -.12), [.10 * S, .22 * S, .11 * S], .03 * S, M.black);
    b.box(p(-.36, -.80), [.24 * S, .015 * S, .11 * S], .014 * S, M.engine) });
  return b.done();
}

/* a board from its outline: w(t) half width, r(t) rocker, th thickness. t runs from tail (0) to nose (1) */
function plank(b, L, w, r, th, m, m2) { const N = 40, K = 8, U = Array.from({length: N + 1}, (_, i) => { const t = i / N; return .5 - .5 * Math.cos(t * Math.PI) });
  const pt = (t, a) => { const W = Math.max(.001, w(t)), c = Math.cos(a), s = Math.sin(a), e = Math.sign(c) * Math.pow(Math.abs(c), .55), h = th * Math.min(1, W / .06); return [(t - .5) * L, r(t) + h / 2 + Math.sign(s) * Math.pow(Math.abs(s), .75) * h / 2, e * W] };
  b.grid(U.map(t => Array.from({length: K + 1}, (_, j) => pt(t, j / K * Math.PI))), m); b.grid(U.map(t => Array.from({length: K + 1}, (_, j) => pt(t, Math.PI + j / K * Math.PI))), m2 || m) }
function boot(b, x, y, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), R = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; b.box([x, y + .012, 0], [.075, .012, .155], .012, M.black, R); b.box(R([0, .055, -.02]).map((v, i) => v + [x, y, 0][i]), [.055, .05, .145], .045, M.rubber, R); b.box(R([0, .15, .065]).map((v, i) => v + [x, y, 0][i]), [.058, .125, .070], .05, M.rubber, R); b.box(R([0, .19, .065]).map((v, i) => v + [x, y, 0][i]), [.061, .016, .073], .015, M.bone, R) }
const twin = W => t => W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 3.6)), .55) * (.93 + .07 * Math.sin(t * Math.PI));
const slim = (W, tail, nose) => t => W * Math.pow(clamp(t / tail), .5) * mixn(.62, 1, sm(t * 2.2)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - (1 - nose)) / nose), 2)), .5);
const RIGS = {
  surf() { const b = Builder(); const w = t => .265 * Math.pow(clamp(t / .06), .4) * mixn(.70, 1, sm(t * 2.3)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - .45) / .55), 2.3)), .72); plank(b, 1.47, w, t => .015 + .15 * Math.pow(clamp((t - .55) / .45), 2.2) + .02 * (1 - t) ** 3, .034, M.bone);
    b.box([-.52, .068, 0], [.15, .006, .15], .006, M.rubber); b.box([-.655, .078, 0], [.02, .016, .13], .012, M.rubber); b.box([.10, .056, 0], [.24, .004, .165], .004, M.rubber); for (const z of [-.13, .13]) b.box([-.52, -.03, z], [.055, .055, .004], .004, M.black); return b.done() },
  foil() { const b = Builder(); plank(b, 1.24, t => .255 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 4)), .6), t => .06 * Math.pow(clamp((t - .7) / .3), 2), .075, M.bone); b.box([.0, .082, 0], [.44, .005, .19], .005, M.rubber);
    b.box([-.14, -.37, 0], [.062, .38, .0095], .0095, M.alu); b.tube([[.16, -.75, 0], [.05, -.75, 0], [-.5, -.745, 0], [-.6, -.742, 0]], t => .021 * (t < .05 ? .3 : 1), M.black, 12);
    const wing = (x, y, S, C, sweep, m) => b.grid(Array.from({length: 25}, (_, i) => { const s = i / 12 - 1, a = Math.abs(s), c = C * Math.sqrt(Math.max(.02, 1 - a * a)), x0 = x - sweep * a * a; return Array.from({length: 13}, (_, j) => { const t = j / 12 * 2 * Math.PI; return [x0 + Math.cos(t) * c / 2, y - .05 * a * a + Math.sin(t) * c * .055, s * S] }) }), m); wing(.10, -.76, .48, .19, .10, M.black); wing(-.58, -.735, .20, .075, .03, M.black); return b.done() },
  wakeboard() { const b = Builder(); plank(b, 1.40, twin(.215), t => .075 * Math.pow(Math.abs(t * 2 - 1), 2.2), .020, M.bone, M.black); for (const s of [-1, 1]) { boot(b, s * .30, .024, s * .22 + Math.PI / 2 * 0); for (const z of [-.12, .12]) b.box([s * .60, .025, z], [.055, .022, .004], .004, M.black) } return b.done() },
  show() { const b = Builder(); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const c = Builder(); plank(c, 1.72, slim(.078, .03, .16), t => .15 * Math.pow(clamp((t - .72) / .28), 2), .018, M.bone); c.box([.0, .045, 0], [.13, .035, .055], .03, M.rubber); const g = c.done(), z = (i - 4) * 1.02 + s * .13, x = -Math.abs(i - 4) * .12; b.add ??= []; b.add.push([g, x, z]) } return merge(b.add) },
  slalom() { const b = Builder(); plank(b, 1.70, slim(.086, .22, .22), t => .11 * Math.pow(clamp((t - .62) / .38), 2.1), .020, M.bone); for (const x of [.10, -.24]) { b.box([x, .055, 0], [.14, .045, .058], .04, M.rubber); b.box([x - .08, .15, 0], [.055, .11, .056], .045, M.rubber) } b.box([-.70, -.045, 0], [.09, .055, .003], .003, M.alu); return b.done() },
  foot() { const b = Builder(); b.box([0, -3, 0], [.01, .01, .01], .01, M.black); return b.done() },
  race() { const b = Builder(); const gs = []; for (const z of [-1.1, 1.1]) { const c = Builder(); plank(c, 2.25, slim(.10, .10, .22), t => .20 * Math.pow(clamp((t - .66) / .34), 2), .030, M.bone); for (const x of [.02, -.46]) { c.box([x, .07, 0], [.15, .05, .062], .045, M.rubber); c.box([x - .09, .17, 0], [.055, .12, .058], .045, M.rubber) } gs.push([c.done(), z > 0 ? .5 : -.5, z]) } void b; return merge(gs) },
  handle() { const b = Builder(); b.tube([[0, 0, -.17], [0, 0, .17]], .015, M.rubber, 10); for (const s of [-1, 1]) { b.tube([[0, 0, s * .165], [0, 0, s * .185]], .02, M.black, 10); b.tube([[0, 0, s * .165], [.30, 0, 0]], .005, M.buoy, 6) } b.box([.31, 0, 0], [.05, .015, .015], .012, M.black); return b.done() },
  buoy() { const b = Builder(); b.box([0, .03, 0], [.125, .125, .125], .125, M.buoy); return b.done() },
  gate() { const b = Builder(); b.box([0, .03, 0], [.11, .11, .11], .11, M.buoy2); return b.done() }
};
function merge(L) { let n = 0, k = 0; for (const [g] of L) { n += g.v.length; k += g.i.length } const v = new Float32Array(n), i = new Uint32Array(k); let a = 0, b = 0; for (const [g, x, z] of L) { v.set(g.v, a); for (let q = a; q < a + g.v.length; q += 10) { v[q] += x; v[q + 2] += z } for (let q = 0; q < g.i.length; q++) i[b + q] = g.i[q] + a / 10; a += g.v.length; b += g.i.length } return {v, i} }
window.WAKE_KIT = {BOATS, boat, attach, RIGS, mixn, clamp, sm};
})();

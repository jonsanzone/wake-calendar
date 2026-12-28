/* Boards, skis, the jump ramp and the handle, built from measurements in meters. The riders are in body.js.
   +x is the direction of travel and y = 0 is the water. There is no boat anywhere in this file, on purpose: every maker uses this page. */
(() => {
const mixn = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t); return t * t * (3 - 2 * t) };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, lerp3 = (a, b, t) => a.map((v, i) => mixn(v, b[i], t));

/* materials: color, then gloss (0 mirror, 1 matte) */
const M = {ramp: [.62, .61, .585, .12], chrome: [.8, .81, .82, .02], leather: [.62, .56, .47, .72], leather2: [.05, .046, .042, .6], deck: [.012, .012, .013, .12], teak: [.17, .085, .040, .6], glass: [.012, .013, .015, .03], black: [.012, .012, .013, .45], floor: [.09, .075, .06, .9], bone: [.80, .79, .76, .25], rubber: [.016, .016, .016, .9], engine: [.010, .010, .011, .10], buoy: [.70, .035, .02, .35], buoy2: [.78, .50, .06, .35], alu: [.20, .205, .215, .22]};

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

/* a board from its outline: w(t) half width, r(t) rocker, th thickness. t runs from tail (0) to nose (1) */
function plank(b, L, w, r, th, m, m2) { const N = 40, K = 8, U = Array.from({length: N + 1}, (_, i) => { const t = i / N; return .5 - .5 * Math.cos(t * Math.PI) });
  const pt = (t, a) => { const W = Math.max(.001, w(t)), c = Math.cos(a), s = Math.sin(a), e = Math.sign(c) * Math.pow(Math.abs(c), .55), h = th * Math.min(1, W / .06); return [(t - .5) * L, r(t) + h / 2 + Math.sign(s) * Math.pow(Math.abs(s), .75) * h / 2, e * W] };
  b.grid(U.map(t => Array.from({length: K + 1}, (_, j) => pt(t, j / K * Math.PI))), m); b.grid(U.map(t => Array.from({length: K + 1}, (_, j) => pt(t, Math.PI + j / K * Math.PI))), m2 || m) }
function boot(b, x, y, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), R = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; b.box([x, y + .012, 0], [.075, .012, .155], .012, M.black, R); b.box(R([0, .055, -.02]).map((v, i) => v + [x, y, 0][i]), [.055, .05, .145], .045, M.rubber, R); b.box(R([0, .15, .065]).map((v, i) => v + [x, y, 0][i]), [.058, .125, .070], .05, M.rubber, R); b.box(R([0, .19, .065]).map((v, i) => v + [x, y, 0][i]), [.061, .016, .073], .015, M.bone, R) }
const twin = W => t => W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 3.6)), .55) * (.93 + .07 * Math.sin(t * Math.PI));
const slim = (W, tail, nose) => t => W * Math.pow(clamp(t / tail), .5) * mixn(.62, 1, sm(t * 2.2)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - (1 - nose)) / nose), 2)), .5);

const skiBoot = (b, x, z = 0) => { b.box([x, .055, z], [.14, .045, .058], .04, M.rubber); b.box([x - .08, .15, z], [.055, .11, .056], .045, M.rubber) };
const RIGS = {
  surf() { const b = Builder(); const w = t => .265 * Math.pow(clamp(t / .06), .4) * mixn(.70, 1, sm(t * 2.3)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - .45) / .55), 2.3)), .72); plank(b, 1.47, w, t => .015 + .15 * Math.pow(clamp((t - .55) / .45), 2.2) + .02 * (1 - t) ** 3, .034, M.bone);
    b.box([-.52, .068, 0], [.15, .006, .15], .006, M.rubber); b.box([-.655, .078, 0], [.02, .016, .13], .012, M.rubber); for (const z of [-.13, .13]) b.box([-.52, -.03, z], [.055, .055, .004], .004, M.black); return b.done() },
  foil() { const b = Builder(); plank(b, 1.24, t => .255 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 4)), .6), t => .06 * Math.pow(clamp((t - .7) / .3), 2), .075, M.bone); b.box([.0, .082, 0], [.44, .005, .19], .005, M.rubber);
    b.box([-.14, -.37, 0], [.062, .38, .0095], .0095, M.alu); b.tube([[.16, -.75, 0], [.05, -.75, 0], [-.5, -.745, 0], [-.6, -.742, 0]], t => .021 * (t < .05 ? .3 : 1), M.black, 12);
    const wing = (x, y, S, C, sweep, m) => b.grid(Array.from({length: 25}, (_, i) => { const s = i / 12 - 1, a = Math.abs(s), c = C * Math.sqrt(Math.max(.02, 1 - a * a)), x0 = x - sweep * a * a; return Array.from({length: 13}, (_, j) => { const t = j / 12 * 2 * Math.PI; return [x0 + Math.cos(t) * c / 2, y - .05 * a * a + Math.sin(t) * c * .055, s * S] }) }), m); wing(.10, -.76, .48, .19, .10, M.black); wing(-.58, -.735, .20, .075, .03, M.black); return b.done() },
  wakeboard() { const b = Builder(); plank(b, 1.40, twin(.215), t => .075 * Math.pow(Math.abs(t * 2 - 1), 2.2), .020, M.bone, M.black); for (const s of [-1, 1]) { boot(b, s * .27, .024, s * .22); for (const z of [-.12, .12]) b.box([s * .60, .025, z], [.055, .022, .004], .004, M.black) } return b.done() },
  trick() { const b = Builder(); plank(b, 1.06, twin(.125), t => .06 * Math.pow(Math.abs(t * 2 - 1), 2.4), .020, M.bone, M.black); for (const x of [.12, -.16]) skiBoot(b, x); return b.done() },
  slalom() { const b = Builder(); plank(b, 1.70, slim(.086, .22, .22), t => .11 * Math.pow(clamp((t - .62) / .38), 2.1), .020, M.bone); for (const x of [.08, -.22]) skiBoot(b, x); b.box([-.70, -.045, 0], [.09, .055, .003], .003, M.alu); return b.done() },
  jumpski() { const b = Builder(); plank(b, 2.25, slim(.105, .06, .16), t => .16 * Math.pow(clamp((t - .74) / .26), 2), .024, M.bone); skiBoot(b, -.08); return b.done() },
  showski() { const b = Builder(); plank(b, 1.72, slim(.078, .03, .16), t => .15 * Math.pow(clamp((t - .72) / .28), 2), .018, M.bone); b.box([.02, .045, 0], [.13, .035, .055], .03, M.rubber); return b.done() },
  /* a tournament jump: 6.4 m of ramp out of the water, 3.7 m wide. x = 0 is the lip */
  ramp() { const b = Builder(), L = 6.7, W = 1.85, H = 1.68, y = t => mixn(-.22, H, t); b.grid(Array.from({length: 13}, (_, i) => [-1, -.5, 0, .5, 1].map(s => [(i / 12 - 1) * L, y(i / 12), s * W])), M.ramp);
    for (const s of [-1, 1]) { b.grid(Array.from({length: 13}, (_, i) => [0, 1].map(t => [(i / 12 - 1) * L, mixn(y(i / 12), -.4, t), s * W])), M.alu); b.tube([[-L, y(0) + .01, s * W], [0, H + .01, s * W]], .035, M.black, 8) }
    b.grid([[0, H], [-.35, -.4]].map(p => [-1, 0, 1].map(s => [p[0], p[1], s * W])), M.deck); b.box([.02, H - .08, 0], [.03, .10, W], .02, M.bone); for (const z of [-1, 0, 1]) b.box([-.10, .55, z * (W - .06)], [.05, 1.05, .05], .03, M.alu); return b.done() },
  handle() { const b = Builder(); b.tube([[0, 0, -.165], [0, 0, .165]], .0145, M.rubber, 16); for (const s of [-1, 1]) { b.tube([[0, 0, s * .155], [0, 0, s * .185]], .021, M.black, 16); b.tube(curve([[0, 0, s * .175], [.10, 0, s * .125], [.30, 0, s * .02], [.42, 0, 0]], 6), .0062, M.buoy, 8) } b.box([.44, 0, 0], [.075, .024, .024], .022, M.black); return b.done() },
  buoy() { const b = Builder(); b.tube(Array.from({length: 13}, (_, i) => [0, .03 - .14 * Math.cos(i / 12 * Math.PI), 0]), t => Math.max(.001, .14 * Math.sin(Math.PI * t)), M.buoy, 24); return b.done() },
  gate() { const b = Builder(); b.tube(Array.from({length: 13}, (_, i) => [0, .03 - .11 * Math.cos(i / 12 * Math.PI), 0]), t => Math.max(.001, .11 * Math.sin(Math.PI * t)), M.buoy2, 24); return b.done() }
};
window.WAKE_KIT = {RIGS, mixn, clamp, sm};
})();

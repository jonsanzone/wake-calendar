/* Boards, skis, riders, the jump ramp and the handle, built from measurements in meters.
   +x is the direction of travel and y = 0 is the water. There is no boat anywhere in this file, on purpose: every maker uses this page. */
(() => {
const mixn = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t); return t * t * (3 - 2 * t) };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, lerp3 = (a, b, t) => a.map((v, i) => mixn(v, b[i], t));

/* materials: color, then gloss (0 mirror, 1 matte) */
const M = {suit: [.010, .0105, .012, .42], ramp: [.62, .61, .585, .12], chrome: [.8, .81, .82, .02], leather: [.62, .56, .47, .72], leather2: [.05, .046, .042, .6], deck: [.012, .012, .013, .12], teak: [.17, .085, .040, .6], glass: [.012, .013, .015, .03], black: [.012, .012, .013, .45], floor: [.09, .075, .06, .9], bone: [.80, .79, .76, .25], rubber: [.016, .016, .016, .9], engine: [.010, .010, .011, .10], buoy: [.70, .035, .02, .35], buoy2: [.78, .50, .06, .35], alu: [.20, .205, .215, .22]};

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
  /* one skin around a soft shape: one point in every cell the surface passes through */
  function skin(F, lo, hi, e, m) { const N = lo.map((v, i) => Math.ceil((hi[i] - v) / e) + 1), [A, B, C] = N, V = new Float32Array(A * B * C), at = (i, j, k) => (i * B + j) * C + k, id = new Int32Array(A * B * C).fill(-1), S = 4;
    for (let i = 0; i < A; i += S) for (let j = 0; j < B; j += S) for (let k = 0; k < C; k += S) { const c = F(lo[0] + (i + 1.5) * e, lo[1] + (j + 1.5) * e, lo[2] + (k + 1.5) * e), far = Math.abs(c) > e * S * 1.0 + .02; for (let x = i; x < Math.min(A, i + S); x++) for (let y = j; y < Math.min(B, j + S); y++) for (let z = k; z < Math.min(C, k + S); z++) V[at(x, y, z)] = far ? c : F(lo[0] + x * e, lo[1] + y * e, lo[2] + z * e) }
    const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], P = i => [i >> 2 & 1, i >> 1 & 1, i & 1];
    for (let i = 0; i + 1 < A; i++) for (let j = 0; j + 1 < B; j++) for (let k = 0; k + 1 < C; k++) { const q = Array.from({length: 8}, (_, n) => { const p = P(n); return V[at(i + p[0], j + p[1], k + p[2])] }); let inn = 0; for (const v of q) if (v < 0) inn++; if (!inn || inn === 8) continue; let s = [0, 0, 0], c = 0; for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]), p = P(a), r = P(b); for (let n = 0; n < 3; n++) s[n] += p[n] + (r[n] - p[n]) * t; c++ } id[at(i, j, k)] = vert([lo[0] + (i + s[0] / c) * e, lo[1] + (j + s[1] / c) * e, lo[2] + (k + s[2] / c) * e], m) }
    const quad = (a, b, c, d, f) => { if (Math.min(a, b, c, d) < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c) };
    for (let i = 1; i + 1 < A; i++) for (let j = 1; j + 1 < B; j++) for (let k = 1; k + 1 < C; k++) { const o = V[at(i, j, k)] < 0; if (o !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o); if (o !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o); if (o !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o) } }
  return {grid, tube, box, skin, done};
}
const curve = (P, n = 8) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))) } } o.push(P[P.length - 1]); return o };

/* a board from its outline: w(t) half width, r(t) rocker, th thickness. t runs from tail (0) to nose (1) */
function plank(b, L, w, r, th, m, m2) { const N = 40, K = 8, U = Array.from({length: N + 1}, (_, i) => { const t = i / N; return .5 - .5 * Math.cos(t * Math.PI) });
  const pt = (t, a) => { const W = Math.max(.001, w(t)), c = Math.cos(a), s = Math.sin(a), e = Math.sign(c) * Math.pow(Math.abs(c), .55), h = th * Math.min(1, W / .06); return [(t - .5) * L, r(t) + h / 2 + Math.sign(s) * Math.pow(Math.abs(s), .75) * h / 2, e * W] };
  b.grid(U.map(t => Array.from({length: K + 1}, (_, j) => pt(t, j / K * Math.PI))), m); b.grid(U.map(t => Array.from({length: K + 1}, (_, j) => pt(t, Math.PI + j / K * Math.PI))), m2 || m) }
function boot(b, x, y, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), R = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; b.box([x, y + .012, 0], [.075, .012, .155], .012, M.black, R); b.box(R([0, .055, -.02]).map((v, i) => v + [x, y, 0][i]), [.055, .05, .145], .045, M.rubber, R); b.box(R([0, .15, .065]).map((v, i) => v + [x, y, 0][i]), [.058, .125, .070], .05, M.rubber, R); b.box(R([0, .19, .065]).map((v, i) => v + [x, y, 0][i]), [.061, .016, .073], .015, M.bone, R) }
const twin = W => t => W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 3.6)), .55) * (.93 + .07 * Math.sin(t * Math.PI));
const slim = (W, tail, nose) => t => W * Math.pow(clamp(t / tail), .5) * mixn(.62, 1, sm(t * 2.2)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - (1 - nose)) / nose), 2)), .5);

/* a rider, all in black like the water, from a handful of joints: feet, hips, chest, head and hands.
   Knees and elbows are worked out from bone lengths. Muscles are soft shapes that melt into each other, then get one smooth skin, like a cast figure. */
function person(b, q) {
  const add = (a, c, k = 1) => a.map((v, i) => v + c[i] * k), mid = (a, c, t = .5) => lerp3(a, c, t);
  const joint = (a, c, l1, l2, way) => { const d = sub(c, a), D = Math.min(Math.hypot(...d), (l1 + l2) * .999), u = norm(d), x = (l1 * l1 - l2 * l2 + D * D) / 2 / D, h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), k = way[0] * u[0] + way[1] * u[1] + way[2] * u[2], w = norm(add(way, u, -k)); return add(add(a, u, x), w, h) };
  const side = norm(q.side), up = norm(sub(q.chest, q.hip)), front = norm(cross(side, up)), C = [], cap = (a, c, r0, r1 = r0, k = .045) => C.push([a, sub(c, a), r0, r1, k]);
  const c = q.chest, h = q.hip, at = (t, z = 0, f = 0) => add(add(add(h, sub(c, h), t), side, z), front, f);
  cap(at(.02, -.065, -.012), at(.02, .065, -.012), .108, .108, .06); cap(at(0, 0), at(.55, 0, .005), .118, .118, .07); cap(at(.62, -.055, .012), at(.62, .055, .012), .112, .112, .07); cap(at(.92, -.075, .018), at(.92, .075, .018), .118, .118, .07); cap(add(at(1.0, -.125), up, .10), add(at(1.0, .125), up, .10), .072, .072, .06);
  const n = add(c, up, .15), hd = add(q.head, up, -.035), hu = norm(sub(hd, n)); cap(n, mid(n, hd, .75), .056, .052, .05); cap(add(hd, hu, -.045), add(add(hd, hu, .035), front, -.012), .074, .094, .03); cap(add(add(hd, hu, -.065), front, .022), add(add(hd, hu, -.03), front, .024), .052, .062, .03);
  for (const s of [0, 1]) { const g = s ? 1 : -1, hip = add(add(h, side, g * .088), up, -.02), ank = add(q.feet[s], [0, .10, 0]), kn = joint(hip, ank, .44, .44, q.knee || front), back = norm(sub(mid(hip, ank), kn));
    cap(add(hip, back, .012), mid(hip, kn, .45), .100, .086, .05); cap(mid(hip, kn, .45), kn, .086, .057, .04); cap(kn, add(mid(kn, ank, .32), back, .016), .056, .061, .03); cap(add(mid(kn, ank, .32), back, .016), ank, .061, .038, .03);
    const toe = q.side[0] > .5 ? [0, 0, 1] : [1, 0, 0]; if (!q.boots) cap(add(add(ank, toe, -.05), [0, -.060, 0]), add(add(ank, toe, .14), [0, -.075, 0]), .040, .027, .04);
    const sh = add(add(c, up, .105), side, g * .175), el = joint(sh, q.hands[s], .29, .27, q.elbow || [0, -1, 0]); cap(sh, mid(sh, el, .35), .066, .055, .05); cap(mid(sh, el, .35), el, .055, .041, .03); cap(el, mid(el, q.hands[s], .35), .042, .044, .02); cap(mid(el, q.hands[s], .35), q.hands[s], .044, .029, .02); cap(q.hands[s], add(q.hands[s], norm(sub(q.hands[s], el)), .045), .036, .032, .02) }
  /* distance to the figure */
  const F = (x, y, z) => { let d = 9; for (const [a, v, r0, r1, k] of C) { const px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * v[0] + py * v[1] + pz * v[2]) / (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]))), e = Math.hypot(px - v[0] * t, py - v[1] * t, pz - v[2] * t) - r0 - (r1 - r0) * t, m = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - m * m * k * .25 } return d };
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const [a, v, r0, r1] of C) for (const e of [a, add(a, v)]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], e[i] - .15); hi[i] = Math.max(hi[i], e[i] + .15) }
  b.skin(F, lo, hi, .027, M.suit);
}
/* the ways to stand. Sideways on a board, or facing forward on skis. */
const Z = [0, 0, 1], XX = [1, 0, 0];
const POSE = {
  wakeboard: {feet: [[-.30, .05, 0], [.30, .05, 0]], boots: 1, side: [1, 0, .15], hip: [-.10, .60, -.20], chest: [-.10, 1.00, -.10], head: [-.02, 1.32, -.04], hands: [[.48, .86, .10], [.58, .86, .06]], knee: [0, .2, 1], elbow: [0, -1, .2]},
  surf: {feet: [[-.50, .07, 0], [.12, .07, 0]], side: [1, 0, 0], hip: [-.24, .58, -.16], chest: [-.10, .97, -.02], head: [.03, 1.27, .07], hands: [[-.72, 1.06, .18], [.52, 1.00, .30]], knee: [.1, .2, 1], elbow: [0, -1, -.3]},
  foil: {feet: [[-.30, .09, 0], [.24, .09, 0]], side: [1, 0, 0], hip: [-.08, .72, -.12], chest: [0, 1.13, 0], head: [.08, 1.45, .05], hands: [[-.60, 1.02, .16], [.56, 1.06, .20]], knee: [.1, .2, 1], elbow: [0, -1, -.3]},
  slalom: {feet: [[-.24, .06, 0], [.10, .06, 0]], boots: 1, side: Z, hip: [-.24, .74, 0], chest: [-.46, 1.13, 0], head: [-.40, 1.47, 0], hands: [[.02, 1.02, -.06], [.02, 1.02, .06]], knee: [1, .3, 0]},
  trick: {feet: [[-.20, .04, 0], [.14, .04, 0]], boots: 1, side: Z, hip: [-.24, .62, 0], chest: [-.24, 1.05, 0], head: [-.14, 1.37, 0], hands: [[.24, .92, -.06], [.24, .92, .06]], knee: [1, .2, 0]},
  jump: {feet: [[0, .06, -.20], [0, .06, .20]], boots: 1, side: Z, hip: [-.20, .66, 0], chest: [.08, 1.00, 0], head: [.28, 1.24, 0], hands: [[.46, .74, -.07], [.46, .74, .07]], knee: [1, .2, 0]},
  foot: {feet: [[.34, .00, -.15], [.34, .00, .15]], side: Z, hip: [-.26, .52, 0], chest: [-.44, .92, 0], head: [-.36, 1.25, 0], hands: [[.10, .78, -.07], [.10, .78, .07]], knee: [.4, 1, 0]},
  base: {feet: [[.03, .06, -.13], [.03, .06, .13]], boots: 1, side: Z, hip: [-.08, .86, 0], chest: [-.10, 1.30, 0], head: [-.05, 1.63, 0], hands: [[.38, 1.10, -.07], [.38, 1.10, .07]], knee: [1, .1, 0]},
  up: {feet: [[0, 0, -.42], [0, 0, .42]], side: Z, hip: [0, .78, 0], chest: [0, 1.22, 0], head: [.02, 1.55, 0], hands: [[.02, .92, -.62], [.02, .92, .62]], knee: [1, .1, 0]},
  top: {feet: [[0, 0, -.42], [0, 0, .42]], side: Z, hip: [0, .78, 0], chest: [0, 1.22, 0], head: [.02, 1.55, 0], hands: [[0, 1.86, -.46], [0, 1.86, .46]], knee: [1, .1, 0], elbow: [0, -.2, 1]}
};
/* how high the hands are above the feet, for the handle */
const GRIP = {}; for (const k in POSE) GRIP[k === 'foot' ? 'barefoot' : k] = POSE[k].hands[0].map((v, i) => (v + POSE[k].hands[1][i]) / 2);
const ride = (b, k) => { person(b, POSE[k]); return b.done() };
const skiBoot = (b, x, z = 0) => { b.box([x, .055, z], [.14, .045, .058], .04, M.rubber); b.box([x - .08, .15, z], [.055, .11, .056], .045, M.rubber) };
const RIGS = {
  surf() { const b = Builder(); const w = t => .265 * Math.pow(clamp(t / .06), .4) * mixn(.70, 1, sm(t * 2.3)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - .45) / .55), 2.3)), .72); plank(b, 1.47, w, t => .015 + .15 * Math.pow(clamp((t - .55) / .45), 2.2) + .02 * (1 - t) ** 3, .034, M.bone);
    b.box([-.52, .068, 0], [.15, .006, .15], .006, M.rubber); b.box([-.655, .078, 0], [.02, .016, .13], .012, M.rubber); for (const z of [-.13, .13]) b.box([-.52, -.03, z], [.055, .055, .004], .004, M.black); return ride(b, 'surf') },
  foil() { const b = Builder(); plank(b, 1.24, t => .255 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 4)), .6), t => .06 * Math.pow(clamp((t - .7) / .3), 2), .075, M.bone); b.box([.0, .082, 0], [.44, .005, .19], .005, M.rubber);
    b.box([-.14, -.37, 0], [.062, .38, .0095], .0095, M.alu); b.tube([[.16, -.75, 0], [.05, -.75, 0], [-.5, -.745, 0], [-.6, -.742, 0]], t => .021 * (t < .05 ? .3 : 1), M.black, 12);
    const wing = (x, y, S, C, sweep, m) => b.grid(Array.from({length: 25}, (_, i) => { const s = i / 12 - 1, a = Math.abs(s), c = C * Math.sqrt(Math.max(.02, 1 - a * a)), x0 = x - sweep * a * a; return Array.from({length: 13}, (_, j) => { const t = j / 12 * 2 * Math.PI; return [x0 + Math.cos(t) * c / 2, y - .05 * a * a + Math.sin(t) * c * .055, s * S] }) }), m); wing(.10, -.76, .48, .19, .10, M.black); wing(-.58, -.735, .20, .075, .03, M.black); return ride(b, 'foil') },
  wakeboard() { const b = Builder(); plank(b, 1.40, twin(.215), t => .075 * Math.pow(Math.abs(t * 2 - 1), 2.2), .020, M.bone, M.black); for (const s of [-1, 1]) { boot(b, s * .30, .024, s * .22); for (const z of [-.12, .12]) b.box([s * .60, .025, z], [.055, .022, .004], .004, M.black) } return ride(b, 'wakeboard') },
  trick() { const b = Builder(); plank(b, 1.06, twin(.125), t => .06 * Math.pow(Math.abs(t * 2 - 1), 2.4), .020, M.bone, M.black); for (const x of [.14, -.20]) skiBoot(b, x); return ride(b, 'trick') },
  slalom() { const b = Builder(); plank(b, 1.70, slim(.086, .22, .22), t => .11 * Math.pow(clamp((t - .62) / .38), 2.1), .020, M.bone); for (const x of [.10, -.24]) skiBoot(b, x); b.box([-.70, -.045, 0], [.09, .055, .003], .003, M.alu); return ride(b, 'slalom') },
  jump() { const gs = []; for (const z of [-.20, .20]) { const c = Builder(); plank(c, 2.25, slim(.105, .06, .16), t => .16 * Math.pow(clamp((t - .74) / .26), 2), .024, M.bone); skiBoot(c, .02); gs.push([c.done(), .12, 0, z]) } gs.push([ride(Builder(), 'jump'), 0, 0, 0]); return merge(gs) },
  foot() { return ride(Builder(), 'foot') },
  /* four on skis, three on their shoulders, then two, then one */
  show() { const gs = [], W = .84; for (let i = 0; i < 4; i++) { const z = (i - 1.5) * W, c = Builder(); for (const s of [-1, 1]) { const k = Builder(); plank(k, 1.72, slim(.078, .03, .16), t => .15 * Math.pow(clamp((t - .72) / .28), 2), .018, M.bone); k.box([.0, .045, 0], [.13, .035, .055], .03, M.rubber); gs.push([k.done(), .06, 0, z + s * .13]) } gs.push([ride(c, 'base'), 0, 0, z]) }
    const u = ride(Builder(), 'up'), t = ride(Builder(), 'top'); for (let r = 1; r < 4; r++) for (let i = 0; i < 4 - r; i++) gs.push([r === 3 ? t : u, -.10 + r * .01, 1.45 + (r - 1) * 1.37, (i - (3 - r) / 2) * W]); return merge(gs) },
  /* a tournament jump: 6.4 m of ramp out of the water, 3.7 m wide. x = 0 is the lip */
  ramp() { const b = Builder(), L = 6.7, W = 1.85, H = 1.68, y = t => mixn(-.22, H, t); b.grid(Array.from({length: 13}, (_, i) => [-1, -.5, 0, .5, 1].map(s => [(i / 12 - 1) * L, y(i / 12), s * W])), M.ramp);
    for (const s of [-1, 1]) { b.grid(Array.from({length: 13}, (_, i) => [0, 1].map(t => [(i / 12 - 1) * L, mixn(y(i / 12), -.4, t), s * W])), M.alu); b.tube([[-L, y(0) + .01, s * W], [0, H + .01, s * W]], .035, M.black, 8) }
    b.grid([[0, H], [-.35, -.4]].map(p => [-1, 0, 1].map(s => [p[0], p[1], s * W])), M.deck); b.box([.02, H - .08, 0], [.03, .10, W], .02, M.bone); for (const z of [-1, 0, 1]) b.box([-.10, .55, z * (W - .06)], [.05, 1.05, .05], .03, M.alu); return b.done() },
  handle() { const b = Builder(); b.tube([[0, 0, -.165], [0, 0, .165]], .0145, M.rubber, 16); for (const s of [-1, 1]) { b.tube([[0, 0, s * .155], [0, 0, s * .185]], .021, M.black, 16); b.tube(curve([[0, 0, s * .175], [.10, 0, s * .125], [.30, 0, s * .02], [.42, 0, 0]], 6), .0062, M.buoy, 8) } b.box([.44, 0, 0], [.075, .024, .024], .022, M.black); return b.done() },
  buoy() { const b = Builder(); b.box([0, .03, 0], [.14, .14, .14], .14, M.buoy); return b.done() },
  gate() { const b = Builder(); b.box([0, .03, 0], [.11, .11, .11], .11, M.buoy2); return b.done() }
};
function merge(L) { let n = 0, k = 0; for (const [g] of L) { n += g.v.length; k += g.i.length } const v = new Float32Array(n), i = new Uint32Array(k); let a = 0, b = 0; for (const [g, x, y, z] of L) { v.set(g.v, a); for (let q = a; q < a + g.v.length; q += 10) { v[q] += x; v[q + 1] += y; v[q + 2] += z } for (let q = 0; q < g.i.length; q++) i[b + q] = g.i[q] + a / 10; a += g.v.length; b += g.i.length } return {v, i} }
window.WAKE_KIT = {RIGS, GRIP, mixn, clamp, sm};
})();

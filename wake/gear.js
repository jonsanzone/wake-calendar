/* Boards, skis, the jump ramp and the handle, built from measurements in meters.
   +x is the direction of travel and y = 0 is the water. There is no boat anywhere in this file, on purpose: every maker uses this page. */
(() => {
const mixn = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t); return t * t * (3 - 2 * t) };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l) }, lerp3 = (a, b, t) => a.map((v, i) => mixn(v, b[i], t));

/* materials: color, then gloss (0 mirror, 1 matte) */
const M = {ramp: [.62, .61, .585, .12], chrome: [.8, .81, .82, .02], leather: [.62, .56, .47, .72], leather2: [.05, .046, .042, .6], deck: [.012, .012, .013, .12], teak: [.17, .085, .040, .6], glass: [.012, .013, .015, .03], black: [.012, .012, .013, .45], floor: [.09, .075, .06, .9], bone: [.80, .79, .76, .25], rubber: [.016, .016, .016, .9], liner: [.020, .020, .022, .95], sole: [.030, .031, .034, .55], dial: [.16, .163, .17, .22], loop: [.56, .022, .012, .6], engine: [.010, .010, .011, .10], buoy: [.70, .035, .02, .35], buoy2: [.78, .50, .06, .35], alu: [.20, .205, .215, .22]};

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
  const paint = rows => { const w = rows[0].length, at = rows.map(r => r.map(q => vert(q.p, q.m))); for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const a = at[i][j], b = at[i + 1][j], c = at[i + 1][j + 1], d = at[i][j + 1]; I.push(a, b, c, a, c, d) } };
  return {grid, tube, box, paint, done};
}
const curve = (P, n = 8) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))) } } o.push(P[P.length - 1]); return o };

/* a board from its outline: w(t) half width, r(t) rocker, th(t, e) thickness, cut(t, e) shape carved into the base. t runs from tail (0) to nose (1), e across (-1 to 1).
   Instead of a color, every point carries where it sits on the board, so the finish is painted sharp at any size (see "finishes" in water.js) */
function plank(b, L, w, r, th, kind, cut = () => 0, N = 120, K = 22, lift = () => 0) { const U = Array.from({length: N + 1}, (_, i) => .5 - .5 * Math.cos(i / N * Math.PI));
  const row = (t, top) => { const W = Math.max(.0012, w(t)), h = Math.max(.004, th * Math.min(1, W / .05)); return Array.from({length: K + 1}, (_, j) => { const e = -Math.cos(j / K * Math.PI), q = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(e), 5)), .5); return {p: [(t - .5) * L, r(t) + (top ? h * (.42 + .58 * q) - h * .10 * (1 - e * e) + lift(t, e) : h * (.42 - .42 * q) + cut(t, e) * Math.min(1, W / .05)), e * W], m: [t, e, top ? 1 : 0, kind]} }) };
  b.paint(U.map(t => row(t, 1))); b.paint(U.map(t => row(t, 0))) }
const blade = (b, x, z, c, h, sweep, m, lean = 0, y = 0) => { const rows = Array.from({length: 13}, (_, i) => { const t = i / 12, C = c * Math.sqrt(Math.max(.02, 1 - Math.pow(t, 2.4))), X = x - sweep * t * t; return Array.from({length: 17}, (_, j) => { const a = j / 16 * 2 * Math.PI; return [X + Math.cos(a) * C / 2, y - h * t, z + lean * t + Math.sin(a) * .0045 * (1 - t * .6)] }) }); b.grid(rows, m) };
const bolt = (b, x, y, z) => b.tube([[x, y - .004, z], [x, y + .004, z], [x, y + .0042, z]], t => t > .9 ? .005 : .0085, M.chrome, 14);
/* today's outlines: squared wakeboard tips, slalom skis widest ahead of the feet and drawn out to a narrow tail */
const twin = W => t => { const a = Math.min(t, 1 - t), u = Math.abs(t * 2 - 1); return W * Math.pow(clamp(a / .030), .36) * (1 - .28 * Math.pow(u, 2.3)) };
const slalom = W => t => W * Math.pow(clamp(t / .015), .5) * mixn(.40, 1, sm(t / .62)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - .74) / .26), 2.8)), .55);
const slim = (W, tail, nose) => t => W * Math.pow(clamp(t / tail), .5) * mixn(.62, 1, sm(t * 2.2)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - (1 - nose)) / nose), 2)), .5);
const wing = (b, x, y, S, C, sweep, drop, m) => b.grid(Array.from({length: 49}, (_, i) => { const s = -Math.cos(i / 48 * Math.PI), a = Math.abs(s), c = C * Math.sqrt(Math.max(.012, 1 - Math.pow(a, 2.2))), x0 = x - sweep * a * a; return Array.from({length: 29}, (_, j) => { const t = j / 28 * 2 * Math.PI, u = .5 + .5 * Math.cos(t), f = .6 * (.2969 * Math.sqrt(1 - u + 1e-4) - .126 * (1 - u) - .3516 * (1 - u) ** 2 + .2843 * (1 - u) ** 3 - .1015 * (1 - u) ** 4); return [x0 + Math.cos(t) * c / 2, y - drop * a * a + Math.sign(Math.sin(t)) * f * c + .03 * c * Math.sin(u * Math.PI), s * S] }) }), m);
/* a boot, measured from this season's closed-toe wakeboard and ski boots: slices stacked from the sole up, foot pointing along u, 29 cm tall and 32 cm long.
   x, y, z is where the ball of the ankle stands on the board, turn the angle of the foot (0 = toes forward along the board), wide = the mounting plate with side wings */
const key = P => y => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], t = clamp((y - a[0]) / (b[0] - a[0])); return mixn(a[1], b[1], sm(t) * .5 + t * .5) };
const TOE = key([[.022, .178], [.045, .181], [.062, .174], [.076, .150], [.088, .116], [.102, .085], [.124, .062], [.155, .050], [.20, .050], [.262, .058]]), HEEL = key([[.022, .128], [.05, .132], [.085, .122], [.13, .108], [.17, .108], [.262, .122]]), GIRTH = key([[.022, .049], [.045, .053], [.075, .052], [.11, .047], [.15, .045], [.20, .050], [.262, .055]]);
function boot(b, {x = 0, y = 0, z = 0, turn = 0, k = 1, wide = 1, lace = [.62, .62, .60, .7]}) {
  const C = Math.cos(turn) * k, S = Math.sin(turn) * k, at = p => [x + p[0] * C - p[2] * S, y + p[1] * k * .93, z + p[0] * S + p[2] * C], J = 40;
  const skin = (h, a, out = 0) => { const c = Math.cos(a), sn = Math.sin(a), u = (c > 0 ? TOE(h) : HEEL(h)) + out, U = Math.sign(c) * Math.pow(Math.abs(c), c > 0 && h < .1 ? .74 : .86) * u, ball = 1 - .20 * sm(-U / .12) + .06 * sm(U / .10) * (1 - sm((h - .06) / .05)) - .03 * sm((U - .09) / .08); return [U, h, Math.sign(sn) * Math.pow(Math.abs(sn), .72) * (GIRTH(h) * ball + out)] };
  const ring = f => Array.from({length: J + 1}, (_, j) => f(j / J * 2 * Math.PI)), shell = (p, m = 6) => ({p: at(p), m: [p[1], p[0], p[2], m]});
  const H = [.022, .030, .040, .050, .058, .065, .071, .077, .083, .089, .096, .104, .113, .124, .138, .154, .172, .192, .212, .232, .250, .262];
  b.paint(H.map(h => ring(a => shell(skin(h, a)))));
  /* padded liner standing out of the shell, folded over and down inside */
  const lin = [[.240, -.001], [.262, -.002], [.274, -.003], [.281, -.008], [.282, -.014], [.274, -.020], [.235, -.024], [.170, -.024]];
  b.grid(lin.map(([h, o]) => ring(a => { const p = skin(Math.min(h, .262), a, o); p[1] = h + (h > .262 ? .014 * Math.max(0, Math.cos(a)) + .006 * Math.max(0, -Math.cos(a)) : 0); return at(p) })), M.liner);
  /* tongue, laces and their hooks */
  b.grid(Array.from({length: 22}, (_, i) => { const h = mixn(.080, .312, i / 21), lift = .0065 * Math.min(1, i / 3) + (h > .262 ? (h - .262) * .35 : 0); return Array.from({length: 9}, (_, j) => { const e = j / 4 - 1, p = skin(Math.min(h, .262), e * .34 * (h > .29 ? 1 - (h - .29) / .05 : 1), lift * (1 - Math.pow(Math.abs(e), 4))); p[1] = Math.min(h, .312); return at(p) }) }), M.liner);
  const hook = Array.from({length: 7}, (_, i) => mixn(.086, .246, Math.pow(i / 6, .92)));
  hook.forEach((h, i) => { for (const q of [-1, 1]) { const p = skin(h, q * .50, .004); b.box(at(p), [.0062 * k, .0050 * k, .0048 * k], .0035 * k, M.rubber);
      if (i < 6) b.tube(Array.from({length: 7}, (_, j) => { const t = j / 6; return at(skin(mixn(h, hook[i + 1], t), q * mixn(.50, -.50, t), mixn(.007, .0125, Math.sin(t * Math.PI)))) }), .0021 * k, lace, 6) } });
  /* the dial on the outside of the ankle, and the pull loop at the heel */
  for (const q of [-1, 1]) { const p = skin(.112, q * 1.05, -.002), o = skin(.112, q * 1.05, .013); b.tube([at(p), at(o), at(skin(.112, q * 1.05, .0135))], t => (t > .9 ? .011 : .0165) * k, q > 0 ? M.dial : M.rubber, 18) }
  b.grid(Array.from({length: 17}, (_, i) => { const a = i / 16 * Math.PI, h = .240 + .050 * Math.sin(a), o = -HEEL(.262) + .004 - .016 * Math.sin(a); return [-1, 1].map(q => at([o - .010 * Math.cos(a) * 0 + q * .001, h + q * .002, -Math.cos(a) * .026])).concat([at([o - .004, h + .004 * Math.sin(a), -Math.cos(a) * (.026 + .012)])]) }), M.loop);
  /* sole and mounting plate */
  const foot = a => skin(.022, a, .004), plate = a => { const c = Math.cos(a), sn = Math.sin(a), U = (c > 0 ? .186 : .140) * Math.sign(c) * Math.pow(Math.abs(c), .86), g = .052 + (wide ? .060 * Math.exp(-Math.pow((U - .005) / .062, 2)) : .010); return [U, 0, Math.sign(sn) * Math.pow(Math.abs(sn), .62) * g] };
  b.grid([[0, 0], [0, .007], [.10, .011], [.45, .015], [.85, .019], [1, .030]].map(([t, h]) => ring(a => { const p = lerp3(plate(a), foot(a), t); p[1] = h; return at(p) })), M.sole);
  if (wide) for (const q of [-1, 1]) for (const d of [-.020, .030]) { const p = at([d, .0125, q * .094]); bolt(b, ...p) }
}
const RIGS = {
  surf() { const b = Builder(), w = t => .262 * Math.pow(clamp(t / .035), .40) * mixn(.66, 1, sm(t * 2.3)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - .48) / .52), 3.0)), .60); plank(b, 1.47, w, t => .015 + .16 * Math.pow(clamp((t - .55) / .45), 2.2) + .02 * (1 - t) ** 3, .040, 3, (t, e) => .010 * Math.cos(e * Math.PI) * sm(t * 4) * (1 - sm((t - .5) / .4)));
    b.box([-.688, .072, 0], [.016, .020, .135], .013, M.rubber); for (const z of [-.13, .13]) blade(b, -.50, z, .115, .115, .06, M.chrome, z * .14); blade(b, -.63, 0, .10, .10, .06, M.chrome); return b.done() },
  foil() { const b = Builder(); plank(b, 1.24, t => .250 * Math.pow(clamp(t / .03), .40) * mixn(.80, 1, sm(t * 2.8)) * Math.pow(Math.max(0, 1 - Math.pow(clamp((t - .50) / .50), 2.5)), .60), t => .07 * Math.pow(clamp((t - .66) / .34), 2), .072, 9);
    b.grid(Array.from({length: 25}, (_, i) => { const t = i / 24, y = .02 - t * .77; return Array.from({length: 25}, (_, j) => { const a = j / 24 * 2 * Math.PI, u = Math.cos(a); return [-.14 + u * .062, y, Math.sin(a) * .0085 * (1 - .35 * u)] }) }), M.alu); b.box([-.14, .004, 0], [.105, .008, .055], .006, M.alu); for (const x of [-.07, .07]) for (const z of [-.036, .036]) bolt(b, -.14 + x, -.008, z);
    b.tube(curve([[.17, -.752, 0], [.08, -.752, 0], [-.14, -.750, 0], [-.45, -.744, 0], [-.62, -.742, 0]], 5), t => .024 * Math.pow(Math.min(1, t * 9 + .02), .5) * (1 - .45 * t), M.deck, 20); wing(b, .09, -.758, .50, .205, .11, .055, M.deck); wing(b, -.58, -.735, .21, .080, .03, -.02, M.deck); return b.done() },
  wakeboard() { const b = Builder(), end = t => Math.abs(t * 2 - 1); plank(b, 1.40, twin(.215), t => .066 * Math.pow(end(t), 2.5), .021, 4, (t, e) => { const v = end(t), c = sm((v - .42) / .22); return .0065 * c * (Math.exp(-Math.pow((Math.abs(e) - .36) / .13, 2)) + .5 * Math.exp(-Math.pow(e / .10, 2))) }, 130, 44, (t, e) => .0042 * (1 - sm((Math.abs(e) - .62) / .14)) * (1 - sm((end(t) - .70) / .16)));
    for (const s of [-1, 1]) for (const z of [-.138, .138]) blade(b, s * .535, z, .165, .046, s * .02, M.black, 0, .040);
    boot(b, {x: .285, y: .0215, turn: Math.PI / 2 - .22}); boot(b, {x: -.285, y: .0215, turn: Math.PI / 2 + .16}); return b.done() },
  slalom() { const b = Builder(); plank(b, 1.70, slalom(.088), t => .12 * Math.pow(clamp((t - .60) / .40), 2.1) + .008 * (1 - t) ** 3, .021, 5, (t, e) => .010 * Math.max(0, 1 - e * e * 1.9) * sm(t * 5) * (1 - sm((t - .7) / .2))); blade(b, -.70, 0, .17, .066, .02, M.chrome); b.box([-.70, .004, 0], [.095, .006, .012], .004, M.chrome); boot(b, {x: .085, y: .020, k: .92, wide: 0}); boot(b, {x: -.225, y: .020, k: .88, wide: 0}); return b.done() },
  jumpski() { const b = Builder(); plank(b, 2.25, slim(.108, .06, .16), t => .17 * Math.pow(clamp((t - .74) / .26), 2), .026, 7, (t, e) => .008 * Math.max(0, 1 - e * e * 2.2) * sm(t * 5)); blade(b, -.98, 0, .13, .045, .02, M.chrome); boot(b, {x: -.10, y: .0245, wide: 0}); return b.done() },
  showski() { const b = Builder(); plank(b, 1.72, slim(.080, .03, .16), t => .16 * Math.pow(clamp((t - .72) / .28), 2), .020, 8, undefined, 70, 14); boot(b, {x: -.05, y: .019, k: .92, wide: 0}); return b.done() },
  /* a tournament jump: 6.4 m of ramp out of the water, 3.7 m wide. x = 0 is the lip */
  ramp() { const b = Builder(), L = 6.7, W = 1.85, H = 1.68, y = t => mixn(-.22, H, t); b.grid(Array.from({length: 13}, (_, i) => [-1, -.5, 0, .5, 1].map(s => [(i / 12 - 1) * L, y(i / 12), s * W])), M.ramp);
    for (const s of [-1, 1]) { b.grid(Array.from({length: 13}, (_, i) => [0, 1].map(t => [(i / 12 - 1) * L, mixn(y(i / 12), -.4, t), s * W])), M.bone); b.tube([[-L, y(0) + .01, s * W], [0, H + .01, s * W]], .035, M.black, 8) }
    b.grid([[0, H], [-.35, -.4]].map(p => [-1, 0, 1].map(s => [p[0], p[1], s * W])), M.deck); b.box([.02, H - .08, 0], [.03, .16, W], .02, M.bone); for (const z of [-1, 0, 1]) b.box([-.10, .55, z * (W - .06)], [.05, 1.05, .05], .03, M.bone); return b.done() },
  handle() { const b = Builder(); b.tube([[0, 0, -.165], [0, 0, .165]], .0145, M.rubber, 16); for (const s of [-1, 1]) { b.tube([[0, 0, s * .155], [0, 0, s * .185]], .021, M.black, 16); b.tube(curve([[0, 0, s * .175], [.10, 0, s * .125], [.30, 0, s * .02], [.42, 0, 0]], 6), .0062, M.buoy, 8) } b.box([.44, 0, 0], [.075, .024, .024], .022, M.black); return b.done() },
  buoy() { const b = Builder(); b.tube(Array.from({length: 13}, (_, i) => [0, .03 - .14 * Math.cos(i / 12 * Math.PI), 0]), t => Math.max(.001, .14 * Math.sin(Math.PI * t)), M.buoy, 24); return b.done() },
  gate() { const b = Builder(); b.tube(Array.from({length: 13}, (_, i) => [0, .03 - .11 * Math.cos(i / 12 * Math.PI), 0]), t => Math.max(.001, .11 * Math.sin(Math.PI * t)), M.buoy2, 24); return b.done() }
};
window.WAKE_KIT = {RIGS, mixn, clamp, sm};
})();

/* The gear on the Kite page, as data and small shape functions, in meters. Nothing here is a real product and nothing carries a brand.
   KITE_SHAPES: one piece of cloth, and the shape it takes in each discipline. canopy(p,s,v) turns a shape into a surface:
   s runs from tip (-1) to tip (1), v from the leading edge (0) to the trailing edge (1).
   Result is [across, away from the rider, toward the leading edge]. */
window.KITE_KIT = (() => {
'use strict';
/* A half length along the arc, arc how far it curls (radians, below zero the tips lift), C chord, tip chord at the tip, sq how square the outline is,
   sw/sp sweep of the leading edge, cam camber, r tube radius, a/b strut places, wa/wb/w0 strut thickness 0 to 1, sc hollow of the trailing edge,
   th thickness of a kite with two skins, boom handle bar of a hand wing */
const SHAPES = {
  open:     {A: 3.75, arc: 1.18, C: 1.72, tip: .24, sq: 2.1, sw: .88, sp: 2.0, cam: .125, r: .125, a: .33, b: .68, w0: 1, wa: 1, wb: 1, sc: .075, th: 0, boom: 0},
  freestyle:{A: 3.05, arc: 1.46, C: 1.80, tip: .60, sq: 4.0, sw: .34, sp: 2.4, cam: .115, r: .135, a: .36, b: .72, w0: 1, wa: 1, wb: 1, sc: .035, th: 0, boom: 0},
  bigair:   {A: 3.95, arc: 1.16, C: 1.60, tip: .20, sq: 2.0, sw: 1.02, sp: 1.9, cam: .120, r: .118, a: .33, b: .67, w0: 1, wa: 1, wb: 1, sc: .080, th: 0, boom: 0},
  waves:    {A: 2.75, arc: 1.22, C: 1.78, tip: .34, sq: 2.3, sw: .62, sp: 2.0, cam: .135, r: .120, a: .46, b: .86, w0: 1, wa: 1, wb: 0, sc: .070, th: 0, boom: 0},
  race:     {A: 5.10, arc: 1.05, C: 1.55, tip: .10, sq: 1.9, sw: .42, sp: 2.2, cam: .060, r: .004, a: .33, b: .67, w0: 0, wa: 0, wb: 0, sc: 0, th: .150, boom: 0},
  wing:     {A: 1.75, arc: -.34, C: 1.92, tip: .30, sq: 2.2, sw: .66, sp: 1.9, cam: .110, r: .120, a: .40, b: .75, w0: 1, wa: 0, wb: 0, sc: .0, th: 0, boom: 1}
};
SHAPES.fest = {...SHAPES.waves, A: 3.2, C: 1.72};
const KEYS = Object.keys(SHAPES.open), mix = (a, b, t) => a + (b - a) * t, blend = (a, b, t) => { const o = {}; for (const k of KEYS) o[k] = mix(a[k], b[k], t); return o };
const G = (x, w) => Math.exp(-(x / w) * (x / w)), CELLS = 42;
const pinch = (p, s) => (1 - p.w0 * G(s, .10)) * (1 - p.wa * G(Math.abs(s) - p.a, .10)) * (1 - p.wb * G(Math.abs(s) - p.b, .09)) * (1 - G(1 - Math.abs(s), .10));
const chord = (p, s) => p.C * (p.tip + (1 - p.tip) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), p.sq)), .62));
const nose = (p, s) => p.C * .5 - p.sw * Math.pow(Math.abs(s), p.sp);
const camber = v => { const m = .30; return v < m ? (2 * m * v - v * v) / (m * m) : (1 - 2 * m + 2 * m * v - v * v) / ((1 - m) * (1 - m)) };
const thick = v => 2.96 * Math.sqrt(v) - 1.26 * v - 3.516 * v * v + 2.843 * v * v * v - 1.027 * v * v * v * v;
/* skin 1 is the outside (upper) skin, 0 the inside skin of a two-skin kite, offset pushes along the normal */
function canopy(p, s, v, t, skin, off, o) {
  const th = s * p.arc, c = chord(p, s), pn = pinch(p, s); let X, Y;
  if (Math.abs(th) < 1e-3) { X = p.A * s; Y = -p.A * s * th * .5 } else { X = p.A * s * Math.sin(th) / th; Y = -p.A * s * (1 - Math.cos(th)) / th }
  const cell = Math.abs(Math.sin((s + 1) * .5 * CELLS * Math.PI)), two = Math.min(1, p.th * 12);
  let h = c * p.cam * camber(v) + c * .070 * pn * (1 - two) * Math.sin(Math.PI * Math.pow(v, .75));
  if (two > 0) { const T = thick(v) * c * p.th, puff = (Math.pow(cell, .55) - .6) * .052 * two * Math.sin(Math.PI * Math.pow(v, .45)); h += skin ? T * .62 + puff : -T * .38 - puff * .6 }
  h += c * v * v * v * (.010 * Math.sin(t * 9 + s * 21) + .007 * Math.sin(t * 14.3 - s * 37)) * (.35 + pn) + c * .012 * Math.sin(t * 1.7 + s * 3) * v;
  h += off; const sn = Math.sin(th), cs = Math.cos(th);
  o[0] = X + sn * h; o[1] = Y + cs * h; o[2] = nose(p, s) - v * c * (1 - p.sc * pn) - (1 - v) * 0; return o;
}
const tube = (p, s) => p.r * (1 - .62 * Math.pow(Math.abs(s), 1.7));

/* ---------- boards. A board is an outline, a rocker line and a thickness, from tail (0) to nose (1) ---------- */
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sup = (t, a, b, q) => { const u = t < a ? (a - t) / a : t > b ? (t - b) / (1 - b) : 0; return Math.pow(Math.max(0, 1 - Math.pow(u, q)), 1 / q) };
const BOARDS = {
  twin:  {id: 3, L: 1.38, W: .415, T: .016, half: t => sup(t, .30, .70, 3.1) * (1 - .10 * Math.pow(Math.abs(t * 2 - 1), 2)), rock: t => .050 * Math.pow(Math.abs(t * 2 - 1), 2.2), top: t => 1 - .35 * Math.pow(Math.abs(t * 2 - 1), 2), blunt: .55},
  surf:  {id: 4, L: 1.76, W: .480, T: .058, half: t => t < .42 ? .60 + .40 * Math.sin(Math.PI * .5 * cl(t / .42)) * 1 - .22 * Math.pow(1 - cl(t / .10), 3) : Math.pow(Math.max(0, 1 - Math.pow((t - .42) / .58, 2.25)), .74), rock: t => .110 * Math.pow(cl((t - .35) / .65), 2.4) + .035 * Math.pow(cl((.35 - t) / .35), 2), top: t => .35 + .65 * Math.pow(Math.sin(Math.PI * cl(t * .94 + .04)), .7), blunt: .30},
  race:  {id: 5, L: 1.34, W: .500, T: .085, half: t => t < .35 ? .82 + .18 * Math.sin(Math.PI * .5 * t / .35) : Math.pow(Math.max(0, 1 - Math.pow((t - .35) / .65, 2.9)), .60), rock: t => .070 * Math.pow(cl((t - .55) / .45), 2), top: t => .75 + .25 * Math.sin(Math.PI * t), blunt: .62},
  wingb: {id: 6, L: 1.50, W: .590, T: .115, half: t => t < .40 ? .80 + .20 * Math.sin(Math.PI * .5 * t / .40) : Math.pow(Math.max(0, 1 - Math.pow((t - .40) / .60, 2.5)), .60), rock: t => .085 * Math.pow(cl((t - .55) / .45), 2) + .02 * Math.pow(cl((.25 - t) / .25), 2), top: t => .80 + .20 * Math.sin(Math.PI * t), blunt: .60}
};
/* mesh helper: P positions, N normals, U s/v/kind/spare, I triangles */
const mesh = () => ({P: [], N: [], U: [], I: []});
function grid(m, nu, nv, f, id, flip) {
  const b = m.P.length / 3, q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = f(i / nu, j / nv); q.push(a); m.P.push(a[0], a[1], a[2]); m.U.push(a[3] ?? i / nu, a[4] ?? j / nv, id, a[5] ?? 0) }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const g = (x, y) => q[Math.max(0, Math.min(nv, y)) * (nu + 1) + Math.max(0, Math.min(nu, x))], a = g(i + 1, j), c = g(i - 1, j), d = g(i, j + 1), e = g(i, j - 1), u = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], w = [d[0] - e[0], d[1] - e[1], d[2] - e[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = (Math.hypot(...n) || 1) * (flip ? -1 : 1); m.N.push(n[0] / l, n[1] / l, n[2] / l) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; m.I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1) }
}
/* board space: x tail to nose, y up, z side to side */
function board(b) {
  const m = mesh(), {L, W, T} = b, sec = 28;
  /* one closed skin around the board: a runs all the way round, so the rail is smooth */
  grid(m, 72, sec, (u, a) => { const t = .5 - .5 * Math.cos(Math.PI * u), ang = a * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang), q = b.blunt, hw = Math.max(.0005, b.half(t) * W / 2), th = T * b.top(t) * Math.min(1, hw / (W * .12));
    const z = Math.sign(ca) * Math.pow(Math.abs(ca), q) * hw, y = Math.sign(sa) * Math.pow(Math.abs(sa), .9) * th / 2; return [(t - .5) * L, y + b.rock(t) + T / 2, z, t, z / (W / 2), sa > 0 ? 1 : 0] }, b.id);
  return m;
}
const tubeAlong = (m, pts, r, id, n = 10, su = 0) => grid(m, pts.length - 1, n, (u, a) => { const i = Math.round(u * (pts.length - 1)), p = pts[i], A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)]; let t = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...t) || 1; t = t.map(v => v / l); const h = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let x = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]]; l = Math.hypot(...x); x = x.map(v => v / l); const y = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]], R = typeof r === 'function' ? r(u) : r, g = a * Math.PI * 2; return [0, 1, 2].map(k => p[k] + R * (x[k] * Math.cos(g) + y[k] * Math.sin(g))).concat([u, su]) }, id, true);
/* a flat wing with a rounded front, used for fins, masts and foils: f(u) gives {c center [x,y,z] of the leading edge, l chord} */
function blade(m, n, f, up, thick, id) { grid(m, n, 20, (u, a) => { const q = f(u), g = a * Math.PI * 2, x = .5 + .5 * Math.cos(g), th = thick * q.l * 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x * x * x - .1036 * x * x * x * x) * Math.sign(Math.sin(g) || 1); const e = q.up || up; return [q.c[0] - x * q.l, q.c[1] + e[1] * th, q.c[2] + e[2] * th, u, x] }, id) }
function foil(m, mast, half, chordM, area) { /* mast, body, front wing, tail wing. Front of everything faces +x */
  blade(m, 8, u => ({c: [.02 + .07, .02 - u * mast, 0], l: .135 - .02 * u}), [0, 0, 1], .13, 8);
  tubeAlong(m, [...Array(14)].map((_, i) => [.26 - i * .055, -mast, 0]), u => .021 * Math.pow(Math.sin(Math.PI * cl(u * .92 + .06)), .45), 8);
  blade(m, 44, u => { const s = u * 2 - 1, a = Math.abs(s); return {c: [.26 - .15 * a * a, -mast - .010 - half * .16 * a * a, s * half], l: Math.max(.004, chordM * Math.pow(Math.max(0, 1 - Math.pow(a, 2.3)), .5))} }, [0, 1, 0], area, 7);
  blade(m, 24, u => { const s = u * 2 - 1, a = Math.abs(s); return {c: [-.38 - .05 * a * a, -mast + .012 + .03 * a * a, s * half * .42], l: Math.max(.003, chordM * .5 * Math.pow(Math.max(0, 1 - Math.pow(a, 2.3)), .5))} }, [0, 1, 0], .10, 7);
}
const strap = (m, x, W, h, y, tilt) => { const w = .036; grid(m, 18, 3, (u, a) => { const g = Math.PI * u; return [x + (a - .5) * 2 * w + Math.cos(g) * tilt, y + Math.sin(g) * h, Math.cos(g) * W, u, a] }, 9); grid(m, 18, 3, (u, a) => { const g = Math.PI * u; return [x + (a - .5) * 2 * w + Math.cos(g) * tilt, y + Math.sin(g) * (h - .014), Math.cos(g) * (W - .008), u, a] }, 9, true) };
const G_ = {};
{ const b = board(BOARDS.twin); G_.twin = b; for (const s of [-1, 1]) { /* molded pads, straps and fins of a current twin tip */
    grid(b, 14, 18, (u, a) => { const g = a * Math.PI * 2, r = Math.min(1, u * 1.25), k = u > .8 ? 1 - (u - .8) * 5 : 1; return [s * .255 + r * .070 * Math.sign(Math.cos(g)) * Math.pow(Math.abs(Math.cos(g)), .45), .016 + .030 * k + .006 * (r < .7 ? -.6 : 1) * k, r * .135 * Math.sign(Math.sin(g)) * Math.pow(Math.abs(Math.sin(g)), .45), u, a] }, 9, true);
    strap(b, s * .255, .118, .098, .040, s * .012); for (const z of [-1, 1]) blade(b, 8, u => ({c: [s * .60 + (s > 0 ? .0 : .085) - (u * u) * .03 * s + .02, .040 - u * .048, z * .135], l: .095 * Math.sqrt(1 - u * u * .92)}), [0, 0, 1], .07, 8) }
  tubeAlong(b, [[-.055, .018, 0], [-.045, .052, 0], [-.02, .060, 0], [.02, .060, 0], [.045, .052, 0], [.055, .018, 0]], .011, 9);
  const u = board(BOARDS.surf); G_.surf = u; for (const [x, z, h, c] of [[-.60, .155, .112, .115], [-.60, -.155, .112, .115], [-.76, 0, .108, .108]]) blade(u, 10, q => ({c: [x + .06 - q * q * .075, .02 - q * h, z * (1 + q * .10)], l: c * Math.sqrt(Math.max(.01, 1 - q * q * .95))}), [0, 0, 1], .06, 8);
  const r = board(BOARDS.race); G_.race = r; foil(r, 1.00, .46, .105, .10); for (const [x, z, t] of [[.18, .09, .02], [-.10, .12, 0], [-.10, -.12, 0]]) { const q = mesh(); strap(q, 0, .075, .070, .082, t); add(r, q, x, 0, z) }
  const w = board(BOARDS.wingb); G_.wingb = w; foil(w, .82, .50, .150, .115); }
function add(m, q, x, y, z) { const b = m.P.length / 3; for (let i = 0; i < q.P.length; i += 3) m.P.push(q.P[i] + x, q.P[i + 1] + y, q.P[i + 2] + z); m.N.push(...q.N); m.U.push(...q.U); for (const i of q.I) m.I.push(i + b) }
/* the control bar: grip, floats at both ends, the center post the front lines run through. x is along the bar, z toward the kite */
{ const m = mesh(); const H = .255; G_.bar = m;
  tubeAlong(m, [...Array(25)].map((_, i) => [(i / 12 - 1) * H, -.012 * Math.pow(i / 12 - 1, 2), 0]), u => .0155 + .0016 * Math.cos(u * 60), 10, 14);
  for (const s of [-1, 1]) tubeAlong(m, [...Array(12)].map((_, i) => [s * (H + .004 + i * .0088), -.012 + i * .0016, i * i * .0009]), u => .0235 * Math.pow(Math.sin(Math.PI * cl(.12 + u * .80)), .5), 11, 14);
  tubeAlong(m, [[0, 0, -.10], [0, 0, -.05], [0, 0, 0], [0, 0, .05], [0, 0, .075]], u => .0125 + .004 * Math.sin(u * Math.PI), 9, 12); tubeAlong(m, [...Array(8)].map((_, i) => [0, 0, -.10 - i * .011]), u => .021 * Math.pow(Math.sin(Math.PI * cl(.1 + u * .85)), .4), 12, 14);
  tubeAlong(m, [...Array(19)].map((_, i) => { const g = i / 18 * Math.PI * 2; return [Math.sin(g) * .036, 0, -.225 - Math.cos(g) * .048] }), .0085, 9, 10); }
return {SHAPES, blend, canopy, tube, nose, chord, GEAR: G_, mesh, grid};
})();

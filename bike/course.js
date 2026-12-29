/* The course: one continuous line through street, park, vert, slopestyle, mountain and downhill,
   and the bike that rides it. All sizes are real, in meters.
   GROUND is what is built. PATH is where the wheels go, including the airs. */
(() => {
const rad = d => d * Math.PI / 180;

/* ---------- how each bike is built ---------- */
/* R wheel radius, cs chainstay, bb bottom bracket height, wb wheelbase, ha head angle, ac fork length, off fork offset,
   ht head tube, st seat tube, post seat post, rise and back handlebar shape, bw half bar width, stem, tr tire radius,
   tube frame tube size, sus fork suspension, shock rear suspension, disc brakes, pegs, dual crown, knob tire tread */
const BIKES = {
  street:     {R:.254,cs:.330,bb:.295,wb:.945,ha:75.5,ac:.312,off:.024,ht:.115,st:.205,sa:71,post:.045,rise:.235,back:.045,bw:.365,stem:.050,tr:.030,tube:.0175,sus:0,shock:0,disc:0,pegs:1,dual:0,knob:.15,coil:0},
  park:       {R:.254,cs:.338,bb:.298,wb:.950,ha:75,  ac:.312,off:.026,ht:.112,st:.200,sa:71,post:.045,rise:.225,back:.045,bw:.360,stem:.048,tr:.030,tube:.0170,sus:0,shock:0,disc:0,pegs:0,dual:0,knob:.1,coil:0},
  vert:       {R:.256,cs:.352,bb:.292,wb:.970,ha:74.5,ac:.314,off:.030,ht:.115,st:.225,sa:71,post:.060,rise:.215,back:.045,bw:.355,stem:.052,tr:.029,tube:.0175,sus:0,shock:0,disc:0,pegs:1,dual:0,knob:.1,coil:0},
  slopestyle: {R:.334,cs:.388,bb:.325,wb:1.065,ha:69,ac:.475,off:.042,ht:.110,st:.330,sa:72,post:.050,rise:.060,back:.030,bw:.375,stem:.040,tr:.029,tube:.0200,sus:1,shock:0,disc:1,pegs:0,dual:0,knob:.45,coil:0},
  mountain:   {R:.370,cs:.437,bb:.342,wb:1.225,ha:65.5,ac:.555,off:.044,ht:.110,st:.420,sa:75,post:.170,rise:.035,back:.030,bw:.390,stem:.040,tr:.031,tube:.0240,sus:1,shock:1,disc:1,pegs:0,dual:0,knob:1,coil:0},
  downhill:   {R:.370,cs:.445,bb:.348,wb:1.300,ha:62.5,ac:.590,off:.050,ht:.115,st:.400,sa:75,post:.070,rise:.035,back:.030,bw:.400,stem:.045,tr:.032,tube:.0255,sus:1,shock:1,disc:1,pegs:0,dual:1,knob:1,coil:1}
};

/* ---------- build the line ---------- */
const G = [], P = [], coping = [], rails = [], airs = [], marks = [];
let x = 0, y = 0, a = 0, flying = false;
const STEP = .12;
const pg = () => { const q = G[G.length - 1]; if (!q || Math.hypot(q.x - x, q.y - y) > 1e-5) G.push({x, y}) };
const pp = (px, py) => { const q = P[P.length - 1]; if (!q || Math.hypot(q.x - px, q.y - py) > 1e-4) P.push({x: px, y: py}) };
const put = () => { pg(); if (!flying) pp(x, y) };
const L = d => { const n = Math.max(1, Math.ceil(d / STEP)); for (let i = 0; i < n; i++) { x += Math.cos(a) * d / n; y += Math.sin(a) * d / n; put() } };
const A = (r, deg) => { const t = rad(deg), n = Math.max(3, Math.ceil(Math.abs(t) * r / STEP), Math.ceil(Math.abs(deg) / 4)); const s = Math.sign(t);
  for (let i = 0; i < n; i++) { const da = t / n, c = 2 * r * Math.sin(Math.abs(da) / 2); a += da / 2; x += Math.cos(a) * c; y += Math.sin(a) * c; a += da / 2; put() } void s };
const to = deg => { a = rad(deg) };
const cop = () => coping.push({x, y});
const plen = () => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); return s };
/* an air: the ground goes one way, the wheels follow a parabola */
function air(trick, up, down, ground, turn = {}) {
  const x0 = x, y0 = y, a0 = up == null ? a : rad(up), s0 = plen(); flying = true; ground(); flying = false;
  const a1 = down == null ? a : rad(down), x1 = x, y1 = y;
  const d0 = [Math.cos(a0), Math.sin(a0)], d1 = [Math.cos(a1), Math.sin(a1)];
  const den = d0[0] * d1[1] - d0[1] * d1[0], k = ((x1 - x0) * d1[1] - (y1 - y0) * d1[0]) / den;
  const cx = x0 + d0[0] * k, cy = y0 + d0[1] * k, n = 48;
  for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; pp(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1) }
  airs.push({trick, s0, s1: plen(), ...turn});
}
const mark = key => marks.push({key, s: plen(), x});

put(); L(9);
/* STREET: a set of seven stairs with a rail, then a manual pad */
mark('street'); L(5);
{ const rx = x + .2, ry = y;
  air('Barspin', 24, -34, () => { L(.9); for (let i = 0; i < 7; i++) { to(-90); L(.17); to(0); L(.36) } L(1.5) }, {bar: 1});
  rails.push([rx, ry + .72, rx + 3.5, ry + .72 - 1.19]) }
to(0); L(4.2);
air('', 20, -12, () => { L(.7); to(90); L(.38); to(0); cop(); L(.75) });
{ const s0 = plen(); L(3.6); airs.push({trick: 'Manual', s0, s1: plen(), manual: 1}) }
air('', 6, -26, () => { cop(); to(-90); L(.38); to(0); L(1.3) });
L(3.5);
/* PARK: a box jump, then a spine */
mark('park'); L(3); A(2.9, 42); L(.5); cop();
air('Tailwhip', null, -42, () => { to(0); L(2.6); cop(); to(-42); L(.75) }, {whip: 1});
L(.35); A(2.9, 42); to(0); L(3.6);
A(2.3, 64); cop();
air('Spine transfer', null, null, () => { to(0); L(.22); cop(); to(-64); A(2.3, 20) });
A(2.3, 44); to(0); L(3.5);
/* VERT: a 13 ft halfpipe with 18 in of vertical */
mark('vert'); L(3.4);
air('Drop in', 34, -90, () => { L(.55); cop(); to(-90); L(1.1) });
A(3.0, 90); to(0); L(4.4); A(3.0, 90); L(.9); cop();
air('360', 90, -61, () => { to(0); L(1.7); cop(); to(-61); L(1.5) }, {spin: 1});
L(.4); A(3.4, 61); to(0); L(4);
/* SLOPESTYLE: a kicker, a gap and a landing */
mark('slopestyle'); L(5); A(4.4, 49); L(.5);
air('Backflip', null, -36, () => { to(-90); L(1.75); to(0); L(4.4); to(72); L(1.45); to(0); L(1.1); to(-36); L(1.1) }, {flip: 1});
L(1.3); A(5, 36); to(0); L(5);
/* MOUNTAIN: a climb over roots and rock, then rollers */
mark('mountain');
{ const len = 27, n = 270, bx = x, by = y, h = [], g = t => { const e = Math.min(1, t * 9, (1 - t) * 9), q = e * e * (3 - 2 * e); return q };
  const base = t => 2.1 * (t < .5 ? (1 - Math.cos(t * 2 * Math.PI)) / 2 : 1 - .75 * (1 - Math.cos((t - .5) * 2 * Math.PI)) / 2) + g(t) * .34 * Math.sin(t * len * 2 * Math.PI / 5.2) * (t > .45 ? 1 : .25);
  const seed = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) };
  const rock = t => { const u = t * len / .42, i = Math.floor(u), f = u - i; const q = f < .35 ? f / .35 : f > .72 ? (1 - f) / .28 : 1; return g(t) * (t < .42 ? .13 : .035) * seed(i) * q };
  for (let i = 1; i <= n; i++) { const t = i / n; x = bx + t * len; y = by + base(t) + rock(t); pg(); h.push([x, by + base(t) + rock(t)]) }
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -4; j <= 4; j++) { const q = h[Math.min(n - 1, Math.max(0, i + j))]; const k = 5 - Math.abs(j); s += q[1] * k; w += k } pp(h[i][0], s / w + .012) } }
to(0); L(4);
/* DOWNHILL: a steep chute, rock drops, and one long gap */
mark('downhill'); L(3.4); A(6, -31); L(3.2);
air('', -14, -40, () => { L(.2); to(-88); L(.55); to(-31); L(2.6) }); to(-31); L(1.6);
A(7, 27); L(.8); cop();
air('Whip', 4, -37, () => { to(-84); L(1.3); to(-24); L(5.2); to(12); L(1.2); to(-37); L(2.4) }, {table: 1});
L(3.4); A(9, 37); to(0); L(24);

/* ---------- lookups ---------- */
{ let s = 0; P[0].s = 0; for (let i = 1; i < P.length; i++) { s += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); P[i].s = s } }
const LEN = P[P.length - 1].s;
function at(s) { s = Math.max(0, Math.min(LEN - 1e-4, s)); let lo = 0, hi = P.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; P[m].s <= s ? lo = m : hi = m }
  const A = P[lo], B = P[hi], f = (s - A.s) / (B.s - A.s || 1); return {x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f} }
/* wheel center: the path pushed out by the wheel radius, with the normal smoothed over a short length */
function center(s, R) { const h = .17, p = at(s - h), q = at(s + h), c = at(s); const l = Math.hypot(q.x - p.x, q.y - p.y) || 1; return {x: c.x - (q.y - p.y) / l * R, y: c.y + (q.x - p.x) / l * R} }
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) };
/* the bike changes shape over the flat ground before each section */
function build(s) { let A = BIKES.street, B = A, f = 0, key = marks[0].key;
  for (let i = 0; i < marks.length; i++) { if (s >= marks[i].s - 1) key = marks[i].key; if (i) { const t = (s - (marks[i].s - 2.2)) / 4.4; if (t > 0) { A = BIKES[marks[i - 1].key]; B = BIKES[marks[i].key]; f = smooth(t) } } }
  const o = {}; for (const k in A) o[k] = A[k] + (B[k] - A[k]) * f; return {spec: o, key, morph: f * (1 - f) * 4} }
function pose(s) {
  const {spec, key, morph} = build(s), r = center(s, spec.R); let lo = s + spec.wb * .55, hi = s + spec.wb * 2.4;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, c = center(m, spec.R); Math.hypot(c.x - r.x, c.y - r.y) < spec.wb ? lo = m : hi = m }
  const f = center(lo, spec.R); let ang = Math.atan2(f.y - r.y, f.x - r.x), trick = '', t = {bar: 0, whip: 0, spin: 0, flip: 0, table: 0, manual: 0}, inAir = 0;
  const mid = s + spec.wb * .5;
  for (const q of airs) { const u = (mid - q.s0) / (q.s1 - q.s0); if (u <= 0 || u >= 1) continue; if (q.trick) trick = q.trick; if (!q.manual) inAir = Math.sin(u * Math.PI);
    const e = smooth((u - .1) / .8); for (const k of ['bar', 'whip', 'spin', 'flip']) if (q[k]) t[k] = e * 2 * Math.PI; if (q.table) t.table = Math.sin(smooth(u) * Math.PI); if (q.manual) t.manual = smooth(Math.min(u, 1 - u) * 5) }
  return {x: r.x, y: r.y, ang, spec, key, trick, t, inAir, morph, roll: s / spec.R, s};
}
window.BIKE_COURSE = {G, P, LEN, coping, rails, airs, marks, BIKES, at, pose, smooth};
})();

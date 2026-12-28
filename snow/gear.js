/* The board, the skis and their bindings, modeled from current gear. No brand's product and no logos.
   Everything is a list of triangles: position, normal, uv, material. The board is two halves that can part and become a pair of skis.
   Local axes: x forward along the board, y up, z to the right. Meters. */
window.SNOW_GEAR = (() => {
const {sin, cos, abs, min, max, PI, pow, sqrt, sign} = Math, mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => max(a, min(b, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v) };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] };
/* materials: 0 top sheet, 1 base, 2 side wall, 3 black nylon, 4 steel, 5 colored nylon, 6 rubber */
class Mesh { constructor() { this.v = []; }
  tri(a, b, c, m, ua, ub, uc, na, nb, nc) { const n = na || nrm(crs(sub(b, a), sub(c, a))); for (const [p, q, u] of [[a, na || n, ua], [b, nb || n, ub], [c, nc || n, uc]]) this.v.push(p[0], p[1], p[2], q[0], q[1], q[2], u ? u[0] : 0, u ? u[1] : 0, m) }
  quad(a, b, c, d, m, u) { this.tri(a, b, c, m, u?.[0], u?.[1], u?.[2]); this.tri(a, c, d, m, u?.[0], u?.[2], u?.[3]) }
  /* a smooth surface from a function of u and v (both 0 to 1), with thickness */
  sheet(f, nu, nv, th, m, back = m) { const P = [], N = []; const e = 1e-3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, u0 = max(0, u - e), u1 = min(1, u + e), v0 = max(0, v - e), v1 = min(1, v + e); P.push(f(u, v)); N.push(nrm(crs(sub(f(u1, v), f(u0, v)), sub(f(u, v1), f(u, v0))))) }
    const id = (i, j) => i * (nv + 1) + j, O = P.map((p, i) => [p[0] - N[i][0] * th, p[1] - N[i][1] * th, p[2] - N[i][2] * th]), neg = n => [-n[0], -n[1], -n[2]];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1), U = k => [Math.floor(k / (nv + 1)) / nu, k % (nv + 1) / nv];
      this.tri(P[a], P[b], P[c], m, U(a), U(b), U(c), N[a], N[b], N[c]); this.tri(P[a], P[c], P[d], m, U(a), U(c), U(d), N[a], N[c], N[d]); this.tri(O[a], O[c], O[b], back, U(a), U(c), U(b), neg(N[a]), neg(N[c]), neg(N[b])); this.tri(O[a], O[d], O[c], back, U(a), U(d), U(c), neg(N[a]), neg(N[d]), neg(N[c])) }
    const rim = (a, b) => this.quad(P[a], P[b], O[b], O[a], back === 6 ? m : back); for (let i = 0; i < nu; i++) { rim(id(i + 1, 0), id(i, 0)); rim(id(i, nv), id(i + 1, nv)) } for (let j = 0; j < nv; j++) { rim(id(0, j), id(0, j + 1)); rim(id(nu, j + 1), id(nu, j)) } }
  /* a molded part: rounded rectangles strung along a line. s = [x, y, half height, half width, corner, tilt] */
  loft(S, m, n = 20, caps = true, z0 = 0) { const R = S.map(([x, y, h, w, r, t = 0, z = 0]) => { const o = []; for (let k = 0; k < n; k++) { const a = (k + .5) / n * PI * 2, c = cos(a), s = sin(a), p = 2 / mix(1, 5, 1 - cl(r)), dz = w * sign(c) * pow(abs(c), 2 / (2 + (1 - cl(r)) * 7)), dy = h * sign(s) * pow(abs(s), 2 / (2 + (1 - cl(r)) * 7)); void p; o.push([x - dy * sin(t), y + dy * cos(t), z0 + z + dz]) } return o });
    const N = R.map((r, i) => r.map((p, k) => { const a = R[max(0, i - 1)][k], b = R[min(R.length - 1, i + 1)][k], c = r[(k + n - 1) % n], d = r[(k + 1) % n]; return nrm(crs(sub(d, c), sub(b, a))) }));
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n; this.tri(R[i][k], R[i][q], R[i + 1][q], m, 0, 0, 0, N[i][k], N[i][q], N[i + 1][q]); this.tri(R[i][k], R[i + 1][q], R[i + 1][k], m, 0, 0, 0, N[i][k], N[i + 1][q], N[i + 1][k]) }
    if (caps) for (const [r, f] of [[R[0], 1], [R[R.length - 1], 0]]) { const c = r.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]); for (let k = 0; k < n; k++) { const q = (k + 1) % n; f ? this.tri(c, r[q], r[k], m) : this.tri(c, r[k], r[q], m) } } }
  rod(pts, r, m, n = 8) { const R = pts.map((p, i) => { const t = nrm(sub(pts[min(pts.length - 1, i + 1)], pts[max(0, i - 1)])), a = nrm(crs(t, abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), b = crs(a, t), o = []; for (let k = 0; k < n; k++) { const q = k / n * PI * 2, c = cos(q), s = sin(q), d = [a[0] * c + b[0] * s, a[1] * c + b[1] * s, a[2] * c + b[2] * s]; o.push([[p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r], d]) } return o });
    for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, [A, B, C, D] = [R[i][k], R[i][q], R[i + 1][q], R[i + 1][k]]; this.tri(A[0], C[0], B[0], m, 0, 0, 0, A[1], C[1], B[1]); this.tri(A[0], D[0], C[0], m, 0, 0, 0, A[1], D[1], C[1]) }
    for (const [r, p] of [[R[0], pts[0]], [R[R.length - 1], pts[pts.length - 1]]]) for (let k = 0; k < n; k++) { const q = (k + 1) % n; this.tri(p, r[k][0], r[q][0], m) } }
  box(x, y, z, a, b, c, m, r = .25) { this.loft([[x - a, y, b * .86, c * .9, r], [x - a * .9, y, b, c, r], [x + a * .9, y, b, c, r], [x + a, y, b * .86, c * .9, r]], m, 16) }
  put(o, f) { for (let i = 0; i < o.v.length; i += 9) { const p = f([o.v[i], o.v[i + 1], o.v[i + 2]], 1), n = f([o.v[i + 3], o.v[i + 4], o.v[i + 5]], 0); this.v.push(...p, ...n, o.v[i + 6], o.v[i + 7], o.v[i + 8]) } return this }
  data() { return new Float32Array(this.v) } }

/* ---------- snowboard binding. x points at the toes ---------- */
function boardBinding() {
  const g = new Mesh();
  /* base plate and foot bed */
  const half = x => .047 + .010 * sm(-.09, .10, x) - .006 * sm(.09, .135, x), rnd = x => sqrt(cl(1 - pow(max(0, (abs(x + .0) - .085) / .062), 2.2)));
  const slab = (a, b, y, h, g0, m) => { const S = []; for (let i = 0; i <= 18; i++) { const x = mix(a, b, i / 18); S.push([x, y, h, max(.004, (half(x) + g0) * rnd(x)), .18]) } g.loft(S, m, 20) };
  slab(-.142, .142, .008, .008, .006, 5); slab(-.128, .138, .021, .006, 0, 6);
  for (let i = 0; i < 9; i++) { const x = -.10 + i * .026; g.loft([[x - .004, .0275, .0018, half(x) * .8, .3], [x + .004, .0275, .0018, half(x) * .8, .3]], 3, 10) }
  g.loft([[.075, .030, .003, .044, .3, .1], [.100, .034, .006, .047, .4, .12], [.130, .036, .005, .038, .5, .12], [.140, .030, .002, .028, .6, .1]], 3, 18);
  /* side walls running back and up into the heel loop */
  for (const s of [-1, 1]) g.sheet((u, v) => { const x = mix(.105, -.085, u), top = mix(.030, .098, sm(.12, .95, u)), lo = mix(.006, .012 + .046 * sm(.45, .85, u) , 1), z = s * (half(x) + .012 + .003 * v); return s > 0 ? [x, mix(lo, top, v), z] : [x, mix(top, lo, v), z] }, 22, 5, .007, 5);
  g.sheet((u, v) => { const a = mix(-PI / 2, PI / 2, u), R = half(-.085) + .012; return [-.085 - cos(a) * .062, mix(.066, .100, v) + .014 * cos(a), sin(a) * (R + .003 * v)] }, 26, 4, .008, 5);
  /* high back: a curved shell, taller in the middle, leaning toward the toes */
  const hb = (u, v, d = 0) => { const a = (u - .5) * 2, t = 1 - .16 * pow(abs(a), 3.2), y = .052 + v * .218 * t, w = mix(.050, .057, sm(0, .9, v)) * mix(1, .93, sm(.86, 1, v)), th = a * mix(1.22, 1.06, v); return [-.093 - cos(th) * (.044 - d) + .034 * v * v + .006 * v, y, sin(th) * (w - d) * 1.12] };
  g.sheet((u, v) => hb(u, v), 26, 20, -.006, 5, 5);
  g.sheet((u, v) => hb(mix(.12, .88, u), mix(.34, .955, v), .007), 20, 12, -.004, 6, 6);
  g.loft([[-.150, .118, .030, .011, .4, -.06], [-.158, .122, .030, .010, .4, -.06]], 3, 14); g.loft([[-.158, .128, .015, .006, .5, -.06], [-.165, .128, .012, .005, .5, -.06]], 4, 10);
  for (const s of [-1, 1]) { const b = (x, y, r, m) => { const z = s * (half(x) + .015); g.rod([[x, y, z], [x, y, z + s * .007]], r, m, 14) }; b(-.070, .050, .0125, 3); b(-.070, .050, .006, 4); b(.020, .026, .0085, 3); b(.020, .026, .004, 4) }
  /* straps. The path goes from one side, over the boot, to the other */
  const strap = (x0, y0, xt, yt, w, hw, m, pad) => { const at = u => { const a = PI * u; return [mix(x0, xt, pow(sin(a), .8)), y0 + (yt - y0) * pow(sin(a), .72), -cos(a) * (hw + .013 * sin(a))] }, lean = .62;
    const f = (k, d, a, b) => (u, v) => { const t = mix(a, b, u), p = at(t), q = (v - .5) * w * k, o = [-.45 * sin(PI * t), 1 * sin(PI * t), -cos(PI * t)]; return [p[0] + q * lean + o[0] * d, p[1] + q * (1 - lean * .55) + o[1] * d, p[2] + o[2] * d] };
    g.sheet(f(.40, 0, .0, 1), 34, 3, .004, 3); g.sheet(f(1, .004, .20, .74), 26, 6, .008, m, 6); g.sheet(f(.62, .0085, .26, .68), 22, 4, .005, pad, 3);
    /* ladder teeth and the ratchet */
    for (let i = 0; i < 13; i++) { const t = .60 + i * .022; g.sheet(f(.27, .0125, t, t + .009), 2, 2, .005, 3) }
    { const c = f(.5, .012, .755, .755)(0, .5), n = [0, sin(PI * .755), -cos(PI * .755)], R = new Mesh(); R.loft([[-.020, 0, .0065, .012, .35], [-.008, .003, .0095, .0145, .35], [.014, .004, .008, .0135, .4], [.030, .012, .003, .010, .5]], 3, 14); R.loft([[-.012, .0125, .002, .0085, .5], [.016, .0135, .002, .0085, .5], [.034, .0185, .002, .007, .5]], 4, 10); R.rod([[-.004, .002, -.017], [-.004, .002, .017]], .003, 4);
      const up = nrm(n), al = nrm([0, -up[2], up[1]]); g.put(R, (p, w) => { const x = -p[2], y = p[1], z = p[0]; return [x + (w ? c[0] : 0), up[1] * y + al[1] * z + (w ? c[1] : 0), up[2] * y + al[2] * z + (w ? c[2] : 0)] }) } };
  strap(-.066, .052, .012, .148, .050, .060, 5, 3); strap(.070, .024, .112, .092, .034, .056, 5, 3);
  /* mounting disc screws under the open foot bed */
  return g }

/* ---------- ski binding. x points at the ski tip, boot sole sits from -.155 to .155 ---------- */
function skiBinding() {
  const g = new Mesh();
  g.loft([[-.27, .004, .004, .030, .3], [-.25, .007, .007, .036, .3], [.23, .007, .007, .036, .3], [.26, .004, .004, .028, .3]], 3, 16); // riser plate
  /* toe: base, wide housing, two wings that hold the boot, slider */
  g.loft([[.085, .019, .006, .034, .3], [.10, .021, .008, .040, .3], [.16, .021, .008, .040, .3], [.215, .017, .005, .030, .4], [.235, .012, .002, .020, .5]], 3, 18);
  g.loft([[.100, .031, .002, .032, .3], [.106, .033, .003, .034, .3], [.142, .033, .003, .034, .3]], 4, 14);
  g.loft([[.156, .046, .010, .032, .45], [.166, .050, .017, .035, .4], [.186, .051, .020, .033, .42], [.206, .046, .017, .026, .5], [.224, .038, .011, .017, .6], [.236, .032, .005, .010, .8]], 5, 22);
  g.loft([[.170, .0705, .003, .020, .5], [.190, .0715, .004, .021, .5], [.208, .064, .003, .014, .6]], 3, 16);
  g.rod([[.214, .044, 0], [.246, .035, 0]], .0085, 3, 14); g.rod([[.244, .0355, 0], [.249, .034, 0]], .0052, 4, 12);
  for (const s of [-1, 1]) { g.loft([[.128, .044, .008, .006, .4, 0, s * .040], [.146, .046, .012, .009, .4, 0, s * .037], [.166, .047, .013, .010, .5, 0, s * .030], [.182, .047, .010, .006, .6, 0, s * .022]], 5, 14); g.rod([[.134, .044, s * .0335], [.134, .056, s * .0335]], .0045, 3) }
  /* heel: track, housing, cup, long lever */
  g.loft([[-.285, .013, .004, .024, .3], [-.27, .018, .008, .030, .3], [-.15, .018, .008, .030, .3], [-.125, .015, .005, .026, .3]], 3, 18);
  g.loft([[-.252, .040, .014, .022, .45], [-.236, .048, .024, .028, .42], [-.206, .052, .029, .031, .4], [-.184, .048, .024, .030, .42], [-.170, .040, .015, .027, .45]], 5, 22);
  g.loft([[-.186, .066, .008, .029, .4], [-.166, .062, .009, .030, .4], [-.150, .055, .006, .027, .5], [-.143, .049, .003, .022, .6]], 3, 18);
  { const L = new Mesh(), S = []; for (let i = 0; i <= 12; i++) { const t = i / 12; S.push([t * .115, .004 * sin(t * PI), mix(.012, .0055, t) + .004 * sin(t * PI), mix(.027, .015, sm(.05, .8, t)), .42]) } S.push([.121, 0, .003, .010, .7]); L.loft(S, 5, 20); const I = []; for (let i = 0; i <= 6; i++) { const t = i / 6; I.push([mix(.022, .098, t), .0155 - .008 * t + .003 * sin(t * PI), .0022, mix(.013, .009, t), .5]) } L.loft(I, 3, 14); const c = cos(2.02), s = sin(2.02); g.put(L, (p, w) => [p[0] * c - p[1] * s * -1 * -1 + (w ? -.206 : 0), p[0] * s + p[1] * c * 1 + (w ? .066 : 0), p[2]]) }
  for (const s of [-1, 1]) { g.rod([[-.206, .056, s * .029], [-.206, .056, s * .036]], .0115, 3, 16); g.rod([[-.206, .056, s * .035], [-.206, .056, s * .0375]], .0055, 4, 12) }
  /* brake: steel wire folded up along the edges, with its pedal and rubber feet */
  g.loft([[-.135, .031, .002, .024, .4], [-.125, .034, .004, .030, .4], [-.085, .034, .004, .030, .4], [-.076, .031, .002, .024, .4]], 3, 16);
  for (const s of [-1, 1]) { g.rod([[-.10, .030, s * .026], [-.115, .026, s * .045], [-.135, .024, s * .0535], [-.175, .026, s * .0545], [-.225, .032, s * .0545]], .0026, 4, 8); g.loft([[-.215, .030, .003, .003, .6, 0, s * .0545], [-.225, .032, .0062, .0048, .5, 0, s * .0545], [-.262, .038, .0066, .0050, .5, 0, s * .0545], [-.272, .040, .003, .003, .6, 0, s * .0545]], 3, 12) }
  return g }

/* ---------- the board itself, as two halves ---------- */
const BOARD = {L: .79, tip: .149, waist: .1265}, TWIN = {L: .92, tip: .0665, tail: .0625, waist: .0485}, RACE = {L: .94, tip: .0515, tail: .043, waist: .0335};
const NT = 72, T = [...Array(NT + 1)].map((_, i) => -cos(PI * i / NT) * .55 + (i / NT * 2 - 1) * .45);
const nose = (t, a, p) => t <= a ? 1 : pow(max(0, 1 - pow((t - a) / (1 - a), p)), 1 / 2.15);
/* half: -1 left, 1 right. m: 0 board, 1 skis. r: 0 twin tip, 1 race ski. bend: how far it is flexed. dir: 1 = pointed nose for powder */
function deck(m, r, bend, dir) {
  const g = new Mesh(), S = [TWIN, RACE], q = k => mix(S[0][k], S[1][k], r), L = mix(BOARD.L, q('L'), m), th = m2 => mix(.0085, .0065, m2);
  const prof = t => { const a = abs(t), bT = mix(BOARD.waist, BOARD.tip, pow(min(1, a / .78), 2)) * (t > 0 ? mix(nose(t, .80, 2.1), nose(t, .68, 1.75), dir) : nose(a, .80, 2.1)) * (1 - dir * .035 * sm(.2, -.8, t)), sw = t > 0 ? mix(q('waist'), q('tip'), pow(min(1, t / .82), 2)) : mix(q('waist'), q('tail'), pow(min(1, a / .86), 2)), se = t > 0 ? nose(t, .84, mix(1.9, 2.3, r)) : mix(nose(a, .87, 2), a > .985 ? .8 : 1, r);
    const y = mix((a > .76 ? pow((a - .76) / .24, 2) * (t > 0 ? mix(.050, .068, dir) : .046) : 0) - .003 * (1 - pow(min(1, a / .76), 2)) , t > 0 ? (a > .80 ? pow((a - .80) / .20, 2) * .062 : 0) : (a > .84 ? pow((a - .84) / .16, 2) * mix(.046, .008, r) : 0), m) + bend * t * t;
    return {x: t * L, y, b: bT, s: sw * se, th: mix(.0085, mix(.0155, .019, r) * (1 - .62 * pow(a, 1.5)), m)} };
  const Q = T.map(prof), NY = T.map((_, i) => { const a = Q[max(0, i - 1)], b = Q[min(NT, i + 1)]; return nrm([-(b.y - a.y), b.x - a.x, 0]) });
  const out = []; for (const h of [-1, 1]) { const g = new Mesh(); const pt = (i, w, top) => { const p = Q[i], a = mix(0, -p.s, m), b = mix(p.b, p.s, m), lat = a + (b - a) * w, crown = top ? p.th * (m > .02 ? 1 - .30 * m * pow(abs(w * 2 - 1), 6) : 1) : 0; return [[p.x + NY[i][0] * crown, p.y + NY[i][1] * crown, h * lat], [p.x, h * lat * mix(1, .8, 0), 0]] };
    const NW = 8; for (let i = 0; i < NT; i++) { for (let k = 0; k < NW; k++) { const w0 = k / NW, w1 = (k + 1) / NW; for (const top of [1, 0]) { const c = [pt(i, w0, top), pt(i + 1, w0, top), pt(i + 1, w1, top), pt(i, w1, top)], P = c.map(v => v[0]), U = c.map(v => v[1]), n0 = NY[i], n1 = NY[i + 1], e = (n, w) => top ? nrm([n[0], n[1], h * m * .9 * sign(w * 2 - 1) * pow(abs(w * 2 - 1), 7) + (1 - m) * h * .9 * pow(w, 26)]) : [-n[0], -n[1], 0], N = [e(n0, w0), e(n1, w0), e(n1, w1), e(n0, w1)], mt = top ? 0 : 1; const f = (h > 0) === !!top; const o = f ? [0, 3, 2, 1] : [0, 1, 2, 3]; void f; g.tri(P[o[0]], P[o[1]], P[o[2]], mt, U[o[0]], U[o[1]], U[o[2]], N[o[0]], N[o[1]], N[o[2]]); g.tri(P[o[0]], P[o[2]], P[o[3]], mt, U[o[0]], U[o[2]], U[o[3]], N[o[0]], N[o[2]], N[o[3]]) } }
      for (const w of m > .01 ? [0, 1] : [1]) { const a = pt(i, w, 1)[0], b = pt(i + 1, w, 1)[0], c = pt(i + 1, w, 0)[0], d = pt(i, w, 0)[0], n = nrm([Q[i].x > 0 ? .0 : 0, 0, h * (w ? 1 : -1)]), t = nrm(sub(b, a)), nn = nrm(crs(t, [0, 1, 0])).map(v => v * h * (w ? 1 : -1)); void n; g.tri(a, b, c, 2, [0, 1], [0, 1], [0, 0], nn, nn, nn); g.tri(a, c, d, 2, [0, 1], [0, 0], [0, 0], nn, nn, nn) } }
    out.push(g.data()) }
  const mid = Q[NT / 2]; return {left: out[0], right: out[1], top: mid.y + mid.th, L} }
return {Mesh, deck, boardBinding: boardBinding().data(), skiBinding: skiBinding().data(), STRIDE: 9};
})();

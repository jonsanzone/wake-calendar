/* The concrete. Six places to skate, all made from ONE sheet of 201 x 201 points, in real meters.
   Because every shape uses the same points, the sheet can flow from any shape into the next one. */
window.SKATE_GROUND = (() => {
'use strict';
const N = 201, H = (N - 1) / 2, FAR = 34, HP = Math.PI / 2;
const mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t) };

/* ---------- shapes drawn as rows and columns ---------- */
/* keep the lines we need (steps, edges) and spread the rest between them */
function lines(req) {
  req = req.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const gaps = []; for (let i = 1; i < req.length; i++) gaps.push(Math.pow(Math.max(0, req[i][0] - req[i - 1][0]), .55));
  const extra = N - req.length, n = gaps.map(() => 0); for (let k = 0; k < extra; k++) { let b = 0, bv = -1; gaps.forEach((g, i) => { const v = g / (n[i] + 1); if (v > bv) { bv = v; b = i } }); n[b]++ }
  const o = [req[0]]; for (let i = 1; i < req.length; i++) { for (let k = 1; k <= n[i - 1]; k++) o.push([mix(req[i - 1][0], req[i][0], k / (n[i - 1] + 1)), 0]); o.push(req[i]) } return o;
}
const edge = x => [[x, -1], [x, 1]], near = x => [[x - .03, 0], [x, -1], [x, 1], [x + .03, 0]];
/* f(x, z) gives height, or [x, y, z, paint] */
function sheet(xs, zs, f) { const P = new Float32Array(N * N * 3), C = new Float32Array(N * N * 2); const e = 1e-4;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, r = f(xs[i][0] + xs[i][1] * e, zs[j][0] + zs[j][1] * e); P[k * 3] = r[0]; P[k * 3 + 1] = r[1]; P[k * 3 + 2] = r[2]; C[k * 2] = r[3] ?? 99; C[k * 2 + 1] = r[4] ?? 0 } return {P, C} }

/* ---------- shapes drawn as rings: the pool and the park ---------- */
function outline(pts) { const n = pts.length, o = []; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => pts[(i + k + n) % n]); for (let s = 0; s < 40; s++) { const t = s / 40, q = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([q(0), q(1)]) } }
  const m = o.length, L = [0]; for (let i = 1; i <= m; i++) { const a = o[i - 1], b = o[i % m]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])) } const T = L[m];
  /* start where the sheet's corner is, so nothing twists */
  let s0 = 0, best = 9; o.forEach((p, i) => { const d = Math.abs(Math.atan2(p[1], p[0]) + 3 * Math.PI / 4); if (d < best) { best = d; s0 = L[i] } });
  const area = o.reduce((s, a, i) => { const b = o[(i + 1) % m]; return s + a[0] * b[1] - b[0] * a[1] }, 0) > 0 ? 1 : -1;
  const at = u => { let s = ((s0 + area * u * T) % T + T) % T, lo = 0, hi = m; while (hi - lo > 1) { const c = (lo + hi) >> 1; L[c] <= s ? lo = c : hi = c } const t = (s - L[lo]) / (L[lo + 1] - L[lo]), a = o[lo], b = o[(lo + 1) % m]; return [mix(a[0], b[0], t), mix(a[1], b[1], t)] };
  return u => { const p = at(u), a = at(u - .004), b = at(u + .004), x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z); return {x: p[0], z: p[1], nx: z / l, nz: -x / l} } }
/* place around the sheet's edge, 0..1, for a grid point */
function round(i, j) { const x = i - H, z = j - H, r = Math.max(Math.abs(x), Math.abs(z)); if (!r) return [0, 0]; let u; if (z === -r && x < r) u = (x + r) / (2 * r); else if (x === r && z < r) u = 1 + (z + r) / (2 * r); else if (z === r && x > -r) u = 2 + (r - x) / (2 * r); else u = 3 + (r - z) / (2 * r); return [r, u / 4] }
const square = u => { const q = u * 4, s = Math.floor(q) % 4, t = (q % 1) * 2 - 1; return s === 0 ? [t, -1] : s === 1 ? [1, t] : s === 2 ? [-t, 1] : [-1, -t] };
const LIP = 54, FOOT = 24; /* ring numbers of the lip and of the foot of the wall */
function pool(o) { const line = outline(o.pts), cache = {};
  const col = u => cache[u] || (cache[u] = (() => { const l = line(u), D = o.depth(l), R = Math.min(D, typeof o.R === 'function' ? o.R(l) : o.R), ly = o.lip ? o.lip(l) : 0; return {l, D, R, ly} })());
  const surf = (u, r) => { const {l, D, R, ly} = col(u); /* wall */
    if (r > FOOT && r <= LIP) { const full = R * HP + (D + ly - R), s = (LIP - r) / (LIP - FOOT) * full, v = D + ly - R; if (s < v) return [l.x, ly - s, l.z, s]; const a = (s - v) / R; return [l.x - l.nx * R * (1 - Math.cos(a)), ly - v - R * Math.sin(a), l.z - l.nz * R * (1 - Math.cos(a)), s] }
    if (r <= FOOT) { const fx = l.x - l.nx * R, fz = l.z - l.nz * R, t = r / FOOT; return o.floor(fx, fz, -D, t, u) }
    const q = (r - LIP) / (H - LIP), s = square(u), b = q * q * mix(.25, 1, q); const w = q * 2.2; const x = mix(l.x + l.nx * w, s[0] * FAR, b), z = mix(l.z + l.nz * w, s[1] * FAR, b); return [x, ly * (1 - sm(.08, .5, q)), z, 99] };
  const P = new Float32Array(N * N * 3), C = new Float32Array(N * N * 2); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const [r, u] = round(i, j), k = j * N + i, p = surf(u, r); P.set(p.slice(0, 3), k * 3); C[k * 2] = p[3] ?? 99; }
  const tube = []; for (let i = 0; i <= 300; i++) { const c = col((i % 300) / 300); tube.push([c.l.x - c.l.nx * .012, c.ly - .004, c.l.z - c.l.nz * .012]) }
  return {P, C, surf, steel: [{r: .030, pts: tube, closed: true}]} }

const S = {};
/* 1. The bowl: a kidney pool, shallow on the left, deep on the right */
const deep = x => mix(1.35, 2.35, sm(-3.0, 2.2, x));
S.bowl = pool({pts: [[-4.7, .9], [-3.4, -1.25], [-1.3, -1.75], [.9, -2.25], [3.1, -3.2], [5.0, -1.6], [4.9, 1.2], [2.8, 2.8], [0, 2.75], [-3.0, 2.7]], R: l => mix(.85, 1.9, sm(-4.6, -1.2, l.x)), depth: l => deep(l.x - l.nx * 1.7),
  floor: (x, z, y, t) => { const cx = .7, cz = .45, px = mix(cx, x, t); return [px, mix(-deep(px), y, t * t * t), mix(cz, z, t), 99] }});
/* 2. Street: nine stairs, a handrail, a wide ledge down the side, a low ledge below */
{ const n = 9, r = .15, t = .33, x0 = -1.5, x1 = x0 + n * t, drop = -n * r, X = [[-FAR, 0], [FAR, 0], [-6, 0], [9, 0], ...near(x0), ...near(3.9), ...near(7.2), [x0 - .35, 0], [x1 + .1, 0]], Z = [[-FAR, 0], [FAR, 0], [6, 0], ...near(-2.35), ...near(-1.75), ...near(-4.6), ...near(-5.5), ...near(-1.15), ...near(-.55), ...near(3.4)];
  for (let i = 0; i <= n; i++) if (i) X.push(...edge(x0 + i * t));
  const base = (x) => x < x0 ? 0 : x > x1 - 1e-9 ? drop : -Math.floor((x - x0) / t + 1) * r, slope = x => x < x0 ? 0 : x > x1 ? drop : (x - x0) / (x1 - x0) * drop;
  S.street = sheet(lines(X), lines(Z), (x, z) => { let y, c = 99;
    if (z > -1.75 && z < 3.4) y = base(x); else if (z >= -2.35 && z <= -1.75) { y = (x > x0 - .35 && x < x1 + .1) ? slope(x) + .42 : base(x); if (x > x0 - .35 && x < x1 + .1) c = Math.min(z + 2.35, -1.75 - z) } else y = slope(x);
    if (x > 3.9 && x < 7.2 && z > -1.15 && z < -.55) { y = drop + .42; c = Math.min(-.55 - z, z + 1.15) }
    if (z < -4.6) y += .42; if (z < -5.5) y += .42; return [x, y, z, c, 1] });
  const zr = .35, a = [x0 - .25, .62, zr], b = [x1 + .25, drop + .62, zr];
  S.street.steel = [{r: .024, pts: [[a[0], -.0, zr], [a[0], .55, zr], [a[0] + .06, .62, zr], [x0 + .1, .62, zr], [x1 - .1, drop + .62 + .05, zr], [b[0] - .05, b[1], zr], [b[0], b[1] - .06, zr], [b[0], drop, zr]]}];
  for (const k of [.36, .68]) { const x = mix(x0 + .1, x1 - .1, k); S.street.steel.push({r: .020, pts: [[x, base(x), zr], [x, mix(.62, drop + .67, k), zr]]}) }
  S.street.rail = k => [mix(x0 + .1, x1 - .1, k), mix(.62, drop + .67, k) + .024, zr]; S.street.drop = drop }
/* 3. The park: one big bowl with a hip, a taller wall at the back and an island in the middle */
S.park = pool({pts: [[-6.2, 2.6], [-6.6, -1], [-5, -4.1], [-1.9, -4.5], [-.2, -3.0], [1.6, -4.5], [4.8, -4.7], [6.8, -1.4], [6.4, 2.6], [3.4, 4.5], [0, 4.7], [-3.4, 4.5]], R: 1.75, depth: () => 1.75, lip: l => .95 * sm(.9, 2.3, l.x) * sm(5.9, 4.3, l.x) * sm(-2.2, -3.8, l.z),
  floor: (x, z, y, t, u) => { const cx = -.9, cz = .7, a = u * 2 * Math.PI - 3 * Math.PI / 4, rr = t * 2.5, k = sm(.62, 1, t); const h = t < .2 ? 1 : t < .62 ? (() => { const q = (t - .2) / .42; return 1 - Math.sin(q * HP) * 1 + 0 * q })() : 0; return [mix(cx + Math.cos(a) * rr, x, k), y + .85 * h, mix(cz + Math.sin(a) * rr, z, k), 99] }});
/* 4. Vert: walls eleven and a half feet tall that finish straight up */
{ const R = 3.0, F = 1.6, V = .5, top = R + V, X = [[-FAR, 0], [FAR, 0], [-8, 0], [8, 0]]; const prof = s => { const a = Math.abs(s), g = Math.sign(s); if (a < F) return [s, 0, 99]; if (a < F + R * HP) { const w = (a - F) / R; return [g * (F + R * Math.sin(w)), R * (1 - Math.cos(w)), 99] } const v = a - F - R * HP; if (v < V) return [g * (F + R), R + v, V - v]; return [g * (F + R + v - V), top, 99] };
  const arc = F + R * HP + V; X.length = 0; X.push([-FAR, 0], [FAR, 0], ...near(-arc), ...near(arc), [-arc - 2.5, 0], [arc + 2.5, 0], [-F, 0], [F, 0]); for (let i = 1; i < 30; i++) X.push([F + R * HP * i / 30, 0], [-F - R * HP * i / 30, 0]);
  S.vert = sheet(lines(X), lines([[-FAR, 0], [FAR, 0], [-9, 0], [7, 0]]), (s, z) => { const p = prof(s); return [p[0], p[1] - top, z, p[2]] });
  S.vert.steel = [-1, 1].map(g => ({r: .030, pts: Array.from({length: 30}, (_, i) => [g * (F + R - .012), -.004, mix(-FAR, 20, i / 29)])})); S.vert.wall = s => { const p = prof(s); return [p[0], p[1] - top] }; S.vert.arc = arc }
/* 5. Freestyle: flat ground, nothing else */
S.freestyle = sheet(lines([[-FAR, 0], [FAR, 0], [-7, 0], [7, 0]]), lines([[-FAR, 0], [FAR, 0], [-7, 0], [7, 0]]), (x, z) => [x, 0, z, 99]);
S.freestyle.steel = [];
/* 6. Downhill: a banked hairpin cut into a hillside */
{ const R = 9, W = 3.1, G = .085, A = 1.9; const road = (s, u) => { /* s along the road, u across it, outside is positive */
    const a = cl(s / R, -A, A), over = s - a * R, c = Math.cos(a), n = Math.sin(a); return [(R + u) * n + over * c, -s * G, -R + (R + u) * c - over * n] };
  const L = [[-46, 0], [46, 0], [-17, 0], [17, 0], [-8, 0], [8, 0]], U = [[-R + .02, 0], [26, 0], ...near(-W), ...near(-W - .22), ...near(W), ...near(W + .22), [W + 3, 0], [-.13, 0], [.13, 0], [0, 0], [-W + .16, 0], [W - .16, 0]];
  S.downhill = sheet(lines(L), lines(U), (s, u) => { const p = road(s, u), bank = cl(u, -W, W) * .085; let y = p[1] + bank;
    if (u < -W && u > -W - .22) y += .13; else if (u <= -W - .22) { const d = -W - .22 - u; y += .13 + d * .62 * (1 - sm(3, 6, d) * .3); y = mix(y, 3.1, sm(2.6, 5.4, d)) } else if (u > W && u < W + .22) y += .20; else if (u >= W + .22) { const d = u - W - .22; y += .20 - d * .42 + .1 * Math.sin(d * 1.3) * sm(0, 2, d) } return [p[0], y, p[2], u, s] });
  S.downhill.steel = []; S.downhill.road = (s, u) => { const p = road(s, u); return [p[0], p[1] + u * .085, p[2]] } }

/* split each square so its fold points at the middle of the sheet: no creases in the bowls */
const cell = (i, j) => { const a = j * N + i; return (i < H) === (j < H) ? [a, a + N, a + N + 1, a, a + N + 1, a + 1] : [a, a + N, a + 1, a + 1, a + N, a + N + 1] };
/* ---------- directions, then how much sky each point can see ---------- */
function finish(g) { const {P, C} = g, V = N * N, D = new Float32Array(V * 9), nn = new Float32Array(V * 3), v = k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]];
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, q = cell(i, j); for (let t = 0; t < 6; t += 3) { const [A, B, E] = [v(q[t]), v(q[t + 1]), v(q[t + 2])], x = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], y = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (let c = 0; c < 3; c++) for (let d = 0; d < 3; d++) nn[q[t + c] * 3 + d] += m[d] } }
  const M = 180, E = 13, hm = new Float32Array(M * M).fill(-99); for (let k = 0; k < V; k++) { const x = Math.round((P[k * 3] + E) / (2 * E) * (M - 1)), z = Math.round((P[k * 3 + 2] + E) / (2 * E) * (M - 1)); if (x >= 0 && z >= 0 && x < M && z < M) hm[z * M + x] = Math.max(hm[z * M + x], P[k * 3 + 1]) }
  for (let r = 0; r < 14; r++) { let left = 0; const c = hm.slice(); for (let z = 0; z < M; z++) for (let x = 0; x < M; x++) if (c[z * M + x] < -90) { let s = 0, w = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= M || Z >= M) continue; const h = c[Z * M + X]; if (h > -90) { s += h; w++ } } if (w) hm[z * M + x] = s / w; else left++ } if (!left) break }
  const hgt = (x, z) => { const a = Math.round((x + E) / (2 * E) * (M - 1)), b = Math.round((z + E) / (2 * E) * (M - 1)); return a < 0 || b < 0 || a >= M || b >= M ? -99 : hm[b * M + a] };
  const K = 9, dirs = Array.from({length: K}, (_, i) => [Math.cos(i / K * 2 * Math.PI), Math.sin(i / K * 2 * Math.PI)]), els = [.2, .55, .95, 1.35];
  for (let k = 0; k < V; k++) { let n = [nn[k * 3], nn[k * 3 + 1], nn[k * 3 + 2]], l = Math.hypot(...n) || 1; n = n.map(c => c / l); if (!isFinite(n[1]) || l < 1e-12) n = [0, 1, 0]; const p = v(k); let ao = 1; if (k === H * N + H && g.surf) n = [0, 1, 0];
    if (Math.hypot(p[0], p[2]) < E) { const ox = p[0] + n[0] * .14, oy = p[1] + n[1] * .06 + .02, oz = p[2] + n[2] * .14; let s = 0, w = 0; for (const [dx, dz] of dirs) { let h = -9; for (const st of [.18, .4, .75, 1.3, 2.1, 3.4]) h = Math.max(h, (hgt(ox + dx * st, oz + dz * st) - oy) / st); h = Math.atan(h); for (const e of els) { const c = (dx * n[0] + dz * n[2]) * Math.cos(e) + n[1] * Math.sin(e); w += Math.max(c, 0) * Math.cos(e); if (c > 0) s += c * Math.cos(e) * sm(h - .12, h + .12, e) } } ao = w ? s / w * mix(.62, 1, cl(n[1] * .5 + .5)) : .3 }
    D.set([...p, ...n, ao, C[k * 2], C[k * 2 + 1]], k * 9) }
  /* smooth the sky light a little */
  for (let r = 0; r < 2; r++) { const c = new Float32Array(V); for (let k = 0; k < V; k++) c[k] = D[k * 9 + 6]; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; let s = 2 * c[k], w = 2; for (const o of [1, -1, N, -N]) { const q = k + o, d = Math.hypot(P[q * 3] - P[k * 3], P[q * 3 + 1] - P[k * 3 + 1], P[q * 3 + 2] - P[k * 3 + 2]); if (D[k * 9 + 3] * D[q * 9 + 3] + D[k * 9 + 4] * D[q * 9 + 4] + D[k * 9 + 5] * D[q * 9 + 5] > .8 && d < .6) { s += c[q]; w++ } } D[k * 9 + 6] = s / w } }
  g.D = D; return g }
const idx = new Uint32Array((N - 1) * (N - 1) * 6); { let o = 0; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx.set(cell(i, j), o); o += 6 } }
const ORDER = ['bowl', 'street', 'park', 'vert', 'freestyle', 'downhill'];
return {N, idx, ORDER, S, LIP, FOOT, get: k => { const g = S[ORDER[k]]; return g.D ? g : finish(g) }, mix, cl, sm};
})();

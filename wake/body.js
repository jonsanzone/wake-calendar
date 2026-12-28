/* The rider: one body, thirteen bones. It is modeled once, standing, and every sport moves it through poses.
   A pose says where the hips, chest, feet and hands are, in meters from the middle of the board. Knees and elbows follow from bone lengths, so arms and legs never stretch.
   +x is the direction of travel, y is up, z is to the right. */
(() => {
const mixn = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t); return t * t * (3 - 2 * t) };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, mid = (a, b, t) => a.map((v, i) => mixn(v, b[i], t));
const LEG = [.41, .41], ARM = [.29, .25], SPINE = .36, UP = [0, 1, 0];
/* a bone: where it starts, which way it points, which way it faces */
const frame = (o, a, r) => { const X = norm(a); let Z = cross(X, r); if (Math.hypot(...Z) < 1e-4) Z = cross(X, [.1, .2, 1]); Z = norm(Z); const Y = cross(Z, X); return [...X, ...Y, ...Z, ...o] };
const inv = f => { const o = [f[9], f[10], f[11]]; return [f[0], f[3], f[6], f[1], f[4], f[7], f[2], f[5], f[8], -dot([f[0], f[1], f[2]], o), -dot([f[3], f[4], f[5]], o), -dot([f[6], f[7], f[8]], o)] };
const mul = (a, b) => { const o = Array(12); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0); return o };
/* the standing pose the body is modeled in */
const REST = {hip: [0, .94, 0], chest: [0, 1.30, 0], front: [1, 0, 0]}, side = s => s ? 1 : -1;
const RJ = [0, 1].map(s => { const g = side(s), d = norm([0, -.80, .60 * g]), sh = [0, 1.415, .178 * g]; return {hp: [0, .91, .088 * g], kn: [.012, .50, .098 * g], an: [0, .09, .104 * g], toe: [1, -.18, .10 * g], sh, el: add(sh, d, ARM[0]), wr: add(sh, d, ARM[0] + ARM[1]), d} });
const restBones = [frame(REST.hip, UP, REST.front), frame(REST.chest, UP, REST.front), frame([0, 1.475, 0], UP, REST.front), ...[0, 1].map(s => frame(RJ[s].sh, RJ[s].d, [-1, 0, 0])), ...[0, 1].map(s => frame(RJ[s].el, RJ[s].d, [-1, 0, 0])), ...[0, 1].map(s => frame(RJ[s].hp, sub(RJ[s].kn, RJ[s].hp), REST.front)), ...[0, 1].map(s => frame(RJ[s].kn, sub(RJ[s].an, RJ[s].kn), REST.front)), ...[0, 1].map(s => frame(RJ[s].an, RJ[s].toe, UP))].map(inv);

function joint(a, c, l, way) { let d = sub(c, a), D = Math.hypot(...d); const u = norm(d), max = (l[0] + l[1]) * .995; if (D > max) { D = max; c = add(a, u, D) } const x = (l[0] * l[0] - l[1] * l[1] + D * D) / 2 / D, h = Math.sqrt(Math.max(0, l[0] * l[0] - x * x)), w = norm(add(way, u, -dot(way, u))); return [add(add(a, u, x), w, h), c] }
/* pose in, bones out. Also returns where the hands and shoulders really ended up */
function solve(q) {
  let hip = q.hip.slice(); const ank = q.feet.map(f => add(f, [0, .09, 0]));
  /* if a foot is out of reach, the hips give way, not the leg */
  for (let k = 0; k < 6; k++) for (const s of [0, 1]) { if (q.loose && q.loose[s] > .5) continue; const d = sub(ank[s], add(hip, [0, -.03, 0])), D = Math.hypot(...d), m = .815; if (D > m) hip = add(hip, d, (D - m) / D) }
  const up = norm(q.spine), pf = norm(add(q.front, up, -dot(q.front, up))), cf = norm(add(q.look, up, -dot(q.look, up))), chest = add(hip, up, SPINE), right = norm(cross(pf, up)), cright = norm(cross(cf, up));
  const neck = add(chest, up, .175), hup = norm(add(up, [0, 1, 0], .9)), hf = q.eyes || cf, B = [frame(hip, up, pf), frame(chest, up, cf), frame(neck, hup, norm(add(hf, hup, -dot(hf, hup))))], ua = [], fa = [], th = [], sh = [], ft = [], wrists = [], shoulders = [];
  for (const s of [0, 1]) { const g = side(s), S = add(add(chest, up, .115), cright, .178 * g), [el, wr] = joint(S, q.hands[s], ARM, q.elbow[s]); ua.push(frame(S, sub(el, S), q.elbow[s])); fa.push(frame(el, sub(wr, el), q.elbow[s])); wrists.push(add(wr, norm(sub(wr, el)), .07)); shoulders.push(S);
    const H = add(add(hip, up, -.03), right, .088 * g), [kn, an] = joint(H, ank[s], LEG, q.knee[s]); th.push(frame(H, sub(kn, H), q.knee[s])); sh.push(frame(kn, sub(an, kn), q.knee[s])); ft.push(frame(an, add(q.toe[s], [0, 0, 0]), norm(sub(kn, an)))) }
  B.push(...ua, ...fa, ...th, ...sh, ...ft); const o = new Float32Array(13 * 16); B.forEach((b, i) => { const m = mul(b, restBones[i]); for (let c = 0; c < 4; c++) { o[i * 16 + c * 4] = m[c * 3]; o[i * 16 + c * 4 + 1] = m[c * 3 + 1]; o[i * 16 + c * 4 + 2] = m[c * 3 + 2]; o[i * 16 + c * 4 + 3] = c === 3 ? 1 : 0 } });
  return {bones: o, hands: wrists, shoulders, hip} }

/* ---------- the body itself: soft shapes that melt together, then one skin ---------- */
function model() {
  const C = [], cap = (bone, a, c, r0, r1 = r0, k = .04) => C.push([a, sub(c, a), r0, r1, k, bone]);
  cap(0, [-.015, .93, -.062], [-.015, .93, .062], .102, .102, .05); cap(0, [-.045, .895, -.066], [-.045, .895, .066], .078, .078, .04); cap(0, [.002, .98, 0], [.004, 1.10, 0], .112, .108, .06);
  cap(1, [.004, 1.12, -.03], [.004, 1.12, .03], .100, .100, .07); cap(1, [.012, 1.25, -.062], [.012, 1.25, .062], .106, .106, .07); cap(1, [.020, 1.33, -.072], [.020, 1.33, .072], .096, .096, .06); cap(1, [-.022, 1.34, -.085], [-.022, 1.34, .085], .088, .088, .06); cap(1, [-.012, 1.42, -.120], [-.012, 1.42, .120], .056, .056, .05); cap(1, [-.018, 1.44, -.05], [-.018, 1.44, .05], .060, .060, .05);
  cap(2, [-.012, 1.46, 0], [.006, 1.57, 0], .055, .052, .04); cap(2, [-.022, 1.675, 0], [.018, 1.680, 0], .089, .086, .02); cap(2, [.010, 1.61, 0], [.048, 1.585, 0], .062, .046, .04); cap(2, [.040, 1.63, -.016], [.040, 1.63, .016], .052, .052, .03); cap(2, [.092, 1.648, 0], [.106, 1.615, 0], .008, .013, .018); for (const g of [-1, 1]) cap(2, [-.008, 1.655, .083 * g], [-.012, 1.625, .080 * g], .015, .012, .012); cap(2, [.070, 1.560, -.012], [.070, 1.560, .012], .020, .020, .03);
  for (const s of [0, 1]) { const J = RJ[s], g = side(s), al = (a, c, t, o = [0, 0, 0]) => add(mid(a, c, t), o), hand = add(J.wr, J.d, .03), tip = add(J.wr, J.d, .115);
    cap(3 + s, J.sh, al(J.sh, J.el, .30), .064, .054, .04); cap(3 + s, al(J.sh, J.el, .30, [.010, 0, 0]), al(J.sh, J.el, .72, [.008, 0, 0]), .044, .040, .03); cap(3 + s, al(J.sh, J.el, .25, [-.014, 0, 0]), J.el, .042, .035, .03);
    cap(5 + s, J.el, al(J.el, J.wr, .32), .037, .042, .02); cap(5 + s, al(J.el, J.wr, .32), J.wr, .042, .026, .02); cap(5 + s, J.wr, hand, .026, .034, .02); cap(5 + s, hand, tip, .033, .024, .02); cap(5 + s, add(hand, [.022, 0, 0]), add(add(hand, J.d, .05), [.050, 0, 0]), .015, .012, .014);
    const kn = J.kn, an = J.an, hp = J.hp; cap(7 + s, hp, al(hp, kn, .4, [.012, 0, 0]), .090, .080, .05); cap(7 + s, al(hp, kn, .35, [.012, 0, 0]), kn, .080, .054, .04); cap(7 + s, al(hp, kn, .25, [-.028, 0, 0]), al(hp, kn, .85, [-.014, 0, 0]), .068, .044, .04);
    cap(9 + s, kn, add(kn, [.012, -.03, 0]), .053, .046, .03); cap(9 + s, al(kn, an, .10, [-.018, 0, 0]), al(kn, an, .36, [-.022, 0, 0]), .048, .054, .03); cap(9 + s, al(kn, an, .36, [-.020, 0, 0]), an, .053, .033, .03); cap(9 + s, al(kn, an, .1, [.008, 0, 0]), an, .038, .031, .03);
    cap(11 + s, add(an, [-.035, -.045, 0]), add(an, [.02, -.04, 0]), .036, .036, .03); cap(11 + s, add(an, [.0, -.035, 0]), add(an, [.115, -.066, .012 * g]), .036, .025, .03); cap(11 + s, add(an, [.115, -.066, .012 * g]), add(an, [.165, -.070, .012 * g]), .027, .018, .02) }
  const D = (c, x, y, z) => { const [a, v, r0, r1] = c, px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * v[0] + py * v[1] + pz * v[2]) / (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + 1e-9))); return Math.hypot(px - v[0] * t, py - v[1] * t, pz - v[2] * t) - r0 - (r1 - r0) * t };
  const lo = [-.20, -.02, -.60], hi = [.27, 1.80, .60], e = .0185, S = 4, N = lo.map((v, i) => Math.ceil((hi[i] - v) / e) + 1), [A, B, K] = N, V = new Float32Array(A * B * K), at = (i, j, k) => (i * B + j) * K + k, id = new Int32Array(A * B * K).fill(-1);
  /* only shapes near a block of cells are measured there */
  for (let i = 0; i < A; i += S) for (let j = 0; j < B; j += S) for (let k = 0; k < K; k += S) { const c = [lo[0] + (i + 1.5) * e, lo[1] + (j + 1.5) * e, lo[2] + (k + 1.5) * e], R = e * 2.7, near = C.filter(q => D(q, ...c) < R + .075); const block = near.length && near.some(q => D(q, ...c) < R + .02);
    for (let x = i; x < Math.min(A, i + S); x++) for (let y = j; y < Math.min(B, j + S); y++) for (let z = k; z < Math.min(K, k + S); z++) { let d = .3; if (block) for (const q of near) { const m0 = D(q, lo[0] + x * e, lo[1] + y * e, lo[2] + z * e), kk = q[4], m = Math.max(0, kk - Math.abs(d - m0)) / kk; d = Math.min(d, m0) - m * m * kk * .25 } V[at(x, y, z)] = d } }
  const P = [], I = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], O = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i >> 2 & 1, i >> 1 & 1, i & 1]);
  for (let i = 0; i + 1 < A; i++) for (let j = 0; j + 1 < B; j++) for (let k = 0; k + 1 < K; k++) { const q = O.map(p => V[at(i + p[0], j + p[1], k + p[2])]); let inn = 0; for (const v of q) if (v < 0) inn++; if (!inn || inn === 8) continue; const s = [0, 0, 0]; let c = 0; for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]); for (let n = 0; n < 3; n++) s[n] += O[a][n] + (O[b][n] - O[a][n]) * t; c++ } id[at(i, j, k)] = P.length; P.push([lo[0] + (i + s[0] / c) * e, lo[1] + (j + s[1] / c) * e, lo[2] + (k + s[2] / c) * e]) }
  const quad = (a, b, c, d, f) => { if (Math.min(a, b, c, d) < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c) };
  for (let i = 1; i + 1 < A; i++) for (let j = 1; j + 1 < B; j++) for (let k = 1; k + 1 < K; k++) { const o = V[at(i, j, k)] < 0; if (o !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o); if (o !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o); if (o !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o) }
  /* normals, and how strongly each bone pulls on each point */
  const n = P.map(() => [0, 0, 0]); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], k = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const q of [a, b, c]) for (let j = 0; j < 3; j++) n[q][j] += k[j] }
  const v = new Float32Array(P.length * 14); P.forEach((p, i) => { const w = Array(13).fill(0); for (const c of C) { const b = c[5], left = p[2] < 0; if (b >= 3 && (b % 2 === 1) !== left) continue; const d = Math.max(.003, D(c, ...p) + .012); w[b] = Math.max(w[b], Math.pow(d, -2.6)) } const o = w.map((x, b) => [x, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), t = o.reduce((a, b) => a + b[0], 0); v.set([...p, ...norm(n[i]), ...o.map(x => x[1]), ...o.map(x => x[0] / t)], i * 14) });
  return {v, i: new Uint32Array(I)} }

/* ---------- ways to stand ---------- */
const F = [1, 0, 0], R = [0, 0, 1], both = (a, w = .055) => [[a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w]];
const skis = o => ({feet: [[.08, .05, 0], [-.22, .05, 0]], toe: [F, F], front: F, look: F, knee: [[1, .3, -.12], [1, .3, .12]], elbow: [[-.4, -1, -.3], [-.4, -1, .3]], ...o});
const pair = o => ({feet: [[0, .06, -.13], [0, .06, .13]], toe: [F, F], front: F, look: F, knee: [[1, .2, -.1], [1, .2, .1]], elbow: [[-.3, -1, -.4], [-.3, -1, .4]], ...o});
/* sideways on a board: left foot forward, chest to the right */
const board = o => ({feet: [[.27, .06, .02], [-.27, .06, .02]], toe: [[.25, 0, 1], [-.20, 0, 1]], front: R, look: [.55, 0, 1], knee: [[.55, .2, 1], [-.45, .2, 1]], elbow: [[.2, -1, -.4], [-.3, -1, -.4]], ...o});
const POSE = {
  /* wakeboard */
  wbRide: board({hip: [-.04, .62, -.17], spine: [.05, 1, .22], hands: [[.44, .84, .10], [.36, .84, .14]]}),
  wbCut: board({hip: [-.02, .72, -.20], spine: [-.02, 1, .10], hands: [[.26, .82, .14], [.18, .82, .18]]}),
  wbTuck: board({hip: [-.02, .40, -.20], spine: [.08, 1, .42], hands: [[.26, .66, .16], [.18, .66, .20]]}),
  wbRaley: board({hip: [0, .86, .10], spine: [0, 1, .16], look: [0, 0, 1], hands: [[.10, 1.78, .16], [-.10, 1.78, .16]], elbow: [[.6, 0, -.6], [-.6, 0, -.6]], knee: [[.3, .1, 1], [-.3, .1, 1]]}),
  wbGrab: board({hip: [.05, .40, -.20], spine: [.10, 1, .72], hands: [[.62, .72, .16], [-.02, .12, .20]], elbow: [[.2, -1, -.4], [-1, .2, .2]]}),
  /* wake surf */
  sfLow: board({feet: [[.16, .06, 0], [-.50, .07, 0]], hip: [-.20, .50, -.14], spine: [.22, 1, .30], look: [1, 0, .55], hands: [[.52, .86, .28], [-.62, .92, .10]], elbow: [[0, -1, -.2], [-.2, -1, -.3]]}),
  sfHigh: board({feet: [[.16, .06, 0], [-.50, .07, 0]], hip: [-.14, .70, -.10], spine: [.18, 1, .14], look: [1, 0, .4], hands: [[.46, 1.12, .34], [-.58, 1.20, .14]], elbow: [[0, -1, -.2], [-.2, -1, -.3]]}),
  sfSnap: board({feet: [[.16, .06, 0], [-.50, .07, 0]], hip: [-.32, .50, -.12], spine: [-.10, 1, .30], look: [.3, 0, 1], hands: [[.10, 1.20, .60], [-.86, .78, .22]], elbow: [[0, -1, 0], [-.2, -1, -.3]]}),
  sfSpin: board({feet: [[.16, .06, 0], [-.50, .07, 0]], hip: [-.17, .46, -.12], spine: [.05, 1, .28], look: [-.5, 0, 1], hands: [[-.02, .92, .52], [-.42, .84, .44]], elbow: [[.4, -1, 0], [-.6, -1, 0]]}),
  /* foil */
  flLow: board({feet: [[.26, .09, 0], [-.26, .09, 0]], hip: [-.03, .64, -.15], spine: [.12, 1, .24], look: [1, 0, .6], hands: [[.50, .92, .24], [-.52, .98, .10]], elbow: [[0, -1, -.2], [-.2, -1, -.3]]}),
  flHigh: board({feet: [[.26, .09, 0], [-.26, .09, 0]], hip: [.02, .84, -.06], spine: [.10, 1, .06], look: [1, 0, .6], hands: [[.48, 1.34, .26], [-.42, 1.42, .16]], elbow: [[0, -1, -.2], [-.2, -1, -.3]]}),
  /* slalom: both hands and hips against the pull, then one hand reaching around the buoy */
  slPull: skis({hip: [-.10, .78, 0], spine: [-.24, 1, 0], hands: both([.14, .80, 0])}),
  slEdge: skis({hip: [-.12, .56, 0], spine: [.10, 1, 0], hands: both([.38, .72, 0])}),
  slReachR: skis({hip: [-.02, .62, .02], spine: [.16, 1, -.02], look: [1, 0, -.35], hands: [[.50, .92, -.20], [.42, .96, .50]], elbow: [[-.2, -1, -.3], [-.3, -1, .6]]}),
  slReachL: skis({hip: [-.02, .62, -.02], spine: [.16, 1, .02], look: [1, 0, .35], hands: [[.42, .96, -.50], [.50, .92, .20]], elbow: [[-.3, -1, -.6], [-.2, -1, .3]]}),
  /* trick ski. trToe: the rope is on the foot */
  trRide: skis({feet: [[.12, .05, 0], [-.16, .05, 0]], hip: [-.12, .60, 0], spine: [.10, 1, 0], hands: both([.36, .80, 0]), loose: [0, 0]}),
  trTuck: skis({feet: [[.12, .05, 0], [-.16, .05, 0]], hip: [-.10, .36, 0], spine: [.30, 1, 0], hands: both([.34, .62, 0]), loose: [0, 0]}),
  trToe: skis({feet: [[0, .05, 0], [.66, .74, .06]], toe: [F, [.35, .9, 0]], hip: [-.10, .78, 0], spine: [-.10, 1, 0], hands: [[.02, 1.18, -.62], [.02, 1.18, .62]], elbow: [[-.4, -1, 0], [-.4, -1, 0]], loose: [0, 1]}),
  /* jump */
  jpCut: pair({hip: [-.16, .62, 0], spine: [-.10, 1, 0], hands: both([.22, .72, 0])}),
  jpRamp: pair({hip: [-.26, .50, 0], spine: [.42, 1, 0], hands: both([.26, .52, 0])}),
  jpFly: pair({hip: [-.10, .80, 0], spine: [.62, 1, 0], eyes: [1, .1, 0], hands: [[.34, .62, -.34], [.02, .92, .62]], elbow: [[-.6, -.6, -.6], [-.6, -.4, .6]]}),
  jpLand: pair({hip: [-.36, .34, 0], spine: [.36, 1, 0], hands: both([.22, .56, 0])}),
  /* barefoot */
  bfTwo: pair({feet: [[.36, .015, -.13], [.36, .015, .13]], toe: [[1, .34, 0], [1, .34, 0]], hip: [-.16, .50, 0], spine: [-.34, 1, 0], hands: both([.20, .80, 0]), knee: [[.5, 1, -.1], [.5, 1, .1]]}),
  bfOne: pair({feet: [[.32, .015, -.04], [.66, .52, .16]], toe: [[1, .34, 0], [.7, .8, .1]], hip: [-.18, .52, 0], spine: [-.36, 1, 0], hands: both([.18, .82, 0]), knee: [[.5, 1, -.1], [.3, 1, .1]]}),
  bfTumble: pair({feet: [[.56, .46, -.10], [.56, .46, .10]], toe: [[.6, 1, 0], [.6, 1, 0]], hip: [-.06, .13, 0], spine: [-1, .34, 0], eyes: [1, .7, 0], hands: both([.20, .46, 0]), knee: [[.2, 1, -.1], [.2, 1, .1]]}),
  /* show ski */
  shBase: pair({hip: [-.10, .77, 0], spine: [-.05, 1, 0], hands: both([.34, 1.00, 0])}),
  shUp: pair({feet: [[0, 0, -.24], [0, 0, .24]], hip: [-.03, .80, 0], spine: [.03, 1, 0], hands: [[.02, .78, -.40], [.02, .78, .40]], elbow: [[-.3, -.5, -1], [-.3, -.5, 1]]}),
  shTopLow: pair({feet: [[0, 0, -.24], [0, 0, .24]], hip: [-.14, .52, 0], spine: [.35, 1, 0], hands: [[.20, .55, -.30], [.20, .55, .30]]}),
  shTop: pair({feet: [[0, 0, -.24], [0, 0, .24]], hip: [0, .80, 0], spine: [0, 1, 0], hands: [[.02, 1.72, -.34], [.02, 1.72, .34]], elbow: [[-.3, 0, -1], [-.3, 0, 1]]})
};
const mix = (a, b, t) => { if (t <= 0) return a; if (t >= 1) return b; const o = {}; for (const k in {...a, ...b}) { const x = a[k] ?? (k === 'eyes' ? a.look : b[k]), y = b[k] ?? (k === 'eyes' ? b.look : a[k]); o[k] = Array.isArray(x[0]) ? x.map((v, i) => mid(v, y[i], t)) : x.map((v, i) => mixn(v, y[i], t)) } return o };
/* poses strung along a line: [[where, pose], ...] with an ease between each */
const flow = (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const [a, p] = L[i], [b, q] = L[i + 1]; return mix(typeof p === 'string' ? POSE[p] : p, typeof q === 'string' ? POSE[q] : q, sm((t - a) / (b - a))) };
window.WAKE_BODY = {solve, model, POSE, mix, flow};
})();

/* What the board does, and where the camera is, at every point of the scroll.
   Each stop is one whole number on the timeline: 0 bowl, 1 street, 2 park, 3 vert, 4 freestyle, 5 downhill.
   The first third of a stop is air: the board flips while the concrete pours into its new shape. Then it lands and skates it. */
window.SKATE_MOVES = (() => {
'use strict';
const G = window.SKATE_GROUND, S = G.S, {mix, cl, sm} = G, PI = Math.PI, D = PI / 180, AIR = .36, C = .085;
/* ---------- turning, with quaternions [x, y, z, w] ---------- */
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const rot = (x, y, z, t) => { const s = Math.sin(t / 2); return [x * s, y * s, z * s, Math.cos(t / 2)] }, yaw = t => rot(0, 1, 0, t), roll = t => rot(1, 0, 0, t), pitch = t => rot(0, 0, 1, t);
const slerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map(c => -c); d = -d } if (d > .9995) { const o = a.map((c, i) => mix(c, b[i], t)), l = Math.hypot(...o); return o.map(c => c / l) } const w = Math.acos(d), s = Math.sin(w), x = Math.sin((1 - t) * w) / s, y = Math.sin(t * w) / s; return a.map((c, i) => c * x + b[i] * y) };
const nz = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l) }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const face = (t, up) => { const x = nz(t), z = nz(cr(x, up)), y = cr(z, x); const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], tr = m00 + m11 + m22; let q; if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4] } else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s] } else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s] } else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s] } return q };
const sub = (a, b) => a.map((c, i) => c - b[i]), lerp = (a, b, t) => a.map((c, i) => mix(c, b[i], t));
/* ride along a surface: at(q) gives a point, over(q) a point just beside it, so we know which way is up */
const ride = (at, q, side) => { const e = .004, a = at(q - e), b = at(q + e), t = sub(b, a), c = side(q); let n = nz(cr(c, t)); if (n[1] < -.02) n = n.map(v => -v); return {p: at(q), Q: face(t, n), n} };
const ease = q => q * q * (3 - 2 * q);

/* ---------- one move for each place ---------- */
const uLip = (sf, x, z) => { let b = 9, u = 0; for (let i = 0; i < 400; i++) { const p = sf(i / 400, G.LIP), d = Math.hypot(p[0] - x, p[2] - z); if (d < b) { b = d; u = i / 400 } } return u };
/* carve high through the deep end, just under the steel */
const B0 = uLip(S.bowl.surf, -4.0, -.6), B1 = uLip(S.bowl.surf, 2.2, -2.6);
const bowlAt = (() => { const d = ((B1 - B0) % 1 + 1) % 1, dir = d > .5 ? d - 1 : d; return q => { const h = Math.sin(cl(q) * PI), u = ((B0 + dir * q) % 1 + 1) % 1; return S.bowl.surf(u, mix(G.FOOT + 3, G.LIP - 5.5, Math.pow(h, .8))) } })();
const bowlSide = q => { const a = bowlAt(q); const d = ((B1 - B0) % 1 + 1) % 1, dir = d > .5 ? d - 1 : d, h = Math.sin(cl(q) * PI), u = ((B0 + dir * q) % 1 + 1) % 1, r = mix(G.FOOT + 3, G.LIP - 5.5, Math.pow(h, .8)); return sub(S.bowl.surf(u, r + 1), S.bowl.surf(u, r - 1)).map(c => c * Math.sign(dir)) };
const wallRide = (at, up) => (q, down) => { const e = .01, a = at(q - e), b = at(q + e); let t = sub(b, a), n = up(q); if (down) t = t.map(c => -c); return {p: at(q), Q: face(t, n)} };
/* go up a wall, spin above it, come back down it */
function air(wall, q, o) { const a = o.up, b = o.down; if (q < a) return {...wall(ease(q / a) * .5 + (q / a) * .5, false), spin: 0}; if (q > b) { const k = (q - b) / (1 - b); return {...wall(1 - (k * .5 + ease(k) * .5), true), spin: 0, shift: 1} }
  const k = (q - a) / (b - a), top = wall(1, false), p = top.p.slice(); p[1] += 4 * k * (1 - k) * o.h; p[0] += o.out * Math.sin(k * PI); const e = ease(k); return {p, Q0: top.Q, Q: mul(mul(top.Q, yaw(o.turn * PI * mix(k, e, .35))), roll(Math.sin(k * PI) * o.tip)), spin: k, k} }
const pk = (() => { const u = uLip(S.park.surf, 3.3, -4.75), f = S.park.surf(u, G.FOOT + 1), l = S.park.surf(u, G.LIP); const at = q => q < .3 ? lerp([f[0] - .1, f[1], f[2] + 1.6], f, q / .3) : S.park.surf(u, mix(G.FOOT + 1, G.LIP, (q - .3) / .7)); const out = nz([l[0] - f[0], 0, l[2] - f[2]]); return wallRide(at, q => { const a = at(cl(q - .012)), b = at(cl(q + .012)), t = nz(sub(b, a)); return nz([-out[0] * t[1], Math.hypot(t[0], t[2]), -out[2] * t[1]]) }) })();
const vt = (() => { const A = S.vert.arc, at = q => { const p = S.vert.wall(mix(-.9, A, q)); return [p[0], p[1], 0] }; return wallRide(at, q => { const a = at(cl(q - .012)), b = at(cl(q + .012)), t = nz(sub(b, a)); return [-t[1], t[0], 0] }) })();
const flat = (x, z, a) => ({p: [x, C, z], Q: yaw(a), mid: true});
const DO = [
  q => { const r = ride(bowlAt, cl(q, .005, .995), bowlSide); return r },
  /* ollie to boardslide down the rail */
  q => { const d = S.street.drop, mid = true; if (q < .20) return {p: [mix(-3.1, -2.35, q / .20), C, .35], Q: yaw(0), mid}; const on = S.street.rail(.02), off = S.street.rail(.97), lift = .008;
    if (q < .36) { const k = (q - .20) / .16; return {p: [mix(-2.35, on[0], k), mix(C, on[1] + lift, k) + Math.sin(k * PI) * .34, .35], Q: mul(yaw(ease(k) * PI / 2), pitch(Math.sin(cl(k * 1.6) * PI) * .55)), mid} }
    if (q < .74) { const k = (q - .36) / .38, r = S.street.rail(mix(.02, .97, k)); return {p: [r[0], r[1] + lift, .35], Q: mul(pitch(-.41), mul(yaw(PI / 2), roll(-.05))), mid} }
    if (q < .86) { const k = (q - .74) / .12; return {p: [mix(off[0], 2.75, k), mix(off[1] + lift, d + C, k * k) + .10 * Math.sin(k * PI), .35], Q: slerp(mul(pitch(-.41), yaw(PI / 2)), yaw(0), ease(k)), mid} }
    return {p: [mix(2.75, 3.5, (q - .86) / .14), d + C, .35], Q: yaw(0), mid} },
  q => air(pk, q, {up: .36, down: .80, h: 1.15, out: .25, turn: 3, tip: -.75}),
  q => air(vt, q, {up: .30, down: .80, h: 1.75, out: -.15, turn: 5, tip: -.55}),
  /* flat ground: up onto its edge, then upright on the tail and spinning */
  q => { const g = window.SKATE_GEAR.freestyle, hw = g.s.W / 2, hl = g.s.L / 2; if (q < .12) return flat(mix(-.5, 0, q / .12), 0, 0); 
    const edge = {p: [0, hw + .001, 0], Q: roll(-PI / 2), mid: true}; if (q < .26) { const k = ease((q - .12) / .14); return {p: lerp([0, C, 0], edge.p, k).map((c, i) => i === 1 ? c + Math.sin(k * PI) * .12 : c), Q: slerp(yaw(0), edge.Q, k), mid: true} } if (q < .40) return edge;
    const st = {p: [0, hl - .012, 0], Q: mul(yaw(.5), pitch(PI / 2))}; if (q < .54) { const k = ease((q - .40) / .14); return {p: lerp(edge.p, st.p, k).map((c, i) => i === 1 ? c + Math.sin(k * PI) * .15 : c), Q: slerp(edge.Q, st.Q, k), mid: true} }
    const k = (q - .54) / .46; return {p: st.p, Q: mul(yaw(.5 + ease(k) * 4 * PI), pitch(PI / 2)), mid: true} },
  /* a long slide through the hairpin */
  q => { const s = mix(-6.5, 5.2, q * .6 + ease(q) * .4), a = S.downhill.road(s - .05, .2), b = S.downhill.road(s + .05, .2), c = S.downhill.road(s, .4), p = S.downhill.road(s, mix(1.5, -.1, sm(0, .5, q)) + .7 * sm(.6, 1, q)); const t = sub(b, a), n = nz(cr(sub(c, S.downhill.road(s, .2)), t).map(v => v)); const up = n[1] < 0 ? n.map(v => -v) : n; const sl = sm(.12, .42, q) * (1 - sm(.80, 1, q)); return {p, Q: mul(face(t, up), yaw(sl * 1.28)), slide: sl, s} }
];
/* the poses are given for the board's center; put them where the wheels touch */
const TRICK = [['', 'Carve'], ['Kickflip', 'Boardslide'], ['Varial flip', '540'], ['360 flip', '900'], ['Heelflip', 'Truckstand'], ['Kickflip', 'Heelside slide']];
const FLIP = [[-1, 0], [1, 0], [1, 1], [1, 2], [-1, 0], [1, 0]]; /* turns around the long axis, half turns flat */
const HERO = {p: [-0.859, 1.850, 4.484], Q: mul(yaw(-.38), mul(pitch(.52), roll(-1.25)))};

const turned = (Q, v) => { const [x, y, z, w] = Q, u = [x, y, z], a = cr(u, v), d = cr(u, a); return v.map((c, i) => c + 2 * (w * a[i] + d[i])) };
/* where the middle of the board is. "mid" poses already say so */
const DOC = DO.map(f => q => { const r = f(q); if (r.mid) return r; const o = turned(r.Q0 || r.Q, [0, C, 0]); return {...r, p: r.p.map((c, i) => c + o[i])} });
function board(t) { const k = Math.min(5, Math.floor(t)), u = t - k; if (u < AIR) { const e = u / AIR, a = k ? DOC[k - 1](1) : HERO, b = DOC[k](0), f = FLIP[k], m = k ? sm(.04, .96, e) : ease(e); const h = k ? 1.25 : .15; const p = lerp(a.p, b.p, k ? mix(e, m, .6) : m); if (k && b.p[1] > a.p[1]) p[1] = mix(a.p[1], b.p[1], sm(0, .40, e)); /* stay ahead of concrete that is rising */ p[1] += 4 * e * (1 - e) * h; let Q = slerp(a.Q, b.Q, m); if (k) { Q = mul(Q, mul(yaw(f[1] * PI * 2 * sm(.05, .9, e)), roll(f[0] * 2 * PI * sm(.05, .9, e)))); Q = mul(Q, pitch(.5 * Math.sin(sm(0, .55, e) * PI))) } return {p, Q, k, air: e, m: k ? sm(.10, .74, e) : 1} }
  const q = (u - AIR) / (1 - AIR), r = DOC[k](cl(q)); return {...r, k, q, m: 1} }

/* ---------- camera: yaw, pitch, distance, how closely it follows the board, and the spot it looks at otherwise ---------- */
const KEYS = [
  [0, -22, 30, 7.4, 0, [.5, -.9, 0]], [.34, -10, 32, 6.0, .5, [1.0, -1.0, 0]], [.66, -8, 22, 2.9, .92, [0, -1, 0]], [.96, -22, 24, 3.8, .85, [1, -1, -1]],
  [1.30, 24, 30, 7.7, .18, [1.6, -1.1, .6]], [1.56, 6, 7, 3.0, .93, [0, 0, 0]], [1.76, -16, -4, 2.3, .97, [0, -.3, .3]], [1.96, 14, 14, 3.6, .85, [2.4, -1, 0]],
  [2.30, -8, 33, 9.2, .2, [.4, -1.3, .2]], [2.54, -20, 20, 3.9, .88, [3, -.6, -3]], [2.66, -16, 5, 3.3, .72, [3.2, .35, -4.2]], [2.96, -12, 24, 4.6, .8, [2, -1, -2]],
  [3.30, 5, 21, 8.6, .16, [0, -2.2, 0]], [3.54, -14, 12, 4.2, .85, [3, -.6, 0]], [3.68, -44, 7, 3.7, .70, [4.4, -.5, 0]], [3.96, -6, 16, 5.0, .75, [2, -2, 0]],
  [4.14, -10, 20, 5.2, .95, [0, 0, 0]], [4.30, -10, 27, 4.1, .72, [0, 0, .5]], [4.56, -20, 11, 1.95, .92, [0, .1, 0]], [4.7, -24, 9, 2.0, .88, [0, .32, 0]], [4.97, -12, 12, 2.4, .85, [0, .3, 0]],
  [5.30, 6, 33, 9.8, .3, [0, 0, -1.6]], [5.55, 24, 20, 4.0, .9, [0, .2, 0]], [5.75, 8, 15, 2.9, .94, [0, .2, 0]], [6, -4, 22, 4.6, .85, [1, .1, -.5]]
];
function camera(t, b, phone) { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const K = j => KEYS[cl(j, 0, KEYS.length - 1)], a = K(i), c = K(i + 1), u = cl((t - a[0]) / (c[0] - a[0])); const h = (f) => { const p0 = f(a), p1 = f(c), d0 = i ? (f(c) - f(K(i - 1))) / (c[0] - K(i - 1)[0]) : 0, d1 = i < KEYS.length - 2 ? (f(K(i + 2)) - f(a)) / (K(i + 2)[0] - a[0]) : 0, w = c[0] - a[0], q = .6; const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * w * d0 * q + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * w * d1 * q };
  const f = cl(h(k => k[4])), at = [0, 1, 2].map(x => mix(h(k => k[5][x]), b.p[x], f)); return {yaw: h(k => k[1]) * D, pitch: h(k => k[2]) * D, dist: h(k => k[3]) * (phone ? mix(1.32, .72, sm(.4, .85, f)) : 1), at} }
const GEAR = ['bowl', 'street', 'park', 'park', 'freestyle', 'downhill'];
return {board, camera, mul, yaw, roll, pitch, TRICK, GEAR, AIR, C, sm, cl, mix};
})();

/* Every sport signs the water. For each one: the line it leaves, how the rider moves, what the wake does, and where the camera stands.
   The camera stands where a boat would be and looks back, so no boat is ever in the picture and any maker's could be at the other end of the rope.
   path(s) is where the rider is after s meters. The line on the water is the same path, read backwards. */
(() => {
const {mixn, clamp, sm} = window.WAKE_KIT, {solve, POSE, mix, flow} = window.WAKE_BODY, TAU = Math.PI * 2, G = 9.81, SLOW = .34;
/* word: what is written on the water · mph: real boat speed
   tr waves that follow the boat · va height of the wake arms · tan how fast they spread · sI, sO inner and outer steepness · surf 1 leans everything to one side · crest white water on the arms
   cam [turn, tilt, distance, x, y, z, lens], from the rider, and the same for phones · follow: how much the camera moves sideways with the rider */
const S = [
  {key: 'surf', word: 'WAKE SURF', mph: 11, tr: .10, va: .86, tan: .12, w0: 1.0, vl: 55, sI: .95, sO: 1.5, surf: 1, crest: 0, rip: .4, cam: [40, 12, 7.2, -.7, .55, .4, 34], ph: [60, 15, 11.5, 1.0, .4, .2, 38], follow: .3, pf: .9, off: -1.9, side: -0.75, size: 0.60},
  {key: 'foil', word: 'FOIL', mph: 12, tr: .26, va: .20, tan: .19, w0: 1.15, vl: 26, sI: .6, sO: 1.1, surf: 0, crest: 0, rip: .35, cam: [50, 12, 7.6, -1.5, .5, 0, 34], ph: [70, 15, 11.5, -.4, .4, 0, 38], follow: 0.7, off: 4, side: -1.8, size: 0.66},
  {key: 'trick', word: 'TRICKS', mph: 18, tr: .03, va: .16, tan: .10, w0: 1.1, vl: 60, sI: .4, sO: .9, surf: 0, crest: .1, rip: .5, cam: [54, 21, 9.6, -2.0, .1, 0, 36], ph: [76, 25, 12.5, -2.2, .2, 0, 40], follow: 0.6, off: 4.4, side: -1.3, size: 0.7},
  {key: 'wakeboard', word: 'WAKEBOARD', mph: 23, tr: .03, va: .44, tan: .085, w0: 1.15, vl: 60, sI: .42, sO: 1.15, surf: 0, crest: .28, rip: .6, cam: [58, 17, 14, -2.6, .9, 0, 38], ph: [80, 24, 18, -3.4, .5, 0, 46], follow: 0.62, pf: .75, off: 7, side: -1.8, size: 0.7},
  {key: 'slalom', word: 'SLALOM', mph: 36, tr: 0, va: .10, tan: .06, w0: .95, vl: 60, sI: .34, sO: .7, surf: 0, crest: .2, rip: .7, cam: [60, 21, 20, -5, -.6, 0, 40], ph: [84, 32, 32, -7, 0, 0, 48], follow: 0.6, pf: 0.75, off: 13, side: -2.4, size: 0.62},
  {key: 'jump', word: 'JUMP', mph: 35, tr: 0, va: .10, tan: .06, w0: .95, vl: 60, sI: .34, sO: .7, surf: 0, crest: .2, rip: .7, cam: [56, 10, 15, -2.6, 1.3, 0, 38], ph: [78, 14, 22, -3.6, 1.2, 0, 46], follow: 0.86, off: 8, side: 3.4, size: .56},
  {key: 'show', word: 'SHOW SKI', mph: 24, tr: .03, va: .22, tan: .10, w0: 1.1, vl: 60, sI: .4, sO: .9, surf: 0, crest: .2, rip: .6, cam: [50, 8, 16, -.8, 2.3, 0, 34], ph: [68, 10, 21, -1.2, 2.0, 0, 38], follow: 0, off: 13, side: 3.2, size: 0.56},
  {key: 'barefoot', word: 'BAREFOOT', mph: 43, tr: 0, va: .12, tan: .06, w0: .95, vl: 60, sI: .3, sO: .6, surf: 0, crest: .2, rip: .8, cam: [52, 13, 8.2, -1.2, .4, 0, 36], ph: [74, 17, 10, -1.6, .2, 0, 40], follow: 0.8, off: 5.5, side: 1.0, size: 0.56},
  {key: 'dock', word: 'BOAT SHOWS', mph: 0, tr: 0, va: 0, tan: .1, w0: 1, vl: 60, sI: .5, sO: 1, surf: 0, crest: 0, rip: .05, cam: [-24, 7, 3.2, .3, .1, 0, 34], ph: [-24, 9, 4.4, .2, .1, 0, 38], follow: 0, off: 0, side: 0, size: .7}
];
/* the first picture: the handle floating on still water */
const OPEN = {mph: 0, tr: 0, va: 0, tan: .1, w0: 1, vl: 60, sI: .5, sO: 1, surf: 0, crest: 0, rip: .05, cam: [-24, 7, 3.2, .3, .1, 0, 34], ph: [-24, 9, 4.4, .2, .1, 0, 38]};
const NUM = ['mph', 'tr', 'va', 'tan', 'w0', 'vl', 'sI', 'sO', 'surf', 'crest', 'rip'], RX = -26;
const hold = p => { const i = Math.min(S.length - 1, Math.floor(p)), f = p - i; return i + sm((f - .34) / .40) };
/* the same water as in water.js, for standing things on it */
function height(q, x, z) { const d = Math.max(0, -x); let h = q.tr * Math.cos(q.k * (d - q.d1)) * Math.exp(-d / 26) * Math.exp(-((z / (1.9 + .2 * d)) ** 2)); const side = mixn(1, z < 0 ? 1.9 : .22, q.surf), a = Math.abs(z) - (q.w0 + q.tan * d), I = q.sI * mixn(1, .8, q.surf * (z < 0)), O = q.sO;
  let c = a < 0 ? Math.exp(-a * a / I / I) : Math.exp(-a * a / O / O); c -= .42 * Math.exp(-(((a + 2.1 * I) / (1.5 * I)) ** 2)); return h + q.va * side * c * sm((d + .3) / 3) * Math.exp(-d / q.vl) }
/* a curve through [distance, value] points, level at each one */
const keys = (K, s) => { let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; return mixn(a[1], b[1], sm((s - a[0]) / (b[0] - a[0]))) };
const wrap = (s, n) => ((s % n) + n) % n;

/* ---------- the lines. Each returns z (sideways), y (off the water), l and r (how far the line spreads to each side), k (how white) ---------- */
const zw = q => q.w0 + q.tan * -RX;
const JUMP = {per: 168, lip: 74, fly: 42, top: 5.2, z: -7.5};
const bump = (t, a, b) => sm((t - a) / (b - a)), hump = (t, a, b, c, d) => bump(t, a, b) * (1 - bump(t, c, d));
const LINE = {
  /* pump along the face, climb to the lip, snap, drop, spin */
  surf: s => { const t = wrap(s, 28), up = hump(t, 9.5, 12.5, 13, 16), spin = bump(t, 18, 23.5); return {z: -3.15 + Math.sin(s * .9) * .16 * (1 - up) - up * 1.15 + hump(t, 7, 9, 9.5, 11.5) * .45, y: 0, t, up, spin, l: .15 + hump(t, 12, 13, 13.2, 15) * .8 + hump(t, 18, 20, 21.5, 24) * .3, r: .15 + hump(t, 18, 20, 21.5, 24) * .3, k: .85, name: t > 12 && t < 15 ? 'Lip snap' : t > 18 && t < 23.5 ? '360' : ''} },
  foil: s => ({z: Math.sin(s * .115) * 3.2, y: 0, l: .05, r: .05, k: .55, bend: -Math.sin(s * .115)}),
  /* a hands 360, a wake flip, a toe hold 360, a reverse */
  trick: s => { const n = 13, i = wrap(Math.floor(s / n), 4), t = wrap(s, n) / n, turn = [bump(t, .26, .80), 0, bump(t, .34, .82), -bump(t, .26, .80)][i], yaw = turn * TAU, air = i === 1 ? clamp((t - .24) / .50) : 0, y = i === 1 ? Math.sin(air * Math.PI) * 1.55 : 0, w = .13 + .60 * Math.abs(Math.sin(yaw)) + (i === 1 ? hump(t, .74, .76, .78, .95) * .9 : 0); return {z: Math.sin(s * .105) * 1.3, y, i, t, yaw, air, l: w, r: w, k: y > .06 ? 0 : 1, name: i === 1 ? (t > .24 && t < .8 ? 'Wake flip' : '') : i === 2 ? (t > .12 && t < .92 ? 'Toe hold 360' : '') : t > .24 && t < .84 ? ['360', '', '', 'Reverse 360'][i] : ''} },
  wakeboard: (s, q) => { const A = 7.6, per = 72, ph = s / per * TAU, z = A * Math.cos(ph), v = -Math.sin(ph), w = zw(q) + .2, out = Math.abs(z) > w, dir = Math.sign(v) || 1, u = clamp((w + z * dir) / 2 / w), up = out ? 0 : Math.sin(u * Math.PI), away = z * v > 0, land = out && away ? Math.exp(-(Math.abs(z) - w) / 1.0) : 0, dig = out && !away ? sm(1 - (Math.abs(z) - w) / 3.5) : 0, turn = Math.pow(Math.abs(Math.cos(ph)), 6), o = .18 + land * 1.5 + dig * .9 + turn * .7, kind = dir > 0 ? 2 : wrap(Math.floor(s / per), 2);
    return {z, y: up * [3.0, 2.8, 2.6][kind], u: out ? -1 : u, dir, kind, ph, land, dig, l: z < 0 ? o : .16 + land * .8, r: z > 0 ? o : .16 + land * .8, k: up > .10 ? 0 : 1, name: up > .12 ? ['Raley', 'Tantrum', 'Indy grab'][kind] : ''} },
  slalom: s => { const A = 11.4, ph = s / 60 * TAU, z = A * (Math.cos(ph) * 1.06 - Math.cos(3 * ph) * .06), late = Math.cos(ph - .42), o = .22 + 3.6 * Math.pow(Math.abs(late), 5), i = .20; return {z, y: 0, ph, l: late < 0 ? o : i, r: late > 0 ? o : i, k: 1} },
  jump: s => { const t = wrap(s, JUMP.per), J = JUMP, z = keys([[0, 1.5], [36, 11.5], [J.lip, J.z], [J.lip + J.fly, J.z - 2.5], [150, 1.5], [J.per, 1.5]], t), f = (t - J.lip) / J.fly, on = clamp((t - J.lip + 6.2) / 6.2), y = f >= 0 && f < 1 ? 1.68 * (1 - f) + J.top * 4 * f * (1 - f) : t < J.lip && t > J.lip - 6.2 ? on * 1.68 : 0, land = f >= 1 ? Math.exp(-(t - J.lip - J.fly) / 5) : 0, cut = t < J.lip - 6 ? sm((t - 30) / 12) * sm((J.lip - t) / 20) : 0; return {z, y, t, f, on, l: .32 + land * 2.4 + cut * .3, r: .32 + land * 2.4 + cut * 2.6, k: y > .02 ? 0 : 1, name: ''} },
  show: s => ({z: 0, y: 0, l: .20, r: .20, k: .9}),
  barefoot: s => { const t = wrap(s, 96), one = hump(t, 26, 31, 48, 53), down = hump(t, 60, 65, 81, 87), spin = bump(t, 66, 81) * TAU, o = .36 + down * (.45 + .35 * Math.abs(Math.sin(spin))); return {z: 2.6 + Math.sin(s * .05) * .5, y: 0, t, one, down, spin, l: o, r: o, k: 1, name: one > .5 ? 'One foot' : down > .5 ? 'Tumble turn' : ''} }
};
const COPIES = {show: [-1.26, -.42, .42, 1.26], barefoot: [-.15, .15]};

/* p runs from 0 (wake surf) to 8 (boat shows). lead runs 0 to 1 from the first picture to the first sport. s is how far this rider has gone. */
function scene(p, time, dist, narrow, aspect, lead = 1, s = dist) {
  const h = hold(p), i = Math.min(S.length - 2, Math.floor(h)), f = h - i, L = sm((lead - .25) / .75), near = S[Math.round(h)], q = {};
  for (const k of NUM) q[k] = mixn(OPEN[k], mixn(S[i][k], S[i + 1][k], f), L);
  const U = q.mph * .44704, speed = near.mph * .44704; q.k = G / Math.max(9, U * U); q.d1 = .33 * TAU / q.k;
  const w = (1 - sm((Math.abs(h - S.indexOf(near)) - .03) / .46)) * sm((lead - .42) / .40), sink = -(1 - w) * 2.2, rigs = [], people = [], ropes = [], spray = [], trails = [];
  let P = {z: 0, y: 0, name: ''}, x = RX;
  const drops = (at, v, k, spread, life, wide, long) => { if (spray.length < 8) spray.push({at, v, k: k * w, spread, life, wide, long}) };
  const handle = (at, k = 1) => { const far = [5, 2.0, 0], D = Math.hypot(far[0] - at[0], far[1] - at[1], far[2] - at[2]), d = far.map((v, j) => (v - at[j]) / D); rigs.push({key: 'handle', pos: at, yaw: -Math.atan2(d[2], d[0]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2]))}); ropes.push({a: at.map((v, j) => v + d[j] * .46), b: far, sag: .02, k: w * k}) };
  if (w > .005 && LINE[near.key]) {
    const line = LINE[near.key]; P = line(s, q); const e = .3, dz = (line(s + e, q).z - line(s - e, q).z) / 2 / e, yaw = -Math.atan(dz), ground = height(q, x, P.z);
    /* the line it leaves behind */
    const N = 260, LEN = 62, pts = []; for (let n = 0; n < N; n++) { const d = Math.pow(n / (N - 1), 1.5) * LEN, a = line(s - d, q); pts.push([x - d, a.z, a.l, a.r, a.k * w, d, s - d]) }
    for (const c of COPIES[near.key] || [0]) trails.push({pts, off: c});
    /* set a board and its rider on the water, in the air or upside down. c is the height they turn around */
    const place = (y, Yaw, roll, pitch, c) => { const [cx, sx, cz, sz, cy, sy] = [Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch), Math.cos(Yaw), Math.sin(Yaw)], turn = v => { v = [v[0], v[1] * cx - v[2] * sx, v[1] * sx + v[2] * cx]; v = [v[0] * cz - v[1] * sz, v[0] * sz + v[1] * cz, v[2]]; return [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy] }, d = c ? turn([0, c, 0]) : [0, 0, 0], pos = [x - d[0], y + sink + c - d[1], P.z - d[2]]; return {pos, yaw: Yaw, roll, pitch, to: v => { const k = turn(v); return [pos[0] + k[0], pos[1] + k[1], pos[2] + k[2]] }} };
    const half = (a, b, t = .5) => a.map((v, j) => mixn(v, b[j], t));
    /* hold: which hand the rope is in. 0 left, 1 right, .5 both, or a point */
    const put = (key, M, pose, hold = .5, look = {}) => { const b = solve(pose); if (key) rigs.push({key, ...M}); people.push({...M, bones: b.bones, skin: .125, ...look}); if (hold !== null) handle(Array.isArray(hold) ? M.to(hold) : half(M.to(b.hands[0]), M.to(b.hands[1]), hold)); return b };
    /* while spinning, the handle stays toward the boat: each hand takes it when it comes past, and lets go behind the other side */
    const spinHands = (pose, a, far, h, amt = 1) => { const c = Math.cos(a), n = Math.sin(a), H = [far * c, h, far * n], wl = sm((-n + .62) / .60), wr = sm((n + .62) / .60), o = {...pose}, free = [[.02, 1.0, -.52], [.02, 1.0, .52]]; o.hands = [wl, wr].map((w, j) => half(pose.hands[j], half(free[j], [H[0], H[1], H[2] + (j ? .05 : -.05) * c], w), amt)); return [o, wr / (wl + wr)] };
    const n1 = v => Math.sign(v);
    switch (near.key) {
      case 'surf': { const slope = Math.atan((height(q, x, P.z + .2) - height(q, x, P.z - .2)) / .4), pump = .5 + .5 * Math.sin(s * 1.8), snap = hump(P.t, 11.6, 13.0, 13.4, 15.6), wind = hump(P.t, 16.8, 18.6, 22, 24.4), spin = P.spin * TAU; let pose = mix(POSE.sfLow, POSE.sfHigh, pump * .8); pose = mix(pose, POSE.sfSnap, snap); pose = mix(pose, POSE.sfSpin, wind);
        put('surf', place(ground + .03, yaw * .7 + hump(P.t, 9.5, 11.5, 12.4, 13.6) * .75 - snap * .75 + spin, -slope * .7 + dz * .5, .04 + hump(P.t, 9.5, 11.5, 12.6, 14) * .22, 0), pose, null);
        drops([x - .65, ground + .04, P.z], [-.4, 1.1, -.6], .35, .6, .5, .2, .2); drops([x - .5, ground + .1, P.z - .1], [-1.0, 2.6, -1.8], snap, 1.3, .8, .25, .4); drops([x, ground + .05, P.z], [-.4, .9, .6], wind * .7, 1.0, .45, .5, .7); break }
      case 'foil': { const f = Math.sin(s * 1.25), lift = .5 + .5 * f, pose = mix(POSE.flLow, POSE.flHigh, .5 - .5 * Math.sin(s * 1.25 + 1.1)); put('foil', place(ground + .44 + lift * .20, yaw, P.bend * .42, .05 + Math.cos(s * 1.25) * .10, 0), pose, null); drops([x - .16, ground + .01, P.z], [-.2, .9, 0], .16, .35, .4, .03, .05); break }
      case 'trick': { const r = Math.abs(Math.sin(P.yaw)), on = ground + P.y + .02; let pose = POSE.trRide, hold = .5, M;
        if (P.i === 1) { pose = flow([[0, 'trRide'], [.18, 'trTuck'], [.26, 'trRide'], [.40, 'trTuck'], [.64, 'trTuck'], [.76, 'trTuck'], [1, 'trRide']], P.t); M = place(on, yaw, 0, sm((P.air - .04) / .92) * TAU + .05, P.y > .02 ? .62 * sm(P.air * 8) * sm((1 - P.air) * 8) : 0) }
        else if (P.i === 2) { const toe = hump(P.t, .04, .20, .88, 1), c = Math.cos(P.yaw), n = Math.sin(P.yaw), foot = [.66 * c, .72, .66 * n + .05], T = {...POSE.trToe, feet: [[0, .05, 0], foot], toe: [[1, 0, 0], [.35 * c, .9, .35 * n]], knee: [[1, .3, -.12], [c, .4, n + .1]], spine: [-.12 * c, 1, -.12 * n]}; pose = mix(POSE.trRide, T, toe); M = place(on, yaw + P.yaw, 0, .05, 0); const b = put('trick', M, pose, null), h = half(M.to(b.hands[0]), M.to(b.hands[1])), at = M.to([foot[0] + .10 * c, foot[1] + .05, foot[2] + .10 * n]); handle(half(h, at, sm((toe - .35) / .5))); if (P.y < .06) drops([x, .05, P.z], [1.0 * r - .3, .9 + r * 1.2, 0], .4 + .5 * r, .8, .55, .3, .7 + r * .4); break }
        else { [pose, hold] = spinHands(mix(POSE.trRide, POSE.trTuck, hump(P.t, .1, .25, .75, .95) * .30), P.yaw, .34, .78, hump(P.t, .1, .25, .82, .95)); M = place(on, yaw + P.yaw, 0, .05, 0) }
        put('trick', M, pose, hold); if (P.y < .06) drops([x, .05, P.z], [1.0 * r - .3, .9 + r * 1.2, 0], .4 + .5 * r, .8, .55, .3, .7 + r * .4); break }
      case 'wakeboard': { const lean = -Math.cos(P.ph - .30) * .70, up = P.u >= 0, u = P.u, kind = P.kind; let pose, Yaw = yaw * .9, roll = lean, pitch = .05, c = 0, hold = .5;
        if (!up) { const cut = Math.max(P.dig, .35 * Math.abs(Math.cos(P.ph))); pose = mix(mix(POSE.wbRide, POSE.wbCut, cut), POSE.wbTuck, P.land) }
        else if (kind === 0) { const f = hump(u, .06, .42, .62, .90); pose = flow([[0, 'wbCut'], [.14, 'wbCut'], [.40, 'wbRaley'], [.64, 'wbRaley'], [.86, 'wbTuck'], [1, 'wbTuck']], u); Yaw = mixn(Yaw, Math.PI / 2, f); roll = mixn(lean, 1.28, f); c = 1.0 * f }
        else if (kind === 1) { pose = flow([[0, 'wbCut'], [.12, 'wbRide'], [.34, 'wbTuck'], [.76, 'wbTuck'], [1, 'wbTuck']], u); pitch = sm((u - .08) / .80) * TAU; roll = lean * (1 - hump(u, .05, .2, .8, .95)); c = .62 * hump(u, .02, .14, .86, .98) }
        else { const f = hump(u, .14, .36, .66, .86); pose = flow([[0, 'wbCut'], [.12, 'wbRide'], [.36, 'wbGrab'], [.66, 'wbGrab'], [.86, 'wbTuck'], [1, 'wbTuck']], u); Yaw += f * .45; roll = lean * (1 - f) - f * .30; pitch = f * .22; hold = .5 - .5 * f }
        const M = place(ground + P.y + .04, Yaw, roll, pitch, c); put('wakeboard', M, pose, hold);
        if (!up) { const n = n1(P.z), e = Math.abs(lean); drops([x - .5, .06, P.z], [-.6, 1.7, n * 3.2 * e], .4 + P.dig * .6, .9, .8, .25, .5); drops([x - .2, .06, P.z], [-.4, 3.0, n * 1.0], P.land, 1.6, .9, .5, .9) } else drops([M.pos[0] - .3, M.pos[1], M.pos[2]], [-.4, .3, 0], .5 * (1 - u), .7, .6, .5, .8); break }
      case 'slalom': { const c = Math.cos(P.ph), n = n1(c), a = Math.abs(c), h = wrap(P.ph + Math.PI / 2, Math.PI) - Math.PI / 2, reach = n > 0 ? 'slReachR' : 'slReachL', lean = -1.12 * Math.cos(P.ph - .60);
        /* h is 0 at the buoy. Let go before it, ski the hand back after it, then lean against the boat until the edge change */
        const free = hump(h, -.95, -.45, .10, .55), pull = hump(h, .25, .75, 1.35, 1.57) + (h < -1.2 ? 1 - bump(h, -1.57, -1.2) : 0) * 0; let pose = mix(POSE.slEdge, POSE.slPull, Math.max(pull, h > 1.2 ? 1 - bump(h, 1.2, 1.57) : 0)); pose = mix(pose, POSE[reach], free);
        put('slalom', place(.03, yaw * .95 + Math.sin(P.ph) * c * -.25, lean, .10, 0), pose, mixn(.5, n > 0 ? 0 : 1, sm(free * 2)));
        drops([x - .5, .04, P.z], [-1.2, 2.7 * a + .4, n * 4.6 * a], 1, 1.0 * a + .4, .95, .15, .9); drops([x - .2, .04, P.z], [-.8, 1.7 * a + .3, n * 5.8 * a], 1, .7 * a + .3, .8, .15, .7); drops([x - .7, .04, P.z], [-1.6, 3.6 * a, n * 3.2 * a], a, .9 * a + .3, 1.05, .15, 1.2); drops([x - 1.0, .04, P.z], [-2.0, 2.2 * a, n * 5.2 * a], a, 1.2, 1.1, .3, 1.6);
        const n0 = Math.round(s / 30); for (let j = n0 - 2; j <= n0 + 1; j++) { const bx = x - (s - j * 30); if (bx > -78 && bx < 6) { rigs.push({key: 'buoy', pos: [bx, .02 + sink * .4, (j % 2 ? -1 : 1) * 10.6]}); for (const m of [-1, 1]) rigs.push({key: 'gate', pos: [bx, .02 + sink * .4, m * 1.9]}) } } break }
      case 'jump': { const J = JUMP, t = P.t, fly = P.f >= 0 && P.f < 1, L0 = J.lip, L1 = L0 + J.fly; const pose = flow([[0, 'trRideP'], [10, 'jpCut'], [L0 - 14, 'jpCut'], [L0 - 6, 'jpRamp'], [L0 - 2, 'jpRamp'], [L0 + 6, 'jpFly'], [L1 - 9, 'jpFly'], [L1 - 1, 'jpLand0'], [L1 + 5, 'jpLand'], [L1 + 20, 'trRideP'], [J.per, 'trRideP']].map(([a, k]) => [a, k === 'trRideP' ? 'shBase' : k === 'jpLand0' ? 'jpRamp' : k]), t);
        const airy = fly ? hump(P.f, .02, .16, .80, .98) : 0, M = place(P.y + .03, yaw * (1 - airy), clamp(dz * 1.5, -.62, .62) * (P.f < 0 ? 1 - sm((t - L0 + 11) / 5) : sm((P.f - 1) / .12)), P.f < 0 ? .27 * sm(P.on * 3) : fly ? mixn(.27, -.10, sm(P.f / .18)) * (1 - sm((P.f - .8) / .2)) : 0, 0), b = put(null, M, pose, .5 - .5 * airy, {helm: 1});
        for (const g of [-1, 1]) { const at = M.to([-.02, .01, g * mixn(.13, .20, airy)]); rigs.push({key: 'jumpski', pos: at, yaw: M.yaw - g * airy * .22, roll: M.roll + g * airy * .12, pitch: M.pitch + airy * .50 + .04}) }
        if (P.y < .02) { const c = P.r - .3; drops([x - .7, .04, P.z], [-1.2, 1.2 + c, 1.4 * c + .4], 1, .5 + c * .5, .85, .5, 1); drops([x - .3, .04, P.z], [-.5, 3.4, 0], P.l > .8 ? 1 : 0, 2.2, 1.0, .8, 1) }
        const near0 = s - wrap(s, JUMP.per) + JUMP.lip; for (const j of [near0, near0 - JUMP.per, near0 + JUMP.per]) { const rx = x - (s - j); if (rx > -84 && rx < 60) rigs.push({key: 'ramp', pos: [rx, sink * .9, JUMP.z]}) } break }
      case 'show': { const W = .84, sway = Math.sin(time * .7) * .012, tones = [.10, .16, .06, .13, .17, .08, .14, .05, .15, .12]; let id = 0, floor = .04 + sink;
        for (let tier = 0; tier < 4; tier++) { let top = 0; for (let j = 0; j < 4 - tier; j++) { const z = (j - (3 - tier) / 2) * W, give = Math.sin(time * 1.5 + j * 1.7 + tier) * .5 + .5, wave = wrap(time * .16, 1), pose = tier === 0 ? mix(POSE.shBase, POSE.jpRamp, give * .05) : tier === 3 ? mix(POSE.shTopLow, POSE.shTop, hump(wave, .05, .22, .86, .98)) : mix(POSE.shUp, POSE.shTopLow, give * .06), b = solve(pose), size = tier > 1 ? .95 : 1, pos = [x + (tier ? -.10 : 0) + sway * tier, floor, z + sway * tier]; people.push({pos, yaw: 0, roll: 0, pitch: 0, bones: b.bones, skin: tones[id++], size}); top = b.shoulders[0][1] * size; if (!tier) { handle([pos[0] + b.hands[0][0], pos[1] + b.hands[0][1], z]); for (const g of [-1, 1]) rigs.push({key: 'showski', pos: [x + .06, floor, z + g * .13], pitch: .02}) } } floor += top + .045 }
        drops([x - .75, .05, 0], [-.3, 1.0, 0], .9, .6, .55, 3.4, .5); break }
      case 'barefoot': { let pose = mix(POSE.bfTwo, POSE.bfOne, P.one), hold = .5; pose = mix(pose, POSE.bfTumble, P.down); if (P.down > .5) { const [o, h1] = spinHands(pose, P.spin, .30, .44, P.down); pose = {...o, elbow: [[0, -.6, -1], [0, -.6, 1]]}; hold = h1 } put(null, place(.02, P.spin, Math.sin(s * .4) * .03, 0, 0), pose, hold);
        const d = P.down; for (const n of [-1, 1]) { const f = (1 - d) * (n > 0 ? 1 - P.one : 1); drops([x + .38, .02, P.z + n * .13], [-.8, 2.7, n * 1.6], f, .55, .9, .05, .1); drops([x + .42, .02, P.z + n * .15], [.2, 1.6, n * 2.6], .9 * f, .45, .75, .04, .1); drops([x, .03, P.z + n * .2], [-.6, 1.9, n * 2.2], d, .9, .8, .3, .5) } break }
    }
  }
  /* the handle, floating, before the first sport and after the last */
  const still = Math.max(1 - sm((lead - .20) / .22), sm((h - 7.5) / .5));
  if (still > .002) { const y = .012 - (1 - still) * .4, bob = Math.sin(time * .9) * .006; rigs.push({key: 'handle', pos: [RX - .1, y + bob, .05], yaw: -.18, roll: .04, pitch: 0}); ropes.push({a: [RX + .36, y + bob, .13], b: [RX + 2.4, y - .012, .85], c: [RX + 6.5, y - .012, -1.6], d: [RX + 60, y - .012, 2.5], sag: 0, k: still}) }
  while (spray.length < 4) spray.push({at: [0, 0, 0], v: [0, 0, 0], k: 0, spread: 0, life: 1});
  /* the camera */
  const key = narrow ? 'ph' : 'cam', c0 = S[i][key].map((v, j) => mixn(v, S[i + 1][key][j], f)), c = OPEN[key].map((v, j) => mixn(v, c0[j], L)), arc = Math.sin(f * Math.PI) * L + Math.sin(L * Math.PI) * .4, far = narrow ? Math.max(1, .5 / aspect) : Math.max(1, 1.5 / aspect), slide = k => narrow ? S[k].pf ?? S[k].follow : S[k].follow, fol = mixn(slide(i), slide(i + 1), f) * L;
  const flat = 1 - Math.max(1 - sm((lead - .30) / .3), sm((h - 7.35) / .4)), off = near.off, title = lead < .42;
  const cam = {yaw: c[0], pitch: c[1] + arc * 5, dist: c[2] * far * (1 + arc * .25), at: [RX + c[3], c[4] + (near.key === 'jump' ? P.y * .45 * w : 0), c[5] + P.z * fol * w], fov: c[6], word: [0, narrow ? .20 : .27], wmax: narrow ? .84 : .66, ox: narrow ? 0 : mixn(0, -.10, L), oy: narrow ? mixn(.02, .20, L) : mixn(-.04, near.key === 'show' ? .02 : .07, L)};
  return {cam, glow: 1, rip: q.rip, flow: U * SLOW * 1.6, word: title ? 'WAKE' : near.word, wordA: title ? 1 - sm((lead - .24) / .16) : near.key === 'dock' ? sm((h - 7.55) / .4) : sm((w - .2) / .7), side: near.side, size: near.size, flat: title || near.key === 'dock' ? 0 : 1, off, rigs, people, ropes, spray, trails, trick: w > .6 ? P.name || '' : '', key: near.key, mph: near.mph, h, U, speed,
    water: {uDist: dist % 4000, uTime: time * SLOW, uTr: [q.tr, q.k, 26, q.d1], uV: [q.w0, q.tan, q.va, q.vl], uS: [q.sI, q.sO, q.surf, q.surf], uF: [0, 0, q.crest, 0]}};
}
/* where each rider starts, and the moment to show when motion is turned off */
const START = {trick: 0, wakeboard: 6, slalom: 24, jump: 34, surf: 3, foil: 12, barefoot: 14}, STILL = {trick: 32, wakeboard: 18, slalom: 59, jump: 92, surf: 13, foil: 40, show: 40, barefoot: 40};
window.WAKE_SPORTS = {START, STILL, S, scene, SLOW, hold, RX};
})();

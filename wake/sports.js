/* Every sport signs the water. For each one: the line it leaves, how the rider moves, what the wake does, and where the camera stands.
   The camera stands where a boat would be and looks back, so no boat is ever in the picture and any maker's could be at the other end of the rope.
   path(s) is where the rider is after s meters. The line on the water is the same path, read backwards. */
(() => {
const {GRIP, mixn, clamp, sm} = window.WAKE_KIT, TAU = Math.PI * 2, G = 9.81, SLOW = .34;
/* word: what is written on the water · mph: real boat speed
   tr waves that follow the boat · va height of the wake arms · tan how fast they spread · sI, sO inner and outer steepness · surf 1 leans everything to one side · crest white water on the arms
   cam [turn, tilt, distance, x, y, z, lens], from the rider, and the same for phones · follow: how much the camera moves sideways with the rider */
const S = [
  {key: 'surf', word: 'WAKE SURF', mph: 11, tr: .10, va: .86, tan: .12, w0: 1.0, vl: 55, sI: .95, sO: 1.5, surf: 1, crest: 0, rip: .4, cam: [36, 13, 8.5, -.9, .3, .4, 34], ph: [60, 17, 14, .3, .3, .2, 38], follow: .3, off: -1.9, side: -0.75, size: 0.60},
  {key: 'foil', word: 'FOIL', mph: 12, tr: .26, va: .20, tan: .19, w0: 1.15, vl: 26, sI: .6, sO: 1.1, surf: 0, crest: 0, rip: .35, cam: [50, 14, 9.5, -2, .3, 0, 34], ph: [70, 17, 14.5, -.4, .2, 0, 38], follow: .5, off: 4, side: -1.6, size: 0.66},
  {key: 'trick', word: 'TRICKS', mph: 18, tr: .03, va: .16, tan: .10, w0: 1.1, vl: 60, sI: .4, sO: .9, surf: 0, crest: .1, rip: .5, cam: [54, 27, 13.5, -3, -.4, 0, 36], ph: [78, 30, 16, -3, 0, 0, 40], follow: .4, off: 4.6, side: -1.2, size: 0.7},
  {key: 'wakeboard', word: 'WAKEBOARD', mph: 23, tr: .03, va: .44, tan: .085, w0: 1.15, vl: 60, sI: .42, sO: 1.15, surf: 0, crest: .28, rip: .6, cam: [58, 23, 20, -4.5, 0, 0, 38], ph: [82, 30, 23, -5, 0, 0, 46], follow: .35, pf: .75, off: 7, side: -1.5, size: 0.74},
  {key: 'slalom', word: 'SLALOM', mph: 36, tr: 0, va: .10, tan: .06, w0: .95, vl: 60, sI: .34, sO: .7, surf: 0, crest: .2, rip: .7, cam: [60, 28, 28, -8, 0, 0, 40], ph: [86, 36, 44, -9, 0, 0, 48], follow: .12, pf: .45, off: 13, side: -2, size: 0.72},
  {key: 'jump', word: 'JUMP', mph: 35, tr: 0, va: .10, tan: .06, w0: .95, vl: 60, sI: .34, sO: .7, surf: 0, crest: .2, rip: .7, cam: [56, 13, 20, -4, 1.4, 0, 38], ph: [80, 18, 29, -5, 1.2, 0, 46], follow: .7, off: 7, side: 3.4, size: .56},
  {key: 'show', word: 'SHOW SKI', mph: 24, tr: .03, va: .22, tan: .10, w0: 1.1, vl: 60, sI: .4, sO: .9, surf: 0, crest: .2, rip: .6, cam: [52, 11, 19, -1.0, 2.0, 0, 34], ph: [70, 13, 24, -1.6, 1.8, 0, 38], follow: 0, off: 13, side: 4.5, size: 0.6},
  {key: 'barefoot', word: 'BAREFOOT', mph: 43, tr: 0, va: .12, tan: .06, w0: .95, vl: 60, sI: .3, sO: .6, surf: 0, crest: .2, rip: .8, cam: [52, 18, 10, -2.0, .1, 0, 36], ph: [76, 22, 13, -2.4, 0, 0, 40], follow: .5, off: 6, side: 2.0, size: 0.62},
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
const LINE = {
  surf: (s, q) => ({z: -3.25 + Math.sin(s * .30) * .38 + Math.sin(s * .13) * .15, y: 0, l: .16, r: .16, k: .8}),
  foil: s => ({z: Math.sin(s * .115) * 2.6, y: 0, l: .05, r: .05, k: .55}),
  trick: s => { const n = 11, i = Math.floor(s / n), f = (s - i * n) / n, t = sm((f - .16) / .70), turns = [1, -1, 1.5, -1][wrap(i, 4)], base = wrap(i, 4) === 3 ? .5 : 0, yaw = (base + turns * t) * TAU, hop = wrap(i, 4) === 2 ? Math.sin(t * Math.PI) * .75 : 0, w = .13 + .62 * Math.abs(Math.sin(yaw)); return {z: Math.sin(s * .105) * 1.5, y: hop, yaw, l: w, r: w, k: hop > .06 ? 0 : 1, name: t > .04 && t < .96 ? ['360', 'Reverse 360', '540 in the air', 'Reverse 360'][wrap(i, 4)] : ''} },
  wakeboard: (s, q) => { const A = 7.6, per = 72, ph = s / per * TAU, z = A * Math.cos(ph), v = -Math.sin(ph), w = zw(q) + .2, out = Math.abs(z) > w, u = clamp((w - z * Math.sign(v || 1) * -1) / 2 / w), up = out ? 0 : Math.sin(u * Math.PI), away = z * v > 0, land = out && away ? Math.exp(-(Math.abs(z) - w) / 1.0) : 0, dig = out && !away ? sm(1 - (Math.abs(z) - w) / 3.5) : 0, turn = Math.pow(Math.abs(Math.cos(ph)), 6), o = .18 + land * 1.3 + dig * .9 + turn * .7;
    return {z, y: up * 2.7, u: out ? -1 : u, dir: Math.sign(v) || 1, edge: -Math.sign(z) * sm((Math.abs(z) - w) / 2) * .6, l: z < 0 ? o : .16 + land * .8, r: z > 0 ? o : .16 + land * .8, k: up > .10 ? 0 : 1, name: up > .12 ? (v < 0 ? 'Back roll' : 'Wake to wake, 180') : ''} },
  slalom: s => { const A = 11.4, ph = s / 60 * TAU, z = A * (Math.cos(ph) * 1.06 - Math.cos(3 * ph) * .06), late = Math.cos(ph - .42), o = .22 + 3.6 * Math.pow(Math.abs(late), 5), i = .20; return {z, y: 0, ph, l: late < 0 ? o : i, r: late > 0 ? o : i, k: 1} },
  jump: s => { const t = wrap(s, JUMP.per), J = JUMP, z = keys([[0, 1.5], [36, 11.5], [J.lip, J.z], [J.lip + J.fly, J.z - 2.5], [150, 1.5], [J.per, 1.5]], t), f = (t - J.lip) / J.fly, on = clamp((t - J.lip + 6.2) / 6.2), y = f > 0 && f < 1 ? 1.68 * (1 - f) + J.top * 4 * f * (1 - f) : t < J.lip && t > J.lip - 6.2 ? on * 1.68 : 0, land = f >= 1 ? Math.exp(-(t - J.lip - J.fly) / 5) : 0, cut = t < J.lip - 6 ? sm((t - 30) / 12) * sm((J.lip - t) / 20) : 0; return {z, y, f, on, l: .32 + land * 2.4 + cut * .3, r: .32 + land * 2.4 + cut * 2.6, k: y > .02 ? 0 : 1, name: f > .05 && f < .95 ? 'In the air' : ''} },
  show: s => ({z: 0, y: 0, l: .20, r: .20, k: .9}),
  barefoot: s => ({z: 2.6 + Math.sin(s * .05) * .7, y: 0, l: .42, r: .42, k: 1})
};
const COPIES = {show: [-1.26, -.42, .42, 1.26], barefoot: [-.15, .15]};

/* p runs from 0 (wake surf) to 8 (boat shows). lead runs 0 to 1 from the first picture to the first sport. s is how far this rider has gone. */
function scene(p, time, dist, narrow, aspect, lead = 1, s = dist) {
  const h = hold(p), i = Math.min(S.length - 2, Math.floor(h)), f = h - i, L = sm((lead - .25) / .75), near = S[Math.round(h)], q = {};
  for (const k of NUM) q[k] = mixn(OPEN[k], mixn(S[i][k], S[i + 1][k], f), L);
  const U = q.mph * .44704, speed = near.mph * .44704; q.k = G / Math.max(9, U * U); q.d1 = .33 * TAU / q.k;
  const w = (1 - sm((Math.abs(h - S.indexOf(near)) - .03) / .46)) * sm((lead - .42) / .40), sink = -(1 - w) * 2.2, rigs = [], ropes = [], spray = [], trails = [];
  let P = {z: 0, y: 0, name: ''}, hand = [RX, 1, 0], x = RX;
  const drops = (at, v, k, spread, life, wide, long) => { if (spray.length < 8) spray.push({at, v, k: k * w, spread, life, wide, long}) };
  const handle = (at, k = 1) => { const far = [5, 2.0, 0], D = Math.hypot(far[0] - at[0], far[1] - at[1], far[2] - at[2]), d = far.map((v, j) => (v - at[j]) / D); rigs.push({key: 'handle', pos: at, yaw: -Math.atan2(d[2], d[0]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2]))}); ropes.push({a: at.map((v, j) => v + d[j] * .46), b: far, sag: .02, k: w * k}) };
  if (w > .005 && LINE[near.key]) {
    const line = LINE[near.key]; P = line(s, q); const e = .3, dz = (line(s + e, q).z - line(s - e, q).z) / 2 / e, yaw = -Math.atan(dz), ground = near.key === 'surf' || near.key === 'foil' ? height(q, x, P.z) : height(q, x, P.z) * (P.y > .02 ? 0 : 1);
    /* the line it leaves behind */
    const N = 260, LEN = 62, pts = []; for (let n = 0; n < N; n++) { const d = Math.pow(n / (N - 1), 1.5) * LEN, a = line(s - d, q); pts.push([x - d, a.z, a.l, a.r, a.k * w, d, s - d]) }
    for (const c of COPIES[near.key] || [0]) trails.push({pts, off: c});
    const g = GRIP[near.key] || GRIP.base, hold1 = (rig, y, Yaw, roll, pitch, G0 = g) => { /* where the hands end up once the rider leans and turns */
      const [cx, sx, cz, sz, cy, sy] = [Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch), Math.cos(Yaw), Math.sin(Yaw)]; let v = [G0[0], G0[1] * cx - G0[2] * sx, G0[1] * sx + G0[2] * cx]; v = [v[0] * cz - v[1] * sz, v[0] * sz + v[1] * cz, v[2]]; v = [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy]; return [x + v[0], y + v[1], P.z + v[2]] };
    const put = (key, y, Yaw, roll, pitch, rope = 1) => { rigs.push({key, pos: [x, y + sink, P.z], yaw: Yaw, roll, pitch}); if (rope) handle(hold1(key, y + sink, Yaw, roll, pitch)) };
    switch (near.key) {
      case 'surf': { const a = height(q, x, P.z + .2) - height(q, x, P.z - .2); put('surf', ground + .03, yaw * .8, -Math.atan(a / .4) * .75 + dz * .5, .05, 0); drops([x - .7, ground + .04, P.z], [-.4, 1.1, -.6], .35, .6, .5, .2, .2); break }
      case 'foil': put('foil', ground + .52 + Math.sin(time * .8) * .06, yaw, dz * .9, .04, 0); drops([x - .16, ground + .01, P.z], [-.2, .9, 0], .12, .35, .4, .03, .05); break;
      case 'trick': { const r = Math.abs(Math.sin(P.yaw)); put('trick', ground + P.y + .02, yaw + P.yaw, 0, .05 + (P.y > .05 ? 0 : .02)); if (P.y < .06) drops([x, .05, P.z], [1.0 * r - .3, .9 + r * 1.2, 0], .4 + .5 * r, .8, .55, .3, .7 + r * .4); break }
      case 'wakeboard': { const up = P.u >= 0, roll = up ? sm((P.u - .10) / .80) : 0, flip = up && P.dir < 0; put('wakeboard', ground + P.y + .04, yaw * .9 + (up && !flip ? roll * Math.PI : 0), flip ? -roll * TAU : P.edge, up ? .16 * Math.sin(P.u * Math.PI) : .05); if (!up) { const n = Math.sign(P.z); drops([x - .5, .06, P.z], [-.6, 1.6, n * 2.8 * Math.min(1, Math.abs(P.edge) * 2)], .8, .8, .75, .25, .5); drops([x - .2, .06, P.z], [-.4, 2.4, n * 1.2], (P.l + P.r - .4) * .6, 1.2, .8, .4, .8) } else drops([x - .3, P.y, P.z], [0, .1, 0], .16, .5, .5, .5, .8); break }
      case 'slalom': { const c = Math.cos(P.ph), lean = -(c * .92 + Math.sin(P.ph) * Math.abs(c) * .18), n = Math.sign(c), a = Math.abs(c); put('slalom', .03, yaw * .95, lean, .10); drops([x - .5, .04, P.z], [-1.2, 2.7 * a + .4, n * 4.6 * a], 1, 1.0 * a + .4, .95, .15, .9); drops([x - .2, .04, P.z], [-.8, 1.7 * a + .3, n * 5.8 * a], 1, .7 * a + .3, .8, .15, .7); drops([x - .7, .04, P.z], [-1.6, 3.6 * a, n * 3.2 * a], a, .9 * a + .3, 1.05, .15, 1.2);
        const n0 = Math.round(s / 30); for (let j = n0 - 2; j <= n0 + 1; j++) { const bx = x - (s - j * 30); if (bx > -78 && bx < 6) { rigs.push({key: 'buoy', pos: [bx, .02 + sink * .4, (j % 2 ? -1 : 1) * 10.6]}); for (const m of [-1, 1]) rigs.push({key: 'gate', pos: [bx, .02 + sink * .4, m * 1.9]}) } } break }
      case 'jump': { const fly = P.f > 0 && P.f < 1, up = P.f <= 0 && P.y > .02; put('jump', P.y + .03, yaw, P.y > .02 ? 0 : -dz * 1.1, fly ? mixn(.42, -.10, P.f) : up ? .26 : .05); if (P.y < .02) { const c = P.r - .3; drops([x - .7, .04, P.z], [-1.2, 1.2 + c, 1.2 * c + .4], 1, .5 + c * .5, .85, .5, 1); drops([x - .3, .04, P.z], [-.5, 3.2, 0], P.l > .8 ? 1 : 0, 2.0, 1.0, .8, 1) }
        const near0 = s - wrap(s, JUMP.per) + JUMP.lip; for (const j of [near0, near0 - JUMP.per, near0 + JUMP.per]) { const rx = x - (s - j); if (rx > -84 && rx < 60) rigs.push({key: 'ramp', pos: [rx, sink * .9, JUMP.z]}) } break }
      case 'show': { rigs.push({key: 'show', pos: [x, .04 + sink, 0], pitch: .02}); for (let j = 0; j < 4; j++) handle([x + GRIP.base[0], 1.14 + sink, (j - 1.5) * .84]); drops([x - .75, .05, 0], [-.3, 1.0, 0], .9, .6, .55, 3.4, .5); break }
      case 'barefoot': { put('foot', .02, 0, 0, 0); hand = [x, 1, P.z]; for (const n of [-1, 1]) { drops([x + .34, .02, P.z + n * .15], [-.6, 2.5, n * 1.6], 1, .55, .85, .05, .1); drops([x + .38, .02, P.z + n * .17], [.2, 1.5, n * 2.6], .9, .45, .7, .04, .1) } break }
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
  return {cam, glow: 1, rip: q.rip, flow: U * SLOW * 1.6, word: title ? 'WAKE' : near.word, wordA: title ? 1 - sm((lead - .24) / .16) : near.key === 'dock' ? sm((h - 7.55) / .4) : sm((w - .2) / .7), side: near.side, size: near.size, flat: title || near.key === 'dock' ? 0 : 1, off, rigs, ropes, spray, trails, trick: w > .6 ? P.name || '' : '', key: near.key, mph: near.mph, h, U, speed,
    water: {uDist: dist % 4000, uTime: time * SLOW, uTr: [q.tr, q.k, 26, q.d1], uV: [q.w0, q.tan, q.va, q.vl], uS: [q.sI, q.sO, q.surf, q.surf], uF: [0, 0, q.crest, 0]}};
}
/* where each rider starts, and the moment to show when motion is turned off */
const START = {trick: 2, wakeboard: 6, slalom: 24, jump: 34, surf: 10, foil: 12, barefoot: 10}, STILL = {trick: 36, wakeboard: 56, slalom: 86, jump: 90, surf: 40, foil: 40, show: 40, barefoot: 40};
window.WAKE_SPORTS = {START, STILL, S, scene, SLOW, hold, RX};
})();

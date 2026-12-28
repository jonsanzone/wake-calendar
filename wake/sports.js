/* Every sport signs the water. For each one: the wave it needs, the line its board leaves, and where the camera stands.
   No boat and no people are ever in the picture: the wave and the equipment are the show, so any maker's boat could have made it. */
(() => {
const {mixn, clamp, sm} = window.WAKE_KIT, TAU = Math.PI * 2, G = 9.81, SLOW = .34;
/* rx: how far behind the boat the board is, in meters · mph: real boat speed
   tr waves that follow the boat · va height of the wake · tan how fast it spreads · w0 half its width at the boat · vl how long it lasts
   sI, sO inner and outer steepness · surf 1 stacks everything on one side · crest white water on the lip · wash, ww the white water in the middle and its width
   lip how far the top throws over the face · brk where it starts to break · win back, front and half width of the water that is worked out in detail
   cam [turn, tilt, distance, x, y, z, lens], from the board, and the same for phones · follow: how much the camera moves sideways with the board */
const S = [
  {key: 'surf', word: 'WAKE SURF', rx: -4.7, mph: 11, tr: .06, va: 1.18, tan: 0.2, w0: 1.15, vl: 8.5, sI: 1.0, sO: 1.7, surf: 1, crest: 0, wash: 0, ww: .85, lip: 0.42, brk: 7.0, rip: .30, back: 34, half: 9, cam: [58, 12, 5.0, -1.3, .40, .5, 42], ph: [66, 15, 7.6, -1.0, .5, .5, 44], follow: .25, pf: .6, off: -3.6, side: 1.0, size: .60},
  {key: 'foil', word: 'FOIL', rx: -12, mph: 12, tr: .34, va: 0.34, tan: .19, w0: 1.15, vl: 16, sI: .7, sO: 1.3, surf: 0, crest: 0.35, wash: 0.8, ww: 0.35, lip: 0, brk: 3.6, rip: .30, back: 44, half: 10, cam: [44, 6, 4.0, -.5, .30, 0, 38], ph: [48, 9, 7.0, 0, .4, 0, 38], follow: .8, off: 4.5, side: -1.6, size: .66},
  {key: 'trick', word: 'TRICKS', rx: -13, mph: 18, tr: .03, va: 0.34, tan: 0.095, w0: 0.75, vl: 34, sI: .42, sO: 1.0, surf: 0, crest: 0.8, wash: 1, ww: 0.62, lip: 0, brk: 4.6, rip: .40, back: 46, half: 10, cam: [52, 14, 4.2, -.8, .25, 0, 38], ph: [64, 21, 7.8, -.8, .3, 0, 40], follow: .7, off: 4.2, side: -1.3, size: .7},
  {key: 'wakeboard', word: 'WAKEBOARD', rx: -21, mph: 23, tr: .03, va: 0.66, tan: 0.095, w0: 0.85, vl: 42, sI: .46, sO: 1.35, surf: 0, crest: 1, wash: 1, ww: 0.95, lip: 0, brk: 6.2, rip: .45, back: 58, half: 13, cam: [62, 9, 6.2, -1.0, .60, 0, 42], ph: [78, 15, 12.5, -2.0, .8, 0, 46], follow: .66, pf: .8, off: 6, side: -1.7, size: .7},
  {key: 'slalom', word: 'SLALOM', rx: -22, mph: 36, tr: 0, va: .13, tan: .06, w0: .95, vl: 50, sI: .34, sO: .8, surf: 0, crest: 0.55, wash: 0.8, ww: 0.22, lip: 0, brk: 5, rip: .55, back: 62, half: 17, cam: [52, 8, 9.0, -3.2, .75, 0, 42], ph: [72, 15, 15, -3.2, .5, -.6, 46], follow: .82, pf: 0.96, off: 9, side: -2.2, size: .62},
  {key: 'jump', word: 'JUMP', rx: -32, mph: 35, tr: 0, va: .13, tan: .06, w0: .95, vl: 50, sI: .34, sO: .8, surf: 0, crest: 0.55, wash: 0.8, ww: 0.22, lip: 0, brk: 5, rip: .55, back: 74, half: 17, cam: [62, 5, 6.0, -.4, .75, 0, 42], ph: [78, 8, 11, .2, .8, 0, 46], follow: .92, off: 7, side: 3.0, size: .56},
  {key: 'show', word: 'SHOW SKI', rx: -20, mph: 24, tr: .03, va: .26, tan: .10, w0: 1.6, vl: 40, sI: .44, sO: 1.0, surf: 0, crest: 0.8, wash: 1, ww: 0.5, lip: 0, brk: 6, rip: .45, back: 56, half: 13, cam: [52, 11, 7.4, -.9, .35, 0, 36], ph: [72, 16, 12.5, -.9, .3, .3, 42], follow: 0, off: 6, side: 2.0, size: .56},
  {key: 'dock', word: 'BOAT SHOWS', rx: -20, mph: 0, tr: 0, va: 0, tan: .1, w0: 1, vl: 40, sI: .5, sO: 1, surf: 0, crest: 0, wash: 0, ww: .6, lip: 0, brk: 9, rip: .05, back: 40, half: 9, cam: [-24, 7, 3.2, .3, .1, 0, 34], ph: [-24, 9, 4.4, .2, .1, 0, 38], follow: 0, off: 0, side: 0, size: .7}
];
/* the first picture: the handle floating on still water */
const OPEN = {rx: -20, mph: 0, tr: 0, va: 0, tan: .1, w0: 1, vl: 40, sI: .5, sO: 1, surf: 0, crest: 0, wash: 0, ww: .6, lip: 0, brk: 9, rip: .05, back: 40, half: 9, cam: [-24, 7, 3.2, .3, .1, 0, 34], ph: [-24, 9, 4.4, .2, .1, 0, 38]};
const NUM = ['rx', 'mph', 'tr', 'va', 'tan', 'w0', 'vl', 'sI', 'sO', 'surf', 'crest', 'wash', 'ww', 'lip', 'brk', 'rip', 'back', 'half'], LAST = S.length - 1;
const hold = p => { const i = Math.min(LAST, Math.floor(p)), f = p - i; return i + sm((f - .34) / .40) };
/* the same water as in water.js, for standing things on it */
const top = d => .42 - .045 * d - .050 * clamp((d - 4.4) / 4.6) ** 2 * 21.16 - .46 * Math.max(d - 9, 0);
function raw(q, x, z) { const d = Math.max(0, -x); let h = q.tr * Math.cos(q.k * (d - q.d1)) * Math.exp(-d / 26) * Math.exp(-((z / (1.9 + .2 * d)) ** 2));
  if (q.surf < 1) { const a = Math.abs(z) - (q.w0 + q.tan * d), I = q.sI, O = q.sO; let c = a < 0 ? Math.exp(-Math.pow(-a / I, 1.4)) : Math.exp(-a * a / O / O); c -= .45 * Math.exp(-(((a + 2.2 * I) / (1.4 * I)) ** 2)); h += (1 - q.surf) * q.va * c * sm((d - q.brk * .25) / (q.brk * .9)) * Math.exp(-Math.max(d - q.brk, 0) / q.vl) }
  if (q.surf > 0) { const e = z - top(d), I = q.sI * (1 + .05 * d); let c = e > 0 ? Math.exp(-Math.pow(e / I, 1.55)) : (.62 + .38 * Math.exp(-e * e / .8)) * Math.exp(-((Math.max(-e - .5, 0) / 2.3) ** 2)); c -= .36 * Math.exp(-(((e - 2.15 * I) / (1.1 * I)) ** 2)); h += q.surf * q.va * c * sm((d + .4) / 2.9) * Math.exp(-Math.pow(Math.max(d - 5, 0) / q.vl, 1.4)) }
  return h }
function height(q, x, z) { if (q.lip < .01) return raw(q, x, z); const d = -x, L = q.lip * sm((d - q.brk + 3.2) / 2.8) * (1 - sm((d - q.brk - 1.2) / 2.4)); let u = z; for (let i = 0; i < 8; i++) u = mixn(u, z - L * Math.max(0, raw(q, x, u)) ** 2, .6); return raw(q, x, u) }
/* a curve through [distance, value] points, level at each one */
const keys = (K, s) => { let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; return mixn(a[1], b[1], sm((s - a[0]) / (b[0] - a[0]))) };
const wrap = (s, n) => ((s % n) + n) % n;

/* ---------- the lines. Each returns z (sideways), y (off the water), l and r (how far the line spreads to each side), k (how white) ---------- */
const JUMP = {per: 168, lip: 74, fly: 42, top: 5.2, z: -7.5};
const bump = (t, a, b) => sm((t - a) / (b - a)), hump = (t, a, b, c, d) => bump(t, a, b) * (1 - bump(t, c, d));
const LINE = {
  /* pump along the face, climb to the lip, snap, drop back into the pocket */
  surf: s => { const t = wrap(s, 24), up = hump(t, 9, 12.5, 13, 17); return {z: 1.02 + Math.sin(s * TAU / 8) * .10 * (1 - up) - up * .52 + hump(t, 6.5, 8.6, 9.2, 11.4) * .25, y: 0, t, up, l: .05, r: .05 + hump(t, 12, 13, 13.2, 15) * .4, k: .34} },
  foil: s => ({z: Math.sin(s * .115) * 1.9, y: 0, l: .03, r: .03, k: .45, bend: -Math.sin(s * .115)}),
  /* a full turn on the water, then a flip */
  trick: s => { const n = 15, i = wrap(Math.floor(s / n), 2), t = wrap(s, n) / n, yaw = i ? 0 : bump(t, .18, .84) * TAU, air = i ? clamp((t - .22) / .54) : 0, y = Math.sin(air * Math.PI) * 1.05, w = .12 + .30 * Math.abs(Math.sin(yaw)) + (i ? hump(t, .74, .76, .78, .95) * .7 : 0); return {z: Math.sin(s * .105) * 1.0, y, i, t, yaw, air, l: w, r: w, k: y > .06 ? 0 : .8} },
  /* cut out, load the edge, leave the lip, clear both wakes */
  wakeboard: (s, q) => { const A = 7.6, per = 72, ph = s / per * TAU, z = A * Math.cos(ph), v = -Math.sin(ph), w = q.w0 - q.tan * q.rx + .25, out = Math.abs(z) > w, dir = Math.sign(v) || 1, u = clamp((w + z * dir) / 2 / w), up = out ? 0 : Math.sin(u * Math.PI), away = z * v > 0, land = out && away ? Math.exp(-(Math.abs(z) - w) / 1.0) : 0, dig = out && !away ? sm(1 - (Math.abs(z) - w) / 3.5) : 0, turn = Math.pow(Math.abs(Math.cos(ph)), 6), o = .18 + land * 1.5 + dig * .9 + turn * .7;
    return {z, fan: up ? 0 : Math.sign(z) * Math.max(dig, turn * .75) * .42, y: up * 2.3, u: out ? -1 : u, dir, kind: dir > 0 ? 1 : 0, ph, land, dig, l: z < 0 ? o : .16 + land * .8, r: z > 0 ? o : .16 + land * .8, k: up > .10 ? 0 : 1} },
  slalom: s => { const A = 11.4, ph = s / 60 * TAU, z = A * (Math.cos(ph) * 1.06 - Math.cos(3 * ph) * .06), late = Math.cos(ph - .42), o = .13 + .42 * Math.pow(Math.abs(late), 5), i = .12, wall = Math.cos(ph + .10); return {z, y: 0, ph, fan: Math.sign(wall) * Math.pow(clamp((Math.abs(wall) - .22) / .78), .8), l: late < 0 ? o : i, r: late > 0 ? o : i, k: 1} },
  jump: s => { const t = wrap(s, JUMP.per), J = JUMP, z = keys([[0, 1.5], [36, 11.5], [J.lip, J.z], [J.lip + J.fly, J.z - 2.5], [150, 1.5], [J.per, 1.5]], t), f = (t - J.lip) / J.fly, on = clamp((t - J.lip + 6.2) / 6.2), y = f >= 0 && f < 1 ? 1.68 * (1 - f) + J.top * 4 * f * (1 - f) : t < J.lip && t > J.lip - 6.2 ? on * 1.68 : 0, land = f >= 1 ? Math.exp(-(t - J.lip - J.fly) / 5) : 0, cut = t < J.lip - 6 ? sm((t - 30) / 12) * sm((J.lip - t) / 20) : 0; return {z, fan: y > .02 ? 0 : cut * .55, y, t, f, on, l: .32 + land * 2.4 + cut * .3, r: .32 + land * 2.4 + cut * 1.2, k: y > .02 ? 0 : 1} },
  show: s => ({z: 0, y: 0, l: .17, r: .17, k: .9})
};
const COPIES = {show: [-1.65, -.55, .55, 1.65]};

/* p runs from 0 (wake surf) to 7 (boat shows). lead runs 0 to 1 from the first picture to the first sport. s is how far this board has gone. */
function scene(p, time, dist, narrow, aspect, lead = 1, s = dist) {
  const h = hold(p), i = Math.min(LAST - 1, Math.floor(h)), f = h - i, L = sm((lead - .25) / .75), near = S[Math.round(h)], q = {};
  for (const k of NUM) q[k] = mixn(OPEN[k], mixn(S[i][k], S[i + 1][k], f), L);
  const U = q.mph * .44704, speed = near.mph * .44704, x = q.rx; q.k = G / Math.max(9, U * U); q.d1 = .33 * TAU / q.k;
  const w = (1 - sm((Math.abs(h - S.indexOf(near)) - .03) / .46)) * sm((lead - .42) / .40), sink = -(1 - w) * 2.2, rigs = [], ropes = [], spray = [], trails = [];
  let P = {z: 0, y: 0}, fan = null;
  const drops = (at, v, k, spread, life, wide, long) => { if (spray.length < 8) spray.push({at, v, k: k * w, spread, life, wide, long}) };
  if (w > .005 && LINE[near.key]) {
    const line = LINE[near.key]; P = line(s, q); const e = .3, dz = (line(s + e, q).z - line(s - e, q).z) / 2 / e, yaw = -Math.atan(dz), ground = height(q, x, P.z);
    /* the line it leaves behind */
    const N = 260, LEN = 62, pts = []; for (let n = 0; n < N; n++) { const d = Math.pow(n / (N - 1), 1.5) * LEN, a = line(s - d, q); pts.push([x - d, a.z, a.l, a.r, a.k * w, d, s - d]) }
    if (line(s, q).fan !== undefined) fan = {v: speed, up: 8.2, out: 3.2, k: w, pts: Array.from({length: 120}, (_, n) => { const d = Math.pow(n / 119, 1.25) * speed * 1.45, a = line(s - d, q); return [x - .45 - d, a.z, a.fan, d, s - d, .02 + sink] })};
    for (const c of COPIES[near.key] || [0]) trails.push({pts, off: c});
    const put = (key, y, Yaw, roll, pitch, z = P.z, X = x) => rigs.push({key, pos: [X, y + sink, z], yaw: Yaw, roll, pitch});
    switch (near.key) {
      case 'surf': { const slope = Math.atan((height(q, x, P.z + .15) - height(q, x, P.z - .15)) / .3), climb = hump(P.t, 8.6, 10.6, 11.8, 13.4), snap = hump(P.t, 11.8, 13.0, 13.4, 16);
        put('surf', ground + .035, yaw * .8 + climb * .50 - snap * .55, -slope * .86 + dz * .3, .03 + climb * .16);
        drops([x - .60, ground + .04, P.z], [-.6, .9, -.4], .30, .5, .45, .15, .25); drops([x - .55, ground + .08, P.z - .1], [-1.2, 2.3, 1.4], snap, 1.2, .8, .22, .4);
        /* the lip throwing, and the mist off it */
        const lz = top(q.brk + 1.5); drops([-(q.brk + 1.0), 1.05, lz + .3], [-.6, 1.5, .9], .5, .9, .75, .35, 1.3); drops([-(q.brk + 3), .8, top(q.brk + 3) + .3], [-.6, 1.9, .7], .45, 1.3, .8, .6, 2.0); break }
      case 'foil': { const lift = .5 + .5 * Math.sin(s * 1.1); put('foil', ground + .50 + lift * .16, yaw, P.bend * .46 + .10, .05 + Math.cos(s * 1.1) * .07); drops([x - .16, ground + .01, P.z], [-.3, .8, 0], .20, .3, .4, .02, .05); break }
      case 'trick': { const r = Math.abs(Math.sin(P.yaw)), a = sm(P.air); put('trick', ground + P.y + .03, yaw + P.yaw, 0, .07 + a * TAU * (P.i ? 1 : 0)); if (P.y < .06) { drops([x - .1, .05, P.z], [1.0 * r - .5, 1.0 + r * 1.3, 0], .5 + .5 * r, .8, .6, .2, .5 + r * .4) } break }
      case 'wakeboard': { const lean = -Math.cos(P.ph - .30) * .70, u = P.u;
        if (u < 0) { put('wakeboard', ground + .04, yaw * .9, lean, .06); const n = Math.sign(P.z), e = Math.abs(lean); drops([x - .5, .06, P.z], [-.6, 1.7, n * 3.2 * e], .5 + P.dig * .5, .9, .8, .25, .5); drops([x - .6, .06, P.z], [-1.0, 2.6, n * 2.4 * e], .4 + P.dig * .6, 1.0, .9, .2, .8); drops([x - .2, .06, P.z], [-.4, 3.0, n], P.land, 1.6, .9, .5, .9) }
        else { const t = sm((u - .06) / .86); if (P.kind) put('wakeboard', ground + P.y + .10, yaw * .9 + t * TAU, mixn(lean, .5, hump(u, .1, .4, .6, .9)), .08); else put('wakeboard', ground + P.y + .10, yaw * .9, lean * (1 - hump(u, .05, .2, .8, .95)), .06 + t * TAU); drops([x - .3, ground + P.y, P.z], [-.4, .3, 0], .6 * (1 - u), .7, .6, .5, .8) } break }
      case 'slalom': { const c = Math.cos(P.ph), n = Math.sign(c), a = Math.abs(c), lean = -1.08 * Math.cos(P.ph - .60);
        put('slalom', .07 + .10 * Math.abs(lean), yaw * .95 - Math.sin(P.ph) * c * .25, lean, .14);
        /* the wall of water off the ski */
        drops([x - .5, .04, P.z], [-1.2, 3.0 * a + .4, n * 3.0 * a], .8, .6 * a + .3, .9, .12, .5); drops([x - 1.6, .5 * a, P.z + n * .4 * a], [-1.6, 4.6 * a, n * 2.6 * a], a * .8, .7, 1.0, .3, 1.6);
        const n0 = Math.round(s / 30); for (let j = n0 - 2; j <= n0 + 1; j++) { const bx = x - (s - j * 30); if (bx > -78 && bx < 6) { rigs.push({key: 'buoy', pos: [bx, .02 + sink * .4, (j % 2 ? -1 : 1) * 10.6]}); for (const m of [-1, 1]) rigs.push({key: 'gate', pos: [bx, .02 + sink * .4, m * 1.9]}) } } break }
      case 'jump': { const J = JUMP, t = P.t, fly = P.f >= 0 && P.f < 1, air = fly ? hump(P.f, .02, .16, .80, .98) : 0, Yaw = yaw * (1 - air), roll = clamp(dz * 1.5, -.62, .62) * (P.f < 0 ? 1 - sm((t - J.lip + 11) / 5) : sm((P.f - 1) / .12)), pitch = P.f < 0 ? .27 * sm(P.on * 3) : fly ? mixn(.27, .32, sm(P.f / .18)) * (1 - sm((P.f - .78) / .22)) + .03 : .03;
        for (const g of [-1, 1]) { const o = g * mixn(.15, .24, air); put('jumpski', P.y + .05 + o * Math.sin(-roll) , Yaw - g * air * .22, roll + g * air * .12, pitch, P.z + o * Math.cos(Yaw), x + o * Math.sin(Yaw)) }
        if (P.y < .02) { const c = P.r - .3; drops([x - .9, .04, P.z], [-1.2, 1.2 + c, 1.4 * c + .4], 1, .5 + c * .5, .85, .4, 1); drops([x - .9, .04, P.z], [-1.6, 2.0 + c * 1.1, 1.8 * c + .2], c > .2 ? 1 : .4, .8, 1, .3, 1.2); drops([x - .3, .04, P.z], [-.5, 3.4, 0], P.l > .8 ? 1 : 0, 2.2, 1.0, .8, 1) }
        const near0 = s - wrap(s, J.per) + J.lip; for (const j of [near0, near0 - J.per, near0 + J.per]) { const rx = x - (s - j); if (rx > -84 && rx < 60) rigs.push({key: 'ramp', pos: [rx, sink * .9, J.z]}) } break }
      /* four pairs, one line */
      case 'show': for (let j = 0; j < 4; j++) { const z = (j - 1.5) * 1.1, X = x - Math.abs(j - 1.5) * .0, b = Math.sin(time * 1.6 + j * 1.3) * .008; for (const g of [-1, 1]) put('showski', height(q, X, z) + .05 + b, 0, 0, .06 + b, z + g * .115, X); drops([X - .7, .05, z], [-.7, 1.35, 0], .9, .55, .65, .22, .5) } break
    }
  }
  if (w > .005 && q.wash > .3 && !q.surf) { drops([-q.brk, .35 * q.ww, 0], [-.6, 1.2 + 2.6 * q.ww, 0], .9, .9, .5 + .5 * q.ww, .30, .9) }
  /* the handle, floating, before the first sport and after the last */
  const still = Math.max(1 - sm((lead - .20) / .22), sm((h - (LAST - .5)) / .5));
  if (still > .002) { const y = .012 - (1 - still) * .4, bob = Math.sin(time * .9) * .006; rigs.push({key: 'handle', pos: [x - .1, y + bob, .05], yaw: -.18, roll: .04, pitch: 0}); ropes.push({a: [x + .36, y + bob, .13], b: [x + 2.4, y - .012, .85], c: [x + 6.5, y - .012, -1.6], d: [x + 60, y - .012, 2.5], sag: 0, k: still}) }
  while (spray.length < 4) spray.push({at: [0, 0, 0], v: [0, 0, 0], k: 0, spread: 0, life: 1});
  /* the camera */
  const key = narrow ? 'ph' : 'cam', c0 = S[i][key].map((v, j) => mixn(v, S[i + 1][key][j], f)), c = OPEN[key].map((v, j) => mixn(v, c0[j], L)), arc = Math.sin(f * Math.PI) * L + Math.sin(L * Math.PI) * .4, far = narrow ? Math.max(1, .5 / aspect) : Math.max(1, 1.5 / aspect), slide = k => narrow ? S[k].pf ?? S[k].follow : S[k].follow, fol = mixn(slide(i), slide(i + 1), f) * L;
  const title = lead < .42, dock = near.key === 'dock';
  const cam = {yaw: c[0], pitch: c[1] + arc * 5 + (near.key === 'jump' && P.on ? 15 * w * sm(P.on * 1.2) * (1 - sm(P.f / .22)) : 0), dist: c[2] * far * (1 + arc * .25), at: [x + c[3], c[4] + (near.key === 'jump' ? P.y * .72 : near.key === 'wakeboard' ? P.y * .35 : 0) * w, c[5] + P.z * fol * w], fov: c[6], word: [0, narrow ? .20 : .27], wmax: narrow ? .84 : .66, ox: narrow ? 0 : mixn(0, -.10, L), oy: narrow ? mixn(.02, .20, L) : mixn(-.04, .07, L)};
  return {cam, glow: 1, rip: q.rip, flow: U * SLOW * 1.6, word: title ? 'WAKE' : near.word, wordA: title ? 1 - sm((lead - .24) / .16) : dock ? sm((h - (LAST - .45)) / .4) : 0, side: near.side, size: near.size, flat: title || dock ? 0 : 1, off: near.off, rigs, fan, ropes, spray, trails, key: near.key, mph: near.mph, h, U, speed,
    win: [-q.back, 3, q.half], lip: [q.lip, q.brk, q.va * .9, 0],
    water: {uDist: dist % 4000, uTime: time * SLOW, uTr: [q.tr, q.k, 26, q.d1], uV: [q.w0, q.tan, q.va, q.vl], uS: [q.sI, q.sO, q.surf, q.surf], uF: [q.wash, q.ww, q.crest, q.brk]}};
}
/* where each board starts, and the moment to show when motion is turned off */
const START = {trick: 0, wakeboard: 6, slalom: 24, jump: 34, surf: 3, foil: 12}, STILL = {trick: 9, wakeboard: 18, slalom: 59, jump: 92, surf: 5, foil: 40, show: 40};
window.WAKE_SPORTS = {START, STILL, S, scene, SLOW, hold, RX: -20};
})();

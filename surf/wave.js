/* The shape of a breaking wave, worked out from how real ones measure.
   The hollow is the curve Longuet-Higgins fitted to the inside of overturning waves; field scans of 1 to 2 m surf give a width of
   0.26 to 0.5 of its length and a tilt near 40 degrees (J. Fluid Mech., "Cross-shore wind-induced changes to field-scale overturning wave shape").
   Heavy reef waves are rounder than that, so `round` opens the curve up.
   Meters. x runs along the wave toward the open face, y is up, z points to the beach. The wave is still here and the water moves through it. */
window.SURF_WAVE = (() => {
'use strict';
const NU = 224, NX = 144, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) };
/* places along the curve: flat water, foot of the wall, back of the hollow, tip of the lip, crest */
const U = {foot: .26, back: .47, tip: .64, turn: .665, crest: .79};

/* one cross-section in wave heights, before it breaks (P0) and as it lands (P1) */
function curves(w) {
  const th = w.tilt * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), L = w.L, W = w.L * w.wl, cz = w.reach, cy = -.05;
  const half = r => mix(W * 1.299 * Math.sqrt(r) * (1 - r), W * .5 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * r - 1, 2))) * (1 - .35 * r), w.round);
  const loop = (r, sg) => { const a = (1 - r) * L, h = half(r) * sg; return [cz - a * c + h * s, cy + a * s + h * c] };
  const P0 = [], P1 = [], far = 420, zf = loop(.86, -1)[0];
  for (let i = 0; i < NU; i++) {
    const u = i / (NU - 1); let a, b;
    if (u <= U.foot) { const t = 1 - u / U.foot, g = (Math.pow(far, t) - 1) / (far - 1) * far / 2.4 * t + t * 2.2; b = [zf + g, 0]; const l = loop(.86, -1); b[1] = l[1] * Math.exp(-g * 2.6) - .055 * Math.exp(-Math.pow((g - .9) / 1.1, 2)); a = [1.9 + g * 1.02, 0] }
    else if (u <= U.back) { const t = (u - U.foot) / (U.back - U.foot), r = .86 * Math.pow(1 - t, 2); b = loop(r, -1); a = [mix(1.9, .34, t), 0] }
    else if (u <= U.tip) { const t = (u - U.back) / (U.tip - U.back), r = .97 * Math.pow(t, 1.75); b = loop(r, 1); a = [mix(.34, .07, t), 0] }
    else if (u <= U.crest) { const t = clamp((u - U.turn) / (U.crest - U.turn)), r = .15 + .82 * Math.pow(1 - t, 1.5), k = loop(r, 1), e = loop(Math.min(1, r + .02), 1), d = [e[0] - k[0], e[1] - k[1]], n = Math.hypot(...d) || 1, hk = w.thick * (.10 + .90 * Math.pow(1 - r, 1.3)) * ss(U.tip, U.turn + .02, u); b = [k[0] - d[1] / n * hk, k[1] + d[0] / n * hk]; a = [mix(.07, -.10, (u - U.tip) / (U.crest - U.tip)), 0] }
    else { const t = (u - U.crest) / (1 - U.crest), g = (Math.pow(far, t) - 1) / (far - 1) * far / 2.4 * t + t * 2.6; const p = P1[P1.length - 1]; if (!P1.q) P1.q = p.slice(); b = [P1.q[0] - g, P1.q[1] / (1 + Math.pow(g / 1.5, 2.2))]; a = [-.10 - g, 0] }
    const z = a[0]; a[1] = z > 0 ? Math.exp(-Math.pow(z / .78, 1.45)) - .055 * Math.exp(-Math.pow((z - 2) / 1.1, 2)) : 1 / (1 + Math.pow(z / 1.35, 2));
    P0.push(a); P1.push(b);
  }
  for (const P of [P0, P1]) for (let k = 0; k < 7; k++) { const q = P.map(v => v.slice()); for (let i = 1; i < NU - 1; i++) { const near = Math.abs(i / (NU - 1) - .652) < .02 && k > 1; if (near) continue; P[i][0] = q[i][0] * .5 + (q[i - 1][0] + q[i + 1][0]) * .25; P[i][1] = q[i][1] * .5 + (q[i - 1][1] + q[i + 1][1]) * .25 } }
  return {P0, P1, loop, half};
}
/* the wave along its length: ahead it still stands, at x = 0 the lip lands, far behind it is white water */
const rowX = (v, w) => { const H = w.H, a = -w.tube * H, m = w.mouth * H; if (v < .16) { const t = 1 - v / .16; return a - H * 1.2 * t - 46 * t * t * t } if (v < .80) return mix(a, m * 1.35, (v - .16) / .64); const t = (v - .80) / .20; return m * 1.35 + H * 3.2 * t + 330 * t * t * t };
const phase = (x, w) => w.top * (1 - ss(0, 1, Math.pow(clamp((x + .3 * w.H) / ((w.mouth + .3) * w.H)), .84)));
function section(w, C, x) { /* the cross-section at x, in meters */
  const q = phase(x, w), H = w.H * mix(w.shoulder, 1, 1 - ss(w.mouth * w.H * .6, w.mouth * w.H * .6 + w.fade, x)), out = [], bore = Math.min(1, w.top * 1.4) * ss(-w.tube * w.H * .72, -w.tube * w.H * 1.25, x), bz = w.bend * Math.max(0, x) * Math.max(0, x) / (Math.max(0, x) + 14);
  for (let i = 0; i < NU; i++) { const u = i / (NU - 1), a = C.P0[i], b = C.P1[i], jet = ss(U.back - .02, U.tip - .05, u) * (1 - ss(U.turn + .02, U.crest, u)), k = ss(0, 1, Math.min(1, q * 1.12)), ky = mix(k, q * q, jet), kz = mix(k, Math.pow(q, .9), jet); let z = mix(a[0], b[0], kz), y = mix(a[1], b[1], ky);
    if (bore > 0) { const g = z - .35, m = .62 * Math.exp(-Math.pow(Math.abs(g) / (g > 0 ? .95 : 1.5), 2.4)); z = mix(z, a[0] * .9 + .35 * Math.exp(-a[0] * a[0]), bore); y = mix(y, .62 * Math.exp(-Math.pow(Math.abs(a[0] - .2) / (a[0] > .2 ? 1.15 : 1.6), 2.2)), bore) }
    out.push([z * H + w.z0 - bz, y * H]) }
  return {pts: out, q, bore, H};
}
/* how much water the sun has to come through to reach a point: this is what makes the lip glow and the wall deep green */
function thickness(pts, S) {
  const l = Math.hypot(S[1], S[2]), dy = S[1] / l, dz = S[2] / l, out = new Float32Array(NU);
  const K = []; for (let i = 0; i < NU; i += 2) K.push(pts[i]);
  const rel = K.map(p => [p[0] * dy - p[1] * dz, p[0] * dz + p[1] * dy]); /* across the ray, along the ray */
  for (let i = 0; i < NU; i++) { const o = pts[i], c = o[0] * dy - o[1] * dz + .0007, a0 = o[0] * dz + o[1] * dy, hit = [];
    for (let j = 0; j + 1 < rel.length; j++) { const p = rel[j], q = rel[j + 1]; if ((p[0] - c) * (q[0] - c) < 0) { const a = p[1] + (q[1] - p[1]) * (c - p[0]) / (q[0] - p[0]); if (a > a0 + .02) hit.push(a) } }
    hit.sort((p, q) => p - q); let sum = 0, k = hit.length; if (k % 2) { sum += hit[0] - a0; for (let j = 1; j + 1 < k; j += 2) sum += hit[j + 1] - hit[j] } else for (let j = 0; j + 1 < k; j += 2) sum += hit[j + 1] - hit[j];
    out[i] = Math.min(12, sum) * .97 }
  for (let k = 0; k < 6; k++) for (let i = 1; i < NU - 1; i++) out[i] = out[i] * .5 + (out[i - 1] + out[i + 1]) * .25;
  return out;
}
/* two pictures the graphics card reads: A = z, y, distance along the surface, water toward the sun. B = foam, inside, how far broken, x */
function table(w, S) {
  const C = curves(w), A = new Float32Array(NU * NX * 4), B = new Float32Array(NU * NX * 4), foot = Math.round(U.foot * (NU - 1));
  for (let j = 0; j < NX; j++) { const x = rowX(j / (NX - 1), w), sec = section(w, C, x), p = sec.pts, th = thickness(p, S); let len = new Float32Array(NU); for (let i = 1; i < NU; i++) len[i] = len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const l0 = len[foot];
    const ins = ss(.30, .85, sec.q) * (1 - sec.bore);
    for (let i = 0; i < NU; i++) { const u = i / (NU - 1), o = (j * NU + i) * 4; A[o] = p[i][0]; A[o + 1] = p[i][1]; A[o + 2] = len[i] - l0; A[o + 3] = th[i];
      const tip = Math.exp(-Math.pow((u - .650) / .016, 2)), jet = ss(.10, .5, sec.q), land = Math.exp(-Math.pow((p[i][0] - (w.z0 + w.reach * sec.H)) / (.26 * sec.H), 2)) * (u < U.foot + .06 ? 1 : 0) * ss(.90, 1, sec.q);
      B[o] = Math.min(2, Math.max(tip * jet * 1.1, land * 1.3, sec.bore * 1.6 * (Math.abs(p[i][0] - w.z0) < 3.2 * sec.H ? 1 : .0) * ss(.03, .16, p[i][1] / sec.H + .02)));
      B[o + 1] = ins * (u > .16 && u < U.tip ? ss(.16, .27, u) : 0); B[o + 2] = sec.q; B[o + 3] = x } }
  /* the middle and half sizes of the hollow, for reflections */
  const H = w.H, n = 40, pts = []; for (let i = 0; i <= n; i++) { pts.push(C.loop(i / n, 1), C.loop(i / n, -1)) }
  const th = w.tilt * Math.PI / 180, mid = C.loop(.42, 1), mid2 = C.loop(.42, -1), hollow = {z: (mid[0] + mid2[0]) / 2 * H + w.z0, y: (mid[1] + mid2[1]) / 2 * H, a: w.L * .52 * H, b: Math.max(...Array.from({length: 20}, (_, i) => C.half(i / 20))) * H, t: th};
  return {A, B, C, w, hollow, mouth: w.mouth * H};
}
/* a point on the wave: x in meters, u along the curve */
function at(T, x, u) { const f = (x, u) => { const p = section(T.w, T.C, x).pts, k = clamp(u) * (NU - 1), i = Math.min(NU - 2, Math.floor(k)), t = k - i; return [x, mix(p[i][1], p[i + 1][1], t), mix(p[i][0], p[i + 1][0], t)] };
  const p = f(x, u), a = f(x + .12, u), b = f(x, u + .012), X = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], Y = [0, b[1] - p[1], b[2] - p[2]]; let N = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; const l = Math.hypot(...N) || 1; N = N.map(v => v / l); const ly = Math.hypot(...Y) || 1; return {p, n: N, up: Y.map(v => v / ly)} }
/* arc length from the foot of the wall, for the track a board leaves */
function arc(T, x, u) { const p = section(T.w, T.C, x).pts, f = Math.round(U.foot * (NU - 1)), k = Math.round(u * (NU - 1)); let s = 0; for (let i = Math.min(f, k) + 1; i <= Math.max(f, k); i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return k < f ? -s : s }
return {NU, NX, U, curves, section, table, at, arc};
})();

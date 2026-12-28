/* Runs the top of the Skate page: scrolling flips the board from one place to the next. Then the season, worn into the bottom of a deck. */
(() => {
const $ = id => document.getElementById(id), EV = window.LINEUP_EVENTS || [], API = window.LINEUP_API, esc = API.esc, MV = window.SKATE_MOVES, NAMES = window.LINEUP_PAGE.sports;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, phone = () => innerWidth < 760, D = Math.PI / 180, END = 6, sm = MV.sm;
const now = new Date(), iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), TODAY = iso(now);
const ride = $('ride'), canvas = $('skate3d');

/* ---------- the strip: six names, each with its next date ---------- */
$('six').innerHTML = NAMES.map((n, i) => { const up = EV.filter(e => e.sports.includes(n) && e.start && e.end >= TODAY).sort((a, b) => a.start < b.start ? -1 : 1), tba = EV.filter(e => e.sports.includes(n) && !e.start).length, e = up[0];
  return `<div class="one" data-i="${i}"><button type="button" class="nm" data-go="${i}"><i></i>${esc(n)}</button><div class="nx">${e ? `<button type="button" class="ev" data-open="${esc(e.id)}"><span>${esc(API.range(e))}</span>${esc(e.name)}</button><button type="button" class="all" data-tag="${esc(n)}">${up.length > 1 ? `All ${up.length} dates` : 'On the calendar'}</button>` : `<p>No 2027 dates yet</p><button type="button" class="all" data-add>Add one</button>`}</div></div>` }).join('');
const ones = [...document.querySelectorAll('.one')]; let stop = -1;
function setStop(k, f) { ones.forEach((o, i) => o.style.setProperty('--f', i < k ? 1 : i > k ? 0 : f.toFixed(3))); if (k === stop) return; stop = k; ones.forEach((o, i) => o.classList.toggle('on', i === k)); document.querySelectorAll('.one .nm').forEach((b, i) => b.setAttribute('aria-current', i === k ? 'true' : 'false')) }

/* ---------- a flick: ollie, flip, catch ---------- */
const TR = { left: ['Kickflip', 1, 0], right: ['Heelflip', -1, 0], up: ['360 flip', 1, 1], down: ['Hardflip', -1, .5] }, ORDER = ['left', 'up', 'right', 'down']; let hop = null, turnNo = 0;
function flick(k) { if (hop || !R) return; const t = TR[k]; hop = { t, at: performance.now(), k: 0 }; ask() }
function hopNow(t) { if (!hop) return null; const k = (t - hop.at) / (calm ? 1 : 820); if (k >= 1) { hop = null; return null } const e = sm(.10, .86, k), [, r, y] = hop.t; return { y: 4 * k * (1 - k) * .62, Q: MV.mul(MV.yaw(e * Math.PI * 2 * (y === .5 ? 1 : y)), MV.mul(MV.pitch(.7 * Math.sin(sm(0, .5, k) * Math.PI)), MV.roll(r * e * Math.PI * 2))) } }

/* ---------- camera ---------- */
/* when the board lands, step back just far enough to see it and the whole name in the concrete, on any shape of screen */
function fit(m, nar, w) { const T = window.SKATE_TEXT[stopAt(cur)], c = Math.cos(T.a) * T.w / 2, s = Math.sin(T.a) * T.w / 2, y = T.y, h = T.w * .11, P = [[T.at[0] - c, y, T.at[1] - s + h], [T.at[0] + c, y, T.at[1] + s + h], [T.at[0], y, T.at[1] - h], m.b.map((v, i) => v + (i === 1 ? .15 : 0)), m.b], asp = canvas.width / canvas.height, tn = Math.tan(m.fov / 2);
  const box = nar ? [-.84, .84, -.58, .62] : stopAt(cur) ? [-.74, .74, -.60, .70] : [-.74, .74, -.62, .34], cy = Math.cos(m.yaw), sy = Math.sin(m.yaw), cp = Math.cos(m.pitch), sp = Math.sin(m.pitch), R = [cy, 0, -sy], U = [-sy * sp, cp, -cy * sp], F = [-sy * cp, -sp, -cy * cp], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let at = m.at.slice(), d = m.dist;
  for (let i = 0; i < 9; i++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of P) { const q = p.map((v, j) => v - at[j]), z = Math.max(.5, dt(q, F) + d), x = dt(q, R) / (z * tn * asp) + m.ox, yy = dt(q, U) / (z * tn) + m.oy; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy) }
    const sx = ((x0 + x1) - (box[0] + box[1])) / 2, sv = ((y0 + y1) - (box[2] + box[3])) / 2; at = at.map((v, j) => v + R[j] * sx * d * tn * asp + U[j] * sv * d * tn); const k = Math.max((x1 - x0) / (box[1] - box[0]), (y1 - y0) / (box[3] - box[2])); d = Math.max(m.dist * (stopAt(cur) ? .85 : 1.05), d * mixz(1, k, .8)) }
  return { ...m, at: m.at.map((v, j) => mixz(v, at[j], w)), dist: mixz(m.dist, d, w) } }
const stopAt = t => Math.min(5, Math.floor(t));
function camera(m) { const asp = canvas.width / canvas.height, nar = asp < 1, z = nar ? Math.min(1.7, .92 / Math.max(asp, .45)) * .92 : Math.max(1, 1.5 / asp), o = 1 - sm(.0, .30, cur); const u = cur - stopAt(cur), w = sm(.12, .29, u) * (1 - sm(.36, .52, u)), c = { ...m, dist: m.dist * mixz(z, nar ? .86 : 1, o), fov: 31 * D, ox: nar ? -.62 * o : -.03 + o * .15, oy: nar ? -.02 - o * .09 : .08 - o * .24, fade: [13, 27] }; return w ? fit(c, nar, w) : c }
const mixz = (a, b, t) => a + (b - a) * t;

/* ---------- scrolling ---------- */
let cur = 0, vis = true, playing = 0, raf = 0, slow = 0, lastT = 0, R = null, scale = Math.min(devicePixelRatio || 1, phone() ? 1.75 : 2);
const size = () => { const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h } };
const span = () => ride.offsetHeight - innerHeight, target = () => Math.max(0, Math.min(1, -ride.getBoundingClientRect().top / Math.max(1, span()))) * (END - .02);
function paint(t) { const h = hopNow(t), b = R.draw(cur, { cam: camera, text: window.SKATE_TEXT, hop: h, phone: phone() }); setStop(b.k, cur - b.k);
  const o = 1 - sm(.06, .24, cur); $('open').style.opacity = o; $('open').style.visibility = o < .02 ? 'hidden' : 'visible';
  const nm = hop ? hop.t[0] : cur < .1 ? '' : MV.TRICK[b.k][b.air != null ? 0 : 1], q = b.air != null ? b.air : b.q; const on = !!nm && (hop || (q > .12 && q < .96)); const el = $('trick'); if (on && el.textContent !== nm) el.textContent = nm; el.classList.toggle('on', !!on) }
function tick(t) { raf = 0; const gap = t - lastT || 16, dt = Math.min(200, gap); lastT = t;
  if (playing) { const m = span(); playing += dt / 1000 * .235 / END * m; scrollTo({ top: ride.offsetTop + Math.min(m, playing), behavior: 'instant' }); if (playing >= m) stopPlay() }
  const g = target(), d = g - cur; cur = calm ? g : Math.abs(d) < .0006 ? g : cur + d * (1 - Math.exp(-dt / 120));
  size(); paint(t); if (gap > 34 && gap < 400) { if (++slow > 24 && scale > 1) { scale = Math.max(1, scale * .8); slow = 0 } } else slow = Math.max(0, slow - 1);
  if (vis && (playing || hop || cur !== g)) ask(); else if (R.warm()) setTimeout(() => !raf && R.warm(), 120) }
const ask = () => { if (!raf && R) raf = requestAnimationFrame(tick) };
const stopPlay = () => { if (playing) { playing = 0; $('play').textContent = 'Drop in'; ask() } };
const goTo = s => { stopPlay(); scrollTo({ top: ride.offsetTop + s / (END - .02) * span(), behavior: 'instant' }) };
const still = () => document.documentElement.classList.add('still');
function start() { R = window.SkatePour && window.SkatePour(canvas, { concrete: '#c9c7c2', yellow: '#f2c200', small: phone(), names: NAMES }); if (!R) { still(); setStop(0, 0); return }
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) ask(); else stopPlay() }).observe(ride);
  addEventListener('scroll', () => { if (vis) ask() }, { passive: true }); addEventListener('resize', ask); new ResizeObserver(ask).observe(canvas);
  for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, e => { if (playing && e.target.id !== 'play') stopPlay() }, { passive: true });
  $('play').addEventListener('click', () => { if (playing) return stopPlay(); playing = Math.max(1, scrollY - ride.offsetTop); ask() });
  $('flick').addEventListener('click', () => flick(ORDER[turnNo++ % 4]));
  let p0 = null; canvas.addEventListener('pointerdown', e => { p0 = [e.clientX, e.clientY] }); addEventListener('pointerup', e => { if (!p0) return; const x = e.clientX - p0[0], y = e.clientY - p0[1]; p0 = null; if (Math.hypot(x, y) < 14) return flick(ORDER[turnNo++ % 4]); flick(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : y < 0 ? 'up' : 'down') }); addEventListener('pointercancel', () => { p0 = null });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); R = null; still() }); size(); cur = target(); ask() }
/* the names are pressed with the page's own typeface, so wait for it, but not for long */
Promise.race([document.fonts ? document.fonts.load('800 100px Archivo') : 0, new Promise(r => setTimeout(r, 1500))]).then(start, start);
document.addEventListener('click', e => { const go = e.target.closest('[data-go]'), tag = e.target.closest('[data-tag]');
  if (go) { const i = +go.dataset.go; if (R) goTo(i ? i + .31 : 0); else setStop(i, 0) }
  if (tag) { const s = $('sport'); s.value = tag.dataset.tag; s.dispatchEvent(new Event('change', { bubbles: true })); $('v-list').click(); $('calendar').scrollIntoView() }
  if (e.target.closest('[data-add]')) $('addev-btn')?.click() });

/* open the calendar on the first month that has events */
{ const f = EV.filter(e => e.start && e.end >= TODAY).map(e => e.start).sort()[0]; if (f && f.slice(0, 7) > TODAY.slice(0, 7)) API.showMonth(f.slice(0, 7)) }

/* ---------- the season, scraped into the bottom of a deck ---------- */
{ const WK = []; for (let i = 0; i < 52; i++) { const a = new Date(2027, 0, 1 + i * 7), b = new Date(2027, 0, 3 + i * 7); WK.push({ a: iso(a), b: iso(b), m: a.getMonth(), list: [] }) } /* January 1, 2027 is a Friday */
  for (const w of WK) w.list = EV.filter(e => e.start && e.start <= w.b && e.end >= w.a).sort((x, y) => y.clash.length - x.clash.length || x.name.localeCompare(y.name));
  const c = $('deck'), IN = .045, at = i => IN + (i + .5) / 52 * (1 - 2 * IN);
  const draw = () => { const k = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return; c.width = W * k; c.height = H * k; const x = c.getContext('2d'); x.scale(k, k); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const r = Math.min(H * .62, W * .12), shape = new Path2D(); { const n = 2.4, m = 40; for (let s = 0; s <= m; s++) { const t = Math.PI / 2 * s / m; shape.lineTo(W - r + r * Math.pow(Math.sin(t), 2 / n), H / 2 - H / 2 * Math.pow(Math.cos(t), 2 / n)) } for (let s = m; s >= 0; s--) { const t = Math.PI / 2 * s / m; shape.lineTo(W - r + r * Math.pow(Math.sin(t), 2 / n), H / 2 + H / 2 * Math.pow(Math.cos(t), 2 / n)) } for (let s = 0; s <= m; s++) { const t = Math.PI / 2 * s / m; shape.lineTo(r - r * Math.pow(Math.sin(t), 2 / n), H / 2 + H / 2 * Math.pow(Math.cos(t), 2 / n)) } for (let s = m; s >= 0; s--) { const t = Math.PI / 2 * s / m; shape.lineTo(r - r * Math.pow(Math.sin(t), 2 / n), H / 2 - H / 2 * Math.pow(Math.cos(t), 2 / n)) } shape.closePath() }
    x.save(); x.clip(shape); x.fillStyle = '#f2c200'; x.fillRect(0, 0, W, H); let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffffff66'); g.addColorStop(.10, '#ffffff14'); g.addColorStop(.42, '#ffffff00'); g.addColorStop(.86, '#7a56001f'); g.addColorStop(1, '#5a3f0066'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#6b4b0055'); g.addColorStop(.09, '#6b4b0000'); g.addColorStop(.91, '#6b4b0000'); g.addColorStop(1, '#6b4b0055'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    /* the same contour lines as on the board above */
    { const s = H / 2, q = 220, wq = q * 2, im = x.createImageData ? document.createElement('canvas') : null; void wq; if (im) { const w2 = Math.round(s * 4.2 * k), h2 = Math.round(H * k); im.width = w2; im.height = h2; const y = im.getContext('2d'), d = y.createImageData(w2, h2); for (let b = 0; b < h2; b++) for (let a = 0; a < w2; a++) { const u = (a / w2 - .5) * 4.2, v = (b / h2 - .5) * 2, l1 = Math.hypot(u + .55, v - .12) - .62, l2 = Math.hypot(u - .72, v + .10) - .80, kk = Math.max(0, Math.min(1, .5 + .5 * (l2 - l1) / .7)), dd = l2 + (l1 - l2) * kk - .7 * kk * (1 - kk), px = 1.4 / (s * k); let ln = dd < -.64 ? 1 : 0; for (let i = 0; i < 5; i++) { const e = Math.abs(dd + .13 * i) - (.016 + .004 * i); ln = Math.max(ln, Math.max(0, Math.min(1, .5 - e / px))) } const o = (b * w2 + a) * 4; d.data[o] = 18; d.data[o + 1] = 18; d.data[o + 2] = 16; d.data[o + 3] = 255 * ln } y.putImageData(d, 0, 0); x.drawImage(im, W / 2 - s * 2.1, 0, s * 4.2, H) } }
    /* where the trucks bolt on */
    for (const f of [.215, .785]) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.fillStyle = '#14130f'; x.beginPath(); x.arc(W * f + a * H * .125, H / 2 + b * H * .096, Math.max(2, H * .016), 0, 7); x.fill() }
    /* scrapes run across the deck, the way a rail leaves them: first through the paint, then deeper */
    WK.forEach((w, i) => { const n = w.list.length; if (!n) return; const X = at(i) * W, cw = W * (1 - 2 * IN) / 52, sp = cw * Math.min(1.25, .55 + n * .22), lean = (rnd() - .5) * cw * .5, bow = (rnd() - .5) * cw * .35, mid = H * (.5 + (rnd() - .5) * .12), hard = Math.min(1, .55 + n * .15);
      for (const [cnt, col, wide, sprd, reach] of [[70, '#7d6100', 1, 1.5, 1.1], [110, '#26231c', 1.1, 1.05, .98], [130, '#ece9e1', 1, .74, .86], [40, '#b9b5aa', .8, .7, .8]]) for (let q = 0; q < cnt * hard; q++) { const u = (rnd() + rnd() + rnd()) / 1.5 - 1, room = Math.sqrt(1 - u * u * .85) * H * .56 * reach, len = room * (.2 + rnd() * .9), y0 = mid + (rnd() * 2 - 1) * (room - len / 2) - len / 2, px = y => X + u * sp * sprd * .5 + lean * (y - mid) / H + bow * (1 - Math.pow((y - mid) / H * 2, 2)); x.strokeStyle = col; x.globalAlpha = .25 + rnd() * .65; x.lineWidth = (.35 + rnd() * rnd() * 2.1) * wide * Math.max(.7, W / 1400); x.beginPath(); x.moveTo(px(y0), y0); x.quadraticCurveTo(px(y0 + len / 2), y0 + len / 2, px(y0 + len), y0 + len); x.stroke() } x.globalAlpha = 1 });
    x.restore(); x.strokeStyle = '#12121255'; x.lineWidth = 1; x.stroke(shape) };
  new ResizeObserver(draw).observe(c);
  $('mons').innerHTML = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map((m, i) => `<span style="left:${((IN + ((new Date(2027, i, 1) - new Date(2027, 0, 1)) / 864e5) / 364 * (1 - 2 * IN)) * 100).toFixed(2)}%">${m}</span>`).join('');
  const M = 'January February March April May June July August September October November December'.split(' ');
  const show = i => { const w = WK[i], n = w.list.length, a = new Date(w.a + 'T12:00'), b = new Date(w.b + 'T12:00'), k = w.list.filter(e => e.clash.length).length;
    $('wk-bar').style.left = at(i) * 100 + '%'; $('wk-date').textContent = M[a.getMonth()] + ' ' + a.getDate() + ' to ' + (a.getMonth() !== b.getMonth() ? M[b.getMonth()] + ' ' : '') + b.getDate(); $('wk-count').textContent = n ? `${n} event${n > 1 ? 's' : ''}${k ? `, ${k} clashing` : ', no clashes'}` : 'Open weekend'; $('wk').setAttribute('aria-valuetext', $('wk-date').textContent + ', ' + $('wk-count').textContent);
    $('wk-list').innerHTML = w.list.slice(0, 4).map(e => `<button data-open="${esc(e.id)}">${esc(e.name)}<span>${esc([e.city, e.country].filter(Boolean).join(', '))}</span></button>`).join('') + `<button class="all" data-month="${w.a.slice(0, 7)}">${n > 4 ? `See all ${n} in ${M[w.m]}` : `Open ${M[w.m]}`}</button>` };
  const r = $('wk'), max = Math.max(...WK.map(w => w.list.length)); r.style.setProperty('--in', IN * 100 + '%'); r.addEventListener('input', () => show(+r.value)); r.value = Math.max(WK.findIndex(w => w.b >= TODAY), WK.findIndex(w => w.list.length === max)); show(+r.value);
  document.addEventListener('click', e => { const m = e.target.closest('[data-month]'); if (m) { $('v-cal').click(); API.showMonth(m.dataset.month); $('calendar').scrollIntoView() } }) }
})();

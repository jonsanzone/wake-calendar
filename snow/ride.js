/* Runs the top of the Snow page: scrolling rides down the mountain, and the season section draws every event as a track in fresh snow. */
(() => {
const $ = id => document.getElementById(id), root = document.documentElement, M = window.SNOW_MOUNTAIN, STOPS = window.SNOW_STOPS, EV = window.LINEUP_EVENTS || [], API = window.LINEUP_API, esc = API.esc, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, phone = () => innerWidth < 760, iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), TODAY = iso(new Date());
const run = $('run'), stage = $('stage'), canvas = $('mtn'), A = 14, B = M.LEN - 16;

/* ---------- the name of the stop and what comes next ---------- */
const upcoming = tag => EV.filter(e => e.sports.includes(tag) && !e.recurring && e.start && e.end >= TODAY).sort((a, b) => a.start < b.start ? -1 : 1);
let stop = '';
function setStop(k) {
  if (k === stop) return; stop = k; const t = STOPS.find(x => x.key === k), up = upcoming(t.tag);
  $('stop-name').textContent = t.name;
  $('nexts').innerHTML = up.length ? `<span class="nx-h">Next up</span>${up.slice(0, 2).map(e => `<button data-open="${esc(e.id)}"><span>${esc(API.range(e))}</span>${esc(e.name)}</button>`).join('')}<button class="all" data-tag="${esc(t.tag)}">${up.length === 1 ? 'Show it on the calendar' : `Show all ${up.length} on the calendar`}</button>`
    : `<span class="nx-h">No ${esc(t.name.toLowerCase())} dates found for 2027 yet</span><button class="all" data-add>Add the first one</button>`;
  document.querySelectorAll('#stops button').forEach(b => b.setAttribute('aria-current', b.dataset.go === k ? 'true' : 'false'));
}

/* ---------- the line of turns: stops sit where the turns are ---------- */
const N = STOPS.length, turnX = v => 30 + 24 * Math.sin(v * Math.PI), LINE = (() => { let d = ''; for (let i = 0; i <= (N - 1) * 16; i++) { const v = i / 16; d += (i ? 'L' : 'M') + turnX(v).toFixed(2) + ' ' + (v / (N - 1) * 420).toFixed(2) } return d })();
document.querySelectorAll('#turns path').forEach(p => { p.setAttribute('d', LINE); p.setAttribute('pathLength', '1') });
$('stops').innerHTML = STOPS.map((x, i) => `<button type="button" data-go="${x.key}" style="top:${(i / (N - 1) * 100).toFixed(2)}%">${esc(x.name)}</button>`).join('');
/* meters down the hill to a place on the line of turns, and back */
const toV = s => { if (s <= STOPS[0].at) return 0; for (let i = 1; i < N; i++) if (s < STOPS[i].at) return i - 1 + (s - STOPS[i - 1].at) / (STOPS[i].at - STOPS[i - 1].at); return N - 1 }, toS = v => { const i = Math.min(N - 2, Math.floor(v)); return STOPS[i].at + (STOPS[i + 1].at - STOPS[i].at) * (v - i) };

/* ---------- drawing ---------- */
let R = null, scale = Math.min(devicePixelRatio || 1, phone() ? 1.6 : 1.75), cur = A, vis = true, playing = 0, raf = 0, slow = 0, lastT = 0, time = 3, look = [0, 0], want = [0, 0], shown = false;
const size = () => { let k = scale; const cw = canvas.clientWidth, ch = canvas.clientHeight, max = phone() ? 1.0e6 : 2.4e6; if (cw * ch * k * k > max) k = Math.sqrt(max / cw / ch); const w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h } };
const span = () => run.offsetHeight - innerHeight, target = () => A + clamp(-run.getBoundingClientRect().top / Math.max(1, span())) * (B - A), topOf = s => run.offsetTop + (s - A) / (B - A) * span(), show = (el, o) => { el.style.opacity = o; el.style.visibility = o < .02 ? 'hidden' : 'visible' };
function paint() {
  const r = R.draw(cur, {time, look}); setStop(r.key); show($('open'), clamp(1 - (cur - A - .6) / 4)); const d = clamp((cur - 26) / 9); show($('line'), d); show($('dash'), d); stage.style.setProperty('--veil', d);
  const v = toV(cur), f = v / (N - 1); document.querySelector('#turns .d').style.cssText = `stroke-dasharray:${f} 2`; $('knob').style.left = turnX(v) / 60 * 100 + '%'; $('knob').style.top = f * 100 + '%';
  if (!shown) { shown = true; root.classList.add('ready') }
}
function tick(t) {
  raf = 0; if (!R) return; const real = t - lastT, dt = Math.min(50, real || 16); lastT = t;
  if (playing) { const m = span(); playing += dt / 1000 * m / 72; scrollTo({top: run.offsetTop + Math.min(m, playing), behavior: 'instant'}); if (playing >= m) stopPlay() }
  const g = target(), d = g - cur; cur = calm ? g : Math.abs(d) < .004 ? g : cur + d * (1 - Math.exp(-dt / 170)); if (!calm) { time += dt / 1000; look = look.map((v, i) => v + (want[i] - v) * (1 - Math.exp(-dt / 260))) }
  size(); paint();
  if (real > 30 && real < 400) { if (++slow > 20 && scale > .6) { scale = Math.max(.6, scale * .82); slow = 0 } } else slow = Math.max(0, slow - 1);
  if (vis && !document.hidden && (!calm || playing || cur !== g)) ask();
}
const ask = () => { if (!raf && R) raf = requestAnimationFrame(tick) };
const stopPlay = () => { if (playing) { playing = 0; ask() } };
const goTo = (s, smooth) => { stopPlay(); scrollTo({top: topOf(s), behavior: smooth && !calm ? 'smooth' : 'instant'}) };
function begin() {
  try { R = window.SNOW_SCENE.start(canvas, {small: phone()}) } catch (e) { console.error(e); R = null }
  if (!R) { root.classList.add('still'); return }
  const word = () => { R.setWord('SNOW', innerWidth < innerHeight); ask() }; word(); document.fonts?.load('700 expanded 100px Archivo', 'SNOW').then(word).catch(() => { });
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) ask(); else stopPlay() }).observe(run);
  addEventListener('scroll', () => { if (vis) ask() }, {passive: true}); addEventListener('resize', ask); document.addEventListener('visibilitychange', ask);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); R = null; root.classList.remove('ready'); root.classList.add('still') });
  size(); cur = target(); ask();
}
for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, e => { if (playing && e.target.id !== 'play') stopPlay() }, {passive: true});
$('play').addEventListener('click', () => { if (playing) return stopPlay(); playing = Math.max(1, scrollY - run.offsetTop); ask() });
/* before the drop, the pointer draws in the snow; after it, the pointer leans the camera */
stage.addEventListener('pointermove', e => { if (!R) return; const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; if (e.pointerType === 'mouse') want = cur > A + 6 ? [x, y] : [x * .3, y * .3]; if (cur < A + 2.5 && !e.target.closest('header,button,a')) { R.drawTo(R.pick(x, y)); ask() } else R.drawTo(null) });
for (const k of ['pointerleave', 'pointerup', 'pointercancel']) stage.addEventListener(k, () => R && R.drawTo(null));
{ let drag = false; const slot = $('turns'), pull = e => { const r = slot.getBoundingClientRect(); goTo(toS(clamp((e.clientY - r.top) / r.height) * (N - 1))) }; slot.addEventListener('pointerdown', e => { drag = true; slot.setPointerCapture(e.pointerId); pull(e); e.preventDefault() }); slot.addEventListener('pointermove', e => { if (drag) pull(e) }); for (const k of ['pointerup', 'pointercancel']) slot.addEventListener(k, () => { drag = false }) }
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]'), tag = e.target.closest('[data-tag]');
  if (go) { const s = STOPS.find(x => x.key === go.dataset.go).at; goTo(s, Math.abs(s - cur) < 170) }
  if (tag) { const s = $('sport'); s.value = tag.dataset.tag; s.dispatchEvent(new Event('change', {bubbles: true})); $('v-list').click(); $('calendar').scrollIntoView() }
  if (e.target.closest('[data-add]')) $('addev-btn')?.click();
});
setStop('freeride'); requestAnimationFrame(() => setTimeout(begin, 30));

/* open the calendar on the first month that has events */
{ const f = EV.filter(e => e.start && e.end >= TODAY).map(e => e.start).sort()[0]; if (f && f.slice(0, 7) > TODAY.slice(0, 7)) API.showMonth(f.slice(0, 7)) }

/* ---------- the season: 52 groomed lanes, and the tracks each event leaves in them ---------- */
{ const WK = []; /* January 1, 2027 is a Friday */
  for (let i = 0; i < 52; i++) { const a = new Date(2027, 0, 1 + i * 7), b = new Date(2027, 0, 3 + i * 7), o = {a: iso(a), b: iso(b), m: a.getMonth()}; o.list = EV.filter(e => e.start && !e.recurring && e.start <= o.b && e.end >= o.a).sort((x, y) => y.clash.length - x.clash.length || x.name.localeCompare(y.name)); WK.push(o) }
  const cv = $('slope'), hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) };
  /* the snow is a height picture, lit by a low sun from the left */
  function slope() {
    const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw) return; const lane = Math.max(8, Math.min(34, Math.round(cw * Math.min(2, devicePixelRatio || 1) / 52))), W = lane * 52, H = Math.max(2, Math.round(W * ch / cw)), h = new Float32Array(W * H), red = new Uint8Array(W * H), rib = Math.max(2.4, lane / 9), u = lane / 28;
    for (let x = 0; x < W; x++) { const q = x % lane, edge = Math.min(q, lane - 1 - q), r = .20 * u * Math.sin(x / rib * Math.PI * 2) + (edge < 1.2 * u ? .9 * u : 0); for (let y = 0; y < H; y++) h[y * W + x] = r + .16 * u * (hash(x * 3.1 + y * 57.7) - .5) }
    WK.forEach((w, i) => { const T = []; w.list.forEach((e, k) => { const sb = e.sports.includes('Snowboard'), sk = e.sports.includes('Ski'), c = e.clash.length > 0; if (sb || !sk) T.push({k, c, w: 2.1, g: 0}); if (sk) T.push({k, c, w: 1.0, g: 1.9}) });
      const n = T.length, room = Math.max(.3, Math.min(1, 7.4 / Math.max(1, n * 1.35))), step = 25 / Math.max(1, n); T.forEach((t, j) => { const c0 = i * lane + lane / 2 + (n > 1 ? (j - (n - 1) / 2) * step * .82 * u : 0), amp = Math.min(8, 11 / Math.sqrt(n)) * u, len = H / (3.2 + 1.6 * hash(i * 7 + j)), ph = hash(i * 13 + j * 5) * 6.28;
        for (let y = 0; y < H; y++) { const a = y / len * 6.283 + ph, cx = c0 + amp * Math.sin(a), sl = Math.abs(Math.cos(a)), wd = t.w * u * room * (1.15 - .3 * sl), side = Math.sin(a); for (const o of t.g ? [-t.g, t.g] : [0]) { const m = cx + o * u * Math.max(.62, room), r = Math.ceil(wd * 3 + 1); for (let x = Math.max(i * lane + 1, Math.floor(m - r)); x <= Math.min((i + 1) * lane - 2, m + r); x++) { const d = (x - m) / wd, q = y * W + x; if (Math.abs(d) < 1) { h[q] = Math.min(h[q], -(1 - d * d * d * d) * 2.5 * u * (.7 + .3 * room)); if (t.c) red[q] = 1 } else if (Math.abs(d) < 2.6 && h[q] > -.8 * u) h[q] += (2.6 - Math.abs(d)) * .34 * u * (d * side > 0 ? 1.5 : .5) } } } }) });
    const im = new ImageData(W, H), px = im.data, rise = .36; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x, z = h[k], l = h[k - (x ? 1 : 0)], r = h[k + (x < W - 1 ? 1 : 0)], up = h[k - (y ? W : 0)], dn = h[k + (y < H - 1 ? W : 0)]; let sh = 1; for (let d = 1; d < 9 * u + 2 && d <= x; d++) { const o = h[k - d] - z - d * rise; if (o > 0) sh = Math.min(sh, 1 - Math.min(1, o * 1.6)) }
      const lit = clamp(.80 + (r - l) * .26 + (dn - up) * .10, 0, 1.15) * sh, q = k * 4; let a = 82 + 172 * lit, b = 128 + 124 * lit, c = 196 + 60 * lit; if (red[k]) { a = 150 + 74 * lit; b = 34 + 60 * lit; c = 50 + 62 * lit } px[q] = a; px[q + 1] = b; px[q + 2] = c; px[q + 3] = 255 }
    cv.width = W; cv.height = H; cv.getContext('2d').putImageData(im, 0, 0) }
  let done = 0; const draw = () => { if (cv.clientWidth !== done) { done = cv.clientWidth; slope() } }; new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); draw(); let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 200) }) } }, {rootMargin: '900px'}).observe(cv);
  $('mons').innerHTML = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map(m => `<span>${m}</span>`).join('');
  const MN = 'January February March April May June July August September October November December'.split(' ');
  const pick = i => { const w = WK[i], n = w.list.length, a = new Date(w.a + 'T12:00'), b = new Date(w.b + 'T12:00'), c = w.list.filter(e => e.clash.length).length;
    $('lane').style.left = i / 52 * 100 + '%'; $('wk-date').textContent = MN[a.getMonth()] + ' ' + a.getDate() + ' to ' + (a.getMonth() !== b.getMonth() ? MN[b.getMonth()] + ' ' : '') + b.getDate();
    $('wk-count').textContent = n ? `${n} ${n === 1 ? 'event' : 'events'}` + (c ? `, ${c} clashing.` : ', no clashes.') : 'Untouched. Nothing booked.'; $('wk').setAttribute('aria-valuetext', $('wk-date').textContent + ', ' + $('wk-count').textContent);
    $('wk-list').innerHTML = (n ? w.list.slice(0, 4).map(e => `<button data-open="${esc(e.id)}">${esc(e.name)}<span>${esc([e.city, e.state || e.country].filter(Boolean).join(', '))}</span></button>`).join('') : '<p>No snow events that we know of. A clear weekend.</p>') + `<button class="all" data-month="${w.a.slice(0, 7)}">${n > 4 ? `See all ${n} in ${MN[w.m]}` : `Open ${MN[w.m]}`}</button>` };
  const r = $('wk'); r.addEventListener('input', () => pick(+r.value)); const st = Math.max(0, WK.findIndex(w => w.b >= TODAY)); r.value = WK.reduce((q, w, i) => i >= st && w.list.length > WK[q].list.length ? i : q, st); pick(+r.value);
  document.addEventListener('click', e => { const m = e.target.closest('[data-month]'); if (m) { $('v-cal').click(); API.showMonth(m.dataset.month); $('calendar').scrollIntoView() } }) }
window.SNOW_AT = s => { cur = s; if (R) { size(); paint() } }; /* for checking one spot */
})();

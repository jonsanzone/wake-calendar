/* Runs the top of the Surf page: scrolling moves the wave from discipline to discipline, and the season section draws every weekend of 2027 as a wave. */
(() => {
const $ = id => document.getElementById(id), {S, scene, table} = window.SURF_BREAKS, STOPS = window.SURF_STOPS, EV = window.LINEUP_EVENTS || [], API = window.LINEUP_API, esc = API.esc;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, phone = () => innerWidth < 760, LAST = S.length - 1, FULL = LAST + .4;
const now = new Date(), iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), TODAY = iso(now);
const run = $('run'), canvas = $('wave'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---------- the words over the water ---------- */
/* dated events first, then waiting periods that are open for months */
const upcoming = tag => EV.filter(e => e.sports.includes(tag) && e.start && e.end >= TODAY).sort((a, b) => !!a.recurring - !!b.recurring || (a.start < b.start ? -1 : 1));
const when = e => e.recurring ? 'Window to ' + new Date(e.end + 'T12:00').toLocaleDateString('en-US', {month: 'short', day: 'numeric'}) : API.range(e);
let stop = '';
function setStop(k) {
  if (k === 'open') k = STOPS[0].key; if (k === stop) return; stop = k; const t = STOPS.find(x => x.key === k), up = upcoming(t.tag);
  $('stop-name').textContent = t.name;
  $('nexts').innerHTML = up.length ? `<span class="nx-h">Next up</span>${up.slice(0, 2).map(e => `<button data-open="${esc(e.id)}"><span>${esc(when(e))}</span>${esc(e.name)}</button>`).join('')}<button class="all" data-tag="${esc(t.tag)}">${up.length === 1 ? 'Show it on the calendar' : `Show all ${up.length} on the calendar`}</button>`
    : `<span class="nx-h">No 2027 dates found yet</span><button class="all" data-add>Add the first one</button>`;
  document.querySelectorAll('#stops button').forEach(b => b.setAttribute('aria-current', b.dataset.go === k ? 'true' : 'false'));
}
$('stops').innerHTML = STOPS.map((x, i) => `<button type="button" data-go="${x.key}" aria-label="${esc(x.name)}" style="top:${(i / (STOPS.length - 1) * 100).toFixed(2)}%"><span>${esc(x.name)}</span></button>`).join('');

/* ---------- drawing ---------- */
const R = window.SurfScene && window.SurfScene(canvas, {small: phone()});
let scale = Math.min(devicePixelRatio || 1, phone() ? 1.5 : 1.6), cur = 0, vis = true, playing = 0, raf = 0, slow = 0, lastT = 0, time = 7, dist = 11, drag = false;
if (!R) document.documentElement.classList.add('still');
const size = () => { let k = scale; const cw = canvas.clientWidth, ch = canvas.clientHeight, max = phone() ? 9e5 : 2.4e6; if (cw * ch * k * k > max) k = Math.sqrt(max / cw / ch); const w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h } };
const span = () => run.offsetHeight - innerHeight, target = () => clamp(-run.getBoundingClientRect().top / Math.max(1, span())) * FULL, topOf = p => run.offsetTop + p / FULL * span();
const show = (el, o) => { el.style.opacity = o; el.style.visibility = o < .02 ? 'hidden' : 'visible' };
function paint() {
  const p = clamp(cur, 0, LAST), s = scene(p, time, dist, canvas.width / canvas.height); R.draw(s); setStop(s.key);
  const d = clamp((p - .42) / .3); show($('open'), clamp(1 - (p - .05) / .3)); show($('line'), d); show($('dash'), d);
  const k = clamp((p - 1) / (LAST - 1)) * 100; $('fill').style.height = k + '%'; $('knob').style.top = k + '%';
}
function tick(t) {
  raf = 0; const real = t - lastT, dt = Math.min(50, real || 16); lastT = t;
  if (playing) { const m = span(); playing += dt / 1000 * m / 66; scrollTo({top: run.offsetTop + Math.min(m, playing), behavior: 'instant'}); if (playing >= m) stopPlay() }
  const g = target(), d = g - cur; cur = calm ? Math.round(g) : Math.abs(d) < .0006 ? g : cur + d * (1 - Math.exp(-dt / 150));
  size(); if (!calm) { time += dt / 1000; dist += dt / 1000 * 1.6 } paint();
  if (real > 30 && real < 400) { if (++slow > 20 && scale > .55) { scale = Math.max(.55, scale * .82); slow = 0 } } else slow = Math.max(0, slow - 1);
  if (vis && !document.hidden && (!calm || playing)) ask();
}
const ask = () => { if (!raf && R) raf = requestAnimationFrame(tick) };
const stopPlay = () => { if (playing) { playing = 0; $('play').textContent = 'Drop in'; ask() } };
const goTo = (p, smooth) => { stopPlay(); scrollTo({top: topOf(p), behavior: smooth && !calm ? 'smooth' : 'instant'}) };
if (R) {
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) ask(); else stopPlay() }).observe(run);
  addEventListener('scroll', () => { if (vis) ask() }, {passive: true}); addEventListener('resize', ask); document.addEventListener('visibilitychange', ask);
  for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, e => { if (playing && e.target.id !== 'play') stopPlay() }, {passive: true});
  $('play').addEventListener('click', () => { if (playing) return stopPlay(); if (calm) return goTo(1); playing = Math.max(1, scrollY - run.offsetTop); ask() });
  const slot = $('slot'), pull = e => { const r = slot.getBoundingClientRect(); goTo(1 + clamp((e.clientY - r.top) / r.height) * (LAST - 1)) };
  slot.addEventListener('pointerdown', e => { drag = true; slot.setPointerCapture(e.pointerId); pull(e); e.preventDefault() }); slot.addEventListener('pointermove', e => { if (drag) pull(e) }); for (const k of ['pointerup', 'pointercancel']) slot.addEventListener(k, () => { drag = false });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 1; document.documentElement.classList.add('still') });
  size(); cur = target(); ask();
  /* shape the other waves and boards ahead of time, one at a time, so scrolling never waits */
  let n = 0; const ahead = () => { if (n > LAST) return; R.upload(table(n)); const b = S[n].board; if (b) R.warm(b.key); n++; setTimeout(ahead, 90) }; setTimeout(ahead, 400);
} else setStop(STOPS[0].key);
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]'), tag = e.target.closest('[data-tag]');
  if (go) { const i = S.findIndex(x => x.key === go.dataset.go); goTo(i, Math.abs(i - cur) < 1.6) }
  if (tag) { const s = $('sport'); s.value = tag.dataset.tag; s.dispatchEvent(new Event('change', {bubbles: true})); $('v-list').click(); $('calendar').scrollIntoView() }
  if (e.target.closest('[data-add]')) $('addev-btn')?.click();
});
window.SURF_AT = (p, t = 7.3) => { cancelAnimationFrame(raf); raf = 1; cur = p; time = t; dist = t * 1.6; size(); paint() }; /* for checking one moment */

/* open the calendar on the first month that has events */
{ const f = EV.filter(e => e.start && !e.recurring && e.end >= TODAY).map(e => e.start).sort()[0]; if (f && f.slice(0, 7) > TODAY.slice(0, 7)) API.showMonth(f.slice(0, 7)) }

/* ---------- the year as swell, seen from the side ---------- */
{ const WK = [], W = window.SURF_WAVE; /* January 1, 2027 is a Friday */
  for (let i = 0; i < 52; i++) { const a = new Date(2027, 0, 1 + i * 7), b = new Date(2027, 0, 3 + i * 7), o = {a: iso(a), b: iso(b), m: a.getMonth()}; o.list = EV.filter(e => e.start && !e.recurring && e.start <= o.b && e.end >= o.a).sort((x, y) => y.clash.length - x.clash.length || x.name.localeCompare(y.name)); o.comps = o.list.filter(e => e.type === 'Contest').length; o.clash = o.list.some(e => e.clash.length && e.clash.some(c => o.list.some(z => z.name === c))); WK.push(o) }
  const max = Math.max(...WK.map(w => w.list.length)), cv = $('swell'), g = cv.getContext('2d'); let at = 0;
  /* one cross-section for each number of events: a bump when quiet, throwing when busy */
  const base = {H: 1, L: 1.12, wl: .66, round: .5, tilt: 40, reach: .8, thick: .2, tube: 3, mouth: 2.5, top: 1, shoulder: 1, fade: 9, bend: 0, z0: 0}, C = W.curves(base), shapes = {};
  const shape = n => shapes[n] || (shapes[n] = W.section({...base, top: n < 2 ? 0 : Math.min(1, .5 + .55 * n / max)}, C, -.3).pts.filter(p => p[0] < 4.2 && p[0] > -5));
  const lean = z => z < 0 ? z * .62 / (1 - z * .42) : z * .72;
  const tall = n => n ? .10 + .90 * Math.pow(n / max, .85) : .022;
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return; if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k) } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    const floor = h - 16, top = Math.min(h - 44, Math.max(w * .2, 150)), X = i => (i + .5) / 52 * w, order = WK.map((_, i) => i).filter(i => i !== at).sort((a, b) => WK[b].list.length - WK[a].list.length || a - b); order.push(at);
    for (const i of order) { const n = WK[i].list.length, H = tall(n) * top, on = i === at, P = shape(n); g.beginPath(); g.moveTo(X(i) + lean(P[0][0]) * H, floor); P.forEach(p => g.lineTo(X(i) + lean(p[0]) * H, floor - Math.max(0, p[1]) * H)); g.lineTo(X(i) + lean(P[P.length - 1][0]) * H, floor); const f = g.createLinearGradient(0, floor - H, 0, floor);
      if (on) { f.addColorStop(0, '#d8fff0'); f.addColorStop(.35, '#4fd3a8'); f.addColorStop(1, '#0b6b53') } else { f.addColorStop(0, '#1f8f72'); f.addColorStop(.55, '#0a4f3e'); f.addColorStop(1, '#032c22') }
      g.globalAlpha = on ? 1 : .86; g.fillStyle = f; g.fill(); g.globalAlpha = on ? 1 : .75; g.lineWidth = on ? 1.4 : 1; g.lineJoin = 'round'; g.strokeStyle = on ? '#fff' : '#8fdcc0'; g.stroke() }
    g.globalAlpha = 1; g.fillStyle = '#02231b'; g.fillRect(0, floor, w, 16); g.fillStyle = '#2b6353'; g.fillRect(0, floor, w, 1);
    const cl = getComputedStyle(document.documentElement).getPropertyValue('--clash'), bw = w / 52; g.fillStyle = cl; WK.forEach((x, i) => { if (x.clash) g.fillRect(X(i) - bw * .32, floor + 7, bw * .64, 2) }); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X(at), floor + 4); g.lineTo(X(at) - 5, floor + 13); g.lineTo(X(at) + 5, floor + 13); g.fill();
  }
  $('mons').innerHTML = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map(m => `<span>${m}</span>`).join('');
  const M = 'January February March April May June July August September October November December'.split(' '), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const pick = i => { at = i; const w = WK[i], n = w.list.length, a = new Date(w.a + 'T12:00'), b = new Date(w.b + 'T12:00');
    $('wk-date').textContent = M[a.getMonth()] + ' ' + a.getDate() + ' to ' + (a.getMonth() !== b.getMonth() ? M[b.getMonth()] + ' ' : '') + b.getDate();
    $('wk-count').textContent = n ? [w.comps && pl(w.comps, 'competition', 'competitions'), n - w.comps && pl(n - w.comps, 'festival or trade show', 'festivals and trade shows')].filter(Boolean).join(', ') + (w.clash ? '. Dates clash.' : '. No clashes.') : 'Flat. Nothing booked.'; $('wk').setAttribute('aria-valuetext', $('wk-date').textContent + ', ' + $('wk-count').textContent);
    $('wk-list').innerHTML = (n ? w.list.slice(0, 4).map(e => `<button data-open="${esc(e.id)}">${esc(e.name)}<span>${esc([e.city, e.state || e.country].filter(Boolean).join(', '))}</span></button>`).join('') : '<p>No surf events that we know of. A clear weekend.</p>') + `<button class="all" data-month="${w.a.slice(0, 7)}">${n > 4 ? `See all ${n} in ${M[w.m]}` : `Open ${M[w.m]}`}</button>`; draw() };
  const r = $('wk'); r.addEventListener('input', () => pick(+r.value)); r.value = WK.reduce((q, w, i) => w.b >= TODAY && w.list.length > WK[q].list.length ? i : q, 0); pick(+r.value); new ResizeObserver(draw).observe(cv);
  document.addEventListener('click', e => { const m = e.target.closest('[data-month]'); if (m) { $('v-cal').click(); API.showMonth(m.dataset.month); $('calendar').scrollIntoView() } }) }
})();

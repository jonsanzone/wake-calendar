/* Runs the top of the Wake page: scrolling moves from sport to sport, and the season section draws how busy each weekend is as a wake. */
(() => {
const $ = id => document.getElementById(id), {S, scene, SLOW, START, STILL} = window.WAKE_SPORTS, STOPS = window.WAKE_STOPS, EV = window.LINEUP_EVENTS || [], API = window.LINEUP_API, esc = API.esc;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, phone = () => innerWidth < 760, LEAD = .85, LAST = S.length - 1, FULL = LAST + LEAD + .35;
const now = new Date(), iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), TODAY = iso(now);
const run = $('run'), canvas = $('lake'), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---------- the words under the water ---------- */
const upcoming = tag => EV.filter(e => e.sports.includes(tag) && !e.recurring && e.start && e.end >= TODAY).sort((a, b) => a.start < b.start ? -1 : 1);
let stop = '';
function setStop(k) {
  if (k === stop) return; stop = k; const t = STOPS.find(x => x.key === k), up = upcoming(t.tag);
  $('stop-name').textContent = t.name; $('stop-text').textContent = t.text; $('spec').innerHTML = t.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('nexts').innerHTML = up.length ? `<span class="nx-h">${t.next || 'Next up'}</span>${up.slice(0, 2).map(e => `<button data-open="${esc(e.id)}"><span>${esc(API.range(e))}</span>${esc(e.name)}</button>`).join('')}<button class="all" data-tag="${esc(t.tag)}">${up.length === 1 ? 'Show it on the calendar' : `Show all ${up.length} on the calendar`}</button>`
    : `<span class="nx-h">No ${esc(t.name.toLowerCase())} dates found for 2027 yet</span><button class="all" data-add>Add the first one</button>`;
  document.querySelectorAll('#stops button').forEach(b => b.setAttribute('aria-current', b.dataset.go === k ? 'true' : 'false'));
}
$('stops').innerHTML = S.map((x, i) => `<button type="button" data-go="${x.key}" style="top:${(i / LAST * 100).toFixed(2)}%"><span>${esc(STOPS[i].name)}</span></button>`).join('');

/* ---------- drawing ---------- */
const R = window.WakeScene && window.WakeScene(canvas, {small: phone()});
let scale = Math.min(devicePixelRatio || 1, phone() ? 1.6 : 1.75), cur = -LEAD, vis = true, playing = 0, raf = 0, slow = 0, lastT = 0, time = 3, dist = 0, local = 0, who = '', drag = false;
if (!R) document.documentElement.classList.add('still');
const size = () => { let k = scale; const cw = canvas.clientWidth, ch = canvas.clientHeight, max = phone() ? 1.1e6 : 2.6e6; if (cw * ch * k * k > max) k = Math.sqrt(max / cw / ch); const w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h } };
const span = () => run.offsetHeight - innerHeight, target = () => clamp(-run.getBoundingClientRect().top / Math.max(1, span())) * FULL - LEAD, topOf = p => run.offsetTop + (p + LEAD) / FULL * span();
function paint() {
  const p = clamp(cur, 0, LAST), lead = clamp((cur + LEAD) / LEAD), s = scene(p, time, dist, canvas.width < canvas.height, canvas.width / canvas.height, lead, calm ? STILL[who] ?? 0 : local); if (s.key !== who) { who = s.key; local = START[who] || 0 } R.draw(s); setStop(s.key);
  const o = clamp(1 - (lead - .06) / .28), d = clamp((lead - .62) / .34); $('open').style.opacity = o; $('lever').style.opacity = d; $('lever').style.visibility = d < .02 ? 'hidden' : 'visible'; $('open').style.visibility = o < .02 ? 'hidden' : 'visible'; $('dash').style.opacity = d; $('dash').style.visibility = d < .02 ? 'hidden' : 'visible';
  const k = s.h / LAST * 100; $('fill').style.height = k + '%'; $('knob').style.top = k + '%';
  const tk = $('trick'); if (tk.textContent !== s.trick && s.trick) tk.textContent = s.trick; tk.classList.toggle('on', !!s.trick && d > .9); return s;
}
function tick(t) {
  raf = 0; const real = t - lastT, dt = Math.min(50, real || 16); lastT = t;
  if (playing) { const m = span(); playing += dt / 1000 * m / 64; scrollTo({top: run.offsetTop + Math.min(m, playing), behavior: 'instant'}); if (playing >= m) stopPlay() }
  const g = target(), d = g - cur; cur = calm ? g : Math.abs(d) < .0006 ? g : cur + d * (1 - Math.exp(-dt / 140));
  size(); if (!calm) time += dt / 1000; const s = paint(); if (!calm) { dist += s.U * SLOW * dt / 1000; local += s.speed * SLOW * dt / 1000 }
  if (real > 30 && real < 400) { if (++slow > 20 && scale > .6) { scale = Math.max(.6, scale * .82); slow = 0 } } else slow = Math.max(0, slow - 1);
  if (vis && !document.hidden && (!calm || playing || cur !== g)) ask();
}
const ask = () => { if (!raf && R) raf = requestAnimationFrame(tick) };
const stopPlay = () => { if (playing) { playing = 0; $('play').textContent = 'Take the handle'; ask() } };
const goTo = (p, smooth) => { stopPlay(); scrollTo({top: topOf(p), behavior: smooth && !calm ? 'smooth' : 'instant'}) };
if (R) {
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) ask(); else stopPlay() }).observe(run);
  addEventListener('scroll', () => { if (vis) ask() }, {passive: true}); addEventListener('resize', ask); document.addEventListener('visibilitychange', ask); document.fonts?.ready.then(() => { R.refresh(); ask() }); document.fonts?.load('600 expanded 100px Archivo', 'WAKESURFOILTRICKSBOARDJUMPHW').then(() => { R.refresh(); ask() }).catch(() => { });
  for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, e => { if (playing && e.target.id !== 'play') stopPlay() }, {passive: true});
  $('play').addEventListener('click', () => { if (playing) return stopPlay(); playing = Math.max(1, scrollY - run.offsetTop); ask() });
  const slot = $('slot'), pull = e => { const r = slot.getBoundingClientRect(); goTo(clamp((e.clientY - r.top) / r.height) * LAST) };
  slot.addEventListener('pointerdown', e => { drag = true; slot.setPointerCapture(e.pointerId); pull(e); e.preventDefault() }); slot.addEventListener('pointermove', e => { if (drag) pull(e) }); for (const k of ['pointerup', 'pointercancel']) slot.addEventListener(k, () => { drag = false });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.add('still') });
  size(); cur = target(); ask();
  const ready = () => { if (R.prepare()) setTimeout(ready, 60) }; setTimeout(ready, 500);
} else setStop('surf');
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]'), tag = e.target.closest('[data-tag]');
  if (go) { const i = S.findIndex(x => x.key === go.dataset.go); if (R) goTo(i, Math.abs(i - cur) < 1.6); else setStop(go.dataset.go) }
  if (tag) { const s = $('sport'); s.value = tag.dataset.tag; s.dispatchEvent(new Event('change', {bubbles: true})); $('v-list').click(); $('calendar').scrollIntoView() }
  if (e.target.closest('[data-add]')) $('addev-btn')?.click();
});
window.WAKE_AT = (p, d) => { cur = p; time = 3 + d * .37; dist = d; size(); paint(); local = d; STILL[who] = d; paint() }; /* for checking one moment */

/* open the calendar on the first month that has events */
{ const f = EV.filter(e => e.start && e.end >= TODAY).map(e => e.start).sort()[0]; if (f && f.slice(0, 7) > TODAY.slice(0, 7)) API.showMonth(f.slice(0, 7)) }

/* ---------- the season as a wake, seen from above ---------- */
{ const WK = []; /* January 1, 2027 is a Friday */
  for (let i = 0; i < 52; i++) { const a = new Date(2027, 0, 1 + i * 7), b = new Date(2027, 0, 3 + i * 7), o = {a: iso(a), b: iso(b), m: a.getMonth()}; o.list = EV.filter(e => e.start && !e.recurring && e.start <= o.b && e.end >= o.a).sort((x, y) => y.clash.length - x.clash.length || x.name.localeCompare(y.name)); o.up = o.list.filter(e => e.type === 'Contest').length; o.dn = o.list.length - o.up; WK.push(o) }
  const max = Math.max(...WK.map(w => Math.max(w.up, w.dn))), H = 400, mid = 200, X = i => (i + .5) / 52 * 1000, N = 16, reach = n => 9 + Math.pow(n / max, .62) * 184;
  const line = (k, sg, key) => { const f = Math.pow(k / N, 1.12), y = i => mid + sg * f * reach(WK[i][key]) ; let d = `M0 ${y(0).toFixed(1)}L${X(0).toFixed(1)} ${y(0).toFixed(1)}`; for (let i = 1; i < 52; i++) { const m = (X(i - 1) + X(i)) / 2; d += `C${m.toFixed(1)} ${y(i - 1).toFixed(1)} ${m.toFixed(1)} ${y(i).toFixed(1)} ${X(i).toFixed(1)} ${y(i).toFixed(1)}` } return d + `L1000 ${y(51).toFixed(1)}` };
  let g = ''; for (let k = 1; k <= N; k++) for (const [sg, key] of [[-1, 'up'], [1, 'dn']]) g += `<path d="${line(k, sg, key)}" opacity="${(k === N ? 1 : .20 + .42 * k / N).toFixed(2)}"/>`;
  $('trail').setAttribute('viewBox', `0 0 1000 ${H}`); $('trail').innerHTML = `<clipPath id="past"><rect id="past-r" x="0" y="0" width="0" height="${H}"/></clipPath><g class="calm">${g}</g><g class="cut" clip-path="url(#past)">${g}</g><line id="wk-line" y1="0" y2="${H}"/>`;
  $('mons').innerHTML = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map(m => `<span>${m}</span>`).join('');
  const M = 'January February March April May June July August September October November December'.split(' '), pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const show = i => { const w = WK[i], n = w.list.length, a = new Date(w.a + 'T12:00'), b = new Date(w.b + 'T12:00'), c = w.list.filter(e => e.clash.length).length, x = X(i);
    $('past-r').setAttribute('width', x); $('wk-line').setAttribute('x1', x); $('wk-line').setAttribute('x2', x); $('hull').style.left = x / 10 + '%'; $('wk-date').textContent = M[a.getMonth()] + ' ' + a.getDate() + ' to ' + (a.getMonth() !== b.getMonth() ? M[b.getMonth()] + ' ' : '') + b.getDate();
    $('wk-count').textContent = n ? [w.up && pl(w.up, 'competition', 'competitions'), w.dn && pl(w.dn, 'show or other event', 'shows and other events')].filter(Boolean).join(', ') + (c ? `. ${c} clashing.` : '. No clashes.') : 'Flat water. Nothing booked.'; $('wk').setAttribute('aria-valuetext', $('wk-date').textContent + ', ' + $('wk-count').textContent);
    $('wk-list').innerHTML = (n ? w.list.slice(0, 4).map(e => `<button data-open="${esc(e.id)}">${esc(e.name)}<span>${esc([e.city, e.state || e.country].filter(Boolean).join(', '))}</span></button>`).join('') : '<p>No wake events that we know of. A clear weekend.</p>') + `<button class="all" data-month="${w.a.slice(0, 7)}">${n > 4 ? `See all ${n} in ${M[w.m]}` : `Open ${M[w.m]}`}</button>` };
  const r = $('wk'); r.addEventListener('input', () => show(+r.value)); const st = Math.max(0, WK.findIndex(w => w.b >= TODAY)); r.value = Math.max(st, WK.reduce((q, w, i) => w.up > WK[q].up ? i : q, 0)); show(+r.value);
  document.addEventListener('click', e => { const m = e.target.closest('[data-month]'); if (m) { $('v-cal').click(); API.showMonth(m.dataset.month); $('calendar').scrollIntoView() } }) }
})();

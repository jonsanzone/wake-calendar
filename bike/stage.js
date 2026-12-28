/* Runs the top of the Bike page: scrolling rides the bike along the line, and the season profile shows how busy each weekend is. */
(() => {
const $ = id => document.getElementById(id), C = window.BIKE_COURSE, STOPS = window.BIKE_STOPS, EV = window.LINEUP_EVENTS || [], API = window.LINEUP_API, esc = API.esc;
const PAINT = '#f2b10c', DARK = '#1c1002', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, phone = () => innerWidth < 760;
const now = new Date(), iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), TODAY = iso(now);
const ride = $('ride'), canvas = $('bike3d'), S0 = 5.2, S1 = C.LEN - 17;

/* ---------- the dashboard under the bike ---------- */
const upcoming = tag => EV.filter(e => e.sports.includes(tag) && e.start && e.end >= TODAY).sort((a, b) => a.start < b.start ? -1 : 1);
let stop = '';
function setStop(k) {
  if (k === stop) return; stop = k; const t = STOPS.find(x => x.key === k), up = upcoming(t.tag);
  $('stop-name').textContent = t.name; $('stop-text').textContent = t.text; $('sp-wheel').textContent = t.wheel; $('sp-travel').textContent = t.travel;
  $('nexts').innerHTML = up.length ? `<span class="nx-h">Next up</span>${up.slice(0, 2).map(e => `<button data-open="${esc(e.id)}"><span>${esc(API.range(e))}</span>${esc(e.name)}</button>`).join('')}<button class="all" data-tag="${esc(t.tag)}">${up.length === 1 ? 'Show it on the calendar' : `Show all ${up.length} on the calendar`}</button>`
    : `<span class="nx-h">No ${esc(t.name.toLowerCase())} dates found for 2027 yet</span><button class="all" data-add>Add the first one</button>`;
  document.querySelectorAll('#map button').forEach(b => b.setAttribute('aria-current', b.dataset.go === k ? 'true' : 'false'));
}
/* the whole line, small, as the way to jump between the six */
{ const g = C.G.filter(p => p.x >= 3 && p.x <= C.G[C.G.length - 1].x - 8), x0 = g[0].x, x1 = g[g.length - 1].x, ys = g.map(p => p.y), hi = Math.max(...ys), lo = Math.min(...ys), H = 46, px = x => (x - x0) / (x1 - x0) * 1000, py = y => 3 + (hi - y) / (hi - lo) * (H - 6);
  let d = '', lx = -9; for (const p of g) { const x = px(p.x); if (x - lx < .5 && Math.abs(p.y - (g.ly ?? 1e9)) < .02) continue; d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + py(p.y).toFixed(1); lx = x; g.ly = p.y }
  $('map').innerHTML = `<div class="track"><svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="t0" d="${d}"/><clipPath id="done"><rect id="done-r" x="0" y="0" width="0" height="${H}"/></clipPath><path class="t1" d="${d}" clip-path="url(#done)"/></svg></div><div class="go">${C.marks.map((m, i) => { const a = i ? px(m.x) : 0, b = i < 5 ? px(C.marks[i + 1].x) : 1000; return `<button type="button" data-go="${m.key}" style="flex:${(b - a).toFixed(0)} 1 0">${STOPS.find(s => s.key === m.key).name}</button>` }).join('')}</div>`;
  C.mapX = s => px(C.at(s).x) }

/* names painted on the wall behind the bike */
const wall = $('wall'), centers = [17, 42, 73, 103, 131, 170];
wall.innerHTML = STOPS.map(s => `<span>${s.name}</span>`).join(''); const words = [...wall.children];
const fit = () => { const W = innerWidth; for (const w of words) { w.style.setProperty('--fs', '100px'); const k = w.offsetWidth / 100; w.style.setProperty('--fs', Math.min(W * .235, W * .94 / k).toFixed(1) + 'px') } };
fit(); document.fonts?.ready.then(fit); addEventListener('resize', fit);

/* ---------- camera ---------- */
const CAM = { street: [24, 11, 6.6, .3], park: [30, 13, 8.2, .1], vert: [17, 8, 11.5, -.5], slopestyle: [22, 10, 10.8, -.3], mountain: [35, 13, 7.6, .1], downhill: [21, 12, 10.6, -.6] };
const D = Math.PI / 180;
function camera(po, foc) {
  const s = po.s; let a = CAM.street, b = a, f = 0; C.marks.forEach((m, i) => { if (i) { const t = (s - (m.s - 5)) / 9; if (t > 0) { a = CAM[C.marks[i - 1].key]; b = CAM[m.key]; f = C.smooth(t) } } });
  const v = a.map((x, i) => x + (b[i] - x) * f); let y = 0, n = 0; for (let k = -3; k <= 5; k += .5) { y += C.at(s + k).y; n++ } y = y / n + .75;
  const asp = canvas.width / canvas.height, narrow = asp < 1, zoom = narrow ? 1.22 / Math.max(asp, .55) * .82 : Math.max(1, 1.5 / asp), start = 1 - C.smooth((s - S0) / 5);
  return { at: [foc[0] + .25, y * .45 + foc[1] * .55 + v[3] * .5, 0], yaw: (v[0] + start * 6) * D, pitch: v[1] * D, dist: (v[2] - start * (narrow ? -.9 : 1.5)) * zoom, fov: 24 * D, ox: narrow ? 0 : .16 + start * .18, oy: narrow ? -.12 - start * .40 : -.06 - start * .10, fade: [20, 34] };
}

/* ---------- scrolling ---------- */
const R = window.BikeRide && window.BikeRide(canvas, { paint: PAINT, dark: DARK, small: phone() });
let scale = Math.min(devicePixelRatio || 1, phone() ? 1.75 : 2), cur = S0, vis = true, playing = 0, raf = 0, slow = 0, lastT = 0;
if (!R) document.documentElement.classList.add('still');
const size = () => { const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h } };
const span = () => ride.offsetHeight - innerHeight, target = () => { const t = Math.max(0, Math.min(1, -ride.getBoundingClientRect().top / Math.max(1, span()))); return S0 + (S1 - S0) * t };
function paint() {
  const po = R.draw(cur, { cam: camera, pedal: 1 }); setStop(po.key);
  $('sp-angle').textContent = po.spec.ha.toFixed(1) + '°'; $('sp-base').textContent = Math.round(po.spec.wb * 1000) + ' mm';
  const W = canvas.clientWidth; words.forEach((w, i) => { const x = (centers[i] - cur) * W * .046; w.style.transform = `translate3d(calc(${x.toFixed(1)}px - 50%),0,0)`; w.style.visibility = Math.abs(x) > W * 1.6 ? 'hidden' : 'visible' });
  const o = Math.max(0, 1 - (cur - S0) / 2.6); $('open').style.opacity = o; $('open').style.visibility = o < .02 ? 'hidden' : 'visible'; wall.style.opacity = 1 - o;
  $('done-r').setAttribute('width', C.mapX(cur).toFixed(1));
  const tk = $('trick'); if (tk.textContent !== po.trick && po.trick) tk.textContent = po.trick; tk.classList.toggle('on', !!po.trick);
}
function tick(t) {
  raf = 0; const dt = Math.min(50, t - lastT || 16); lastT = t;
  if (playing) { const top = ride.offsetTop, m = span(); playing += dt / 1000 * 7.5 / (S1 - S0) * m; scrollTo({ top: top + Math.min(m, playing), behavior: 'instant' }); if (playing >= m) stopPlay() }
  const g = target(), d = g - cur; cur = calm ? g : Math.abs(d) < .004 ? g : cur + d * (1 - Math.exp(-dt / 95)); if (Math.abs(d) > 45) cur = g - Math.sign(d) * 6;
  size(); paint();
  if (dt > 34 && dt < 50) { if (++slow > 24 && scale > 1) { scale = Math.max(1, scale * .8); slow = 0 } } else slow = Math.max(0, slow - 1);
  if (vis && (playing || cur !== g)) ask();
}
const ask = () => { if (!raf && R) { raf = requestAnimationFrame(tick) } };
const stopPlay = () => { if (playing) { playing = 0; $('play').textContent = 'Ride the line'; ask() } };
const goTo = s => { stopPlay(); scrollTo({ top: ride.offsetTop + (s - S0) / (S1 - S0) * span(), behavior: 'instant' }) };
if (R) {
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) ask(); else stopPlay() }).observe(ride);
  addEventListener('scroll', () => { if (vis) ask() }, { passive: true }); addEventListener('resize', ask); new ResizeObserver(ask).observe(canvas);
  for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(k, e => { if (playing && e.target.id !== 'play') stopPlay() }, { passive: true });
  $('play').addEventListener('click', () => { if (playing) return stopPlay(); playing = Math.max(1, scrollY - ride.offsetTop); ask() });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.add('still') });
  size(); cur = target(); ask();
} else { setStop('street'); $('sp-angle').textContent = '75.5°'; $('sp-base').textContent = '945 mm' }
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]'), tag = e.target.closest('[data-tag]');
  if (go) { const m = C.marks.find(x => x.key === go.dataset.go); if (R) goTo(m.s + 1.2); setStop(go.dataset.go) }
  if (tag) { const s = $('sport'); s.value = tag.dataset.tag; s.dispatchEvent(new Event('change', { bubbles: true })); $('v-list').click(); $('calendar').scrollIntoView() }
  if (e.target.closest('[data-add]')) $('addev-btn')?.click();
});

/* open the calendar on the first month that has events */
{ const f = EV.filter(e => e.start && e.end >= TODAY).map(e => e.start).sort()[0]; if (f && f.slice(0, 7) > TODAY.slice(0, 7)) API.showMonth(f.slice(0, 7)) }

/* ---------- the season as an elevation profile ---------- */
{ const day = 864e5, first = new Date(2027, 0, 1), WK = []; /* January 1, 2027 is a Friday */
  for (let i = 0; i < 52; i++) { const a = new Date(2027, 0, 1 + i * 7), b = new Date(2027, 0, 3 + i * 7); WK.push({ a: iso(a), b: iso(b), m: a.getMonth(), list: [] }) } void day; void first;
  for (const w of WK) w.list = EV.filter(e => e.start && e.start <= w.b && e.end >= w.a).sort((x, y) => y.clash.length - x.clash.length || x.name.localeCompare(y.name));
  const max = Math.max(...WK.map(w => w.list.length)), H = 300, X = i => (i + .5) / 52 * 1000, Y = n => H - 34 - n / max * (H - 60);
  let d = `M0 ${H}L0 ${Y(WK[0].list.length)}L${X(0)} ${Y(WK[0].list.length)}`; for (let i = 1; i < 52; i++) { const a = Y(WK[i - 1].list.length), b = Y(WK[i].list.length), m = (X(i - 1) + X(i)) / 2; d += `C${m.toFixed(2)} ${a.toFixed(1)} ${m.toFixed(2)} ${b.toFixed(1)} ${X(i).toFixed(2)} ${b.toFixed(1)}` } d += `L1000 ${Y(WK[51].list.length)}L1000 ${H}Z`;
  $('prof').setAttribute('viewBox', `0 0 1000 ${H}`); $('prof').innerHTML = `<path class="mass" d="${d}"/><clipPath id="mass-c"><path d="${d}"/></clipPath><rect id="wk-bar" y="0" width="${1000 / 52}" height="${H}" clip-path="url(#mass-c)"/>`;
  $('mons').innerHTML = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map(m => `<span>${m}</span>`).join('');
  const M = 'January February March April May June July August September October November December'.split(' ');
  const show = i => { const w = WK[i], n = w.list.length, a = new Date(w.a + 'T12:00'), b = new Date(w.b + 'T12:00'), c = w.list.filter(e => e.clash.length).length;
    $('wk-bar').setAttribute('x', i / 52 * 1000); $('wk-date').textContent = M[a.getMonth()] + ' ' + a.getDate() + ' to ' + (a.getMonth() !== b.getMonth() ? M[b.getMonth()] + ' ' : '') + b.getDate();
    $('wk-count').textContent = n ? `${n} event${n > 1 ? 's' : ''}${c ? `, ${c} clashing` : ', no clashes'}` : 'Nothing booked'; $('wk').setAttribute('aria-valuetext', $('wk-date').textContent + ', ' + $('wk-count').textContent);
    $('wk-list').innerHTML = (n ? w.list.slice(0, 4).map(e => `<button data-open="${esc(e.id)}">${esc(e.name)}<span>${esc([e.city, e.country].filter(Boolean).join(', '))}</span></button>`).join('') : '<p>No bike events that we know of. A clear weekend.</p>') + `<button class="all" data-month="${w.a.slice(0, 7)}">${n > 4 ? `See all ${n} in ${M[w.m]}` : `Open ${M[w.m]}`}</button>` };
  const r = $('wk'); r.addEventListener('input', () => show(+r.value)); const st = Math.max(0, WK.findIndex(w => w.b >= TODAY)); r.value = Math.max(st, WK.findIndex(w => w.list.length === max)); show(+r.value);
  document.addEventListener('click', e => { const m = e.target.closest('[data-month]'); if (m) { $('v-cal').click(); API.showMonth(m.dataset.month); $('calendar').scrollIntoView() } }) }
})();

/* The season section of the Wake page: how busy each weekend of 2027 is, drawn as a wake seen from above. */
(() => {
const $ = id => document.getElementById(id), EV = window.LINEUP_EVENTS || [], API = window.LINEUP_API, esc = API.esc;
const now = new Date(), iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), TODAY = iso(now);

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

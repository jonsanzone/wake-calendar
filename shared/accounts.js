/* Member accounts for every industry page: sign up, sign in, profile with industry check boxes,
   and adding events (with live stream links for event coordinators).
   Uses Supabase when shared/supabase-config.js has a project URL and publishable key.
   Without it (or inside the Claude preview) it runs as a demo that saves on this device only.
   A change here changes ALL six pages. */
(() => {
  const SB_LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.min.js';
  const CFG = window.LINEUP_SUPABASE || {};
  const ROLES = { rep: 'Industry rep', brand: 'Manufacturer or brand', dealer: 'Dealer', athlete: 'Athlete' };
  const TYPES = [['Contest', 'Competition'], ['Trade show', 'Trade show'], ['Demo day / dealer event', 'Demo day or dealer event'], ['Festival', 'Festival'], ['Boat show', 'Boat show']];
  const LKEY = 'lineup-demo-account-v1';
  let API = null, sb = null, user = null, profile = null, mode = 'demo', events = [], names = {}, isAdmin = false, pending = 0;

  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const https = u => /^https:\/\/[^\s]+$/i.test(u || '') ? u : null;
  const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '');
  const canAdd = p => !!p && (p.role !== 'athlete' || p.coord) && (p.inds || []).length > 0;
  const FREE = new Set(["gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "yahoo.com.au", "ymail.com", "rocketmail.com", "hotmail.com", "hotmail.co.uk", "outlook.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "pm.me", "gmx.com", "gmx.net", "mail.com", "zoho.com", "yandex.com", "qq.com", "163.com", "bigpond.com", "optusnet.com.au", "comcast.net", "att.net", "verizon.net", "sbcglobal.net", "cox.net", "charter.net", "hey.com", "fastmail.com", "tutanota.com", "duck.com"]);
  const workEmail = e => { const d = String(e || '').toLowerCase().split('@')[1] || ''; return !!d && !FREE.has(d) };
  const approved = p => !!p && p.approved !== false;

  /* ---------- storage: Supabase or this device ---------- */
  const local = () => { try { return JSON.parse(localStorage.getItem(LKEY) || '{}') } catch (_) { return {} } };
  const saveLocal = v => { try { localStorage.setItem(LKEY, JSON.stringify(v)) } catch (_) {} };
  const B = {
    async init() {
      const inClaude = !!(window.claude && window.claude.use);
      if (!inClaude && https(CFG.url) && CFG.key) {
        try {
          await new Promise((ok, no) => { const s = document.createElement('script'); s.src = SB_LIB; s.onload = ok; s.onerror = no; document.head.appendChild(s) });
          sb = window.supabase.createClient(CFG.url, CFG.key);
          mode = 'live';
          const { data } = await sb.auth.getSession();
          user = data.session?.user || null;
          sb.auth.onAuthStateChange(async (_e, s) => { const was = user?.id; user = s?.user || null; if (was !== user?.id) { await B.loadProfile(); paint(); await loadEvents() } });
        } catch (_) { sb = null; mode = 'demo' }
      }
      if (mode === 'demo') { const L = local(); user = L.signedIn ? { id: 'demo-me', email: L.email || '' } : null }
      await B.loadProfile();
    },
    async loadProfile() {
      profile = null; isAdmin = false; pending = 0;
      if (!user) return;
      if (mode === 'live') {
        const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle(); profile = data || null;
        try { const { data: a, error } = await sb.from('admins').select('id').eq('id', user.id).maybeSingle(); isAdmin = !error && !!a } catch (_) {}
        if (isAdmin) { try { const { count } = await sb.from('profiles').select('id', { count: 'exact', head: true }).eq('approved', false); pending = count || 0 } catch (_) {} }
      }
      else profile = local().profile || null;
    },
    async signUp(email, pw) {
      if (mode === 'live') { const { data, error } = await sb.auth.signUp({ email, password: pw, options: { emailRedirectTo: location.href.split('#')[0] } }); if (error) throw error; user = data.session?.user || null; return !!data.session }
      const L = local(); L.signedIn = true; L.email = email; saveLocal(L); user = { id: 'demo-me', email }; return true;
    },
    async signIn(email, pw) {
      if (mode === 'live') { const { data, error } = await sb.auth.signInWithPassword({ email, password: pw }); if (error) throw error; user = data.user; return }
      const L = local(); L.signedIn = true; L.email = email; saveLocal(L); user = { id: 'demo-me', email };
    },
    async signOut() { if (mode === 'live') await sb.auth.signOut(); else { const L = local(); L.signedIn = false; saveLocal(L) } user = null; profile = null },
    async members() {
      if (mode !== 'live') { const p = local().profile; return p ? [{ id: 'demo-me', ...p, approved: true }] : [] }
      const { data, error } = await sb.from('profiles').select('id,name,org,role,inds,coord,approved,email_domain,updated_at').order('approved').order('updated_at', { ascending: false }).limit(500);
      if (error) throw error; return data;
    },
    async setApproved(id, ok) { if (mode !== 'live') return; const { error } = await sb.rpc('set_approved', { member: id, ok }); if (error) throw error },
    async saveProfile(rec) {
      if (mode === 'live') { const { error } = await sb.from('profiles').upsert({ id: user.id, ...rec, updated_at: new Date().toISOString() }); if (error) throw error }
      else { const L = local(); L.profile = rec; saveLocal(L) }
      profile = rec;
    },
    async listEvents(ind) {
      if (mode === 'live') {
        const { data, error } = await sb.from('events').select('*').eq('ind', ind).order('start_date').limit(1000); if (error) throw error;
        const owners = [...new Set(data.map(r => r.owner))];
        if (owners.length) { const { data: ps } = await sb.from('profiles').select('id,name,org,role').in('id', owners); for (const p of ps || []) names[p.id] = p }
        return data;
      }
      const L = local(); if (L.profile) names['demo-me'] = L.profile;
      return (L.events || []).filter(r => r.ind === ind);
    },
    async saveEvent(rec, id) {
      if (mode === 'live') {
        const q = id ? sb.from('events').update(rec).eq('id', id).select().single() : sb.from('events').insert(rec).select().single();
        const { data, error } = await q; if (error) throw error; return data.id;
      }
      const L = local(); L.events = L.events || []; const nid = id || ('d' + Date.now().toString(36));
      L.events = L.events.filter(r => r.id !== nid).concat([{ ...rec, id: nid, owner: 'demo-me' }]); saveLocal(L); return nid;
    },
    async deleteEvent(id) {
      if (mode === 'live') { const { error } = await sb.from('events').delete().eq('id', id); if (error) throw error; return }
      const L = local(); L.events = (L.events || []).filter(r => r.id !== id); saveLocal(L);
    }
  };

  /* ---------- member events into the calendar ---------- */
  const toEvent = r => {
    const p = names[r.owner];
    const stream = https(r.stream_url);
    return {
      id: 'm-' + r.id, rid: r.id, ind: r.ind, name: r.name, type: r.type, sports: r.sport ? [r.sport] : [],
      start: r.start_date, end: r.end_date || r.start_date, when: null, city: r.city || '', state: r.state || '', country: r.country || '',
      region: r.region || r.country || '', org: r.org || p?.org || '', link: https(r.link) || '', clash: [], notes: r.notes || '', recurring: false,
      user: true, owner: r.owner, mine: !!user && r.owner === user.id, byName: p ? p.name + (p.org && p.org !== p.name ? ', ' + p.org : '') : 'A member',
      ...(stream ? { live: stream, liveName: r.org || p?.name || 'Event coordinator', liveNote: 'Stream link added by the event coordinator. Anyone can watch, no account needed.' } : {}),
      raw: r
    };
  };
  async function loadEvents() {
    try { events = (await B.listEvents(API.HERE)).filter(r => r && isDate(r.start_date)).map(toEvent) } catch (_) { events = [] }
    API.setMemberEvents(events);
  }

  /* ---------- UI ---------- */
  let dlg;
  function paint() {
    const b = $('acct-btn'); if (!b) return;
    b.textContent = user ? (profile?.name ? profile.name.split(' ')[0] : 'My account') + (isAdmin && pending ? ' · ' + pending + ' to approve' : '') : 'Sign in';
  }
  function shell(title, sub, body) {
    dlg.innerHTML = `<div class="dh"><div class="lbl">${esc(sub)}</div><h2 id="acct-title">${esc(title)}</h2><button class="x" data-acct-close aria-label="Close">×</button></div><div class="db">${body}</div>`;
    if (!dlg.open) dlg.showModal();
  }
  const demoNote = () => mode === 'demo' ? `<p class="msg">Demo: accounts and events you add here are saved on this device only. Real sign-ups switch on once the site is connected to its database.</p>` : '';

  function openSignIn(view = 'in', note = '') {
    shell(view === 'up' ? 'Create your account' : 'Sign in', 'Lineup account', `
      <form id="acct-auth" class="pform" data-view="${view}">
        <label class="full">${view === 'up' ? 'Work email' : 'Email'}<input id="acct-email" type="email" autocomplete="email" required></label>
        <label class="full">Password<input id="acct-pw" type="password" autocomplete="${view === 'up' ? 'new-password' : 'current-password'}" minlength="8" required></label>
        <div class="full"><button class="btn" type="submit">${view === 'up' ? 'Create account' : 'Sign in'}</button>
        <p class="msg" id="acct-msg">${esc(note)}</p>
        <p class="msg">${view === 'up' ? 'Already have an account? <a href="#" data-acct-view="in">Sign in</a>' : 'New here? <a href="#" data-acct-view="up">Create an account</a> with your work email. Every new account is checked before it can add events.'}</p></div>
      </form>${demoNote()}`);
  }

  function openProfile(msg = '') {
    const p = profile || { role: 'rep', inds: [API.HERE], coord: false };
    const regions = API.REG.map(([v, t]) => `<option value="${esc(v)}"${(p.region || '') === v ? ' selected' : ''}>${esc(v ? t.trim() : 'Any region')}</option>`).join('');
    shell(profile ? 'Your account' : 'Finish registering', user?.email || 'Lineup account', `
      <form id="acct-profile" class="pform">
        <label>I am<select id="ap-role">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}"${p.role === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Name<input id="ap-name" required maxlength="60" value="${esc(p.name || '')}" placeholder="Your name or brand name"></label>
        <label>Company or brand<input id="ap-org" maxlength="60" value="${esc(p.org || '')}" placeholder="For example, the brand you rep"></label>
        <label>Home region<select id="ap-region">${regions}</select></label>
        <fieldset><legend>Industries you work in (tick every one that applies)</legend>${Object.values(API.IND).map(i => `<label class="chk"><input type="checkbox" name="ap-ind" value="${esc(i.key)}"${(p.inds || []).includes(i.key) ? ' checked' : ''}> ${esc(i.label)}</label>`).join('')}</fieldset>
        <fieldset><legend>Event coordinator</legend><label class="chk"><input type="checkbox" id="ap-coord"${p.coord ? ' checked' : ''}> I run events and want to add YouTube or other live stream links that anyone can watch</label></fieldset>
        <label class="full">About<textarea id="ap-bio" rows="3" maxlength="600" placeholder="Optional">${esc(p.bio || '')}</textarea></label>
        ${profile ? `<p class="msg full" style="margin:0">${approved(profile) ? 'Account approved. You can add events.' : 'Waiting for approval. You can add events once your account is approved.'}</p>` : `<p class="msg full" style="margin:0">New accounts are checked before they can add events. You'll be able to add events once yours is approved.</p>`}
        <div class="full"><button class="btn" type="submit">${profile ? 'Save' : 'Finish registering'}</button> ${isAdmin ? `<button class="btn ghost" type="button" data-acct-admin>Approve members${pending ? ' (' + pending + ')' : ''}</button> ` : ''}<button class="btn ghost" type="button" data-acct-out>Sign out</button>
        <p class="msg" id="acct-msg">${esc(msg)}</p></div>
      </form>${demoNote()}`);
  }

  async function openAdmin(note = '') {
    let list = [];
    try { list = await B.members() } catch (err) { return openProfile("Couldn't load members: " + (err?.message || '')) }
    const row = m => `<div class="mrow"><div><b>${esc(m.name)}</b>${m.org ? ' · ' + esc(m.org) : ''}<br><small>${m.email_domain ? '@' + esc(m.email_domain) + ' · ' : ''}${esc(ROLES[m.role] || 'Member')}${m.coord ? ' · Event coordinator' : ''} · ${esc((m.inds || []).map(k => API.IND[k]?.label || k).join(', ') || 'No industries')}</small></div>
      <span class="st${m.approved ? ' bk' : ''}">${m.approved ? 'Approved' : 'Waiting'}</span>
      <button class="btn${m.approved ? ' ghost' : ''}" data-approve="${esc(m.id)}" data-ok="${m.approved ? '0' : '1'}">${m.approved ? 'Remove approval' : 'Approve'}</button></div>`;
    shell('Approve members', 'Admin', `<p class="msg">${esc(note)}</p>${list.length ? `<div class="mlist">${list.map(row).join('')}</div>` : '<p class="msg">No members yet.</p>'}
      <p class="msg">Approved members can add events to the industries they ticked. Removing approval stops new events, and events they already added stay up until you delete them in Supabase.</p>`);
  }

  function openAdd(editId) {
    if (!user) return openSignIn('in', 'Sign in or create an account to add events.');
    if (!profile) return openProfile('Finish registering first, then you can add events.');
    if (!approved(profile)) return openProfile('Your account is waiting for approval. You can add events once it is approved.');
    if (!canAdd(profile)) return openProfile('Adding events is for industry reps, manufacturers, dealers and event coordinators. Change "I am" or tick Event coordinator.');
    const e = editId ? API.get(editId) : null; const r = e?.raw || {};
    const inds = profile.inds.filter(k => API.IND[k]);
    const ind = r.ind || (inds.includes(API.HERE) ? API.HERE : inds[0]);
    if (!inds.length) return openProfile('Tick at least one industry to add events.');
    const sportOpts = k => (API.IND[k]?.sports || []).map(s => `<option${r.sport === s ? ' selected' : ''}>${esc(s)}</option>`).join('');
    const regions = API.REG.filter(([v]) => v).map(([v, t]) => `<option value="${esc(v)}"${(r.region || profile.region) === v ? ' selected' : ''}>${esc(t.trim())}</option>`).join('');
    shell(e ? 'Edit event' : 'Add an event', 'Calendar', `
      <form id="acct-event" class="pform" data-edit="${esc(r.id || '')}">
        <label>Calendar<select id="ae-ind">${inds.map(k => `<option value="${esc(k)}"${k === ind ? ' selected' : ''}>${esc(API.IND[k].label)}</option>`).join('')}</select></label>
        <label>Sport<select id="ae-sport">${sportOpts(ind)}</select></label>
        <label class="full">Event name<input id="ae-name" required maxlength="90" value="${esc(r.name || '')}"></label>
        <label>Type<select id="ae-type">${TYPES.filter(([v]) => v !== 'Boat show' || ind === 'wake').map(([v, l]) => `<option value="${esc(v)}"${r.type === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label>Organizer<input id="ae-org" maxlength="60" value="${esc(r.org || profile.org || '')}"></label>
        <label>Start date<input id="ae-start" type="date" required value="${esc(r.start_date || '')}"></label>
        <label>End date<input id="ae-end" type="date" value="${esc(r.end_date || '')}"></label>
        <label>City or venue<input id="ae-city" maxlength="60" value="${esc(r.city || '')}"></label>
        <label>State or province<input id="ae-state" maxlength="40" value="${esc(r.state || '')}"></label>
        <label>Country<input id="ae-country" maxlength="40" value="${esc(r.country || '')}" placeholder="USA"></label>
        <label>Region (used to flag clashes)<select id="ae-region">${regions}</select></label>
        <label class="full">Event website<input id="ae-link" type="url" maxlength="300" value="${esc(r.link || '')}" placeholder="https://"></label>
        ${profile.coord ? `<label class="full">Live stream link (YouTube or any streaming page)<input id="ae-stream" type="url" maxlength="300" value="${esc(r.stream_url || '')}" placeholder="https://www.youtube.com/@yourchannel/live"></label><p class="msg full" style="margin:-10px 0 0">Shows a Watch live button that anyone can open, no account needed.</p>`
        : `<p class="msg full">Want to add a live stream link? Tick Event coordinator in <a href="#" data-acct-profile>your account</a>.</p>`}
        <label class="full">Notes<textarea id="ae-notes" rows="3" maxlength="600">${esc(r.notes || '')}</textarea></label>
        <div class="full"><button class="btn" type="submit">${e ? 'Save changes' : 'Add to calendar'}</button><p class="msg" id="acct-msg"></p></div>
      </form>${demoNote()}`);
  }

  async function onSubmit(ev) {
    const f = ev.target; if (!f.id || !f.id.startsWith('acct-')) return;
    ev.preventDefault(); ev.stopPropagation();
    const msg = t => { const m = $('acct-msg'); if (m) m.textContent = t };
    const v = id => ($(id)?.value || '').trim();
    const btn = f.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
    try {
      if (f.id === 'acct-auth') {
        const email = v('acct-email'), pw = $('acct-pw').value;
        if (f.dataset.view === 'up') {
          if (mode === 'live' && !workEmail(email)) { msg('Please use your work email, for example name@yourbrand.com. Lineup is for people in the industry, so personal emails like Gmail or Yahoo can\'t register.'); return }
          const signedIn = await B.signUp(email, pw);
          if (!signedIn) { openSignIn('in', 'Check your email and click the link to confirm your account, then sign in here.'); return }
        } else await B.signIn(email, pw);
        await B.loadProfile(); paint(); await loadEvents();
        if (!profile) openProfile(); else dlg.close();
      } else if (f.id === 'acct-profile') {
        const inds = [...f.querySelectorAll('input[name=ap-ind]:checked')].map(i => i.value);
        if (!inds.length) { msg('Tick at least one industry.'); return }
        const rec = { role: v('ap-role'), name: v('ap-name').slice(0, 60), org: v('ap-org').slice(0, 60) || null, region: $('ap-region').value || null, inds, coord: $('ap-coord').checked, bio: v('ap-bio').slice(0, 600) || null };
        if (!rec.name) { msg('Add your name.'); return }
        await B.saveProfile(rec); names[user.id] = rec; paint(); await loadEvents();
        msg('Saved.');
      } else if (f.id === 'acct-event') {
        const start = v('ae-start'), end = v('ae-end') || start;
        if (!isDate(start)) { msg('Pick a start date.'); return }
        if (end < start) { msg('The end date is before the start date.'); return }
        const link = v('ae-link'), stream = v('ae-stream');
        if (link && !https(link)) { msg('The website link must start with https://'); return }
        if (stream && !https(stream)) { msg('The stream link must start with https://'); return }
        const rec = { ind: $('ae-ind').value, name: v('ae-name').slice(0, 90), type: $('ae-type').value, sport: $('ae-sport').value || null, start_date: start, end_date: end,
          city: v('ae-city') || null, state: v('ae-state') || null, country: v('ae-country') || null, region: $('ae-region').value || null, org: v('ae-org') || null,
          link: link || null, stream_url: profile.coord ? (stream || null) : null, notes: v('ae-notes') || null };
        if (!rec.name) { msg('Add the event name.'); return }
        const id = await B.saveEvent(rec, f.dataset.edit || null);
        if (rec.ind !== API.HERE) { dlg.close(); location.href = '../' + encodeURIComponent(rec.ind) + '/index.html'; return }
        await loadEvents(); dlg.close(); API.showMonth(start.slice(0, 7)); API.open('m-' + id);
      }
    } catch (err) { msg(err?.message ? 'Something went wrong: ' + err.message : "Couldn't save. Please try again.") }
    finally { if (btn) btn.disabled = false }
  }

  async function onClick(ev) {
    const t = ev.target.closest('#acct-btn,#addev-btn,[data-acct-close],[data-acct-view],[data-acct-out],[data-acct-profile],[data-acct-admin],[data-approve],[data-editev],[data-delev]'); if (!t) return;
    ev.preventDefault();
    if (t.id === 'acct-btn') user ? openProfile() : openSignIn();
    else if (t.id === 'addev-btn') openAdd();
    else if (t.dataset.acctClose !== undefined) dlg.close();
    else if (t.dataset.acctView) openSignIn(t.dataset.acctView);
    else if (t.dataset.acctOut !== undefined) { await B.signOut(); paint(); await loadEvents(); dlg.close() }
    else if (t.dataset.acctProfile !== undefined) openProfile();
    else if (t.dataset.acctAdmin !== undefined) openAdmin();
    else if (t.dataset.approve) {
      t.disabled = true;
      try { await B.setApproved(t.dataset.approve, t.dataset.ok === '1'); await B.loadProfile(); paint(); openAdmin('Saved.') }
      catch (err) { t.disabled = false; openAdmin("Couldn't save: " + (err?.message || '')) }
    }
    else if (t.dataset.editev) { API.close(); openAdd(t.dataset.editev) }
    else if (t.dataset.delev) {
      const e = API.get(t.dataset.delev); if (!e?.mine) return;
      if (!t.dataset.sure) { t.dataset.sure = '1'; t.textContent = 'Tap again to delete'; return }
      try { await B.deleteEvent(e.rid); API.close(); await loadEvents() } catch (_) { t.textContent = "Couldn't delete" }
    }
  }

  async function start() {
    API = window.LINEUP_API; if (!API) return;
    dlg = document.createElement('dialog'); dlg.id = 'acct-dlg'; dlg.setAttribute('aria-labelledby', 'acct-title'); document.body.appendChild(dlg);
    const top = document.querySelector('header .top');
    if (top) { const b = document.createElement('button'); b.id = 'acct-btn'; b.className = 'acct-btn'; b.type = 'button'; b.textContent = 'Sign in'; top.appendChild(b) }
    const bar = document.querySelector('.bar .wrap');
    if (bar) { const a = document.createElement('button'); a.id = 'addev-btn'; a.className = 'btn'; a.type = 'button'; a.textContent = 'Add event'; bar.appendChild(a) }
    document.addEventListener('submit', onSubmit, true);
    document.addEventListener('click', onClick);
    document.addEventListener('change', ev => { if (ev.target.id === 'ae-ind') { const s = $('ae-sport'); if (s) s.innerHTML = (API.IND[ev.target.value]?.sports || []).map(x => `<option>${esc(x)}</option>`).join('') } });
    await B.init(); paint(); await loadEvents();
  }
  if (window.LINEUP_API) start(); else window.addEventListener('lineup:ready', start, { once: true });
})();

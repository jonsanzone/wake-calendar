/* Shared calendar engine for every industry page: calendar, list, filters, event pages,
   livestream and scoring, appearances board. A change here changes ALL six pages.
   Each page sets window.LINEUP_PAGE (page.js) and window.LINEUP_EVENTS (events.js) before loading this. */
{
const EV=(window.LINEUP_EVENTS||[]).slice();
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https:\/\//i.test(u||'')?u:null;
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const TODAY=key(new Date());
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const fmt=(s,y)=>{const d=pd(s);return MN[d.getMonth()].slice(0,3)+' '+d.getDate()+(y?', '+d.getFullYear():'')};
const range=e=>!e.start?e.when:e.start===e.end?fmt(e.start):(e.start.slice(0,7)===e.end.slice(0,7)?fmt(e.start)+'–'+pd(e.end).getDate():fmt(e.start)+' – '+fmt(e.end));
const place=e=>[e.city,e.state,e.country].filter(Boolean).join(', ');
const IND=Object.fromEntries((window.LINEUP_INDUSTRIES||[]).map(i=>[i.key,i]));
const PAGE=window.LINEUP_PAGE||{};
const HERE=IND[PAGE.ind]?PAGE.ind:Object.keys(IND)[0];
for(const e of EV){e.ind=IND[e.ind]?e.ind:HERE;}
const tLabel=t=>t==='Contest'?'Competition':t;
/* event type colors: each type has its own color (see --t-* in base.css) */
const TKEY=t=>({'Contest':'comp','Trade show':'trade','Demo day / dealer event':'demo','Festival':'fest','Festival / tie-up':'fest','Boat show':'boat'}[t]||'other');
const TSYN={comp:'competition contest race comp',trade:'trade show expo',demo:'demo day dealer event test ride',fest:'festival tie-up',boat:'boat show',other:''};
const prep=e=>{e.isClash=e.clash.length>0;e.comp=e.type==='Contest';e.liveYT=!e.live||/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(e.live);e.hay=[IND[e.ind].label,tLabel(e.type),TSYN[TKEY(e.type)],e.name,e.city,e.state,e.country,e.org,e.type,e.sports.join(' '),e.region].join(' ').toLowerCase()};
for(const e of EV)prep(e);
const byId=Object.fromEntries(EV.map(e=>[e.id,e]));
const byName=Object.fromEntries(EV.map(e=>[e.name,e]));
const isNow=e=>e.start&&e.start<=TODAY&&e.end>=TODAY;

/* ---------- filters ---------- */
const REG=[['','All regions'],['USA','USA (all)'],['US Northeast','  US Northeast'],['US Southeast','  US Southeast'],['US Midwest','  US Midwest'],['US South Central','  US South Central'],['US West','  US West'],['Australia','Australia (all)'],['AU NSW','  New South Wales'],['AU VIC','  Victoria'],['AU QLD','  Queensland'],['AU SA','  South Australia'],['AU WA','  Western Australia'],['AU ACT','  ACT'],['Canada','Canada'],['Germany','Germany'],['Spain','Spain'],['Japan','Japan']];
const TYPES=['Contest','Trade show','Demo day / dealer event','Festival',...new Set(EV.map(e=>e.type))].filter((v,i,a)=>a.indexOf(v)===i);
const SPORTS=[...new Set(Object.values(IND).flatMap(i=>i.sports))];
const sportsFor=()=>PAGE.sports||IND[HERE].sports;
for(const c of [...new Set(EV.map(e=>e.country).filter(Boolean))].sort())if(!REG.some(r=>r[0]===c))REG.push([c,c]);
const RL=Object.fromEntries(REG.map(([v,t])=>[v,t.trim()]));
$('region').innerHTML=REG.map(([v,t])=>`<option value="${esc(v)}">${esc(t).replace(/^ +/,'&nbsp;&nbsp;&nbsp;')}</option>`).join('');
$('type').innerHTML='<option value="">All event types</option>'+TYPES.map(t=>`<option value="${esc(t)}">${esc(tLabel(t))}</option>`).join('');


let S={ind:HERE,view:'cal',q:'',region:'',type:'',sport:'',clashOnly:false,ytOnly:false,month:TODAY.slice(0,7),open:null,scoreMode:false};
const match=e=>(!S.ind||e.ind===S.ind)&&(!S.q||e.hay.includes(S.q.toLowerCase()))&&(!S.region||e.country===S.region||e.region===S.region||(S.region.startsWith('AU ')&&e.country==='Australia'&&e.region.includes(S.region.slice(3))))&&(!S.type||e.type===S.type)&&(!S.sport||e.sports.includes(S.sport))&&(!S.clashOnly||e.isClash)&&(!S.ytOnly||!!e.live);
const sorted=a=>a.slice().sort((x,y)=>x.start<y.start?-1:x.start>y.start?1:x.name.localeCompare(y.name));
const filtered=()=>S.q||S.region||S.type||S.sport||S.clashOnly||S.ytOnly;

/* ---------- standalone website: demo storage on this device ---------- */
const DEMO=!window.claude?.use;
const LDB=(()=>{const K='wakecal-demo-db-v1';let S={};try{S=JSON.parse(localStorage.getItem(K)||'{}')}catch(_){}
 const subs=[];const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(_){}};
 const par=p=>p.split('/').slice(0,-1).join('/');
 const snap=c=>({metadata:{fromCache:false},docs:Object.keys(S).filter(k=>par(k)===c).map(k=>({id:k.split('/').pop(),data:()=>S[k]}))});
 const fire=()=>setTimeout(()=>subs.slice().forEach(([c,cb])=>cb(snap(c))),0);
 return{collection:c=>({onSnapshot:cb=>{const s=[c,cb];subs.push(s);setTimeout(()=>cb(snap(c)),0);return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}}}),
  doc:p=>({set:async v=>{S[p]=JSON.parse(JSON.stringify(v));save();fire()},update:async v=>{S[p]={...S[p],...v};save();fire()},delete:async()=>{delete S[p];save();fire()}})}})();
const useCap=n=>DEMO?Promise.resolve(n==='db'?LDB:n==='user'?{id:async()=>'me'}:null):window.claude.use(n);
/* ---------- storage: shared db when available, else this device ---------- */
let db=null,shared=false;
const LS='wakecal-streams-v1',LSS='wakecal-scores-v1';
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')}catch(_){return{}}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
let streams=lsGet(LS);let localScores=lsGet(LSS);
let riders=[],scoreUnsub=null,pendingScores=false;
(async()=>{try{db=await useCap('db');if(!db)return;
 db.collection('streams').onSnapshot(snap=>{if(snap.metadata?.fromCache&&!snap.docs.length)return;const m={};for(const d of snap.docs){const v=d.data();if(v&&typeof v.url==='string')m[d.id]=v}streams=m;shared=!DEMO;renderTop();renderMain();refreshStream()},()=>{});
 if(S.open&&byId[S.open]?.comp)watchScores(byId[S.open]);
}catch(_){}})();
const ytId=u=>{try{const x=new URL(u.trim());if(x.protocol!=='https:')return null;const h=x.hostname.replace(/^(www|m)\./,'');let id=null;if(h==='youtu.be')id=x.pathname.slice(1);else if(h==='youtube.com'||h==='youtube-nocookie.com'){if(x.pathname==='/watch')id=x.searchParams.get('v');else{const m=x.pathname.match(/^\/(live|embed|shorts)\/([^/?#]+)/);if(m)id=m[2]}}return id&&/^[\w-]{11}$/.test(id)?id:null}catch(_){return null}};

/* ---------- top sections ---------- */
function badges(e,full){return [isNow(e)?'<span class="tag now">Live now</span>':'',e.isClash?'<span class="tag cl">Clash</span>':'',e.live?`<span class="tag yt">${e.liveYT?'On YouTube':'Live stream'}</span>`:'',full&&e.comp?'<span class="tag lv">Stream and scoring</span>':''].join('')}
function renderTop(){
 const up=sorted(EV.filter(e=>e.start&&e.end>=TODAY&&match(e)));
 const comps=up.filter(e=>e.comp);const f=comps[0];
 if(f){const days=Math.round((pd(f.start)-pd(TODAY))/864e5);
  $('spot').innerHTML=`<div><div class="lbl">${isNow(f)?'Happening now':'Next competition'}</div><h2>${esc(f.name)}</h2><p class="meta"><b>${esc(range(f))}, ${esc(f.start.slice(0,4))}</b> · ${esc(place(f))}</p><div class="badges" style="margin-top:14px">${badges(f,true)}</div></div><div class="cd">${isNow(f)?'<div class="num">Live</div><div class="unit">Stream and scores on the event page</div>':`<div class="num">${days}</div><div class="unit">${days===1?'day':'days'} to go</div>`}<button class="btnw" data-open="${esc(f.id)}">Open event page</button></div>`}
 else $('spot').innerHTML=S.ind&&!EV.some(e=>e.ind===S.ind)?`<div><div class="lbl">${IND[S.ind].label}</div><h2>${IND[S.ind].label} events are being added</h2><p class="meta">We're researching the 2027 ${IND[S.ind].label.toLowerCase()} calendar now. Competitions, trade shows and demo days will appear here.</p></div>`:'<p class="msg">No upcoming competitions match these filters.</p>';
 $('ups').innerHTML=comps.slice(1,5).map(e=>`<button class="up" data-open="${esc(e.id)}"><span class="d">${esc(range(e))}</span><b>${esc(e.name)}</b><small>${esc(place(e))}</small><span class="badges">${badges(e,true)}</span></button>`).join('');
 $('comp-h').textContent='Upcoming competitions'+(S.region?' in '+RL[S.region].replace(' (all)',''):'');
 $('up-note').textContent=filtered()?'Matching your filters':'From today, '+fmt(TODAY,true);
 $('soon').innerHTML=up.slice(0,6).map(e=>`<li><button data-open="${esc(e.id)}"><span class="d">${esc(range(e))}</span><span><b>${esc(e.name)}</b><br><small><span class="tyl t-${TKEY(e.type)}"><b class="sw"></b>${esc(tLabel(e.type))}</span> · ${esc(place(e))}</small></span><span class="badges">${badges(e)}</span></button></li>`).join('')||'<li class="msg">Nothing upcoming matches these filters.</li>';
}

/* ---------- calendar ---------- */
const chip=e=>`<button class="ch t-${TKEY(e.type)}${e.comp?' co':''}${e.isClash?' cl':''}" data-open="${esc(e.id)}" title="${esc(e.name)}">${esc(e.name)}</button>`;
function renderCal(list){
 const [y,m]=S.month.split('-').map(Number);const first=new Date(y,m-1,1);const start=new Date(y,m-1,1-first.getDay());
 const dated=list.filter(e=>e.start&&!e.recurring);let cells='';
 for(let i=0;i<42;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);const k=key(d);
  if(i===35&&d.getMonth()!==m-1)break;
  const evs=dated.filter(e=>e.start<=k&&e.end>=k).sort((a,b)=>(b.comp-a.comp)||a.name.localeCompare(b.name));const wd=d.getDay();
  cells+=`<div class="day${wd===0||wd===6?' we':''}${d.getMonth()!==m-1?' out':''}${k===TODAY?' today':''}"><button class="n" data-day="${k}" aria-label="${esc(MN[d.getMonth()]+' '+d.getDate())}, ${evs.length} events">${d.getDate()}</button>${evs.slice(0,3).map(chip).join('')}${evs.length>3?`<button class="more" data-day="${k}">+${evs.length-3} more</button>`:''}</div>`}
 const n=dated.filter(e=>e.start<=S.month+'-31'&&e.end>=S.month+'-01').length;
 const rec=list.filter(e=>e.recurring&&e.start<=S.month+'-31'&&e.end>=S.month+'-01');
 return `<div class="mh"><button class="nav" id="prev" aria-label="Previous month">‹</button><h2 >${MN[m-1]} ${y}</h2><button class="nav" id="next" aria-label="Next month">›</button></div>
 <p class="count">${n} event${n===1?'':'s'} this month${rec.length?' · plus '+rec.map(e=>`<a href="#" data-open="${esc(e.id)}">${esc(e.name)}</a>`).join(', '):''}</p>
 <div class="grid">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div class="dow">${d}</div>`).join('')}${cells}</div>
 <div class="legend">${typesInView().map(t=>`<span class="t-${TKEY(t)}"><b class="sw"></b>${esc(tLabel(t))}</span>`).join('')}<span><i style="border-width:0 0 0 2px;border-color:var(--red)"></i>Clashes with another event that weekend</span></div>`;
}

/* ---------- list ---------- */
function row(e){return `<button class="row${e.isClash?' isc':''}" data-open="${esc(e.id)}"><span class="dt">${esc(range(e))}</span><span><span class="nm">${esc(e.name)}</span><br><span class="mt"><span class="tyl t-${TKEY(e.type)}"><b class="sw"></b>${esc(tLabel(e.type))}</span> · ${esc(place(e))}${e.org?' · '+esc(e.org):''}</span>${e.isClash?`<br><span class="cw">Clashes with ${esc(e.clash.join(', '))}</span>`:''}</span><span class="tg">${S.ind?'':`<span class="tag ind">${IND[e.ind].label}</span>`}${isNow(e)?'<span class="tag now">Live now</span>':''}${e.live?`<span class="tag yt">${e.liveYT?'On YouTube':'Live stream'}</span>`:''}${e.comp?'<span class="tag lv">Stream and scoring</span>':''}${e.sports.map(s=>`<span class="tag" data-s="${esc(s)}">${esc(s)}</span>`).join('')}</span></button>`}
function renderList(list){
 const dated=sorted(list.filter(e=>e.start));const groups={};
 for(const e of dated)(groups[e.start.slice(0,7)]??=[]).push(e);
 return `<p class="count">${dated.length} dated event${dated.length===1?'':'s'}</p><div id="list">${Object.entries(groups).map(([k,a])=>`<section class="mon"><h3 >${MN[+k.slice(5)-1]} ${k.slice(0,4)}</h3>${a.map(row).join('')}</section>`).join('')||'<div class="empty">No events match these filters.</div>'}</div>`;
}
const typesInView=()=>TYPES.filter(t=>EV.some(e=>e.type===t&&e.ind===HERE));
function renderMain(){
 const list=EV.filter(match);const tba=list.filter(e=>!e.start);
 const tp=`<div class="types" role="group" aria-label="Event types"><button data-type="" aria-pressed="${!S.type}">All types</button>${typesInView().map(t=>`<button class="t-${TKEY(t)}" data-type="${esc(t)}" aria-pressed="${S.type===t}"><b class="sw"></b>${esc(tLabel(t))}<small>${EV.filter(e=>e.type===t&&e.ind===HERE).length}</small></button>`).join('')}</div>`;
 $('main').innerHTML=tp+(S.region?`<div class="scope"><span><b>Showing only ${esc(RL[S.region])}</b> · ${list.length} event${list.length===1?'':'s'}</span><button class="btn ghost" id="allreg">Show all regions</button></div>`:'')+(S.view==='cal'?renderCal(list):renderList(list))+(tba.length?`<section class="tba"><h3>Dates not announced yet</h3><p class="count">${tba.length} events we know are coming but have no confirmed dates.</p>${tba.map(row).join('')}</section>`:'');
 $('v-cal').setAttribute('aria-pressed',S.view==='cal');$('v-list').setAttribute('aria-pressed',S.view==='list');
}
function renderInd(){
 const tabs=$('itabs');if(tabs&&!tabs.dataset.done){tabs.dataset.done='1';tabs.innerHTML=Object.values(IND).map(i=>`<a href="../${esc(i.key)}/index.html"${i.key===HERE?' aria-current="page"':''}>${esc(i.label)}</a>`).join('')}
 const sp=sportsFor();if(S.sport&&!sp.includes(S.sport))S.sport='';
 $('sport').innerHTML='<option value="">All sports</option>'+sp.map(t=>`<option${S.sport===t?' selected':''}>${esc(t)}</option>`).join('');
}
function render(){renderInd();renderTop();renderMain();if(typeof renderApp==='function')renderApp()}

/* ---------- organizer YouTube channels ---------- */
const chHTML=e=>{const l=(e.ch||[]).filter(c=>safeUrl(c.url)).map(c=>`<a href="${esc(c.url)}" target="_blank" rel="noopener">${YT_SM}${esc(c.name)} on YouTube</a>`);if(safeUrl(e.watch))l.push(`<a href="${esc(e.watch)}" target="_blank" rel="noopener">Official webcast page</a>`);return l.length?`<div class="links">${l.join('')}</div>`:`<p class="msg" style="margin:0">No YouTube channel found for this organizer yet.</p>`};
const YT_SM='<svg width="22" height="16" viewBox="0 0 44 31" aria-hidden="true" style="margin-right:8px;flex:none"><rect width="44" height="31" rx="8" fill="#e62117"/><path d="M18 9l11 6.5L18 22z" fill="#fff"/></svg>';
/* ---------- livestream (competitions only) ---------- */
const dlg=$('dlg');let cspBlocked=false;
const YT_SVG='<svg width="44" height="31" viewBox="0 0 44 31" aria-hidden="true"><rect width="44" height="31" rx="8" fill="#e62117"/><path d="M18 9l11 6.5L18 22z" fill="#fff"/></svg>';
function streamHTML(e){
 const s=streams[e.id];const id=s&&ytId(s.url);let h='';
 if(id){const watch='https://www.youtube.com/watch?v='+id;
  h+=cspBlocked?`<a class="yt-card" href="${watch}" target="_blank" rel="noopener">${YT_SVG}<span>Watch the livestream on YouTube<small>This preview can't play YouTube inside the page, so it opens in a new tab.</small></span></a>`
   :`<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="Livestream: ${esc(e.name)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="msg"><a href="${watch}" target="_blank" rel="noopener">Open on YouTube</a> if the player doesn't load.</p>`;
 }else h+=`<div class="offair"><b>Stream not live yet</b><span>The organizer's YouTube link will play here on event day.</span></div>`;
 h+=`<div style="margin-top:12px">${chHTML(e)}</div>`;
 if(S.scoreMode||!s)h+=`<form class="paste" id="pf"><input id="yt-in" type="url" inputmode="url" placeholder="Paste the YouTube live link" aria-label="YouTube live link" value="${s?esc(s.url):''}"><button class="btn" type="submit">${s?'Update':'Add'} stream</button>${s?'<button class="btn ghost" type="button" id="rm">Remove</button>':''}</form><p class="msg" id="pmsg">${s?(shared?'Saved for everyone.':'Saved on this device.'):'Organizers: paste a link like youtube.com/live/… and it plays here.'}</p>`;
 return h;
}
function refreshStream(){const e=byId[S.open];const box=$('stream-box');if(e&&e.comp&&box&&!box.contains(document.activeElement))box.innerHTML=streamHTML(e)}

/* ---------- live scoring ---------- */
const num=v=>typeof v==='number'&&isFinite(v)?v:null;
const best=r=>{const a=[num(r.r1),num(r.r2)].filter(v=>v!==null);return a.length?Math.max(...a):null};
const f1=v=>v===null?'–':v.toFixed(1);
function watchScores(e){
 stopScores();riders=(localScores[e.id]||[]).slice();
 if(db){try{scoreUnsub=db.collection('scores/'+e.id+'/riders').onSnapshot(snap=>{if(snap.metadata?.fromCache&&!snap.docs.length)return;riders=snap.docs.map(d=>({...d.data(),id:d.id}));shared=!DEMO;renderScores()},()=>{})}catch(_){}}
}
function stopScores(){if(typeof scoreUnsub==='function')try{scoreUnsub()}catch(_){};scoreUnsub=null;riders=[]}
function scoresHTML(){
 const ed=S.scoreMode;const divs={};
 for(const r of riders)(divs[r.division||'Open']??=[]).push(r);
 let h='';
 for(const [dv,list] of Object.entries(divs).sort()){
  list.sort((a,b)=>(best(b)??-1)-(best(a)??-1)||String(a.name).localeCompare(String(b.name)));
  h+=`<div class="div">${esc(dv)}</div><table class="lb"><thead><tr><th>#</th><th>Rider</th><th>Heat</th><th class="r">Run 1</th><th class="r">Run 2</th><th class="r">Best</th>${ed?'<th></th>':''}</tr></thead><tbody>${list.map((r,i)=>{const b=best(r);
   const cell=k=>ed?`<input class="sc-in" type="number" inputmode="decimal" min="0" max="100" step="0.1" data-rid="${esc(r.id)}" data-k="${k}" value="${num(r[k])??''}" aria-label="${esc(r.name)} ${k==='r1'?'run 1':'run 2'}">`:f1(num(r[k]));
   return `<tr class="${i===0&&b!==null?'first':''}"><td class="rk">${b===null?'':i+1}</td><td>${esc(r.name)}</td><td>${esc(r.heat||'')}</td><td class="r">${cell('r1')}</td><td class="r">${cell('r2')}</td><td class="r"><b>${f1(b)}</b></td>${ed?`<td><button class="del" data-del="${esc(r.id)}" aria-label="Remove ${esc(r.name)}">×</button></td>`:''}</tr>`}).join('')}</tbody></table>`;
 }
 if(!riders.length)h=`<p class="msg" style="margin:0">No scores yet. Riders and scores show up here live as judges enter them, ranked by best run.</p>`;
 if(ed)h+=`<form class="addr" id="af"><input id="ar-name" placeholder="Rider name" aria-label="Rider name" required><input id="ar-div" class="sm" placeholder="Division" aria-label="Division" list="divs"><input id="ar-heat" class="sm" placeholder="Heat" aria-label="Heat"><datalist id="divs">${['Pro Men','Pro Women','Open Men','Open Women','Junior','Masters'].map(d=>`<option value="${d}">`).join('')}</datalist><button class="btn" type="submit">Add rider</button></form><p class="msg">${db&&!DEMO?'Scores save for everyone as you type.':'Scores save on this device only.'}</p>`;
 return h;
}
function renderScores(){const box=$('score-box');if(!box)return;if(box.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'){pendingScores=true;return}pendingScores=false;box.innerHTML=scoresHTML()}
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
async function saveRider(evId,r){
 const i=riders.findIndex(x=>x.id===r.id);if(i<0)riders.push(r);else riders[i]=r;
 localScores[evId]=riders.slice();lsSet(LSS,localScores);
 if(db){const {id,...data}=r;try{await db.doc('scores/'+evId+'/riders/'+id).set(data)}catch(_){}}
}
async function delRider(evId,rid){
 riders=riders.filter(x=>x.id!==rid);localScores[evId]=riders.slice();lsSet(LSS,localScores);
 if(db)try{await db.doc('scores/'+evId+'/riders/'+rid).delete()}catch(_){}
 renderScores();
}

/* ---------- event dialog ---------- */
function openEvent(id){
 const e=byId[id];if(!e)return;if(S.open!==id){stopScores()}S.open=id;
 const clash=e.clash.map(n=>byName[n]?`<a href="#" data-open="${esc(byName[n].id)}">${esc(n)}</a>`:esc(n)).join(', ');
 const facts=`<dl class="facts">${e.user?`<dt>Added by</dt><dd>${esc(e.byName||'A member')}</dd>`:''}<dt>Industry</dt><dd>${esc(IND[e.ind].label)}</dd><dt>Type</dt><dd>${esc(tLabel(e.type))}</dd><dt>Sport</dt><dd>${esc(e.sports.join(', '))}</dd>${e.org?`<dt>Organizer</dt><dd>${esc(e.org)}</dd>`:''}<dt>Region</dt><dd>${esc(e.region)}</dd>${e.notes?`<dt>Notes</dt><dd>${esc(e.notes)}</dd>`:''}</dl>${safeUrl(e.link)?`<div class="links" style="margin-top:12px"><a href="${esc(e.link)}" target="_blank" rel="noopener">Event website or listing</a></div>`:''}${e.mine?`<div class="links" style="margin-top:16px"><button class="btn ghost" data-editev="${esc(e.id)}">Edit event</button><button class="btn ghost" data-delev="${esc(e.id)}">Delete event</button></div>`:''}`;
 const alert=e.isClash?`<div class="alert"><b>Same-weekend clash.</b> Also in ${esc(e.region)} that weekend: ${clash}.</div>`:'';
 dlg.className=e.comp?'wide':'';
 dlg.innerHTML=`<div class="dh"><div class="lbl tyl t-${TKEY(e.type)}"><b class="sw"></b>${esc(tLabel(e.type))}</div><h2 id="d-title">${esc(e.name)}</h2><p>${esc(range(e))}${e.start?', '+e.end.slice(0,4):''} · ${esc(place(e))}</p><div class="badges">${badges(e)}</div><button class="x" id="dx" aria-label="Close">×</button></div>
 <div class="db">${alert}${e.comp?`<div class="cols"><section class="panel"><h3>Livestream${isNow(e)?' <span class="tag now">Live now</span>':''}</h3>${liveHTML(e)}<div id="stream-box">${streamHTML(e)}</div></section>
 <section class="panel"><h3>Live scoring <button class="toggle" id="sm" aria-pressed="${S.scoreMode}">${S.scoreMode?'Done editing':'Judges: enter scores'}</button></h3><div id="score-box"></div></section></div><section class="panel">${facts}</section>`:`${e.live?`<section class="panel"><h3>Watch live</h3>${liveHTML(e)}</section>`:''}${e.ch?.length?`<section class="panel"><h3>Organizer's YouTube</h3>${chHTML(e)}</section>`:''}<section class="panel">${facts}</section>`}<section class="panel"><h3>Appearances</h3><div id="ev-apps">${evAppsHTML(e)}</div></section></div>`;
 if(e.comp){if(!scoreUnsub)watchScores(e);renderScores()}
 if(!dlg.open)dlg.showModal();
}
function openDay(k){
 stopScores();S.open=null;dlg.className='';
 const evs=EV.filter(match).filter(e=>e.start&&!e.recurring&&e.start<=k&&e.end>=k).sort((a,b)=>(b.comp-a.comp)||a.name.localeCompare(b.name));
 dlg.innerHTML=`<div class="dh"><div class="lbl">Day</div><h2 id="d-title">${esc(fmt(k,true))}</h2><p>${evs.length} event${evs.length===1?'':'s'}</p><button class="x" id="dx" aria-label="Close">×</button></div><div class="db"><div>${evs.map(row).join('')||'<p>Nothing on this day.</p>'}</div></div>`;
 if(!dlg.open)dlg.showModal();
}
dlg.addEventListener('close',()=>{S.open=null;stopScores();dlg.innerHTML=''});
dlg.addEventListener('click',ev=>{if(ev.target===dlg)dlg.close()});
dlg.addEventListener('focusout',()=>{setTimeout(()=>{if(pendingScores)renderScores()},0)});
dlg.addEventListener('change',ev=>{const t=ev.target;if(!t.classList?.contains('sc-in'))return;const r=riders.find(x=>x.id===t.dataset.rid);if(!r)return;let v=t.value===''?null:Math.max(0,Math.min(100,Number(t.value)));if(v!==null&&!isFinite(v))v=null;saveRider(S.open,{...r,[t.dataset.k]:v,at:new Date().toISOString()});setTimeout(()=>{if(!$('score-box')?.contains(document.activeElement))renderScores();else pendingScores=true},0)});
dlg.addEventListener('submit',async ev=>{
 ev.preventDefault();const e=byId[S.open];if(!e)return;
 if(ev.target.id==='af'){const name=$('ar-name').value.trim();if(!name)return;const r={id:newId(),name:name.slice(0,60),division:$('ar-div').value.trim().slice(0,40)||'Open',heat:$('ar-heat').value.trim().slice(0,20),r1:null,r2:null,at:new Date().toISOString()};await saveRider(e.id,r);document.activeElement?.blur();pendingScores=false;$('score-box').innerHTML=scoresHTML();$('ar-name')?.focus();return}
 const v=$('yt-in').value.trim();const id=ytId(v);const msg=$('pmsg');
 if(!id){msg.className='msg err';msg.textContent=/youtube\.com\/(@|c\/|channel\/|user\/)/.test(v)?"That's a channel link. Open the live video on YouTube and copy its link instead (it looks like youtube.com/live/… or youtube.com/watch?v=…).":"That doesn't look like a YouTube video or live link.";return}
 const rec={url:v,at:new Date().toISOString()};streams[e.id]=rec;lsSet(LS,streams);
 if(db){try{await db.doc('streams/'+e.id).set(rec);shared=!DEMO}catch(_){shared=false}}
 $('stream-box').innerHTML=streamHTML(e);
});

/* ---------- YouTube live ---------- */
const liveHTML=e=>e.live&&safeUrl(e.live)?`<a class="ytlive" href="${esc(e.live)}" target="_blank" rel="noopener">${YT_SVG}<span>${e.liveYT?'Watch live on YouTube':'Watch the live stream'}<small>${esc(e.liveName)} · opens their live stream on event day</small></span><i></i></a>${e.liveNote?`<p class="msg">${esc(e.liveNote)}</p>`:''}`:'';

/* ---------- appearances ---------- */
const ROLES={athlete:'Athlete',brand:'Brand',dealer:'Dealer'};
const KINDS={need:'Looking for athletes',avail:'Available for appearances'};
let me=null,adb=null,appReady=false,appFail=false,profiles={},posts=[],msgs=[],msgUnsub=null,openPost=null;
const A={tab:'board',kind:'',role:''};
const pname=uid=>profiles[uid]?.name||'Someone';
const prole=uid=>ROLES[profiles[uid]?.role]||'';
const when=iso=>{try{const d=new Date(iso);return MN[d.getMonth()].slice(0,3)+' '+d.getDate()+', '+d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}catch(_){return''}};
const upcoming=()=>sorted(EV.filter(e=>e.start&&e.end>=TODAY&&e.ind===HERE));
(async()=>{
 const t=setTimeout(()=>{if(!appReady){appFail=true;renderApp()}},10000);
 try{
  adb=await useCap('db');const u=await useCap('user');
  if(u){try{me=await u.id()}catch(_){}}
  if(!adb){clearTimeout(t);appFail=true;renderApp();return}
  adb.collection('profiles').onSnapshot(s=>{if(s.metadata?.fromCache&&!s.docs.length)return;profiles=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));appReady=true;clearTimeout(t);renderApp();refreshEvApps()},()=>{});
  adb.collection('posts').onSnapshot(s=>{if(s.metadata?.fromCache&&!s.docs.length)return;posts=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>String(b.at).localeCompare(String(a.at)));appReady=true;clearTimeout(t);renderApp();refreshEvApps();if(openPost)renderPostHead()},()=>{});
  setTimeout(()=>{if(!appReady){appReady=true;clearTimeout(t);renderApp()}},4000);
 }catch(_){clearTimeout(t);appFail=true;renderApp()}
})();
const regionOK=e=>!S.region||!e||e.country===S.region||e.region===S.region||(S.region.startsWith('AU ')&&e.country==='Australia'&&e.region.includes(S.region.slice(3)));
function postCard(p){const e=byId[p.eventId];return `<button class="gig" data-post="${esc(p.id)}"><span class="lbl${p.kind==='avail'?' w':''}">${esc(KINDS[p.kind]||'Appearance')}</span><b>${esc(p.title)}</b><span class="ev">${e?esc(e.name)+' · '+esc(range(e)):'Any event'}</span><span class="by">${esc(pname(p.by))}${prole(p.by)?' · '+esc(prole(p.by)):''}</span><span class="st${p.status==='booked'?' bk':''}">${p.status==='booked'?'Booked':'Open'}</span></button>`}
function personCard(uid){const p=profiles[uid];return `<button class="gig" data-person="${esc(uid)}"><span class="lbl${p.role==='athlete'?' w':''}">${esc(ROLES[p.role]||'Member')}</span><b>${esc(p.name)}</b>${p.org?`<span class="ev">${esc(p.org)}</span>`:''}<span class="by">${esc(RL[p.region]||'Any region')}${p.sports?.length?' · '+esc(p.sports.join(', ')):''}</span></button>`}
function renderApp(){
 const box=$('app');if(!box)return;
 if(box.contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
 const tabs=`<div class="apptabs"><div class="seg" role="group" aria-label="Appearances view">${[['board','Board'],['people','People'],['profile','My profile']].map(([k,l])=>`<button data-tab="${k}" aria-pressed="${A.tab===k}">${l}</button>`).join('')}</div><button class="btnw" id="newpost">New post</button></div>`;
 if(appFail&&!adb){box.innerHTML=tabs+`<div class="empty">Appearances need you to be signed in to Claude to post and reply.</div>`;return}
 if(!appReady){box.innerHTML=tabs+`<p class="msg">Loading appearances…</p>`;return}
 let h='';
 if(A.tab==='board'){
  const list=posts.filter(p=>(!p.ind||p.ind===HERE)&&(!p.eventId||byId[p.eventId])&&(!A.kind||p.kind===A.kind)&&regionOK(byId[p.eventId]));
  h=`<div class="chips">${[['','All'],['need','Brands and dealers looking'],['avail','Athletes available']].map(([k,l])=>`<button data-kind="${k}" aria-pressed="${A.kind===k}">${l}</button>`).join('')}${S.region?`<span class="msg" style="margin:0">In ${esc(RL[S.region])}</span>`:''}</div>`+(list.length?`<div class="gigs">${list.map(postCard).join('')}</div>`:`<div class="empty">No posts yet${S.region?' in this region':''}. Brands and dealers can post what they need for an event, and athletes can post where they're available.</div>`);
 }else if(A.tab==='people'){
  const ids=Object.keys(profiles).filter(id=>profiles[id]?.name&&(!profiles[id].inds?.length||profiles[id].inds.includes(HERE))&&(!A.role||profiles[id].role===A.role)&&(!S.region||profiles[id].region===S.region||!profiles[id].region));
  h=`<div class="chips">${[['','Everyone'],['athlete','Athletes'],['brand','Brands'],['dealer','Dealers']].map(([k,l])=>`<button data-role="${k}" aria-pressed="${A.role===k}">${l}</button>`).join('')}</div>`+(ids.length?`<div class="gigs">${ids.map(personCard).join('')}</div>`:'<div class="empty">No profiles yet. Set up yours under My profile.</div>');
 }else{
  const p=profiles[me]||{};
  h=me?`<form id="pform" class="pform"><label>I am a<select id="p-role">${Object.entries(ROLES).map(([k,l])=>`<option value="${k}"${p.role===k?' selected':''}>${l}</option>`).join('')}</select></label>
  <label>Name<input id="p-name" required maxlength="60" value="${esc(p.name||'')}" placeholder="Rider name, brand or dealership"></label>
  <label>Team, brand or company<input id="p-org" maxlength="60" value="${esc(p.org||'')}" placeholder="Optional"></label>
  <label>Home region<select id="p-region">${REG.map(([v,t])=>`<option value="${esc(v)}"${(p.region||'')===v?' selected':''}>${esc(v?t.trim():'Any region')}</option>`).join('')}</select></label>
  <fieldset><legend>Industries</legend>${Object.entries(IND).map(([k,v])=>`<label class="chk"><input type="checkbox" name="p-ind" value="${k}"${p.inds?.includes(k)?' checked':''}> ${v.label}</label>`).join('')}</fieldset>
  <fieldset><legend>Sports</legend>${SPORTS.filter(s=>s!=='General boating').map(s=>`<label class="chk"><input type="checkbox" name="p-sport" value="${esc(s)}"${p.sports?.includes(s)?' checked':''}> ${esc(s)}</label>`).join('')}</fieldset>
  <label class="full">About<textarea id="p-bio" rows="4" maxlength="600" placeholder="Results, sponsors, what kind of appearances you do or need">${esc(p.bio||'')}</textarea></label>
  <div class="full"><button class="btn" type="submit">Save profile</button><p class="msg" id="p-msg">Your profile is visible to everyone who can open this calendar.</p></div></form>`:'<div class="empty">Sign in to Claude to make a profile.</div>';
 }
 box.innerHTML=tabs+h;
}
function refreshEvApps(){const b=$('ev-apps');if(b&&S.open)b.innerHTML=evAppsHTML(byId[S.open])}
function evAppsHTML(e){const l=posts.filter(p=>p.eventId===e.id);return (l.length?`<div class="gigs sm">${l.map(postCard).join('')}</div>`:`<p class="msg" style="margin:0 0 14px">No appearance posts for this event yet.</p>`)+`<button class="btn ghost" data-newfor="${esc(e.id)}">Post an appearance for this event</button>`}
function needProfile(){if(profiles[me]?.name)return false;dlg.close();A.tab='profile';renderApp();$('appearances').scrollIntoView();return true}
function openNew(evId){
 if(!adb||!me){A.tab='profile';renderApp();$('appearances').scrollIntoView();return}
 if(needProfile())return;
 stopScores();S.open=null;dlg.className='';const role=profiles[me].role;
 dlg.innerHTML=`<div class="dh"><div class="lbl">Appearances</div><h2 id="d-title">New post</h2><p>Posting as ${esc(pname(me))} · ${esc(prole(me))}</p><button class="x" id="dx" aria-label="Close">×</button></div>
 <div class="db"><form id="nform" class="pform"><label>Type<select id="n-kind">${Object.entries(KINDS).map(([k,l])=>`<option value="${k}"${(role==='athlete'?'avail':'need')===k?' selected':''}>${l}</option>`).join('')}</select></label>
 <label>Event<select id="n-ev" required>${upcoming().map(e=>`<option value="${esc(e.id)}"${e.id===evId?' selected':''}>${esc(range(e))} · ${esc(e.name)}</option>`).join('')}</select></label>
 <label class="full">Headline<input id="n-title" required maxlength="90" placeholder="${role==='athlete'?'Pro rider available for booth signings':'Need two riders for demos at our booth'}"></label>
 <label class="full">Details<textarea id="n-det" rows="5" maxlength="1500" placeholder="Days and times, what the appearance involves, travel, gear"></textarea></label>
 <label>Fee or budget<input id="n-fee" maxlength="40" placeholder="Optional"></label>
 <div class="full"><button class="btn" type="submit">Post</button></div></form></div>`;
 if(!dlg.open)dlg.showModal();
}
function renderPostHead(){const p=posts.find(x=>x.id===openPost);const b=$('post-head');if(!p||!b)return;const e=byId[p.eventId];const mine=p.by===me;
 b.innerHTML=`<div class="facts-wrap"><dl class="facts"><dt>Posted by</dt><dd><a href="#" data-person="${esc(p.by)}">${esc(pname(p.by))}</a>${prole(p.by)?' · '+esc(prole(p.by)):''}</dd><dt>Event</dt><dd>${e?`<a href="#" data-open="${esc(e.id)}">${esc(e.name)}</a> · ${esc(range(e))} · ${esc(place(e))}`:'Any event'}</dd>${p.fee?`<dt>Fee or budget</dt><dd>${esc(p.fee)}</dd>`:''}<dt>Status</dt><dd>${p.status==='booked'?'Booked':'Open'}</dd></dl>${p.details?`<p class="det">${esc(p.details)}</p>`:''}${mine?`<div class="links" style="margin-top:16px"><button class="btn ghost" id="pbook">${p.status==='booked'?'Reopen':'Mark as booked'}</button><button class="btn ghost" id="pdel">Delete post</button></div>`:''}</div>`}
function renderMsgs(){const b=$('msgs');if(!b)return;b.innerHTML=msgs.length?msgs.map(m=>`<div class="m${m.by===me?' me':''}"><span class="who">${esc(pname(m.by))}${prole(m.by)?' · '+esc(prole(m.by)):''} <small>${esc(when(m.at))}</small></span><p>${esc(m.text)}</p></div>`).join(''):'<p class="msg" style="margin:0">No replies yet. Start the conversation about dates, times and terms.</p>';b.scrollTop=b.scrollHeight}
function openPostDlg(id){
 const p=posts.find(x=>x.id===id);if(!p)return;stopScores();S.open=null;openPost=id;dlg.className='wide';
 dlg.innerHTML=`<div class="dh"><div class="lbl">${esc(KINDS[p.kind]||'Appearance')}</div><h2 id="d-title">${esc(p.title)}</h2><button class="x" id="dx" aria-label="Close">×</button></div>
 <div class="db"><div class="cols"><section class="panel" id="post-head"></section><section class="panel"><h3>Conversation</h3><div id="msgs" class="thread"></div>
 ${me?`<form id="mform" class="compose"><textarea id="m-text" rows="3" maxlength="1500" placeholder="Reply about dates, times and terms" required></textarea><button class="btn" type="submit">Send</button></form><p class="msg">${DEMO?'Demo website: replies are saved on this device only.':'In this prototype, replies are visible to everyone who can open the calendar.'}</p>`:'<p class="msg">Sign in to Claude to reply.</p>'}</section></div></div>`;
 renderPostHead();msgs=[];renderMsgs();
 if(msgUnsub)try{msgUnsub()}catch(_){}
 try{msgUnsub=adb.collection('posts/'+id+'/msgs').onSnapshot(s=>{if(s.metadata?.fromCache&&!s.docs.length)return;msgs=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>String(a.at).localeCompare(String(b.at)));renderMsgs()},()=>{})}catch(_){}
 if(!dlg.open)dlg.showModal();
}
function openPerson(uid){
 const p=profiles[uid];if(!p)return;stopScores();S.open=null;dlg.className='';
 const theirs=posts.filter(x=>x.by===uid);
 dlg.innerHTML=`<div class="dh"><div class="lbl">${esc(ROLES[p.role]||'Member')}</div><h2 id="d-title">${esc(p.name)}</h2><p>${[p.org,RL[p.region]].filter(Boolean).map(esc).join(' · ')}</p><button class="x" id="dx" aria-label="Close">×</button></div>
 <div class="db">${p.sports?.length?`<div class="badges">${p.sports.map(s=>`<span class="tag">${esc(s)}</span>`).join('')}</div>`:''}${p.bio?`<p class="det">${esc(p.bio)}</p>`:''}<section class="panel"><h3>Posts</h3>${theirs.length?`<div class="gigs sm">${theirs.map(postCard).join('')}</div>`:'<p class="msg" style="margin:0">No posts yet.</p>'}</section></div>`;
 if(!dlg.open)dlg.showModal();
}
dlg.addEventListener('close',()=>{openPost=null;if(msgUnsub)try{msgUnsub()}catch(_){};msgUnsub=null});
document.addEventListener('click',async ev=>{
 const t=ev.target.closest('[data-tab],[data-kind],[data-role],[data-post],[data-person],[data-newfor],#newpost,#pbook,#pdel');if(!t)return;ev.preventDefault();
 if(t.dataset.tab){A.tab=t.dataset.tab;renderApp()}
 else if(t.dataset.kind!==undefined){A.kind=t.dataset.kind;renderApp()}
 else if(t.dataset.role!==undefined){A.role=t.dataset.role;renderApp()}
 else if(t.dataset.post)openPostDlg(t.dataset.post);
 else if(t.dataset.person)openPerson(t.dataset.person);
 else if(t.dataset.newfor)openNew(t.dataset.newfor);
 else if(t.id==='newpost')openNew('');
 else if(t.id==='pbook'){const p=posts.find(x=>x.id===openPost);if(p&&p.by===me)try{await adb.doc('posts/'+p.id).update({status:p.status==='booked'?'open':'booked'})}catch(_){}}
 else if(t.id==='pdel'){const p=posts.find(x=>x.id===openPost);if(p&&p.by===me){if(t.dataset.sure){try{await adb.doc('posts/'+p.id).delete()}catch(_){}dlg.close()}else{t.dataset.sure='1';t.textContent='Tap again to delete'}}}
});
document.addEventListener('submit',async ev=>{
 const f=ev.target;if(!['pform','nform','mform'].includes(f.id))return;ev.preventDefault();ev.stopPropagation();
 if(!adb||!me)return;
 const v=id=>$(id).value.trim();
 if(f.id==='pform'){const rec={role:v('p-role'),name:v('p-name').slice(0,60),org:v('p-org').slice(0,60),region:$('p-region').value,inds:[...f.querySelectorAll('input[name=p-ind]:checked')].map(i=>i.value),sports:[...f.querySelectorAll('input[name=p-sport]:checked')].map(i=>i.value),bio:v('p-bio').slice(0,600),at:new Date().toISOString()};if(!rec.name)return;
  try{await adb.doc('profiles/'+me).set(rec);profiles[me]=rec;$('p-msg').textContent='Saved. Your profile is visible to everyone who can open this calendar.'}catch(_){$('p-msg').textContent="Couldn't save. You may only have view access to this calendar."}}
 if(f.id==='nform'){const id=newId();const rec={ind:HERE,kind:$('n-kind').value,eventId:$('n-ev').value,title:v('n-title').slice(0,90),details:v('n-det').slice(0,1500),fee:v('n-fee').slice(0,40),by:me,status:'open',at:new Date().toISOString()};if(!rec.title)return;
  try{await adb.doc('posts/'+id).set(rec);posts=[{...rec,id},...posts.filter(p=>p.id!==id)];A.tab='board';renderApp();openPostDlg(id)}catch(_){}}
 if(f.id==='mform'){const text=v('m-text').slice(0,1500);if(!text||!openPost)return;$('m-text').value='';
  try{await adb.doc('posts/'+openPost+'/msgs/'+newId()).set({by:me,text,at:new Date().toISOString()})}catch(_){$('m-text').value=text}}
},true);
document.addEventListener('focusout',()=>setTimeout(()=>{const b=$('app');if(b&&!b.contains(document.activeElement))renderApp()},0));

/* ---------- clicks ---------- */
document.addEventListener('click',ev=>{
 const t=ev.target.closest('[data-type],[data-open],[data-day],[data-del],#prev,#next,#dx,#rm,#sm,#v-cal,#v-list,#reset,#allreg');if(!t)return;
 if(t.dataset.type!==undefined&&t.closest('.types')){S.type=t.dataset.type;syncInputs();jumpToNext();render()}
 else if(t.dataset.open){ev.preventDefault();openEvent(t.dataset.open)}
 else if(t.dataset.day)openDay(t.dataset.day);
 else if(t.dataset.del)delRider(S.open,t.dataset.del);
 else if(t.id==='prev'||t.id==='next'){let [y,m]=S.month.split('-').map(Number);m+=t.id==='next'?1:-1;if(m<1){m=12;y--}if(m>12){m=1;y++}S.month=y+'-'+String(m).padStart(2,'0');renderMain()}
 else if(t.id==='dx')dlg.close();
 else if(t.id==='rm'){const e=byId[S.open];delete streams[e.id];lsSet(LS,streams);if(db)db.doc('streams/'+e.id).delete().catch(()=>{});$('stream-box').innerHTML=streamHTML(e)}
 else if(t.id==='sm'){S.scoreMode=!S.scoreMode;openEvent(S.open)}
 else if(t.id==='v-cal'||t.id==='v-list'){S.view=t.id==='v-cal'?'cal':'list';renderMain()}
 else if(t.id==='allreg'){S.region='';syncInputs();render()}
 else if(t.id==='reset'){Object.assign(S,{q:'',region:'',type:'',sport:'',clashOnly:false,ytOnly:false});syncInputs();render()}
});
const syncInputs=()=>{$('q').value=S.q;$('region').value=S.region;$('type').value=S.type;$('sport').value=S.sport;$('clashOnly').checked=S.clashOnly;$('ytOnly').checked=S.ytOnly};
$('q').addEventListener('input',e=>{S.q=e.target.value;render()});
for(const k of['region','type','sport'])$(k).addEventListener('change',e=>{S[k]=e.target.value;jumpToNext();render();if(k==='region')scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
function jumpToNext(){const nx=sorted(EV.filter(e=>e.start&&!e.recurring&&e.end>=TODAY&&match(e)))[0];if(nx)S.month=(nx.start<TODAY?TODAY:nx.start).slice(0,7)}
$('clashOnly').addEventListener('change',e=>{S.clashOnly=e.target.checked;render()});
$('ytOnly').addEventListener('change',e=>{S.ytOnly=e.target.checked;jumpToNext();render()});
document.addEventListener('securitypolicyviolation',ev=>{if(/youtube/i.test(ev.blockedURI||'')&&!cspBlocked){cspBlocked=true;refreshStream()}});
addEventListener('claude:export',ev=>ev.detail.setRows('#main',sorted(EV.filter(match)).map(e=>({Dates:range(e),Event:e.name,Type:tLabel(e.type),Sport:e.sports.join(', '),Place:place(e),Organizer:e.org,'Clashes with':e.clash.join('; '),Link:e.link,'YouTube':[streams[e.id]?.url,e.live,...(e.ch||[]).map(c=>c.url)].filter(Boolean).join(' ')}))));

/* ---------- keep view across page updates ---------- */
/* ---------- hooks for shared/accounts.js (member-added events) ---------- */
const BASE=EV.slice();for(const e of BASE)e.clash0=e.clash.slice();
const wkTouch=(a,b)=>{const s=a.start>b.start?a.start:b.start,t=a.end<b.end?a.end:b.end;if(s>t)return false;for(let d=pd(s);key(d)<=t;d.setDate(d.getDate()+1)){const w=d.getDay();if(w===0||w===5||w===6)return true}return false};
window.LINEUP_API={HERE,IND,REG,esc,safeUrl,range,open:id=>openEvent(id),close:()=>{if(dlg.open)dlg.close()},get:id=>byId[id],
 setMemberEvents(list){
  EV.length=0;EV.push(...BASE);for(const e of BASE)e.clash=e.clash0.slice();
  for(const u of list){if(!IND[u.ind]||!u.start)continue;u.clash=[];for(const o of EV)if(o.ind===u.ind&&o.start&&u.region&&o.region===u.region&&o.city!==u.city&&wkTouch(u,o)){u.clash.push(o.name);o.clash.push(u.name)}EV.push(u)}
  for(const e of EV)prep(e);
  for(const k in byId)delete byId[k];for(const k in byName)delete byName[k];for(const e of EV){byId[e.id]=e;byName[e.name]=e}
  render();if(S.open&&dlg.open&&byId[S.open])openEvent(S.open);
 },
 showMonth(m){S.month=m;render()}};
window.dispatchEvent(new Event('lineup:ready'));
const h=window.claude?.hot;
if(DEMO){$('demo-note').hidden=false}
const boot=d=>{if(d&&typeof d==='object')for(const k of Object.keys(S))if(k in d)S[k]=d[k];S.ind=HERE;syncInputs();render();if(S.open&&byId[S.open])openEvent(S.open)};
if(h){h.snapshot(()=>({...S}));h.ready?h.ready(boot):boot(h.data)}else boot({});
}

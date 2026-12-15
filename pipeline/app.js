(function(){
const D = window.DATA, EV = D.events;
const byId = Object.fromEntries(EV.map(e => [e.id, e]));
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KIND = {business:'Business', startup:'Startups', realestate:'Real estate', social:'Socials', games:'Trivia and games', happyhour:'Happy hours', singles:'Singles'};
const KSHORT = {business:'Business', startup:'Startups', realestate:'Real estate', singles:'Singles', social:'Socials', games:'Trivia and games', happyhour:'Happy hours'};
const ICON = {
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  bell:'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/></svg>',
  filter:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  car:'<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.2 5.5A2 2 0 0 1 8.1 4h7.8a2 2 0 0 1 1.9 1.5L19.3 10H20a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v1.5a1.5 1.5 0 0 1-3 0V18H8v1.5a1.5 1.5 0 0 1-3 0V18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h.7zM7 10h10l-1.1-3.6a.6.6 0 0 0-.6-.4H8.7a.6.6 0 0 0-.6.4zm0 3.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm10 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/></svg>',
  pin:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="color:var(--accent);flex:none"><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  nav:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M3 11l18-8-8 18-2-8z"/></svg>',
  back:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  block:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M6 18L18 6"/></svg>',
  share:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5"/></svg>',
  stackadd:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M10 7L2.5 10.75 10 14.5l7.5-3.75z"/><path d="M2.5 14.75L10 18.5l7.5-3.75"/><path d="M19.5 2.5v6M16.5 5.5h6"/></svg>',
  plus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  check:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  bellIco:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4"/></svg>',
  bellOn:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21h4" fill="none"/></svg>',
  li:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="4" fill="#0A66C2"/><path fill="#fff" d="M7 9.5h2.6V18H7zM8.3 5.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM11.2 9.5h2.5v1.2c.4-.7 1.3-1.4 2.6-1.4 2.7 0 3.2 1.8 3.2 4.1V18h-2.6v-4c0-1 0-2.2-1.4-2.2s-1.6 1-1.6 2.1V18h-2.7z"/></svg>',
  x:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>'
};

// ---------- storage
const store = {
  get(k, d){ try { const v = localStorage.getItem('ns.'+k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('ns.'+k, JSON.stringify(v)); } catch(e){} }
};
const sess = {
  get(k, d){ try { const v = sessionStorage.getItem('ns.'+k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { sessionStorage.setItem('ns.'+k, JSON.stringify(v)); } catch(e){} }
};
const hk = h => String(h || '').toLowerCase().replace(/^@/, '').replace(/[^a-z0-9]/g, '');
let blocked = new Set(store.get('blocked', [])), saved = new Set(store.get('saved', [])), watching = new Set(store.get('watching', [])), following = new Set(store.get('following', [])), going = new Set(store.get('going', []));
let signedUp = store.get('signedUp', {}), checkins = store.get('checkins', {});
const persist = () => { store.set('blocked',[...blocked]); store.set('saved',[...saved]); store.set('watching',[...watching]); store.set('following',[...following]); store.set('going',[...going]); store.set('signedUp',signedUp); store.set('checkins',checkins); };
const inStack = id => saved.has(id) || going.has(id);

// ---------- time (shown in Atlanta time)
const TZ = 'America/New_York';
const dayKey = d => new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const hm = d => new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}).format(d).replace(/ [AP]M/,'');
const ap = d => new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric'}).format(d).slice(-2);
const hour = d => +new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',hourCycle:'h23'}).format(d);
const tfull = d => new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}).format(d).replace(':00','');
const wk = (k, f='short') => new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:f}).format(new Date(k+'T12:00:00Z'));
const dnum = k => +k.slice(8);
const mon = k => new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'short',day:'numeric'}).format(new Date(k+'T12:00:00Z'));
EV.forEach(e => { e.walkin = e.signup.platform === 'Instagram' || e.kind === 'happyhour'; e._s = new Date(e.start); e._e = e.end ? new Date(e.end) : new Date(e._s.getTime() + 2*3600e3); e._d = dayKey(e._s); });
const now = () => new Date();
function countdown(ms){
  const m = Math.max(0, Math.round(ms/60000));
  if (m >= 1440) { const d = Math.floor(m/1440), h = Math.floor((m % 1440)/60); return d + 'd' + (h ? ' ' + h + 'h' : ''); }
  if (m >= 60) { const h = Math.floor(m/60), r = m % 60; return h + 'h' + (r ? ' ' + r + 'm' : ''); }
  return m + 'm';
}
const isBlocked = e => !!e.host && [...blocked].some(b => hk(b) === hk(e.host));
const costShort = e => {
  const c = e.cost || ''; if (!c) return '';
  const n = [...c.matchAll(/\$\s?(\d+(?:\.\d+)?)/g)].map(m => Math.round(+m[1]));
  const lo = /free/i.test(c) ? 0 : n.length ? Math.min(...n) : null, hi = n.length ? Math.max(...n) : null;
  if (lo == null) return /free/i.test(c) ? '$0' : esc(c);
  return hi != null && hi > lo ? `$${lo} to $${hi}` : `$${lo}`;
};
const isFull = e => e.status === 'full' || e.status === 'closed';
const nextOf = e => EV.filter(x => x !== e && x.title === e.title && x.host === e.host && x._s > e._s && !isFull(x) && !isOver(x)).sort((a,b) => a._s - b._s)[0];
const isLive = e => now() >= e._s && now() < e._e;
const isOver = e => now() >= e._e;
const isAllDay = e => e._e - e._s >= 5*3600e3;
const cadence = r => !r ? '' : /every day|daily/i.test(r) ? 'Daily' : /month/i.test(r) ? 'Monthly' : /other|bi-?weekly/i.test(r) ? 'Every other week' : /every|weekly/i.test(r) ? 'Weekly' : '';
const dayLabel = k => k === today ? 'today' : k === tomorrow ? 'tomorrow' : wk(k, 'long');

// ---------- state
let state = Object.assign({day: null, sort: 'soon', quick: [], kinds: [], cost: 'any', starts: 'any', dist: 0, hideFull: false, singles: false, noDaily: false}, sess.get('state', {}));
state.sort = 'soon';
if (state.starts === 'now') state.starts = 'any';
state.quick = (state.quick || []).filter(q => ['business','startup','realestate','socials','games','happyhour','free','soon2h'].includes(q));
const saveState = () => sess.set('state', state);
const days = [...new Set(EV.map(e => e._d))].sort();
const today = dayKey(now()), tomorrow = dayKey(new Date(Date.now() + 864e5));
const visibleDays = days.filter(d => d >= today);
if (!state.day || !visibleDays.includes(state.day)) state.day = visibleDays[0] || days[days.length-1];
let here = sess.get('here', null), watchId = null;
const SPOTS = {'Midtown':[33.7816,-84.3830],'Downtown':[33.7550,-84.3900],'Buckhead':[33.8480,-84.3733],'Old Fourth Ward':[33.7650,-84.3700],'West Midtown':[33.7860,-84.4120],'Decatur':[33.7748,-84.2963],'Sandy Springs':[33.9304,-84.3733],'Dunwoody':[33.9462,-84.3346],'Alpharetta':[34.0754,-84.2941],'Roswell':[34.0232,-84.3616],'Marietta':[33.9526,-84.5499],'Peachtree Corners':[33.9701,-84.2216]};
function miles(a, b){ const R=3958.8, r=x=>x*Math.PI/180; const dl=r(b[0]-a[0]), dn=r(b[1]-a[1]); const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
const distOf = e => (here && e.lat) ? miles(here.ll, [e.lat, e.lng]) : null;
const driveMin = m => Math.max(3, Math.round(m * 1.35 / (m < 3 ? 17 : m < 10 ? 26 : 38) * 60 + 3));
const fmtDrive = m => { const t = driveMin(m); return t < 60 ? t + ' min' : Math.floor(t/60) + ' hr ' + (t%60 ? t%60 + ' min' : ''); };
const fmtMi = m => m < 10 ? m.toFixed(1) : Math.round(m) + '';

// ---------- filtering
const QUICK = [['business','Business'],['startup','Startups'],['realestate','Real estate'],['socials','Socials'],['games','Trivia and games'],['happyhour','Happy hours'],['free','$0'],['soon2h','Next 2 hours']];
function passes(e){
  if (isBlocked(e)) return false;
  if (state.noDaily && cadence(e.repeats) === 'Daily') return false;
  if (e.kind === 'singles' && !state.singles && !state.kinds.includes('singles')) return false;
  const k = new Set([...state.kinds, ...state.quick.filter(q => !['free','socials','soon2h'].includes(q))]);
  if (state.quick.includes('socials')) { k.add('social'); if (state.singles) k.add('singles'); }
  if (k.size && !k.has(e.kind)) return false;
  if ((state.cost === 'free' || state.quick.includes('free')) && !e.free) return false;
  if (state.cost === 'u20' && !(e.free || (e.priceMin != null && e.priceMin < 20))) return false;
  if (state.hideFull && isFull(e)) return false;
  if ((state.starts === '2h' || state.quick.includes('soon2h')) && !(isLive(e) || (e._s - now() < 2*3600e3 && e._s > now()))) return false;
  if (state.dist && here) { const m = distOf(e); if (m == null || m > state.dist) return false; }
  return true;
}
const filterCount = () => state.kinds.length + (state.cost !== 'any') + (state.starts !== 'any') + (state.dist ? 1 : 0) + (state.hideFull ? 1 : 0) + (state.singles ? 1 : 0) + (state.noDaily ? 1 : 0);
const anyFilter = () => filterCount() || state.quick.length;

// ---------- rows
function bellBtn(e, cls=''){
  const on = watching.has(e.id);
  const label = isFull(e) ? 'Alert me if a spot opens' : 'Remind me before sign-up closes';
  return `<button class="bell ${cls} ${on?'on':''}" data-watch="${e.id}" aria-label="${label}" aria-pressed="${on}">${on?ICON.bellOn:ICON.bellIco}</button>`;
}
function addBtn(e){
  if (isFull(e)) return `<div class="acts">${bellBtn(e)}</div>`;
  const on = inStack(e.id);
  return `<div class="acts"><button class="add ${on?'on':''}" data-add="${e.id}" aria-label="${on?'Remove from':'Add to'} my stack" aria-pressed="${on}">${on?ICON.check:ICON.stackadd}</button></div>`;
}
function timeCell(e){
  const m = here ? distOf(e) : null, dr = m != null ? `<em class="at drv">${ICON.car}${fmtDrive(m)}</em>` : '';
  if (!e.timeShown) return '<span style="color:var(--faint)">TBA</span>' + dr;
  return hm(e._s) + `<small>${ap(e._s)}</small>` + (isLive(e) ? '<em class="live">now</em>' : '') + dr;
}
function closesLine(e){
  if (isFull(e) || e.walkin || !e.timeShown || isLive(e) || e._s <= now()) return '';
  const ms = e._s - now();
  if (ms > 3600e3) return '';
  return `<span class="closes ${ms < 3600e3 ? 'soon' : ''}">${ICON.clock}Sign-up closes in ${countdown(ms)}</span>`;
}
const areaOf = e => { if (e.area) return e.area; const m = (e.address || '').match(/,\s*([A-Za-z .'-]{3,30}),\s*(GA|Georgia)\b/); return m ? m[1].trim() : ''; };
const hostShort = e => { const h = String(e.host || '').replace(/ and \d+ others$/, ''); return h.length > 30 ? h.slice(0, 29).trim() + '…' : h; };
function meta(e){
  const who = hostShort(e), where = areaOf(e);
  const parts = [`<span class="kd k-${e.kind}" title="${KIND[e.kind]}"></span>${who ? esc(who) : KSHORT[e.kind]}`];
  if (where && !e.addrAfter) parts.push(esc(where));
  if (e.addrAfter) parts.push('Address after sign-up');
  if (e.kind === 'happyhour' && e.specials) parts.push(esc(e.specials.slice(0, 2).join(', ')));
  else if (e.cost) parts.push(costShort(e));
  if (e.going >= 2) parts.push(`${e.going} going`);
  if (e.status === 'few' && e.spots) parts.push(`<b class="warn">${e.spots} spot${e.spots>1?'s':''} left</b>`);
  return parts.join(' · ');
}
function row(e){
  const cad = cadence(e.repeats);
  const nx = isFull(e) ? nextOf(e) : null;
  const nxl = nx ? `<span class="nextone">${e.status === 'closed' ? 'Sign-up closed' : 'Full'}. Next one: ${nx._d===today?'today':nx._d===tomorrow?'tomorrow':wk(nx._d)} ${nx.timeShown ? tfull(nx._s) : ''}</span>` : (isFull(e) ? `<span class="nextone">${e.status === 'closed' ? 'Sign-up closed' : 'Full'}</span>` : '');
  const tag = nxl + (e.flags[0] ? `<span class="flag">${esc(e.flags[0].short)}</span>` : '') + (cad ? `<span class="rep">${cad}</span>` : '');
  const nw = e.firstSeen && (now() - new Date(e.firstSeen) < 36*3600e3) ? '<span class="newtag">New</span>' : '';
  return `<div class="row ${isFull(e)?'full':''}"><button class="rowmain" data-open="${e.id}"><span class="tm num">${timeCell(e)}</span><span><span class="t">${nw}${esc(e.title)}</span><span class="m">${meta(e)}</span>${closesLine(e)}${tag}</span></button>${addBtn(e)}</div>`;
}

// ---------- curated stacks: up to three rooms that fit one day, no overlaps, close together
function buildStack(list){
  const pool = list.filter(e => !isFull(e) && e.timeShown && !e.walkin && !e.flags.some(f => f.kind === 'series') && e._s > now()).sort((a,b) => a._s - b._s);
  const score = e => (e.listings > 1 ? 2 : 0) + (e.going ? Math.min(3, e.going/30) : 0) + (e.cost ? .5 : 0) + (e.venue ? .5 : 0) + (e.approval ? -1 : 0);
  let best = [];
  for (let i = 0; i < pool.length; i++) {
    const pick = [pool[i]];
    for (const e of pool) {
      const last = pick[pick.length-1];
      if (pick.length >= 3) break;
      if (e._s < new Date(last._e.getTime() - 15*60e3)) continue;
      if (e._s - last._e > 4*3600e3) continue;
      if (last.lat && e.lat && miles([last.lat,last.lng],[e.lat,e.lng]) > 8) continue;
      if (pick.includes(e)) continue;
      pick.push(e);
    }
    const s = pick.length * 10 + pick.reduce((a,e) => a + score(e), 0);
    if (pick.length >= 2 && s > (best.s || 0)) { best = pick; best.s = s; }
  }
  return best.length >= 2 ? best : null;
}
function stacksHtml(dayEvents){
  if (state.sort !== 'soon' || anyFilter()) return '';
  const defs = [['business', 'The business stack', e => ['business','startup','realestate'].includes(e.kind)], ['social', 'The social stack', e => ['social','games'].includes(e.kind)], ['singles', 'The singles stack', e => e.kind === 'singles' || (e.kind === 'social' && /mingle|mixer|social|singles/i.test(e.title))]];
  const cards = [];
  const used = new Set();
  for (const [k, title, fn] of defs) {
    const s = buildStack(dayEvents.filter(e => fn(e) && !used.has(e.id)));
    if (!s) continue;
    s.forEach(e => used.add(e.id));
    const all = s.every(e => inStack(e.id));
    cards.push(`<div class="stackcard"><div class="sch"><b>${title}</b><span>${s.length} rooms, one ${dayLabel(state.day) === 'today' ? 'day' : 'day'}</span></div>
      ${s.map(e => `<button class="scrow" data-open="${e.id}"><span class="num">${tfull(e._s)}</span><span>${esc(e.title)}</span></button>`).join('')}
      <button class="btn stackadd ${all?'on':''}" data-addall="${s.map(e=>e.id).join(',')}" style="height:40px;font-size:14px;margin-top:4px">${all ? 'In your stack' : 'Add all ' + s.length + ' to my stack'}</button></div>`);
  }
  if (!cards.length) return '';
  return `<div class="sec">Stacks for ${dayLabel(state.day) === 'today' ? 'today' : dayLabel(state.day)}</div><div class="stacks">${cards.join('')}</div>`;
}

// ---------- main list
const LOGO = '<svg class="logo" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="4.2" rx="2.1" fill="currentColor"/><rect x="3" y="10" width="14" height="4.2" rx="2.1" fill="var(--accent)"/><rect x="3" y="16" width="10" height="4.2" rx="2.1" fill="currentColor" opacity=".35"/></svg>';
const isRoom = e => !isFull(e) && e.kind !== 'happyhour' && !isBlocked(e) && !(state.noDaily && cadence(e.repeats) === 'Daily') && (e.kind !== 'singles' || state.singles || state.kinds.includes('singles'));
function countLabel(shown){
  const rooms = shown.filter(isRoom).length, hh = shown.filter(e => e.kind === 'happyhour' && !isFull(e)).length;
  const r = `<b class="num">${rooms}</b> open room${rooms===1?'':'s'}`, h = `<b class="num">${hh}</b> happy hour${hh===1?'':'s'}`;
  if (!rooms && hh) return h;
  return state.quick.includes('happyhour') && hh ? `${r} <span class="plus">+</span> ${h}` : r;
}
const openCount = d => EV.filter(e => e._d === d && !isOver(e) && isRoom(e)).length;
function renderList(){
  if (wide()) return renderWide();
  const n = now();
  const dayEvents = EV.filter(e => e._d === state.day && !isOver(e));
  const shown = dayEvents.filter(passes);
  const cnt = countLabel(shown);
  const isToday = state.day === today;
  const fc = filterCount();
  $('#app').innerHTML = `
    <div class="top"><span class="brand">${LOGO}<span class="bt"><b>NetworkingStack</b><small>Atlanta</small></span></span></div>
    <label class="msearch">${ICON.search}<input id="mq" type="search" placeholder="Search rooms, hosts, places" autocomplete="off" spellcheck="false" aria-label="Search rooms, hosts and places" value="${esc(q)}"></label>
    <div class="sticky">
    ${dayStrip()}
    <div class="controls">${chipRow(fc, true)}</div>
    </div>
    <div id="mlist">${phoneBody(dayEvents, shown, isToday, n, cnt)}</div>
    ${footNote()}`;
  document.title = 'NetworkingStack · Atlanta';
}
function phoneBody(dayEvents, shown, isToday, n, cnt){
  if (!qTerms().length) return withCount(listBody(dayEvents, shown, isToday, n), cnt);
  const res = EV.filter(e => e._d >= today && !isOver(e) && passes(e) && matchQ(e));
  if (!res.length) return `<div class="empty">Nothing this week matches “${esc(q.trim())}”.<br>Try a host, a venue or a part of town.</div>`;
  return `<div class="sec first"><span>This week</span><span class="secn"><b class="num">${res.length}</b> match${res.length===1?'':'es'}</span></div>` + visibleDays.map(d => { const l = res.filter(e => e._d === d); if (!l.length) return ''; return `<div class="sec">${dayName(d)}<i>, ${mon(d)}</i></div>` + l.filter(e => !isFull(e)).concat(l.filter(isFull)).map(row).join(''); }).join('');
}
document.addEventListener('input', ev => {
  if (ev.target.id !== 'mq' || wide()) return;
  q = ev.target.value;
  const n = now(), dayEvents = EV.filter(e => e._d === state.day && !isOver(e)), shown = dayEvents.filter(passes);
  $('#mlist').innerHTML = phoneBody(dayEvents, shown, state.day === today, n, countLabel(shown));
});
const dayStrip = () => `<div class="days" role="tablist">${visibleDays.map(d => { const c = openCount(d); return `<button class="day ${d===state.day?'on':''}" data-day="${d}" role="tab" aria-selected="${d===state.day}"><small>${d===today?'Today':wk(d)}</small><b class="num">${dnum(d)}</b></button>`; }).join('')}</div>`;
const chipRow = (fc, srch) => `<div class="chips">${srch ? `<button class="chip icononly" id="goSearch" aria-label="Search">${ICON.search}</button>` : ''}<button class="chip icononly ${fc?'on':''}" id="openFilters" aria-label="Filters${fc?', '+fc+' on':''}">${ICON.filter}${fc?'<span class="fcount">'+fc+'</span>':''}</button>${QUICK.map(([k,l]) => `<button class="chip ${state.quick.includes(k)?'on':''}" data-quick="${k}">${l}</button>`).join('')}</div>`;
const spotSel = () => `<select id="spot" aria-label="Where are you?"><option value="">${here ? 'Change' : 'Set'}</option><option value="__me">My location</option><option value="__addr">Enter an address</option>${Object.keys(SPOTS).map(s=>`<option>${s}</option>`).join('')}</select>`;
const whereLine = () => `<div class="whereline">${ICON.pin}<span class="wl">${here ? `Drive times from <b>${esc(here.label.replace(/^Near /,''))}</b>` : 'Add your location to see drive times'}</span>${spotSel()}</div><form id="addrForm" class="addr" hidden><input id="addr" type="text" placeholder="Address, place or zip" aria-label="Address" autocomplete="street-address"><button class="btn primary" type="submit">Go</button></form>`;
const withCount = (body, cnt) => body.replace(/<div class="sec">([^<]*)<\/div>/, (m, l) => `<div class="sec first"><span class="sech">${l}${infoBtn()}</span><span class="secn">${cnt}</span></div>${aboutTip()}`);
const locBox = note => `<form id="addrForm" class="addr" hidden><input id="addr" type="text" placeholder="Address, place or zip" aria-label="Address" autocomplete="street-address"><button class="btn primary" type="submit">Go</button></form><div class="loc">${ICON.pin}<span style="flex:1"><b style="font-weight:600">${here ? esc(here.label) : 'Where are you?'}</b><br><span style="color:var(--muted)">${here && here.live ? 'Updates as you move.' : note}</span></span><select id="spot" aria-label="Pick a spot"><option value="">Change</option><option value="__me">My location</option><option value="__addr">Enter an address</option>${Object.keys(SPOTS).map(s=>`<option>${s}</option>`).join('')}</select></div>`;
const intro = () => '';
const ABOUT = 'Every in-person room in Atlanta to meet people this week, pulled from Eventbrite, Luma, Meetup and Instagram, then cleaned up and checked. Tap a room for details, or save it to My stack.';
const infoBtn = () => `<button class="info" id="aboutBtn" aria-label="About these listings" aria-expanded="false" aria-controls="aboutTip">i</button>`;
const aboutTip = () => `<div class="tip" id="aboutTip" role="note" hidden>${ABOUT}</div>`;
const footNote = () => `<p style="font-size:12px;color:var(--faint);padding:24px 20px 0;margin:0">Preview build. Listings from Eventbrite, Luma, Meetup and Instagram, last pulled ${new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:'short',hour:'numeric',minute:'2-digit'}).format(new Date(D.built))}.</p>`;
function listBody(dayEvents, shown, isToday, n){
  let body = '';
  if (state.sort === 'near' && !here) {
    body = `<div class="empty">Share your location to see what’s closest.<br><br><button class="btn primary" id="useLoc" style="max-width:260px;margin:0 auto">Use my location</button><p style="font-size:13px;margin-top:14px">Or pick a spot above.</p></div>`;
  } else if (!shown.length) {
    body = `<div class="empty">${dayEvents.length ? 'Nothing matches these filters.' : 'Nothing left for this day.'}</div>`;
  } else if (state.sort === 'near') {
    const known = shown.filter(e => distOf(e) != null && !isFull(e)).sort((a,b) => distOf(a) - distOf(b));
    const close = known.filter(e => distOf(e) <= 5), far = known.filter(e => distOf(e) > 5);
    const unknown = shown.filter(e => distOf(e) == null && !isFull(e)), full = shown.filter(isFull);
    if (close.length) body += `<div class="sec">Within 5 miles</div>` + close.map(row).join('');
    if (far.length) body += `<div class="sec">Further out</div>` + far.map(row).join('');
    if (unknown.length) body += `<div class="sec">Distance not known yet</div>` + unknown.map(row).join('');
    if (full.length) body += `<div class="sec">Full or sign-up closed</div>` + full.map(row).join('');
  } else {
    const open_ = shown.filter(e => isRoom(e) && !e.noPlace), nop = shown.filter(e => isRoom(e) && e.noPlace), full = shown.filter(isFull), hh = shown.filter(e => !isFull(e) && e.kind === 'happyhour');
    const allDay = open_.filter(e => e.timeShown && isAllDay(e)), timed = open_.filter(e => e.timeShown && !isAllDay(e)), untimed = open_.filter(e => !e.timeShown);
    const groups = [];
    if (isToday) {
      groups.push(['Happening now', timed.filter(isLive)]);
      groups.push(['Starting soon', timed.filter(e => e._s > n && e._s - n <= 3*3600e3)]);
      groups.push(['Later', timed.filter(e => e._s - n > 3*3600e3)]);
    } else {
      groups.push(['Morning', timed.filter(e => hour(e._s) < 12)]);
      groups.push(['Afternoon', timed.filter(e => hour(e._s) >= 12 && hour(e._s) < 17)]);
      groups.push(['Evening', timed.filter(e => hour(e._s) >= 17)]);
    }
    groups.push([isToday ? 'All day and ongoing' : 'All day', allDay]);
    groups.push(['Time not posted yet', untimed]);
    groups.push(['Happy hours and specials', hh]);
    groups.push(['Place not posted yet', nop]);
    groups.push(['Full or sign-up closed', full]);
    groups.forEach(([h, list]) => { if (list.length) body += `<div class="sec">${h}</div>` + list.map(row).join(''); });
  }
  return body;
}

// ---------- details shared by the quick look and the page
const lv = v => v === 'Mentioned' ? 'mentioned in the post' : v.toLowerCase();
function parkingUrl(e){ const q = 'parking near ' + (e.address || [e.venue, e.area || 'Atlanta, GA'].filter(Boolean).join(', ')); return 'https://www.google.com/maps/search/' + encodeURIComponent(q); }
function details(e){
  const rows = [];
  rows.push(['Cost', e.cost ? costShort(e) : '<span class="gap">Not posted</span>']);
  const find = (e.address || e.venue || e.lat) ? ` <a class="inl" href="${parkingUrl(e)}" target="_blank" rel="noopener">Find parking nearby</a>` : '';
  if (e.parking) rows.push(['Parking', esc(e.parking) + (e.parkingSure === 'low' ? ' <span class="gap">(not confirmed)</span>' : '') + (e.parkingSrc ? ` <a class="inl src" href="${esc(e.parkingSrc)}" target="_blank" rel="noopener">Source</a>` : '') + find]);
  else if (e.parkingNote) rows.push(['Parking', `<span class="note">${esc(e.parkingNote)}</span>${find}`]);
  else rows.push(['Parking', '<span class="gap">Not posted.</span>' + find]);
  const fd = e.food === 'Mentioned' && e.drinks === 'Mentioned' ? 'food and drinks mentioned in the post' : [e.food && ('food ' + lv(e.food)), e.drinks && ('drinks ' + lv(e.drinks))].filter(Boolean).join(', ');
  if (e.specials) rows.push(['Specials', esc(e.specials.join(', '))]);
  else rows.push(['Food or drinks', fd ? esc(fd.charAt(0).toUpperCase() + fd.slice(1)) : '<span class="gap">Not posted</span>']);
  const cad = cadence(e.repeats);
  if (cad) rows.push(['How often', cad + (cad === 'Daily' && e.host ? ` <span class="gap">\u00b7 ${esc(e.host)} lists it every day</span>` : '')]);
  if (e.lastTime) rows.push(['Last time', `${e.lastTime.n} went <span class="gap">\u00b7 ${mon(e.lastTime.date)}</span>`]);
  else if (e.groupTypical != null) rows.push(['Usually', `About ${e.groupTypical} go to this group’s events`]);
  return `<dl class="dl">${rows.map(([k,v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}
function whenLine(e){
  const w = `${wk(e._d)}, ${mon(e._d)}`;
  if (!e.timeShown) return `${w}<span class="whent">Time not posted yet</span>`;
  return `${w}<span class="whent">${tfull(e._s)}${e.end ? ' to ' + tfull(e._e) : ''}</span>`;
}
function statusPills(e){
  const p = [];
  if (e.status === 'full') p.push('<span class="pill off">Currently full</span>');
  else if (e.status === 'closed') p.push('<span class="pill off">Sign-up closed</span>');
  else if (e.kind === 'happyhour') p.push('<span class="pill">Walk in, no sign-up</span>');
  else if (e.walkin) p.push('<span class="pill">Just show up, no sign-up</span>');
  else {
    if (isLive(e)) p.push('<span class="pill ok">Happening now</span>');
    else if (e.timeShown && e._s > now() && e._s - now() <= 3600e3) p.push(`<span class="pill ${e._s-now()<3600e3?'soon':''}">${ICON.clock}Sign-up closes in ${countdown(e._s-now())}</span>`);
    else p.push('<span class="pill ok">Open</span>');
    if (e.status === 'few' && e.spots) p.push(`<span class="pill warn">${e.spots} spot${e.spots>1?'s':''} left</span>`);
    if (e.approval) p.push('<span class="pill">Host approves sign-ups</span>');
  }
  const cad = cadence(e.repeats); if (cad) p.push(`<span class="pill">${cad}</span>`);
  return `<div class="pills">${p.join('')}</div>`;
}
function hostLine(e){
  if (!e.host) return '';
  const on = following.has(e.host);
  return `<div class="hostline"><span>Hosted by <b>${esc(e.host)}</b></span><button class="follow ${on?'on':''}" data-follow="${esc(e.host)}">${on?'Following':'Follow'}</button></div>`;
}
function placeLine(e){
  const m = distOf(e);
  const place = e.addrAfter ? 'Address shared after you sign up' : [e.venue, e.area && e.area !== e.venue ? e.area : ''].filter(Boolean).join(', ') || 'Place not posted yet';
  const dir = (e.address || e.venue || e.lat) ? `<a class="dir" href="${directionsUrl(e)}" target="_blank" rel="noopener">${ICON.nav}Directions${m != null ? ' · ' + fmtDrive(m) : ''}</a>` : '';
  return `<div class="place"><span>${esc(place)}</span>${dir}</div>`;
}
function signupLabel(e){ if (e.kind === 'happyhour') return 'See the specials on ' + e.signup.platform; return e.signup.platform === 'Instagram' ? 'See the post on Instagram' : e.signup.platform === 'their site' ? 'Sign up on their site' : 'Sign up on ' + e.signup.platform; }
function directionsUrl(e){ const q = e.address || [e.venue, e.area || 'Atlanta, GA'].filter(Boolean).join(', '); return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(e.lat ? e.lat + ',' + e.lng : q); }
function headIcons(e){
  const on = inStack(e.id);
  const blk = e.host ? `<button class="iconbtn blk" data-block="${esc(e.host)}" aria-label="Block ${esc(e.host)}" title="Block ${esc(e.host)}">${ICON.block}</button>` : '';
  return `<div class="headicons">${blk}<button class="iconbtn" data-share="${e.id}" aria-label="Share">${ICON.share}</button>${e.walkin ? '' : bellBtn(e, 'iconbtn')}${isFull(e) ? '' : `<button class="iconbtn add ${on?'on':''}" data-add="${e.id}" aria-label="${on?'Remove from':'Add to'} my stack">${on?ICON.check:ICON.stackadd}</button>`}</div>`;
}

// ---------- quick look
function quick(id){
  const e = byId[id]; if (!e) return;
  const fl = e.flags.map(f => `<div class="warnbox">${esc(f.long)}</div>`).join('');
  const primary = isFull(e)
    ? `<button class="btn primary" data-watch="${e.id}">${watching.has(e.id) ? 'Alert on. We\u2019ll tell you if a spot opens' : 'Alert me if a spot opens'}</button>`
    : `<button class="btn primary" data-go="${e.id}">${signupLabel(e)}</button>`;
  openSheet(`
    <div class="qhead"><span class="eyebrow">${KIND[e.kind]}</span>${headIcons(e)}</div>
    <h2 style="margin-top:-6px">${esc(e.title)}</h2>
    <div style="display:flex;flex-direction:column;gap:6px">
      <div class="when num">${whenLine(e)}</div>
      ${placeLine(e)}
    </div>
    ${statusPills(e)}${fl}${details(e)}${hostLine(e)}
    ${primary}
    <a href="#/e/${e.id}" style="align-self:center;font-size:14px;font-weight:600;color:var(--accent);padding:4px">More details →</a>`);
}

// ---------- sign-up, heads-up, did-you-sign-up
let pendingGo = null;
function go(id, force){
  const e = byId[id];
  if (e.flags.length && !force) {
    openSheet(`<div style="display:flex;flex-direction:column;gap:4px"><span class="eyebrow">${esc(e.title)}${e.timeShown ? ' · ' + tfull(e._s) : ''}</span><h2>Quick heads-up before you go</h2></div>
      ${e.flags.map(f => `<div class="warnbox">${esc(f.long)}</div>`).join('')}
      <p style="margin:0;font-size:15px;color:var(--muted)">It’s probably a simple mix-up. Ask the host before you head out. Once they fix it, we pick it up on our next check.</p>
      <button class="btn primary" data-go-now="${e.id}">Continue to ${esc(e.signup.platform === 'their site' ? 'their site' : e.signup.platform)}</button>
      <button class="btn" data-close>Back</button>`);
    return;
  }
  signedUp[id] = Date.now(); persist();
  pendingGo = id;
  window.open(e.signup.url, '_blank', 'noopener');
  closeSheet();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !pendingGo) return;
  const id = pendingGo; pendingGo = null; const e = byId[id];
  if (!e || going.has(id) || e.walkin) return;
  setTimeout(() => openSheet(`<h2>Did you sign up for ${esc(e.title)}?</h2>
    <p style="margin:0;color:var(--muted)">Mark it and it goes to My stack. We’ll watch it for changes, like a new time, a new place or a cancellation.</p>
    <button class="btn primary" data-going="${id}">Yes, I’m going</button><button class="btn" data-savelater="${id}">Save it for later</button>${e.host ? `<button class="blockhost" data-block="${esc(e.host)}">Not my kind of room? Block ${esc(e.host)}</button>` : ''}`), 400);
});

// ---------- LinkedIn post
function postText(e, mode){
  const day = dayLabel(e._d);
  const Day = day.charAt(0).toUpperCase() + day.slice(1);
  const time = e.timeShown ? tfull(e._s) : '';
  const vw = (e.venue || '').toLowerCase().replace(/[^a-z0-9 ]/g,'').split(' ').filter(w => w.length > 3)[0];
  const where = e.venue && !(vw && e.title.toLowerCase().includes(vw)) ? ` at ${e.venue}` : '';
  const url = location.origin + location.pathname + '?ref=li#/e/' + e.id;
  const cost = e.cost === 'Free' ? 'Free to get in.' : e.cost ? `Tickets ${e.cost.replace(/^Free, or up to/, 'free, or up to')}.` : '';
  const crowd = {
    business: 'Good room for meeting people who are actually building things in Atlanta.',
    startup: 'Founders, operators and investors, all in one room. Exactly the kind of night where one conversation changes your quarter.',
    realestate: 'Investors, agents and lenders who are actively doing deals in Atlanta. Bring questions.',
    singles: 'Low pressure, good people, and maybe the start of something.',
    social: 'No pitch decks, no name-tag awkwardness. Just good people and a good spot.',
    games: 'Teams are better with friends, and I’m short a teammate or two.'
  }[e.kind];
  const head = `${Day}${time ? ', ' + time : ''}: ${e.title}${where}.`;
  if (mode === 'ask') return [
    `Who wants to come with me ${day}?`,
    ``,
    `${e.title}${where}${time ? ', ' + time : ''}.`,
    ``,
    crowd,
    ``,
    `I\u2019d rather walk in with a friend than a name tag. Comment or DM me and let\u2019s go together.`,
    ``,
    [cost, 'Details and sign-up:'].filter(Boolean).join(' '),
    url
  ].join('\n');
  return [
    head,
    ``,
    `I\u2019ll be in the room. ${crowd}`,
    ``,
    `Going too? Comment below and we\u2019ll find each other there.`,
    ``,
    [cost, 'Details and sign-up:'].filter(Boolean).join(' '),
    url
  ].join('\n');
}
function share(id, mode='going'){
  const e = byId[id];
  openSheet(`<div style="display:flex;flex-direction:column;gap:4px"><span class="eyebrow">${esc(e.title)}</span><h2>Post it on LinkedIn</h2></div>
    <div class="pick">${[['going','I’m going'],['ask','Who wants to go?']].map(([k,l]) => `<button class="${k===mode?'on':''}" data-sharemode="${k}" data-id="${id}">${l}</button>`).join('')}</div>
    <textarea id="shareText" aria-label="Post text" style="min-height:240px">${esc(postText(e, mode))}</textarea>
    <button class="btn primary" id="copyShare">Copy the post</button>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" id="postLi">${ICON.li}Open LinkedIn</button><button class="btn" id="moreShare">Other apps</button></div>
    <span style="font-size:13px;color:var(--muted);text-align:center">Copy first, then paste it into a new LinkedIn post.</span>`, true);
}

// ---------- filters
function filters(){
  const ch = (group, val, label, on) => `<button class="${on?'on':''}" data-f="${group}" data-v="${val}">${label}</button>`;
  const cnt = EV.filter(e => e._d === state.day && !isOver(e) && passes(e)).length;
  openSheet(`<div style="display:flex;justify-content:space-between;align-items:baseline"><h2>Filters</h2><button id="resetF" style="font-size:14px;font-weight:600;color:var(--muted)">Reset</button></div>
    <div class="fg"><p class="q">Kind of room</p><div class="pick">${Object.entries(KIND).map(([k,l]) => ch('kind',k,l,state.kinds.includes(k))).join('')}</div></div>
    <div class="fg"><p class="q">Cost</p><div class="pick">${ch('cost','free','$0',state.cost==='free')}${ch('cost','u20','Under $20',state.cost==='u20')}${ch('cost','any','Any',state.cost==='any')}</div></div>
    <div class="fg"><p class="q">Starts</p><div class="pick">${ch('starts','2h','Next 2 hours',state.starts==='2h')}${ch('starts','any','Any time',state.starts==='any')}</div></div>
    <div class="fg"><p class="q">Distance${here?'':' <span style="font-weight:400;color:var(--faint)">(needs your location)</span>'}</p><div class="pick">${[[3,'Within 3 mi'],[10,'10 mi'],[25,'25 mi'],[0,'Any']].map(([v,l]) => ch('dist',v,l,state.dist===v)).join('')}</div></div>
    <button id="hideFull" style="display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:600;width:100%">Hide currently full<span class="toggle ${state.hideFull?'on':''}"></span></button>
    <button id="showSingles" style="display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:600;width:100%;text-align:left">Show singles events<span class="toggle ${state.singles?'on':''}"></span></button>
    <button id="noDaily" style="display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:600;width:100%;text-align:left">Hide listings posted every day<span class="toggle ${state.noDaily?'on':''}"></span></button>
    <button class="btn primary" data-close>Show ${cnt} room${cnt===1?'':'s'}</button>`, true);
}

// ---------- did you go
function checkin(id){
  const e = byId[id];
  const a = {went:null, stars:0, parking:null, food:null, drinks:null};
  const grp = (q, key, opts) => `<div class="fg"><p class="q">${q}</p><div class="pick">${opts.map(o => `<button data-ci="${key}" data-v="${o}">${o}</button>`).join('')}</div></div>`;
  openSheet(`<div style="display:flex;justify-content:space-between"><span class="eyebrow">${wk(e._d,'long')}${e.venue ? ' · ' + esc(e.venue) : ''}</span><button data-skip="${id}" style="font-size:14px;font-weight:600;color:var(--muted)">Skip</button></div>
    <h2>Did you make it to ${esc(e.title)}?</h2>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" data-ci="went" data-v="yes">Yes, I went</button><button class="btn" data-ci="went" data-v="no">No</button></div>
    <div id="ciMore" style="display:none;flex-direction:column;gap:18px">
      <div class="fg"><p class="q">How was it?</p><div id="stars" style="display:flex;gap:6px;color:var(--accent)">${[1,2,3,4,5].map(i => `<button data-star="${i}" aria-label="${i} star${i>1?'s':''}"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg></button>`).join('')}</div></div>
      ${grp('What did parking cost?','parking',['$0','$1 to 5','$6 to 10','$11 to 20','$20+','Didn’t drive'])}
      ${grp('Food?','food',['None','Snacks','Free meal','Paid'])}
      ${grp('Drinks?','drinks',['None','Free','Paid'])}
      <textarea id="ciNote" placeholder="Add a note (optional)" style="min-height:70px"></textarea>
    </div>
    <button class="btn primary" id="ciDone" data-id="${id}">Done</button>`);
  const sh = $('#sheet');
  sh.addEventListener('click', ev => {
    const b = ev.target.closest('[data-ci],[data-star]'); if (!b) return;
    if (b.dataset.star) { a.stars = +b.dataset.star; [...sh.querySelectorAll('[data-star] svg')].forEach((s,i) => s.setAttribute('fill', i < a.stars ? 'currentColor' : 'none')); return; }
    const k = b.dataset.ci; a[k] = b.dataset.v;
    [...sh.querySelectorAll(`[data-ci="${k}"]`)].forEach(x => x.classList.toggle('on', x === b));
    if (k === 'went') $('#ciMore').style.display = a.went === 'yes' ? 'flex' : 'none';
  });
  $('#ciDone').onclick = () => { a.note = ($('#ciNote')||{}).value || ''; checkins[id] = a; persist(); closeSheet(); toast('Thanks. That helps the next person.'); };
}

// ---------- sheet plumbing
function openSheet(html, inplace){
  // wide screens: a sheet that is already open (filters, share mode) updates in place instead of re-opening
  if (inplace && $('#sheet') && $('#sheet').classList.contains('in')) { const sh = $('#sheet'); sh.innerHTML = '<div class="grab"></div>' + html; if (wide()) dialogify(sh); return; }
  const back = wide() ? (lastFocus || document.activeElement) : null;
  closeSheet(true);
  const shade = document.createElement('div'); shade.className = 'shade'; shade.id = 'shade';
  const sh = document.createElement('section'); sh.className = 'sheet'; sh.id = 'sheet'; sh.setAttribute('role','dialog');
  sh.innerHTML = '<div class="grab"></div>' + html;
  document.body.append(shade, sh);
  requestAnimationFrame(() => { shade.classList.add('in'); sh.classList.add('in'); });
  shade.onclick = () => closeSheet();
  if (wide()) { lastFocus = back; dialogify(sh); sh.focus({preventScroll:true}); return; }
  let y0 = null; sh.addEventListener('touchstart', ev => { if (sh.scrollTop <= 0) y0 = ev.touches[0].clientY; }, {passive:true});
  sh.addEventListener('touchmove', ev => { if (y0 != null && ev.touches[0].clientY - y0 > 90) { y0 = null; closeSheet(); } }, {passive:true});
}
function closeSheet(instant){
  const sh = $('#sheet'), shade = $('#shade'); if (!sh) return;
  if (instant) { sh.remove(); shade && shade.remove(); return; }
  sh.classList.remove('in'); shade && shade.classList.remove('in');
  setTimeout(() => { sh.remove(); shade && shade.remove(); }, 260);
  if (wide()) { const f = lastFocus; lastFocus = null; if (f && f !== document.body && document.contains(f)) f.focus({preventScroll:true}); }
}
let tt; function toast(t){ const el = $('#toast'); el.classList.remove('act'); el.textContent = t; el.classList.add('in'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('in'), 2600); }
function toastOff(){ const el = $('#toast'); el.classList.remove('in', 'act'); }
function toastUndo(t, h){ const el = $('#toast'); el.innerHTML = `<span>${esc(t)}</span><button data-undoblock="${esc(h)}">Undo</button>`; el.classList.add('in', 'act'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('in', 'act'), 6000); }

// ---------- event page
function renderEvent(id){
  if (wide()) return renderWide();
  const e = byId[id]; if (!e) { location.hash = '#/'; return; }
  const src = e.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)}</a>${s.host ? ' · ' + esc(s.host) : ''}</li>`).join('');
  $('#app').innerHTML = `<div class="page">
    <div class="bar"><button class="icon" data-back aria-label="Back">${ICON.back}</button>${headIcons(e)}</div>
    <section style="padding:4px 20px 0;display:flex;flex-direction:column;gap:8px"><span class="eyebrow">${KIND[e.kind]}</span><h1 style="font-size:28px;line-height:1.1">${esc(e.title)}</h1><div class="when num">${whenLine(e)}</div>${placeLine(e)}${statusPills(e)}</section>
    ${e.flags.map(f => `<div class="warnbox" style="margin:12px 20px 0">${esc(f.long)}</div>`).join('')}
    <div style="padding:14px 20px 0">${details(e)}</div>
    ${e.host ? `<div style="padding:12px 20px 0">${hostLine(e)}</div>` : ''}
    ${e.desc ? `<div class="block"><h3>From the listing</h3><p style="color:var(--muted)">${esc(e.desc)}</p></div>` : ''}
    <div class="block"><h3>Getting there</h3><p>${esc(e.address || [e.venue, e.area].filter(Boolean).join(', ') || 'Address not posted yet')}</p></div>
    <div class="block src"><h3>Where we found it</h3><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px">${src}</ul>${e.listings > 1 ? '<p style="font-size:14px;color:var(--muted)">Posted in ' + e.listings + ' places. We merged them into one listing and link you to the best sign-up page.</p>' : ''}</div>

    <div class="dock"><div style="grid-template-columns:52px 1fr"><button class="btn" data-share="${e.id}" aria-label="Share">${ICON.share}</button>${isFull(e) ? `<button class="btn primary" data-watch="${e.id}">${watching.has(e.id)?'Watching':'Notify me'}</button>` : `<button class="btn primary" data-go="${e.id}">${signupLabel(e)}</button>`}</div></div>
  </div>`;
  document.title = e.title + ' · NetworkingStack';
  window.scrollTo(0, 0);
}

// ---------- my stack
function renderStack(){
  if (wide()) return renderWide();
  const html = `<div class="top"><span class="brand">${LOGO}<span class="bt"><b>NetworkingStack</b><small>Atlanta</small></span></span></div>
    <div class="hero stackhero"><h1>My stack</h1></div>` + stackBody('on this phone');
  $('#app').innerHTML = html;
  document.title = 'My stack · NetworkingStack';
}
function stackBody(where){
  const up = e => !isOver(e);
  const dayL = d => d===today ? 'Today' : d===tomorrow ? 'Tomorrow' : `${wk(d)}, ${mon(d)}`;
  const when = e => `${e._d===today?'Today':e._d===tomorrow?'Tomorrow':wk(e._d)}${e.timeShown ? ' ' + tfull(e._s) : ''}`;
  const empty = t => `<p class="emptyline">${t}</p>`;
  const ids = new Set([...going, ...saved, ...watching]);
  const mine = [...ids].map(i => byId[i]).filter(Boolean).filter(up).sort((a,b) => a._s - b._s);
  const tags = e => (going.has(e.id) ? '<span class="stag go">Going</span>' : saved.has(e.id) ? '<span class="stag">Saved</span>' : '') + (watching.has(e.id) ? `<span class="stag bellt" aria-label="Alert on">${ICON.bellOn}</span>` : '');
  const mini = (e, right='') => `<div class="mini"><a href="#/e/${e.id}"><span class="mt">${esc(e.title)}</span><span class="ms num">${e.timeShown ? tfull(e._s) : 'Time not posted'}${e.venue ? ' · ' + esc(e.venue) : ''}</span></a>${right}</div>`;
  let html = picksHtml() + `<p class="stackcount">${mine.length ? `${mine.length} room${mine.length===1?'':'s'} coming up` : 'Nothing coming up yet.'}</p>`;
  if (mine.length) {
    let last = '';
    mine.forEach(e => { if (e._d !== last) { html += `<div class="sec">${last ? '' : 'Saved · '}${dayL(e._d)}</div>`; last = e._d; } html += mini(e, `<span class="stags">${tags(e)}</span>`); });
  } else html += empty('Tap the stack button on any room to save it here. Mark rooms you sign up for as going, and tap the bell for reminders.');
  const f = [...following];
  html += `<div class="sec">Hosts you follow</div>` + (f.length ? f.map(h => { const nx = EV.filter(e => e.host === h && up(e)).sort((a,b)=>a._s-b._s)[0]; return `<div class="mini"><span class="minitext"><span class="mt">${esc(h)}</span><span class="ms">${nx ? 'Next: ' + esc(nx.title) + ', ' + when(nx) : 'Nothing posted this week yet'}</span></span><button class="follow on" data-follow="${esc(h)}">Following</button></div>`; }).join('') : empty('Follow a host to see everything they post, on every event site we check.'));
  const seen = new Set();
  const reg = EV.filter(e => up(e) && !isFull(e) && ['Weekly','Every other week','Monthly'].includes(cadence(e.repeats)) && e.kind !== 'happyhour' && passes(e))
    .sort((a,b) => a._s - b._s).filter(e => { const k = e.title + e.venue; if (seen.has(k)) return false; seen.add(k); return true; });
  if (reg.length) html += `<div class="sec">Regulars this week</div>` + reg.slice(0, 10).map(e => `<div class="mini"><button class="minibtn" data-open="${e.id}"><span class="mt">${esc(e.title)}</span><span class="ms num">${when(e)}${e.venue ? ' · ' + esc(e.venue) : ''}</span></button><span class="cad">${cadence(e.repeats)}</span></div>`).join('');
  const b = [...blocked];
  html += `<details class="blocklist"><summary>Blocked hosts${b.length ? ' (' + b.length + ')' : ''}</summary>${b.length ? b.map(h => `<div class="mini"><span class="minitext"><span class="mt">${esc(h)}</span></span><button class="follow" data-unblock="${esc(h)}">Unblock</button></div>`).join('') : empty('Nobody yet. Block a host from any room and their events stop showing up.')}</details>`;
  html += `<div class="note"><span><b style="font-weight:600">Your stack lives ${where} for now.</b> <span style="color:var(--muted)">Sign-in with LinkedIn and alerts by text or email come next.</span></span><button class="btn" style="height:44px;opacity:.6" disabled>${ICON.li}Sign in with LinkedIn (soon)</button></div>`;
  return html;
}

// ---------- build my stack: swipe real rooms, answer a few questions, get picks
let profile = store.get('profile', null);
const FMTS = [[/cofounder|co-founder|connector|speed networking|introductions?\b|matchmak/i,'Built for intros'],[/dinner|brunch|lunch|breakfast|supper|chowdown/i,'Meal or dinner'],[/pitch|demo night|demo day|showcase/i,'Pitch or demo night'],[/workshop|class|seminar|panel|training|summit|conference|masterclass|webinar|talk\b/i,'Talk or workshop'],[/trivia|game|bingo|karaoke|spades|uno\b/i,'Games night'],[/mixer|social|happy hour|meetup|networking|mingle|party/i,'Mixer']];
const fmtOf = e => { const t = e.title + ' ' + (e.desc || ''); for (const [re, l] of FMTS) if (re.test(t)) return l; return KIND[e.kind] || 'Room'; };
const WKS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const B = {step:1, i:0, deck:[], ans:[], drive:profile?.drive ?? 25, nights:new Set(profile?.nights || ['Tue','Wed','Thu']), day:profile?.day || 'some', who:profile?.who || '', give:profile?.give || ''};
function buildDeck(){
  const pool = EV.filter(e => e._d >= today && !isOver(e) && !isFull(e) && e.kind !== 'happyhour' && !isBlocked(e) && e.timeShown && e.title.length < 110);
  const seen = new Set(), uniq = pool.filter(e => { const k = norm(e.title).replace(/[^a-z]/g,'').slice(0,40); if (seen.has(k)) return false; seen.add(k); return true; });
  const rank = e => (e.going ? Math.min(4, e.going/25) : 0) + (e.listings > 1 ? 1 : 0) + (e.venue ? 1 : 0) + (e.desc ? .5 : 0) + (e.kind === 'startup' ? 1 : 0);
  const want = [['startup',2],['business',3],['social',2],['games',1],['realestate',1],['singles',1]];
  const out = [], usedFmt = {};
  for (const [k, n] of want) {
    const l = uniq.filter(e => e.kind === k).sort((a,b) => rank(b) - rank(a));
    let got = 0;
    for (const e of l) { if (got >= n) break; const f = fmtOf(e); if ((usedFmt[f] || 0) >= 2 && l.length > n * 2) continue; usedFmt[f] = (usedFmt[f] || 0) + 1; out.push(e); got++; }
  }
  const byK = {}; out.forEach(e => (byK[e.kind] = byK[e.kind] || []).push(e));
  const order = [], ks = want.map(w => w[0]).filter(k => byK[k]);
  for (let r = 0; order.length < out.length; r++) ks.forEach(k => { if (byK[k][r]) order.push(byK[k][r]); });
  return order.slice(0, 10);
}
function bsteps(){ return `<div class="bsteps" aria-hidden="true">${[1,2,3].map(n => `<i class="${n <= B.step ? 'on' : ''}"></i>`).join('')}</div>`; }
function buildHtml(){
  if (B.step === 1) {
    if (!B.deck.length) B.deck = buildDeck();
    const e = B.deck[B.i];
    if (!e) { B.step = 2; return buildHtml(); }
    const m = here ? distOf(e) : null;
    const when = `${e._d===today?'Today':e._d===tomorrow?'Tomorrow':wk(e._d,'long')}, ${tfull(e._s)}`;
    return `<div class="bw">${bsteps()}
      <h2>Build your stack</h2><p class="lede">This week's real rooms. Keep the ones you'd actually go to. Keeping one also saves it to your stack.</p>
      <div class="bcount"><span>${B.i + 1} of ${B.deck.length}</span><span>${B.ans.filter(a => a.go).length} kept</span></div>
      <div class="bdeck"><article class="bcard" id="bcard" aria-label="${esc(e.title)}">
        <span class="bstamp">Keep</span><span class="bstamp no">Pass</span>
        <span class="bw1">${esc(when)}</span>
        <h3>${esc(e.title)}</h3>
        <span class="bh">${esc(hostShort(e) || KSHORT[e.kind])}</span>
        <div class="btags"><span class="k">${esc(fmtOf(e))}</span>${fmtOf(e) !== KIND[e.kind] ? `<span>${esc(KIND[e.kind])}</span>` : ''}</div>
        ${e.desc ? `<div class="bd">${esc(e.desc)}</div>` : ''}
        <div class="bfacts"><div><b>Where</b>${esc(e.venue || areaOf(e) || 'Address after sign-up')}</div><div><b>${m != null ? 'Drive' : 'Area'}</b>${m != null ? 'About ' + fmtDrive(m) : esc(areaOf(e) || 'Atlanta')}</div><div><b>Crowd</b>${e.going ? e.going + ' going' : 'Not posted'}</div><div><b>Cost</b>${esc(e.cost || (e.free ? 'Free' : 'See listing'))}</div></div>
      </article></div>
      <div class="bacts"><button class="btn" data-bswipe="0">Not for me</button><button class="btn primary" data-bswipe="1">I'd go</button></div>
      <p class="bhint">Swipe the card, tap a button, or use the left and right arrow keys.</p></div>`;
  }
  if (B.step === 2) {
    const ch = (grp, v, l, on) => `<button data-bq="${grp}" data-v="${v}" class="${on?'on':''}" aria-pressed="${on}">${l}</button>`;
    return `<div class="bw">${bsteps()}
      <h2>When and how far</h2>
      <div class="bq"><h3>How far will you drive?</h3><p>${here ? 'Measured from where you are now.' : 'We need your location to measure this.'}</p>
        <div class="bchips">${[[15,'15 min'],[25,'25 min'],[40,'40 min'],[0,'Any distance']].map(([v,l]) => ch('drive', v, l, B.drive === v)).join('')}</div>
        ${here ? '' : '<button class="btn" id="useLoc" style="width:auto;align-self:flex-start">Use my location</button>'}</div>
      <div class="bq"><h3>Which nights usually work?</h3><div class="bchips">${WKS.map(d => ch('night', d, d, B.nights.has(d))).join('')}</div></div>
      <div class="bq"><h3>Daytime rooms too?</h3><div class="bchips">${[['never','Evenings only'],['some','Sometimes'],['yes','Yes']].map(([v,l]) => ch('day', v, l, B.day === v)).join('')}</div></div>
      <div class="bnav"><button class="btn primary" data-bnext="3">Next</button></div></div>`;
  }
  return `<div class="bw">${bsteps()}
    <h2>Two questions</h2>
    <div class="bq"><h3>Who do you want to meet in the next 90 days?</h3><p>In your own words. The more specific, the better your picks.</p>
      <textarea id="bwho" placeholder="Seed investors who back insurtech, and agency owners who need help with LinkedIn">${esc(B.who)}</textarea></div>
    <div class="bq"><h3>What could you help a stranger with in 15 minutes, for free?</h3><p>Not what you sell. What you'd happily give away.</p>
      <textarea id="bgive" placeholder="Fixing a LinkedIn profile so the right people reply, or an intro to someone at Atlanta Tech Village">${esc(B.give)}</textarea></div>
    <div class="bnav"><button class="btn" data-bnext="2">Back</button><button class="btn primary" id="bdone">Build my stack</button></div></div>`;
}
function bindSwipe(){
  const c = $('#bcard'); if (!c) return;
  let x0 = null, dx = 0;
  c.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; });
  c.addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx/22}deg)`; c.querySelector('.bstamp').style.opacity = Math.max(0, dx/110); c.querySelector('.bstamp.no').style.opacity = Math.max(0, -dx/110); });
  const end = () => { if (x0 === null) return; x0 = null; c.style.transition = ''; if (Math.abs(dx) > 100) bswipe(dx > 0); else { c.style.transform = ''; c.querySelectorAll('.bstamp').forEach(s => s.style.opacity = 0); } };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
}
function bswipe(yes){
  const e = B.deck[B.i], c = $('#bcard'); if (!e) return;
  B.ans.push({id:e.id, kind:e.kind, fmt:fmtOf(e), host:e.host, go:yes});
  if (yes) { saved.add(e.id); watching.add(e.id); persist(); }
  B.i++;
  if (c) { c.style.transform = `translateX(${yes ? 130 : -130}%) rotate(${yes ? 14 : -14}deg)`; c.style.opacity = 0; }
  setTimeout(renderBuild, 200);
}
function renderBuild(){
  if (wide()) return renderWide();
  $('#app').innerHTML = `<div class="top"><span class="brand">${LOGO}<span class="bt"><b>NetworkingStack</b><small>Atlanta</small></span></span><a class="city" href="#/stack">Close</a></div>` + buildHtml();
  bindSwipe(); document.title = 'Build your stack · NetworkingStack';
}
function finishBuild(){
  const tally = {kind:{}, fmt:{}};
  B.ans.forEach(a => { for (const g of ['kind','fmt']) { const t = tally[g][a[g]] = tally[g][a[g]] || [0,0]; t[a.go ? 0 : 1]++; } });
  profile = {v:1, at:new Date().toISOString(), tally, hosts:B.ans.filter(a => a.go).map(a => a.host).filter(Boolean), drive:B.drive, nights:[...B.nights], day:B.day, who:B.who.trim(), give:B.give.trim(), kept:B.ans.filter(a => a.go).length, seen:B.ans.length};
  store.set('profile', profile);
  B.step = 1; B.i = 0; B.deck = []; B.ans = [];
  toast('Your stack is built. It gets sharper every week.');
  location.hash = '#/stack';
}
const STOP = new Set('about with that this from they them their have want need help more people who what and the for are you your into over next days meet month months year years like just some also market marketing profile fixes intros free stranger give'.split(' '));
function picks(){
  if (!profile) return [];
  const lean = (g, k) => { const t = profile.tally[g][k]; return t ? (t[0] - t[1]) / (t[0] + t[1]) : 0; };
  const words = norm(profile.who + ' ' + profile.give).split(/[^a-z0-9]+/).filter(w => w.length > 3 && !STOP.has(w));
  const hostSet = new Set(profile.hosts.map(hk));
  return EV.filter(e => e._d >= today && !isOver(e) && !isFull(e) && !inStack(e.id) && e.kind !== 'happyhour' && !isBlocked(e) && (e.kind !== 'singles' || lean('kind','singles') > 0))
    .filter(e => profile.nights.includes(wk(e._d)) || hour(e._s) < 17)
    .filter(e => profile.day !== 'never' || hour(e._s) >= 17)
    .filter(e => !profile.drive || !here || distOf(e) == null || driveMin(distOf(e)) <= profile.drive)
    .map(e => {
      const f = fmtOf(e), why = [];
      let s = lean('kind', e.kind) * 3 + lean('fmt', f) * 3 + (e.going ? Math.min(1.5, e.going/60) : 0) + (e.listings > 1 ? .5 : 0);
      if (hostSet.has(hk(e.host))) { s += 3; why.push('From a host you kept'); }
      const hay = norm(e.title + ' ' + (e.desc || '') + ' ' + (e.host || '')), hit = words.find(w => hay.includes(w));
      if (hit) { s += 2; why.push(`Matches “${hit}”`); }
      if (lean('fmt', f) > 0) why.push(`You keep ${f.toLowerCase()} rooms`); else if (lean('kind', e.kind) > 0) why.push(`You keep ${KIND[e.kind].toLowerCase()} rooms`);
      if (profile.day === 'some' && hour(e._s) < 17) s -= .5;
      return {e, s, why};
    }).filter(x => x.s > .4).sort((a,b) => b.s - a.s).slice(0, 8).sort((a,b) => a.e._s - b.e._s);
}
function picksHtml(){
  if (!profile) return `<div class="buildcard"><b>Build your stack in a minute</b><p>Swipe through this week's real rooms, tell us who you want to meet, and we'll pick the rooms worth your time every week.</p><a class="btn primary" href="#/build">Start swiping</a></div>`;
  const P = picks(), dayL = d => d===today ? 'Today' : d===tomorrow ? 'Tomorrow' : `${wk(d)}, ${mon(d)}`;
  let h = `<div class="sec">Picked for you</div>`;
  if (!P.length) h += `<p class="emptyline">Nothing new fits this week yet. New rooms land every hour, so check back.</p>`;
  else P.forEach(({e, why}) => { const m = here ? distOf(e) : null; h += `<div class="mini"><button class="minibtn" data-open="${e.id}"><span class="mt">${esc(e.title)}</span><span class="ms num">${dayL(e._d)} ${tfull(e._s)}${e.venue ? ' · ' + esc(e.venue) : ''}${m != null ? ' · ' + fmtDrive(m) : ''}</span>${why.length ? `<span class="pickwhy">${esc(why.slice(0,2).join(' · '))}</span>` : ''}</button>${addBtn(e)}</div>`; });
  return h + `<a class="redo" href="#/build">Redo my picks</a>`;
}

// ---------- wide screens: tablet (760 to 1023) and desktop (1024 and up). Phones never run this.
const mqWide = matchMedia('(min-width:760px)'), mqDesk = matchMedia('(min-width:1024px)');
const wide = () => mqWide.matches, desk = () => mqDesk.matches;
let shell = null, sel = null, selStack = null, q = '', lastFocus = null, paneFor = null, unpin = false, routed = null;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const qTerms = () => norm(q).split(/\s+/).filter(Boolean);
const matchQ = e => { const t = qTerms(); if (!t.length) return true; const hay = norm([e.title, e.host, e.venue, e.area].join(' ')); return t.every(w => hay.includes(w)); };
const isStackView = () => (location.hash || '').startsWith('#/stack');
const dayName = d => d === today ? 'Today' : d === tomorrow ? 'Tomorrow' : wk(d, 'long');

function ensureShell(){
  const m = desk() ? 'desk' : 'tab';
  if (shell === m && $('#dkMain')) return;
  shell = m; paneFor = null;
  const ico = id => { const s = $('#' + id + ' svg'); return s ? s.outerHTML : ''; };
  $('#app').innerHTML = `<header class="dk-top"><div class="dk-in">
      <a class="brand" href="#/" aria-label="NetworkingStack Atlanta, all rooms">${LOGO}<span class="bt"><b>NetworkingStack</b><small>Atlanta</small></span></a>
      <label class="search">${ICON.search}<input id="q" type="search" placeholder="Search rooms, hosts, places" autocomplete="off" spellcheck="false" aria-label="Search rooms, hosts and places"><kbd aria-hidden="true">/</kbd></label>
      <nav class="tabs" aria-label="Main"><a href="#/" id="tab-rooms">${ico('nav-rooms')}Rooms</a><a href="#/stack" id="tab-stack">${ico('nav-stack')}My stack</a></nav>
    </div></header>
    <div class="dk-body">${m === 'desk' ? '<aside class="dk-rail" id="dkRail" aria-label="Days and filters"></aside>' : ''}<main class="dk-main" id="dkMain"></main><aside class="dk-pane" id="dkPane" aria-label="Room details"></aside></div><p class="sr" id="dkLive" aria-live="polite"></p>`;
  const input = $('#q');
  input.value = q;
  input.addEventListener('input', () => {
    q = input.value; sel = null;
    if (isStackView() || (location.hash || '').startsWith('#/e/')) history.replaceState(null, '', '#/');
    renderWide(); window.scrollTo(0, 0);
  });
}

// focus survives a re-render: find the same control again by its data attributes
function keepFocus(fn){
  const a = document.activeElement, region = a && a.closest && a.closest('#dkRail,#dkMain,#dkPane');
  let key = null;
  if (region) { const attrs = [...a.attributes].filter(x => /^data-|^id$|^href$/.test(x.name)).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join(''); if (attrs) key = '#' + region.id + ' ' + a.tagName.toLowerCase() + attrs; }
  fn();
  if (key) { const el = document.querySelector(key); if (el) el.focus({preventScroll:true}); }
}

function renderWide(){
  ensureShell();
  const h = location.hash || '#/';
  if (h === '#/build') {
    $('#tab-rooms').classList.remove('on'); $('#tab-stack').classList.add('on'); $('#tab-stack').setAttribute('aria-current','page'); $('#tab-rooms').removeAttribute('aria-current');
    const rail = $('#dkRail'); if (rail) rail.innerHTML = railHtml(true);
    $('#dkMain').innerHTML = buildHtml(); bindSwipe();
    $('#dkPane').innerHTML = `<div class="bw"><h2 style="font-size:20px">How this works</h2><p class="lede">Every room here is real and happening this week. Keeping one saves it to your stack and turns on its alert, so you hear if it starts filling up.</p><p class="lede">Your answers pick next week's rooms too, and the "Did you go?" check-in after each room makes the picks sharper.</p><p class="lede">Everything stays in this browser for now.</p></div>`; paneFor = null;
    document.title = 'Build your stack · NetworkingStack'; routed = h; return;
  }
  const stackV = h.startsWith('#/stack');
  $('#tab-rooms').classList.toggle('on', !stackV); $('#tab-stack').classList.toggle('on', stackV);
  [['#tab-rooms', !stackV], ['#tab-stack', stackV]].forEach(([s, on]) => on ? $(s).setAttribute('aria-current', 'page') : $(s).removeAttribute('aria-current'));
  let pinned = false;
  if (h.startsWith('#/e/')) { const e = byId[h.slice(4)]; if (e) { sel = e.id; pinned = true; if (visibleDays.includes(e._d)) state.day = e._d; } }
  if (stackV && byId[h.slice(8)]) { selStack = h.slice(8); pinned = true; }
  keepFocus(() => {
    const rail = $('#dkRail'); if (rail) rail.innerHTML = railHtml(stackV);
    $('#dkMain').innerHTML = stackV ? wideStackHtml() : wideListHtml();
  });
  const items = selectables();
  let id = stackV ? selStack : sel;
  const visible = items.some(x => x.id === id);
  if (pinned && unpin && !visible) { pinned = false; history.replaceState(null, '', stackV ? '#/stack' : '#/'); }
  unpin = false;
  if (!id || (!visible && !pinned)) { const first = stackV ? items[0] : (items.find(x => !x.el.closest('.row.full')) || items[0]); id = first ? first.id : null; }
  if (stackV) selStack = id; else sel = id;
  markSel(); renderPane(id);
  if (pinned && routed !== h) { const s = items.find(x => x.id === id); if (s) reveal(s.el.closest('.row,.mini'), true); }
  routed = h;
  const e = byId[id];
  document.title = (location.hash || '').match(/^#\/(e|stack)\/./) && e ? e.title + ' · NetworkingStack' : stackV ? 'My stack · NetworkingStack' : 'NetworkingStack · Atlanta';
}

function railHtml(stackV){
  const days = `<div class="rgroup"><p class="rh">Days</p><div class="rdays">${visibleDays.map(d => { const on = !stackV && d === state.day; return `<button class="rday ${on?'on':''}" data-day="${d}" aria-pressed="${on}"><span>${dayName(d)}</span><span class="num">${mon(d)}</span></button>`; }).join('')}</div></div>`;
  if (stackV) return days + `<p class="rnote">Pick a day to go back to its rooms.</p>`;
  const ch = (group, val, label, on) => `<button class="${on?'on':''}" data-f="${group}" data-v="${val}" aria-pressed="${on}">${label}</button>`;
  const grp = (label, inner, note='') => `<div class="fg"><p class="q">${label}${note}</p><div class="pick">${inner}</div></div>`;
  return `${days}

    <div class="rgroup rfilters"><p class="rh">Filters${anyFilter() ? `<button id="resetF" class="rreset">Reset</button>` : ''}</p>
      ${grp('Kind of room', Object.entries(KIND).map(([k,l]) => ch('kind',k,l,state.kinds.includes(k))).join(''))}
      ${grp('Cost', ch('cost','free','$0',state.cost==='free') + ch('cost','u20','Under $20',state.cost==='u20') + ch('cost','any','Any',state.cost==='any'))}
      ${grp('Starts', ch('starts','2h','Next 2 hours',state.starts==='2h') + ch('starts','any','Any time',state.starts==='any'))}
      ${grp('Distance', [[3,'Within 3 mi'],[10,'10 mi'],[25,'25 mi'],[0,'Any']].map(([v,l]) => ch('dist',v,l,state.dist===v)).join(''), here ? '' : ' <span class="qnote">(needs your location)</span>')}
      <button id="hideFull" class="rtoggle" aria-pressed="${state.hideFull}">Hide currently full<span class="toggle ${state.hideFull?'on':''}"></span></button>
      <button id="showSingles" class="rtoggle" aria-pressed="${state.singles}">Show singles events<span class="toggle ${state.singles?'on':''}"></span></button>
      <button id="noDaily" class="rtoggle" aria-pressed="${state.noDaily}">Hide listings posted every day<span class="toggle ${state.noDaily?'on':''}"></span></button>
    </div>
    <p class="rkeys"><kbd>↑</kbd><kbd>↓</kbd> or <kbd>j</kbd><kbd>k</kbd> to move<br><kbd>Enter</kbd> to sign up, <kbd>/</kbd> to search</p>`;
}

function wideListHtml(){
  const n = now(), terms = qTerms(), fc = filterCount();
  let head, body;
  if (terms.length) {
    const res = EV.filter(e => e._d >= today && !isOver(e) && passes(e) && matchQ(e));
    const by = state.sort === 'near' ? (a, b) => (distOf(a) ?? 1e9) - (distOf(b) ?? 1e9) : (a, b) => a._s - b._s;
    body = visibleDays.map(d => { const l = res.filter(e => e._d === d); if (!l.length) return ''; const o = l.filter(e => !isFull(e)).sort(by), f = l.filter(isFull).sort(by); return `<div class="sec">${dayName(d)}<i>, ${mon(d)}</i></div>` + o.concat(f).map(row).join(''); }).join('');
    head = `<span class="count"><b class="num">${res.length}</b> room${res.length===1?'':'s'} this week match “${esc(q.trim())}”</span><button class="clearq" id="clearQ">Clear search</button>`;
    if (!res.length) body = `<div class="empty">Nothing this week matches “${esc(q.trim())}”${anyFilter() ? ' with these filters' : ''}.<br>Try a host, a venue or a part of town.</div>`;
  } else {
    const dayEvents = EV.filter(e => e._d === state.day && !isOver(e));
    const shown = dayEvents.filter(passes);
    const cnt = countLabel(shown);
    body = withCount(listBody(dayEvents, shown, state.day === today, n), cnt);
    head = `<span class="count"><b>${dayName(state.day)}</b> <span class="dk-day">${mon(state.day)}</span></span>`;
  }
  const top = shell === 'desk'
    ? `<div class="dk-head">${head}</div>`
    : `<div class="sticky">${dayStrip()}<div class="controls">${chipRow(fc)}</div>${terms.length ? `<div class="listbar">${head}</div>` : ''}</div>`;
  return `${top}${intro()}<div class="dk-rows">${body}</div>${footNote()}`;
}

function wideStackHtml(){
  return `<div class="dk-head"><span class="count"><b>My stack</b> <span class="dk-day">Rooms you’re going to, saving or watching.</span></span></div>${stackBody('in this browser')}`;
}

function selectables(){
  const m = $('#dkMain'); if (!m) return [];
  return [...m.querySelectorAll('.rowmain[data-open], .mini a[href^="#/e/"], .mini .minibtn[data-open]')].map(el => ({el, id: el.dataset.open || el.getAttribute('href').slice(4)}));
}
function markSel(){
  const cur = isStackView() ? selStack : sel;
  selectables().forEach(({el, id}) => { const on = id === cur; el.closest('.row,.mini').classList.toggle('sel', on); on ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'); });
}
function renderPane(id){
  const p = $('#dkPane'); if (!p) return;
  const top = paneFor === id ? p.scrollTop : 0;
  keepFocus(() => { p.innerHTML = paneHtml(byId[id]); });
  p.scrollTop = top; paneFor = id;
}
function paneHtml(e){
  if (!e) return isStackView()
    ? `<div class="pane-empty"><b>Nothing in your stack yet.</b><span>Use + on any room to save it, and the bell for a reminder before sign-up closes.</span></div>`
    : `<div class="pane-empty"><b>No room picked.</b><span>Pick a room from the list to see where it is, what it costs and how to sign up.</span></div>`;
  const src = e.sources.map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.platform)}</a>${s.host ? ' · ' + esc(s.host) : ''}</li>`).join('');
  const primary = isFull(e)
    ? `<button class="btn primary" id="paneCta" data-watch="${e.id}">${watching.has(e.id) ? 'Alert on. We’ll tell you if a spot opens' : 'Alert me if a spot opens'}</button>`
    : `<button class="btn primary" id="paneCta" data-go="${e.id}">${signupLabel(e)}</button>`;
  return `<article class="pane-in" aria-labelledby="paneTitle">
    <div class="qhead"><span class="eyebrow"><span class="kd k-${e.kind}"></span>${KIND[e.kind]}</span>${headIcons(e)}</div>
    <h2 id="paneTitle">${esc(e.title)}</h2>
    <div class="pane-when"><div class="when num">${whenLine(e)}</div>${placeLine(e)}</div>
    ${statusPills(e)}
    ${e.flags.map(f => `<div class="warnbox"><b>Heads-up.</b> ${esc(f.long)}</div>`).join('')}
    ${details(e)}${hostLine(e)}
    ${e.desc ? `<div class="block"><h3>From the listing</h3><p class="desc">${esc(e.desc)}</p></div>` : ''}
    <div class="block"><h3>Getting there</h3><p>${esc(e.address || [e.venue, e.area].filter(Boolean).join(', ') || 'Address not posted yet')}</p></div>
    <div class="block src"><h3>Where we found it</h3><ul>${src}</ul>${e.listings > 1 ? '<p class="small">Posted in ' + e.listings + ' places. We merged them into one listing and link you to the best sign-up page.</p>' : ''}</div>

    <div class="pane-cta">${primary}</div>
  </article>`;
}

function select(id){
  const stackV = isStackView(), e = byId[id]; if (!e) return;
  if (stackV) selStack = id; else sel = id;
  history.replaceState(null, '', (stackV ? '#/stack/' : '#/e/') + id); routed = location.hash;
  if (!stackV && e._d !== state.day && visibleDays.includes(e._d)) { state.day = e._d; saveState(); const r = $('#dkRail'); if (r) keepFocus(() => { r.innerHTML = railHtml(false); }); }
  markSel(); renderPane(id);
  document.title = e.title + ' · NetworkingStack';
  $('#dkLive').textContent = 'Showing ' + e.title;
}
function move(dir){
  const items = selectables(); if (!items.length) return;
  const cur = isStackView() ? selStack : sel;
  let i = items.findIndex(x => x.el === document.activeElement);
  if (i < 0) i = items.findIndex(x => x.id === cur);
  const j = i < 0 ? 0 : Math.max(0, Math.min(items.length - 1, i + dir));
  select(items[j].id);
  const el = items[j].el;
  if (document.activeElement && document.activeElement.id !== 'q') el.focus({preventScroll:true});
  reveal(el.closest('.row,.mini'));
}
function reveal(el, center){
  const head = $('#dkMain .dk-head') || $('#dkMain .sticky');
  const top = head ? head.getBoundingClientRect().bottom : 64;
  const r = el.getBoundingClientRect();
  if (center && (r.top < top || r.bottom > innerHeight)) window.scrollBy(0, r.top - (top + innerHeight) / 2 + r.height / 2);
  else if (r.top < top + 4) window.scrollBy(0, r.top - top - 36);
  else if (r.bottom > innerHeight - 4) window.scrollBy(0, r.bottom - innerHeight + 24);
}
function clearSearch(){ q = ''; const i = $('#q'); if (i) i.value = ''; }
function dialogify(sh){
  sh.setAttribute('aria-modal', 'true'); sh.tabIndex = -1;
  const h2 = sh.querySelector('h2'); if (h2) { h2.id = 'dlgTitle'; sh.setAttribute('aria-labelledby', 'dlgTitle'); }
  sh.insertAdjacentHTML('afterbegin', `<button class="dlg-x" data-close aria-label="Close">${ICON.x}</button>`);
}
function trapTab(ev, sh){
  const f = [...sh.querySelectorAll('button:not([disabled]),a[href],textarea,select,input')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1], a = document.activeElement;
  if (ev.shiftKey && (a === first || a === sh)) { ev.preventDefault(); last.focus(); }
  else if (!ev.shiftKey && (a === last || !sh.contains(a))) { ev.preventDefault(); first.focus(); }
}
// clicks that behave differently on wide screens; returns true when handled
function wideClick(ev, t, d){
  if (d.open) { ev.preventDefault(); select(d.open); return true; }
  if (t.matches('.mini a[href^="#/e/"]')) { ev.preventDefault(); select(t.getAttribute('href').slice(4)); return true; }
  if (d.day) { state.day = d.day; saveState(); clearSearch(); sel = null; if (isStackView()) location.hash = '#/'; else { history.replaceState(null, '', '#/'); renderWide(); } window.scrollTo(0, 0); return true; }
  if (t.id === 'clearQ') { clearSearch(); sel = null; history.replaceState(null, '', '#/'); renderWide(); window.scrollTo(0, 0); $('#q').focus(); return true; }
  if (d.quick) { const k = d.quick; state.quick = state.quick.includes(k) ? state.quick.filter(x => x !== k) : [...state.quick, k]; }
  else if (d.sort) { state.sort = d.sort; if (d.sort === 'near') locate(); }
  else if (d.f) { const g = d.f, v = d.v; if (g === 'kind') state.kinds = state.kinds.includes(v) ? state.kinds.filter(x => x !== v) : [...state.kinds, v]; else if (g === 'dist') { state.dist = state.dist === +v ? 0 : +v; if (state.dist && !here) locate(); } else state[g] = state[g] === v ? 'any' : v; }
  else if (t.id === 'resetF') Object.assign(state, {kinds:[], cost:'any', starts:'any', dist:0, hideFull:false, singles:false, noDaily:false, quick:[]});
  else if (t.id === 'hideFull') state.hideFull = !state.hideFull;
  else if (t.id === 'showSingles') state.singles = !state.singles;
  else if (t.id === 'noDaily') state.noDaily = !state.noDaily;
  else return false;
  saveState(); unpin = true;
  if ($('#sheet') && (d.f || t.id === 'resetF' || t.id === 'hideFull' || t.id === 'showSingles' || t.id === 'noDaily')) filters();
  renderWide();
  return true;
}
document.addEventListener('keydown', ev => {
  if ((location.hash || '') === '#/build') { const a = document.activeElement; if (B.step === 1 && !(a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft')) { ev.preventDefault(); bswipe(ev.key === 'ArrowRight'); } return; }
  if (!wide()) return;
  const sh = $('#sheet');
  if (sh) { if (ev.key === 'Escape') { ev.preventDefault(); closeSheet(); } else if (ev.key === 'Tab') trapTab(ev, sh); return; }
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const a = document.activeElement, k = ev.key;
  if (a && a.id === 'q') {
    if (k === 'Escape') { ev.preventDefault(); if (q) { clearSearch(); sel = null; renderWide(); } else a.blur(); }
    else if (k === 'ArrowDown' || k === 'ArrowUp') { ev.preventDefault(); move(k === 'ArrowDown' ? 1 : -1); }
    else if (k === 'Enter') { ev.preventDefault(); const s = selectables().find(x => x.id === sel); if (s) { s.el.focus({preventScroll:true}); reveal(s.el.closest('.row')); } }
    return;
  }
  if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
  if (k === '/') { ev.preventDefault(); $('#q').focus(); $('#q').select(); return; }
  if (k === 'ArrowDown' || k === 'j') { ev.preventDefault(); move(1); return; }
  if (k === 'ArrowUp' || k === 'k') { ev.preventDefault(); move(-1); return; }
  if (k === 'Enter') {
    const item = selectables().find(x => x.el === a);
    if (a && a !== document.body && !item) return; // a focused button or link does its own thing
    if (item && item.id !== (isStackView() ? selStack : sel)) return; // first Enter on a row selects it
    const cta = $('#paneCta'); if (cta) { ev.preventDefault(); cta.click(); }
  }
});
function onMode(){
  closeSheet(true); shell = null; lastFocus = null;
  $('.nav').style.display = !wide() && (location.hash || '').startsWith('#/e/') ? 'none' : '';
  rerender();
}
mqWide.addEventListener('change', onMode); mqDesk.addEventListener('change', onMode);

// ---------- routing
let inAppNav = false, firstRoute = true;
function route(){
  if (!firstRoute) inAppNav = true; firstRoute = false;
  const h = location.hash || '#/';
  const stk = h.startsWith('#/stack') || h === '#/build';
  $('#nav-rooms').classList.toggle('on', !stk);
  $('#nav-stack').classList.toggle('on', stk);
  $('.nav').style.display = h.startsWith('#/e/') ? 'none' : '';
  closeSheet(true);
  rerender();
}
function rerender(){ if (wide()) return renderWide(); const h = location.hash || '#/'; if (h === '#/build') renderBuild(); else if (h.startsWith('#/e/')) renderEvent(h.slice(4)); else if (h.startsWith('#/stack')) renderStack(); else renderList(); }
function refreshButtons(){
  document.querySelectorAll('[data-add]').forEach(b => { const on = inStack(b.dataset.add); b.classList.toggle('on', on); b.innerHTML = on ? ICON.check : ICON.stackadd; b.setAttribute('aria-pressed', on); });
  document.querySelectorAll('button.bell[data-watch]').forEach(b => { const on = watching.has(b.dataset.watch); b.classList.toggle('on', on); b.innerHTML = on ? ICON.bellOn : ICON.bellIco; b.setAttribute('aria-pressed', on); });
}
function locate(quiet){
  if (!navigator.geolocation) { if (!quiet) toast('Location is not available here.'); return; }
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  watchId = navigator.geolocation.watchPosition(p => {
    const ll = [p.coords.latitude, p.coords.longitude];
    const moved = !here || !here.live || miles(here.ll, ll) > 0.25;
    here = {label:'Near you', ll, live:true}; sess.set('here', here);
    if (moved && !$('#sheet') && (wide() || !(location.hash||'').startsWith('#/e/'))) rerender();
  }, () => { if (!quiet) toast('Location is off, so drive times are hidden.'); }, {enableHighAccuracy:false, timeout:10000, maximumAge:120000});
}
document.addEventListener('click', ev => {
  const t = ev.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if (t.id === 'aboutBtn') { const tip = $('#aboutTip'); if (tip) { tip.hidden = !tip.hidden; t.setAttribute('aria-expanded', String(!tip.hidden)); } return; }
  if (t.id === 'goSearch') { const i = $('#mq'); window.scrollTo({top:0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); if (i) setTimeout(() => i.focus(), 250); return; }
  if (t.id === 'introX') { store.set('introSeen', true); const el = t.closest('.intro'); if (el) el.remove(); return; }
  if (d.bswipe !== undefined) { bswipe(d.bswipe === '1'); return; }
  if (d.bq) { const g = d.bq, v = d.v; if (g === 'drive') { B.drive = +v; if (+v && !here) locate(); } else if (g === 'night') { B.nights.has(v) ? B.nights.delete(v) : B.nights.add(v); } else B.day = v; rerender(); return; }
  if (d.bnext) { const w = $('#bwho'), g = $('#bgive'); if (w) B.who = w.value; if (g) B.give = g.value; B.step = +d.bnext; rerender(); window.scrollTo(0,0); return; }
  if (t.id === 'bdone') { B.who = $('#bwho').value; B.give = $('#bgive').value; finishBuild(); return; }
  if (wide() && wideClick(ev, t, d)) return;
  if (d.add) { ev.preventDefault(); const i = d.add; if (inStack(i)) { saved.delete(i); going.delete(i); toast('Removed.'); } else { saved.add(i); toast('Saved to your stack.'); } persist(); refreshButtons(); if ((location.hash||'').startsWith('#/stack')) renderStack(); return; }
  if (d.addall) { const ids = d.addall.split(','); const all = ids.every(inStack); ids.forEach(i => all ? (saved.delete(i), going.delete(i)) : saved.add(i)); persist(); toast(all ? 'Removed from My stack.' : 'Added ' + ids.length + ' rooms to My stack.'); renderList(); return; }
  if (d.watch) { ev.preventDefault(); const e = byId[d.watch]; if (watching.has(d.watch)) { watching.delete(d.watch); toast('Alert off.'); } else { watching.add(d.watch); toast(isFull(e) ? 'Alert on. We\u2019ll tell you if a spot opens.' : 'Alert on. We\u2019ll remind you before sign-up closes.'); } persist(); refreshButtons(); if (!$('#sheet')) rerender(); else if (t.classList.contains('btn')) closeSheet(); return; }
  if (d.going) { going.add(d.going); saved.delete(d.going); persist(); closeSheet(); toast('Marked as going. It’s in My stack.'); rerender(); return; }
  if (d.ungo) { going.delete(d.ungo); persist(); renderStack(); return; }
  if (d.savelater) { saved.add(d.savelater); persist(); closeSheet(); refreshButtons(); toast('Saved to your stack.'); return; }
  if (d.undoblock) { blocked.delete(d.undoblock); persist(); toastOff(); toast('Unblocked ' + d.undoblock + '.'); rerender(); return; }
  if (d.block) { const h = d.block; const n = EV.filter(x => hk(x.host) === hk(h) && !isOver(x)).length; blocked.add(h); following.delete(h); persist(); closeSheet(true); toastUndo(`Blocked ${h}. ${n} room${n===1?'':'s'} hidden, now and from now on.`, h); if ((location.hash||'').startsWith('#/e/')) location.hash = '#/'; else { sel = null; rerender(); } return; }
  if (d.unblock) { blocked.delete(d.unblock); persist(); toast('Unblocked ' + d.unblock + '.'); rerender(); const dl = document.querySelector('details.blocklist'); if (dl) dl.open = true; return; }
  if (d.follow) { const h = d.follow; if (following.has(h)) following.delete(h); else { following.add(h); toast('Following ' + h + '. You’ll see everything they post, on every event site we check.'); } persist(); document.querySelectorAll('[data-follow]').forEach(b => { if (b.dataset.follow === h) { b.classList.toggle('on', following.has(h)); b.textContent = following.has(h) ? 'Following' : 'Follow'; } }); if ((location.hash||'').startsWith('#/stack')) renderStack(); return; }
  if (d.open) { quick(d.open); return; }
  if (d.day) { state.day = d.day; saveState(); renderList(); window.scrollTo(0,0); return; }
  if (d.sort) { state.sort = d.sort; saveState(); if (d.sort === 'near') locate(); renderList(); return; }
  if (d.quick) { const q = d.quick; state.quick = state.quick.includes(q) ? state.quick.filter(x => x !== q) : [...state.quick, q]; saveState(); renderList(); return; }
  if (t.id === 'openFilters') { filters(); return; }
  if (t.id === 'useLoc') { locate(); return; }
  if (d.f) { const g = d.f, v = d.v; if (g === 'kind') state.kinds = state.kinds.includes(v) ? state.kinds.filter(x => x !== v) : [...state.kinds, v]; else if (g === 'dist') { state.dist = state.dist === +v ? 0 : +v; if (state.dist && !here) locate(); } else state[g] = state[g] === v ? 'any' : v; saveState(); filters(); renderList(); return; }
  if (t.id === 'resetF') { Object.assign(state, {kinds:[], cost:'any', starts:'any', dist:0, hideFull:false, singles:false, noDaily:false, quick:[]}); saveState(); filters(); renderList(); return; }
  if (t.id === 'hideFull') { state.hideFull = !state.hideFull; saveState(); filters(); renderList(); return; }
  if (t.id === 'showSingles') { state.singles = !state.singles; saveState(); filters(); renderList(); return; }
  if (t.id === 'noDaily') { state.noDaily = !state.noDaily; saveState(); filters(); renderList(); return; }
  if (d.close !== undefined) { closeSheet(); return; }
  if (d.back !== undefined) { if (inAppNav) history.back(); else location.hash = '#/'; return; }
  if (d.share) { share(d.share); return; }
  if (d.sharemode) { share(d.id, d.sharemode); return; }
  if (d.go) { go(d.go); return; }
  if (d.goNow) { go(d.goNow, true); return; }
  if (d.skip) { checkins[d.skip] = {skipped:true}; persist(); closeSheet(); return; }
  if (t.id === 'copyShare') { const txt = $('#shareText').value; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { toast('Copied. Now open LinkedIn and paste.'); $('#postLi').classList.add('primary'); t.classList.remove('primary'); t.textContent = 'Copied'; }).catch(() => { $('#shareText').select(); toast('Select all and copy, then open LinkedIn.'); }); return; }
  if (t.id === 'postLi') { window.open('https://www.linkedin.com/feed/?shareActive=true', '_blank', 'noopener'); return; }
  if (t.id === 'moreShare') { if (navigator.share) navigator.share({text: $('#shareText').value}).catch(()=>{}); else toast('Use Copy the post on this browser.'); return; }
});
document.addEventListener('change', ev => {
  if (ev.target.id === 'spot') { const v = ev.target.value; if (v === '__me') locate(); else if (v === '__addr') { const f = $('#addrForm'); if (f) { f.hidden = false; $('#addr').focus(); } ev.target.value = ''; } else if (SPOTS[v]) { if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; } here = {label:'Near ' + v, ll:SPOTS[v]}; sess.set('here', here); rerender(); } }
});
window.addEventListener('hashchange', route);
setInterval(() => { if ((location.hash||'') === '#/build') return; if (!$('#sheet') && (wide() || !(location.hash||'').startsWith('#/e/'))) rerender(); }, 60000);
// drive times: use the phone's location when it is allowed; ask once per visit, never nag
if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({name:'geolocation'}).then(st => { if (st.state === 'granted' || (st.state === 'prompt' && !sess.get('askedLoc', false))) { sess.set('askedLoc', true); locate(true); } }).catch(() => {});
else if (here && here.live) locate(true);
route();
const due = Object.keys(signedUp).find(i => byId[i] && isOver(byId[i]) && !checkins[i]);
if (due && !(location.hash||'').startsWith('#/e/')) setTimeout(() => checkin(due), 900);
})();

// ---------- address lookup for "Closest" (OpenStreetMap, metro Atlanta only)
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'addrForm') return;
  ev.preventDefault();
  const q = ($('#addr').value || '').trim(); if (!q) return;
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&bounded=1&viewbox=-85.0,34.45,-83.7,33.3&q=' + encodeURIComponent(q));
    const j = await r.json();
    if (!j.length) { toast('Couldn’t find that in metro Atlanta. Try a street and zip.'); return; }
    if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    here = {label: 'Near ' + q, ll: [+j[0].lat, +j[0].lon]}; sess.set('here', here); rerender();
  } catch (_) { toast('Address lookup isn’t reachable right now.'); }
});

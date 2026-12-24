/* ConceptPath frontend. Data is sample data kept in the browser (localStorage).
   Later, the Fetch API will replace these functions with calls to the Flask backend. */
const SK = 'conceptpath_data';
const ST = { u: ['Understood', 'ok'], p: ['Partially understood', 'warn'], n: ['Needs revision', 'bad'] };
const COL = { u: '#34d399', p: '#fbbf24', n: '#fb7185' };
const seed = {
  subjects: [{ id: 1, name: 'Operating Systems' }, { id: 2, name: 'Database Systems' }],
  concepts: [
    { id: 1, sid: 1, name: 'Processes', st: 'u', pre: [] },
    { id: 2, sid: 1, name: 'Process States', st: 'n', pre: [1] },
    { id: 3, sid: 1, name: 'CPU Scheduling', st: 'p', pre: [2] },
    { id: 4, sid: 1, name: 'Scheduling Algorithms', st: 'n', pre: [3] },
    { id: 5, sid: 1, name: 'Process Management', st: 'u', pre: [2] },
    { id: 6, sid: 2, name: 'Relational Model', st: 'u', pre: [] },
    { id: 7, sid: 2, name: 'SQL Joins', st: 'p', pre: [6] }
  ]
};
let D;
try { D = JSON.parse(localStorage.getItem(SK)); } catch (e) {}
if (!D) D = JSON.parse(JSON.stringify(seed));
const save = () => { try { localStorage.setItem(SK, JSON.stringify(D)); } catch (e) {} };
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const byId = id => D.concepts.find(c => c.id == id);
const nid = a => Math.max(0, ...a.map(x => x.id)) + 1;
const curSub = () => parseInt(new URLSearchParams(location.search).get('s')) || D.subjects[0]?.id;

/* ---------- knowledge-gap engine (rule-based) ---------- */
function dependents(id) {                       // every concept that depends on id, directly or not
  const out = new Set();
  (function walk(x) { D.concepts.forEach(c => { if (c.pre.includes(x) && !out.has(c.id)) { out.add(c.id); walk(c.id); } }); })(id);
  return [...out];
}
const wouldCycle = (concept, pre) => pre == concept || dependents(concept).includes(pre);
function recs(sid) {
  return D.concepts.filter(c => c.sid == sid && c.st != 'u').map(c => {
    const d = dependents(c.id).map(byId), weak = d.filter(x => x.st != 'u').length;
    const score = (c.st == 'n' ? 3 : 2) + d.length * 1.5 + weak;
    const why = d.length
      ? `${c.name} is ${ST[c.st][0].toLowerCase()} and is a prerequisite for ${d.length} concept${d.length > 1 ? 's' : ''} (${d.map(x => x.name).join(', ')}). Revising it first helps those topics too.`
      : `${c.name} is ${ST[c.st][0].toLowerCase()}. It is not a prerequisite for other concepts, so revise it after the foundations.`;
    return { c, score, why, pri: score >= 7 ? ['High', 'bad'] : score >= 4 ? ['Medium', 'warn'] : ['Low', 'ok'] };
  }).sort((a, b) => b.score - a.score);
}
function depth(c, seen = []) {
  const ps = c.pre.map(byId).filter(p => p && !seen.includes(p.id));
  return ps.length ? 1 + Math.max(...ps.map(p => depth(p, [...seen, c.id]))) : 0;
}

/* ---------- layout ---------- */
const NAV = [['dashboard', 'Dashboard', '▦'], ['subjects', 'Subjects', '▤'], ['concepts', 'Concepts', '◈'], ['map', 'Concept Map', '⌘'], ['recommendations', 'Recommendations', '★'], ['history', 'Revision History', '◷'], ['readiness', 'Exam Readiness', '◎'], ['impact', 'Impact Analysis', '⚡'], ['mistakes', 'Mistake Tracker', '✎'], ['planner', 'Study Planner', '☑'], ['quizzes', 'Mini Quizzes', '✦']];
function shell(page, title, sub) {
  $('#app').innerHTML = `<aside class="side"><a class="brand" href="index.html"><span class="mark">◆</span>ConceptPath</a>
  <nav>${NAV.map(n => `<a href="${n[0]}.html" class="${n[0] == page ? 'on' : ''}"><span>${n[2]}</span>${n[1]}</a>`).join('')}</nav>
  
  <a class="out" href="login.html">Log out</a></aside>
  <div class="body"><header class="top"><div><h1>${title}</h1><p>${sub}</p></div><div class="avatar">ST</div></header><main id="main"></main></div>`;
}
const picker = () => `<select aria-label="Subject" onchange="location.search='?s='+this.value">${D.subjects.map(s => `<option value="${s.id}" ${s.id == curSub() ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>`;
const badge = st => `<span class="tag ${ST[st][1]}">${ST[st][0]}</span>`;

/* ---------- pages ---------- */
const P = {};
P.dashboard = () => {
  shell('dashboard', 'Dashboard', 'Your learning progress at a glance');
  const c = D.concepts, u = c.filter(x => x.st == 'u').length, n = c.filter(x => x.st == 'n').length;
  const all = D.subjects.flatMap(s => recs(s.id).map(r => ({ ...r, sub: s.name }))).sort((a, b) => b.score - a.score);
  const stat = (v, l, cls = '') => `<div class="card stat"><b class="${cls}">${v}</b><span>${l}</span></div>`;
  const prog = D.subjects.map(s => {
    const cs = c.filter(x => x.sid == s.id), k = t => cs.filter(x => x.st == t).length, w = t => cs.length ? k(t) / cs.length * 100 : 0;
    return `<div><b>${esc(s.name)}</b> <span class="sub">${cs.length} concepts</span><div class="bar"><i style="width:${w('u')}%;background:var(--ok)"></i><i style="width:${w('p')}%;background:var(--warn)"></i><i style="width:${w('n')}%;background:var(--bad)"></i></div></div>`;
  }).join('');
  const top = all[0];
  $('#main').innerHTML = `<div class="stats">${stat(D.subjects.length, 'Subjects')}${stat(c.length, 'Concepts')}${stat(c.length ? Math.round(u / c.length * 100) + '%' : '0%', 'Understood', 'ok')}${stat(n, 'Need revision', 'bad')}</div>
  <div class="grid2"><section class="card"><h2>Revise this first</h2>
  ${top ? `<div class="hl"><b>${esc(top.c.name)}</b> · <span class="sub">${esc(top.sub)}</span> <span class="tag ${top.pri[1]}">${top.pri[0]} priority</span><p class="sub" style="margin-top:6px">${esc(top.why)}</p></div><p style="margin-top:14px"><a class="btn sm" href="recommendations.html">See all recommendations</a></p>` : '<p class="empty">Nothing to revise. Great work!</p>'}</section>
  <section class="card"><h2>Subject progress</h2><div style="margin-top:10px">${prog || '<p class="empty">No subjects yet.</p>'}</div>
  <div class="legend"><span class="ok">● Understood</span><span class="warn">● Partial</span><span class="bad">● Needs revision</span></div></section></div>`;
};

P.subjects = () => {
  shell('subjects', 'My Subjects', 'Organize your courses');
  $('#main').innerHTML = `<form class="tool" onsubmit="event.preventDefault();addSub()"><input id="sn" required placeholder="New subject name, e.g. Computer Networks" aria-label="Subject name"><button class="btn" type="submit">Add subject</button></form>
  <div class="sgrid">${D.subjects.map(s => { const n = D.concepts.filter(c => c.sid == s.id).length;
    return `<div class="card"><button class="x" style="float:right" title="Delete" onclick="delSub(${s.id})">✕</button><h2>${esc(s.name)}</h2><p class="sub" style="margin:4px 0 14px">${n} concept${n == 1 ? '' : 's'}</p><a class="btn sm" href="concepts.html?s=${s.id}">Open concepts</a></div>`; }).join('')}</div>`;
};
const addSub = () => { D.subjects.push({ id: nid(D.subjects), name: $('#sn').value.trim() }); save(); P.subjects(); };
const delSub = id => { if (!confirm('Delete this subject and its concepts?')) return; D.subjects = D.subjects.filter(s => s.id != id); const gone = D.concepts.filter(c => c.sid == id).map(c => c.id); D.concepts = D.concepts.filter(c => c.sid != id); D.concepts.forEach(c => c.pre = c.pre.filter(p => !gone.includes(p))); save(); P.subjects(); };

P.concepts = () => {
  shell('concepts', 'Concepts', 'Add concepts, set your knowledge status and link prerequisites');
  const sid = curSub(), cs = D.concepts.filter(c => c.sid == sid);
  const rows = cs.map(c => {
    const opts = cs.filter(o => o.id != c.id && !c.pre.includes(o.id) && !wouldCycle(c.id, o.id));
    return `<div class="row"><span class="nm">${esc(c.name)}</span>
    <select aria-label="Status" onchange="setSt(${c.id},this.value)">${Object.keys(ST).map(k => `<option value="${k}" ${c.st == k ? 'selected' : ''}>${ST[k][0]}</option>`).join('')}</select>
    <button class="x" title="Delete" onclick="delC(${c.id})">✕</button>
    <div style="flex-basis:100%;display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="sub">Needs:</span>
    ${c.pre.map(p => `<span class="chip">${esc(byId(p).name)}<button title="Remove" onclick="rmPre(${c.id},${p})">×</button></span>`).join('') || '<span class="sub">no prerequisites</span>'}
    ${opts.length ? `<select aria-label="Add prerequisite" onchange="addPre(${c.id},this.value)"><option value="">+ prerequisite</option>${opts.map(o => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select>` : ''}</div></div>`;
  }).join('');
  $('#main').innerHTML = `<div class="tool">${picker()}</div>
  <form class="tool" onsubmit="event.preventDefault();addC()"><input id="cn" required placeholder="New concept, e.g. Deadlocks" aria-label="Concept name"><select id="cs">${Object.keys(ST).map(k => `<option value="${k}">${ST[k][0]}</option>`).join('')}</select><button class="btn" type="submit">Add concept</button></form>
  <section class="card">${rows || '<p class="empty">No concepts yet. Add your first one above.</p>'}</section>
  <p class="sub" style="margin-top:10px">Circular prerequisites are blocked automatically: a concept can't depend on something that already depends on it.</p>`;
};
const addC = () => { D.concepts.push({ id: nid(D.concepts), sid: curSub(), name: $('#cn').value.trim(), st: $('#cs').value, pre: [] }); save(); P.concepts(); };
const setSt = (id, v) => { const c = byId(id); (D.log = D.log || []).push({ t: Date.now(), name: c.name, from: c.st, to: v }); c.st = v; save(); };
const addPre = (id, p) => { if (p && !wouldCycle(id, +p)) { byId(id).pre.push(+p); save(); P.concepts(); } };
const rmPre = (id, p) => { const c = byId(id); c.pre = c.pre.filter(x => x != p); save(); P.concepts(); };
const delC = id => { D.concepts = D.concepts.filter(c => c.id != id); D.concepts.forEach(c => c.pre = c.pre.filter(p => p != id)); save(); P.concepts(); };

P.map = () => {
  shell('map', 'Concept Map', 'How your concepts connect to their prerequisites');
  const cs = D.concepts.filter(c => c.sid == curSub()), W = 170, H = 46, GX = 70, GY = 22, pos = {}, cols = {};
  cs.forEach(c => { const d = depth(c); (cols[d] = cols[d] || []).push(c); });
  Object.keys(cols).forEach(d => cols[d].forEach((c, i) => pos[c.id] = { x: 16 + d * (W + GX), y: 16 + i * (H + GY) }));
  const nc = Object.keys(cols).length, mr = Math.max(1, ...Object.values(cols).map(a => a.length));
  const w = 32 + nc * W + (nc - 1) * GX, h = 32 + mr * H + (mr - 1) * GY;
  const edges = cs.flatMap(c => c.pre.filter(p => pos[p]).map(p => { const a = pos[p], b = pos[c.id], x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2;
    return `<path d="M${x1} ${y1}C${x1 + 40} ${y1} ${x2 - 40} ${y2} ${x2} ${y2}" fill="none" stroke="#7c5cc4" stroke-width="2" marker-end="url(#ar)"/>`; })).join('');
  const nodes = cs.map(c => { const p = pos[c.id]; return `<g><rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="12" fill="#221538" stroke="${COL[c.st]}" stroke-width="2"/><text x="${p.x + W / 2}" y="${p.y + H / 2 + 5}" text-anchor="middle" fill="#faf6ff" font-size="14" font-family="Calibri,Segoe UI,sans-serif">${esc(c.name.length > 22 ? c.name.slice(0, 21) + '…' : c.name)}</text></g>`; }).join('');
  $('#main').innerHTML = `<div class="tool">${picker()}</div><section class="card"><div class="scroll">${cs.length ? `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Prerequisite map"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7c5cc4"/></marker></defs>${edges}${nodes}</svg>` : '<p class="empty">Add concepts to see the map.</p>'}</div>
  <div class="legend"><span class="ok">● Understood</span><span class="warn">● Partial</span><span class="bad">● Needs revision</span><span>Arrows point from a prerequisite to the concept that needs it</span></div></section>`;
};

P.recommendations = () => {
  shell('recommendations', 'Recommendations', 'What to revise first, based on weak prerequisites');
  const r = recs(curSub());
  $('#main').innerHTML = `<div class="tool">${picker()}</div>` + (r.length ? r.map((x, i) => `<section class="card rec"><span class="num">${i + 1}</span><div><b style="font-size:1.1rem">${esc(x.c.name)}</b> ${badge(x.c.st)} <span class="tag ${x.pri[1]}">${x.pri[0]} priority</span><p class="sub" style="margin-top:6px">${esc(x.why)}</p></div></section>`).join('') : '<section class="card"><p class="empty">Every concept in this subject is understood. Nothing to revise.</p></section>');
};

const pg = document.body.dataset.page;
if (P[pg]) P[pg]();

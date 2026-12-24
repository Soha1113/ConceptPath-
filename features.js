/* ConceptPath additional features: Revision History and Exam Readiness.
   Loaded after app.js, so it can reuse D, P, shell, badge, recs, dependents, etc. */
const rank = { n: 0, p: 1, u: 2 };

/* ---------- Revision History ---------- */
P.history = () => {
  shell('history', 'Revision History', 'How your knowledge statuses change over time');
  const log = (D.log || []).slice().reverse();
  const up = log.filter(l => rank[l.to] > rank[l.from]).length;
  const down = log.filter(l => rank[l.to] < rank[l.from]).length;
  const fmt = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const stat = (v, l, cls = '') => `<div class="card stat"><b class="${cls}">${v}</b><span>${l}</span></div>`;
  $('#main').innerHTML = `<div class="stats">${stat(log.length, 'Status changes')}${stat(up, 'Improved', 'ok')}${stat(down, 'Slipped back', 'bad')}</div>
  <section class="card"><h2>Timeline</h2>${log.length ? log.map(l => {
    const better = rank[l.to] > rank[l.from];
    return `<div class="row"><span class="nm">${esc(l.name)}</span>${badge(l.from)} → ${badge(l.to)}<span class="tag ${better ? 'ok' : 'warn'}">${better ? '▲ Improved' : '▼ Slipped'}</span><span class="sub">${fmt(l.t)}</span></div>`;
  }).join('') : '<p class="empty">No changes yet. Change a concept\'s status on the Concepts page and it will appear here.</p>'}</section>`;
};

/* ---------- Exam Readiness ---------- */
const setExam = v => { D.exam = D.exam || {}; D.exam[curSub()] = v; save(); P.readiness(); };
P.readiness = () => {
  shell('readiness', 'Exam Readiness', 'An estimate based on your concept statuses');
  const sid = curSub(), cs = D.concepts.filter(c => c.sid == sid), val = { u: 1, p: 0.5, n: 0 };
  let tw = 0, ts = 0;
  cs.forEach(c => { const w = 1 + dependents(c.id).length * 0.5; tw += w; ts += w * val[c.st]; }); // foundations count more
  const pct = tw ? Math.round(ts / tw * 100) : 0;
  const lvl = pct >= 75 ? ['Ready', 'ok', '#34d399'] : pct >= 50 ? ['Almost there', 'warn', '#fbbf24'] : ['Needs work', 'bad', '#fb7185'];
  const ex = (D.exam || {})[sid], days = ex ? Math.ceil((new Date(ex) - new Date()) / 864e5) : null;
  const k = t => cs.filter(c => c.st == t).length, r = recs(sid).slice(0, 3), C = 2 * Math.PI * 54;
  const left = days === null ? '' : days > 0 ? `${days} day${days > 1 ? 's' : ''} left` : days === 0 ? 'Exam is today' : 'Exam date has passed';
  $('#main').innerHTML = `<div class="tool">${picker()}</div>
  <div class="grid2"><section class="card" style="text-align:center">
    <svg viewBox="0 0 140 140" width="170" height="170" role="img" aria-label="Readiness ${pct} percent"><circle cx="70" cy="70" r="54" fill="none" stroke="#3e2c63" stroke-width="12"/><circle cx="70" cy="70" r="54" fill="none" stroke="${lvl[2]}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * pct / 100} ${C}" transform="rotate(-90 70 70)"/><text x="70" y="79" text-anchor="middle" font-size="30" fill="#faf6ff" font-family="Cambria,Georgia,serif">${pct}%</text></svg>
    <p><span class="tag ${lvl[1]}">${lvl[0]}</span></p>
    <p class="sub" style="margin:14px 0 6px">Exam date (optional)</p>
    <input type="date" value="${ex || ''}" onchange="setExam(this.value)" style="max-width:220px">
    <p class="${days !== null && days <= 7 ? 'warn' : 'sub'}" style="margin-top:8px">${left}</p>
  </section>
  <section class="card"><h2>Breakdown</h2>
    <div class="row"><span class="nm ok">Understood</span><b>${k('u')}</b></div>
    <div class="row"><span class="nm warn">Partially understood</span><b>${k('p')}</b></div>
    <div class="row"><span class="nm bad">Needs revision</span><b>${k('n')}</b></div>
    <h2 style="margin-top:16px">Focus on these first</h2>
    ${r.length ? r.map(x => `<div class="row"><span class="nm">${esc(x.c.name)}</span><span class="tag ${x.pri[1]}">${x.pri[0]}</span></div>`).join('') : '<p class="empty">Nothing urgent. Keep revising!</p>'}
  </section></div>
  <p class="sub" style="margin-top:14px">This is an estimate, not a guarantee of exam results. Foundational concepts that other topics depend on count slightly more.</p>`;
};

const pg2 = document.body.dataset.page;
if (pg2 === 'history' || pg2 === 'readiness') P[pg2]();

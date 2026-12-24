/* Foundational Knowledge Impact Analysis (rule-based, no AI).
   Finds weak concepts that sit underneath many other topics. Loaded after app.js. */
const readinessOf = (sid, fake = {}) => {            // same weighting as Exam Readiness, with optional "what if" statuses
  const val = { u: 1, p: 0.5, n: 0 };
  let tw = 0, ts = 0;
  D.concepts.filter(c => c.sid == sid).forEach(c => { const w = 1 + dependents(c.id).length * 0.5; tw += w; ts += w * val[fake[c.id] || c.st]; });
  return tw ? Math.round(ts / tw * 100) : 0;
};
const toggleExam = id => { const c = byId(id); c.exam = !c.exam; save(); P.impact(); };

function impactList(sid) {
  const base = readinessOf(sid);
  return D.concepts.filter(c => c.sid == sid && c.st != 'u').map(c => {
    const deps = dependents(c.id).map(byId), weak = deps.filter(x => x.st != 'u').length;
    const parts = [
      ['Status', c.st == 'n' ? 3 : 2],
      ['Affects ' + deps.length, deps.length * 1.5],
      ['Weak dependents ' + weak, weak],
      ['Foundation', Math.max(0, 2 - depth(c))],
      ['Exam topic', c.exam || deps.some(x => x.exam) ? 2 : 0]
    ].filter(p => p[1] > 0);
    return { c, deps, parts, score: parts.reduce((s, p) => s + p[1], 0), gain: readinessOf(sid, { [c.id]: 'u' }) - base };
  }).sort((a, b) => b.score - a.score);
}

P.impact = () => {
  shell('impact', 'Impact Analysis', 'Which weak foundations are holding back the most topics');
  const sid = curSub(), list = impactList(sid), max = Math.max(1, ...list.map(x => x.score));
  $('#main').innerHTML = `<div class="tool">${picker()}</div>
  <section class="card" style="margin-bottom:16px"><h2>How the impact score works</h2>
  <p class="sub" style="margin-top:6px">Each weak concept earns points for its current status, the number of concepts that depend on it, how many of those are also weak, how foundational it is, and whether it (or something built on it) is an exam topic. The highest score is the best place to start.</p></section>` +
  (list.length ? list.map((x, i) => `<section class="card rec" style="flex-wrap:wrap"><span class="num">${i + 1}</span>
    <div style="flex:1;min-width:200px"><b style="font-size:1.1rem">${esc(x.c.name)}</b> ${badge(x.c.st)}
    <div class="bar" style="margin:8px 0"><i style="width:${x.score / max * 100}%;background:linear-gradient(90deg,var(--p),var(--pk))"></i></div>
    <p class="sub">Impact score <b style="color:var(--text)">${x.score}</b>${x.gain > 0 ? ` · Revising it could raise your readiness by about <b class="ok">+${x.gain}%</b>` : ''}</p>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${x.parts.map(p => `<span class="chip">${p[0]} +${p[1]}</span>`).join('')}</div>
    <p class="sub" style="margin-top:10px">${x.deps.length ? 'Revising this helps:' : 'No other concept depends on this one.'}</p>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${x.deps.map(d => `<span class="tag ${ST[d.st][1]}">${esc(d.name)}</span>`).join('')}</div>
    <p style="margin-top:12px"><button class="btn ghost sm" onclick="toggleExam(${x.c.id})">${x.c.exam ? '★ Exam topic (tap to undo)' : '☆ Mark as exam topic'}</button></p></div></section>`).join('')
  : '<section class="card"><p class="empty">Every concept here is understood, so there is nothing to analyse.</p></section>');
};

const pg3 = document.body.dataset.page;
if (pg3 === 'impact') P.impact();

/* Common Mistake Tracker and Study Planner. Loaded after app.js. */

/* ---------- Common Mistake Tracker ---------- */
const addMistake = () => {
  const t = $('#mt').value.trim(); if (!t) return;
  D.mistakes = D.mistakes || [];
  D.mistakes.push({ id: nid(D.mistakes), sid: curSub(), cid: +$('#mc').value, text: t, fixed: false, t: Date.now() });
  save(); P.mistakes();
};
const fixMistake = id => { const m = D.mistakes.find(x => x.id == id); m.fixed = !m.fixed; save(); P.mistakes(); };
const delMistake = id => { D.mistakes = D.mistakes.filter(x => x.id != id); save(); P.mistakes(); };

P.mistakes = () => {
  shell('mistakes', 'Common Mistake Tracker', 'Record misunderstandings and spot the ones that keep coming back');
  const sid = curSub(), cs = D.concepts.filter(c => c.sid == sid);
  const ms = (D.mistakes || []).filter(m => m.sid == sid && byId(m.cid));
  const groups = cs.map(c => ({ c, list: ms.filter(m => m.cid == c.id) })).filter(g => g.list.length)
    .map(g => ({ ...g, open: g.list.filter(m => !m.fixed).length })).sort((a, b) => b.open - a.open);
  const stat = (v, l, cls = '') => `<div class="card stat"><b class="${cls}">${v}</b><span>${l}</span></div>`;
  const fmt = t => new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' });
  $('#main').innerHTML = `<div class="tool">${picker()}</div>
  <div class="stats">${stat(ms.length, 'Recorded')}${stat(ms.filter(m => !m.fixed).length, 'Still open', 'warn')}${stat(ms.filter(m => m.fixed).length, 'Fixed', 'ok')}${stat(groups.filter(g => g.open >= 2).length, 'Recurring areas', 'bad')}</div>
  ${cs.length ? `<form class="tool" onsubmit="event.preventDefault();addMistake()"><select id="mc" aria-label="Concept">${cs.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
  <input id="mt" required placeholder="What went wrong? e.g. mixed up waiting and blocked" aria-label="Mistake"><button class="btn" type="submit">Add mistake</button></form>`
  : '<p class="empty">Add concepts to this subject first, then record mistakes against them.</p>'}
  ${groups.map(g => `<section class="card" style="margin-bottom:14px"><h2>${esc(g.c.name)} ${badge(g.c.st)} ${g.open >= 2 ? '<span class="tag bad">Recurring</span>' : ''}</h2>
  ${g.list.map(m => `<div class="row"><span class="nm" style="font-weight:400;${m.fixed ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(m.text)}</span><span class="sub">${fmt(m.t)}</span>
  <button class="btn ghost sm" onclick="fixMistake(${m.id})">${m.fixed ? '↺ Reopen' : '✓ Mark fixed'}</button><button class="x" title="Delete" onclick="delMistake(${m.id})">✕</button></div>`).join('')}</section>`).join('')}
  ${cs.length && !groups.length ? '<p class="empty">No mistakes recorded yet. A concept with two or more open mistakes is flagged as recurring.</p>' : ''}`;
};

/* ---------- Study Planner ---------- */
const PRI = { h: ['High', 'bad'], m: ['Medium', 'warn'], l: ['Low', 'ok'] };
const pushTask = (title, pri, due, cid) => { D.tasks = D.tasks || []; D.tasks.push({ id: nid(D.tasks), sid: curSub(), cid, title, pri, due, done: false }); save(); };
const addTaskForm = () => { const t = $('#tt').value.trim(); if (!t) return; pushTask(t, $('#tp').value, $('#td').value, null); P.planner(); };
const genTasks = () => {
  const sid = curSub(), have = (D.tasks || []).filter(t => t.sid == sid && !t.done).map(t => t.cid), map = { High: 'h', Medium: 'm', Low: 'l' };
  recs(sid).forEach(r => { if (!have.includes(r.c.id)) pushTask('Revise ' + r.c.name, map[r.pri[0]], '', r.c.id); });
  P.planner();
};
const doneTask = id => { const t = D.tasks.find(x => x.id == id); t.done = !t.done; save(); P.planner(); };
const delTask = id => { D.tasks = D.tasks.filter(x => x.id != id); save(); P.planner(); };

P.planner = () => {
  shell('planner', 'Study Planner', 'Turn your knowledge gaps into revision tasks');
  const sid = curSub(), today = new Date().toLocaleDateString('en-CA'), order = { h: 0, m: 1, l: 2 };
  const ts = (D.tasks || []).filter(t => t.sid == sid).sort((a, b) => a.done - b.done || order[a.pri] - order[b.pri] || (a.due || '9999').localeCompare(b.due || '9999'));
  const done = ts.filter(t => t.done).length, over = ts.filter(t => !t.done && t.due && t.due < today).length, pct = ts.length ? Math.round(done / ts.length * 100) : 0;
  const stat = (v, l, cls = '') => `<div class="card stat"><b class="${cls}">${v}</b><span>${l}</span></div>`;
  $('#main').innerHTML = `<div class="tool">${picker()}<button class="btn" onclick="genTasks()">✨ Generate from my knowledge gaps</button></div>
  <div class="stats">${stat(ts.length, 'Tasks')}${stat(done, 'Completed', 'ok')}${stat(over, 'Overdue', 'bad')}${stat(pct + '%', 'Progress')}</div>
  <form class="tool" onsubmit="event.preventDefault();addTaskForm()"><input id="tt" required placeholder="New task, e.g. Re-read the process state diagram" aria-label="Task">
  <select id="tp" aria-label="Priority"><option value="h">High</option><option value="m" selected>Medium</option><option value="l">Low</option></select>
  <input id="td" type="date" aria-label="Due date" style="width:auto"><button class="btn" type="submit">Add task</button></form>
  <section class="card">${ts.length ? ts.map(t => { const o = !t.done && t.due && t.due < today;
    return `<div class="row"><button class="btn ghost sm" onclick="doneTask(${t.id})">${t.done ? '↺ Undo' : '✓ Done'}</button>
    <span class="nm" style="${t.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(t.title)}</span><span class="tag ${PRI[t.pri][1]}">${PRI[t.pri][0]}</span>
    ${t.due ? `<span class="tag ${o ? 'bad' : ''}">${o ? 'Overdue · ' : ''}${t.due}</span>` : ''}<button class="x" title="Delete" onclick="delTask(${t.id})">✕</button></div>`; }).join('')
  : '<p class="empty">No tasks yet. Tap "Generate from my knowledge gaps" or add your own.</p>'}</section>`;
};

const pg4 = document.body.dataset.page;
if (pg4 === 'mistakes' || pg4 === 'planner') P[pg4]();

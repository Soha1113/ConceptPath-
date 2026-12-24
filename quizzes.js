/* Mini Quizzes and Concept Checks. Loaded after app.js.
   Scores are used as evidence: after a quiz you can update the concept's knowledge status. */
const qd = () => (D.quiz = D.quiz || { questions: [], results: [] });
if (!D.quiz && byId(2) && byId(2).name === 'Process States') {            // a few sample questions so the feature can be tried straight away
  D.quiz = { results: [], questions: [
    { id: 1, sid: 1, cid: 2, q: 'Which state is a process in while it waits for I/O to finish?', opts: ['Running', 'Ready', 'Blocked', 'Terminated'], ans: 2 },
    { id: 2, sid: 1, cid: 2, q: 'Which state means a process is waiting for CPU time?', opts: ['Ready', 'Blocked', 'New', 'Running'], ans: 0 },
    { id: 3, sid: 1, cid: 3, q: 'What does CPU scheduling decide?', opts: ['Which process runs next', 'How much RAM a process gets', 'Which file is opened', 'Which user logs in'], ans: 0 },
    { id: 4, sid: 1, cid: 3, q: 'Which algorithm gives each process a fixed time slice?', opts: ['Round Robin', 'FCFS', 'Shortest Job First', 'Priority'], ans: 0 }] };
  save();
}
let QV = { mode: 'home', cid: null }, QS = null;
const L = 'ABCD';
const qgo = (mode, cid) => { QV = { mode, cid }; P.quizzes(); };

/* ----- add / delete questions ----- */
const addQ = () => {
  const q = $('#qq').value.trim(), o = [1, 2, 3, 4].map(i => $('#o' + i).value.trim());
  if (!q || o.some(x => !x)) { alert('Please fill in the question and all four options.'); return; }
  const Q = qd(); Q.questions.push({ id: nid(Q.questions), sid: byId(QV.cid).sid, cid: QV.cid, q, opts: o, ans: +$('#qa').value });
  save(); P.quizzes();
};
const delQ = id => { const Q = qd(); Q.questions = Q.questions.filter(x => x.id != id); save(); P.quizzes(); };

/* ----- taking a quiz ----- */
const startQuiz = cid => { QS = { cid, qs: qd().questions.filter(x => x.cid == cid), i: 0, score: 0, pick: null, wrong: [] }; qgo('take', cid); };
const pickAns = k => { if (QS.pick !== null) return; const q = QS.qs[QS.i]; QS.pick = k; if (k == q.ans) QS.score++; else QS.wrong.push(q); P.quizzes(); };
const nextQ = () => {
  QS.i++; QS.pick = null;
  if (QS.i >= QS.qs.length) { qd().results.push({ cid: QS.cid, score: QS.score, total: QS.qs.length, t: Date.now() }); save(); QV.mode = 'result'; }
  P.quizzes();
};
const applyQ = st => { setSt(QS.cid, st); qgo('home'); };                  // setSt also records the change in Revision History
const logWrong = () => {
  D.mistakes = D.mistakes || [];
  QS.wrong.forEach(q => D.mistakes.push({ id: nid(D.mistakes), sid: byId(QS.cid).sid, cid: QS.cid, text: 'Quiz: ' + q.q, fixed: false, t: Date.now() }));
  QS.wrong = []; save(); P.quizzes();
};

/* ----- views ----- */
const qHome = () => {
  const cs = D.concepts.filter(c => c.sid == curSub()), Q = qd();
  return `<div class="tool">${picker()}</div><section class="card">${cs.map(c => {
    const n = Q.questions.filter(x => x.cid == c.id).length, r = Q.results.filter(x => x.cid == c.id).slice(-1)[0], pc = r ? Math.round(r.score / r.total * 100) : 0;
    return `<div class="row"><span class="nm">${esc(c.name)}</span>${badge(c.st)}<span class="sub">${n} question${n == 1 ? '' : 's'}</span>
    ${r ? `<span class="tag ${pc >= 80 ? 'ok' : pc >= 50 ? 'warn' : 'bad'}">Last: ${r.score}/${r.total}</span>` : ''}
    ${n ? `<button class="btn sm" onclick="startQuiz(${c.id})">Take quiz</button>` : ''}<button class="btn ghost sm" onclick="qgo('add',${c.id})">+ Questions</button></div>`;
  }).join('') || '<p class="empty">Add concepts to this subject first.</p>'}</section>`;
};
const qAdd = () => {
  const c = byId(QV.cid), qs = qd().questions.filter(x => x.cid == c.id);
  return `<p><button class="btn ghost sm" onclick="qgo('home')">← Back</button></p>
  <section class="card" style="margin-top:12px"><h2>Questions for ${esc(c.name)}</h2>
  <form onsubmit="event.preventDefault();addQ()" style="display:grid;gap:10px;margin-top:12px"><input id="qq" placeholder="Question" aria-label="Question">
  ${[1, 2, 3, 4].map(i => `<input id="o${i}" placeholder="Option ${L[i - 1]}" aria-label="Option ${L[i - 1]}">`).join('')}
  <div class="tool" style="margin:0"><select id="qa" aria-label="Correct answer">${[0, 1, 2, 3].map(i => `<option value="${i}">Correct answer: ${L[i]}</option>`).join('')}</select><button class="btn" type="submit">Add question</button></div></form></section>
  ${qs.length ? `<section class="card" style="margin-top:14px"><h2>Existing questions</h2>${qs.map(x => `<div class="row"><span class="nm" style="font-weight:400">${esc(x.q)} <span class="sub">(answer: ${L[x.ans]})</span></span><button class="x" title="Delete" onclick="delQ(${x.id})">✕</button></div>`).join('')}</section>` : ''}`;
};
const qTake = () => {
  const q = QS.qs[QS.i], done = QS.pick !== null, right = QS.pick == q.ans;
  return `<p class="sub">Question ${QS.i + 1} of ${QS.qs.length} · ${esc(byId(QS.cid).name)}</p>
  <section class="card" style="margin-top:8px"><h2>${esc(q.q)}</h2>${q.opts.map((o, k) => {
    const col = !done ? '' : k == q.ans ? 'var(--ok)' : k == QS.pick ? 'var(--bad)' : '';
    return `<button class="btn ghost" style="width:100%;text-align:left;margin-top:10px;${col ? `color:${col};border-color:${col}` : ''}" onclick="pickAns(${k})">${L[k]}. ${esc(o)}</button>`;
  }).join('')}
  ${done ? `<p style="margin-top:14px" class="${right ? 'ok' : 'bad'}"><b>${right ? 'Correct!' : 'Not quite. The right answer is highlighted.'}</b></p><p style="margin-top:10px"><button class="btn" onclick="nextQ()">${QS.i + 1 >= QS.qs.length ? 'Finish' : 'Next'}</button></p>` : ''}</section>`;
};
const qResult = () => {
  const pc = Math.round(QS.score / QS.qs.length * 100), sug = pc >= 80 ? 'u' : pc >= 50 ? 'p' : 'n', cur = byId(QS.cid).st;
  return `<section class="card" style="text-align:center"><h2>Quiz complete</h2>
  <b class="${ST[sug][1]}" style="font-family:var(--serif);font-size:3rem;display:block;margin:10px 0">${QS.score}/${QS.qs.length}</b>
  <p class="sub">${pc}% correct. Suggested status: ${badge(sug)}</p><p class="sub" style="margin-top:6px">Current status: ${badge(cur)}</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:16px">
  ${sug != cur ? `<button class="btn" onclick="applyQ('${sug}')">Update status to ${ST[sug][0]}</button>` : ''}
  ${QS.wrong.length ? `<button class="btn ghost" onclick="logWrong()">Log ${QS.wrong.length} wrong answer${QS.wrong.length > 1 ? 's' : ''} as mistakes</button>` : ''}
  <button class="btn ghost" onclick="qgo('home')">Back to quizzes</button></div></section>`;
};

P.quizzes = () => {
  shell('quizzes', 'Mini Quizzes', 'Test your understanding of each concept');
  if ((QV.mode == 'take' || QV.mode == 'result') && !QS) QV.mode = 'home';
  $('#main').innerHTML = { home: qHome, add: qAdd, take: qTake, result: qResult }[QV.mode]();
};

if (document.body.dataset.page === 'quizzes') P.quizzes();

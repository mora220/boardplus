"""A page refresh no longer ends the classic quiz: the run (which questions, which one is on screen, what was done or
skipped, pause state) is kept on this device, and after the reload the teacher is back on the same question with the
same timer, answers and points. Only when nothing was saved for this class (or it's another quiz) is the old
«interrupted quiz» clean-up used."""

JS = r"""
/* ---------- keep the quiz across a refresh ---------- */
function qzSave() {
  try {
    const r = QZ.run; if (!r || !T.code) return;
    const d = { code: T.code, at: Date.now(), i: r.i, qids: r.qids, st: r.st, title: r.title || '', qid: r.qid, phase: r.phase, kind: r.kind, pre: r.pre || {}, paused: r.paused || null, pausedLeft: r.pausedLeft, pausedOff: r.pausedOff };
    if (r.list.every(q => q.id)) d.ids = r.list.map(q => q.id); else d.list = r.list;
    const js = JSON.stringify(d); if (js.length < 2e6) ls.set('bp_qzrun', js);
  } catch (e) {}
}
function qzSaved(q) { try { const d = JSON.parse(ls.get('bp_qzrun') || 'null'); return d && d.code === T.code && q && d.qid === q.qid && Date.now() - d.at < 6 * 3600e3 ? d : null } catch (e) { return null } }
function qzRestore(q, d, tries = 0) {
  if (QZ.run || !T.quiz || T.quiz.qid !== d.qid) return;
  const list = d.list || (d.ids || []).map(id => (QZ.bank || []).find(b => b.id === id));
  if (!list.length || list.some(x => !x)) { if (tries < 20) { if (!tries && d.ids) DB.get(BANK() + '/qbank').then(v => { if (v && !(QZ.bank || []).length) QZ.bank = Object.entries(v).map(([id, q]) => ({ id, ...q })) }).catch(() => {}); return setTimeout(() => qzRestore(T.quiz, d, tries + 1), 500) } DB.remove(`sessions/${T.code}/quiz`); return ls.set('bp_qzrun', '') }
  QZ.run = { list: list.map(x => ({ ...x })), i: d.i, qids: d.qids || [d.qid], st: d.st || {}, title: d.title, qid: d.qid, phase: q.st === 'r' ? 'r' : (d.phase || 'q'), kind: d.kind || 'mc', pre: d.pre || {}, lt: null, paused: d.paused || null, pausedLeft: d.pausedLeft, pausedOff: d.pausedOff };
  const r = QZ.run, qid = r.qid, cur = r.list[r.i] || {}; QZ.answers = {}; QZ.peek = false;
  try { QZ.ink.clear(); QZ.board.clearHist(); setInk(false); QZ.board.set('bg', { type: 'plain', img: null }) } catch (e) {}
  loadImg(cur.img).then(img => { if (QZ.run && QZ.run.qid === qid) QZ.board.set('bg', { type: 'plain', img }) });
  QZ.unsubInk = syncMap(`sessions/${T.code}/qink/${qid}`, QZ.ink, () => QZ.board.mark('m'));
  QZ.unsubAns = DB.onValue(`sessions/${T.code}/qa/${qid}`, v => {
    if (!QZ.run || QZ.run.qid !== qid) return; QZ.answers = v || {}; renderRun();
    const N = [...T.st.values()].filter(x => x && x.info && x.info.name).length; if (r.phase === 'q' && !r.paused && N && Object.keys(QZ.answers).length >= N) setTimeout(() => QZ.run && QZ.run.qid === qid && reveal(), 700);
  });
  if (q.st === 'p') { r.paused = r.paused || { st: 'q' }; $('#qzRun').hidden = true; $('#qzResume').hidden = false; $('#qzResume').lastElementChild.textContent = `متابعة الكويز (سؤال ${r.i + 1} من ${r.list.length})` }
  else $('#qzRun').hidden = false;
  renderRun(); toast('✓ رجعنا للكويز من نفس السؤال');
}
"""


def apply(s, rep):
    s = rep(s, "/* ---- images ---- */\nfunction fileToJpeg(", JS + "\n/* ---- images ---- */\nfunction fileToJpeg(")
    s = rep(s, "    if (q && ['q', 'r', 'p', 'k'].includes(q.st) && !QZ.run && !T.watch) DB.remove(b + '/quiz');",
            "    if (q && ['q', 'r', 'p', 'k'].includes(q.st) && !QZ.run && !T.watch) { const d = q.st !== 'k' && qzSaved(q); if (d) { if (!QZ.restoring) { QZ.restoring = 1; setTimeout(() => { QZ.restoring = 0; qzRestore(T.quiz, d) }, 300) } } else DB.remove(b + '/quiz') }")
    s = rep(s, "function renderRun() {", "function renderRun() {\n  qzSave();")
    s = rep(s, "  QZ.run = null; $('#qzRun').hidden = true; $('#qzResume').hidden = true;", "  QZ.run = null; ls.set('bp_qzrun', ''); $('#qzRun').hidden = true; $('#qzResume').hidden = true;")
    return s

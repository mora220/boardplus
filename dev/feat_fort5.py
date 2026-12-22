# Island challenge, the teacher's ask of Dec 22 2026: no colouring per answer.
# Every 5 answers of each team (right or wrong, in time order) are compared: the team with the better average
# colours one rival fully (1 point); a tie (with right answers) goes first to the faster team, then alternates.
# The painter is chosen like every other game (scorerPick: in turn, no repeats, most right answers so far,
# then the fastest; never a student with no right answer).

N = 5

FTPTS = r'''function ftPts(sq, a) {   // every 5 answers of each team are compared; the better average colours one rival fully = 1 point
  const team = sq.team || {}, out = { r: 0, b: 0, n: { r: 0, b: 0 }, m: { r: 0, b: 0 }, ev: {}, per: {}, col: {}, log: [] }, L = { r: [], b: [] }, N = 5;
  for (const [sid, m] of Object.entries(a || {})) { const t = team[sid]; if (t !== 'r' && t !== 'b') continue; out.per[sid] = 0; out.col[sid] = 0;
    for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { L[t].push({ sid, t, k: sid + ':' + j, at: +v.at || 0, ok: !!v.ok, dt: +v.dt || 0 }); if (v.ok) { out.per[sid]++; out.n[t]++ } } }
  for (const t of ['r', 'b']) L[t].sort((x, y) => x.at - y.at || (x.k < y.k ? -1 : 1));
  const mem = t => Object.keys(team).filter(x => team[x] === t), cnt = {}, end = sq.st === 'end';
  let nb = 0, lt = '', run = { t: null, n: 0 }, i = 0;
  for (;; nb++) {
    const A = L.r.slice(nb * N, nb * N + N), B = L.b.slice(nb * N, nb * N + N);
    if (!(A.length === N && B.length === N) && !(end && A.length && B.length && (A.length < N || B.length < N))) break;
    const okA = A.filter(x => x.ok).length / A.length, okB = B.filter(x => x.ok).length / B.length;
    let w = '';
    if (Math.abs(okA - okB) > 1e-9) w = okA > okB ? 'r' : 'b';
    else if (okA > 0) { w = lt ? (lt === 'r' ? 'b' : 'r') : A[A.length - 1].at <= B[B.length - 1].at ? 'r' : 'b'; lt = w }
    const last = A[A.length - 1].at >= B[B.length - 1].at ? A[A.length - 1] : B[B.length - 1];   // the answer that closed this round
    if (w) {
      const upto = last.at, stat = {}; for (const x of L[w]) { if (x.at > upto || !x.ok) continue; const g = stat[x.sid] || (stat[x.sid] = { ok: 0, dt: 0 }); g.ok++; g.dt += x.dt }
      const by = scorerPick(mem(w), stat, cnt); out[w]++; if (by) out.col[by] = (out.col[by] || 0) + 1; out.log.push(w);
      run = run.t === w ? { t: w, n: run.n + 1 } : { t: w, n: 1 };
      out.ev[last.k] = { i: i++, t: w, by, done: true, step: 3, streak: run.n, rr: Math.round(okA * N), rb: Math.round(okB * N), tie: Math.abs(okA - okB) <= 1e-9 };
    } else out.ev[last.k] = { i: i++, t: '', by: '', done: false, step: 0, rr: 0, rb: 0 };
    if (A.length < N || B.length < N) { nb++; break }
  }
  out.m.r = Math.max(0, Math.min(N, L.r.length - nb * N)); out.m.b = Math.max(0, Math.min(N, L.b.length - nb * N)); return out;
}
'''


def apply(s, r1):
    i = s.index("function ftPts(sq, a) {"); j = s.index("\n}\n", i) + 3
    s = s[:i] + FTPTS + s[j:]
    # progress dots: 5 answers a round
    s = r1(s, "const ftDots = m => '<i class=\"ftm\">' + [0, 1, 2].map(", "const ftDots = m => '<i class=\"ftm\">' + [0, 1, 2, 3, 4].map(")
    # teacher screen: one event per round, painted by the chosen student
    s = r1(s, """  fresh.sort((x, y) => x.e.i - y.e.i).forEach(({ sid, e }) => { const t = team[sid], nm = names(sid);
    ftFeed(t, e.done ? `🎨 ${nm} كمّل التلوين` : `🎯 ${nm} (${e.step}/3)`); FT.g && FT.g.event(t, { step: e.step, done: e.done, name: nm, streak: e.streak });
    const c = $('#ftCom'); if (c) c.textContent = e.done ? `🎨 ${nm} كمّل تلوين لاعب من ${TEAMS[t === 'r' ? 'b' : 'r'].n}!${e.streak > 1 ? ` 🔥 سلسلة ×${e.streak}` : ''}` : `🎯 ${nm} أصاب! خزان ${TEAMS[t].n} ${e.step}/3` });""",
           """  fresh.sort((x, y) => x.e.i - y.e.i).forEach(({ e }) => { const c = $('#ftCom');
    if (!e.done) { if (c) c.textContent = `⚖️ جولة متعادلة بدون إجابات صحيحة — مفيش تلوين`; return }
    const t = e.t, nm = e.by ? names(e.by) : TEAMS[t].n, sc = `${TEAMS.r.e} ${e.rr}/5 - ${e.rb}/5 ${TEAMS.b.e}`;
    ftFeed(t, `🎨 ${nm} (${sc})`); FT.g && FT.g.event(t, { step: 3, done: true, name: e.by ? nm : '', streak: e.streak });
    if (c) c.textContent = `${e.tie ? '⚖️ تعادل في الجولة، والدور لـ' + TEAMS[t].n + ' — ' : '📊 ' + TEAMS[t].n + ' أحسن في آخر ٥ إجابات — '}🎨 ${nm} لوّن لاعب من ${TEAMS[t === 'r' ? 'b' : 'r'].n}!${e.streak > 1 ? ` 🔥 سلسلة ×${e.streak}` : ''}` });""")
    # student screen
    s = r1(s, "fresh.sort((x, y) => x.e.i - y.e.i).forEach(({ sid, e }) => FT.s.event(team[sid], { step: e.step, done: e.done, streak: e.streak, name: sid === S.sid ? (S.name || 'أنت') : '' }));",
           "fresh.sort((x, y) => x.e.i - y.e.i).forEach(({ e }) => { if (e.done) FT.s.event(e.t, { step: 3, done: true, streak: e.streak, name: e.by === S.sid ? (S.name || 'أنت') : '' }) });")
    a = s.index("function ftOkTxt() {"); b = s.index("\n}\n", a) + 3
    s = s[:a] + """function ftOkTxt() {
  const sq = RACE.sq, tm = sq && (sq.team || {})[S.sid], g = sq ? ftPts(sq, RACE.a) : null;
  if (!g || !tm) return '✅ صح! إجابتك اتحسبت لفريقك';
  return `✅ صح! فريقك جاوب ${g.m[tm]} من ٥ في الجولة دي — الفريق الأحسن في كل ٥ إجابات يلوّن لاعب 🎨`;
}
""" + s[b:]
    s = r1(s, "🏝️ التحدي بدأ! كل إجابة صحيحة = طلقة ألوان، وكل ٣ إجابات صحيحة = لاعب من الفريق التاني يتلوّن بالكامل 🎨",
           "🏝️ التحدي بدأ! كل ٥ إجابات من كل فريق بتتقارن، والفريق الأحسن يلوّن لاعب من الفريق التاني بالكامل 🎨")
    s = r1(s, "كل إجابة صحيحة = طلقة ألوان من فريقك 🎯<br>كل ٣ إجابات صحيحة من فريقك = لاعب من الفريق التاني يتلوّن بالكامل 🎨 ويروح يغسل 🚿",
           "كل ٥ إجابات من فريقك بتتقارن بآخر ٥ من الفريق التاني ⚖️<br>الفريق اللي جاوب صح أكتر يلوّن لاعب من الفريق التاني بالكامل 🎨 ويروح يغسل 🚿<br>واللي يلوّن بالدور: الأكتر إجابات صحيحة ثم الأسرع")
    s = r1(s, 'title="خزان فريقك: كل ٣ إجابات صحيحة = تلوين كامل"', 'title="جولة فريقك: كل ٥ إجابات بتتقارن بالفريق التاني"')
    return s

"""Football goals: each team's answers are taken in the order they arrive, in groups of ten whatever the question.
When both teams have a new group of ten (or the match ends and both have a partial group), the team with the higher
share of right answers in that group scores; on equal shares the team that finished its ten first scores. The goal goes to a player who answered right
in the group, taking turns: fewer goals first, then the quickest. Teacher and students compute the same thing from
the same graded answers (server times), so they always show the same score."""

JS = r"""FB.rn = new Map();
function footNames() {                                                         // students learn the scorers' names from the roster
  if (FB.rnF || !S.code) return; FB.rnF = DB.get(`sessions/${S.code}/roster`).then(r => { for (const [k, v] of Object.entries(r || {})) FB.rn.set(k, (v && v.name) || '') }).catch(() => {}).then(() => {
    setTimeout(() => { FB.rnF = null }, 3000); const sq = RACE.sq; if (!sq || sq.vis !== 'foot') return; for (const [k] of Object.entries(sq.team || {})) if (!FB.rn.has(k)) FB.rn.set(k, '');
    const g = footGoals(sq); if (g.wait) return; if (!FB.s) footGoalPop(sq, g, (sq.team || {})[S.sid]); footStuSync(sq) });
}
function footGoals(sq) {
  const team = sq.team || {}, a = RACE.a || {}, end = sq.st === 'end', cnt = {}, rr = { r: 1, b: 1 }, out = { r: 0, b: 0, who: { r: [], b: [] } };
  let role = ''; try { role = ROLE } catch (e) {}
  const key = sid => (role === 't' ? ((T.st.get(sid) || {}).info || {}).name : sid === S.sid ? S.name : FB.rn.get(sid)) || '';
  const L = { r: [], b: [] };                                                    // each team's answers in the order they arrived
  for (const [sid, m] of Object.entries(a)) { const t = team[sid]; if (!L[t]) continue; for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) L[t].push({ sid, j: +j, ok: !!v.ok, at: +v.at || 0, dt: +v.dt || 0 }) }
  for (const t of ['r', 'b']) L[t].sort((x, y) => x.at - y.at || (x.sid < y.sid ? -1 : x.sid > y.sid ? 1 : x.j - y.j));
  // one goal for every two questions' worth of answers from each team (at least 10 answers), so a big class
  // doesn't score goal after goal; a last, unfinished block counts at the end only when both teams are half way
  const sz = { r: 0, b: 0 }; for (const t of Object.values(team)) if (t in sz) sz[t]++;
  const NR = Math.max(10, 2 * sz.r), NB = Math.max(10, 2 * sz.b);
  for (let k = 0; ; k++) {
    const A = L.r.slice(k * NR, k * NR + NR), B = L.b.slice(k * NB, k * NB + NB);
    if (!(A.length === NR && B.length === NB) && !(end && A.length >= NR / 2 && B.length >= NB / 2)) break;   // a goal once both teams have ten more answers
    const av = { r: A.filter(x => x.ok).length / A.length, b: B.filter(x => x.ok).length / B.length };
    const fin = X => X.length ? X[X.length - 1].at : Infinity;                    // equal share: the team that finished its ten first
    const w = Math.abs(av.r - av.b) > 1e-9 ? (av.r > av.b ? 'r' : 'b') : av.r > 0 && fin(A) !== fin(B) ? (fin(A) < fin(B) ? 'r' : 'b') : null;
    if (!w) continue;
    // the scorer: most right answers in these ten, then the quickest; nobody scores twice before every player of the team has
    // scored; if all of these ten already scored, the next player of the team with the most right answers so far (then quickest, then by name)
    const ch = w === 'r' ? A : B, endAt = Math.max(fin(A) === Infinity ? 0 : fin(A), fin(B) === Infinity ? 0 : fin(B)), st = (list) => { const o = {}; for (const x of list) { const g = o[x.sid] || (o[x.sid] = { ok: 0, dt: 0, n: 0 }); g.n++; g.dt += x.dt; if (x.ok) g.ok++ } return o };
    const gs = st(ch), all = st(L[w].filter(x => x.at <= endAt)), team_ = Object.keys(all);
    const order = o => (x, y) => o[y].ok - o[x].ok || o[x].dt / o[x].n - o[y].dt / o[y].n || key(x).localeCompare(key(y), 'ar') || (x < y ? -1 : 1);
    let c = null;
    for (let tries = 0; tries < 2 && !c; tries++) {
      c = Object.keys(gs).filter(x => gs[x].ok > 0 && (cnt[x] || 0) < rr[w]).sort(order(gs))[0] || team_.filter(x => (cnt[x] || 0) < rr[w]).sort(order(all))[0] || null;
      if (!c) rr[w]++;                                                       // the whole team has scored: a new round
    }
    out[w]++; if (c) { cnt[c] = (cnt[c] || 0) + 1; out.who[w].push(c) }
  }
  const nm = sid => !sid ? '' : role === 't' ? ((T.st.get(sid) || {}).info || {}).name || '' : sid === S.sid ? (S.name || 'أنت') : FB.rn.get(sid) || '';
  if (role === 's' && ['r', 'b'].some(t => out.who[t].some(sid => sid !== S.sid && !FB.rn.has(sid)))) { out.wait = true; footNames() }
  out.nm = { r: nm(out.who.r[out.who.r.length - 1]), b: nm(out.who.b[out.who.b.length - 1]) };
  out.me = { r: role === 's' && out.who.r[out.who.r.length - 1] === S.sid, b: role === 's' && out.who.b[out.who.b.length - 1] === S.sid };
  return out;
}"""


def apply(s, rep):
    i = s.index("function footGoals(sq, st) {"); j = s.index("\n", i)
    s = s[:i] + JS + s[j:]
    s = rep(s, "if (gl[t] > G.want[t]) { G.want[t] = gl[t]; G.scorer[t] = G.last[t]; if (ME && ME.t === t && now() - meT < 6 && G.phase === 'play')",
            "if (gl[t] > G.want[t]) { G.want[t] = gl[t]; G.scorer[t] = (gl.nm && gl.nm[t]) || G.last[t]; if (ME && ME.t === t && (gl.me ? gl.me[t] : now() - meT < 6) && G.phase === 'play')")
    s = rep(s, "<p>كل إجابة صحيحة = هجمة لفريقك ⚽ وكل ما تجاوبوا صح أكثر تسجّلون أهداف!</p>",
            "<p>كل إجابة صحيحة = هجمة لفريقك ⚽ وكل ما الفريقين يجاوبوا سؤالين تقريبًا: الفريق اللي نسبة إجاباته الصح أعلى يسجّل هدف!</p>")
    s = rep(s, "  const gl = footGoals(sq, tugState(sq, RACE.a)); FB.s.setGoals(gl);", "  const gl = footGoals(sq, tugState(sq, RACE.a)); if (gl.wait) return; FB.s.setGoals(gl);")
    s = rep(s, "g = footGoals(sq, st); if (!FB.s) footGoalPop(sq, g, tm);", "g = footGoals(sq, st); if (!FB.s && !g.wait) footGoalPop(sq, g, tm);")
    s = rep(s, "<small>${mine ? 'لفريقك! 🎉' : `لـ${TEAMS[t].n} ${TEAMS[t].e}`}</small>", "<small>${mine ? 'لفريقك! 🎉' : `لـ${TEAMS[t].n} ${TEAMS[t].e}`}${g.nm && g.nm[t] ? ` · ${esc(g.nm[t])}` : ''}</small>")
    # «hide the boards» put its «مخفية» label on the match score too (it shares the class «sc»): only boards get it now
    s = rep(s, 'body.blurthumbs .sc::after{content:"مخفية";', 'body.blurthumbs .sc:has(canvas)::after{content:"مخفية";')
    return s

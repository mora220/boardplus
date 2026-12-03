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
  const team = sq.team || {}, a = RACE.a || {}, end = sq.st === 'end', cnt = {}, out = { r: 0, b: 0, who: { r: [], b: [] } };
  const L = { r: [], b: [] };                                                    // each team's answers in the order they arrived
  for (const [sid, m] of Object.entries(a)) { const t = team[sid]; if (!L[t]) continue; for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) L[t].push({ sid, j: +j, ok: !!v.ok, at: +v.at || 0 }) }
  for (const t of ['r', 'b']) L[t].sort((x, y) => x.at - y.at || (x.sid < y.sid ? -1 : x.sid > y.sid ? 1 : x.j - y.j));
  const N = 10;
  for (let k = 0; ; k++) {
    const A = L.r.slice(k * N, k * N + N), B = L.b.slice(k * N, k * N + N);
    if (!(A.length === N && B.length === N) && !(end && A.length && B.length)) break;   // a goal once both teams have ten more answers
    const av = { r: A.filter(x => x.ok).length / A.length, b: B.filter(x => x.ok).length / B.length };
    const fin = X => X.length ? X[X.length - 1].at : Infinity;                    // equal share: the team that finished its ten first
    const w = Math.abs(av.r - av.b) > 1e-9 ? (av.r > av.b ? 'r' : 'b') : av.r > 0 && fin(A) !== fin(B) ? (fin(A) < fin(B) ? 'r' : 'b') : null;
    if (!w) continue;
    const ch = w === 'r' ? A : B, first = {};
    for (const x of ch) if (x.ok && first[x.sid] == null) first[x.sid] = x.at;
    const c = Object.keys(first).sort((x, y) => (cnt[x] || 0) - (cnt[y] || 0) || first[x] - first[y] || (x < y ? -1 : 1))[0];
    out[w]++; if (c) { cnt[c] = (cnt[c] || 0) + 1; out.who[w].push(c) }
  }
  let role = ''; try { role = ROLE } catch (e) {}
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
            "<p>كل إجابة صحيحة = هجمة لفريقك ⚽ وكل ١٠ إجابات من كل فريق: الفريق اللي نسبة إجاباته الصح أعلى يسجّل هدف!</p>")
    s = rep(s, "  const gl = footGoals(sq, tugState(sq, RACE.a)); FB.s.setGoals(gl);", "  const gl = footGoals(sq, tugState(sq, RACE.a)); if (gl.wait) return; FB.s.setGoals(gl);")
    s = rep(s, "g = footGoals(sq, st); if (!FB.s) footGoalPop(sq, g, tm);", "g = footGoals(sq, st); if (!FB.s && !g.wait) footGoalPop(sq, g, tm);")
    s = rep(s, "<small>${mine ? 'لفريقك! 🎉' : `لـ${TEAMS[t].n} ${TEAMS[t].e}`}</small>", "<small>${mine ? 'لفريقك! 🎉' : `لـ${TEAMS[t].n} ${TEAMS[t].e}`}${g.nm && g.nm[t] ? ` · ${esc(g.nm[t])}` : ''}</small>")
    # «hide the boards» put its «مخفية» label on the match score too (it shares the class «sc»): only boards get it now
    s = rep(s, 'body.blurthumbs .sc::after{content:"مخفية";', 'body.blurthumbs .sc:has(canvas)::after{content:"مخفية";')
    return s

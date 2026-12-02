"""Football goals, new rule: the questions are played in rounds of two (a last odd question is a round alone). When every player of both teams has
answered the round (or the match ends), each team's average of correct answers per player in that round is compared
and the better team scores one goal; equal averages give no goal. The goal goes to a player of the scoring team who
answered right in that round, taking turns: whoever has scored fewer goals goes first, then the quickest answer.
Players who joined but never answered do not count, so they cannot hold a round up."""

JS = r"""FB.rn = new Map();
function footNames() {                                                         // students learn the scorers' names from the roster
  if (FB.rnF || !S.code) return; FB.rnF = DB.get(`sessions/${S.code}/roster`).then(r => { for (const [k, v] of Object.entries(r || {})) FB.rn.set(k, (v && v.name) || '') }).catch(() => {}).then(() => {
    setTimeout(() => { FB.rnF = null }, 3000); const sq = RACE.sq; if (!sq || sq.vis !== 'foot') return; for (const [k] of Object.entries(sq.team || {})) if (!FB.rn.has(k)) FB.rn.set(k, '');
    const g = footGoals(sq); if (g.wait) return; if (!FB.s) footGoalPop(sq, g, (sq.team || {})[S.sid]); footStuSync(sq) });
}
function footGoals(sq) {
  const team = sq.team || {}, n = sq.n || 0, a = RACE.a || {}, end = sq.st === 'end', mem = { r: [], b: [] }, cnt = {}, out = { r: 0, b: 0, who: { r: [], b: [] } };
  const live = sid => Object.entries(a[sid] || {}).some(([j, v]) => /^\d+$/.test(j) && v);
  for (const [sid, t] of Object.entries(team)) if (mem[t] && live(sid)) mem[t].push(sid);
  for (let b0 = 0; b0 < n; b0 += 2) {
    const qs = []; for (let j = b0; j < Math.min(n, b0 + 2); j++) qs.push(j);
    let done = true; const av = {};
    for (const t of ['r', 'b']) { let ok = 0; for (const sid of mem[t]) for (const j of qs) { const v = (a[sid] || {})[j]; if (!v) done = false; else if (v.ok) ok++ } av[t] = mem[t].length ? ok / mem[t].length : 0 }
    if (!done && !end) break;                                                    // rounds are decided in order
    if (Math.abs(av.r - av.b) < 1e-9) continue;
    const w = av.r > av.b ? 'r' : 'b', first = sid => Math.min(...qs.map(j => { const v = (a[sid] || {})[j]; return v && v.ok ? +v.at || 0 : Infinity }));
    const c = mem[w].filter(sid => first(sid) < Infinity).sort((x, y) => (cnt[x] || 0) - (cnt[y] || 0) || first(x) - first(y) || (x < y ? -1 : 1))[0];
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
            "<p>كل إجابة صحيحة = هجمة لفريقك ⚽ وكل سؤالين: الفريق اللي متوسط إجاباته الصح أعلى يسجّل هدف!</p>")
    s = rep(s, "  const gl = footGoals(sq, tugState(sq, RACE.a)); FB.s.setGoals(gl);", "  const gl = footGoals(sq, tugState(sq, RACE.a)); if (gl.wait) return; FB.s.setGoals(gl);")
    s = rep(s, "g = footGoals(sq, st); if (!FB.s) footGoalPop(sq, g, tm);", "g = footGoals(sq, st); if (!FB.s && !g.wait) footGoalPop(sq, g, tm);")
    s = rep(s, "<small>${mine ? 'لفريقك! 🎉' : `لـ${TEAMS[t].n} ${TEAMS[t].e}`}</small>", "<small>${mine ? 'لفريقك! 🎉' : `لـ${TEAMS[t].n} ${TEAMS[t].e}`}${g.nm && g.nm[t] ? ` · ${esc(g.nm[t])}` : ''}</small>")
    return s

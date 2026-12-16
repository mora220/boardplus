"""Football goals, frozen (Dec 2026). The teacher reported the score running ahead, goals changing after they were
shown, and some students scoring again before others. Cause: every screen recomputed all goals from scratch on each
update, so a late answer, a re-graded answer, a student joining a team or the VAR minute moving re-shuffled goals
that had already happened. Now only the teacher's screen decides goals, once, and appends them to a log stored with
the game (sq/fg); every screen (teacher and students) shows that log, so a goal never moves or changes scorer.
Rules (unchanged, now applied in order and frozen):
  * each team's answers in blocks of ten in a row (in the order they were answered); the block with more right
    answers scores; equal blocks (at least one right): the first time the team that finished its ten first, after
    that the two teams in turn; at the end an unfinished block counts if both teams have answers in it;
  * the VAR: once per team, at a random minute of the match clock (drawn from the game id), a goal for that team;
  * the scorer: among the team's players with the fewest goals so far (so nobody scores again before every
    teammate has scored), most right answers in the block, then most right answers so far, then quickest, then name."""

NEW = r"""function footGoals(sq) {
  const team = sq.team || {}, a = RACE.a || {}, end = sq.st === 'end', N = 10;
  let role = ''; try { role = ROLE } catch (e) {}
  const key = sid => (role === 't' ? ((T.st.get(sid) || {}).info || {}).name : sid === S.sid ? S.name : FB.rn.get(sid)) || '';
  const arr = v => Array.isArray(v) ? v.filter(Boolean) : v && typeof v === 'object' ? Object.keys(v).sort((x, y) => x - y).map(k => v[k]).filter(Boolean) : [];
  let F = sq.fg ? { c: { r: +((sq.fg.c || {}).r) || 0, b: +((sq.fg.c || {}).b) || 0 }, lt: sq.fg.lt || '', vd: { r: +((sq.fg.vd || {}).r) || 0, b: +((sq.fg.vd || {}).b) || 0 }, g: arr(sq.fg.g).map(arr) } : { c: { r: 0, b: 0 }, lt: '', vd: { r: 0, b: 0 }, g: [] };
  // only the teacher's own screen decides new goals; they are appended to the log and never change again
  if (role === 't' && T.code && !T.watch && RACE.sq && RACE.sq.id === sq.id) {
    const L = { r: [], b: [] };
    for (const [sid, m] of Object.entries(a)) { const t = team[sid]; if (!L[t]) continue; for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) L[t].push({ sid, j: +j, ok: !!v.ok, at: +v.at || 0, dt: +v.dt || 0 }) }
    for (const t of ['r', 'b']) L[t].sort((x, y) => x.at - y.at || (x.sid < y.sid ? -1 : x.sid > y.sid ? 1 : x.j - y.j));
    const cnt = {}; F.g.forEach(e => { if (e[1]) cnt[e[1]] = (cnt[e[1]] || 0) + 1 });
    const st = list => { const o = {}; for (const x of list) { const g = o[x.sid] || (o[x.sid] = { ok: 0, dt: 0, n: 0 }); g.n++; g.dt += x.dt; if (x.ok) g.ok++ } return o };
    const pick = (w, blk) => {
      const mem = Object.keys(team).filter(x => team[x] === w); if (!mem.length) return '';
      const gs = st(blk || []), all = st(L[w]), Z = { ok: 0, dt: 0, n: 0 }, g = (o, x) => o[x] || Z, av = (o, x) => g(o, x).n ? g(o, x).dt / g(o, x).n : 1e9;
      const low = Math.min(...mem.map(x => cnt[x] || 0)), turn = mem.filter(x => (cnt[x] || 0) === low);
      const c = turn.sort((x, y) => g(gs, y).ok - g(gs, x).ok || g(all, y).ok - g(all, x).ok || av(all, x) - av(all, y) || key(x).localeCompare(key(y), 'ar') || (x < y ? -1 : 1))[0];
      cnt[c] = (cnt[c] || 0) + 1; return c;
    };
    const before = JSON.stringify(F);
    for (let guard = 0; guard < 200; guard++) {
      const A = L.r.slice(F.c.r, F.c.r + N), B = L.b.slice(F.c.b, F.c.b + N);
      if (!(A.length === N && B.length === N) && !(end && A.length && B.length)) break;
      F.c.r += A.length; F.c.b += B.length;
      const okA = A.filter(x => x.ok).length / A.length, okB = B.filter(x => x.ok).length / B.length;
      let w = '';
      if (Math.abs(okA - okB) > 1e-9) w = okA > okB ? 'r' : 'b';
      else if (okA > 0) { w = F.lt ? (F.lt === 'r' ? 'b' : 'r') : A[A.length - 1].at <= B[B.length - 1].at ? 'r' : 'b'; F.lt = w }
      if (w) F.g.push([w, pick(w, w === 'r' ? A : B), 0]);
    }
    const sz = { r: 0, b: 0 }; for (const t of Object.values(team)) if (t in sz) sz[t]++;
    const TOT = (sz.r + sz.b) * (sq.n || 0), minute = TOT ? (L.r.length + L.b.length) / TOT * 90 : 0;
    const rnd01 = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 10007) / 10007 };
    for (const w of ['r', 'b']) if (!F.vd[w] && sz[w] && TOT && minute >= 10 + rnd01(String(sq.id || '') + ':var:' + w) * 75) { F.vd[w] = 1; F.g.push([w, pick(w, null), 1]) }
    if (JSON.stringify(F) !== before) { sq.fg = F; if (RACE.sq !== sq) RACE.sq.fg = F; DB.set(`sessions/${T.code}/sq/fg`, F).catch(() => {}) }
  }
  const out = { r: 0, b: 0, who: { r: [], b: [] }, tie: { r: [], b: [] } };
  for (const [t, sid, v] of F.g) { if (t !== 'r' && t !== 'b') continue; if (+v) out.tie[t].push(out[t]); out[t]++; out.who[t].push(sid || '') }
  const nm = sid => !sid ? '' : role === 't' ? ((T.st.get(sid) || {}).info || {}).name || '' : sid === S.sid ? (S.name || 'أنت') : FB.rn.get(sid) || '';
  if (role === 's' && ['r', 'b'].some(t => out.who[t].some(sid => sid && sid !== S.sid && !FB.rn.has(sid)))) { out.wait = true; footNames() }
  out.nm = { r: nm(out.who.r[out.who.r.length - 1]), b: nm(out.who.b[out.who.b.length - 1]) };
  out.me = { r: role === 's' && out.who.r[out.who.r.length - 1] === S.sid, b: role === 's' && out.who.b[out.who.b.length - 1] === S.sid };
  return out;
}
"""


def apply(s, rep):
    i = s.index("function footGoals(sq) {"); j = s.index("function footWin(sq)", i)
    return s[:i] + NEW + s[j:]

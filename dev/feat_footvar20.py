"""Football goals, as the teacher asked (Dec 2026):
  * each team's answers in blocks of ten in a row; the team with the better share of right answers in the block scores;
    equal shares (with at least one right answer) = a goal to each team, one after the other;
  * the VAR steps in about every 20 minutes of the match clock (20', 40', 60', 80'): it awards a goal, to the two teams in
    turn, starting with the team of the student whose answer reached that minute; that student scores if it's his turn.
  * scorers take turns: nobody in a team scores twice before every teammate has scored. These goals are shown after the VAR review on the pitch.
Teacher and students compute the same thing from the same graded answers, so both show the same score."""

NEW = r"""  // blocks of ten answers in a row from each team: the better share scores; equal shares = a goal to each team, one after the other
  // the VAR: about every 20 minutes of the match (20', 40', 60', 80') a goal, to the teams in turn, starting with the team of the
  // student whose answer reached that minute; he (or his team's latest answerer) is the scorer
  const N = 10, sz = { r: 0, b: 0 }; for (const t of Object.values(team)) if (t in sz) sz[t]++;
  const fin = X => X.length ? X[X.length - 1].at : Infinity, EV = [];
  for (let k = 0; ; k++) {
    const A = L.r.slice(k * N, k * N + N), B = L.b.slice(k * N, k * N + N);
    if (!(A.length === N && B.length === N) && !(end && A.length && B.length)) break;
    const av = { r: A.filter(x => x.ok).length / A.length, b: B.filter(x => x.ok).length / B.length }, at = Math.max(fin(A), fin(B));
    if (Math.abs(av.r - av.b) > 1e-9) EV.push({ w: av.r > av.b ? 'r' : 'b', at, A, B });
    else if (av.r > 0) { EV.push({ w: 'r', at, A, B }); EV.push({ w: 'b', at: at + .5, A, B }) }
  }
  const TOT = (sz.r + sz.b) * (sq.n || 0), ALL = L.r.concat(L.b).sort((x, y) => x.at - y.at || (x.sid < y.sid ? -1 : x.sid > y.sid ? 1 : x.j - y.j));
  if (TOT > 0) { let nx = null; for (const m of [20, 40, 60, 80]) { const x = ALL[Math.ceil(TOT * m / 90) - 1]; if (!x) break; const w = nx || team[x.sid]; nx = w === 'r' ? 'b' : 'r'; const by = team[x.sid] === w ? x.sid : (L[w].filter(y => y.at <= x.at).pop() || {}).sid; EV.push({ w, at: x.at + .25, vr: true, by }) } }
  EV.sort((x, y) => x.at - y.at);
  for (const e of EV) {
    const w = e.w;
    if (e.vr) {   // the VAR goal: the student who answered, if it's his turn to score; otherwise the next one in turn
      const all = (() => { const o = {}; for (const x of L[w].filter(x => x.at <= e.at)) { const g = o[x.sid] || (o[x.sid] = { ok: 0, dt: 0, n: 0 }); g.n++; g.dt += x.dt; if (x.ok) g.ok++ } return o })();
      const order = (x, y) => all[y].ok - all[x].ok || all[x].dt / all[x].n - all[y].dt / all[y].n || key(x).localeCompare(key(y), 'ar') || (x < y ? -1 : 1);
      let c = null; for (let tries = 0; tries < 2 && !c; tries++) { const el = Object.keys(all).filter(x => (cnt[x] || 0) < rr[w]); c = e.by && el.includes(e.by) ? e.by : el.sort(order)[0] || null; if (!c) rr[w]++ }
      (out.tie = out.tie || { r: [], b: [] })[w].push(out[w]); out[w]++; if (c) { cnt[c] = (cnt[c] || 0) + 1; out.who[w].push(c) } continue
    }
    // the scorer: most right answers in these ten, then the quickest; nobody scores twice before every player of the team has
    // scored; if all of these ten already scored, the next player of the team with the most right answers so far (then quickest, then by name)
    const ch = w === 'r' ? e.A : e.B, st = (list) => { const o = {}; for (const x of list) { const g = o[x.sid] || (o[x.sid] = { ok: 0, dt: 0, n: 0 }); g.n++; g.dt += x.dt; if (x.ok) g.ok++ } return o };
    const gs = st(ch), all = st(L[w].filter(x => x.at <= e.at)), team_ = Object.keys(all);
    const order = o => (x, y) => o[y].ok - o[x].ok || o[x].dt / o[x].n - o[y].dt / o[y].n || key(x).localeCompare(key(y), 'ar') || (x < y ? -1 : 1);
    let c = null;
    for (let tries = 0; tries < 2 && !c; tries++) {
      c = Object.keys(gs).filter(x => gs[x].ok > 0 && (cnt[x] || 0) < rr[w]).sort(order(gs))[0] || team_.filter(x => (cnt[x] || 0) < rr[w]).sort(order(all))[0] || null;
      if (!c) rr[w]++;
    }
    out[w]++; if (c) { cnt[c] = (cnt[c] || 0) + 1; out.who[w].push(c) }
  }
"""

START = "  // one goal for every two questions' worth of answers from each team"
STOP = "  const nm = sid => !sid ? '' : role === 't'"


P="مراجعة لعبة سابقة لـ"
VARTXT=[("footCom(`سقوط داخل منطقة الجزاء! الحكم يوقف اللعب… مراجعة VAR 🖥️`)", "footCom(`🖥️ "+P+"${TEAMS[p.t].n}`)"),
("d.innerHTML = '🖥️ مراجعة VAR<small>هل هي ضربة جزاء؟ تعادل في نسبة الإجابات… والأسرع يستحقها</small>';", "d.innerHTML = `🖥️ "+P+"${TEAMS[p.t].n}`;"),
("footCom('الحكم يوقف اللعب… مراجعة VAR 🖥️')", "footCom(`🖥️ "+P+"${TEAMS[t].n}`)"),
("d.innerHTML = '🖥️ مراجعة VAR<small>تعادل في نسبة الإجابات الصحيحة… من أنهى أولًا؟</small>';", "d.innerHTML = `🖥️ "+P+"${TEAMS[t].n}`;"),
("footCom('الحكم يشاهد الإعادة على شاشة الـVAR…')", "footCom(`🖥️ "+P+"${TEAMS[v.t].n}`)"),
("footCom(`القرار: ضربة جزاء لـ${TEAMS[v.t].n}! بقرار الفار 🖥️`)", "footCom(`ضربة جزاء لـ${TEAMS[v.t].n}`)"),
("footCom(`القرار: هدف لـ${TEAMS[v.t].n}! بقرار الفار 🖥️`)", "footCom(`هدف لـ${TEAMS[v.t].n}`)"),
("v.el.innerHTML = `✅ ضربة جزاء لـ${TEAMS[v.t].n}<small>الفار يحتسب هدف كل ٢٠ دقيقة تقريبًا، بالتناوب بين الفريقين</small>`", "v.el.innerHTML = `✅ ضربة جزاء لـ${TEAMS[v.t].n}`"),
("v.el.innerHTML = `✅ هدف لـ${TEAMS[v.t].n}<small>الفار يحتسب هدف كل ٢٠ دقيقة تقريبًا، بالتناوب بين الفريقين</small>`", "v.el.innerHTML = `✅ هدف لـ${TEAMS[v.t].n}`"),
("fillText('CHECKING… · المراجعة: من أنهى أسرع؟', W / 2, 543)", "fillText(`"+P+"${gk.n}`, W / 2, 543)"),
]


def apply(s, rep):
    i = s.index(START); j = s.index(STOP, i); assert s.count(START) == 1
    s = s[:i] + NEW + s[j:]
    n = s.count("أنهى إجاباته أسرع ⚡"); assert n == 2, n
    s = s.replace("أنهى إجاباته أسرع ⚡", "بقرار الفار 🖥️")
    n = s.count("نفس النسبة… لكن ${TEAMS[v.t].n} أنهى العشر إجابات أسرع ⚡"); assert n == 2, n
    s = s.replace("نفس النسبة… لكن ${TEAMS[v.t].n} أنهى العشر إجابات أسرع ⚡", "الفار يحتسب هدف كل ٢٠ دقيقة تقريبًا، بالتناوب بين الفريقين")
    s = rep(s, "وكل ما الفريقين يجاوبوا سؤالين تقريبًا: الفريق اللي نسبة إجاباته الصح أعلى يسجّل هدف!",
            "وكل ١٠ إجابات متتالية من كل فريق: الأعلى في الإجابات الصح يسجّل هدف، ولو متساويين يسجّل الفريقين ⚽⚽<br>والفار 🖥️ يحتسب هدف كل ٢٠ دقيقة تقريبًا بالتناوب بين الفريقين!")
    for a, b in VARTXT:
        s = rep(s, a, b)
    return s

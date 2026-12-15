"""Football goals, as the teacher asked (Dec 2026):
  * each team's answers in blocks of ten in a row; more right answers in the block scores; on equal shares the first
    time the quicker team (finished its ten first) scores, after that equal blocks go to the two teams in turn;
  * the VAR steps in once per team, at a random minute of the match (drawn from the game's id, so teacher and students
    agree), and awards that team a goal after the review on the pitch;
  * scorers take turns over the whole team list: nobody scores again before every teammate has scored.
Teacher and students compute the same thing from the same graded answers, so both show the same score."""

NEW = r"""  // blocks of ten answers in a row from each team: more right answers scores; on equal shares the first time the quicker
  // team (it finished its ten first) scores, after that equal blocks go to the two teams in turn
  // the VAR: once per team, at a random minute of the match (the same for teacher and students: drawn from the game's id)
  const N = 10, sz = { r: 0, b: 0 }; for (const t of Object.values(team)) if (t in sz) sz[t]++;
  const fin = X => X.length ? X[X.length - 1].at : Infinity, EV = []; let lastTie = null;
  for (let k = 0; ; k++) {
    const A = L.r.slice(k * N, k * N + N), B = L.b.slice(k * N, k * N + N);
    if (!(A.length === N && B.length === N) && !(end && A.length && B.length)) break;
    const av = { r: A.filter(x => x.ok).length / A.length, b: B.filter(x => x.ok).length / B.length }, at = Math.max(fin(A), fin(B));
    if (Math.abs(av.r - av.b) > 1e-9) EV.push({ w: av.r > av.b ? 'r' : 'b', at, A, B });
    else if (av.r > 0) { const w = lastTie ? (lastTie === 'r' ? 'b' : 'r') : fin(A) <= fin(B) ? 'r' : 'b'; lastTie = w; EV.push({ w, at, A, B }) }
  }
  const TOT = (sz.r + sz.b) * (sq.n || 0), ALL = L.r.concat(L.b).sort((x, y) => x.at - y.at || (x.sid < y.sid ? -1 : x.sid > y.sid ? 1 : x.j - y.j));
  const rnd01 = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return ((h >>> 0) % 10007) / 10007 };
  if (TOT > 0) for (const w of ['r', 'b']) { if (!sz[w]) continue; const m = 10 + rnd01(String(sq.id || sq.at || '') + ':var:' + w) * 75, x = ALL[Math.ceil(TOT * m / 90) - 1]; if (!x) continue; EV.push({ w, at: x.at + .25, vr: true }) }
  EV.sort((x, y) => x.at - y.at);
  // the scorer: nobody in a team scores a second time before every teammate (the whole team list) has scored one;
  // among those whose turn it is: most right answers in this block, then most right answers so far, then the quickest
  const st = (list) => { const o = {}; for (const x of list) { const g = o[x.sid] || (o[x.sid] = { ok: 0, dt: 0, n: 0 }); g.n++; g.dt += x.dt; if (x.ok) g.ok++ } return o };
  for (const e of EV) {
    const w = e.w, gs = e.vr ? {} : st(w === 'r' ? e.A : e.B), all = st(L[w].filter(x => x.at <= e.at)), Z = { ok: 0, dt: 0, n: 0 };
    const mem = Object.keys(team).filter(x => team[x] === w), g = (o, x) => o[x] || Z, av = (o, x) => g(o, x).n ? g(o, x).dt / g(o, x).n : 1e9;
    const order = (x, y) => g(gs, y).ok - g(gs, x).ok || g(all, y).ok - g(all, x).ok || av(all, x) - av(all, y) || key(x).localeCompare(key(y), 'ar') || (x < y ? -1 : 1);
    let c = null; if (mem.length) { let turn = mem.filter(x => (cnt[x] || 0) < rr[w]); if (!turn.length) { rr[w]++; turn = mem.filter(x => (cnt[x] || 0) < rr[w]) } c = turn.sort(order)[0] || null }
    if (e.vr) (out.tie = out.tie || { r: [], b: [] })[w].push(out[w]);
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

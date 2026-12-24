# Dec 24 2026: math challenges (public/math/mx-task.js) — the teacher sends one set to the whole class (sessions/<code>/mxq),
# every student answers by moving the tool, and the teacher follows the class live (sessions/<code>/mxr/<sid>).

def apply(s, r1):
    s = r1(s, "  S.unsubs.push(DB.onValue(`${b}/quiz`, stuQuiz));",
              "  S.unsubs.push(DB.onValue(`${b}/quiz`, stuQuiz));\n"
              "  S.unsubs.push(DB.onValue(`${b}/mxq`, async q => { if (!q && !(window.MX && MX.taskSignal)) return; const M = await mxLoad().catch(() => null); if (!M) return; const me = q && q.st === 'run' ? await DB.get(`${b}/mxr/${sid}`).catch(() => null) : null; if (ROLE === 's') M.taskSignal('s', q, me) }));\n"
              "  S.unsubs.push(() => { if (window.MX && MX.taskSignal) MX.taskSignal('s', null) });")
    s = r1(s, "  T.unsubs.push(DB.onValue(b + '/show', v => T.showP && T.showP(v)));",
              "  T.unsubs.push(DB.onValue(b + '/show', v => T.showP && T.showP(v)));\n"
              "  T.unsubs.push(DB.onValue(b + '/mxq', q => { if (!(q && q.st === 'run') && !(window.MX && MX.taskSignal)) return; mxLoad().then(M => { if (ROLE === 't') M.taskSignal('t', q) }).catch(() => {}) }));\n"
              "  T.unsubs.push(() => { if (window.MX && MX.taskSignal) MX.taskSignal('t', null) });")
    return s

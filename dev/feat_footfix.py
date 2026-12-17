"""Football fixes (Dec 17 2026, from a classroom photo: the score bug showed 6-4 while the commentary said 4-2 and
students saw yet another score).
  * The score bug now shows only goals already played on the pitch (it used to show the decided total early).
  * A backlog of decided goals no longer queues for minutes: all but the newest are counted at once (with a line of
    commentary), so every screen shows the same score within a few seconds.
  * The once-per-team VAR goal is now a plain penalty: the attacker is brought down in the box, the referee points
    to the spot (no monitor review) and the penalty is scored."""


def apply(s, rep):
    s = rep(s, "const sh = t => (G.varQ && G.varQ[t] > 0) || (G.var && G.var.t === t) || (G.pen && G.pen.t === t) ? G.shown[t] : Math.max(G.shown[t], G.want[t]);",
            "const sh = t => G.shown[t];")
    s = rep(s, "    setGoals(gl) { setTimeout(() => scoreBug(false), 0);",
            "    setGoals(gl) { setTimeout(() => scoreBug(false), 0);\n"
            "      // count a backlog straight away (all but the newest goal), so the score matches every other screen\n"
            "      ['r', 'b'].forEach(t => { const tie = (gl.tie || {})[t] || [], busy = (G.var && G.var.t === t) || (G.pen && G.pen.t === t); let n = 0; while (!busy && gl[t] - G.shown[t] > 1 && !tie.includes(G.shown[t]) && G.phase !== 'end') { G.shown[t]++; n++ } if (n) { if (G.want[t] < G.shown[t]) G.want[t] = G.shown[t]; footCom(`⚽ هدف لـ${TEAMS[t].n} — النتيجة ${G.shown.r} - ${G.shown.b}`); setTimeout(() => scoreBug(true), 0) } });\n")
    # penalty straight away: no monitor review
    s = rep(s, "    G.phase = 'var'; G.ts = 1; G.var = { t: p.t, tz: 0, step: 'go', st: now(), pen: true, p }; B.owner = null; B.fl = null; B.x = p.x + p.dir * .8; B.z = p.z; B.y = .22; p.down = now();\n"
               "    FX.whistle(.5); roar(.13, 3); footCom(`🖥️ مراجعة لعبة سابقة لـ${TEAMS[p.t].n}`);\n"
               "    const d = document.createElement('div'); d.className = 'fb-var'; d.innerHTML = `🖥️ مراجعة لعبة سابقة لـ${TEAMS[p.t].n}`; host.appendChild(d); G.var.el = d;",
            "    G.phase = 'var'; G.ts = 1; G.var = { t: p.t, tz: 0, step: 'sign', st: now(), pen: true, p }; B.owner = null; B.fl = null; B.x = p.x + p.dir * .8; B.z = p.z; B.y = .22; p.down = now();\n"
            "    FX.whistle(.7); roar(.16, 3); footCom(`ضربة جزاء لـ${TEAMS[p.t].n}! ⚽`);\n"
            "    const d = document.createElement('div'); d.className = 'fb-var'; d.innerHTML = `⚽ ضربة جزاء لـ${TEAMS[p.t].n}`; host.appendChild(d); G.var.el = d;")
    s = rep(s, "وكل فريق له مراجعة فار 🖥️ واحدة في وقت مفاجئ!", "وكل فريق له ضربة جزاء ⚽ واحدة في وقت مفاجئ!")
    return s

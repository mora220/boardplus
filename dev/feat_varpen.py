"""VAR before the goal, ending in a penalty: when a tie-break goal is due (same share of right answers, the faster team
earns it), that team attacks; as its attacker reaches the box he goes down, the referee stops play and runs to the
pitch-side monitor (CHECKING…), then draws the TV sign and points to the spot: «ضربة جزاء». Everyone leaves the box,
the keeper stands on his line, the taker places the ball, runs up and scores (the keeper dives the wrong way)."""

PEN = r"""  function penVar(p) {                                                       // the attacker goes down in the box: VAR check
    G.phase = 'var'; G.ts = 1; G.var = { t: p.t, tz: 0, step: 'go', st: now(), pen: true, p }; B.owner = null; B.fl = null; B.x = p.x + p.dir * .8; B.z = p.z; B.y = .22; p.down = now();
    FX.whistle(.5); roar(.13, 3); footCom(`سقوط داخل منطقة الجزاء! الحكم يوقف اللعب… مراجعة VAR 🖥️`);
    const d = document.createElement('div'); d.className = 'fb-var'; d.innerHTML = '🖥️ مراجعة VAR<small>هل هي ضربة جزاء؟ تعادل في نسبة الإجابات… والأسرع يستحقها</small>'; host.appendChild(d); G.var.el = d;
  }
  function penStep(t) {                                                      // set up, run up, kick
    const pn = G.pen; if (!pn) return; const gx = oppGoalX(pn.t), d = Math.sign(gx), spot = gx - d * 11;
    if (pn.step === 'setup') { B.owner = null; B.fl = null; B.x = spot; B.z = 0; B.y = .22; if (t - pn.st > 3.4) { pn.step = 'run'; pn.rs = t; footCom(`${pn.name} يستعد لتنفيذ ضربة الجزاء…`); roar(.08, 2) } }
    else if (pn.step === 'run') { B.x = spot; B.z = 0; const k = pn.p;
      if (Math.hypot(k.x - spot, k.z) < .75 || t - pn.rs > 5) {
        pn.step = 'kick'; const side = Math.random() < .5 ? -1 : 1, tz = side * rnd(1.7, 2.9); G.varOK = true; G.phase = 'shot'; G.ts = .45; G.attack = { t: pn.t, p: k, until: now() + 1.2 };
        B.owner = k; kick({ x: gx + d * .9, z: tz }, .62, 1.05, () => { G.pen = null; goal(pn.t, tz) });
        const kp = P.find(q => q.t !== pn.t && q.role === 'gk'); if (kp) kp.dive = { side: -side, t: now() + .12 }; footCom(`${pn.name} يسدد ضربة الجزاء…`) } }
  }
"""

TARGET = r"""      else if (G.phase === 'pen' && G.pen) { const pn = G.pen, gx = oppGoalX(pn.t), d = Math.sign(gx), spot = gx - d * 11;
        if (p === pn.p) { if (pn.step === 'setup') { tx = spot - d * 2.8; tz = -1.3; sp = 3 } else { tx = spot - d * .25; tz = 0; sp = 4.4 } }
        else if (p.role === 'gk' && p.t !== pn.t) { tx = gx - d * .35; tz = 0; sp = 3 }
        else if (p.role === 'gk') { tx = p.hx; tz = 0; sp = 3 }
        else { const sl = ((p.i * 7 + (p.t === pn.t ? 3 : 0)) % 11) - 5; tx = gx - d * (19 + (p.i % 3) * 1.7); tz = sl * 2.4; sp = 4.6 } }
"""


def apply(s, rep):
    s = rep(s, "  function startVar(t, tz) {", PEN + "  function startVar(t, tz) {")
    # the scoring attack becomes the penalty incident when VAR is due
    s = rep(s, "    if (mine && dist < 30) return shoot(p, true);",
            "    if (mine && G.varQ && G.varQ[p.t] > 0 && !G.varOK && dist < 30 && p.role !== 'gk') { if (dist < 19) { G.varQ[p.t]--; G.varT = 0; return penVar(p) } G.next = now() + .25; return }\n    if (mine && dist < 30 && !(G.varQ && G.varQ[p.t] > 0 && !G.varOK)) return shoot(p, true);")
    # decision: penalty instead of a goal
    s = rep(s, "    else if (v.step === 'look' && t - v.st > 2.8) { v.step = 'sign'; v.st = t; FX.whistle(.4); footCom(`القرار: هدف لـ${TEAMS[v.t].n}! أنهى إجاباته أسرع ⚡`);",
            "    else if (v.step === 'look' && t - v.st > 2.8 && v.pen) { v.step = 'sign'; v.st = t; footCom(`القرار: ضربة جزاء لـ${TEAMS[v.t].n}! أنهى إجاباته أسرع ⚡`); if (v.el) v.el.innerHTML = `✅ ضربة جزاء لـ${TEAMS[v.t].n}<small>نفس النسبة… لكن ${TEAMS[v.t].n} أنهى العشر إجابات أسرع ⚡</small>` }\n"
            "    else if (v.step === 'look' && t - v.st > 2.8) { v.step = 'sign'; v.st = t; FX.whistle(.4); footCom(`القرار: هدف لـ${TEAMS[v.t].n}! أنهى إجاباته أسرع ⚡`);")
    s = rep(s, "    else if (v.step === 'sign' && t - v.st > 2.2) { if (v.el) setTimeout(() => v.el.remove(), 1500); G.var = null; G.phase = 'play'; G.varOK = true; goal(v.t, v.tz) }",
            "    else if (v.step === 'sign' && t - v.st > 2.2 && v.pen) { if (v.el) setTimeout(() => v.el.remove(), 1500); G.var = null; G.phase = 'pen'; G.pen = { t: v.t, p: v.p, name: G.scorer[v.t] || TEAMS[v.t].n, st: t, step: 'setup' }; banner(v.t, 'ضربة جزاء! 🎯', TEAMS[v.t].n) }\n"
            "    else if (v.step === 'sign' && t - v.st > 2.2) { if (v.el) setTimeout(() => v.el.remove(), 1500); G.var = null; G.phase = 'play'; G.varOK = true; goal(v.t, v.tz) }")
    s = rep(s, "    const v = G.var; if (v) VS.draw(t, v.step === 'sign' ? 'goal' : 'check', v.t);", "    const v = G.var; if (v) VS.draw(t, v.step === 'sign' ? (v.pen ? 'pen' : 'goal') : 'check', v.t);")
    s = rep(s, "      if (mode === 'goal') { x.fillStyle = '#16a34a'; x.fillRect(0, 506, W, 70); x.fillStyle = '#fff'; x.font = F(900, 44); x.fillText(`GOAL ✓  هدف لـ${gk.n}`, W / 2, 543) }",
            "      if (mode === 'goal' || mode === 'pen') { x.fillStyle = '#16a34a'; x.fillRect(0, 506, W, 70); x.fillStyle = '#fff'; x.font = F(900, 44); x.fillText(mode === 'pen' ? `PENALTY ✓  ضربة جزاء لـ${gk.n}` : `GOAL ✓  هدف لـ${gk.n}`, W / 2, 543) }")
    # the penalty runs every frame
    s = rep(s, "    if (G.var) varStep(t);\n", "    if (G.var) varStep(t);\n    if (G.pen) penStep(t);\n    if (G.phase === 'play' && G.varQ && !G.varOK && (G.varQ.r > 0 || G.varQ.b > 0)) { G.varT = G.varT || t; if (t - G.varT > 14) { const tm = G.varQ.r > 0 ? 'r' : 'b', q = P.find(x => x.t === tm && x.role === 'fw') || P.find(x => x.t === tm && x.role !== 'gk'); if (q) { G.varQ[tm]--; G.varT = 0; penVar(q) } } } else if (G.phase === 'play') G.varT = 0;\n")
    # positions during the penalty, the fallen attacker
    s = rep(s, "      else if (p.champ) { tx = p.x; tz = p.z; sp = 0 }\n", "      else if (p.champ) { tx = p.x; tz = p.z; sp = 0 }\n" + TARGET)
    s = rep(s, "if (!(p.role === 'gk' && p.dive) && G.phase === 'play') m.root.rotation.z = p.bank || 0;",
            "if (!(p.role === 'gk' && p.dive) && G.phase === 'play') m.root.rotation.z = p.bank || 0; if (p.down && t - p.down < 3) { m.root.rotation.x = Math.min(1.4, (t - p.down) * 5); m.root.position.y = .12 } else if (p.down) p.down = 0;")
    # the referee points to the spot after the sign, the camera stands behind the taker
    s = rep(s, "    else if (G.phase === 'var') {",
            "    else if (G.phase === 'pen' && G.pen) { const gx = oppGoalX(G.pen.t), d = Math.sign(gx); camPos.lerp(V3.set(gx - d * 23, 3.4, 3.5), Math.min(1, dt * 1.6)); camLook.lerp(V3.set(gx, 1.1, 0), Math.min(1, dt * 2.5)) }\n    else if (G.phase === 'var') {")
    s = rep(s, "(G.var ? 16000 : 8000)", "(G.var || G.pen ? 24000 : 8000)")
    # the score waits for the ball to go in when the goal goes through VAR and a penalty
    s = rep(s, "s.innerHTML = `<b>${Math.max(G.shown.r, G.want.r)}</b><i>-</i><b>${Math.max(G.shown.b, G.want.b)}</b>`;",
            "const sh = t => (G.varQ && G.varQ[t] > 0) || (G.var && G.var.t === t) || (G.pen && G.pen.t === t) ? G.shown[t] : Math.max(G.shown[t], G.want[t]); s.innerHTML = `<b>${sh('r')}</b><i>-</i><b>${sh('b')}</b>`;")
    return s

# Free play for football and Rocket League (the same engine): the student drives his own forward (or car) with a
# joystick, takes the ball, passes and shoots; the computer plays both teams around him; goals are scored for real.

def apply(s, r1):
    # controls state, next to the student's own player
    s = r1(s, "  let ME = null, meRing = null, meTag = null, meT = -99;",
           "  let ME = null, meRing = null, meTag = null, meT = -99; const PLAY = !!opt.play, CTRL = { x: 0, z: 0 };")
    # the student's player follows the joystick
    s = r1(s, "      if (p.role === 'ref') { const r = refTarget(p); tx = r.x; tz = r.z; sp = r.sp }",
           "      if (PLAY && p === ME && (G.phase === 'play' || G.phase === 'shot')) { const mg = Math.hypot(CTRL.x, CTRL.z); tx = clamp(p.x + CTRL.x * 4, -X + 1, X - 1); tz = clamp(p.z + CTRL.z * 4, -Z + 1, Z - 1); sp = mg > .15 ? (sq.rl ? 9.5 : 7.6) * Math.min(1, mg) : 0 }\n      else if (p.role === 'ref') { const r = refTarget(p); tx = r.x; tz = r.z; sp = r.sp }")
    # winning the ball: a loose or passed ball near him, or a tackle on the rival who has it
    s = r1(s, "    if (G.phase === 'shot' && G.attack && t > G.attack.until + 1.5) { G.phase = 'play'; G.ts = 1 }",
           """    if (G.phase === 'shot' && G.attack && t > G.attack.until + 1.5) { G.phase = 'play'; G.ts = 1 }
    if (PLAY && ME && G.phase === 'play' && B.owner !== ME) { const bd = Math.hypot(ME.x - B.x, ME.z - B.z);
      if (!B.owner && (!B.fl || (B.y < 1.3 && !G.attack)) && bd < 1.3) { B.fl = null; B.owner = ME; B.y = .22 }
      else if (B.owner && B.owner.t !== ME.t && B.owner.role !== 'gk' && Math.hypot(ME.x - B.owner.x, ME.z - B.owner.z) < 1.5 && Math.random() < dt * 3.2) { B.owner = ME; sfxKick(); G.next = t + .3 } }""")
    # the computer: shoots for real (sometimes in), and often passes to the student
    s = r1(s, "  function decide(p) {\n    const gx = oppGoalX(p.t), dist = Math.abs(gx - p.x), mine = G.want[p.t] > G.shown[p.t];",
           """  function decide(p) {
    if (PLAY) { if (p === ME) { G.next = now() + .3; return } const gx0 = oppGoalX(p.t), d0 = Math.abs(gx0 - p.x);
      if (p.role !== 'gk' && d0 < 24 && Math.random() < .45) { G.scorer[p.t] = ''; return shoot(p, Math.random() < .3) }
      if (ME && p.t === ME.t && p.role !== 'gk' && Math.random() < .55) { giveTo(ME); G.next = now() + rnd(1, 2); return } }
    const gx = oppGoalX(p.t), dist = Math.abs(gx - p.x), mine = G.want[p.t] > G.shown[p.t];""")
    # api
    s = r1(s, "    answer(t, name, mine) { if (mine && ME) {",
           """    move(x, z) { CTRL.x = x; CTRL.z = z },
    shot() { if (!PLAY || !ME || B.owner !== ME || G.phase !== 'play') return null; const d = Math.abs(oppGoalX(ME.t) - ME.x), pr = clamp(1.05 - d / 38 - Math.abs(ME.z) / 60, .1, .82), ok = Math.random() < pr; G.scorer[ME.t] = 'أنت'; ME.kickT = now(); shoot(ME, ok); return ok },
    pass() { if (!PLAY || !ME || B.owner !== ME || G.phase !== 'play') return false; const m = P.filter(q => q.t === ME.t && q !== ME && q.role !== 'gk' && q.role !== 'ref'); if (!m.length) return false; const sc = q => (q.x - ME.x) * ME.dir - Math.hypot(q.x - ME.x, q.z - ME.z) * .35, q = m.sort((a, b) => sc(b) - sc(a))[0]; ME.kickT = now(); giveTo(q); G.next = now() + rnd(1.2, 2); return true },
    hasBall: () => !!ME && B.owner === ME, score: () => ({ ...G.shown }),
    answer(t, name, mine) { if (mine && ME) {""")
    s = r1(s, "    else if (ME) { const fx = B.owner === ME || G.phase !== 'play' ? bx",
           "    else if (PLAY && ME && G.phase === 'play') { const fx = ME.x * .8 + bx * .2, fz = ME.z * .8 + bz * .2, por = cam.aspect < 1; camPos.lerp(V3.set(fx, por ? 19 : 13, fz + (por ? 17 : 22)), Math.min(1, dt * 2.5)); camLook.lerp(V3.set(fx, 0, fz - (por ? 2 : 1)), Math.min(1, dt * 3.5)) }\n    else if (ME) { const fx = B.owner === ME || G.phase !== 'play' ? bx")
    s = r1(s, "    hasBall: () => !!ME && B.owner === ME,", "    hasBall: () => !!ME && B.owner === ME, ball: () => ({ x: B.x, z: B.z, mx: ME ? ME.x : 0, mz: ME ? ME.z : 0 }),")
    return s

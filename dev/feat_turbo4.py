"""Turbo ball («كورة التيربو»), the teacher's ask of Dec 20 2026 (afternoon): the goal filmed like a drone shot.
When a goal is scored (the scoring shot and the goal that follows):
  * the scoring car jumps high and does a side flip in the air as it strikes the ball;
  * a drone camera cuts to that car and flies close above it (behind it during the shot, then orbiting it), high enough
    that the other cars don't hide it;
  * after the ball is in, the scorer celebrates with donuts («تفحيط»): it spins round its front wheels with the rear
    sliding out, white tyre smoke from the rear wheels and a synthesized tyre screech; its teammates keep doing
    their backflips and barrel rolls.
Teacher and student screens both get the drone shot. A goal counted without a shot on the pitch (a backlog counted at
once) keeps the old broadcast camera."""

TOP = r"""
function tbSkid(dur = 3) {                                                       // tyre screech: narrow noise that wavers
  const a = audio(); if (!a) return; const out = sndOut(a), t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain();
  s.buffer = tbNoiseBuf(a); s.loop = true; f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 9; l.frequency.value = 7; lg.gain.value = 420; l.connect(lg).connect(f.frequency);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .15); g.gain.setValueAtTime(.07, t + dur - .5); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t); l.start(t); s.stop(t + dur + .05); l.stop(t + dur + .05);
}
"""


def apply(s, r1):
    s = r1(s, "function tbBed() {", TOP.strip() + "\nfunction tbBed() {")
    a = s.index('function footEngine(')
    b = s.index('\nfunction ', a + 10)
    e = s[a:b]
    # temp objects for the donut pivot (front axle) and the smoke
    e = r1(e, "c: new T3.Vector3(0, .72, 0) };", "c: new T3.Vector3(0, .72, 0), Y: new T3.Vector3(0, 1, 0), pv: new T3.Vector3(.98, 0, 0), w: new T3.Vector3(), smoke: new T3.Color(0x9aa1b2) };")
    # the scoring shot: the shooter's car does a big side flip into the ball; a goal starts the celebration clock
    e = r1(e, "const ph = G.phase; if (ph === 'goal' && RL2.ph !== 'goal') rlBlast(G.cel ? G.cel.t : G.lastGoal || 'r'); RL2.ph = ph;",
           "const ph = G.phase; if (ph === 'goal' && RL2.ph !== 'goal') rlBlast(G.cel ? G.cel.t : G.lastGoal || 'r');\n"
           "    if (ph === 'shot' && RL2.ph !== 'shot' && G.attack && G.attack.p) { const sc = RL2.cars.find(c => c.p === G.attack.p); if (sc) { RL2.sc = sc; RL2.d0 = t; RL2.cut = true; sc.kick = t; sc.big = 1; sc.ft = 's'; sc.fs = Math.random() < .5 ? -1 : 1; rlWhoosh(.14) } }\n"
           "    if (ph === 'goal' && RL2.ph !== 'goal') RL2.gT = t; if (ph !== 'shot' && ph !== 'goal') RL2.sc = null; RL2.ph = ph;")
    e = r1(e, "if (m.R.hip.rotation.x < -.9 && t - u.kick > 1.1) { u.kick = t; const r = Math.random();",
           "if (m.R.hip.rotation.x < -.9 && t - u.kick > (u.big ? 2.4 : 1.1) && !(u === RL2.sc && ph === 'goal')) { u.kick = t; u.big = 0; const r = Math.random();")
    e = r1(e, "const kk = (t - u.kick) / TBF.D, fly = kk >= 0 && kk < 1;", "const kk = (t - u.kick) / (u.big ? 2 : TBF.D), fly = kk >= 0 && kk < 1;")
    e = r1(e, "y = 4 * 1.6 * kk * (1 - kk);", "y = 4 * (u.big ? 3.6 : 1.6) * kk * (1 - kk);")
    # the scorer does donuts instead of the flip party
    e = r1(e, "if (!fly && cel && u.air < .3) {", "if (!fly && cel && u.air < .3 && u !== RL2.sc) {")
    e = r1(e, "u.body.scale.set(1 + sq2 * .4, 1 - sq2, 1 + sq2 * .4);\n",
           "u.body.scale.set(1 + sq2 * .4, 1 - sq2, 1 + sq2 * .4);\n"
           "      // donuts: spin round the front axle, rear sliding out, tyre smoke and a screech\n"
           "      if (u === RL2.sc && ph === 'goal' && !fly && RL2.gT && t - RL2.gT > .45) { const k = t - RL2.gT - .45, w = Math.min(1, k / .6) * 6.2;\n"
           "        u.dn = (u.dn || 0) + w * Math.min(.05, Math.max(.001, t - (u.dt0 || t))); TBF.e.set(.07, 0, 0, 'ZYX'); u.body.quaternion.setFromAxisAngle(TBF.Y, u.dn).multiply(TBF.q.setFromEuler(TBF.e));\n"
           "        TBF.v.copy(TBF.pv).applyQuaternion(u.body.quaternion); u.body.position.set(TBF.pv.x - TBF.v.x, TBF.pv.y - TBF.v.y, TBF.pv.z - TBF.v.z); u.body.scale.set(1, 1, 1);\n"
           "        if (!u.skid) { u.skid = 1; try { tbSkid(3.2) } catch (e) {} }\n"
           "        u.root.updateMatrixWorld(true); for (const zz of [.8, -.8]) if (Math.random() < (opt.lite ? .3 : .75)) { TBF.w.set(-.92, .2, zz); u.body.localToWorld(TBF.w); rlPart(TBF.w.x, TBF.w.y + .3, TBF.w.z, rnd(-.7, .7), rnd(.6, 1.5), rnd(-.7, .7), TBF.smoke, rnd(.8, 1.4), rnd(1.6, 2.8), -1.1) } }\n"
           "      else { u.dn = 0; u.skid = 0 } u.dt0 = t;\n")
    # during the drone shot the other cars keep their distance from the scorer (no car drawn into another one)
    e = r1(e, "    // particles and the shock ring",
           "    if (RL2.sc && (ph === 'shot' || ph === 'goal')) { const s0 = RL2.sc.root.position; for (const u of RL2.cars) { if (u === RL2.sc) continue; const q = u.root.position, dx = q.x - s0.x, dz = q.z - s0.z, d = Math.hypot(dx, dz) || .01; if (d < 7.5) { const k = (7.5 - d) / d; q.x += dx * k; q.z += dz * k } } }\n    // particles and the shock ring")
    # the drone camera: close round the scoring car during the shot and the goal
    old = "    else if (G.phase === 'shot' && G.attack || (G.phase === 'goal' && t < G.until - 2.6)) {"
    e = r1(e, old,
           "    else if (sq.rl && RL2.sc && (G.phase === 'shot' || G.phase === 'goal')) { const f = RL2.sc.root.position, tt = performance.now() / 1000 - (RL2.d0 || 0), gl = G.phase === 'goal', k = Math.min(1, dt / Math.max(G.ts, .3) * 2.8);\n"
           "      const cy = RL2.sc.body.position.y * 1.35, an = RL2.sc.p.face + Math.PI * (gl ? .8 : 1.12) + tt * (gl ? .5 : .18), r = gl ? 10 : 9, h = gl ? 6 + Math.sin(tt * .9) * .8 : 6.6 + cy * .6;\n"
           "      V3.set(clamp(f.x + Math.sin(an) * r, -X + 1, X - 1), h, clamp(f.z + Math.cos(an) * r, -34, 34)); if (RL2.cut) camPos.copy(V3); else camPos.lerp(V3, k);\n"
           "      const bdx = B.x - f.x, bdz = B.z - f.z, bd = Math.hypot(bdx, bdz) || 1, lk = gl ? 0 : Math.min(3, bd) / bd; V3.set(f.x + bdx * lk, 1 + cy * .85, f.z + bdz * lk); if (RL2.cut) { camLook.copy(V3); RL2.cut = false } else camLook.lerp(V3, Math.min(1, k * 4)) }\n" + old)
    s = s[:a] + e + s[b:]
    return s

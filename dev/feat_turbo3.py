"""Turbo ball («كورة التيربو»), the teacher's asks of Dec 20 2026:
0. A goal is decided for every block of 7 answers in a row from each team (10 in the plain football match).
1. No penalties and no man of the match in turbo ball:
   * the once-per-team «VAR goal» (shown as a penalty kick) is not given in turbo ball, so every goal comes from the
     answers (blocks of ten); the plain football match keeps it;
   * no man-of-the-match ceremony in the arena, no award card for the teacher and none for the student.
2. No human crowd sounds in turbo ball: the arena crowd recording, the crowd cheer, the goal horn with applause and the
   synthesized crowd cheers / «aww» / applause are replaced by original synthesized sounds: an electronic arena beat
   that grows louder with the action, a goal blast with a rising siren, a synth fanfare and firework crackles, chime
   arpeggios for right answers, a falling «womp» for a goal against, and an end-of-match fanfare.
3. Car-soccer flips: a kick is a jump and then a dodge flip toward the ball (front flip, diagonal flip or side flip)
   that turns the car once round its own middle with a short lunge, then it lands on its wheels with a little
   suspension squash. High balls: the car jumps with its nose up, boosts and may air-roll, then turns back wheels-down
   before landing. Goal celebrations: jumps with backflips and barrel rolls instead of spinning in place."""

TOP = r"""
/* ======================= turbo ball: original synthesized sounds (no human crowd) ======================= */
const TBS = { last: 0, live: 0, nz: null };
function tbOn() { try { return !!(RACE.sq && RACE.sq.rl && RACE.sq.vis === 'foot') } catch (e) { return false } }
function tbNoiseBuf(a) { if (TBS.nz && TBS.nz.sampleRate === a.sampleRate) return TBS.nz; const n = a.sampleRate, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (TBS.nz = b) }
function tbTone(a, out, f, t, dur, vol, type = 'square', f2 = 0, cut = 0) {
  const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let n = o; if (cut) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); n = fl } n.connect(g).connect(out); o.start(t); o.stop(t + dur + .03);
}
function tbHit(a, out, t, dur, vol, type, f, q = 1) {
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = tbNoiseBuf(a); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * .5, dur + .02);
}
function tbSparkle(d = 1.4, v = 1) {                                            // firework crackles and pops
  const a = audio(); if (!a) return; const out = sndOut(a), t0 = a.currentTime;
  for (let k = 0; k < 3; k++) { const t = t0 + k * d / 3 + Math.random() * .1; tbTone(a, out, 160, t, .25, .16 * v, 'sine', 50); tbHit(a, out, t, .18, .12 * v, 'lowpass', 900) }
  for (let t = .05; t < d; t += .03 + Math.random() * .07) tbHit(a, out, t0 + t, .035, (.05 + Math.random() * .07) * v, 'highpass', 4000 + Math.random() * 3000, 2);
}
function tbCheer(d = 1.3, v = .3) {                                              // a right answer: rising chime arpeggio with a shimmer
  const a = audio(); if (!a) return; const now = performance.now(); if (now - TBS.last < 350) return; TBS.last = now;
  const out = sndOut(a), t = a.currentTime, k = Math.min(1.4, .6 + v * 2), big = d > 1.5;
  const notes = big ? [659, 784, 988, 1319, 1568] : [784, 988, 1319];
  notes.forEach((f, i) => { tbTone(a, out, f, t + i * .06, .35, .07 * k, 'triangle'); tbTone(a, out, f * 2, t + i * .06, .18, .02 * k, 'sine') });
  for (let i = 0; i < (big ? 10 : 5); i++) tbTone(a, out, 2400 + Math.random() * 2600, t + .05 + Math.random() * (big ? .7 : .4), .12, .02 * k, 'sine');
}
function tbAww() {                                                               // a goal against: a falling synth «womp»
  const a = audio(); if (!a) return; const out = sndOut(a), t = a.currentTime;
  tbTone(a, out, 330, t, .32, .08, 'sawtooth', 220, 1400); tbTone(a, out, 247, t + .3, .55, .08, 'sawtooth', 110, 900);
}
function tbGoal() {                                                              // goal: siren sweep, synth fanfare, fireworks
  const a = audio(); if (!a) return; const out = sndOut(a), t = a.currentTime;
  tbTone(a, out, 220, t, .7, .09, 'sawtooth', 1320, 2600); tbTone(a, out, 330, t + .05, .65, .05, 'square', 1760, 2200);
  [[523, .62], [659, .74], [784, .86], [1047, .98], [784, 1.16], [1047, 1.28]].forEach(([f, d]) => { tbTone(a, out, f, t + d, .16, .07, 'square', 0, 3200); tbTone(a, out, f / 2, t + d, .16, .05, 'sawtooth', 0, 1800) });
  [523, 659, 784, 1047].forEach(f => tbTone(a, out, f, t + 1.42, 1.3, .045, 'sawtooth', 0, 2400));
  setTimeout(() => tbSparkle(2.2, 1.1), 700);
}
function tbEnd() {                                                               // final horn: a short synth fanfare
  const a = audio(); if (!a) return; const out = sndOut(a), t = a.currentTime + .2;
  [[392, 0, .18], [523, .18, .18], [659, .36, .18], [784, .54, .5], [659, 1.04, .16], [784, 1.2, 1.1]].forEach(([f, d, l]) => { tbTone(a, out, f, t + d, l, .07, 'square', 0, 3000); tbTone(a, out, f / 2, t + d, l, .05, 'sawtooth', 0, 1600) });
  setTimeout(() => tbSparkle(1.8, .9), 1300);
}
function tbBed() {                                                               // the arena bed: an electronic beat; set() = intensity
  const a = audio(); if (!a) return null; const out = a.createGain(), fl = a.createBiquadFilter(); out.gain.value = 0; fl.type = 'lowpass'; fl.frequency.value = 900; fl.connect(out).connect(sndOut(a));
  const BPM = 124, st = 60 / BPM / 4, prog = [55, 43.65, 65.41, 49]; let step = 0, next = a.currentTime + .1, lv = .45, alive = true;
  const pad = [0, 1, 2].map(i => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.detune.value = (i - 1) * 9; g.gain.value = .018; o.connect(g).connect(fl); o.start(); return o });
  const tick = () => {
    if (!alive) return; const now = a.currentTime; if (next < now - .5) next = now + .05;
    while (next < now + .2) {
      const s16 = step % 16, bar = Math.floor(step / 16) % 4, root = prog[bar], t = next;
      if (s16 === 0) pad.forEach((o, i) => o.frequency.setTargetAtTime(root * [4, 6, 8][i], t, .08));
      if (!window.KMUTE) {
        if (s16 % 4 === 0) tbTone(a, fl, 150, t, .22, .5, 'sine', 42);                                   // kick
        if (s16 % 4 === 2) tbHit(a, fl, t, .045, .1 + lv * .08, 'highpass', 7000);                        // hat
        if (s16 % 2 === 0) tbTone(a, fl, root * (s16 % 8 === 6 ? 3 : 2), t, st * 1.7, .1, 'sawtooth', 0, 500 + lv * 900);  // bass
        if (lv > .7 && (s16 === 4 || s16 === 12)) tbHit(a, fl, t, .12, .12, 'bandpass', 1500, .8);       // clap-like snare when it is loud
        if (lv > .8 && s16 % 2 === 1) tbHit(a, fl, t, .03, .05, 'highpass', 9000);
      }
      next += st; step++;
    }
  };
  const iv = setInterval(tick, 50); tick();
  return {
    set(v, r = .5) { lv = Math.max(0, Math.min(1, v)); const t = a.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(.05 + lv * .17, t, r / 3); fl.frequency.setTargetAtTime(700 + lv * 3800, t, r / 3) },
    stop() { alive = false; clearInterval(iv); const t = a.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .15); setTimeout(() => { pad.forEach(o => { try { o.stop() } catch (e) {} }); try { out.disconnect() } catch (e) {} }, 800) }
  };
}
// while turbo ball is on, the shared crowd cheers / «aww» / applause become the synthesized sounds above
(() => {
  const c0 = FX.cheer, w0 = FX.aww, a0 = SFX.applause;
  FX.cheer = function (d, v) { if (tbOn()) return tbCheer(d, v); return c0.apply(this, arguments) };
  FX.aww = function () { if (tbOn()) return tbAww(); return w0.apply(this, arguments) };
  SFX.applause = function () { if (tbOn()) return tbSparkle(1.2, .8); return a0.apply(this, arguments) };
})();
"""

OLD_MOVE = """      if (m.R.hip.rotation.x < -.9 && t - u.kick > .9) u.kick = t;
      const ln = m.root.rotation.x, cel = Math.abs(m.AL.s.rotation.z) > .5 || Math.abs(m.AR.s.rotation.z) > .5;
      let y = 0, fl = 0, roll = 0;
      const kk = (t - u.kick) / .75; if (kk >= 0 && kk < 1) { y = Math.sin(kk * Math.PI) * 1.4; fl = -kk * Math.PI * 2 * (sp > 3 ? 1 : .25) }
      // aerial: jump up to meet a high ball that comes close
      const bh = Math.max(B.y, .22) + 1.03, nx = cx + fx * 2.1, nz = cz + fz * 2.1, near = Math.hypot(B.x - nx, B.z - nz);
      const wantAir = B.fl && bh > 3 && near < 6 && !(kk >= 0 && kk < 1) ? Math.min(bh - 1.6, 7) : 0;
      u.air += (wantAir - u.air) * Math.min(1, dt * (wantAir > u.air ? 5 : 3)); if (u.air > .3) { y = Math.max(y, u.air); fl = Math.max(fl, Math.min(.7, u.air * .15)); u.flame.visible = u.fl2.visible = true }
      if (!(kk >= 0 && kk < 1) && cel && u.air < .3) { const c = (t * 1.6 + p.i * .37) % 1; y = Math.max(0, Math.sin(c * Math.PI)) * 1.7; u.body.rotation.y = c * Math.PI * 2 } else u.body.rotation.y = 0;
      if (ln > .6) roll = Math.min(2.6, (ln - .6) * 3.2);
      else roll = Math.max(-.12, Math.min(.12, ((u.lx - p.x) * fz - (u.lz - p.z) * fx) * 2));
      u.body.position.y = y; u.body.rotation.z = fl; u.body.rotation.x = roll;
"""

NEW_MOVE = """      // a kick = a jump, then a dodge flip toward the ball (front, diagonal or side): one turn round the car's middle, back on the wheels
      if (m.R.hip.rotation.x < -.9 && t - u.kick > 1.1) { u.kick = t; const r = Math.random(); u.ft = sp < 1 || r < .5 ? 'f' : r < .8 ? 'd' : 's'; u.fs = Math.random() < .5 ? -1 : 1; if (t - (RL2.fw || 0) > .25) { RL2.fw = t; rlWhoosh(.07) } }
      const ln = m.root.rotation.x, cel = Math.abs(m.AL.s.rotation.z) > .5 || Math.abs(m.AR.s.rotation.z) > .5;
      let y = 0, pit = 0, roll = 0, ang = 0, dx = 0, dz = 0, sq2 = 0; TBF.ax.set(0, 0, -1);
      const kk = (t - u.kick) / TBF.D, fly = kk >= 0 && kk < 1;
      if (fly) {
        y = 4 * 1.6 * kk * (1 - kk);                                                     // one jump arc
        if (kk < .2) pit = kk / .2 * .16;                                                // first jump: the nose lifts a little
        else { const a = Math.min(1, (kk - .2) / .58), e = a < .5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2; ang = e * TBF.T; pit = .16 * (1 - a);
          if (u.ft === 's') TBF.ax.set(u.fs, 0, 0); else if (u.ft === 'd') TBF.ax.set(u.fs * .72, 0, -.7).normalize();
          const push = Math.sin(Math.min(1, (kk - .2) / .75) * Math.PI) * 1.4; dx = push * -TBF.ax.z; dz = push * TBF.ax.x }
      } else if (kk >= 1 && kk < 1.3) sq2 = Math.sin((kk - 1) / .3 * Math.PI) * .09;      // landing: the suspension squashes
      // aerial: jump with the nose up to meet a high ball, boost, maybe an air roll, then wheels down before landing
      const bh = Math.max(B.y, .22) + 1.03, nx = cx + fx * 2.1, nz = cz + fz * 2.1, near = Math.hypot(B.x - nx, B.z - nz);
      const wantAir = B.fl && bh > 3 && near < 6 && !fly ? Math.min(bh - 1.6, 7) : 0;
      u.air += (wantAir - u.air) * Math.min(1, dt * (wantAir > u.air ? 5 : 3)); u.ar = u.ar || 0;
      if (u.air > .3) { y = Math.max(y, u.air); pit = Math.max(pit, Math.min(.85, .2 + u.air * .12) * Math.min(1, wantAir ? 1 : u.air / 2)); u.flame.visible = u.fl2.visible = !!wantAir || u.air > 1.2 }
      if (wantAir && u.air > 1.6 && p.i % 2) u.ar += dt * 2.6; else { const k = Math.round(u.ar / TBF.T) * TBF.T; u.ar += (k - u.ar) * Math.min(1, dt * 5); if (Math.abs(k - u.ar) < .01) u.ar = 0 }
      // goal party: jumps with backflips and barrel rolls
      if (!fly && cel && u.air < .3) { const cc = t * .8 + p.i * .37, c = cc % 1, n = Math.floor(cc) + p.i, e = Math.max(0, Math.min(1, (c - .12) / .7)), ee = e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
        y = 4 * 1.9 * c * (1 - c); ang = ee * TBF.T; if (n % 3 === 0) TBF.ax.set(0, 0, 1); else TBF.ax.set(n % 3 === 1 ? 1 : -1, 0, 0); if (c > .92) sq2 = Math.sin((c - .92) / .08 * Math.PI) * .07 }
      if (ln > .6) roll = Math.min(2.6, (ln - .6) * 3.2);
      else roll = Math.max(-.12, Math.min(.12, ((u.lx - p.x) * fz - (u.lz - p.z) * fx) * 2));
      TBF.e.set(roll + u.ar, 0, pit, 'ZYX'); u.body.quaternion.setFromEuler(TBF.e); if (ang) { TBF.q.setFromAxisAngle(TBF.ax, ang); u.body.quaternion.multiply(TBF.q) }
      TBF.v.copy(TBF.c).applyQuaternion(u.body.quaternion);                             // spin round the car's middle, not its wheels
      u.body.position.set(TBF.c.x - TBF.v.x + dx, TBF.c.y - TBF.v.y + y - sq2 * .5, TBF.c.z - TBF.v.z + dz); u.body.scale.set(1 + sq2 * .4, 1 - sq2, 1 + sq2 * .4);
"""

TBF = "  const TBF = { D: 1.0, T: Math.PI * 2, ax: new T3.Vector3(), q: new T3.Quaternion(), e: new T3.Euler(), v: new T3.Vector3(), c: new T3.Vector3(0, .72, 0) };\n"


def apply(s, r1):
    # 1a) turbo ball: no VAR / penalty goal (goals only from the answers)
    # 1c) turbo ball: a goal for every block of 7 answers in a row (the plain football match keeps 10)
    s = r1(s, "const team = sq.team || {}, a = RACE.a || {}, end = sq.st === 'end', N = 10;", "const team = sq.team || {}, a = RACE.a || {}, end = sq.st === 'end', N = sq.rl ? 7 : 10;")
    s = r1(s, "for (const w of ['r', 'b']) if (!F.vd[w] && sz[w]", "for (const w of ['r', 'b']) if (!sq.rl && !F.vd[w] && sz[w]")
    # 1b) no man of the match: ceremony, teacher card, student card
    s = r1(s, "if (FB.g && FB.mm !== sq.id) {", "if (FB.g && FB.mm !== sq.id && !sq.rl) {")
    s = r1(s, "${(() => { const b = raceTotals(RACE.a).filter(x => x.pts > 0)[0]; return b ? `<div class=\"motm\">",
           "${sq.rl ? '' : (() => { const b = raceTotals(RACE.a).filter(x => x.pts > 0)[0]; return b ? `<div class=\"motm\">")
    s = r1(s, "const mm = raceTotals(RACE.a).filter(x => x.pts > 0)[0], mine = mm && mm.sid === S.sid ?",
           "const mm = raceTotals(RACE.a).filter(x => x.pts > 0)[0], mine = !sq.rl && mm && mm.sid === S.sid ?")
    # the students' welcome text: 7 answers and no penalty in turbo ball
    s = r1(s, "<p>كل إجابة صحيحة = هجمة لفريقك ⚽ وكل ١٠ إجابات متتالية من كل فريق:", "<p>كل إجابة صحيحة = هجمة لفريقك ${sq.rl ? '🚀' : '⚽'} وكل ${sq.rl ? '٧' : '١٠'} إجابات متتالية من كل فريق:")
    s = r1(s, "أول مرة للأسرع وبعدها بالتناوب ⚽<br>وكل فريق له ضربة جزاء ⚽ واحدة في وقت مفاجئ!</p>", "أول مرة للأسرع وبعدها بالتناوب ${sq.rl ? '🚀' : '⚽<br>وكل فريق له ضربة جزاء ⚽ واحدة في وقت مفاجئ!'}</p>")
    # 2) shared synthesized sounds (top level, after the recorded cheers are set up)
    s = r1(s, "/* ======================= STUDENT ======================= */", TOP.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # inside the football engine only
    a = s.index('function footEngine(')
    b = s.index('\nfunction ', a + 10)
    e = s[a:b]
    e = r1(e, "if (gl[t] > G.want[t] && tie.includes(gl[t] - 1))", "if (!sq.rl && gl[t] > G.want[t] && tie.includes(gl[t] - 1))")
    e = r1(e, "const bed = sndBed(sq.rl ? 'bb_arena' : 'stadium', 0);", "const bed = sq.rl ? tbBed() : sndBed('stadium', 0);")
    e = r1(e, "(sq.rl ? ['bb_three', 'bb_cheer'] : ['goal', 'kick']).forEach(sndLoad)", "(sq.rl ? [] : ['goal', 'kick']).forEach(sndLoad)")
    e = r1(e, "try { if (!sndPlay(sq.rl ? 'bb_three' : 'goal', .95, { fin: .1 })) { FX.cheer(3.2, .42); SFX.applause() } } catch (e) {}",
           "try { if (sq.rl) tbGoal(); else if (!sndPlay('goal', .95, { fin: .1 })) { FX.cheer(3.2, .42); SFX.applause() } } catch (e) {}")
    e = r1(e, "try { sndPlay('bb_cheer', .55) } catch (e) {}", "")
    e = r1(e, "banner(w === 'd' ? 'x' : w, 'نهاية المباراة', w === 'd' ? 'تعادل!' : `فاز ${TEAMS[w].n} ${gl.r} - ${gl.b}`); roar(.15, 5);",
           "banner(w === 'd' ? 'x' : w, 'نهاية المباراة', w === 'd' ? 'تعادل!' : `فاز ${TEAMS[w].n} ${gl.r} - ${gl.b}`); roar(.15, 5); if (sq.rl) try { tbEnd() } catch (e) {}")
    # 3) flips: only in the turbo-ball car code (rlSync2)
    i = e.index('  function rlSync2(dt) {')
    j = e.index('\n  }\n', i)
    body = e[i:j]
    body = r1(body, OLD_MOVE, NEW_MOVE)
    e = e[:i] + TBF + body + e[j:]
    s = s[:a] + e + s[b:]
    return s

"""Football, smoother and more natural motion:
- players turn gradually towards where they run (no instant snaps), accelerate and brake more softly;
- the ball carrier no longer gets random jitter every frame: he weaves on a smooth path;
- the ball glides to a new owner instead of jumping, is pushed a little ahead with each touch while dribbling,
  and passes/shots slow down along their flight like a real ball;
- phones draw every frame when they can (the half-rate mode now only kicks in on slow devices).
And the final result: the winner is decided with the same end-of-match counting as the score (including the last,
incomplete group of answers), so a late equaliser is never shown as a win."""


def apply(s, rep):
    s = rep(s, "tz = clamp(p.z * .9 + (Math.random() - .5), -20, 20);", "tz = clamp(p.z * .9 + Math.sin(t * .9 + p.i) * 1.6, -20, 20);")
    s = rep(s, "p.vx += ((d ? dx / d * v : 0) - p.vx) * Math.min(1, dt * 4); p.vz += ((d ? dz / d * v : 0) - p.vz) * Math.min(1, dt * 4);",
            "const ac = Math.min(1, dt * (v > Math.hypot(p.vx, p.vz) ? 2.6 : 3.4)); p.vx += ((d ? dx / d * v : 0) - p.vx) * ac; p.vz += ((d ? dz / d * v : 0) - p.vz) * ac;")
    s = rep(s, "if (s > .4) p.face = Math.atan2(p.vx, p.vz); else if (B.owner !== p) {",
            "if (s > .4) { const df = ((Math.atan2(p.vx, p.vz) - p.face) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; p.face += clamp(df, -dt * 7, dt * 7) } else if (B.owner !== p) {")
    s = rep(s, "const k = Math.min(1, f.t); B.x = f.x0 + (f.x1 - f.x0) * k; B.z = f.z0 + (f.z1 - f.z0) * k; B.y = .22 + Math.sin(k * Math.PI) * f.h;",
            "const k0 = Math.min(1, f.t), k = 1 - Math.pow(1 - k0, 1.45); B.x = f.x0 + (f.x1 - f.x0) * k; B.z = f.z0 + (f.z1 - f.z0) * k; B.y = .22 + Math.sin(k0 * Math.PI) * f.h; if (k0 >= 1) f.t = 1;")
    s = rep(s, "else if (B.owner) { const o = B.owner; B.x = o.x + Math.sin(o.face) * .55; B.z = o.z + Math.cos(o.face) * .55; B.y = .22 }",
            "else if (B.owner) { const o = B.owner, r = .5 + Math.max(0, Math.sin(o.m.ph)) * .35 * Math.min(1, Math.hypot(o.vx, o.vz) / 5), tx = o.x + Math.sin(o.face) * r, tz = o.z + Math.cos(o.face) * r, d = Math.hypot(tx - B.x, tz - B.z), k = d > 2 ? Math.min(1, dt * 7) : Math.min(1, dt * 18); B.x += (tx - B.x) * k; B.z += (tz - B.z) * k; B.y = .22 }")
    # phones: full frame rate unless the device is slow
    s = rep(s, "    if (opt.lite && (FR = (FR + 1) % 2)) return;                               // phones: 30 fps is enough\n",
            "    if (opt.lite && FR.slow && (FR.k = (FR.k + 1) % 2)) return;                 // slow phones only: half rate\n")
    s = rep(s, "    step(sdt); R.render(scene, cam);\n  }", "    const r0 = performance.now(); step(sdt); R.render(scene, cam); if (opt.lite) { FR.ema = FR.ema * .95 + (performance.now() - r0) * .05; if (!FR.slow && FR.ema > 13) FR.slow = true; else if (FR.slow && FR.ema < 6) FR.slow = false }\n  }")
    s = rep(s, "let raf = 0, alive = true, FR = 0, CR = 0;", "let raf = 0, alive = true, FR = { k: 0, ema: 8, slow: false }, CR = 0;")
    # the winner uses the end-of-match count (the last group of answers included), same as the score shown
    s = rep(s, "function footWin(sq) { const g = footGoals(sq, tugState(sq, RACE.a));", "function footWin(sq) { const g = footGoals({ ...sq, st: 'end' }, tugState(sq, RACE.a));")
    # the analysis panel sat far below the stadium (a leftover offset): it follows the stadium directly now
    s = rep(s, '.selbox{', '#raceT.tugon.fbon .an{top:auto}\n.selbox{')
    return s

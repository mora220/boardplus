"""Football: a referee, VAR and the man of the match.
- A referee in a yellow shirt and black shorts runs with the play (he never touches the ball), whistles every
  kick-off, goal and the final whistle, and points to the centre spot after a goal.
- When a goal is decided by the tie-break (both teams had the same share of right answers in the group of ten, so the
  team that finished first scores), play stops with the ball in the net, the camera goes to the referee, he jogs to
  the pitch-side VAR monitor, watches the replay, draws the TV-screen sign with both hands — and gives the goal.
- At the final whistle the best player of the match (most points) is crowned in the stadium in front of a «MAN OF THE
  MATCH» board whose background is the school's logo (public/car/manarat.png), holding a golden cup; the result card
  shows the same award. The student who wins it sees «أنت أفضل لاعب في المباراة!»."""

CSS = r"""
.motm{display:flex;align-items:center;gap:14px;padding:10px 16px;border-radius:16px;background:linear-gradient(135deg,#fff 0%,#fff6d6 100%);color:#1b1f45;box-shadow:0 14px 30px -14px rgba(0,0,0,.6);position:relative;overflow:hidden;max-width:min(520px,92vw)}
.motm::before{content:"";position:absolute;inset:0;background:url(car/manarat.png) center/58% no-repeat;opacity:.13}
.motm>*{position:relative}.motm .cup{font-size:40px}
.motm b{display:block;font:900 13px/1 var(--k-f1,inherit);letter-spacing:2px;color:#b8860b}
.motm strong{display:block;font:900 24px/1.2 var(--k-f1,inherit)}
.motm small{font-weight:700;color:#5b5f86}
.fb-var{position:absolute;left:50%;top:16%;translate:-50% 0;z-index:5;background:#111827;color:#fff;border:3px solid #38bdf8;border-radius:14px;padding:10px 22px;font:900 24px var(--k-f1,inherit);box-shadow:0 0 30px rgba(56,189,248,.6);animation:fbIn .3s ease-out;white-space:nowrap}
.fb-var small{display:block;font:700 15px var(--k-f1,inherit);color:#bae6fd;text-align:center}
"""

ENGINE_REF = r"""
  // the referee (yellow shirt, black shorts) and the pitch-side VAR monitor
  const REF = (() => { const m = makePlayer('r', false, 3), shirtC = new T3.Color(kit.r.shirt).convertSRGBToLinear().getHex(), shortC = new T3.Color(kit.r.shorts).convertSRGBToLinear().getHex();
    m.root.traverse(o => { if (!o.material || !o.material.color) return; const h = o.material.color.getHex(); if (h === shirtC) o.material.color.set(0xf2d40a).convertSRGBToLinear(); else if (h === shortC) o.material.color.set(0x111111) });
    const p = { t: 'x', role: 'ref', dir: 1, hx: 0, hz: 0, x: -6, z: 10, vx: 0, vz: 0, m, face: Math.PI, i: 99, ph: 0 }; P.push(p); return p })();
  const VARM = { x: -7, z: Z + 3.2 };
  { const g = new T3.Group(), dark = new T3.MeshStandardMaterial({ color: 0x1b1f2a, roughness: .5, metalness: .4 });
    const leg = new T3.Mesh(new T3.BoxGeometry(.12, 1.3, .12), dark); leg.position.y = .65; g.add(leg);
    const scr = new T3.Mesh(new T3.BoxGeometry(1.1, .7, .08), dark); scr.position.y = 1.55; g.add(scr);
    const vtex = cnv(256, 160, (x, w, h) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f8a34'); gr.addColorStop(1, '#1e5e23'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(150, 70, 8, 8); x.fillStyle = '#38bdf8'; x.font = "900 34px 'Baloo Bhaijaan 2', sans-serif"; x.fillText('VAR', 12, 40); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.strokeRect(150, 30, 100, 100) });
    const face = new T3.Mesh(new T3.PlaneGeometry(1, .6), new T3.MeshBasicMaterial({ map: vtex })); face.position.set(0, 1.55, -.045); face.rotation.y = Math.PI; g.add(face);
    const lab = new T3.Mesh(new T3.BoxGeometry(.6, .18, .05), new T3.MeshBasicMaterial({ color: 0x38bdf8 })); lab.position.set(0, 2.02, 0); g.add(lab);
    g.position.set(VARM.x, 0, VARM.z); g.traverse(o => { if (o.isMesh) o.castShadow = true }); scene.add(g) }
  function refTarget(p) {
    if (G.var) { const at = G.var.step === 'go' ? { x: VARM.x + .2, z: VARM.z - 1.1 } : { x: p.x, z: p.z }; return { x: at.x, z: at.z, sp: G.var.step === 'go' ? 7.5 : 0 } }
    if (G.phase === 'end') return { x: p.x, z: p.z, sp: 0 };
    const side = B.z > 0 ? -1 : 1; return { x: clamp(B.x * .82 - Math.sign(B.x || 1) * 6, -X + 8, X - 8), z: clamp(B.z * .55 + side * 9, -Z + 3, Z - 3), sp: 5.6 };
  }
  function refPose(p, m, t) {
    if (G.var && G.var.step === 'look') { p.face = Math.atan2(VARM.x - p.x, VARM.z - p.z); m.AL.s.rotation.set(-.3, 0, .3); m.AR.s.rotation.set(-.9, 0, -.2); m.AR.el.rotation.x = -1.2; return }
    if (G.var && G.var.step === 'sign') {                                   // the VAR sign: both hands draw a TV screen in the air
      p.face = Math.atan2(-p.x, -p.z) + Math.PI * 0; const k = ((t - G.var.st) / 1.6) % 1, q = k * 4, seg = Math.floor(q), f = q - seg;
      const pts = [[.25, -1.75], [1.0, -1.75], [1.0, -1.0], [.25, -1.0], [.25, -1.75]], a = pts[seg], b = pts[seg + 1], z = a[0] + (b[0] - a[0]) * f, x = a[1] + (b[1] - a[1]) * f;
      m.AL.s.rotation.set(x, 0, z); m.AR.s.rotation.set(x, 0, -z); m.AL.el.rotation.x = m.AR.el.rotation.x = -.15; return }
    if (G.refSig && t - G.refSig < 2.4) { m.AR.s.rotation.set(-1.45, 0, -.1); m.AR.el.rotation.x = 0; p.face = Math.atan2(-p.x, -p.z) }
  }
  function startVar(t, tz) {
    G.phase = 'var'; G.ts = 1; G.var = { t, tz, step: 'go', st: now() }; B.owner = null; B.fl = null; B.y = .5; B.x = oppGoalX(t) + (t === 'r' ? 1.4 : -1.4); B.z = tz;
    FX.whistle(.5); roar(.11, 3); footCom('الحكم يوقف اللعب… مراجعة VAR 🖥️');
    const d = document.createElement('div'); d.className = 'fb-var'; d.innerHTML = '🖥️ مراجعة VAR<small>تعادل في نسبة الإجابات الصحيحة… من أنهى أولًا؟</small>'; host.appendChild(d); G.var.el = d;
  }
  function varStep(t) {
    const v = G.var; if (!v || G.phase !== 'var') { if (v && v.el) v.el.remove(); if (G.phase !== 'var') G.var = null; return }
    if (v.step === 'go' && (Math.hypot(REF.x - VARM.x - .2, REF.z - VARM.z + 1.1) < .8 || t - v.st > 6)) { v.step = 'look'; v.st = t; footCom('الحكم يشاهد الإعادة على شاشة الـVAR…') }
    else if (v.step === 'look' && t - v.st > 2.8) { v.step = 'sign'; v.st = t; FX.whistle(.4); footCom(`القرار: هدف لـ${TEAMS[v.t].n}! أنهى إجاباته أسرع ⚡`); if (v.el) v.el.innerHTML = `✅ هدف لـ${TEAMS[v.t].n}<small>نفس النسبة… لكن ${TEAMS[v.t].n} أنهى العشر إجابات أسرع ⚡</small>` }
    else if (v.step === 'sign' && t - v.st > 2.2) { if (v.el) setTimeout(() => v.el.remove(), 1500); G.var = null; G.phase = 'play'; G.varOK = true; goal(v.t, v.tz) }
  }
"""

ENGINE_MOTM = r"""
    motm(name, t) {                                                            // the award ceremony in the stadium
      if (G.motm) return; G.motm = true;
      if (G.var) { if (G.var.el) G.var.el.remove(); G.var = null } host.querySelectorAll('.fb-var').forEach(e => e.remove()); G.phase = 'end';
      const tx = cnv(1024, 576, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h) });
      const draw = img => { const c = tx.image, x = c.getContext('2d'), w = c.width, h = c.height; const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#fff4cc'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        if (img) { x.globalAlpha = .16; const s = Math.min(w / img.width, h / img.height) * .95; x.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); x.globalAlpha = 1 }
        x.fillStyle = '#b8860b'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14);
        x.textAlign = 'center'; x.fillStyle = '#1b1f45'; x.font = "900 86px 'Baloo Bhaijaan 2', sans-serif"; x.fillText('MAN OF THE MATCH', w / 2, 150);
        x.fillStyle = '#b8860b'; x.font = "800 44px 'Baloo Bhaijaan 2', sans-serif"; x.fillText('أفضل لاعب في المباراة', w / 2, 225);
        x.fillStyle = TEAMS[t] ? TEAMS[t].c : '#1b1f45'; x.font = "900 96px 'Baloo Bhaijaan 2', sans-serif"; x.fillText(String(name).slice(0, 18), w / 2, 380);
        x.fillStyle = '#1b1f45'; x.font = "800 40px 'Baloo Bhaijaan 2', sans-serif"; x.fillText('🏆 ' + (TEAMS[t] ? TEAMS[t].n : ''), w / 2, 470); tx.needsUpdate = true };
      draw(null); const im = new Image(); im.onload = () => draw(im); im.src = 'car/manarat.png';
      const board = new T3.Group(), post = new T3.MeshStandardMaterial({ color: 0x2b2f38, metalness: .6, roughness: .4 });
      const pl = new T3.Mesh(new T3.PlaneGeometry(8, 4.5), new T3.MeshBasicMaterial({ map: tx })); pl.position.y = 3.4; board.add(pl);
      const fr = new T3.Mesh(new T3.BoxGeometry(8.3, 4.8, .15), post); fr.position.set(0, 3.4, -.1); board.add(fr);
      [-1, 1].forEach(k => { const p = new T3.Mesh(new T3.BoxGeometry(.18, 1.2, .18), post); p.position.set(k * 3.6, .6, -.1); board.add(p) });
      board.position.set(0, 0, -7); scene.add(board);
      const pl2 = P.find(p => p.t === t && p.role === 'fw') || P.find(p => p.t === t);
      if (pl2) { pl2.x = 0; pl2.z = -3.2; pl2.vx = pl2.vz = 0; pl2.face = 0; pl2.champ = true;
        const cup = new T3.Group(), gold = new T3.MeshStandardMaterial({ color: 0xffc83d, metalness: .95, roughness: .2 });
        const bowl = new T3.Mesh(new T3.LatheGeometry([[0, 0], [.1, .02], [.06, .12], [.05, .25], [.16, .32], [.2, .5], [.19, .62], [0, .6]].map(([a, b]) => new T3.Vector2(a, b)), 20), gold); cup.add(bowl);
        cup.position.set(0, 2.05, .1); pl2.m.root.add(cup); pl2.cup = cup }
      G.cer = { p: pl2, t0: now() }; banner(t, '🏅 MAN OF THE MATCH', name); try { FX.fanfare(); FX.cheer(3, .4) } catch (e) {} roar(.18, 5);
    },
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    # the referee + VAR, inside the engine
    s = rep(s, "  // ball\n  const ballTex", ENGINE_REF.strip('\n') + "\n  // ball\n  const ballTex")
    s = rep(s, "      let tx, tz, sp = 5.2;\n      if (G.phase === 'goal' && G.cel)", "      let tx, tz, sp = 5.2;\n      if (p.role === 'ref') { const r = refTarget(p); tx = r.x; tz = r.z; sp = r.sp }\n      else if (p.champ) { tx = p.x; tz = p.z; sp = 0 }\n      else if (G.phase === 'goal' && G.cel)")
    s = rep(s, "else if (G.phase === 'end') { tx = p.x; tz = p.z; sp = 0 }", "else if (G.phase === 'end' || G.phase === 'var') { tx = p.x; tz = p.z; sp = 0 }")
    s = rep(s, "      m.root.position.set(p.x, y, p.z); m.root.rotation.y = p.face; m.root.rotation.x = lean;",
            "      if (p.role === 'ref') { refPose(p, m, t); lean = Math.min(lean, .08); if (G.phase === 'end') y = 0 }\n"
            "      if (p.champ) { m.AL.s.rotation.set(-2.9, 0, .25); m.AR.s.rotation.set(-2.9, 0, -.25); m.AL.el.rotation.x = m.AR.el.rotation.x = 0; y = Math.abs(Math.sin(t * 4)) * .25; lean = 0; p.face = 0 }\n"
            "      m.root.position.set(p.x, y, p.z); m.root.rotation.y = p.face; m.root.rotation.x = lean;")
    s = rep(s, "for (const p of P) if (p.t !== o.t && p.role !== 'gk' && Math.hypot(", "for (const p of P) if (p.t !== o.t && p.role !== 'gk' && p.role !== 'ref' && Math.hypot(")
    s = rep(s, "  function goal(t, tz) {\n", "  function goal(t, tz) {\n    if (G.varQ && G.varQ[t] > 0 && !G.varOK && G.phase !== 'end') { G.varQ[t]--; return startVar(t, tz) } G.varOK = false;\n")
    s = rep(s, "    FX.whistle(.35); try { FX.cheer(3.2, .42)", "    FX.whistle(.6); G.refSig = now(); try { FX.cheer(3.2, .42)")
    s = rep(s, "  let step = function (dt) {\n    const t = now();\n", "  let step = function (dt) {\n    const t = now();\n    if (G.var) varStep(t);\n")
    s = rep(s, "    if (G.phase === 'shot' && G.attack || (G.phase === 'goal' && t < G.until - 2.6)) {",
            "    if (G.cer && G.cer.p) { const c = G.cer.p; camPos.lerp(V3.set(c.x + Math.sin(t * .25) * 3, 2.6, c.z + 9), Math.min(1, dt * 1.5)); camLook.lerp(V3.set(0, 2.3, -5), Math.min(1, dt * 2)) }\n"
            "    else if (G.phase === 'var') { camPos.lerp(V3.set(REF.x + 3.5, 2.5, REF.z - 5.5), Math.min(1, dt * 2)); camLook.lerp(V3.set((REF.x + VARM.x) / 2, 1.5, (REF.z + VARM.z) / 2), Math.min(1, dt * 3)) }\n"
            "    else if (G.phase === 'shot' && G.attack || (G.phase === 'goal' && t < G.until - 2.6)) {")
    s = rep(s, "setGoals(gl) { ['r', 'b'].forEach(t => { if (gl[t] > G.want[t])",
            "setGoals(gl) { ['r', 'b'].forEach(t => { const tie = (gl.tie || {})[t] || []; if (gl[t] > G.want[t] && tie.includes(gl[t] - 1)) { G.varQ = G.varQ || { r: 0, b: 0 }; G.varQ[t] = 1 } }); ['r', 'b'].forEach(t => { if (gl[t] > G.want[t])")
    s = rep(s, "G.hold && performance.now() - G.hold < 8000", "G.hold && performance.now() - G.hold < (G.var ? 16000 : 8000)")
    s = rep(s, "    done: () => G.phase === 'end',", ENGINE_MOTM.strip('\n') + "\n    done: () => G.phase === 'end',")
    # the goals: remember which ones the tie-break decided
    s = rep(s, "    out[w]++; if (c) { cnt[c] = (cnt[c] || 0) + 1; out.who[w].push(c) }", "    if (Math.abs(av.r - av.b) <= 1e-9) (out.tie = out.tie || { r: [], b: [] })[w].push(out[w]);\n    out[w]++; if (c) { cnt[c] = (cnt[c] || 0) + 1; out.who[w].push(c) }")
    # teacher: the ceremony before the result card, and the award on the card
    s = rep(s, "    const t0 = Date.now(), show = () => {\n      if (FB.g && !FB.g.done() && Date.now() - t0 < 14000) return setTimeout(show, 600);",
            "    const t0 = Date.now(), show = () => {\n      if (FB.g && !FB.g.done() && Date.now() - t0 < 14000) return setTimeout(show, 600);\n"
            "      if (FB.g && FB.mm !== sq.id) { const b = raceTotals(RACE.a).filter(x => x.pts > 0)[0]; FB.mm = sq.id; if (b && sq.team && sq.team[b.sid]) { FB.g.motm(names(b.sid), sq.team[b.sid]); return setTimeout(show, 7500) } }")
    s = rep(s, "        <div class=\"sc\" style=\"color:#141a33;direction:ltr;font-weight:900\">⚽ ${TEAMS.r.e} ${g.r} - ${g.b} ${TEAMS.b.e}</div>",
            "        <div class=\"sc\" style=\"color:#141a33;direction:ltr;font-weight:900\">⚽ ${TEAMS.r.e} ${g.r} - ${g.b} ${TEAMS.b.e}</div>\n"
            "        ${(() => { const b = raceTotals(RACE.a).filter(x => x.pts > 0)[0]; return b ? `<div class=\"motm\"><span class=\"cup\">🏅</span><div><b>MAN OF THE MATCH</b><strong style=\"color:${(TEAMS[team[b.sid]] || {}).c || '#1b1f45'}\">${esc(names(b.sid))}</strong><small>أفضل لاعب في المباراة · ${b.pts.toLocaleString()} نقطة</small></div></div>` : '' })()}")
    # the student who won it
    s = rep(s, "  if (tm === w) { setTimeout(() => { confetti(); FX.fanfare(); FX.cheer(2, .32) }, 200); return `<p class=\"tgres\">🏆 فاز فريقك ${g.r} - ${g.b}! ${TEAMS[w].e}</p>` }",
            "  if (tm === w) { setTimeout(() => { confetti(); FX.fanfare(); FX.cheer(2, .32) }, 200); return `<p class=\"tgres\">🏆 فاز فريقك ${g.r} - ${g.b}! ${TEAMS[w].e}</p>` + mine }")
    s = rep(s, "  if (w === 'd') return `<p class=\"tgres\">🤝 تعادل ${g.r} - ${g.b}! الفريقان أبطال</p>`;", "  const mm = raceTotals(RACE.a).filter(x => x.pts > 0)[0], mine = mm && mm.sid === S.sid ? '<div class=\"motm\" style=\"margin:8px auto\"><span class=\"cup\">🏅</span><div><b>MAN OF THE MATCH</b><strong>أنت أفضل لاعب في المباراة!</strong></div></div>' : '';\n  if (mine) setTimeout(() => { try { confetti(); FX.fanfare() } catch (e) {} }, 600);\n  if (w === 'd') return `<p class=\"tgres\">🤝 تعادل ${g.r} - ${g.b}! الفريقان أبطال</p>` + mine;")
    s = rep(s, "  return `<p class=\"tgres\">⚽ فاز ${TEAMS[w].n} ${g.r} - ${g.b} هالمرة</p><p>المباراة الجاية لفريقك!</p>`;", "  return `<p class=\"tgres\">⚽ فاز ${TEAMS[w].n} ${g.r} - ${g.b} هالمرة</p><p>المباراة الجاية لفريقك!</p>` + mine;")
    return s

"""VAR, closer to what you see on TV: a pitch-side review monitor on a stand with a hood and a lit «VAR» sign, and a
live screen. While the referee walks over and watches, the screen plays a broadcast-style replay of the goal (players
running, the ball going in, the moving playhead on a timeline, a ticking time code, a blinking «CHECKING»); when he
gives the decision it shows a green «GOAL ✓ هدف» banner. The leaderboard podium also becomes real 3D blocks (top and
side faces in perspective, gold, silver and bronze) like a competition podium."""

VARM = r"""  const VARM = { x: -7, z: Z + 3.2 };
  const VS = (() => {                                                          // the pitch-side VAR monitor
    const g = new T3.Group(), dark = new T3.MeshStandardMaterial({ color: 0x15181f, roughness: .45, metalness: .5 }), steel = new T3.MeshStandardMaterial({ color: 0x8a919c, roughness: .35, metalness: .8 });
    [0, 1].forEach(k => { const f = new T3.Mesh(new T3.BoxGeometry(1.1, .06, .12), dark); f.rotation.y = k * Math.PI / 2; f.position.y = .03; g.add(f) });
    const pole = new T3.Mesh(new T3.CylinderGeometry(.045, .055, 1.3, 10), steel); pole.position.y = .68; g.add(pole);
    const bez = new T3.Mesh(new T3.BoxGeometry(1.62, .98, .1), dark); bez.position.y = 1.72; g.add(bez);
    const hood = new T3.Mesh(new T3.BoxGeometry(1.7, .05, .34), dark); hood.position.set(0, 2.23, -.15); hood.rotation.x = -.12; g.add(hood);
    [-1, 1].forEach(k => { const s = new T3.Mesh(new T3.BoxGeometry(.04, .5, .32), dark); s.position.set(k * .83, 1.98, -.14); g.add(s) });
    const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const tex = new T3.CanvasTexture(c); tex.encoding = T3.sRGBEncoding; tex.anisotropy = R.capabilities.getMaxAnisotropy();
    const scr = new T3.Mesh(new T3.PlaneGeometry(1.5, .844), new T3.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 1.72, -.056); scr.rotation.y = Math.PI; g.add(scr);
    const sc = cnv(256, 80, (x, w, h) => { x.fillStyle = '#0b1220'; x.fillRect(0, 0, w, h); x.fillStyle = '#22d3ee'; x.font = "900 58px Arial Black, Arial"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VAR', w / 2, h / 2 + 3) });
    const sign = new T3.Mesh(new T3.BoxGeometry(.62, .2, .06), [dark, dark, dark, dark, new T3.MeshBasicMaterial({ map: sc, toneMapped: false }), new T3.MeshBasicMaterial({ map: sc, toneMapped: false })]); sign.position.y = 2.42; g.add(sign);
    g.position.set(VARM.x, 0, VARM.z); g.traverse(o => { if (o.isMesh) o.castShadow = true }); scene.add(g);
    const x = c.getContext('2d'), W = 1024, H = 576, F = (wt, s) => `${wt} ${s}px 'Baloo Bhaijaan 2', Arial, sans-serif`;
    let last = -1;
    function draw(t, mode, team) {                                            // mode: idle | check | goal
      if (Math.abs(t - last) < .08 && mode !== 'force') return; last = t;
      const k = mode === 'idle' ? 0 : (t % 4) / 4, gk = TEAMS[team] || TEAMS.r;
      x.fillStyle = '#070b16'; x.fillRect(0, 0, W, H);
      // replay viewport: broadcast angle of the box, players, the ball
      const vx = 18, vy = 64, vw = W - 36, vh = 400; x.save(); x.beginPath(); x.rect(vx, vy, vw, vh); x.clip();
      x.fillStyle = '#1d3b24'; x.fillRect(vx, vy, vw, vh); const hw = a => .36 + .34 * a;
      for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#2f8f3c' : '#37a046'; x.beginPath(); const a = i / 12, b = (i + 1) / 12; x.moveTo(vx + vw * (.5 - hw(a)), vy + vh * a); x.lineTo(vx + vw * (.5 + hw(a)), vy + vh * a); x.lineTo(vx + vw * (.5 + hw(b)), vy + vh * b); x.lineTo(vx + vw * (.5 - hw(b)), vy + vh * b); x.fill() }
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 4; x.strokeRect(vx + vw * .22, vy + 30, vw * .56, vh * .42); x.strokeRect(vx + vw * .38, vy + 30, vw * .24, vh * .16);
      x.fillStyle = '#e8e8e8'; x.fillRect(vx + vw * .42, vy + 4, vw * .16, 26); x.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 12; i++) x.fillRect(vx + vw * .42 + i * vw * .0135, vy + 4, 2, 26);
      const pl = (px, py, col, sz) => { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(px, py + sz * .9, sz * .7, sz * .25, 0, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(px - sz * .45, py - sz * 1.2, sz * .9, sz * 1.6, sz * .3) : x.rect(px - sz * .45, py - sz * 1.2, sz * .9, sz * 1.6); x.fill(); x.fillStyle = '#e9b48a'; x.beginPath(); x.arc(px, py - sz * 1.5, sz * .35, 0, 7); x.fill() };
      const opp = team === 'r' ? TEAMS.b.c : TEAMS.r.c, run = Math.min(1, k * 1.6);
      pl(vx + vw * (.62 - run * .06), vy + vh * (.62 - run * .2), opp, 26); pl(vx + vw * .36, vy + vh * .55, opp, 24); pl(vx + vw * .5, vy + 52, '#ffd23f', 18);
      pl(vx + vw * (.44 + run * .04), vy + vh * (.8 - run * .3), gk.c, 30); pl(vx + vw * .7, vy + vh * .78, gk.c, 30);
      const bt = Math.max(0, (k - .45) / .4), bx = vx + vw * (.47 + (.5 - .47) * Math.min(1, bt)), by = vy + vh * (.52 - .43 * Math.min(1, bt));
      x.fillStyle = '#fff'; x.beginPath(); x.arc(bt > 0 ? bx : vx + vw * (.45 + run * .04), bt > 0 ? by : vy + vh * (.83 - run * .3), 8, 0, 7); x.fill();
      if (mode !== 'idle') { x.strokeStyle = 'rgba(34,211,238,.9)'; x.lineWidth = 3; x.setLineDash([12, 8]); x.beginPath(); x.moveTo(vx + vw * .3, vy + vh * (.62 - run * .2)); x.lineTo(vx + vw * .72, vy + vh * (.62 - run * .2)); x.stroke(); x.setLineDash([]) }
      const vg = x.createRadialGradient(W / 2, vy + vh / 2, vh * .3, W / 2, vy + vh / 2, vw * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = vg; x.fillRect(vx, vy, vw, vh);
      x.restore();
      // top bar: VAR badge, REVIEW, time code, REC
      x.fillStyle = '#22d3ee'; x.fillRect(18, 12, 112, 42); x.fillStyle = '#04121a'; x.font = F(900, 32); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VAR', 74, 34);
      x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = F(800, 28); x.fillText('REVIEW · GOAL', 146, 34);
      const tc = 12 + k * 4; x.textAlign = 'right'; x.font = '700 26px monospace'; x.fillText(`00:${String(Math.floor(tc)).padStart(2, '0')}:${String(Math.floor((tc % 1) * 25)).padStart(2, '0')}`, W - 70, 34);
      if (Math.floor(t * 2) % 2 || mode === 'goal') { x.fillStyle = '#ff2d3d'; x.beginPath(); x.arc(W - 40, 33, 10, 0, 7); x.fill() }
      // timeline
      x.fillStyle = '#2a3142'; x.fillRect(18, 478, W - 36, 10); x.fillStyle = '#22d3ee'; x.fillRect(18, 478, (W - 36) * k, 10); x.fillStyle = '#ff2d3d'; x.fillRect(18 + (W - 36) * k - 3, 470, 6, 26);
      // status
      x.textAlign = 'center';
      if (mode === 'goal') { x.fillStyle = '#16a34a'; x.fillRect(0, 506, W, 70); x.fillStyle = '#fff'; x.font = F(900, 44); x.fillText(`GOAL ✓  هدف لـ${gk.n}`, W / 2, 543) }
      else if (mode === 'check') { x.fillStyle = Math.floor(t * 2.5) % 2 ? '#f59e0b' : '#b45309'; x.fillRect(0, 506, W, 70); x.fillStyle = '#111'; x.font = F(900, 40); x.fillText('CHECKING… · المراجعة: من أنهى أسرع؟', W / 2, 543) }
      else { x.fillStyle = '#111827'; x.fillRect(0, 506, W, 70); x.fillStyle = 'rgba(255,255,255,.7)'; x.font = F(800, 34); x.fillText('VIDEO ASSISTANT REFEREE', W / 2, 543) }
      tex.needsUpdate = true;
    }
    draw(0, 'force'); last = -1; draw(0, 'idle');
    return { draw };
  })();
"""


def apply(s, rep):
    i = s.index("  const VARM = { x: -7, z: Z + 3.2 };\n")
    j = s.index("  function refTarget(p) {", i)
    s = s[:i] + VARM + s[j:]
    # animate the screen during the review
    s = rep(s, "  function varStep(t) {\n    const v = G.var;", "  function varStep(t) {\n    const v = G.var; if (v) VS.draw(t, v.step === 'sign' ? 'goal' : 'check', v.t);")
    # 3D podium blocks
    s = rep(s, '<div class="blk"><b>${i + 1}</b></div></div>`', '<div class="blk"><span class="face"><b>${i + 1}</b></span><span class="top"></span><span class="sd l"></span><span class="sd r"></span></div></div>`')
    s = rep(s, '.selbox{', PODIUM.strip() + '\n.selbox{')
    return s


PODIUM = r"""
#lbView .podium.lbp{perspective:1100px;perspective-origin:50% -40%;transform-style:preserve-3d}
#lbView .lbp .pc{transform-style:preserve-3d}
#lbView .lbp .blk{overflow:visible;background:none!important;box-shadow:none;padding:0;transform-style:preserve-3d;--dp:clamp(46px,8vh,84px);border-radius:0}
#lbView .lbp .blk::after{display:none}
#lbView .lbp .blk .face{position:absolute;inset:0;display:flex;justify-content:center;align-items:flex-start;padding-top:14px;overflow:hidden;border-radius:4px 4px 2px 2px;background:var(--fc);box-shadow:inset 0 3px 0 rgba(255,255,255,.55),inset 0 -14px 24px rgba(0,0,0,.18);backface-visibility:hidden}
#lbView .lbp .blk .face::before{content:"";position:absolute;inset:10px;border:3px solid rgba(255,255,255,.35);border-radius:6px;pointer-events:none}
#lbView .lbp .blk .face::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.5) 45%,transparent 60%);translate:-120% 0}
#lbView .lbp.go .blk .face::after{animation:lbShine 1.1s ease-out both}
#lbView .lbp .blk .face b{position:relative;text-shadow:0 2px 0 rgba(255,255,255,.4),0 -2px 0 rgba(0,0,0,.25);color:rgba(255,255,255,.96)}
#lbView .lbp .blk .top{position:absolute;left:0;right:0;top:0;height:var(--dp);transform-origin:50% 0;transform:rotateX(-90deg);background:var(--tc);box-shadow:inset 0 0 30px rgba(255,255,255,.35)}
#lbView .lbp .blk .sd{position:absolute;top:0;bottom:0;width:var(--dp);background:var(--sc);backface-visibility:hidden}
#lbView .lbp .blk .sd.l{left:0;transform-origin:0 50%;transform:rotateY(90deg)}
#lbView .lbp .blk .sd.r{right:0;transform-origin:100% 50%;transform:rotateY(-90deg)}
#lbView .lbp .p1 .blk{--fc:linear-gradient(180deg,#ffe07a 0%,#f5b81c 45%,#c98a06 100%);--tc:linear-gradient(180deg,#fff1b8,#ffd54d);--sc:linear-gradient(180deg,#d99a0f,#9a6a00)}
#lbView .lbp .p2 .blk{--fc:linear-gradient(180deg,#f4f7fb 0%,#c9d3e0 50%,#97a5b9 100%);--tc:linear-gradient(180deg,#ffffff,#e4eaf2);--sc:linear-gradient(180deg,#a9b6c8,#75839a)}
#lbView .lbp .p3 .blk{--fc:linear-gradient(180deg,#f6c08e 0%,#d98a45 50%,#a85f22 100%);--tc:linear-gradient(180deg,#ffdcb9,#f2ac6c);--sc:linear-gradient(180deg,#bf7536,#86491a)}
#lbView .podium.lbp::after{content:"";position:absolute;left:4%;right:4%;bottom:-18px;height:36px;border-radius:50%;background:radial-gradient(closest-side,rgba(40,20,120,.35),transparent);transform:translateZ(-40px);pointer-events:none}
#lbView .podium.lbp{position:relative}
"""

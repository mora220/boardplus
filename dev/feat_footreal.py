"""Football, more realistic players:
- human proportions: a shaped torso (chest wider than the waist), shoulders, sleeves, thighs, knees and calves,
  socks pulled up, rounded boots in different colours, the shirt number on the back, a collar and cuffs;
- painted faces (drawn on a canvas like a portrait painter: shaded skin, almond eyes with iris and catch-light,
  brows, nose, lips, cheeks, stubble or a beard), a small 3D nose and ears, and several hair styles (short, fade,
  curly, quiff, buzz) with varied skin tones and hair colours, so every player looks different. They are generic
  players: no real footballers' faces and no club crests or sponsor logos;
- a real running cycle: stride length grows with speed, the knee folds as the leg swings through, arms swing
  against the legs with bent elbows, the upper body counter-rotates, the body leans with acceleration and banks into
  turns, a double bounce per stride, the head turns to follow the ball, and a proper kicking leg on passes and shots.
Phones keep a lighter player (fewer small parts) so the match stays smooth."""

PLAYER = r"""  function makePlayer(t, gk, i, noNum) {
    const ref = noNum === true, k = ref ? { shirt: 0xf5d50c, shorts: 0x111111, socks: 0x111111, trim: 0x111111 } : kit[t], hi = !opt.lite, seed = i * 7 + (t === 'b' ? 3 : t === 'r' ? 0 : 5);
    const shirt = mat(gk ? k.gk : k.shirt), shorts = mat(gk ? 0x1c1c28 : k.shorts), socks = mat(gk ? 0x1c1c28 : k.socks), trim = mat(gk ? 0x101010 : k.trim); if (hi) { shirt.map = kitTex(); shirt.roughness = .78; shorts.map = kitTex(true) }
    const skinHex = FSKIN[seed % FSKIN.length], hairHex = FHAIR[(seed * 3 + 1) % FHAIR.length], style = FSTYLE[(seed * 5 + 2) % FSTYLE.length];
    const skin = mat(skinHex); skin.emissive = new T3.Color(skinHex).convertSRGBToLinear().multiplyScalar(.08); const _u = 0, hairM = new T3.MeshStandardMaterial({ color: new T3.Color(hairHex).convertSRGBToLinear(), roughness: .9 }), boot = new T3.MeshStandardMaterial({ color: new T3.Color(ref ? 0x111111 : FBOOT[(seed + 2) % FBOOT.length]).convertSRGBToLinear(), roughness: .35, metalness: .15 });
    const glove = mat(t === 'r' ? 0xf5f5f5 : 0xb7f34a), part = (geo, m, x, y, z, sh) => { const o = new T3.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (sh !== false) o.castShadow = true; return o };
    const root = new T3.Group(); root.rotation.order = 'YXZ';
    // hips, shorts and legs
    const pel = new T3.Group(); pel.position.y = .98; root.add(pel);
    const shG = new T3.CylinderGeometry(.185, .2, .27, 14); const shM = part(shG, shorts, 0, -.07, 0); shM.scale.z = .74; pel.add(shM);
    const leg = side => {
      const hip = new T3.Group(); hip.position.set(.1 * side, -.04, 0); pel.add(hip);
      hip.add(cyl(.1, .094, .2, shorts)); const th = cyl(.088, .072, .29, skin); th.position.y = -.17; hip.add(th);
      const kn = new T3.Group(); kn.position.y = -.46; hip.add(kn);
      if (hi) kn.add(part(new T3.SphereGeometry(.068, 10, 8), skin, 0, .01, .012, false));
      const sh = cyl(.072, .05, .42, socks); sh.position.y = -.02; kn.add(sh); if (hi) { const band = part(new T3.TorusGeometry(.071, .011, 5, 14), trim, 0, -.05, 0, false); band.rotation.x = Math.PI / 2; kn.add(band); const sole = part(new T3.BoxGeometry(.1, .018, .25), soleM, 0, -.488, .045, false); kn.add(sole) }
      if (hi) { const cf = part(new T3.SphereGeometry(.07, 10, 8), socks, 0, -.14, -.02); cf.scale.set(1, 1.7, 1.05); kn.add(cf) }
      const bt = part(new T3.SphereGeometry(.07, 12, 8), boot, 0, -.455, .045); bt.scale.set(.95, .62, 1.9); kn.add(bt);
      return { hip, kn };
    };
    const L = leg(1), Rr = leg(-1);
    // upper body: twists against the hips while running
    const up = new T3.Group(); up.position.y = 1.0; root.add(up);
    const torsoG = new T3.LatheGeometry([[.001, -.02], [.165, -.02], [.172, .1], [.2, .28], [.214, .4], [.2, .5], [.13, .57], [.07, .6], [.001, .6]].map(([r, y]) => new T3.Vector2(r, y)), 18);
    const torso = part(torsoG, shirt); torso.scale.z = .64; up.add(torso); torso.scale.x = .94;
    if (hi) { const col = part(new T3.TorusGeometry(.068, .016, 6, 18), trim, 0, .585, 0, false); col.rotation.x = Math.PI / 2; col.scale.y = .8; up.add(col) }
    if (!noNum && hi) { const nm = new T3.Mesh(new T3.PlaneGeometry(.2, .2), new T3.MeshStandardMaterial({ map: numTex(FNUM[i % FNUM.length], k.trim || 0xffffff), transparent: true, roughness: .8, color: 0xfefefe })); nm.position.set(0, .34, -.142); nm.rotation.y = Math.PI; up.add(nm) }
    const arm = side => {
      const s = new T3.Group(); s.position.set(.215 * side, .49, 0); up.add(s);
      if (hi) { const dl = part(new T3.SphereGeometry(.062, 10, 8), shirt, -.012 * side, -.02, 0); dl.scale.set(.9, 1, .85); s.add(dl) }
      const sl = cyl(.07, .064, gk ? .3 : .15, shirt); s.add(sl);
      if (!gk && hi) { const cu = part(new T3.TorusGeometry(.063, .012, 5, 14), trim, 0, -.15, 0, false); cu.rotation.x = Math.PI / 2; s.add(cu) }
      if (!gk) { const ua = cyl(.054, .047, .17, skin); ua.position.y = -.13; s.add(ua) }
      const el = new T3.Group(); el.position.y = -.29; s.add(el);
      el.add(cyl(.047, .038, .25, gk ? shirt : skin));
      const hn = part(new T3.SphereGeometry(.045, 10, 8), gk ? glove : skin, 0, -.29, .005); hn.scale.set(.85, 1.25, .62); el.add(hn);
      return { s, el };
    };
    const AL = arm(1), AR = arm(-1);
    // neck and head
    up.add(cyl(.064, .072, .13, skin).translateY(.69));
    const hd = new T3.Group(); hd.position.y = .68; up.add(hd);
    const look = { beard: (seed % 5) === 1 || (seed % 7) === 3, iris: FIRIS[(seed * 11) % FIRIS.length], bald: style === 'buzz' };
    const head = part(new T3.SphereGeometry(.118, hi ? 30 : 18, hi ? 22 : 14), new T3.MeshStandardMaterial({ map: faceTex(skinHex, hairHex, look), roughness: .62, color: 0xfefefe, emissive: 0xffffff, emissiveMap: faceTex(skinHex, hairHex, look), emissiveIntensity: .08 }), 0, .1, 0); head.scale.set(.9, 1.1, .98); hd.add(head);
    if (hi) {
      [1, -1].forEach(sd => { const e = part(new T3.SphereGeometry(.03, 8, 6), skin, .104 * sd, .095, -.005, false); e.scale.set(.55, 1, .8); hd.add(e) });
      const ns = part(new T3.SphereGeometry(.015, 8, 6), skin, 0, .086, .107, false); ns.scale.set(.75, 1.5, .8); hd.add(ns);
    }
    if (ref && hi) {                                                    // referee: earpiece, badge, watch
      const blk = mat(0x0c0c0c); const ep = part(new T3.SphereGeometry(.022, 8, 6), blk, -.112, .095, .01, false); hd.add(ep);
      const wire = part(new T3.CylinderGeometry(.004, .004, .16, 4), blk, -.1, .0, -.01, false); wire.rotation.z = .3; hd.add(wire);
      const bd = part(new T3.PlaneGeometry(.075, .085), new T3.MeshStandardMaterial({ map: refBadge(), transparent: true, roughness: .6, color: 0xfefefe }), .085, .43, .128, false); bd.rotation.y = .3; up.add(bd);
      const wt = part(new T3.TorusGeometry(.04, .012, 6, 12), blk, 0, -.22, 0, false); wt.rotation.x = Math.PI / 2; AL.el.add(wt);
    }
    // hair
    const cap = (th, sx, y, z, rx) => { const h = part(new T3.SphereGeometry(.124, hi ? 22 : 14, 10, 0, Math.PI * 2, 0, Math.PI * th), hairM, 0, y, z || 0, false); h.scale.set(.92 * sx, 1.1, 1.02 * sx); h.rotation.x = rx || 0; hd.add(h); return h };
    if (style === 'short') cap(.5, 1, .112, -.006, -.32);
    else if (style === 'fade') cap(.36, .98, .118, -.004, -.25);
    else if (style === 'quiff') { cap(.44, .99, .112, -.006, -.3); const q = part(new T3.SphereGeometry(.07, 10, 8), hairM, 0, .215, .045, false); q.scale.set(1.25, .55, 1); hd.add(q) }
    else if (style === 'curly') { cap(.5, 1.03, .114, -.008, -.3); if (hi) for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2, rr = .065 + (j % 3) * .022; hd.add(part(new T3.SphereGeometry(.034, 7, 5), hairM, Math.cos(a) * rr, .205 + (j % 2) * .015, Math.sin(a) * rr - .01, false)) } }
    else if (style === 'long') { cap(.52, 1.02, .112, -.008, -.34); const bk = part(new T3.SphereGeometry(.11, 12, 8, Math.PI * .6, Math.PI * 1.8), hairM, 0, .06, -.035, false); bk.scale.set(.95, 1.15, .9); hd.add(bk) }
    scene.add(root); return { root, L, R: Rr, AL, AR, up, hd, pel, ph: Math.random() * 6 };
  }"""

HELPERS = r"""  // faces and kit details, painted on canvases
  const FSKIN = [0xf3bf94, 0xdc9f70, 0xc27e50, 0xa0663d, 0x80502e, 0x603a20, 0xf6c9a2, 0xcf9061, 0xe8ad80];
  const FHAIR = [0x18100b, 0x2a1910, 0x0d0d0d, 0x3f2716, 0x5c3c22, 0x1d1510, 0x8a6236, 0x0f0b09];
  const FSTYLE = ['short', 'fade', 'curly', 'quiff', 'buzz', 'short', 'fade', 'long'];
  const FBOOT = [0x1f8fff, 0xff5a1f, 0x151515, 0xf2f2f2, 0x9be15d, 0xff2d7a, 0xffd23f];
  const FIRIS = ['#4a2c17', '#3b2414', '#5a3a1e', '#2d1a0e', '#6b4a2b', '#3f6e8c', '#5c7a3a', '#3a2516'];
  const FNUM = [1, 2, 5, 4, 3, 6, 8, 10, 7, 9, 11];
  const css = h => '#' + new T3.Color(h).getHexString(), tint = (h, f, a) => { const c = new T3.Color(h); return `rgba(${Math.round(Math.min(255, c.r * 255 * f))},${Math.round(Math.min(255, c.g * 255 * f))},${Math.round(Math.min(255, c.b * 255 * f))},${a == null ? 1 : a})` };
  const faceMemo = new Map(), numMemo = new Map(), soleM = new T3.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .5 });
  let kitMemo = null, shortMemo = null, badgeMemo = null;
  function kitTex(shorts) {                                         // fabric: soft folds, darker side panels, a fine weave (multiplied by the kit colour)
    if (shorts ? shortMemo : kitMemo) return shorts ? shortMemo : kitMemo;
    const tx = cnv(256, 256, (x, w, h) => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
      if (!shorts) [.25, .75].forEach(u => { const g = x.createLinearGradient(w * (u - .09), 0, w * (u + .09), 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(w * (u - .09), 0, w * .18, h) });
      x.strokeStyle = 'rgba(0,0,0,.06)'; x.lineWidth = 6; for (let i = 0; i < 9; i++) { x.beginPath(); const y0 = 30 + i * 26; x.moveTo(0, y0); x.bezierCurveTo(w * .3, y0 + 10, w * .6, y0 - 12, w, y0 + 4); x.stroke() }
      x.fillStyle = 'rgba(0,0,0,.045)'; for (let y = 0; y < h; y += 3) x.fillRect(0, y, w, 1);
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    if (shorts) shortMemo = tx; else kitMemo = tx; return tx;
  }
  function refBadge() { if (badgeMemo) return badgeMemo; badgeMemo = cnv(64, 72, (x, w, h) => { x.fillStyle = '#111'; x.beginPath(); x.moveTo(4, 4); x.lineTo(w - 4, 4); x.lineTo(w - 4, h * .6); x.lineTo(w / 2, h - 4); x.lineTo(4, h * .6); x.closePath(); x.fill(); x.strokeStyle = '#f5d50c'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#f5d50c'; x.font = "900 22px Arial"; x.textAlign = 'center'; x.fillText('REF', w / 2, 38) }); return badgeMemo }
  function faceTex(skin, hair, o) {
    const key = [skin, hair, o.beard, o.iris, o.bald].join('|'); if (faceMemo.has(key)) return faceMemo.get(key);
    const tx = cnv(512, 256, (x, w, h) => {
      const cx = 128, ey = 126, blob = (X, Y, rx, ry, col, blur) => { x.save(); x.filter = blur ? `blur(${blur}px)` : 'none'; x.fillStyle = col; x.beginPath(); x.ellipse(X, Y, rx, ry, 0, 0, Math.PI * 2); x.fill(); x.restore() };
      x.fillStyle = css(skin); x.fillRect(0, 0, w, h);
      let g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, tint(skin, .7)); g.addColorStop(.28, tint(skin, .95)); g.addColorStop(.5, tint(skin, 1.05)); g.addColorStop(.72, tint(skin, .95)); g.addColorStop(1, tint(skin, .7)); x.fillStyle = g; x.fillRect(0, 0, 256, h);
      x.fillStyle = tint(skin, .72); x.fillRect(256, 0, 256, h);
      g = x.createLinearGradient(0, 180, 0, 256); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.6, tint(skin, .55, .45)); g.addColorStop(1, tint(skin, .45, .8)); x.fillStyle = g; x.fillRect(0, 180, 512, 76);
      // forehead light, brow shadow, eye sockets, cheeks
      blob(cx, 96, 52, 22, 'rgba(255,255,255,.08)', 10); blob(cx, 116, 58, 9, tint(skin, .7, .35), 5);
      [-1, 1].forEach(s => { blob(cx + s * 34, ey, 22, 11, tint(skin, .72, .35), 4); blob(cx + s * 44, 155, 20, 14, 'rgba(205,90,70,.13)', 8) });
      // hairline
      if (!o.bald) { x.fillStyle = css(hair); x.beginPath(); x.moveTo(0, 0); x.lineTo(512, 0); x.lineTo(512, 92); x.lineTo(cx + 70, 92); x.quadraticCurveTo(cx + 55, 70, cx, 76); x.quadraticCurveTo(cx - 55, 70, cx - 70, 92); x.lineTo(0, 92); x.fill(); x.save(); x.filter = 'blur(3px)'; x.strokeStyle = css(hair); x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 70, 92); x.quadraticCurveTo(cx - 55, 70, cx, 76); x.quadraticCurveTo(cx + 55, 70, cx + 70, 92); x.stroke(); x.restore() }
      else { x.save(); x.globalAlpha = .55; x.fillStyle = css(hair); x.beginPath(); x.moveTo(0, 0); x.lineTo(512, 0); x.lineTo(512, 96); x.lineTo(cx + 66, 96); x.quadraticCurveTo(cx, 70, cx - 66, 96); x.lineTo(0, 96); x.fill(); x.restore(); x.fillStyle = tint(hair, 1, .35); for (let j = 0; j < 900; j++) { const px = Math.random() * 512, py = Math.random() * 95; if (Math.abs(px - cx) < 60 && py > 72) continue; x.fillRect(px, py, 1.4, 1.4) } }
      // eyebrows
      x.strokeStyle = css(hair); x.lineCap = 'round';
      [-1, 1].forEach(s => { x.lineWidth = 6; x.beginPath(); x.moveTo(cx + s * 15, 113); x.quadraticCurveTo(cx + s * 34, 104, cx + s * 52, 110); x.stroke(); x.lineWidth = 3.5; x.beginPath(); x.moveTo(cx + s * 13, 115); x.lineTo(cx + s * 20, 112); x.stroke() });
      // eyes: almond, iris, pupil, catch-light, lids
      [-1, 1].forEach(s => {
        const X = cx + s * 34; x.save(); x.beginPath(); x.moveTo(X - 16, ey); x.quadraticCurveTo(X, ey - 10, X + 16, ey); x.quadraticCurveTo(X, ey + 8, X - 16, ey); x.closePath(); x.fillStyle = '#f3ede4'; x.fill(); x.clip();
        blob(X - s * 1, ey + .5, 7, 7, o.iris); blob(X - s * 1, ey + .5, 3, 3, '#0b0807'); blob(X - s * 1 + 2.5, ey - 2, 1.6, 1.6, 'rgba(255,255,255,.95)'); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(X - 17, ey - 10, 34, 5); x.restore();
        x.strokeStyle = 'rgba(25,15,10,.9)'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(X - 17, ey + 1); x.quadraticCurveTo(X, ey - 11, X + 17, ey); x.stroke();
        x.strokeStyle = tint(skin, .6, .6); x.lineWidth = 1.4; x.beginPath(); x.moveTo(X - 14, ey + 3); x.quadraticCurveTo(X, ey + 9, X + 14, ey + 2); x.stroke();
        x.strokeStyle = tint(skin, .75, .5); x.lineWidth = 1.2; x.beginPath(); x.moveTo(X - 13, ey - 9); x.quadraticCurveTo(X, ey - 15, X + 14, ey - 8); x.stroke();
      });
      // nose: bridge light, side shade, tip and nostrils
      blob(cx, 138, 5, 16, 'rgba(255,255,255,.12)', 3); blob(cx - 9, 142, 4, 14, tint(skin, .75, .35), 3); blob(cx, 158, 15, 6, tint(skin, .62, .45), 3);
      [-1, 1].forEach(s => blob(cx + s * 7, 157, 4, 2.5, 'rgba(40,20,15,.6)'));
      // mouth: lips and a calm smile
      x.fillStyle = tint(skin, .68, 1); x.beginPath(); x.moveTo(cx - 17, 178); x.quadraticCurveTo(cx - 6, 171, cx, 174); x.quadraticCurveTo(cx + 6, 171, cx + 17, 178); x.quadraticCurveTo(cx, 180, cx - 17, 178); x.fill();
      x.fillStyle = 'rgba(190,95,85,.55)'; x.beginPath(); x.moveTo(cx - 15, 179); x.quadraticCurveTo(cx, 190, cx + 15, 179); x.quadraticCurveTo(cx, 181, cx - 15, 179); x.fill();
      x.strokeStyle = 'rgba(45,20,15,.75)'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(cx - 17, 178); x.quadraticCurveTo(cx, 182, cx + 17, 177); x.stroke();
      blob(cx, 196, 16, 7, tint(skin, .7, .3), 4); blob(cx, 188, 10, 3, 'rgba(255,255,255,.1)', 2);
      // stubble or a beard
      x.save(); x.fillStyle = tint(hair, 1, o.beard ? .5 : .1); for (let j = 0; j < (o.beard ? 2600 : 900); j++) { const a = Math.random() * Math.PI, r = 30 + Math.random() * 42, px = cx + Math.cos(a) * r * 1.15, py = 168 + Math.sin(a) * r * .9; if (py > 166 && !(Math.abs(px - cx) < 15 && py > 171 && py < 186)) x.fillRect(px, py, 1.5, 1.5) } x.restore();
      if (o.beard) { x.strokeStyle = tint(hair, 1, .75); x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 16, 170); x.quadraticCurveTo(cx, 164, cx + 16, 170); x.stroke() }
    });
    faceMemo.set(key, tx); return tx;
  }
  function numTex(n, col) {
    const key = n + '|' + col; if (numMemo.has(key)) return numMemo.get(key);
    const tx = cnv(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.font = "900 92px 'Arial Black', Arial, sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.25)'; x.strokeText(String(n), w / 2, h / 2 + 4); x.fillStyle = css(col); x.fillText(String(n), w / 2, h / 2 + 4) });
    numMemo.set(key, tx); return tx;
  }
"""

POSE = r"""      // pose: a real running cycle
      const m = p.m, a = Math.min(1, s / 6.5), run = s > .18, stride = .75 + a * 1.25;
      p.ph += dt * (run ? s / stride * Math.PI : 0);
      const sn = Math.sin(p.ph), cs = Math.cos(p.ph), th = .2 + .75 * a;
      const legP = (Lg, sgn) => { const S = sn * sgn, C = cs * sgn; Lg.hip.rotation.x = run ? -S * th : 0; Lg.kn.rotation.x = run ? Math.max(0, C) * (.4 + 1.25 * a) + .1 + Math.max(0, -S) * .15 * a : .06 };
      legP(m.L, 1); legP(m.R, -1);
      const armA = run ? .25 + .7 * a : .05; m.AL.s.rotation.x = sn * armA; m.AR.s.rotation.x = -sn * armA; m.AL.el.rotation.x = m.AR.el.rotation.x = -(run ? .55 + .85 * a : .2);
      if (m.up) { m.up.rotation.y = sn * .16 * a; m.pel.rotation.y = -sn * .1 * a }
      if (p.kickT && t - p.kickT < .42) { const kk = (t - p.kickT) / .42, sw = Math.sin(kk * Math.PI); m.R.hip.rotation.x = .5 - kk * 2.1; m.R.kn.rotation.x = Math.max(0, 1.4 - kk * 2.6); m.AL.s.rotation.x = -.6 * sw; m.AR.s.rotation.x = .3 * sw }
      if (m.hd) { const want = clamp((((Math.atan2(bx - p.x, bz - p.z) - p.face) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI), -1, 1) - (m.up ? m.up.rotation.y : 0); m.hd.rotation.y += (want - m.hd.rotation.y) * Math.min(1, dt * 5) }
      const acc = (s - (p.ls || 0)) / Math.max(dt, .001); p.ls = s; p.acc = (p.acc || 0) + (clamp(acc, -8, 8) - (p.acc || 0)) * Math.min(1, dt * 4);
      const tr = p.fp == null ? 0 : ((((p.face - p.fp) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI) / Math.max(dt, .001); p.fp = p.face; p.bank = (p.bank || 0) + (clamp(-tr * .05 * a, -.22, .22) - (p.bank || 0)) * Math.min(1, dt * 5);
      let y = run ? Math.abs(sn) * .055 * a : 0, lean = .06 + .14 * a + clamp(p.acc * .025, -.1, .12);
"""


def apply(s, rep):
    import re
    i = s.index("  function makePlayer(t, gk, i) {")
    j = s.index("    scene.add(root); return { root, L, R: Rr, AL, AR, ph: Math.random() * 6 };\n  }", i) + len("    scene.add(root); return { root, L, R: Rr, AL, AR, ph: Math.random() * 6 };\n  }")
    s = s[:i] + HELPERS + PLAYER + s[j:]
    s = rep(s, "const kit = { r: { shirt: 0xe63946, shorts: 0xffffff, socks: 0xe63946, gk: 0xffd23f }, b: { shirt: 0x2f6fe0, shorts: 0x13204a, socks: 0x2f6fe0, gk: 0x22c55e } };",
            "const kit = { r: { shirt: 0xe63946, shorts: 0xffffff, socks: 0xe63946, gk: 0xffd23f, trim: 0xfdfdfd }, b: { shirt: 0x2f6fe0, shorts: 0x13204a, socks: 0x2f6fe0, gk: 0x22c55e, trim: 0xfdfdfd } };")
    a = s.index("      // pose\n      const m = p.m; p.ph += dt * (2 + s * 1.9);")
    b = s.index("      let y = Math.abs(Math.sin(p.ph)) * .06 * a, lean = .12 * a;\n", a) + len("      let y = Math.abs(Math.sin(p.ph)) * .06 * a, lean = .12 * a;\n")
    s = s[:a] + POSE + s[b:]
    s = rep(s, "      m.root.position.set(p.x, y, p.z); m.root.rotation.y = p.face; m.root.rotation.x = lean;\n    }",
            "      m.root.position.set(p.x, y, p.z); m.root.rotation.y = p.face; m.root.rotation.x = lean; if (!(p.role === 'gk' && p.dive) && G.phase === 'play') m.root.rotation.z = p.bank || 0;\n    }")
    k = s.index("    cam.position.copy(camPos); cam.lookAt(camLook);", s.index("function makePlayer(t, gk, i, noNum)"))
    s = s[:k] + "    cam.position.copy(camPos); cam.lookAt(camLook); if (window.__FBDBG) window.__FBDBG(cam, P, T3, typeof VS !== 'undefined' ? VS : null);" + s[k + len("    cam.position.copy(camPos); cam.lookAt(camLook);"):]
    s = rep(s, "function kick(to, dur, h, after) { B.fl = {", "function kick(to, dur, h, after) { if (B.owner) B.owner.kickT = now(); B.fl = {")
    s = rep(s, "const REF = (() => { const m = makePlayer('r', false, 3),", "const REF = (() => { const m = makePlayer('r', false, 3, true),")
    return s

"""Football: the ten outfield players of each team are the teacher's real player photos (public/fb/r1–r10 red,
b1–b10 blue), brought to life as cut-out puppets (Dec 2026). Each photo was cut offline (dev/fb_pup_meta.json) into body,
two arms, two thighs and two shins; the puppet always faces the camera, turns to face the way he runs, and every joint
follows the 3D player's own skeleton, so they run, kick, celebrate, slide and fall exactly like the 3D players did.
The goalkeepers and the referee stay 3D. While the photos load (or if they fail) the 3D players stay."""
import os
META = open(os.path.join(os.path.dirname(__file__), 'fb_pup_meta.json')).read()

CODE = r"""  /* ---------- photo puppets: the teacher's real players, cut into parts that follow the skeleton ---------- */
  const PUPM = __META__, PUP = { on: false, list: [] }, PTL = new T3.TextureLoader(), PSHG = new T3.CircleGeometry(.42, 18);
  const PSHM = new T3.MeshBasicMaterial({ color: 0x0a1a0a, transparent: true, opacity: .32, depthWrite: false });
  function mkPup(p, key) {
    const M = PUPM[key]; if (!M) return null; const [W, H, AW, AH, parts] = M, k = 1.86 / H;
    const tx = PTL.load(`fb/${key}.webp`, () => { pu.ready = true }); tx.encoding = T3.sRGBEncoding; tx.anisotropy = 4;
    const mat = new T3.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .35, side: T3.DoubleSide });
    const root = new T3.Group(), flip = new T3.Group(), lean = new T3.Group(); root.add(flip); flip.add(lean);
    // a part: a quad cut from the atlas, hung from its pivot
    const piece = (n, z) => { const [ax, ay, aw, ah, ox, oy, px, py] = parts[n], g = new T3.PlaneGeometry(aw * k, ah * k), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, (ax + u * aw) / AW, 1 - (ay + (1 - v) * ah) / AH) }
      const m = new T3.Mesh(g, mat); m.position.set((ox + aw / 2 - px) * k, -(oy + ah / 2 - py) * k, 0); const pv = new T3.Group(); pv.position.set((px - W / 2) * k, (H - py) * k, z); pv.add(m); pv.userData.p = [px, py]; return pv };
    const rel = (child, parent) => { const [cx, cy] = child.userData.p, [qx, qy] = parent.userData.p; child.position.set((cx - qx) * k, -(cy - qy) * k, child.position.z - parent.position.z) };
    // the near arm and leg in front of the body, the far ones behind (from the photo: the image-right side is the player's left)
    const body = piece('body', 0), aF = piece('armL', .02), aB = piece('armR', -.02), tF = piece('thL', .015), tB = piece('thR', -.015), sF = piece('shL', .015), sB = piece('shR', -.015);
    rel(sF, tF); rel(sB, tB); tF.add(sF); tB.add(sB);
    rel(aF, body); rel(aB, body); body.add(aF); body.add(aB);
    lean.add(body); lean.add(tF); lean.add(tB);
    const sh = new T3.Mesh(PSHG, PSHM); sh.rotation.x = -Math.PI / 2; sh.scale.set(1, .55, 1); sh.position.y = .02;
    scene.add(root); scene.add(sh);
    const pu = { p, root, flip, lean, body, aF, aB, tF, tB, sF, sB, sh, mat, ready: false, side: 1 }; return pu;
  }
  function pupSync() {
    if (!PUP.on) { PUP.on = true; P.forEach(p => { if ((p.t === 'r' || p.t === 'b') && p.role !== 'gk' && p.role !== 'ref' && p.i >= 1 && p.i <= 10) { const u = mkPup(p, p.t + p.i); if (u) PUP.list.push(u) } }) }
    const cr = cam.matrixWorld.elements;   // the camera's right vector is (cr[0], cr[2])
    for (const u of PUP.list) {
      const p = u.p, m = p.m; if (!u.ready) continue; if (m.root.visible) m.root.visible = false;
      u.root.visible = true; u.root.position.copy(m.root.position); u.root.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
      u.sh.position.set(p.x, .02, p.z);
      // which way he faces on screen: mirror the puppet (with a little hysteresis so it doesn't flicker)
      const fx = Math.sin(p.face), fz = Math.cos(p.face), d = fx * cr[0] + fz * cr[2]; if (d > .15) u.side = 1; else if (d < -.15) u.side = -1; u.flip.scale.x = u.side;
      // the skeleton's angles, turned into the cut-out's swings
      const L = m.L, R = m.R, swF = -(R.hip.rotation.x), swB = -(L.hip.rotation.x);
      u.tF.rotation.z = swF; u.tB.rotation.z = swB; u.sF.rotation.z = -R.kn.rotation.x; u.sB.rotation.z = -L.kn.rotation.x;
      const up = (a) => Math.abs(a.s.rotation.z) > .5 ? Math.abs(a.s.rotation.z) - .14 : 0;   // arms up only when celebrating
      u.aF.rotation.z = -m.AR.s.rotation.x * .55 + up(m.AR) * 1.05; u.aB.rotation.z = -m.AL.s.rotation.x * .55 - up(m.AL) * 1.05;
      const ln = m.root.rotation.x, bank = m.root.rotation.z || 0; u.lean.rotation.z = -ln * (ln > .6 ? 1 : .8); u.root.rotation.z = 0; u.lean.position.y = 0;
      u.body.rotation.z = (m.up ? -m.up.rotation.y * .25 : 0);
      if (ln > .6) { u.lean.position.y = -Math.min(.25, (ln - .6) * .3) }
    }
  }
"""


def apply(s, rep):
    s = rep(s, "  const FORM = [['gk', .015, 0],", CODE.replace('__META__', META) + "  const FORM = [['gk', .015, 0],")
    s = rep(s, "    ball.position.set(B.x, B.y, B.z); const bs = B.owner ?", "    try { pupSync() } catch (e) {}\n    ball.position.set(B.x, B.y, B.z); const bs = B.owner ?")
    return s

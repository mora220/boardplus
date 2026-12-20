"""Turbo ball («كورة التيربو»), the teacher's ask of Dec 20 2026 (evening), from a clip he sent:
1. A new car, an original design in the spirit of the clip (not a copy of any game's car): a short boxy hatchback
   with a flat roof, an upright tailgate, a short hood, square lights, a roof spoiler, wheel arches and big chunky
   wheels, in the team colour with a gold stripe.
2. The scoring move from the clip, an air dribble: the scorer launches off the floor, flies nose-up under the ball
   with its boost on and carries the ball up high towards the goal (touch by touch), air-rolls once under it, backs
   off and finishes with a side flip into the ball; after the goal it drops back to its place and does its donuts.
   The scoring shot goes higher and lasts longer in turbo ball so the move has room. The drone camera follows the car
   in the air, from behind.
Ordinary play keeps the jump-and-flip kicks."""

CAR = r"""
  function rlCar3(p) {                                                           // original boxy hatchback
    const T = T3, c = rlTeam(p.t), root = new T.Group(), g = new T.Group(); g.rotation.y = -Math.PI / 2; root.add(g); const body = new T.Group(); g.add(body);
    const paint = new T.MeshStandardMaterial({ color: rlc(c), roughness: .3, metalness: .5 }), dark = new T.MeshStandardMaterial({ color: rlc('#14182a'), roughness: .55, metalness: .35 });
    const gold = new T.MeshStandardMaterial({ color: rlc('#f2b631'), roughness: .3, metalness: .7 });
    const glass = new T.MeshStandardMaterial({ color: rlc('#0d1530'), roughness: .08, metalness: .8, emissive: rlc(c), emissiveIntensity: .1 });
    const shp = new T.Shape(); [[-1.38, .36], [1.4, .36], [1.5, .5], [1.48, .78], [.78, .9], [.4, 1.38], [-1.18, 1.42], [-1.38, 1.3], [-1.45, .72]].forEach(([x, y], i) => i ? shp.lineTo(x, y) : shp.moveTo(x, y)); shp.closePath();
    const eg = new T.ExtrudeGeometry(shp, { depth: 1.5, bevelEnabled: true, bevelThickness: .09, bevelSize: .08, bevelSegments: 3, curveSegments: 4 }); eg.translate(0, 0, -.75);
    body.add(new T.Mesh(eg, paint));
    const side = new T.Mesh(new T.BoxGeometry(1.42, .36, 1.72), glass); side.position.set(-.42, 1.1, 0); body.add(side);
    const ws = new T.Mesh(new T.BoxGeometry(.56, .05, 1.52), glass); ws.position.set(.6, 1.14, 0); ws.rotation.z = -1.0; body.add(ws);
    const rw = new T.Mesh(new T.BoxGeometry(.05, .34, 1.4), glass); rw.position.set(-1.43, 1.1, 0); body.add(rw);
    [-.86, .86].forEach(z => { const st = new T.Mesh(new T.BoxGeometry(2.6, .12, .03), gold); st.position.set(0, .62, z); body.add(st) });
    const roof = new T.Mesh(new T.BoxGeometry(1.3, .06, 1.36), dark); roof.position.set(-.4, 1.53, 0); body.add(roof);
    const sp = new T.Mesh(new T.BoxGeometry(.36, .06, 1.6), dark); sp.position.set(-1.3, 1.58, 0); sp.rotation.z = .12; body.add(sp);
    const bump = new T.Mesh(new T.BoxGeometry(.18, .26, 1.7), dark); bump.position.set(1.52, .46, 0); body.add(bump);
    const bump2 = bump.clone(); bump2.position.x = -1.5; body.add(bump2);
    [-.52, .52].forEach(z => { const hl = new T.Mesh(new T.BoxGeometry(.06, .16, .26), new T.MeshBasicMaterial({ color: 0xf6fbff, toneMapped: false })); hl.position.set(1.56, .68, z); body.add(hl);
      const tl = new T.Mesh(new T.BoxGeometry(.05, .14, .3), new T.MeshBasicMaterial({ color: 0xff2d55, toneMapped: false })); tl.position.set(-1.5, .92, z); body.add(tl) });
    const n = p.role === 'gk' ? 1 : (p.i % 11) + 1;
    const num = cnv(128, 128, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.fillStyle = c; x.font = "900 78px 'Baloo Bhaijaan 2', Tahoma"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 70) });
    const nm = new T.Mesh(new T.PlaneGeometry(.56, .56), new T.MeshBasicMaterial({ map: num, transparent: true })); nm.rotation.x = -Math.PI / 2; nm.position.set(-.4, 1.565, 0); body.add(nm);
    const tyre = new T.MeshStandardMaterial({ color: rlc('#101216'), roughness: .9 }), rim = new T.MeshStandardMaterial({ color: rlc('#f2b631'), roughness: .3, metalness: .75 });
    const wheels = []; [[1.0, .84], [1.0, -.84], [-.95, .84], [-.95, -.84]].forEach(([x, z]) => {
      const arch = new T.Mesh(new T.BoxGeometry(1.1, .5, .14), dark); arch.position.set(x, .78, z * 1.04); body.add(arch);
      const w = new T.Group(); w.position.set(x, .52, z);
      const ty = new T.Mesh(new T.CylinderGeometry(.54, .54, .46, 22), tyre); ty.rotation.x = Math.PI / 2; w.add(ty);
      const rm = new T.Mesh(new T.CylinderGeometry(.28, .28, .48, 8), rim); rm.rotation.x = Math.PI / 2; w.add(rm); body.add(w); wheels.push(w) });
    const ug = new T.Mesh(new T.PlaneGeometry(3.4, 2.1), new T.MeshBasicMaterial({ map: rlGlow, color: rlc(c), transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); ug.rotation.x = -Math.PI / 2; ug.position.y = .04; body.add(ug);
    const flameG = new T.ConeGeometry(.26, 1.6, 12);
    const flame = new T.Mesh(flameG, new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); flame.rotation.z = Math.PI / 2; flame.position.set(-2.3, .72, 0); flame.visible = false; body.add(flame);
    const fl2 = new T.Mesh(flameG, new T.MeshBasicMaterial({ color: rlc(c), transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fl2.scale.set(1.7, 1.2, 1.7); fl2.rotation.z = Math.PI / 2; fl2.position.set(-2.35, .72, 0); fl2.visible = false; body.add(fl2);
    if (!opt.lite) root.traverse(o => { if (o.isMesh && o !== ug && o !== flame && o !== fl2) o.castShadow = true });
    root.scale.setScalar(1.35); scene.add(root);
    return { p, root, body, wheels, flame, fl2, kick: -9, lx: p.x, lz: p.z, boost: false, air: 0 };
  }
"""

AIR = r"""
      // the scoring move: air dribble under the ball, an air roll, then a side flip into it
      if (u === RL2.sc && ph === 'shot' && B.fl) { const k = Math.min(1, B.fl.t), by = Math.max(B.y, .22) + 1.03, gx = B.fl.x1 - B.fl.x0, gz = B.fl.z1 - B.fl.z0, gd = Math.hypot(gx, gz) || 1, ux = gx / gd, uz = gz / gd;
        if (!u.ad0) u.ad0 = { x: u.root.position.x, z: u.root.position.z };
        let Cx = B.x - ux * 1.25, Cy = by - 2.45, Cz = B.z - uz * 1.25, pit = 1.15 + Math.sin(t * 9) * .08, rl = 0, an = 0;
        if (k < .12) { const e = k / .12, s = e * e * (3 - 2 * e); Cx = u.ad0.x + (Cx - u.ad0.x) * s; Cz = u.ad0.z + (Cz - u.ad0.z) * s; Cy = .97 + (Cy - .97) * s; pit = .25 + (pit - .25) * s }
        else if (k > .4 && k < .56) { const e = (k - .4) / .16; rl = (e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2) * TBF.T }
        else if (k >= .74 && k < .86) { const e = (k - .74) / .12; Cx -= ux * e * 1.3; Cz -= uz * e * 1.3; Cy -= e * .5; pit = 1.15 - e * .9 }
        else if (k >= .86) { const e = Math.min(1, (k - .86) / .12), ee = e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; Cx -= ux * (1.3 - e * 1.9); Cz -= uz * (1.3 - e * 1.9); Cy -= .5; pit = .25; an = ee * TBF.T }
        Cy = Math.max(.97, Cy);
        if (k > .14 && k < .74 && t - (u.tch || 0) > .55) { u.tch = t; try { rlBonk() } catch (e) {} }
        if (k >= .86 && !u.fw) { u.fw = 1; rlWhoosh(.12) }
        u.root.position.set(Cx, 0, Cz); u.root.rotation.y = Math.atan2(ux, uz);
        TBF.e.set(rl, 0, pit, 'ZYX'); u.body.quaternion.setFromEuler(TBF.e); if (an) { TBF.q.setFromAxisAngle(TBF.ax.set(u.fs || 1, 0, 0), an); u.body.quaternion.multiply(TBF.q) }
        TBF.v.copy(TBF.c).applyQuaternion(u.body.quaternion); u.body.position.set(TBF.c.x - TBF.v.x, Cy / 1.35 - TBF.v.y, TBF.c.z - TBF.v.z); u.body.scale.set(1, 1, 1);
        u.flame.visible = u.fl2.visible = k > .06 && k < .86; u.adC = { x: Cx, y: Cy, z: Cz } }
      else if (u === RL2.sc && ph === 'goal' && u.adC) {                       // after the goal: glide back down to its place
        if (!u.off) { u.off = { x: u.adC.x - u.root.position.x, y: u.adC.y - .97, z: u.adC.z - u.root.position.z, t } }
        const f = Math.exp(-(t - u.off.t) * 3.2); u.root.position.x += u.off.x * f; u.root.position.z += u.off.z * f; u.body.position.y += u.off.y * f / 1.35 }
      if (u === RL2.sc && ph !== 'shot' && ph !== 'goal') { u.ad0 = null; u.adC = null; u.off = null; u.fw = 0 }
"""


def apply(s, r1):
    a = s.index('function footEngine(')
    b = s.index('\nfunction ', a + 10)
    e = s[a:b]
    # 1) the new car
    e = r1(e, "  function rlSync2(dt) {", CAR + "  function rlSync2(dt) {")
    e = r1(e, "RL2.cars.push(rlCar2(p))", "RL2.cars.push(rlCar3(p))")
    # 2) the scoring shot: higher and longer in turbo ball, the scorer air-dribbles instead of the single side flip
    e = r1(e, "kick({ x: gx + p.dir * .9, z: tz }, .95, ty + .8, () => goal(p.t, tz));",
           "kick({ x: gx + p.dir * .9, z: tz }, sq.rl ? 1.35 : .95, sq.rl ? rnd(6.5, 8.5) : ty + .8, () => goal(p.t, tz));")
    e = r1(e, "sc.kick = t; sc.big = 1; sc.ft = 's'; sc.fs = Math.random() < .5 ? -1 : 1;",
           "sc.kick = -9; sc.big = 0; sc.fs = Math.random() < .5 ? -1 : 1; sc.ad0 = null; sc.adC = null; sc.off = null; sc.fw = 0;")
    e = r1(e, "!(u === RL2.sc && ph === 'goal')", "!(u === RL2.sc && (ph === 'goal' || ph === 'shot'))")
    e = r1(e, "      else { u.dn = 0; u.skid = 0 } u.dt0 = t;\n", "      else { u.dn = 0; u.skid = 0 } u.dt0 = t;\n" + AIR)
    # the drone: behind the car's own heading (it flies along the ball's path now)
    e = r1(e, "an = RL2.sc.p.face + Math.PI * (gl ? .8 : 1.12)", "an = RL2.sc.root.rotation.y + Math.PI * (gl ? .8 : 1.12)")
    e = r1(e, "r = gl ? 10 : 9, h = gl ? 6 + Math.sin(tt * .9) * .8 : 6.6 + cy * .6;", "r = gl ? 10 : 12, h = gl ? 6 + Math.sin(tt * .9) * .8 : 6 + cy * .7;")
    s = s[:a] + e + s[b:]
    return s

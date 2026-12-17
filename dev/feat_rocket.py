# Rocket League style: football with cars and a big ball.
# Same quiz rules as football (it IS a football match: vis 'foot' + rl:1); replaces the car-race button for everyone.

CODE = r'''
  /* ---------- rocket-league skin: every player becomes a car, the ball grows ---------- */
  const RLS = { on: false, list: [], big: null, pads: [] };
  function rlCar(p) {
    const team = p.role === 'gk' ? (p.t === 'r' ? 0xff8a1f : 0x18c2ff) : (p.t === 'r' ? 0xe8322c : 0x1f5fe0);
    const root = new T3.Group(), body = new T3.Group(); root.add(body);
    const paint = new T3.MeshStandardMaterial({ color: team, roughness: .32, metalness: .55 });
    const dark = new T3.MeshStandardMaterial({ color: 0x15171d, roughness: .6, metalness: .3 });
    const glass = new T3.MeshStandardMaterial({ color: 0x0d1626, roughness: .12, metalness: .8 });
    const ext = (pts, w) => { const s = new T3.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); const g = new T3.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2 }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); return g };
    const hull = new T3.Mesh(ext([[-1.7, .32], [-1.74, .86], [-.62, 1.02], [.95, .86], [1.78, .64], [1.84, .32]], 1.72), paint); hull.castShadow = !opt.lite; body.add(hull);
    const cab = new T3.Mesh(ext([[-.95, .9], [-.62, 1.34], [.22, 1.34], [.86, .9]], 1.5), glass); body.add(cab);
    const roof = new T3.Mesh(new T3.BoxGeometry(1.42, .08, .78), paint); roof.position.set(0, 1.4, .2); body.add(roof);
    const wing = new T3.Mesh(new T3.BoxGeometry(1.9, .07, .42), dark); wing.position.set(0, 1.28, -1.62); body.add(wing);
    [-.6, .6].forEach(x => { const s = new T3.Mesh(new T3.BoxGeometry(.08, .36, .18), dark); s.position.set(x, 1.06, -1.6); body.add(s) });
    const stripe = new T3.Mesh(new T3.BoxGeometry(.34, .02, 1.5), new T3.MeshStandardMaterial({ color: 0xffffff, roughness: .4 })); stripe.position.set(0, .93, 1.05); stripe.rotation.x = .22; body.add(stripe);
    const lamp = new T3.MeshBasicMaterial({ color: 0xfff6c8 }); [-.6, .6].forEach(x => { const l = new T3.Mesh(new T3.BoxGeometry(.36, .1, .05), lamp); l.position.set(x, .6, 1.9); body.add(l) });
    const tail = new T3.MeshBasicMaterial({ color: 0xff2a2a }); [-.62, .62].forEach(x => { const l = new T3.Mesh(new T3.BoxGeometry(.4, .1, .05), tail); l.position.set(x, .7, -1.8); body.add(l) });
    const wheels = [], WG = new T3.CylinderGeometry(.44, .44, .38, 20), HG = new T3.CylinderGeometry(.24, .24, .4, 12), hub = new T3.MeshStandardMaterial({ color: 0xc9ced8, roughness: .3, metalness: .8 });
    [[-.98, 1.12], [.98, 1.12], [-.98, -1.12], [.98, -1.12]].forEach(([x, z]) => { const g = new T3.Group(); g.position.set(x, .44, z); const w = new T3.Mesh(WG, dark); w.rotation.z = Math.PI / 2; const h = new T3.Mesh(HG, hub); h.rotation.z = Math.PI / 2; g.add(w, h); body.add(g); wheels.push(g) });
    // boost flame
    const fl = new T3.Group(); fl.position.set(0, .62, -1.86); body.add(fl);
    const fo = new T3.Mesh(new T3.ConeGeometry(.3, 1.6, 12, 1, true), new T3.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: .8, blending: T3.AdditiveBlending, depthWrite: false })); fo.rotation.x = -Math.PI / 2; fo.position.z = -.8;
    const fi = new T3.Mesh(new T3.ConeGeometry(.16, 1, 10, 1, true), new T3.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false })); fi.rotation.x = -Math.PI / 2; fi.position.z = -.5;
    fl.add(fo, fi);
    // team underglow
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const x = gc.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); const c = new T3.Color(team); g.addColorStop(0, `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},.75)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64) }
    const glow = new T3.Mesh(new T3.PlaneGeometry(3.4, 4.6), new T3.MeshBasicMaterial({ map: new T3.CanvasTexture(gc), transparent: true, blending: T3.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = .03;
    root.add(glow); scene.add(root);
    return { p, root, body, wheels, fl, kick: -9, spin: 0, hop: 0, lx: p.x, lz: p.z };
  }
  function rlSync(dt) {
    if (!RLS.on) {
      RLS.on = true;
      P.forEach(p => { if (p.role === 'ref') { p.m.root.visible = false; return } if (p.t === 'r' || p.t === 'b') RLS.list.push(rlCar(p)) });
      // the big ball
      const bt = ball.material.map; RLS.big = new T3.Mesh(new T3.SphereGeometry(.95, 32, 22), new T3.MeshStandardMaterial({ map: bt, roughness: .35, metalness: .15, emissive: 0x223355, emissiveIntensity: .25 })); RLS.big.castShadow = !opt.lite; scene.add(RLS.big);
      // boost pads
      [[-40, -27], [40, -27], [-40, 27], [40, 27], [0, -29], [0, 29], [-20, 0], [20, 0]].forEach(([x, z], i) => {
        const pad = new T3.Mesh(new T3.CylinderGeometry(i < 4 ? 1.5 : .9, i < 4 ? 1.7 : 1.05, .12, 24), new T3.MeshBasicMaterial({ color: 0xff7a00, toneMapped: false }));
        pad.position.set(x, .06, z); scene.add(pad);
        const orb = new T3.Mesh(new T3.SphereGeometry(i < 4 ? .55 : .32, 16, 12), new T3.MeshBasicMaterial({ color: 0xffb020, toneMapped: false, transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false })); orb.position.set(x, .9, z); scene.add(orb); RLS.pads.push(orb) });
    }
    const t = performance.now() / 1000;
    ball.visible = false;
    if (RLS.big) { RLS.big.position.set(B.x, Math.max(B.y, .22) + .73, B.z); RLS.big.quaternion.copy(ball.quaternion) }
    RLS.pads.forEach((o, i) => { o.position.y = .9 + Math.sin(t * 2.4 + i) * .18; o.rotation.y = t })
    for (const u of RLS.list) {
      const p = u.p, m = p.m; if (m.root.visible) m.root.visible = false;
      const fx = Math.sin(p.face), fz = Math.cos(p.face), sp = Math.hypot(p.vx || 0, p.vz || 0);
      // the car's nose sits just behind the ball the player dribbles
      u.root.position.set(p.x - fx * 2.05, 0, p.z - fz * 2.05); u.root.rotation.y = p.face;
      u.wheels.forEach((w, i) => { w.rotation.x += sp * dt / .44; if (i < 2) w.rotation.y = 0 });
      const boost = sp > 5.2 || (G.phase === 'goal' && sp > 2);
      u.fl.visible = boost; if (boost) { const k = .8 + Math.random() * .45; u.fl.scale.set(1, 1, k * Math.min(1.5, sp / 6)) }
      // kick = a jump with a front flip into the ball
      if (m.R.hip.rotation.x < -.9 && t - u.kick > .9) u.kick = t;
      const ln = m.root.rotation.x, cel = Math.abs(m.AL.s.rotation.z) > .5 || Math.abs(m.AR.s.rotation.z) > .5;
      let y = 0, rx = 0, rz = 0;
      const kk = (t - u.kick) / .75; if (kk >= 0 && kk < 1) { y = Math.sin(kk * Math.PI) * 1.3; rx = kk * Math.PI * 2 * (sp > 3 ? 1 : .25) }
      else if (cel) { const c = (t * 1.6 + p.i * .37) % 1; y = Math.max(0, Math.sin(c * Math.PI)) * 1.6; u.body.rotation.y = c * Math.PI * 2 }
      else u.body.rotation.y = 0;
      if (ln > .6) rz = Math.min(2.6, (ln - .6) * 3.2);            // knocked down = rolled on its side
      else rz = -Math.max(-.12, Math.min(.12, ((u.lx - p.x) * fz - (u.lz - p.z) * fx) * 2));
      u.body.position.y = y; u.body.rotation.x = rx; u.body.rotation.z = rz;
      u.lx = p.x; u.lz = p.z;
    }
  }
'''


def apply(s, r1):
    # 1) the old car-race button becomes the Rocket League match, for everyone
    s = r1(s, '''<button class="btn" id="qCar" title="سباق سيارات: كل طالب يقود سيارته، الإجابة الصحيحة تقدّمه والخطأ يضيف ثوانٍ لوقته">🏎️ <span>سباق سيارات</span></button>''',
           '''<button class="btn" id="qCar" title="روكيت ليق: فريقان بالسيارات والكرة العملاقة، بنفس قواعد مباراة كرة القدم">🚀 <span>روكيت ليق</span></button>''')
    s = r1(s, "$('#qCar').onclick = () => startRace(null, 'car');", "$('#qCar').onclick = () => startRace(null, 'rl');")
    # 2) 'rl' is a football match with rl:1
    s = r1(s, "mode: mode === 'foot' || mode === 'bask'", "mode: mode === 'foot' || mode === 'rl' || mode === 'bask'")
    s = r1(s, "vis: mode === 'foot' ? 'foot'", "rl: mode === 'rl' ? 1 : 0, vis: mode === 'foot' || mode === 'rl' ? 'foot'")
    s = r1(s, "team: mode === 'tug' || mode === 'foot' ||", "team: mode === 'tug' || mode === 'foot' || mode === 'rl' ||")
    # 3) the skin inside the football engine
    s = r1(s, "  const FORM = [['gk', .015, 0],", CODE + "  const FORM = [['gk', .015, 0],")
    s = r1(s, "try { pupSync() } catch (e) {}", "try { if (!sq.rl) pupSync() } catch (e) {}")
    s = r1(s, "ball.rotation.x += bs * dt / .22 * .6; ball.rotation.z += bs * dt * .3;",
           "ball.rotation.x += bs * dt / .22 * .6; ball.rotation.z += bs * dt * .3; if (sq.rl) try { rlSync(dt) } catch (e) { console.error(e) }")
    # 4) wording for students
    s = r1(s, "<h1>⚽ مباراة كرة قدم!</h1>", "<h1>${sq.rl ? '🚀 روكيت ليق!' : '⚽ مباراة كرة قدم!'}</h1>")
    s = r1(s, "fbv ? '⚽ تمريرة ناجحة!'", "fbv ? (RACE.sq.rl ? '🚀 نيترو! تمريرة ناجحة' : '⚽ تمريرة ناجحة!')")
    return s

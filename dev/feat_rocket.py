# Rocket League style: football with cars and a big ball.
# Same quiz rules as football (it IS a football match: vis 'foot' + rl:1); replaces the car-race button for everyone.

CODE = r'''
  /* ---------- rocket-league skin: every player becomes a car, the ball grows ---------- */
  const RLS = { on: false, list: [], big: null, pads: [] };
  // car + ball copied from Mawhiba Test's rocket football (kid/arena.js): same shape and same size
  const rlCol = h => new T3.Color(h).convertSRGBToLinear();
  const rlMat = (c, r = .6, m = 0, o = {}) => new T3.MeshStandardMaterial(Object.assign({ color: rlCol(c), roughness: r, metalness: m }, o));
  const rlTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return t };
  const RLW = { wheelG: new T3.CylinderGeometry(.42, .42, .34, 18), wheelM: rlMat('#111318', .8), rimM: rlMat('#d1d5db', .3, .8), glassM2: rlMat('#0b1220', .15, .6), flameG: new T3.ConeGeometry(.28, 1.4, 12) };
  function rlCar(p) {
    const T = T3, c = TEAMS[p.t].c, root = new T.Group(), g = new T.Group(); g.rotation.y = -Math.PI / 2; root.add(g); const body = new T.Group(); g.add(body);
    const bm = rlMat(c, .3, .5), dk = rlMat('#1f2937', .5, .4);
    const ch = new T.Mesh(new T.BoxGeometry(2.4, .5, 1.35), bm); ch.position.y = .62; body.add(ch);
    const nose = new T.Mesh(new T.BoxGeometry(.7, .32, 1.3), bm); nose.position.set(1.25, .52, 0); nose.rotation.z = -.25; body.add(nose);
    const cab = new T.Mesh(new T.BoxGeometry(1.05, .42, 1.1), RLW.glassM2); cab.position.set(-.15, 1.05, 0); body.add(cab);
    const roof = new T.Mesh(new T.BoxGeometry(.9, .08, 1.12), bm); roof.position.set(-.2, 1.28, 0); body.add(roof);
    const sp = new T.Mesh(new T.BoxGeometry(.3, .07, 1.5), dk); sp.position.set(-1.2, 1.18, 0); body.add(sp);
    [-.5, .5].forEach(z => { const st = new T.Mesh(new T.BoxGeometry(.08, .32, .08), dk); st.position.set(-1.15, 1, z); body.add(st) });
    [-.45, .45].forEach(z => { const hl = new T.Mesh(new T.BoxGeometry(.06, .12, .28), new T.MeshBasicMaterial({ color: '#fff8d0' })); hl.position.set(1.52, .6, z); body.add(hl); const tl = new T.Mesh(new T.BoxGeometry(.06, .1, .3), new T.MeshBasicMaterial({ color: '#ff2d2d' })); tl.position.set(-1.21, .7, z); body.add(tl) });
    const n = p.role === 'gk' ? 1 : (p.i % 11) + 1;
    const num = rlTex(128, 128, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.fillStyle = c; x.font = '900 76px Tahoma'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 70) });
    const nm = new T.Mesh(new T.PlaneGeometry(.5, .5), new T.MeshBasicMaterial({ map: num, transparent: true })); nm.rotation.x = -Math.PI / 2; nm.position.set(-.2, 1.33, 0); body.add(nm);
    const wheels = []; [[.85, .7], [.85, -.7], [-.8, .7], [-.8, -.7]].forEach(([x, z]) => { const w = new T.Group(); w.position.set(x, .42, z); const ty = new T.Mesh(RLW.wheelG, RLW.wheelM); ty.rotation.x = Math.PI / 2; w.add(ty); const rm = new T.Mesh(new T.CylinderGeometry(.22, .22, .36, 10), RLW.rimM); rm.rotation.x = Math.PI / 2; w.add(rm); body.add(w); wheels.push(w) });
    const flame = new T.Mesh(RLW.flameG, new T.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })); flame.rotation.z = Math.PI / 2; flame.position.set(-1.9, .7, 0); flame.visible = false; body.add(flame);
    const fl2 = new T.Mesh(RLW.flameG, new T.MeshBasicMaterial({ color: '#4cc9f0', transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false })); fl2.scale.set(.6, .7, .6); fl2.rotation.z = Math.PI / 2; fl2.position.set(-1.7, .7, 0); fl2.visible = false; body.add(fl2);
    if (!opt.lite) root.traverse(o => { if (o.isMesh) o.castShadow = true });
    scene.add(root);
    return { p, root, body, wheels, flame, fl2, kick: -9, lx: p.x, lz: p.z };
  }
  function rlSync(dt) {
    if (!RLS.on) {
      RLS.on = true;
      P.forEach(p => { if (p.role === 'ref') { p.m.root.visible = false; return } if (p.t === 'r' || p.t === 'b') RLS.list.push(rlCar(p)) });
      // the big ball
      const ballTex = rlTex(1024, 512, (x, w, h) => { x.fillStyle = '#c9ced6'; x.fillRect(0, 0, w, h); const r = 34; x.strokeStyle = '#6b7280'; x.lineWidth = 5; for (let row = -1; row < h / (r * 1.5) + 1; row++) for (let c = -1; c < w / (r * 1.73) + 1; c++) { const cx = c * r * 1.732 + (row % 2) * r * .866, cy = row * r * 1.5; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) } x.closePath(); x.stroke() } x.fillStyle = '#ff8a1f'; x.fillRect(0, h / 2 - 14, w, 28); x.fillStyle = '#ffd08a'; x.fillRect(0, h / 2 - 4, w, 8) });
      RLS.big = new T3.Mesh(new T3.SphereGeometry(1.25, 40, 28), new T3.MeshStandardMaterial({ map: ballTex, roughness: .45, metalness: .35, emissive: rlCol('#ff8a1f'), emissiveIntensity: .08 })); RLS.big.castShadow = !opt.lite; scene.add(RLS.big);
      // boost pads
      [[-40, -27], [40, -27], [-40, 27], [40, 27], [0, -29], [0, 29], [-20, 0], [20, 0]].forEach(([x, z], i) => {
        const pad = new T3.Mesh(new T3.CylinderGeometry(i < 4 ? 1.5 : .9, i < 4 ? 1.7 : 1.05, .12, 24), new T3.MeshBasicMaterial({ color: 0xff7a00, toneMapped: false }));
        pad.position.set(x, .06, z); scene.add(pad);
        const orb = new T3.Mesh(new T3.SphereGeometry(i < 4 ? .55 : .32, 16, 12), new T3.MeshBasicMaterial({ color: 0xffb020, toneMapped: false, transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false })); orb.position.set(x, .9, z); scene.add(orb); RLS.pads.push(orb) });
    }
    const t = performance.now() / 1000;
    ball.visible = false;
    if (RLS.big) { RLS.big.position.set(B.x, Math.max(B.y, .22) + 1.03, B.z); RLS.big.quaternion.copy(ball.quaternion) }
    RLS.pads.forEach((o, i) => { o.position.y = .9 + Math.sin(t * 2.4 + i) * .18; o.rotation.y = t })
    for (const u of RLS.list) {
      const p = u.p, m = p.m; if (m.root.visible) m.root.visible = false;
      const fx = Math.sin(p.face), fz = Math.cos(p.face), sp = Math.hypot(p.vx || 0, p.vz || 0);
      // the car's nose sits just behind the ball the player dribbles
      u.root.position.set(p.x - fx * 2.45, 0, p.z - fz * 2.45); u.root.rotation.y = p.face;
      u.wheels.forEach(w => { w.rotation.z -= sp * dt / .42 });
      const boost = sp > 5.2 || (G.phase === 'goal' && sp > 2);
      u.flame.visible = u.fl2.visible = boost; if (boost) { u.flame.scale.set(1, .7 + Math.random() * .9, 1); u.fl2.scale.set(.6, .5 + Math.random() * .5, .6) }
      // kick = a jump with a front flip into the ball
      if (m.R.hip.rotation.x < -.9 && t - u.kick > .9) u.kick = t;
      const ln = m.root.rotation.x, cel = Math.abs(m.AL.s.rotation.z) > .5 || Math.abs(m.AR.s.rotation.z) > .5;
      let y = 0, fl = 0, roll = 0;
      const kk = (t - u.kick) / .75; if (kk >= 0 && kk < 1) { y = Math.sin(kk * Math.PI) * 1.3; fl = -kk * Math.PI * 2 * (sp > 3 ? 1 : .25) }
      if (!(kk >= 0 && kk < 1) && cel) { const c = (t * 1.6 + p.i * .37) % 1; y = Math.max(0, Math.sin(c * Math.PI)) * 1.6; u.body.rotation.y = c * Math.PI * 2 } else u.body.rotation.y = 0;
      if (ln > .6) roll = Math.min(2.6, (ln - .6) * 3.2);            // knocked down = rolled on its side
      else roll = Math.max(-.12, Math.min(.12, ((u.lx - p.x) * fz - (u.lz - p.z) * fx) * 2));
      u.body.position.y = y; u.body.rotation.z = fl; u.body.rotation.x = roll;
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

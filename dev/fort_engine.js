function ftEngine(host, sq, opt = {}) {
  /* تحدي الجزيرة: جزيرة استوائية فيها أشجار وصخور وصناديق وحصنين وبرج في النص، فريقين (الأخضر والأزرق) بلبس بينت بول حقيقي
     (قميص بأكمام، صديري، بنطلون كارجو، جوانتي، بوت، نضارة حماية) وكل واحد معاه مسدس ألوان. كل إجابة صحيحة = طلقة ألوان على لاعب الفريق التاني
     اللي فريقك بيلوّنه (التلوين بيزيد: ١/٣ ثم ٢/٣)، والإجابة التالتة تكمّل تلوينه بالكامل = نقطة للفريق. اللاعب اللي اتلوّن بالكامل يرفع إيده
     ويروح محطة الغسيل عند حصن فريقه، يغسل اللون ويرجع. الفريق المتقدّم بيرفع علمه على البرج، والعاصفة البنفسجية بتضيق مع الأسئلة. */
  const T3 = THREE, lite = !!opt.lite, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now() / 1000;
  const R = new T3.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  R.setPixelRatio(lite ? 1 : Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap; host.prepend(R.domElement);
  const scene = new T3.Scene(); scene.fog = new T3.Fog(0xbfe3ff, 70, 170);
  const cam = new T3.PerspectiveCamera(42, 16 / 9, .1, 500);
  const col = h => new T3.Color(h).convertSRGBToLinear();
  const mat = (c, r = .7, m = 0) => new T3.MeshStandardMaterial({ color: col(c), roughness: r, metalness: m });
  const TM = { r: typeof FT_G !== 'undefined' ? FT_G : TEAMS.r, b: TEAMS.b };   // the island's teams: green and blue (no red: it must never look like blood)
  const KIT = { r: { j: TM.r.c, s: '#2b2f3a', tr: '#ffffff', no: '#ffffff' }, b: { j: TM.b.c, s: '#2b2f3a', tr: '#ffffff', no: '#ffffff' } };
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } return t };
  const IR = 22;   // island radius

  /* ---------- sky, sea, island ---------- */
  const skyTex = canvasTex(64, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f7fe0'); g.addColorStop(.45, '#8fd0ff'); g.addColorStop(.5, '#d9f1ff'); g.addColorStop(1, '#d9f1ff'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  scene.add(new T3.Mesh(new T3.SphereGeometry(240, 32, 16), new T3.MeshBasicMaterial({ map: skyTex, side: T3.BackSide, fog: false, depthWrite: false })));
  const cloudTex = canvasTex(256, 128, (x) => { for (let i = 0; i < 18; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const cx = 40 + Math.random() * 176, cy = 50 + Math.random() * 40, r = 18 + Math.random() * 26; x.save(); x.translate(cx, cy); x.scale(r, r * .7); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore() } });
  const clouds = []; for (let i = 0; i < (lite ? 5 : 12); i++) { const c = new T3.Sprite(new T3.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: rnd(.6, .95) })); c.scale.set(rnd(30, 60), rnd(12, 22), 1); const a = rnd(0, 6.28), r = rnd(90, 170); c.position.set(Math.cos(a) * r, rnd(35, 70), Math.sin(a) * r); scene.add(c); clouds.push(c) }
  const seaTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#1c8fd6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(255,255,255,${Math.random() * .25})`; x.lineWidth = 1.5; const y = Math.random() * h, x0 = Math.random() * w; x.beginPath(); x.moveTo(x0, y); x.quadraticCurveTo(x0 + 8, y - 3, x0 + 16, y); x.stroke() } }, [40, 40]);
  const sea = new T3.Mesh(new T3.CircleGeometry(400, 48), new T3.MeshStandardMaterial({ map: seaTex, roughness: .25, metalness: .1, color: col('#ffffff') })); sea.rotation.x = -Math.PI / 2; sea.position.y = -.35; scene.add(sea);
  const sand = new T3.Mesh(new T3.CircleGeometry(IR + 4.5, 64), mat('#f2d9a0', .95)); sand.rotation.x = -Math.PI / 2; sand.position.y = -.12; sand.receiveShadow = true; scene.add(sand);
  const grassTex = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#5cb84a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '30,90,20' : '170,230,120'},${Math.random() * .18})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 4) } for (let i = 0; i < 30; i++) { x.fillStyle = 'rgba(120,180,70,.25)'; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, 30 + Math.random() * 80, 20 + Math.random() * 50, Math.random() * 3, 0, 7); x.fill() } });
  const grass = new T3.Mesh(new T3.CircleGeometry(IR, 64), new T3.MeshStandardMaterial({ map: grassTex, roughness: .95 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  scene.add(new T3.HemisphereLight(0xdff2ff, 0x5c8a3a, .7));
  const sun = new T3.DirectionalLight(0xfff3dc, 1.35); sun.position.set(-20, 34, 18); sun.castShadow = !lite; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -.0005; scene.add(sun);

  /* ---------- props: trees, rocks, crates, the two forts and the tower ---------- */
  const COVER = [];   // circles the players walk around
  const tree = (x, z, s = 1) => { const g = new T3.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); const tk = new T3.Mesh(new T3.CylinderGeometry(.18, .26, 1.6, 7), mat('#7a5232', .9)); tk.position.y = .8; tk.castShadow = !lite; g.add(tk);
    const lm = mat(['#3f9b3a', '#4caf50', '#2e8b57'][(Math.random() * 3) | 0], .85); for (let i = 0; i < 3; i++) { const c = new T3.Mesh(new T3.ConeGeometry(1.1 - i * .25, 1.4, 8), lm); c.position.y = 1.9 + i * .7; c.castShadow = !lite; g.add(c) } scene.add(g); COVER.push({ x, z, r: .9 * s }) };
  const palm = (x, z) => { const g = new T3.Group(); g.position.set(x, 0, z); let y = 0; for (let i = 0; i < 6; i++) { const s = new T3.Mesh(new T3.CylinderGeometry(.16, .2, .6, 7), mat('#a07a4a', .9)); s.position.set(i * .06, y + .3, 0); s.rotation.z = -.05 * i; s.castShadow = !lite; g.add(s); y += .58 }
    const lm = mat('#3fae4a', .8); for (let i = 0; i < 6; i++) { const l = new T3.Mesh(new T3.ConeGeometry(.28, 2.2, 4), lm); l.position.set(.36, y + .1, 0); l.rotation.set(0, i * 1.05, 1.9); l.translateY(1); g.add(l) } scene.add(g); COVER.push({ x, z, r: .5 }) };
  const rock = (x, z, s) => { const m = new T3.Mesh(new T3.DodecahedronGeometry(s, 0), mat('#9aa3ad', .95)); m.position.set(x, s * .5, z); m.rotation.set(rnd(0, 3), rnd(0, 3), 0); m.castShadow = m.receiveShadow = !lite; scene.add(m); COVER.push({ x, z, r: s }) };
  const crateTex = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#c58a4a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8a5a2a'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.beginPath(); x.moveTo(8, 8); x.lineTo(w - 8, h - 8); x.stroke(); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(80,40,10,.15)'; x.fillRect(0, i * 22, w, 2) } });
  const crate = (x, z, s = 1.1, ry = 0) => { const m = new T3.Mesh(new T3.BoxGeometry(s, s, s), new T3.MeshStandardMaterial({ map: crateTex, roughness: .8 })); m.position.set(x, s / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = !lite; scene.add(m); COVER.push({ x, z, r: s * .75 }) };
  const fort = (t, x) => { const g = new T3.Group(); g.position.set(x, 0, 0); const c = TM[t].c; const wm = mat('#e8e2d4', .8), cm = mat(c, .6);
    const base = new T3.Mesh(new T3.BoxGeometry(4.2, 2.6, 4.2), wm); base.position.y = 1.3; base.castShadow = base.receiveShadow = !lite; g.add(base);
    for (let i = 0; i < 4; i++) { const tw = new T3.Mesh(new T3.CylinderGeometry(.55, .6, 3.6, 10), wm); tw.position.set(i % 2 ? 2.1 : -2.1, 1.8, i < 2 ? 2.1 : -2.1); tw.castShadow = !lite; g.add(tw); const rf = new T3.Mesh(new T3.ConeGeometry(.75, 1.1, 10), cm); rf.position.set(tw.position.x, 4.15, tw.position.z); g.add(rf) }
    const door = new T3.Mesh(new T3.BoxGeometry(.1, 1.4, 1.1), mat('#5a3a20', .8)); door.position.set(x < 0 ? 2.12 : -2.12, .7, 0); g.add(door);
    const pole = new T3.Mesh(new T3.CylinderGeometry(.05, .05, 2.6, 6), mat('#dddddd', .3, .6)); pole.position.set(0, 3.9, 0); g.add(pole);
    const fg = new T3.PlaneGeometry(1.4, .85, 10, 3), fl = new T3.Mesh(fg, new T3.MeshStandardMaterial({ color: col(c), side: T3.DoubleSide, roughness: .7 })); fl.position.set(.7, 4.75, 0); g.add(fl);
    scene.add(g); COVER.push({ x, z: 0, r: 3.4 }); return { fl, base: fg.attributes.position.array.slice() } };
  const flags = [fort('r', -15.5), fort('b', 15.5)], TOWER = { fl: null, t: null };
  { // the tower in the middle
    const g = new T3.Group(); const wm = mat('#d8c7a4', .85); for (let i = 0; i < 4; i++) { const f = new T3.Mesh(new T3.BoxGeometry(2.6 - i * .3, .2, 2.6 - i * .3), mat('#8a6a48', .85)); f.position.y = .1 + i * 1.6; f.castShadow = f.receiveShadow = !lite; g.add(f);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const p = new T3.Mesh(new T3.BoxGeometry(.18, 1.6, .18), wm); p.position.set(a * (1.15 - i * .15), .9 + i * 1.6, b * (1.15 - i * .15)); g.add(p) }) }
    const top = new T3.Mesh(new T3.ConeGeometry(1.4, 1.2, 4), mat('#ffb020', .6)); top.position.y = 7; top.rotation.y = Math.PI / 4; g.add(top);
    const pole = new T3.Mesh(new T3.CylinderGeometry(.05, .05, 2.4, 6), mat('#dddddd', .3, .6)); pole.position.y = 8.6; g.add(pole);
    const fg = new T3.PlaneGeometry(1.5, .9, 10, 3); TOWER.fl = new T3.Mesh(fg, new T3.MeshStandardMaterial({ color: col('#ffffff'), side: T3.DoubleSide, roughness: .7 })); TOWER.fl.position.set(.75, 9.3, 0); TOWER.fl.visible = false; g.add(TOWER.fl);
    flags.push({ fl: TOWER.fl, base: fg.attributes.position.array.slice() });
    scene.add(g); COVER.push({ x: 0, z: 0, r: 1.9 });
  }
  const NT = lite ? 10 : 22; for (let i = 0; i < NT; i++) { const a = i / NT * 6.28 + rnd(-.1, .1), r = rnd(IR - 3.5, IR - .8); (i % 3 ? tree : palm)(Math.cos(a) * r, Math.sin(a) * r, rnd(.9, 1.3)) }
  /* ---------- the wash stations: a shower by each fort where a fully painted player washes the paint off ---------- */
  const WASH = {};
  ['r', 'b'].forEach(t => { const s = t === 'r' ? -1 : 1, x = s * 11.6, z = -7.6, g = new T3.Group(); g.position.set(x, 0, z);
    const tile = new T3.Mesh(new T3.CylinderGeometry(1.15, 1.2, .1, 28), mat('#d6eef7', .35)); tile.position.y = .05; tile.receiveShadow = true; g.add(tile);
    const rim = new T3.Mesh(new T3.TorusGeometry(1.15, .06, 6, 28), mat(TM[t].c, .5)); rim.rotation.x = Math.PI / 2; rim.position.y = .1; g.add(rim);
    const pm = mat('#c9ced6', .3, .7); [-1, 1].forEach(k => { const p = new T3.Mesh(new T3.CylinderGeometry(.06, .07, 2.7, 8), pm); p.position.set(k * .9, 1.35, -.2); p.castShadow = !lite; g.add(p) });
    const bar = new T3.Mesh(new T3.CylinderGeometry(.05, .05, 1.9, 8), pm); bar.rotation.z = Math.PI / 2; bar.position.set(0, 2.68, -.2); g.add(bar);
    const arm = new T3.Mesh(new T3.CylinderGeometry(.035, .035, .45, 8), pm); arm.rotation.x = Math.PI / 2; arm.position.set(0, 2.62, .02); g.add(arm);
    const hd = new T3.Mesh(new T3.CylinderGeometry(.2, .12, .1, 14), pm); hd.position.set(0, 2.55, .22); g.add(hd);
    const sign = new T3.Sprite(new T3.SpriteMaterial({ map: canvasTex(256, 96, (x, w, h) => { x.fillStyle = TM[t].c; x.beginPath(); x.roundRect ? x.roundRect(4, 6, w - 8, h - 12, 30) : x.rect(4, 6, w - 8, h - 12); x.fill(); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('🚿 غسيل', w / 2, h / 2 + 2) }), depthWrite: false }));
    sign.scale.set(1.7, .64, 1); sign.position.set(0, 3.25, -.2); g.add(sign);
    const pud = new T3.Mesh(new T3.CircleGeometry(.95, 24), new T3.MeshBasicMaterial({ color: col('#7cc6ff'), transparent: true, opacity: 0, depthWrite: false })); pud.rotation.x = -Math.PI / 2; pud.position.y = .12; g.add(pud);
    scene.add(g); WASH[t] = { x, z: z + .15, head: new T3.Vector3(x, 2.5, z + .22), pud, on: 0 }; COVER.push({ x, z: z - .2, r: .5 });
  });
  for (let i = 0, k = 0; i < (lite ? 5 : 9) && k < 80; k++) { const a = rnd(0, 6.28), r = rnd(5, IR - 5), x = Math.cos(a) * r, z = Math.sin(a) * r, s = rnd(.5, 1.1); if (COVER.some(c => Math.hypot(c.x - x, c.z - z) < c.r + s + 1.2)) continue; rock(x, z, s); i++ }
  [[-8, 5], [-8, -5.5], [8, 5.5], [8, -5], [-3.5, 9], [3.5, -9], [0, 10.5], [0, -10.5], [-11, 0], [11, 0]].forEach(([x, z], i) => crate(x, z, rnd(.9, 1.25), i));

  /* ---------- the storm: a violet wall that closes in as the questions go by ---------- */
  const stormTex = canvasTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(150,80,255,0)'); g.addColorStop(.35, 'rgba(150,80,255,.1)'); g.addColorStop(1, 'rgba(110,40,220,.26)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(230,200,255,${Math.random() * .22})`; x.lineWidth = 2; const xx = Math.random() * w; x.beginPath(); x.moveTo(xx, h); x.lineTo(xx + rnd(-30, 30), 0); x.stroke() } }, [6, 1]);
  const storm = new T3.Mesh(new T3.CylinderGeometry(1, 1, 30, 64, 1, true), new T3.MeshBasicMaterial({ map: stormTex, transparent: true, side: T3.DoubleSide, depthWrite: false })); storm.position.y = 14.5; scene.add(storm);
  let stormR = IR + 40, stormT = IR + 40;   // starts far beyond the beach, closes in to the middle

  /*PEOPLE*/

  /* ---------- paint on cloth: glossy splats with droplets and drips, drawn into each player's own cloth textures ---------- */
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const shade = (hex, f) => { const c = new T3.Color(hex); return `rgb(${Math.round(clamp(c.r * 255 * f, 0, 255))},${Math.round(clamp(c.g * 255 * f, 0, 255))},${Math.round(clamp(c.b * 255 * f, 0, 255))})` };
  const PAINT = { r: TM.r.p || TM.r.c, b: TM.b.p || TM.b.c };
  function splat(x, cx, cy, r, color, seed, drips = true) {
    const R = rng(seed), n = 22, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = r * (.78 + .22 * Math.sin(a * 3 + seed) * Math.cos(a * 2 - seed * .7) + R() * .16) * (R() < .12 ? 1.28 : 1); pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k * .9]) }
    const path = () => { x.beginPath(); const m0 = [(pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2]; x.moveTo(m0[0], m0[1]); for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; x.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2) } x.closePath() };
    x.save(); x.fillStyle = color;
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, l = r * (1.1 + R() * .7), w = r * (.1 + R() * .1); x.beginPath(); x.moveTo(cx + Math.cos(a + 1.57) * w, cy + Math.sin(a + 1.57) * w); x.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.lineTo(cx - Math.cos(a + 1.57) * w, cy - Math.sin(a + 1.57) * w); x.fill(); x.beginPath(); x.arc(cx + Math.cos(a) * l, cy + Math.sin(a) * l, w * .9, 0, 7); x.fill() }
    path(); x.fill();
    for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = r * (1.15 + R() * .9), s = r * (.05 + R() * .12); x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, 0, 7); x.fill() }
    if (drips) for (let i = 0; i < 1 + (R() * 3 | 0); i++) { const dx = cx + (R() - .5) * r * 1.2, w = r * (.1 + R() * .09), l = r * (.5 + R() * 1.4); x.fillRect(dx - w / 2, cy, w, l); x.beginPath(); x.arc(dx, cy + l, w * .75, 0, 7); x.fill() }
    x.save(); path(); x.clip(); const g = x.createRadialGradient(cx - r * .35, cy - r * .4, 0, cx - r * .2, cy - r * .2, r * 1.1); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(.35, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3); x.restore();
    x.lineWidth = Math.max(1, r * .05); x.strokeStyle = 'rgba(0,0,0,.14)'; path(); x.stroke(); x.restore();
  }
  // a cloth canvas that can be painted, and washed back to its clean look
  function cloth(w, h, base) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); base(x, w, h);
    const clean = document.createElement('canvas'); clean.width = w; clean.height = h; clean.getContext('2d').drawImage(c, 0, 0);
    const tx = new T3.CanvasTexture(c); tx.encoding = T3.sRGBEncoding; tx.anisotropy = lite ? 1 : 4; tx.wrapS = T3.RepeatWrapping;
    return { c, x, w, h, tx, clean, dirty: 0 };
  }
  function dab(o, color, n, r0, r1, seed, front) {   // n splats, radius r0..r1 of the cloth width; wrapped round the seam
    const R = rng(seed);
    for (let i = 0; i < n; i++) { const r = (r0 + R() * (r1 - r0)) * o.w, cx = front ? ((R() - .5) * .3 + 1) % 1 * o.w : R() * o.w, cy = (.15 + R() * .7) * o.h, sd = (seed * 31 + i * 7) | 0;
      [0, -o.w, o.w].forEach(off => { if (cx + off + r * 2.5 > 0 && cx + off - r * 2.5 < o.w) splat(o.x, cx + off, cy, r, color, sd) }) }
    o.dirty = 1; o.tx.needsUpdate = true;
  }
  function wash(o, a) { o.x.save(); o.x.globalAlpha = a; o.x.drawImage(o.clean, 0, 0); o.x.restore(); if (a >= 1) o.dirty = 0; o.tx.needsUpdate = true }

  /* ---------- the players: real paintball kit ---------- */
  const PANTS = ['#3d4249', '#4a4d3a', '#353a42', '#51493b'], BOOTS = ['#2a221b', '#1b1b1d', '#3a2c20'];
  function mkSoldier(t, i) {
    const seed = i * 5 + (t === 'b' ? 2 : 0), tc = TM[t].c, R = rng(seed * 97 + 13);
    const skinHex = FSKIN[(seed * 3) % FSKIN.length], hairHex = FHAIR[seed % FHAIR.length], look = { beard: seed % 7 === 3, iris: FIRIS[(seed * 11) % FIRIS.length], bald: seed % 6 === 4 };
    const skin = new T3.MeshStandardMaterial({ color: new T3.Color(skinHex).convertSRGBToLinear(), roughness: .55 }), hair = new T3.MeshStandardMaterial({ color: new T3.Color(hairHex).convertSRGBToLinear(), roughness: .9 });
    // the jersey: team colour, dark side panels, a white chest stripe, quilted padding
    const sh = cloth(256, 256, (x, w, h) => { x.fillStyle = tc; x.fillRect(0, 0, w, h); x.fillStyle = shade(tc, .55); [.25, .75].forEach(u => x.fillRect(u * w - 22, 0, 44, h)); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, h * .3, w, 10); x.fillStyle = shade(tc, .8); x.fillRect(0, h * .3 + 10, w, 6);
      x.strokeStyle = 'rgba(0,0,0,.06)'; x.lineWidth = 1.5; for (let y = 10; y < h; y += 26) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke() } for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},.05)`; x.fillRect(R() * w, R() * h, 2, 2) } });
    const pa = cloth(256, 256, (x, w, h) => { const pc = PANTS[seed % PANTS.length]; x.fillStyle = pc; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},.06)`; x.fillRect(R() * w, R() * h, 2, 3) } x.strokeStyle = shade(pc, .7); x.lineWidth = 3; [.25, .75].forEach(u => { x.beginPath(); x.moveTo(u * w, 0); x.lineTo(u * w, h); x.stroke() }) });
    const ve = cloth(128, 128, (x, w, h) => { x.fillStyle = '#20242b'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 14; y < h; y += 30) x.fillRect(0, y, w, 3); x.fillStyle = '#2a2f37'; [.12, .88].forEach(u => x.fillRect(u * w - 10, 20, 20, h - 40)); x.fillStyle = tc; x.fillRect(0, 4, w, 4) });
    const shirtM = new T3.MeshStandardMaterial({ map: sh.tx, roughness: .78 }), pantsM = new T3.MeshStandardMaterial({ map: pa.tx, roughness: .9 }), vestM = new T3.MeshStandardMaterial({ map: ve.tx, roughness: .6 });
    const gloveM = mat('#1c1d21', .6), bootM = mat(BOOTS[seed % BOOTS.length], .7), soleM = mat('#111111', .9), padM = mat('#24272d', .5), teamM = mat(tc, .45);
    const lensM = new T3.MeshStandardMaterial({ color: col('#d6ecff'), roughness: .04, metalness: .25, transparent: true, opacity: .3, side: T3.DoubleSide, depthWrite: false });
    const P = (geo, m, x, y, z) => { const o = new T3.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = !lite; return o };
    const root = new T3.Group(), body = new T3.Group(); root.add(body);
    const hips = new T3.Group(); hips.position.y = .98; body.add(hips);
    const pel = P(new T3.CylinderGeometry(.185, .2, .22, 16), pantsM, 0, -.02, 0); pel.scale.z = .78; hips.add(pel);
    const belt = P(new T3.CylinderGeometry(.205, .205, .05, 16), padM, 0, .08, 0); belt.scale.z = .8; hips.add(belt);
    if (!lite) { const pack = P(new T3.BoxGeometry(.28, .12, .09), padM, 0, .04, -.17); hips.add(pack); for (let k = 0; k < 3; k++) { const pod = P(new T3.CylinderGeometry(.034, .034, .24, 10), new T3.MeshStandardMaterial({ color: col('#e9eef2'), roughness: .2, transparent: true, opacity: .85 }), (k - 1) * .08, .17, -.2); pod.rotation.x = -.25; hips.add(pod); const cap = P(new T3.CylinderGeometry(.037, .037, .04, 10), teamM, (k - 1) * .08, .29, -.23); cap.rotation.x = -.25; hips.add(cap) } }
    const legs = [-1, 1].map(sd => {
      const th = new T3.Group(); th.position.set(.1 * sd, -.06, 0); hips.add(th);
      th.add(P(new T3.CylinderGeometry(.098, .082, .44, 12), pantsM, 0, -.21, 0));
      if (!lite) th.add(P(new T3.BoxGeometry(.05, .13, .11), pantsM, .095 * sd, -.24, 0));
      const kn = new T3.Group(); kn.position.y = -.44; th.add(kn);
      const pad = P(new T3.SphereGeometry(.07, 12, 8), padM, 0, -.02, .05); pad.scale.set(1, 1.15, .6); kn.add(pad);
      kn.add(P(new T3.CylinderGeometry(.074, .06, .38, 12), pantsM, 0, -.2, 0));
      kn.add(P(new T3.CylinderGeometry(.068, .072, .13, 12), bootM, 0, -.41, 0));
      const ft = P(new T3.BoxGeometry(.115, .085, .25), bootM, 0, -.47, .05); kn.add(ft); const toe = P(new T3.SphereGeometry(.058, 12, 8), bootM, 0, -.47, .17); toe.scale.set(1, .75, .9); kn.add(toe);
      kn.add(P(new T3.BoxGeometry(.12, .025, .29), soleM, 0, -.52, .06));
      return { th, kn };
    });
    const ch = new T3.Group(); ch.position.y = 1.0; body.add(ch);
    const tor = P(new T3.LatheGeometry([[.17, 0], [.19, .1], [.222, .3], [.236, .44], [.205, .52], [.11, .585]].map(([r, y]) => new T3.Vector2(r, y)), 20), shirtM); tor.scale.z = .7; ch.add(tor);
    const vest = P(new T3.LatheGeometry([[.205, .1], [.235, .22], [.248, .33], [.25, .43]].map(([r, y]) => new T3.Vector2(r, y)), 20), vestM); vest.scale.z = .74; ch.add(vest);
    if (!lite) [-1, 1].forEach(sd => { const st = P(new T3.BoxGeometry(.05, .2, .29), vestM, .13 * sd, .5, 0); st.rotation.z = -.35 * sd; st.scale.z = .62; ch.add(st) });
    ch.add(P(new T3.CylinderGeometry(.052, .06, .1, 10), skin, 0, .6, 0));
    const collar = P(new T3.CylinderGeometry(.075, .09, .05, 14), shirtM, 0, .57, 0); collar.scale.z = .85; ch.add(collar);
    const head = new T3.Group(); head.position.y = .725; head.scale.setScalar(.93); ch.add(head);
    const ftx = faceTex(skinHex, hairHex, look), hm = P(new T3.SphereGeometry(.118, lite ? 18 : 30, lite ? 14 : 22), new T3.MeshStandardMaterial({ map: ftx, roughness: .62, color: 0xfefefe, emissive: 0xffffff, emissiveMap: ftx, emissiveIntensity: .08 }), 0, .02, 0); hm.scale.set(.9, 1.1, .98); head.add(hm);
    const hs = seed % 4; if (seed % 3 === 0) { const wrap = P(new T3.SphereGeometry(.124, 16, 10, 0, Math.PI * 2, 0, 1.25), teamM, 0, .035, -.012); wrap.scale.set(.94, 1.12, 1.01); head.add(wrap) }
    else if (!look.bald && hs !== 0) { const hc = P(new T3.SphereGeometry(.122, 16, 10, 0, Math.PI * 2, 0, hs === 1 ? 1.1 : .9), hair, 0, .03, -.012); hc.scale.set(.93, hs === 1 ? 1.2 : 1.08, 1); head.add(hc) }
    [-1, 1].forEach(sd => { const e = P(new T3.SphereGeometry(.03, 8, 6), skin, .104 * sd, .015, -.005); e.scale.set(.55, 1, .8); head.add(e) });
    // safety goggles: a frame in the team colour, a smoked lens, a strap round the head
    const fm = teamM.clone(); fm.side = T3.DoubleSide;   // a clear lens (the eyes show through) in a thin frame of the team colour; the strap goes round the back
    [.064, .006].forEach(y => { const r = P(new T3.CylinderGeometry(.13, .13, .012, 24, 1, true, -1.15, 2.3), fm, 0, y, 0); r.scale.set(.93, 1, 1.03); head.add(r) });
    [-1, 1].forEach(sd => { const c = P(new T3.BoxGeometry(.02, .07, .035), fm, .118 * sd, .035, .045); c.rotation.y = .5 * sd; head.add(c) });
    const gl = P(new T3.CylinderGeometry(.131, .131, .058, 24, 1, true, -1.1, 2.2), lensM, 0, .035, 0); gl.scale.set(.93, 1, 1.03); gl.castShadow = false; head.add(gl);
    const strap = P(new T3.TorusGeometry(.12, .01, 6, 20, Math.PI), padM, 0, .035, 0); strap.rotation.x = -Math.PI / 2; strap.scale.set(.93, 1.02, 1); head.add(strap);
    const arms = [-1, 1].map(sd => {
      const s0 = new T3.Group(); s0.position.set(.25 * sd, .47, 0); ch.add(s0);
      s0.add(P(new T3.SphereGeometry(.068, 12, 9), shirtM, 0, 0, 0)); s0.add(P(new T3.CylinderGeometry(.058, .05, .3, 12), shirtM, 0, -.16, 0));
      const el = new T3.Group(); el.position.y = -.31; s0.add(el);
      el.add(P(new T3.SphereGeometry(.052, 10, 8), padM, 0, 0, -.01));
      el.add(P(new T3.CylinderGeometry(.05, .043, .25, 12), shirtM, 0, -.13, 0));
      el.add(P(new T3.CylinderGeometry(.047, .047, .05, 10), gloveM, 0, -.26, 0));
      const hand = P(new T3.SphereGeometry(.048, 10, 8), gloveM, 0, -.31, .005); hand.scale.set(.85, 1.15, .7); el.add(hand);
      s0.rotation.z = .12 * sd; return { s0, el };
    });
    root.scale.setScalar(1.05 + (seed % 3) * .035); scene.add(root);
    return { root, body, hips, ch, head, legs, arms, cl: { sh, pa, ve }, gloveM, bootM, lensM, lens0: lensM.color.clone(), glove0: gloveM.color.clone(), boot0: bootM.color.clone() };
  }

  /* ---------- paint guns ---------- */
  const NP = lite ? 4 : 6, P = [], SPAWN = { r: -15.5, b: 15.5 };
  const blasterM = { r: mat(TM.r.c, .4, .3), b: mat(TM.b.c, .4, .3) };
  const hopperM = mat('#262a31', .35, .2), metalM = mat('#2b2f3a', .35, .7), tankM = mat('#c9ced6', .25, .8);
  const ballM = { r: new T3.MeshStandardMaterial({ color: col(PAINT.r), roughness: .2, emissive: col(PAINT.r), emissiveIntensity: .35 }), b: new T3.MeshStandardMaterial({ color: col(PAINT.b), roughness: .2, emissive: col(PAINT.b), emissiveIntensity: .35 }) };
  function mkGun(t) {
    const g = new T3.Group(); g.position.set(0, -.34, 0); g.scale.setScalar(1.3);   // in the hand: forward is the forearm (-y), up is +z
    const body = new T3.Mesh(new T3.BoxGeometry(.08, .3, .1), metalM); body.position.set(0, -.1, .07); g.add(body);
    const side = new T3.Mesh(new T3.BoxGeometry(.084, .16, .06), blasterM[t]); side.position.set(0, -.12, .07); g.add(side);
    const grip = new T3.Mesh(new T3.BoxGeometry(.055, .07, .13), metalM); grip.position.set(0, .02, -.01); g.add(grip);
    const brl = new T3.Mesh(new T3.CylinderGeometry(.024, .028, .38, 10), metalM); brl.position.set(0, -.42, .1); g.add(brl);
    const tip = new T3.Mesh(new T3.CylinderGeometry(.032, .032, .04, 10), blasterM[t]); tip.position.set(0, -.6, .1); g.add(tip);
    const hop = new T3.Mesh(new T3.SphereGeometry(.045, 12, 9), hopperM); hop.scale.set(1, 1.45, 1); hop.position.set(0, -.1, .16); g.add(hop);
    const lid = new T3.Mesh(new T3.CylinderGeometry(.03, .034, .02, 12), blasterM[t]); lid.position.set(0, -.1, .205); lid.rotation.x = Math.PI / 2; g.add(lid);
    const neck = new T3.Mesh(new T3.CylinderGeometry(.025, .025, .05, 8), metalM); neck.position.set(0, -.06, .145); neck.rotation.x = Math.PI / 2; g.add(neck);
    const tank = new T3.Mesh(new T3.CylinderGeometry(.042, .042, .22, 12), tankM); tank.position.set(0, .17, .05); g.add(tank);
    return g;
  }
  ['r', 'b'].forEach(t => { for (let i = 0; i < NP; i++) { const m = mkSoldier(t, i); m.root.scale.multiplyScalar(1.2);
    m.arms[1].el.add(mkGun(t));
    const s = t === 'r' ? -1 : 1, a = (i / NP) * Math.PI * 1.2 - Math.PI * .6;
    const p = { t, i, m, x: SPAWN[t] + Math.cos(a) * 4 * -s, z: Math.sin(a) * 5, tx: 0, tz: 0, sp: rnd(2.1, 2.8), ph: rnd(0, 6), state: 'walk', st: 0, face: s > 0 ? -1.57 : 1.57, lvl: 0, by: null }; p.tx = p.x; p.tz = p.z; m.root.position.set(p.x, 0, p.z); P.push(p) } });
  function pickTarget(p) { // wander: stay inside the storm, drift toward the middle as it closes
    const maxR = Math.max(3, Math.min(IR - 2, stormR - 2.5)); let x, z, k = 0;
    do { const side = p.t === 'r' ? -1 : 1, a = rnd(0, 6.28), r = rnd(1.5, maxR); x = Math.cos(a) * r * .9 + side * Math.min(5, maxR * .3); z = Math.sin(a) * r; k++ } while (k < 12 && (Math.hypot(x, z) > maxR || COVER.some(c => Math.hypot(c.x - x, c.z - z) < c.r + .5)));
    p.tx = x; p.tz = z;
  }
  P.forEach(pickTarget);

  /* ---------- effects ---------- */
  const parts = [], pg = new T3.SphereGeometry(.05, 8, 6), puffM = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  const dropM = { r: new T3.MeshBasicMaterial({ color: col(PAINT.r) }), b: new T3.MeshBasicMaterial({ color: col(PAINT.b) }) }, waterM = new T3.MeshBasicMaterial({ color: col('#bfe6ff'), transparent: true, opacity: .8 });
  const spray = (x, y, z, m, n, sp = 3, up = 3) => { for (let i = 0; i < n; i++) { const o = new T3.Mesh(pg, m); o.position.set(x, y, z); o.scale.setScalar(rnd(.6, 1.5)); scene.add(o); parts.push({ o, vx: rnd(-sp, sp), vy: rnd(.5, up), vz: rnd(-sp, sp), life: rnd(.5, 1), g: 9.8 }) } };
  const puff = (x, y, z, c) => { for (let i = 0; i < (lite ? 6 : 14); i++) { const m = puffM.clone(); if (c) m.color = col(c); const o = new T3.Mesh(new T3.SphereGeometry(rnd(.18, .4), 8, 6), m); o.position.set(x + rnd(-.4, .4), y + rnd(0, 1.2), z + rnd(-.4, .4)); scene.add(o); parts.push({ o, vx: rnd(-.6, .6), vy: rnd(.4, 1.4), vz: rnd(-.6, .6), life: rnd(.7, 1.2), g: -.5, fade: true, grow: true }) } };
  const splatTex = { r: [], b: [] }; ['r', 'b'].forEach(t => { for (let k = 0; k < 4; k++) splatTex[t].push(canvasTex(256, 256, (x, w, h) => splat(x, w / 2, h / 2, w * .24, PAINT[t], 100 + k * 17, false))) });
  const decalG = new T3.PlaneGeometry(1.6, 1.6), decals = [];
  const decal = (x, z, t, s = 1) => { const d = new T3.Mesh(decalG, new T3.MeshBasicMaterial({ map: splatTex[t][(Math.random() * 4) | 0], transparent: true, opacity: .95, depthWrite: false })); d.rotation.set(-Math.PI / 2, 0, rnd(0, 6.28)); d.position.set(x, .025 + decals.length * .0004, z); d.scale.setScalar(s * rnd(.8, 1.2)); scene.add(d); decals.push({ d, life: 16 }); if (decals.length > 40) { const o = decals.shift(); scene.remove(o.d); o.d.material.dispose() } };
  const glowTex = canvasTex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w) });
  const glowM = { r: new T3.SpriteMaterial({ map: glowTex, color: col(PAINT.r), transparent: true, depthWrite: false, blending: T3.AdditiveBlending }), b: new T3.SpriteMaterial({ map: glowTex, color: col(PAINT.b), transparent: true, depthWrite: false, blending: T3.AdditiveBlending }) };
  const shots = [], ballG = new T3.SphereGeometry(.09, 12, 10);
  const tagTex = new Map(), nameTag = (txt, t, ic = '🎯') => { const key = t + ic + txt; let tx = tagTex.get(key); if (!tx) { tx = canvasTex(512, 96, (x, w, h) => { x.fillStyle = TM[t].c; x.beginPath(); x.roundRect ? x.roundRect(4, 8, w - 8, h - 16, 36) : x.rect(4, 8, w - 8, h - 16); x.fill(); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(ic + ' ' + txt, w / 2, h / 2 + 2) }); tagTex.set(key, tx) } const s = new T3.Sprite(new T3.SpriteMaterial({ map: tx, depthTest: false, sizeAttenuation: false })); s.scale.set(lite ? .2 : .17, lite ? .038 : .032, 1); s.renderOrder = 9; return s };
  /* ---------- free play (after the quiz, for fun): one green player is driven by the student; both computer teams fire on their own ---------- */
  const PLAY = !!opt.play, CTRL = { x: 0, z: 0 }; let MEP = null;
  if (PLAY) { MEP = P.find(p => p.t === 'r'); if (MEP) { MEP.ctrl = 1; MEP.sp = 4.2; const tg = nameTag('أنت', 'r', '⭐'); tg.position.y = 2.25; MEP.m.root.add(tg) } }
  function ctrlStep(p, dt) {
    const mg = Math.hypot(CTRL.x, CTRL.z), aim = tNow - (p.fT || -9) < .45;
    if (mg > .15) { walkTo(p, p.x + CTRL.x * 3, p.z + CTRL.z * 3, 4.6 * Math.min(1, mg), dt); animWalk(p) } else animIdle(p);
    if (aim) { if (p.tgt) turnTo(p, p.tgt.x, p.tgt.z, dt * 14); animAim(p) }
    const d = Math.hypot(p.x, p.z); if (d > IR - 1.2) { p.x *= (IR - 1.2) / d; p.z *= (IR - 1.2) / d }
    flinch(p);
  }
  function shotAt(sh, tg, name) { const lvl = Math.min(3, (tg.lvl || 0) + 1), done = lvl >= 3 && !tg.doomed; if (done) tg.doomed = true; sh.state = 'aim'; sh.st = tNow; sh.tgt = tg; setTimeout(() => { if (alive && G.phase === 'play') shoot(sh, tg, { lvl, done, name }) }, sh.ctrl ? 60 : 320) }
  function botTick(dt) {
    for (const t of ['r', 'b']) {
      G.bt[t] = (G.bt[t] == null ? 1.5 : G.bt[t]) - dt; if (G.bt[t] > 0) continue; G.bt[t] = t === 'b' ? rnd(1.1, 1.9) : rnd(1.5, 2.4);
      const sh = P.filter(p => p.t === t && !p.ctrl && ready(p)); if (!sh.length) continue; const a = sh[(Math.random() * sh.length) | 0];
      let foes = P.filter(q => q.t !== t && ready(q) && !q.doomed && Math.hypot(q.x - a.x, q.z - a.z) < 18); if (!foes.length) continue;
      const tg = t === 'b' && MEP && foes.includes(MEP) && Math.random() < .4 ? MEP : foes.sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0];
      shotAt(a, tg, '');
    }
  }
  const ringM = { r: new T3.MeshBasicMaterial({ color: col(TM.r.c), transparent: true, opacity: .8, depthWrite: false }), b: new T3.MeshBasicMaterial({ color: col(TM.b.c), transparent: true, opacity: .8, depthWrite: false }) };
  const meterG = new T3.RingGeometry(.55, .7, 32, 1, 0, Math.PI * 2 / 3 - .12);

  /* ---------- the banner (big moments) ---------- */
  const ban = document.createElement('div'); ban.className = 'ft-ban'; host.appendChild(ban); let banT = 0, banUntil = 0;
  function banner(big, small, c, low) { const n = performance.now(); if (low && n < banUntil) return; banUntil = n + 2400; ban.classList.toggle('sm', !!low); ban.style.setProperty('--c', c || '#fff'); ban.innerHTML = `<b>${big}</b>${small ? `<small>${small}</small>` : ''}`; ban.classList.remove('on'); void ban.offsetWidth; ban.classList.add('on'); clearTimeout(banT); banT = setTimeout(() => ban.classList.remove('on'), 2300) }

  /* ---------- sound ---------- */
  const A = (() => { try { return audio() } catch (e) { return null } })(), VL = lite ? .5 : 1, loops = {};
  const loop = (n, v) => { if (!A) return; const g = A.createGain(); g.gain.value = 0; g.connect(sndOut(A)); const o = { g, s: null, want: v }; sndLoad(n).then(b => { if (!b || !alive) return; const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(); o.s = s; g.gain.setTargetAtTime(o.want, A.currentTime, .8) }).catch(() => {}); loops[n] = o };
  const lset = (n, v, tc = .5) => { const o = loops[n]; if (!o || !A) return; o.want = v; if (o.s) o.g.gain.setTargetAtTime(v, A.currentTime, tc) };
  const play = (n, v = 1, o) => { try { return sndPlay(n, v * VL, o) } catch (e) { return null } };
  const water = (dur, v) => { if (!A) return; try { const t0 = A.currentTime, len = Math.ceil(A.sampleRate * dur), b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (.6 + .4 * Math.sin(i / 900)); const s = A.createBufferSource(); s.buffer = b; const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .6; const g = A.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v * VL, t0 + .25); g.gain.setValueAtTime(v * VL, t0 + dur - .4); g.gain.linearRampToValueAtTime(0, t0 + dur); s.connect(f).connect(g).connect(sndOut(A)); s.start(t0); s.stop(t0 + dur) } catch (e) {} };
  ['ft_shot', 'ft_zap', 'ft_splat', 'ft_pop', 'ft_win', 'ft_laugh1', 'ft_laugh2', 'ft_laugh3'].forEach(n => { try { sndLoad(n) } catch (e) {} });
  loop('ft_music', .22 * VL); loop('ft_wind', .08 * VL);

  /* ---------- game state ---------- */
  const G = { sc: { r: 0, b: 0 }, bt: {}, phase: 'play', win: null, endAt: 0, q: [], nextQ: 0, focus: null, slow: null, ts: 1, shake: 0, mark: { r: null, b: null } };
  let tNow = 0;
  const ready = p => p.state === 'walk' || p.state === 'aim';
  const other = t => t === 'r' ? 'b' : 'r';
  function setMark(t, p) { const o = G.mark[t]; if (o && o.ring) { o.p.m.root.remove(o.ring); } G.mark[t] = p ? { p, lvl: p.lvl, ring: null } : null; if (p) { const g = new T3.Group(); for (let k = 0; k < 3; k++) { const s = new T3.Mesh(meterG, k < p.lvl ? ringM[t] : new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35, depthWrite: false })); s.rotation.z = k * Math.PI * 2 / 3 + .06; g.add(s) } g.rotation.x = -Math.PI / 2; g.position.y = .06; p.m.root.add(g); G.mark[t].ring = g } }
  function ringLvl(t) { const o = G.mark[t]; if (!o || !o.ring) return; o.ring.children.forEach((s, k) => { if (k < o.p.lvl) s.material = ringM[t] }) }
  function event(t, e) {
    const foe = other(t), shooters = P.filter(p => p.t === t && ready(p)); if (!shooters.length) return;
    let mk = G.mark[t]; if (e.step === 1 || !mk || !mk.p || mk.p.doomed || !(ready(mk.p) || mk.p.state === 'hit')) {
      const c = P.filter(p => p.t === foe && ready(p) && !p.doomed); const pool = c.length ? c : P.filter(p => p.t === foe && !p.doomed && p.state !== 'wash' && p.state !== 'out'); if (!pool.length) return;
      const ref = shooters[(Math.random() * shooters.length) | 0]; pool.sort((a, b) => Math.hypot(a.x - ref.x, a.z - ref.z) - Math.hypot(b.x - ref.x, b.z - ref.z)); setMark(t, pool[(Math.random() * Math.min(2, pool.length)) | 0]); mk = G.mark[t];
    }
    const tg = mk.p; shooters.sort((a, b) => Math.hypot(a.x - tg.x, a.z - tg.z) - Math.hypot(b.x - tg.x, b.z - tg.z));
    const sh = shooters[(Math.random() * Math.min(3, shooters.length)) | 0];
    sh.state = 'aim'; sh.st = tNow; sh.tgt = tg; const lvl = Math.max(1, Math.min(3, e.step || 1)), done = !!e.done || lvl >= 3;
    if (done) { tg.doomed = true; setMark(t, null); G.focus = { a: sh, b: tg, t: tNow, big: true } } else if (!G.focus || tNow - G.focus.t > 4) G.focus = { a: sh, b: tg, t: tNow };
    if (e.name) { if (sh.tag) sh.m.root.remove(sh.tag); sh.tag = nameTag(e.name, t, done ? '🎨' : '🎯'); sh.tag.position.y = 2.2; sh.m.root.add(sh.tag); sh.tagT = tNow }
    const n = done ? 3 : 1; for (let k = 0; k < n; k++) setTimeout(() => { if (!alive) return; shoot(sh, tg, k === n - 1 ? { lvl, done, name: e.name, streak: e.streak } : null) }, 380 + k * 170);
  }
  function shoot(sh, tg, hitInfo) {
    const hand = new T3.Vector3(); sh.m.arms[1].el.getWorldPosition(hand); hand.y = Math.max(hand.y, 1.3);
    const to = new T3.Vector3(tg.x + rnd(-.1, .1), 1.25 + rnd(-.15, .3), tg.z + rnd(-.1, .1));
    const b = new T3.Mesh(ballG, ballM[sh.t]); b.position.copy(hand); scene.add(b); if (!lite) { const gs = new T3.Sprite(glowM[sh.t]); gs.scale.setScalar(.55); b.add(gs) }
    shots.push({ b, from: hand.clone(), to, t0: tNow, dur: clamp(hand.distanceTo(to) / 24, .18, .65), tg: hitInfo ? tg : null, info: hitInfo, team: sh.t, sh });
    play(Math.random() < .5 ? 'ft_shot' : 'ft_zap', .5, { rate: rnd(.9, 1.15) }); spray(hand.x, hand.y, hand.z, puffM, 2, .6, .6);
  }
  function paintTo(p, team, lvl) {   // paint him up to level lvl (1 and 2: patches; 3: covered)
    const c = PAINT[team], cl = p.m.cl, sd = p.i * 131 + (team === 'r' ? 7 : 3) + (p.washes || 0) * 977;
    for (let l = p.lvl + 1; l <= lvl; l++) {
      if (l === 1) { dab(cl.sh, c, 2, .14, .2, sd + 1, true); dab(cl.ve, c, 1, .18, .24, sd + 2, true); dab(cl.pa, c, 1, .1, .14, sd + 9, true) }
      if (l === 2) { dab(cl.sh, c, 3, .1, .17, sd + 3); dab(cl.pa, c, 3, .09, .15, sd + 4); dab(cl.ve, c, 1, .16, .22, sd + 5) }
      if (l === 3) { dab(cl.sh, c, lite ? 7 : 11, .16, .26, sd + 6); dab(cl.pa, c, lite ? 6 : 10, .14, .24, sd + 7); dab(cl.ve, c, 5, .2, .3, sd + 8); const k = col(c); p.m.gloveM.color.copy(p.m.glove0).lerp(k, .75); p.m.bootM.color.copy(p.m.boot0).lerp(k, .55); p.m.lensM.color.copy(p.m.lens0).lerp(k, .5) }
    }
    p.lvl = Math.max(p.lvl, lvl); p.by = team;
  }
  function hit(tg, team, info) {
    if (!tg || tg.state === 'wash' || tg.state === 'out' || G.phase === 'end') return;
    spray(tg.x, 1.2, tg.z, dropM[team], lite ? 10 : 22, 2.6, 3); decal(tg.x + rnd(-.5, .5), tg.z + rnd(-.5, .5), team, .8); play('ft_splat', .8, { rate: rnd(.9, 1.1) }); G.shake = info.done ? .9 : .35;
    tg.flinch = tNow; tg.x -= Math.sin(tg.face) * .4; tg.z -= Math.cos(tg.face) * .4;
    paintTo(tg, team, info.lvl); if (G.mark[team] && G.mark[team].p === tg) ringLvl(team);
    if (info.done) {
      spray(tg.x, 1.4, tg.z, dropM[team], lite ? 16 : 30, 4, 4.5); decal(tg.x, tg.z, team, 1.8); decal(tg.x + rnd(-1, 1), tg.z + rnd(-1, 1), team, 1.1); play('ft_pop', .7);
      { const lt = performance.now(); if (!G.lLaugh || lt - G.lLaugh > 1500) { G.lLaugh = lt; setTimeout(() => play('ft_laugh' + (1 + Math.floor(Math.random() * 3)), .85, { rate: rnd(.95, 1.08) }), 300) } }
      G.slow = { t: tNow, p: tg }; tg.state = 'hit'; tg.st = tNow; G.sc[team]++; if (opt.onScore) try { opt.onScore(team, tg === MEP, G.sc) } catch (e) {}
      banner(info.streak > 1 ? `🔥 سلسلة ×${info.streak}` : '🎨 تلوين كامل!', info.name ? `${esc(info.name)} كمّل تلوين لاعب من ${TM[other(team)].n}` : `${TM[team].n} لوّن لاعب بالكامل`, TM[team].c);
    }
  }

  /* ---------- animation ---------- */
  function animWalk(p) {
    const m = p.m, k = Math.sin(tNow * 8.6 * p.sp / 2.5 + p.ph), k2 = Math.cos(tNow * 8.6 * p.sp / 2.5 + p.ph);
    m.legs.forEach((l, i) => { const s = (i ? 1 : -1) * k; l.th.rotation.x = s * .55 - .12; l.kn.rotation.x = Math.max(0, -s) * .95 + .15 });
    m.arms[0].s0.rotation.set(-1.05, 0, .42); m.arms[0].el.rotation.x = -1.25; m.arms[1].s0.rotation.set(-.95, 0, -.1); m.arms[1].el.rotation.x = -.55;   // both hands on the gun, carried across the chest
    m.body.rotation.x = .16; m.body.rotation.z = k * .03; m.ch.rotation.y = k * .08; m.head.rotation.set(-.1, -k * .06 + Math.sin(tNow * .7 + p.ph) * .25, 0); m.root.position.y = Math.abs(k2) * .045 - .03;
  }
  function animIdle(p) { const m = p.m, b = Math.sin(tNow * 1.8 + p.ph); m.legs.forEach((l, i) => { l.th.rotation.x = (i ? .12 : -.18); l.kn.rotation.x = .2 }); m.body.rotation.x = .05; m.ch.rotation.y = 0; m.ch.scale.y = 1 + b * .006; m.root.position.y = 0 }
  function flinch(p) { const k = tNow - (p.flinch || -9); if (k < .45) { const e = Math.sin(k / .45 * Math.PI); p.m.body.rotation.x -= e * .5; p.m.head.rotation.x = -e * .35; p.m.ch.rotation.y += e * .4 } }
  function animAim(p) { const m = p.m; m.legs.forEach((l, i) => { l.th.rotation.x = (i ? .3 : -.42); l.kn.rotation.x = .38 }); m.arms[1].s0.rotation.set(-1.55, 0, -.05); m.arms[1].el.rotation.x = 0; m.arms[0].s0.rotation.set(-1.4, 0, .62); m.arms[0].el.rotation.x = -.5; m.body.rotation.x = .05; m.body.rotation.z = 0; m.ch.rotation.y = -.12; m.head.rotation.set(.05, .1, 0); m.root.position.y = -.05 }
  function animOut(p) {   // painted all over: left hand up, gun pointed at the sky, walking off to wash
    animWalk(p); const m = p.m; m.arms[0].s0.rotation.set(-2.95, 0, .15); m.arms[0].el.rotation.x = -.15; m.arms[1].s0.rotation.set(-2.3, 0, -.25); m.arms[1].el.rotation.x = -.9; m.body.rotation.x = .04; m.head.rotation.x = .12;
  }
  function turnTo(p, x, z, k) { const want = Math.atan2(x - p.x, z - p.z); let df = want - p.face; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283; p.face += df * Math.min(1, k) }
  function walkTo(p, x, z, sp, dt) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); let vx = dx / (d || 1), vz = dz / (d || 1);
    COVER.forEach(c => { const ox = p.x - c.x, oz = p.z - c.z, od = Math.hypot(ox, oz), rr = c.r + .6; if (od < rr + .8 && od > 0) { vx += ox / od * (rr + .8 - od) * 1.5; vz += oz / od * (rr + .8 - od) * 1.5 } });
    P.forEach(q => { if (q === p || q.state === 'wash') return; const ox = p.x - q.x, oz = p.z - q.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 0) { vx += ox / od * .8; vz += oz / od * .8 } });
    const vl = Math.hypot(vx, vz) || 1; p.x += vx / vl * sp * dt; p.z += vz / vl * sp * dt; turnTo(p, p.x + vx, p.z + vz, dt * 8); return d;
  }
  function step(p, dt) {
    if (p.tag && tNow - p.tagT > 2.6) { p.m.root.remove(p.tag); p.tag = null }
    if (p.ctrl && PLAY && G.phase === 'play' && (p.state === 'walk' || p.state === 'aim')) ctrlStep(p, dt);
    else if (p.state === 'walk') {
      if (Math.hypot(p.tx - p.x, p.tz - p.z) < .4 || Math.hypot(p.x, p.z) > stormR - 1) { if (!p.pause) p.pause = tNow + rnd(.4, 1.6); if (tNow > p.pause) { p.pause = 0; pickTarget(p) } animIdle(p); turnTo(p, 0, 0, dt * 2) }
      else { walkTo(p, p.tx, p.tz, p.sp * (G.phase === 'end' ? .4 : 1), dt); animWalk(p) }
      flinch(p);
    } else if (p.state === 'aim') {
      if (p.tgt) turnTo(p, p.tgt.x, p.tgt.z, dt * 12);
      animAim(p); flinch(p); if (tNow - p.st > 1.5) { p.state = 'walk'; pickTarget(p) }
    } else if (p.state === 'hit') {   // just covered in paint: a stagger and a look down at the paint
      const k = tNow - p.st; animIdle(p); p.m.body.rotation.x = .3 + Math.sin(Math.min(1, k) * Math.PI) * .25; p.m.head.rotation.x = .55; p.m.arms[0].s0.rotation.set(-.6, 0, .5); p.m.arms[0].el.rotation.x = -.8;
      if (k > 1.3) { p.state = 'out'; p.st = tNow; const w = WASH[p.t]; p.tx = w.x; p.tz = w.z; p.osp = Math.max(3, Math.hypot(w.x - p.x, w.z - p.z) / 5.6) }   // the whole wash trip lasts 10 s at most: 1.3 s stagger + ≤5.9 s walk + 2.8 s shower
    } else if (p.state === 'out') {
      const w = WASH[p.t], d = walkTo(p, w.x, w.z, p.osp || 3, dt); animOut(p);
      if (d < .35 || tNow - p.st > 5.9) { p.state = 'wash'; p.st = tNow; p.x = w.x; p.z = w.z; w.on = (w.on || 0) + 1; water(2.6, .22) }
    } else if (p.state === 'wash') {   // the shower rinses the paint off bit by bit
      const k = (tNow - p.st) / 2.8, w = WASH[p.t]; animIdle(p); p.face += dt * 1.6; const m = p.m; m.arms[0].s0.rotation.set(-2.6 + Math.sin(tNow * 9) * .3, 0, .4); m.arms[0].el.rotation.x = -1.6; m.arms[1].s0.rotation.set(-.4, 0, -.2); m.head.rotation.x = -.35;
      if (Math.random() < dt * 40) { const o = new T3.Mesh(pg, Math.random() < .35 && p.by ? dropM[p.by] : waterM); o.position.set(w.head.x + rnd(-.25, .25), w.head.y, w.head.z + rnd(-.25, .1)); o.scale.set(.5, 1.6, .5); scene.add(o); parts.push({ o, vx: 0, vy: -4, vz: 0, life: .62, g: 6 }) }
      w.pud.material.opacity = Math.min(.55, w.pud.material.opacity + dt); if (p.by) w.pud.material.color.lerp(col(PAINT[p.by]), dt * .5);
      if (!p.wl || tNow - p.wl > .35) { p.wl = tNow; Object.values(m.cl).forEach(o => o.dirty && wash(o, .3)); m.gloveM.color.lerp(m.glove0, .35); m.bootM.color.lerp(m.boot0, .35); m.lensM.color.lerp(m.lens0, .35) }
      if (k >= 1) { Object.values(m.cl).forEach(o => wash(o, 1)); m.gloveM.color.copy(m.glove0); m.bootM.color.copy(m.boot0); m.lensM.color.copy(m.lens0); p.lvl = 0; p.by = null; p.doomed = false; p.washes = (p.washes || 0) + 1; p.state = 'walk'; w.on = Math.max(0, w.on - 1); puff(p.x, .2, p.z); play('ft_pop', .35, { rate: 1.3 }); pickTarget(p) }
    } else if (p.state === 'cel') {
      const j = Math.abs(Math.sin(tNow * 5 + p.ph)) * .45; p.m.root.position.y = j; p.m.arms[0].s0.rotation.set(-2.9 + Math.sin(tNow * 9) * .2, 0, .2); p.m.arms[0].el.rotation.x = -.2; p.m.arms[1].s0.rotation.set(-2.6, 0, -.2); p.m.arms[1].el.rotation.x = -.4; p.m.legs.forEach(l => { l.th.rotation.x = -j * .6; l.kn.rotation.x = j }); p.m.body.rotation.x = 0; p.m.head.rotation.x = -.2;
      turnTo(p, cam.position.x, cam.position.z, dt * 3);
    } else if (p.state === 'sad') { animIdle(p); p.m.body.rotation.x = .35; p.m.head.rotation.x = .5; p.m.arms[0].s0.rotation.set(.1, 0, .15); p.m.arms[0].el.rotation.x = 0; p.m.arms[1].s0.rotation.set(-.2, 0, -.1); p.m.arms[1].el.rotation.x = -.3 }
    Object.values(WASH).forEach(w => { if (!w.on) w.pud.material.opacity = Math.max(0, w.pud.material.opacity - dt * .05) });
    p.m.root.position.x = p.x; p.m.root.position.z = p.z; p.m.root.rotation.y = p.face;
  }

  /* ---------- camera: a slow helicopter orbit, diving in on shots, slow motion on a full colouring, a victory orbit ---------- */
  const camPos = new T3.Vector3(0, 22, 30), camLook = new T3.Vector3(0, 0, 0);
  function camera(dt) {
    if (window.__FTCAM) { const c = window.__FTCAM; cam.position.set(...c.p); cam.lookAt(...c.l); return }
    let tp, tl; const f = G.focus, sl = G.slow && tNow - G.slow.t < 2.4 && !lite ? G.slow : null;
    const clear = v => Math.hypot(v.x, v.z) < IR + 6 && !COVER.some(c => Math.hypot(c.x - v.x, c.z - v.z) < c.r + (c.r > 1.5 ? 2.2 : .9));
    if (PLAY && MEP && G.phase === 'play') { tp = new T3.Vector3(MEP.x, 10.5, MEP.z + 11.5); tl = new T3.Vector3(MEP.x, .8, MEP.z - 2.5) }
    else if (G.phase === 'end') { const a = tNow * .18; tp = new T3.Vector3(Math.sin(a) * 11, 5.5, Math.cos(a) * 11 + 2); tl = new T3.Vector3(0, 1.4, 2) }
    else if (sl) { const p = sl.p; if (sl.a == null) { const a0 = Math.atan2(camPos.x - p.x, camPos.z - p.z); sl.a = a0; for (let k = 0; k < 12; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .52, ok = [0, .6, 1.2].every(d => clear({ x: p.x + Math.sin(a + d) * 4.8, z: p.z + Math.cos(a + d) * 4.8 })); if (ok) { sl.a = a; break } } }
      const a = sl.a + (tNow - sl.t) * .5; tp = new T3.Vector3(p.x + Math.sin(a) * 4.8, 2.7, p.z + Math.cos(a) * 4.8); tl = new T3.Vector3(p.x, 1.25, p.z); if (!sl.cut) { sl.cut = 1; camPos.copy(tp); camLook.copy(tl) } }
    else if (f && tNow - f.t < 2.6 && f.a && f.b && !lite) { const mx = (f.a.x + f.b.x) / 2, mz = (f.a.z + f.b.z) / 2, dx = f.b.x - f.a.x, dz = f.b.z - f.a.z, dl = Math.hypot(dx, dz) || 1;
      tp = new T3.Vector3(f.a.x - dx / dl * 4.5 - dz / dl * 3, 3.4, f.a.z - dz / dl * 4.5 + dx / dl * 3); tl = new T3.Vector3(mx, 1.2, mz); if (!clear(tp)) { tp.set(f.a.x - dx / dl * 7, 7.5, f.a.z - dz / dl * 7) } }
    else { const a = tNow * .06; tp = new T3.Vector3(Math.sin(a) * 30, 21 + Math.sin(tNow * .2) * 2, Math.cos(a) * 30); tl = new T3.Vector3(0, 0, 0) }
    camPos.lerp(tp, Math.min(1, dt * (sl ? 3 : 1.6))); camLook.lerp(tl, Math.min(1, dt * (sl ? 4 : 2.4))); if (!clear(camPos) && camPos.y < 8) camPos.y = Math.min(8, camPos.y + dt * 14);
    G.shake = Math.max(0, G.shake - dt * 2); const s = G.shake * .08; cam.position.set(camPos.x + rnd(-s, s), camPos.y + rnd(-s, s), camPos.z); cam.lookAt(camLook);
  }

  /* ---------- loop ---------- */
  let alive = true, raf = 0, last = performance.now();
  const size = () => { const w = host.clientWidth || 640, h = host.clientHeight || 360; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  function frame(t) {
    if (!alive) return; raf = requestAnimationFrame(frame); if (!host.isConnected) return api.stop();
    const rdt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) return;
    const slowOn = G.slow && tNow - G.slow.t < 1.1 && !lite; G.ts += ((slowOn ? .3 : 1) - G.ts) * Math.min(1, rdt * 8); const dt = rdt * G.ts; tNow += dt;
    if (G.q.length && tNow >= G.nextQ && G.phase === 'play') { const e = G.q.shift(); event(e.t, e); G.nextQ = tNow + (G.q.length > 6 ? .08 : .2) }
    stormR += (stormT - stormR) * Math.min(1, dt * .6); storm.scale.set(stormR, 1, stormR); stormTex.offset.x -= dt * .03; storm.rotation.y += dt * .05;
    if (PLAY && G.phase === 'play') botTick(dt);
    P.forEach(p => step(p, dt));
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i], k = (tNow - s.t0) / s.dur; if (k >= 1) { scene.remove(s.b); shots.splice(i, 1); if (s.tg) hit(s.tg, s.team, s.info); else { spray(s.to.x, s.to.y, s.to.z, dropM[s.team], 6, 1.4, 1.4); decal(s.to.x + rnd(-.6, .6), s.to.z + rnd(-.6, .6), s.team, .45) } continue } s.b.position.lerpVectors(s.from, s.to, k); s.b.position.y += Math.sin(k * Math.PI) * .5 }
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; q.vy -= q.g * dt; q.o.position.x += q.vx * dt; q.o.position.y = Math.max(.03, q.o.position.y + q.vy * dt); q.o.position.z += q.vz * dt; if (q.grow) q.o.scale.multiplyScalar(1 + dt * .8); if (q.fade) q.o.material.opacity = Math.max(0, q.life); if (q.life <= 0) { scene.remove(q.o); if (q.fade) q.o.material.dispose(); parts.splice(i, 1) } }
    for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.life -= dt; if (d.life < 2) d.d.material.opacity = Math.max(0, d.life / 2 * .95); if (d.life <= 0) { scene.remove(d.d); d.d.material.dispose(); decals.splice(i, 1) } }
    Object.values(G.mark).forEach(o => { if (o && o.ring) o.ring.rotation.z += dt * 1.4 });
    flags.forEach(f => { const a = f.fl.geometry.attributes.position.array, b = f.base; for (let i = 0; i < a.length; i += 3) { const u = b[i] + .7; a[i + 2] = b[i + 2] + Math.sin(u * 5 - tNow * 6) * .1 * u } f.fl.geometry.attributes.position.needsUpdate = true });
    seaTex.offset.x += dt * .004; seaTex.offset.y += dt * .002; clouds.forEach(c => { c.position.x += dt * .5; if (c.position.x > 180) c.position.x = -180 });
    camera(rdt); R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  const api = {
    move(x, z) { CTRL.x = x; CTRL.z = z },
    fire() {
      const me = MEP; if (!me || !ready(me) || G.phase !== 'play' || tNow - (me.fT || -9) < .38) return null; me.fT = tNow;
      let best = null, bd = 1e9; for (const q of P) { if (q.t === me.t || !ready(q) || q.doomed) continue; const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz); if (d > 17) continue; let df = Math.atan2(dx, dz) - me.face; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283; const sc = d + Math.abs(df) * 7; if (Math.abs(df) < 1.25 && sc < bd) { bd = sc; best = q } }
      if (!best) { shoot(me, { x: me.x + Math.sin(me.face) * 12, z: me.z + Math.cos(me.face) * 12 }, null); return 'miss' }
      me.tgt = best; shotAt(me, best, 'أنت'); return 'hit';
    },
    score: () => ({ ...G.sc }), meState: () => MEP ? MEP.state : '',
    event(t, e) { if (G.phase !== 'play' || !e) return; G.q.push({ t, ...e }); if (G.q.length > 30) G.q.splice(0, G.q.length - 30) },
    clock(k) { k = clamp(k, 0, 1); stormT = k < .15 ? IR + 40 - k / .15 * 30 : IR + 10 - (k - .15) / .85 * (IR + 4); lset('ft_wind', (.06 + clamp(k, 0, 1) * .22) * VL) },
    tower(t) {   // the leading team raises its flag on the tower in the middle
      if (t === TOWER.t) return; TOWER.t = t; const f = TOWER.fl; if (!t) { f.visible = false; return }
      f.visible = true; f.material.color = col(TM[t].c); if (G.phase === 'play' && tNow > 3) { play('ft_pop', .5, { rate: .8 }); banner(`🏳️ ${TM[t].n} رفع علمه على البرج`, '', TM[t].c, true) }
    },
    setScore() {},
    final(w) {
      if (G.phase === 'end') return; G.phase = 'end'; G.win = w; G.endAt = tNow; G.q.length = 0; G.slow = null; lset('ft_music', .08 * VL); lset('ft_wind', .03 * VL); setTimeout(() => play('ft_win', .9), 400);
      if (w !== 'd') api.tower(w);
      const win = P.filter(p => w === 'd' || p.t === w), lose = P.filter(p => w !== 'd' && p.t !== w);
      win.forEach((p, i) => { p.state = 'cel'; p.m.root.visible = true; const a = i / win.length * 6.28; p.x = Math.cos(a) * 3.2; p.z = Math.sin(a) * 3.2 + 3; p.m.root.position.y = 0; p.m.body.rotation.x = 0 });
      lose.forEach((p, i) => { p.state = 'sad'; p.m.root.visible = true; const a = i / Math.max(1, lose.length) * 6.28; p.x = Math.cos(a) * 7 + (p.t === 'r' ? -6 : 6); p.z = Math.sin(a) * 4 - 4; p.m.root.position.y = 0 });
      Object.values(WASH).forEach(w => w.on = 0);
      const confM = [PAINT.r, PAINT.b, '#ffd23f', '#4cc9f0', '#ffffff'].map(c => new T3.MeshBasicMaterial({ color: col(c), side: T3.DoubleSide })), cg = new T3.PlaneGeometry(.12, .07);
      for (let i = 0; i < (lite ? 80 : 240); i++) { const o = new T3.Mesh(cg, confM[i % 5]); o.position.set(rnd(-8, 8), rnd(6, 12), rnd(-6, 8)); scene.add(o); parts.push({ o, vx: rnd(-.5, .5), vy: rnd(-1.6, -.8), vz: rnd(-.3, .3), life: 9, g: 0 }) }
    },
    done: () => G.phase === 'end' && tNow - G.endAt > 3.5,
    stop() { if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); clearTimeout(banT); ban.remove(); Object.values(loops).forEach(o => { try { o.g.gain.setTargetAtTime(0, A.currentTime, .3); setTimeout(() => { try { o.s && o.s.stop(); o.g.disconnect() } catch (e) {} }, 1200) } catch (e) {} }); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose() }); R.dispose(); R.domElement.remove() },
    _dbg: { G, P, cam, paintTo },
  };
  return api;
}

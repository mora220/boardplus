function ftEngine(host, sq, opt = {}) {
  /* تحدي الجزيرة: جزيرة استوائية فيها أشجار وصخور وصناديق وحصنين ملونين وبرج في النص، فريقين بقاذفات كرات ألوان (بينت بول)
     بيدوروا على بعض. كل إجابة صحيحة = لاعب من الفريق يصوّب على أقرب منافس ويلوّنه: بيترنّح ويفضل في اللعب
     بس جزء من جسمه بيبقى بلون الفريق التاني (كل ما يتلوّن أكتر يبان أكتر). العاصفة البنفسجية بتضيق مع تقدّم الأسئلة وبتجمعهم في النص. أصوات حقيقية: موسيقى معركة، رياح العاصفة،
     طلقات، رشّة لون، فرقعة، وموسيقى فوز في النهاية. */
  const T3 = THREE, lite = !!opt.lite, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now() / 1000;
  const R = new T3.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  R.setPixelRatio(lite ? 1 : Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap; host.prepend(R.domElement);
  const scene = new T3.Scene(); scene.fog = new T3.Fog(0xbfe3ff, 70, 170);
  const cam = new T3.PerspectiveCamera(42, 16 / 9, .1, 500);
  const col = h => new T3.Color(h).convertSRGBToLinear();
  const mat = (c, r = .7, m = 0) => new T3.MeshStandardMaterial({ color: col(c), roughness: r, metalness: m });
  const KIT = { r: { j: TEAMS.r.c || '#e63946', s: '#2b2f3a', tr: '#ffffff', no: '#ffffff' }, b: { j: TEAMS.b.c || '#2f6fe0', s: '#2b2f3a', tr: '#ffffff', no: '#ffffff' } };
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
  const fort = (t, x) => { const g = new T3.Group(); g.position.set(x, 0, 0); const c = TEAMS[t].c; const wm = mat('#e8e2d4', .8), cm = mat(c, .6);
    const base = new T3.Mesh(new T3.BoxGeometry(4.2, 2.6, 4.2), wm); base.position.y = 1.3; base.castShadow = base.receiveShadow = !lite; g.add(base);
    for (let i = 0; i < 4; i++) { const tw = new T3.Mesh(new T3.CylinderGeometry(.55, .6, 3.6, 10), wm); tw.position.set(i % 2 ? 2.1 : -2.1, 1.8, i < 2 ? 2.1 : -2.1); tw.castShadow = !lite; g.add(tw); const rf = new T3.Mesh(new T3.ConeGeometry(.75, 1.1, 10), cm); rf.position.set(tw.position.x, 4.15, tw.position.z); g.add(rf) }
    const door = new T3.Mesh(new T3.BoxGeometry(.1, 1.4, 1.1), mat('#5a3a20', .8)); door.position.set(x < 0 ? 2.12 : -2.12, .7, 0); g.add(door);
    const pole = new T3.Mesh(new T3.CylinderGeometry(.05, .05, 2.6, 6), mat('#dddddd', .3, .6)); pole.position.set(0, 3.9, 0); g.add(pole);
    const fg = new T3.PlaneGeometry(1.4, .85, 10, 3), fl = new T3.Mesh(fg, new T3.MeshStandardMaterial({ color: col(c), side: T3.DoubleSide, roughness: .7 })); fl.position.set(.7, 4.75, 0); g.add(fl);
    scene.add(g); COVER.push({ x, z: 0, r: 3.4 }); return { fl, base: fg.attributes.position.array.slice() } };
  const flags = [fort('r', -15.5), fort('b', 15.5)];
  { // the tower in the middle
    const g = new T3.Group(); const wm = mat('#d8c7a4', .85); for (let i = 0; i < 4; i++) { const f = new T3.Mesh(new T3.BoxGeometry(2.6 - i * .3, .2, 2.6 - i * .3), mat('#8a6a48', .85)); f.position.y = .1 + i * 1.6; f.castShadow = f.receiveShadow = !lite; g.add(f);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const p = new T3.Mesh(new T3.BoxGeometry(.18, 1.6, .18), wm); p.position.set(a * (1.15 - i * .15), .9 + i * 1.6, b * (1.15 - i * .15)); g.add(p) }) }
    const top = new T3.Mesh(new T3.ConeGeometry(1.4, 1.2, 4), mat('#ffb020', .6)); top.position.y = 7; top.rotation.y = Math.PI / 4; g.add(top); scene.add(g); COVER.push({ x: 0, z: 0, r: 1.9 });
  }
  const NT = lite ? 10 : 22; for (let i = 0; i < NT; i++) { const a = i / NT * 6.28 + rnd(-.1, .1), r = rnd(IR - 3.5, IR - .8); (i % 3 ? tree : palm)(Math.cos(a) * r, Math.sin(a) * r, rnd(.9, 1.3)) }
  for (let i = 0; i < (lite ? 5 : 9); i++) { const a = rnd(0, 6.28), r = rnd(5, IR - 5); rock(Math.cos(a) * r, Math.sin(a) * r, rnd(.5, 1.1)) }
  [[-8, 5], [-8, -5.5], [8, 5.5], [8, -5], [-3.5, 9], [3.5, -9], [0, 10.5], [0, -10.5], [-11, 0], [11, 0]].forEach(([x, z], i) => crate(x, z, rnd(.9, 1.25), i));

  /* ---------- the storm: a violet wall that closes in as the questions go by ---------- */
  const stormTex = canvasTex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(150,80,255,0)'); g.addColorStop(.35, 'rgba(150,80,255,.2)'); g.addColorStop(1, 'rgba(110,40,220,.42)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(230,200,255,${Math.random() * .35})`; x.lineWidth = 2; const xx = Math.random() * w; x.beginPath(); x.moveTo(xx, h); x.lineTo(xx + rnd(-30, 30), 0); x.stroke() } }, [6, 1]);
  const storm = new T3.Mesh(new T3.CylinderGeometry(1, 1, 30, 64, 1, true), new T3.MeshBasicMaterial({ map: stormTex, transparent: true, side: T3.DoubleSide, depthWrite: false })); storm.position.y = 14.5; scene.add(storm);
  let stormR = IR + 40, stormT = IR + 40;   // starts far beyond the beach, closes in to the middle

  /*PEOPLE*/

  /* ---------- the players: each holds a paint blaster in his team colour ---------- */
  const NP = lite ? 4 : 6, P = [], SPAWN = { r: -15.5, b: 15.5 };
  const blasterM = { r: mat(TEAMS.r.c, .4, .3), b: mat(TEAMS.b.c, .4, .3) };
  // a paint gun (paintball marker): body in the team colour, a clear hopper full of colourful balls, a long barrel, an air tank
  const hopM = new T3.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .35, roughness: .1, metalness: .1 }), metalM = mat('#2b2f3a', .35, .7), tankM = mat('#ffcc33', .35, .5);
  const ballMs = ['#ff4d6d', '#ffd23f', '#3ddc97', '#4cc9f0', '#b48cff'].map(c => new T3.MeshBasicMaterial({ color: col(c) }));
  function mkGun(t) {
    const g = new T3.Group(); g.position.set(0, -.36, 0); g.scale.setScalar(1.35);   // in the hand: forward is the forearm (-y), up is +z
    const body = new T3.Mesh(new T3.BoxGeometry(.09, .3, .11), blasterM[t]); body.position.set(0, -.1, .07); g.add(body);
    const grip = new T3.Mesh(new T3.BoxGeometry(.06, .07, .13), metalM); grip.position.set(0, .02, -.01); g.add(grip);
    const brl = new T3.Mesh(new T3.CylinderGeometry(.026, .03, .34, 10), metalM); brl.position.set(0, -.4, .1); g.add(brl);
    const tip = new T3.Mesh(new T3.CylinderGeometry(.036, .036, .04, 10), blasterM[t]); tip.position.set(0, -.56, .1); g.add(tip);
    const hop = new T3.Mesh(new T3.SphereGeometry(.085, 14, 10), hopM); hop.scale.set(1, 1.25, 1.15); hop.position.set(0, -.06, .23); g.add(hop);
    if (!lite) for (let k = 0; k < 6; k++) { const bl = new T3.Mesh(new T3.SphereGeometry(.028, 8, 6), ballMs[k % 5]); bl.position.set(rnd(-.035, .035), -.06 + rnd(-.05, .05), .2 + rnd(-.03, .05)); g.add(bl) }
    const neck = new T3.Mesh(new T3.CylinderGeometry(.025, .025, .05, 8), metalM); neck.position.set(0, -.06, .145); neck.rotation.x = Math.PI / 2; g.add(neck);
    const tank = new T3.Mesh(new T3.CylinderGeometry(.04, .04, .2, 10), tankM); tank.position.set(0, .16, .05); g.add(tank);
    return g;
  }
  ['r', 'b'].forEach(t => { for (let i = 0; i < NP; i++) { const m = mkPlayer(t, i); m.root.scale.multiplyScalar(1.25);
    m.arms[1].el.add(mkGun(t));
    const s = t === 'r' ? -1 : 1, a = (i / NP) * Math.PI * 1.2 - Math.PI * .6;
    const p = { t, i, m, x: SPAWN[t] + Math.cos(a) * 4 * -s, z: Math.sin(a) * 5, tx: 0, tz: 0, sp: rnd(2.2, 3), ph: rnd(0, 6), state: 'walk', st: 0, face: 0, aim: 0 }; p.tx = p.x; p.tz = p.z; m.root.position.set(p.x, 0, p.z); P.push(p) } });
  const ME = null;
  function pickTarget(p) { // wander: stay inside the storm, drift toward the middle as it closes
    const maxR = Math.max(3, Math.min(IR - 2, stormR - 2.5)); let x, z, k = 0;
    do { const side = p.t === 'r' ? -1 : 1, a = rnd(0, 6.28), r = rnd(1.5, maxR); x = Math.cos(a) * r * .9 + side * Math.min(5, maxR * .3); z = Math.sin(a) * r; k++ } while (k < 12 && (Math.hypot(x, z) > maxR || COVER.some(c => Math.hypot(c.x - x, c.z - z) < c.r + .5)));
    p.tx = x; p.tz = z;
  }
  P.forEach(pickTarget);

  /* ---------- effects ---------- */
  const parts = [], pg = new T3.SphereGeometry(.07, 6, 5), puffM = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  const paintM = { r: new T3.MeshBasicMaterial({ color: col(TEAMS.r.c) }), b: new T3.MeshBasicMaterial({ color: col(TEAMS.b.c) }) };
  const spray = (x, y, z, m, n, sp = 3, up = 3) => { for (let i = 0; i < n; i++) { const o = new T3.Mesh(pg, m); o.position.set(x, y, z); o.scale.setScalar(rnd(.7, 1.6)); scene.add(o); parts.push({ o, vx: rnd(-sp, sp), vy: rnd(.5, up), vz: rnd(-sp, sp), life: rnd(.5, 1), g: 9.8 }) } };
  const puff = (x, y, z) => { for (let i = 0; i < (lite ? 8 : 18); i++) { const o = new T3.Mesh(new T3.SphereGeometry(rnd(.2, .45), 8, 6), puffM.clone()); o.position.set(x + rnd(-.4, .4), y + rnd(0, 1.2), z + rnd(-.4, .4)); scene.add(o); parts.push({ o, vx: rnd(-.6, .6), vy: rnd(.4, 1.4), vz: rnd(-.6, .6), life: rnd(.7, 1.2), g: -.5, fade: true, grow: true }) } };
  const splatG = new T3.CircleGeometry(.6, 14), decals = [];
  const decal = (x, z, t) => { const d = new T3.Mesh(splatG, new T3.MeshBasicMaterial({ color: col(TEAMS[t].c), transparent: true, opacity: .85, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.position.set(x, .02, z); d.scale.set(rnd(.7, 1.3), rnd(.7, 1.3), 1); scene.add(d); decals.push({ d, life: 14 }) };
  const shots = [], ballG = new T3.SphereGeometry(.13, 12, 10), blobG = new T3.SphereGeometry(.1, 12, 9);
  const nameTag = (txt, t) => { const tx = canvasTex(512, 96, (x, w, h) => { x.fillStyle = TEAMS[t].c; x.beginPath(); x.roundRect ? x.roundRect(4, 8, w - 8, h - 16, 36) : x.rect(4, 8, w - 8, h - 16); x.fill(); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('🎯 ' + txt, w / 2, h / 2 + 2) }); const s = new T3.Sprite(new T3.SpriteMaterial({ map: tx, depthTest: false })); s.scale.set(2.6, .5, 1); return s };

  /* ---------- sound ---------- */
  const A = (() => { try { return audio() } catch (e) { return null } })(), VL = lite ? .5 : 1, loops = {};
  const loop = (n, v) => { if (!A) return; const g = A.createGain(); g.gain.value = 0; g.connect(sndOut(A)); const o = { g, s: null, want: v }; sndLoad(n).then(b => { if (!b || !alive) return; const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(); o.s = s; g.gain.setTargetAtTime(o.want, A.currentTime, .8) }).catch(() => {}); loops[n] = o };
  const lset = (n, v, tc = .5) => { const o = loops[n]; if (!o || !A) return; o.want = v; if (o.s) o.g.gain.setTargetAtTime(v, A.currentTime, tc) };
  const play = (n, v = 1, o) => { try { return sndPlay(n, v * VL, o) } catch (e) { return null } };
  ['ft_shot', 'ft_zap', 'ft_splat', 'ft_pop', 'ft_win', 'ft_laugh1', 'ft_laugh2', 'ft_laugh3'].forEach(n => { try { sndLoad(n) } catch (e) {} });
  loop('ft_music', .22 * VL); loop('ft_wind', .08 * VL);

  /* ---------- game state ---------- */
  const G = { phase: 'play', win: null, endAt: 0, q: [], focus: null, focusT: 0, shake: 0 };
  let tNow = 0;
  function alivePlayers(t) { return P.filter(p => p.t === t && (p.state === 'walk' || p.state === 'aim')) }
  function fire(t, pts, name) {
    const shooters = alivePlayers(t), foes = alivePlayers(t === 'r' ? 'b' : 'r'); if (!shooters.length) return;
    const sh = shooters[(Math.random() * shooters.length) | 0]; let tg = null, best = 1e9; foes.forEach(f => { const d = Math.hypot(f.x - sh.x, f.z - sh.z); if (d < best) { best = d; tg = f } });
    sh.state = 'aim'; sh.st = tNow; sh.tgt = tg; G.focus = { a: sh, b: tg, t: tNow };
    if (name) { if (sh.tag) sh.m.root.remove(sh.tag); sh.tag = nameTag(name, t); sh.tag.position.y = 2.25; sh.m.root.add(sh.tag); sh.tagT = tNow }
    for (let k = 0; k < Math.max(1, pts); k++) setTimeout(() => { if (!alive) return; shoot(sh, tg, k === pts - 1) }, 380 + k * 260);
  }
  function shoot(sh, tg, last) {
    const hand = new T3.Vector3(); sh.m.arms[1].el.getWorldPosition(hand); hand.y = Math.max(hand.y, 1.3);
    const to = tg ? new T3.Vector3(tg.x, 1.2, tg.z) : new T3.Vector3(sh.x + Math.sin(sh.face) * 8, 1, sh.z + Math.cos(sh.face) * 8);
    const b = new T3.Mesh(ballG, paintM[sh.t]); b.position.copy(hand); scene.add(b);
    const glow = new T3.PointLight(col(TEAMS[sh.t].c), 1.2, 4); b.add(glow);
    shots.push({ b, from: hand.clone(), to, t0: tNow, dur: clamp(hand.distanceTo(to) / 26, .18, .6), sh, tg: last ? tg : null, team: sh.t });
    play(Math.random() < .5 ? 'ft_shot' : 'ft_zap', .55, { rate: rnd(.9, 1.15) }); spray(hand.x, hand.y, hand.z, puffM, 2, .6, .6);
  }
  function hit(tg, team) {
    if (!tg || !(tg.state === 'walk' || tg.state === 'aim')) return;
    // he stays in the game, but part of him is now in the other team's colour (more hits, more paint)
    spray(tg.x, 1.2, tg.z, paintM[team], lite ? 10 : 22, 2.6, 3); decal(tg.x, tg.z, team); play('ft_splat', .8, { rate: rnd(.9, 1.1) }); G.shake = .5; { const lt = performance.now(); if (!G.lLaugh || lt - G.lLaugh > 1800) { G.lLaugh = lt; setTimeout(() => play('ft_laugh' + (1 + Math.floor(Math.random() * 3)), .85, { rate: rnd(.95, 1.08) }), 260) } }
    tg.flinch = tNow; tg.x += Math.sin(tg.face) * -.5; tg.z += Math.cos(tg.face) * -.5;
    const m = tg.m, spots = [[m.ch, 0, .2, .13], [m.ch, .1, .05, .14], [m.ch, -.1, .3, .12], [m.arms[0].s0, 0, -.15, .06], [m.arms[1].s0, 0, -.15, .06], [m.arms[0].el, 0, -.12, .05], [m.legs[0].th, 0, -.18, .07], [m.legs[1].th, 0, -.18, .07], [m.legs[0].kn, 0, -.18, .06], [m.legs[1].kn, 0, -.15, .06], [m.head, .04, .05, .1]];
    tg.pn = tg.pn || 0; const n = lite ? 2 : 3;
    for (let k = 0; k < n && tg.pn < 26; k++, tg.pn++) { const [par, x, y, z] = spots[(Math.random() * spots.length) | 0]; if (!par) continue; const b = new T3.Mesh(blobG, paintM[team]); b.position.set(x + rnd(-.05, .05), y + rnd(-.08, .08), z + rnd(-.02, .03)); b.scale.set(rnd(1.1, 1.9), rnd(.9, 1.6), .6); b.rotation.z = rnd(0, 3); par.add(b) }
  }

  function animWalk(p, dt) {
    const m = p.m, k = Math.sin(tNow * 9 * p.sp / 2.6 + p.ph);
    m.legs.forEach((l, i) => { l.th.rotation.x = (i ? 1 : -1) * k * .65; l.kn.rotation.x = Math.max(0, (i ? -1 : 1) * k) * .9 });
    m.arms[0].s0.rotation.x = -k * .5; m.arms[1].s0.rotation.x = -.9; m.arms[1].el.rotation.x = -.6; m.body.rotation.x = .12; m.root.position.y = Math.abs(k) * .06;
  }
  function flinch(p) { const k = tNow - (p.flinch || -9); if (k < .5) { const e = Math.sin(k / .5 * Math.PI); p.m.body.rotation.x = -e * .45; p.m.head.rotation.x = -e * .3; p.m.arms[0].s0.rotation.z = -e * .9 } }
  function animAim(p) { const m = p.m; m.legs.forEach((l, i) => { l.th.rotation.x = (i ? .25 : -.3); l.kn.rotation.x = .2 }); m.arms[1].s0.rotation.x = -1.55; m.arms[1].el.rotation.x = 0; m.arms[0].s0.rotation.x = -1.3; m.arms[0].s0.rotation.z = -.5; m.body.rotation.x = 0; m.root.position.y = 0 }
  function step(p, dt) {
    if (p.tag && tNow - p.tagT > 2.6) { p.m.root.remove(p.tag); p.tag = null }
    if (p.state === 'walk') {
      const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
      if (d < .4 || Math.hypot(p.x, p.z) > stormR - 1) pickTarget(p);
      let vx = dx / (d || 1), vz = dz / (d || 1);
      COVER.forEach(c => { const ox = p.x - c.x, oz = p.z - c.z, od = Math.hypot(ox, oz), rr = c.r + .6; if (od < rr + .8) { vx += ox / od * (rr + .8 - od) * 1.5; vz += oz / od * (rr + .8 - od) * 1.5 } });
      P.forEach(q => { if (q === p || q.state === 'gone' || q.state === 'drop') return; const ox = p.x - q.x, oz = p.z - q.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 0) { vx += ox / od * .8; vz += oz / od * .8 } });
      const vl = Math.hypot(vx, vz) || 1, sp = p.sp * (G.phase === 'end' ? .4 : 1); p.x += vx / vl * sp * dt; p.z += vz / vl * sp * dt;
      const want = Math.atan2(vx, vz); let df = want - p.face; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283; p.face += df * Math.min(1, dt * 8);
      animWalk(p, dt); flinch(p);
    } else if (p.state === 'aim') {
      if (p.tgt) { const want = Math.atan2(p.tgt.x - p.x, p.tgt.z - p.z); let df = want - p.face; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283; p.face += df * Math.min(1, dt * 12) }
      animAim(p); flinch(p); if (tNow - p.st > 1.6) { p.state = 'walk'; p.m.arms[0].s0.rotation.z = 0; pickTarget(p) }
    } else if (p.state === 'down') {
      const k = Math.min(1, (tNow - p.st) * 2.4); p.m.body.rotation.x = -k * 1.45; p.m.root.position.y = 0; p.face += dt * 3 * (1 - k);
      if (tNow - p.st > 1.1) { puff(p.x, 0, p.z); play('ft_pop', .45, { rate: rnd(.9, 1.2) }); p.state = 'gone'; p.st = tNow; p.m.root.visible = false; if (p.paint) { p.m.root.remove(p.paint); p.paint = null } }
    } else if (p.state === 'gone') {
      if (tNow - p.st > 2.4 && G.phase !== 'end') { // back in, gliding down at the team's fort
        const s = p.t === 'r' ? -1 : 1; p.x = SPAWN[p.t] - s * rnd(3, 5); p.z = rnd(-4, 4); p.y = 16; p.state = 'drop'; p.st = tNow; p.m.root.visible = true; p.m.body.rotation.x = 0;
        if (!p.glider) { const gl = new T3.Mesh(new T3.ConeGeometry(1.2, .4, 3), new T3.MeshStandardMaterial({ color: col(TEAMS[p.t].c), side: T3.DoubleSide, roughness: .6 })); gl.rotation.set(Math.PI / 2, 0, 0); gl.scale.set(1.4, .2, 1); gl.position.y = 2.4; p.glider = gl } p.m.root.add(p.glider); p.glider.visible = true;
      }
    } else if (p.state === 'drop') {
      p.y = Math.max(0, p.y - dt * 5.5); p.m.root.position.y = p.y; p.x += Math.sin(tNow * 1.5 + p.ph) * dt * .8;
      p.m.arms.forEach(a => { a.s0.rotation.x = -2.9; a.el.rotation.x = 0 }); p.m.legs.forEach(l => { l.th.rotation.x = .1; l.kn.rotation.x = .3 });
      if (p.y <= 0) { p.glider.visible = false; p.state = 'walk'; spray(p.x, .1, p.z, puffM, 6, 1.2, 1); pickTarget(p) }
    } else if (p.state === 'cel') {
      const j = Math.abs(Math.sin(tNow * 5 + p.ph)) * .5; p.m.root.position.y = j; p.m.arms.forEach((a, i) => { a.s0.rotation.x = -2.9 + Math.sin(tNow * 9 + i) * .2; a.el.rotation.x = -.3 }); p.m.legs.forEach(l => { l.th.rotation.x = -j * .6; l.kn.rotation.x = j });
      const want = Math.atan2(cam.position.x - p.x, cam.position.z - p.z); p.face += (want - p.face) * Math.min(1, dt * 3);
    } else if (p.state === 'sad') { p.m.body.rotation.x = .35; p.m.head.rotation.x = .5; p.m.arms.forEach(a => { a.s0.rotation.x = .1 }); p.m.root.position.y = 0 }
    if (p.state !== 'gone') { p.m.root.position.x = p.x; p.m.root.position.z = p.z; if (p.state !== 'drop') p.m.root.position.y = p.m.root.position.y || 0; p.m.root.rotation.y = p.face }
  }

  /* ---------- camera: a slow helicopter orbit, diving in to follow each shot, and a victory orbit ---------- */
  const camPos = new T3.Vector3(0, 22, 30), camLook = new T3.Vector3(0, 0, 0);
  function camera(dt) {
    if (window.__FTCAM) { const c = window.__FTCAM; cam.position.set(...c.p); cam.lookAt(...c.l); return }
    let tp, tl; const f = G.focus;
    if (G.phase === 'end') { const a = tNow * .18, w = G.win; tp = new T3.Vector3(Math.sin(a) * 11, 6, Math.cos(a) * 11); tl = new T3.Vector3(0, 1.4, 0) }
    else if (f && tNow - f.t < 2.8 && f.a && f.b && !lite) { const mx = (f.a.x + f.b.x) / 2, mz = (f.a.z + f.b.z) / 2, dx = f.b.x - f.a.x, dz = f.b.z - f.a.z, dl = Math.hypot(dx, dz) || 1;
      tp = new T3.Vector3(f.a.x - dx / dl * 5 - dz / dl * 3, 3.6, f.a.z - dz / dl * 5 + dx / dl * 3); tl = new T3.Vector3(mx, 1.2, mz) }
    else { const a = tNow * .06; tp = new T3.Vector3(Math.sin(a) * 30, 21 + Math.sin(tNow * .2) * 2, Math.cos(a) * 30); tl = new T3.Vector3(0, 0, 0) }
    camPos.lerp(tp, Math.min(1, dt * 1.6)); camLook.lerp(tl, Math.min(1, dt * 2.4));
    G.shake = Math.max(0, G.shake - dt * 2); const s = G.shake * .08; cam.position.set(camPos.x + rnd(-s, s), camPos.y + rnd(-s, s), camPos.z); cam.lookAt(camLook);
  }

  /* ---------- loop ---------- */
  let alive = true, raf = 0, last = performance.now();
  const size = () => { const w = host.clientWidth || 640, h = host.clientHeight || 360; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  function frame(t) {
    if (!alive) return; raf = requestAnimationFrame(frame); if (!host.isConnected) return api.stop();
    const dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) return; tNow += dt;
    stormR += (stormT - stormR) * Math.min(1, dt * .6); storm.scale.set(stormR, 1, stormR); stormTex.offset.x -= dt * .03; storm.rotation.y += dt * .05;
    P.forEach(p => step(p, dt));
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i], k = (tNow - s.t0) / s.dur; if (k >= 1) { scene.remove(s.b); shots.splice(i, 1); if (s.tg) hit(s.tg, s.team); else spray(s.to.x, s.to.y, s.to.z, paintM[s.team], 8, 1.5, 1.5); continue } s.b.position.lerpVectors(s.from, s.to, k); s.b.position.y += Math.sin(k * Math.PI) * .6 }
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; q.vy -= q.g * dt; q.o.position.x += q.vx * dt; q.o.position.y = Math.max(.03, q.o.position.y + q.vy * dt); q.o.position.z += q.vz * dt; if (q.grow) q.o.scale.multiplyScalar(1 + dt * .8); if (q.fade) q.o.material.opacity = Math.max(0, q.life); if (q.life <= 0) { scene.remove(q.o); if (q.fade) q.o.material.dispose(); parts.splice(i, 1) } }
    for (let i = decals.length - 1; i >= 0; i--) { const d = decals[i]; d.life -= dt; if (d.life < 2) d.d.material.opacity = Math.max(0, d.life / 2 * .85); if (d.life <= 0) { scene.remove(d.d); d.d.material.dispose(); decals.splice(i, 1) } }
    flags.forEach(f => { const a = f.fl.geometry.attributes.position.array, b = f.base; for (let i = 0; i < a.length; i += 3) { const u = b[i] + .7; a[i + 2] = b[i + 2] + Math.sin(u * 5 - tNow * 6) * .1 * u } f.fl.geometry.attributes.position.needsUpdate = true });
    seaTex.offset.x += dt * .004; seaTex.offset.y += dt * .002; clouds.forEach(c => { c.position.x += dt * .5; if (c.position.x > 180) c.position.x = -180 });
    camera(dt); R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  const api = {
    event(t, pts, name) { if (G.phase !== 'play' || !(pts > 0)) return; fire(t, pts, name) },
    clock(k) { k = clamp(k, 0, 1); stormT = k < .15 ? IR + 40 - k / .15 * 30 : IR + 10 - (k - .15) / .85 * (IR + 4); lset('ft_wind', (.06 + clamp(k, 0, 1) * .22) * VL) },
    setScore() {},
    final(w) {
      if (G.phase === 'end') return; G.phase = 'end'; G.win = w; G.endAt = tNow; lset('ft_music', .08 * VL); lset('ft_wind', .03 * VL); setTimeout(() => play('ft_win', .9), 400);
      const win = P.filter(p => w === 'd' || p.t === w), lose = P.filter(p => w !== 'd' && p.t !== w);
      win.forEach((p, i) => { p.state = 'cel'; p.m.root.visible = true; if (p.glider) p.glider.visible = false; const a = i / win.length * 6.28; p.x = Math.cos(a) * 3.2; p.z = Math.sin(a) * 3.2 + 3; p.m.root.position.y = 0; p.m.body.rotation.x = 0 });
      lose.forEach((p, i) => { p.state = 'sad'; p.m.root.visible = true; if (p.glider) p.glider.visible = false; const a = i / Math.max(1, lose.length) * 6.28; p.x = Math.cos(a) * 7 + (p.t === 'r' ? -6 : 6); p.z = Math.sin(a) * 4 - 4; p.m.root.position.y = 0 });
      const confM = ['#ffd23f', '#ff4d6d', '#3ddc97', '#4cc9f0', '#ffffff'].map(c => new T3.MeshBasicMaterial({ color: col(c), side: T3.DoubleSide })), cg = new T3.PlaneGeometry(.12, .07);
      for (let i = 0; i < (lite ? 80 : 240); i++) { const o = new T3.Mesh(cg, confM[i % 5]); o.position.set(rnd(-8, 8), rnd(6, 12), rnd(-6, 8)); scene.add(o); parts.push({ o, vx: rnd(-.5, .5), vy: rnd(-1.6, -.8), vz: rnd(-.3, .3), life: 9, g: 0 }) }
    },
    done: () => G.phase === 'end' && tNow - G.endAt > 3.5,
    stop() { if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); Object.values(loops).forEach(o => { try { o.g.gain.setTargetAtTime(0, A.currentTime, .3); setTimeout(() => { try { o.s && o.s.stop(); o.g.disconnect() } catch (e) {} }, 1200) } catch (e) {} }); scene.traverse(o => { if (o.geometry) o.geometry.dispose() }); R.dispose(); R.domElement.remove() },
    _dbg: { G, P, cam },
  };
  return api;
}

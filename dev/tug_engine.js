function tgEngine(host, sq, opt = {}) {
  /* شد الحبل ثلاثي الأبعاد: ملعب عشب وقت الغروب، حفرة طين في المنتصف، حبل حقيقي يرتجف ويتدلّى، فريقان يشدّان
     بأجسام مائلة للخلف، حكم بصافرة، مدرّجات جمهور تهتز مع كل شدّة، وأصوات حقيقية مستمرة (جمهور، طبول، صرير الحبل، أنفاس الشد). */
  const T3 = THREE, lite = !!opt.lite, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now() / 1000;
  const R = new T3.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance' });
  R.setPixelRatio(lite ? 1 : Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.08;
  R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap; host.prepend(R.domElement);
  const scene = new T3.Scene(); scene.fog = new T3.Fog(0xf3c8a0, 45, 120);
  const cam = new T3.PerspectiveCamera(36, 16 / 9, .1, 400);
  const col = h => new T3.Color(h).convertSRGBToLinear();
  const mat = (c, r = .6, m = 0) => new T3.MeshStandardMaterial({ color: col(c), roughness: r, metalness: m });
  const box = (w, h, d, m) => new T3.Mesh(new T3.BoxGeometry(w, h, d), m), cyl = (a, b, h, m, s = 12) => new T3.Mesh(new T3.CylinderGeometry(a, b, h, s), m);
  const KIT = { r: { j: TEAMS.r.c || '#e63946', s: '#2b2f3a', tr: '#ffffff', no: '#ffffff' }, b: { j: TEAMS.b.c || '#2f6fe0', s: '#2b2f3a', tr: '#ffffff', no: '#ffffff' } };
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } return t };
  const WIN = 3.2;   // the marker crossing a team's line (±WIN metres) wins

  /* ---------- sky: a sunset dome, the sun and a ring of trees ---------- */
  const skyTex = canvasTex(64, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c5aa0'); g.addColorStop(.32, '#6fa6dc'); g.addColorStop(.47, '#f6c79a'); g.addColorStop(.5, '#ffb070'); g.addColorStop(1, '#ffb070'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  const sky = new T3.Mesh(new T3.SphereGeometry(200, 32, 16), new T3.MeshBasicMaterial({ map: skyTex, side: T3.BackSide, fog: false, depthWrite: false })); scene.add(sky);
  const glow = canvasTex(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(.12, 'rgba(255,236,190,.95)'); g.addColorStop(.35, 'rgba(255,190,120,.35)'); g.addColorStop(1, 'rgba(255,160,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256) });
  const sun = new T3.Sprite(new T3.SpriteMaterial({ map: glow, fog: false, depthWrite: false, transparent: true })); sun.scale.set(70, 70, 1); sun.position.set(-60, 26, -150); scene.add(sun);
  const cloudTex = canvasTex(256, 128, (x) => { for (let i = 0; i < 18; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const cx = 40 + Math.random() * 176, cy = 50 + Math.random() * 40, r = 18 + Math.random() * 26; x.save(); x.translate(cx, cy); x.scale(r, r * .7); g.addColorStop(0, 'rgba(255,240,228,.8)'); g.addColorStop(1, 'rgba(255,220,200,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore() } });
  const clouds = []; for (let i = 0; i < (lite ? 4 : 9); i++) { const c = new T3.Sprite(new T3.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: rnd(.55, .9) })); c.scale.set(rnd(30, 55), rnd(12, 20), 1); c.position.set(rnd(-150, 150), rnd(30, 60), rnd(-170, -120)); scene.add(c); clouds.push(c) }
  if (!lite) { const tm = mat(0x2f5a2c, .9), tk = mat(0x4a3220, .9); for (let i = 0; i < 46; i++) { const a = -Math.PI * .95 + i / 45 * Math.PI * .9, r = rnd(52, 62), t = new T3.Group(); const h = rnd(5, 9); const c = new T3.Mesh(new T3.ConeGeometry(rnd(1.8, 2.8), h, 7), tm); c.position.y = h / 2 + 1.2; t.add(c); const k = cyl(.25, .3, 1.4, tk, 6); k.position.y = .7; t.add(k); t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r * .8 - 6); scene.add(t) } }

  /* ---------- the field: striped grass, a mud pit, chalk lines and the two finish flags ---------- */
  const PX = 40, FW = 26, FD = 16;
  const grassTex = canvasTex(FW * PX, FD * PX, (x, w, h) => {
    for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#4c9a3d' : '#58a847'; x.fillRect(i * w / 13, 0, w / 13 + 1, h) }
    for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '20,60,10' : '170,220,120'},${Math.random() * .16})`; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 3) }
    const sx = v => (v + FW / 2) * PX, sz = v => (v + FD / 2) * PX;
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = .12 * PX; x.beginPath(); x.moveTo(sx(0), sz(-4)); x.lineTo(sx(0), sz(4)); x.stroke();
    [[-1, TEAMS.r.c || '#e63946'], [1, TEAMS.b.c || '#2f6fe0']].forEach(([s, c]) => { x.strokeStyle = c; x.lineWidth = .16 * PX; x.setLineDash([.5 * PX, .25 * PX]); x.beginPath(); x.moveTo(sx(s * WIN), sz(-3.2)); x.lineTo(sx(s * WIN), sz(3.2)); x.stroke(); x.setLineDash([]) });
    x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `900 ${1.2 * PX}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 ${.85 * PX}px sans-serif`; [[-1, TEAMS.r.n], [1, TEAMS.b.n]].forEach(([s, n]) => { x.save(); x.translate(sx(s * 8.4), sz(2.6)); x.fillText(n || '', 0, 0); x.restore() });
    x.font = `900 ${.7 * PX}px sans-serif`; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText('BoardPlus', sx(0), sz(5));
  });
  const field = new T3.Mesh(new T3.PlaneGeometry(FW, FD), new T3.MeshStandardMaterial({ map: grassTex, roughness: .95 })); field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  const outer = new T3.Mesh(new T3.PlaneGeometry(400, 400), mat(0x3f7f33, 1)); outer.rotation.x = -Math.PI / 2; outer.position.y = -.02; scene.add(outer);
  const mudTex = canvasTex(256, 256, (x, w, h) => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#4a2f1a'); g.addColorStop(.75, '#5d3c22'); g.addColorStop(.92, 'rgba(93,60,34,.6)'); g.addColorStop(1, 'rgba(93,60,34,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '30,18,8' : '140,100,70'},.35)`; x.beginPath(); x.ellipse(40 + Math.random() * 176, 40 + Math.random() * 176, 3 + Math.random() * 14, 2 + Math.random() * 7, Math.random() * 3, 0, 7); x.fill() } });
  const mud = new T3.Mesh(new T3.CircleGeometry(1.9, 40), new T3.MeshStandardMaterial({ map: mudTex, transparent: true, roughness: .22, metalness: .05 })); mud.rotation.x = -Math.PI / 2; mud.scale.set(1.25, .9, 1); mud.position.y = .012; mud.receiveShadow = true; scene.add(mud);
  const flagPole = (s) => {
    const g = new T3.Group(); g.position.set(s * WIN, 0, -3.6); scene.add(g);
    const p = cyl(.04, .05, 2.6, mat(0xeeeeee, .3, .6), 8); p.position.y = 1.3; p.castShadow = !lite; g.add(p);
    const fg = new T3.PlaneGeometry(.9, .55, 10, 4); const f = new T3.Mesh(fg, new T3.MeshStandardMaterial({ color: col(TEAMS[s < 0 ? 'r' : 'b'].c), side: T3.DoubleSide, roughness: .8 })); f.position.set(.45, 2.3, 0); g.add(f);
    return { f, base: fg.attributes.position.array.slice() };
  };
  const flags = [flagPole(-1), flagPole(1)];

  /* ---------- stands: a wooden grandstand full of fans, team banners and waving flags ---------- */
  const crowdTex = canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = '#6b4f36'; x.fillRect(0, 0, w, h); const shirts = [TEAMS.r.c, TEAMS.b.c, '#f1f1f1', '#ffd166', TEAMS.r.c, TEAMS.b.c, '#7a7f8c', '#ff9f1c', '#1f9d55', '#222'];
    const skins = ['#f1c9a2', '#d8a477', '#a8703f', '#6e4426', '#f6d7b8'];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 34; i++) { const cx = i * 30 + (r % 2) * 15 + Math.random() * 6, cy = 54 + r * 62; x.fillStyle = shirts[(Math.random() * shirts.length) | 0]; x.beginPath(); x.ellipse(cx, cy + 22, 13, 15, 0, 0, 7); x.fill(); x.fillStyle = skins[(Math.random() * skins.length) | 0]; x.beginPath(); x.arc(cx, cy, 8.5, 0, 7); x.fill(); if (Math.random() < .3) { x.strokeStyle = x.fillStyle; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 9, cy + 14); x.lineTo(cx - 17, cy - 10); x.stroke() } }
  }, [6, 1]);
  const crowdM = new T3.MeshStandardMaterial({ map: crowdTex, roughness: .95, emissive: col(0xffffff), emissiveMap: crowdTex, emissiveIntensity: .12 });
  const rowsM = [], woodM = mat(0x8a6240, .85);
  const stand = (len, rows, x, z, ry) => { const g = new T3.Group(); for (let i = 0; i < rows; i++) { const p = new T3.Mesh(new T3.PlaneGeometry(len, 1.4), crowdM); p.position.set(0, .95 + i * .9, -i * 1.1); p.rotation.x = -.35; g.add(p); rowsM.push({ p, y: p.position.y, ph: Math.random() * 6 }); const st = box(len, .25, 1.1, woodM); st.position.set(0, .2 + i * .9, -i * 1.1 + .25); g.add(st) } const roof = box(len + 1, .15, rows * 1.1 + 1.5, mat(0xe8e2d6, .6)); roof.position.set(0, rows * .9 + 2.6, -rows * .55 + .3); g.add(roof); [-1, 1].forEach(k => { const c = cyl(.08, .08, rows * .9 + 2.6, mat(0xdddddd, .4, .5), 8); c.position.set(k * len / 2, (rows * .9 + 2.6) / 2, .5); g.add(c) }); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); return g };
  const rows = lite ? 4 : 7;
  stand(30, rows, 0, -9.5, 0); if (!lite) { stand(12, 5, -17.5, -2, Math.PI / 2.6); stand(12, 5, 17.5, -2, -Math.PI / 2.6) }
  const banTex = canvasTex(1024, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, TEAMS.r.c); g.addColorStop(.48, TEAMS.r.c); g.addColorStop(.52, TEAMS.b.c); g.addColorStop(1, TEAMS.b.c); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${TEAMS.r.e || ''} ${TEAMS.r.n || ''}`, 256, 50); x.fillText(`${TEAMS.b.n || ''} ${TEAMS.b.e || ''}`, 768, 50); x.font = '900 40px sans-serif'; x.fillText('🪢', 512, 50) });
  const ban = new T3.Mesh(new T3.PlaneGeometry(22, 1.1), new T3.MeshStandardMaterial({ map: banTex, roughness: .7 })); ban.position.set(0, .55, -8.85); scene.add(ban);
  const fanFlags = []; if (!lite) for (let i = 0; i < 14; i++) { const t = i % 2 ? 'b' : 'r', fg = new T3.PlaneGeometry(.7, .45, 6, 2), f = new T3.Mesh(fg, new T3.MeshStandardMaterial({ color: col(TEAMS[t].c), side: T3.DoubleSide, roughness: .8 })); const r = (Math.random() * rows) | 0; f.position.set((t === 'r' ? -1 : 1) * rnd(1.5, 13), 2 + r * .9, -9.5 - r * 1.1 + .2); scene.add(f); fanFlags.push({ f, base: fg.attributes.position.array.slice(), ph: Math.random() * 6, x: f.position.x }) }

  /* ---------- light: low golden sun, warm bounce ---------- */
  scene.add(new T3.HemisphereLight(0xcfe3ff, 0x5a4a2a, .62));
  const key = new T3.DirectionalLight(0xffe2b8, 1.55); key.position.set(-14, 16, 12); key.castShadow = !lite; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -14, right: 14, top: 9, bottom: -9, near: 1, far: 60 }); key.shadow.bias = -.0004; scene.add(key);
  const rim = new T3.DirectionalLight(0xffb27a, .45); rim.position.set(12, 6, -14); scene.add(rim);

  /*PEOPLE*/

  /* ---------- the rope: a twisted tube that sags, trembles under tension and jerks with every pull ---------- */
  const ropeTex = canvasTex(512, 64, (x, w, h) => { x.fillStyle = '#c9a66b'; x.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 14) { x.strokeStyle = '#a07f48'; x.lineWidth = 6; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.strokeStyle = 'rgba(255,235,190,.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(i + 5, 0); x.lineTo(i + 5 + h, h); x.stroke() } }, [40, 1]);
  const RL = 22, rig = new T3.Group(); scene.add(rig);   // the rope and both teams move together
  const ropeG = new T3.CylinderGeometry(.045, .045, RL, 10, 160, true); ropeG.rotateZ(Math.PI / 2);
  const rope = new T3.Mesh(ropeG, new T3.MeshStandardMaterial({ map: ropeTex, roughness: .85 })); rope.position.y = 1.2; rope.castShadow = !lite; rig.add(rope);
  const rBase = ropeG.attributes.position.array.slice();
  const knot = new T3.Group(); knot.position.y = 1.2; rig.add(knot);
  const kn = new T3.Mesh(new T3.SphereGeometry(.1, 14, 10), mat(0xa07f48, .8)); kn.scale.set(1.5, 1, 1); knot.add(kn);
  const ribG = new T3.PlaneGeometry(.12, .6, 1, 6); ribG.translate(0, -.3, 0); const ribbon = new T3.Mesh(ribG, new T3.MeshStandardMaterial({ color: col('#ffd23f'), side: T3.DoubleSide, roughness: .6, emissive: col('#ffb000'), emissiveIntensity: .25 })); knot.add(ribbon);
  const ribBase = ribG.attributes.position.array.slice();
  const cone = new T3.Mesh(new T3.ConeGeometry(.16, .32, 4), new T3.MeshBasicMaterial({ color: col('#ffd23f') })); cone.rotation.x = Math.PI; cone.position.y = 1.0; knot.add(cone);

  /* ---------- the pullers ---------- */
  const MAX = lite ? 4 : 6, P = [];
  ['r', 'b'].forEach(t => { for (let i = 0; i < MAX; i++) { const m = mkPlayer(t, i); scene.remove(m.root); rig.add(m.root); const s = t === 'r' ? -1 : 1; const p = { t, i, m, s, x: s * (1.35 + i * 1.05), z: (i % 2 ? -.2 : .2), ph: Math.random() * 6, heave: 0, hd: 0, fall: 0, cel: 0, v: true }; m.root.position.set(p.x, 0, p.z); m.root.rotation.y = -s * Math.PI / 2; P.push(p) } });
  const ref = mkPlayer('r', 31, true), refP = { m: ref, x: 0, z: -2.2, arm: 0 }; ref.root.position.set(0, 0, -2.2); ref.root.rotation.y = .25;
  const whistle = new T3.Mesh(new T3.CylinderGeometry(.02, .02, .07, 8), mat(0xc0c0c0, .3, .8)); ref.arms[1].el.add(whistle); whistle.position.set(0, -.34, .03);
  const shown = { r: 3, b: 3 };
  const setVis = () => P.forEach(p => { p.v = p.i < shown[p.t]; p.m.root.visible = p.v });
  setVis();

  /* ---------- particles: turf and dust at the feet, mud splashes, confetti ---------- */
  const parts = [], pg = new T3.SphereGeometry(.035, 5, 4), dustM = mat(0x7a5a38, 1), turfM = mat(0x3f8a32, 1), mudM = mat(0x3d2716, .3);
  const puff = (x, z, n, m, up = 1.6, spd = 1.5) => { for (let i = 0; i < n; i++) { const o = new T3.Mesh(pg, m); o.position.set(x, .05, z); scene.add(o); parts.push({ o, vx: rnd(-spd, spd), vy: rnd(.6, up) * 1.6, vz: rnd(-spd, spd) * .6, life: rnd(.6, 1.2) }) } };
  const confM = ['#ffd23f', '#ff4d6d', '#3ddc97', '#4cc9f0', '#ffffff'].map(c => new T3.MeshBasicMaterial({ color: col(c), side: T3.DoubleSide })), confG = new T3.PlaneGeometry(.09, .05);
  const confetti3 = () => { for (let i = 0; i < (lite ? 60 : 220); i++) { const o = new T3.Mesh(confG, confM[i % confM.length]); o.position.set(rnd(-9, 9), rnd(6, 10), rnd(-3, 4)); scene.add(o); parts.push({ o, vx: rnd(-.4, .4), vy: rnd(-1.4, -.6), vz: rnd(-.2, .2), life: rnd(5, 8), conf: true, spin: rnd(2, 8) }) } };
  function stepParts(dt) { for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.life -= dt; if (q.conf) { q.o.position.x += (q.vx + Math.sin(tNow * 3 + i) * .3) * dt; q.o.position.y += q.vy * dt; q.o.rotation.x += q.spin * dt; q.o.rotation.y += q.spin * .7 * dt } else { q.vy -= 9.8 * dt; q.o.position.x += q.vx * dt; q.o.position.y = Math.max(.02, q.o.position.y + q.vy * dt); q.o.position.z += q.vz * dt } if (q.life <= 0 || (q.conf && q.o.position.y < 0)) { scene.remove(q.o); parts.splice(i, 1) } } }

  /* ---------- sound: everything continuous and real (CC0 recordings) ---------- */
  const A = (() => { try { return audio() } catch (e) { return null } })();
  const loops = {};
  const loop = (n, v) => { if (!A) return null; const g = A.createGain(); g.gain.value = 0; g.connect(sndOut(A)); const o = { g, s: null, want: v }; sndLoad(n).then(b => { if (!b || !alive) return; const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(); o.s = s; g.gain.setTargetAtTime(o.want, A.currentTime, .8) }).catch(() => {}); loops[n] = o; return o };
  const lset = (n, v, tc = .4, rate) => { const o = loops[n]; if (!o || !A) return; o.want = v; if (o.s) { o.g.gain.setTargetAtTime(v, A.currentTime, tc); if (rate) o.s.playbackRate.setTargetAtTime(rate, A.currentTime, .5) } };
  const VL = lite ? .55 : 1;
  ['tg_snatch1', 'tg_snatch2', 'tg_snatch3', 'tg_heave', 'tg_whistle', 'tg_cheer', 'tg_splat'].forEach(n => { try { sndLoad(n) } catch (e) {} });
  loop('tg_crowd', .34 * VL); loop('tg_drum', .12 * VL); loop('tg_rope', .05 * VL);
  const play = (n, v = 1, o) => { try { return sndPlay(n, v * VL, o) } catch (e) { return null } };

  /* ---------- state ---------- */
  const G = { off: 0, want: 0, heat: 0, jerk: 0, phase: 'play', win: null, endAt: 0, shake: 0, last: { r: 0, b: 0 } };
  let tNow = 0;

  function pose(p, dt) {
    const m = p.m, k = p.heave = Math.max(0, p.heave - dt * 2.2), h = Math.sin(Math.min(1, k) * Math.PI);
    const tremble = Math.sin(tNow * 31 + p.ph) * .012 * (1 + G.heat), breath = Math.sin(tNow * 2.2 + p.ph) * .02;
    if (p.fall > 0) {   // pulled off their feet: tip forward into the grass
      const f = Math.min(1, (tNow - p.fall) * 1.8), e = 1 - Math.pow(1 - f, 3);
      m.body.rotation.x = -.45 + e * 1.95; m.root.position.y = -e * .12; m.root.position.x = p.x + p.s * -1 * e * .55;
      m.arms.forEach(a => { a.s0.rotation.x = -1.3 - e * 1.3; a.el.rotation.x = -.2 });
      m.legs.forEach((l, j) => { l.th.rotation.x = j ? .2 : -.5 + e * .6; l.kn.rotation.x = .3 }); return;
    }
    if (p.cel > 0) {   // winners: jump with fists up
      const c = tNow - p.cel, j = Math.abs(Math.sin(c * 5.2 + p.ph)) * .38;
      m.root.position.y = j; m.body.rotation.x += (0 - m.body.rotation.x) * Math.min(1, dt * 6); m.root.position.x = p.x;
      m.arms.forEach((a, i) => { a.s0.rotation.x = -2.9 + Math.sin(c * 10 + i) * .2; a.s0.rotation.z = (i ? 1 : -1) * .35; a.el.rotation.x = -.35 });
      m.legs.forEach((l, i) => { l.th.rotation.x = -j * .9 * (i ? 1 : .6); l.kn.rotation.x = j * 1.6 }); return;
    }
    // the classic pulling stance: heels dug in, body leaning back, arms locked forward on the rope
    const lean = -.48 - h * .22 - G.heat * .06 + breath;
    m.body.rotation.x = lean + tremble; m.root.position.y = 0; m.root.position.x = p.x + p.s * h * .12;
    m.legs[0].th.rotation.x = -.95 - h * .2; m.legs[0].kn.rotation.x = .55 + h * .2;
    m.legs[1].th.rotation.x = -.25 + h * .25; m.legs[1].kn.rotation.x = .25;
    m.arms.forEach((a, i) => { a.s0.rotation.x = -.9 - lean * .5 + tremble * 2; a.s0.rotation.z = (i ? -1 : 1) * .18; a.el.rotation.x = -.12 - h * .25 });
    m.head.rotation.x = .25 + h * .1;
  }

  function stepRope(dt) {
    G.jerk = Math.max(0, G.jerk - dt * 3); G.heat = Math.max(0, G.heat - dt * .18);
    const a = ropeG.attributes.position.array, sag = .06, vib = .006 + G.heat * .008, jk = G.jerk * .05;
    for (let i = 0; i < a.length; i += 3) { const x = rBase[i], u = x / (RL / 2); a[i + 1] = rBase[i + 1] - sag * (1 - u * u) * .4 + Math.sin(x * 9 + tNow * 40) * vib + Math.sin(x * 2 - tNow * 18) * jk; a[i + 2] = rBase[i + 2] + Math.sin(x * 5 + tNow * 23) * vib * .5 }
    ropeG.attributes.position.needsUpdate = true;
    const r = ribG.attributes.position.array; for (let i = 0; i < r.length; i += 3) { const y = -ribBase[i + 1]; r[i + 2] = ribBase[i + 2] + Math.sin(tNow * 7 - y * 6) * .06 * y * (1 + G.heat) + G.jerk * .1 * y }
    ribG.attributes.position.needsUpdate = true; cone.position.y = 1.02 + Math.sin(tNow * 3) * .03; cone.rotation.y += dt * 2;
  }
  function wave(o, amp, sp) { const a = o.f.geometry.attributes.position.array, b = o.base; for (let i = 0; i < a.length; i += 3) { const u = b[i] + .45; a[i + 2] = b[i + 2] + Math.sin(u * 6 - tNow * sp + (o.ph || 0)) * amp * u } o.f.geometry.attributes.position.needsUpdate = true }

  /* ---------- camera: a low broadcast angle that leans toward the action ---------- */
  const camPos = new T3.Vector3(0, 3.4, 12.5), camLook = new T3.Vector3(0, 1.1, 0);
  // the drone: every so often the camera lifts off and circles the two teams, then settles back on the broadcast angle
  const D = { st: -1, next: lite ? 18 : 12, len: 10 };
  function camera(dt) {
    if (window.__TGCAM) { const c = window.__TGCAM; cam.position.set(...c.p); cam.lookAt(...c.l); return }
    if (G.phase === 'play' && D.st < 0 && tNow > D.next) { D.st = tNow; D.a0 = rnd(-.4, .4); D.dir = Math.random() < .5 ? 1 : -1 }
    if (D.st >= 0) {
      const k = (tNow - D.st) / D.len;
      if (k >= 1 || G.phase !== 'play') { D.st = -1; D.next = tNow + rnd(20, 28) }
      else {
        const e = k * k * (3 - 2 * k), a = D.a0 + D.dir * e * Math.PI * 2, r = 9.5 - Math.sin(k * Math.PI) * 2.5, cx = G.off * WIN;
        const tp = new T3.Vector3(cx + Math.sin(a) * r, 2.4 + Math.sin(k * Math.PI) * 4.2, Math.cos(a) * r), tl = new T3.Vector3(cx, 1.0, 0);
        const f = Math.min(1, dt * (k < .12 || k > .88 ? 1.6 : 3)); camPos.lerp(tp, f); camLook.lerp(tl, f);
        cam.position.copy(camPos); cam.lookAt(camLook); return;
      }
    }
    const x = G.off * WIN, near = Math.abs(G.off) > .6;
    const tp = new T3.Vector3(x * .5 + Math.sin(tNow * .12) * 1.2, near ? 2.8 : 3.4, near ? 10.2 : (lite ? 11.5 : 12.5)), tl = new T3.Vector3(x * .7, 1.0, 0);
    if (G.phase === 'end') { const a = tNow * .14; tp.set(Math.sin(a) * 9 + (G.win === 'd' ? 0 : (G.win === 'r' ? -2 : 2)), 3.6, Math.cos(a) * 9 + 3); tl.set(G.win === 'r' ? -3 : G.win === 'b' ? 3 : 0, 1, 0) }
    camPos.lerp(tp, Math.min(1, dt * 1.4)); camLook.lerp(tl, Math.min(1, dt * 2));
    G.shake = Math.max(0, G.shake - dt * 2.5); const sh = G.shake * .05;
    cam.position.set(camPos.x + rnd(-sh, sh), camPos.y + rnd(-sh, sh), camPos.z); cam.lookAt(camLook);
  }

  /* ---------- loop ---------- */
  let alive = true, raf = 0, last = performance.now(), aud = 0;
  const size = () => { const w = host.clientWidth || 640, h = host.clientHeight || 360; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  function frame(t) {
    if (!alive) return; if (!host.isConnected) return api.stop(); raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) return; tNow += dt;
    // the rig slides toward the score, overshooting a little like a real rope
    const tx = (G.phase === 'end' && G.win && G.win !== 'd' ? (G.win === 'b' ? 1 : -1) * (WIN + 1.6) : G.want * WIN);
    G.vel = (G.vel || 0) + ((tx - G.off * WIN) * 10 - (G.vel || 0) * 5.5) * dt; G.off += G.vel * dt / WIN; rig.position.x = G.off * WIN;
    P.forEach(p => p.v && pose(p, dt));
    if (refP.arm > 0) { refP.arm = Math.max(0, refP.arm - dt); ref.arms[1].s0.rotation.x = -2.6; ref.arms[1].el.rotation.x = -1.6 } else { ref.arms[1].s0.rotation.x += (-.1 - ref.arms[1].s0.rotation.x) * dt * 4; ref.arms[1].el.rotation.x *= .9 }
    ref.root.rotation.y = Math.atan2(rig.position.x - refP.x, 2.2) * .6 + .1; ref.root.position.x = refP.x = refP.x + (rig.position.x * .4 - refP.x) * dt;
    stepRope(dt); stepParts(dt); flags.forEach(f => wave(f, .08, 6)); fanFlags.forEach(f => { wave(f, .1, 8); f.f.position.y += Math.sin(tNow * 4 + f.ph) * .004 * (1 + G.heat * 3) });
    const cheer = G.heat + (G.phase === 'end' ? 1.5 : 0); rowsM.forEach(r => { r.p.position.y = r.y + Math.max(0, Math.sin(tNow * 9 + r.ph)) * .05 * cheer });
    clouds.forEach(c => { c.position.x += dt * .6; if (c.position.x > 170) c.position.x = -170 });
    camera(dt);
    if ((aud += dt) > .25 && G.phase === 'play') { aud = 0; const ten = Math.min(1, Math.abs(G.off) / 1 + G.heat * .35); lset('tg_drum', (.1 + ten * .3) * VL, .6, .92 + ten * .3); lset('tg_rope', (.03 + G.heat * .16) * VL, .3); lset('tg_crowd', (.3 + Math.min(.5, G.heat * .35) + (Math.abs(G.off) > .65 ? .15 : 0)) * VL, .5) }
    R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);
  setTimeout(() => { if (!alive) return; refP.arm = 1.4; play('tg_whistle', .8); }, 500);

  const api = {
    setOff(off) { G.want = clamp(off, -1.25, 1.25) },
    setTeams(r, b) { const nr = clamp(r, 1, MAX), nb = clamp(b, 1, MAX); if (nr !== shown.r || nb !== shown.b) { shown.r = nr; shown.b = nb; setVis() } },
    pull(t, pw = 1) {   // one correct answer: the team heaves together
      if (G.phase !== 'play') return; const s = t === 'r' ? -1 : 1;
      P.forEach(p => { if (p.t === t && p.v) setTimeout(() => { p.heave = 1; if (!lite && Math.random() < .6) puff(rig.position.x + p.x + s * .1, p.z, 3, Math.random() < .5 ? turfM : dustM, 1, 1.2) }, p.i * 45 + rnd(0, 60)) });
      G.jerk = 1; G.heat = Math.min(2.4, G.heat + (pw > 1 ? .7 : .45)); G.shake = Math.max(G.shake, pw > 1 ? .9 : .5);
      // the pull: the rope snapping tight in their hands, and the team's "heave!" on strong pulls (or now and then)
      const q = now(); if (q - G.last[t] > .2) { G.last[t] = q; play('tg_snatch' + (1 + ((Math.random() * 3) | 0)), .75 + (pw > 1 ? .2 : 0), { rate: rnd(.85, 1.1) }); if ((pw > 1 || q - (G.hv || 0) > 2.5) && q - (G.hv || 0) > 1) { G.hv = q; play('tg_heave', .6, { rate: t === 'r' ? rnd(.95, 1.02) : rnd(1.04, 1.12) }) } }
    },
    scr(t) {   // where a team stands on screen (for the name pop-ups)
      const ps = P.filter(p => p.t === t && p.v), v = new T3.Vector3(rig.position.x + (ps.length ? ps.reduce((a, p) => a + p.x, 0) / ps.length : (t === 'r' ? -3 : 3)), 2.2, 0).project(cam);
      return { x: (v.x + 1) / 2 * host.clientWidth, y: (1 - v.y) / 2 * host.clientHeight };
    },
    final(w) {
      if (G.phase === 'end') return; G.phase = 'end'; G.win = w; refP.arm = 2; play('tg_whistle', .95);
      lset('tg_drum', 0, .4); lset('tg_rope', 0, .3); lset('tg_crowd', .55 * VL, .6);
      setTimeout(() => { play('tg_cheer', .9); G.heat = 2.4; if (!lite || true) confetti3() }, 700);
      if (w === 'd') { P.forEach(p => { if (p.v) p.cel = tNow + .9 + Math.random() * .4 }); return }
      P.forEach(p => { if (!p.v) return; if (p.t === w) p.cel = tNow + 1.1 + Math.random() * .4; else setTimeout(() => { p.fall = tNow; puff(rig.position.x + p.x, p.z, lite ? 4 : 10, mudM, 2, 2) }, 450 + p.i * 110) });
      setTimeout(() => { play('tg_splat', .8); setTimeout(() => play('tg_splat', .6, { rate: .85 }), 220); G.shake = 1.2 }, 650);
    },
    drone() { D.next = 0 },
    done: () => G.phase === 'end',
    stop() { if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); Object.values(loops).forEach(o => { try { o.g.gain.setTargetAtTime(0, A.currentTime, .3); setTimeout(() => { try { o.s && o.s.stop(); o.g.disconnect() } catch (e) {} }, 1200) } catch (e) {} }); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose() }) }); R.dispose(); R.domElement.remove() },
    _dbg: { G, P, cam, scene, R },
  };
  return api;
}

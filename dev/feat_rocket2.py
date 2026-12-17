# Turbo ball ("كورة التيربو"): the car-football match gets its own arena, cars, effects and sounds.
# Original look in the car-soccer genre (no other game's name, cars, arena, music or sounds):
# - 4 cars a side (keeper, defender, two strikers) on a neon arena floor with glass walls, curved ramps and glowing goals;
# - sleek cars with underglow, spoiler and boost flames, boost trails, jumps to meet a high ball;
# - goal blast (burst, shock ring, flash, camera shake), countdown beeps at kick-off, arena horn instead of a whistle;
# - an arena crowd in team colours waving glow sticks; indoor arena ambience and a goal horn (CC0 sounds already in /snd),
#   synthesized ball hits, boost whooshes and a soft engine hum.
# Same quiz rules as before: it is still the football match with rl:1.

CODE = r'''
  /* ---------- turbo ball: arena, cars, effects, sounds ---------- */
  const RL2 = { on: false, cars: [], parts: [], free: [], blast: [], ring: null, ph: 'play', shake: 0, flash: 0, hum: null, sticks: null, sb: [], wh: 0, k: 0 };
  const rlc = h => new T3.Color(h).convertSRGBToLinear();
  const rlTeam = t => (TEAMS[t] || {}).c || '#7c5cff';
  // --- sounds (synthesized, original) ---
  function rlNoise(a, dur) { const n = Math.max(1, Math.round(a.sampleRate * dur)), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; return s }
  function rlBonk() {
    const a = audio(); if (!a) return; const t = a.currentTime, out = sndOut(a);
    const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(380 + Math.random() * 90, t); o.frequency.exponentialRampToValueAtTime(120, t + .2);
    g.gain.setValueAtTime(.34, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(out); o.start(t); o.stop(t + .32);
    const n = rlNoise(a, .14), f = a.createBiquadFilter(), g2 = a.createGain(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 1.4;
    g2.gain.setValueAtTime(.22, t); g2.gain.exponentialRampToValueAtTime(.001, t + .14); n.connect(f).connect(g2).connect(out); n.start(t);
  }
  function rlWhoosh(v = .16) {
    const a = audio(); if (!a) return; const t = a.currentTime, n = rlNoise(a, .7), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(2600, t + .45);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .12); g.gain.exponentialRampToValueAtTime(.0001, t + .65);
    n.connect(f).connect(g).connect(sndOut(a)); n.start(t);
  }
  function rlBoom() {
    const a = audio(); if (!a) return; const t = a.currentTime, out = sndOut(a);
    const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(32, t + .9);
    g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(g).connect(out); o.start(t); o.stop(t + 1.2);
    const n = rlNoise(a, 1.4), f = a.createBiquadFilter(), g2 = a.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(160, t + 1.2);
    g2.gain.setValueAtTime(.4, t); g2.gain.exponentialRampToValueAtTime(.001, t + 1.35); n.connect(f).connect(g2).connect(out); n.start(t);
  }
  function rlHorn(v = .5) {
    const a = audio(); if (!a) return; const t = a.currentTime, f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = 1500;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09 * (.5 + v), t + .05); g.gain.setValueAtTime(.09 * (.5 + v), t + .55); g.gain.exponentialRampToValueAtTime(.0001, t + .9);
    [233, 294, 349].forEach(fr => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + .95) });
    f.connect(g).connect(sndOut(a));
  }
  function rlBeeps() {
    const a = audio(); if (!a) return; const t0 = a.currentTime, out = sndOut(a);
    [[0, 620, .16], [.5, 620, .16], [1, 620, .16], [1.5, 930, .5]].forEach(([d, fr, len]) => { const o = a.createOscillator(), g = a.createGain(), t = t0 + d; o.type = 'square'; o.frequency.value = fr;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .01); g.gain.setValueAtTime(.07, t + len - .04); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02) });
  }
  const rlWh = v => sq.rl ? rlHorn(v) : FX.whistle(v);
  function rlHumStart() {
    const a = audio(); if (!a) return null; const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0;
    const o1 = a.createOscillator(), o2 = a.createOscillator(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o1.frequency.value = 52; o2.frequency.value = 78.5;
    o1.connect(f); o2.connect(f); f.connect(g).connect(sndOut(a)); o1.start(); o2.start();
    return { a, f, g, o1, o2, stop() { try { o1.stop(); o2.stop(); g.disconnect() } catch (e) {} } };
  }
  // --- textures ---
  const rlGlow = cnv(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w) });
  // --- the car (original design) ---
  function rlCar2(p) {
    const T = T3, c = rlTeam(p.t), root = new T.Group(), g = new T.Group(); g.rotation.y = -Math.PI / 2; root.add(g); const body = new T.Group(); g.add(body);
    const paint = new T.MeshStandardMaterial({ color: rlc(c), roughness: .28, metalness: .55 }), dark = new T.MeshStandardMaterial({ color: rlc('#151a2e'), roughness: .5, metalness: .4 });
    const glass = new T.MeshStandardMaterial({ color: rlc('#0d1530'), roughness: .08, metalness: .8, emissive: rlc(c), emissiveIntensity: .12 });
    const shp = new T.Shape(); [[-1.4, .34], [1.42, .34], [1.55, .5], [1.45, .62], [.55, .86], [.05, 1.22], [-.8, 1.24], [-1.32, 1.0], [-1.42, .7]].forEach(([x, y], i) => i ? shp.lineTo(x, y) : shp.moveTo(x, y)); shp.closePath();
    const eg = new T.ExtrudeGeometry(shp, { depth: 1.46, bevelEnabled: true, bevelThickness: .08, bevelSize: .07, bevelSegments: 2, curveSegments: 4 }); eg.translate(0, 0, -.73);
    const ch = new T.Mesh(eg, paint); body.add(ch);
    const win = new T.Mesh(new T.BoxGeometry(.92, .3, 1.66), glass); win.position.set(-.34, 1.02, 0); body.add(win);
    const ws = new T.Mesh(new T.BoxGeometry(.55, .05, 1.5), glass); ws.position.set(.32, 1.05, 0); ws.rotation.z = -.62; body.add(ws);
    [-.82, .82].forEach(z => { const st = new T.Mesh(new T.BoxGeometry(2.2, .09, .02), new T.MeshBasicMaterial({ color: 0xffffff })); st.position.set(.05, .56, z); st.rotation.z = .02; body.add(st) });
    const fin = new T.Mesh(new T.BoxGeometry(.32, .05, 1.7), dark); fin.position.set(-1.32, 1.42, 0); body.add(fin);
    [-.6, .6].forEach(z => { const s = new T.Mesh(new T.BoxGeometry(.07, .3, .07), dark); s.position.set(-1.22, 1.28, z); body.add(s) });
    const scoop = new T.Mesh(new T.BoxGeometry(.5, .08, .5), dark); scoop.position.set(.75, .82, 0); scoop.rotation.z = -.25; body.add(scoop);
    [-.48, .48].forEach(z => { const hl = new T.Mesh(new T.BoxGeometry(.06, .09, .34), new T.MeshBasicMaterial({ color: 0xf2fbff, toneMapped: false })); hl.position.set(1.52, .52, z); body.add(hl);
      const tl = new T.Mesh(new T.BoxGeometry(.05, .08, .38), new T.MeshBasicMaterial({ color: 0xff2d55, toneMapped: false })); tl.position.set(-1.47, .86, z); body.add(tl) });
    const noz = new T.Mesh(new T.CylinderGeometry(.2, .26, .22, 14), dark); noz.rotation.z = Math.PI / 2; noz.position.set(-1.5, .66, 0); body.add(noz);
    const n = p.role === 'gk' ? 1 : (p.i % 11) + 1;
    const num = cnv(128, 128, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.fillStyle = c; x.font = "900 78px 'Baloo Bhaijaan 2', Tahoma"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 70) });
    const nm = new T.Mesh(new T.PlaneGeometry(.52, .52), new T.MeshBasicMaterial({ map: num, transparent: true })); nm.rotation.x = -Math.PI / 2; nm.position.set(-.38, 1.255, 0); body.add(nm);
    const tyre = new T.MeshStandardMaterial({ color: rlc('#111318'), roughness: .85 }), rim = new T.MeshStandardMaterial({ color: rlc(c), roughness: .3, metalness: .7, emissive: rlc(c), emissiveIntensity: .25 });
    const wheels = []; [[.98, .8], [.98, -.8], [-.92, .8], [-.92, -.8]].forEach(([x, z]) => { const w = new T.Group(); w.position.set(x, .46, z);
      const ty = new T.Mesh(new T.CylinderGeometry(.46, .46, .4, 20), tyre); ty.rotation.x = Math.PI / 2; w.add(ty);
      const rm = new T.Mesh(new T.CylinderGeometry(.25, .25, .42, 6), rim); rm.rotation.x = Math.PI / 2; w.add(rm); body.add(w); wheels.push(w) });
    const ug = new T.Mesh(new T.PlaneGeometry(3.4, 2.1), new T.MeshBasicMaterial({ map: rlGlow, color: rlc(c), transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); ug.rotation.x = -Math.PI / 2; ug.position.y = .04; body.add(ug);
    const flameG = new T.ConeGeometry(.24, 1.5, 12);
    const flame = new T.Mesh(flameG, new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); flame.rotation.z = Math.PI / 2; flame.position.set(-2.25, .66, 0); flame.visible = false; body.add(flame);
    const fl2 = new T.Mesh(flameG, new T.MeshBasicMaterial({ color: rlc(c), transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fl2.scale.set(1.7, 1.2, 1.7); fl2.rotation.z = Math.PI / 2; fl2.position.set(-2.3, .66, 0); fl2.visible = false; body.add(fl2);
    if (!opt.lite) root.traverse(o => { if (o.isMesh && o !== ug && o !== flame && o !== fl2) o.castShadow = true });
    root.scale.setScalar(1.35); scene.add(root);
    return { p, root, body, wheels, flame, fl2, kick: -9, lx: p.x, lz: p.z, boost: false, air: 0 };
  }
  // --- the arena ---
  function rlArena() {
    const T = T3, lite = !!opt.lite, cr = rlTeam('r'), cb = rlTeam('b');
    scene.background = cnv(4, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05030f'); g.addColorStop(.5, '#1a1240'); g.addColorStop(.85, '#3b1f5e'); g.addColorStop(1, '#5a2a6e'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
    scene.fog.color.set(0x140f2e);
    const mix = (h, a) => { const c = new T.Color(h); return `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${a})` };
    pitch.material.map = cnv(2048, 1326, (x, w, h) => {
      x.fillStyle = '#16193a'; x.fillRect(0, 0, w, h);
      let g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, mix(cr, .34)); g.addColorStop(.48, mix(cr, .06)); g.addColorStop(.52, mix(cb, .06)); g.addColorStop(1, mix(cb, .34)); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 2; const r = 30;
      for (let row = -1; row < h / (r * 1.5) + 1; row++) for (let c = -1; c < w / (r * 1.73) + 1; c++) { const cx = c * r * 1.732 + (row % 2) * r * .866, cy = row * r * 1.5; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) } x.closePath(); x.stroke() }
      const neon = (col, lw, f) => { x.save(); x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 18; x.lineWidth = lw; f(); x.restore() };
      neon('rgba(255,255,255,.85)', 6, () => { x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); x.beginPath(); x.arc(w / 2, h / 2, 190, 0, 7); x.stroke() });
      neon(cr, 8, () => { x.strokeRect(6, 6, w / 2 - 6, h - 12); x.beginPath(); x.roundRect ? x.roundRect(-40, h / 2 - 230, 300, 460, 60) : x.rect(-40, h / 2 - 230, 300, 460); x.stroke() });
      neon(cb, 8, () => { x.strokeRect(w / 2, 6, w / 2 - 6, h - 12); x.beginPath(); x.roundRect ? x.roundRect(w - 260, h / 2 - 230, 300, 460, 60) : x.rect(w - 260, h / 2 - 230, 300, 460); x.stroke() });
      x.fillStyle = 'rgba(255,255,255,.10)'; x.font = "800 110px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BoardPlus', w / 2, h / 2 + 6);
    });
    pitch.material.roughness = .5; pitch.material.metalness = .2; pitch.material.needsUpdate = true;
    apron.material.color.set(0x0b0c1e);
    standMat.color.set(0x1b1736);
    // glass walls with neon tops, and curved ramps along the long sides
    const glassM = new T.MeshStandardMaterial({ color: 0xa9b8ff, transparent: true, opacity: .1, roughness: .05, metalness: .2, depthWrite: false, side: T.DoubleSide });
    const neonM = c => new T.MeshBasicMaterial({ color: rlc(c), toneMapped: false });
    const box = (sx, sy, sz, m, x0, y0, z0) => { const o = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); o.position.set(x0, y0, z0); scene.add(o); return o };
    const W = 37, L = X + 1.8, HW = 6.2;
    [-1, 1].forEach(s => {
      box(2 * L, 6, .2, glassM, 0, 3, s * W);
      box(L, .22, .3, neonM(cr), -L / 2, 6, s * W); box(L, .22, .3, neonM(cb), L / 2, 6, s * W);
      const rg = new T.CylinderGeometry(3, 3, 2 * L, 18, 1, true, Math.PI * 1.5, Math.PI / 2); rg.rotateZ(Math.PI / 2);
      const ramp = new T.Mesh(rg, new T.MeshStandardMaterial({ color: 0x1e2148, roughness: .45, metalness: .25, side: T.DoubleSide })); ramp.position.set(0, 3, s * (W - 3)); if (s < 0) ramp.rotation.y = Math.PI; ramp.receiveShadow = !lite; scene.add(ramp);
      box(2 * L, .08, .12, neonM('#ffffff'), 0, .05, s * (W - 3.05)).material.color.multiplyScalar(.6);
    });
    [-1, 1].forEach(s => { const col = s < 0 ? cr : cb, len = W - HW;
      [-1, 1].forEach(k => { box(.2, 6, len, glassM, s * L, 3, k * (HW + len / 2)); box(.3, .22, len, neonM(col), s * L, 6, k * (HW + len / 2)) });
      box(.2, 2, 2 * HW, glassM, s * L, 5, 0); box(.3, .22, 2 * HW, neonM(col), s * L, 6, 0);
    });
    // goals: bigger for the big ball, glowing frames, team-coloured nets
    nets.forEach(nt => { const g = nt.back.parent, t = nt.s < 0 ? 'r' : 'b', c = rlc(rlTeam(t)); g.scale.setScalar(1.6);
      const m = new T.MeshBasicMaterial({ color: c, toneMapped: false }), tube = (l, r) => new T.Mesh(new T.CylinderGeometry(r, r, l, 10), m);
      [-3.66, 3.66].forEach(z => { const p1 = tube(2.5, .11); p1.position.set(0, 1.25, z); g.add(p1) }); const bar = tube(7.5, .11); bar.rotation.x = Math.PI / 2; bar.position.set(0, 2.47, 0); g.add(bar);
      g.traverse(o => { if (o.material && o.material.map && o.material.transparent && o.material !== m) { o.material.color = c.clone(); o.material.opacity = .55 } });
      const fl = new T.Mesh(new T.PlaneGeometry(2, 7.32), new T.MeshBasicMaterial({ map: rlGlow, color: c, transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(nt.s * 1, .03, 0); g.add(fl);
    });
    // crowd: team colours by side, and glow sticks
    const C2 = new T.Color(), pr = [0xff4d5e, 0xe63946, 0xff7a85, 0xffffff, 0x241c3d], pb = [0x3d8bff, 0x2f6fe0, 0x7fb2ff, 0xffffff, 0x1c2440];
    for (let i = 0; i < NC; i++) { const side = base[i].x < 0 ? pr : pb; body.setColorAt(i, C2.setHex(side[(Math.random() * side.length) | 0]).convertSRGBToLinear()) }
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    const every = lite ? 4 : 2; for (let i = 0; i < NC; i += every) RL2.sb.push(i);
    const st = new T.InstancedMesh(new T.CylinderGeometry(.045, .045, .75, 5), new T.MeshBasicMaterial({ toneMapped: false }), RL2.sb.length);
    RL2.sb.forEach((i, k) => st.setColorAt(k, C2.set(k % 5 === 0 ? '#ffe14d' : base[i].x < 0 ? cr : cb).convertSRGBToLinear()));
    st.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(st); RL2.sticks = st;
    // particles (boost trails and goal blasts)
    for (let i = 0; i < (lite ? 50 : 120); i++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: rlGlow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.visible = false; scene.add(sp); RL2.free.push(sp) }
    const ring = new T.Mesh(new T.RingGeometry(.8, 1, 64), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); ring.visible = false; scene.add(ring); RL2.ring = { m: ring, t: 9 };
  }
  function rlPart(x, y, z, vx, vy, vz, col, life, size, grav) {
    const sp = RL2.free.pop(); if (!sp) return; sp.visible = true; sp.position.set(x, y, z); sp.material.color.copy(col); sp.material.opacity = 1; sp.scale.setScalar(size);
    RL2.parts.push({ sp, vx, vy, vz, life, max: life, size, grav });
  }
  function rlBlast(t) {
    const gx = oppGoalX(t), c = rlc(rlTeam(t)), w = new T3.Color(0xffffff), y = Math.max(B.y, .4) + 1.2;
    for (let i = 0; i < (opt.lite ? 34 : 80); i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2, s = rnd(9, 26); rlPart(gx, y, B.z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 3, Math.sin(a) * Math.cos(e) * s, i % 4 ? c : w, rnd(.9, 1.6), rnd(1.2, 2.6), 14) }
    const r = RL2.ring; r.m.visible = true; r.t = 0; r.m.position.set(gx, .2, B.z); r.m.rotation.set(-Math.PI / 2, 0, 0); r.m.material.color.copy(c);
    RL2.shake = 1.3; RL2.flash = .9; rlBoom(); try { sndPlay('bb_cheer', .55) } catch (e) {}
  }
  function rlSync2(dt) {
    const t = performance.now() / 1000;
    if (!RL2.on) {
      RL2.on = true; RLS.on = true;
      P.forEach(p => { if (p.role === 'ref') { p.m.root.visible = false; return } if (p.t === 'r' || p.t === 'b') RL2.cars.push(rlCar2(p)) });
      const ballTex = cnv(1024, 512, (x, w, h) => { x.fillStyle = '#d7dce6'; x.fillRect(0, 0, w, h); const r = 36; x.strokeStyle = '#5b6478'; x.lineWidth = 6; for (let row = -1; row < h / (r * 1.5) + 1; row++) for (let c = -1; c < w / (r * 1.73) + 1; c++) { const cx = c * r * 1.732 + (row % 2) * r * .866, cy = row * r * 1.5; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) } x.closePath(); x.stroke() } x.fillStyle = '#20e3ff'; x.fillRect(0, h / 2 - 12, w, 24); x.fillStyle = '#e8fdff'; x.fillRect(0, h / 2 - 3, w, 6) });
      RLS.big = new T3.Mesh(new T3.SphereGeometry(1.25, 40, 28), new T3.MeshStandardMaterial({ map: ballTex, roughness: .35, metalness: .45, emissive: rlc('#20e3ff'), emissiveIntensity: .1 })); RLS.big.castShadow = !opt.lite; scene.add(RLS.big);
      [[-40, -27], [40, -27], [-40, 27], [40, 27], [0, -29], [0, 29], [-20, 0], [20, 0]].forEach(([x, z], i) => {
        const pad = new T3.Mesh(new T3.CylinderGeometry(i < 4 ? 1.5 : .9, i < 4 ? 1.7 : 1.05, .12, 24), new T3.MeshBasicMaterial({ color: 0xff9a1f, toneMapped: false })); pad.position.set(x, .06, z); scene.add(pad);
        const orb = new T3.Mesh(new T3.SphereGeometry(i < 4 ? .55 : .32, 16, 12), new T3.MeshBasicMaterial({ color: 0xffc040, toneMapped: false, transparent: true, opacity: .95, blending: T3.AdditiveBlending, depthWrite: false })); orb.position.set(x, .9, z); scene.add(orb); RLS.pads.push(orb) });
      rlArena(); RL2.hum = rlHumStart();
    }
    ball.visible = false;
    if (RLS.big) { RLS.big.position.set(B.x, Math.max(B.y, .22) + 1.03, B.z); RLS.big.quaternion.copy(ball.quaternion) }
    RLS.pads.forEach((o, i) => { o.position.y = .9 + Math.sin(t * 2.4 + i) * .18; o.rotation.y = t });
    const ph = G.phase; if (ph === 'goal' && RL2.ph !== 'goal') rlBlast(G.cel ? G.cel.t : G.lastGoal || 'r'); RL2.ph = ph;
    let spSum = 0, nb = 0;
    for (const u of RL2.cars) {
      const p = u.p, m = p.m; if (m.root.visible) m.root.visible = false;
      const fx = Math.sin(p.face), fz = Math.cos(p.face), sp = Math.hypot(p.vx || 0, p.vz || 0); spSum += sp;
      const cx = p.x - fx * 2.95, cz = p.z - fz * 2.95; u.root.position.set(cx, 0, cz); u.root.rotation.y = p.face;
      u.wheels.forEach(w => { w.rotation.z -= sp * dt / .46 });
      const boost = sp > 5.2 || (ph === 'goal' && sp > 2) || (ph === 'shot' && G.attack && G.attack.p === p); if (boost) nb++;
      if (boost && !u.boost && t - RL2.wh > .7) { RL2.wh = t; rlWhoosh(.12) } u.boost = boost;
      u.flame.visible = u.fl2.visible = boost; if (boost) { u.flame.scale.set(1, .7 + Math.random() * .9, 1); u.fl2.scale.set(1.7, .9 + Math.random() * .7, 1.7) }
      if (m.R.hip.rotation.x < -.9 && t - u.kick > .9) u.kick = t;
      const ln = m.root.rotation.x, cel = Math.abs(m.AL.s.rotation.z) > .5 || Math.abs(m.AR.s.rotation.z) > .5;
      let y = 0, fl = 0, roll = 0;
      const kk = (t - u.kick) / .75; if (kk >= 0 && kk < 1) { y = Math.sin(kk * Math.PI) * 1.4; fl = -kk * Math.PI * 2 * (sp > 3 ? 1 : .25) }
      // aerial: jump up to meet a high ball that comes close
      const bh = Math.max(B.y, .22) + 1.03, nx = cx + fx * 2.1, nz = cz + fz * 2.1, near = Math.hypot(B.x - nx, B.z - nz);
      const wantAir = B.fl && bh > 3 && near < 6 && !(kk >= 0 && kk < 1) ? Math.min(bh - 1.6, 7) : 0;
      u.air += (wantAir - u.air) * Math.min(1, dt * (wantAir > u.air ? 5 : 3)); if (u.air > .3) { y = Math.max(y, u.air); fl = Math.max(fl, Math.min(.7, u.air * .15)); u.flame.visible = u.fl2.visible = true }
      if (!(kk >= 0 && kk < 1) && cel && u.air < .3) { const c = (t * 1.6 + p.i * .37) % 1; y = Math.max(0, Math.sin(c * Math.PI)) * 1.7; u.body.rotation.y = c * Math.PI * 2 } else u.body.rotation.y = 0;
      if (ln > .6) roll = Math.min(2.6, (ln - .6) * 3.2);
      else roll = Math.max(-.12, Math.min(.12, ((u.lx - p.x) * fz - (u.lz - p.z) * fx) * 2));
      u.body.position.y = y; u.body.rotation.z = fl; u.body.rotation.x = roll;
      u.lx = p.x; u.lz = p.z;
      // boost trail
      if (u.flame.visible && Math.random() < (opt.lite ? .35 : .8)) { const c = rlc(rlTeam(p.t)); rlPart(cx - fx * 2.9 + rnd(-.2, .2), y * 1.35 + .9, cz - fz * 2.9 + rnd(-.2, .2), -fx * 2 + rnd(-.6, .6), rnd(0, .8), -fz * 2 + rnd(-.6, .6), Math.random() < .5 ? c : new T3.Color(0xffc060), rnd(.35, .6), rnd(.9, 1.5), 0) }
    }
    // particles and the shock ring
    for (let i = RL2.parts.length - 1; i >= 0; i--) { const q = RL2.parts[i]; q.life -= dt; if (q.life <= 0) { q.sp.visible = false; RL2.free.push(q.sp); RL2.parts.splice(i, 1); continue }
      q.vy -= q.grav * dt; q.sp.position.x += q.vx * dt; q.sp.position.y = Math.max(.1, q.sp.position.y + q.vy * dt); q.sp.position.z += q.vz * dt; const k = q.life / q.max; q.sp.material.opacity = k; q.sp.scale.setScalar(q.size * (.4 + k * .6)) }
    const r = RL2.ring; if (r && r.t < 1.2) { r.t += dt; const k = r.t / 1.2; r.m.scale.setScalar(2 + k * 34); r.m.material.opacity = (1 - k) * .9; if (k >= 1) r.m.visible = false }
    if (RL2.flash > 0) { RL2.flash = Math.max(0, RL2.flash - dt * 1.6); R.toneMappingExposure = .92 + RL2.flash * .9 }
    // crowd glow sticks
    const st = RL2.sticks; if (st && (!opt.lite || (RL2.k = (RL2.k + 1) % 3) === 0)) { const loud = ph === 'goal' || ph === 'end' ? 1 : ph === 'shot' ? .7 : .25, O = RL2.o || (RL2.o = new T3.Object3D());
      RL2.sb.forEach((i, k) => { const b0 = base[i], j = Math.max(0, Math.sin(t * (6 + (i % 7)) + i)) * .35 * loud; O.position.set(b0.x, b0.y + 1.25 + j, b0.z); O.rotation.set(0, 0, Math.sin(t * (2.5 + loud * 4) + i * .7) * (.25 + loud * .5)); O.updateMatrix(); st.setMatrixAt(k, O.matrix) }); st.instanceMatrix.needsUpdate = true }
    // engine hum follows the action
    const h = RL2.hum; if (h) { const tt = h.a.currentTime, v = window.KMUTE || G.phase === 'end' ? 0 : .012 + Math.min(.03, nb * .008), f0 = 46 + spSum / Math.max(1, RL2.cars.length) * 4 + nb * 3; h.g.gain.setTargetAtTime(v, tt, .25); h.o1.frequency.setTargetAtTime(f0, tt, .3); h.o2.frequency.setTargetAtTime(f0 * 1.51, tt, .3); h.f.frequency.setTargetAtTime(260 + nb * 60, tt, .3) }
  }
'''

FORM_OLD = "  const FORM = [['gk', .015, 0],"
FORM_NEW = "  const FORM = sq.rl ? [['gk', .015, 0], ['df', .3, 0], ['fw', .6, -11], ['fw', .62, 11]] : [['gk', .015, 0],"


def apply(s, r1):
    # the engine body (the only place the swaps below may touch)
    a = s.index('function footEngine(')
    b = s.index('\nfunction ', a + 10)
    e = s[a:b]
    e = r1(e, FORM_OLD, CODE + FORM_NEW)
    e = r1(e, "if (sq.rl) try { rlSync(dt) }", "if (sq.rl) try { rlSync2(dt) }")
    # sounds: arena ambience, arena horn instead of the whistle, countdown at kick-off, ball hits, goal horn
    e = r1(e, "G.next = now() + 1.2; FX.whistle(.45);", "G.next = now() + 1.2; if (sq.rl) rlBeeps(); else FX.whistle(.45);")
    assert e.count('FX.whistle(') >= 4
    e = e.replace('FX.whistle(', 'rlWh(').replace('else rlWh(.45);', 'else FX.whistle(.45);').replace('const rlWh = v => sq.rl ? rlHorn(v) : rlWh(v);', 'const rlWh = v => sq.rl ? rlHorn(v) : FX.whistle(v);')
    e = r1(e, "sndBed('stadium', 0)", "sndBed(sq.rl ? 'bb_arena' : 'stadium', 0)")
    e = r1(e, "['goal', 'kick'].forEach(sndLoad)", "(sq.rl ? ['bb_three', 'bb_cheer'] : ['goal', 'kick']).forEach(sndLoad)")
    e = r1(e, "function sfxKick() { try {", "function sfxKick() { if (sq.rl) return rlBonk(); try {")
    e = r1(e, "if (!sndPlay('goal', .95, { fin: .1 }))", "if (!sndPlay(sq.rl ? 'bb_three' : 'goal', .95, { fin: .1 }))")
    # goal banner and camera shake
    e = r1(e, "banner(t, 'هـــدف! ⚽',", "banner(t, sq.rl ? 'هـــدف! 💥' : 'هـــدف! ⚽',")
    e = r1(e, "cam.position.copy(camPos); cam.lookAt(camLook);",
           "cam.position.copy(camPos); if (RL2.shake > 0) { cam.position.x += (Math.random() - .5) * RL2.shake; cam.position.y += (Math.random() - .5) * RL2.shake; RL2.shake = Math.max(0, RL2.shake - dt * 1.6) } cam.lookAt(camLook);")
    e = r1(e, "try { crowd && crowd.bed.stop();", "try { RL2.hum && RL2.hum.stop(); RL2.hum = null } catch (e) {} try { crowd && crowd.bed.stop();")
    s = s[:a] + e + s[b:]
    # with ?dbg in the address, the 3D failure line also shows the error (for checking a device)
    s = r1(s, "el.querySelector('.fb-load').textContent = 'تعذّر تشغيل الملعب ثلاثي الأبعاد على هذا الجهاز' }",
           "el.querySelector('.fb-load').textContent = 'تعذّر تشغيل الملعب ثلاثي الأبعاد على هذا الجهاز' + (/dbg/.test(location.search) ? ' — ' + (e && e.message) : '') }")
    # the new name (original): كورة التيربو
    s = r1(s, '''<button class="btn" id="qCar" title="روكيت ليق: فريقان بالسيارات والكرة العملاقة، بنفس قواعد مباراة كرة القدم">🚀 <span>روكيت ليق</span></button>''',
           '''<button class="btn" id="qCar" title="كورة التيربو: فريقان بالسيارات والكرة العملاقة، بنفس قواعد مباراة كرة القدم">🚀 <span>كورة التيربو</span></button>''')
    s = r1(s, "'🚀 روكيت ليق!'", "'🚀 كورة التيربو!'")
    s = r1(s, "'🚀 نيترو! تمريرة ناجحة'", "'🚀 تيربو! تمريرة ناجحة'")
    return s

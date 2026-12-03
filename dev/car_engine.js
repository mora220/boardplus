function carLaps(n) { return Math.max(2, Math.min(8, Math.ceil((n || 1) / 3))) }
function carEngine(host, sq, opt = {}) {
  const T3 = THREE, lite = !!opt.lite, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const R = new T3.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(lite ? Math.min(devicePixelRatio || 1, 1.5) : Math.min(Math.max(devicePixelRatio || 1, 1.5), 2)); R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap;
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = .95;
  host.prepend(R.domElement);
  const scene = new T3.Scene(), FOV = lite ? 60 : 44, cam = new T3.PerspectiveCamera(FOV, 1, .25, 2200);
  const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t };
  const col = h => new T3.Color(h).convertSRGBToLinear(), rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; return t };
  const TL = new T3.TextureLoader(), tex = (f, srgb = true) => { const t = TL.load('car/' + f); if (srgb) t.encoding = T3.sRGBEncoding; t.anisotropy = R.capabilities.getMaxAnisotropy(); return rep(t) };
  // ---- sky (Poly Haven, CC0): the photo is the background and lights the paint with real reflections
  scene.background = cnv(4, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a6fb8'); g.addColorStop(.5, '#9cc4ea'); g.addColorStop(1, '#dfe9ee'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  TL.load('car/sky.jpg', t => { if (!alive) return t.dispose(); t.mapping = T3.EquirectangularReflectionMapping; t.encoding = T3.sRGBEncoding; scene.background = t; const pm = new T3.PMREMGenerator(R); scene.environment = pm.fromEquirectangular(t).texture; pm.dispose() });
  scene.fog = new T3.Fog(0xc9d9e6, 420, 1600);
  scene.add(new T3.HemisphereLight(0xdfeaff, 0x51663a, .5));
  const SUN = new T3.Vector3(.553, .743, .376).normalize();
  const sun = new T3.DirectionalLight(0xfff0d8, 2.1); sun.castShadow = !lite; sun.shadow.mapSize.set(lite ? 1024 : 4096, lite ? 1024 : 4096); sun.shadow.radius = 2.5;
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 400 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .02; scene.add(sun); scene.add(sun.target);
  // ---- the circuit
  const P = [[0, -60], [70, -62], [105, -48], [116, -14], [92, 8], [58, 12], [40, 36], [52, 68], [26, 94], [-24, 92], [-50, 62], [-88, 58], [-112, 26], [-104, -22], [-66, -54]];
  const curve = new T3.CatmullRomCurve3(P.map(([x, z]) => new T3.Vector3(x * 1.35, 0, z * 1.35)), true, 'centripetal');
  const L = curve.getLength(), W = 16, N = lite ? 600 : 900, dS = L / N;
  const S = []; for (let i = 0; i <= N; i++) { const u = (i % N) / N, p = curve.getPointAt(u), t = curve.getTangentAt(u); S.push({ p, t, n: new T3.Vector3(-t.z, 0, t.x).normalize(), d: i * dS, h: Math.atan2(t.x, t.z) }) }
  // curvature (signed, + = turning left) and a racing line: wide on entry, inside at the apex
  const wrapI = i => ((i % N) + N) % N;
  S.forEach((s, i) => { let dh = S[wrapI(i + 2)].h - S[wrapI(i - 2)].h; dh = ((dh + Math.PI * 3) % TAU) - Math.PI; s.cv = -dh / (4 * dS) });
  const smooth = (k, w) => { const v = S.map((s, i) => { let a = 0; for (let j = -w; j <= w; j++) a += S[wrapI(i + j)][k]; return a / (2 * w + 1) }); S.forEach((s, i) => { s[k] = v[i] }) };
  smooth('cv', 8); const ahead = Math.round(30 / dS);
  S.forEach((s, i) => { s.ro = clamp(330 * s.cv - 240 * S[wrapI(i + ahead)].cv, -W / 2 + 2.2, W / 2 - 2.2) }); smooth('ro', 14);
  S.forEach((s, i) => { let m = 0; for (let j = 0; j < Math.round(45 / dS); j += 3) m = Math.max(m, Math.abs(S[wrapI(i + j)].cv)); s.vmax = clamp(Math.sqrt(11 / Math.max(m, 1e-4)), 16, 78) });
  S[N] = S[0];
  const at = dist => { const f = ((dist % L) + L) % L / dS, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = S[i], b = S[i + 1]; let dh = b.h - a.h; dh = ((dh + Math.PI * 3) % TAU) - Math.PI;
    return { x: a.p.x + (b.p.x - a.p.x) * k, z: a.p.z + (b.p.z - a.p.z) * k, nx: a.n.x + (b.n.x - a.n.x) * k, nz: a.n.z + (b.n.z - a.n.z) * k, h: a.h + dh * k, ro: a.ro + (b.ro - a.ro) * k, cv: a.cv + (b.cv - a.cv) * k, vmax: Math.min(a.vmax, b.vmax) } };
  const inside = (x, z) => { let c = false; for (let i = 0, j = N - 1; i < N; j = i++) { const a = S[i].p, b = S[j].p; if (((a.z > z) !== (b.z > z)) && (x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x)) c = !c } return c };
  const outS = inside(S[0].p.x + S[0].n.x * 25, S[0].p.z + S[0].n.z * 25) ? -1 : 1;
  const ribbon = (o1, o2, y1, y2, mat, vScale, uSpan = 1) => {
    if (o1 > o2) { [o1, o2] = [o2, o1];[y1, y2] = [y2, y1] }
    const pos = [], uv = [], idx = [];
    S.forEach((s, i) => { pos.push(s.p.x + s.n.x * o1, y1, s.p.z + s.n.z * o1, s.p.x + s.n.x * o2, y2, s.p.z + s.n.z * o2); uv.push(0, s.d / vScale, uSpan, s.d / vScale); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T3.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  };
  // asphalt (Poly Haven «asphalt track», CC0) with a darker rubbered racing line
  const asT = tex('asphalt.jpg'), asN = tex('asphalt_n.jpg', false);
  ribbon(-W / 2, W / 2, .02, .02, new T3.MeshStandardMaterial({ map: asT, normalMap: asN, normalScale: new T3.Vector2(.6, .6), roughness: .9, metalness: 0, envMapIntensity: .5 }), 8, 2.2);
  { const pos = [], uv = [], idx = []; S.forEach((s, i) => { const o = s.ro; pos.push(s.p.x + s.n.x * (o - 2.4), .026, s.p.z + s.n.z * (o - 2.4), s.p.x + s.n.x * (o + 2.4), .026, s.p.z + s.n.z * (o + 2.4)); uv.push(0, 0, 1, 0); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const rub = cnv(64, 4, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(10,10,12,.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h) });
    const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ map: rub, transparent: true, depthWrite: false })); m.renderOrder = 1; scene.add(m) }
  const lineM = new T3.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .55 });
  ribbon(-W / 2 + .3, -W / 2 + .65, .032, .032, lineM, 10); ribbon(W / 2 - .65, W / 2 - .3, .032, .032, lineM, 10);
  const kerb = rep(cnv(8, 64, (x, w, h) => { x.fillStyle = '#d5141c'; x.fillRect(0, 0, w, h / 2); x.fillStyle = '#f3f3f3'; x.fillRect(0, h / 2, w, h / 2) }));
  const kerbM = new T3.MeshStandardMaterial({ map: kerb, roughness: .5 });
  ribbon(-W / 2 - 1.8, -W / 2, .1, .03, kerbM, 4); ribbon(W / 2, W / 2 + 1.8, .03, .1, kerbM, 4);
  ribbon(outS * (W / 2 + 1.8), outS * (W / 2 + 9), .015, .015, new T3.MeshStandardMaterial({ map: rep(cnv(128, 128, (x, w, h) => { x.fillStyle = '#c4ad84'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { const v = 150 + Math.random() * 70 | 0; x.fillStyle = `rgb(${v},${v - 18},${v - 50})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) } })), roughness: 1 }), 6);
  ribbon(-outS * (W / 2 + 1.8), -outS * (W / 2 + 4), .014, .014, new T3.MeshStandardMaterial({ color: col('#5b8a3a'), roughness: 1 }), 6);
  // barrier with advertising boards (all invented, no real brands)
  const adTex = rep(cnv(2048, 128, (x, w, h) => {
    const ads = [['#e10600', '#fff', 'BoardPlus'], ['#141a33', '#ffcf3a', 'سبورة تفاعلية'], ['#1e5bff', '#fff', 'Grand Prix'], ['#fff', '#e10600', 'تعلّم بمتعة'], ['#16a34a', '#fff', 'BoardPlus'], ['#ffcf3a', '#141a33', '🏁 GP']];
    ads.forEach(([bg, fg, t], i) => { const x0 = i * w / ads.length; x.fillStyle = bg; x.fillRect(x0, 0, w / ads.length, h); x.fillStyle = fg; x.font = "900 70px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, x0 + w / ads.length / 2, h / 2 + 4) });
  }));
  { const o = outS * (W / 2 + 9.5), pos = [], uv = [], idx = []; S.forEach((s, i) => { const x = s.p.x + s.n.x * o, z = s.p.z + s.n.z * o; pos.push(x, 0, z, x, 1.3, z); uv.push(s.d / 60, 0, s.d / 60, 1); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1) } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T3.Mesh(g, new T3.MeshStandardMaterial({ map: adTex, roughness: .6, side: T3.DoubleSide })); m.castShadow = !lite; m.receiveShadow = true; scene.add(m) }
  const grassT = tex('grass.jpg'); grassT.repeat.set(150, 150);
  const ground = new T3.Mesh(new T3.PlaneGeometry(2400, 2400), new T3.MeshStandardMaterial({ map: grassT, color: col('#cfe8b0'), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // mown stripes over the grass
  { const st = cnv(16, 512, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,230,.10)' : 'rgba(0,30,0,.10)'; x.fillRect(0, i * h / 16, w, h / 16) } });
    const m = new T3.Mesh(new T3.PlaneGeometry(900, 900), new T3.MeshBasicMaterial({ map: rep(st), transparent: true, depthWrite: false })); m.material.map.repeat.set(1, 6); m.rotation.x = -Math.PI / 2; m.position.y = .01; scene.add(m) }
  // start / finish: chequered line, gantry with lights, pit building
  const s0 = S[0], yaw0 = s0.h;
  const steel = new T3.MeshStandardMaterial({ color: 0x2b2f38, metalness: .7, roughness: .35 });
  { const chk = rep(cnv(64, 16, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 4, j * 4, 4, 4) } }));
    const line = new T3.Mesh(new T3.PlaneGeometry(W, 1.6), new T3.MeshStandardMaterial({ map: chk, roughness: .6 })); line.rotation.set(-Math.PI / 2, yaw0, 0, 'YXZ'); line.position.set(s0.p.x, .04, s0.p.z); scene.add(line);
    const gan = new T3.Group();
    [-1, 1].forEach(k => { const p = new T3.Mesh(new T3.BoxGeometry(.9, 10, .9), steel); p.position.set(k * (W / 2 + 2.5), 5, 0); p.castShadow = true; gan.add(p) });
    const banTex = cnv(1024, 128, (x, w, h) => { x.fillStyle = '#e10600'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = "900 78px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BoardPlus Grand Prix 🏁', w / 2, h / 2 + 4) });
    const bm = new T3.MeshStandardMaterial({ map: banTex, roughness: .5 }), beam = new T3.Mesh(new T3.BoxGeometry(W + 7, 2.4, 1), [steel, steel, steel, steel, bm, bm]); beam.position.y = 9.5; beam.castShadow = true; gan.add(beam);
    gan.position.copy(s0.p); gan.rotation.y = yaw0; scene.add(gan);
    // pit building inside the main straight
    const pitTex = cnv(1024, 256, (x, w, h) => { x.fillStyle = '#e9edf2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { x.fillStyle = '#2a3140'; x.fillRect(16 + i * 126, 70, 110, 186); x.fillStyle = ['#e10600', '#1e5bff', '#ffcf3a', '#16a34a'][i % 4]; x.fillRect(16 + i * 126, 52, 110, 14) } x.fillStyle = '#141a33'; x.font = "900 44px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.fillText('PIT  ·  BoardPlus', w / 2, 40) });
    const pm = new T3.MeshStandardMaterial({ map: pitTex, roughness: .6 }), wm = new T3.MeshStandardMaterial({ color: 0xdfe4ea, roughness: .7 });
    const i0 = Math.round(N * .985) % N, s = S[i0], pit = new T3.Mesh(new T3.BoxGeometry(70, 9, 12), [wm, wm, wm, wm, pm, pm]);
    pit.position.copy(s.p).addScaledVector(s.n, -outS * (W / 2 + 18)); pit.position.y = 4.5; pit.rotation.y = s.h + (outS > 0 ? 0 : Math.PI); pit.castShadow = !lite; pit.receiveShadow = true; scene.add(pit);
    const roof = new T3.Mesh(new T3.BoxGeometry(74, .6, 18), new T3.MeshStandardMaterial({ color: 0x9aa3b2, metalness: .5, roughness: .4 })); roof.position.copy(pit.position); roof.position.y = 9.3; roof.rotation.y = pit.rotation.y; roof.castShadow = !lite; scene.add(roof) }
  // grandstands, crowd and flags
  const STANDS = [], fans = [];
  { const st = new T3.MeshStandardMaterial({ color: 0x8f98a8, roughness: .85 }), roofM = new T3.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .45, metalness: .3 });
    const shirts = ['#e10600', '#1e5bff', '#ffcf3a', '#ffffff', '#16a34a', '#ff7a00', '#222', '#ff3d9a', '#7c3aed', '#00b8d9'], skins = ['#f1c7a3', '#d9a27a', '#b57a52', '#8a5636', '#f6d7bd'];
    const spots = lite ? [0.03, 0.08, 0.955, 0.42] : [0.03, 0.08, 0.955, 0.42, 0.24, 0.66];
    spots.forEach((u, k) => {
      const i = Math.round(u * N) % N, s = S[i], g = new T3.Group(), len = k < 3 ? 56 : 40, rows = 7;
      for (let r = 0; r < rows; r++) { const b = new T3.Mesh(new T3.BoxGeometry(len, 1, 2.3), st); b.position.set(0, .5 + r, -r * 2.3); b.castShadow = !lite; b.receiveShadow = true; g.add(b);
        for (let f = 0; f < len / 1.05; f++) if (Math.random() < (lite ? .5 : .9)) fans.push({ g, x: -len / 2 + .5 + f * 1.05 + rnd(-.15, .15), y: 1.1 + r, z: -r * 2.3 - .2, c: shirts[(Math.random() * shirts.length) | 0], sk: skins[(Math.random() * skins.length) | 0], ph: rnd(0, TAU), st: STANDS.length }) }
      const rf = new T3.Mesh(new T3.BoxGeometry(len + 3, .35, 18), roofM); rf.position.set(0, 10.5, -7); rf.rotation.x = -.06; rf.castShadow = !lite; g.add(rf);
      [-1, 1].forEach(q => { const p = new T3.Mesh(new T3.BoxGeometry(.5, 10.5, .5), roofM); p.position.set(q * len / 2, 5.25, -15); g.add(p) });
      const flags = []; if (!lite) for (let f = 0; f < 5; f++) { const fl = new T3.Mesh(new T3.PlaneGeometry(1.6, 1), new T3.MeshStandardMaterial({ color: col(shirts[(f * 3 + k) % shirts.length]), side: T3.DoubleSide, roughness: .7 })); fl.position.set(-len / 2 + 6 + f * len / 5, 4 + (f % 3) * 1.8, -(f % 3) * 4.6); g.add(fl); flags.push(fl) }
      g.position.copy(s.p).addScaledVector(s.n, outS * (W / 2 + 16)); g.rotation.y = s.h + (outS > 0 ? Math.PI / 2 : -Math.PI / 2); g.updateMatrixWorld(); scene.add(g);
      STANDS.push({ g, d: s.d, pos: g.position.clone(), flags, ex: 0, back: s.p.clone().addScaledVector(s.n, outS * (W / 2 + 30)).setY(13) });
    });
    const bG = new T3.BoxGeometry(.55, .75, .35), hG = new T3.SphereGeometry(.17, lite ? 6 : 10, lite ? 5 : 8), mat = new T3.MeshStandardMaterial({ roughness: .8 });
    const bodies = new T3.InstancedMesh(bG, mat, fans.length), heads = new T3.InstancedMesh(hG, mat.clone(), fans.length), M4 = new T3.Matrix4(), V = new T3.Vector3();
    fans.forEach((f, i) => { f.base = new T3.Vector3(f.x, f.y, f.z).applyMatrix4(f.g.matrixWorld); f.ry = f.g.rotation.y; M4.makeRotationY(f.ry); M4.setPosition(f.base); bodies.setMatrixAt(i, M4); bodies.setColorAt(i, col(f.c)); M4.setPosition(V.copy(f.base).setY(f.base.y + .55)); heads.setMatrixAt(i, M4); heads.setColorAt(i, col(f.sk)) });
    scene.add(bodies, heads); var CROWD = { bodies, heads };
  }
  // trees and hills
  { const far = (x, z, m) => { for (let i = 0; i < N; i += 6) { const p = S[i].p; if ((p.x - x) ** 2 + (p.z - z) ** 2 < m * m) return false } return STANDS.every(s => s.pos.distanceToSquared(new T3.Vector3(x, 0, z)) > 70 * 70) };
    const pts = []; let tries = 0; const want = lite ? 120 : 300;
    while (pts.length < want && tries++ < 8000) { const x = rnd(-380, 380), z = rnd(-360, 360); if (far(x, z, W / 2 + 34)) pts.push([x, z, rnd(.8, 1.6)]) }
    const tr = new T3.InstancedMesh(new T3.CylinderGeometry(.35, .55, 3, 6), new T3.MeshStandardMaterial({ color: col('#6b4a2b'), roughness: 1 }), pts.length);
    const cr = new T3.InstancedMesh(new T3.ConeGeometry(2.7, 8, 9), new T3.MeshStandardMaterial({ color: col('#2c5f27'), roughness: .9 }), pts.length);
    const cr2 = new T3.InstancedMesh(new T3.IcosahedronGeometry(3, 1), new T3.MeshStandardMaterial({ color: col('#3f7a30'), roughness: .9, flatShading: true }), pts.length);
    const M = new T3.Matrix4(), Q = new T3.Quaternion(), V = new T3.Vector3(), Sc = new T3.Vector3();
    pts.forEach(([x, z, k], i) => { M.compose(V.set(x, 1.5 * k, z), Q, Sc.set(k, k, k)); tr.setMatrixAt(i, M); const pine = i % 3 !== 0; M.compose(V.set(x, 6.4 * k, z), Q, pine ? Sc.set(k, k, k) : Sc.set(0, 0, 0)); cr.setMatrixAt(i, M); M.compose(V.set(x, 5.4 * k, z), Q, pine ? Sc.set(0, 0, 0) : Sc.set(k, k * .9, k)); cr2.setMatrixAt(i, M) });
    [tr, cr, cr2].forEach(m => { m.castShadow = !lite; scene.add(m) });
    const hm = new T3.MeshStandardMaterial({ color: col('#7d9a6a'), roughness: 1, flatShading: true });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = rnd(700, 900), h = new T3.Mesh(new T3.ConeGeometry(rnd(140, 260), rnd(60, 150), 7), hm); h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(h) } }
  // ---- the cars: open-wheel racers with rounded bodywork, clear-coated paint, wings, halo, real tyres
  const carbon = new T3.MeshStandardMaterial({ color: 0x15171c, roughness: .42, metalness: .4 }), tyreM = new T3.MeshStandardMaterial({ color: 0x141414, roughness: .88 }), rimM = new T3.MeshStandardMaterial({ color: 0x24262b, roughness: .25, metalness: .9 });
  const glass = new T3.MeshStandardMaterial({ color: 0x05070a, roughness: .05, metalness: .9 });
  const tyreG = new T3.LatheGeometry([[.27, -.19], [.39, -.19], [.43, -.155], [.445, -.08], [.445, .08], [.43, .155], [.39, .19], [.27, .19]].map(([x, y]) => new T3.Vector2(x, y)), lite ? 14 : 28); tyreG.rotateZ(Math.PI / 2);
  const rimFace = cnv(128, 128, (x, w, h) => { x.fillStyle = '#2a2d33'; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); x.strokeStyle = '#9aa0aa'; x.lineWidth = 9; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; x.beginPath(); x.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); x.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); x.stroke() } x.fillStyle = '#c9ced8'; x.beginPath(); x.arc(64, 64, 13, 0, 7); x.fill(); x.strokeStyle = '#ffcf3a'; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 61, 0, 7); x.stroke() });
  const rimFG = new T3.CircleGeometry(.29, lite ? 12 : 20), rimFM = new T3.MeshStandardMaterial({ map: rimFace, roughness: .3, metalness: .7 });
  const prof = (pts, depth, bev) => { const sh = new T3.Shape(); sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(([a, b]) => sh.lineTo(a, b)); const g = new T3.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .8, bevelSegments: lite ? 2 : 4, curveSegments: 6 }); g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); g.computeVertexNormals(); return g };
  const monoG = prof([[2.95, .3], [2.55, .4], [1.9, .5], [1.2, .6], [.75, .68], [.55, .78], [-.15, .8], [-.3, 1.1], [-.75, 1.16], [-1.35, .92], [-1.95, .66], [-2.25, .5], [-2.25, .24], [2.95, .24]], .5, .14);
  const podG = prof([[.8, .26], [.6, .62], [-.15, .66], [-1.25, .52], [-1.8, .32], [-1.8, .22], [.8, .22]], .36, .1);
  const B = (geo, m, x, y, z, g, rx = 0) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = !lite; g.add(o); return o };
  const box = (w, h, d) => new T3.BoxGeometry(w, h, d);
  const blobT = cnv(64, 128, (x, w, h) => { const g = x.createRadialGradient(32, 64, 4, 32, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  function makeCar(hex, num) {
    const g = new T3.Group(), body = new T3.Group(); g.add(body);
    const light = ['#ffffff', '#ffcf3a', '#a3e635', '#c0c7d1'].includes(hex);
    const paint = lite ? new T3.MeshStandardMaterial({ color: col(hex), roughness: .3, metalness: .5 }) : new T3.MeshPhysicalMaterial({ color: col(hex), roughness: .32, metalness: .55, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.2 });
    const acc = new T3.MeshStandardMaterial({ color: col(light ? '#141a33' : '#ffffff'), roughness: .35, metalness: .3 });
    B(monoG, paint, 0, 0, 0, body); [-1, 1].forEach(k => { B(podG, paint, k * .62, 0, -.05, body); B(box(.05, .2, .9), acc, k * .84, .44, -.3, body) });
    B(box(1.7, .05, 3.9), carbon, 0, .17, -.15, body); B(box(1.1, .2, .34), carbon, 0, .28, -2.3, body, .35);
    B(box(.44, .08, .72), glass, 0, .79, .2, body);                                                  // cockpit opening
    const helm = new T3.Mesh(new T3.SphereGeometry(.2, 16, 12), new T3.MeshStandardMaterial({ color: col(num % 3 === 0 ? '#ffcf3a' : num % 3 === 1 ? '#ffffff' : hex), roughness: .2, metalness: .3 })); helm.position.set(0, .93, .05); helm.scale.set(1, 1, 1.12); body.add(helm);
    const visor = new T3.Mesh(new T3.SphereGeometry(.205, 16, 8, -Math.PI * .35, Math.PI * .7, Math.PI * .38, Math.PI * .22), glass); visor.position.copy(helm.position); body.add(visor);
    const halo = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3([[-.28, .84, -.12], [-.26, .98, .22], [0, 1.03, .48], [.26, .98, .22], [.28, .84, -.12]].map(a => new T3.Vector3(...a))), 20, .036, 6), carbon); halo.castShadow = !lite; body.add(halo); B(box(.05, .2, .05), carbon, 0, .9, .52, body);
    [-1, 1].forEach(k => { B(box(.03, .03, .3), carbon, k * .36, .86, .62, body); B(box(.14, .08, .05), carbon, k * .48, .9, .64, body) });
    // wings
    B(box(1.96, .04, .44), carbon, 0, .15, 2.78, body); B(box(1.96, .03, .26), acc, 0, .23, 2.62, body, -.28); B(box(1.6, .03, .2), paint, 0, .3, 2.5, body, -.5);
    [-1, 1].forEach(k => B(box(.03, .28, .62), paint, k * .99, .25, 2.72, body));
    B(box(1.26, .05, .34), carbon, 0, 1.02, -2.15, body); B(box(1.26, .04, .24), paint, 0, 1.15, -2.22, body, -.42); B(box(.05, .36, .12), carbon, 0, .82, -2.05, body);
    [-1, 1].forEach(k => B(box(.04, .5, .66), paint, k * .65, .98, -2.15, body));
    const brake = new T3.Mesh(box(.2, .08, .03), new T3.MeshBasicMaterial({ color: 0x400000 })); brake.position.set(0, .62, -2.34); body.add(brake);
    const numTex = cnv(128, 128, (x, w, h) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h / 2, 56, 0, 7); x.fill(); x.fillStyle = '#111'; x.font = "900 70px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(num), w / 2, h / 2 + 4) });
    const decal = new T3.Mesh(new T3.PlaneGeometry(.36, .36), new T3.MeshStandardMaterial({ map: numTex, transparent: true, roughness: .4 })); decal.rotation.set(-Math.PI / 2 + .14, 0, 0); decal.position.set(0, .66, 1.55); body.add(decal);
    // wheels: tyre + rim face + suspension arms; fronts steer
    const wheels = [], steer = [];
    [[-1, 1.55, 1, 1], [1, 1.55, 1, 1], [-1, -1.45, 1.08, 1.25], [1, -1.45, 1.08, 1.25]].forEach(([k, z, s, wd], wi) => {
      const st = new T3.Group(), sp = new T3.Group(); st.position.set(k * .98, .445 * s, z); st.add(sp); body.add(st);
      const t = new T3.Mesh(tyreG, tyreM); t.scale.set(wd, s, s); t.castShadow = !lite; sp.add(t);
      const rf = new T3.Mesh(rimFG, rimFM); rf.rotation.y = k * Math.PI / 2; rf.position.x = k * .19 * wd; sp.add(rf);
      wheels.push(sp); if (wi < 2) steer.push(st);
      [.08, -.06].forEach(dy => { const arm = new T3.Mesh(box(.62, .025, .05), carbon); arm.position.set(k * .63, .42 * s + dy, z); arm.rotation.z = -k * dy * 2; body.add(arm) });
    });
    const flame = new T3.Mesh(new T3.ConeGeometry(.12, 1.1, 10), new T3.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, opacity: .9, depthWrite: false, blending: T3.AdditiveBlending })); flame.rotation.x = -Math.PI / 2; flame.position.set(0, .66, -2.85); flame.visible = false; body.add(flame);
    if (lite) { const sh = new T3.Mesh(new T3.PlaneGeometry(2.6, 6), new T3.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; g.add(sh) }
    scene.add(g); return { g, body, wheels, steer, flame, brake };
  }
  const tagDraw = (x, w, h, txt, hex, me) => { x.clearRect(0, 0, w, h); x.fillStyle = me ? '#ffcf3a' : 'rgba(14,18,36,.82)'; x.beginPath(); x.roundRect ? x.roundRect(10, 22, w - 20, h - 44, 34) : x.rect(10, 22, w - 20, h - 44); x.fill(); x.fillStyle = hex; x.fillRect(30, 40, 14, h - 80); x.fillStyle = me ? '#141a33' : '#fff'; const tx = String(txt).slice(0, 24); let fs = 52; x.font = `800 ${fs}px 'Baloo Bhaijaan 2', sans-serif`; while (x.measureText(tx).width > w - 90 && fs > 26) { fs -= 4; x.font = `800 ${fs}px 'Baloo Bhaijaan 2', sans-serif` } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tx, w / 2 + 12, h / 2 + 3) };
  const tag = (txt, hex, me) => { const t = cnv(512, 128, (x, w, h) => tagDraw(x, w, h, txt, hex, me));
    const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(5.2, 1.3, 1); s.renderOrder = 10; scene.add(s); return s };
  // ---- smoke, sparks, fireworks
  const smokeTex = cnv(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(230,230,230,.85)'); g.addColorStop(1, 'rgba(230,230,230,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64) });
  const sparkTex = cnv(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 1, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(.4, 'rgba(255,190,60,.9)'); g.addColorStop(1, 'rgba(255,120,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32) });
  const parts = [];
  const emit = (p, kind, n = 1, c) => { for (let i = 0; i < n; i++) { const m = new T3.Sprite(new T3.SpriteMaterial({ map: kind === 'smoke' ? smokeTex : sparkTex, color: c || 0xffffff, transparent: true, depthWrite: false, blending: kind === 'smoke' ? T3.NormalBlending : T3.AdditiveBlending })); m.position.copy(p); m.position.y += kind === 'smoke' ? .5 : .6;
    const sp = kind === 'fw' ? rnd(14, 26) : kind === 'spark' ? rnd(4, 9) : 0, a = rnd(0, TAU), e = kind === 'fw' ? rnd(-1, 1) : rnd(.2, 1); m.scale.setScalar(kind === 'smoke' ? 1.6 : kind === 'fw' ? 2.2 : .45); scene.add(m);
    parts.push({ m, kind, t: 0, life: kind === 'smoke' ? 1.1 : kind === 'fw' ? 1.8 : .5, v: new T3.Vector3(Math.cos(a) * sp * Math.sqrt(1 - e * e), kind === 'fw' ? e * sp : rnd(1, 4), Math.sin(a) * sp * Math.sqrt(1 - e * e)) }) } };
  // ---- the TV helicopter
  const heli = new T3.Group(); { const wm = new T3.MeshStandardMaterial({ color: 0xf3f3f3, roughness: .35, metalness: .3 }), rm = new T3.MeshStandardMaterial({ color: col('#e10600'), roughness: .4 });
    const bd = new T3.Mesh(new T3.SphereGeometry(1.2, 16, 12), wm); bd.scale.set(1, .95, 1.9); heli.add(bd);
    const cp = new T3.Mesh(new T3.SphereGeometry(1.05, 14, 10, 0, TAU, 0, Math.PI / 2), glass); cp.rotation.x = Math.PI / 2.4; cp.position.set(0, .15, 1.2); heli.add(cp);
    const tail = new T3.Mesh(new T3.CylinderGeometry(.18, .38, 5, 10), wm); tail.rotation.x = Math.PI / 2; tail.position.set(0, .35, -3.6); heli.add(tail);
    const st = new T3.Mesh(box(.12, 1.3, .7), rm); st.position.set(0, .9, -5.9); heli.add(st); const stripe = new T3.Mesh(box(2.44, .3, 2.5), rm); stripe.position.y = -.2; heli.add(stripe);
    [-1, 1].forEach(k => { const sk = new T3.Mesh(new T3.CylinderGeometry(.06, .06, 3.8, 6), steel); sk.rotation.x = Math.PI / 2; sk.position.set(k * .9, -1.45, 0); heli.add(sk); [-.8, .8].forEach(z => { const s2 = new T3.Mesh(box(.06, .5, .06), steel); s2.position.set(k * .8, -1.15, z); heli.add(s2) }) });
    var rotor = new T3.Group(); [0, 1].forEach(k => { const b = new T3.Mesh(box(.28, .04, 10), steel); b.rotation.y = k * Math.PI / 2; rotor.add(b) }); rotor.position.y = 1.35; heli.add(rotor);
    var trot = new T3.Group(); const tb = new T3.Mesh(box(.04, 1.6, .16), steel); trot.add(tb); trot.position.set(.12, .95, -6.1); heli.add(trot);
    heli.traverse(o => { if (o.isMesh) o.castShadow = !lite }); heli.position.set(0, 40, -80); scene.add(heli) }
  // ---- cars state
  const C = new Map(), nQ = Math.max(1, sq.n || 1), LAPS = carLaps(nQ), total = L * LAPS;
  function upsert(sid, info) {
    let c = C.get(sid);
    if (!c) { const m = makeCar(info.col, info.idx + 1), row = Math.floor(info.idx / 2);
      c = { sid, ...m, idx: info.idx, col: info.col, dist: -(row * 9 + 8), v: 0, lat: info.idx % 2 ? -3.2 : 3.2, bias: 0, tq: 0, fin: false, spin: 0, spinY: 0, spinDir: 1, boost: 0, wob: 0, pitch: 0, roll: 0, vPrev: 0, me: !!info.me, label: null };
      c.name = info.me ? (EN ? 'You' : 'أنت') : (lite ? '' : info.name); c.label = tag(c.name || '•', info.col, info.me); if (lite && !info.me) c.label.scale.set(2.6, .65, 1); C.set(sid, c) }
    return c;
  }
  const hits = new Map();
  const setFocus = (sid, ms) => { const n = performance.now(), c = C.get(sid); if (n < focusLock || (c && c.fin)) return; focus = { sid, until: n + ms }; focusLock = n + 3200 };   // at most one switch every ~3 s
  let T0 = performance.now(), simT = 0, focusLock = 0, finN = 0, camB = 0, lastTgt = null, podT = 0, podI = -1, focus = null, camMode = 'chase', camT = 0, camLen = 7, tvP = null, standCam = null, shake = 0, celebrate = 0, excite = 0;
  const camPos = new T3.Vector3(0, 40, -120), camLook = new T3.Vector3(), V3 = new T3.Vector3(), V4 = new T3.Vector3();
  const TV = []; for (let i = 0; i < 28; i++) { const s = S[Math.round(i / 28 * N) % N]; TV.push(s.p.clone().addScaledVector(s.n, (i % 2 ? outS : -outS) * (W / 2 + 16)).setY(5.5)) }
  function step(dt) {
    const cars = [...C.values()];
    // driving: chase the target the answers set, brake for corners, racing line, side by side, contact
    for (const c of cars) {
      if (c.fin && c.finIdx == null) c.finIdx = finN++;
      // a smooth drive: the car runs ahead of its answers by most of a sector and eases off as it gets there, so it keeps rolling while
      // its driver thinks; right answers (and, less, wrong ones) move that point on. Finished cars park in race order past the line.
      const park = total + 170 - ((c.pos || (c.finIdx || 0) + 1) - 1) * 12, tgt = c.fin ? park : Math.min(total - 8, (c.tq + .9) / nQ * total), a = at(c.dist + 25), gap = tgt - c.dist;
      let vDes = gap > .2 ? Math.min(Math.max(gap * .3, Math.min(5, gap * 1.1)) + (c.fin ? 22 : 0), a.vmax * (c.boost > 0 ? 1.15 : 1)) : 0; if (c.fin && c.dist > park - 50) vDes = Math.max(0, (park - c.dist) * .6);
      if (c.spin > 0) vDes = 0;
      const accR = c.boost > 0 ? 18 : 10; c.vPrev = c.v; c.v += vDes > c.v ? Math.min(vDes - c.v, accR * dt) : -Math.min(c.v - vDes, 14 * dt); c.v = Math.max(0, c.v);
      c.dist += c.v * dt; if (!c.fin && c.dist > tgt + .5) { c.dist = tgt + .5; c.v = Math.min(c.v, 2) }
      c.boost -= dt; c.spin -= dt; c.wob = Math.max(0, c.wob - dt * 1.5); c.bias *= Math.max(0, 1 - dt * .35);
    }
    // side by side: a car closing on another moves to the free side
    cars.sort((x, y) => y.dist - x.dist);
    for (let i = 0; i < cars.length; i++) for (let j = 0; j < i; j++) {
      const c = cars[i], o = cars[j], dd = o.dist - c.dist, dl = c.lat - o.lat;
      if (dd > 0 && dd < 11 && Math.abs(dl) < 2.6 && c.v > o.v - .5) c.bias += (dl >= 0 ? 1 : -1) * dt * 5;
      if (dd > 0 && dd < 9 && Math.abs(dl) < 2.3) { c.v = Math.min(c.v, o.v + Math.max(0, dd - 6) * 1.5); if (dd < 5.4) c.dist = o.dist - 5.4 }   // keep a car's length between them
      if (Math.abs(dd) < 4.7 && Math.abs(dl) < 1.95 && Math.min(c.v, o.v) > 12) {        // contact (only when racing)
        const push = (1.95 - Math.abs(dl)) * .55, s = dl >= 0 ? 1 : -1; c.lat += s * push; o.lat -= s * push; c.wob = o.wob = .5; c.v *= .985;
        const k = c.sid < o.sid ? c.sid + o.sid : o.sid + c.sid, now = performance.now();
        if (!hits.has(k) || now - hits.get(k) > 6000) { hits.set(k, now); V3.copy(c.g.position).lerp(o.g.position, .5); emit(V3, 'spark', lite ? 6 : 14); if (!lite) { try { SFX.tone(95, 0, .14, .12, 'square'); SFX.tone(1800, .02, .08, .03, 'sawtooth') } catch (e) {} } opt.onHit && opt.onHit(c.sid, o.sid); setFocus(c.sid, 4000) }
      }
    }
    let lead = null;
    for (const c of cars) {
      const a = at(c.dist), half = W / 2 - 1.3, want = clamp(a.ro + clamp(c.bias, -5.5, 5.5) + (c.fin && c.dist > total + 60 ? outS * 5 : 0), -half, half);
      c.lat += (want - c.lat) * Math.min(1, dt * 1.4); c.lat = clamp(c.lat, -half, half);
      const aL = (c.v - c.vPrev) / Math.max(dt, 1e-3), aLat = c.v * c.v * a.cv;
      c.pitch += (clamp(aL * .0035, -.045, .03) - c.pitch) * Math.min(1, dt * 5); c.roll += (clamp(aLat * .0032, -.05, .05) - c.roll) * Math.min(1, dt * 4);
      if (c.spin > 0) { c.spinY += c.spinDir * 9 * dt; if (Math.random() < .6) emit(c.g.position, 'smoke', 1) } else { let r = ((c.spinY % TAU) + TAU) % TAU; if (r > Math.PI) r -= TAU; c.spinY = r * Math.max(0, 1 - dt * 5) }
      const slip = clamp(a.cv * c.v * .02, -.1, .1);
      c.g.position.set(a.x + a.nx * c.lat, 0, a.z + a.nz * c.lat); c.g.rotation.y = a.h + slip + c.spinY + Math.sin(simT * 22) * c.wob * .06;
      c.body.rotation.set(-c.pitch, 0, -c.roll); c.body.position.y = Math.sin(simT * 31 + c.idx) * .006 * Math.min(1, c.v / 20);
      const ws = c.v / .445 * dt; c.wheels.forEach(w => { w.rotation.x += ws }); c.steer.forEach(s => { s.rotation.y = clamp(Math.atan(a.cv * 3.6) * 1.4, -.35, .35) });
      c.flame.visible = c.boost > 0 && c.v > 5; if (c.flame.visible) { c.flame.scale.set(1, .7 + Math.random() * .9, 1); c.flame.material.color.setHex(Math.random() < .5 ? 0x6fd3ff : 0xffa640) }
      c.brake.material.color.setHex(aL < -4 || c.v < 1 ? 0xff1a1a : 0x400000);
      if (c.label) c.label.position.set(c.g.position.x, 2.5, c.g.position.z);
      if (!lead || c.dist > lead.dist) lead = c;
    }
    // particles
    for (let i = parts.length - 1; i >= 0; i--) { const f = parts[i]; f.t += dt; const k = f.t / f.life;
      if (f.kind === 'smoke') { f.m.scale.setScalar(1.6 + f.t * 5); f.m.position.y += dt * .9; f.m.material.opacity = Math.max(0, .75 * (1 - k)) }
      else { f.v.y -= (f.kind === 'fw' ? 6 : 14) * dt; f.m.position.addScaledVector(f.v, dt); f.m.material.opacity = Math.max(0, 1 - k) }
      if (k >= 1) { scene.remove(f.m); f.m.material.dispose(); parts.splice(i, 1) } }
    if (celebrate > 0) { celebrate -= dt; if (Math.random() < dt * 2.2) { const s = STANDS[(Math.random() * STANDS.length) | 0]; emit(V3.copy(s.pos).setY(rnd(40, 60)).add(V4.set(rnd(-30, 30), 0, rnd(-30, 30))), 'fw', lite ? 30 : 70, new T3.Color().setHSL(Math.random(), 1, .6)) } }
    // crowd: jumps when the cars pass its stand, flags wave
    if (CROWD && (!lite || (simT * 10 | 0) % 3 === 0)) {
      STANDS.forEach(s => { let near = 0; for (const c of cars) { const d = Math.abs(((c.dist - s.d) % L + L * 1.5) % L - L / 2); if (d < 70) near = Math.max(near, 1 - d / 70) } s.ex += ((Math.max(near, celebrate > 0 ? 1 : 0)) - s.ex) * Math.min(1, dt * 2); s.flags.forEach((f, i) => { f.rotation.y = Math.sin(simT * 3 + i) * .6 * (.3 + s.ex) }) });
      const M = new T3.Matrix4(); fans.forEach((f, i) => { if (lite && i % 2) return; const ex = STANDS[f.st].ex, y = f.base.y + Math.max(0, Math.sin(simT * 9 + f.ph)) * .32 * ex; M.makeRotationY(f.ry); M.setPosition(f.base.x, y, f.base.z); CROWD.bodies.setMatrixAt(i, M); M.setPosition(f.base.x, y + .55, f.base.z); CROWD.heads.setMatrixAt(i, M) });
      CROWD.bodies.instanceMatrix.needsUpdate = CROWD.heads.instanceMatrix.needsUpdate = true;
      excite = STANDS.reduce((m, s) => Math.max(m, s.ex), 0);
    }
    // the helicopter follows the leader
    rotor.rotation.y += dt * 38; trot.rotation.x += dt * 50;
    // who the camera shows: the cars still racing (the event car, else the leader of the race); once nobody is racing or
    // answering any more, the finished cars one after another in finishing order
    const tgtC = (() => { const me = cars.find(c => c.me); if (me) return me;
      const racing = cars.filter(c => !c.fin), live = racing.filter(c => c.v > 1.5);
      if (racing.length && (live.length || !cars.some(c => c.fin))) { const f = focus && C.get(focus.sid); if (f && !f.fin && performance.now() < focus.until) return f; return (live.length ? live : racing).reduce((b, c) => c.dist > b.dist ? c : b) }
      const fins = cars.filter(c => c.fin).sort((x, y) => (x.finIdx || 0) - (y.finIdx || 0)); if (!fins.length) return lead;
      if (!podT || simT - podT > 4.5) { podT = simT; podI = (podI + 1) % fins.length } return fins[podI % fins.length] })();
    if (tgtC) { const yaw = tgtC.g.rotation.y - tgtC.spinY; V4.set(tgtC.g.position.x - Math.sin(yaw) * 26 + Math.cos(yaw) * 20, 34 + Math.sin(simT * .5) * 2, tgtC.g.position.z - Math.cos(yaw) * 26 - Math.sin(yaw) * 20); heli.position.lerp(V4, Math.min(1, dt * .6));
      const hd = Math.atan2(tgtC.g.position.x - heli.position.x, tgtC.g.position.z - heli.position.z); let dh = hd - heli.rotation.y; dh = ((dh + Math.PI * 3) % TAU) - Math.PI; heli.rotation.y += dh * Math.min(1, dt * 1.5); heli.rotation.x = .12 + Math.sin(simT * .7) * .03 }
    // cameras: chase, onboard, trackside TV, helicopter, crowd, overview (teacher); chase for the student.
    // No cuts: every change of shot or of car glides there (eased over ~2 s), then the camera locks on.
    camT += dt; camB += dt;
    const isMe = cars.some(c => c.me);
    if (!isMe && camT > camLen) { const modes = ['chase', 'tv', 'heli', 'onboard', 'crowd', 'tv', 'chase', 'overview'].filter(m => m !== camMode); camMode = modes[(Math.random() * modes.length) | 0]; camT = 0; camB = 0; camLen = { chase: 10, tv: 9, heli: 9, onboard: 7, crowd: 7, overview: 7 }[camMode]; tvP = null; standCam = null }
    if (tgtC && tgtC !== lastTgt) { lastTgt = tgtC; camB = 0 }
    const ease = Math.min(1, camB / 2.2), sm = ease * ease * (3 - 2 * ease);
    let fov = FOV, rate = 3, lr = 5;
    if (tgtC) {
      const gp = tgtC.g.position, yaw = tgtC.g.rotation.y - tgtC.spinY, fx = Math.sin(yaw), fz = Math.cos(yaw), mode = isMe ? 'chase' : camMode;
      if (mode === 'chase') { const back = tgtC.me ? 9.5 : 12, kv = Math.min(1, tgtC.v / 60); V3.set(gp.x - fx * (back + kv * 2), (tgtC.me ? 3.6 : 4.6) - kv * .6, gp.z - fz * (back + kv * 2)); V4.set(gp.x + fx * 8, 1, gp.z + fz * 8); fov = FOV + kv * 10; rate = 3.2; lr = 6 }
      else if (mode === 'onboard') { V3.set(gp.x - fx * .35, 1.42, gp.z - fz * .35); V4.set(gp.x + fx * 20, .9, gp.z + fz * 20); fov = 66; rate = 16; lr = 16 }
      else if (mode === 'tv') { if (!tvP || tvP.distanceTo(gp) > 110) tvP = TV.reduce((b, p) => p.distanceToSquared(gp) < b.distanceToSquared(gp) ? p : b, TV[0]); V3.copy(tvP); V4.set(gp.x, 1, gp.z); fov = clamp(650 / Math.max(15, tvP.distanceTo(gp)), 12, 45); rate = 1.3; lr = 4 }
      else if (mode === 'heli') { V3.copy(heli.position).y -= 2; V4.set(gp.x + fx * 6, 0, gp.z + fz * 6); fov = 32; rate = 2; lr = 3 }
      else if (mode === 'crowd') { if (!standCam) standCam = STANDS.reduce((b, s) => s.back.distanceToSquared(gp) < b.back.distanceToSquared(gp) ? s : b, STANDS[0]); V3.copy(standCam.back); V4.set(gp.x, 1, gp.z); fov = clamp(900 / Math.max(20, standCam.back.distanceTo(gp)), 14, 50); rate = 1.2; lr = 3 }
      else { V3.set(gp.x * .3, 230, gp.z * .3 - 260); V4.set(gp.x * .5, 0, gp.z * .5); rate = .8; lr = 1.5 }
      sun.position.copy(gp).addScaledVector(SUN, 160); sun.target.position.copy(gp);
    } else { V3.set(s0.p.x + s0.t.x * 30 + s0.n.x * 9, 6.5, s0.p.z + s0.t.z * 30 + s0.n.z * 9); V4.set(s0.p.x - s0.t.x * 20, 1, s0.p.z - s0.t.z * 20); rate = 2; lr = 2; sun.position.copy(s0.p).addScaledVector(SUN, 160); sun.target.position.copy(s0.p) }
    V3.y = Math.max(1.1, V3.y);
    const k = Math.min(1, dt * (.7 + (rate - .7) * sm)), kl = Math.min(1, dt * (1.2 + (lr - 1.2) * sm));
    camPos.lerp(V3, k); camLook.lerp(V4, kl);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * (1 + 2 * sm)); cam.updateProjectionMatrix();
    cam.position.copy(camPos); cam.lookAt(camLook);
  }
  const ro = new ResizeObserver(() => { const w = host.clientWidth || 1, h = host.clientHeight || 1; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }); ro.observe(host);
  let raf = 0, alive = true, FR = { k: 0, ema: 8, slow: false };
  function frame() {
    if (!alive) return; raf = requestAnimationFrame(frame);
    if (lite && FR.slow && (FR.k = (FR.k + 1) % 2)) return;
    if (document.hidden) { T0 = performance.now(); return }
    const n = performance.now(), dt = Math.min(.1, (n - T0) / 1000); T0 = n; simT += dt; const r0 = performance.now(); step(dt); R.render(scene, cam);
    if (lite) { FR.ema = FR.ema * .95 + (performance.now() - r0) * .05; if (!FR.slow && FR.ema > 13) FR.slow = true; else if (FR.slow && FR.ema < 6) FR.slow = false }
  }
  // sound (teacher): engines that follow the pace + a crowd that swells when the cars pass the stands
  let snd = null; if (!lite) { try { const a = audio(); if (a) { const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 70; o2.frequency.value = 71.5; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); o.start(); o2.start();
    const nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const ns = a.createBufferSource(); ns.buffer = nb; ns.loop = true; const nf = a.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = .6; const ng = a.createGain(); ng.gain.value = 0; ns.connect(nf).connect(ng).connect(a.destination); ns.start();
    snd = { o, o2, g, ng, ns, a } } } catch (e) {} }
  const sT = setInterval(() => { if (!snd) return; let v = 0; C.forEach(c => { v = Math.max(v, c.v) }); const t = snd.a.currentTime, f = 55 + v * 3.2, on = !document.hidden; snd.o.frequency.setTargetAtTime(f, t, .25); snd.o2.frequency.setTargetAtTime(f * 1.02, t, .25); snd.g.gain.setTargetAtTime(on ? .01 + Math.min(.03, v * .0006) : 0, t, .3); snd.ng.gain.setTargetAtTime(on ? .012 + excite * .05 + (celebrate > 0 ? .05 : 0) : 0, t, .5) }, 250);
  frame();
  return {
    sync(list) { list.forEach(x => { const c = upsert(x.sid, x); c.tq = x.fin ? nQ : x.prog; c.fin = x.fin }) },
    nitro(sid) { const c = C.get(sid); if (c) { c.boost = 2; setFocus(sid, 3500) } },
    spin(sid) { const c = C.get(sid); if (c) { c.spin = 1.4; c.spinDir = Math.random() < .5 ? -1 : 1; c.bias += (Math.random() < .5 ? -1 : 1) * 3; setFocus(sid, 3000) } },
    party() { celebrate = 8 },
    ranks(order) { order.forEach((sid, i) => { const c = C.get(sid); if (!c || c.pos === i + 1) return; c.pos = i + 1; const txt = c.me ? `${c.name} · المركز ${i + 1}` : c.name ? `${c.name} · ${i + 1}` : `P${i + 1}`; const t = c.label.material.map, cv = t.image; tagDraw(cv.getContext('2d'), cv.width, cv.height, txt, c.col, c.me); t.needsUpdate = true }) },
    stop() { alive = false; cancelAnimationFrame(raf); clearInterval(sT); ro.disconnect(); try { if (snd) { snd.g.gain.value = 0; snd.ng.gain.value = 0; snd.o.stop(); snd.o2.stop(); snd.ns.stop() } } catch (e) {} scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose() }) }); if (scene.environment) scene.environment.dispose(); R.dispose(); R.domElement.remove() },
  };
}

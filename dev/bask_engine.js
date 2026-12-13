function bbEngine(host, sq, opt = {}) {
  const T3 = THREE, lite = !!opt.lite, CX = 14, CZ = 7.5, HX = 12.425, RIM = 3.05, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R = new T3.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance' });
  R.setPixelRatio(lite ? 1 : Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap; host.prepend(R.domElement);
  const scene = new T3.Scene(); scene.background = new T3.Color(0x07090f); scene.fog = new T3.Fog(0x07090f, 40, 90);
  const cam = new T3.PerspectiveCamera(38, 16 / 9, .1, 200);
  const col = h => new T3.Color(h).convertSRGBToLinear();
  const mat = (c, r = .6, m = 0) => new T3.MeshStandardMaterial({ color: col(c), roughness: r, metalness: m });
  const box = (w, h, d, m) => new T3.Mesh(new T3.BoxGeometry(w, h, d), m), cyl = (a, b, h, m, s = 12) => new T3.Mesh(new T3.CylinderGeometry(a, b, h, s), m);
  const KIT = { r: { j: TEAMS.r.c || '#e63946', s: TEAMS.r.c || '#e63946', tr: '#ffffff', no: '#ffffff' }, b: { j: TEAMS.b.c || '#2f6fe0', s: TEAMS.b.c || '#2f6fe0', tr: '#ffffff', no: '#ffffff' } };
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } return t };

  /* ---------- the court: maple planks, painted keys, FIBA lines ---------- */
  const PX = 64, W2 = CX + 2, D2 = CZ + 2;
  const floorTex = canvasTex(Math.round(W2 * 2 * PX), Math.round(D2 * 2 * PX), (x, w, h) => {
    const sx = v => (v + W2) * PX, sz = v => (v + D2) * PX;
    for (let z = 0; z < h; z += 7) { let x0 = -Math.random() * 400; while (x0 < w) { const L = 180 + Math.random() * 360, t = 150 + Math.random() * 40; x.fillStyle = `rgb(${t + 58},${t + 12},${t - 62})`; x.fillRect(x0, z, L, 7); x.fillStyle = 'rgba(60,30,0,.25)'; x.fillRect(x0, z, 1, 7); x0 += L } }
    for (let i = 0; i < 2600; i++) { x.strokeStyle = `rgba(110,60,20,${Math.random() * .12})`; x.lineWidth = 1; const yy = Math.random() * h, xx = Math.random() * w; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 40 + Math.random() * 120, yy + (Math.random() - .5) * 2); x.stroke() }
    x.fillStyle = 'rgba(20,26,51,.88)'; x.fillRect(0, 0, w, sz(-CZ)); x.fillRect(0, sz(CZ), w, h - sz(CZ)); x.fillRect(0, 0, sx(-CX), h); x.fillRect(sx(CX), 0, w - sx(CX), h);
    const paint = (side, c) => { const hx = side * HX, bx = side * CX; x.fillStyle = c; x.globalAlpha = .82; x.fillRect(Math.min(sx(bx), sx(bx - side * 5.8)), sz(-2.45), 5.8 * PX, 4.9 * PX); x.globalAlpha = 1 };
    paint(-1, TEAMS.b.c || '#2f6fe0'); paint(1, TEAMS.r.c || '#e63946');
    x.fillStyle = 'rgba(255,255,255,.06)'; x.beginPath(); x.arc(sx(0), sz(0), 1.8 * PX, 0, 7); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = .075 * PX; const L2 = (a, b, c, d) => { x.beginPath(); x.moveTo(sx(a), sz(b)); x.lineTo(sx(c), sz(d)); x.stroke() };
    x.strokeRect(sx(-CX), sz(-CZ), 2 * CX * PX, 2 * CZ * PX); L2(0, -CZ, 0, CZ);
    x.beginPath(); x.arc(sx(0), sz(0), 1.8 * PX, 0, 7); x.stroke();
    [-1, 1].forEach(s => {
      const hx = s * HX, bx = s * CX, ft = bx - s * 5.8;
      x.strokeRect(Math.min(sx(bx), sx(ft)), sz(-2.45), 5.8 * PX, 4.9 * PX);
      x.beginPath(); x.arc(sx(ft), sz(0), 1.8 * PX, 0, 7); x.stroke();
      x.beginPath(); x.arc(sx(hx), sz(0), 1.25 * PX, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? 3 * Math.PI / 2 : Math.PI / 2); x.stroke();
      const a = Math.asin(6.6 / 6.75), cxl = hx - s * Math.cos(a) * 6.75;
      L2(bx, -6.6, cxl, -6.6); L2(bx, 6.6, cxl, 6.6);
      x.beginPath(); if (s > 0) x.arc(sx(hx), sz(0), 6.75 * PX, Math.PI - a, Math.PI + a); else x.arc(sx(hx), sz(0), 6.75 * PX, -a, a); x.stroke();
    });
    x.save(); x.translate(sx(0), sz(0)); x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `900 ${.62 * PX}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BoardPlus', 0, 0); x.restore();
    x.fillStyle = 'rgba(255,255,255,.5)'; x.font = `900 ${.9 * PX}px sans-serif`; x.textAlign = 'center'; [[-1, TEAMS.b.n], [1, TEAMS.r.n]].forEach(([s, n]) => { x.save(); x.translate(sx(s * (CX + .95)), sz(0)); x.rotate(s * Math.PI / 2); x.fillText(n || '', 0, 0); x.restore() });
  });
  const floor = new T3.Mesh(new T3.PlaneGeometry(W2 * 2, D2 * 2), new T3.MeshStandardMaterial({ map: floorTex, roughness: .28, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const outer = new T3.Mesh(new T3.PlaneGeometry(80, 60), mat(0x10131c, .9)); outer.rotation.x = -Math.PI / 2; outer.position.y = -.01; scene.add(outer);

  /* ---------- arena: lit bowl of fans, LED ribbons, scorer's table ---------- */
  const crowdTex = canvasTex(1024, 256, (x, w, h) => {
    x.fillStyle = '#151821'; x.fillRect(0, 0, w, h); const shirts = ['#e63946', '#2f6fe0', '#f1f1f1', '#ffd166', '#222', '#e63946', '#2f6fe0', '#7a7f8c', '#ff7a00', '#1f9d55'];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 34; i++) { const cx = i * 30 + (r % 2) * 15 + Math.random() * 6, cy = 54 + r * 62; x.fillStyle = '#20242f'; x.fillRect(cx - 13, cy + 8, 26, 22); x.fillStyle = shirts[(Math.random() * shirts.length) | 0]; x.beginPath(); x.ellipse(cx, cy + 22, 12, 15, 0, Math.PI, 0); x.fill(); x.fillStyle = ['#f1c9a2', '#d8a477', '#a8703f', '#6e4426', '#f6d7b8'][(Math.random() * 5) | 0]; x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.fill(); x.fillStyle = '#1b120b'; x.beginPath(); x.arc(cx, cy - 3, 8, Math.PI, 0); x.fill() }
  }, [8, 1]);
  const crowdM = new T3.MeshStandardMaterial({ map: crowdTex, roughness: .95, emissive: col(0xffffff), emissiveMap: crowdTex, emissiveIntensity: .18 });
  const stands = new T3.Group(); scene.add(stands);
  const stand = (len, rows, x, z, ry) => { const g = new T3.Group(); for (let i = 0; i < rows; i++) { const p = new T3.Mesh(new T3.PlaneGeometry(len, 1.6), crowdM); p.position.set(0, .9 + i * 1.05, -i * 1.25); p.rotation.x = -.55; g.add(p); const st = box(len, .25, 1.3, mat(0x2a2f3d, .8)); st.position.set(0, .2 + i * 1.05, -i * 1.25 + .3); g.add(st) } g.position.set(x, 0, z); g.rotation.y = ry; stands.add(g); return g };
  const rows = lite ? 6 : 10;
  stand(40, rows, 0, -11.5, 0); stand(40, rows, 0, 11.5 + 4, Math.PI).visible = !lite; stand(26, rows, -19, 0, Math.PI / 2); stand(26, rows, 19, 0, -Math.PI / 2);
  const ribTex = canvasTex(2048, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0b1d4a'); g.addColorStop(.5, '#3a1460'); g.addColorStop(1, '#0b1d4a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23f'; x.font = '900 40px sans-serif'; x.textBaseline = 'middle'; for (let i = 0; i < 6; i++) x.fillText(i % 2 ? '🏀 BoardPlus' : 'تعلّم · العب · فز', 60 + i * 340, 34) });
  ribTex.wrapS = T3.RepeatWrapping;
  const ribM = new T3.MeshBasicMaterial({ map: ribTex, toneMapped: false });
  [[0, -10.7, 0, 40], [-18.2, 0, Math.PI / 2, 26], [18.2, 0, -Math.PI / 2, 26]].forEach(([x, z, ry, l]) => { const r = new T3.Mesh(new T3.PlaneGeometry(l, .7), ribM); r.position.set(x, .75, z); r.rotation.y = ry; scene.add(r) });
  const table = box(9, .8, .9, mat(0x161a24, .5)); table.position.set(0, .4, -CZ - 1.6); scene.add(table);
  const tlTex = canvasTex(1024, 96, () => {});
  const tl = new T3.Mesh(new T3.PlaneGeometry(9, .7), new T3.MeshBasicMaterial({ map: tlTex, toneMapped: false })); tl.position.set(0, .42, -CZ - 1.14); scene.add(tl);
  [[-7.5], [7.5]].forEach(([x]) => { const bench = box(5, .45, .5, mat(0x2a2f3d, .7)); bench.position.set(x, .23, -CZ - 1.5); scene.add(bench) });

  /* ---------- the baskets: padded stanchion, glass board, rim and a cloth net ---------- */
  const nets = [];
  const hoop = s => {
    const g = new T3.Group(); g.position.x = s * HX; scene.add(g);
    const pad = mat(0x1a1f2e, .7), steel = mat(0x9aa3b5, .35, .6);
    const base = box(1.2, 1.1, 1.8, pad); base.position.set(s * 2.9, .55, 0); base.castShadow = true; g.add(base);
    const post = cyl(.11, .13, 3.3, steel); post.position.set(s * 2.9, 2.6, 0); g.add(post);
    const arm = box(2.2, .18, .18, steel); arm.position.set(s * 1.85, 3.5, 0); arm.rotation.z = s * .28; g.add(arm);
    const glass = new T3.Mesh(new T3.BoxGeometry(.04, 1.05, 1.8), new T3.MeshStandardMaterial({ color: col(0xdff3ff), roughness: .05, metalness: .1, transparent: true, opacity: .28 }));
    glass.position.set(s * .375, 2.9 + .525, 0); g.add(glass);
    const edge = new T3.MeshBasicMaterial({ color: 0xffffff }), sqm = new T3.MeshBasicMaterial({ color: 0xffffff });
    [[0, 1.05 / 2, 1.8], [0, -1.05 / 2, 1.8]].forEach(([, y, w]) => { const b = box(.05, .05, w, edge); b.position.set(s * .36, 3.425 + y, 0); g.add(b) });
    [-1, 1].forEach(k => { const b = box(.05, 1.05, .05, edge); b.position.set(s * .36, 3.425, k * .9); g.add(b) });
    [[.15, .59], [-.15, .59]].forEach(([y]) => { const b = box(.03, .03, .59, sqm); b.position.set(s * .355, 3.05 + .15 + y * .5 + .0, 0); g.add(b) });
    [-1, 1].forEach(k => { const b = box(.03, .45, .03, sqm); b.position.set(s * .355, 3.27, k * .295); g.add(b) });
    const rim = new T3.Mesh(new T3.TorusGeometry(.225, .012, 8, 32), mat(0xff5a1f, .35, .5)); rim.rotation.x = Math.PI / 2; rim.position.set(0, RIM, 0); rim.castShadow = !lite; g.add(rim);
    const br = box(.15, .03, .05, mat(0xff5a1f, .4, .4)); br.position.set(s * .3, RIM, 0); g.add(br);
    const sc = new T3.Mesh(new T3.BoxGeometry(.12, .3, .6), mat(0x0d0d10, .5)); sc.position.set(s * .45, 4.15, 0); g.add(sc);
    const scTex = canvasTex(128, 64, () => {}), scS = new T3.Mesh(new T3.PlaneGeometry(.55, .27), new T3.MeshBasicMaterial({ map: scTex, toneMapped: false })); scS.position.set(-s * .07 + s * .45, 4.15, 0); scS.rotation.y = -s * Math.PI / 2; g.add(scS);
    // net: rings of points joined in a diamond mesh, sagging; pulled on a swish
    const NR = 7, NS = 12, pos = new Float32Array(NR * NS * 3), idx = [];
    for (let r = 0; r < NR; r++) for (let i = 0; i < NS; i++) { const k = (r * NS + i) * 3, a = (i + (r % 2) * .5) / NS * Math.PI * 2, rr = .225 - r * .018; pos[k] = Math.cos(a) * rr; pos[k + 1] = -r * .07; pos[k + 2] = Math.sin(a) * rr }
    for (let r = 0; r < NR - 1; r++) for (let i = 0; i < NS; i++) { const a = r * NS + i, b = (r + 1) * NS + i, c = (r + 1) * NS + (i + (r % 2 ? 1 : NS - 1)) % NS; idx.push(a, b, a, c) }
    const ng = new T3.BufferGeometry(); ng.setAttribute('position', new T3.BufferAttribute(pos, 3)); ng.setIndex(idx);
    const net = new T3.LineSegments(ng, new T3.LineBasicMaterial({ color: 0xf4f4f4, transparent: true, opacity: .9 })); net.position.set(0, RIM - .01, 0); g.add(net);
    nets.push({ s, net, base: pos.slice(), pull: 0, scTex, scS, g });
  };
  hoop(-1); hoop(1);
  const netAt = s => nets.find(n => n.s === s);

  /* ---------- light: dark arena, hot court ---------- */
  scene.add(new T3.HemisphereLight(0xbfd4ff, 0x2a1d10, .45)); scene.add(new T3.AmbientLight(0xffffff, .12));
  const key = new T3.DirectionalLight(0xfff3e0, 1.25); key.position.set(-4, 22, 9); key.castShadow = !lite; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -17, right: 17, top: 11, bottom: -11, near: 5, far: 50 }); key.shadow.bias = -.0004; scene.add(key);
  if (!lite) [[-9, -4], [9, -4], [-9, 4], [9, 4], [0, 0]].forEach(([x, z]) => { const s = new T3.SpotLight(0xfff1d6, .55, 40, .6, .6, 1.4); s.position.set(x, 18, z); s.target.position.set(x * .9, 0, z * .6); scene.add(s, s.target) });
  const rigM = new T3.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false });
  for (let i = -3; i <= 3; i++) for (const z of [-6, 6]) { const l = box(.8, .12, .4, rigM); l.position.set(i * 4, 18, z); scene.add(l) }
  if (!lite) { try { const rt = new T3.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter }), cc = new T3.CubeCamera(.1, 80, rt); cc.position.set(0, 4, 0); scene.add(cc); floor.visible = false; cc.update(R, scene); floor.visible = true; floor.material.envMap = rt.texture; floor.material.envMapIntensity = .55; floor.material.needsUpdate = true } catch (e) {} }

  /* ---------- people ---------- */
  const FSKIN = [0xf3bf94, 0xdc9f70, 0xc27e50, 0xa0663d, 0x80502e, 0x603a20, 0xf6c9a2, 0xcf9061, 0xe8ad80];
  const FHAIR = [0x18100b, 0x2a1910, 0x0d0d0d, 0x3f2716, 0x5c3c22, 0x1d1510, 0x8a6236, 0x0f0b09];
  const FIRIS = ['#4a2c17', '#3b2414', '#5a3a1e', '#2d1a0e', '#6b4a2b', '#3f6e8c', '#5c7a3a', '#3a2516'];
  const css = h => '#' + new T3.Color(h).getHexString(), tint = (h, f, a) => { const c = new T3.Color(h); return `rgba(${Math.round(Math.min(255, c.r * 255 * f))},${Math.round(Math.min(255, c.g * 255 * f))},${Math.round(Math.min(255, c.b * 255 * f))},${a == null ? 1 : a})` };
  const faceMemo = new Map(), cnv = (w, h, f) => canvasTex(w, h, f);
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
  }  const SKIN = ['#f1c9a2', '#d8a477', '#a8703f', '#6e4426', '#f6d7b8', '#8a5a34'], HAIR = ['#120c08', '#2b1a10', '#4a2c17', '#0b0b0b', '#6b3e1e'];
  const jerseyTex = (t, num, ref) => canvasTex(256, 256, (x, w, h) => {
    if (ref) { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#111' : '#a9adb5'; x.fillRect(i * 16, 0, 16, h) } return }
    const k = KIT[t]; x.fillStyle = k.j; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < h; i += 4) x.fillRect(0, i, w, 1);
    x.fillStyle = k.tr; x.fillRect(0, 0, w, 10); x.font = '900 78px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.35)';
    [0, 256, 128].forEach((cx, i) => { x.font = `900 ${i < 2 ? 64 : 84}px sans-serif`; x.strokeText(String(num), cx, i < 2 ? 120 : 150); x.fillStyle = k.no; x.fillText(String(num), cx, i < 2 ? 120 : 150) });
    x.font = '800 22px sans-serif'; x.fillText(TEAMS[t].n || '', 128, 80);
  });
  function mkPlayer(t, i, ref) {
    const seed = i * 5 + (t === 'b' ? 2 : 0), skin = mat(SKIN[seed % SKIN.length], .55), hair = mat(HAIR[seed % HAIR.length], .9);
    const k = ref ? null : KIT[t], jm = new T3.MeshStandardMaterial({ map: jerseyTex(t, [4, 7, 11, 23, 30, 8, 13, 0, 3, 24][seed % 10], ref), roughness: .72 });
    const shortM = mat(ref ? '#111' : k.s, .7), trimM = mat(ref ? '#111' : k.tr, .6), shoe = mat(['#f6f6f6', '#111', '#f6f6f6', '#ff5a1f', '#f6f6f6'][seed % 5], .45), sock = mat(ref ? '#111' : '#f4f4f4', .8);
    const P = (geo, m, x, y, z) => { const o = new T3.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = !lite; return o };
    const root = new T3.Group(), body = new T3.Group(); root.add(body);
    const hips = new T3.Group(); hips.position.y = 1.0; body.add(hips);
    const sh = P(new T3.CylinderGeometry(.19, .21, .22, 14), shortM, 0, -.02, 0); sh.scale.z = .75; hips.add(sh);
    const legs = [-1, 1].map(sd => {
      const th = new T3.Group(); th.position.set(.105 * sd, -.06, 0); hips.add(th);
      th.add(P(new T3.CylinderGeometry(.115, .11, .34, 12), shortM, 0, -.16, 0)); if (!lite) th.add(P(new T3.BoxGeometry(.02, .32, .05), trimM, .11 * sd, -.16, 0));
      th.add(P(new T3.CylinderGeometry(.075, .062, .3, 10), skin, 0, -.32, 0));
      const kn = new T3.Group(); kn.position.y = -.46; th.add(kn);
      kn.add(P(new T3.CylinderGeometry(.06, .045, .4, 10), skin, 0, -.2, 0)); kn.add(P(new T3.CylinderGeometry(.05, .047, .14, 10), sock, 0, -.36, 0));
      const sn = P(new T3.SphereGeometry(.075, 12, 8), shoe, 0, -.46, .04); sn.scale.set(.95, .7, 1.75); kn.add(sn);
      return { th, kn };
    });
    const ch = new T3.Group(); ch.position.y = 1.02; body.add(ch);
    const tor = P(new T3.LatheGeometry([[.16, 0], [.175, .12], [.21, .32], [.215, .45], [.16, .55]].map(([r, y]) => new T3.Vector2(r, y)), 18), jm); tor.scale.z = .68; ch.add(tor);
    ch.add(P(new T3.CylinderGeometry(.05, .055, .1, 10), skin, 0, .59, 0));
    const head = new T3.Group(); head.position.y = .72; ch.add(head);
    const skinHex = FSKIN[(seed * 3) % FSKIN.length], hairHex = FHAIR[seed % FHAIR.length], look = { beard: seed % 5 === 1 || seed % 7 === 3, iris: FIRIS[(seed * 11) % FIRIS.length], bald: seed % 6 === 4 };
    skin.color = new T3.Color(skinHex).convertSRGBToLinear(); hair.color = new T3.Color(hairHex).convertSRGBToLinear();
    const ft = faceTex(skinHex, hairHex, look), hm = P(new T3.SphereGeometry(.118, lite ? 18 : 30, lite ? 14 : 22), new T3.MeshStandardMaterial({ map: ft, roughness: .62, color: 0xfefefe, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: .08 }), 0, .02, 0); hm.scale.set(.9, 1.1, .98); head.add(hm);
    const st = seed % 4; if (!look.bald && st !== 0) { const hc = P(new T3.SphereGeometry(.122, 16, 10, 0, Math.PI * 2, 0, st === 1 ? 1.1 : .9), hair, 0, .03, -.012); hc.scale.set(.93, st === 1 ? 1.2 : 1.08, 1); head.add(hc) }
    if (!lite) {
      [-1, 1].forEach(sd => { const e = P(new T3.SphereGeometry(.03, 8, 6), skin, .104 * sd, .015, -.005); e.scale.set(.55, 1, .8); head.add(e) });
      const ns = P(new T3.SphereGeometry(.015, 8, 6), skin, 0, .006, .107); ns.scale.set(.75, 1.5, .8); head.add(ns);
      if (seed % 3 === 0) { const hb = P(new T3.TorusGeometry(.115, .014, 6, 20), trimM, 0, .045, 0); hb.rotation.x = Math.PI / 2; head.add(hb) }
    }
    const arms = [-1, 1].map(sd => {
      const s0 = new T3.Group(); s0.position.set(.24 * sd, .48, 0); ch.add(s0);
      s0.add(P(new T3.SphereGeometry(.06, 10, 8), skin, 0, 0, 0)); s0.add(P(new T3.CylinderGeometry(.052, .045, .3, 10), skin, 0, -.16, 0));
      const el = new T3.Group(); el.position.y = -.31; s0.add(el);
      el.add(P(new T3.CylinderGeometry(.043, .036, .27, 10), skin, 0, -.14, 0)); if (!lite && seed % 2) el.add(P(new T3.CylinderGeometry(.046, .046, .05, 10), trimM, 0, -.22, 0));
      el.add(P(new T3.SphereGeometry(.048, 10, 8), skin, 0, -.3, 0)); s0.rotation.z = .12 * sd; return { s0, el };
    });
    root.scale.setScalar(ref ? 1.02 : 1.08 + (seed % 3) * .03); scene.add(root);
    return { root, body, hips, ch, head, legs, arms };
  }

  const P = []; const homeX = t => t === 'r' ? 1 : -1;   // red attacks the right basket, blue the left
  ['r', 'b'].forEach(t => { for (let i = 0; i < 5; i++) { const m = mkPlayer(t, i), p = { t, i, m, x: -homeX(t) * (2 + i), z: (i - 2) * 2.2, tx: 0, tz: 0, vx: 0, vz: 0, face: 0, ph: Math.random() * 6, act: 'run', at: 0, jump: 0 }; P.push(p) } });
  const REFS = [0, 1].map(i => { const m = mkPlayer('r', 30 + i, true); return { t: 'x', i, m, x: i ? 6 : -6, z: i ? 8.2 : -8.2, tx: 0, tz: 0, vx: 0, vz: 0, face: 0, ph: 0, act: 'run', at: 0, jump: 0, ref: true } });
  const team = t => P.filter(p => p.t === t);
  const ballTex = canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#d2601a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '90,30,0' : '255,170,110'},.18)`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) } x.strokeStyle = '#1b0e06'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); [w / 4, 3 * w / 4].forEach(cx => { x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx, h); x.stroke() }); [0, w / 2].forEach(c => { x.beginPath(); x.ellipse(c + w / 4, h / 2, w / 7, h / 2, 0, 0, 7); x.stroke() }) });
  const ball = new T3.Mesh(new T3.SphereGeometry(.12, 24, 16), new T3.MeshStandardMaterial({ map: ballTex, roughness: .7 })); ball.castShadow = !lite; scene.add(ball);
  const bshadow = new T3.Mesh(new T3.CircleGeometry(.14, 16), new T3.MeshBasicMaterial({ color: 0, transparent: true, opacity: .35 })); bshadow.rotation.x = -Math.PI / 2; bshadow.position.y = .005; if (lite) scene.add(bshadow);

  /* ---------- sound ---------- */
  let snd = null; try { const bed = sndBed('bb_arena', 0); if (bed) { bed.set(lite ? .2 : .42, 2.5); snd = { bed } } ['bb_bounce', 'bb_swish', 'bb_rim', 'bb_buzzer', 'bb_squeak1', 'bb_squeak2', 'bb_cheer', 'bb_three'].forEach(sndLoad) } catch (e) {}
  const play = (n, v = 1, o) => { try { return sndPlay(n, v * (lite ? .6 : 1), o) } catch (e) { return null } };
  const swell = (v, s) => { if (snd) { snd.bed.set(Math.min(.95, v), .25); setTimeout(() => snd && snd.bed.set(lite ? .2 : .42, 2.5), s * 1000) } };

  /* ---------- overlays ---------- */
  const $h = s => host.querySelector(s);
  function bug() {
    const b = $h('#bkSc'); if (b) b.innerHTML = `<b>${G.shown.r}</b><i>-</i><b>${G.shown.b}</b>`;
    nets.forEach(n => { const c = n.scTex.image, x = c.getContext('2d'); x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#ff2b2b'; x.font = '900 46px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.max(0, Math.ceil(G.shot))).padStart(2, '0'), 64, 34); n.scTex.needsUpdate = true });
  }
  function led() {
    const c = tlTex.image, x = c.getContext('2d'); x.fillStyle = '#05070d'; x.fillRect(0, 0, 1024, 96); x.textBaseline = 'middle'; x.font = '900 54px sans-serif';
    x.fillStyle = KIT.r.j; x.textAlign = 'left'; x.fillText(`${TEAMS.r.e || ''} ${G.shown.r}`, 30, 50); x.fillStyle = KIT.b.j; x.textAlign = 'right'; x.fillText(`${G.shown.b} ${TEAMS.b.e || ''}`, 994, 50);
    x.fillStyle = '#ffd23f'; x.textAlign = 'center'; x.font = '900 40px sans-serif'; x.fillText(G.qtxt || 'Q1', 512, 50); tlTex.needsUpdate = true;
  }
  function pop(t, txt) { const b = $h('#bkSc'); if (b) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop') } if (opt.onPop) opt.onPop(t, txt) }
  function banner(t, big, small) { const d = document.createElement('div'); d.className = 'fb-ban'; d.style.setProperty('--c', t === 'x' ? '#ffd23f' : TEAMS[t].c); d.innerHTML = `<b>${big}</b>${small ? `<small>${esc(small)}</small>` : ''}`; host.appendChild(d); setTimeout(() => d.remove(), 3300) }
  const com = txt => { const c = $h('#bkCom'); if (c) c.textContent = txt };

  /* ---------- game state ---------- */
  const G = { shown: { r: 0, b: 0 }, want: { r: 0, b: 0 }, q: [], phase: 'play', poss: Math.random() < .5 ? 'r' : 'b', step: null, shot: 24, ts: 1, end: null, qtxt: 'Q1', hold: 0, pace: 0, lastPass: 0, lastEv: 0, nextProbe: 5, arr: 0 };
  const B = { owner: null, fl: null, dph: 0, x: 0, y: 1, z: 0, lastB: 0 };
  let tNow = 0; const now = () => tNow;
  const hoopX = t => homeX(t) * HX;
  function spots(t) {   // a five-out shape around the basket this team attacks, drifting a little
    const s = homeX(t), hx = s * HX, j = Math.sin(tNow * .5) * .6;
    return [[hx - s * 8.1, j], [hx - s * 6.1, -4.6 + j * .5], [hx - s * 6.1, 4.6 - j * .5], [hx - s * 1.2, -6.4], [hx - s * 2.6, 1.6 + j]];
  }
  function setup() { const a = G.poss, d = a === 'r' ? 'b' : 'r', sp = spots(a); team(a).forEach((p, i) => { p.tx = sp[i][0]; p.tz = sp[i][1] }); team(d).forEach((p, i) => guard(p, team(a)[i], a)) }
  function guard(p, o, a) { const hx = hoopX(a), dx = hx - o.x, dz = -o.z, L = Math.hypot(dx, dz) || 1; p.tx = o.x + dx / L * 1.1; p.tz = o.z + dz / L * 1.1; p.mark = o }
  function giveBall(p) { B.owner = p; B.fl = null; G.poss = p.t; G.shot = 24 }
  function throwTo(to, dur, peak, after, from) {
    const s = from || { x: B.x, y: B.y, z: B.z }; B.owner = null;
    B.fl = { x0: s.x, y0: s.y, z0: s.z, x1: to.x, y1: to.y, z1: to.z, t0: now(), d: dur, h: peak, after };
  }
  function pass(to) { if (!B.owner || B.owner === to) return; const d = Math.hypot(to.x - B.x, to.z - B.z); throwTo({ x: to.x, y: 1.3, z: to.z }, Math.max(.35, d / 13), Math.min(.9, d * .05), () => giveBall(to)); G.lastPass = now(); if (Math.random() < .35) play(Math.random() < .5 ? 'bb_squeak1' : 'bb_squeak2', .35) }

  // a play driven by one answer: ev = { t, pts (0 miss, 2, 3), name }
  function run(ev) {
    const t = ev.t, o = t === 'r' ? 'b' : 'r', s = homeX(t), hx = s * HX, seq = [];
    if (G.poss !== t || !B.owner) seq.push([0, () => { const thief = team(t).reduce((a, p) => Math.hypot(p.x - B.x, p.z - B.z) < Math.hypot(a.x - B.x, a.z - B.z) ? p : a); if (B.owner && B.owner.t !== t) { com(`✋ ${TEAMS[t].n} يقطع الكرة`); play('bb_squeak2', .5) } throwTo({ x: thief.x, y: 1.2, z: thief.z }, .35, .2, () => giveBall(thief)) }], [.5, () => setup()]);
    let sh = null, spot = null, fdur = 1.2;
    seq.push([seq.length ? .9 : .1, () => {
      const tm = team(t); sh = ev.pts === 3 ? tm[1 + ((Math.random() * 3) | 0)] : tm[(Math.random() * 5) | 0];
      // a three from behind the arc (6.75 m; 6.6 m in the corners), a two from inside it, a miss from around the basket
      const a = ev.pts === 3 ? rnd(-1.25, 1.25) : rnd(-1.1, 1.1), d = ev.pts === 3 ? rnd(7.3, 7.8) : ev.pts === 2 ? (Math.random() < .45 ? rnd(.9, 1.3) : rnd(2.4, 4.8)) : rnd(1.4, 5.2);
      spot = { x: hx - s * Math.cos(a) * d, z: clamp(Math.sin(a) * d, -7.05, 7.05) };
      if (ev.pts === 3 && Math.abs(Math.sin(a) * d) > 6.3) { spot.z = Math.sign(Math.sin(a)) * 7.05; spot.x = hx - s * rnd(.3, 1.6) }
      G.arr = now();
      sh.tx = spot.x; sh.tz = spot.z; if (B.owner !== sh) pass(sh);
      com(ev.pts === 3 ? `${ev.name || TEAMS[t].n} خلف القوس…` : ev.pts ? `${ev.name || TEAMS[t].n} يهاجم السلة` : ev.idle ? `${TEAMS[t].n} يبني هجمة…` : `${TEAMS[t].n} يحاول التسجيل`);
    }]);
    seq.push([() => !spot || Math.hypot(sh.x - spot.x, sh.z - spot.z) < .3 || now() - G.arr > 2.6 ? 0 : 1e9, () => { if (spot) { sh.x = spot.x; sh.z = spot.z; sh.vx = sh.vz = 0 } if (B.owner !== sh) giveBall(sh); sh.act = 'shoot'; sh.at = now(); sh.tx = sh.x; sh.tz = sh.z; G.focus = { x: hx * .82, z: 0, until: now() + 2.6 } }]);
    seq.push([.42, () => {
      const make = ev.pts > 0, rel = { x: sh.x + (hx - sh.x) * .04, y: 2.75, z: sh.z }, dist = Math.hypot(hx - sh.x, sh.z), dur = .75 + dist * .055; fdur = dur;
      const lay = dist < 1.6, peak = lay ? .6 : 1.6 + dist * .09;
      if (make) throwTo({ x: hx, y: RIM + .02, z: rnd(-.03, .03) }, dur, peak, () => {
        const n = netAt(s); n.pull = 1; play('bb_swish', .9); if (Math.random() < .3) play('bb_rim', .25);
        B.fl = { x0: hx, y0: RIM, z0: 0, x1: hx - s * .4, y1: .12, z1: rnd(-.5, .5), t0: now(), d: .5, h: 0, drop: 1, after: () => {} };
        G.shown[t] += ev.pts; bug(); led(); pop(t, ev.pts);
        if (ev.pts === 3) { banner(t, '🔥 ثلاثية!', ev.name); play('bb_three', 1); swell(.95, 4) } else { play('bb_cheer', .75); swell(.8, 2.6) }
        com(`🏀 ${ev.pts === 3 ? 'ثلاثية' : 'سلة'} لـ${TEAMS[t].n}${ev.name ? ` · ${ev.name}` : ''}`); if (opt.onScore) opt.onScore(t, ev.pts, ev.name);
        P.filter(p => p.t === t).forEach(p => { if (Math.random() < .6) { p.act = 'cel'; p.at = now() } });
      }, rel);
      else throwTo({ x: hx - s * .2, y: RIM + .05, z: rnd(-.12, .12) }, dur, peak, () => {
        play('bb_rim', .8); const rb = team(o).reduce((a, p) => Math.abs(p.x - hx) < Math.abs(a.x - hx) ? p : a);
        B.fl = { x0: B.x, y0: B.y, z0: B.z, x1: rb.x, y1: 1.6, z1: rb.z, t0: now(), d: .7, h: 1.1, after: () => { giveBall(rb); rb.act = 'reb'; rb.at = now() } }; com(`❌ الرمية ضاعت… ${TEAMS[o].n} يلتقط المرتدة`);
      }, rel);
    }]);
    seq.push([() => fdur + (ev.pts ? 1.5 : 1.3), () => {
      if (ev.pts) { const ib = team(o)[0]; ib.x = hx + s * 1.2; ib.z = -7.9; ib.tx = ib.x; ib.tz = ib.z; const r = team(o)[1]; giveBall(ib); G.poss = o; setup(); r.tx = hx - s * 2; r.tz = -4; pass(r) }
      else { G.poss = o; setup() }
    }]);
    seq.push([.5, () => {}]);
    G.step = { seq, i: 0, t: now() }; G.lastEv = now();
  }
  function stepSeq() {
    const st = G.step; if (!st) return;
    const d = st.seq[st.i][0], dd = typeof d === 'function' ? d() : d;
    if (now() - st.t >= dd) { st.seq[st.i][1](); st.i++; st.t = now(); if (st.i >= st.seq.length) G.step = null }
  }

  /* ---------- per-frame motion ---------- */
  function movePlayer(p, dt) {
    if (p.ref) { p.tx = clamp(B.x * .8 + (p.i ? 3 : -3), -12, 12); p.tz = p.i ? 8.3 : -8.3 }
    else if (G.poss && p.t !== G.poss && p.mark && !G.step) guard(p, p.mark, G.poss);
    else if (p.mark && p.t !== G.poss) guard(p, p.mark, G.poss);
    const busy = p.act === 'shoot' || p.act === 'cel' && now() - p.at < 1.4;
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), vmax = p.ref ? 4 : (p.t === G.poss ? 6.5 : 6.8);
    let ax = 0, az = 0; if (!busy && d > .08) { const want = Math.min(vmax, d * 2.4); ax = (dx / d * want - p.vx) * 4; az = (dz / d * want - p.vz) * 4 } else { ax = -p.vx * 6; az = -p.vz * 6 }
    p.vx += ax * dt; p.vz += az * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.x = clamp(p.x, -CX - 1, CX + 1); p.z = clamp(p.z, -CZ - 1.6, CZ + 1.6);
    const sp = Math.hypot(p.vx, p.vz), look = B.owner === p || sp > .6 ? Math.atan2(p.vx, p.vz) : Math.atan2(B.x - p.x, B.z - p.z);
    let df = (B.owner === p && sp < .6 ? Math.atan2(hoopX(p.t) - p.x, -p.z) : look) - p.face; df = Math.atan2(Math.sin(df), Math.cos(df)); p.face += df * Math.min(1, dt * 8);
    p.ph += dt * (2.2 + sp * 2.1); pose(p, sp, dt);
  }
  function pose(p, sp, dt) {
    const m = p.m, a = Math.min(1, sp / 6), sw = Math.sin(p.ph), cw = Math.cos(p.ph), def = !p.ref && p.t !== G.poss && !G.step;
    let y = Math.abs(Math.sin(p.ph)) * .05 * a, lean = .1 * a, crouch = def ? .16 : 0;
    m.legs[0].th.rotation.x = sw * .75 * a - crouch * 1.4; m.legs[1].th.rotation.x = -sw * .75 * a - crouch * 1.4;
    m.legs[0].kn.rotation.x = Math.max(0, -cw) * 1.1 * a + crouch * 2.2; m.legs[1].kn.rotation.x = Math.max(0, cw) * 1.1 * a + crouch * 2.2;
    m.arms.forEach((A, k) => { const s = k ? 1 : -1; A.s0.rotation.x = -(k ? sw : -sw) * .6 * a; A.s0.rotation.z = .12 * s + (def ? .8 * s : 0); A.el.rotation.x = -.5 - .4 * a });
    m.hips.position.y = 1 - crouch * .55; m.ch.position.y = 1.02 - crouch * .55; m.ch.rotation.y = -sw * .15 * a; m.head.rotation.y = 0;
    if (B.owner === p && p.act !== 'shoot') { const A = m.arms[1], dph = Math.abs(Math.sin(B.dph)); A.s0.rotation.x = -.5 - dph * .35; A.el.rotation.x = -.7 + dph * .5; lean += .12 }
    if (p.act === 'shoot') {
      const k = (now() - p.at) / .9; if (k > 1.3) p.act = 'run';
      const up = k < .25 ? -k * .5 : k < 1 ? Math.sin((k - .25) / .75 * Math.PI) * .55 : 0; y = Math.max(0, up); m.legs.forEach(L => { L.th.rotation.x = k < .25 ? -.6 : -.1; L.kn.rotation.x = k < .25 ? 1.1 : .15 });
      m.arms.forEach((A, i) => { A.s0.rotation.x = -2.6 - (k > .45 ? .3 : 0); A.s0.rotation.z = (i ? 1 : -1) * .1; A.el.rotation.x = k > .45 ? -.1 : -1.4 }); lean = -.05;
    } else if (p.act === 'cel') { const k = now() - p.at; if (k > 1.6) p.act = 'run'; m.arms.forEach((A, i) => { A.s0.rotation.x = -2.9; A.s0.rotation.z = (i ? 1 : -1) * (.4 + Math.sin(k * 12) * .15); A.el.rotation.x = -.2 }); y = Math.abs(Math.sin(k * 7)) * .18 }
    else if (p.act === 'reb') { const k = now() - p.at; if (k > .8) p.act = 'run'; y = Math.sin(Math.min(1, k / .6) * Math.PI) * .45; m.arms.forEach(A => { A.s0.rotation.x = -2.8; A.el.rotation.x = -.2 }) }
    m.root.position.set(p.x, y, p.z); m.root.rotation.y = p.face; m.body.rotation.x = lean;
  }
  function moveBall(dt) {
    if (B.fl) {
      const f = B.fl, k = Math.min(1, (now() - f.t0) / f.d), e = f.drop ? k * k : k;
      B.x = f.x0 + (f.x1 - f.x0) * e; B.z = f.z0 + (f.z1 - f.z0) * e; B.y = f.y0 + (f.y1 - f.y0) * e + f.h * 4 * k * (1 - k);
      if (k >= 1) { B.fl = null; if (f.drop) { play('bb_bounce', .5); B.loose = { t0: now(), x: B.x, z: B.z } } f.after && f.after() }
    } else if (B.owner) {
      const p = B.owner, f = p.face, side = .32, hx = p.x + Math.sin(f) * .3 + Math.cos(f) * side, hz = p.z + Math.cos(f) * .3 - Math.sin(f) * side;
      if (p.act === 'shoot') { B.x = p.x + Math.sin(f) * .15; B.z = p.z + Math.cos(f) * .15; B.y = 2.4 + p.m.root.position.y }
      else { const per = Math.hypot(p.vx, p.vz) > 1 ? .42 : .58, prev = Math.sin(B.dph); B.dph += dt * Math.PI / per; const s = Math.abs(Math.sin(B.dph)); B.x = hx; B.z = hz; B.y = .12 + s * .9; if (Math.sign(Math.sin(B.dph)) !== Math.sign(prev) && now() - B.lastB > .2) { B.lastB = now(); play('bb_bounce', lite ? .12 : .22, { rate: .95 + Math.random() * .1 }) } }
    } else if (B.loose) { const k = now() - B.loose.t0; B.y = .12 + Math.abs(Math.sin(k * 7)) * Math.max(0, .9 - k * .6) }
    ball.position.set(B.x, B.y, B.z); ball.rotation.x += dt * 6; bshadow.position.set(B.x, .005, B.z);
  }
  function idle() {   // ball movement between plays: swing passes around the arc
    if (G.step || G.phase !== 'play' || !B.owner) return;
    G.shot = Math.max(0, G.shot - 1 / 60 * G.ts);
    if (now() - G.lastPass > rnd(1.6, 2.8)) { const mates = team(B.owner.t).filter(p => p !== B.owner); pass(mates[(Math.random() * mates.length) | 0]) }
    if (G.shot <= 0) { G.shot = 24; play('bb_buzzer', .25) }
    // nobody is scoring: the team with the ball still attacks, gets near the basket, and misses
    if (!G.q.length && now() - G.lastEv > G.nextProbe) { G.nextProbe = rnd(6, 10); run({ t: G.poss, pts: 0, name: '', idle: 1 }) }
  }
  function nets_(dt) { nets.forEach(n => { if (n.pull <= 0) return; n.pull = Math.max(0, n.pull - dt * 1.6); const a = n.net.geometry.attributes.position, k = Math.sin(n.pull * Math.PI); for (let i = 0; i < a.count; i++) { const r = Math.floor(i / 12); a.array[i * 3 + 1] = n.base[i * 3 + 1] * (1 + k * .5); a.array[i * 3] = n.base[i * 3] * (1 - k * .25 * r / 6); a.array[i * 3 + 2] = n.base[i * 3 + 2] * (1 - k * .25 * r / 6) } a.needsUpdate = true }) }

  /* ---------- camera: broadcast from the side, leaning in on shots ---------- */
  const camPos = new T3.Vector3(0, 7.5, 19), camLook = new T3.Vector3(0, 1.2, 0);
  function camera(dt) {
    if (window.__BBCAM) { const c = window.__BBCAM; cam.position.set(...c.p); cam.lookAt(...c.l); return }
    const f = G.focus && now() < G.focus.until ? G.focus : null, bx = f ? f.x : B.x;
    const tp = new T3.Vector3(clamp(bx * .62, -8, 8), f ? 5.6 : 7.2, f ? 14.5 : 18.5), tl = new T3.Vector3(clamp(bx * .82, -10, 10), 1.3, f ? 0 : -.6);
    if (G.phase === 'end') { tp.set(Math.sin(tNow * .1) * 14, 8, Math.cos(tNow * .1) * 16); tl.set(0, 1, 0) }
    camPos.lerp(tp, Math.min(1, dt * 1.6)); camLook.lerp(tl, Math.min(1, dt * 2.2)); cam.position.copy(camPos); cam.lookAt(camLook);
  }

  /* ---------- loop ---------- */
  let alive = true, raf = 0, last = performance.now(), rs = 0;
  const size = () => { const w = host.clientWidth || 640, h = host.clientHeight || 360; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  giveBall(team(G.poss)[0]); setup(); P.forEach(p => { p.x = p.tx; p.z = p.tz }); bug(); led();
  function frame(t) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    let dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) return;
    G.ts = G.q.length > 3 ? 1.8 : G.q.length > 1 ? 1.35 : 1; dt *= G.ts; tNow += dt;
    if (!G.step && G.q.length && G.phase === 'play') run(G.q.shift());
    stepSeq(); idle(); P.forEach(p => movePlayer(p, dt)); REFS.forEach(p => movePlayer(p, dt)); moveBall(dt); nets_(dt); camera(dt);
    if ((rs += dt) > .25) { rs = 0; bug() }
    R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);
  if (!lite) setTimeout(() => { play('bb_buzzer', .5); swell(.7, 2) }, 400);

  return {
    event(t, pts, name) {   // one answer from team t
      if (G.phase !== 'play') return; if (!pts && (G.q.length || G.step)) return;   // misses only play out when nothing else is waiting
      if (G.q.length > 6) { const e = G.q.shift(); G.shown[e.t] += e.pts; bug(); led() }   // a long backlog: older baskets count straight away
      G.q.push({ t, pts, name });
    },
    setScore(w) { G.want = { ...w }; if (!G.q.length && !G.step && (w.r < G.shown.r || w.b < G.shown.b)) { G.shown = { ...w }; bug(); led() } },
    clock(pr, txt) { const q = clamp(1 + Math.floor(pr * 4 - 1e-9), 1, 4); G.qtxt = txt || `Q${q}`; const c = $h('#bkCk'); if (c) { const left = (1 - (pr * 4 - (q - 1))) * 600; c.textContent = pr >= 1 ? 'نهاية' : `${G.qtxt}  ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(Math.floor(left % 60)).padStart(2, '0')}` } led() },
    done: () => G.phase === 'end',
    final(w) {
      if (G.phase === 'end') return; if ((G.q.length || G.step) && !G.hold) G.hold = performance.now();
      if (G.hold && performance.now() - G.hold < 9000 && (G.q.length || G.step)) return;
      G.q = []; G.shown = { ...G.want }; bug(); led(); G.phase = 'end'; play('bb_buzzer', .9); swell(.95, 5);
      banner(w === 'd' ? 'x' : w, 'نهاية المباراة', w === 'd' ? `تعادل ${G.shown.r} - ${G.shown.b}` : `فاز ${TEAMS[w].n} ${G.shown.r} - ${G.shown.b}`);
      if (w !== 'd') team(w).forEach(p => { p.act = 'cel'; p.at = now() + Math.random() });
      const c = $h('#bkCk'); if (c) c.textContent = 'نهاية المباراة';
    },
    stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); try { snd && snd.bed.stop() } catch (e) {} scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose() }) }); R.dispose(); R.domElement.remove() },
    _dbg: { G, B, P, cam, scene, R },
  };
}

function obbyEngine(host, sq, opt = {}) {
  /* «مغامرة القفز»: a course of floating islands in the sky, one checkpoint flag per question. Every right answer is a
     run of hops to the next flag (a quick one is a super jump with a sparkle trail); a wrong answer is a fall into the
     clouds and a respawn at the same flag (shown only on the student's own screen). Players are cheerful toy kids in
     their own colour. The teacher's screen follows the leaders and names only the top five. */
  const T3 = THREE, lite = !!opt.lite, N = Math.max(1, sq.n || 1), TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  let seed = 7; for (const ch of String(sq.id || 'obby')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const srnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 };
  const R = new T3.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance' });
  R.setPixelRatio(lite ? Math.min(1.25, devicePixelRatio || 1) : Math.min(2, devicePixelRatio || 1));
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; host.prepend(R.domElement);
  const scene = new T3.Scene(), SKY = 0xcdeaff; scene.fog = new T3.Fog(SKY, lite ? 45 : 60, lite ? 130 : 190);
  const cam = new T3.PerspectiveCamera(lite ? 60 : 44, 16 / 9, .1, 600);
  const col = h => new T3.Color(h).convertSRGBToLinear();
  const MC = new Map(), lam = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new T3.MeshLambertMaterial({ color: col(c), ...o })); return MC.get(k) };
  const basic = (c, o = {}) => new T3.MeshBasicMaterial({ color: col(c), ...o });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); return o };
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return t };
  const FONT = '"Baloo Bhaijaan 2", Tajawal, Cairo, system-ui, sans-serif';
  const world = new T3.Group(); scene.add(world);

  /* ---------- sky, light, clouds ---------- */
  scene.add(new T3.Mesh(new T3.SphereGeometry(420, 24, 12), new T3.MeshBasicMaterial({ side: T3.BackSide, fog: false, depthWrite: false, map: tex(8, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3d9cf0'); g.addColorStop(.38, '#8fd0ff'); g.addColorStop(.5, '#d9f1ff'); g.addColorStop(.56, '#fff4dc'); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.fillRect(0, 0, w, h) }) })));
  scene.add(new T3.HemisphereLight(0xe8f6ff, 0xa58a6a, .95));
  const sun = new T3.DirectionalLight(0xfff1d8, 1.05); sun.position.set(30, 60, 25); scene.add(sun);
  const sunDisc = mesh(new T3.CircleGeometry(16, 24), basic('#fff6c8', { fog: false, transparent: true, opacity: .9 }), 120, 140, -260); sunDisc.lookAt(0, 0, 0); scene.add(sunDisc);
  const cloudM = lam('#ffffff', { emissive: col('#dfeefa'), emissiveIntensity: .35 }), puff = new T3.SphereGeometry(1, lite ? 10 : 14, lite ? 8 : 10);
  const cloud = (x, y, z, s) => { const g = new T3.Group(); const k = 4 + Math.floor(srnd() * 3); for (let i = 0; i < k; i++) { const m = mesh(puff, cloudM, (i - k / 2) * 1.3 + srnd() * .6, srnd() * .7, srnd() * 1.4 - .7); m.scale.setScalar(1 + srnd() * 1.1); m.scale.y *= .7; g.add(m) } g.position.set(x, y, z); g.scale.setScalar(s); world.add(g); return g };
  const clouds = [];
  /* ---------- the course ---------- */
  const SEG = 9.5, CP = [];
  for (let i = 0; i <= N; i++) CP.push(new T3.Vector3(i === 0 || i === N ? 0 : Math.sin(i * 1.15) * 3.4, i * .55, -i * SEG));
  const LEN = N * SEG, PAL = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#b388ff', '#ff9f1c', '#f472b6'];
  const rockM = lam('#8b6b4a'), rockM2 = lam('#a5825c'), grassM = lam('#7bd389'), PR = i => i === 0 ? 4.8 : i === N ? 4.4 : 2.7;
  const island = (p, r, top) => {
    const g = new T3.Group(); g.position.copy(p);
    const cyl = new T3.CylinderGeometry(r, r * .93, .8, lite ? 22 : 32);
    g.add(mesh(cyl, [lam(top === '#7bd389' ? '#5bb86a' : top, { emissive: col('#000000') }), lam(top), rockM], 0, -.4, 0));
    const rock = mesh(new T3.ConeGeometry(r * .92, r * 1.35, lite ? 9 : 12), rockM2, 0, -.8 - r * .675, 0); rock.rotation.x = Math.PI; g.add(rock);
    world.add(g); return g;
  };
  const flags = [];
  const numTex = (i, c) => tex(256, 160, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `900 112px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i), w / 2, h / 2 + 6) });
  const poleG = new T3.CylinderGeometry(.07, .07, 3.2, 8), flagG = new T3.PlaneGeometry(1.3, .82, 6, 1), ringG = new T3.TorusGeometry(1.05, .09, 8, 28);
  for (let i = 0; i <= N; i++) {
    const c = i === 0 ? '#7bd389' : i === N ? '#ffd166' : PAL[i % PAL.length]; island(CP[i], PR(i), c);
    if (i > 0 && i < N) {
      const fg = new T3.Group(); fg.position.set(CP[i].x + 1.9, CP[i].y, CP[i].z - .4); world.add(fg);
      fg.add(mesh(poleG, lam('#f1f5f9'), 0, 1.6, 0)); fg.add(mesh(new T3.SphereGeometry(.14, 10, 8), lam('#ffd166'), 0, 3.22, 0));
      const fm = new T3.MeshLambertMaterial({ map: numTex(i, '#5b6178'), side: T3.DoubleSide }), fl = mesh(flagG, fm, -.68, 2.75, 0); fg.add(fl);
      const ring = mesh(ringG, basic('#ffffff', { transparent: true, opacity: .55 }), CP[i].x, CP[i].y + .03, CP[i].z); ring.rotation.x = -Math.PI / 2; world.add(ring);
      flags.push({ i, fl, fm, ring, got: false, wave: srnd() * 6 });
    }
  }
  // start: a welcome arch; finish: arch, trophy and a star
  const arch = (p, txt, c1, c2) => {
    const g = new T3.Group(); g.position.copy(p); world.add(g); const pm = lam(c1), pg = new T3.CylinderGeometry(.28, .32, 4.4, 12);
    g.add(mesh(pg, pm, -3.1, 2.2, 0)); g.add(mesh(pg, pm, 3.1, 2.2, 0));
    const bm = new T3.MeshLambertMaterial({ map: tex(512, 96, (x, w, h) => { x.fillStyle = c2; x.fillRect(0, 0, w, h); for (let k = 0; k < w; k += 32) { x.fillStyle = (k / 32) % 2 ? '#ffffff' : '#1f2937'; x.fillRect(k, 0, 32, 10); x.fillRect(k + 16 * ((k / 32) % 2 ? 1 : 0), h - 10, 32, 10) } x.fillStyle = '#fff'; x.font = `900 58px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(txt, w / 2, h / 2 + 3) }) });
    g.add(mesh(new T3.BoxGeometry(7, 1.15, .3), [pm, pm, pm, pm, bm, bm], 0, 4.6, 0)); return g;
  };
  arch(new T3.Vector3(0, 0, -3.2), 'انطلق! 🚀', '#06d6a0', '#0e9f6e');
  arch(new T3.Vector3(0, CP[N].y, CP[N].z + 3), 'خط النهاية 🏆', '#ffb703', '#e85d04');
  const gold = new T3.MeshStandardMaterial({ color: col('#ffc83d'), metalness: .55, roughness: .3, emissive: col('#7a4a00'), emissiveIntensity: .25 });
  const trophy = new T3.Group(); trophy.position.set(CP[N].x, CP[N].y, CP[N].z - 1.6); world.add(trophy);
  { const pts = [[0, 0], [.75, 0], [.75, .25], [.3, .35], [.18, .7], [.22, 1], [.85, 1.35], [1.05, 2.4], [.95, 2.45], [.2, 1.45], [0, 1.45]].map(([x, y]) => new T3.Vector2(x, y));
    trophy.add(mesh(new T3.CylinderGeometry(1.2, 1.4, .9, 8), lam('#7c3aed'), 0, .45, 0)); const cup = mesh(new T3.LatheGeometry(pts, lite ? 18 : 28), gold, 0, .9, 0); trophy.add(cup);
    [-1, 1].forEach(s => { const h = mesh(new T3.TorusGeometry(.42, .09, 8, 16, Math.PI), gold, s * .98, 2.75, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; trophy.add(h) }) }
  const starShape = new T3.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Math.PI / 2, r = k % 2 ? .45 : 1; k ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r) }
  const star = mesh(new T3.ExtrudeGeometry(starShape, { depth: .25, bevelEnabled: false }), new T3.MeshBasicMaterial({ color: col('#ffe066') }), CP[N].x, CP[N].y + 6, CP[N].z - 1.6); world.add(star);
  // decor: clouds below and around, faraway islands
  const NC = lite ? Math.min(26, 8 + N) : Math.min(46, 14 + N * 2);
  for (let k = 0; k < NC; k++) { const z = 20 - srnd() * (LEN + 60), side = srnd() < .5 ? -1 : 1; clouds.push(cloud(side * (8 + srnd() * 30), (srnd() < .7 ? -9 - srnd() * 9 : 9 + srnd() * 12) + z * -.04, z, .9 + srnd() * 1.7)) }
  const farM = lam('#9ad7a4'), treeM = lam('#3fa34d');
  for (let k = 0; k < (lite ? 5 : 9); k++) { const z = 10 - srnd() * (LEN + 40), x = (srnd() < .5 ? -1 : 1) * (34 + srnd() * 30), y = -3 + srnd() * 16, r = 3 + srnd() * 4, g = island(new T3.Vector3(x, y, z), r, '#9ad7a4'); g.children[0].material = [lam('#79b886'), farM, rockM];
    for (let t = 0; t < 3; t++) g.add(mesh(new T3.ConeGeometry(.7, 2.2, 7), treeM, (srnd() - .5) * r, 1.1, (srnd() - .5) * r)) }
  const seaM = new T3.MeshBasicMaterial({ color: col('#f4fbff'), transparent: true, opacity: .9 }), sea = mesh(new T3.PlaneGeometry(900, 900), seaM, 0, -22, -LEN / 2); sea.rotation.x = -Math.PI / 2; scene.add(sea);

  /* ---------- obstacles between the flags (a different one each time; positions are read live while hopping) ---------- */
  const movers = [], SEGS = [], KINDS = ['stones', 'zig', 'pad', 'spin', 'slide', 'beam'];
  let prevK = '';
  for (let i = 0; i < N; i++) {
    let k; do { k = KINDS[Math.floor(srnd() * KINDS.length)] } while (k === prevK || (i === 0 && (k === 'beam' || k === 'spin'))); prevK = k;
    const A = CP[i], B = CP[i + 1], at = t => new T3.Vector3().lerpVectors(A, B, t), c = PAL[(i + 3) % PAL.length], wp = [];
    const ra = PR(i) - .5, rb = PR(i + 1) - .5, d = new T3.Vector3().subVectors(B, A).normalize(), ea = A.clone().addScaledVector(d, ra), eb = B.clone().addScaledVector(d, -rb);
    const pt = (o, dy = 0) => () => o.getWorldPosition(new T3.Vector3()).add(new T3.Vector3(0, dy, 0));
    if (k === 'stones' || k === 'zig') {
      const m = k === 'zig' ? 4 : 3;
      for (let j = 1; j <= m; j++) {
        const t = j / (m + 1), p = at(t); p.x += k === 'zig' ? (j % 2 ? 1.7 : -1.7) : (srnd() - .5) * 1.2; p.y += .2;
        const o = k === 'zig' ? mesh(new T3.BoxGeometry(1.3, .5, 1.3), lam(c), p.x, p.y - .25, p.z) : mesh(new T3.CylinderGeometry(.8, .7, .45, 16), lam(c), p.x, p.y - .22, p.z);
        world.add(o); movers.push({ o, k: k === 'zig' ? 'turn' : 'bob', y0: o.position.y, ph: srnd() * 6, sp: .6 + srnd() * .6 }); wp.push({ f: pt(o, k === 'zig' ? .25 : .22), arc: 1.2 });
      }
    } else if (k === 'pad') {
      const p = at(.45); const g = new T3.Group(); g.position.copy(p); world.add(g);
      g.add(mesh(new T3.CylinderGeometry(1.4, 1.3, .5, 18), lam(c), 0, -.25, 0));
      const tr = mesh(new T3.CylinderGeometry(.95, .95, .16, 20), lam('#ef4444'), 0, .08, 0); g.add(tr);
      g.add(mesh(new T3.TorusGeometry(.95, .1, 8, 24), lam('#ffffff'), 0, .16, 0)).rotation.x = Math.PI / 2;
      movers.push({ o: tr, k: 'pad', ph: 0, sq: 0 }); wp.push({ f: pt(g, .2), arc: 1.3, pad: tr }); wp.push({ f: null, arc: 5.2, flip: 1 });
    } else if (k === 'spin') {
      const p = at(.5); const g = new T3.Group(); g.position.copy(p); world.add(g);
      g.add(mesh(new T3.CylinderGeometry(2.4, 2.2, .5, 26), lam(c), 0, -.25, 0)); g.add(mesh(new T3.CylinderGeometry(.22, .22, 1, 10), lam('#334155'), 0, .5, 0));
      const bar = new T3.Group(); bar.position.y = .62; g.add(bar); const bm = mesh(new T3.CylinderGeometry(.17, .17, 4.2, 10), lam('#f43f5e'), 0, 0, 0); bm.rotation.z = Math.PI / 2; bar.add(bm);
      [-2.1, 2.1].forEach(x => bar.add(mesh(new T3.SphereGeometry(.26, 10, 8), lam('#fde047'), x, 0, 0)));
      movers.push({ o: bar, k: 'spin', sp: 1.4 + srnd() * .8 }); const near = at(.5 - 1.45 / SEG), far = at(.5 + 1.45 / SEG);
      wp.push({ f: () => near.clone(), arc: 1.3 }); wp.push({ f: () => far.clone(), arc: 2.1 });
    } else if (k === 'slide') {
      const p = at(.5); const o = mesh(new T3.BoxGeometry(2.4, .5, 2.4), lam(c), p.x, p.y - .25, p.z); world.add(o);
      movers.push({ o, k: 'slide', x0: p.x, ph: srnd() * 6, sp: 1 + srnd() * .4 }); wp.push({ f: pt(o, .25), arc: 1.4 });
    } else {                                                                    // beam: a narrow wobbly plank between the islands
      const L = ea.distanceTo(eb), mid = new T3.Vector3().lerpVectors(ea, eb, .5), o = mesh(new T3.BoxGeometry(.75, .3, L + .4), lam(c), mid.x, mid.y - .15, mid.z);
      o.lookAt(eb.x, mid.y - .15, eb.z); world.add(o); movers.push({ o, k: 'wob', ph: srnd() * 6 });
      [.25, .5, .75].forEach(t => wp.push({ f: () => new T3.Vector3().lerpVectors(ea, eb, t), arc: .35, run: 1 }));
    }
    SEGS.push({ k, wp });
  }

  /* ---------- the players ---------- */
  const G = { leg: new T3.CylinderGeometry(.12, .11, .48, 8), shoe: new T3.SphereGeometry(.16, 10, 8), torso: new T3.CylinderGeometry(.33, .4, .62, 14), top: new T3.SphereGeometry(.33, 14, 8, 0, TAU, 0, Math.PI / 2),
    arm: new T3.CylinderGeometry(.095, .09, .44, 8), hand: new T3.SphereGeometry(.12, 8, 6), head: new T3.SphereGeometry(.42, lite ? 16 : 22, lite ? 12 : 16), eye: new T3.SphereGeometry(.068, 8, 6), hi: new T3.SphereGeometry(.024, 6, 4),
    mouth: new T3.TorusGeometry(.11, .028, 6, 12, Math.PI), cap: new T3.SphereGeometry(.445, 18, 10, 0, TAU, 0, Math.PI / 2.3), brim: new T3.CylinderGeometry(.3, .3, .05, 16, 1, false, 0, Math.PI), pom: new T3.SphereGeometry(.12, 8, 6),
    pack: new T3.BoxGeometry(.46, .48, .22), cheek: new T3.CircleGeometry(.06, 10), blob: new T3.CircleGeometry(.55, 18) };
  const SKIN = ['#f6cfa9', '#e2ab72', '#c68642', '#8d5524', '#ffdcb5', '#d9a074'], PANTS = ['#2b2d55', '#334155', '#1f3a5f', '#3f3d56'];
  const inkM = lam('#1f2937'), whiteM = basic('#ffffff'), blobM = new T3.MeshBasicMaterial({ color: 0x0b1530, transparent: true, opacity: .22, depthWrite: false });
  const shade = (h, k) => { const c = new T3.Color(h); c.offsetHSL(0, 0, k); return '#' + c.getHexString() };
  function avatar(it) {
    const c = it.col || '#7c3aed', idx = it.idx || 0, skin = lam(SKIN[idx % SKIN.length]), shirt = lam(c), dark = lam(shade(c, -.18)), pants = lam(PANTS[idx % PANTS.length]);
    const root = new T3.Group(), spin = new T3.Group(), body = new T3.Group(); spin.position.y = .9; body.position.y = -.9; root.add(spin); spin.add(body);
    const legs = [-1, 1].map(s => { const p = new T3.Group(); p.position.set(s * .17, .5, 0); p.add(mesh(G.leg, pants, 0, -.22, 0)); const sh = mesh(G.shoe, whiteM, 0, -.46, -.05); sh.scale.set(1, .62, 1.35); p.add(sh); body.add(p); return p });
    body.add(mesh(G.torso, shirt, 0, .8, 0)); body.add(mesh(G.top, shirt, 0, 1.1, 0));
    const pack = mesh(G.pack, dark, 0, .86, .3); body.add(pack);
    const arms = [-1, 1].map(s => { const p = new T3.Group(); p.position.set(s * .43, 1.08, 0); p.rotation.z = s * .18; p.add(mesh(G.arm, shirt, 0, -.2, 0)); p.add(mesh(G.hand, skin, 0, -.45, 0)); body.add(p); return p });
    const head = new T3.Group(); head.position.y = 1.62; body.add(head); head.add(mesh(G.head, skin));
    [-1, 1].forEach(s => { head.add(mesh(G.eye, inkM, s * .15, .06, -.37)); head.add(mesh(G.hi, whiteM, s * .15 + .025, .09, -.43)); const ch = mesh(G.cheek, lam('#ff8fa3'), s * .25, -.08, -.345); ch.rotation.y = Math.PI + s * -.55; head.add(ch) });
    const mo = mesh(G.mouth, inkM, 0, -.08, -.395); mo.rotation.z = Math.PI; head.add(mo);
    const hat = new T3.Group(); head.add(hat);
    if (idx % 3 === 1) { hat.add(mesh(G.cap, dark, 0, .06, 0)); hat.add(mesh(G.pom, lam('#ffffff'), 0, .5, 0)) }
    else if (idx % 3 === 2) { const h = mesh(G.cap, lam(shade(SKIN[idx % SKIN.length], -.35)), 0, .04, .02); h.scale.set(1.02, 1.05, 1.06); hat.add(h) }
    else { hat.add(mesh(G.cap, dark, 0, .08, 0)); const b = mesh(G.brim, dark, 0, .12, -.3); b.rotation.y = Math.PI / 2; b.scale.set(1, 1, 1.3); hat.add(b) }
    hat.rotation.x = -.12; root.scale.setScalar(.92);
    const blob = mesh(G.blob, blobM); blob.rotation.x = -Math.PI / 2; world.add(blob); world.add(root);
    return { root, spin, body, legs, arms, head, blob };
  }
  const P = new Map();
  const spot = (a, i) => {                         // where a player stands on flag i: me in front, the others spread around
    const r0 = PR(i) - .7; if (a.me) return new T3.Vector3(0, 0, Math.min(1, r0 * .3));
    const ang = (a.idx || 0) * 2.399 + i * .7, r = clamp((lite ? 1.4 : .6) + ((a.idx || 0) % 5) * .5, 0, r0);
    return new T3.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r);
  };
  const ground = (i, a) => CP[clamp(i, 0, N)].clone().add(spot(a, clamp(i, 0, N)));
  function player(it) {
    let a = P.get(it.sid); if (a) return a;
    a = { sid: it.sid, idx: it.idx || 0, me: !!it.me, col: it.col, at: 0, want: 0, q: [], mv: null, keys: new Set(), pop: 0, blink: 0, land: 0, ph: Math.random() * 6, cheer: 0 };
    a.m = avatar(it); a.m.root.position.copy(ground(0, a)); a.m.root.rotation.y = 0; a.m.root.scale.setScalar(.001); a.pop = 1; P.set(it.sid, a); return a;
  }
  function plan(a) {                                // the hops from flag a.at to a.at + 1
    const i = a.at, s = SEGS[i], end = ground(i + 1, a), off = spot(a, i).multiplyScalar(.25), hops = [];
    let last = null;
    for (const w of s.wp) { if (!w.f) { last = { f: () => end.clone(), arc: w.arc, flip: w.flip, big: 1 }; continue } hops.push({ f: () => w.f().add(off), arc: w.arc, pad: w.pad, run: w.run }) }
    hops.push(last || { f: () => end.clone(), arc: 1.2 });
    return hops;
  }
  const hopDur = (h, d, sup) => (h.run ? .26 : h.big ? .95 : .4 + Math.min(.25, d * .03)) / (sup ? 1.35 : 1);
  function step(a, dt) {
    const m = a.m, r = m.root;
    if (a.pop > 0) { a.pop = Math.max(0, a.pop - dt * 2.8); const k = 1 - a.pop, c = 2.2; r.scale.setScalar(.92 * Math.max(.001, 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2)) }
    if (a.blink > 0) { a.blink -= dt; r.visible = a.blink <= 0 || Math.floor(a.blink * 12) % 2 === 0 } else r.visible = true;
    if (!a.mv) {
      if (a.q.length) { const k = a.q.shift(); if (k.t === 'fall') a.mv = { t: 'fall', k: 0, from: r.position.clone(), to: ground(a.at, a).lerp(CP[Math.min(N, a.at + 1)], .3), ph: 0 }; else if (a.at < N && a.at < a.want) a.mv = { t: 'adv', hops: plan(a), j: -1, sup: k.sup } }
      else if (a.at < a.want && a.at < N) { if (a.want - a.at > 3) { a.at = a.want - 1; r.position.copy(ground(a.at, a)); a.pop = 1 } a.mv = { t: 'adv', hops: plan(a), j: -1, sup: false } }
    }
    const mv = a.mv;
    if (mv && mv.t === 'adv') {
      if (mv.j < 0 || mv.k >= 1) {
        if (mv.j >= 0 && mv.hop.pad) { mv.hop.pad.userData.kick = 1 }
        mv.j++; if (mv.j >= mv.hops.length) { if (mv.single) { a.mv = null; a.land = 1; if (mv.last) { a.at++; a.hold = null; a.hj = 0; arrive(a) } else { a.hold = mv.hop.f; a.hj = (a.hj || 0) + 1 } return idle(a, dt) } a.at++; a.mv = null; a.land = 1; arrive(a); return idle(a, dt) }
        const h = mv.hops[mv.j]; mv.hop = h; mv.from = r.position.clone(); mv.to = h.f(); mv.k = 0; mv.dur = hopDur(h, mv.from.distanceTo(mv.to), mv.sup);
        const dx = mv.to.x - mv.from.x, dz = mv.to.z - mv.from.z; if (Math.abs(dx) + Math.abs(dz) > .05) mv.yaw = Math.atan2(-dx, -dz);
        if (a.me && opt.onHop) opt.onHop(h.big ? 'big' : h.run ? 'run' : 'hop');
      }
      mv.k = Math.min(1, mv.k + dt / mv.dur); const h = mv.hop, k = mv.k, live = h.f(); mv.to.lerp(live, .35);
      r.position.set(lerp(mv.from.x, mv.to.x, k), lerp(mv.from.y, mv.to.y, k) + (h.arc + (mv.sup ? .6 : 0)) * 4 * k * (1 - k), lerp(mv.from.z, mv.to.z, k));
      if (mv.yaw != null) r.rotation.y += (((mv.yaw - r.rotation.y + Math.PI * 3) % TAU) - Math.PI) * Math.min(1, dt * 14);
      const air = Math.sin(k * Math.PI);
      if (h.run) { m.legs[0].rotation.x = Math.sin(k * TAU) * .9; m.legs[1].rotation.x = -m.legs[0].rotation.x; m.arms[0].rotation.x = -m.legs[0].rotation.x * .8; m.arms[1].rotation.x = m.legs[0].rotation.x * .8 }
      else { m.legs[0].rotation.x = .7 * air; m.legs[1].rotation.x = -.35 * air; m.arms.forEach(x => { x.rotation.x = -2.5 * air }) }
      m.spin.rotation.x = h.flip || (mv.sup && mv.j === mv.hops.length - 1) ? -TAU * ease(k) : 0;
      m.blob.position.set(r.position.x, lerp(mv.from.y, mv.to.y, k) + .03, r.position.z); m.blob.scale.setScalar(1 - air * .45);
      if (mv.sup && Math.random() < dt * 40) spark(r.position.clone().add(new T3.Vector3(0, 1, 0)), Math.random() < .5 ? '#ffe066' : a.col, .5);
      return;
    }
    if (mv && mv.t === 'fall') {
      mv.k += dt; const k = mv.k;
      if (k < .45) { const u = k / .45; r.position.set(lerp(mv.from.x, mv.to.x, u), lerp(mv.from.y, mv.to.y, u) + 1.1 * 4 * u * (1 - u), lerp(mv.from.z, mv.to.z, u)); m.arms.forEach(x => { x.rotation.x = -2.4 }) }
      else { r.position.y -= dt * (6 + (k - .45) * 22); m.spin.rotation.x += dt * 6; m.spin.rotation.z += dt * 3; m.arms.forEach((x, s) => { x.rotation.x = -2.8 + Math.sin(k * 30 + s * 3) * .6 }) }
      m.blob.visible = k < .45;
      if (k > 1.35) { a.mv = null; a.hold = null; a.hj = 0; r.position.copy(ground(a.at, a)); m.spin.rotation.set(0, 0, 0); m.blob.visible = true; a.pop = 1; a.blink = .9; poof(r.position.clone().add(new T3.Vector3(0, .6, 0))) }
      return;
    }
    idle(a, dt);
  }
  function idle(a, dt) {
    const m = a.m, r = m.root, tt = tNow * 3 + a.ph, g = a.hold ? a.hold() : ground(a.at, a);
    r.position.x += (g.x - r.position.x) * Math.min(1, dt * 6); r.position.z += (g.z - r.position.z) * Math.min(1, dt * 6);
    const ch = a.cheer > 0 || (party && a.at >= N); if (a.cheer > 0) a.cheer -= dt;
    r.position.y = g.y + (ch ? Math.abs(Math.sin(tt * 1.6)) * .55 : 0);
    const face = party ? Math.atan2(cam.position.x - r.position.x, cam.position.z - r.position.z) : lite ? Math.PI * .82 : Math.PI - .55;
    r.rotation.y += ((((face - r.rotation.y) + Math.PI * 3) % TAU) - Math.PI) * Math.min(1, dt * 5);
    if (a.land > 0) { a.land = Math.max(0, a.land - dt * 5); m.body.scale.set(1 + a.land * .15, 1 - a.land * .2, 1 + a.land * .15) } else m.body.scale.set(1, 1, 1);
    m.body.position.y = -.9 + Math.sin(tt) * .025; m.spin.rotation.set(0, 0, 0);
    m.legs.forEach(x => { x.rotation.x *= .8 });
    if (ch) { m.arms.forEach((x, s) => { x.rotation.x = -2.7 + Math.sin(tt * 2 + s * 2) * .35 }) } else m.arms.forEach((x, s) => { x.rotation.x = Math.sin(tt * .7 + s * 3) * .12 });
    m.head.rotation.y = Math.sin(tt * .35) * .25;
    m.blob.position.set(r.position.x, g.y + .03, r.position.z); m.blob.scale.setScalar(1);
  }
  function arrive(a) {
    a.cheer = a.at >= N ? 2.5 : .5;
    if (a.me) { const f = flags.find(x => x.i === a.at); if (f && !f.got) { f.got = true; f.fm.map = numTex(a.at, a.col); f.fm.needsUpdate = true; f.ring.material.color = col(a.col); f.ring.material.opacity = 1; f.ring.scale.setScalar(1.6) } if (opt.onFlag) opt.onFlag(a.at, a.at >= N) }
    if (a.me || !lite) burst(a.m.root.position.clone().add(new T3.Vector3(0, 1.2, 0)), a.col, a.at >= N ? 40 : a.me ? 18 : 8);
    if (a.at >= N && opt.onFinish) opt.onFinish(a.sid);
  }

  /* ---------- sparkles and confetti ---------- */
  const FXG = [new T3.OctahedronGeometry(.11), new T3.BoxGeometry(.16, .16, .03)], fx = [];
  function spark(p, c, life = .6) { if (fx.length > (lite ? 90 : 220)) return; const o = mesh(FXG[0], basic(c, { transparent: true }), p.x, p.y, p.z); world.add(o); fx.push({ o, v: new T3.Vector3((Math.random() - .5) * 1.5, Math.random() * 1.5, (Math.random() - .5) * 1.5), life, l0: life, g: 0 }) }
  function burst(p, c, k) { for (let i = 0; i < k; i++) { if (fx.length > (lite ? 140 : 320)) return; const cc = [c, '#ffe066', '#ffffff', '#4cc9f0', '#ff6b6b'][i % 5], o = mesh(FXG[1], basic(cc, { transparent: true, side: T3.DoubleSide }), p.x, p.y, p.z); o.rotation.set(Math.random() * 6, Math.random() * 6, 0); world.add(o); const a = Math.random() * TAU, s = 2 + Math.random() * 4; fx.push({ o, v: new T3.Vector3(Math.cos(a) * s * .6, 3 + Math.random() * 4, Math.sin(a) * s * .6), life: 1.2 + Math.random() * .6, l0: 1.8, g: 9, spin: 6 }) } }
  function poof(p) { for (let i = 0; i < 10; i++) { const o = mesh(puff, basic('#ffffff', { transparent: true, opacity: .9 }), p.x, p.y, p.z); o.scale.setScalar(.25); world.add(o); const a = i / 10 * TAU; fx.push({ o, v: new T3.Vector3(Math.cos(a) * 1.8, .4, Math.sin(a) * 1.8), life: .6, l0: .6, g: 0, grow: 1.4 }) } }
  function fx_(dt) {
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.life -= dt; if (f.life <= 0) { world.remove(f.o); f.o.material.dispose(); fx.splice(i, 1); continue }
      f.v.y -= f.g * dt; f.o.position.addScaledVector(f.v, dt); if (f.spin) { f.o.rotation.x += dt * f.spin; f.o.rotation.y += dt * f.spin * .7 } if (f.grow) f.o.scale.multiplyScalar(1 + dt * f.grow); f.o.material.opacity = Math.min(1, f.life / f.l0 * 1.6) }
  }

  /* ---------- name tags (only names the page gives: yourself, or the top five on the teacher's screen) ---------- */
  const tagBox = opt.tags || null;
  function tags() {
    if (!tagBox) return; const w = host.clientWidth, h = host.clientHeight, v = new T3.Vector3(), L = []; let html = '';
    for (const a of P.values()) { if (!a.name && !a.me) continue; v.copy(a.m.root.position); v.y += 2.35; v.project(cam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) continue;
      L.push({ a, x: (v.x * .5 + .5) * w, y: (-v.y * .5 + .5) * h }) }
    // keep tags of players standing close together from covering each other: the better rank keeps its place, the others move up
    L.sort((p, q) => (p.a.rank || 99) - (q.a.rank || 99)); const put = [];
    for (const t of L) { const up = t.y > 120; for (let k = 0; k < 6 && put.some(o => Math.abs(o.x - t.x) < 92 && Math.abs(o.y - t.y) < 25); k++) t.y += up ? -25 : 25; t.y = Math.max(30, Math.min(h - 6, t.y)); put.push(t);
      html += `<span class="ob-tag${t.a.me ? ' me' : ''}" style="transform:translate(${t.x.toFixed(0)}px,${t.y.toFixed(0)}px) translate(-50%,-100%)"><i style="background:${t.a.col}"></i>${t.a.rank ? `<b>${t.a.rank}</b>` : ''}${esc(t.a.me ? 'أنت' : t.a.name)}</span>` }
    if (tagBox._h !== html) { tagBox._h = html; tagBox.innerHTML = html }
  }

  /* ---------- camera ---------- */
  const look = new T3.Vector3(0, 1, -6), camP = new T3.Vector3(10, 9, 12); let party = false, partyT = 0, meA = null; const drone = { a: .9, span: 0 };
  cam.position.copy(camP); cam.lookAt(look);
  function camera(dt) {
    let tgt, pos;
    if (party) { partyT += dt; const c = CP[N], a = partyT * .25; tgt = new T3.Vector3(c.x, c.y + 1.6, c.z); pos = new T3.Vector3(c.x + Math.sin(a) * 11, c.y + 5.5, c.z + Math.cos(a) * 11) }
    else if (lite && meA) { const r = meA.m.root.position, gy = meA.mv && meA.mv.t === 'fall' ? CP[meA.at].y : r.y; tgt = new T3.Vector3(r.x * .7, gy + 1.3, r.z - 5); pos = new T3.Vector3(r.x * .6, gy + 4.2, r.z + 7) }
    else {
      // drone: circles slowly around the whole group, far and high enough that every player (and his name tag) stays in view
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = 0, k = 0;
      for (const a of P.values()) { const p = a.m.root.position; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); y += p.y; k++ }
      if (!k) { x0 = x1 = CP[0].x; z0 = z1 = CP[0].z; y = CP[0].y; k = 1 }
      y /= k; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, span = Math.max(x1 - x0, z1 - z0);
      drone.span += (span - drone.span) * Math.min(1, dt * .8); { const c = Math.cos(drone.a); drone.a += dt * (.13 + .42 * c * c) }   // slower beside the course, quicker past its ends where players line up behind each other
      const r = Math.max(13, drone.span * .8 + 8), a = drone.a;
      tgt = new T3.Vector3(cx, y + .6, cz); pos = new T3.Vector3(cx + Math.sin(a) * r, y + 5 + r * .36, cz + Math.cos(a) * r);
    }
    const s = Math.min(1, dt * (lite ? 3.5 : 1.6)); camP.lerp(pos, s); look.lerp(tgt, s); cam.position.copy(camP); cam.lookAt(look);
  }

  /* ---------- loop ---------- */
  let alive = true, raf = 0, last = performance.now(), tNow = 0;
  const size = () => { const w = host.clientWidth || 640, h = host.clientHeight || 360; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  function frame(t) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden || !host.offsetWidth) return; tNow += dt;
    for (const m of movers) {
      if (m.k === 'bob') m.o.position.y = m.y0 + Math.sin(tNow * m.sp * 2 + m.ph) * .14;
      else if (m.k === 'turn') m.o.rotation.y += dt * m.sp;
      else if (m.k === 'spin') m.o.rotation.y += dt * m.sp;
      else if (m.k === 'slide') m.o.position.x = m.x0 + Math.sin(tNow * m.sp + m.ph) * 2.2;
      else if (m.k === 'wob') m.o.rotation.z = Math.sin(tNow * 1.7 + m.ph) * .06;
      else if (m.k === 'pad') { const u = m.o.userData; if (u.kick) { u.kick = Math.max(0, u.kick - dt * 3); } m.o.scale.y = 1 - (u.kick || 0) * .6 }
    }
    flags.forEach(f => { f.fl.rotation.y = Math.sin(tNow * 2.4 + f.wave) * .18; if (f.ring.scale.x > 1) f.ring.scale.setScalar(Math.max(1, f.ring.scale.x - dt * 1.5)) });
    trophy.rotation.y += dt * .5; star.rotation.y += dt * 1.2; star.position.y = CP[N].y + 6 + Math.sin(tNow * 2) * .3;
    clouds.forEach((c, i) => { c.position.x += Math.sin(tNow * .05 + i) * dt * .3 });
    for (const a of P.values()) step(a, dt);
    if (party && Math.random() < dt * 6) burst(CP[N].clone().add(new T3.Vector3((Math.random() - .5) * 8, 7, (Math.random() - .5) * 6)), PAL[Math.floor(Math.random() * PAL.length)], 6);
    fx_(dt); camera(dt); tags(); R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  return {
    /* list: [{sid, col, idx, cp (right answers), me, name}] — only players who pressed «ابدأ» */
    sync(list) {
      const keep = new Set();
      for (const it of list) { const a = player(it); keep.add(it.sid); a.name = it.name || ''; a.me = !!it.me; a.rank = it.rank || 0; if (a.me) meA = a; a.want = Math.max(a.want, clamp(it.cp || 0, 0, N)) }
      for (const [sid, a] of P) if (!keep.has(sid)) { world.remove(a.m.root); world.remove(a.m.blob); P.delete(sid) }
    },
    /* one answer, the moment it is known: 'ok' | 'super' | 'fall' (falls are shown on the student's own screen only) */
    go(sid, kind, cp, key) {
      const a = P.get(sid); if (!a || (key && a.keys.has(key))) return; if (key) a.keys.add(key);
      if (kind === 'fall') { if (a.me) a.q.push({ t: 'fall' }); return }
      const to = clamp(cp, 0, N); if (to <= a.want) return; a.want = to; a.q.push({ t: 'adv', sup: kind === 'super' });
    },
    party() { party = true; partyT = 0 },
    /* free play (after the quiz, just for fun): the player jumps one hop at a time with the power he chose */
    jumpInfo(sid) { const a = P.get(sid); if (!a || a.mv || a.at >= N) return null; const hops = plan(a), j = Math.min(a.hj || 0, hops.length - 1), h = hops[j], f = a.m.root.position, t = h.f(), need = Math.hypot(t.x - f.x, t.z - f.z) + Math.abs(t.y - f.y) * .5; return { need, tol: .55 + need * .12, at: a.at, j, n: N } },
    jump(sid, pw) {
      const a = P.get(sid), J = this.jumpInfo(sid); if (!J) return null; const hops = plan(a), j = Math.min(a.hj || 0, hops.length - 1), h = hops[j], from = a.m.root.position.clone(), to = h.f(), err = Math.abs(pw - J.need);
      if (err <= J.tol) { a.mv = { t: 'adv', hops: [h], j: -1, sup: err < J.tol * .3, single: 1, last: j === hops.length - 1 }; return { ok: true, perfect: err < J.tol * .3 } }
      const d = new T3.Vector3(to.x - from.x, 0, to.z - from.z).normalize(), land = from.clone().addScaledVector(d, Math.max(.6, pw)); a.mv = { t: 'fall', k: 0, from, to: land, ph: 0 }; return { ok: false, short: pw < J.need };
    },
    stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); if (tagBox) tagBox.innerHTML = ''; scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose() }) }); R.dispose(); R.domElement.remove() },
    _dbg: { P, cam, scene, R, CP, SEGS },
  };
}

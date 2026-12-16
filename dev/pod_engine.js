function podEngine(host, opt = {}) {
  /* منصة التتويج ثلاثية الأبعاد: غرفة احتفال بنفسجية، ثلاث منصات زرقاء ترتفع واحدة بعد الأخرى (الثالث ثم الثاني ثم الأول)،
     وعلى كل منصة شخصية من عائلة البوم وأصحابها من الطيور (بومة بنية، ثلجية، زرقاء بنظارة، وردية بفيونكة، رمادية بقبعة تخرج، بنفسجية بسماعات، بطريق، كتكوت، ببغاء، بومة سماوية) بعيون كبيرة وحذاء رياضي،
     تقفز وترفع يديها بعلامة النصر. الشخصية ثابتة لكل طالب (تُختار من رقمه). الاسم والنقاط ورقم المركز مكتوبة على واجهة المنصة. */
  const T3 = THREE, rtl = opt.rtl !== false, rnd = (a, b) => a + Math.random() * (b - a);
  const R = new T3.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
  host.prepend(R.domElement);
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(34, 16 / 9, .1, 200);
  const col = h => new T3.Color(h).convertSRGBToLinear();
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return t };
  const grad = (() => { const d = new Uint8Array([90, 170, 255]); const t = new T3.DataTexture(d, 3, 1, T3.LuminanceFormat); t.minFilter = t.magFilter = T3.NearestFilter; t.needsUpdate = true; return t })();
  const MAT = {}, toon = c => MAT[c] || (MAT[c] = new T3.MeshToonMaterial({ color: col(c), gradientMap: grad }));
  const INK = new T3.MeshBasicMaterial({ color: col('#1d1442'), side: T3.BackSide });
  const FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';

  /* ---------- the room: a lavender party hall, bunting, a stage frame and soft light ---------- */
  const wallTex = tex(1024, 512, (x, w, h) => {
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8f80d8'); g.addColorStop(1, '#6a5bc4'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 9; i++) x.fillRect(i * w / 9, 0, 3, h);
    x.strokeStyle = 'rgba(70,60,170,.55)'; x.lineWidth = 16; x.strokeRect(w * .3, h * .2, w * .4, h * .82);
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(w * .3 + 8, h * .2 + 8, w * .4 - 16, h * .82);
    const flags = ['#ff6b8a', '#ffc83d', '#3fd0a0', '#4cb5ff', '#b48cff'];
    [[0, .08, w * .3, .2], [w, .08, w * .7, .2]].forEach(([x0, y0, x1, y1]) => { x.strokeStyle = 'rgba(40,30,90,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, y0 * h); x.quadraticCurveTo((x0 + x1) / 2, h * .26, x1, y1 * h); x.stroke();
      for (let i = 1; i < 9; i++) { const t = i / 9, px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1, py = (1 - t) * (1 - t) * y0 * h + 2 * (1 - t) * t * h * .26 + t * t * y1 * h; x.fillStyle = flags[i % flags.length]; x.beginPath(); x.moveTo(px - 18, py); x.lineTo(px + 18, py); x.lineTo(px, py + 46); x.closePath(); x.fill() } });
  });
  const wall = new T3.Mesh(new T3.PlaneGeometry(40, 20), new T3.MeshBasicMaterial({ map: wallTex })); wall.position.set(0, 7, -7); scene.add(wall);
  const floorTex = tex(512, 512, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2); g.addColorStop(0, '#7d6fd0'); g.addColorStop(1, '#4a3c9e'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  const floor = new T3.Mesh(new T3.PlaneGeometry(40, 20), new T3.MeshStandardMaterial({ map: floorTex, roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 3; floor.receiveShadow = true; scene.add(floor);
  scene.add(new T3.HemisphereLight(0xffffff, 0x6a5bc4, .75));
  const key = new T3.DirectionalLight(0xffffff, .85); key.position.set(4, 10, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -2, near: 1, far: 40 }); key.shadow.bias = -.0005; scene.add(key);
  const spot = new T3.SpotLight(0xfff1c0, .8, 20, .5, .6); spot.position.set(0, 9, 4); spot.target.position.set(0, 2.5, 0); scene.add(spot, spot.target);

  /* ---------- geometry helpers ---------- */
  const capG = (r, len) => { const p = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; p.push(new T3.Vector2(Math.cos(a) * r, Math.sin(a) * r - len / 2)) } for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push(new T3.Vector2(Math.cos(a) * r, Math.sin(a) * r + len / 2)) } return new T3.LatheGeometry(p, 16) };
  const SPH = new T3.SphereGeometry(1, 28, 20);
  const part = (geo, c, parent, pos, scl, outline = true) => { const m = new T3.Mesh(geo, typeof c === 'string' ? toon(c) : c); if (pos) m.position.set(...pos); if (scl) m.scale.set(...scl); m.castShadow = true; if (outline) { const o = new T3.Mesh(geo, INK); o.scale.setScalar(1.06); m.add(o) } parent.add(m); return m };

  /* ---------- the characters: a family of owls and their bird friends (original designs) ---------- */
  const KINDS = ['owl', 'snowy', 'night', 'rose', 'sage', 'violet', 'penguin', 'chick', 'parrot', 'sky'];
  const BIRD = {
    owl: { f: '#a8754a', d: '#f3dcb8', b: '#ffb02e', tuft: 1, acc: '' },
    snowy: { f: '#eef0f7', d: '#ffffff', b: '#ffb02e', tuft: 0, acc: 'spots' },
    night: { f: '#4a6fd6', d: '#d6e4ff', b: '#ffc83d', tuft: 1, acc: 'glasses' },
    rose: { f: '#f28cb8', d: '#ffe3ef', b: '#ff9f43', tuft: 0, acc: 'bow' },
    sage: { f: '#8a94ad', d: '#eceff5', b: '#ffb02e', tuft: 1, acc: 'cap' },
    violet: { f: '#8f6ad6', d: '#ece2ff', b: '#ffc83d', tuft: 1, acc: 'phones' },
    penguin: { f: '#2a2d45', d: '#ffffff', b: '#ffb02e', tuft: 0, acc: 'scarf', peng: 1 },
    chick: { f: '#ffd23f', d: '#fff1a8', b: '#ff8c2e', tuft: 0, acc: 'sprout' },
    parrot: { f: '#3fbf6a', d: '#fff0a0', b: '#3a2a20', tuft: 0, acc: 'crest' },
    sky: { f: '#3fb4f0', d: '#e3f6ff', b: '#ffb02e', tuft: 1, acc: 'star' },
  };
  const SHOE = ['#ff6b8a', '#4cb5ff', '#3fd0a0', '#ffc83d', '#b48cff', '#ff9638'];
  function mkChar(kind, seed, rank) {
    const B = BIRD[kind] || BIRD.owl, g = new T3.Group(), inner = new T3.Group(); g.add(inner);
    const shoe = SHOE[seed % SHOE.length], leg = '#ff9f43';
    // short bird legs in sneakers
    const legs = [-1, 1].map(s => { const l = new T3.Group(); l.position.set(s * .14, .42, 0); inner.add(l); part(capG(.05, .14), leg, l, [0, -.12, 0]);
      part(SPH, '#ffffff', l, [0, -.29, .06], [.14, .07, .21]); part(SPH, shoe, l, [0, -.24, .04], [.13, .075, .17]); return l });
    // a round feathered body with a light belly
    part(SPH, B.f, inner, [0, .78, 0], [.36, .4, .32]);
    part(SPH, B.d, inner, [0, .74, .17], [.25, .29, .17], false);
    if (B.acc === 'spots') for (let i = 0; i < 7; i++) part(SPH, '#9aa1b8', inner, [Math.sin(i * 2.4) * .17, .62 + (i % 3) * .1, .29 + Math.cos(i) * .02], [.025, .02, .012], false);
    // wings raised in celebration
    const arms = [-1, 1].map(s => { const a = new T3.Group(); a.position.set(s * .3, .98, 0); inner.add(a); a.rotation.z = s * 2.5;
      part(SPH, B.f, a, [0, -.22, 0], [.1, .26, .07]); part(SPH, B.d, a, [0, -.4, .01], [.07, .1, .05], false); return a });
    // the head: big round, two pale face discs, huge eyes, a little beak
    const head = new T3.Group(); head.position.set(0, 1.42, 0); inner.add(head); const H = .48;
    part(SPH, B.f, head, [0, 0, 0], [H, H * .9, H * .88]);
    const eyeW = new T3.MeshBasicMaterial({ color: 0xffffff }), eyeB = new T3.MeshBasicMaterial({ color: col('#16102e') });
    if (B.peng) part(SPH, '#ffffff', head, [0, -.04, .16], [.38, .32, .3], false);
    else [-1, 1].forEach(s => part(SPH, B.d, head, [s * .17, .03, H * .64], [.18, .19, .1], false));
    [-1, 1].forEach(s => { part(SPH, eyeW, head, [s * .17, .04, H * .76], [.12, .135, .08]); part(SPH, eyeB, head, [s * .165, .03, H * .76 + .06], [.07, .08, .04], false); part(SPH, eyeW, head, [s * .17 - .03, .075, H * .76 + .09], [.022, .022, .01], false) });
    const beak = part(new T3.ConeGeometry(.065, .16, 4), B.b, head, [0, -.1, H * .92]); beak.rotation.x = Math.PI / 2 + .35;
    [-1, 1].forEach(s => part(SPH, new T3.MeshBasicMaterial({ color: col('#ff9fb4'), transparent: true, opacity: .75 }), head, [s * .3, -.12, H * .66], [.065, .04, .03], false));
    if (B.tuft) [-1, 1].forEach(s => { const t = part(new T3.ConeGeometry(.08, .22, 5), B.f, head, [s * .27, .4, -.02]); t.rotation.z = -s * .5 });
    const top = rank === 1 ? null : B.acc;   // the champion wears the crown instead
    if (top === 'glasses') { const gm = new T3.MeshBasicMaterial({ color: col('#1d1442') }); [-1, 1].forEach(s => { const r = new T3.Mesh(new T3.TorusGeometry(.13, .018, 6, 20), gm); r.position.set(s * .17, .04, H * .84); head.add(r) }); const br = new T3.Mesh(new T3.CylinderGeometry(.012, .012, .08, 4), gm); br.rotation.z = Math.PI / 2; br.position.set(0, .06, H * .9); head.add(br) }
    if (top === 'bow') { [-1, 1].forEach(s => { const w = part(new T3.ConeGeometry(.1, .18, 4), '#ff4d8d', head, [s * .1, .44, .1]); w.rotation.z = s * Math.PI / 2 }); part(SPH, '#ff4d8d', head, [0, .44, .1], [.05, .05, .05]) }
    if (top === 'cap') { part(new T3.BoxGeometry(.5, .04, .5), '#2a2d45', head, [0, .46, 0]).rotation.y = .6; part(new T3.CylinderGeometry(.16, .18, .12, 12), '#2a2d45', head, [0, .4, 0]); part(SPH, '#ffc83d', head, [.2, .4, .14], [.03, .06, .03], false) }
    if (top === 'phones') { part(new T3.TorusGeometry(.47, .03, 8, 24, Math.PI), '#2a2d45', head, [0, .02, 0]); [-1, 1].forEach(s => part(new T3.CylinderGeometry(.1, .1, .08, 16), '#ff6b8a', head, [s * .46, 0, 0]).rotation.z = Math.PI / 2) }
    if (top === 'scarf') part(new T3.TorusGeometry(.26, .06, 8, 20), '#ff4d6d', inner, [0, 1.08, 0]).rotation.x = Math.PI / 2;
    if (top === 'sprout') { part(new T3.CylinderGeometry(.012, .012, .14, 5), '#2fa84f', head, [0, .48, 0]); [-1, 1].forEach(s => { const l = part(SPH, '#3fd06a', head, [s * .06, .56, 0], [.07, .03, .04]); l.rotation.z = s * .5 }) }
    if (top === 'crest') for (let i = 0; i < 3; i++) { const c = part(new T3.ConeGeometry(.05, .24, 5), ['#ff4d6d', '#ffc83d', '#4cb5ff'][i], head, [0, .44, -.06 - i * .07]); c.rotation.x = -.4 - i * .25 }
    if (top === 'star') { const st = part(new T3.OctahedronGeometry(.09), '#ffc83d', head, [.24, .38, .12]); st.scale.set(1, 1, .5) }
    if (rank === 1) { // a golden crown for the champion
      const cr = new T3.Group(); cr.position.set(0, .45, 0); cr.rotation.z = -.12; head.add(cr); const gold = new T3.MeshStandardMaterial({ color: col('#ffc83d'), metalness: .7, roughness: .25, emissive: col('#7a5200'), emissiveIntensity: .25 });
      part(new T3.CylinderGeometry(.2, .2, .1, 20, 1, true), gold, cr, [0, 0, 0]); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(new T3.ConeGeometry(.05, .14, 6), gold, cr, [Math.cos(a) * .19, .11, Math.sin(a) * .19], null, false); part(SPH, new T3.MeshBasicMaterial({ color: col(['#ff4d6d', '#3fd0a0', '#4cb5ff'][i % 3]) }), cr, [Math.cos(a) * .2, .01, Math.sin(a) * .2], [.025, .025, .025], false) }
    }
    g.userData = { inner, arms, legs, head, ph: Math.random() * 6 };
    return g;
  }
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };

  /* ---------- the blocks ---------- */
  const PL = { 1: { x: 0, h: 2.5, c: '#ffc83d', c2: '#e39a00' }, 2: { x: rtl ? 2.45 : -2.45, h: 1.85, c: '#d9e1ec', c2: '#8f9db3' }, 3: { x: rtl ? -2.45 : 2.45, h: 1.35, c: '#f0a066', c2: '#b8632a' } };
  const W = 2.3, D = 1.9, side = new T3.MeshStandardMaterial({ color: col('#2d2a9e'), roughness: .7 }), topM = new T3.MeshStandardMaterial({ color: col('#3e3bc4'), roughness: .6 });
  function faceTex(pl, names, pts) {
    return tex(512, Math.round(512 * PL[pl].h / W), (x, w, h) => {
      let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3431b8'); g.addColorStop(1, '#2a2796'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < w; i += 16) for (let j = (i / 16) % 2 * 8; j < h; j += 16) x.fillRect(i, j, 8, 8);
      const cx = w / 2, r = Math.min(62, h * .16), cy = r + 26; x.save(); x.translate(cx, cy); x.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r) } x.closePath();
      x.fillStyle = '#f7f7ff'; x.fill(); x.scale(.82, .82); x.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r) } x.closePath(); x.fillStyle = PL[pl].c; x.fill(); x.restore();
      x.fillStyle = '#fff'; x.font = `900 ${Math.round(r * 1.03)}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowOffsetY = 3; x.fillText(String(pl), cx, cy + 4); x.shadowColor = 'transparent';
      x.direction = 'rtl'; let y = 200; const lines = names.slice(0, 2); if (names.length > 2) lines.push(`+${names.length - 2}`);
      const y0 = cy + r + 22, f0 = Math.max(28, Math.min(54, (h - y0 - 52) / lines.length - 8)); y = y0 + f0 / 2; for (const n of lines) { let fs = f0; x.font = `900 ${fs}px ${FONT}`; while (x.measureText(n).width > w - 40 && fs > 26) { fs -= 2; x.font = `900 ${fs}px ${FONT}` } x.fillText(n, cx, y); y += fs + 10 }
      x.font = `800 ${Math.min(40, Math.max(26, h - y - 30))}px ${FONT}`; x.fillStyle = 'rgba(255,255,255,.85)'; x.direction = 'ltr'; x.fillText(`⭐ ${pts}`, cx, Math.min(y + 6, h - 26));
    });
  }
  const P = { 1: null, 2: null, 3: null }, chars = [], parts = [];
  function setBlock(pl, rows, me) {
    let b = P[pl]; const info = PL[pl];
    if (!b) { const mats = [side, side, topM, side, new T3.MeshBasicMaterial({ color: 0xffffff }), side]; const m = new T3.Mesh(new T3.BoxGeometry(W, info.h, D), mats); m.castShadow = m.receiveShadow = true; const grp = new T3.Group(); grp.add(m); m.position.y = info.h / 2; grp.position.x = info.x; scene.add(grp);
      const rim = new T3.Mesh(new T3.BoxGeometry(W + .1, .16, D + .1), new T3.MeshStandardMaterial({ color: col(info.c), metalness: .55, roughness: .3, emissive: col(info.c2), emissiveIntensity: .15 })); rim.position.y = info.h; grp.add(rim); b = P[pl] = { grp, m, rim, sig: '', chars: [], rise: 0 } }
    const sig = JSON.stringify(rows.map(r => [r.sid, r.n, r.t])) + me;
    if (sig === b.sig) return false; b.sig = sig; b.grp.visible = rows.length > 0; if (!rows.length) return false;
    const old = b.m.material[4].map; b.m.material[4] = new T3.MeshBasicMaterial({ map: faceTex(pl, rows.map(r => r.n || '؟'), rows[0].t) }); if (old) old.dispose();
    const ids = rows.slice(0, 3).map(r => r.sid).join(',');
    if (b.ids !== ids) { b.chars.forEach(c => { b.grp.remove(c) }); b.chars = []; b.ids = ids; const n = Math.min(3, rows.length), s = 1.45 * (n === 1 ? 1 : n === 2 ? .78 : .62), used = new Set(chars.map(c => c.userData.kind));
      rows.slice(0, 3).forEach((r, i) => { const hsh = hash(r.sid || r.n); let k = KINDS[hsh % KINDS.length]; for (let j = 1; used.has(k) && j < KINDS.length; j++) k = KINDS[(hsh + j) % KINDS.length]; used.add(k);
        const c = mkChar(k, hsh, pl); c.userData.kind = k; c.scale.setScalar(s); c.position.set((i - (n - 1) / 2) * W / n * 1.05, info.h + .06, .1); c.rotation.y = (i - (n - 1) / 2) * -.25; b.grp.add(c); b.chars.push(c);
        c.userData.drop = 0; c.userData.me = r.sid === me;
        if (r.sid === me) { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: tex(256, 96, (x, w, h) => { x.fillStyle = '#ff4d8d'; x.beginPath(); x.roundRect ? x.roundRect(8, 8, w - 16, h - 28, 30) : x.rect(8, 8, w - 16, h - 28); x.fill(); x.beginPath(); x.moveTo(w / 2 - 14, h - 21); x.lineTo(w / 2 + 14, h - 21); x.lineTo(w / 2, h - 4); x.fill(); x.fillStyle = '#fff'; x.font = `900 44px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(opt.meTxt || 'أنت', w / 2, (h - 20) / 2 + 4) }), depthTest: false })); sp.scale.set(.6, .22, 1); sp.position.set(0, 2.25, 0); c.add(sp) }
      }); chars.length = 0; Object.values(P).forEach(p => p && chars.push(...p.chars)) }
    return true;
  }

  /* ---------- confetti ---------- */
  const confG = new T3.PlaneGeometry(.12, .07), confM = ['#ff6b8a', '#ffc83d', '#3fd0a0', '#4cb5ff', '#b48cff', '#ffffff'].map(c => new T3.MeshBasicMaterial({ color: col(c), side: T3.DoubleSide }));
  const confetti = n => { for (let i = 0; i < n; i++) { const o = new T3.Mesh(confG, confM[i % confM.length]); o.position.set(rnd(-6, 6), rnd(6, 10), rnd(-2, 3)); scene.add(o); parts.push({ o, vx: rnd(-.3, .3), vy: rnd(-1.6, -.8), s: rnd(2, 7), ph: rnd(0, 6) }) } };

  /* ---------- show: the blocks rise 3 → 2 → 1, each character drops in ---------- */
  let t0 = -1, tNow = 0;
  const api = {
    set(places, me, replay) { let ch = false; [1, 2, 3].forEach(pl => { ch = setBlock(pl, places[pl - 1] || [], me) || ch }); if (replay || t0 < 0) { t0 = tNow; Object.values(P).forEach(p => p && p.chars.forEach(c => c.userData.drop = 0)); setTimeout(() => confetti(160), 1900) } return ch },
    stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); scene.traverse(o => { if (o.geometry) o.geometry.dispose() }); R.dispose(); R.domElement.remove() },
    canvas: () => { R.render(scene, cam); return R.domElement },
  };
  const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3), bounce = k => { k = Math.min(1, Math.max(0, k)); return k < .7 ? (k / .7) ** 2 : 1 - Math.sin((k - .7) / .3 * Math.PI) * .12 };
  const ORDER = { 3: 0, 2: .55, 1: 1.1 };
  let alive = true, raf = 0, last = performance.now(), vis = true;
  const size = () => { const w = host.clientWidth || 800, h = host.clientHeight || 450; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  const io = new IntersectionObserver(e => { vis = e[0].isIntersecting }); io.observe(host);
  function frame(t) {
    if (!alive) return; raf = requestAnimationFrame(frame); if (!host.isConnected) return api.stop();
    const dt = Math.min(.05, (t - last) / 1000); last = t; if (!vis || document.hidden) return; tNow += dt; const s = tNow - t0;
    for (const pl of [1, 2, 3]) { const b = P[pl]; if (!b) continue; const k = Math.max(.001, ease((s - ORDER[pl]) / .7)), hh = PL[pl].h; b.m.scale.y = k; b.m.position.y = hh * k / 2; b.rim.position.y = hh * k;
      b.chars.forEach((c, i) => { const u = c.userData, d = bounce((s - ORDER[pl] - .55 - i * .12) / .6); c.visible = d > 0; c.position.y = hh + .08 + (1 - d) * 5;
        const jump = pl === 1 ? Math.abs(Math.sin(tNow * 4 + u.ph)) * .28 : Math.abs(Math.sin(tNow * 3 + u.ph)) * .1; u.inner.position.y = d >= 1 ? jump : 0;
        u.arms.forEach((a, j) => { const sd = j ? 1 : -1; a.rotation.z = sd * (2.45 + Math.sin(tNow * (pl === 1 ? 8 : 5) + u.ph + j) * .18) }); u.head.rotation.z = Math.sin(tNow * 2 + u.ph) * .1; u.inner.rotation.y = Math.sin(tNow * .8 + u.ph) * .15 }) }
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.o.position.x += (q.vx + Math.sin(tNow * 2 + q.ph) * .4) * dt; q.o.position.y += q.vy * dt; q.o.rotation.x += q.s * dt; q.o.rotation.y += q.s * .6 * dt; if (q.o.position.y < 0) { scene.remove(q.o); parts.splice(i, 1) } }
    const far = cam.aspect < 1.25 ? 1.25 / cam.aspect : 1, sw = Math.sin(tNow * .35) * .6;
    cam.position.set(sw, 4.1 + (far - 1) * 1.4, 11.4 * far); cam.lookAt(0, 3.0 + (far - 1) * .7, 0);
    R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);
  return api;
}

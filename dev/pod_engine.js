function podEngine(host, opt = {}) {
  /* منصة التتويج ثلاثية الأبعاد: غرفة احتفال بنفسجية، ثلاث منصات زرقاء ترتفع واحدة بعد الأخرى (الثالث ثم الثاني ثم الأول)،
     وعلى كل منصة شخصية كرتونية متحركة (بوم ملونة وأصحابها، رسوم Lottie مجانية من LottieFiles تُرسم حيّة على المنصة)،
     تقفز وترفع يديها بعلامة النصر. الشخصية ثابتة لكل طالب (تُختار من رقمه). الاسم والنقاط ورقم المركز مكتوبة على واجهة المنصة. */
  const T3 = THREE, rtl = opt.rtl !== false, rnd = (a, b) => a + Math.random() * (b - a);
  const R = new T3.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
  host.prepend(R.domElement);
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(34, 16 / 9, .1, 200);
  const col = h => new T3.Color(h).convertSRGBToLinear();
  // calm colours from the chosen site theme (accent): pale tinted hall, soft floor, deep muted blocks
  const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
  const AC = /^#[0-9a-f]{6}$/i.test(opt.acc || '') ? opt.acc : '#7c5cff', INKC = '#1f2433';
  const TH = { w1: mix(AC, '#ffffff', .86), w2: mix(AC, '#ffffff', .74), fr: mix(AC, '#ffffff', .62), f1: mix(AC, '#ffffff', .7), f2: mix(AC, '#ffffff', .5), b1: mix(AC, INKC, .42), b2: mix(AC, INKC, .55), bs: mix(AC, INKC, .62), bt: mix(AC, INKC, .3) };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return t };
  const grad = (() => { const d = new Uint8Array([90, 170, 255]); const t = new T3.DataTexture(d, 3, 1, T3.LuminanceFormat); t.minFilter = t.magFilter = T3.NearestFilter; t.needsUpdate = true; return t })();
  const MAT = {}, toon = c => MAT[c] || (MAT[c] = new T3.MeshToonMaterial({ color: col(c), gradientMap: grad }));
  const INK = new T3.MeshBasicMaterial({ color: col('#1d1442'), side: T3.BackSide });
  const FONT = getComputedStyle(document.body).fontFamily || 'sans-serif';

  /* ---------- the room: a lavender party hall, bunting, a stage frame and soft light ---------- */
  const wallTex = tex(1024, 512, (x, w, h) => {
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, TH.w1); g.addColorStop(1, TH.w2); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 9; i++) x.fillRect(i * w / 9, 0, 3, h);
    x.strokeStyle = TH.fr; x.lineWidth = 16; x.strokeRect(w * .3, h * .2, w * .4, h * .82);
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(w * .3 + 8, h * .2 + 8, w * .4 - 16, h * .82);
    const flags = ['#f4a6b5', '#f6d78b', '#9fdcc4', '#a9d2f2', '#c9b6ef'];
    [[0, .08, w * .3, .2], [w, .08, w * .7, .2]].forEach(([x0, y0, x1, y1]) => { x.strokeStyle = 'rgba(40,30,90,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, y0 * h); x.quadraticCurveTo((x0 + x1) / 2, h * .26, x1, y1 * h); x.stroke();
      for (let i = 1; i < 9; i++) { const t = i / 9, px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + x1) / 2 + t * t * x1, py = (1 - t) * (1 - t) * y0 * h + 2 * (1 - t) * t * h * .26 + t * t * y1 * h; x.fillStyle = flags[i % flags.length]; x.beginPath(); x.moveTo(px - 18, py); x.lineTo(px + 18, py); x.lineTo(px, py + 46); x.closePath(); x.fill() } });
  });
  const wall = new T3.Mesh(new T3.PlaneGeometry(40, 20), new T3.MeshBasicMaterial({ map: wallTex })); wall.position.set(0, 7, -7); scene.add(wall);
  const floorTex = tex(512, 512, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2); g.addColorStop(0, TH.f1); g.addColorStop(1, TH.f2); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  const floor = new T3.Mesh(new T3.PlaneGeometry(40, 20), new T3.MeshStandardMaterial({ map: floorTex, roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.position.z = 3; floor.receiveShadow = true; scene.add(floor);
  scene.add(new T3.HemisphereLight(0xffffff, col(TH.f2), .8));
  const key = new T3.DirectionalLight(0xffffff, .85); key.position.set(4, 10, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -2, near: 1, far: 40 }); key.shadow.bias = -.0005; scene.add(key);
  const spot = new T3.SpotLight(0xfff1c0, .8, 20, .5, .6); spot.position.set(0, 9, 4); spot.target.position.set(0, 2.5, 0); scene.add(spot, spot.target);

  /* ---------- geometry helpers ---------- */
  const capG = (r, len) => { const p = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; p.push(new T3.Vector2(Math.cos(a) * r, Math.sin(a) * r - len / 2)) } for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push(new T3.Vector2(Math.cos(a) * r, Math.sin(a) * r + len / 2)) } return new T3.LatheGeometry(p, 16) };
  const SPH = new T3.SphereGeometry(1, 28, 20);
  const part = (geo, c, parent, pos, scl, outline = true) => { const m = new T3.Mesh(geo, typeof c === 'string' ? toon(c) : c); if (pos) m.position.set(...pos); if (scl) m.scale.set(...scl); m.castShadow = true; if (outline) { const o = new T3.Mesh(geo, INK); o.scale.setScalar(1.06); m.add(o) } parent.add(m); return m };

  /* ---------- the characters: animated cartoon owls and friends (Lottie, drawn live onto the podium) ---------- */
  const KINDS = Array.from({ length: 24 }, (_, i) => i + 1);
  const LOT = window.__LOT || (window.__LOT = { lib: null, data: {} });
  const lotLib = () => LOT.lib || (LOT.lib = new Promise((ok, no) => { const prev = window.lottie, s = document.createElement('script'); s.src = 'kid/lottie_canvas.min.js'; s.onload = () => { const L = window.lottie; if (prev) window.lottie = prev; else try { delete window.lottie } catch (e) { window.lottie = undefined } L ? ok(L) : no() }; s.onerror = () => { LOT.lib = null; no() }; document.head.appendChild(s) }));
  const lotData = n => LOT.data[n] || (LOT.data[n] = fetch(`kid/pod/c${n}.json`).then(r => r.json()));
  const shadowTex = tex(128, 64, (x, w, h) => { const g = x.createRadialGradient(64, 32, 2, 64, 32, 62); g.addColorStop(0, 'rgba(20,10,60,.45)'); g.addColorStop(1, 'rgba(20,10,60,0)'); x.fillStyle = g; x.scale(1, .5); x.fillRect(0, 0, w, h * 2) });
  const anims = [];
  function mkChar(kind, seed, rank) {
    const g = new T3.Group(), inner = new T3.Group(); g.add(inner); const HC = 1.75;
    const sh = new T3.Mesh(new T3.PlaneGeometry(1.3, .45), new T3.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .015; g.add(sh);
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), tx = new T3.CanvasTexture(cv); tx.encoding = T3.sRGBEncoding; tx.anisotropy = 4;
    const pm = new T3.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: .03 }), plane = new T3.Mesh(new T3.PlaneGeometry(1, 1), pm); plane.visible = false; inner.add(plane);
    const u = g.userData = { inner, plane, tx, ph: Math.random() * 6, ready: false };
    Promise.all([lotLib(), lotData(kind)]).then(([L, d]) => {
      if (!alive) return; const ar = d.w / d.h, S = 512; cv.width = Math.round(ar >= 1 ? S : S * ar); cv.height = Math.round(ar >= 1 ? S / ar : S);
      const a = L.loadAnimation({ renderer: 'canvas', loop: true, autoplay: true, animationData: d, rendererSettings: { context: ctx, clearCanvas: true, preserveAspectRatio: 'xMidYMid meet' } }); anims.push(a); u.anim = a;
      // find where the drawing really is (union over a few frames) and crop to it, so the feet stand on the block
      let bb = null, n = 0; const scan = () => { if (!alive) return; try { const im = ctx.getImageData(0, 0, cv.width, cv.height).data, W0 = cv.width, H0 = cv.height; let x0 = W0, y0 = H0, x1 = -1, y1 = -1;
          for (let y = 0; y < H0; y += 2) for (let x = 0; x < W0; x += 2) if (im[(y * W0 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
          if (x1 > 0) bb = bb ? [Math.min(bb[0], x0), Math.min(bb[1], y0), Math.max(bb[2], x1), Math.max(bb[3], y1)] : [x0, y0, x1, y1] } catch (e) {}
        if (++n < 6) return setTimeout(scan, 140);
        if (!bb) bb = [0, 0, cv.width, cv.height]; const pad = 6, X0 = Math.max(0, bb[0] - pad), Y0 = Math.max(0, bb[1] - pad), X1 = Math.min(cv.width, bb[2] + pad), Y1 = Math.min(cv.height, bb[3] + pad);
        tx.repeat.set((X1 - X0) / cv.width, (Y1 - Y0) / cv.height); tx.offset.set(X0 / cv.width, 1 - Y1 / cv.height);
        const asp = (X1 - X0) / (Y1 - Y0), hgt = Math.min(HC, 1.9 / Math.max(asp, .01)); plane.scale.set(hgt * asp, hgt, 1); plane.position.y = hgt / 2; sh.scale.set(Math.min(1.3, hgt * asp) / 1.3 + .2, 1, 1);
        u.top = hgt; plane.visible = true; u.ready = true; if (u.crown) u.crown.position.y = hgt + .12 };
      setTimeout(scan, 200);
    }).catch(() => {});
    if (rank === 1) { // a golden crown floating over the champion
      const cr = new T3.Group(); cr.position.y = HC + .12; g.add(cr); u.crown = cr; const gold = new T3.MeshStandardMaterial({ color: col('#ffc83d'), metalness: .7, roughness: .25, emissive: col('#7a5200'), emissiveIntensity: .3 });
      part(new T3.CylinderGeometry(.24, .24, .12, 20, 1, true), gold, cr, [0, 0, 0]); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(new T3.ConeGeometry(.06, .17, 6), gold, cr, [Math.cos(a) * .23, .13, Math.sin(a) * .23], null, false); part(SPH, new T3.MeshBasicMaterial({ color: col(['#ff4d6d', '#3fd0a0', '#4cb5ff'][i % 3]) }), cr, [Math.cos(a) * .24, .01, Math.sin(a) * .24], [.03, .03, .03], false) }
    }
    return g;
  }
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };

  /* ---------- the blocks ---------- */
  const PL = { 1: { x: 0, h: 2.3, c: '#f2c45a', c2: '#c9971f' }, 2: { x: rtl ? 3.0 : -3.0, h: 1.7, c: '#d6dce6', c2: '#97a3b6' }, 3: { x: rtl ? -3.0 : 3.0, h: 1.25, c: '#e2a77a', c2: '#a86a3e' } };
  const W = 2.85, D = 2.0, side = new T3.MeshStandardMaterial({ color: col(TH.bs), roughness: .75 }), topM = new T3.MeshStandardMaterial({ color: col(TH.bt), roughness: .6 });
  function faceTex(pl, names, pts) {
    return tex(512, Math.round(512 * PL[pl].h / W), (x, w, h) => {
      let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, TH.b1); g.addColorStop(1, TH.b2); x.fillStyle = g; x.fillRect(0, 0, w, h);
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
    if (b.ids !== ids) { b.chars.forEach(c => { b.grp.remove(c); try { c.userData.anim && c.userData.anim.destroy() } catch (e) {} }); b.chars = []; b.ids = ids; const n = Math.min(3, rows.length), s = 1.6 * (n === 1 ? 1 : n === 2 ? .72 : .55), used = new Set(chars.map(c => c.userData.kind));
      rows.slice(0, 3).forEach((r, i) => { const hsh = hash(r.sid || r.n); let k = KINDS[hsh % KINDS.length]; for (let j = 1; used.has(k) && j < KINDS.length; j++) k = KINDS[(hsh + j) % KINDS.length]; used.add(k);
        const c = mkChar(k, hsh, pl); c.userData.kind = k; c.scale.setScalar(s); c.position.set((i - (n - 1) / 2) * W / n * 1.05, info.h + .06, .1); b.grp.add(c); b.chars.push(c);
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
    stop() { alive = false; cancelAnimationFrame(raf); anims.forEach(a => { try { a.destroy() } catch (e) {} }); ro.disconnect(); io.disconnect(); scene.traverse(o => { if (o.geometry) o.geometry.dispose() }); R.dispose(); R.domElement.remove() },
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
        const wp = c.getWorldPosition(new T3.Vector3()); c.rotation.y = Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z); const sq = d >= 1 ? 1 + Math.sin(tNow * (pl === 1 ? 8 : 6) + u.ph) * .03 : 1; u.inner.scale.set(1 / sq, sq, 1);
        if (u.crown) { u.crown.rotation.z = Math.sin(tNow * 2.4) * .15; u.crown.position.y = (u.top || 1.75) + .02 + u.inner.position.y } if (u.tx && u.ready) u.tx.needsUpdate = true }) }
    for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.o.position.x += (q.vx + Math.sin(tNow * 2 + q.ph) * .4) * dt; q.o.position.y += q.vy * dt; q.o.rotation.x += q.s * dt; q.o.rotation.y += q.s * .6 * dt; if (q.o.position.y < 0) { scene.remove(q.o); parts.splice(i, 1) } }
    const sw = Math.sin(tNow * .35) * .6;
    // frame the three blocks and their characters as large as the view allows
    const vt = Math.tan(cam.fov * Math.PI / 360), ht = vt * cam.aspect, dist = Math.max(9.4 / .94 / 2 / ht, 5.7 / .96 / 2 / vt) + 1.0;
    cam.position.set(sw * .6, 3.3, dist); cam.lookAt(0, 2.75, 0);
    R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);
  return api;
}

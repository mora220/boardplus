function swimEngine(host, sq, opt = {}) {
  const T3 = THREE, lite = !!opt.lite, L = 50, X0 = -25, X1 = 25, WY = -.12, DEEP = -2.2, MAXSW = 24;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  let NL = 8; const LW = 2.5;
  const R = new T3.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance' });
  R.setPixelRatio(lite ? 1 : Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.08;
  R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap; host.prepend(R.domElement);
  const scene = new T3.Scene(); scene.background = new T3.Color(0x0b1220); scene.fog = new T3.Fog(0x0b1220, 70, 160);
  const cam = new T3.PerspectiveCamera(36, 16 / 9, .1, 300);
  const col = h => new T3.Color(h).convertSRGBToLinear(), mat = (c, r = .6, m = 0) => new T3.MeshStandardMaterial({ color: col(c), roughness: r, metalness: m });
  const box = (w, h, d, m) => new T3.Mesh(new T3.BoxGeometry(w, h, d), m);
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return t };
  const world = new T3.Group(); scene.add(world);
  let laneZ = i => (i - (NL - 1) / 2) * LW, PW = NL * LW + 1;

  /* ---------- the natatorium (rebuilt when the number of lanes changes) ---------- */
  const U = { t: { value: 0 }, sw: { value: Array.from({ length: MAXSW }, () => new T3.Vector4()) }, nsw: { value: 0 }, cam: { value: new T3.Vector3() } };
  const HGL = `
    uniform float t; uniform vec4 sw[${MAXSW}]; uniform int nsw;
    float H(vec2 p){
      float h = .016*sin(p.x*1.6+t*1.25)+.012*sin(p.y*2.2-t*1.05)+.007*sin((p.x+p.y)*4.3+t*2.1)+.004*sin((p.x*.7-p.y)*9.0-t*3.1);
      for(int i=0;i<${MAXSW};i++){ if(i>=nsw) break; vec4 s=sw[i]; vec2 d=p-s.xy; float r=length(d);
        if(r>6.0) continue; float bh=smoothstep(.6,-.4,d.x);
        h += s.z*.055*exp(-r*.75)*sin(r*7.5-t*9.0)*mix(.25,1.0,bh)*smoothstep(0.0,.6,abs(d.y)+.2);
        h += s.w*.16*exp(-r*r*2.5); }
      return h; }`;
  const waterM = new T3.ShaderMaterial({
    uniforms: Object.assign(U, { deep: { value: col(0x02456b) }, shal: { value: col(0x1aa7c4) }, sky: { value: col(0xdde9f5) }, hor: { value: col(0x2c4a66) } }),
    transparent: true, depthWrite: false,
    vertexShader: HGL + `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); w.y += H(w.xz); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: HGL + `uniform vec3 cam, deep, shal, sky, hor; varying vec3 vW;
      void main(){
        vec2 p = vW.xz; float e = .05, h = H(p);
        vec3 n = normalize(vec3(H(p-vec2(e,0.))-H(p+vec2(e,0.)), 2.*e, H(p-vec2(0.,e))-H(p+vec2(0.,e))));
        n = normalize(n + vec3(.035*sin(p.x*13.+t*3.)*cos(p.y*11.-t*2.6), 0., .035*cos(p.x*9.-t*2.2)*sin(p.y*15.+t*3.3)));
        vec3 v = normalize(cam-vW); float fr = .02+.98*pow(1.-max(dot(n,v),0.),5.);
        vec3 r = reflect(-v,n); vec3 refl = mix(hor, sky, clamp(r.y*1.3,0.,1.));
        float lamp = smoothstep(.985,1.,abs(sin(r.x/max(r.y,.08)*2.2)))*smoothstep(.25,.7,r.y)*smoothstep(.6,.3,abs(r.z/max(r.y,.08))*.06);
        refl += lamp*1.3;
        float spec = pow(max(dot(r,normalize(vec3(.25,1.,.15))),0.),420.)*2.2 + pow(max(dot(r,normalize(vec3(-.5,1.,-.2))),0.),420.)*1.6;
        float foam = smoothstep(.05,.13,h-.015);
        vec3 c = mix(mix(shal,deep,.4), refl, fr) + spec + foam*.85;
        gl_FragColor = vec4(c, clamp(mix(.38,.95,fr)+foam*.6,0.,1.));
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
  const causM = new T3.ShaderMaterial({ uniforms: { t: U.t }, transparent: true, depthWrite: false, blending: T3.AdditiveBlending,
    vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float t; varying vec2 vP;
      float c(vec2 p){ p *= 1.15; float v = 0.; for(int i=0;i<3;i++){ float fi = float(i); p += vec2(sin(p.y*1.6+t*.65+fi), cos(p.x*1.25-t*.55+fi*1.7)); v += 1./(1.+22.*abs(sin(p.x)*sin(p.y))); } return v; }
      void main(){ float k = pow(c(vP)*.36, 3.); gl_FragColor = vec4(vec3(.55,.9,1.)*k*.5, 1.); }` });
  let pool = null, ropes = null, water = null, leadLine = null, blocks = [], pads = [], board = null, boardTex = null;
  function buildPool(n) {
    NL = n; PW = NL * LW + 1; laneZ = i => (i - (NL - 1) / 2) * LW;
    if (pool) { world.remove(pool); pool.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== waterM && o.material !== causM) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose() }) }) }
    pool = new T3.Group(); world.add(pool); blocks = []; pads = [];
    const PX = 40;
    const floorTex = canvasTex(Math.round(L * PX), Math.round(PW * PX), (x, w, h) => {
      x.fillStyle = '#cfeef8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(80,140,170,.28)'; x.lineWidth = 1;
      for (let i = 0; i < w; i += PX / 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke() } for (let j = 0; j < h; j += PX / 4) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke() }
      x.fillStyle = '#123a7a'; for (let i = 0; i < NL; i++) { const zc = (laneZ(i) + PW / 2) * PX; x.fillRect(2 * PX, zc - .13 * PX, (L - 4) * PX, .26 * PX); [2, L - 2].forEach(xx => x.fillRect(xx * PX - .13 * PX, zc - .5 * PX, .26 * PX, PX)) }
    });
    const floor = new T3.Mesh(new T3.PlaneGeometry(L, PW), new T3.MeshStandardMaterial({ map: floorTex, roughness: .5 })); floor.rotation.x = -Math.PI / 2; floor.position.y = DEEP; floor.receiveShadow = !lite; pool.add(floor);
    const caus = new T3.Mesh(new T3.PlaneGeometry(L, PW), causM); caus.rotation.x = -Math.PI / 2; caus.position.y = DEEP + .02; pool.add(caus);
    const wallTex = canvasTex(512, 64, (x, w, h) => { for (let i = 0; i < 64; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 7 ? '#d9f1f8' : '#9fd6e6'; x.fillRect(i * 8, j * 8, 7, 7) } });
    wallTex.wrapS = wallTex.wrapT = T3.RepeatWrapping;
    const wallM = new T3.MeshStandardMaterial({ map: wallTex, roughness: .4 });
    [[L, PW / 2, Math.PI], [L, -PW / 2, 0], [PW, X1, -Math.PI / 2], [PW, X0, Math.PI / 2]].forEach(([len, p, ry], k) => { const m = wallM.clone(); m.map = wallTex.clone(); m.map.needsUpdate = true; m.map.repeat.set(len / 2, 1); const wv = new T3.Mesh(new T3.PlaneGeometry(len, -DEEP), m); wv.position.y = DEEP / 2; if (k < 2) wv.position.z = p; else wv.position.x = p; wv.rotation.y = ry; pool.add(wv) });
    // deck with the gutter and coping
    const deckTex = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#e9ecef'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c8ced6'; x.lineWidth = 2; for (let i = 0; i <= w; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke() } });
    deckTex.wrapS = deckTex.wrapT = T3.RepeatWrapping; deckTex.repeat.set(40, 24);
    const deckM = new T3.MeshStandardMaterial({ map: deckTex, roughness: .55 }), dW = L + 30, dD = PW + 30;
    const deckShape = new T3.Shape([new T3.Vector2(-dW / 2, -dD / 2), new T3.Vector2(dW / 2, -dD / 2), new T3.Vector2(dW / 2, dD / 2), new T3.Vector2(-dW / 2, dD / 2)]);
    deckShape.holes.push(new T3.Path([new T3.Vector2(X0, -PW / 2), new T3.Vector2(X0, PW / 2), new T3.Vector2(X1, PW / 2), new T3.Vector2(X1, -PW / 2)]));
    const deck = new T3.Mesh(new T3.ShapeGeometry(deckShape), deckM); deck.rotation.x = -Math.PI / 2; deck.receiveShadow = !lite; pool.add(deck);
    const cop = mat(0xf4f6f8, .35); [[L + .8, .1, .4, 0, PW / 2 + .2], [L + .8, .1, .4, 0, -PW / 2 - .2], [.4, .1, PW, X1 + .2, 0], [.4, .1, PW, X0 - .2, 0]].forEach(([w, h, d, x, z]) => { const c = box(w, h, d, cop); c.position.set(x, .02, z); pool.add(c) });
    water = new T3.Mesh(new T3.PlaneGeometry(L, PW, lite ? 120 : 260, Math.round(PW * (lite ? 3 : 6))), waterM); water.rotation.x = -Math.PI / 2; water.position.y = WY; water.renderOrder = 2; pool.add(water);
    // lane ropes: red near the walls, blue and white in the middle, a band every 25 m
    const per = Math.round(L / .14), cnt = per * (NL + 1), disc = new T3.CylinderGeometry(.065, .065, .1, 10); disc.rotateZ(Math.PI / 2);
    ropes = new T3.InstancedMesh(disc, new T3.MeshStandardMaterial({ roughness: .35, metalness: .05 }), cnt); const M = new T3.Matrix4(), C = new T3.Color(); let k = 0;
    for (let r = 0; r <= NL; r++) { const z = (r - NL / 2) * LW; for (let i = 0; i < per; i++) { const x = X0 + (i + .5) * L / per, d = Math.min(x - X0, X1 - x); M.makeTranslation(x, WY + .02, z); ropes.setMatrixAt(k, M); C.set(d < 5 ? '#e11d2a' : Math.abs(x) < .6 ? '#ffd400' : Math.floor(i / 4) % 2 ? '#f5f7fa' : '#1d4fd8').convertSRGBToLinear(); ropes.setColorAt(k, C); k++ } }
    ropes.instanceMatrix.needsUpdate = true; ropes.instanceColor.needsUpdate = true; pool.add(ropes);
    // backstroke flags at 5 m
    [X0 + 5, X1 - 5].forEach(fx => { const line = box(.02, .02, PW + 2, mat(0x222222)); line.position.set(fx, 1.8, 0); pool.add(line); [-1, 1].forEach(s => { const pole = box(.06, 1.9, .06, mat(0xbfc6cf, .3, .6)); pole.position.set(fx, .95, s * (PW / 2 + 1)); pool.add(pole) }); const fm = [new T3.MeshBasicMaterial({ color: 0xe11d2a, side: T3.DoubleSide }), new T3.MeshBasicMaterial({ color: 0xf5f7fa, side: T3.DoubleSide }), new T3.MeshBasicMaterial({ color: 0x1d4fd8, side: T3.DoubleSide })]; for (let z = -PW / 2; z < PW / 2; z += .45) { const g = new T3.BufferGeometry().setFromPoints([new T3.Vector3(0, 0, -.18), new T3.Vector3(0, 0, .18), new T3.Vector3(0, -.32, 0)]); const f = new T3.Mesh(g, fm[Math.round(z / .45 + 50) % 3]); f.position.set(fx, 1.79, z + .22); pool.add(f) } });
    // starting blocks with lane numbers, touch pads at the finish
    for (let i = 0; i < NL; i++) {
      const z = laneZ(i), g = new T3.Group(); g.position.set(X0 - .55, 0, z); pool.add(g);
      const base = box(.8, .7, .55, mat(0xdfe5ec, .4, .2)); base.position.y = .35; base.castShadow = !lite; g.add(base);
      const top = box(.82, .05, .6, mat(0x1d4fd8, .5)); top.position.set(.02, .72, 0); top.rotation.z = -.16; g.add(top);
      const nt = canvasTex(128, 128, (x) => { x.fillStyle = '#0d1b3f'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.font = '900 96px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 64, 70) });
      const np = new T3.Mesh(new T3.PlaneGeometry(.42, .42), new T3.MeshBasicMaterial({ map: nt, toneMapped: false })); np.position.set(-.41, .4, 0); np.rotation.y = -Math.PI / 2; g.add(np);
      const hb = box(.04, .04, .4, mat(0xbfc6cf, .25, .8)); hb.position.set(.25, .8, 0); g.add(hb); blocks.push(g);
      const pad = box(.03, .9, LW - .3, new T3.MeshStandardMaterial({ color: col(0x111111), emissive: col(0xffd400), emissiveIntensity: 0, roughness: .4 })); pad.position.set(X1 - .02, WY - .1, z); pool.add(pad); pads.push(pad);
    }
    leadLine = new T3.Mesh(new T3.PlaneGeometry(.18, PW), new T3.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: .0, toneMapped: false, depthWrite: false })); leadLine.rotation.x = -Math.PI / 2; leadLine.position.y = WY + .06; leadLine.renderOrder = 3; pool.add(leadLine);
    arena();
  }

  /* ---------- the hall: stands of fans, a giant video board, the roof ---------- */
  let hall = null;
  function arena() {
    if (hall) world.remove(hall); hall = new T3.Group(); world.add(hall);
    const crowdTex = canvasTex(1024, 256, (x, w, h) => {
      x.fillStyle = '#1b2232'; x.fillRect(0, 0, w, h); const shirts = ['#ffffff', '#1d4fd8', '#e11d2a', '#ffd400', '#16a34a', '#0ea5e9', '#f97316', '#111827', '#ec4899', '#a3e635'];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 30; i++) { const cx = i * 34 + (r % 2) * 17 + Math.random() * 6, cy = 54 + r * 62; x.fillStyle = '#273047'; x.fillRect(cx - 15, cy + 8, 30, 22); x.fillStyle = shirts[(Math.random() * shirts.length) | 0]; x.beginPath(); x.ellipse(cx, cy + 22, 13, 16, 0, Math.PI, 0); x.fill(); x.fillStyle = ['#f1c9a2', '#d8a477', '#a8703f', '#6e4426', '#f6d7b8'][(Math.random() * 5) | 0]; x.beginPath(); x.arc(cx, cy, 8.5, 0, 7); x.fill(); x.fillStyle = '#1b120b'; x.beginPath(); x.arc(cx, cy - 3, 8.5, Math.PI, 0); x.fill(); if (Math.random() < .12) { x.fillStyle = shirts[(Math.random() * 4) | 0]; x.fillRect(cx - 14, cy - 26, 28, 14) } }
    });
    crowdTex.wrapS = T3.RepeatWrapping; crowdTex.repeat.set(10, 1);
    const crowdM = new T3.MeshStandardMaterial({ map: crowdTex, roughness: .95, emissive: col(0xffffff), emissiveMap: crowdTex, emissiveIntensity: .22 });
    const stand = (len, rows, x, z, ry) => { const g = new T3.Group(); for (let i = 0; i < rows; i++) { const p = new T3.Mesh(new T3.PlaneGeometry(len, 1.6), crowdM); p.position.set(0, 1.1 + i * 1.1, -i * 1.3); p.rotation.x = -.55; g.add(p); const st = box(len, .3, 1.35, mat(0x2a3346, .8)); st.position.set(0, .3 + i * 1.1, -i * 1.3 + .35); g.add(st) } g.position.set(x, 0, z); g.rotation.y = ry; hall.add(g) };
    const rows = lite ? 6 : 11; stand(L + 16, rows, 0, PW / 2 + 9, Math.PI); stand(PW + 10, rows, X1 + 13, 0, -Math.PI / 2);
    // giant video board above the finish end
    boardTex = canvasTex(1280, 560, () => {}); board = new T3.Mesh(new T3.PlaneGeometry(18, 7.9), new T3.MeshBasicMaterial({ map: boardTex, toneMapped: false })); board.position.set(X1 + 8, 15, 0); board.rotation.y = -Math.PI / 2; hall.add(board);
    const frame = box(.5, 8.5, 18.6, mat(0x0d1117, .4, .4)); frame.position.set(X1 + 8.3, 15, 0); hall.add(frame);
    // roof: trusses with light panels and a strip of daylight
    const lm = new T3.MeshBasicMaterial({ color: 0xfff8ea, toneMapped: false }), tm = mat(0x9aa4b2, .5, .6);
    for (let i = -6; i <= 6; i++) { const tr = box(.35, .5, PW + 26, tm); tr.position.set(i * 5, 22, 0); hall.add(tr); for (let j = -2; j <= 2; j++) { const l = box(1.2, .15, .6, lm); l.position.set(i * 5, 21.6, j * PW / 5); hall.add(l) } }
    const sky = new T3.Mesh(new T3.PlaneGeometry(L + 20, 5), new T3.MeshBasicMaterial({ color: 0xbfe4ff, toneMapped: false })); sky.rotation.x = Math.PI / 2; sky.position.set(0, 23.5, -PW / 2 - 6); hall.add(sky);
    const back = new T3.Mesh(new T3.PlaneGeometry(L + 60, 30), mat(0x1a2333, .9)); back.position.set(0, 13, -PW / 2 - 22); hall.add(back);
    const banner = canvasTex(2048, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0a3d91'); g.addColorStop(.5, '#0ea5e9'); g.addColorStop(1, '#0a3d91'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 60px sans-serif'; x.textBaseline = 'middle'; x.direction = 'ltr'; let px = 40; for (let i = 0; px < w; i++) { const tx = i % 2 ? 'BoardPlus Aquatics' : 'بطولة السباحة  ٥٠ م حرة'; x.fillText(tx, px, 66); px += x.measureText(tx).width + 90 } });
    const bn = new T3.Mesh(new T3.PlaneGeometry(L + 10, 1.3), new T3.MeshBasicMaterial({ map: banner, toneMapped: false })); bn.position.set(0, .9, PW / 2 + 4.1); bn.rotation.y = Math.PI; hall.add(bn);
  }

  /* ---------- light ---------- */
  scene.add(new T3.HemisphereLight(0xdcecff, 0x30404f, .75));
  const sun = new T3.DirectionalLight(0xfff6e8, 1.15); sun.position.set(-12, 30, -14); sun.castShadow = !lite; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 5, far: 80 }); scene.add(sun);
  if (!lite) [-15, 0, 15].forEach(x => { const p = new T3.PointLight(0xfff1d6, .5, 50, 1.6); p.position.set(x, 18, 0); scene.add(p) });

  /* ---------- swimmers ---------- */
  const SKIN = ['#f1c9a2', '#d8a477', '#a8703f', '#6e4426', '#f6d7b8', '#8a5a34'];
  function mkSwimmer(c, k) {
    const skin = mat(SKIN[k % SKIN.length], .5), suit = mat(['#0f172a', '#111827', '#1e293b'][k % 3], .45), cap = mat(c, .3), gog = mat(0x0b0b0b, .2, .5), lens = new T3.MeshStandardMaterial({ color: col(['#7dd3fc', '#fbbf24', '#f0abfc', '#a7f3d0'][k % 4]), roughness: .05, metalness: .9 });
    const P = (geo, m, x, y, z) => { const o = new T3.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = !lite; return o };
    const root = new T3.Group(), body = new T3.Group(); root.add(body);
    const tor = P(new T3.CylinderGeometry(.19, .14, .62, 14), skin, .02, 0, 0); tor.rotation.z = Math.PI / 2; tor.scale.z = .72; body.add(tor);
    const hips = P(new T3.CylinderGeometry(.145, .13, .3, 12), suit, -.42, 0, 0); hips.rotation.z = Math.PI / 2; hips.scale.z = .8; body.add(hips);
    const head = new T3.Group(); head.position.set(.47, .02, 0); body.add(head);
    head.add(P(new T3.SphereGeometry(.105, 16, 12), skin)); const cp = P(new T3.SphereGeometry(.112, 16, 10, 0, Math.PI * 2, 0, Math.PI * .55), cap); cp.rotation.z = -Math.PI / 2 + .25; head.add(cp);
    if (!lite) { const band = P(new T3.TorusGeometry(.104, .01, 6, 22), gog); band.rotation.y = Math.PI / 2; band.rotation.x = .15; band.position.x = .01; head.add(band); [-1, 1].forEach(s => { const l = P(new T3.SphereGeometry(.024, 10, 8), lens, .085, .025, s * .04); l.scale.x = .6; head.add(l) }) }
    const arms = [-1, 1].map(s => {
      const sh = new T3.Group(); sh.position.set(.26, .03, s * .2); body.add(sh);
      { const ua = P(new T3.CylinderGeometry(.05, .045, .32, 10), skin, .16, 0, 0); ua.rotation.z = Math.PI / 2; sh.add(ua) }
      const el = new T3.Group(); el.position.x = .32; sh.add(el); const fa = P(new T3.CylinderGeometry(.042, .034, .3, 10), skin, .15, 0, 0); fa.rotation.z = Math.PI / 2; el.add(fa);
      const hand = P(new T3.SphereGeometry(.05, 10, 8), skin, .33, 0, 0); hand.scale.set(1.3, .45, 1); el.add(hand); return { sh, el, s };
    });
    const legs = [-1, 1].map(s => {
      const th = new T3.Group(); th.position.set(-.55, -.01, s * .085); body.add(th);
      { const tg = P(new T3.CylinderGeometry(.075, .06, .44, 10), skin, -.22, 0, 0); tg.rotation.z = Math.PI / 2; th.add(tg); const js = P(new T3.CylinderGeometry(.082, .078, .2, 10), suit, -.1, 0, 0); js.rotation.z = Math.PI / 2; th.add(js) }
      const kn = new T3.Group(); kn.position.x = -.44; th.add(kn); const sh = P(new T3.CylinderGeometry(.055, .04, .42, 10), skin, -.21, 0, 0); sh.rotation.z = Math.PI / 2; kn.add(sh);
      const ft = P(new T3.BoxGeometry(.24, .04, .09), skin, -.47, 0, 0); kn.add(ft); return { th, kn };
    });
    root.scale.setScalar(1.05); world.add(root);
    const foamTex = foamTx, foam = new T3.Mesh(new T3.PlaneGeometry(3.4, 1.1), new T3.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.renderOrder = 4; world.add(foam);
    return { root, body, head, arms, legs, foam };
  }
  const foamTx = canvasTex(256, 96, (x, w, h) => { for (let i = 0; i < 900; i++) { const u = Math.random(), r = Math.random() * 3 + .5, y = h / 2 + (Math.random() - .5) * h * (.25 + u * .7); x.fillStyle = `rgba(255,255,255,${(u * .85) * Math.random()})`; x.beginPath(); x.arc(u * w, y, r, 0, 7); x.fill() } });

  /* splashes: a pool of droplets */
  const NP = lite ? 260 : 900, pPos = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP); let pNext = 0;
  const pGeo = new T3.BufferGeometry(); pGeo.setAttribute('position', new T3.BufferAttribute(pPos, 3));
  const dropTex = canvasTex(32, 32, (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32) });
  const drops = new T3.Points(pGeo, new T3.PointsMaterial({ size: lite ? .14 : .1, map: dropTex, transparent: true, depthWrite: false, color: 0xe8fbff })); drops.renderOrder = 5; drops.frustumCulled = false; scene.add(drops);
  for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -99;
  function splash(x, z, n, power = 1) { for (let i = 0; i < n; i++) { const k = pNext; pNext = (pNext + 1) % NP; pPos[k * 3] = x + rnd(-.15, .15); pPos[k * 3 + 1] = WY + .02; pPos[k * 3 + 2] = z + rnd(-.15, .15); pVel[k * 3] = rnd(-1.2, 1.2) * power; pVel[k * 3 + 1] = rnd(1.2, 3.4) * power; pVel[k * 3 + 2] = rnd(-1.2, 1.2) * power; pLife[k] = rnd(.5, 1.1) } }
  function drops_(dt) { for (let i = 0; i < NP; i++) { if (pLife[i] <= 0) continue; pLife[i] -= dt; pVel[i * 3 + 1] -= 9.8 * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt; if (pPos[i * 3 + 1] < WY || pLife[i] <= 0) { pLife[i] = 0; pPos[i * 3 + 1] = -99 } } pGeo.attributes.position.needsUpdate = true }

  /* ---------- sound ---------- */
  let snd = null; try { const bed = sndBed('sw_arena', 0), st = sndBed('sw_stroke', 0); if (bed) bed.set(lite ? .25 : .5, 2.5); snd = { bed, st }; ['sw_beep', 'sw_dive', 'sw_cheer', 'sw_finish', 'sw_applause'].forEach(sndLoad) } catch (e) {}
  const play = (n, v = 1, o) => { try { return sndPlay(n, v * (lite ? .6 : 1), o) } catch (e) { return null } };
  const swell = (v, s) => { if (snd && snd.bed) { snd.bed.set(Math.min(.95, v), .3); setTimeout(() => snd && snd.bed && snd.bed.set(lite ? .25 : .5, 2.5), s * 1000) } };

  /* ---------- race state ---------- */
  const S = new Map(); let order = [], finOrder = [], leaderX = X0, tNow = 0, started = false, party = false, lastLead = null, shot = { k: 'start', t: 0 };
  const $h = s => host.querySelector(s);
  function ensureLanes(n) { const want = clamp(Math.max(8, n), 8, MAXSW); if (want !== NL || !pool) { buildPool(want); S.forEach(s => { s.lane = Math.min(s.lane, NL - 1) }) } }
  function swimmer(it) {
    let s = S.get(it.sid); if (s) return s;
    const lane = it.idx % MAXSW; ensureLanes(lane + 1);
    s = { sid: it.sid, name: it.name, col: it.col, lane, m: mkSwimmer(it.col, it.idx), x: X0 - .3, tx: X0, st: 'block', at: 0, ph: Math.random() * 6, sp: 0, boost: 0, slip: 0, fin: false, place: 0, me: it.me, splashW: 0 };
    S.set(it.sid, s); return s;
  }
  function tags() {
    const box = $h('#swTags'); if (!box) return; const v = new T3.Vector3(), w = host.clientWidth, h = host.clientHeight;
    const show = new Set(party ? [] : order.slice(0, lite ? 4 : 10)); S.forEach(s => { if (s.me && !party || s.pod) show.add(s.sid) });
    for (const s of S.values()) {
      let el = s.tag; if (!el) { el = s.tag = document.createElement('div'); el.className = 'sw-tag'; box.appendChild(el) }
      if (!show.has(s.sid) || !s.name && !s.me) { el.style.display = 'none'; continue }
      v.set(s.m.root.position.x, s.pod ? s.m.root.position.y + 1.25 : .9, s.m.root.position.z).project(cam); if (v.z > 1) { el.style.display = 'none'; continue }
      const rk = order.indexOf(s.sid) + 1; el.style.display = ''; el.style.transform = `translate(${(v.x * .5 + .5) * w}px,${(-v.y * .5 + .5) * h}px) translate(-50%,-100%)`;
      const html = `<i style="background:${s.col}"></i><b>${s.pod ? ['🥇', '🥈', '🥉'][s.pod.i] : rk || ''}</b>${s.me ? 'أنت' : esc(s.name || '')}`; if (el._h !== html) { el.innerHTML = html; el._h = html } el.classList.toggle('me', !!s.me);
    }
  }
  function drawBoard() {
    if (!boardTex) return; const c = boardTex.image, x = c.getContext('2d'), w = c.width, h = c.height;
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#04122b'); g.addColorStop(1, '#0a2b5c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#0ea5e9'; x.fillRect(0, 0, w, 78); x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right'; x.fillText('٥٠ م حرة · النتائج المباشرة', w - 30, 40); x.textAlign = 'left'; x.fillText('🏊 BoardPlus', 30, 40);
    const rows = order.slice(0, 8); x.font = '800 40px sans-serif';
    rows.forEach((sid, i) => { const s = S.get(sid); if (!s) return; const y = 118 + i * 56; x.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.09)'; x.fillRect(20, y - 26, w - 40, 52);
      x.textAlign = 'right'; x.fillStyle = i < 3 ? ['#ffd54a', '#e5e7eb', '#f59e0b'][i] : '#fff'; x.fillText(String(i + 1), w - 40, y); x.fillStyle = s.col; x.fillRect(w - 120, y - 18, 36, 36); x.fillStyle = '#fff'; x.fillText(s.me ? 'أنت' : (s.name || '—'), w - 150, y);
      x.textAlign = 'left'; x.fillStyle = '#7dd3fc'; x.fillText(`المسار ${s.lane + 1}`, 40, y); x.fillStyle = s.fin ? '#4ade80' : '#cbd5e1'; x.fillText(s.fin ? '🏁 وصل' : `${Math.round((s.tx - X0) / L * 50)} م`, 300, y) });
    boardTex.needsUpdate = true;
  }

  /* ---------- motion ---------- */
  function poseSwim(s, dt) {
    const m = s.m, rate = s.st === 'swim' ? (1.25 + s.sp * .55 + s.boost * 1.2) : s.st === 'tread' ? .55 : 0;
    s.ph += dt * rate * Math.PI * 2 * .55; const ph = s.ph;
    if (s.st === 'swim' || s.st === 'tread') {
      const tread = s.st === 'tread';
      m.arms.forEach((A, i) => {
        const a = ph + i * Math.PI, wrap = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        if (tread) { A.sh.rotation.set(0, A.s * (.9 + Math.sin(ph * 2 + i) * .35), -.35); A.el.rotation.z = -.4 }
        else { A.sh.rotation.set(0, 0, -wrap); A.el.rotation.z = wrap > Math.PI ? -Math.sin(wrap - Math.PI) * 1.2 : -.25 }
        const prev = A.prevW || 0; if (!tread && prev > 5.9 && wrap < .5 && s.sp > .15) { const hx = s.m.root.position.x + .9, hz = s.m.root.position.z + A.s * .22; splash(hx, hz, s.boost > .2 ? 9 : 4, s.boost > .2 ? 1.25 : .8) } A.prevW = wrap;
      });
      m.legs.forEach((Lg, i) => { const k = Math.sin(ph * 3 + i * Math.PI) * (tread ? .5 : .32); Lg.th.rotation.z = k; Lg.kn.rotation.z = Math.max(0, -k) * .7 });
      m.body.rotation.x = tread ? 0 : Math.sin(ph) * .55; const breathe = !tread && Math.floor(ph / (2 * Math.PI)) % 3 === 0 && Math.sin(ph) > .2;
      m.head.rotation.x = breathe ? .9 * Math.sin(ph) : 0; m.body.rotation.z = tread ? .9 : 0;
      m.root.position.y = tread ? WY - .35 + Math.sin(ph * 2) * .03 : WY + .03 + Math.sin(ph * 2) * .015;
      if (s.slip > 0) { s.slip -= dt; m.body.rotation.z = .9; m.head.rotation.x = Math.sin(tNow * 18) * .25; m.root.position.y = WY - .3 }
    }
  }
  function moveSwimmer(s, dt) {
    const m = s.m, z = laneZ(s.lane);
    if (s.st === 'podium') {
      const P0 = s.pod, k = Math.min(1, (tNow - P0.t0) / 1.2); m.root.position.set(P0.x, P0.y + 1.47, P0.z); m.root.rotation.y = Math.PI; m.body.rotation.set(0, 0, Math.PI / 2); m.head.rotation.set(0, 0, 0);
      m.legs.forEach(Lg => { Lg.th.rotation.z = 0; Lg.kn.rotation.z = 0 });
      m.arms.forEach((A, i) => { const up = P0.i === 0 ? -.15 + Math.sin(tNow * 3 + i) * .12 : i ? -.5 + Math.sin(tNow * 2.4) * .25 : Math.PI; A.sh.rotation.set(0, 0, up * k + Math.PI * (1 - k)); A.el.rotation.z = 0 });
      m.foam.material.opacity = 0; return;
    }
    if (s.st === 'block') {
      m.root.position.set(X0 - .35, .78, z); m.body.rotation.set(0, 0, -1.05); m.arms.forEach(A => { A.sh.rotation.set(0, 0, -1.4); A.el.rotation.z = 0 }); m.legs.forEach(Lg => { Lg.th.rotation.z = .6; Lg.kn.rotation.z = -1.3 }); m.head.rotation.x = 0;
      if (s.go) { s.st = 'dive'; s.at = tNow; play('sw_dive', .55, { rate: .95 + Math.random() * .1 }) }
    } else if (s.st === 'dive') {
      const k = Math.min(1, (tNow - s.at) / 1.05), x = X0 - .35 + k * 4.8, y = .78 + Math.sin(k * Math.PI) * .9 - k * 1.35;
      m.root.position.set(x, y, z); m.body.rotation.set(0, 0, -1.05 + k * .9 - Math.sin(k * Math.PI) * .2); m.arms.forEach(A => { A.sh.rotation.set(0, 0, 0); A.el.rotation.z = 0 }); m.legs.forEach(Lg => { Lg.th.rotation.z = 0; Lg.kn.rotation.z = 0 });
      if (k >= 1) { s.st = 'glide'; s.at = tNow; s.x = x; splash(x + .3, z, 34, 1.4); s.splashW = 1 }
    } else if (s.st === 'glide') {
      const k = Math.min(1, (tNow - s.at) / 1.1); s.x += dt * (2.4 - k * 1.2); m.root.position.set(s.x, WY - .55 + k * .5, z); m.body.rotation.set(0, 0, .1 - k * .1);
      if (k >= 1) s.st = 'swim';
    } else {
      const gap = s.tx - s.x, want = s.fin && gap < .05 ? 0 : clamp(gap * .9, 0, 2.1 + s.boost * 1.6);
      s.sp += (want - s.sp) * Math.min(1, dt * 2.2); s.x = Math.min(X1 - .95, s.x + s.sp * dt);
      if (s.st === 'swim' && s.sp < .08 && gap < .12 && !s.fin) s.st = 'tread'; else if (s.st === 'tread' && gap > .35) s.st = 'swim';
      m.root.position.x = s.x; m.root.position.z = z; m.body.rotation.y = 0;
      if (s.fin && !s.touched && s.x >= X1 - 1) { s.touched = true; s.st = 'tread'; pads[s.lane] && (pads[s.lane].material.emissiveIntensity = 1.6); splash(X1 - .6, z, 26, 1.2); play('sw_finish', s.place <= 3 ? .9 : .45); swell(.9, 3); if (opt.onTouch) opt.onTouch(s.sid, s.place) }
      poseSwim(s, dt);
    }
    s.boost = Math.max(0, s.boost - dt * .6);
    const f = m.foam; f.position.set(m.root.position.x - 1.5, WY + .03, z); f.material.opacity = clamp(s.st === 'swim' ? s.sp * .35 + s.boost * .5 : s.st === 'glide' ? .4 : 0, 0, .8); f.scale.x = .6 + Math.min(1, s.sp / 2) * .7;
  }
  function water_(dt) {
    U.t.value = tNow; U.cam.value.copy(cam.position); let i = 0;
    for (const s of S.values()) { if (i >= MAXSW) break; const p = s.m.root.position, a = s.st === 'swim' || s.st === 'glide' ? Math.min(1.4, s.sp * .6 + s.boost + (s.st === 'glide' ? .6 : 0)) : 0; s.splashW = Math.max(0, s.splashW - dt * 1.4); U.sw.value[i].set(p.x + .5, p.z, a, s.splashW); i++ }
    U.nsw.value = i;
  }

  /* ---------- the victory podium beside the finish ---------- */
  let podG = null; const PODX = X1 + 6;
  function podium(ids) {
    if (podG) return; podG = new T3.Group(); world.add(podG);
    const spec = [[0, 1.05, '#ffd54a'], [-1.75, .72, '#d9dee7'], [1.75, .48, '#e08a3c']], white = mat(0xf8fafc, .35);
    spec.forEach(([z, h, c], i) => {
      const b = box(1.6, h, 1.5, white); b.position.set(PODX, h / 2, z); b.castShadow = b.receiveShadow = !lite; podG.add(b);
      const top = box(1.62, .06, 1.52, mat(c, .3, .4)); top.position.set(PODX, h + .03, z); podG.add(top);
      const nt = canvasTex(128, 128, x => { x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.fillStyle = '#0b1220'; x.font = '900 92px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), 64, 70) });
      const np = new T3.Mesh(new T3.PlaneGeometry(.7, .7), new T3.MeshBasicMaterial({ map: nt, toneMapped: false })); np.position.set(PODX - .81, Math.max(.4, h / 2), z); np.rotation.y = -Math.PI / 2; podG.add(np);
    });
    const back = canvasTex(1024, 256, x => { const g = x.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, '#0a3d91'); g.addColorStop(1, '#0ea5e9'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#fff'; x.font = '900 92px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🏆 منصة التتويج', 512, 128) });
    const bp = new T3.Mesh(new T3.PlaneGeometry(6.4, 1.6), new T3.MeshBasicMaterial({ map: back, toneMapped: false })); bp.position.set(PODX + 1.4, 3.7, 0); bp.rotation.y = -Math.PI / 2; podG.add(bp);
    const medalM = [0xffd54a, 0xd9dee7, 0xe08a3c].map(c => new T3.MeshStandardMaterial({ color: col(c), metalness: .9, roughness: .25, emissive: col(c), emissiveIntensity: .15 }));
    ids.slice(0, 3).forEach((sid, i) => {
      const s = S.get(sid); if (!s) return; s.st = 'podium'; s.pod = { x: PODX, y: spec[i][1], z: spec[i][0], i, t0: tNow };
      const md = new T3.Mesh(new T3.CylinderGeometry(.075, .075, .02, 20), medalM[i]); md.position.set(.12, -.2, 0); s.m.body.add(md);
      const rb = box(.28, .005, .03, mat(0x1d4ed8, .6)); rb.position.set(.28, -.18, 0); rb.rotation.z = .3; s.m.body.add(rb);
      splash(X1 - .6, laneZ(s.lane), 30, 1.3);
    });
    play('sw_applause', 1); setTimeout(() => play('sw_cheer', .8), 900); swell(.95, 7);
  }

  /* ---------- cameras: blocks, side tracking, overhead, finish ---------- */
  const camPos = new T3.Vector3(X0 - 12, 7, -PW / 2 - 9), camLook = new T3.Vector3(0, 0, 0);
  function camera(dt) {
    if (window.__SWCAM) { const c = window.__SWCAM; cam.position.set(...c.p); cam.lookAt(...c.l); return }
    const list = [...S.values()], me = list.find(s => s.me), lead = order.length ? S.get(order[0]) : null;
    const lx = me ? me.m.root.position.x : lead ? lead.m.root.position.x : X0, mx = list.length ? list.reduce((a, s) => a + s.m.root.position.x, 0) / list.length : X0;
    if (!started && !lite) shot = { k: 'start', t: tNow };
    else if (!party && tNow - shot.t > (shot.k === 'side' ? 13 : 6)) shot = { k: lead && lead.x > X1 - 9 ? 'finish' : shot.k === 'side' ? (Math.random() < .5 ? 'over' : 'chase') : 'side', t: tNow };
    if (party) shot.k = 'party';
    const tp = new T3.Vector3(), tl = new T3.Vector3(), fx = clamp(me ? lx : (lx * .65 + mx * .35), X0 + 4, X1 - 4);
    if (podG) { const an = Math.sin(tNow * .25) * .7; tp.set(PODX - 8.5 * Math.cos(an), 3.4, -8.5 * Math.sin(an)); tl.set(PODX, 1.9, 0) }
    else if (lite) { const z = me ? laneZ(me.lane) : 0; tp.set(fx - 6.5, 3.4, z - 5.2); tl.set(fx + 2.5, WY, z) }
    else if (shot.k === 'start') { tp.set(X0 - 9, 4.2, -PW / 2 - 4); tl.set(X0 + 6, .2, 0) }
    else if (shot.k === 'side') { tp.set(fx - 3, 7.5 + PW * .06, -PW / 2 - 10 - PW * .3); tl.set(fx + 3, WY, 0) }
    else if (shot.k === 'over') { tp.set(fx - 5, 13 + PW * .35, -2); tl.set(fx + 4, WY, 0) }
    else if (shot.k === 'chase') { const z = lead ? laneZ(lead.lane) : 0; tp.set(fx - 7, 3.2, z - 3); tl.set(fx + 3, WY, z) }
    else if (shot.k === 'finish') { tp.set(X1 + 3, 6.5, -PW / 2 - 5); tl.set(X1 - 7, WY, 0) }
    else if (podG) { const an = Math.sin(tNow * .25) * .7; tp.set(PODX - 8.5 * Math.cos(an), lite ? 3.2 : 3.4, -8.5 * Math.sin(an)); tl.set(PODX, 1.9, 0) }
    else { tp.set(Math.sin(tNow * .12) * 20, 14, -Math.cos(tNow * .12) * (PW / 2 + 16)); tl.set(X1 - 10, 0, 0) }
    const k = shot.k === 'side' || shot.k === 'over' || lite ? 1.8 : podG ? 2.2 : 1.2;
    camPos.lerp(tp, Math.min(1, dt * k)); camLook.lerp(tl, Math.min(1, dt * k * 1.4)); cam.position.copy(camPos); cam.lookAt(camLook);
  }

  /* ---------- loop ---------- */
  buildPool(8);
  let alive = true, raf = 0, last = performance.now(), slow = 0;
  const size = () => { const w = host.clientWidth || 640, h = host.clientHeight || 360; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  function frame(t) {
    if (!alive) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (t - last) / 1000); last = t; if (document.hidden) return; tNow += dt;
    let moving = 0; for (const s of S.values()) { moveSwimmer(s, dt); if (s.st === 'swim') moving++ }
    if (snd && snd.st) snd.st.set(Math.min(.55, moving * .07), .5);
    // leader line
    const lead = order.length ? S.get(order[0]) : null; if (leadLine) { const on = lead && lead.st !== 'block' && !party; leadLine.material.opacity += ((on ? .75 : 0) - leadLine.material.opacity) * Math.min(1, dt * 3); if (lead) leadLine.position.x += (lead.m.root.position.x + .6 - leadLine.position.x) * Math.min(1, dt * 4) }
    pads.forEach(p => { if (p.material.emissiveIntensity > .2) p.material.emissiveIntensity = .2 + Math.abs(Math.sin(tNow * 3)) * .8 });
    drops_(dt); water_(dt); camera(dt); tags();
    if ((slow += dt) > 1) { slow = 0; drawBoard(); const tm = $h('#swClock'); if (tm && started) { const e = (performance.now() - started) / 1000; tm.textContent = `${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, '0')}` } }
    R.render(scene, cam);
  }
  raf = requestAnimationFrame(frame);

  return {
    sync(list) {
      for (const it of list) {
        const s = swimmer(it); s.name = it.name; s.me = !!it.me; if (it.col !== s.col) { s.col = it.col }
        s.go = true; if (!started) { started = performance.now(); if (!lite) { play('sw_beep', .8); swell(.8, 2) } }
        s.tx = X0 + clamp(it.prog / Math.max(1, sq.n || 1), 0, 1) * (L - .95); if (it.fin && !s.fin) { s.fin = true; finOrder.push(s.sid); s.place = finOrder.length } if (s.fin) s.tx = X1 - .95;   // once finished he stays at the wall (later updates used to pull him back by his mistakes)
      }
    },
    ranks(ids) {
      order = ids.filter(id => S.has(id)); const lead = order[0];
      if (lead && lastLead && lead !== lastLead && !party) { const s = S.get(lead); if (s && s.st !== 'block') { swell(.85, 2.2); play('sw_cheer', .55); if (opt.onLead) opt.onLead(lead) } }
      lastLead = lead;
    },
    boost(sid) { const s = S.get(sid); if (s) { s.boost = 1; s.splashW = .6 } },
    slip(sid) { const s = S.get(sid); if (s && s.st !== 'block') { s.slip = 1.1; splash(s.m.root.position.x + .5, laneZ(s.lane), 14, .9) } },
    party(ids) { party = true; shot = { k: 'party', t: tNow }; podium(ids || order) },
    stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); try { snd && snd.bed && snd.bed.stop(); snd && snd.st && snd.st.stop() } catch (e) {} const tg = $h('#swTags'); if (tg) tg.innerHTML = ''; scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose() }) }); R.dispose(); R.domElement.remove() },
    _dbg: { S, cam, scene, R, U },
  };
}

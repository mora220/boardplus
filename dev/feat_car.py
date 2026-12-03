"""Car race (🏎️ سباق سيارات), a fourth quiz mode beside «كل طالب بسرعته», «شد الحبل» and «مباراة كرة قدم».
Every student drives his own car in a Grand Prix rendered with three.js: a real circuit (asphalt, white lines, red and
white kerbs, tyre walls, a start/finish gantry with lights, grandstands with a crowd, trees and hills under a daylight
sky with sun shadows) and open-wheel race cars in different liveries (glossy paint, carbon floor, wings, halo, helmet,
turning wheels, exhaust flames).
How it works (a different way of thinking from the team modes): it is a race against the clock. Every question is a
sector of the race (two laps in all). A right answer drives the car through the next sector, a quick right answer
fires the nitro; a wrong answer (or running out of time) still moves on, but the car spins off and gets an 3-second
time penalty. Students who rush and guess end up slower than careful ones. The classification is the race time after
penalties: finished cars by time, the others by sectors done. Points for the leaderboard are the usual quiz points.
The teacher sees the broadcast: chase, trackside and helicopter cameras, a timing tower with every driver, a feed of
nitros, spins and finishes, a full-screen button and the end button always on top; at the end a podium. Each student
sees his own car from behind (chase camera) with the rivals around him, and his position in the race."""

CSS = r"""
#raceT .crw{background:#9fc7ee}
#raceT.caron .an{top:auto}
.cr-tower{position:absolute;top:14px;left:14px;z-index:3;width:min(270px,34%);max-height:calc(100% - 80px);overflow:hidden;border-radius:12px;background:rgba(14,18,36,.82);color:#fff;font:700 14px/1.25 var(--k-f1,inherit);box-shadow:0 12px 30px -14px rgba(0,0,0,.7);direction:rtl}
.cr-tower h4{margin:0;padding:8px 12px;font:900 15px var(--k-f1,inherit);background:linear-gradient(90deg,#e10600,#ff5a36);display:flex;justify-content:space-between;gap:8px}
.cr-tower .r{display:grid;grid-template-columns:24px 8px 1fr auto;gap:8px;align-items:center;padding:5px 12px;border-top:1px solid rgba(255,255,255,.07)}
.cr-tower .r b{font-variant-numeric:tabular-nums;text-align:center}
.cr-tower .r i{width:8px;height:18px;border-radius:2px}
.cr-tower .r span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-tower .r em{font-style:normal;font-size:12px;color:#b9c3e6;font-variant-numeric:tabular-nums;white-space:nowrap;direction:ltr}
.cr-tower .r.f em{color:#9fe870}.cr-tower .r.up{animation:crUp .8s ease-out}
@keyframes crUp{0%{background:rgba(159,232,112,.35)}}
.cr-lap{position:absolute;top:14px;left:50%;translate:-50% 0;z-index:3;background:rgba(14,18,36,.82);color:#fff;padding:7px 18px;border-radius:12px;font:900 18px var(--k-f1,inherit);white-space:nowrap}
.cr-lap small{color:#ffcf3a;margin-inline-start:8px}
.cr-lights{position:absolute;top:22%;left:50%;translate:-50% 0;z-index:5;display:flex;gap:12px;padding:12px 16px;border-radius:14px;background:#111;box-shadow:0 18px 40px -12px rgba(0,0,0,.8)}
.cr-lights i{width:clamp(26px,4vw,48px);aspect-ratio:1;border-radius:50%;background:#3a0b0b;box-shadow:inset 0 -4px 8px rgba(0,0,0,.6)}
.cr-lights i.on{background:radial-gradient(circle at 40% 35%,#ff8a80,#e10600 60%);box-shadow:0 0 22px #ff1a00}
.cr-lights.go i{background:radial-gradient(circle at 40% 35%,#b9ffb0,#16c60c 60%);box-shadow:0 0 22px #3dff2e}
#raceS.crs{background:linear-gradient(#3b3f48,#2a2d35)}
#raceS.crs::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(180deg,transparent 0 46px,rgba(255,255,255,.18) 46px 70px) center/6px 100% no-repeat}
#raceS.crs>*{position:relative}
.crpos{display:inline-flex;align-items:center;gap:6px;background:#e10600;color:#fff;border-radius:10px;padding:6px 12px;font:900 18px/1 var(--k-f1,inherit);box-shadow:0 4px 10px -4px rgba(0,0,0,.4)}
.crpos small{font-size:13px;opacity:.85}
.crstu .cr-hud{position:absolute;top:8px;right:10px;left:10px;display:flex;justify-content:space-between;pointer-events:none;z-index:3}
.crstu .cr-hud span{background:rgba(14,18,36,.78);color:#fff;border-radius:10px;padding:5px 10px;font:800 14px var(--k-f1,inherit)}
.crstu .cr-hud span.p{background:#e10600}
.crhi .car{font-size:64px;line-height:1}
.crhi ul{list-style:none;padding:0;margin:8px auto;display:grid;gap:6px;max-width:440px;text-align:start}
.crhi li{background:rgba(255,255,255,.12);border-radius:12px;padding:8px 12px;font-weight:700}
"""

JS = r"""
/* ======================= car race (three.js) ======================= */
const CR = { id: null, g: null, s: null, sid: null, seen: null, sseen: null, start: 0, fin: new Set(), stand: [] };
const CR_PEN = 3, CR_LAPS = 2;
const CR_COL = ['#e10600', '#1e5bff', '#ffcf3a', '#16a34a', '#ff7a00', '#7c3aed', '#00b8d9', '#ff3d9a', '#ffffff', '#0f172a', '#8b5a2b', '#a3e635', '#c0c7d1', '#b91c1c', '#0ea5e9', '#f59e0b'];
function carStand(sq, a) {
  const n = sq.n || 0, out = [];
  for (const [sid, m] of Object.entries(a || {})) {
    if (!m || !m.go) continue; let d = 0; while (d < n && m[d]) d++; let w = 0; for (let j = 0; j < d; j++) if (!m[j].ok) w++;
    const go = +m.go.at || 0, last = d ? (+m[d - 1].at || go) : go;
    out.push({ sid, d, w, fin: d >= n && n > 0, go, last, t: Math.max(0, (last - go) / 1000) + CR_PEN * w, nitro: Object.values(m).filter(v => v && v.p > 1).length });
  }
  out.sort((x, y) => (y.fin - x.fin) || (x.fin ? x.t - y.t : (y.d - x.d) || (x.t - y.t)) || (x.sid < y.sid ? -1 : 1));
  return out;
}
function carColors(a) { const ids = Object.entries(a || {}).filter(([, m]) => m && m.go).sort((x, y) => ((+x[1].go.at || 0) - (+y[1].go.at || 0)) || (x[0] < y[0] ? -1 : 1)).map(x => x[0]); const c = {}; ids.forEach((sid, i) => { c[sid] = { col: CR_COL[i % CR_COL.length], idx: i } }); return c }
const carTime = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}` };
function carStop() { if (CR.g) { try { CR.g.stop() } catch (e) {} CR.g = null } CR.id = null }
function carStopS() { if (CR.s) { try { CR.s.stop() } catch (e) {} } CR.s = null; CR.sid = null; CR.sseen = null }

function carEngine(host, sq, opt = {}) {
  const T3 = THREE, lite = !!opt.lite, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R = new T3.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(lite ? Math.min(devicePixelRatio || 1, 1.25) : Math.min(devicePixelRatio || 1, 1.75)); R.shadowMap.enabled = !lite; R.shadowMap.type = T3.PCFSoftShadowMap;
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
  host.prepend(R.domElement);
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(lite ? 58 : 42, 1, .3, 1400);
  const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t };
  const col = h => new T3.Color(h).convertSRGBToLinear();
  scene.background = cnv(4, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f86d8'); g.addColorStop(.5, '#8cc0ee'); g.addColorStop(.78, '#d9ebf7'); g.addColorStop(1, '#eef4f2'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  scene.fog = new T3.Fog(0xcfe3f2, 260, 900);
  scene.add(new T3.HemisphereLight(0xe8f2ff, 0x4f6b35, .72));
  const sun = new T3.DirectionalLight(0xfff1dc, 1.55); sun.castShadow = !lite; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 320 }); sun.shadow.bias = -.0004; scene.add(sun); scene.add(sun.target);
  // ---- the circuit
  const P = [[0, -60], [70, -62], [105, -48], [116, -14], [92, 8], [58, 12], [40, 36], [52, 68], [26, 94], [-24, 92], [-50, 62], [-88, 58], [-112, 26], [-104, -22], [-66, -54]];
  const curve = new T3.CatmullRomCurve3(P.map(([x, z]) => new T3.Vector3(x, 0, z)), true, 'centripetal');
  const L = curve.getLength(), W = 15, N = lite ? 420 : 720;
  const S = []; for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u % 1), t = curve.getTangentAt(u % 1); S.push({ p, t, n: new T3.Vector3(-t.z, 0, t.x).normalize(), d: u * L }) }
  const inside = (x, z) => { let c = false; for (let i = 0, j = N - 1; i < N; j = i++) { const a = S[i].p, b = S[j].p; if (((a.z > z) !== (b.z > z)) && (x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x)) c = !c } return c };
  const outS = inside(S[0].p.x + S[0].n.x * 20, S[0].p.z + S[0].n.z * 20) ? -1 : 1;     // which side of the road is the outside
  const ribbon = (o1, o2, y1, y2, mat, vScale, opts = {}) => {
    if (o1 > o2) { [o1, o2] = [o2, o1]; [y1, y2] = [y2, y1] }
    const pos = [], uv = [], idx = [];
    S.forEach((s, i) => { const a = s.p.clone().addScaledVector(s.n, o1), b = s.p.clone().addScaledVector(s.n, o2); pos.push(a.x, y1, a.z, b.x, y2, b.z); uv.push(0, s.d / vScale, 1, s.d / vScale); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k) } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T3.Mesh(g, mat); m.receiveShadow = true; if (opts.cast) m.castShadow = true; scene.add(m); return m;
  };
  const rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; return t };
  const asph = rep(cnv(256, 256, (x, w, h) => { x.fillStyle = '#4a4d53'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 60 + Math.random() * 60 | 0; x.fillStyle = `rgba(${v},${v},${v + 4},.5)`; x.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6) } x.fillStyle = 'rgba(20,20,24,.18)'; for (let i = 0; i < 6; i++) x.fillRect(w * .3 + Math.random() * w * .4, 0, 3 + Math.random() * 6, h) }));
  ribbon(-W / 2, W / 2, .02, .02, new T3.MeshStandardMaterial({ map: asph, roughness: .88, metalness: 0 }), 14);
  const lineM = new T3.MeshStandardMaterial({ color: 0xf4f4f4, roughness: .6 });
  ribbon(-W / 2 + .35, -W / 2 + .7, .035, .035, lineM, 10); ribbon(W / 2 - .7, W / 2 - .35, .035, .035, lineM, 10);
  const kerb = rep(cnv(8, 64, (x, w, h) => { for (let i = 0; i < 2; i++) { x.fillStyle = i ? '#f3f3f3' : '#d5141c'; x.fillRect(0, i * h / 2, w, h / 2) } }));
  const kerbM = new T3.MeshStandardMaterial({ map: kerb, roughness: .55 });
  ribbon(-W / 2 - 1.7, -W / 2, .08, .03, kerbM, 4); ribbon(W / 2, W / 2 + 1.7, .03, .08, kerbM, 4);
  const runM = new T3.MeshStandardMaterial({ color: col('#c9b48a'), roughness: 1 });
  ribbon(outS * (W / 2 + 1.7), outS * (W / 2 + 7), .015, .015, runM, 10);
  const wall = rep(cnv(64, 16, (x, w, h) => { for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#f2f2f2' : '#d5141c'; x.fillRect(i * w / 4, 0, w / 4, h) } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, h - 3, w, 3) }));
  { const o = outS * (W / 2 + 7.5), pos = [], uv = [], idx = []; S.forEach((s, i) => { const a = s.p.clone().addScaledVector(s.n, o); pos.push(a.x, 0, a.z, a.x, 1.25, a.z); uv.push(s.d / 6, 0, s.d / 6, 1); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1) } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T3.Mesh(g, new T3.MeshStandardMaterial({ map: wall, roughness: .7, side: T3.DoubleSide })); m.castShadow = !lite; m.receiveShadow = true; scene.add(m) }
  const grass = rep(cnv(512, 512, (x, w, h) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#4f8f37' : '#5a9c3f'; x.fillRect(0, i * h / 16, w, h / 16 + 1) } for (let i = 0; i < 16000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,220,.05)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) } }));
  grass.repeat.set(26, 26);
  const ground = new T3.Mesh(new T3.PlaneGeometry(1600, 1600), new T3.MeshStandardMaterial({ map: grass, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // start / finish: chequered line, gantry with lights, grid boxes
  const s0 = S[0], yaw0 = Math.atan2(s0.t.x, s0.t.z);
  { const chk = rep(cnv(64, 16, (x, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 4, j * 4, 4, 4) } }));
    const line = new T3.Mesh(new T3.PlaneGeometry(W, 1.6), new T3.MeshStandardMaterial({ map: chk, roughness: .6 })); line.rotation.set(-Math.PI / 2, 0, -yaw0 + Math.PI / 2); line.position.set(s0.p.x, .04, s0.p.z); line.rotation.order = 'YXZ'; line.rotation.set(-Math.PI / 2, yaw0, 0, 'YXZ'); scene.add(line);
    const gan = new T3.Group(), steel = new T3.MeshStandardMaterial({ color: 0x2b2f38, metalness: .6, roughness: .4 });
    [-1, 1].forEach(k => { const p = new T3.Mesh(new T3.BoxGeometry(.8, 9, .8), steel); p.position.set(k * (W / 2 + 2.2), 4.5, 0); p.castShadow = true; gan.add(p) });
    const banTex = cnv(1024, 128, (x, w, h) => { x.fillStyle = '#e10600'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = "900 78px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BoardPlus Grand Prix 🏁', w / 2, h / 2 + 4) });
    const beam = new T3.Mesh(new T3.BoxGeometry(W + 6, 2.2, .9), [steel, steel, steel, steel, new T3.MeshStandardMaterial({ map: banTex, roughness: .5 }), new T3.MeshStandardMaterial({ map: banTex, roughness: .5 })]); beam.position.y = 8.6; beam.castShadow = true; gan.add(beam);
    gan.position.copy(s0.p); gan.rotation.y = yaw0; scene.add(gan) }
  // grandstands with a crowd along the main straight (outside)
  { const st = new T3.MeshStandardMaterial({ color: 0x9aa3b2, roughness: .8 }), roof = new T3.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .5, metalness: .2 });
    const cols = ['#e10600', '#1e5bff', '#ffcf3a', '#ffffff', '#16a34a', '#ff7a00', '#222', '#ff3d9a'], fans = [];
    [0.02, 0.06, 0.965].forEach((u, k) => {
      const i = Math.round(u * N) % N, s = S[i], g = new T3.Group(), yaw = Math.atan2(s.t.x, s.t.z), len = 44;
      for (let r = 0; r < 6; r++) { const b = new T3.Mesh(new T3.BoxGeometry(len, 1, 2.2), st); b.position.set(0, .5 + r * 1, -r * 2.2); b.castShadow = !lite; b.receiveShadow = true; g.add(b);
        if (!lite || r % 2 === 0) for (let f = 0; f < len / 1.1; f++) if (Math.random() < .85) fans.push({ g, x: -len / 2 + .6 + f * 1.1, y: 1.6 + r, z: -r * 2.2, c: cols[(Math.random() * cols.length) | 0] }) }
      const rf = new T3.Mesh(new T3.BoxGeometry(len + 2, .3, 15), roof); rf.position.set(0, 9.5, -6); rf.castShadow = !lite; g.add(rf);
      [-1, 1].forEach(q => { const p = new T3.Mesh(new T3.BoxGeometry(.5, 9.5, .5), roof); p.position.set(q * len / 2, 4.75, -12.5); g.add(p) });
      g.position.copy(s.p).addScaledVector(s.n, outS * (W / 2 + 14)); g.rotation.y = yaw + (outS > 0 ? Math.PI / 2 : -Math.PI / 2); g.updateMatrixWorld(); scene.add(g);
    });
    const fg = new T3.BoxGeometry(.55, .9, .4), fm = new T3.MeshStandardMaterial({ roughness: .8 }), im = new T3.InstancedMesh(fg, fm, fans.length), M4 = new T3.Matrix4(), V = new T3.Vector3();
    fans.forEach((f, i) => { V.set(f.x, f.y, f.z).applyMatrix4(f.g.matrixWorld); M4.makeRotationY(f.g.rotation.y); M4.setPosition(V); im.setMatrixAt(i, M4); im.setColorAt(i, col(f.c)) }); scene.add(im);
    CR._fans = { im, fans, base: fans.map(f => new T3.Vector3(f.x, f.y, f.z).applyMatrix4(f.g.matrixWorld)) } }
  // trees and hills
  { const far = (x, z, m) => { for (let i = 0; i < N; i += 6) { const p = S[i].p; if ((p.x - x) ** 2 + (p.z - z) ** 2 < m * m) return false } return true };
    const pts = []; let tries = 0; const want = lite ? 110 : 260;
    while (pts.length < want && tries++ < 6000) { const x = rnd(-260, 260), z = rnd(-240, 250); if (far(x, z, W / 2 + 30) && Math.abs(x) < 300) pts.push([x, z, rnd(.8, 1.5)]) }
    const tr = new T3.InstancedMesh(new T3.CylinderGeometry(.35, .5, 3, 6), new T3.MeshStandardMaterial({ color: col('#6b4a2b'), roughness: 1 }), pts.length);
    const cr = new T3.InstancedMesh(new T3.ConeGeometry(2.6, 7.5, 8), new T3.MeshStandardMaterial({ color: col('#2f6b2a'), roughness: .9 }), pts.length);
    const cr2 = new T3.InstancedMesh(new T3.SphereGeometry(2.8, 10, 8), new T3.MeshStandardMaterial({ color: col('#3d7d30'), roughness: .9 }), pts.length);
    const M = new T3.Matrix4(), Q = new T3.Quaternion(), V = new T3.Vector3(), Sc = new T3.Vector3();
    pts.forEach(([x, z, k], i) => { M.compose(V.set(x, 1.5 * k, z), Q, Sc.set(k, k, k)); tr.setMatrixAt(i, M); const pine = i % 3 !== 0; M.compose(V.set(x, (pine ? 6.2 : 5.2) * k, z), Q, pine ? Sc.set(k, k, k) : Sc.set(0, 0, 0)); cr.setMatrixAt(i, M); M.compose(V.set(x, 5.2 * k, z), Q, pine ? Sc.set(0, 0, 0) : Sc.set(k, k * .9, k)); cr2.setMatrixAt(i, M) });
    [tr, cr, cr2].forEach(m => { m.castShadow = !lite; scene.add(m) });
    const hm = new T3.MeshStandardMaterial({ color: col('#7fa06a'), roughness: 1, flatShading: true });
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = rnd(420, 560), h = new T3.Mesh(new T3.ConeGeometry(rnd(90, 170), rnd(40, 95), 7), hm); h.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); scene.add(h) } }
  // ---- the cars
  const carbon = new T3.MeshStandardMaterial({ color: 0x17191e, roughness: .55, metalness: .3 }), tyre = new T3.MeshStandardMaterial({ color: 0x121212, roughness: .92 }), rimM = new T3.MeshStandardMaterial({ color: 0xc9ced8, roughness: .3, metalness: .85 });
  const wheelG = new T3.CylinderGeometry(.44, .44, .44, lite ? 12 : 22), rimG = new T3.CylinderGeometry(.27, .27, .46, lite ? 8 : 14), flameG = new T3.ConeGeometry(.22, 1.4, 10);
  const B = (w, h, d, m, x, y, z, g) => { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = !lite; g.add(o); return o };
  function makeCar(hex, num) {
    const g = new T3.Group(), body = new T3.Group(); g.add(body);
    const paint = new T3.MeshStandardMaterial({ color: col(hex), roughness: .28, metalness: .45 }), acc = new T3.MeshStandardMaterial({ color: col(hex === '#ffffff' ? '#e10600' : '#ffffff'), roughness: .35, metalness: .3 });
    B(1.95, .1, 4.5, carbon, 0, .2, 0, body);
    B(.92, .44, 3.4, paint, 0, .5, -.1, body);
    const nose = new T3.Mesh(new T3.CylinderGeometry(.16, .44, 1.9, 4, 1), paint); nose.rotation.set(Math.PI / 2, Math.PI / 4, 0); nose.scale.set(1, 1, .55); nose.position.set(0, .4, 2.35); nose.castShadow = !lite; body.add(nose);
    [-1, 1].forEach(k => { B(.56, .4, 1.8, paint, k * .74, .44, -.2, body); B(.06, .4, .5, acc, k * .74, .44, .72, body) });
    B(.5, .5, 1.5, paint, 0, .86, -.95, body); B(.32, .22, .32, carbon, 0, 1.2, -.3, body);
    B(.5, .16, .85, carbon, 0, .74, .42, body);
    const helm = new T3.Mesh(new T3.SphereGeometry(.21, 14, 10), new T3.MeshStandardMaterial({ color: col(num % 2 ? '#ffffff' : '#ffcf3a'), roughness: .25, metalness: .3 })); helm.position.set(0, .93, .32); body.add(helm);
    const halo = new T3.Mesh(new T3.TorusGeometry(.34, .045, 8, 18, Math.PI), carbon); halo.rotation.set(-Math.PI / 2, 0, 0); halo.position.set(0, .98, .4); body.add(halo);
    B(2.05, .05, .5, carbon, 0, .18, 2.95, body); [-1, 1].forEach(k => B(.05, .26, .58, paint, k * 1.02, .26, 2.95, body));
    B(1.62, .08, .42, paint, 0, 1.12, -1.98, body); B(1.62, .05, .3, carbon, 0, .98, -1.92, body); [-1, 1].forEach(k => B(.06, .5, .66, carbon, k * .82, .95, -1.95, body)); B(.08, .5, .14, carbon, 0, .8, -1.85, body);
    const numTex = cnv(128, 128, (x, w, h) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h / 2, 56, 0, 7); x.fill(); x.fillStyle = '#111'; x.font = "900 72px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(num), w / 2, h / 2 + 4) });
    const decal = new T3.Mesh(new T3.PlaneGeometry(.42, .42), new T3.MeshStandardMaterial({ map: numTex, transparent: true, roughness: .4 })); decal.rotation.x = -Math.PI / 2; decal.position.set(0, 1.115, -.95); body.add(decal);
    const wheels = [];
    [[-1, 1.55, 1], [1, 1.55, 1], [-1, -1.45, 1.12], [1, -1.45, 1.12]].forEach(([k, z, s]) => { const wg = new T3.Group(), t = new T3.Mesh(wheelG, tyre), r = new T3.Mesh(rimG, rimM); t.rotation.z = r.rotation.z = Math.PI / 2; t.scale.set(s, s, s); r.scale.set(s * .95, s, s * .95); t.castShadow = !lite; wg.add(t, r); wg.position.set(k * 1.0, .44 * s, z); body.add(wg); wheels.push(wg) });
    const flame = new T3.Mesh(flameG, new T3.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, opacity: .85, depthWrite: false })); flame.rotation.x = -Math.PI / 2; flame.position.set(0, .62, -2.55); flame.visible = false; body.add(flame);
    scene.add(g); return { g, body, wheels, flame, paint };
  }
  const tag = (txt, hex, me) => { const t = cnv(512, 128, (x, w, h) => { x.fillStyle = me ? '#ffcf3a' : 'rgba(14,18,36,.82)'; x.beginPath(); x.roundRect ? x.roundRect(10, 22, w - 20, h - 44, 34) : x.rect(10, 22, w - 20, h - 44); x.fill(); x.fillStyle = hex; x.fillRect(30, 40, 14, h - 80); x.fillStyle = me ? '#141a33' : '#fff'; x.font = "800 52px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(txt).slice(0, 14), w / 2 + 12, h / 2 + 3) });
    const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(5.6, 1.4, 1); s.renderOrder = 10; scene.add(s); return s };
  const smokeTex = cnv(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(235,235,235,.9)'); g.addColorStop(1, 'rgba(235,235,235,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  const puffs = [];
  const puff = (p, s = 1) => { const m = new T3.Sprite(new T3.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: .8 })); m.position.copy(p); m.position.y += .5; m.scale.setScalar(1.5 * s); scene.add(m); puffs.push({ m, t: 0, s }) };
  const C = new Map();                                            // sid -> car
  const ptAt = (dist, off) => { const u = ((dist / L) % 1 + 1) % 1, p = curve.getPointAt(u), t = curve.getTangentAt(u); return { p: p.addScaledVector(new T3.Vector3(-t.z, 0, t.x).normalize(), off), yaw: Math.atan2(t.x, t.z) } };
  const total = L * CR_LAPS, nQ = Math.max(1, sq.n || 1);
  function upsert(sid, info) {
    let c = C.get(sid);
    if (!c) { const m = makeCar(info.col, info.idx + 1); c = { sid, ...m, idx: info.idx, col: info.col, q: 0, tq: 0, v: 0, spin: 0, spinV: 0, boost: 0, lane: [-4.6, -1.6, 1.6, 4.6][info.idx % 4], off: 0, fin: false, label: null, rot: 0 };
      c.off = c.lane; if (!lite || info.me) c.label = tag(info.me ? (EN ? 'You' : 'أنت') : info.name, info.col, info.me); c.me = !!info.me; C.set(sid, c) }
    return c;
  }
  // grid: two by two behind the line, slides away during the first sector
  const gridBack = c => (Math.floor(c.idx / 2) * 9 + 6) * (1 - Math.min(1, c.q));
  let T0 = performance.now(), simT = 0, focus = null, camMode = 'chase', camT = 0, tvP = null;
  const camPos = new T3.Vector3(0, 40, -120), camLook = new T3.Vector3(), V3 = new T3.Vector3();
  const TV = []; for (let i = 0; i < 24; i++) { const s = S[Math.round(i / 24 * N) % N]; TV.push(s.p.clone().addScaledVector(s.n, (i % 2 ? outS : -outS) * (W / 2 + 18)).setY(5)) }
  function step(dt) {
    let lead = null;
    C.forEach(c => {
      const want = clamp(c.tq, 0, nQ + .12), gap = want - c.q, acc = c.boost > 0 ? 1.9 : 1;
      c.v += ((gap > 0 ? Math.min(gap * 2.4, 1.6) * acc : 0) - c.v) * Math.min(1, dt * 2.4); c.q = Math.min(want, c.q + Math.max(0, c.v) * dt);
      if (c.boost > 0) c.boost -= dt; if (c.spin > 0) { c.spin -= dt; c.rot += c.spinV * dt; if (Math.random() < .5) puff(c.g.position, 1.2) } else c.rot *= Math.max(0, 1 - dt * 6);
      const dist = c.q / nQ * total - gridBack(c), at = ptAt(dist, 0);
      c.off += (c.lane - c.off) * Math.min(1, dt * 1.5);
      const p = ptAt(dist, c.off); c.g.position.copy(p.p); c.g.rotation.y = p.yaw + c.rot;
      c.body.position.y = Math.sin(simT * 30 + c.idx) * .008 * Math.min(1, c.v);
      const ws = c.v / nQ * total / .44 * dt; c.wheels.forEach(w => { w.rotation.x += ws });
      c.flame.visible = c.boost > 0; if (c.flame.visible) { c.flame.scale.set(1, .7 + Math.random() * .8, 1); c.flame.material.color.setHex(Math.random() < .5 ? 0x6fd3ff : 0xffb347) }
      if (c.label) c.label.position.set(c.g.position.x, 2.6, c.g.position.z);
      if (!lead || c.q > lead.q) lead = c;
    });
    for (let i = puffs.length - 1; i >= 0; i--) { const f = puffs[i]; f.t += dt; f.m.scale.setScalar((1.5 + f.t * 4) * f.s); f.m.material.opacity = Math.max(0, .8 - f.t * .9); f.m.position.y += dt * .8; if (f.t > .9) { scene.remove(f.m); f.m.material.dispose(); puffs.splice(i, 1) } }
    if (CR._fans && !lite && (simT * 6 | 0) % 2 === 0) { const { im, base } = CR._fans, M = new T3.Matrix4(); for (let i = 0; i < base.length; i += 3) { im.getMatrixAt(i, M); M.elements[13] = base[i].y + Math.max(0, Math.sin(simT * 7 + i)) * .25; im.setMatrixAt(i, M) } im.instanceMatrix.needsUpdate = true }
    // camera
    const me = [...C.values()].find(c => c.me), tgt = me || (focus && C.get(focus.sid) && performance.now() < focus.until ? C.get(focus.sid) : lead);
    camT += dt;
    if (!me) { if (camMode === 'chase' && camT > 9) { camMode = 'tv'; camT = 0; tvP = null } else if (camMode === 'tv' && camT > 6) { camMode = Math.random() < .35 ? 'heli' : 'chase'; camT = 0 } else if (camMode === 'heli' && camT > 5) { camMode = 'chase'; camT = 0 } }
    if (tgt) {
      const gp = tgt.g.position, yaw = tgt.g.rotation.y - tgt.rot, fx = Math.sin(yaw), fz = Math.cos(yaw);
      if (me || camMode === 'chase') { camPos.lerp(V3.set(gp.x - fx * (me ? 10 : 13), me ? 4.2 : 5.2, gp.z - fz * (me ? 10 : 13)), Math.min(1, dt * 3)); camLook.lerp(V3.set(gp.x + fx * 7, 1.1, gp.z + fz * 7), Math.min(1, dt * 5)) }
      else if (camMode === 'tv') { if (!tvP || tvP.distanceTo(gp) > 75) { tvP = TV.reduce((b, p) => p.distanceToSquared(gp) < b.distanceToSquared(gp) ? p : b, TV[0]); camPos.copy(tvP) } camLook.lerp(V3.set(gp.x, 1, gp.z), Math.min(1, dt * 4)); cam.fov += ((clamp(700 / Math.max(15, tvP.distanceTo(gp)), 12, 45)) - cam.fov) * Math.min(1, dt * 2); cam.updateProjectionMatrix() }
      else { camPos.lerp(V3.set(gp.x * .4, 150, gp.z * .4 - 170), Math.min(1, dt * .8)); camLook.lerp(V3.set(gp.x * .6, 0, gp.z * .6), Math.min(1, dt * 1.5)) }
      if (camMode !== 'tv' && cam.fov !== (lite ? 58 : 42)) { cam.fov += ((lite ? 58 : 42) - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix() }
      sun.position.set(gp.x - 60, 110, gp.z + 40); sun.target.position.set(gp.x, 0, gp.z);
    } else { camPos.lerp(V3.set(s0.p.x + s0.t.x * 28 + s0.n.x * 8, 7, s0.p.z + s0.t.z * 28 + s0.n.z * 8), Math.min(1, dt * 2)); camLook.lerp(V3.set(s0.p.x - s0.t.x * 20, 1, s0.p.z - s0.t.z * 20), Math.min(1, dt * 2)) }
    cam.position.copy(camPos); cam.lookAt(camLook);
  }
  const ro = new ResizeObserver(() => { const w = host.clientWidth || 1, h = host.clientHeight || 1; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }); ro.observe(host);
  let raf = 0, alive = true, FR = { k: 0, ema: 8, slow: false };
  function frame() {
    if (!alive) return; raf = requestAnimationFrame(frame);
    if (lite && FR.slow && (FR.k = (FR.k + 1) % 2)) return;
    if (document.hidden) { T0 = performance.now(); return }
    const n = performance.now(), dt = Math.min(.1, (n - T0) / 1000); T0 = n; simT += dt; const r0 = performance.now(); step(dt); R.render(scene, cam); if (lite) { FR.ema = FR.ema * .95 + (performance.now() - r0) * .05; if (!FR.slow && FR.ema > 13) FR.slow = true; else if (FR.slow && FR.ema < 6) FR.slow = false }
  }
  // engine sound (teacher): a soft V-shaped drone that follows the pace
  let eng = null; if (!lite) { try { const a = audio(); if (a) { const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 70; o2.frequency.value = 71.5; f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = .0; o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); o.start(); o2.start(); eng = { o, o2, g, a } } } catch (e) {} }
  const engT = setInterval(() => { if (!eng) return; let v = 0; C.forEach(c => { v = Math.max(v, c.v) }); const f = 60 + v * 70; eng.o.frequency.setTargetAtTime(f, eng.a.currentTime, .3); eng.o2.frequency.setTargetAtTime(f * 1.02, eng.a.currentTime, .3); eng.g.gain.setTargetAtTime(document.hidden ? 0 : .012 + Math.min(.03, v * .02), eng.a.currentTime, .4) }, 250);
  frame();
  return {
    sync(list) {                                                    // list: [{sid, name, col, idx, d, fin, creep, me}]
      list.forEach(x => { const c = upsert(x.sid, x); c.tq = x.fin ? nQ + .12 : x.d + x.creep; c.fin = x.fin });
    },
    nitro(sid) { const c = C.get(sid); if (c) { c.boost = 1.8; focus = { sid, until: performance.now() + 3500 } } },
    spin(sid) { const c = C.get(sid); if (c) { c.spin = 1.3; c.spinV = (Math.random() < .5 ? -1 : 1) * 10; c.lane = [-4.6, -1.6, 1.6, 4.6][(c.idx + 1) % 4]; focus = focus && performance.now() < focus.until ? focus : { sid, until: performance.now() + 2500 } } },
    stop() { alive = false; cancelAnimationFrame(raf); clearInterval(engT); ro.disconnect(); try { if (eng) { eng.g.gain.value = 0; eng.o.stop(); eng.o2.stop() } } catch (e) {} CR._fans = null; scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose() }) }); R.dispose(); R.domElement.remove() },
  };
}
/* the data → cars (same for the teacher and the students) */
function carList(sq, meSid) {
  const a = RACE.a || {}, cols = carColors(a), n = sq.n || 0, now = DB.now(), out = [];
  for (const [sid, m] of Object.entries(a)) {
    if (!m || !m.go || !cols[sid]) continue; let d = 0; while (d < n && m[d]) d++;
    const last = d ? +m[d - 1].at || 0 : +m.go.at || 0, lim = +((sq.lim || [])[Math.min(d, n - 1)]) || 30;
    const creep = d >= n || sq.st === 'end' ? 0 : Math.min(.72, Math.max(0, (now - last) / 1000 / lim) * .72);
    const nm = ROLE === 't' ? ((T.st.get(sid) || {}).info || {}).name || '' : '';
    out.push({ sid, name: nm, col: cols[sid].col, idx: cols[sid].idx, d, fin: d >= n && n > 0, creep, me: sid === meSid });
  }
  return out;
}
function carEvents(sq, seenKey, onEv) {
  const seen = CR[seenKey], now = new Set(); CR[seenKey] = now;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; now.add(k); if (seen && !seen.has(k)) onEv(sid, +j, v) }
}
/* teacher: the broadcast */
function carBuild(el, sq) {
  carStop(); if (FB.g) footStop(); el.classList.add('tugon', 'fbon', 'caron'); el.dataset.tug = sq.id; CR.id = sq.id; CR.seen = null; CR.fin = new Set(); CR.prev = null;
  el.innerHTML = `<div class="tug fbw crw" id="crS"><div class="fb-load">🏎️ يجهّز الحلبة…</div>
    <div class="cr-tower" id="crTower"></div><div class="cr-lap" id="crLap"></div>
    <div class="fb-side" id="crAct"></div><div class="fb-feed" id="crFeed"></div><div class="fb-com" id="crCom">السيارات على خط البداية…</div></div><div class="an" id="crAn"></div>`;
  loadThree().then(() => {
    if (CR.id !== sq.id || !el.querySelector('#crS')) return;
    try { CR.g = carEngine(el.querySelector('#crS'), sq); el.querySelector('.fb-load').remove(); carLights(el.querySelector('#crS')); drawRaceT() }
    catch (e) { console.error(e); el.querySelector('.fb-load').textContent = 'تعذّر تشغيل الحلبة ثلاثية الأبعاد على هذا الجهاز' }
  }).catch(() => { const l = el.querySelector('.fb-load'); if (l) l.textContent = 'تعذّر تحميل الحلبة — تحقق من الإنترنت' });
}
function carLights(host) {
  const d = document.createElement('div'); d.className = 'cr-lights'; d.innerHTML = '<i></i><i></i><i></i><i></i><i></i>'; host.appendChild(d);
  const ls = [...d.children]; ls.forEach((l, i) => setTimeout(() => { l.classList.add('on'); try { SFX.tone(440, 0, .18, .12, 'square') } catch (e) {} }, 500 + i * 650));
  setTimeout(() => { d.classList.add('go'); try { SFX.tone(880, 0, .45, .16, 'square'); FX.cheer(1.6, .25) } catch (e) {} carCom('🟢 انطلق السباق!') }, 500 + 5 * 650 + 400);
  setTimeout(() => d.remove(), 500 + 5 * 650 + 1700);
}
function carCom(t) { const c = $('#crCom'); if (c) c.textContent = t }
function carFeed(hex, txt) { const f = $('#crFeed'); if (!f) return; const i = document.createElement('i'); i.style.setProperty('--c', hex); i.textContent = txt; f.prepend(i); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => i.remove(), 6500) }
async function carFinish(auto) {
  const sq = RACE.sq; if (!sq || sq.st !== 'run') return;
  if (!auto && !(await ask('إنهاء السباق؟', 'يظهر الترتيب النهائي بعد احتساب العقوبات، وتُضاف نقاط كل طالب إلى لوحة الصدارة.', 'إنهاء السباق'))) return;
  if (RACE.sq !== sq || sq.st !== 'run') return;
  const b = `sessions/${T.code}`, up = {};
  for (const [sid, m] of Object.entries(RACE.a || {})) { let p = 0; for (const [k, v] of Object.entries(m || {})) if (/^\d+$/.test(k) && v) p += v.p || 0; if (p) up[`${sid}/${sq.id}`] = p }
  if (Object.keys(up).length) await DB.update(b + '/qpts', up);
  await DB.update(b + '/sq', { st: 'end' });
}
function drawCarT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#crS')) carBuild(el, sq);
  const end = sq.st === 'end', n = sq.n || 0, names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' }, cols = carColors(RACE.a);
  const st = carStand(sq, RACE.a); CR.stand = st;
  carEvents(sq, 'seen', (sid, j, v) => {
    if (end || !cols[sid]) return; const c = cols[sid].col;
    if (v.ok && v.p > 1) { CR.g && CR.g.nitro(sid); carFeed(c, `🚀 نيترو: ${names(sid)}`) } else if (v.ok) { CR.g && CR.g.nitro(sid) } else { CR.g && CR.g.spin(sid); carFeed(c, `💥 انزلاق: ${names(sid)} +${CR_PEN}ث`); try { SFX.tone(160, 0, .3, .08, 'sawtooth') } catch (e) {} }
    if (j === n - 1 && !CR.fin.has(sid)) { CR.fin.add(sid); const pos = st.filter(x => x.fin).findIndex(x => x.sid === sid); carFeed(c, `🏁 ${names(sid)} يعبر خط النهاية`); carCom(`🏁 ${names(sid)} أنهى السباق${pos >= 0 ? ` · المركز ${pos + 1} حتى الآن` : ''}`); try { FX.cheer(1.4, .25) } catch (e) {} }
  });
  if (CR.g) CR.g.sync(carList(sq, null));
  if (!CR.tick) CR.tick = setInterval(() => { if (!CR.g || !RACE.sq || RACE.sq.vis !== 'car') { clearInterval(CR.tick); CR.tick = 0; return } CR.g.sync(carList(RACE.sq, null)) }, 1000);
  // timing tower
  const prev = CR.prev || {}; CR.prev = {}; st.forEach((x, i) => { CR.prev[x.sid] = i });
  const lead = st[0], lap = lead ? Math.min(CR_LAPS, Math.floor(lead.d / Math.max(1, n) * CR_LAPS) + 1) : 1;
  const tw = $('#crTower'); if (tw) tw.innerHTML = `<h4><span>🏁 الترتيب</span><span>${st.length} سيارة</span></h4>` + (st.length ? st.slice(0, 12).map((x, i) => `<div class="r${x.fin ? ' f' : ''}${prev[x.sid] != null && prev[x.sid] > i ? ' up' : ''}"><b>${i + 1}</b><i style="background:${cols[x.sid] ? cols[x.sid].col : '#999'}"></i><span>${esc(names(x.sid))}</span><em>${x.fin ? carTime(x.t) : `${x.d}/${n}`}${x.w ? ` +${x.w * CR_PEN}s` : ''}</em></div>`).join('') + (st.length > 12 ? `<div class="r"><b>…</b><i></i><span>و${st.length - 12} سيارات أخرى</span><em></em></div>` : '') : '<div class="r"><b></b><i></i><span>بانتظار ضغط الطلاب «ابدأ»</span><em></em></div>');
  const lp = $('#crLap'); if (lp) lp.innerHTML = end ? '🏁 انتهى السباق' : `اللفة ${lap} / ${CR_LAPS}<small>${st.filter(x => x.fin).length ? `🏁 ${st.filter(x => x.fin).length} وصلوا` : ''}</small>`;
  $('#crAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#crAct').innerHTML = `<button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="crExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء السباق</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#crExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = () => carFinish(false);
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (!end) { const on = [...T.st.values()].filter(s => s && s.info && s.info.name && s.info.online).length; if (st.length && st.every(x => x.fin) && st.length >= on) setTimeout(() => { if (RACE.sq === sq && sq.st === 'run' && carStand(sq, RACE.a).every(x => x.fin)) carFinish(true) }, 4000) }
  else if (!el.querySelector('.tg-win')) setTimeout(() => {
    if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#crS')) return;
    const fin = carStand(sq, RACE.a), top = fin.slice(0, 3), rest = fin.slice(3, 10), ov = document.createElement('div'); ov.className = 'tg-win';
    const row = (x, i) => `<div><span>${medal(i)}</span><i class="dot" style="background:${(cols[x.sid] || {}).col || '#999'}"></i><b>${esc(names(x.sid))}</b><span class="pts">${x.fin ? '⏱️ ' + carTime(x.t) : `${x.d}/${n}`}${x.w ? ` <small>(+${x.w * CR_PEN}ث)</small>` : ''}</span></div>`;
    ov.innerHTML = `<div class="cup">🏆</div><h1>${top.length ? `${esc(names(top[0].sid))} يفوز بالسباق! 🏁` : 'انتهى السباق'}</h1><p style="margin:0;font-weight:700;opacity:.9">الترتيب بعد احتساب عقوبات الأخطاء (+${CR_PEN} ثوانٍ لكل خطأ)</p>
      ${fin.length ? `<div class="t5">${top.concat(rest).map((x, i) => row(x, i)).join('')}</div>` : ''}
      <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
    el.querySelector('#crS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
    ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
    setTimeout(() => { FX.fanfare(); SFX.applause(); confetti() }, 300);
  }, 1500);
}
/* student: his own car, chase camera */
const carSlot = sq => sq.vis === 'car' && ((RACE.a || {})[S.sid] || {}).go ? '<div class="fbslot crslot"></div>' : '';
function carMount(el, sq) {
  const slot = el.querySelector('.crslot'); if (!slot) return;
  if (!CR.sh) { CR.sh = document.createElement('div'); CR.sh.className = 'fbstu crstu'; CR.sh.innerHTML = '<div class="cr-hud"><span class="p" id="crMeP"></span><span id="crMeQ"></span></div>' }
  slot.appendChild(CR.sh);
  if (CR.sid !== sq.id) { carStopS(); CR.sid = sq.id; loadThree().then(() => { if (CR.sid !== sq.id || CR.s) return; try { CR.s = carEngine(CR.sh, sq, { lite: true }); carStuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
  carStuSync(sq);
}
function carStuSync(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid), my = st[me];
  const p = CR.sh && CR.sh.querySelector('#crMeP'), q = CR.sh && CR.sh.querySelector('#crMeQ');
  if (p) p.textContent = me >= 0 ? `🏎️ المركز ${me + 1} / ${st.length}` : '🏎️';
  if (q) q.textContent = my ? (my.fin ? `🏁 ${carTime(my.t)}` : `القطاع ${Math.min(my.d + 1, sq.n)} / ${sq.n}${my.w ? ` · +${my.w * CR_PEN}ث` : ''}`) : '';
  if (!CR.s || CR.sid !== sq.id) return;
  carEvents(sq, 'sseen', (sid, j, v) => { if (sq.st === 'end') return; if (v.ok) CR.s.nitro(sid); else CR.s.spin(sid) });
  CR.s.sync(carList(sq, S.sid));
  if (!CR.stick) CR.stick = setInterval(() => { if (!CR.s || !RACE.sq || RACE.sq.vis !== 'car') { clearInterval(CR.stick); CR.stick = 0; return } CR.s.sync(carList(RACE.sq, S.sid)) }, 1000);
}
function carTop(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid); carStuSync(sq);
  return `<span class="grow"></span>${me >= 0 ? `<span class="crpos">🏎️ ${me + 1}<small>/ ${st.length}</small></span>` : ''}`;
}
function carHello(sq) {
  return `<div class="crhi"><div class="car">🏎️</div><h1>سباق السيارات!</h1><ul><li>✅ كل إجابة صحيحة تقدّم سيارتك قطاعًا</li><li>🚀 الإجابة الصحيحة السريعة = نيترو</li><li>💥 الإجابة الخطأ = انزلاق و+${CR_PEN} ثوانٍ على وقتك</li><li>🏁 الفائز صاحب أقل وقت بعد العقوبات، فلا تتسرع!</li></ul></div>`;
}
function carEndHTML(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid), my = st[me];
  if (me < 0) return '<h1>🏁 انتهى السباق</h1>';
  if (me < 3) setTimeout(() => { try { confetti(); SFX.applause() } catch (e) {} }, 200);
  return `<h1>${medal(me)}</h1><p style="font-size:24px">🏁 مركزك في السباق ${me + 1} من ${st.length}</p><p>${my.fin ? `⏱️ وقتك ${carTime(my.t)}` : `أنهيت ${my.d} من ${sq.n} قطاعات`}${my.w ? ` · منها ${my.w * CR_PEN} ثوانٍ عقوبات` : ''}</p>`;
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # the button, next to the football one
    s = rep(s, '    <button class="btn" id="qFoot" title="مباراة كرة قدم: فريقان، والإجابات الصحيحة تصنع الهجمات والأهداف">⚽ <span>مباراة كرة قدم</span></button>\n',
            '    <button class="btn" id="qFoot" title="مباراة كرة قدم: فريقان، والإجابات الصحيحة تصنع الهجمات والأهداف">⚽ <span>مباراة كرة قدم</span></button>\n'
            '    <button class="btn" id="qCar" title="سباق سيارات: كل طالب يقود سيارته، الإجابة الصحيحة تقدّمه والخطأ يضيف ثوانٍ لوقته">🏎️ <span>سباق سيارات</span></button>\n')
    s = rep(s, "  $('#qFoot').onclick = () => startRace(null, 'foot');", "  $('#qFoot').onclick = () => startRace(null, 'foot');\n  $('#qCar').onclick = () => startRace(null, 'car');")
    s = rep(s, "mode: mode === 'foot' ? 'tug' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : null,",
            "mode: mode === 'foot' ? 'tug' : mode === 'car' ? 'race' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : mode === 'car' ? 'car' : null,")
    # teacher views
    s = rep(s, "  if (sq.mode === 'tug') return drawTugT(el);\n  if (FB.g) footStop(); el.classList.remove('tugon', 'fbon');",
            "  if (sq.mode === 'tug') { if (CR.g) carStop(); el.classList.remove('caron'); return drawTugT(el) }\n  if (sq.vis === 'car') return drawCarT(el);\n  if (FB.g) footStop(); if (CR.g) carStop(); el.classList.remove('tugon', 'fbon', 'caron');")
    s = rep(s, "function closeRace() {\n  footStop();", "function closeRace() {\n  footStop(); carStop(); carStopS();")
    # students
    s = rep(s, "  if (!sq || ROLE !== 's') { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); footStopS(); return }",
            "  if (!sq || ROLE !== 's') { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); footStopS(); carStopS(); return }")
    s = rep(s, "${mine.go && i < n && sq.st !== 'end' && sq.vis !== 'foot' ? ", "${mine.go && i < n && sq.st !== 'end' && sq.vis !== 'foot' && sq.vis !== 'car' ? ")
    s = rep(s, "${sq.mode === 'tug' ? tugTop(sq) : '<span class=\"grow\"></span>'}", "${sq.mode === 'tug' ? tugTop(sq) : sq.vis === 'car' ? carTop(sq) : '<span class=\"grow\"></span>'}")
    s = rep(s, "el.classList.toggle('fbs', sq.vis === 'foot') }", "el.classList.toggle('fbs', sq.vis === 'foot'); el.classList.toggle('crs', sq.vis === 'car') }")
    s = rep(s, "if (sq.vis === 'foot') queueMicrotask(() => footMount(el, sq));", "if (sq.vis === 'foot') queueMicrotask(() => footMount(el, sq)); if (sq.vis === 'car') queueMicrotask(() => carMount(el, sq));")
    s = rep(s, "${sq.mode === 'tug' ? tugHello(sq) : `<h1>🏁 استعد!</h1>", "${sq.mode === 'tug' ? tugHello(sq) : sq.vis === 'car' ? carHello(sq) : `<h1>🏁 استعد!</h1>")
    s = rep(s, "${sq.vis === 'foot' ? '' : `<p><b>🎮 اختر طريقة اللعب</b></p>${rgCards()}`}", "${sq.vis === 'foot' || sq.vis === 'car' ? '' : `<p><b>🎮 اختر طريقة اللعب</b></p>${rgCards()}`}")
    s = rep(s, "  if (RG.gid !== 'classic' && GMG[RG.gid] && sq.vis !== 'foot') return rgQuestion(", "  if (RG.gid !== 'classic' && GMG[RG.gid] && sq.vis !== 'foot' && sq.vis !== 'car') return rgQuestion(")
    s = s.replace("el.innerHTML = top + footSlot(sq) + ", "el.innerHTML = top + footSlot(sq) + carSlot(sq) + ")
    s = rep(s, "${key === 'end' ? `<h1>${medal(me)}</h1>", "${key === 'end' && sq.vis === 'car' ? carEndHTML(sq) : key === 'end' ? `<h1>${medal(me)}</h1>")
    s = rep(s, "if (key === 'end' && me >= 0 && me < 3 && sq.mode !== 'tug')", "if (key === 'end' && me >= 0 && me < 3 && sq.mode !== 'tug' && sq.vis !== 'car')")
    s = rep(s, "${fbv ? '⚽ تمريرة ناجحة!' : '✓ صح!'}", "${fbv ? '⚽ تمريرة ناجحة!' : RACE.sq && RACE.sq.vis === 'car' ? (v.p > 1 ? '🚀 نيترو!' : '🏎️ صح! تتقدّم') : '✓ صح!'}")
    s = rep(s, "(RACE.sq && RACE.sq.vis === 'foot' ? '❌ ضاعت الكرة' : '✗ خطأ')", "(RACE.sq && RACE.sq.vis === 'foot' ? '❌ ضاعت الكرة' : RACE.sq && RACE.sq.vis === 'car' ? `💥 انزلاق! +${CR_PEN} ثوانٍ` : '✗ خطأ')")
    s = rep(s, "${me >= 0 && mine.go ? `<span class=\"pill2\">${medal(me)} ${me + 1} من ${tot.length}</span>` : ''}</div>`;",
            "${me >= 0 && mine.go && sq.vis !== 'car' ? `<span class=\"pill2\">${medal(me)} ${me + 1} من ${tot.length}</span>` : ''}</div>`;")
    return s

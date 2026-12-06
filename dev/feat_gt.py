"""Car race: GT3-style race cars like the reference picture (closed cockpit, wide arches, big swan-neck rear wing,
carbon splitter and diffuser, mirrors), built as one smooth lofted body (cross-sections swept along the length) with
a painted livery on it: windows, head- and tail-lights, a different two-colour design per car (side band, diagonal
split, racing stripes, two-tone), invented sponsor words and the race number on the doors and roof. Real tyres with
multi-spoke rims sit under the arches; the front wheels steer. No real car brands or sponsor logos.
The circuit gets a catch fence with poles above the outer barrier, like the picture."""

CAR = r"""  // ---- the cars: GT3-style racers with a smooth lofted body, a painted livery, wide arches and a big rear wing
  const carbon = new T3.MeshStandardMaterial({ color: 0x15171c, roughness: .42, metalness: .4 }), tyreM = new T3.MeshStandardMaterial({ color: 0x141414, roughness: .88 }), rimM = new T3.MeshStandardMaterial({ color: 0x24262b, roughness: .25, metalness: .9 });
  const glass = new T3.MeshStandardMaterial({ color: 0x05070a, roughness: .05, metalness: .9 });
  const tyreG = new T3.LatheGeometry([[.27, -.19], [.39, -.19], [.43, -.155], [.445, -.08], [.445, .08], [.43, .155], [.39, .19], [.27, .19]].map(([x, y]) => new T3.Vector2(x, y)), lite ? 14 : 28); tyreG.rotateZ(Math.PI / 2);
  const rimFace = cnv(128, 128, (x, w, h) => { x.fillStyle = '#1d1f24'; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); x.strokeStyle = '#b9bfc9'; x.lineWidth = 7; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; x.beginPath(); x.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12); x.quadraticCurveTo(64 + Math.cos(a + .25) * 40, 64 + Math.sin(a + .25) * 40, 64 + Math.cos(a + .1) * 58, 64 + Math.sin(a + .1) * 58); x.stroke() } x.fillStyle = '#d8dde6'; x.beginPath(); x.arc(64, 64, 12, 0, 7); x.fill(); x.fillStyle = '#e10600'; x.beginPath(); x.arc(64, 64, 5, 0, 7); x.fill() });
  const rimFG = new T3.CircleGeometry(.29, lite ? 12 : 20), rimFM = new T3.MeshStandardMaterial({ map: rimFace, roughness: .3, metalness: .7 });
  const B = (geo, m, x, y, z, g, rx = 0) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = !lite; g.add(o); return o };
  const box = (w, h, d) => new T3.BoxGeometry(w, h, d);
  const blobT = cnv(64, 128, (x, w, h) => { const g = x.createRadialGradient(32, 64, 4, 32, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  // the body: cross-sections along the car (z, bottom, shoulder height, shoulder half-width, top height, top half-width)
  const GT_ST = [[-2.36, .24, .6, .84, .72, .5], [-2.24, .16, .7, .96, .84, .66], [-1.85, .13, .75, 1.0, .89, .72], [-1.35, .13, .77, 1.01, .92, .7], [-.95, .13, .78, .99, 1.02, .6], [-.5, .13, .79, .97, 1.17, .5], [.15, .13, .79, .96, 1.21, .5], [.55, .13, .77, .96, 1.13, .55], [1.02, .13, .73, .98, .86, .7], [1.5, .13, .67, 1.0, .76, .74], [1.95, .14, .56, .97, .63, .7], [2.25, .17, .44, .9, .5, .62], [2.4, .22, .34, .78, .38, .5]];
  const GT_U = [0, .07, .14, .21, .28, .335, .41, .465, .5], GZ0 = -2.4, GZ1 = 2.44, gv = z => (z - GZ0) / (GZ1 - GZ0);
  const gtSec = ([z, y0, hb, wb, top, wt]) => { const sill = .8; return [[0, y0], [sill * .9, y0], [sill, y0 + .1], [wb * .97, hb - .2], [wb, hb - .04], [wb * .96, hb + .02], [wt + (wb - wt) * .3, hb + (top - hb) * .62], [wt * .92, top - .015], [0, top]] };
  const gtBody = (() => {
    const n = lite ? 26 : 56, pos = [], uv = [], idx = [], ring = GT_U.length * 2 - 1, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i <= n; i++) {
      const f = i / n * (GT_ST.length - 1), k = Math.min(GT_ST.length - 2, Math.floor(f)), t = f - k, P = j => GT_ST[clamp(j, 0, GT_ST.length - 1)];
      const st = [0, 1, 2, 3, 4, 5].map(q => cr(P(k - 1)[q], P(k)[q], P(k + 1)[q], P(k + 2)[q], t)), sec = gtSec(st), v = gv(st[0]);
      for (let j = 0; j < ring; j++) { const half = j < GT_U.length ? j : ring - 1 - j, side = j < GT_U.length ? 1 : -1, [px, py] = sec[half]; pos.push(px * side, py, st[0]); uv.push(v, side > 0 ? GT_U[half] : 1 - GT_U[half]) }
      if (i) for (let j = 0; j < ring - 1; j++) { const a = (i - 1) * ring + j, b = i * ring + j; idx.push(a, a + 1, b, a + 1, b + 1, b) }
    }
    // close the nose and tail with simple caps
    const cap = (i, flip) => { const c0 = pos.length / 3, base = i * ring; let cx = 0, cy = 0; for (let j = 0; j < ring; j++) cy += pos[(base + j) * 3 + 1] / ring; pos.push(0, cy, pos[base * 3 + 2]); uv.push(i ? 1 : 0, .25); for (let j = 0; j < ring - 1; j++) flip ? idx.push(c0, base + j + 1, base + j) : idx.push(c0, base + j, base + j + 1) };
    cap(0, false); cap(n, true);
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const archG = new T3.CylinderGeometry(.43, .43, .3, lite ? 10 : 18, 1, true, -Math.PI * .3, Math.PI * .6); archG.rotateZ(Math.PI / 2);
  const wingG = (() => { const sh = new T3.Shape(); sh.moveTo(-.2, 0); sh.quadraticCurveTo(-.05, .07, .2, .02); sh.quadraticCurveTo(0, .02, -.2, 0); const g = new T3.ExtrudeGeometry(sh, { depth: 1.86, bevelEnabled: false, curveSegments: 6 }); g.rotateY(Math.PI / 2); g.translate(-.93, 0, 0); g.computeVertexNormals(); return g })();
  const GT_WORDS = ['BOARDPLUS', 'MATH GP', 'TURBO+', 'SPEEDLAB', 'NITRO', 'GRID ONE', 'APEX', 'PITLANE'];
  function gtLivery(hex, num) {
    const pal = ['#ffd23f', '#ffffff', '#141a33', '#16a34a', '#e10600', '#22d3ee', '#ff7a00', '#a3e635'], c2 = pal.filter(p => p !== hex)[num % 7], dark = '#0b0f14';
    return cnv(1024, 512, (x, w, h) => {
      const U = u => u * h, V = v => v * w;
      x.fillStyle = hex; x.fillRect(0, 0, w, h);
      const style = num % 4; x.fillStyle = c2;
      if (style === 0) { [[.2, .3], [.7, .8]].forEach(([a, b]) => x.fillRect(0, U(a), w, U(b) - U(a))) }                                  // side bands
      else if (style === 1) { x.beginPath(); x.moveTo(V(.42), 0); x.lineTo(V(.62), 0); x.lineTo(V(.38), h); x.lineTo(V(.18), h); x.fill(); x.beginPath(); x.moveTo(V(.75), 0); x.lineTo(w, 0); x.lineTo(w, h); x.lineTo(V(.55), h); x.fill() }   // diagonal split
      else if (style === 2) { x.fillRect(0, U(.455), w, U(.03)); x.fillRect(0, U(.515), w, U(.03)) }                                          // racing stripes
      else { x.fillRect(0, 0, w, U(.2)); x.fillRect(0, U(.8), w, U(.2)); x.fillRect(V(.55), U(.2), V(.45), U(.13)); x.fillRect(V(.55), U(.67), V(.45), U(.13)) }   // two-tone
      // windows: side glass, windscreen, rear screen
      const win = (pts) => { x.beginPath(); pts.forEach(([v, u], i) => i ? x.lineTo(V(v), U(u)) : x.moveTo(V(v), U(u))); x.closePath(); const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0d1219'); gr.addColorStop(.5, '#26313d'); gr.addColorStop(1, '#0d1219'); x.fillStyle = gr; x.fill(); x.strokeStyle = '#05070a'; x.lineWidth = 6; x.stroke() };
      const a = gv(-.82), b = gv(.95), r1 = gv(-.98), r2 = gv(-.55), f1 = gv(.58), f2 = gv(1.02);
      win([[a, .35], [gv(.55), .35], [b, .36], [gv(.4), .44], [gv(-.45), .44]]); win([[a, .65], [gv(.55), .65], [b, .64], [gv(.4), .56], [gv(-.45), .56]]);
      win([[f1, .44], [f2, .41], [f2, .59], [f1, .56]]); win([[r1, .43], [r2, .45], [r2, .55], [r1, .57]]);
      // lights
      [[.39, .46], [.54, .61]].forEach(([u0, u1]) => { x.fillStyle = '#20242b'; x.beginPath(); x.ellipse(V(.935), U((u0 + u1) / 2), V(.032), U((u1 - u0) / 2 + .006), 0, 0, 7); x.fill(); x.fillStyle = '#f4f7fb'; x.beginPath(); x.ellipse(V(.937), U((u0 + u1) / 2), V(.026), U((u1 - u0) / 2), 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(V(.945), U((u0 + u1) / 2), 7, 0, 7); x.fill() });
      x.fillStyle = '#ff2030'; x.fillRect(V(.0), U(.3), V(.04), U(.13)); x.fillRect(V(.0), U(.57), V(.04), U(.13)); x.fillStyle = '#7a0a10'; x.fillRect(V(.0), U(.43), V(.03), U(.14));
      // number roundels on the doors and roof, sponsor words on the sides and bonnet
      const round = (v, u, r, rot) => { x.save(); x.translate(V(v), U(u)); x.rotate(rot); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.fillStyle = '#111'; x.font = `900 ${r * 1.25}px 'Arial Black', Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(num), 0, r * .08); x.restore() };
      round(gv(.1), .25, 34, Math.PI); round(gv(.1), .75, 34, 0); round(gv(-.1), .5, 40, Math.PI / 2);
      const word = (t, v, u, sz, rot, col) => { x.save(); x.translate(V(v), U(u)); x.rotate(rot); x.fillStyle = col; x.font = `900 ${sz}px 'Arial Black', Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 0, 0); x.restore() };
      const wcol = ['#ffffff', '#ffd23f', '#a3e635', '#c0c7d1'].includes(hex) ? '#141a33' : '#ffffff';
      word(GT_WORDS[num % GT_WORDS.length], gv(-1.25), .2, 34, Math.PI, wcol); word(GT_WORDS[num % GT_WORDS.length], gv(-1.25), .8, 34, 0, wcol);
      word(GT_WORDS[(num + 3) % GT_WORDS.length], gv(1.75), .5, 30, Math.PI / 2, wcol);
      x.fillStyle = dark; x.fillRect(0, 0, w, U(.035)); x.fillRect(0, U(.965), w, U(.035));
    });
  }
  function makeCar(hex, num) {
    const g = new T3.Group(), body = new T3.Group(); g.add(body);
    const liv = gtLivery(hex, num);
    const paint = lite ? new T3.MeshStandardMaterial({ map: liv, roughness: .3, metalness: .35 }) : new T3.MeshPhysicalMaterial({ map: liv, roughness: .3, metalness: .4, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.25 });
    paint.side = T3.DoubleSide; const shell = new T3.Mesh(gtBody, paint); shell.castShadow = !lite; body.add(shell);
    const archM = paint.clone(); archM.map = null; archM.color = col(hex);
    // wheel arches, sills, splitter, diffuser
    [[1.5, 1], [-1.36, 1.04]].forEach(([z, s]) => [-1, 1].forEach(k => { const a = new T3.Mesh(archG, archM); a.position.set(k * .87, .36, z); a.scale.set(1, s, s); a.castShadow = !lite; body.add(a) }));
    [-1, 1].forEach(k => B(box(.14, .16, 1.9), carbon, k * .86, .2, .07, body));
    B(box(1.7, .035, .3), carbon, 0, .13, 2.34, body); B(box(1.5, .04, .34), carbon, 0, .17, -2.3, body, .22);
    [-.4, -.13, .13, .4].forEach(dx => B(box(.025, .12, .3), carbon, dx, .2, -2.28, body));
    // rear wing on swan-neck pillars, endplates
    const wing = new T3.Mesh(wingG, carbon); wing.position.set(0, 1.36, -2.06); wing.castShadow = !lite; body.add(wing);
    [-1, 1].forEach(k => { B(box(.03, .24, .42), archM, k * .94, 1.36, -2.06, body); const p = B(box(.04, .5, .08), carbon, k * .32, 1.12, -2.0, body); p.rotation.x = .3 });
    // mirrors and the aerial
    [-1, 1].forEach(k => { B(box(.18, .09, .07), archM, k * .96, .94, .72, body); B(box(.12, .03, .03), carbon, k * .88, .93, .76, body) });
    B(box(.015, .28, .015), carbon, .25, 1.33, -.35, body);
    const brake = new T3.Mesh(box(.5, .05, .03), new T3.MeshBasicMaterial({ color: 0x400000 })); brake.position.set(0, .93, -2.33); body.add(brake);
    // wheels: tyre + rim face; fronts steer
    const wheels = [], steer = [];
    [[-1, 1.5, .8, .78], [1, 1.5, .8, .78], [-1, -1.36, .82, .86], [1, -1.36, .82, .86]].forEach(([k, z, s, wd], wi) => {
      const st = new T3.Group(), sp = new T3.Group(); st.position.set(k * .86, .445 * s, z); st.add(sp); body.add(st);
      const t = new T3.Mesh(tyreG, tyreM); t.scale.set(wd, s, s); t.castShadow = !lite; sp.add(t);
      const rf = new T3.Mesh(rimFG, rimFM); rf.rotation.y = k * Math.PI / 2; rf.position.x = k * .19 * wd; rf.scale.setScalar(s); sp.add(rf);
      wheels.push(sp); if (wi < 2) steer.push(st);
    });
    const flame = new T3.Mesh(new T3.ConeGeometry(.12, 1.1, 10), new T3.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, opacity: .9, depthWrite: false, blending: T3.AdditiveBlending })); flame.rotation.x = -Math.PI / 2; flame.position.set(.55, .3, -2.9); flame.visible = false; body.add(flame);
    if (lite) { const sh = new T3.Mesh(new T3.PlaneGeometry(2.4, 5.2), new T3.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; g.add(sh) }
    scene.add(g); return { g, body, wheels, steer, flame, brake };
  }
"""

FENCE = r"""  // catch fence with poles above the outer barrier
  { const o = outS * (W / 2 + 9.6), pos = [], uv = [], idx = []; S.forEach((s, i) => { const x = s.p.x + s.n.x * o, z = s.p.z + s.n.z * o; pos.push(x, 1.3, z, x, 4.6, z); uv.push(s.d / 3, 0, s.d / 3, 1); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1) } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const mesh = rep(cnv(64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(70,74,80,.85)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h); x.moveTo(w, 0); x.lineTo(0, h); x.stroke(); x.fillStyle = 'rgba(70,74,80,.9)'; x.fillRect(0, 0, w, 3) }));
    const m = new T3.Mesh(g, new T3.MeshStandardMaterial({ map: mesh, transparent: true, alphaTest: .25, side: T3.DoubleSide, roughness: .6, metalness: .5, depthWrite: false })); scene.add(m);
    const poleG = new T3.CylinderGeometry(.06, .07, 4.8, 6), poleM = new T3.MeshStandardMaterial({ color: 0x8a9099, roughness: .5, metalness: .6 }), np = Math.floor(S.length / (lite ? 6 : 3));
    const poles = new T3.InstancedMesh(poleG, poleM, np), M = new T3.Matrix4(); for (let j = 0; j < np; j++) { const s = S[Math.floor(j * S.length / np)]; M.makeTranslation(s.p.x + s.n.x * o, 2.4, s.p.z + s.n.z * o); poles.setMatrixAt(j, M) } scene.add(poles) }
"""


def apply(s, rep):
    i = s.index("  // ---- the cars: open-wheel racers with rounded bodywork")
    j = s.index("    scene.add(g); return { g, body, wheels, steer, flame, brake };\n  }\n", i) + len("    scene.add(g); return { g, body, wheels, steer, flame, brake };\n  }\n")
    s = s[:i] + CAR + s[j:]
    s = rep(s, "  const grassT = tex('grass.jpg'); grassT.repeat.set(150, 150);", FENCE + "  const grassT = tex('grass.jpg'); grassT.repeat.set(150, 150);")
    s = rep(s, "else if (mode === 'onboard') { V3.set(gp.x - fx * .35, 1.42, gp.z - fz * .35);", "else if (mode === 'onboard') { V3.set(gp.x - fx * .3, 1.38, gp.z - fz * .3);")
    k = s.index("    cam.position.copy(camPos); cam.lookAt(camLook);", s.index("function gtLivery(hex, num)"))
    s = s[:k] + "    cam.position.copy(camPos); cam.lookAt(camLook); if (window.__CRDBG) window.__CRDBG(cam, C, T3);" + s[k + len("    cam.position.copy(camPos); cam.lookAt(camLook);"):]
    return s

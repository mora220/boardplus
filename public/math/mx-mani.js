/* BoardPlus: free pieces (like Polypad) — no tray and no window: the pieces stand on the board itself and one object holds them.
   Base-ten blocks, algebra tiles, fraction bars and circles, ± counters, number rods, money, pattern blocks, tangram, girih tiles
   and the coordinate plane. Pieces are o.d.items = [{ t, x, y, a, f, n, v }], local to the frame, scaled by d.zm; the frame
   always hugs the pieces. While nobody has moved a piece by hand (d.tidy !== 0) new pieces arrange themselves. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.MANI) return;
  const R = MX.R, SZ = MX.SZ, U = MX.U, { fr, alpha, clamp, INK, SANS, TAU } = MX.U, LIVE = MX.LIVE;
  const say = (m, r) => { try { toast(m, r) } catch (e) { } };
  const rnd = n => Math.floor(Math.random() * n), r3 = v => Math.round(v * 10) / 10;

  /* ---------- piece shapes (polygons around the centre, before rotation) ---------- */
  const DU = 24, AS = 40, AX = 118, PS = 58, TL = 250;
  const reg = (n, s) => { const R0 = s / (2 * Math.sin(Math.PI / n)); return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + Math.PI / n + i * TAU / n; return [Math.cos(a) * R0, Math.sin(a) * R0] }) };
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const cen = P => { const c = P.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map(v => v / P.length); return P.map(p => [p[0] - c[0], p[1] - c[1]]) };
  const h3 = Math.sqrt(3) / 2, q2 = Math.SQRT2;
  const SHAPE = {
    u: rect(DU, DU), r: rect(DU, DU * 10), f: rect(DU * 10, DU * 10), k: [[-140, -76], [-76, -140], [140, -140], [140, 76], [76, 140], [-140, 140]],
    a1: rect(AS, AS), ax: rect(AS, AX), ax2: rect(AX, AX),
    hex: reg(6, PS), tri: cen([[0, 0], [PS, 0], [PS / 2, -PS * h3]]), sq: rect(PS, PS), trap: cen([[0, 0], [2 * PS, 0], [1.5 * PS, -PS * h3], [.5 * PS, -PS * h3]]),
    rh: cen([[0, 0], [PS, 0], [1.5 * PS, -PS * h3], [.5 * PS, -PS * h3]]), th: cen([[0, 0], [PS, 0], [PS + PS * Math.cos(Math.PI / 6), -PS / 2], [PS * Math.cos(Math.PI / 6), -PS / 2]]),
    tL: cen([[0, 0], [TL / q2, 0], [0, -TL / q2]]), tM: cen([[0, 0], [TL / 2, 0], [0, -TL / 2]]), tS: cen([[0, 0], [TL / (2 * q2), 0], [0, -TL / (2 * q2)]]),
    tQ: rect(TL / (2 * q2), TL / (2 * q2)), tP: cen([[0, 0], [TL / 2, 0], [TL / 2 + TL / 4, -TL / 4], [TL / 4, -TL / 4]])
  };
  const COL = { u: '#f2a33a', r: '#2f9e6a', f: '#2f5bd3', k: '#7b3fc4', a1: '#f5c542', ax: '#3fb27f', ax2: '#3d7be0', hex: '#f5c542', tri: '#43b05c', sq: '#f08a24', trap: '#e0463a', rh: '#3d7be0', th: '#d9c39a', tL: '#e0463a', tL2: '#3d7be0', tM: '#7b3fc4', tS: '#f08a24', tS2: '#43b05c', tQ: '#f5c542', tP: '#1fb5c9' };
  const NAME = { u: 'آحاد', r: 'عشرة', f: 'مئة', k: 'ألف', a1: '١', ax: 'x', ax2: 'x²', hex: 'سداسي', tri: 'مثلث', sq: 'مربع', trap: 'شبه منحرف', rh: 'معين', th: 'معين رفيع', tL: 'مثلث كبير', tM: 'مثلث متوسط', tS: 'مثلث صغير', tQ: 'مربع', tP: 'متوازي أضلاع' };
  /* fraction bars and circles, ± counters, number rods, money, girih tiles */
  const FW = 720, FH = 54, FR = 128, RU = 36, GE = 74, D2 = Math.PI / 180;
  const FC = { 1: '#8a94ab', 2: '#e0463a', 3: '#f08a24', 4: '#e6b325', 5: '#43b05c', 6: '#1fa39a', 8: '#3d7be0', 9: '#5b57d6', 10: '#7b3fc4', 12: '#c13f94' };
  const RODC = ['', '#f2efe6', '#e0463a', '#9ccc3c', '#a24fc4', '#f5c542', '#2f9e6a', '#2b2f38', '#8a5a34', '#3d7be0', '#f08a24'];
  const turn = angs => { const P = [[0, 0]]; let a = 0; for (let i = 0; i < angs.length - 1; i++) { const q = P[P.length - 1]; P.push([q[0] + GE * Math.cos(a), q[1] + GE * Math.sin(a)]); a += (180 - angs[i + 1]) * D2 } return cen2(P) };
  const cen2 = P => { let A = 0, x = 0, y = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], k = p[0] * q[1] - q[0] * p[1]; A += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k }); return P.map(p => [p[0] - x / (3 * A), p[1] - y / (3 * A)]) };
  const GIR = { gd: Array(10).fill(144), gp: Array(5).fill(108), gh: [72, 144, 144, 72, 144, 144], gb: [72, 72, 216, 72, 72, 216], gr: [72, 108, 72, 108] };
  Object.keys(GIR).forEach(k => { SHAPE[k] = turn(GIR[k]) });
  const ring = (R0, n) => Array.from({ length: n }, (_, i) => [Math.cos(i * TAU / n) * R0, Math.sin(i * TAU / n) * R0]);
  SHAPE.ct = ring(26, 24);
  const MON = {
    sar: ['السعودية', 'ريال', [500, 200, 100, 50, 20, 10, 5], [2, 1, .5, .25]], egp: ['مصر', 'جنيه', [200, 100, 50, 20, 10, 5], [1, .5, .25]], aed: ['الإمارات', 'درهم', [500, 200, 100, 50, 20, 10, 5], [1, .5, .25]],
    kwd: ['الكويت', 'دينار', [20, 10, 5, 1, .5, .25], [.1, .05, .02]], qar: ['قطر', 'ريال', [500, 200, 100, 50, 10, 5, 1], [.5, .25]], omr: ['عُمان', 'ريال', [50, 20, 10, 5, 1, .5], [.1, .05]], bhd: ['البحرين', 'دينار', [20, 10, 5, 1, .5], [.1, .05]],
    jod: ['الأردن', 'دينار', [50, 20, 10, 5, 1], [.5, .25, .1]], mad: ['المغرب', 'درهم', [200, 100, 50, 20], [10, 5, 2, 1, .5]], dzd: ['الجزائر', 'دينار', [2000, 1000, 500], [200, 100, 50, 20, 10]], tnd: ['تونس', 'دينار', [50, 20, 10, 5], [2, 1, .5, .1]]
  };
  const NC = ['#3d7be0', '#e0463a', '#43b05c', '#a24fc4', '#f08a24', '#1fa39a', '#c13f94'];
  const noteCol = v => NC[[500, 200, 100, 50, 20, 10, 5, 1, 2000, 1000, .5, .25].indexOf(v) % NC.length] || NC[0];
  const SC = new Map();
  const shapeOf = it => {
    if (SHAPE[it.t]) return SHAPE[it.t]; const k = it.t + ':' + (it.v || 1); let q = SC.get(k); if (q) return q;
    if (it.t === 'fb') q = rect(FW / it.v, FH); else if (it.t === 'rd') q = rect(RU * it.v, RU); else if (it.t === 'mn') q = rect(168, 80); else if (it.t === 'mc') q = ring(it.v >= 1 ? 32 : 27, 24);
    else if (it.t === 'fc') { const n = it.v, st = Math.max(2, Math.round(48 / n)); q = [[0, 0]]; for (let i = 0; i <= st; i++) { const a = -Math.PI / 2 + i / st * TAU / n; q.push([Math.cos(a) * FR, Math.sin(a) * FR]) } if (n === 1) q.shift() }
    else q = SHAPE[it.t.replace(/2$/, '')] || rect(30, 30);
    SC.set(k, q); return q;
  };
  MX.maniPoly = it => { const a = (it.a || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), f = it.f ? -1 : 1; return shapeOf(it).map(([x, y]) => { x *= f; return [it.x + x * ca - y * sa, it.y + x * sa + y * ca] }) };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c };

  /* ---------- totals ---------- */
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  function frSum(items) { let n = 0, d = 1; items.forEach(it => { if (!it.v) return; n = n * it.v + d; d *= it.v; const g = gcd(n, d); n /= g; d /= g }); return [n, d] }
  const frTxt = ([n, d]) => d === 1 ? String(n) : n > d ? `${Math.floor(n / d)} ${n % d}/${d}` : `${n}/${d}`;
  const ctVal = items => items.reduce((a, it) => { a[it.n ? 1 : 0]++; return a }, [0, 0]);
  /* the counted noun in correct Arabic: ٥ ريالات، ١٤٤ ريالًا، ١٠٠ ريال */
  const NOUN = { 'ريال': ['ريالات', 'ريالًا'], 'جنيه': ['جنيهات', 'جنيهًا'], 'درهم': ['دراهم', 'درهمًا'], 'دينار': ['دنانير', 'دينارًا'] };
  MX.unit = (n, u) => { const r = n % 100; return n % 1 ? u : r >= 3 && r <= 10 ? NOUN[u][0] : r >= 11 ? NOUN[u][1] : u };
  const sumV = items => Math.round(items.reduce((s, it) => s + (it.v || 0), 0) * 1000) / 1000;
  const dnVal = items => items.reduce((s, it) => s + ({ u: 1, r: 10, f: 100, k: 1000 }[it.t] || 0), 0);
  function algExpr(items) {
    const c = { ax2: 0, ax: 0, a1: 0 }; items.forEach(it => { if (it.t in c) c[it.t] += it.n ? -1 : 1 });
    const parts = []; [['ax2', 'x^2'], ['ax', 'x'], ['a1', '']].forEach(([k, s]) => { const v = c[k]; if (!v) return; const abs = Math.abs(v), t = (abs === 1 && s ? '' : abs) + s; parts.push((v < 0 ? (parts.length ? ' − ' : '−') : (parts.length ? ' + ' : '')) + t) });
    return parts.join('') || '0';
  }

  /* ---------- drawing ---------- */
  function cube(c, x, y, s, col) { const k = s * .28; c.fillStyle = col; c.fillRect(x, y + k, s, s); c.fillStyle = alpha('#ffffff', .35); c.beginPath(); c.moveTo(x, y + k); c.lineTo(x + k, y); c.lineTo(x + s + k, y); c.lineTo(x + s, y + k); c.closePath(); c.fill(); c.fillStyle = alpha('#000000', .2); c.beginPath(); c.moveTo(x + s, y + k); c.lineTo(x + s + k, y); c.lineTo(x + s + k, y + s); c.lineTo(x + s, y + s + k); c.closePath(); c.fill() }
  function strap(c, P) {                       // the interlacing lines of girih tiles: from every edge's middle, two rays at 54°
    const n = P.length, m = P.map((p, i) => { const q = P[(i + 1) % n]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }), sg = P.reduce((a, p, i) => { const q = P[(i + 1) % n]; return a + p[0] * q[1] - q[0] * p[1] }, 0) > 0 ? 1 : -1, rays = [];
    P.forEach((p, i) => { const q = P[(i + 1) % n], e = Math.atan2(q[1] - p[1], q[0] - p[0]); rays.push({ i, s: 1, a: e + sg * 54 * D2, o: m[i] }, { i, s: -1, a: e + sg * 126 * D2, o: m[i] }) });
    const X = (u, v) => { const dx = Math.cos(u.a), dy = Math.sin(u.a), ex = Math.cos(v.a), ey = Math.sin(v.a), D = dx * ey - dy * ex; if (Math.abs(D) < 1e-6) { const wx = v.o[0] - u.o[0], wy = v.o[1] - u.o[1], q = Math.hypot(wx, wy); return q > 1 && (wx * dx + wy * dy) / q > .9999 && dx * ex + dy * ey < -.9999 ? [q, [u.o[0] + wx / 2, u.o[1] + wy / 2]] : null } const t = ((v.o[0] - u.o[0]) * ey - (v.o[1] - u.o[1]) * ex) / D, w = ((v.o[0] - u.o[0]) * dy - (v.o[1] - u.o[1]) * dx) / D; return t > .5 && w > .5 ? [t + w, [u.o[0] + dx * t, u.o[1] + dy * t]] : null };
    const L = []; rays.forEach((u, a) => rays.forEach((v, b) => { if (b <= a || u.i === v.i) return; const q = X(u, v); if (q && Math.abs(q[0]) < GE * 3 && inPoly(P, q[1][0], q[1][1])) L.push([q[0], u, v, q[1]]) })); L.sort((a, b) => a[0] - b[0]); const done = new Set();
    c.beginPath(); L.forEach(([, u, v, q]) => { if (done.has(u) || done.has(v)) return; done.add(u); done.add(v); c.moveTo(u.o[0], u.o[1]); c.lineTo(q[0], q[1]); c.lineTo(v.o[0], v.o[1]) }); c.stroke();
  }
  function special(c, it, sel, X, Y, d) {
    const P = MX.maniPoly(it).map(([x, y]) => [X + x, Y + y]), path = () => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath() };
    const cx = X + it.x, cy = Y + it.y, a = (it.a || 0) * D2, edge = sel ? '#e07b16' : 'rgba(0,0,0,.42)';
    c.save(); c.lineJoin = 'round';
    if (it.t === 'fb' || it.t === 'fc') { path(); c.fillStyle = FC[it.v] || '#8a94ab'; c.fill(); c.strokeStyle = sel ? '#e07b16' : '#fff'; c.lineWidth = sel ? 4 : 2.5; c.stroke(); if (sel) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke() }
      let lx = cx, ly = cy; if (it.t === 'fc' && it.v > 1) { const m = a - Math.PI / 2 + Math.PI / it.v, q = FR * (it.v > 8 ? .74 : it.v > 2 ? .62 : .45); lx = cx + Math.cos(m) * q; ly = cy + Math.sin(m) * q }
      if (d.lb !== 0) U.fm(c, it.v === 1 ? '1' : '1/' + it.v, lx, ly, it.t === 'fc' ? (it.v > 8 ? 22 : 30) : 33, '#fff') }
    else if (it.t === 'ct') { path(); c.fillStyle = it.n ? '#e0463a' : '#f5c542'; c.fill(); c.strokeStyle = sel ? '#e07b16' : it.n ? '#a92a20' : '#c4951a'; c.lineWidth = sel ? 5 : 3; c.stroke(); c.strokeStyle = it.n ? '#fff' : '#5b4300'; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 9, cy); c.lineTo(cx + 9, cy); if (!it.n) { c.moveTo(cx, cy - 9); c.lineTo(cx, cy + 9) } c.stroke() }
    else if (it.t === 'rd') { path(); c.fillStyle = RODC[it.v]; c.fill(); c.strokeStyle = edge; c.lineWidth = sel ? 4 : 2; c.stroke(); c.translate(cx, cy); c.rotate(a); c.strokeStyle = it.v === 1 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.35)'; c.lineWidth = 1; if (d.tk !== 0) for (let i = 1; i < it.v; i++) { c.beginPath(); c.moveTo((i - it.v / 2) * RU, -RU / 2 + 3); c.lineTo((i - it.v / 2) * RU, RU / 2 - 3); c.stroke() } if (d.lb !== 0) { c.rotate(-a); c.font = `800 20px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.fillStyle = it.v === 1 || it.v === 5 || it.v === 3 ? '#3b3320' : '#fff'; c.fillText(MX.dig(it.v), 0, 1) } }
    else if (it.t === 'mn') { const nm = MON[d.cur || 'sar'][1], cl = noteCol(it.v); c.translate(cx, cy); c.rotate(a); c.beginPath(); c.roundRect ? c.roundRect(-84, -40, 168, 80, 9) : c.rect(-84, -40, 168, 80); c.fillStyle = '#fff'; c.fill(); c.fillStyle = alpha(cl, .3); c.fill(); c.strokeStyle = sel ? '#e07b16' : cl; c.lineWidth = sel ? 5 : 3; c.stroke(); c.strokeStyle = alpha(cl, .55); c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(-76, -32, 152, 64, 6) : c.rect(-76, -32, 152, 64); c.stroke(); c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 8; c.moveTo(Math.cos(q) * 25, Math.sin(q) * 25); c.lineTo(-Math.cos(q) * 25, -Math.sin(q) * 25) } c.globalAlpha = .4; c.stroke(); c.globalAlpha = 1;
      c.fillStyle = '#1d2640'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 30px ${SANS}`; c.fillText(MX.dig(it.v), 0, -6); c.font = `700 14px ${SANS}`; c.fillText(nm, 0, 20); c.font = `800 13px ${SANS}`; c.fillStyle = cl; c.fillText(MX.dig(it.v), -60, -20); c.fillText(MX.dig(it.v), 60, 20) }
    else if (it.t === 'mc') { const nm = MON[d.cur || 'sar'][1], R0 = it.v >= 1 ? 32 : 27; c.beginPath(); c.arc(cx, cy, R0, 0, TAU); c.fillStyle = it.v >= 1 ? '#e9c25a' : '#cfd5df'; c.fill(); c.strokeStyle = sel ? '#e07b16' : it.v >= 1 ? '#a87d17' : '#8790a3'; c.lineWidth = sel ? 5 : 3; c.stroke(); c.beginPath(); c.arc(cx, cy, R0 - 6, 0, TAU); c.lineWidth = 1.2; c.stroke(); c.fillStyle = '#2b2410'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${it.v >= 1 ? 21 : 15}px ${SANS}`; c.fillText(MX.dig(it.v), cx, cy - 4); c.font = `700 10.5px ${SANS}`; c.fillText(nm, cx, cy + 13) }
    else { const G0 = { gd: '#12a5b0', gp: '#e6b325', gh: '#1f4f9d', gb: '#c8553d', gr: '#2f9e6a' }; path(); if (d.st !== 2) { c.fillStyle = d.st === 1 ? '#f8f3e6' : G0[it.t]; c.fill() } c.save(); c.clip(); c.lineCap = 'round'; c.strokeStyle = d.st === 1 ? '#12305e' : d.st === 2 ? '#8a5a12' : '#fff'; c.lineWidth = 7; strap(c, P); c.strokeStyle = d.st === 1 ? '#e6b325' : d.st === 2 ? '#e6b325' : G0[it.t]; c.lineWidth = 2.2; strap(c, P); c.restore(); if (d.st !== 1 && d.st !== 2 || sel) { path(); c.strokeStyle = sel ? '#e07b16' : 'rgba(255,255,255,.75)'; c.lineWidth = sel ? 4 : 1.4; c.stroke() } }
    c.restore();
  }
  const SPEC = new Set(['fb', 'fc', 'ct', 'rd', 'mn', 'mc', 'gd', 'gp', 'gh', 'gb', 'gr']);
  function piece(c, it, sel, X, Y, d) {
    if (SPEC.has(it.t)) return special(c, it, sel, X, Y, d || {});
    if (it.t === 'k') { const S = 216, q = 64, x = X + it.x - 140, y = Y + it.y - 76, u = S / 10, v = q / 10, col = COL.k, F = (pts, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill() };
      c.save(); F([[x, y], [x + S, y], [x + S, y + S], [x, y + S]], col); F([[x, y], [x + q, y - q], [x + S + q, y - q], [x + S, y]], '#9a63dc'); F([[x + S, y], [x + S + q, y - q], [x + S + q, y + S - q], [x + S, y + S]], '#5d2c9b'); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.beginPath();
      for (let i = 0; i <= 10; i++) { c.moveTo(x + i * u, y + S); c.lineTo(x + i * u, y); c.lineTo(x + i * u + q, y - q); c.moveTo(x, y + i * u); c.lineTo(x + S, y + i * u); c.lineTo(x + S + q, y + i * u - q); c.moveTo(x + i * v, y - i * v); c.lineTo(x + S + i * v, y - i * v); c.lineTo(x + S + i * v, y + S - i * v) } c.stroke(); c.restore(); return }
    const P = MX.maniPoly(it).map(([x, y]) => [X + x, Y + y]), col = it.n ? '#e0463a' : (COL[it.t] || '#888');
    c.save(); c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    c.fillStyle = col; c.fill(); c.lineJoin = 'round';
    c.lineWidth = 2; c.strokeStyle = alpha('#10204a', .38); c.stroke();
    if (it.t === 'r' || it.t === 'f' || it.t === 'k') {          // the unit grid on base-ten blocks
      c.clip(); c.strokeStyle = alpha('#ffffff', .55); c.lineWidth = 1; const a = (it.a || 0) * Math.PI / 180;
      c.translate(X + it.x, Y + it.y); c.rotate(a); const w = it.t === 'r' ? DU : DU * 10, h = DU * 10;
      for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(-w / 2, -h / 2 + i * DU); c.lineTo(w / 2, -h / 2 + i * DU); c.stroke(); if (it.t !== 'r') { c.beginPath(); c.moveTo(-w / 2 + i * DU, -h / 2); c.lineTo(-w / 2 + i * DU, h / 2); c.stroke() } }
    }
    c.restore();
    if (it.t[0] === 'a') { const lb = (it.n ? '−' : '') + { ax2: 'x^2', ax: 'x', a1: '1' }[it.t]; c.save(); c.translate(X + it.x, Y + it.y); c.rotate((it.a || 0) * Math.PI / 180); U.fm(c, lb, 0, 0, it.t === 'a1' ? 20 : 27, '#fff'); c.restore() }
  }
  function sumTxt(d) {
    const set = d.set, items = d.items || []; if (set === 'dn') return MX.dig(dnVal(items)); if (set === 'mn') { const v = sumV(items); return MX.dig(v) + ' ' + MX.unit(v, MON[d.cur || 'sar'][1]) } if (set === 'at') return algExpr(items);
    if (set === 'rd') { const L = items.map(q => q.v); return (L.length > 1 && L.length < 8 ? L.join(' + ') + ' = ' : '') + sumV(items) } if (set === 'ct') { const [p, n] = ctVal(items); return p && n ? `${p} + (-${n}) = ${p - n}` : String(p - n) }
    if (set === 'fb' || set === 'fc') return items.length ? (items.length > 1 && items.length < 8 ? items.map(q => q.v === 1 ? '1' : '1/' + q.v).join(' + ') + ' = ' : '') + frTxt(frSum(items)) : '0'; return '';
  }
  const SH = 62;                               // room for the written total under the pieces
  R.mani = function (c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, Hh = y1 - y0, set = d.set || 'dn', items = d.items || [], z = d.zm || 1;
    if (set === 'cp') { c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#d3dbea'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(x0, y0, W, Hh, 16) : c.rect(x0, y0, W, Hh); c.fill(); c.stroke(); c.clip(); drawPlane(c, Object.assign({}, s, { p: [x0, y0, x1, y1] }), x0, y0, W, Hh); c.restore(); return }
    c.save(); c.translate(x0, y0); c.scale(z, z);
    if (set === 'fb' && d.one !== 0 && items.length && d.tidy !== 0) { c.strokeStyle = '#c3cde2'; c.lineWidth = 2; c.setLineDash([7, 7]); const X = MX.nt === 'ar' ? W / z - FW : 0; c.beginPath(); c.moveTo(X, -8); c.lineTo(X, (Hh - (d.sum ? SH * z : 0)) / z + 8); c.moveTo(X + FW, -8); c.lineTo(X + FW, (Hh - (d.sum ? SH * z : 0)) / z + 8); c.stroke(); c.setLineDash([]) }
    items.forEach(it => piece(c, it, false, 0, 0, d));
    if (!items.length) { c.strokeStyle = '#c3cde2'; c.lineWidth = 2; c.setLineDash([8, 8]); c.beginPath(); c.roundRect ? c.roundRect(0, 0, W / z, Hh / z, 14) : c.rect(0, 0, W / z, Hh / z); c.stroke(); c.setLineDash([]) }
    else if (d.sum) { const t = d.sum === 2 ? '"؟"' : sumTxt(d); if (set === 'mn') { c.font = `800 32px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = INK; c.fillText(d.sum === 2 ? '؟' : t, W / z / 2, Hh / z - SH / 2 + 8) } else U.fm(c, t, W / z / 2, Hh / z - SH / 2 + 8, 34, INK) }
    c.restore();
  };
  MX.HUG.mani = (s, f) => { const d = s.d || {}; if (d.set === 'cp' || !(d.items || []).length) return null; const b = all(d.items), z = d.zm || 1; return [f[0] + b[0] * z - 6, f[1] + b[1] * z - 6, f[0] + b[2] * z + 6, f[1] + b[3] * z + 6] };
  function planeGeo(d, W, Hh) { const N = clamp(d.R | 0 || 6, 3, 15), m = 46, sc = Math.min(W - 2 * m, Hh - 2 * m) / (2 * N), cx = W / 2, cy = Hh / 2; return { N, sc, cx, cy } }
  function drawPlane(c, s, x0, y0, W, Hh) {
    const d = s.d || {}, g = planeGeo(d, W, Hh), X = v => x0 + g.cx + v * g.sc, Y = v => y0 + g.cy - v * g.sc, pts = d.items || [];
    c.lineWidth = 1; for (let i = -g.N; i <= g.N; i++) { c.strokeStyle = i ? '#e3e8f3' : '#1d2640'; c.lineWidth = i ? 1 : 2.5; c.beginPath(); c.moveTo(X(i), Y(-g.N)); c.lineTo(X(i), Y(g.N)); c.stroke(); c.beginPath(); c.moveTo(X(-g.N), Y(i)); c.lineTo(X(g.N), Y(i)); c.stroke() }
    const tz = clamp(g.sc * .46, 13, 20); c.font = `600 ${tz}px ${SANS}`; c.fillStyle = '#5f6b84'; c.textAlign = 'center'; c.textBaseline = 'top'; c.direction = 'ltr';
    for (let i = -g.N; i <= g.N; i++) if (i) { c.fillText(MX.sgn('\u202D' + MX.dig(i) + '\u202C'), X(i), Y(0) + 4); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(MX.sgn('\u202D' + MX.dig(i) + '\u202C'), X(0) - 5, Y(i)); c.textAlign = 'center'; c.textBaseline = 'top' }
    c.font = `800 18px ${SANS}`; c.fillStyle = '#1d2640'; U.fm(c, 'x', X(g.N) + 28, Y(0) - 4, 24, '#1d2640'); U.fm(c, 'y', X(0), Y(g.N) - 28, 24, '#1d2640');
    if (d.join && pts.length > 1) { c.strokeStyle = '#2f5bd3'; c.lineWidth = 3; c.fillStyle = alpha('#2f5bd3', .12); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))); if (pts.length > 2) { c.closePath(); c.fill() } c.stroke() }
    pts.forEach((p, i) => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]; c.fillStyle = '#e0242f'; c.beginPath(); c.arc(X(p.x), Y(p.y), 9, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      if (d.lb !== 0) U.fm(c, `${L}(${p.x}, ${p.y})`, X(p.x) + 10, Y(p.y) - 16, 19, '#1d2640', 'l') });
  }
  SZ.mani = d => { if (d.set === 'cp') return [720, 720]; const b = (d.items || []).length ? all(d.items) : [0, 0, 220, 120], z = d.zm || 1; return [(b[2] - b[0]) * z, (b[3] - b[1]) * z + (d.sum ? SH * z : 0)] };
  MX.kinds.mani = { label: 'قطع حرة' };

  /* ---------- palette & insertion ---------- */
  const SETS = {
    dn: { title: 'قطع دينز', add: ['u', 'r', 'f', 'k'] },
    at: { title: 'القطع الجبرية', add: ['ax2', 'ax', 'a1', 'ax2-', 'ax-', 'a1-'] },
    pb: { title: 'أشكال الأنماط', add: ['hex', 'trap', 'rh', 'tri', 'sq', 'th'] },
    tg: { title: 'التانجرام', add: [] },
    cp: { title: 'المستوى الإحداثي', add: [] },
    fb: { title: 'قطع الكسور', add: [1, 2, 3, 4, 5, 6, 8, 10, 12].map(v => 'fb.' + v) }, fc: { title: 'دائرة الكسور', add: [1, 2, 3, 4, 5, 6, 8, 10, 12].map(v => 'fc.' + v) },
    ct: { title: 'عدّادات موجب وسالب', add: ['ct', 'ct-'] }, rd: { title: 'قضبان الأعداد', add: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => 'rd.' + v) },
    mn: { title: 'النقود', add: [] }, gi: { title: 'بلاط إسلامي', add: ['gd', 'gp', 'gh', 'gb', 'gr'] }
  };
  const mk = (k, p) => { const q = k.replace(/-$/, ''), j = q.indexOf('.'), t = j < 0 ? q : q.slice(0, j), v = j < 0 ? '' : q.slice(j + 1), o = { t, x: p.x, y: p.y, a: 0 }; if (v) o.v = +v; if (/-$/.test(k)) o.n = 1; return o };
  const STEP = (set, it) => set === 'tg' ? 45 : set === 'gi' ? 36 : set === 'fc' ? 360 / it.v : ['fb', 'rd', 'dn', 'at', 'mn'].includes(set) ? 90 : 30;
  /* a decagon with ten pentagons around it: the classic opening of a girih pattern */
  function rosette(X, Y) {
    const D = SHAPE.gd, out = [{ t: 'gd', x: X, y: Y, a: 0 }], ap = GE / (2 * Math.tan(Math.PI / 10)), ap5 = GE / (2 * Math.tan(Math.PI / 5));
    D.forEach((p, i) => { const q = D[(i + 1) % 10], m = Math.atan2(p[1] + q[1], p[0] + q[0]); const e = Math.atan2(q[1] - p[1], q[0] - p[0]), P5 = SHAPE.gp, e5 = Math.atan2(P5[1][1] - P5[0][1], P5[1][0] - P5[0][0]); out.push({ t: 'gp', x: r3(X + Math.cos(m) * (ap + ap5)), y: r3(Y + Math.sin(m) * (ap + ap5)), a: Math.round((((e + Math.PI - e5) / D2) % 360 + 360) % 360) }) });
    return out;
  }
  function tangram(W, Hh) {
    // the classic square: each target lists the right-angle corner (or the long side) first, in the same order as the piece's own shape
    const L = TL, ox = W / 2 - L / 2, oy = Hh / 2 - L / 2, T = [
      ['tL', [[L / 2, L / 2], [0, 0], [L, 0]]], ['tL2', [[L / 2, L / 2], [0, 0], [0, L]]], ['tM', [[L, L], [L, L / 2], [L / 2, L]]],
      ['tS', [[L / 2, L / 2], [3 * L / 4, L / 4], [3 * L / 4, 3 * L / 4]]], ['tS2', [[L / 4, 3 * L / 4], [0, L], [L / 2, L]]],
      ['tQ', [[L / 2, L / 2], [3 * L / 4, 3 * L / 4], [L / 2, L], [L / 4, 3 * L / 4]]], ['tP', [[L, 0], [L, L / 2], [3 * L / 4, 3 * L / 4], [3 * L / 4, L / 4]]]];
    return T.map(([t, tg]) => {
      const c = tg.reduce((a, p) => [a[0] + p[0] / tg.length, a[1] + p[1] / tg.length], [0, 0]), base = shapeOf({ t });
      const cr = P => (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]);
      const f = Math.sign(cr(base)) !== Math.sign(cr(tg)) ? 1 : 0, b = base.map(([x, y]) => [f ? -x : x, y]);
      const a = Math.atan2(tg[1][1] - tg[0][1], tg[1][0] - tg[0][0]) - Math.atan2(b[1][1] - b[0][1], b[1][0] - b[0][0]);
      return { t, x: r3(ox + c[0]), y: r3(oy + c[1]), a: Math.round(((a * 180 / Math.PI) % 360 + 360) % 360), f };
    });
  }
  const Z0 = { dn: 1.5, ct: 1.5, at: 1.7, fc: 1.5, fb: 1.35, rd: 1.8, mn: 1.4, pb: 1.7, tg: 2, gi: 1.2 };
  const list = L => L.map(k => mk(k, { x: 0, y: 0 })), START = {
    dn: () => list(['f', 'r', 'r', 'u', 'u', 'u']), fb: () => list(['fb.1', 'fb.2', 'fb.4']), fc: () => list(['fc.2', 'fc.4']), ct: () => list(['ct', 'ct', 'ct', 'ct', 'ct', 'ct-', 'ct-', 'ct-']), rd: () => list(['rd.7', 'rd.3']), mn: () => list(['mn.50', 'mn.10', 'mc.1']),
    at: () => list(['ax2', 'ax', 'ax', 'a1', 'a1', 'a1']), tg: () => tangram(TL, TL), gi: () => rosette(0, 0), pb: () => [{ t: 'hex', x: 0, y: 0, a: 0 }, { t: 'trap', x: 130, y: 25, a: 0 }, { t: 'rh', x: 260, y: 25, a: 0 }, { t: 'tri', x: 370, y: 25, a: 0 }, { t: 'sq', x: 460, y: 20, a: 0 }], cp: () => []
  };
  /* a new set, ready to be put on the board */
  MX.maniNew = function (set, items) { const d = { set, items: items || START[set](), zm: Z0[set] || 1.1 }; if (set === 'cp') { delete d.zm; return { k: 'mani', d } } if (TIDY[set]) d.items = TIDY[set](d.items, MX.ntDef === 'ar'); const b = all(d.items); d.items = d.items.map(q => Object.assign({}, q, { x: r3(q.x - b[0]), y: r3(q.y - b[1]) })); return { k: 'mani', d } };

  /* ---------- touching the tray: drag, double-tap, tap ---------- */
  const hitAt = (items, x, y) => { for (let i = items.length - 1; i >= 0; i--) if (inPoly(MX.maniPoly(items[i]), x, y)) return i; let best = -1, bd = 1e9; items.forEach((it, i) => { const P = MX.maniPoly(it); P.forEach((p, j) => { const q = P[(j + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy || 1, u = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / L, 0, 1), dd = Math.hypot(p[0] + u * dx - x, p[1] + u * dy - y); if (dd < bd) { bd = dd; best = i } }) }); return bd < 14 ? best : -1 };   // touches near a thin piece still count
  const bbox = it => { const P = MX.maniPoly(it); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) }); return [a, b, c, d] };
  const all = items => items.reduce((a, q) => { const b = bbox(q); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] }, [1e9, 1e9, -1e9, -1e9]);
  /* neat places, the way they are drawn in the textbooks */
  const TIDY = {
    dn(L) {
      const by = t => L.filter(q => q.t === t).map(q => Object.assign({}, q, { a: 0 })), out = []; let X = 0; const put = (q, x, y) => out.push(Object.assign(q, { x: r3(x), y: r3(y) })), K = by('k'), F = by('f'), T = by('r'), O = by('u');
      K.forEach((q, i) => put(q, X + 140 + i * 74, 100)); if (K.length) X += 280 + (K.length - 1) * 74 + 34; F.forEach((q, i) => put(q, X + 120 + i * 30, 120)); if (F.length) X += 240 + (F.length - 1) * 30 + 34;
      T.forEach((q, i) => put(q, X + 12 + i * 32, 120)); if (T.length) X += T.length * 32 + 24; O.forEach((q, i) => put(q, X + 12 + Math.floor(i / 5) * 34, 12 + (i % 5) * 34)); return out;
    },
    at(L, ar) {
      const out = []; let X = 0; [0, 1].forEach(n => { const by = t => L.filter(q => q.t === t && (q.n ? 1 : 0) === n), A = by('ax2'), B = by('ax'), C = by('a1'), y = 0; A.forEach((q, i) => out.push(Object.assign({}, q, { a: 0, x: X + 59 + i * 126, y: y + 59 }))); X += A.length * 126 + (A.length ? 10 : 0); B.forEach((q, i) => out.push(Object.assign({}, q, { a: 0, x: X + 20 + i * 47, y: y + 59 }))); X += B.length * 47 + (B.length ? 10 : 0); C.forEach((q, i) => out.push(Object.assign({}, q, { a: 0, x: X + 20 + Math.floor(i / 3) * 45, y: y + 20 + (i % 3) * 39 }))); X += Math.ceil(C.length / 3) * 45 + (C.length ? 10 : 0); if (!n && X) X += 26 });
      return ar ? out.map(q => Object.assign(q, { x: -q.x })) : out;
    },
    ct(L, ar) { const P = L.filter(q => !q.n), N = L.filter(q => q.n), out = [], sg = ar ? -1 : 1, row = (A, y) => { A.forEach((q, i) => out.push(Object.assign({}, q, { x: sg * (i % 10) * 62, y: y + Math.floor(i / 10) * 62 }))); return y + Math.ceil(A.length / 10) * 62 }; row(N, row(P, 0) + (P.length ? 6 : 0)); return out },
    fb(L, ar) { const R = []; L.slice().sort((a, b) => a.v - b.v).forEach(q => { let r = R.find(r => r.v === q.v && r.n < q.v); if (!r) R.push(r = { v: q.v, n: 0, y: R.length }); q = Object.assign({}, q, { a: 0, x: FW / q.v * (r.n + .5), y: r.y * (FH + 6) }); r.n++; (r.L = r.L || []).push(q) }); return R.flatMap(r => r.L).map(q => ar ? Object.assign(q, { x: FW - q.x }) : q) },
    fc(L) { const C = []; L.slice().sort((a, b) => a.v - b.v).forEach(q => { let r = C.find(r => r.s + 1 / q.v <= 1.0001); if (!r) C.push(r = { s: 0, i: C.length, L: [] }); r.L.push(Object.assign({}, q, { x: r.i * (FR * 2 + 34), y: 0, a: Math.round(r.s * 36000) / 100 })); r.s += 1 / q.v }); return C.flatMap(r => r.L) },
    rd(L, ar) { const R = []; L.forEach(q => { let r = R[R.length - 1]; if (!r || r.n + q.v > 10) R.push(r = { n: 0, y: R.length * (RU + 8), L: [] }); r.L.push(Object.assign({}, q, { a: 0, x: (r.n + q.v / 2) * RU, y: r.y })); r.n += q.v }); return R.flatMap(r => r.L).map(q => ar ? Object.assign(q, { x: -q.x }) : q) },
    mn(L, ar) { const N = L.filter(q => q.t === 'mn').sort((a, b) => b.v - a.v), C = L.filter(q => q.t === 'mc').sort((a, b) => b.v - a.v), sg = ar ? -1 : 1, out = N.map((q, i) => Object.assign({}, q, { a: 0, x: sg * (i % 5) * 178, y: Math.floor(i / 5) * 90 })), y = Math.ceil(N.length / 5) * 90 - (N.length ? 4 : 0); C.forEach((q, i) => out.push(Object.assign({}, q, { a: 0, x: sg * ((i % 11) * 74 - (N.length ? 52 : 0)), y: y + Math.floor(i / 11) * 72 }))); return out }
  };
  /* pieces → the object's new pieces and frame; "in" keeps everything on the board */
  function hug(o, items, keepIn, patch) {
    const d = Object.assign({}, o.d, patch), f = fr(o.p), sum = d.sum ? SH : 0; let z = d.zm || 1; if (!items.length) return [Object.assign({ items }, patch), { p: [f[0], f[1], f[0] + 220 * z, f[1] + 120 * z] }];
    const b = all(items); let x = f[0] + b[0] * z, y = f[1] + b[1] * z; if (keepIn) { const k = Math.min(1, (W - 24) / ((b[2] - b[0]) * z), (H - 146) / ((b[3] - b[1] + sum) * z)); if (k < 1) z = Math.floor(z * k * 1000) / 1000 } const w = (b[2] - b[0]) * z, h = (b[3] - b[1] + sum) * z; if (keepIn) { x = clamp(x, 12, Math.max(12, W - 12 - w)); y = clamp(y, 12, Math.max(12, H - 134 - h)) }
    return [Object.assign({ items: items.map(q => Object.assign({}, q, { x: r3(q.x - b[0]), y: r3(q.y - b[1]) })), zm: z }, patch), { p: [x, y, x + w, y + h].map(v => Math.round(v * 10) / 10) }];
  }
  function free(items, w, h, t, v) {             // the first empty spot, reading from the top
    const S = shapeOf({ t: t || 'u', v }), xs = S.map(p => p[0]), ys = S.map(p => p[1]), hw = (Math.max(...xs) - Math.min(...xs)) / 2, hh = (Math.max(...ys) - Math.min(...ys)) / 2, B = items.map(bbox);
    for (let y = 60 + hh; y < h - hh - 6; y += 14) for (let x = 16 + hw; x < w - hw - 6; x += 14) if (!B.some(b => x + hw + 6 > b[0] && x - hw - 6 < b[2] && y + hh + 6 > b[1] && y - hh - 6 < b[3])) return { x: r3(x), y: r3(y) };
    return { x: r3(w / 2 + rnd(40) - 20), y: r3(h / 2 + rnd(40) - 20) };
  }
  function breakUp(items, i) {
    const it = items[i], nx = { r: 'u', f: 'r', k: 'f' }[it.t]; if (!nx) return null;
    const out = items.slice(); out.splice(i, 1);
    for (let j = 0; j < 10; j++) { const off = nx === 'u' ? [0, (j - 4.5) * DU * 1.15] : nx === 'r' ? [(j - 4.5) * DU * 1.3, 0] : [j * 12, j * 12]; out.push({ t: nx, x: r3(it.x + off[0] + (nx === 'u' ? 26 : 0)), y: r3(it.y + off[1]), a: 0 }) }
    return out;
  }
  function group(items) {
    const out = items.slice(); let did = '';
    for (const [a, b] of [['u', 'r'], ['r', 'f'], ['f', 'k']]) { const idx = out.map((it, i) => it.t === a ? i : -1).filter(i => i >= 0); if (idx.length >= 10) { const ten = idx.slice(0, 10), cx = ten.reduce((s, i) => s + out[i].x, 0) / 10, cy = ten.reduce((s, i) => s + out[i].y, 0) / 10; for (let i = ten.length - 1; i >= 0; i--) out.splice(ten[i], 1); out.push({ t: b, x: r3(cx), y: r3(cy), a: 0 }); did = b; break } }
    return did ? out : null;
  }
  function zeroPairs(items) {
    const out = items.slice(); let n = 0;
    for (const t of ['ax2', 'ax', 'a1', 'ct']) { for (; ;) { const p = out.findIndex(it => it.t === t && !it.n), q = out.findIndex(it => it.t === t && it.n); if (p < 0 || q < 0) break; out.splice(Math.max(p, q), 1); out.splice(Math.min(p, q), 1); n++ } }
    return n ? out : null;
  }
  /* magnetic snapping: a dropped piece moves the little bit needed so its nearest corner sits exactly on a corner (or on an edge) of a piece next to it */
  function snapTo(items, i, grp) {
    const P = MX.maniPoly(items[i]), R0 = 18; let best = null, bd = R0;
    items.forEach((q, j) => { if (j === i || (grp && grp.has(j)) || q.t === 'ct' || q.t === 'mc' || q.t === 'mn') return; const Q = MX.maniPoly(q);
      P.forEach(p => {
        Q.forEach(v => { const dd = Math.hypot(v[0] - p[0], v[1] - p[1]); if (dd < bd) { bd = dd; best = [v[0] - p[0], v[1] - p[1]] } });
        if (!best || bd > 6) Q.forEach((v, k) => { const u = Q[(k + 1) % Q.length], dx = u[0] - v[0], dy = u[1] - v[1], L = dx * dx + dy * dy || 1, t = clamp(((p[0] - v[0]) * dx + (p[1] - v[1]) * dy) / L, 0, 1), cx = v[0] + t * dx, cy = v[1] + t * dy, dd = Math.hypot(cx - p[0], cy - p[1]); if (dd < bd * .7) { bd = dd / .7; best = [cx - p[0], cy - p[1]] } });
      }) });
    return best && Math.hypot(best[0], best[1]) > .3 ? best : null;
  }
  let lastTap = { t: 0, i: -1 };
  const SEL = new Map(), selOf = (o, id) => { const i = SEL.get(id); return i != null && (o.d.items || [])[i] ? i : null };         // the piece in hand (this device only)
  const PV = it => ({ r: 1, f: 1, k: 1 })[it.t];
  LIVE.mani = {
    surface: () => true,
    holds: (o, x, y, w, h) => o.d.set === 'cp' ? ptAt(o, x, y, w, h) >= 0 : hitAt(o.d.items || [], x, y) >= 0,
    touches: (o, x, y, w, h) => o.d.set === 'cp' ? x > 0 && y > 0 && x < w && y < h : hitAt(o.d.items || [], x, y) >= 0,
    reach: (o, x, y, w, h) => (x > -12 && y > -12 && x < w + 12 && y < h + 12) || (o.d.set !== 'cp' && hitAt(o.d.items || [], x, y) >= 0),
    leave(o, A) { SEL.delete(A.id); if (o.d.set !== 'cp' && !(o.d.items || []).length) { A.board.map.delete(A.id); A.board.sink.remove(A.id); A.board.mark(A.board.target) } },
    over(c, o, id) { const i = selOf(o, id); if (i == null || o.d.set === 'cp') return; const f = fr(o.p), z = o.d.zm || 1, P = MX.maniPoly(o.d.items[i]); c.save(); c.translate(f[0], f[1]); c.scale(z, z); c.beginPath(); P.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 7 / z; c.stroke(); c.strokeStyle = '#6b4ee6'; c.lineWidth = 3.6 / z; c.stroke(); c.restore() },
    sDown(o, x, y, w, h, A) {
      const d = o.d, items = d.items || []; if (d.set === 'cp') { const i = ptAt(o, x, y, w, h); SEL.set(A.id, i); return { i, g: planeGeo(d, w, h) } }
      const i = hitAt(items, x, y); return i < 0 ? null : { i, id: A.id, dx: items[i].x - x, dy: items[i].y - y };
    },
    sMove(o, g, x, y) {
      const items = (o.d.items || []).slice(); if (o.d.set === 'cp') { items[g.i] = { x: clamp(Math.round((x - g.g.cx) / g.g.sc), -g.g.N, g.g.N), y: clamp(Math.round((g.g.cy - y) / g.g.sc), -g.g.N, g.g.N) }; return { items } }
      if (!g.top) { const it = items.splice(g.i, 1)[0]; items.push(it); g.i = items.length - 1; g.top = 1; SEL.set(g.id, g.i) } items[g.i] = Object.assign({}, items[g.i], { x: r3(x + g.dx), y: r3(y + g.dy) }); return { items, tidy: 0 };
    },
    sUp(o, g, x, y, w, h, A, moved) {
      const d = o.d; if (moved) return d.set === 'cp' ? A.endLive() : LIVE.mani.settle(o, g.i, A);
      const items = (d.items || []).slice(), now = performance.now(), dbl = now - lastTap.t < 380 && lastTap.i === g.i; lastTap = { t: now, i: g.i }; SEL.set(A.id, g.i);
      if (dbl) { lastTap.t = 0; const it = items[g.i]; if (d.set === 'cp') return LIVE.mani.del(o, A); return LIVE.mani.act(d.set === 'dn' ? 'brk' : d.set === 'at' || d.set === 'ct' ? 'neg' : it.t === 'mc' || it.t === 'mn' ? '' : 'rot:1', o, A) } MX.livePanel();
    },
    /* a dropped piece: off the board = gone, near another one = it sticks */
    settle(o, i, A) {
      const f = fr(o.p), z = o.d.zm || 1; let items = o.d.items.slice(), it = items[i]; if (!it) return; const bx = f[0] + it.x * z, by = f[1] + it.y * z; if (bx < 0 || by < 0 || bx > W || by > H) { items.splice(i, 1); SEL.delete(A.id) } else if (!['ct', 'mc', 'mn'].includes(it.t)) { const sn = snapTo(items, i); if (sn) items[i] = Object.assign({}, it, { x: r3(it.x + sn[0]), y: r3(it.y + sn[1]) }) }
      const q = hug(o, items); A.setLive(q[0], q[1]); A.endLive();
    },
    pull(o, k, x, y) { const items = (o.d.items || []).concat(mk(k, { x, y })); if (MX.hand.cur) SEL.set(MX.hand.cur.id, items.length - 1); return { items, tidy: 0 } },
    tap(o, x, y, w, h, A) { const d = o.d; if (d.set === 'cp') { const g = planeGeo(d, w, h), gx = Math.round((x - g.cx) / g.sc), gy = Math.round((g.cy - y) / g.sc); if (SEL.get(A.id) != null) { SEL.delete(A.id) } if (Math.abs(gx) <= g.N && Math.abs(gy) <= g.N) return A.set({ items: (d.items || []).concat({ x: gx, y: gy }) }) } SEL.delete(A.id); MX.livePanel() },
    del(o, A) { const i = selOf(o, A.id); if (i == null) return false; const items = o.d.items.slice(); items.splice(i, 1); SEL.delete(A.id); lay(A, items); return true },
    dup(o, A) { const i = selOf(o, A.id); if (i == null || o.d.set === 'cp') return false; const it = o.d.items[i], items = o.d.items.concat(Object.assign({}, it, { x: it.x + 26, y: it.y + 26 })); if (o.d.tidy === 0 || !TIDY[o.d.set]) SEL.set(A.id, items.length - 1); lay(A, items); return true },
    act(a, o, A) {
      const d = o.d, set = d.set || 'dn', items = (d.items || []).map(x => Object.assign({}, x)), sel = selOf(o, A.id);
      if (a.startsWith('ad:')) { const k = a.slice(3), z = mk(k, { x: 0, y: 0 }); if (d.tidy === 0 || !TIDY[set]) { const b = items.length ? all(items) : [0, 0, 0, 0], q = items.map(t => Object.assign({}, t, { x: t.x - b[0], y: t.y - b[1] })), p = free(q, Math.max(520, b[2] - b[0] + 140), Math.max(200, b[3] - b[1] + 30), z.t, z.v); Object.assign(z, { x: p.x + b[0], y: p.y + b[1] }) } items.push(z); SEL.delete(A.id); return lay(A, items) }
      if (a === 'tidy') { SEL.delete(A.id); return glide(A, items, { tidy: 1 }) }
      if (a === 'clr') { SEL.delete(A.id); return set === 'tg' ? glide(A, tangram(TL, TL).map((q, i) => q), {}) : lay(A, [], { tidy: 1 }) }
      if (a === 'sum') { const n = d.sum ? 0 : 1, q = hug(o, items, true, { sum: n }); return A.set(q[0], q[1]) } if (a === 'qz') { const q = hug(o, items, true, { sum: d.sum === 2 ? 1 : 2 }); return A.set(q[0], q[1]) }
      if (a === 'lbl') return A.set({ lb: d.lb === 0 ? 1 : 0 }); if (a === 'tk') return A.set({ tk: d.tk === 0 ? 1 : 0 }); if (a.startsWith('st:')) return A.set({ st: +a.slice(3) }); if (a.startsWith('cur:')) { SEL.delete(A.id); return lay(A, list(['mn.' + MON[a.slice(4)][2][0], 'mc.' + MON[a.slice(4)][3][0]]), { cur: a.slice(4), tidy: 1 }) }
      if (a === 'ros') { SEL.delete(A.id); return lay(A, rosette(0, 0), {}) } if (a === 'wall') { SEL.delete(A.id); return lay(A, list([1, 2, 3, 4, 5, 6, 8, 10, 12].flatMap(v => Array(v).fill('fb.' + v))), { tidy: 1 }) }
      if (a === 'pairs') { SEL.delete(A.id); return lay(A, list([1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(v => ['rd.' + v, 'rd.' + (10 - v)])), { tidy: 1 }) }
      if (a === 'join') return A.set({ join: !d.join }); if (a === 'lb') return A.set({ lb: d.lb === 0 ? 1 : 0 }); if (a.startsWith('cr:')) { const R = +a.slice(3); return A.set({ R, items: items.filter(p => Math.abs(p.x) <= R && Math.abs(p.y) <= R) }) } if (a === 'pc') { SEL.delete(A.id); return A.set({ items: [] }) }
      if (a === 'grp') { const g = group(items); if (!g) return say('لا توجد ١٠ قطع متشابهة لتجميعها'); SEL.delete(A.id); return lay(A, g) } if (a === 'zp') { const q = zeroPairs(items); if (!q) return say('لا توجد أزواج صفرية'); SEL.delete(A.id); return lay(A, q) }
      if (a === 'tgs') return lay(A, items.map(it => Object.assign({}, it, { x: r3(Math.random() * 420), y: r3(Math.random() * 230), a: 45 * rnd(8) })));
      if (sel == null) return; const it = items[sel];
      if (a.startsWith('rot:')) { it.a = ((it.a || 0) + +a.slice(4) * STEP(set, it) + 720) % 360; return glide(A, items, { tidy: 0 }) } if (a === 'flip') { it.f = it.f ? 0 : 1; return A.set({ items }) } if (a === 'neg') { it.n = it.n ? 0 : 1; if (d.tidy !== 0) SEL.delete(A.id); return lay(A, items) } if (a === 'brk') { const b = breakUp(items, sel); if (!b) return; SEL.delete(A.id); return lay(A, b) }
    }
  };
  const ptAt = (o, x, y, w, h) => { const g = planeGeo(o.d, w, h); return (o.d.items || []).findIndex(p => Math.hypot(g.cx + p.x * g.sc - x, g.cy - p.y * g.sc - y) < 24) };
  function place1(o, items, patch) { const d = Object.assign({}, o.d, patch), T = TIDY[d.set]; if (T && d.tidy !== 0) items = T(items, o.nt === 'ar'); if (T && d.tidy !== 0 && items.length) { const b = all(items); items = items.map(q => Object.assign({}, q, { x: r3(q.x - b[0]), y: r3(q.y - b[1]) })) } return hug(o, items, true, patch || {}) }
  function lay(A, items, patch) { const o = A.get(), q = place1(o, items, patch); A.set(q[0], q[1]) }
  /* the same pieces moving to their new places */
  function glide(A, items, patch) { const o = A.get(), q = place1(o, items, patch), to = Object.assign({}, o, q[1], { d: Object.assign({}, o.d, q[0]) }), f0 = fr(o.p), f1 = fr(to.p), z0 = o.d.zm || 1, z1 = to.d.zm || 1; if (items.length !== (o.d.items || []).length) return A.set(q[0], q[1]);
    const from = o.d.items.map(t => Object.assign({}, t, { x: (f0[0] + t.x * z0 - f1[0]) / z1, y: (f0[1] + t.y * z0 - f1[1]) / z1 })), key = t => t.t + (t.v || '') + (t.n || 0), L = from.slice(), a = to.d.items.map(t => { const i = L.findIndex(q => q && key(q) === key(t)); if (i < 0) return t; const r = L[i]; L[i] = null; return r }), mix = (p, q, t) => p + (q - p) * t, turn = (p, q, t) => p + ((((q - p) % 360) + 540) % 360 - 180) * t;
    A.anim(220, t => { const e = 1 - Math.pow(1 - t, 3); return Object.assign({}, to, { d: Object.assign({}, to.d, { items: to.d.items.map((q, i) => Object.assign({}, q, { x: mix(a[i].x, q.x, e), y: mix(a[i].y, q.y, e), a: turn(a[i].a || 0, q.a || 0, e) })) }) }) }, () => A.set(q[0], q[1])) }

  /* ---------- the bar ---------- */
  MX.pieceThumb = function (cv, k, o) {
    const it = mk(k, { x: 0, y: 0 }), b = bbox(it), w = b[2] - b[0], h = b[3] - b[1], mw = it.t === 'mn' ? 60 : 58, z = Math.min(mw / w, 42 / h, it.t === 'u' ? .8 : it.t === 'a1' ? .7 : 1), W0 = Math.max(26, w * z + 6), c = cv.getContext('2d'); cv.width = W0 * 2; cv.height = 88; cv.style.width = W0 + 'px'; c.scale(2, 2); c.translate(W0 / 2 - (b[0] + b[2]) / 2 * z, 22 - (b[1] + b[3]) / 2 * z); c.scale(z, z);
    if (it.t === 'rd' || it.t[0] === 'a') {
      const g = it.t === 'ax' ? 30 : 46, m = g / 2, bx = it.t === 'rd' ? [2, 5, 42, 34] : it.t === 'ax2' ? [4, 3, 38, 38] : it.t === 'ax' ? [6, 3, 18, 38] : [11, 10, 24, 24], cl = it.t === 'rd' ? RODC[it.v] : it.n ? '#e0463a' : COL[it.t]; cv.width = g * 2; cv.style.width = g + 'px'; c.setTransform(2, 0, 0, 2, 0, 0); c.beginPath(); c.roundRect ? c.roundRect(...bx, 5) : c.rect(...bx); c.fillStyle = cl; c.fill(); if (it.v === 1) { c.strokeStyle = '#cfc9b4'; c.lineWidth = 1.5; c.stroke() }
      if (it.t === 'rd') U.txt(c, MX.dig(it.v), m, 22, 19, 'center', [1, 3, 5].includes(it.v) ? '#3b3320' : '#fff', { b: 1 }); else U.fm(c, (it.n ? '-' : '') + { ax2: 'x^2', ax: 'x', a1: '1' }[it.t], m, 22, it.t === 'ax2' ? 17 : 15, '#fff'); return }
    if (it.t === 'fb' || it.t === 'fc') { const cl = FC[it.v]; c.setTransform(2, 0, 0, 2, 0, 0); const g = 46; cv.width = g * 2; cv.style.width = g + 'px'; c.scale(2, 2); if (it.t === 'fc') { c.beginPath(); c.moveTo(23, 22); c.arc(23, 22, 19, -Math.PI / 2, -Math.PI / 2 + TAU / it.v); c.closePath(); c.fillStyle = cl; c.fill(); c.beginPath(); c.arc(23, 22, 19, 0, TAU); c.strokeStyle = '#d5daea'; c.lineWidth = 1.5; c.stroke(); if (it.v > 2) U.fm(c, '1/' + it.v, it.v > 3 ? 14 : 13, it.v > 3 ? 26 : 25, 13, '#39435f'); else U.fm(c, it.v === 1 ? '1' : '1/2', it.v === 1 ? 23 : 32, 22, it.v === 1 ? 18 : 13, '#fff') } else { c.beginPath(); c.roundRect ? c.roundRect(2, 5, 42, 34, 7) : c.rect(2, 5, 42, 34); c.fillStyle = cl; c.fill(); U.fm(c, it.v === 1 ? '1' : '1/' + it.v, 23, 22, 17, '#fff') } return }
    piece(c, it, false, 0, 0, Object.assign({}, o.d, { lb: 1 }));
  };
  MX.BAR.mani = function (o, A) {
    const B = MX.B, d = o.d, set = d.set || 'dn', items = d.items || [], sel = selOf(o, A.id), it = sel != null ? items[sel] : null;
    if (set === 'cp') return B.sg('المدى', [['cr:5', A.dig(5), 5], ['cr:8', A.dig(8), 8], ['cr:10', A.dig(10), 10]], clamp(d.R | 0 || 6, 3, 15)) + B.b('⌗', 'الإحداثيات', 'lb', { on: d.lb !== 0 }) + B.b('⬠', 'وصّل النقاط', 'join', { on: d.join }) + B.b('↺', 'امسح النقاط', 'pc', { off: !items.length });
    const M0 = MON[d.cur || 'sar'], keys = set === 'mn' ? M0[2].slice().reverse().map(v => 'mn.' + v).concat(M0[3].map(v => 'mc.' + v)) : SETS[set].add, mine = it ? (['pb', 'tg', 'gi', 'fc', 'fb', 'rd'].includes(set) ? B.b('↻', 'لفّ', 'rot:1') : '') + (['pb', 'tg'].includes(set) ? B.b('⇋', 'اقلب', 'flip') : '') + (set === 'at' || set === 'ct' ? B.b('±', 'اعكس', 'neg') : '') + (set === 'dn' && PV(it) ? B.b('✂', 'فكّها ' + A.dig(10), 'brk') : '') : '';
    return (mine ? mine + B.sp : '') + (set === 'mn' ? B.pop('¤', M0[0], 'cur', B.hd('عملة البلد') + B.rw(...Object.keys(MON).map(k => B.pk(MON[k][0], 'cur:' + k, k === (d.cur || 'sar'))))) : '') + keys.map(k => B.pc(k, 'أضف', 'ad:' + k)).join('') + (keys.length ? B.sp : '')
      + (set === 'dn' ? B.b('🔗', 'اجمع ١٠'.replace('١٠', A.dig(10)), 'grp') : '') + (set === 'at' || set === 'ct' ? B.b('⊘', 'أزواج صفرية', 'zp') : '') + (set === 'fb' ? B.b('▤', 'الجدار', 'wall') : '') + (set === 'rd' ? B.b('⊞', 'مكوّنات ' + A.dig(10), 'pairs') : '') + (set === 'tg' ? B.b('◩', 'المربع', 'clr') + B.b('✣', 'بعثر', 'tgs') : '') + (set === 'gi' ? B.b('✺', 'وردة', 'ros') + B.sg('الشكل', [['st:0', 'ملوّن', 0], ['st:1', 'مذهّب', 1], ['st:2', 'خطوط', 2]], d.st || 0) : '')
      + (TIDY[set] ? B.b('≡', 'رتّب', 'tidy') + B.b('=', 'الناتج', 'sum', { on: !!d.sum }) + (d.sum ? B.b('؟', d.sum === 2 ? 'أظهره' : 'أخفه', 'qz', { on: d.sum === 2 }) : '') : '') + (set !== 'tg' && set !== 'gi' && items.length ? B.b('↺', 'امسح', 'clr') : '');
  };
  MX.MANI = SETS;
  const LS = { dn: ['f', 'r', 'r', 'u', 'u', 'u'], fb: ['fb.1', 'fb.2', 'fb.2', 'fb.3', 'fb.3', 'fb.3', 'fb.4', 'fb.4', 'fb.4', 'fb.4'], fc: ['fc.2', 'fc.4', 'fc.8'], ct: null, rd: ['rd.7', 'rd.3', 'rd.4', 'rd.6'], mn: null, at: null, pb: null, tg: null, gi: null };
  MX.SAMPLE = MX.SAMPLE || {}; Object.keys(SETS).forEach(k => { MX.SAMPLE[k] = { make: () => MX.maniNew(k), pic: () => { const o = MX.maniNew(k, LS[k] ? list(LS[k]) : k === 'cp' ? [{ x: 2, y: 3 }, { x: -3, y: -2 }] : null); if (k === 'cp') o.d.R = 4; return o } } });
})(window);

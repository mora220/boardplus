/* BoardPlus: free manipulatives (Polypad-style) — one "tray" object on the board holds many pieces you drag by hand:
   base-ten blocks (break a ten into ones, group ten ones into a ten), algebra tiles (flip the sign, remove zero pairs),
   pattern blocks and tangram (rotate, flip), and a coordinate plane (tap to place points).
   Pieces live in o.d.items = [{ t, x, y, a, f, n }] (local px, centre-based) and sync / undo like every board object. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.MANI) return;
  const R = MX.R, SZ = MX.SZ, U = MX.U, { fr, alpha, clamp, INK, SANS, TAU } = MX.U, LIVE = MX.LIVE;
  const H = MX.liveH, say = (m, r) => { try { toast(m, r) } catch (e) { } };
  const rnd = n => Math.floor(Math.random() * n), r3 = v => Math.round(v * 10) / 10;

  /* ---------- piece shapes (polygons around the centre, before rotation) ---------- */
  const DU = 24, AS = 40, AX = 118, PS = 58, TL = 250;
  const reg = (n, s) => { const R0 = s / (2 * Math.sin(Math.PI / n)); return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + Math.PI / n + i * TAU / n; return [Math.cos(a) * R0, Math.sin(a) * R0] }) };
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const cen = P => { const c = P.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map(v => v / P.length); return P.map(p => [p[0] - c[0], p[1] - c[1]]) };
  const h3 = Math.sqrt(3) / 2, q2 = Math.SQRT2;
  const SHAPE = {
    u: rect(DU, DU), r: rect(DU, DU * 10), f: rect(DU * 10, DU * 10), k: rect(DU * 10, DU * 10),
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
      if (d.lb !== 0) U.fm(c, it.v === 1 ? '1' : '1/' + it.v, lx, ly, it.t === 'fc' ? (it.v > 8 ? 17 : 22) : 23, '#fff') }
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
    const P = MX.maniPoly(it).map(([x, y]) => [X + x, Y + y]), col = it.n ? '#e0463a' : (COL[it.t] || '#888');
    c.save(); c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    c.fillStyle = it.t === 'k' ? alpha(col, .25) : col; c.fill();
    c.lineWidth = sel ? 4 : 2; c.strokeStyle = sel ? '#e07b16' : alpha('#000000', .45); c.stroke();
    if (it.t === 'r' || it.t === 'f' || it.t === 'k') {          // the unit grid on base-ten blocks
      c.clip(); c.strokeStyle = alpha('#ffffff', .55); c.lineWidth = 1; const a = (it.a || 0) * Math.PI / 180;
      c.translate(X + it.x, Y + it.y); c.rotate(a); const w = it.t === 'r' ? DU : DU * 10, h = DU * 10;
      for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(-w / 2, -h / 2 + i * DU); c.lineTo(w / 2, -h / 2 + i * DU); c.stroke(); if (it.t !== 'r') { c.beginPath(); c.moveTo(-w / 2 + i * DU, -h / 2); c.lineTo(-w / 2 + i * DU, h / 2); c.stroke() } }
      if (it.t === 'k') { for (let i = 0; i < 3; i++) cube(c, -w / 2 + 18 + i * 66, -h / 2 + 52 + i * 26, 94, alpha(col, .9)) }
    }
    c.restore();
    if (it.t[0] === 'a') { const lb = (it.n ? '−' : '') + { ax2: 'x^2', ax: 'x', a1: '1' }[it.t]; c.save(); c.translate(X + it.x, Y + it.y); c.rotate((it.a || 0) * Math.PI / 180); U.fm(c, lb, 0, 0, it.t === 'a1' ? 20 : 27, '#fff'); c.restore() }
  }
  R.mani = function (c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, Hh = y1 - y0, set = d.set || 'dn', items = d.items || [];
    c.save(); c.fillStyle = '#fbfcff'; c.strokeStyle = '#d5dbea'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(x0, y0, W, Hh, 16) : c.rect(x0, y0, W, Hh); c.fill(); c.stroke(); c.clip();
    if (set === 'cp') return drawPlane(c, s, x0, y0, W, Hh), c.restore();
    c.strokeStyle = '#eef1f8'; c.lineWidth = 1; for (let x = x0 + 20; x < x1; x += 20) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke() } for (let y = y0 + 20; y < y1; y += 20) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke() }
    const ms = new Set(d.ms || []); if (set === 'fb') for (let n = 1; n < 3; n++) { c.strokeStyle = '#dbe1ee'; c.lineWidth = 2; c.setLineDash([6, 6]); c.strokeRect(x0 + 40, y0 + 20 + n * 0 + 44, FW, FH); c.setLineDash([]); break }
    items.forEach((it, i) => piece(c, it, d.sel === i || ms.has(i), x0, y0, d));
    if (d.mq) { c.fillStyle = 'rgba(123,63,196,.1)'; c.strokeStyle = '#7b3fc4'; c.lineWidth = 1.8; c.setLineDash([7, 5]); const q = [x0 + Math.min(d.mq[0], d.mq[2]), y0 + Math.min(d.mq[1], d.mq[3]), Math.abs(d.mq[2] - d.mq[0]), Math.abs(d.mq[3] - d.mq[1])]; c.fillRect(...q); c.strokeRect(...q); c.setLineDash([]) }
    let head = '';
    if (set === 'dn') head = 'القيمة = ' + MX.dig(dnVal(items));
    else if (set === 'mn') head = 'المجموع = ' + MX.dig(sumV(items)) + ' ' + MX.unit(sumV(items), MON[d.cur || 'sar'][1]);
    else if (set === 'rd') head = 'المجموع = ' + MX.dig(sumV(items));
    else head = MX.dig(items.length) + ' قطعة';
    if (d.hd !== 0) { c.font = `800 26px ${SANS}`; c.textBaseline = 'top'; c.fillStyle = '#5a2ea6'; c.textAlign = 'right'; c.direction = set === 'at' ? 'ltr' : 'rtl'; const [cp0, cn0] = set === 'ct' ? ctVal(items) : [0, 0], fx = set === 'at' ? algExpr(items) : set === 'fb' || set === 'fc' ? (items.length ? (items.length < 7 ? items.map(q => q.v === 1 ? '1' : '1/' + q.v).join(' + ') + ' = ' : '') + frTxt(frSum(items)) : '0') : set === 'ct' ? `${cp0} + (-${cn0}) = ${cp0 - cn0}` : null; if (d.qz) U.fm(c, '"المجموع = ؟"', x1 - 18, y0 + 28, 28, '#5a2ea6', 'r'); else if (fx) U.fm(c, fx, MX.nt === 'ar' ? x1 - 18 : x0 + 18, y0 + (set === 'fb' || set === 'fc' ? (set === 'fb' ? y1 - y0 - 40 : 34) : 28), set === 'fb' || set === 'fc' ? 30 : 32, '#5a2ea6', MX.nt === 'ar' ? 'r' : 'l'); else c.fillText(head, x1 - 16, y0 + 12) }
    c.restore();
  };
  function planeGeo(d, W, Hh) { const N = clamp(d.R | 0 || 6, 3, 15), m = 34, sc = Math.min(W - 2 * m, Hh - 2 * m) / (2 * N), cx = W / 2, cy = Hh / 2; return { N, sc, cx, cy } }
  function drawPlane(c, s, x0, y0, W, Hh) {
    const d = s.d || {}, g = planeGeo(d, W, Hh), X = v => x0 + g.cx + v * g.sc, Y = v => y0 + g.cy - v * g.sc, pts = d.items || [];
    c.lineWidth = 1; for (let i = -g.N; i <= g.N; i++) { c.strokeStyle = i ? '#e3e8f3' : '#1d2640'; c.lineWidth = i ? 1 : 2.5; c.beginPath(); c.moveTo(X(i), Y(-g.N)); c.lineTo(X(i), Y(g.N)); c.stroke(); c.beginPath(); c.moveTo(X(-g.N), Y(i)); c.lineTo(X(g.N), Y(i)); c.stroke() }
    c.font = `600 13px ${SANS}`; c.fillStyle = '#7a859c'; c.textAlign = 'center'; c.textBaseline = 'top'; c.direction = 'ltr';
    for (let i = -g.N; i <= g.N; i++) if (i) { c.fillText(MX.sgn('\u202D' + MX.dig(i) + '\u202C'), X(i), Y(0) + 4); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(MX.sgn('\u202D' + MX.dig(i) + '\u202C'), X(0) - 5, Y(i)); c.textAlign = 'center'; c.textBaseline = 'top' }
    c.font = `800 18px ${SANS}`; c.fillStyle = '#1d2640'; U.fm(c, 'x', X(g.N) + 16, Y(0), 22, '#1d2640'); U.fm(c, 'y', X(0), Y(g.N) - 18, 22, '#1d2640');
    if (d.join && pts.length > 1) { c.strokeStyle = '#2f5bd3'; c.lineWidth = 3; c.fillStyle = alpha('#2f5bd3', .12); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))); if (pts.length > 2) { c.closePath(); c.fill() } c.stroke() }
    pts.forEach((p, i) => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]; c.fillStyle = d.sel === i ? '#e07b16' : '#e0242f'; c.beginPath(); c.arc(X(p.x), Y(p.y), 8, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      if (d.lb !== 0) U.fm(c, `${L}(${p.x}, ${p.y})`, X(p.x) + 10, Y(p.y) - 16, 19, '#1d2640', 'l') });
  }
  SZ.mani = d => ({ dn: [1060, 660], at: [880, 520], pb: [820, 520], tg: [760, 560], cp: [640, 640], fb: [800, 560], fc: [900, 560], ct: [880, 500], rd: [900, 520], mn: [1040, 620], gi: [1080, 700] })[d.set || 'dn'] || [800, 520];
  MX.kinds.mani = { label: 'قطع حرة' };

  /* ---------- palette & insertion ---------- */
  const SETS = {
    dn: { title: 'قطع دينز', add: ['u', 'r', 'f', 'k'] },
    at: { title: 'القطع الجبرية', add: ['ax2', 'ax', 'a1'] },
    pb: { title: 'أشكال الأنماط', add: ['hex', 'trap', 'rh', 'tri', 'sq', 'th'] },
    tg: { title: 'التانجرام', add: [] },
    cp: { title: 'المستوى الإحداثي', add: [] },
    fb: { title: 'قطع الكسور', add: [1, 2, 3, 4, 5, 6, 8, 10, 12].map(v => 'fb.' + v) }, fc: { title: 'دائرة الكسور', add: [1, 2, 3, 4, 5, 6, 8, 10, 12].map(v => 'fc.' + v) },
    ct: { title: 'عدّادات موجب وسالب', add: ['ct', 'ct-'] }, rd: { title: 'قضبان الأعداد', add: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => 'rd.' + v) },
    mn: { title: 'النقود', add: [] }, gi: { title: 'بلاط إسلامي', add: ['gd', 'gp', 'gh', 'gb', 'gr'] }
  };
  const mk = (k, p) => { const [t, v] = k.replace(/-$/, '').split('.'), o = { t, x: p.x, y: p.y, a: 0 }; if (v) o.v = +v; if (/-$/.test(k)) o.n = 1; return o };
  const STEP = (set, it) => set === 'tg' ? 45 : set === 'gi' ? 36 : set === 'fc' ? 360 / it.v : ['fb', 'rd', 'dn', 'at', 'mn'].includes(set) ? 90 : 30;
  const at0 = { fb: () => [mk('fb.2', { x: 40 + FW / 4, y: 91 }), mk('fb.4', { x: 40 + FW * 5 / 8, y: 91 })], fc: () => [mk('fc.2', { x: 300, y: 300 }), Object.assign(mk('fc.4', { x: 300, y: 300 }), { a: 180 })], ct: () => [0, 1, 2, 3, 4].map(i => mk('ct', { x: 120 + i * 70, y: 150 })).concat([0, 1, 2].map(i => mk('ct-', { x: 120 + i * 70, y: 240 }))), rd: () => [mk('rd.7', { x: 190, y: 130 }), mk('rd.3', { x: 370, y: 130 }), mk('rd.10', { x: 244, y: 166 })], mn: () => [mk('mn.50', { x: 160, y: 140 }), mk('mn.10', { x: 350, y: 140 }), mk('mc.1', { x: 490, y: 140 })], gi: () => rosette(540, 350) };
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
  const run0 = MX.run;
  MX.run = function (k) {
    if (!SETS[k]) return run0(k);
    const [w, h] = SZ.mani({ set: k });
    const items = at0[k] ? at0[k]() : k === 'tg' ? tangram(w, h) : k === 'dn' ? [{ t: 'r', x: 240, y: 250, a: 0 }, { t: 'r', x: 280, y: 250, a: 0 }, { t: 'u', x: 360, y: 180, a: 0 }, { t: 'u', x: 392, y: 180, a: 0 }, { t: 'u', x: 424, y: 180, a: 0 }] : [];
    return MX.insert({ k: 'mani', d: { set: k, items } });
  };
  MX.TILES.push(['fb', '▬', 'قطع الكسور', 'قطع ١ و½ و⅓… ترصّها وتقارنها وتجمعها', '#e0463a'], ['fc', '◔', 'دائرة الكسور', 'قطاعات تكمل بها الواحد الصحيح', '#f08a24'], ['ct', '⊕', 'عدّادات + و −', 'الأعداد الصحيحة والأزواج الصفرية', '#e6b325'], ['rd', '▭', 'قضبان الأعداد', 'مكوّنات العدد والجمع والضرب', '#2f9e6a'], ['mn', '💵', 'النقود', 'عملات ١١ دولة عربية', '#3d7be0'], ['gi', '✦', 'بلاط إسلامي', 'زخارف هندسية من خمس قطع', '#12a5b0']);
  MX.TILES.push(['dn', '🧱', 'قطع دينز', 'آحاد وعشرات ومئات تكسرها وتجمعها', '#2f9e6a'], ['at', '🟩', 'القطع الجبرية', 'x² و x و ١ والأزواج الصفرية', '#3d7be0'], ['pb', '🔷', 'أشكال الأنماط', 'سداسي ومعين وشبه منحرف تلفّها وتركّبها', '#f08a24'], ['tg', '🧩', 'التانجرام', 'سبع قطع تكوّن منها أشكالًا', '#e0463a'], ['cp', '📍', 'المستوى الإحداثي', 'المس لوضع نقطة واقرأ إحداثياتها', '#7b3fc4']);
  MX.CATS.splice(1, 0, ['قطع تتحرك بحرية', ['dn', 'fb', 'fc', 'ct', 'rd', 'mn', 'at', 'cp', 'pb', 'tg', 'gi']]);

  /* ---------- touching the tray: drag, double-tap, tap ---------- */
  const hitAt = (items, x, y) => { for (let i = items.length - 1; i >= 0; i--) if (inPoly(MX.maniPoly(items[i]), x, y)) return i; let best = -1, bd = 1e9; items.forEach((it, i) => { const P = MX.maniPoly(it); P.forEach((p, j) => { const q = P[(j + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy || 1, u = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / L, 0, 1), dd = Math.hypot(p[0] + u * dx - x, p[1] + u * dy - y); if (dd < bd) { bd = dd; best = i } }) }); return bd < 14 ? best : -1 };   // touches near a thin piece still count
  const bbox = it => { const P = MX.maniPoly(it); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) }); return [a, b, c, d] };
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
  LIVE.mani = {
    tapHint: 'اسحب القطع بيدك — المس مرتين للتدوير أو الكسر',
    surface: o => (o.d || {}).pen !== 1,
    sDown(o, x, y, w, h) {
      const d = o.d || {}, items = d.items || [];
      if (d.set === 'cp') { const g = planeGeo(d, w, h), gx = Math.round((x - g.cx) / g.sc), gy = Math.round((g.cy - y) / g.sc), i = items.findIndex(p => Math.hypot(g.cx + p.x * g.sc - x, g.cy - p.y * g.sc - y) < 16); return { i, g, add: i < 0 && Math.abs(gx) <= g.N && Math.abs(gy) <= g.N ? { x: gx, y: gy } : null } }
      const i = hitAt(items, x, y); if (i < 0) return { i: -1, x0: x, y0: y };
      if ((d.ms || []).includes(i)) return { i, grp: d.ms.slice(), from: items.map(q => [q.x, q.y]), x0: x, y0: y };
      return { i, dx: items[i].x - x, dy: items[i].y - y };
    },
    sMove(o, g, x, y, w, h) {
      const d = o.d || {}, items = (d.items || []).slice(); if (g.i < 0) return d.set === 'cp' ? null : { mq: [r3(g.x0), r3(g.y0), r3(x), r3(y)], sel: null, ms: null };
      if (g.grp) { g.grp.forEach(k => { if (items[k]) items[k] = Object.assign({}, items[k], { x: r3(g.from[k][0] + x - g.x0), y: r3(g.from[k][1] + y - g.y0) }) }); return { items } }
      if (d.set === 'cp') { const p = { x: clamp(Math.round((x - g.g.cx) / g.g.sc), -g.g.N, g.g.N), y: clamp(Math.round((g.g.cy - y) / g.g.sc), -g.g.N, g.g.N) }; items[g.i] = p; return { items, sel: g.i } }
      if (!g.top) { const it = items.splice(g.i, 1)[0]; items.push(it); g.i = items.length - 1; g.top = 1 }
      items[g.i] = Object.assign({}, items[g.i], { x: r3(x + g.dx), y: r3(y + g.dy) }); return { items, sel: g.i, ms: null };
    },
    sUp(o, g, x, y, w, h, A, moved) {
      const d = o.d || {}, items = (d.items || []).slice();
      if (moved && g.i < 0 && d.set !== 'cp') { const q = d.mq; A.cancelLive(); if (!q) return; const [a, b, c, e] = [Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.max(q[0], q[2]), Math.max(q[1], q[3])], ms = items.map((it, i) => it.x > a && it.x < c && it.y > b && it.y < e ? i : -1).filter(i => i >= 0); return A.set(ms.length === 1 ? { sel: ms[0], ms: null, mq: null } : { ms: ms.length ? ms : null, sel: null, mq: null }) }
      if (moved && g.grp) { const sn = d.snap !== 0 ? snapTo(items, g.i, new Set(g.grp)) : null; if (sn) A.setLive({ items: items.map((q, k) => g.grp.includes(k) ? Object.assign({}, q, { x: r3(q.x + sn[0]), y: r3(q.y + sn[1]) }) : q) }); return A.endLive() }
      if (moved) { if (g.i >= 0 && d.set !== 'cp') { const it = items[g.i]; if (it && (it.x < -20 || it.y < -20 || it.x > w + 20 || it.y > h + 20)) { items.splice(g.i, 1); A.setLive({ items, sel: null }); say('حُذفت القطعة') } else if (it && d.snap !== 0 && !['ct', 'mc', 'mn'].includes(it.t)) { const sn = snapTo(items, g.i); if (sn) { items[g.i] = Object.assign({}, it, { x: r3(it.x + sn[0]), y: r3(it.y + sn[1]) }); A.setLive({ items }) } } } return A.endLive() }
      const now = performance.now(), dbl = now - lastTap.t < 380 && lastTap.i === g.i && g.i >= 0; lastTap = { t: now, i: g.i };
      if (d.set === 'cp') { if (dbl) { items.splice(g.i, 1); lastTap.t = 0; return A.set({ items, sel: null }) } if (g.i >= 0) return A.set({ sel: g.i }); if (g.add) { items.push(g.add); return A.set({ items, sel: items.length - 1 }) } return }
      if (g.i < 0) return d.sel != null || d.ms ? A.set({ sel: null, ms: null }) : null;
      if (!dbl) return d.sel !== g.i || d.ms ? A.set({ sel: g.i, ms: null }) : null;
      lastTap.t = 0; const it = items[g.i];
      if (d.set === 'dn') { const b = breakUp(items, g.i); if (b) { say('كسرناها ١٠ قطع'); return A.set({ items: b, sel: null }) } return }
      if (d.set === 'at' || d.set === 'ct') { items[g.i] = Object.assign({}, it, { n: it.n ? 0 : 1 }); return A.set({ items, sel: g.i }) }
      if (it.t === 'mc' || it.t === 'mn') return; items[g.i] = Object.assign({}, it, { a: Math.round(((it.a || 0) + STEP(d.set, it)) * 100) / 100 % 360 }); return A.set({ items, sel: g.i });
    },
    input(k, v, o, A) { if (k === 'cur' && MON[v]) A.set({ cur: v, items: [], sel: null, ms: null }) },
    knobs(o, w, h) {
      const d = o.d || {}, it = d.sel != null && (d.items || [])[d.sel]; if (!it || d.set === 'cp' || d.pen === 1) return []; const b = bbox(it), L = [];
      if (['pb', 'tg', 'gi', 'fc', 'fb', 'rd'].includes(d.set)) L.push(['rot:1', '↻', 'دوّر']); if (['pb', 'tg'].includes(d.set)) L.push(['flip', '⇋', 'اقلب']); if (d.set === 'at' || d.set === 'ct') L.push(['neg', '±', 'اعكس الإشارة']); if (d.set === 'dn' && it.t !== 'u') L.push(['brk', '✂', 'اكسرها ١٠']); L.push(['dup', '⧉', 'كرّر'], ['del', '🗑', 'احذف']);
      const X = clamp((b[0] + b[2]) / 2 - (L.length - 1) * 25, 26, w - L.length * 50), y = b[1] - 32 > 14 ? b[1] - 32 : b[3] + 32; return L.map(([id, ic, tip], i) => ({ id, ic, tip, x: X + i * 50, y }));
    },
    knobTap(o, id, A) { LIVE.mani.act(id, o, A) },
    ui(o, A) {
      const d = o.d || {}, set = d.set || 'dn', S = SETS[set], items = d.items || [], sel = d.sel != null && items[d.sel] ? d.sel : null;
      if (set === 'cp') return `<p class="mxlnote">المس المستوى لوضع نقطة، اسحبها لتحريكها، والمسها مرتين لحذفها.</p>`
        + H.row('المدى', H.seg([['cr:5', A.dig(5), 5], ['cr:6', A.dig(6), 6], ['cr:10', A.dig(10), 10]], clamp(d.R | 0 || 6, 3, 15)))
        + `<div class="mxlrow2">${H.btn('join', d.join ? 'افصل النقاط' : '🔗 اربط النقاط بشكل')}${H.btn('lb', d.lb === 0 ? 'أظهر الإحداثيات' : '؟ أخفِ الإحداثيات')}${H.btn('clr', '↺ مسح النقاط', 'red')}</div>`
        + `<p class="mxlnote">${items.map((p, i) => A.fm(`${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]}(${p.x}, ${p.y})`, 17)).join(' &nbsp; ') || '—'}</p>`;
      const LB = t => { const [k, v] = t.split('.'); return set === 'at' ? A.fm({ ax2: 'x^2', ax: 'x', a1: '1' }[t], 20) : set === 'fb' || set === 'fc' ? A.fm(v === '1' ? '1' : '1/' + v, 17) : set === 'rd' ? `<i class="mxdt0" style="background:${RODC[+v]}"></i>${A.dig(v)}` : t === 'ct' ? '🟡 +' : t === 'ct-' ? '🔴 −' : NAME[k] };
      const M0 = MON[d.cur || 'sar'], S2 = set === 'mn' ? M0[2].map(v => 'mn.' + v).concat(M0[3].map(v => 'mc.' + v)) : S.add;
      const add = (set === 'mn' ? H.row('العملة', `<select class="mxli" data-in="cur">${Object.keys(MON).map(k => `<option value="${k}"${k === (d.cur || 'sar') ? ' selected' : ''}>${MON[k][0]} — ${MON[k][1]}</option>`).join('')}</select>`) : '') + (S2.length ? H.row('أضف', S2.map(t => H.btn('ad:' + t, set === 'mn' ? A.dig(t.split('.').slice(1).join('.')) + (t.startsWith('mc') ? ' 🪙' : '') : LB(t))).join('')) : '');
      const tools = sel != null ? `<div class="mxlrow2">${['pb', 'tg', 'gi', 'fc', 'fb', 'rd'].includes(set) ? H.btn('rot:-1', '↺ دوّر') + H.btn('rot:1', '↻ دوّر') + H.btn('flip', '⇋ اقلب') : ''}${set === 'at' || set === 'ct' ? H.btn('neg', '± اعكس الإشارة') : ''}${set === 'dn' && items[sel].t !== 'u' ? H.btn('brk', '✂ اكسرها ١٠') : ''}${H.btn('dup', '⧉ كرّر')}${H.btn('del', '🗑 احذف', 'red')}</div>` : '';
      const extra = set === 'dn' ? `<div class="mxlrow2">${H.btn('grp', '🔗 اجمع كل ١٠ في قطعة')}${H.btn('rnd', '🎲 عدد عشوائي')}</div><p class="mxlnote">المس العشرة مرتين لتكسرها ١٠ آحاد.</p>`
        : set === 'at' ? `<div class="mxlrow2">${H.btn('zp', '⚖ احذف الأزواج الصفرية')}</div><p class="mxlnote">المس القطعة مرتين لتعكس إشارتها (الأحمر سالب).</p>`
        : set === 'tg' ? `<div class="mxlrow2">${H.btn('tgr', '↺ رجّع المربع')}${H.btn('tgs', '🎲 بعثر القطع')}</div><p class="mxlnote">المس القطعة مرتين لتدويرها ٤٥°.</p>`
        : set === 'ct' ? `<div class="mxlrow2">${H.btn('zp', '⚖ احذف الأزواج الصفرية', 'big')}${H.btn('rnd', '🎲 مسألة عشوائية')}</div><p class="mxlnote">كل موجب مع سالب = صفر. المس العدّاد مرتين لتعكس إشارته.</p>`
        : set === 'fb' ? `<div class="mxlrow2">${H.btn('wall', '🧱 جدار الكسور')}${H.btn('rnd', '🎲 مسألة جمع')}${H.btn('lbl', d.lb === 0 ? 'أظهر الأسماء' : 'أخفِ الأسماء')}</div><p class="mxlnote">رصّ القطع بجوار بعضها لتكوّن الواحد الصحيح (الإطار المتقطع).</p>`
        : set === 'fc' ? `<div class="mxlrow2">${H.btn('rnd', '🎲 مسألة جمع')}${H.btn('lbl', d.lb === 0 ? 'أظهر الأسماء' : 'أخفِ الأسماء')}</div><p class="mxlnote">القطاع الجديد يلتصق بالدائرة وحده لو له مكان.</p>`
        : set === 'rd' ? `<div class="mxlrow2">${H.btn('pairs', '🔟 مكوّنات العشرة')}${H.btn('lbl', d.lb === 0 ? 'أظهر الأعداد' : 'أخفِ الأعداد')}${H.btn('tk', d.tk === 0 ? 'أظهر الأقسام' : 'أخفِ الأقسام')}</div>`
        : set === 'mn' ? `<div class="mxlrow2">${H.btn('rnd', '🎲 مبلغ عشوائي')}${H.btn('srt', '↕ رتّب')}</div>`
        : set === 'gi' ? `<div class="mxlrow2">${H.btn('ros', '✺ وردة البداية')}${H.btn('st', ['خطوط ذهبية', 'الخطوط فقط', 'ألوان البلاط'][d.st || 0])}</div><p class="mxlnote">كل الأضلاع متساوية: قرّب قطعتين فتلتصقان وتكتمل الزخرفة. المس مرتين للتدوير ٣٦°.</p>`
        : `<p class="mxlnote">المس القطعة مرتين لتدويرها ٣٠°.</p>`;
      const grp = (d.ms || []).length > 1 ? `<p class="mxlnote">محدّد ${A.dig(d.ms.length)} قطع — اسحبها معًا.</p><div class="mxlrow2">${H.btn('gdup', '⧉ كرّر المجموعة')}${H.btn('gdel', '🗑 احذفها', 'red')}</div>` : '';
      return add + tools + grp + extra + (['dn', 'at', 'fb', 'fc', 'ct', 'rd', 'mn'].includes(set) ? `<div class="mxlrow2">${H.btn('qz', d.qz ? '👁 أظهر الناتج' : '؟ أخفِ الناتج واسأل الطلاب')}</div>` : '') + `<div class="mxlrow2">${H.btn('snap', d.snap === 0 ? '🧲 شغّل المغناطيس' : '🧲 المغناطيس شغال — أوقفه')}${H.btn('hd', d.hd === 0 ? 'أظهر العدّ' : 'إخفاء العدّ')}${H.btn('pen', '✏️ اكتب فوق القطع')}${H.btn('clr', '🧹 مسح الكل', 'red')}</div>`;
    },
    act(a, o, A) {
      const d = o.d || {}, set = d.set || 'dn', items = (d.items || []).map(x => Object.assign({}, x)), sel = d.sel, f = fr(o.p), w = f[2] - f[0], h = f[3] - f[1];
      if (a.startsWith('ad:')) { const k = a.slice(3), z = mk(k, { x: 0, y: 0 }), row1 = z.t === 'fb' ? items.filter(q => q.t === 'fb' && Math.abs(q.y - 91) < 3) : [], end = row1.reduce((m, q) => Math.max(m, bbox(q)[2]), 40), p = z.t === 'fb' && end + FW / z.v <= 40 + FW + .5 ? { x: r3(end + FW / z.v / 2), y: 91 } : free(items, w, h, z.t, z.v); items.push(mk(k, p)); if (z.t === 'fc') { const c0 = items.slice(0, -1).filter(q => q.t === 'fc').pop(); if (c0) { const L = items[items.length - 1], used = items.slice(0, -1).filter(q => q.t === 'fc' && Math.hypot(q.x - c0.x, q.y - c0.y) < 1); const tot = used.reduce((s, q) => s + 1 / q.v, 0); if (tot + 1 / z.v <= 1.0001) { L.x = c0.x; L.y = c0.y; L.a = Math.round(((c0.a || 0) + 360 / c0.v) * 100) / 100 % 360 } } } return A.set({ items, sel: items.length - 1, ms: null }); }
      if (a === 'clr') return A.set({ items: set === 'tg' ? tangram(w, h) : [], sel: null, ms: null });
      if (a === 'qz') return A.set({ qz: d.qz ? 0 : 1 }); if (a === 'lbl') return A.set({ lb: d.lb === 0 ? 1 : 0 }); if (a === 'tk') return A.set({ tk: d.tk === 0 ? 1 : 0 }); if (a === 'st') return A.set({ st: ((d.st || 0) + 1) % 3 });
      if (a === 'ros') return A.set({ items: rosette(w / 2, h / 2), sel: null, ms: null });
      if (a === 'wall') { const L = [1, 2, 3, 4, 5, 6, 8, 10, 12], it = [], hh = Math.min(FH, (h - 80) / 9); L.forEach((v, j) => { for (let i = 0; i < v; i++) it.push(mk('fb.' + v, { x: r3(40 + FW / v * (i + .5)), y: r3(24 + FH / 2 + j * FH) })) }); const need = 9 * FH + 100, g = A.grow(0, need); return A.set({ items: it, sel: null, ms: null, hd: 0 }, g ? { p: g } : null) }
      if (a === 'pairs') { const it = []; for (let i = 1; i < 10; i++) { it.push(mk('rd.' + i, { x: 60 + RU * i / 2, y: 60 + i * (RU + 6) }), mk('rd.' + (10 - i), { x: 60 + RU * i + RU * (10 - i) / 2, y: 60 + i * (RU + 6) })) } return A.set({ items: it, sel: null, ms: null, hd: 0 }) }
      if (a === 'srt') { const it = items.slice().sort((p, q) => q.v - p.v), out = []; it.forEach(q => { const p = free(out, w, h, q.t, q.v); out.push(Object.assign(q, { x: p.x, y: p.y, a: 0 })) }); return A.set({ items: out, sel: null, ms: null }) }
      if (a === 'rnd' && set !== 'dn') { let L = []; if (set === 'ct') { const p = 2 + rnd(8), q = 2 + rnd(8); for (let i = 0; i < p; i++) L.push('ct'); for (let i = 0; i < q; i++) L.push('ct-') } else if (set === 'mn') { const M0 = MON[d.cur || 'sar']; for (let i = 0; i < 3 + rnd(4); i++) L.push('mn.' + M0[2][rnd(M0[2].length)]); for (let i = 0; i < 1 + rnd(3); i++) L.push('mc.' + M0[3][rnd(M0[3].length)]) } else { const [x, y] = [[2, 4], [3, 6], [2, 6], [4, 8], [5, 10], [3, 12], [4, 12], [2, 3], [3, 4], [2, 5]][rnd(10)]; L = [set + '.' + x, set + '.' + y] } if (set === 'fc') { const [p, q] = L.map(k => +k.slice(3)); return A.set({ items: [mk('fc.' + p, { x: w * .36, y: h / 2 }), Object.assign(mk('fc.' + q, { x: w * .36, y: h / 2 }), { a: 360 / p })], sel: null, ms: null, qz: 1, hd: 1 }) }
        const out = []; if (set === 'fb') { let X = 40; L.forEach(k => { const v = +k.slice(3); out.push(mk(k, { x: r3(X + FW / v / 2), y: 91 })); X += FW / v }) } else if (set === 'ct') { let p = 0, q = 0; L.forEach(k => out.push(mk(k, k === 'ct' ? { x: 70 + (p++) * 66, y: 150 } : { x: 70 + (q++) * 66, y: 230 }))) } else L.forEach(k => { const z = mk(k, { x: 0, y: 0 }); out.push(mk(k, free(out, w, h, z.t, z.v))) }); return A.set({ items: out, sel: null, ms: null, qz: 1, hd: 1 }) }
      if (a === 'gdel') return A.set({ items: items.filter((_, i) => !(d.ms || []).includes(i)), ms: null, sel: null });
      if (a === 'gdup') { const n0 = items.length, add = (d.ms || []).map(i => Object.assign({}, items[i], { x: items[i].x + 30, y: items[i].y + 30 })); return A.set({ items: items.concat(add), ms: add.map((_, i) => n0 + i), sel: null }) }
      if (a === 'hd') return A.set({ hd: d.hd === 0 ? 1 : 0 });
      if (a === 'snap') return A.set({ snap: d.snap === 0 ? 1 : 0 });
      if (a === 'pen') { say('اكتب الآن فوق القطع — افتح ⚡ واضغط «✋ رجّع السحب» للعودة'); return A.set({ pen: 1 }) }
      if (a === 'hand') return A.set({ pen: 0 });
      if (a === 'join') return A.set({ join: !d.join });
      if (a === 'lb') return A.set({ lb: d.lb === 0 ? 1 : 0 });
      if (a.startsWith('cr:')) return A.set({ R: +a.slice(3), items: items.filter(p => Math.abs(p.x) <= +a.slice(3) && Math.abs(p.y) <= +a.slice(3)) });
      if (a === 'grp') { const g = group(items); if (!g) return say('لا توجد ١٠ قطع متشابهة لتجميعها'); return A.set({ items: g, sel: null }) }
      if (a === 'rnd') { const v = 100 + rnd(900), out = []; let n = 0; const put = (t, k) => { for (let i = 0; i < k; i++) { const p = free(out, w, h, t); out.push({ t, x: p.x, y: p.y, a: 0 }); n++ } }; put('f', Math.floor(v / 100)); put('r', Math.floor(v / 10) % 10); put('u', v % 10); return A.set({ items: out, sel: null }) }
      if (a === 'zp1') { for (const t of ['ct', 'ax2', 'ax', 'a1']) { const p = items.findIndex(q => q.t === t && !q.n), q = items.findIndex(z => z.t === t && z.n); if (p >= 0 && q >= 0) return A.set({ items: items.filter((_, i) => i !== p && i !== q), sel: null, ms: null }) } return say('لا يوجد زوج صفري') }
      if (a === 'zp') { const z = zeroPairs(items); if (!z) return say('لا توجد أزواج صفرية'); return A.set({ items: z, sel: null }) }
      if (a === 'tgr') return A.set({ items: tangram(w, h), sel: null });
      if (a === 'tgs') return A.set({ items: items.map(it => Object.assign({}, it, { x: r3(90 + Math.random() * (w - 180)), y: r3(90 + Math.random() * (h - 180)), a: 45 * rnd(8) })), sel: null });
      if (sel == null || !items[sel]) return;
      const it = items[sel];
      if (a.startsWith('rot:')) { it.a = ((it.a || 0) + +a.slice(4) * STEP(set, it) + 720) % 360; return A.set({ items }) }
      if (a === 'flip') { it.f = it.f ? 0 : 1; return A.set({ items }) }
      if (a === 'neg') { it.n = it.n ? 0 : 1; return A.set({ items }) }
      if (a === 'brk') { const b = breakUp(items, sel); if (b) return A.set({ items: b, sel: null }); return }
      if (a === 'dup') { items.push(Object.assign({}, it, { x: it.x + 24, y: it.y + 24 })); return A.set({ items, sel: items.length - 1 }) }
      if (a === 'del') { items.splice(sel, 1); return A.set({ items, sel: null }) }
    }
  };
  // a tray switched to writing shows "back to dragging" in its panel
  const ui0 = LIVE.mani.ui; LIVE.mani.ui = (o, A) => (o.d || {}).pen === 1 ? `<p class="mxlnote">الكتابة فوق القطع مفعّلة.</p><div class="mxlrow2">${H.btn('hand', '✋ رجّع سحب القطع', 'big')}</div>` : ui0(o, A);
  MX.MANI = SETS;
  const smp = (set, items, p) => ({ k: 'mani', d: { set, items, hd: 0 }, p: [0, 0, p[0], p[1]] });
  MX.SAMPLE = Object.assign(MX.SAMPLE || {}, {
    dn: smp('dn', [{ t: 'f', x: 130, y: 135, a: 0 }, { t: 'r', x: 285, y: 135, a: 0 }, { t: 'r', x: 320, y: 135, a: 0 }, { t: 'u', x: 370, y: 40, a: 0 }, { t: 'u', x: 370, y: 74, a: 0 }, { t: 'u', x: 370, y: 108, a: 0 }], [400, 270]),
    fb: smp('fb', [[1], [2, 2], [3, 3, 3], [4, 4, 4, 4]].flatMap((r0, j) => r0.map((v, i) => mk('fb.' + v, { x: 20 + FW / v * (i + .5), y: 40 + j * FH }))), [760, 250]), fc: smp('fc', [mk('fc.2', { x: 150, y: 145 }), Object.assign(mk('fc.4', { x: 150, y: 145 }), { a: 180 }), Object.assign(mk('fc.8', { x: 150, y: 145 }), { a: 270 })], [300, 290]),
    ct: smp('ct', at0.ct(), [520, 340]), rd: smp('rd', at0.rd(), [450, 250]), mn: smp('mn', at0.mn(), [580, 270]), at: smp('at', [{ t: 'ax2', x: 80, y: 80, a: 0 }, { t: 'ax', x: 170, y: 80, a: 0 }, { t: 'ax', x: 216, y: 80, a: 0, n: 1 }, { t: 'a1', x: 270, y: 45, a: 0 }], [310, 160]),
    pb: smp('pb', [{ t: 'hex', x: 80, y: 90, a: 0 }, { t: 'rh', x: 210, y: 60, a: 0 }, { t: 'trap', x: 220, y: 130, a: 0 }, { t: 'tri', x: 330, y: 65, a: 0 }, { t: 'sq', x: 340, y: 135, a: 0 }], [400, 190]), tg: smp('tg', tangram(380, 280), [380, 280]), gi: Object.assign(smp('gi', rosette(240, 240), [480, 480]), {}),
    cp: { k: 'mani', d: { set: 'cp', R: 4, items: [{ x: 2, y: 3 }, { x: -3, y: -1 }] }, p: [0, 0, 340, 340] }
  });
  MX.INFO = Object.assign(MX.INFO || {}, { fb: ['pm', 'كسور شريط جدار مقارنة جمع كسر متكافئ'], fc: ['pm', 'كسور دائرة قطاع بيتزا'], ct: ['m', 'اعداد صحيحة موجب سالب زوج صفري'], rd: ['p', 'كويزنير قضبان مكونات عشرة جمع'], mn: ['p', 'نقود فلوس عملة ريال جنيه درهم دينار شراء باقي'], gi: ['pms', 'زخرفة اسلامية جيره تبليط فن تماثل نجمة'] });
})(window);

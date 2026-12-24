/* BoardPlus: free manipulatives (Polypad-style) — one "tray" object on the board holds many pieces you drag by hand:
   base-ten blocks (break a ten into ones, group ten ones into a ten), algebra tiles (flip the sign, remove zero pairs),
   pattern blocks and tangram (rotate, flip), and a coordinate plane (tap to place points).
   Pieces live in o.d.items = [{ t, x, y, a, f, n }] (local px, centre-based) and sync / undo like every board object. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.MANI) return;
  const R = MX.R, SZ = MX.SZ, { fr, alpha, clamp, INK, SANS, TAU } = MX.U, LIVE = MX.LIVE;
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
  const shapeOf = it => SHAPE[it.t] || SHAPE[it.t.replace(/2$/, '')] || rect(30, 30);
  MX.maniPoly = it => { const a = (it.a || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), f = it.f ? -1 : 1; return shapeOf(it).map(([x, y]) => { x *= f; return [it.x + x * ca - y * sa, it.y + x * sa + y * ca] }) };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c };

  /* ---------- totals ---------- */
  const dnVal = items => items.reduce((s, it) => s + ({ u: 1, r: 10, f: 100, k: 1000 }[it.t] || 0), 0);
  function algExpr(items) {
    const c = { ax2: 0, ax: 0, a1: 0 }; items.forEach(it => { if (it.t in c) c[it.t] += it.n ? -1 : 1 });
    const parts = []; [['ax2', 'x²'], ['ax', 'x'], ['a1', '']].forEach(([k, s]) => { const v = c[k]; if (!v) return; const abs = Math.abs(v), t = (abs === 1 && s ? '' : abs) + s; parts.push((v < 0 ? (parts.length ? ' − ' : '−') : (parts.length ? ' + ' : '')) + t) });
    return parts.join('') || '0';
  }

  /* ---------- drawing ---------- */
  function cube(c, x, y, s, col) { const k = s * .28; c.fillStyle = col; c.fillRect(x, y + k, s, s); c.fillStyle = alpha('#ffffff', .35); c.beginPath(); c.moveTo(x, y + k); c.lineTo(x + k, y); c.lineTo(x + s + k, y); c.lineTo(x + s, y + k); c.closePath(); c.fill(); c.fillStyle = alpha('#000000', .2); c.beginPath(); c.moveTo(x + s, y + k); c.lineTo(x + s + k, y); c.lineTo(x + s + k, y + s); c.lineTo(x + s, y + s + k); c.closePath(); c.fill() }
  function piece(c, it, sel, X, Y) {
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
    if (it.t[0] === 'a') { const lb = (it.n ? '−' : '') + NAME[it.t]; c.save(); c.font = `800 ${it.t === 'a1' ? 18 : 22}px ${SANS}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'ltr'; c.translate(X + it.x, Y + it.y); c.rotate((it.a || 0) * Math.PI / 180); c.fillText(lb, 0, 0); c.restore() }
  }
  R.mani = function (c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, Hh = y1 - y0, set = d.set || 'dn', items = d.items || [];
    c.save(); c.fillStyle = '#fbfcff'; c.strokeStyle = '#d5dbea'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(x0, y0, W, Hh, 16) : c.rect(x0, y0, W, Hh); c.fill(); c.stroke(); c.clip();
    if (set === 'cp') return drawPlane(c, s, x0, y0, W, Hh), c.restore();
    c.strokeStyle = '#eef1f8'; c.lineWidth = 1; for (let x = x0 + 20; x < x1; x += 20) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke() } for (let y = y0 + 20; y < y1; y += 20) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke() }
    items.forEach((it, i) => piece(c, it, d.sel === i, x0, y0));
    let head = '';
    if (set === 'dn') head = 'القيمة = ' + MX.dig(dnVal(items));
    else if (set === 'at') head = MX.dig(algExpr(items));
    else head = MX.dig(items.length) + ' قطعة';
    if (d.hd !== 0) { c.font = `800 26px ${SANS}`; c.textBaseline = 'top'; c.fillStyle = '#5a2ea6'; c.textAlign = 'right'; c.direction = set === 'at' ? 'ltr' : 'rtl'; if (set === 'at') { c.textAlign = 'left'; c.fillText(head, x0 + 16, y0 + 12) } else c.fillText(head, x1 - 16, y0 + 12) }
    c.restore();
  };
  function planeGeo(d, W, Hh) { const N = clamp(d.R | 0 || 6, 3, 15), m = 34, sc = Math.min(W - 2 * m, Hh - 2 * m) / (2 * N), cx = W / 2, cy = Hh / 2; return { N, sc, cx, cy } }
  function drawPlane(c, s, x0, y0, W, Hh) {
    const d = s.d || {}, g = planeGeo(d, W, Hh), X = v => x0 + g.cx + v * g.sc, Y = v => y0 + g.cy - v * g.sc, pts = d.items || [];
    c.lineWidth = 1; for (let i = -g.N; i <= g.N; i++) { c.strokeStyle = i ? '#e3e8f3' : '#1d2640'; c.lineWidth = i ? 1 : 2.5; c.beginPath(); c.moveTo(X(i), Y(-g.N)); c.lineTo(X(i), Y(g.N)); c.stroke(); c.beginPath(); c.moveTo(X(-g.N), Y(i)); c.lineTo(X(g.N), Y(i)); c.stroke() }
    c.font = `600 13px ${SANS}`; c.fillStyle = '#7a859c'; c.textAlign = 'center'; c.textBaseline = 'top'; c.direction = 'ltr';
    for (let i = -g.N; i <= g.N; i++) if (i) { c.fillText(MX.dig(i), X(i), Y(0) + 4); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(MX.dig(i), X(0) - 5, Y(i)); c.textAlign = 'center'; c.textBaseline = 'top' }
    c.font = `800 18px ${SANS}`; c.fillStyle = '#1d2640'; c.fillText('x', X(g.N) - 8, Y(0) + 18); c.fillText('y', X(0) + 14, Y(g.N) - 2);
    if (d.join && pts.length > 1) { c.strokeStyle = '#2f5bd3'; c.lineWidth = 3; c.fillStyle = alpha('#2f5bd3', .12); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))); if (pts.length > 2) { c.closePath(); c.fill() } c.stroke() }
    pts.forEach((p, i) => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]; c.fillStyle = d.sel === i ? '#e07b16' : '#e0242f'; c.beginPath(); c.arc(X(p.x), Y(p.y), 8, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      if (d.lb !== 0) { c.font = `800 17px ${SANS}`; c.fillStyle = '#1d2640'; c.textAlign = 'left'; c.textBaseline = 'bottom'; c.direction = 'ltr'; c.fillText(`${L}(\u2066${MX.dig(p.x)}\u2069, \u2066${MX.dig(p.y)}\u2069)`, X(p.x) + 9, Y(p.y) - 6) } });
  }
  SZ.mani = d => ({ dn: [1060, 660], at: [880, 520], pb: [820, 520], tg: [760, 560], cp: [560, 560] })[d.set || 'dn'] || [800, 520];
  MX.kinds.mani = { label: 'قطع حرة' };

  /* ---------- palette & insertion ---------- */
  const SETS = {
    dn: { title: 'قطع دينز', add: ['u', 'r', 'f', 'k'] },
    at: { title: 'القطع الجبرية', add: ['ax2', 'ax', 'a1'] },
    pb: { title: 'أشكال الأنماط', add: ['hex', 'trap', 'rh', 'tri', 'sq', 'th'] },
    tg: { title: 'التانجرام', add: [] },
    cp: { title: 'المستوى الإحداثي', add: [] }
  };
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
    const items = k === 'tg' ? tangram(w, h) : k === 'dn' ? [{ t: 'r', x: 240, y: 250, a: 0 }, { t: 'r', x: 280, y: 250, a: 0 }, { t: 'u', x: 360, y: 180, a: 0 }, { t: 'u', x: 392, y: 180, a: 0 }, { t: 'u', x: 424, y: 180, a: 0 }] : [];
    return MX.insert({ k: 'mani', d: { set: k, items } });
  };
  MX.TILES.push(['dn', '🧱', 'قطع دينز', 'آحاد وعشرات ومئات تكسرها وتجمعها', '#2f9e6a'], ['at', '🟩', 'القطع الجبرية', 'x² و x و ١ والأزواج الصفرية', '#3d7be0'], ['pb', '🔷', 'أشكال الأنماط', 'سداسي ومعين وشبه منحرف تلفّها وتركّبها', '#f08a24'], ['tg', '🧩', 'التانجرام', 'سبع قطع تكوّن منها أشكالًا', '#e0463a'], ['cp', '📍', 'المستوى الإحداثي', 'المس لوضع نقطة واقرأ إحداثياتها', '#7b3fc4']);
  MX.CATS.splice(1, 0, ['قطع تتحرك بحرية', ['dn', 'at', 'pb', 'tg', 'cp']]);

  /* ---------- touching the tray: drag, double-tap, tap ---------- */
  const hitAt = (items, x, y) => { for (let i = items.length - 1; i >= 0; i--) if (inPoly(MX.maniPoly(items[i]), x, y)) return i; let best = -1, bd = 1e9; items.forEach((it, i) => { const P = MX.maniPoly(it); P.forEach((p, j) => { const q = P[(j + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], L = dx * dx + dy * dy || 1, u = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / L, 0, 1), dd = Math.hypot(p[0] + u * dx - x, p[1] + u * dy - y); if (dd < bd) { bd = dd; best = i } }) }); return bd < 14 ? best : -1 };   // touches near a thin piece still count
  const bbox = it => { const P = MX.maniPoly(it); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; P.forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) }); return [a, b, c, d] };
  function free(items, w, h, t) {             // the first empty spot, reading from the top
    const S = shapeOf({ t: t || 'u' }), xs = S.map(p => p[0]), ys = S.map(p => p[1]), hw = (Math.max(...xs) - Math.min(...xs)) / 2, hh = (Math.max(...ys) - Math.min(...ys)) / 2, B = items.map(bbox);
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
    for (const t of ['ax2', 'ax', 'a1']) { for (; ;) { const p = out.findIndex(it => it.t === t && !it.n), q = out.findIndex(it => it.t === t && it.n); if (p < 0 || q < 0) break; out.splice(Math.max(p, q), 1); out.splice(Math.min(p, q), 1); n++ } }
    return n ? out : null;
  }
  /* magnetic snapping: a dropped piece moves the little bit needed so its nearest corner sits exactly on a corner (or on an edge) of a piece next to it */
  function snapTo(items, i) {
    const P = MX.maniPoly(items[i]), R0 = 18; let best = null, bd = R0;
    items.forEach((q, j) => { if (j === i) return; const Q = MX.maniPoly(q);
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
      const i = hitAt(items, x, y); if (i < 0) return { i: -1 };
      return { i, dx: items[i].x - x, dy: items[i].y - y };
    },
    sMove(o, g, x, y, w, h) {
      const d = o.d || {}, items = (d.items || []).slice(); if (g.i < 0) return null;
      if (d.set === 'cp') { const p = { x: clamp(Math.round((x - g.g.cx) / g.g.sc), -g.g.N, g.g.N), y: clamp(Math.round((g.g.cy - y) / g.g.sc), -g.g.N, g.g.N) }; items[g.i] = p; return { items, sel: g.i } }
      if (!g.top) { const it = items.splice(g.i, 1)[0]; items.push(it); g.i = items.length - 1; g.top = 1 }
      items[g.i] = Object.assign({}, items[g.i], { x: r3(x + g.dx), y: r3(y + g.dy) }); return { items, sel: g.i };
    },
    sUp(o, g, x, y, w, h, A, moved) {
      const d = o.d || {}, items = (d.items || []).slice();
      if (moved) { if (g.i >= 0 && d.set !== 'cp') { const it = items[g.i]; if (it && (it.x < -20 || it.y < -20 || it.x > w + 20 || it.y > h + 20)) { items.splice(g.i, 1); A.setLive({ items, sel: null }); say('حُذفت القطعة') } else if (it && d.snap !== 0) { const sn = snapTo(items, g.i); if (sn) { items[g.i] = Object.assign({}, it, { x: r3(it.x + sn[0]), y: r3(it.y + sn[1]) }); A.setLive({ items }) } } } return A.endLive() }
      const now = performance.now(), dbl = now - lastTap.t < 380 && lastTap.i === g.i && g.i >= 0; lastTap = { t: now, i: g.i };
      if (d.set === 'cp') { if (dbl) { items.splice(g.i, 1); lastTap.t = 0; return A.set({ items, sel: null }) } if (g.i >= 0) return A.set({ sel: g.i }); if (g.add) { items.push(g.add); return A.set({ items, sel: items.length - 1 }) } return }
      if (g.i < 0) return d.sel != null ? A.set({ sel: null }) : null;
      if (!dbl) return d.sel !== g.i ? A.set({ sel: g.i }) : null;
      lastTap.t = 0; const it = items[g.i];
      if (d.set === 'dn') { const b = breakUp(items, g.i); if (b) { say('كسرناها ١٠ قطع'); return A.set({ items: b, sel: null }) } return }
      if (d.set === 'at') { items[g.i] = Object.assign({}, it, { n: it.n ? 0 : 1 }); return A.set({ items, sel: g.i }) }
      items[g.i] = Object.assign({}, it, { a: ((it.a || 0) + (d.set === 'tg' ? 45 : 30)) % 360 }); return A.set({ items, sel: g.i });
    },
    ui(o, A) {
      const d = o.d || {}, set = d.set || 'dn', S = SETS[set], items = d.items || [], sel = d.sel != null && items[d.sel] ? d.sel : null;
      if (set === 'cp') return `<p class="mxlnote">المس المستوى لوضع نقطة، اسحبها لتحريكها، والمسها مرتين لحذفها.</p>`
        + H.row('المدى', H.seg([['cr:5', A.dig(5), 5], ['cr:6', A.dig(6), 6], ['cr:10', A.dig(10), 10]], clamp(d.R | 0 || 6, 3, 15)))
        + `<div class="mxlrow2">${H.btn('join', d.join ? 'افصل النقاط' : '🔗 اربط النقاط بشكل')}${H.btn('lb', d.lb === 0 ? 'أظهر الإحداثيات' : '؟ أخفِ الإحداثيات')}${H.btn('clr', '↺ مسح النقاط', 'red')}</div>`
        + `<p class="mxlnote" dir="ltr">${items.map((p, i) => `${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]}(\u2066${A.dig(p.x)}\u2069, \u2066${A.dig(p.y)}\u2069)`).join('  ') || '—'}</p>`;
      const add = S.add.length ? H.row('أضف', S.add.map(t => H.btn('ad:' + t, NAME[t])).join('')) : '';
      const tools = sel != null ? `<div class="mxlrow2">${set === 'pb' || set === 'tg' ? H.btn('rot:-1', '↺ دوّر') + H.btn('rot:1', '↻ دوّر') + H.btn('flip', '⇋ اقلب') : ''}${set === 'at' ? H.btn('neg', '± اعكس الإشارة') : ''}${set === 'dn' && items[sel].t !== 'u' ? H.btn('brk', '✂ اكسرها ١٠') : ''}${H.btn('dup', '⧉ كرّر')}${H.btn('del', '🗑 احذف', 'red')}</div>` : '';
      const extra = set === 'dn' ? `<div class="mxlrow2">${H.btn('grp', '🔗 اجمع كل ١٠ في قطعة')}${H.btn('rnd', '🎲 عدد عشوائي')}</div><p class="mxlnote">المس العشرة مرتين لتكسرها ١٠ آحاد.</p>`
        : set === 'at' ? `<div class="mxlrow2">${H.btn('zp', '⚖ احذف الأزواج الصفرية')}</div><p class="mxlnote">المس القطعة مرتين لتعكس إشارتها (الأحمر سالب).</p>`
        : set === 'tg' ? `<div class="mxlrow2">${H.btn('tgr', '↺ رجّع المربع')}${H.btn('tgs', '🎲 بعثر القطع')}</div><p class="mxlnote">المس القطعة مرتين لتدويرها ٤٥°.</p>`
        : `<p class="mxlnote">المس القطعة مرتين لتدويرها ٣٠°.</p>`;
      return add + tools + extra + `<div class="mxlrow2">${H.btn('snap', d.snap === 0 ? '🧲 شغّل المغناطيس' : '🧲 المغناطيس شغال — أوقفه')}${H.btn('hd', d.hd === 0 ? 'أظهر العدّ' : 'إخفاء العدّ')}${H.btn('pen', '✏️ اكتب فوق القطع')}${H.btn('clr', '🧹 مسح الكل', 'red')}</div>`;
    },
    act(a, o, A) {
      const d = o.d || {}, set = d.set || 'dn', items = (d.items || []).map(x => Object.assign({}, x)), sel = d.sel, f = fr(o.p), w = f[2] - f[0], h = f[3] - f[1];
      if (a.startsWith('ad:')) { const t = a.slice(3), p = free(items, w, h, t); items.push({ t, x: p.x, y: p.y, a: 0 }); return A.set({ items, sel: items.length - 1 }) }
      if (a === 'clr') return A.set({ items: set === 'tg' ? tangram(w, h) : [], sel: null });
      if (a === 'hd') return A.set({ hd: d.hd === 0 ? 1 : 0 });
      if (a === 'snap') return A.set({ snap: d.snap === 0 ? 1 : 0 });
      if (a === 'pen') { say('اكتب الآن فوق القطع — افتح ⚡ واضغط «✋ رجّع السحب» للعودة'); return A.set({ pen: 1 }) }
      if (a === 'hand') return A.set({ pen: 0 });
      if (a === 'join') return A.set({ join: !d.join });
      if (a === 'lb') return A.set({ lb: d.lb === 0 ? 1 : 0 });
      if (a.startsWith('cr:')) return A.set({ R: +a.slice(3), items: items.filter(p => Math.abs(p.x) <= +a.slice(3) && Math.abs(p.y) <= +a.slice(3)) });
      if (a === 'grp') { const g = group(items); if (!g) return say('لا توجد ١٠ قطع متشابهة لتجميعها'); return A.set({ items: g, sel: null }) }
      if (a === 'rnd') { const v = 100 + rnd(900), out = []; let n = 0; const put = (t, k) => { for (let i = 0; i < k; i++) { const p = free(out, w, h, t); out.push({ t, x: p.x, y: p.y, a: 0 }); n++ } }; put('f', Math.floor(v / 100)); put('r', Math.floor(v / 10) % 10); put('u', v % 10); return A.set({ items: out, sel: null }) }
      if (a === 'zp') { const z = zeroPairs(items); if (!z) return say('لا توجد أزواج صفرية'); return A.set({ items: z, sel: null }) }
      if (a === 'tgr') return A.set({ items: tangram(w, h), sel: null });
      if (a === 'tgs') return A.set({ items: items.map(it => Object.assign({}, it, { x: r3(90 + Math.random() * (w - 180)), y: r3(90 + Math.random() * (h - 180)), a: 45 * rnd(8) })), sel: null });
      if (sel == null || !items[sel]) return;
      const it = items[sel];
      if (a.startsWith('rot:')) { it.a = ((it.a || 0) + +a.slice(4) * (set === 'tg' ? 45 : 30) + 360) % 360; return A.set({ items }) }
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
})(window);

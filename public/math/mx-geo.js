/* BoardPlus: dynamic geometry (GeoGebra-style). A construction is a list of objects that refer to each other:
   free points, points on objects, intersections, lines, circles, perpendiculars, measures… Move a point and everything
   that was built from it follows. d = { ob: [{ i, t, … }], g: grid, ax: axes, sn: snap, pk: picked ids, pv: preview }.
   Local units: 40 px = 1; the origin is the middle of the frame. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.GEO) return;
  const R = MX.R, SZ = MX.SZ, U = MX.U, { fr, alpha, clamp, INK, SANS, TAU } = U, LIVE = MX.LIVE, H = MX.liveH;
  const say = (m, r) => { try { toast(m, r) } catch (e) { } }, r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
  const UN = 40, hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), COLS = ['#2f5bd3', '#1f9d55', '#e07b16', '#7b3fc4', '#0e9f9f', '#d6336c'];

  /* ---------- geometry ---------- */
  const foot = (p, l) => { const dx = l.x2 - l.x1, dy = l.y2 - l.y1, q = dx * dx + dy * dy || 1e-9, t = ((p.x - l.x1) * dx + (p.y - l.y1) * dy) / q; return { x: l.x1 + t * dx, y: l.y1 + t * dy, t } };
  const inside = (l, t) => l.kind === 'L' || (l.kind === 'R' ? t >= -1e-6 : t >= -1e-6 && t <= 1 + 1e-6);
  function meet(a, b, n) {
    if (!a || !b) return null; if (a.k === 'c' && b.k === 'l') return meet(b, a, n);
    if (a.k === 'l' && b.k === 'l') {
      const d1x = a.x2 - a.x1, d1y = a.y2 - a.y1, d2x = b.x2 - b.x1, d2y = b.y2 - b.y1, D = d1x * d2y - d1y * d2x; if (Math.abs(D) < 1e-7) return null;
      const t = ((b.x1 - a.x1) * d2y - (b.y1 - a.y1) * d2x) / D, u = ((b.x1 - a.x1) * d1y - (b.y1 - a.y1) * d1x) / D; return inside(a, t) && inside(b, u) ? { x: a.x1 + t * d1x, y: a.y1 + t * d1y } : null;
    }
    if (a.k === 'l' && b.k === 'c') { const f = foot(b, a), h = hyp(f, b); if (h > b.r + 1e-6) return null; const L = Math.hypot(a.x2 - a.x1, a.y2 - a.y1) || 1, s = Math.sqrt(Math.max(0, b.r * b.r - h * h)) / L, t = f.t + (n ? s : -s); return inside(a, t) ? { x: a.x1 + t * (a.x2 - a.x1), y: a.y1 + t * (a.y2 - a.y1) } : null }
    if (a.k === 'c' && b.k === 'c') { const d = hyp(a, b); if (d < 1e-6 || d > a.r + b.r + 1e-6 || d < Math.abs(a.r - b.r) - 1e-6) return null; const q = (a.r * a.r - b.r * b.r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a.r * a.r - q * q)) * (n ? 1 : -1), ex = (b.x - a.x) / d, ey = (b.y - a.y) / d; return { x: a.x + q * ex - h * ey, y: a.y + q * ey + h * ex } }
    return null;
  }
  const circ3 = (a, b, c) => { const D = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(D) < 1e-6) return null; const A = a.x * a.x + a.y * a.y, B = b.x * b.x + b.y * b.y, C = c.x * c.x + c.y * c.y, x = (A * (b.y - c.y) + B * (c.y - a.y) + C * (a.y - b.y)) / D, y = (A * (c.x - b.x) + B * (a.x - c.x) + C * (b.x - a.x)) / D; return { k: 'c', x, y, r: Math.hypot(a.x - x, a.y - y) } };
  const line = (x1, y1, x2, y2, kind) => ({ k: 'l', x1, y1, x2, y2, kind });
  const P = p => ({ k: 'p', x: p.x, y: p.y });
  const F = {
    P: o => P(o),
    PO: (o, g) => { const l = g(o.on); if (!l) return null; if (l.k === 'l') { let u = o.u; if (l.kind === 'S') u = clamp(u, 0, 1); else if (l.kind === 'R') u = Math.max(0, u); return P({ x: l.x1 + u * (l.x2 - l.x1), y: l.y1 + u * (l.y2 - l.y1) }) } if (l.k === 'c') return P({ x: l.x + l.r * Math.cos(o.u), y: l.y + l.r * Math.sin(o.u) }); return null },
    PI: (o, g) => { const p = meet(g(o.a), g(o.b), o.n); return p && P(p) },
    M: (o, g) => { const a = g(o.a), b = g(o.b); return a && b && P({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) },
    CG: (o, g) => { const q = o.v.map(g); return q.every(Boolean) ? P({ x: q.reduce((s, p) => s + p.x, 0) / q.length, y: q.reduce((s, p) => s + p.y, 0) / q.length }) : null },
    CC: (o, g) => { const c = g(o.a); return c && P(c) },
    RF: (o, g) => { const p = g(o.p), l = g(o.l); if (!p || !l) return null; const f = foot(p, l); return P({ x: 2 * f.x - p.x, y: 2 * f.y - p.y }) },
    RT: (o, g) => { const p = g(o.p), c = g(o.c); if (!p || !c) return null; const a = o.d * Math.PI / 180, dx = p.x - c.x, dy = p.y - c.y; return P({ x: c.x + dx * Math.cos(a) + dy * Math.sin(a), y: c.y - dx * Math.sin(a) + dy * Math.cos(a) }) },
    S: (o, g) => { const a = g(o.a), b = g(o.b); return a && b && line(a.x, a.y, b.x, b.y, 'S') },
    L: (o, g) => { const a = g(o.a), b = g(o.b); return a && b && line(a.x, a.y, b.x, b.y, 'L') },
    R: (o, g) => { const a = g(o.a), b = g(o.b); return a && b && line(a.x, a.y, b.x, b.y, 'R') },
    PP: (o, g) => { const p = g(o.p), l = g(o.l); return p && l && line(p.x, p.y, p.x - (l.y2 - l.y1), p.y + (l.x2 - l.x1), 'L') },
    PL: (o, g) => { const p = g(o.p), l = g(o.l); return p && l && line(p.x, p.y, p.x + (l.x2 - l.x1), p.y + (l.y2 - l.y1), 'L') },
    PB: (o, g) => { const a = g(o.a), b = g(o.b); if (!a || !b) return null; const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; return line(x, y, x - (b.y - a.y), y + (b.x - a.x), 'L') },
    AB: (o, g) => { const a = g(o.a), b = g(o.b), c = g(o.c); if (!a || !b || !c) return null; const u = hyp(a, b) || 1, v = hyp(c, b) || 1; let x = (a.x - b.x) / u + (c.x - b.x) / v, y = (a.y - b.y) / u + (c.y - b.y) / v; if (Math.hypot(x, y) < 1e-6) { x = -(a.y - b.y) / u; y = (a.x - b.x) / u } const s = 60 / Math.hypot(x, y); return line(b.x, b.y, b.x + x * s, b.y + y * s, 'R') },
    C: (o, g) => { const a = g(o.a), b = g(o.b); return a && b && { k: 'c', x: a.x, y: a.y, r: hyp(a, b) } },
    C3: (o, g) => { const a = g(o.a), b = g(o.b), c = g(o.c); return a && b && c && circ3(a, b, c) },
    G: (o, g) => { const q = o.v.map(g); return q.every(Boolean) ? { k: 'g', pts: q } : null },
    A: (o, g) => { const a = g(o.a), b = g(o.b), c = g(o.c); if (!a || !b || !c) return null; let t = Math.abs(Math.atan2((a.x - b.x) * (c.y - b.y) - (a.y - b.y) * (c.x - b.x), (a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y))) * 180 / Math.PI; return { k: 'a', a, b, c, v: t } },
    D: (o, g) => { const a = g(o.a), b = g(o.b); return a && b && { k: 'd', a, b, v: hyp(a, b) / UN } },
    AR: (o, g) => { const q = g(o.g); if (!q) return null; if (q.k === 'c') return { k: 'ar', x: q.x, y: q.y, v: Math.PI * q.r * q.r / UN / UN }; if (q.k !== 'g') return null; let s = 0, x = 0, y = 0; q.pts.forEach((p, i) => { const n = q.pts[(i + 1) % q.pts.length]; s += p.x * n.y - n.x * p.y; x += p.x; y += p.y }); return { k: 'ar', x: x / q.pts.length, y: y / q.pts.length, v: Math.abs(s) / 2 / UN / UN } }
  };
  function solve(ob) { const by = new Map(ob.map(o => [o.i, o])), out = new Map(), g = i => { if (out.has(i)) return out.get(i); out.set(i, null); const o = by.get(i); let v = null; if (o && F[o.t]) try { v = F[o.t](o, g) || null } catch (e) { } out.set(i, v); return v }; ob.forEach(o => g(o.i)); return out }
  const refs = o => [o.a, o.b, o.c, o.p, o.l, o.on, o.g].concat(o.v || []).filter(x => x != null);
  function drop(ob, i) { const bad = new Set([i]); let more = true; while (more) { more = false; ob.forEach(o => { if (!bad.has(o.i) && refs(o).some(r => bad.has(r))) { bad.add(o.i); more = true } }) } return ob.filter(o => !bad.has(o.i)) }
  const nid = ob => ob.reduce((m, o) => Math.max(m, o.i), 0) + 1, isPt = t => ['P', 'PO', 'PI', 'M', 'CG', 'CC', 'RF', 'RT'].includes(t);
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', newName = ob => { const u = new Set(ob.map(o => o.nm)); for (let n = 0; n < 6; n++) for (const l of ABC) { const k = l + (n ? '_' + n : ''); if (!u.has(k)) return k } return '' };

  /* ---------- drawing ---------- */
  function ends(l, W, Hh) { if (l.kind === 'S') return [l.x1, l.y1, l.x2, l.y2]; const L = Math.hypot(l.x2 - l.x1, l.y2 - l.y1) || 1, k = (W + Hh) * 2 / L, dx = (l.x2 - l.x1) * k, dy = (l.y2 - l.y1) * k; return l.kind === 'R' ? [l.x1, l.y1, l.x1 + dx, l.y1 + dy] : [l.x1 - dx, l.y1 - dy, l.x1 + dx, l.y1 + dy] }
  R.geo = function (c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, Hh = y1 - y0, ob = d.ob || [], V = solve(ob), pk = new Set(d.pk || []), cx = W / 2, cy = Hh / 2;
    c.save(); c.translate(x0, y0); c.fillStyle = '#fff'; c.strokeStyle = '#d5dbea'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(0, 0, W, Hh, 16) : c.rect(0, 0, W, Hh); c.fill(); c.stroke(); c.clip();
    if (d.g !== 0) { c.strokeStyle = '#edf0f7'; c.lineWidth = 1; c.beginPath(); for (let x = cx % UN; x < W; x += UN) { c.moveTo(x, 0); c.lineTo(x, Hh) } for (let y = cy % UN; y < Hh; y += UN) { c.moveTo(0, y); c.lineTo(W, y) } c.stroke() }
    if (d.ax) {
      c.strokeStyle = '#44506a'; c.fillStyle = '#44506a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, cy); c.lineTo(W, cy); c.moveTo(cx, Hh); c.lineTo(cx, 0); c.stroke(); U.arrowHead(c, W - 3, cy, 0, 13, 6); U.arrowHead(c, cx, 3, -Math.PI / 2, 13, 6);
      for (let i = -Math.floor(cx / UN); i * UN < cx - 20; i++) if (i) U.txt(c, MX.dig(i), cx + i * UN, cy + 14, 14, 'center', '#7a859c'); for (let i = -Math.floor(cy / UN); i * UN < cy - 20; i++) if (i) U.txt(c, MX.dig(i), cx - 7, cy - i * UN, 14, 'right', '#7a859c');
      U.fm(c, 'x', W - 14, cy - 18, 22, INK); U.fm(c, 'y', cx + 18, 16, 22, INK);
    }
    c.lineCap = 'round'; c.lineJoin = 'round';
    const col = (o, df) => o.cl || df, glow = (o, w) => { if (pk.has(o.i)) { c.save(); c.strokeStyle = 'rgba(224,123,22,.35)'; c.lineWidth = w + 9; c.stroke(); c.restore() } };
    ob.forEach(o => { const v = V.get(o.i); if (!v || v.k !== 'g' || o.h) return; c.beginPath(); v.pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.fillStyle = alpha(col(o, '#2f5bd3'), pk.has(o.i) ? .28 : .13); c.fill(); c.strokeStyle = col(o, '#2f5bd3'); c.lineWidth = 3; c.stroke() });
    ob.forEach(o => { const v = V.get(o.i); if (!v || o.h) return;
      if (v.k === 'c') { c.beginPath(); c.arc(v.x, v.y, v.r, 0, TAU); glow(o, 3); c.strokeStyle = col(o, '#1f9d55'); c.lineWidth = 3; c.stroke() }
      else if (v.k === 'l') { const e = ends(v, W, Hh); c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(e[2], e[3]); glow(o, 3); const help = !['S', 'L', 'R'].includes(o.t); c.strokeStyle = col(o, help ? '#e07b16' : '#22304f'); c.lineWidth = help ? 2.2 : 3; if (help) c.setLineDash([10, 7]); c.stroke(); c.setLineDash([]) } });
    /* whole degrees that still add up: the measured angles of one polygon are rounded together */
    const RD = new Map(); ob.forEach(o => { if (o.t !== 'G') return; const n = o.v.length, A = o.v.map((b, i) => { const p = o.v[(i + n - 1) % n], q = o.v[(i + 1) % n]; return ob.find(z => z.t === 'A' && z.b === b && ((z.a === p && z.c === q) || (z.a === q && z.c === p))) }); if (!A.every(Boolean)) return; const v = A.map(z => (V.get(z.i) || {}).v || 0), T = Math.round(v.reduce((a, b) => a + b, 0)), fl = v.map(Math.floor); if (T !== (n - 2) * 180) return; let left = T - fl.reduce((a, b) => a + b, 0); v.map((x, i) => [x - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { fl[i]++; left-- } }); A.forEach((z, i) => RD.set(z.i, fl[i])) });
    const labels = [];
    ob.forEach(o => { const v = V.get(o.i); if (!v || o.h) return;
      if (v.k === 'a') {
        const a1 = Math.atan2(v.a.y - v.b.y, v.a.x - v.b.x), a2 = Math.atan2(v.c.y - v.b.y, v.c.x - v.b.x); let df = ((a2 - a1) % TAU + TAU) % TAU; const ccw = df > Math.PI, md = a1 + (ccw ? -(TAU - df) / 2 : df / 2), rr = clamp(Math.min(hyp(v.a, v.b), hyp(v.c, v.b)) * .3, 18, 38), cl = col(o, '#e0242f');
        c.strokeStyle = cl; c.lineWidth = 2.6; c.fillStyle = alpha(cl, .16);
        if (Math.abs(v.v - 90) < .25) { const q = rr * .72, e1 = [Math.cos(a1) * q, Math.sin(a1) * q], e2 = [Math.cos(a2) * q, Math.sin(a2) * q]; c.beginPath(); c.moveTo(v.b.x + e1[0], v.b.y + e1[1]); c.lineTo(v.b.x + e1[0] + e2[0], v.b.y + e1[1] + e2[1]); c.lineTo(v.b.x + e2[0], v.b.y + e2[1]); c.stroke() }
        else { c.beginPath(); c.moveTo(v.b.x, v.b.y); c.arc(v.b.x, v.b.y, rr, a1, a2, ccw); c.closePath(); c.fill(); c.beginPath(); c.arc(v.b.x, v.b.y, rr, a1, a2, ccw); c.stroke() }
        labels.push([d.qz ? '؟' : MX.dig(RD.has(o.i) ? RD.get(o.i) : Math.round(v.v)) + '°', v.b.x + Math.cos(md) * (rr + 22), v.b.y + Math.sin(md) * (rr + 18), cl]);
      } else if (v.k === 'd') { const mx = (v.a.x + v.b.x) / 2, my = (v.a.y + v.b.y) / 2, L = hyp(v.a, v.b) || 1; let nx = -(v.b.y - v.a.y) / L, ny = (v.b.x - v.a.x) / L; if (ny > 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny } labels.push([d.qz ? '؟' : MX.dig(r1(v.v)), mx + nx * 20, my + ny * 18, col(o, '#0b6bcb')]) }
      else if (v.k === 'ar') labels.push([d.qz ? '؟' : 'المساحة ' + MX.dig(r1(v.v)), v.x, v.y, col(o, '#7b3fc4')]) });
    labels.forEach(([t, x, y, cl]) => { c.font = `700 19px ${SANS}`; const w = c.measureText(t).width + 12; c.fillStyle = 'rgba(255,255,255,.86)'; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 13, w, 26, 8) : c.rect(x - w / 2, y - 13, w, 26); c.fill(); c.fillStyle = cl; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = /[ء-ي]/.test(t) ? 'rtl' : 'ltr'; c.fillText(t, x, y + 1) });
    let gx = 0, gy = 0, gn = 0; V.forEach(v => { if (v && v.k === 'p') { gx += v.x; gy += v.y; gn++ } }); gx /= gn || 1; gy /= gn || 1;       // names stand on the outer side of the drawing
    ob.forEach(o => { const v = V.get(o.i); if (!v || v.k !== 'p' || o.h) return; const free = o.t === 'P', on = o.t === 'PO', rr = free || on ? 8 : 6; if (pk.has(o.i)) { c.fillStyle = 'rgba(224,123,22,.35)'; c.beginPath(); c.arc(v.x, v.y, rr + 8, 0, TAU); c.fill() }
      c.fillStyle = col(o, free ? '#2f5bd3' : on ? '#0e9f9f' : '#56617a'); c.beginPath(); c.arc(v.x, v.y, rr, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      if (o.nm && d.lb !== 0) { const t = d.ax && (free || on) && d.co ? `${o.nm}(${r1((v.x - cx) / UN)}, ${r1((cy - v.y) / UN)})` : o.nm; const L = Math.hypot(v.x - gx, v.y - gy) || 1; let ux = (v.x - gx) / L, uy = (v.y - gy) / L - (Math.abs(v.y - gy) < L * .35 ? .75 : 0); const q = Math.hypot(ux, uy) || 1; ux /= q; uy /= q; U.fm(c, t, v.x + (L < 12 ? 16 : ux * 21), v.y + (L < 12 ? -18 : uy * 21), 24, '#17213b', t.length > 3 ? (ux < 0 ? 'r' : 'l') : 'c') } });
    if (d.pv) { c.strokeStyle = '#e07b16'; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.beginPath(); if (d.pv[4]) c.arc(d.pv[0], d.pv[1], Math.hypot(d.pv[2] - d.pv[0], d.pv[3] - d.pv[1]), 0, TAU); else { c.moveTo(d.pv[0], d.pv[1]); c.lineTo(d.pv[2], d.pv[3]) } c.stroke(); c.setLineDash([]) }
    c.restore();
  };
  SZ.geo = () => [1040, 700]; MX.kinds.geo = { label: 'هندسة ديناميكية' };

  /* ---------- tools ---------- */
  const TL = {
    move: ['✥', 'تحريك', 'اسحب أي نقطة زرقاء وكل ما بُني عليها يتحرك معها'], pt: ['•', 'نقطة', 'المس مكانًا أو مستقيمًا أو تقاطعًا', 1],
    seg: ['╱', 'قطعة', 'اختر نقطتين أو اسحب من نقطة لأخرى', 2], line: ['⟷', 'مستقيم', 'اختر نقطتين', 2], ray: ['→', 'شعاع', 'اختر البداية ثم نقطة على الشعاع', 2],
    circ: ['◯', 'دائرة', 'اختر المركز ثم نقطة عليها', 2], c3: ['⌾', 'دائرة بثلاث نقاط', 'اختر ثلاث نقاط', 3], poly: ['⬠', 'مضلع', 'اختر الرؤوس ثم المس الرأس الأول للإغلاق', 99],
    mid: ['÷', 'منتصف', 'اختر نقطتين أو قطعة', 2], perp: ['⊥', 'عمودي', 'اختر نقطة ومستقيمًا', 'pl'], para: ['∥', 'موازٍ', 'اختر نقطة ومستقيمًا', 'pl'],
    pbis: ['┴', 'منصّف عمودي', 'اختر نقطتين أو قطعة', 2], abis: ['∢', 'منصّف زاوية', 'اختر ثلاث نقاط، الرأس في الوسط', 3],
    ang: ['∠', 'قياس زاوية', 'اختر ثلاث نقاط أو المس مضلعًا', 3], len: ['↔', 'قياس طول', 'اختر نقطتين أو قطعة', 2], area: ['▰', 'مساحة', 'المس مضلعًا أو دائرة', 'g'],
    refl: ['⇋', 'انعكاس نقطة', 'اختر نقطة ومستقيمًا', 'pl'], rot: ['↻', 'دوران نقطة ٩٠°', 'اختر النقطة ثم المركز', 2], del: ['🗑', 'حذف', 'المس ما تريد حذفه', 'x']
  };
  const IC = {"move": "<path d=\"M12 3v18M3 12h18M12 3l-2.5 3M12 3l2.5 3M12 21l-2.5-3M12 21l2.5-3M3 12l3-2.5M3 12l3 2.5M21 12l-3-2.5M21 12l-3 2.5\"/>", "pt": "<circle cx=\"12\" cy=\"12\" r=\"3.6\" fill=\"currentColor\"/>", "seg": "<path d=\"M5 18L19 6\"/><circle cx=\"5\" cy=\"18\" r=\"2.4\" fill=\"currentColor\"/><circle cx=\"19\" cy=\"6\" r=\"2.4\" fill=\"currentColor\"/>", "line": "<path d=\"M2 20L22 4\"/><circle cx=\"8\" cy=\"15.2\" r=\"2\" fill=\"currentColor\"/><circle cx=\"16\" cy=\"8.8\" r=\"2\" fill=\"currentColor\"/>", "ray": "<path d=\"M5 18L21 5M21 5l-5 .8M21 5l-1.6 4.8\"/><circle cx=\"5\" cy=\"18\" r=\"2.4\" fill=\"currentColor\"/>", "circ": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"1.8\" fill=\"currentColor\"/>", "c3": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"3.5\" r=\"2\" fill=\"currentColor\"/><circle cx=\"4.6\" cy=\"16.2\" r=\"2\" fill=\"currentColor\"/><circle cx=\"19.4\" cy=\"16.2\" r=\"2\" fill=\"currentColor\"/>", "poly": "<path d=\"M12 3.5l8.5 6.3-3.2 10H6.700l-3.200-10z\" fill=\"currentColor\" fill-opacity=\".18\"/>", "mid": "<path d=\"M4 17L20 7\"/><circle cx=\"12\" cy=\"12\" r=\"3\" fill=\"currentColor\"/>", "perp": "<path d=\"M3 19h18M12 19V4M12 15h4v4\"/>", "para": "<path d=\"M3 17L17 4M8 21L22 8\"/>", "pbis": "<path d=\"M3 13h18\"/><path d=\"M12 3v18\" stroke-dasharray=\"3 2.500\"/><path d=\"M7 11v4M17 11v4\"/>", "abis": "<path d=\"M4 20L18 4M4 20h17\"/><path d=\"M4 20L20 12\" stroke-dasharray=\"3 2.500\"/>", "ang": "<path d=\"M4 19L17 5M4 19h17\"/><path d=\"M12 19a8 8 0 0 0-2.600-5.800\"/>", "len": "<path d=\"M3 12h18M3 8v8M21 8v8M6 9.500L3 12l3 2.500M18 9.500L21 12l-3 2.500\"/>", "area": "<path d=\"M5 19L9 6h11l-4 13z\" fill=\"currentColor\" fill-opacity=\".45\"/>", "refl": "<path d=\"M12 3v18\" stroke-dasharray=\"3 2.500\"/><circle cx=\"5.500\" cy=\"12\" r=\"2.400\" fill=\"currentColor\"/><circle cx=\"18.500\" cy=\"12\" r=\"2.400\"/>", "rot": "<path d=\"M19 12a7 7 0 1 1-2.200-5.100M17.500 3v4.300h-4.300\"/><circle cx=\"12\" cy=\"12\" r=\"1.600\" fill=\"currentColor\"/>", "del": "<path d=\"M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5\"/>"};
  const TOOL = new Map();                              // object id -> tool in hand (this device only)
  const near = (ob, V, x, y, R0) => { let b = null, bd = R0; ob.forEach(o => { const v = V.get(o.i); if (v && v.k === 'p' && !o.h) { const q = Math.hypot(v.x - x, v.y - y); if (q < bd) { bd = q; b = o } } }); return b };
  function hitObj(ob, V, x, y, kinds) { const L = []; ob.forEach(o => { const v = V.get(o.i); if (!v || o.h || !kinds.includes(v.k)) return; if (v.k === 'l') { const f = foot({ x, y }, v), t = v.kind === 'S' ? clamp(f.t, 0, 1) : v.kind === 'R' ? Math.max(0, f.t) : f.t, q = Math.hypot(v.x1 + t * (v.x2 - v.x1) - x, v.y1 + t * (v.y2 - v.y1) - y); if (q < 13) L.push([q, o, t]) } else if (v.k === 'c') { const q = Math.abs(Math.hypot(v.x - x, v.y - y) - v.r); if (q < 13) L.push([q, o, Math.atan2(y - v.y, x - v.x)]) } }); L.sort((a, b) => a[0] - b[0]); return L }
  const inG = (ps, x, y) => { let r = false; for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) { const a = ps[i], b = ps[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) r = !r } return r };
  const snap = (d, v, m) => d.sn ? m + Math.round((v - m) / (UN / 2)) * (UN / 2) : r1(v);
  /* the point under the finger, or a new one there: on an object, at a crossing, or free */
  function pick(d, ob, x, y, W, Hh) {
    const V = solve(ob), p = near(ob, V, x, y, 18); if (p) return [ob, p.i];
    const L = hitObj(ob, V, x, y, ['l', 'c']), i = nid(ob), nm = newName(ob);
    if (L.length > 1) for (const n of [0, 1]) { const q = meet(V.get(L[0][1].i), V.get(L[1][1].i), n); if (q && Math.hypot(q.x - x, q.y - y) < 20) return [ob.concat({ i, t: 'PI', a: L[0][1].i, b: L[1][1].i, n, nm }), i] }
    if (L.length) return [ob.concat({ i, t: 'PO', on: L[0][1].i, u: L[0][2], nm }), i];
    return [ob.concat({ i, t: 'P', x: snap(d, x, W / 2), y: snap(d, y, Hh / 2), nm }), i];
  }
  const MAKE = { seg: ([a, b]) => ({ t: 'S', a, b }), line: ([a, b]) => ({ t: 'L', a, b }), ray: ([a, b]) => ({ t: 'R', a, b }), circ: ([a, b]) => ({ t: 'C', a, b }), c3: ([a, b, c]) => ({ t: 'C3', a, b, c }), mid: ([a, b]) => ({ t: 'M', a, b, nm: 1 }), pbis: ([a, b]) => ({ t: 'PB', a, b }), abis: ([a, b, c]) => ({ t: 'AB', a, b, c }), ang: ([a, b, c]) => ({ t: 'A', a, b, c }), len: ([a, b]) => ({ t: 'D', a, b }), rot: ([p, c]) => ({ t: 'RT', p, c, d: 90, nm: 1 }) };
  const add = (ob, o) => { o.i = nid(ob); if (o.nm === 1) o.nm = newName(ob); return ob.concat(o) };
  const frees = (ob, i) => { const by = new Map(ob.map(o => [o.i, o])), out = new Set(), go = k => { const o = by.get(k); if (!o) return; if (o.t === 'P') out.add(k); else refs(o).forEach(go) }; go(i); return out };
  function step(A, tl, d, ob, x, y, W, Hh) {
    const V = solve(ob), T = TL[tl], pk = d.pk || [];
    if (tl === 'del') { const p = near(ob, V, x, y, 18), L = p ? null : hitObj(ob, V, x, y, ['l', 'c']); let o = p || (L && L[0] && L[0][1]); if (!o) o = ob.slice().reverse().find(q => { const v = V.get(q.i); return v && ((v.k === 'g' && inG(v.pts, x, y)) || (v.k === 'a' && Math.hypot(v.b.x - x, v.b.y - y) < 60) || (v.k === 'd' && Math.hypot((v.a.x + v.b.x) / 2 - x, (v.a.y + v.b.y) / 2 - y) < 34) || (v.k === 'ar' && Math.hypot(v.x - x, v.y - y) < 40)) }); return o ? A.set({ ob: drop(ob, o.i), pk: null, pv: null }) : 0 }
    if (tl === 'area') { const o = ob.slice().reverse().find(q => { const v = V.get(q.i); return v && ((v.k === 'g' && inG(v.pts, x, y)) || (v.k === 'c' && Math.hypot(v.x - x, v.y - y) < v.r)) }); return o ? A.set({ ob: add(ob, { t: 'AR', g: o.i }) }) : say('المس داخل مضلع أو دائرة') }
    if (T[3] === 'pl') {
      const has = pk.map(i => V.get(i)).find(v => v && v.k === 'l'), p = near(ob, V, x, y, 18), L = !p && !has ? hitObj(ob, V, x, y, ['l'])[0] : null; let nb = ob, id;
      if (L) id = L[1].i; else if (pk.length && !has) { if (!p) return say('المس المستقيم أو القطعة'); return say('المس المستقيم نفسه بعيدًا عن النقاط') } else[nb, id] = p ? [ob, p.i] : pick(d, ob, x, y, W, Hh);
      const all = pk.concat(id); if (all.length < 2) return A.set({ ob: nb, pk: all });
      const V2 = solve(nb), l = all.find(i => (V2.get(i) || {}).k === 'l'), q = all.find(i => (V2.get(i) || {}).k === 'p'); if (l == null || q == null) return A.set({ ob: nb, pk: null });
      return A.set({ ob: add(nb, tl === 'refl' ? { t: 'RF', p: q, l, nm: 1 } : { t: tl === 'perp' ? 'PP' : 'PL', p: q, l }), pk: null });
    }
    if (!pk.length && ['mid', 'pbis', 'len'].includes(tl) && !near(ob, V, x, y, 18)) { const L = hitObj(ob, V, x, y, ['l'])[0]; if (L && L[1].t === 'S') return A.set({ ob: add(ob, MAKE[tl]([L[1].a, L[1].b])), pk: null }) }
    if (!pk.length && tl === 'len') { const o = near(ob, V, x, y, 18) ? null : ob.slice().reverse().find(q => { const v = V.get(q.i); return v && v.k === 'g' && inG(v.pts, x, y) }); if (o) { let nb = ob; o.v.forEach((a, i) => { nb = add(nb, { t: 'D', a, b: o.v[(i + 1) % o.v.length] }) }); return A.set({ ob: nb }) } }
    if (!pk.length && tl === 'ang' && !near(ob, V, x, y, 18)) { const o = ob.slice().reverse().find(q => { const v = V.get(q.i); return v && v.k === 'g' && inG(v.pts, x, y) }); if (o) { let nb = ob; const n = o.v.length; o.v.forEach((b, i) => { nb = add(nb, { t: 'A', a: o.v[(i + n - 1) % n], b, c: o.v[(i + 1) % n] }) }); return A.set({ ob: nb }) } }
    const [nb, id] = pick(d, ob, x, y, W, Hh);
    if (tl === 'pt') return nb === ob ? 0 : A.set({ ob: nb, pk: null });
    if (tl === 'poly') { if (pk.length > 2 && id === pk[0]) return A.set({ ob: add(nb, { t: 'G', v: pk, cl: COLS[nb.filter(o => o.t === 'G').length % COLS.length] }), pk: null }); if (pk.includes(id)) return 0; return A.set({ ob: nb, pk: pk.concat(id) }) }
    if (pk.includes(id) && tl !== 'rot') return 0;
    const all = pk.concat(id); if (all.length < T[3]) return A.set({ ob: nb, pk: all }); return A.set({ ob: add(nb, MAKE[tl](all)), pk: null });
  }

  /* ---------- ready constructions ---------- */
  const T3 = [{ i: 1, t: 'P', x: 260, y: 470, nm: 'B' }, { i: 2, t: 'P', x: 660, y: 470, nm: 'C' }, { i: 3, t: 'P', x: 400, y: 170, nm: 'A' }, { i: 4, t: 'G', v: [3, 1, 2], cl: '#2f5bd3' }];
  const READY = {
    sum: ['مجموع زوايا المثلث ١٨٠°', () => T3.concat([{ i: 5, t: 'A', a: 3, b: 1, c: 2 }, { i: 6, t: 'A', a: 1, b: 2, c: 3 }, { i: 7, t: 'A', a: 2, b: 3, c: 1 }])],
    ext: ['الزاوية الخارجية للمثلث', () => T3.concat([{ i: 5, t: 'R', a: 1, b: 2 }, { i: 6, t: 'PO', on: 5, u: 1.4, nm: 'D' }, { i: 7, t: 'A', a: 3, b: 2, c: 6, c0: 1 }, { i: 8, t: 'A', a: 3, b: 1, c: 2 }, { i: 9, t: 'A', a: 2, b: 3, c: 1 }])],
    cc: ['الدائرة الخارجية ومنصّفات الأضلاع', () => T3.concat([{ i: 5, t: 'PB', a: 1, b: 2 }, { i: 6, t: 'PB', a: 1, b: 3 }, { i: 7, t: 'PB', a: 2, b: 3 }, { i: 8, t: 'PI', a: 5, b: 6, n: 0, nm: 'M' }, { i: 9, t: 'C', a: 8, b: 1 }])],
    ic: ['الدائرة الداخلية ومنصّفات الزوايا', () => T3.concat([{ i: 5, t: 'AB', a: 3, b: 1, c: 2 }, { i: 6, t: 'AB', a: 1, b: 2, c: 3 }, { i: 7, t: 'AB', a: 1, b: 3, c: 2 }, { i: 8, t: 'PI', a: 5, b: 6, n: 0, nm: 'M' }, { i: 9, t: 'S', a: 1, b: 2 }, { i: 10, t: 'PP', p: 8, l: 9, h: 1 }, { i: 11, t: 'PI', a: 9, b: 10, n: 0, nm: 'D' }, { i: 12, t: 'C', a: 8, b: 11 }])],
    md: ['المتوسطات ونقطة تلاقيها', () => T3.concat([{ i: 5, t: 'M', a: 1, b: 2, nm: 'D' }, { i: 6, t: 'M', a: 2, b: 3, nm: 'E' }, { i: 7, t: 'M', a: 1, b: 3, nm: 'F' }, { i: 8, t: 'S', a: 3, b: 5, c0: 1 }, { i: 9, t: 'S', a: 1, b: 6 }, { i: 10, t: 'S', a: 2, b: 7 }, { i: 11, t: 'PI', a: 8, b: 9, n: 0, nm: 'M' }, { i: 12, t: 'D', a: 3, b: 11 }, { i: 13, t: 'D', a: 11, b: 5 }])],
    ins: ['الزاوية المحيطية نصف المركزية', () => [{ i: 1, t: 'P', x: 460, y: 330, nm: 'M' }, { i: 2, t: 'P', x: 660, y: 420, nm: 'B' }, { i: 3, t: 'C', a: 1, b: 2 }, { i: 4, t: 'PO', on: 3, u: 2.7, nm: 'C' }, { i: 5, t: 'PO', on: 3, u: -1.7, nm: 'A' }, { i: 6, t: 'S', a: 1, b: 2 }, { i: 7, t: 'S', a: 1, b: 4 }, { i: 8, t: 'S', a: 5, b: 2, cl: '#7b3fc4' }, { i: 9, t: 'S', a: 5, b: 4, cl: '#7b3fc4' }, { i: 10, t: 'A', a: 2, b: 1, c: 4 }, { i: 11, t: 'A', a: 2, b: 5, c: 4 }]],
    dia: ['الزاوية في نصف دائرة قائمة', () => [{ i: 1, t: 'P', x: 260, y: 360, nm: 'A' }, { i: 2, t: 'P', x: 660, y: 360, nm: 'B' }, { i: 3, t: 'M', a: 1, b: 2, nm: 'M' }, { i: 4, t: 'C', a: 3, b: 2 }, { i: 5, t: 'PO', on: 4, u: -1.1, nm: 'C' }, { i: 6, t: 'G', v: [1, 2, 5], cl: '#e07b16' }, { i: 7, t: 'A', a: 1, b: 5, c: 2 }]],
    par: ['مستقيمان متوازيان وقاطع', () => [{ i: 1, t: 'P', x: 180, y: 230, nm: 'A' }, { i: 2, t: 'P', x: 740, y: 230, nm: 'B' }, { i: 3, t: 'L', a: 1, b: 2 }, { i: 4, t: 'P', x: 230, y: 420, nm: 'C' }, { i: 5, t: 'PL', p: 4, l: 3 }, { i: 6, t: 'PO', on: 3, u: .6, nm: 'E' }, { i: 7, t: 'PO', on: 5, u: .3, nm: 'F' }, { i: 8, t: 'L', a: 6, b: 7 }, { i: 9, t: 'A', a: 1, b: 6, c: 7 }, { i: 10, t: 'PO', on: 5, u: .8, nm: 'D' }, { i: 11, t: 'A', a: 10, b: 7, c: 6 }]],
    py: ['نظرية فيثاغورس بالمساحات', () => [{ i: 1, t: 'P', x: 400, y: 360, nm: 'C' }, { i: 2, t: 'P', x: 560, y: 360, nm: 'B' }, { i: 3, t: 'RT', p: 2, c: 1, d: 90, h: 1 }, { i: 4, t: 'S', a: 1, b: 3, h: 1 }, { i: 5, t: 'PO', on: 4, u: .75, nm: 'A' }, { i: 6, t: 'G', v: [1, 2, 5], cl: '#e07b16' }, { i: 7, t: 'RT', p: 1, c: 2, d: 90, h: 1 }, { i: 8, t: 'RT', p: 2, c: 1, d: -90, h: 1 }, { i: 9, t: 'G', v: [1, 2, 7, 8], cl: '#2f5bd3' }, { i: 10, t: 'RT', p: 5, c: 1, d: 90, h: 1 }, { i: 11, t: 'RT', p: 1, c: 5, d: -90, h: 1 }, { i: 12, t: 'G', v: [1, 5, 11, 10], cl: '#1f9d55' }, { i: 13, t: 'RT', p: 2, c: 5, d: 90, h: 1 }, { i: 14, t: 'RT', p: 5, c: 2, d: -90, h: 1 }, { i: 15, t: 'G', v: [5, 13, 14, 2], cl: '#d6336c' }, { i: 16, t: 'AR', g: 9, cl: '#2f5bd3' }, { i: 17, t: 'AR', g: 12, cl: '#1f9d55' }, { i: 18, t: 'AR', g: 15, cl: '#d6336c' }, { i: 19, t: 'A', a: 2, b: 1, c: 5 }]]
  };
  const place = (ob, W, Hh) => ob.map(o => o.t === 'P' ? Object.assign({}, o, { x: o.x + W / 2 - 460, y: o.y + Hh / 2 - 320 }) : Object.assign({}, o));

  /* ---------- touching ---------- */
  LIVE.geo = {
    surface: o => (o.d || {}).pen !== 1,
    sDown(o, x, y, w, h, A) {
      const d = o.d || {}, ob = d.ob || [], V = solve(ob), tl = TOOL.get(A && A.id) || 'move';
      if (tl !== 'move') return { tl, x, y };
      const p = near(ob, V, x, y, 22); if (p) return p.t === 'P' || p.t === 'PO' ? { p: p.i, on: p.t === 'PO' } : { p: null, sel: p.i, mv: frees(ob, p.i), x, y, ob };
      const L = hitObj(ob, V, x, y, ['l', 'c'])[0], q = L ? L[1] : ob.slice().reverse().find(z => { const v = V.get(z.i); return v && v.k === 'g' && !z.h && inG(v.pts, x, y) }); return q ? { sel: q.i, mv: frees(ob, q.i), x, y, ob } : { none: 1 };
    },
    sMove(o, g, x, y, w, h) {
      const d = o.d || {}, ob = d.ob || [], cx = clamp(x, 6, w - 6), cy = clamp(y, 6, h - 6);
      if (g.tl) { if (!['seg', 'line', 'ray', 'circ', 'len'].includes(g.tl) || (d.pk || []).length) return null; const p = near(ob, solve(ob), g.x, g.y, 18), v = p && solve(ob).get(p.i); return { pv: [v ? v.x : g.x, v ? v.y : g.y, cx, cy, g.tl === 'circ' ? 1 : 0] } }
      if (g.p != null) return { ob: ob.map(q => { if (q.i !== g.p) return q; if (!g.on) return Object.assign({}, q, { x: snap(d, cx, w / 2), y: snap(d, cy, h / 2) }); const l = solve(ob).get(q.on); if (!l) return q; return Object.assign({}, q, { u: l.k === 'c' ? Math.atan2(y - l.y, x - l.x) : foot({ x, y }, l).t }) }) };
      if (g.mv && g.mv.size) { const dx = x - g.x, dy = y - g.y; return { ob: g.ob.map(q => g.mv.has(q.i) ? Object.assign({}, q, { x: r1(q.x + dx), y: r1(q.y + dy) }) : q) } }
      return null;
    },
    sUp(o, g, x, y, w, h, A, moved) {
      if (g.tl) { const drag = moved && Math.hypot(x - g.x, y - g.y) > 16; A.cancelLive(); const d = (A.get() || {}).d || {}; step(A, g.tl, d, d.ob || [], g.x, g.y, w, h); if (drag && ['seg', 'line', 'ray', 'circ', 'len'].includes(g.tl)) { const d2 = A.get().d; if ((d2.pk || []).length === 1) step(A, g.tl, d2, d2.ob, x, y, w, h) } return }
      if (moved) return A.endLive();
    },
    ui(o, A) {
      const d = o.d || {}, ob = d.ob || [], tl = TOOL.get(A.id) || 'move', T = TL[tl], V = solve(ob), left = typeof T[3] === 'number' && T[3] < 9 && (d.pk || []).length ? ` — باقي ${A.dig(T[3] - d.pk.length)}` : '';
      if (d.pen === 1) return `<p class="mxlnote">الكتابة فوق الرسم مفعّلة.</p><div class="mxlrow2">${H.btn('hand', '✋ رجّع أدوات الهندسة', 'big')}</div>`;
      return `<div class="mxgt">${Object.keys(TL).map(k => `<button data-l="tl:${k}" class="${k === tl ? 'on' : ''}" title="${TL[k][2]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg><span>${TL[k][1]}</span></button>`).join('')}</div>`
        + `<p class="mxlnote hint">${T[2]}${left}</p>`
        + `<details class="mxrd"${ob.length ? '' : ' open'}><summary>📐 نظريات جاهزة تتحرك</summary><div class="mxlrow2">${Object.keys(READY).map(k => H.btn('rd:' + k, READY[k][0])).join('')}</div></details>`
        + `<div class="mxlrow2">${H.btn('g', d.g === 0 ? 'أظهر الشبكة' : 'أخفِ الشبكة')}${H.btn('ax', d.ax ? 'أخفِ المحاور' : 'المحاور')}${d.ax ? H.btn('co', d.co ? 'أخفِ الإحداثيات' : 'الإحداثيات') : ''}${H.btn('sn', d.sn ? '🧲 الالتقاط شغال' : '🧲 التقاط الشبكة')}${H.btn('qz', d.qz ? '👁 أظهر القياسات' : '؟ أخفِ القياسات')}${H.btn('pen', '✏️ اكتب فوقه')}${H.btn('clr', '🧹 مسح الكل', 'red')}</div>`;
    },
    act(a, o, A) {
      const d = o.d || {}, f = fr(o.p), w = f[2] - f[0], h = f[3] - f[1];
      if (a.startsWith('tl:')) { TOOL.set(A.id, a.slice(3)); if ((d.pk || []).length) A.set({ pk: null }); return MX.livePanel() }
      if (a.startsWith('rd:')) { TOOL.set(A.id, 'move'); return A.set({ ob: place(READY[a.slice(3)][1](), w, h), pk: null, ax: 0 }) }
      if (a === 'g') return A.set({ g: d.g === 0 ? 1 : 0 }); if (a === 'ax') return A.set({ ax: d.ax ? 0 : 1 }); if (a === 'co') return A.set({ co: d.co ? 0 : 1 }); if (a === 'sn') return A.set({ sn: d.sn ? 0 : 1 }); if (a === 'qz') return A.set({ qz: d.qz ? 0 : 1 });
      if (a === 'pen') return A.set({ pen: 1 }); if (a === 'hand') return A.set({ pen: 0 }); if (a === 'clr') return A.set({ ob: [], pk: null });
    }
  };
  MX.GEO = { solve, READY };
  MX.TILES.push(['geo', '📐', 'هندسة ديناميكية', 'ابنِ نقاطًا ومستقيمات ودوائر وحرّكها', '#0e9f9f']);
  MX.CATS.find(c => c[0] === 'هندسة')[1].unshift('geo');
  MX.SAMPLE = Object.assign(MX.SAMPLE || {}, { geo: { k: 'geo', d: { ob: READY.cc[1](), g: 0 }, p: [0, 0, 920, 640], now: 1, put: { d: { ob: [] }, p: null } } });
  MX.INFO = Object.assign(MX.INFO || {}, { geo: ['ms', 'جيوجبرا هندسة انشاء دائرة عمودي موازي منصف مماس نظرية فيثاغورس تقاطع مضلع'] });
})(window);

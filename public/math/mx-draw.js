/* BoardMath: renderers for math objects.
   Every object is one tiny JSON stroke  { t:'mx', k:<kind>, p:[x0,y0,x1,y1] (frame in board units), c:<colour>, w:<line width>, d:{…kind data}, a:<rotation°> }
   so it travels through the same realtime channel as pen strokes and shows up identically on every student's screen. */
(function (G) {
  'use strict';
  const MX = G.MX, TAU = Math.PI * 2, rad = a => a * Math.PI / 180;
  const INK = '#15213a', SANS = '"IBM Plex Sans Arabic","Readex Pro",sans-serif', SERIF = '"Cambria Math","STIX Two Math","Noto Serif","Times New Roman",serif';
  const PAL = ['#e0242f', '#2f5bd3', '#1f9d55', '#e07b16', '#7b3fc4', '#0e9f9f'];
  MX.PAL = PAL;
  const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;
  const fr = p => { p = p || [0, 0, 100, 100]; return [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])] };
  const alpha = (hex, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})` };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function txt(c, str, x, y, fs, al, col, o) {       // plain label (numbers)
    o = o || {}; c.save(); c.font = `${o.b ? 700 : 500} ${fs}px ${o.serif ? SERIF : SANS}`; if (o.it) c.font = 'italic ' + c.font;
    c.fillStyle = col || '#44506a'; c.textAlign = al || 'center'; c.textBaseline = o.base || 'middle'; if (/[ء-ي]/.test(str)) { c.direction = 'rtl'; MX.fT(c, String(str), x, y) } else { c.direction = 'ltr'; MX.fT(c, '\u202D' + MX.line(str) + '\u202C', x, y) } c.restore();
  }
  function fm(c, str, cx, cy, z, col, al) {           // formula label, centred (or left/right aligned) on cy
    c.save(); c.fillStyle = col || INK; c.strokeStyle = col || INK; const b = MX.fmSize(str, z);
    let x = cx - b.w / 2; if (al === 'l') x = cx; else if (al === 'r') x = cx - b.w;
    if (MX._flip) { c.translate(2 * x + b.w, 0); c.scale(-1, 1) } MX.fmDraw(c, str, x, cy - b.h / 2, z); c.restore(); return b;
  }
  function arrowHead(c, x, y, ang, len, wid) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - len * Math.cos(ang) + wid * Math.sin(ang), y - len * Math.sin(ang) - wid * Math.cos(ang));
    c.lineTo(x - len * Math.cos(ang) - wid * Math.sin(ang), y - len * Math.sin(ang) + wid * Math.cos(ang)); c.closePath(); c.fill();
  }

  /* =================================================================  COORDINATE PLANE + FUNCTIONS  */
  function roots(f, P, xmin, xmax) {
    const out = [], n = 600, dx = (xmax - xmin) / n; let px = xmin, pv; try { pv = f(px, 0, P) } catch (e) { pv = NaN }
    for (let i = 1; i <= n; i++) {
      const x = xmin + i * dx; let v; try { v = f(x, 0, P) } catch (e) { v = NaN }
      if (isFinite(v) && isFinite(pv)) {
        if (v === 0) out.push(x);
        else if (pv * v < 0 && Math.abs(v - pv) < (Math.abs(v) + Math.abs(pv)) * 50) {
          let a = px, b = x, fa = pv; for (let k = 0; k < 40; k++) { const m = (a + b) / 2, fmv = f(m, 0, P); if (fa * fmv <= 0) b = m; else { a = m; fa = fmv } }
          out.push((a + b) / 2);
        }
      }
      px = x; pv = v;
      if (out.length > 8) break;
    }
    return out;
  }
  function implicitCurve(c, g, P, f) {          // marching squares on a coarse grid
    const { x0, y0, W, H, xmin, xmax, ymin, ymax } = f, cell = 4, nx = Math.max(2, Math.ceil(W / cell)), ny = Math.max(2, Math.ceil(H / cell));
    const dx = (xmax - xmin) / nx, dy = (ymax - ymin) / ny, cw = W / nx, ch = H / ny, N = nx + 1, v = new Float64Array(N * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let q; try { q = g(xmin + i * dx, ymax - j * dy, P) } catch (e) { q = NaN } v[j * N + i] = q }
    c.beginPath();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = v[j * N + i], b = v[j * N + i + 1], d = v[(j + 1) * N + i], e = v[(j + 1) * N + i + 1];
      if (!isFinite(a) || !isFinite(b) || !isFinite(d) || !isFinite(e)) continue;
      const pts = [], X = x0 + i * cw, Y = y0 + j * ch;
      if ((a < 0) !== (b < 0)) pts.push([X + cw * a / (a - b), Y]);
      if ((b < 0) !== (e < 0)) pts.push([X + cw, Y + ch * b / (b - e)]);
      if ((d < 0) !== (e < 0)) pts.push([X + cw * d / (d - e), Y + ch]);
      if ((a < 0) !== (d < 0)) pts.push([X, Y + ch * a / (a - d)]);
      for (let k = 0; k + 1 < pts.length; k += 2) { c.moveTo(pts[k][0], pts[k][1]); c.lineTo(pts[k + 1][0], pts[k + 1][1]) }
    }
    c.stroke();
  }
  function plotExplicit(c, fn, P, f, byY) {
    const { x0, y0, x1, y1, W, H, xmin, xmax, ymin, ymax, X, Y } = f;
    const n = Math.min(2600, Math.ceil((byY ? H : W) * 1.3)), a = byY ? ymin : xmin, b = byY ? ymax : xmax;
    c.beginPath(); let pen = false, ppx = 0, ppy = 0;
    for (let i = 0; i <= n; i++) {
      const t = a + (b - a) * i / n; let v; try { v = fn(byY ? 0 : t, byY ? t : 0, P) } catch (e) { v = NaN }
      if (!isFinite(v) || Math.abs(v) > 1e7) { pen = false; continue }
      const px = byY ? X(v) : X(t), py = byY ? Y(t) : Y(v);
      if (pen) {
        const far = (ppy < y0 - 4 && py > y1 + 4) || (ppy > y1 + 4 && py < y0 - 4) || (ppx < x0 - 4 && px > x1 + 4) || (ppx > x1 + 4 && px < x0 - 4);
        if (far || Math.hypot(px - ppx, py - ppy) > Math.max(W, H) * 3) pen = false;
      }
      if (!pen) { c.moveTo(px, py); pen = true } else c.lineTo(px, py);
      ppx = px; ppy = py;
    }
    c.stroke();
  }
  const step5 = (r, n) => { const v = r / Math.max(2, n), p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1.001 ? 1 : f <= 2.001 ? 2 : f <= 5.001 ? 5 : 10) * p };      // 1, 2, 5, 10 … like the books
  function drawGraphBody(c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0;
    let xmin = num(d.xmin, -10), xmax = num(d.xmax, 10), ymin = num(d.ymin, -6), ymax = num(d.ymax, 6);
    if (!(xmax > xmin)) xmax = xmin + 1; if (!(ymax > ymin)) ymax = ymin + 1;
    const sx = W / (xmax - xmin), sy = H / (ymax - ymin), X = v => x0 + (v - xmin) * sx, Y = v => y1 - (v - ymin) * sy;
    const fs = clamp(Math.min(W, H) / 19, 15, 26), deg = !!d.deg, P = d.par || {};
    const gx = d.gx > 0 ? d.gx : step5(xmax - xmin, W / (fs * 2.5)), gy = d.gy > 0 ? d.gy : step5(ymax - ymin, H / (fs * 2));
    const F = { x0, y0, x1, y1, W, H, xmin, xmax, ymin, ymax, X, Y };
    if (d.fill !== 0) { c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(x0, y0, W, H) }
    c.save(); c.beginPath(); c.rect(x0, y0, W, H); c.clip();
    // grid
    if (d.grid !== 0) {
      const sub = v => { const m = Math.round(v / Math.pow(10, Math.floor(Math.log10(v) + 1e-9))); return m === 1 ? v / 2 : v / m }, mx = sub(gx), my = sub(gy); if (mx * sx > 13 && my * sy > 13) { c.lineWidth = 1; c.strokeStyle = '#eef2f9'; c.beginPath(); for (let k = Math.ceil(xmin / mx); k * mx <= xmax; k++) { c.moveTo(X(k * mx), y0); c.lineTo(X(k * mx), y1) } for (let k = Math.ceil(ymin / my); k * my <= ymax; k++) { c.moveTo(x0, Y(k * my)); c.lineTo(x1, Y(k * my)) } c.stroke() }
      c.lineWidth = 1.2; c.strokeStyle = '#dde5f2'; c.beginPath();
      for (let k = Math.ceil(xmin / gx); k * gx <= xmax + 1e-9; k++) { const x = X(k * gx); c.moveTo(x, y0); c.lineTo(x, y1) }
      for (let k = Math.ceil(ymin / gy); k * gy <= ymax + 1e-9; k++) { const y = Y(k * gy); c.moveTo(x0, y); c.lineTo(x1, y) }
      c.stroke();
    }
    // inequalities first, so the curves stay on top
    const eqs = (d.fns || []).map((f, i) => { if (!f || f.on === 0 || !f.e) return null; try { return { eq: MX.parseEq(f.e, deg), col: f.c || PAL[i % PAL.length], e: f.e } } catch (e) { return null } });
    eqs.forEach(q => {
      if (!q || q.eq.kind !== 'ineq') return;
      const g = q.eq.c.f, op = q.eq.op, cell = 4; c.fillStyle = alpha(q.col, .2); c.beginPath();
      for (let py = y0; py < y1; py += cell) {
        let run = -1; const ph = Math.min(cell, y1 - py);
        for (let px = x0; px <= x1 + cell; px += cell) {
          let ok = false; if (px < x1) { let v; try { v = g(xmin + (px + cell / 2 - x0) / sx, ymax - (py + ph / 2 - y0) / sy, P) } catch (e) { v = NaN } ok = isFinite(v) && (op === '>' ? v > 0 : op === '>=' ? v >= 0 : op === '<' ? v < 0 : v <= 0) }
          if (ok && run < 0) run = px; else if (!ok && run >= 0) { c.rect(run, py, Math.min(px, x1) - run, ph); run = -1 }
        }
      }
      c.fill();
    });
    // axes
    const axY = clamp(Y(0), y0, y1), axX = clamp(X(0), x0, x1), dec = Math.max(MX.decimals(gx), MX.decimals(gy));
    if (d.num !== 0) {
      for (let k = Math.ceil(xmin / gx); k * gx <= xmax + 1e-9; k++) {
        const v = k * gx; if (Math.abs(v) < 1e-9) continue; const x = X(v); if (x < x0 + fs * .9 || x > x1 - fs * .9) continue;
        c.strokeStyle = '#15213a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, axY - 5); c.lineTo(x, axY + 5); c.stroke();
        const below = axY + fs * 1.45 < y1; txt(c, MX.fmt(v, MX.decimals(gx)), x, below ? axY + fs * 1.05 : axY - fs * .95, fs, 'center');
      }
      for (let k = Math.ceil(ymin / gy); k * gy <= ymax + 1e-9; k++) {
        const v = k * gy; if (Math.abs(v) < 1e-9) continue; const y = Y(v); if (y < y0 + fs * .8 || y > y1 - fs * .8) continue;
        c.strokeStyle = '#15213a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(axX - 5, y); c.lineTo(axX + 5, y); c.stroke();
        const lab = MX.fmt(v, MX.decimals(gy)), w = fs * .62 * lab.length, left = axX - 9 - w > x0;
        txt(c, lab, left ? axX - 9 : axX + 9, y, fs, left ? 'right' : 'left');
      }
      if (xmin <= 0 && xmax >= 0 && ymin <= 0 && ymax >= 0) txt(c, MX.dig('0'), axX - 9, axY + fs * 1.05, fs, 'right');
    }
    c.strokeStyle = INK; c.fillStyle = INK; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(x0, axY); c.lineTo(x1, axY); c.moveTo(axX, y1); c.lineTo(axX, y0); c.stroke();
    arrowHead(c, x1 - 1, axY, 0, 14, 5.5); arrowHead(c, axX, y0 + 1, -Math.PI / 2, 14, 5.5);
    if (d.num !== 0) { fm(c, 'x', x1 - 14, axY - 17, fs * 1.1, INK); fm(c, 'y', axX + 16, y0 + 16, fs * 1.1, INK) }
    // curves
    c.lineWidth = Math.max(2, s.w || 4); c.lineJoin = 'round'; c.lineCap = 'round';
    eqs.forEach(q => {
      if (!q) return; c.strokeStyle = q.col; c.fillStyle = q.col; const e = q.eq, strict = e.kind === 'ineq' && (e.op === '<' || e.op === '>');
      const b = e.kind === 'ineq' ? e.bound : e; if (strict) c.setLineDash([12, 9]); else c.setLineDash([]);
      if (b.kind === 'fn') plotExplicit(c, b.c.f, P, F, false);
      else if (b.kind === 'xfn') plotExplicit(c, b.c.f, P, F, true);
      else if (b.kind === 'imp') implicitCurve(c, b.c.f, P, F);
      c.setLineDash([]);
    });
    // intercepts + points
    if (d.ic) eqs.forEach(q => {
      if (!q || q.eq.kind !== 'fn') return; const f = q.eq.c.f; c.lineWidth = 2.4;
      const mark = (x, y) => { c.beginPath(); c.arc(X(x), Y(y), 6.5, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = q.col; c.stroke(); txt(c, `(${MX.fmt(MX.clean(+x.toFixed(2)))}, ${MX.fmt(MX.clean(+y.toFixed(2)))})`, X(x) + 10, Y(y) - 14, fs * .82, 'left', q.col, { b: 1 }) };
      roots(f, P, xmin, xmax).forEach(r => mark(r, 0));
      try { const y = f(0, 0, P); if (isFinite(y) && xmin <= 0 && xmax >= 0 && Math.abs(y) > 1e-9) mark(0, y) } catch (e) { }
    });
    (d.pts || []).forEach((p, i) => {
      if (!p || !isFinite(+p.x) || !isFinite(+p.y)) return; const col = p.c || INK, px = X(+p.x), py = Y(+p.y);
      c.fillStyle = col; c.beginPath(); c.arc(px, py, 7.5, 0, TAU); c.fill(); c.lineWidth = 2.2; c.strokeStyle = '#fff'; c.stroke();
      if (p.l) { const lab = p.l === 'auto' ? `(${MX.fmt(+p.x)}, ${MX.fmt(+p.y)})` : p.l; fm(c, lab, px + 12, py - 16, fs * 1.02, col, 'l') }
    });
    c.restore();
    c.strokeStyle = '#c4cde0'; c.lineWidth = 1.6; c.strokeRect(x0, y0, W, H);
    if (d.leg !== 0) {      // legend: the equations, drawn with real fractions and powers
      const rows = eqs.filter(Boolean); if (rows.length) {
        const z = fs * 1.15; let w = 0, h = 0; rows.forEach(q => { q.e = MX.unAr(q.e).replace(/([0-9a-zA-Z)])\s*\*\s*(?=[a-zA-Z(])/g, '$1 ') }); rows.forEach(q => { const b = MX.fmSize(q.e, z); w = Math.max(w, b.w); h += b.h + 8 });
        const bx = x1 - w - 46, by = y0 + 8; c.fillStyle = 'rgba(255,255,255,.88)'; c.strokeStyle = '#d4dbea'; c.lineWidth = 1.2;
        c.beginPath(); c.roundRect ? c.roundRect(bx - 8, by - 4, w + 54, h + 6, 8) : c.rect(bx - 8, by - 4, w + 54, h + 6); c.fill(); c.stroke();
        let yy = by; rows.forEach(q => { const b = MX.fmSize(q.e, z); c.strokeStyle = q.col; c.lineWidth = 4; c.beginPath(); c.moveTo(bx, yy + b.h / 2); c.lineTo(bx + 24, yy + b.h / 2); c.stroke(); fm(c, q.e, bx + 32, yy + b.h / 2, z, INK, 'l'); yy += b.h + 8 });
      }
    }
  }

  /* =================================================================  NUMBER LINE  */
  function fracLabel(v, den, o) {
    const n = Math.round(v * den); if (Math.abs(v * den - n) > 1e-7) return null;
    if (den <= 1 || n % den === 0) return MX.dig(String(n / den));
    const g = o.raw ? 1 : MX.gcd(n, den), a = n / g, b = den / g;
    if (o.mixed && Math.abs(a) > b) { const w = Math.trunc(a / b), r = Math.abs(a % b); return `${MX.dig(w)} ${MX.dig(r)}/${MX.dig(b)}` }
    return `${MX.dig(a)}/${MX.dig(b)}`;
  }
  const DIGSTR = s => String(s).replace(/[0-9]+/g, m => MX.dig(m));
  function drawNLine(c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0;
    let a = num(d.a, 0), b = num(d.b, 10); if (!(b > a)) b = a + 1;
    const mode = d.mode || 'int', den = Math.max(1, d.den | 0 || 4);
    let st = num(d.st, mode === 'frac' ? 1 / den : 1); if (!(st > 0)) st = 1;
    const m = 46, lx0 = x0 + m, lx1 = x1 - m, ly = y0 + H * .52, X = v => lx0 + (v - a) / (b - a) * (lx1 - lx0), fs = clamp(H * .27, 17, 30);
    const col = s.c || INK; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(2.5, s.w || 4);
    // intervals
    (d.ints || []).forEach((q, i) => {
      if (!q) return; const cc = q.c || PAL[(i + 1) % PAL.length], A = q.a == null ? a : clamp(+q.a, a, b), B = q.b == null ? b : clamp(+q.b, a, b);
      c.strokeStyle = cc; c.lineWidth = 9; c.lineCap = 'butt'; c.beginPath(); c.moveTo(X(A), ly); c.lineTo(X(B), ly); c.stroke();
      c.lineWidth = 3; c.fillStyle = cc;
      const end = (v, open, inf, dir) => { if (inf) { c.lineWidth = 9; arrowHead(c, X(v) + dir * 10, ly, dir > 0 ? 0 : Math.PI, 18, 12); return } c.beginPath(); c.arc(X(v), ly, 10, 0, TAU); c.fillStyle = open ? '#fff' : cc; c.fill(); c.strokeStyle = cc; c.lineWidth = 3.4; c.stroke() };
      end(A, q.oa, q.a == null, -1); end(B, q.ob, q.b == null, 1); c.lineCap = 'round';
    });
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(2.5, s.w || 4);
    c.beginPath(); c.moveTo(x0 + 6, ly); c.lineTo(x1 - 6, ly); c.stroke(); arrowHead(c, x1 - 4, ly, 0, 16, 7); arrowHead(c, x0 + 4, ly, Math.PI, 16, 7);
    // ticks
    const n = Math.round((b - a) / st); const sub = Math.max(0, d.sub | 0);
    if (n <= 80) {
      for (let i = 0; i <= n; i++) {
        const v = a + i * st, x = X(v); c.lineWidth = 3; c.strokeStyle = col; c.beginPath(); c.moveTo(x, ly - 14); c.lineTo(x, ly + 14); c.stroke();
        if (sub && i < n) for (let j = 1; j <= sub; j++) { const xx = X(v + st * j / (sub + 1)); c.lineWidth = 2; c.beginPath(); c.moveTo(xx, ly - 8); c.lineTo(xx, ly + 8); c.stroke() }
        if (d.lab === 0) continue;
        if (mode === 'frac') { const L = fracLabel(v, den, d); if (L) fm(c, L, x, ly + 24 + (L.includes('/') ? fs * 1.05 : fs * .5), fs * 1.12, col) }
        else txt(c, MX.fmt(v, mode === 'dec' ? Math.max(1, MX.decimals(st)) : undefined), x, ly + 16 + fs * .75, fs, 'center', col, { b: 1 });
      }
    }
    // jumps (arcs with a label)
    (d.jumps || []).forEach((j, i) => {
      if (!j) return; const cc = j.c || PAL[i % PAL.length], A = X(+j.a), B = X(+j.b), h = Math.min(H * .38, Math.abs(B - A) * .35 + 14), up = j.dn ? 1 : -1;
      c.strokeStyle = cc; c.fillStyle = cc; c.lineWidth = 3.2; c.beginPath(); c.moveTo(A, ly + up * 4);
      c.bezierCurveTo(A + (B - A) * .1, ly + up * (h * 1.35 + 4), B - (B - A) * .1, ly + up * (h * 1.35 + 4), B, ly + up * 4); c.stroke();
      arrowHead(c, B, ly + up * 4, Math.atan2(-up * h * 1.35, (B - A) * .1), 14, 7);
      if (j.l) fm(c, j.l, (A + B) / 2, ly + up * (h * 1.02 + 24), fs * .95, cc);
    });
    // points
    (d.pts || []).forEach((p, i) => {
      if (!p) return; const v = typeof p.v === 'number' ? p.v : NaN; if (!isFinite(v)) return; const cc = p.c || PAL[i % PAL.length], x = X(v);
      c.fillStyle = cc; c.beginPath(); c.arc(x, ly, 9.5, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke();
      if (p.l) txt(c, p.l, x, ly - 34, fs * 1.15, 'center', cc, { b: 1, serif: 1, it: 1 });
      if (p.sv) { let L = mode === 'frac' || p.fr ? fracLabel(v, den, d) : null; if (L == null) L = MX.fmt(v); fm(c, p.sv === 2 ? '?' : L, x, ly - 34 - fs * 1.3, fs * .95, cc) }
    });
  }

  /* =================================================================  FRACTION MODELS  */
  function drawFrac(c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, kind = d.kind || 'pie';
    const n = clamp(d.n | 0 || 4, 1, kind === 'set' ? 40 : 24), sel = Array.isArray(d.sel) ? new Set(d.sel.filter(i => i >= 0 && i < n)) : null, k = sel ? sel.size : clamp(d.k | 0, 0, n), on = i => sel ? sel.has(i) : i < k, fill = alpha(s.c || '#2f5bd3', .55), line = s.c || '#2f5bd3', lw = Math.max(2, s.w || 4);
    c.lineWidth = lw; c.strokeStyle = line; c.lineJoin = 'round';
    const lblH = d.lbl === 0 || kind === 'wall' ? 0 : Math.min(H * .28, 80), bh = H - lblH;
    const label = (cx) => { if (lblH) fm(c, `${k}/${n}`, cx, y1 - lblH / 2, Math.min(lblH * .62, 46), INK) };
    if (kind === 'pie') {
      const r = Math.min(W, bh) / 2 - lw, cx = x0 + W / 2, cy = y0 + bh / 2;
      for (let i = 0; i < n; i++) {
        const a0 = -Math.PI / 2 + i * TAU / n, a1 = a0 + TAU / n; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a0, a1); c.closePath();
        if (on(i)) { c.fillStyle = fill; c.fill() } else { c.fillStyle = '#fff'; c.fill() } c.stroke();
      }
      label(cx);
    } else if (kind === 'bar') {
      const w = W - lw * 2, h = Math.min(bh * .8, w / Math.max(2.4, n * .5)), bx = x0 + lw, by = y0 + (bh - h) / 2;
      for (let i = 0; i < n; i++) { c.fillStyle = on(i) ? fill : '#fff'; c.fillRect(bx + w * i / n, by, w / n, h); c.strokeRect(bx + w * i / n, by, w / n, h) }
      label(x0 + W / 2);
    } else if (kind === 'grid') {
      const cols = clamp(d.cols | 0 || Math.ceil(Math.sqrt(n)), 1, n), rows = Math.ceil(n / cols), cs = Math.min((W - lw * 2) / cols, bh / rows), gw = cs * cols, gh = cs * rows, bx = x0 + (W - gw) / 2, by = y0 + (bh - gh) / 2;
      for (let i = 0; i < n; i++) { const cx = i % cols, cy = Math.floor(i / cols); c.fillStyle = on(i) ? fill : '#fff'; c.fillRect(bx + cx * cs, by + cy * cs, cs, cs); c.strokeRect(bx + cx * cs, by + cy * cs, cs, cs) }
      label(x0 + W / 2);
    } else if (kind === 'set') {
      const cols = clamp(d.cols | 0 || Math.ceil(Math.sqrt(n * W / Math.max(1, bh))), 1, n), rows = Math.ceil(n / cols), cs = Math.min(W / cols, bh / rows), r = cs * .38, gw = cs * cols, bx = x0 + (W - gw) / 2, by = y0 + (bh - cs * rows) / 2;
      for (let i = 0; i < n; i++) { const cx = bx + (i % cols + .5) * cs, cy = by + (Math.floor(i / cols) + .5) * cs; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = on(i) ? fill : '#fff'; c.fill(); c.stroke() }
      label(x0 + W / 2);
    } else {   // wall
      const rows = (d.rows && d.rows.length ? d.rows : [1, 2, 3, 4, 5, 6, 8, 10, 12]).slice(0, 14), rh = H / rows.length, left = 0;
      rows.forEach((q, ri) => {
        q = clamp(q | 0 || 1, 1, 24); const cc = PAL[ri % PAL.length], y = y0 + ri * rh;
        for (let i = 0; i < q; i++) { const x = x0 + left + (W - left) * i / q, w = (W - left) / q; c.fillStyle = alpha(cc, .28); c.fillRect(x, y + 2, w, rh - 4); c.strokeStyle = cc; c.lineWidth = 2; c.strokeRect(x, y + 2, w, rh - 4); if (q <= 12 && d.lbl !== 0) fm(c, q === 1 ? '1' : `1/${q}`, x + w / 2, y + rh / 2, Math.min(rh * .7, w * .62, 44), INK) }
      });
    }
  }

  /* =================================================================  GEOMETRY SHAPES  */
  function regular(n, rot) { const o = []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (rot || 0) + i * TAU / n; o.push([Math.cos(a), Math.sin(a)]) } return o }
  const POLY = {
    'tri-right': { v: [[0, 0], [0, 1], [1.33, 1]], rt: [1], tk: [], L: 'ABC' },
    'tri-iso': { v: [[.5, 0], [0, 1], [1, 1]], rt: [], tk: [0, 2], L: 'ABC' },
    'tri-eq': { v: [[.5, 0], [0, .866], [1, .866]], rt: [], tk: [0, 1, 2], L: 'ABC' },
    'tri-sca': { v: [[.18, 0], [0, 1], [1.25, 1]], rt: [], tk: [], L: 'ABC' },
    'sq': { v: [[0, 0], [1, 0], [1, 1], [0, 1]], rt: [0, 1, 2, 3], tk: [0, 1, 2, 3], L: 'ABCD' },
    'rect': { v: [[0, 0], [1.6, 0], [1.6, 1], [0, 1]], rt: [0, 1, 2, 3], tk: [], L: 'ABCD' },
    'par': { v: [[.35, 0], [1.35, 0], [1, 1], [0, 1]], rt: [], tk: [], L: 'ABCD' },
    'rho': { v: [[.6, 0], [1.2, .5], [.6, 1], [0, .5]], rt: [], tk: [0, 1, 2, 3], L: 'ABCD' },
    'trap': { v: [[.3, 0], [.9, 0], [1.2, 1], [0, 1]], rt: [], tk: [1, 3], L: 'ABCD' },
    'kite': { v: [[.5, 0], [.95, .35], [.5, 1], [.05, .35]], rt: [], tk: [0, 3, 1, 2], L: 'ABCD' },
    'pent': { v: regular(5), rt: [], tk: [0, 1, 2, 3, 4], L: 'ABCDE' },
    'hex': { v: regular(6, Math.PI / 6 * 3), rt: [], tk: [0, 1, 2, 3, 4, 5], L: 'ABCDEF' },
    'hept': { v: regular(7), rt: [], tk: [], L: 'ABCDEFG' },
    'oct': { v: regular(8, Math.PI / 8), rt: [], tk: [0, 1, 2, 3, 4, 5, 6, 7], L: 'ABCDEFGH' },
  };
  function dashLine(c, a, b, dash) { c.save(); c.setLineDash(dash || [10, 8]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.restore() }
  function ticks(c, a, b, n, sz) {
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, an = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(an), ny = Math.cos(an), tx = Math.cos(an), ty = Math.sin(an);
    c.save(); c.lineWidth = Math.max(2, c.lineWidth * .8); c.beginPath();
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 7, px = mx + tx * o, py = my + ty * o; c.moveTo(px - nx * sz, py - ny * sz); c.lineTo(px + nx * sz, py + ny * sz) } c.stroke(); c.restore();
  }
  function rightMark(c, p, a, b, sz) {       // right-angle square at vertex p between neighbours a and b
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, e = Math.min(sz, lu * .4, lv * .4);
    const ua = [u[0] / lu * e, u[1] / lu * e], va = [v[0] / lv * e, v[1] / lv * e];
    c.save(); c.lineWidth = Math.max(2, c.lineWidth * .7); c.beginPath(); c.moveTo(p[0] + ua[0], p[1] + ua[1]); c.lineTo(p[0] + ua[0] + va[0], p[1] + ua[1] + va[1]); c.lineTo(p[0] + va[0], p[1] + va[1]); c.stroke(); c.restore();
  }
  function drawPolyShape(c, s, kind) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, T = POLY[kind];
    const lab = 'ABCDEFGH', pad = 0.16; let ax0 = 1e9, ay0 = 1e9, ax1 = -1e9, ay1 = -1e9; T.v.forEach(p => { ax0 = Math.min(ax0, p[0]); ax1 = Math.max(ax1, p[0]); ay0 = Math.min(ay0, p[1]); ay1 = Math.max(ay1, p[1]) });
    const iw = Math.max(1e-6, ax1 - ax0), ih = Math.max(1e-6, ay1 - ay0), m = Math.min(W, H) * pad, sc = Math.min((W - 2 * m) / iw, (H - 2 * m) / ih), ox = x0 + (W - iw * sc) / 2, oy = y0 + (H - ih * sc) / 2;
    const free = Array.isArray(d.cv) && d.cv.length >= 3, P = free ? d.cv.map(q => [x0 + q[0] * W, y0 + q[1] * H]) : T.v.map(p => [ox + (p[0] - ax0) * sc, oy + (p[1] - ay0) * sc]), n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n;
    c.lineWidth = Math.max(2, s.w || 4); c.strokeStyle = s.c || INK;
    c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    if (d.fill) { c.fillStyle = alpha(d.fill, .5); c.fill() } c.stroke();
    if (free) { polyMeasure(c, s, P, cx, cy); return }
    if (d.rt !== 0) T.rt.forEach(i => rightMark(c, P[i], P[(i + n - 1) % n], P[(i + 1) % n], Math.max(14, sc * .16)));
    if (d.tk !== 0) { const cnt = {}; T.tk.forEach((i, j) => { const grp = (kind === 'kite' ? (j < 2 ? 1 : 2) : kind === 'trap' ? 1 : 1); ticks(c, P[i], P[(i + 1) % n], kind === 'kite' ? grp : 1, 9) }) }
    const z = clamp(Math.min(W, H) * .105, 22, 44);
    const vl = d.v == null ? T.L : d.v, ang = d.an || [];
    for (let i = 0; i < n; i++) {
      const ch = Array.isArray(vl) ? vl[i] : [...String(vl)][i]; const dx = P[i][0] - cx, dy = P[i][1] - cy, l = Math.hypot(dx, dy) || 1;
      if (ch) fm(c, ch, P[i][0] + dx / l * (z * .75), P[i][1] + dy / l * (z * .75), z, s.c || INK);
      if (ang[i]) fm(c, ang[i], P[i][0] - dx / l * (z * 1.55), P[i][1] - dy / l * (z * 1.55), z * .8, '#e0242f');
    }
    const sd = d.sd || [];
    for (let i = 0; i < n; i++) {
      if (!sd[i]) continue; const A = P[i], B = P[(i + 1) % n], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; let nx = my - cy, ny = -(mx - cx); const l = Math.hypot(nx, ny) || 1;
      // outward normal of the edge
      const ex = B[0] - A[0], ey = B[1] - A[1], el = Math.hypot(ex, ey) || 1; let ox2 = ey / el, oy2 = -ex / el; if ((mx - cx) * ox2 + (my - cy) * oy2 < 0) { ox2 = -ox2; oy2 = -oy2 }
      const b = MX.fmSize(String(sd[i]), z * .85); fm(c, String(sd[i]), mx + ox2 * (z * .55 + Math.abs(ox2) * b.w / 2), my + oy2 * (z * .55 + Math.abs(oy2) * b.h / 2), z * .85, '#0b6bcb');
    }
  }
  MX.polyAngles = P => { const n = P.length; let ar = 0; P.forEach((p, i) => { const q = P[(i + 1) % n]; ar += p[0] * q[1] - q[0] * p[1] }); const sg = ar >= 0 ? 1 : -1;
    return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], v1 = [a[0] - p[0], a[1] - p[1]], v2 = [b[0] - p[0], b[1] - p[1]]; let t = Math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]) * 180 / Math.PI; t = sg > 0 ? -t : t; return t < 0 ? 360 + t : t }) };
  function polyMeasure(c, s, P, cx, cy) {
    const d = s.d || {}, n = P.length, [x0, y0, x1, y1] = fr(s.p), z = clamp(Math.min(x1 - x0, y1 - y0) * .08, 18, 34), col = s.c || INK, L = 'ABCDEFGH', ang = MX.polyAngles(P), u = Math.min(x1 - x0, y1 - y0) / 8;
    for (let i = 0; i < n; i++) {
      const p = P[i], dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1;
      fm(c, L[i], p[0] + dx / l * z * .8, p[1] + dy / l * z * .8, z, col);
      c.fillStyle = '#e07b16'; c.beginPath(); c.arc(p[0], p[1], 7, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.strokeStyle = col;
      if (d.ma !== 0) { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], a1 = Math.atan2(a[1] - p[1], a[0] - p[0]), a2 = Math.atan2(b[1] - p[1], b[0] - p[0]), rr = Math.min(28, Math.hypot(a[0] - p[0], a[1] - p[1]) / 3, Math.hypot(b[0] - p[0], b[1] - p[1]) / 3);
        c.save(); c.strokeStyle = '#e0242f'; c.lineWidth = 2.4; if (Math.abs(ang[i] - 90) < .5) { const e1 = [Math.cos(a1) * rr * .8, Math.sin(a1) * rr * .8], e2 = [Math.cos(a2) * rr * .8, Math.sin(a2) * rr * .8]; c.beginPath(); c.moveTo(p[0] + e1[0], p[1] + e1[1]); c.lineTo(p[0] + e1[0] + e2[0], p[1] + e1[1] + e2[1]); c.lineTo(p[0] + e2[0], p[1] + e2[1]); c.stroke() } else { const d12 = ((a2 - a1) % TAU + TAU) % TAU, want = ang[i] * Math.PI / 180; c.beginPath(); c.arc(p[0], p[1], rr, a1, a2, Math.abs(d12 - want) > .01); c.stroke() } c.restore();
        txt(c, MX.dig(Math.round(ang[i])) + '°', p[0] - dx / l * (z * 1.7), p[1] - dy / l * (z * 1.7), z * .72, 'center', '#e0242f', { b: 1 }) }
      if (d.ms) { const b = P[(i + 1) % n], mx = (p[0] + b[0]) / 2, my = (p[1] + b[1]) / 2, ox = mx - cx, oy = my - cy, ol = Math.hypot(ox, oy) || 1; txt(c, MX.dig(Math.round(Math.hypot(b[0] - p[0], b[1] - p[1]) / u * 10) / 10), mx + ox / ol * z * .8, my + oy / ol * z * .8, z * .68, 'center', '#0b6bcb', { b: 1 }) }
    }
    if (d.ma !== 0) txt(c, MX.dig('∑ = ' + Math.round(ang.reduce((a, b) => a + b, 0))) + '°', (x0 + x1) / 2, y1 - z * .4, z * .7, 'center', '#e0242f', { b: 1 });
  }
  MX.polyStart = s => { const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, T = POLY[d.s]; if (!T) return null; let ax0 = 1e9, ay0 = 1e9, ax1 = -1e9, ay1 = -1e9; T.v.forEach(p => { ax0 = Math.min(ax0, p[0]); ax1 = Math.max(ax1, p[0]); ay0 = Math.min(ay0, p[1]); ay1 = Math.max(ay1, p[1]) });
    const iw = Math.max(1e-6, ax1 - ax0), ih = Math.max(1e-6, ay1 - ay0), m = Math.min(W, H) * .16, sc = Math.min((W - 2 * m) / iw, (H - 2 * m) / ih), ox = (W - iw * sc) / 2, oy = (H - ih * sc) / 2; return T.v.map(p => [Math.round((ox + (p[0] - ax0) * sc) / W * 1000) / 1000, Math.round((oy + (p[1] - ay0) * sc) / H * 1000) / 1000]) };
  MX.POLY = POLY;
  function drawCircleShape(c, s, kind) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, r = Math.min(W, H) / 2 - 24, cx = x0 + W / 2, cy = y0 + H / 2, col = s.c || INK, z = clamp(r * .24, 22, 40);
    c.lineWidth = Math.max(2, s.w || 4); c.strokeStyle = col; c.fillStyle = col;
    const lbl = (str, x, y, cc) => str && fm(c, str, x, y, z * .9, cc || '#0b6bcb');
    if (kind === 'circ') {
      c.beginPath(); c.arc(cx, cy, r, 0, TAU); if (d.fill) { c.fillStyle = alpha(d.fill, .45); c.fill() } c.stroke();
      c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 5, 0, TAU); c.fill(); fm(c, d.o == null ? 'O' : d.o, cx - 18, cy + 20, z, col);
      const mode = d.show || 'r';
      if (mode === 'r') { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + r * Math.cos(-.5), cy + r * Math.sin(-.5)); c.stroke(); lbl(d.r == null ? 'r' : d.r, cx + r * .5 * Math.cos(-.5) + 2, cy + r * .5 * Math.sin(-.5) - z * .7) }
      else if (mode === 'd') { c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.stroke(); lbl(d.r == null ? 'd' : d.r, cx + r * .45, cy + z * .85) }
      if (d.mz && d.rv > 0) { const v = +d.rv; const n2 = x => Math.round(x * 100) / 100; fm(c, MX.nt === 'ar' ? `"المحيط" = 2 π × ${n2(v)} ≈ ${n2(2 * Math.PI * v)}` : `C = 2 π × ${n2(v)} ≈ ${n2(2 * Math.PI * v)}`, cx, cy + r * .42, z * .66, '#e07b16'); fm(c, MX.nt === 'ar' ? `"المساحة" = π × ${n2(v)}^2 ≈ ${n2(Math.PI * v * v)}` : `A = π × ${n2(v)}^2 ≈ ${n2(Math.PI * v * v)}`, cx, cy + r * .42 + z * .95, z * .66, '#7b3fc4') }
    } else if (kind === 'semi') {
      c.beginPath(); c.arc(cx, cy + r * .3, r, Math.PI, TAU); c.closePath(); if (d.fill) { c.fillStyle = alpha(d.fill, .45); c.fill() } c.stroke();
      fm(c, d.o == null ? 'O' : d.o, cx, cy + r * .3 + 26, z, col); lbl(d.r, cx, cy + r * .3 - 22);
    } else {    // sector
      const ang = clamp(num(d.ang, 70), 1, 359), a1 = -rad(ang) / 2, a2 = rad(ang) / 2, rr = r;
      c.beginPath(); c.moveTo(cx - rr * .3, cy); c.arc(cx - rr * .3, cy, rr, a1, a2); c.closePath(); if (d.fill) { c.fillStyle = alpha(d.fill, .45); c.fill() } c.stroke();
      c.lineWidth = 2.4; c.beginPath(); c.arc(cx - rr * .3, cy, rr * .22, a1, a2); c.stroke(); fm(c, d.lb == null ? `${MX.dig(ang)}°` : d.lb, cx - rr * .3 + rr * .4, cy, z * .85, '#e0242f'); lbl(d.r, cx - rr * .3 + rr * .5 * Math.cos(a1), cy + rr * .5 * Math.sin(a1) - z * .7);
    }
  }
  /* 3D solids drawn the way a teacher draws them on the board: oblique projection, hidden edges dashed */
  /* a solid you can turn in 3D (d.r3 = {x, y} degrees) or see unfolded as its net (d.net) — like Polypad's 3D solids */
  function mesh3(kind) {
    const V = [], F = [], ring = (y, r, n) => { const o = V.length; for (let i = 0; i < n; i++) { const a = i * TAU / n; V.push([Math.cos(a) * r, y, Math.sin(a) * r]) } return o };
    const box = (a, b, cc) => { [[-a, -b, -cc], [a, -b, -cc], [a, b, -cc], [-a, b, -cc], [-a, -b, cc], [a, -b, cc], [a, b, cc], [-a, b, cc]].forEach(v => V.push(v)); F.push([0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]) };
    if (kind === 'cube') box(1, 1, 1);
    else if (kind === 'cuboid') box(1.45, .8, .9);
    else if (kind === 'tprism') { [[-1.4, -.9, -1], [-1.4, -.9, 1], [-1.4, 1, 0], [1.4, -.9, -1], [1.4, -.9, 1], [1.4, 1, 0]].forEach(v => V.push(v)); F.push([0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]) }
    else if (kind === 'pyr') { [[-1, -.9, -1], [1, -.9, -1], [1, -.9, 1], [-1, -.9, 1], [0, 1.2, 0]].forEach(v => V.push(v)); F.push([0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]) }
    else if (kind === 'cyl') { const n = 36, a = ring(-1, 1, n), b = ring(1, 1, n); F.push([...Array(n).keys()].map(i => a + i), [...Array(n).keys()].map(i => b + i)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push({ v: [a + i, a + j, b + j, b + i], sm: 1 }) } }
    else if (kind === 'cone') { const n = 36, a = ring(-1, 1, n), t = V.length; V.push([0, 1.3, 0]); F.push([...Array(n).keys()].map(i => a + i)); for (let i = 0; i < n; i++) F.push({ v: [a + i, a + (i + 1) % n, t], sm: 1 }) }
    return { V, F: F.map(f => Array.isArray(f) ? { v: f } : f) };
  }
  function drawSolid3(c, s, kind) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, col = s.c || INK, fillC = d.fill || '#4f7cff', lw = Math.max(2, s.w || 3);
    if (d.net) return drawNet(c, kind, x0, y0, W, H, col, fillC, lw);
    const r = d.r3 || { x: -22, y: 32 }, ax = rad(r.x), ay = rad(r.y), cx = x0 + W / 2, cy = y0 + H / 2;
    if (kind === 'sph') { const R = Math.min(W, H) * .4; const g = c.createRadialGradient(cx - R * .35, cy - R * .35, R * .1, cx, cy, R); g.addColorStop(0, '#fff'); g.addColorStop(1, alpha(fillC, .6)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = lw; c.stroke();
      const ell = (tilt, front) => { c.save(); c.lineWidth = 2; c.strokeStyle = alpha(col, .7); c.setLineDash(front ? [] : [8, 6]); c.beginPath(); c.ellipse(cx, cy, R, Math.abs(R * Math.sin(tilt)) + .5, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke(); c.restore() };
      ell(ax, true); ell(ax, false); c.save(); c.strokeStyle = alpha(col, .5); c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, Math.abs(R * Math.cos(ay)) + .5, R, 0, 0, TAU); c.stroke(); c.restore(); return }
    const M = mesh3(kind); if (!M.V.length) return;
    const rot = v => { let [x, y, z] = v; const x1 = x * Math.cos(ay) + z * Math.sin(ay), z1 = -x * Math.sin(ay) + z * Math.cos(ay), y2 = y * Math.cos(ax) - z1 * Math.sin(ax), z2 = y * Math.sin(ax) + z1 * Math.cos(ax); return [x1, y2, z2] };
    const P3 = M.V.map(rot); let mx = 0; P3.forEach(p => { mx = Math.max(mx, Math.abs(p[0]), Math.abs(p[1])) }); const sc = Math.min(W, H) * .42 / (mx || 1);
    const P = P3.map(p => [cx + p[0] * sc, cy - p[1] * sc]);
    const face = M.F.map(f => { const a = P3[f.v[0]], b = P3[f.v[1]], e = P3[f.v[2]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [e[0] - a[0], e[1] - a[1], e[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const m = f.v.reduce((t, i) => [t[0] + P3[i][0], t[1] + P3[i][1], t[2] + P3[i][2]], [0, 0, 0]).map(t => t / f.v.length); if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(t => -t); const L = Math.hypot(...n) || 1; return { f, n: n.map(t => t / L), z: m[2], front: n[2] > 0 } });
    // hidden edges first (dashed), then the faces back to front, then visible edges
    const E = new Map(); face.forEach((F, fi) => F.f.v.forEach((a, i) => { const b = F.f.v[(i + 1) % F.f.v.length], k = a < b ? a + ',' + b : b + ',' + a; (E.get(k) || E.set(k, []).get(k)).push(fi) }));
    const edgeOn = fs => { const sm = fs.every(i => face[i].f.sm), fr2 = fs.map(i => face[i].front); if (sm) return fr2.some(Boolean) && !fr2.every(Boolean) ? 'sil' : null; return fr2.some(Boolean) ? 'vis' : 'hid' };
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (d.hid !== 0) { c.save(); c.strokeStyle = alpha(col, .55); c.lineWidth = Math.max(1.5, lw * .6); c.setLineDash([9, 7]); E.forEach((fs, k) => { const st = edgeOn(fs); if (st !== 'hid' && !(st === null && !fs.some(i => face[i].front) && fs.every(i => face[i].f.sm) && false)) return; const [a, b] = k.split(',').map(Number); c.beginPath(); c.moveTo(...P[a]); c.lineTo(...P[b]); c.stroke() }); c.restore() }
    const sm = face.filter(F => F.front && F.f.sm); if (sm.length) { c.fillStyle = alpha(fillC, .42); c.beginPath(); sm.forEach(F => { F.f.v.forEach((i, j) => j ? c.lineTo(...P[i]) : c.moveTo(...P[i])); c.closePath() }); c.fill('nonzero') }
    face.filter(F => F.front && !F.f.sm).sort((a, b) => a.z - b.z).forEach(F => { const li = .55 + .45 * Math.max(0, F.n[2] * .7 + F.n[1] * .4 - F.n[0] * .2); c.fillStyle = alpha(fillC, .22 + .38 * li); c.beginPath(); F.f.v.forEach((i, j) => j ? c.lineTo(...P[i]) : c.moveTo(...P[i])); c.closePath(); c.fill() });
    c.strokeStyle = col; c.lineWidth = lw; E.forEach((fs, k) => { const st = edgeOn(fs); if (st !== 'vis' && st !== 'sil') return; const [a, b] = k.split(',').map(Number); c.beginPath(); c.moveTo(...P[a]); c.lineTo(...P[b]); c.stroke() });
    if (d.vx) { c.fillStyle = '#e0242f'; P.forEach((p, i) => { if (kind === 'cyl' || (kind === 'cone' && i < P.length - 1)) return; c.beginPath(); c.arc(p[0], p[1], 6, 0, TAU); c.fill() }) }
  }
  function drawNet(c, kind, x0, y0, W, H, col, fillC, lw) {
    const polys = [], circ = [];   // in units, laid out then fitted
    const R = (x, y, w, h) => polys.push([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    if (kind === 'cube') { R(1, 0, 1, 1); R(0, 1, 1, 1); R(1, 1, 1, 1); R(2, 1, 1, 1); R(3, 1, 1, 1); R(1, 2, 1, 1) }
    else if (kind === 'cuboid') { const a = 1.6, b = .9, h = 1; R(b, 0, a, b); R(0, b, b, h); R(b, b, a, h); R(b + a, b, b, h); R(2 * b + a, b, a, h); R(b, b + h, a, b) }
    else if (kind === 'tprism') { const w = 1, h = 2.2, th = Math.sqrt(3) / 2; R(0, th, h, w); R(0, th + w, h, w); R(0, th + 2 * w, h, w); polys.push([[h / 2 - .5, th], [h / 2 + .5, th], [h / 2, 0]]); polys.push([[h / 2 - .5, th + 3 * w], [h / 2 + .5, th + 3 * w], [h / 2, th * 2 + 3 * w]]) }
    else if (kind === 'pyr') { const a = 1, t = 1.15; R(t, t, a, a); polys.push([[t, t], [t + a, t], [t + a / 2, 0]], [[t + a, t], [t + a, t + a], [t * 2 + a, t + a / 2]], [[t, t + a], [t + a, t + a], [t + a / 2, t * 2 + a]], [[t, t], [t, t + a], [0, t + a / 2]]) }
    else if (kind === 'cyl') { const r = .55, L = TAU * r; R(0, 2 * r, L, 1.6); circ.push([L / 2, r, r], [L / 2, 2 * r + 1.6 + r, r]) }
    else if (kind === 'cone') { const r = .6, sl = 1.8, ang = TAU * r / sl, pts = [[0, 0]]; for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 - ang / 2 + ang * i / 24; pts.push([Math.cos(a) * sl, -Math.sin(a) * sl]) } polys.push(pts.map(p => [p[0] + sl, p[1]])); circ.push([sl, sl + r + .05, r]) }
    else { lab(c, 'الكرة ليس لها شبكة مستوية', x0 + W / 2, y0 + H / 2, 24, 'center', col, true); return }
    let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; polys.forEach(p => p.forEach(([x, y]) => { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y) })); circ.forEach(([x, y, r]) => { a0 = Math.min(a0, x - r); a1 = Math.max(a1, x + r); b0 = Math.min(b0, y - r); b1 = Math.max(b1, y + r) });
    const sc = Math.min((W - 40) / (a1 - a0), (H - 40) / (b1 - b0)), ox = x0 + (W - (a1 - a0) * sc) / 2 - a0 * sc, oy = y0 + (H - (b1 - b0) * sc) / 2 - b0 * sc, T = ([x, y]) => [ox + x * sc, oy + y * sc];
    c.lineWidth = lw; c.strokeStyle = col; c.lineJoin = 'round';
    polys.forEach((p, i) => { c.fillStyle = alpha(PAL[i % 6], .28); c.beginPath(); p.map(T).forEach((q, j) => j ? c.lineTo(...q) : c.moveTo(...q)); c.closePath(); c.fill(); c.stroke() });
    circ.forEach(([x, y, r], i) => { const [X, Y] = T([x, y]); c.fillStyle = alpha(PAL[(polys.length + i) % 6], .28); c.beginPath(); c.arc(X, Y, r * sc, 0, TAU); c.fill(); c.stroke() });
  }
  function drawSolid(c, s, kind) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, col = s.c || INK, lw = Math.max(2, s.w || 4), z = clamp(Math.min(W, H) * .115, 22, 46);
    c.lineWidth = lw; c.strokeStyle = col; c.fillStyle = col; const sd = d.sd || [], dash = [11, 8];
    const poly = (pts, close, fill) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); if (fill) { c.fillStyle = alpha(d.fill, .35); c.fill() } c.stroke() };
    const hid = (a, b) => dashLine(c, a, b, dash), L = (a, b) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke() };
    const tag = (i, x, y) => sd[i] && fm(c, String(sd[i]), x, y, z * .85, '#0b6bcb');
    const m = 26;
    const fit = (pts) => { let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9; pts.forEach(p => { ax = Math.min(ax, p[0]); bx = Math.max(bx, p[0]); ay = Math.min(ay, p[1]); by = Math.max(by, p[1]) });
      const sc = Math.min((W - 2 * m) / (bx - ax || 1), (H - 2 * m) / (by - ay || 1)), ox = x0 + (W - (bx - ax) * sc) / 2, oy = y0 + (H - (by - ay) * sc) / 2; return p => [ox + (p[0] - ax) * sc, oy + (p[1] - ay) * sc] };
    if (kind === 'cube' || kind === 'cuboid') {
      const rl = kind === 'cube' ? 1 : clamp(num(d.rl, 1.5), .3, 4), rh = kind === 'cube' ? 1 : clamp(num(d.rh, 1), .3, 4), rw = kind === 'cube' ? 1 : clamp(num(d.rw, 1), .3, 4), dx = rw * .5, dy = -rw * .32;
      const u = [[0, 0], [rl, 0], [rl, -rh], [0, -rh], [dx, dy], [rl + dx, dy], [rl + dx, -rh + dy], [dx, -rh + dy]], M = fit(u), q = u.map(M);
      const [A, B, C, D, A2, B2, C2, D2] = q;
      if (d.fill) { c.fillStyle = alpha(d.fill, .3); c.beginPath(); [A, B, B2, C2, D2, D].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill() }
      poly([A, B, C, D], true); poly([D, D2, C2, C], false); L(B, B2); L(B2, C2); hid(A, A2); hid(A2, B2); hid(A2, D2);
      tag(0, (A[0] + B[0]) / 2, A[1] + z * .8); tag(1, B[0] + (B2[0] - B[0]) / 2 + z * .8, B[1] + (B2[1] - B[1]) / 2 + z * .3); tag(2, A[0] - z * .9, (A[1] + D[1]) / 2);
    } else if (kind === 'tprism') {
      const u = [[0, 0], [1.1, 0], [.4, -.9], [.7, -.32], [1.8, -.32], [1.1, -1.22]], q = u.map(fit(u)), [A, B, C, A2, B2, C2] = q;
      poly([A, B, C], true, d.fill); L(B, B2); L(C, C2); L(B2, C2); hid(A, A2); hid(A2, B2); hid(A2, C2);
      tag(0, (A[0] + B[0]) / 2, A[1] + z * .8); tag(1, (B[0] + B2[0]) / 2 + z * .7, (B[1] + B2[1]) / 2 + z * .3); tag(2, A[0] - z * .8, (A[1] + C[1]) / 2);
    } else if (kind === 'cyl') {
      const rx = Math.min(W, H) * .3, ry = rx * .32, cx = x0 + W / 2, h = H - 2 * m - ry * 2, top = y0 + m + ry, bot = top + h;
      if (d.fill) { c.fillStyle = alpha(d.fill, .3); c.fillRect(cx - rx, top, rx * 2, h) }
      c.beginPath(); c.ellipse(cx, top, rx, ry, 0, 0, TAU); c.stroke();
      c.beginPath(); c.ellipse(cx, bot, rx, ry, 0, 0, Math.PI); c.stroke(); c.save(); c.setLineDash(dash); c.beginPath(); c.ellipse(cx, bot, rx, ry, 0, Math.PI, TAU); c.stroke(); c.restore();
      L([cx - rx, top], [cx - rx, bot]); L([cx + rx, top], [cx + rx, bot]);
      if (sd[0] || sd[1]) { hid([cx, bot], [cx + rx, bot]); hid([cx, top], [cx, bot]); }
      tag(0, cx + rx / 2, bot + ry * .15 + z * .7); tag(1, cx + z * .6, (top + bot) / 2);
    } else if (kind === 'cone') {
      const rx = Math.min(W, H) * .33, ry = rx * .32, cx = x0 + W / 2, top = y0 + m, bot = y1 - m - ry;
      if (d.fill) { c.fillStyle = alpha(d.fill, .3); c.beginPath(); c.moveTo(cx, top); c.lineTo(cx - rx, bot); c.ellipse(cx, bot, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill() }
      c.beginPath(); c.ellipse(cx, bot, rx, ry, 0, 0, Math.PI); c.stroke(); c.save(); c.setLineDash(dash); c.beginPath(); c.ellipse(cx, bot, rx, ry, 0, Math.PI, TAU); c.stroke(); c.restore();
      L([cx, top], [cx - rx, bot]); L([cx, top], [cx + rx, bot]); if (sd[0] || sd[1]) { hid([cx, top], [cx, bot]); hid([cx, bot], [cx + rx, bot]) }
      tag(0, cx + rx / 2, bot + z * .75 - ry * .1); tag(1, cx + z * .6, (top + bot) / 2);
    } else if (kind === 'pyr') {
      const u = [[0, 0], [1.2, 0], [1.7, -.32], [.5, -.32], [.85, -1.4]], q = u.map(fit(u)), [A, B, C, D, E] = q;
      if (d.fill) { c.fillStyle = alpha(d.fill, .25); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(E[0], E[1]); c.closePath(); c.fill() }
      poly([A, B, E], true); L(B, C); L(C, E); hid(A, D); hid(D, C); hid(D, E);
      tag(0, (A[0] + B[0]) / 2, A[1] + z * .8); tag(1, (B[0] + C[0]) / 2 + z * .8, (B[1] + C[1]) / 2 + z * .3);
    } else {    // sphere
      const r = Math.min(W, H) / 2 - m, cx = x0 + W / 2, cy = y0 + H / 2; c.beginPath(); c.arc(cx, cy, r, 0, TAU); if (d.fill) { c.fillStyle = alpha(d.fill, .3); c.fill() } c.stroke();
      c.beginPath(); c.ellipse(cx, cy, r, r * .3, 0, 0, Math.PI); c.stroke(); c.save(); c.setLineDash(dash); c.beginPath(); c.ellipse(cx, cy, r, r * .3, 0, Math.PI, TAU); c.stroke(); c.restore();
      c.beginPath(); c.arc(cx, cy, 4.5, 0, TAU); c.fill(); if (sd[0]) { hid([cx, cy], [cx + r, cy]); tag(0, cx + r / 2, cy - z * .7) }
    }
  }
  function drawShape(c, s) {
    const k = (s.d && s.d.s) || 'tri-right';
    if (POLY[k]) return drawPolyShape(c, s, k);
    if (k === 'circ' || k === 'semi' || k === 'sector') return drawCircleShape(c, s, k);
    if ((s.d || {}).r3 || (s.d || {}).net) return drawSolid3(c, s, k);
    return drawSolid(c, s, k);
  }
  /* an angle with an arc and its measure */
  function drawAngle(c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, deg = clamp(num(d.deg, 60), 1, 359), col = s.c || INK, a2 = -rad(deg);
    const ex = Math.cos(a2), ey = Math.sin(a2), bx0 = Math.min(0, ex), bx1 = Math.max(1, ex), by0 = Math.min(0, ey), by1 = Math.max(0, ey);
    const ext = Math.max(40, Math.min(W * .78 / (bx1 - bx0), H * .74 / (by1 - by0 || 1), 520));
    const vx = x0 + (W - (bx1 - bx0) * ext) / 2 - bx0 * ext, vy = y0 + (H - (by1 - by0) * ext) / 2 - by0 * ext, R = Math.max(26, Math.min(ext * .26, 96));
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(2.5, s.w || 4);
    c.beginPath(); c.moveTo(vx + ext, vy); c.lineTo(vx, vy); c.lineTo(vx + ext * ex, vy + ext * ey); c.stroke();
    c.save(); c.lineWidth = 2.8; c.strokeStyle = '#e0242f';
    if (Math.abs(deg - 90) < .01) { const e = R * .6; c.beginPath(); c.moveTo(vx + e, vy); c.lineTo(vx + e, vy - e); c.lineTo(vx, vy - e); c.stroke() } else { c.beginPath(); c.arc(vx, vy, R, a2, 0); c.stroke() }
    c.restore();
    const mid = a2 / 2, z = clamp(R * .62, 22, 40), lbl = d.lb == null ? `${MX.dig(MX.clean(deg))}°` : d.lb; fm(c, lbl, vx + (R + z * .9) * Math.cos(mid), vy + (R + z * .9) * Math.sin(mid), z, '#e0242f');
    const vl = d.v == null ? '' : d.v; if (vl) { const ch = [...vl], zz = clamp(z * .85, 20, 34); if (ch[0]) fm(c, ch[0], vx + ext + zz * .6, vy + 2, zz, col); if (ch[1]) fm(c, ch[1], vx - zz * .6, vy + zz * .7, zz, col); if (ch[2]) fm(c, ch[2], vx + ext * ex + ex * zz * .7, vy + ext * ey + ey * zz * .7, zz, col) }
  }

  /* =================================================================  MEASURING INSTRUMENTS  */
  function drawRuler(c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, cm = clamp(d.cm | 0 || 15, 5, 50), m = W * .025, u = (W - 2 * m) / cm, flip = !!d.fl;
    c.fillStyle = 'rgba(255,230,150,.62)'; c.strokeStyle = '#a9852a'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(x0, y0, W, H, 8) : c.rect(x0, y0, W, H); c.fill(); c.stroke();
    c.strokeStyle = '#5b4a14'; c.fillStyle = '#5b4a14'; const base = flip ? y1 : y0, sg = flip ? -1 : 1, fs = clamp(H * .33, 14, 30);
    for (let i = 0; i <= cm * 10; i++) {
      const x = x0 + m + i * u / 10, big = i % 10 === 0, mid = i % 5 === 0; c.lineWidth = big ? 2.2 : 1.4; c.beginPath(); c.moveTo(x, base); c.lineTo(x, base + sg * H * (big ? .36 : mid ? .27 : .18)); c.stroke();
      if (big) txt(c, MX.dig(i / 10), x, base + sg * (H * .36 + fs * .7), fs, 'center', '#5b4a14', { b: 1 });
    }
    txt(c, d.u == null ? (MX.digits === 'ar' ? 'سم' : 'cm') : d.u, x1 - m - fs * 1.3, flip ? y0 + fs * .62 : y1 - fs * .62, fs * .85, 'center', '#5b4a14', { b: 1 });
  }
  function drawSquare(c, s) {
    const d = s.d || {}, [fx0, fy0, fx1, fy1] = fr(s.p), FW = fx1 - fx0, FH = fy1 - fy0, k = d.k || 'sq45', ratio = k === 'sq45' ? 1 : Math.sqrt(3);
    const W = Math.min(FW, FH / ratio), H = W * ratio, x0 = fx0 + (FW - W) / 2, y0 = fy0 + (FH - H) / 2, x1 = x0 + W, y1 = y0 + H;
    const A = [x0, y1], B = [x0, y0], C = [x1, y1];      // right angle at the bottom-left corner
    c.fillStyle = 'rgba(160,215,235,.5)'; c.strokeStyle = '#2b6f8a'; c.lineWidth = 2.4;
    const path = (p, q, r) => { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.lineTo(r[0], r[1]); c.closePath() };
    const t = .3, ia = [x0 + W * t * .55, y1 - H * t * .35], ib = [x0 + W * t * .55, y0 + H * t * 1.25], ic = [x1 - W * t * 1.25, y1 - H * t * .35];
    c.beginPath(); path(A, B, C); path(ia, ic, ib); c.fill('evenodd'); c.stroke();
    const fs = clamp(Math.min(W, H) * .095, 14, 28), top = k === 'sq45' ? '45°' : '30°', bot = k === 'sq45' ? '45°' : '60°';
    txt(c, MX.dig(top), x0 + W * .17, y0 + H * .15, fs, 'center', '#2b6f8a', { b: 1 }); txt(c, MX.dig(bot), x1 - W * .2, y1 - H * .08, fs, 'center', '#2b6f8a', { b: 1 }); txt(c, MX.dig('90°'), x0 + 24, y1 - 14, fs * .8, 'center', '#2b6f8a', { b: 1 });
    c.strokeStyle = '#2b6f8a'; c.lineWidth = 1.5; const unit = clamp(W / 7, 22, 40);
    c.beginPath(); for (let v = unit, i = 1; v < H - 4; v += unit, i++) { c.moveTo(x0, y1 - v); c.lineTo(x0 + (i % 5 === 0 ? 14 : 8), y1 - v) } for (let v = unit, i = 1; v < W - 4; v += unit, i++) { c.moveTo(x0 + v, y1); c.lineTo(x0 + v, y1 - (i % 5 === 0 ? 14 : 8)) } c.stroke();
  }
  function drawProtractor(c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, R = W / 2, cx = x0 + R, cy = y0 + R + 10, full = !!d.full, fs = clamp(R * .076, 12, 26);
    c.fillStyle = 'rgba(150,200,255,.42)'; c.strokeStyle = '#2d5ea8'; c.lineWidth = 2.2;
    c.beginPath(); if (full) c.arc(cx, cy, R, 0, TAU); else { c.arc(cx, cy, R, Math.PI, TAU); c.lineTo(cx + R, cy + 12); c.lineTo(cx - R, cy + 12); c.closePath() } c.fill(); c.stroke();
    c.beginPath(); c.arc(cx, cy, R * .5, full ? 0 : Math.PI, TAU); c.stroke(); if (!full) { c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy); c.stroke() }
    c.fillStyle = '#16355f'; c.strokeStyle = '#16355f';
    const lim = full ? 360 : 180;
    for (let a = 0; a <= lim; a++) {
      const big = a % 10 === 0, mid = a % 5 === 0, an = -rad(a), len = big ? R * .13 : mid ? R * .09 : R * .055;
      c.lineWidth = big ? 1.8 : 1; c.beginPath(); c.moveTo(cx + R * Math.cos(an), cy + R * Math.sin(an)); c.lineTo(cx + (R - len) * Math.cos(an), cy + (R - len) * Math.sin(an)); c.stroke();
      if (big && (full ? a < 360 : true)) { txt(c, MX.dig(a), cx + (R * .8) * Math.cos(an), cy + (R * .8) * Math.sin(an), fs, 'center', '#16355f'); if (!full) txt(c, MX.dig(180 - a), cx + (R * .63) * Math.cos(an), cy + (R * .63) * Math.sin(an), fs * .82, 'center', '#a31f2b') }
    }
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx - R * .08, cy); c.lineTo(cx + R * .08, cy); c.moveTo(cx, cy - R * .08); c.lineTo(cx, cy + R * .08); c.stroke();
  }

  /* =================================================================  VERTICAL ARITHMETIC  */
  const DGS = v => String(v).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/٫/g, '.');
  const dp = v => (String(v).split('.')[1] || '').length;
  function vArith(s) {
    const d = s.d || {}, op = d.op || '+', show = d.show !== 0;
    const A = DGS(d.a == null ? '0' : d.a).replace(/[^0-9.]/g, '') || '0', B = DGS(d.b == null ? '0' : d.b).replace(/[^0-9.]/g, '') || '0';
    if (op === '÷') return ldArith(s, A, B);
    const A1 = parseFloat(A), B1 = parseFloat(B), grid = [], lines = [], boxes = [];
    const put = (row, rc, str) => { for (let i = 0; i < str.length; i++) if (str[i] !== ' ') grid.push({ ch: str[i], col: rc - (str.length - 1 - i), row }) };
    let a = A, b = B, res = '';
    const pad = (v, f) => f > dp(v) ? (v.includes('.') ? v : v + '.') + '0'.repeat(f - dp(v)) : v;
    if (op !== '×') { const f = Math.max(dp(A), dp(B)); a = pad(A, f); b = pad(B, f) }
    if (show) {
      const r = MX.clean(op === '+' ? A1 + B1 : op === '−' ? A1 - B1 : A1 * B1); res = String(r);
      if (/e/.test(res) || !isFinite(r)) res = ''; else { const f = op === '×' ? dp(A) + dp(B) : Math.max(dp(A), dp(B)); res = f ? pad(res, f) : res }
    }
    const bi = b.replace('.', ''), ai = a.replace('.', ''), parts = [];
    const stepsOn = op === '×' && d.steps && bi.length > 1 && !/\./.test(A + B);
    if (stepsOn) bi.split('').reverse().forEach((dg, i) => parts.push({ s: String(parseInt(ai, 10) * +dg), i }));
    let W = Math.max(a.length, b.length, res.length, ...parts.map(p => p.s.length + p.i)); const rc = W;
    let r = 0;
    if (d.cr && op !== '×') { for (let i = 1; i < W; i++) boxes.push({ col: rc - i, row: r }); r++ }
    put(r, rc, a); r++; put(r, rc, b); grid.push({ ch: op, col: rc - W - 1, row: r, op: 1 }); r++;
    lines.push({ row: r, from: rc - W - 1, to: rc + 1 });
    if (stepsOn) { parts.forEach(p => { put(r, rc - p.i, p.s); r++ }); lines.push({ row: r, from: rc - W - 1, to: rc + 1 }) }
    if (res) { put(r, rc, res); r++ } else { r++ }
    return { grid, lines, boxes, rows: r, minCol: rc - W - 1, maxCol: rc };
  }
  function ldArith(s, A, B) {
    const d = s.d || {}, show = d.show !== 0, steps = d.steps !== 0, n = parseInt(B, 10) || 0, grid = [], lines = [], boxes = [];
    const ds = (A.split('.')[0].replace(/^0+(?=\d)/, '') || '0').split(''), put = (row, col, str) => { for (let i = 0; i < str.length; i++) if (str[i] !== ' ') grid.push({ ch: str[i], col: col + i, row }) };
    const bl = String(n).length, off = bl + 1, last = off + ds.length - 1;
    put(1, 0, String(n)); put(1, off, ds.join(''));
    lines.push({ row: 1, from: off - .35, to: last + 1 }); lines.push({ vcol: off - .35, row: 1 });
    let rows = 3;
    if (show && n > 0) {
      let cur = 0, started = false; const st = [];
      for (let i = 0; i < ds.length; i++) {
        cur = cur * 10 + +ds[i];
        if (!started && cur < n && i < ds.length - 1) continue;
        started = true; const q = Math.floor(cur / n), prod = q * n, rem = cur - prod; st.push({ i, cur, q, prod, rem }); cur = rem;
      }
      st.forEach(x => grid.push({ ch: String(x.q), col: off + x.i, row: 0 }));
      if (steps) {
        let r = 2; st.forEach((x, k) => {
          const pr = String(x.prod), curS = String(x.cur); put(r, off + x.i - pr.length + 1, pr); grid.push({ ch: '−', col: off + x.i - pr.length, row: r, op: 1 });
          lines.push({ row: r + 1, from: off + x.i - Math.max(pr.length, curS.length) - .1, to: off + x.i + 1 }); r++;
          const nx = st[k + 1], tail = (x.rem ? String(x.rem) : '') + (nx ? ds[nx.i] : ''), t2 = nx ? (tail || '0').replace(/^0+(?=\d)/, '') : String(x.rem);
          put(r, (nx ? off + nx.i : off + x.i) - t2.length + 1, t2); if (nx) r++;
        });
        rows = r + 1;
      } else rows = 3;
    }
    return { grid, lines, boxes, rows, minCol: 0, maxCol: last, ld: 1 };
  }
  function drawVO(c, s) {
    const z = s.z || 56, L = vArith(s), cw = z * .66, rh = z * 1.18, x = s.x, y = s.y, col = s.c || INK, mc = L.minCol;
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = Math.max(2, z * .06); c.font = `600 ${z}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = 'ltr';
    const X = q => x + (q - mc) * cw, Y = r => y + r * rh;
    L.boxes.forEach(b => { c.save(); c.setLineDash([5, 5]); c.lineWidth = 1.6; c.strokeStyle = '#8a97b2'; c.strokeRect(X(b.col) + cw * .1, Y(b.row) + rh * .2, cw * .8, rh * .6); c.restore() });
    const rv = (s.d || {}).rv, last = L.rows - 1;
    L.grid.forEach(g => { if (rv != null && (s.d || {}).op !== '÷' && g.row === last && !g.op && L.maxCol - g.col >= rv) return; c.fillStyle = g.op ? '#e0242f' : col; c.fillText(g.op ? g.ch : MX.dig(g.ch), X(g.col) + cw / 2, Y(g.row) + rh * .78) });
    c.strokeStyle = col;
    L.lines.forEach(l => {
      c.beginPath();
      if (l.vcol != null) { c.moveTo(X(l.vcol) + cw * .1, Y(l.row)); c.quadraticCurveTo(X(l.vcol) - cw * .28, Y(l.row) + rh * .5, X(l.vcol) + cw * .1, Y(l.row + 1) - rh * .02) }
      else { c.moveTo(X(l.from), Y(l.row) + 1); c.lineTo(X(l.to), Y(l.row) + 1) }
      c.stroke();
    });
  }
  /* where the two numbers are written (local to the object's box), for typing in place */
  MX.voGeo = s => { const z = s.z || 56, L = vArith(s), cw = z * .66, rh = z * 1.18, d = s.d || {}, a = String(d.a || ''), b = String(d.b || ''), R0 = (r, c0, n) => ({ x: 4 + (c0 - L.minCol) * cw, y: 2 + r * rh, w: Math.max(1, n) * cw, h: rh }); if (L.ld) return [R0(1, String(parseInt(b, 10) || 0).length + 1, a.length), R0(1, 0, b.length)]; const r0 = d.cr && d.op !== '×' ? 1 : 0; return [R0(r0, L.maxCol - a.length + 1, a.length), R0(r0 + 1, L.maxCol - b.length + 1, b.length)] };
  function voBox(s) { const z = s.z || 56, L = vArith(s), cw = z * .66, rh = z * 1.18; return [s.x - 4, s.y - 2, s.x + (L.maxCol - L.minCol + 1) * cw + 4, s.y + L.rows * rh + 4] }

  /* =================================================================  TABLE  */
  function drawTable(c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, H = y1 - y0, R = clamp(d.r | 0 || 3, 1, 14), C = clamp(d.c | 0 || 3, 1, 12), cw = W / C, rh = H / R, col = s.c || INK, cells = d.cells || [], hr = d.hr !== 0, hc = !!d.hc;
    const box = () => { c.beginPath(); c.roundRect ? c.roundRect(x0, y0, W, H, 14) : c.rect(x0, y0, W, H) };
    c.save(); box(); c.fillStyle = '#fff'; c.fill(); c.clip(); c.fillStyle = '#e8edfb'; if (hr) c.fillRect(x0, y0, W, rh); if (hc) c.fillRect(x0, y0, cw, H);
    c.lineWidth = 1.6; c.strokeStyle = '#c3cde2'; c.beginPath(); for (let i = 1; i < C; i++) { c.moveTo(x0 + cw * i, y0); c.lineTo(x0 + cw * i, y1) } for (let j = 1; j < R; j++) { c.moveTo(x0, y0 + rh * j); c.lineTo(x1, y0 + rh * j) } c.stroke(); c.restore();
    c.lineWidth = 2.4; c.strokeStyle = '#8fa0c4'; box(); c.stroke();
    const z = clamp(Math.min(rh * .52, cw * .32, 46), 14, 46);
    const hid = new Set(d.hid || []);
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const t = (cells[j] && cells[j][i]), hd = (hr && !j) || (hc && !i), x = x0 + cw * (i + .5), y = y0 + rh * (j + .5); if (hid.has(j + ',' + i)) txt(c, '؟', x, y, z * 1.15, 'center', '#e07b16', { b: 1 }); else if (t) { let q = z; const b = MX.fmSize(String(t), q); if (b.w > cw - 14) q *= (cw - 14) / b.w; fm(c, String(t), x, y, q, hd ? '#2b4aa0' : col) } }
  }

  /* =================================================================  FORMULA OBJECT  */
  function drawFm(c, s) { c.fillStyle = s.c || INK; c.strokeStyle = s.c || INK; MX.fmDraw(c, s.s || '', s.x, s.y, s.z || 56) }
  function fmBox(s) { const z = s.z || 56, b = MX.fmSize(s.s || '', z); return [s.x - 4, s.y - 4, s.x + b.w + 8, s.y + b.h + 6] }

  /* =================================================================  dispatch, boxes, cache  */
  const R = { graph: drawGraphBody, nl: drawNLine, fr: drawFrac, sh: drawShape, ag: drawAngle, ruler: drawRuler, sqr: drawSquare, prot: drawProtractor, vo: drawVO, tb: drawTable, fm: drawFm };
  const ROT = new Set(['ruler', 'sqr', 'prot', 'sh', 'ag', 'fr', 'tb', 'nl']);
  const CACHE = new Map();
  const CACHED = new Set(['graph']);
  MX.HUG = {};                          // kinds whose parts may be outside the frame for a moment
  function box(s) {
    if (s.k === 'fm') return fmBox(s);
    if (s.k === 'vo') return voBox(s);
    const f = fr(s.p), pad = s.k === 'graph' ? 4 : s.k === 'nl' ? 6 : 10; let b = [f[0] - pad, f[1] - pad, f[2] + pad, f[3] + pad]; const hg = MX.HUG[s.k] && MX.HUG[s.k](s, f); if (hg) b = [Math.min(b[0], hg[0]), Math.min(b[1], hg[1]), Math.max(b[2], hg[2]), Math.max(b[3], hg[3])];
    if (s.a && ROT.has(s.k)) {
      const cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2, a = rad(s.a), co = Math.cos(a), si = Math.sin(a); let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9;
      [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].forEach(([x, y]) => { const dx = x - cx, dy = y - cy, X = cx + dx * co - dy * si, Y = cy + dx * si + dy * co; ax = Math.min(ax, X); bx = Math.max(bx, X); ay = Math.min(ay, Y); by = Math.max(by, Y) });
      b = [ax, ay, bx, by];
    }
    return b;
  }
  MX.box = box; MX.R = R; MX.ROT = ROT;
  MX.U = { txt, fm, alpha, clamp, fr, num, arrowHead, INK, SANS, SERIF, TAU, rad };
  /* every object is rendered once into an offscreen bitmap in its own coordinates (position-independent),
     so moving / rotating an object on the board is just a drawImage; the bitmap is rebuilt only when its data or size changes. */
  const PAD = 28, BM = new Map(), BMAX = 1.8e7; let bmPx = 0;     // the picture cache is kept by size (≈70 MB), not only by number
  const zeroed = s => { const n = Object.assign({}, s); delete n.a; if (s.p) { const f = fr(s.p); n.p = [0, 0, f[2] - f[0], f[3] - f[1]] } if (typeof s.x === 'number') { n.x = 0; n.y = 0 } return n };
  function direct(ctx, s, k, f) {
    ctx.save(); ctx.scale(k, k); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.fillStyle = ctx.strokeStyle = s.c || INK;
    try {
      if (s.a && ROT.has(s.k)) { const q = fr(s.p), cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2; ctx.translate(cx, cy); ctx.rotate(rad(s.a)); ctx.translate(-cx, -cy) }
      if (flipOf(s) && s.p) mirror(ctx, fr(s.p));
      f(ctx, s);
    } catch (e) { if (G.console && !MX._warned) { MX._warned = 1; console.warn('mx draw', s.k, e) } }
    ctx.restore();
  }
  /* fast preview while resizing: stretch the cached bitmap of the ORIGINAL object into the new frame (GPU scaling),
     the crisp re-render replaces it as soon as the pointer pauses / is released. returns false if no cached bitmap exists. */
  MX.drawStretch = function (ctx, s, k, o) {
    try {
      const zo = zeroed(o), zb = box(zo), cv = BM.get(JSON.stringify([zo, MX.digits, Math.round(k * 1000)])); if (!cv) return false;
      ctx.save(); ctx.scale(k, k);
      if (o.p && s.p) { const fo = fr(o.p), fn = fr(s.p), wn = fn[2] - fn[0], hn = fn[3] - fn[1], sx = wn / (fo[2] - fo[0] || 1), sy = hn / (fo[3] - fo[1] || 1); ctx.translate(fn[0], fn[1]); if (s.a && ROT.has(s.k)) { ctx.translate(wn / 2, hn / 2); ctx.rotate(rad(s.a)); ctx.translate(-wn / 2, -hn / 2) } ctx.scale(sx, sy) }
      else { const f = (s.z || 1) / (o.z || 1); ctx.translate(s.x, s.y); ctx.scale(f, f) }
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(cv, zb[0] - PAD, zb[1] - PAD, cv.width / k, cv.height / k); ctx.restore(); return true;
    } catch (e) { return false }
  };
  MX.FLIP = new Set(['nl', 'tb', 'hund', 'chart', 'ftab', 'tree']);
  MX.fT = (c, t, x, y) => {             // fillText that stays readable inside a mirrored (right-to-left) object
    if (!MX._flip) return c.fillText(t, x, y);
    c.save(); c.translate(x, y); c.scale(-1, 1); const a = c.textAlign; c.textAlign = a === 'left' ? 'right' : a === 'right' ? 'left' : a === 'start' ? 'end' : a === 'end' ? 'start' : a; c.fillText(t, 0, 0); c.restore();
  };
  const flipOf = MX.flipOf = s => s.dir === 'rtl' && MX.FLIP.has(s.k) && !(s.k === 'chart' && /^(dot|hist|box)$/.test((s.d || {}).type));      // a scale of numbers always grows to the right
  function withObj(s, fn) {             // the object's own digits (١٢٣ / 123) and direction, then back to the viewer's choice
    const dg = MX.digits, fl = MX._flip, nt = MX.nt; if (s.dg === 'ar' || s.dg === 'en' || s.dg === 'fr') MX.digits = s.dg; MX.nt = s.nt || 'en'; MX._flip = false;
    try { return fn() } finally { MX.digits = dg; MX._flip = fl; MX.nt = nt }
  }
  MX.withObj = withObj; const box0 = MX.box; MX.box = s => withObj(s, () => box0(s));
  const mirror = (c, b) => { c.translate(b[0] + b[2], 0); c.scale(-1, 1); MX._flip = true };
  const draw0 = function (ctx, s, k) {
    const f = R[s.k]; if (!f) return;
    let z, zb; try { z = zeroed(s); zb = box(z) } catch (e) { return direct(ctx, s, k, f) }
    const w = Math.ceil((zb[2] - zb[0] + 2 * PAD) * k), h = Math.ceil((zb[3] - zb[1] + 2 * PAD) * k);
    if (!(w > 1 && h > 1) || w * h > 1.4e7) return direct(ctx, s, k, f);
    const key = JSON.stringify([z, MX.digits, Math.round(k * 1000)]); let cv = BM.get(key);
    if (cv) { BM.delete(key); BM.set(key, cv) }
    else {
      cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cc = cv.getContext('2d');
      cc.scale(k, k); cc.translate(PAD - zb[0], PAD - zb[1]); cc.lineCap = 'round'; cc.lineJoin = 'round'; cc.fillStyle = cc.strokeStyle = s.c || INK;
      if (flipOf(s)) mirror(cc, fr(z.p));
      try { f(cc, z) } catch (e) { if (G.console && !MX._warned) { MX._warned = 1; console.warn('mx draw', s.k, e) } }
      BM.set(key, cv); bmPx += w * h; while (BM.size > 1 && (BM.size > 70 || bmPx > BMAX)) { const k0 = BM.keys().next().value, c0 = BM.get(k0); bmPx -= c0.width * c0.height; c0.width = c0.height = 0; BM.delete(k0) }
    }
    const dx = s.p ? fr(s.p)[0] : s.x, dy = s.p ? fr(s.p)[1] : s.y;
    ctx.save(); ctx.scale(k, k); ctx.translate(dx, dy);
    if (s.a && ROT.has(s.k)) { const q = fr(z.p), cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2; ctx.translate(cx, cy); ctx.rotate(rad(s.a)); ctx.translate(-cx, -cy) }
    ctx.drawImage(cv, zb[0] - PAD, zb[1] - PAD, w / k, h / k); ctx.restore();
  };
  MX.draw = (ctx, s, k) => withObj(s, () => draw0(ctx, s, k));
  MX.drawNow = (ctx, s, k) => withObj(s, () => { const f = R[s.k]; if (f) direct(ctx, s, k, f) });      // straight to the board, nothing kept (moving objects)
  const stretch0 = MX.drawStretch; MX.drawStretch = (ctx, s, k, o) => withObj(o, () => stretch0(ctx, s, k, o));
})(window);

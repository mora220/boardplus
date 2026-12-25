/* BoardMath: extra tools — statistics charts, probability, clock, Venn, place value, hundred chart, area model,
   factor tree, balance scale, unit circle, line/ray/segment, formula library. Same stroke model as the rest. */
(function (G) {
  'use strict';
  const MX = G.MX, U = MX.U, R = MX.R, { fr, alpha, clamp, INK, SANS, TAU, rad, fm } = U, PAL = MX.PAL, dig = s => MX.dig(s);
  const SZ = MX.SZ = {};
  const AR = /[\u0621-\u064a\u066e-\u06ff]/;
  function lab(c, t, x, y, fs, al, col, b) { t = dig(t); c.save(); c.font = `${b ? 700 : 500} ${fs}px ${SANS}`; c.fillStyle = col || '#44506a'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; if (AR.test(t)) { c.direction = 'rtl'; MX.fT(c, t, x, y) } else { c.direction = 'ltr'; MX.fT(c, '\u202D' + MX.line(t) + '\u202C', x, y) } c.restore() }
  /* the letters of points and sets: أ ب جـ د in Arabic notation */
  const AL = t => MX.nt === 'ar' ? String(t).replace(/[A-HOTU]/g, c => ({ A: 'أ', B: 'ب', C: 'جـ', D: 'د', E: 'هـ', F: 'و', G: 'ز', H: 'ح', O: 'م', T: 'ت', U: 'ش' }[c])).replace(/([دأوز])/g, '$1') : t;
  MX.AL = AL;
  const nums = v => (Array.isArray(v) ? v : String(v || '').split(/[\s,،;]+/)).map(Number).filter(x => isFinite(x));
  const niceStep = v => { const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p };
  const fmtN = v => dig(String(Math.round(v * 100) / 100));
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const frame = s => { const [x0, y0, x1, y1] = fr(s.p); return { x0, y0, x1, y1, W: x1 - x0, H: y1 - y0 } };
  const lw = s => Math.max(2, s.w || 3);
  const quart = a => { const n = a.length, m = (x) => { const k = x.length; return k % 2 ? x[(k - 1) / 2] : (x[k / 2 - 1] + x[k / 2]) / 2 }; const lo = a.slice(0, Math.floor(n / 2)), hi = a.slice(Math.ceil(n / 2)); return [a[0], m(lo.length ? lo : a), m(a), m(hi.length ? hi : a), a[n - 1]] };

  /* ======================================================================  STATISTICS CHARTS  */
  SZ.chart = d => d.type === 'pie' ? [620, 420] : d.type === 'box' || d.type === 'dot' ? [680, 300] : [680, 440];
  R.chart = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, rows = d.rows || [], type = d.type || 'bar';
    c.save(); c.lineWidth = lw(s) * .6; c.strokeStyle = alpha(col, .14); c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(x0, y0, W, H, 14) : c.rect(x0, y0, W, H); c.fill(); c.stroke(); c.restore();
    let top = y0 + 16; if (d.title) { lab(c, d.title, x0 + W / 2, y0 + 26, 28, 'center', col, true); top = y0 + 58 }
    if (type === 'pie') {
      const tot = rows.reduce((a, r) => a + Math.max(0, r[1]), 0) || 1, R0 = Math.min(H - (top - y0) - 30, W * .5) / 2, cx = x0 + W * .32, cy = top + (H - (top - y0)) / 2 - 8; let a = -Math.PI / 2;
      rows.forEach((r, i) => { const v = Math.max(0, r[1]), da = v / tot * TAU; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R0, a, a + da); c.closePath(); c.fillStyle = PAL[i % 6]; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
        if (da > .18) { const m = a + da / 2; lab(c, d.pct === 0 ? fmtN(v) : dig(String(Math.round(v / tot * 1000) / 10)) + (MX.digits === 'ar' ? '٪' : '%'), cx + Math.cos(m) * R0 * .66, cy + Math.sin(m) * R0 * .66, 22, 'center', '#fff', true) } a += da });
      rows.forEach((r, i) => { const yy = top + 20 + i * 36; if (yy > y0 + H - 20) return; c.fillStyle = PAL[i % 6]; c.beginPath(); c.roundRect ? c.roundRect(x0 + W * .62, yy - 11, 22, 22, 5) : c.rect(x0 + W * .62, yy - 11, 22, 22); c.fill(); lab(c, r[0] + (d.pct === 0 ? '' : '  ' + fmtN(r[1])), x0 + W * .62 + 32, yy, 22, 'left', INK) });
      return;
    }
    if (type === 'box' || type === 'dot' || type === 'hist') {
      const v = nums(d.nums).sort((a, b) => a - b); if (!v.length) return lab(c, 'اكتب بيانات', x0 + W / 2, y0 + H / 2, 26);
      if (type === 'hist') {
        const bw = d.bw > 0 ? d.bw : niceStep((v[v.length - 1] - v[0]) / 6 || 1), lo = Math.floor(v[0] / bw) * bw, nb = Math.max(1, Math.ceil((v[v.length - 1] + 1e-9 - lo) / bw)), cnt = Array(nb).fill(0); v.forEach(x => cnt[Math.min(nb - 1, Math.floor((x - lo) / bw))]++);
        const mx = Math.max(...cnt), st = niceStep(mx / 5) || 1, ym = Math.ceil(mx / st) * st, px = x0 + 70, py = top + 10, pw = W - 100, ph = H - (py - y0) - 56;
        c.lineWidth = 1.5; for (let t = 0; t <= ym + 1e-9; t += st) { const yy = py + ph - t / ym * ph; c.strokeStyle = '#e3e8f1'; c.beginPath(); c.moveTo(px, yy); c.lineTo(px + pw, yy); c.stroke(); lab(c, fmtN(t), px - 10, yy, 20, 'right') }
        const bwid = pw / nb; cnt.forEach((n, i) => { c.fillStyle = alpha(PAL[1], .85); c.fillRect(px + i * bwid + 1, py + ph - n / ym * ph, bwid - 2, n / ym * ph); lab(c, fmtN(lo + i * bw), px + i * bwid, py + ph + 20, 18) }); lab(c, fmtN(lo + nb * bw), px + pw, py + ph + 20, 18);
        c.strokeStyle = col; c.lineWidth = lw(s); c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + ph); c.lineTo(px + pw, py + ph); c.stroke(); if (d.yt) lab(c, d.yt, x0 + 22, py + ph / 2 - 0, 18); return;
      }
      const mn = v[0], mxv = v[v.length - 1], st = niceStep((mxv - mn || 1) / 8), lo = Math.floor(mn / st) * st, hi = Math.ceil(mxv / st) * st || lo + st, px = x0 + 40, pw = W - 80, ay = y0 + H - 54, X = t => px + (t - lo) / (hi - lo) * pw;
      c.strokeStyle = col; c.lineWidth = lw(s); c.beginPath(); c.moveTo(px - 10, ay); c.lineTo(px + pw + 10, ay); c.stroke();
      for (let t = lo; t <= hi + 1e-9; t += st) { c.beginPath(); c.moveTo(X(t), ay - 7); c.lineTo(X(t), ay + 7); c.stroke(); lab(c, fmtN(t), X(t), ay + 28, 20) }
      if (type === 'dot') { const by = {}; v.forEach(x => { by[x] = (by[x] || 0) + 1 }); const r = Math.min(15, pw / (hi - lo) * st * .4 + 2); Object.keys(by).forEach(k => { for (let j = 0; j < by[k]; j++) { c.fillStyle = PAL[1]; c.beginPath(); c.arc(X(+k), ay - 20 - r - j * (r * 2 + 3), r, 0, TAU); c.fill() } }) }
      else { const q = quart(v), yy = ay - 80, hh = 44; c.lineWidth = lw(s); c.strokeStyle = col; c.fillStyle = alpha(PAL[1], .25); c.fillRect(X(q[1]), yy - hh / 2, X(q[3]) - X(q[1]), hh); c.strokeRect(X(q[1]), yy - hh / 2, X(q[3]) - X(q[1]), hh);
        c.beginPath(); c.moveTo(X(q[0]), yy); c.lineTo(X(q[1]), yy); c.moveTo(X(q[3]), yy); c.lineTo(X(q[4]), yy); c.moveTo(X(q[0]), yy - 16); c.lineTo(X(q[0]), yy + 16); c.moveTo(X(q[4]), yy - 16); c.lineTo(X(q[4]), yy + 16); c.moveTo(X(q[2]), yy - hh / 2); c.lineTo(X(q[2]), yy + hh / 2); c.stroke();
        q.forEach((t, i) => lab(c, fmtN(t), X(t), yy - hh / 2 - 18 - (i % 2 ? 0 : 0), 20, 'center', PAL[i % 2 ? 0 : 1], true)); }
      return;
    }
    if (!rows.length) return lab(c, 'اكتب بيانات', x0 + W / 2, y0 + H / 2, 26);
    const horiz = type === 'hbar', vals = rows.map(r => r[1]), mxv = Math.max(1, ...vals), st = d.step > 0 ? d.step : niceStep(mxv / 5), ym = Math.ceil(mxv / st - 1e-9) * st;
    if (type === 'pict') {
      const u = d.unit > 0 ? d.unit : 1, rh = Math.min(64, (H - (top - y0) - 40) / rows.length), px = x0 + 160; rows.forEach((r, i) => { const yy = top + 10 + (i + .5) * rh; lab(c, r[0], px - 16, yy, 24, 'right', INK, true); const n = r[1] / u, full = Math.floor(n + 1e-9); for (let j = 0; j < full; j++) lab(c, d.sym || '★', px + 20 + j * Math.min(46, (W - 200) / Math.max(8, Math.ceil(mxv / u))), yy, 38, 'center', PAL[i % 6]);
        if (n - full > .01) lab(c, d.sym || '★', px + 20 + full * Math.min(46, (W - 200) / Math.max(8, Math.ceil(mxv / u))), yy, 38 * (n - full) + 8, 'center', alpha(PAL[i % 6], .55)) });
      lab(c, (d.sym || '★') + ' = ' + fmtN(u), x0 + W - 24, y0 + H - 22, 22, 'right', INK, true); return;
    }
    const px = x0 + (horiz ? 150 : 76), py = top + 10, pw = W - (px - x0) - 30, ph = H - (py - y0) - (horiz ? 50 : 70);
    c.lineWidth = 1.5; for (let t = 0; t <= ym + 1e-9; t += st) { if (horiz) { const xx = px + t / ym * pw; c.strokeStyle = '#e3e8f1'; c.beginPath(); c.moveTo(xx, py); c.lineTo(xx, py + ph); c.stroke(); lab(c, fmtN(t), xx, py + ph + 20, 20) } else { const yy = py + ph - t / ym * ph; c.strokeStyle = '#e3e8f1'; c.beginPath(); c.moveTo(px, yy); c.lineTo(px + pw, yy); c.stroke(); lab(c, fmtN(t), px - 10, yy, 20, 'right') } }
    const n = rows.length, band = (horiz ? ph : pw) / n;
    if (type === 'line') {
      c.strokeStyle = PAL[1]; c.lineWidth = lw(s) + 1; c.beginPath(); rows.forEach((r, i) => { const X = px + (i + .5) * band, Y = py + ph - r[1] / ym * ph; i ? c.lineTo(X, Y) : c.moveTo(X, Y) }); c.stroke();
      rows.forEach((r, i) => { const X = px + (i + .5) * band, Y = py + ph - r[1] / ym * ph; c.fillStyle = '#fff'; c.strokeStyle = PAL[1]; c.lineWidth = 3.5; c.beginPath(); c.arc(X, Y, 8, 0, TAU); c.fill(); c.stroke(); if (d.vals !== 0) lab(c, fmtN(r[1]), X, Y - 28, 22, 'center', INK, true); lab(c, r[0], X, py + ph + 24, 21, 'center', INK) });
    } else rows.forEach((r, i) => {
      const f = r[1] / ym; c.fillStyle = d.one ? PAL[1] : PAL[i % 6];
      if (horiz) { const yy = py + i * band + band * .15, hh = band * .7; c.fillRect(px, yy, f * pw, hh); lab(c, r[0], px - 12, yy + hh / 2, 22, 'right', INK, true); if (d.vals !== 0) lab(c, fmtN(r[1]), px + f * pw + 20, yy + hh / 2, 22, 'left', INK, true) }
      else { const xx = px + i * band + band * .16, ww = band * .68; c.fillRect(xx, py + ph - f * ph, ww, f * ph); lab(c, r[0], xx + ww / 2, py + ph + 24, 21, 'center', INK, true); if (d.vals !== 0) lab(c, fmtN(r[1]), xx + ww / 2, py + ph - f * ph - 25, 22, 'center', INK, true) }
    });
    c.strokeStyle = col; c.lineWidth = lw(s); c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + ph); c.lineTo(px + pw, py + ph); c.stroke();
    if (d.yt) lab(c, d.yt, x0 + 30, py + ph / 2, 19); if (d.xt) lab(c, d.xt, px + pw / 2, y0 + H - 14, 20, 'center', INK, true);
  };

  /* ======================================================================  CLOCK  */
  SZ.clock = d => d.digital ? [330, 400] : [330, 330];
  R.clock = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, h = d.h == null ? 3 : d.h, m = d.m == null ? 0 : d.m, cx = x0 + W / 2, Rr = Math.min(W, H - (d.digital ? 70 : 0)) / 2 - 10, cy = y0 + Rr + 10;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, Rr, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = lw(s) + 2; c.stroke();
    for (let i = 0; i < 60; i++) { const a = i * TAU / 60 - Math.PI / 2, l = i % 5 ? 8 : 18; c.lineWidth = i % 5 ? 2 : 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * (Rr - 6), cy + Math.sin(a) * (Rr - 6)); c.lineTo(cx + Math.cos(a) * (Rr - 6 - l), cy + Math.sin(a) * (Rr - 6 - l)); c.stroke() }
    for (let i = 1; i <= 12; i++) { const a = i * TAU / 12 - Math.PI / 2; lab(c, String(i), cx + Math.cos(a) * (Rr - 46), cy + Math.sin(a) * (Rr - 46), Rr * .2, 'center', col, true); if (d.mins) lab(c, String(i * 5 % 60 || 60), cx + Math.cos(a) * (Rr + 0), cy + Math.sin(a) * (Rr + 0), 0.1, 'center', col) }
    const ha = ((h % 12) + m / 60) * TAU / 12 - Math.PI / 2, ma = m * TAU / 60 - Math.PI / 2; c.lineCap = 'round';
    c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ha) * Rr * .5, cy + Math.sin(ha) * Rr * .5); c.stroke();
    c.strokeStyle = PAL[1]; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ma) * Rr * .75, cy + Math.sin(ma) * Rr * .75); c.stroke();
    c.fillStyle = PAL[0]; c.beginPath(); c.arc(cx, cy, 9, 0, TAU); c.fill();
    if (d.digital) { const tt = String(((h % 12) || 12)) + ':' + String(m).padStart(2, '0'); lab(c, tt, cx, y0 + H - 34, 54, 'center', col, true) }
  };

  /* ======================================================================  VENN  */
  SZ.venn = d => [d.n === 3 ? 600 : 620, d.n === 3 ? 520 : 400];
  R.venn = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, n = d.n === 3 ? 3 : 2, L = ['A', 'B', 'C'].map((q, i) => AL((d.labels || [])[i] || q)), reg = d.reg || {};
    c.lineWidth = lw(s); c.strokeStyle = col; c.strokeRect(x0 + 4, y0 + 4, W - 8, H - 8); if (d.u !== 0) lab(c, AL(d.uname || 'U'), x0 + 30, y0 + 28, 26, 'center', col, true);
    const r = n === 3 ? Math.min(W, H) * .27 : Math.min(H * .36, W * .27), cs = n === 3 ? [[W * .38, H * .38], [W * .62, H * .38], [W * .5, H * .64]] : [[W * .36, H * .5], [W * .64, H * .5]];
    cs.forEach(([x, y], i) => { c.fillStyle = alpha(PAL[i === 0 ? 1 : i === 1 ? 0 : 2], .22); c.beginPath(); c.arc(x0 + x, y0 + y, r, 0, TAU); c.fill(); c.strokeStyle = PAL[i === 0 ? 1 : i === 1 ? 0 : 2]; c.lineWidth = lw(s); c.stroke() });
    const put = (key, x, y) => { const t = reg[key]; if (!t) return; const parts = String(t).split(/[,،]\s*/).filter(Boolean), per = parts.length > 6 ? 3 : parts.length > 3 ? 2 : 1, rowsN = Math.ceil(parts.length / per); for (let i = 0; i < rowsN; i++) lab(c, parts.slice(i * per, (i + 1) * per).join('  '), x0 + x, y0 + y + (i - (rowsN - 1) / 2) * 30, 24, 'center', INK, true) };
    if (n === 2) { lab(c, L[0], x0 + cs[0][0] - r * .55, y0 + cs[0][1] - r - 18, 28, 'center', PAL[1], true); lab(c, L[1], x0 + cs[1][0] + r * .55, y0 + cs[1][1] - r - 18, 28, 'center', PAL[0], true); put('a', cs[0][0] - r * .55, cs[0][1]); put('b', cs[1][0] + r * .55, cs[1][1]); put('ab', W / 2, cs[0][1]); put('out', W * .12, H * .86) }
    else { lab(c, L[0], x0 + cs[0][0] - r * .7, y0 + cs[0][1] - r - 14, 28, 'center', PAL[1], true); lab(c, L[1], x0 + cs[1][0] + r * .7, y0 + cs[1][1] - r - 14, 28, 'center', PAL[0], true); lab(c, L[2], x0 + cs[2][0], y0 + cs[2][1] + r + 22, 28, 'center', PAL[2], true);
      put('a', W * .3, H * .3); put('b', W * .7, H * .3); put('c', W * .5, H * .76); put('ab', W * .5, H * .26); put('ac', W * .37, H * .55); put('bc', W * .63, H * .55); put('abc', W * .5, H * .43); put('out', W * .1, H * .9) }
  };

  /* ======================================================================  PROBABILITY  */
  /* the outcomes of one trial (dice: the face or the sum; coins: the face or the number of heads; spinner: a label),
     with their theoretical probabilities — shared by the board drawing and the live panel (mx-live.js) */
  MX.probSpace = function (d) {
    const k = d.kind || 'dice', vals = d.vals && d.vals.length ? d.vals : [k === 'coin' ? 'H' : '1'];
    if (k === 'spin') { const keys = [], cnt = {}; vals.forEach(v => { v = String(v); if (!(v in cnt)) { keys.push(v); cnt[v] = 0 } cnt[v]++ }); return { keys, theo: keys.map(x => cnt[x] / vals.length), den: vals.length, num: keys.map(x => cnt[x]), axis: '' } }
    const n = clamp(vals.length, 1, 4);
    if (k === 'coin') {
      if (n === 1) return { keys: ['شعار', 'كتابة'], theo: [.5, .5], den: 2, num: [1, 1], axis: '' };
      const C = (a, b) => { let r = 1; for (let i = 1; i <= b; i++) r = r * (a - b + i) / i; return r }, keys = [], theo = [], num = [];
      for (let h = 0; h <= n; h++) { keys.push(String(h)); num.push(C(n, h)); theo.push(C(n, h) / Math.pow(2, n)) } return { keys, theo, den: Math.pow(2, n), num, axis: 'عدد مرات الشعار' };
    }
    if (n === 1) return { keys: ['1', '2', '3', '4', '5', '6'], theo: Array(6).fill(1 / 6), den: 6, num: Array(6).fill(1), axis: '' };
    let dist = [1]; for (let t = 0; t < n; t++) { const nx = Array(dist.length + 6).fill(0); dist.forEach((w, i) => { for (let f = 1; f <= 6; f++) nx[i + f] += w }); dist = nx }
    const keys = [], theo = [], num = [], den = Math.pow(6, n); dist.forEach((w, sum) => { if (w) { keys.push(String(sum)); num.push(w); theo.push(w / den) } });
    return { keys, theo, den, num, axis: 'المجموع' };
  };
  MX.probKey = function (d) {                // the outcome currently shown
    const k = d.kind || 'dice', vals = d.vals && d.vals.length ? d.vals : ['1'];
    if (k === 'spin') { const n = vals.length, a = (((d.at == null ? 30 : d.at) % 360) + 360) % 360; return String(vals[Math.min(n - 1, Math.floor(a / (360 / n)))]) }
    if (k === 'coin') { const heads = v => !/^(t|ك|كتابة|tail)/i.test(String(v)); return vals.length === 1 ? (heads(vals[0]) ? 'شعار' : 'كتابة') : String(vals.filter(heads).length) }
    return String(vals.reduce((a, v) => a + (clamp(Math.round(+v) || 1, 1, 6)), 0));
  };
  function probStats(c, s, X, Y, Wd, Hd) {
    const d = s.d || {}, st = d.st || { c: {}, n: 0 }, sp = MX.probSpace(d), n = st.n || 0, col = s.c || INK, K = sp.keys.length;
    c.save(); c.fillStyle = '#f7f9fd'; c.strokeStyle = alpha(col, .12); c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(X, Y, Wd, Hd, 14) : c.rect(X, Y, Wd, Hd); c.fill(); c.stroke(); c.restore();
    lab(c, 'عدد المحاولات: ' + n, d.th === false ? X + Wd / 2 : X + 20, Y + 24, 20, d.th === false ? 'center' : 'left', col, true);
    const fq = sp.keys.map(k => n ? (st.c[k] || 0) / n : 0), top = Math.max(.05, ...fq, ...(d.th === false ? [] : sp.theo)), ym = Math.min(1, Math.ceil(top * 5 - 1e-9) / 5);
    const px = X + 54, py = Y + 50, pw = Wd - 70, ph = Hd - 50 - (sp.axis ? 62 : 40), bw = pw / K;
    c.lineWidth = 1.2; for (let t = 0; t <= 4; t++) { const v = ym * t / 4, yy = py + ph - v / ym * ph; c.strokeStyle = '#e3e8f1'; c.beginPath(); c.moveTo(px, yy); c.lineTo(px + pw, yy); c.stroke(); lab(c, Math.round(v * 100) + '%', px - 8, yy, 15, 'right', '#7a859c') }
    const fs = Math.max(12, Math.min(22, bw * .42));
    sp.keys.forEach((k, i) => {
      const x = px + i * bw, h = fq[i] / ym * ph, g = Math.min(10, bw * .14);
      c.fillStyle = alpha(PAL[i % 6], .85); if (h > 0) { c.beginPath(); c.roundRect ? c.roundRect(x + g, py + ph - h, bw - 2 * g, h, [5, 5, 0, 0]) : c.rect(x + g, py + ph - h, bw - 2 * g, h); c.fill() }
      if (n) lab(c, String(st.c[k] || 0), x + bw / 2, py + ph - h - 12, fs * .8, 'center', INK, true);
      if (d.th !== false) { const ty = py + ph - sp.theo[i] / ym * ph; c.save(); c.strokeStyle = INK; c.lineWidth = 2.5; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(x + 3, ty); c.lineTo(x + bw - 3, ty); c.stroke(); c.restore() }
      lab(c, k, x + bw / 2, py + ph + 18, fs, 'center', INK, true);
    });
    c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px, py - 4); c.lineTo(px, py + ph); c.lineTo(px + pw, py + ph); c.stroke();
    if (sp.axis) lab(c, sp.axis, px + pw / 2, py + ph + 44, 17, 'center', '#56617a', true);
    if (d.th !== false) { const ly = Y + 24; c.save(); c.strokeStyle = INK; c.lineWidth = 2.5; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(X + Wd - 112, ly); c.lineTo(X + Wd - 84, ly); c.stroke(); c.restore(); lab(c, 'النظري', X + Wd - 48, ly, 15, 'center', '#56617a') }
  }
  SZ.prob = d => d.kind === 'spin' ? (d.live ? [780, 420] : [380, 400]) : d.live ? [Math.max(560, Math.min(4, (d.vals || []).length || 1) * 130 + 60), 520] : [Math.max(160, Math.min(6, (d.vals || []).length || 1) * 130 + 30), 160];
  function pips(c, x, y, sz, v, col) {
    const r = sz * .09, o = sz * .26, P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v] || [];
    c.fillStyle = col; P.forEach(([a, b]) => { c.beginPath(); c.arc(x + a * o, y + b * o, r, 0, TAU); c.fill() });
  }
  R.prob = function (c, s) {
    const d = s.d || {}, F = frame(s), col = s.c || INK, live = d.live;
    let { x0, y0, W, H } = F;
    if (d.kind === 'spin') {
      if (live) { const side = Math.min(H, W * .46); probStats(c, s, x0 + side + 14, y0 + 6, W - side - 20, H - 12); W = side; H = side }
      const labs = d.vals && d.vals.length ? d.vals : ['1', '2', '3', '4'], n = labs.length, cx = x0 + W / 2, cy = y0 + H / 2 + (live ? 0 : 10), r = Math.min(W, H) / 2 - (live ? 22 : 36);
      labs.forEach((t, i) => { const a0 = i * TAU / n - Math.PI / 2, a1 = (i + 1) * TAU / n - Math.PI / 2; c.fillStyle = alpha(PAL[i % 6], .8); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a0, a1); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); const am = (a0 + a1) / 2; lab(c, t, cx + Math.cos(am) * r * .64, cy + Math.sin(am) * r * .64, Math.max(16, Math.min(34, r * 1.6 / Math.max(n, 3))), 'center', '#fff', true) });
      c.strokeStyle = col; c.lineWidth = lw(s); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
      const a = rad(d.at == null ? 30 : d.at) - Math.PI / 2; c.save(); c.translate(cx, cy); c.rotate(a); c.shadowColor = 'rgba(24,32,70,.35)'; c.shadowBlur = 8; c.shadowOffsetY = 3; c.fillStyle = INK; c.beginPath(); c.moveTo(r * .9, 0); c.lineTo(0, -r * .075); c.lineTo(-r * .2, 0); c.lineTo(0, r * .075); c.closePath(); c.fill(); c.restore(); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 10, 0, TAU); c.fill(); c.stroke();
      return;
    }
    const vals = d.vals && d.vals.length ? d.vals.slice(0, live ? 4 : 6) : [d.kind === 'coin' ? 'H' : 1], sz = 112, band = live ? 150 : H;
    if (live) probStats(c, s, x0 + 6, y0 + band, W - 12, H - band - 6);
    const sx = live ? x0 + (W - vals.length * 130) / 2 + 9 : x0 + 15 + 8;
    vals.forEach((v, i) => {
      const cx = sx + sz / 2 + i * 130, cy = y0 + band / 2, rot = live && d.spin ? ((i * 37 + (+d.spin || 0) * 53) % 40 - 20) * Math.PI / 180 : 0;
      c.save(); if (rot) { c.translate(cx, cy); c.rotate(rot); c.translate(-cx, -cy) }
      if (d.kind === 'coin') { const heads = !/^(t|ك|كتابة|tail)/i.test(String(v)); const cc = heads ? ['#ffdf82', '#eab22e', '#a87a10'] : ['#f4f6fa', '#c3cad8', '#7b8599'], g = c.createLinearGradient(cx - 40, cy - 46, cx + 40, cy + 46); g.addColorStop(0, cc[0]); g.addColorStop(1, cc[1]); c.save(); c.shadowColor = 'rgba(24,32,70,.26)'; c.shadowBlur = 12; c.shadowOffsetY = 5; c.fillStyle = cc[2]; c.beginPath(); c.arc(cx, cy, sz / 2 - 5, 0, TAU); c.fill(); c.restore(); c.fillStyle = g; c.beginPath(); c.arc(cx, cy - 2, sz / 2 - 7, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = cc[2]; c.setLineDash([2, 5]); c.beginPath(); c.arc(cx, cy - 2, sz / 2 - 14, 0, TAU); c.stroke(); c.setLineDash([]); lab(c, heads ? 'شعار' : 'كتابة', cx, cy - 1, 27, 'center', heads ? '#6b4a00' : '#36415a', true) }
      else {
        const a = sz / 2 - 6, face = (x, y, q, r) => { c.beginPath(); c.roundRect ? c.roundRect(x - q, y - q, q * 2, q * 2, r) : c.rect(x - q, y - q, q * 2, q * 2) }, red = i % 2 === 0, g = c.createLinearGradient(cx - a, cy - a, cx + a, cy + a);
        c.save(); c.shadowColor = 'rgba(24,32,70,.28)'; c.shadowBlur = 14; c.shadowOffsetY = 6; face(cx, cy, a, 22); c.fillStyle = red ? '#b81f2b' : '#cfd6e6'; c.fill(); c.restore();
        g.addColorStop(0, red ? '#f0505a' : '#ffffff'); g.addColorStop(1, red ? '#d92a37' : '#eef1f8'); face(cx, cy - 3, a - 2, 21); c.fillStyle = g; c.fill(); pips(c, cx, cy - 3, sz * .98, clamp(Math.round(+v) || 1, 1, 6), red ? '#fff' : '#1b2440')
      }
      c.restore();
    });
  };

  /* ======================================================================  PLACE VALUE  */
  /* base-ten blocks under the place-value table: a unit is the same size in every column (thousands are half size) */
  function dienes(c, x, y, w, h, place, v) {
    const u = 9, C = ['#f2a33a', '#2f9e6a', '#2f5bd3', '#7b3fc4'][place], mid = x + w / 2, sq = (a, b, p, q) => { c.fillStyle = C; c.fillRect(a, b, p * u, q * u); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .8; c.beginPath(); for (let i = 1; i < p; i++) { c.moveTo(a + i * u, b); c.lineTo(a + i * u, b + q * u) } for (let i = 1; i < q; i++) { c.moveTo(a, b + i * u); c.lineTo(a + p * u, b + i * u) } c.stroke(); c.strokeStyle = 'rgba(16,32,74,.45)'; c.lineWidth = 1.2; c.strokeRect(a, b, p * u, q * u) };
    if (place === 0) for (let i = 0; i < v; i++) sq(mid - 20 + (i % 3) * 15, y + 6 + Math.floor(i / 3) * 15, 1, 1); else if (place === 1) for (let i = 0; i < v; i++) sq(mid - v * 5.4 + i * 10.800, y + 6, 1, 10);
    else if (place === 2) { const o = v > 1 ? Math.min(6, (w - 90) / (v - 1), 50 / (v - 1)) : 0; for (let i = 0; i < v; i++) sq(mid - 45 - (v - 1) * o / 2 + i * o, y + 6 + (v - 1 - i) * o, 10, 10) }
    else { const S = 54, q = 16, o = v > 1 ? Math.min(9, (w - S - q) / (v - 1)) : 0; for (let i = 0; i < v; i++) { const a = mid - (S + q) / 2 - (v - 1) * o / 2 + i * o, b = y + 24 + (v - 1 - i) * 8, F = (P, f) => { c.beginPath(); P.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = 'rgba(16,32,74,.4)'; c.lineWidth = 1; c.stroke() }; F([[a, b], [a + q, b - q], [a + S + q, b - q], [a + S, b]], '#9a63dc'); F([[a + S, b], [a + S + q, b - q], [a + S + q, b + S - q], [a + S, b + S]], '#5d2c9b'); F([[a, b], [a + S, b], [a + S, b + S], [a, b + S]], C) } }
  }
  const PVC = ['#2f5bd3', '#0e9f8f', '#e07b16', '#7b3fc4'];
  const pvGeo = d => { const t = String(d.num || '0').replace(/[\s,]/g, ''), [ip, fp = ''] = t.split('.'), n = Math.max(3, Math.ceil(ip.length / 3) * 3), dd = Math.min(3, Math.max(fp.length, d.dec | 0)); return { t, ip, fp, n, dd, h: 44 + 42 + 84 } };
  MX.pvGeo = pvGeo;
  SZ.pv = d => { const g = pvGeo(d); return [Math.max(420, (g.n + g.dd) * 104 + (g.dd ? 34 : 0)), g.h + (d.bk ? 170 : 0) + (d.exp ? 58 : 0) + (d.wd ? 58 : 0) + 4] };
  R.pv = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), q0 = SZ.pv(d), k = Math.min(W / q0[0], H / q0[1]), w0 = q0[0], g = pvGeo(d), { ip, fp, n, dd } = g, tot = n + dd, gap = dd ? 34 : 0, cw = (w0 - gap) / tot, X = i => i * cw + (i >= n ? gap : 0);
    const G3 = ['الوحدات', 'الألوف', 'الملايين', 'البلايين'], U3 = ['مئات', 'عشرات', 'آحاد'], D3 = cw < 96 ? ['أعشار', 'من مئة', 'من ألف'] : ['أجزاء العشرة', 'أجزاء المئة', 'أجزاء الألف'], CD = '#d6336c', gi = i => PVC[(n / 3 - 1 - Math.floor(i / 3)) % 4];
    c.save(); c.translate(x0 + (W - w0 * k) / 2, y0); c.scale(k, k);
    const card = (a, b) => { c.save(); c.beginPath(); c.roundRect ? c.roundRect(a, 0, b - a, g.h, 14) : c.rect(a, 0, b - a, g.h); c.fillStyle = '#fff'; c.fill(); c.clip() }, frameOf = (a, b) => { c.restore(); c.beginPath(); c.roundRect ? c.roundRect(a, 0, b - a, g.h, 14) : c.rect(a, 0, b - a, g.h); c.strokeStyle = '#b9c4dc'; c.lineWidth = 2; c.stroke() };
    const col = (i, cl, name, ch) => { const x = X(i); c.fillStyle = alpha(cl, .1); c.fillRect(x, 44, cw, 42); lab(c, name, x + cw / 2, 65, i < n ? 21 : cw < 96 ? 17 : 18, 'center', cl, true); lab(c, ch, x + cw / 2, 130, 54, 'center', INK, true) }, bar = x => { c.strokeStyle = '#d3dbea'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, 44); c.lineTo(x, g.h); c.stroke() };
    card(0, X(n - 1) + cw); for (let q = 0; q < n / 3; q++) { const xa = X(q * 3); c.fillStyle = gi(q * 3); c.fillRect(xa, 0, cw * 3, 44); lab(c, G3[n / 3 - 1 - q] || '', xa + cw * 1.5, 23, 22, 'center', '#fff', true) }
    for (let i = 0; i < n; i++) { const j = ip.length - (n - i); col(i, gi(i), U3[i % 3], j >= 0 ? ip[j] : ''); if (i) bar(X(i)) } frameOf(0, X(n - 1) + cw);
    if (dd) { card(X(n), w0); c.fillStyle = CD; c.fillRect(X(n), 0, w0, 44); lab(c, dd < 2 ? 'عشري' : 'الأجزاء العشرية', (X(n) + w0) / 2, 23, 20, 'center', '#fff', true); for (let i = n; i < tot; i++) { col(i, CD, D3[i - n], fp[i - n] || ''); if (i > n) bar(X(i)) } frameOf(X(n), w0); c.fillStyle = INK; c.beginPath(); if (MX.digits === 'ar') { c.moveTo(X(n) - gap / 2 + 3, 134); c.quadraticCurveTo(X(n) - gap / 2 + 1, 148, X(n) - gap / 2 - 8, 154); c.lineTo(X(n) - gap / 2 - 4, 142); c.closePath() } else c.arc(X(n) - gap / 2, 148, 6, 0, TAU); c.fill() }
    let y = g.h; if (d.bk) { for (let i = 0; i < n; i++) { const place = n - 1 - i; if (place > 3) continue; const j = ip.length - (n - i), v = j >= 0 ? +ip[j] || 0 : 0; if (v) dienes(c, X(i) + 4, y + 10, cw - 8, 150, place, v) } y += 170 }
    const line = (t, txt) => { c.beginPath(); c.roundRect ? c.roundRect(0, y + 10, w0, 48, 12) : c.rect(0, y + 10, w0, 48); c.fillStyle = '#f4f6fb'; c.fill(); lab(c, t, w0 - 16, y + 35, 19, 'right', '#7a859c', true); c.save(); const r = w0 - 16 - t.length * 11.5 - 14; let z = 24; c.font = `700 ${z}px ${SANS}`; const w = c.measureText(dig(txt)).width; if (w > r - 14) z *= (r - 14) / w; lab(c, txt, r, y + 35, z, 'right', INK, true); c.restore(); y += 58 };
    if (d.exp) { const parts = []; for (let i = 0; i < ip.length; i++) if (ip[i] !== '0') parts.push(ip[i] + '0'.repeat(ip.length - 1 - i)); for (let i = 0; i < fp.length; i++) if (fp[i] !== '0') parts.push('0.' + '0'.repeat(i) + fp[i]); line('التحليلية', parts.join(' + ') || '0') }
    if (d.wd) line('اللفظية', MX.words(g.t)); c.restore();
  };
  /* a number in Arabic words, the way the textbooks write it: ألفان وثلاثمئة وخمسة وأربعون */
  MX.words = function (t) {
    t = String(t).replace(/[^\d.]/g, ''); let [ip, fp = ''] = t.split('.'); ip = ip.replace(/^0+/, '');
    const O = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'], T = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'], Hn = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];
    const sub = v => { const P = [], h = Math.floor(v / 100), r = v % 100; if (h) P.push(Hn[h]); if (r) P.push(r < 20 ? O[r] : (r % 10 ? O[r % 10] + ' و' : '') + T[Math.floor(r / 10)]); return P.join(' و') };
    const U3 = [null, ['ألف', 'ألفان', 'آلاف', 'ألفًا'], ['مليون', 'مليونان', 'ملايين', 'مليونًا'], ['بليون', 'بليونان', 'بلايين', 'بليونًا']], grp = (v, u) => { if (!u) return sub(v); if (v === 1) return u[0]; if (v === 2) return u[1]; const r = v % 100; return (v === 200 ? 'مئتا' : sub(v)) + ' ' + (r >= 3 && r <= 10 ? u[2] : r >= 11 ? u[3] : u[0]) };
    const G4 = []; for (let i = ip.length; i > 0; i -= 3) G4.push(+ip.slice(Math.max(0, i - 3), i)); const out = []; for (let i = G4.length - 1; i >= 0; i--) if (G4[i]) out.push(grp(G4[i], U3[i])); let r = out.join(' و') || (fp ? '' : 'صفر');
    fp = fp.slice(0, 3); const v = +fp; if (v) { const n = fp.length, of = ['', 'عشرة', 'مئة', 'ألف'][n], q = v % 100, a = n === 1 ? (v === 1 ? 'عُشر' : v === 2 ? 'عُشران' : sub(v) + ' أعشار') : v === 1 ? 'جزء من ' + of : v === 2 ? 'جزءان من ' + of : sub(v) + (q >= 3 && q <= 10 ? ' أجزاء من ' : q >= 11 ? ' جزءًا من ' : ' جزء من ') + of; r += (r ? ' و' : '') + a } return r;
  };

  /* ======================================================================  HUNDRED CHART / MULTIPLICATION GRID  */
  SZ.hund = d => d.kind === 'mul' ? [Math.min(900, (d.n || 10) * 66 + 90), Math.min(900, (d.n || 10) * 56 + 80)] : [640, 560];
  R.hund = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK;
    if (d.kind === 'mul') {
      const N = clamp(d.n || 10, 2, 15), cw = (W - 20) / (N + 1), rh = (H - 20) / (N + 1), hl = d.hl || 0;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + 10 + i * cw, y = y0 + 10 + j * rh; let f = null, t = '';
        if (!i && !j) { t = '×'; f = alpha(col, .85) } else if (!i) { t = j; f = alpha(PAL[1], .85) } else if (!j) { t = i; f = alpha(PAL[0], .85) } else { t = i * j; if (hl && (i === hl || j === hl)) f = alpha(PAL[4], .22); else if (i === j && d.sq) f = alpha(PAL[3], .2) }
        if (f) { c.fillStyle = f; c.fillRect(x, y, cw, rh) } const hd = (!i || !j); lab(c, String(t), x + cw / 2, y + rh / 2, Math.min(cw * .46, rh * .52, 30), 'center', hd ? '#fff' : INK, hd) }
      c.strokeStyle = alpha(col, .5); c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= N + 1; i++) { c.moveTo(x0 + 10 + i * cw, y0 + 10); c.lineTo(x0 + 10 + i * cw, y0 + 10 + (N + 1) * rh); c.moveTo(x0 + 10, y0 + 10 + i * rh); c.lineTo(x0 + 10 + (N + 1) * cw, y0 + 10 + i * rh) } c.stroke(); return;
    }
    const from = d.from == null ? 1 : d.from, cw = (W - 20) / 10, rh = (H - 20) / 10, mul = d.n || 0, upto = d.upto || 0;
    const mk = new Set((d.mk || []).map(Number)), isP = v => { if (v < 2 || v % 1) return false; for (let q = 2; q * q <= v; q++) if (v % q === 0) return false; return true };
    for (let k = 0; k < 100; k++) { const v = from + k, i = k % 10, j = Math.floor(k / 10), x = x0 + 10 + i * cw, y = y0 + 10 + j * rh; const hit = mul > 1 && v % mul === 0, sh = upto && v <= upto, tk = mk.has(v), pr = d.pr && isP(v), dim = d.pr && !pr && v > 1;
      if (tk) { c.fillStyle = alpha(PAL[2], .8); c.fillRect(x, y, cw, rh) } else if (hit) { c.fillStyle = alpha(PAL[d.sk === 1 ? 3 : 0], .55); c.fillRect(x, y, cw, rh) } else if (pr) { c.fillStyle = alpha(PAL[4], .5); c.fillRect(x, y, cw, rh) } else if (sh) { c.fillStyle = alpha(PAL[1], .25); c.fillRect(x, y, cw, rh) }
      lab(c, String(v), x + cw / 2, y + rh / 2, Math.min(cw * .42, rh * .5, 34), 'center', tk || hit || pr ? '#fff' : dim ? '#b4bccb' : INK, tk || hit || pr) }
    c.strokeStyle = alpha(col, .55); c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= 10; i++) { c.moveTo(x0 + 10 + i * cw, y0 + 10); c.lineTo(x0 + 10 + i * cw, y0 + H - 10); c.moveTo(x0 + 10, y0 + 10 + i * rh); c.lineTo(x0 + W - 10, y0 + 10 + i * rh) } c.stroke(); c.lineWidth = lw(s); c.strokeStyle = col; c.strokeRect(x0 + 10, y0 + 10, W - 20, H - 20);
  };

  /* ======================================================================  AREA MODEL  */
  const place = n => { const t = String(Math.abs(Math.round(n))); const o = []; for (let i = 0; i < t.length; i++) if (t[i] !== '0') o.push(+t[i] * Math.pow(10, t.length - 1 - i)); return o.length ? o : [0] };
  SZ.area = d => [660, d && d.total === 0 ? 400 : 460];
  R.area = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, a = Math.abs(+d.a || 0), b = Math.abs(+d.b || 0), pa = d.split === 0 ? [a] : place(a), pb = d.split === 0 ? [b] : place(b), sum = arr => arr.reduce((u, v) => u + v, 0);
    const wts = (arr, tot) => arr.map(v => Math.max(.16, v / (tot || 1))), wa = wts(pa, a), wb = wts(pb, b), sa = sum(wa), sb = sum(wb), gx = 90, gy = 70, aw = W - gx - 24, ah = H - gy - (d.total === 0 ? 20 : 80);
    let xx = x0 + gx; pa.forEach((v, i) => { const w = wa[i] / sa * aw; lab(c, String(v), xx + w / 2, y0 + gy - 28, 28, 'center', PAL[0], true); let yy = y0 + gy; pb.forEach((u, j) => { const h = wb[j] / sb * ah; c.fillStyle = alpha(PAL[(i + j) % 6], .2); c.fillRect(xx, yy, w, h); c.strokeStyle = col; c.lineWidth = lw(s) * .7; c.strokeRect(xx, yy, w, h); if (d.fill !== 0) lab(c, String(v * u), xx + w / 2, yy + h / 2, Math.min(34, h * .5, w * .3), 'center', INK, true); yy += h }); xx += w });
    let yy = y0 + gy; pb.forEach((u, j) => { const h = wb[j] / sb * ah; lab(c, String(u), x0 + gx - 22, yy + h / 2, 28, 'right', PAL[1], true); yy += h });
    lab(c, '×', x0 + gx - 26, y0 + gy - 28, 30, 'center', col, true);
    if (d.total !== 0) { const parts = []; pa.forEach(v => pb.forEach(u => parts.push(v * u))); lab(c, (d.fill === 0 ? '' : parts.map(String).join(' + ') + ' = ') + (a * b), x0 + W / 2, y0 + H - 34, 30, 'center', col, true) }
  };

  /* ======================================================================  FACTOR TREE  */
  const smallest = n => { for (let p = 2; p * p <= n; p++) if (n % p === 0) return p; return n };
  SZ.ft = () => [640, 500];
  R.ft = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, N = clamp(Math.round(+d.n) || 60, 2, 99999);
    const mk = n => { const p = smallest(n); return p === n ? { n, leaf: true } : { n, ch: [{ n: p, leaf: true }, mk(n / p)] } };
    const depth = t => t.ch ? 1 + Math.max(...t.ch.map(depth)) : 0, leaves = t => t.ch ? t.ch.reduce((a, x) => a + leaves(x), 0) : 1; const T = mk(N), dp = depth(T), lv = leaves(T), pr = []; (function f(t) { t.ch ? t.ch.forEach(f) : pr.push(t.n) })(T);
    const topY = y0 + 40, stepY = Math.min(88, (H - 156) / Math.max(1, dp)), rad0 = clamp(Math.min(stepY * .38, (W - 40) / (lv + 1) * .45), 16, 30); let leaf = 0;
    (function put(t, y) { if (!t.ch) { t.x = x0 + 30 + (W - 60) * (leaf++ + .5) / lv; t.y = y; return } t.ch.forEach(k => put(k, y + stepY)); t.x = (t.ch[0].x + t.ch[1].x) / 2; t.y = y })(T, topY);
    (function drawT(t) { if (t.ch) { t.ch.forEach(k => { c.strokeStyle = col; c.lineWidth = lw(s) * .8; c.beginPath(); c.moveTo(t.x, t.y + rad0 * .8); c.lineTo(k.x, k.y - rad0 * .8); c.stroke(); drawT(k) }) }
      c.fillStyle = t.leaf ? alpha(PAL[0], .85) : '#fff'; c.strokeStyle = t.leaf ? PAL[0] : col; c.lineWidth = lw(s) * .8; c.beginPath(); c.arc(t.x, t.y, rad0, 0, TAU); c.fill(); c.stroke(); lab(c, String(t.n), t.x, t.y, rad0 * (String(t.n).length > 3 ? .62 : .85), 'center', t.leaf ? '#fff' : INK, true) })(T);
    lab(c, N + ' = ' + (pr.length > 1 ? pr.slice().sort((a, b) => a - b).join(' × ') : N + '  (عدد أولي)'), x0 + W / 2, y0 + H - 26, 28, 'center', col, true);
  };

  /* ======================================================================  BALANCE SCALE  */
  SZ.bal = () => [680, 460];
  /* the equation as objects on a pan (PhET's Equality Explorer): purple x boxes, orange unit weights, red −1 balloons */
  function balItems(c, ex, base, pw, nx, nn, xv) {
    const items = []; for (let i = 0; i < Math.abs(nx); i++) items.push(nx < 0 ? 'nx' : 'x'); for (let i = 0; i < Math.abs(nn); i++) items.push(nn < 0 ? 'n' : '1');
    if (!items.length) return; const many = items.length > 12, sz = many ? 26 : 38, gap = 4, per = Math.max(1, Math.floor((pw - 10) / (sz + gap)));
    items.forEach((t, i) => {
      const row = Math.floor(i / per), inRow = Math.min(per, items.length - row * per), col = i % per, x = ex - (inRow * (sz + gap) - gap) / 2 + col * (sz + gap), y = base - (row + 1) * (sz + gap);
      if (t === 'x' || t === 'nx') { c.fillStyle = t === 'x' ? '#7b3fc4' : '#c0392b'; c.beginPath(); c.roundRect ? c.roundRect(x, y, sz, sz, 6) : c.rect(x, y, sz, sz); c.fill(); lab(c, (t === 'nx' ? '−' : '') + (xv != null ? String(xv) : MX.sy('x')), x + sz / 2, y + sz / 2, sz * .55, 'center', '#fff', true) }
      else if (t === '1') { c.fillStyle = '#f2a33a'; c.beginPath(); c.roundRect ? c.roundRect(x + 3, y + 3, sz - 6, sz - 6, 4) : c.rect(x + 3, y + 3, sz - 6, sz - 6); c.fill(); lab(c, '1', x + sz / 2, y + sz / 2, sz * .45, 'center', '#fff', true) }
      else { c.fillStyle = '#e0242f'; c.beginPath(); c.arc(x + sz / 2, y + sz / 2, sz / 2 - 3, 0, TAU); c.fill(); lab(c, '−1', x + sz / 2, y + sz / 2, sz * .4, 'center', '#fff', true) }
    });
  }
  R.bal = function (c, s) {
    const d = s.d || {}, sw = MX.nt === 'ar' ? -1 : 1, { x0, y0, W, H } = frame(s), col = s.c || INK, cx = x0 + W / 2, py = y0 + 90, L = Math.min(500, W - 120), t = (d.t === 'l' ? -1 : d.t === 'r' ? 1 : 0) * sw, /* the heavier pan goes down; in Arabic notation the first side is on the right */ ang = t * rad(10), dy = Math.sin(ang) * L / 2, dx = Math.cos(ang) * L / 2;
    c.lineCap = 'round'; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw(s) + 2;
    c.beginPath(); c.moveTo(cx - 70, y0 + H - 16); c.lineTo(cx + 70, y0 + H - 16); c.lineTo(cx + 22, y0 + H - 60); c.lineTo(cx - 22, y0 + H - 60); c.closePath(); c.fillStyle = alpha(col, .12); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(cx, y0 + H - 60); c.lineTo(cx, py); c.stroke(); c.fillStyle = PAL[0]; c.beginPath(); c.arc(cx, py, 13, 0, TAU); c.fill();
    c.strokeStyle = col; c.lineWidth = lw(s) + 3; c.beginPath(); c.moveTo(cx - dx, py - dy); c.lineTo(cx + dx, py + dy); c.stroke();
    [[-1 * sw, d.l, -dy * sw], [1 * sw, d.r, dy * sw]].forEach(([sg, txt, off], i) => { const ex = cx + sg * dx, ey = py + off, pw = Math.min(190, L * .4), pyy = ey + 150; c.strokeStyle = alpha(col, .7); c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - pw / 2, pyy); c.moveTo(ex, ey); c.lineTo(ex + pw / 2, pyy); c.stroke();
      c.fillStyle = alpha(PAL[i ? 0 : 1], .3); c.strokeStyle = PAL[i ? 0 : 1]; c.lineWidth = lw(s); c.beginPath(); c.moveTo(ex - pw / 2 - 8, pyy); c.quadraticCurveTo(ex, pyy + 56, ex + pw / 2 + 8, pyy); c.closePath(); c.fill(); c.stroke();
      const q = d.q; if (q) { balItems(c, ex, pyy - 4, pw, i ? q.rx : q.lx, i ? q.rn : q.ln, d.sx ? q.xv : null); if (txt) fm(c, String(txt), ex, pyy + 66, 28, INK) }
      else if (txt) fm(c, String(txt), ex, pyy - 30, 38, INK) });
    if (d.t !== 'l' && d.t !== 'r' && d.sign !== 0) lab(c, '=', cx, py - 44, 40, 'center', PAL[3], true); else if (d.sign !== 0) lab(c, (d.t === 'l') === (sw > 0) ? '>' : '<', cx, py - 44, 40, 'center', PAL[0], true);
  };

  /* ======================================================================  UNIT CIRCLE  */
  const Q = { 0: ['1', '0'], 30: ['sqrt(3)/2', '1/2'], 45: ['sqrt(2)/2', 'sqrt(2)/2'], 60: ['1/2', 'sqrt(3)/2'], 90: ['0', '1'] };
  SZ.uc = d => { const a = d.coords ? 820 : 560; return [d.vals === 0 ? a : a + 190, a] };
  MX.ucG = (d, W, H) => { const a = Math.min(W, H); return { cx: d.vals === 0 ? W / 2 : W - a / 2, cy: H / 2, r: a / 2 - (d.coords ? 158 : 62) } };
  R.uc = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, { cx: ux, cy: uy, r } = MX.ucG(d, W, H), cx = x0 + ux, cy = y0 + uy, th = ((+d.deg || 0) % 360 + 360) % 360, T = rad(th), px = cx + r * Math.cos(T), py = cy - r * Math.sin(T);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = '#e6ebf5'; c.lineWidth = 1.4; c.beginPath(); for (const i of [-1, -.5, .5, 1]) { c.moveTo(cx + i * r, cy - r); c.lineTo(cx + i * r, cy + r); c.moveTo(cx - r, cy + i * r); c.lineTo(cx + r, cy + i * r) } c.stroke();
    c.strokeStyle = col; c.lineWidth = lw(s); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(cx - r - 26, cy); c.lineTo(cx + r + 26, cy); c.moveTo(cx, cy - r - 26); c.lineTo(cx, cy + r + 26); c.stroke(); c.fillStyle = col; U.arrowHead(c, cx + r + 26, cy, 0, 16, 7); U.arrowHead(c, cx, cy - r - 26, -Math.PI / 2, 16, 7);
    fm(c, 'x', cx + r + 38, cy + 18, 22, col); fm(c, 'y', cx + 40, cy - r - 34, 22, col); lab(c, '1', cx + r + 10, cy + 18, 18, 'left'); lab(c, '−1', cx - r - 10, cy + 18, 18, 'right'); lab(c, '1', cx + 14, cy - r - 8, 18, 'left'); lab(c, '−1', cx + 14, cy + r + 10, 18, 'left');
    if (d.special !== 0) for (let a = 0; a < 360; a += 15) { if (a % 30 && a % 45) continue; const X = cx + r * Math.cos(rad(a)), Y = cy - r * Math.sin(rad(a)); c.fillStyle = col; c.beginPath(); c.arc(X, Y, 5, 0, TAU); c.fill();
      const lx = cx + (r + (d.coords ? 34 : 28)) * Math.cos(rad(a)), ly = cy - (r + (d.coords ? 34 : 28)) * Math.sin(rad(a)); lab(c, a + '°', lx, ly, 17, 'center', PAL[1], true);
      if (d.coords) { const ref = a <= 90 ? a : a <= 180 ? 180 - a : a <= 270 ? a - 180 : 360 - a, q = Q[ref], cs = (a > 90 && a < 270 ? '-' : '') + q[0], sn = (a > 180 ? '-' : '') + q[1]; if (q) fm(c, '(' + (q[0] === '0' ? '0' : cs) + ', ' + (q[1] === '0' ? '0' : sn) + ')', cx + (r + 100) * Math.cos(rad(a)), cy - (r + 96) * Math.sin(rad(a)), 19, '#4a5675') } }
    if (d.deg != null && d.deg !== '') { c.lineWidth = lw(s) + 1; c.strokeStyle = PAL[0]; c.beginPath(); c.moveTo(cx, cy); c.lineTo(px, py); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r * .22, 0, -T, true); c.stroke();
      c.setLineDash([8, 6]); c.lineWidth = 3.5; c.strokeStyle = PAL[1]; c.beginPath(); c.moveTo(px, py); c.lineTo(px, cy); c.stroke(); c.strokeStyle = PAL[2]; c.beginPath(); c.moveTo(px, cy); c.lineTo(cx, cy); c.stroke(); c.setLineDash([]); c.fillStyle = PAL[0]; c.beginPath(); c.arc(px, py, 8, 0, TAU); c.fill();
      lab(c, 'θ=' + fmtN(th) + '°', cx + r * .3 * Math.cos(T / 2) + (th > 90 && th < 270 ? -18 : 18), cy - r * .3 * Math.sin(T / 2) - 6, 19, 'center', PAL[0], true);
      if (d.vals !== 0) { const tn = Math.abs(Math.cos(T)) < 1e-9 ? '∄' : fmtN(Math.sin(T) / Math.cos(T)), bx = x0 + 10, by = y0 + 14; c.fillStyle = alpha('#fff', .92); c.strokeStyle = alpha(col, .25); c.lineWidth = 1.5; c.beginPath(); c.roundRect ? c.roundRect(bx, by, 190, 112, 10) : c.rect(bx, by, 190, 112); c.fill(); c.stroke();
        const L = (t, v, y, cl) => MX.nt === 'ar' ? fm(c, `${t} θ = ${String(v).replace(/[٠-٩]/g, q => '٠١٢٣٤٥٦٧٨٩'.indexOf(q)).replace('٫', '.')}`, bx + 176, y, 23, cl, 'r') : lab(c, `${t} θ = ${v}`, bx + 14, y, 21, 'left', cl, true);
        L('cos', fmtN(Math.cos(T)), by + 24, PAL[2]); L('sin', fmtN(Math.sin(T)), by + 56, PAL[1]); L('tan', tn, by + 88, PAL[4]) } }
  };

  /* ======================================================================  LINE / RAY / SEGMENT / RELATIONS  */
  SZ.seg = d => ['par', 'perp', 'int'].includes(d.kind) ? [420, 300] : [560, 150];
  R.seg = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, k = d.kind || 'seg', A = AL(d.a || 'A'), B = AL(d.b || 'B'), cy = y0 + H / 2 + 8;
    c.lineWidth = lw(s) + 1; c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
    if (k === 'par' || k === 'perp' || k === 'int') {
      const cx = x0 + W / 2, cyy = y0 + H / 2;
      if (k === 'par') { [-1, 1].forEach((sg, i) => { const yy = cyy + sg * 56; c.beginPath(); c.moveTo(x0 + 36, yy); c.lineTo(x0 + W - 36, yy); c.stroke(); U.arrowHead(c, x0 + W - 28, yy, 0, 18, 8); U.arrowHead(c, x0 + 28, yy, Math.PI, 18, 8); for (let j = 0; j <= i; j++) { const ax = cx + (j - i / 2) * 18 + 20; c.beginPath(); c.moveTo(ax - 8, yy - 12); c.lineTo(ax + 3, yy); c.lineTo(ax - 8, yy + 12); c.stroke() } }); lab(c, AL(d.t1 || 'AB'), x0 + 64, cyy - 84, 26, 'center', PAL[1], true); lab(c, AL(d.t2 || 'CD'), x0 + 64, cyy + 84, 26, 'center', PAL[1], true); if (d.sym !== 0) lab(c, AL('AB ∥ CD'), cx, cyy, 28, 'center', PAL[0], true) }
      else if (k === 'perp') { c.beginPath(); c.moveTo(x0 + 40, cyy + 40); c.lineTo(x0 + W - 40, cyy + 40); c.moveTo(cx, y0 + 20); c.lineTo(cx, y0 + H - 12); c.stroke(); c.lineWidth = 3; c.strokeStyle = PAL[0]; c.strokeRect(cx, cyy + 40 - 26, 26, 26); c.fillStyle = PAL[0]; c.beginPath(); c.arc(cx + 13, cyy + 40 - 13, 3.5, 0, TAU); c.fill(); if (d.sym !== 0) lab(c, AL('AB ⊥ CD'), x0 + W - 90, cyy - 40, 28, 'center', PAL[0], true) }
      else { c.beginPath(); c.moveTo(x0 + 40, y0 + 50); c.lineTo(x0 + W - 40, y0 + H - 50); c.moveTo(x0 + 40, y0 + H - 50); c.lineTo(x0 + W - 40, y0 + 50); c.stroke(); c.fillStyle = PAL[0]; c.beginPath(); c.arc(cx, cyy, 8, 0, TAU); c.fill(); lab(c, AL('O'), cx, cyy - 22, 26, 'center', PAL[0], true) }
      return;
    }
    const xa = x0 + 56, xb = x0 + W - 56;
    c.beginPath(); c.moveTo(k === 'line' ? x0 + 14 : xa, cy); c.lineTo(k === 'seg' ? xb : x0 + W - 14, cy); c.stroke();
    if (k === 'line') U.arrowHead(c, x0 + 12, cy, Math.PI, 20, 9); if (k !== 'seg') U.arrowHead(c, x0 + W - 12, cy, 0, 20, 9);
    [[xa, A], [xb, B]].forEach(([X, t], i) => { if ((k === 'ray' && i) ) { return } c.fillStyle = PAL[0]; c.beginPath(); c.arc(X, cy, 8, 0, TAU); c.fill(); lab(c, t, X, cy + 32, 28, 'center', PAL[0], true) });
    if (k === 'ray' && !d.noB) { }
    if (d.len) { c.strokeStyle = PAL[1]; c.lineWidth = 3; c.beginPath(); c.moveTo(xa, cy - 34); c.lineTo(xa, cy - 22); c.moveTo(xb, cy - 34); c.lineTo(xb, cy - 22); c.moveTo(xa, cy - 28); c.lineTo(xb, cy - 28); c.stroke(); lab(c, d.len, (xa + xb) / 2, cy - 52, 26, 'center', PAL[1], true) }
    if (d.name !== 0) lab(c, k === 'seg' ? 'القطعة ' + A + B : k === 'ray' ? 'الشعاع ' + A + B : 'المستقيم ' + A + B, x0 + W / 2, y0 + H - 12, 21, 'center', col, true);
  };

  /* ======================================================================  PROBABILITY TREE  */
  const pf = t => { t = String(t == null ? '' : t).trim(); const m = /^(\d+)\s*\/\s*(\d+)$/.exec(t); if (m) return { n: +m[1], d: +m[2] || 1, v: +m[1] / (+m[2] || 1) }; const v = parseFloat(t); return isFinite(v) ? { v } : { v: NaN } };
  const pmul = (a, b) => { if (a.d && b.d) { const n = a.n * b.n, d = a.d * b.d, g = gcd(n, d) || 1; return d / g === 1 ? String(n / g) : (n / g) + '/' + (d / g) } const v = a.v * b.v; return isFinite(v) ? String(Math.round(v * 10000) / 10000) : '' };
  const TR0 = [['شعار', '1/2'], ['كتابة', '1/2']];
  /* places of everything in the tree: the root, the two stages, the probabilities on the branches */
  MX.treeGeo = (d, W, H) => {
    const A = d.a && d.a.length ? d.a : TR0, B = d.b && d.b.length ? d.b : A, n = A.length * B.length, rh = (H - 40) / n, out = d.out !== 0, k = W / (out ? 940 : 640), xr = 58 * k, x1 = 290 * k, x2 = 550 * k, y2 = (i, j) => 40 + (i * B.length + j + .5) * rh, y1 = A.map((_, i) => 40 + (i * B.length + B.length / 2) * rh), yr = (y1[0] + y1[y1.length - 1]) / 2;
    const mid = (xa, ya, xb, yb, z) => { const t = .56; return [xa + (xb - xa) * t, ya + (yb - ya) * t + (yb > ya + 1 ? 1 : -1) * z * 1.02] }; return { A, B, rh, k, xr, x1, x2, y1, y2, yr, mid, out, z: 25 };
  };
  SZ.tree = d => { const A = d.a && d.a.length ? d.a : TR0, B = d.b && d.b.length ? d.b : A; return [d.out === 0 ? 640 : 940, Math.max(360, Math.min(840, A.length * B.length * 92 + 40))] };
  R.tree = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, g = MX.treeGeo(d, W, H);
    const dot = (x, y, t, f) => { t = String(t); const w = Math.max(48, Math.min(112, t.length * 12 + 30)), q = Math.min(1, 14.5 / Math.max(1, t.length)); c.fillStyle = f; c.beginPath(); c.roundRect ? c.roundRect(x0 + x - w / 2, y0 + y - 21, w, 42, 21) : c.rect(x0 + x - w / 2, y0 + y - 21, w, 42); c.fill(); lab(c, t, x0 + x, y0 + y + 1, Math.min(21, 21 * q * 1.1), 'center', '#fff', true) };
    const br = (xa, ya, xb, yb, p, cl) => { c.strokeStyle = cl; c.lineWidth = lw(s); c.beginPath(); c.moveTo(x0 + xa, y0 + ya); c.bezierCurveTo(x0 + xa + (xb - xa) * .5, y0 + ya, x0 + xa + (xb - xa) * .35, y0 + yb, x0 + xb, y0 + yb); c.stroke() }, pr = (xa, ya, xb, yb, p, cl) => { const m = [xb - 92 * g.k, yb - 27]; const b = MX.fmSize(String(p), g.z); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(x0 + m[0] - b.w / 2 - 3, y0 + yb - b.h / 2 - 2, b.w + 6, b.h + 4); fm(c, String(p), x0 + m[0], y0 + yb, g.z, cl) };
    g.A.forEach((a, i) => { const C = PAL[(i + 1) % 6]; br(g.xr, g.yr, g.x1, g.y1[i], a[1], C); pr(g.xr, g.yr, g.x1, g.y1[i], a[1], C); g.B.forEach((b, j) => { const y = g.y2(i, j); br(g.x1, g.y1[i], g.x2, y, b[1], alpha(C, .75)); pr(g.x1, g.y1[i], g.x2, y, b[1], C) }) });
    g.A.forEach((a, i) => { const C = PAL[(i + 1) % 6]; g.B.forEach((b, j) => { const y = g.y2(i, j); dot(g.x2, y, b[0], C); if (g.out) { lab(c, a[0] + ' ، ' + b[0], x0 + 716 * g.k, y0 + y, 21, 'center', INK, true); const q = pmul(pf(a[1]), pf(b[1])); if (q) fm(c, q, x0 + 868 * g.k, y0 + y, 27, PAL[3]) } }); dot(g.x1, g.y1[i], a[0], C) });
    dot(g.xr, g.yr, d.root || 'البداية', INK); if (g.out) { lab(c, 'الناتج', x0 + 716 * g.k, y0 + 18, 19, 'center', '#77839c', true); lab(c, 'الاحتمال', x0 + 868 * g.k, y0 + 18, 19, 'center', '#77839c', true) }
  };

  /* ======================================================================  TRANSFORMATIONS  */
  const TF = (t, a, b, p) => { const [x, y] = p, r = v => Math.round(v * 1e6) / 1e6; switch (t) { case 'trans': return [x + a, y + b]; case 'refx': return [x, -y]; case 'refy': return [-x, y]; case 'refd': return [y, x]; case 'refa': return [-y, -x]; case 'rot': { const q = rad(a); return [r(x * Math.cos(q) - y * Math.sin(q)), r(x * Math.sin(q) + y * Math.cos(q))] } case 'dil': return [x * a, y * a] } return p };
  const TFN = { trans: 'انسحاب', refx: 'انعكاس حول محور السينات', refy: 'انعكاس حول محور الصادات', refd: 'انعكاس حول المستقيم y = x', refa: 'انعكاس حول المستقيم y = -x', rot: 'دوران حول نقطة الأصل', dil: 'تكبير / تصغير' };
  SZ.tf = () => [680, 680];
  R.tf = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, t = d.type || 'trans', a = d.a == null ? 3 : +d.a, b = d.b == null ? 2 : +d.b, P = (d.pts && d.pts.length ? d.pts : [[1, 1], [3, 1], [2, 3]]), Q = P.map(p => TF(t, a, b, p));
    let m = 5; P.concat(Q).forEach(p => { m = Math.max(m, Math.ceil(Math.abs(p[0])) + 1, Math.ceil(Math.abs(p[1])) + 1) }); m = d.m || Math.min(m, 30);
    const cx = x0 + W / 2, cy = y0 + H / 2, u = (Math.min(W, H) - 40) / (2 * m), X = v => cx + v * u, Y = v => cy - v * u;
    c.fillStyle = '#fff'; c.fillRect(x0, y0, W, H); c.strokeStyle = alpha(col, .14); c.lineWidth = 1; c.beginPath(); for (let i = -m; i <= m; i++) { c.moveTo(X(i), Y(-m)); c.lineTo(X(i), Y(m)); c.moveTo(X(-m), Y(i)); c.lineTo(X(m), Y(i)) } c.stroke();
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw(s); c.beginPath(); c.moveTo(X(-m) - 8, cy); c.lineTo(X(m) + 8, cy); c.moveTo(cx, Y(-m) + 8); c.lineTo(cx, Y(m) - 8); c.stroke(); U.arrowHead(c, X(m) + 10, cy, 0, 16, 7); U.arrowHead(c, cx, Y(m) - 10, -Math.PI / 2, 16, 7);
    const st = m > 12 ? 5 : m > 8 ? 2 : 1; for (let i = -m + 1; i < m; i++) if (i && i % st === 0) { lab(c, String(i), X(i), cy + 16, Math.min(17, u * .6), 'center', '#55627d'); lab(c, String(i), cx - 14, Y(i), Math.min(17, u * .6), 'right', '#55627d') }
    const poly = (pts, f, l, tag) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))); if (pts.length > 2) c.closePath(); c.fillStyle = alpha(f, .25); if (pts.length > 2) c.fill(); c.strokeStyle = f; c.lineWidth = lw(s) + 1; c.stroke(); pts.forEach((p, i) => { c.fillStyle = f; c.beginPath(); c.arc(X(p[0]), Y(p[1]), 6, 0, TAU); c.fill(); const g = pts.reduce((o, q) => [o[0] + q[0] / pts.length, o[1] + q[1] / pts.length], [0, 0]), dx = p[0] - g[0], dy = p[1] - g[1], L = Math.hypot(dx, dy) || 1; lab(c, AL(String.fromCharCode(65 + i)) + tag, X(p[0]) + dx / L * 24, Y(p[1]) - dy / L * 24, 22, 'center', f, true) }) };
    c.save(); c.setLineDash([9, 7]); c.lineWidth = 3; c.strokeStyle = PAL[3];
    if (t === 'refx') { c.beginPath(); c.moveTo(X(-m), cy); c.lineTo(X(m), cy); c.stroke() } else if (t === 'refy') { c.beginPath(); c.moveTo(cx, Y(-m)); c.lineTo(cx, Y(m)); c.stroke() } else if (t === 'refd') { c.beginPath(); c.moveTo(X(-m), Y(-m)); c.lineTo(X(m), Y(m)); c.stroke() } else if (t === 'refa') { c.beginPath(); c.moveTo(X(-m), Y(m)); c.lineTo(X(m), Y(-m)); c.stroke() }
    c.restore();
    poly(P, PAL[1], '', ''); poly(Q, PAL[0], '', "'");
    if (d.arrows !== 0 && (t === 'trans' || t === 'dil')) { c.save(); c.setLineDash([6, 6]); c.lineWidth = 2.5; c.strokeStyle = alpha(PAL[3], .9); P.forEach((p, i) => { c.beginPath(); c.moveTo(X(p[0]), Y(p[1])); c.lineTo(X(Q[i][0]), Y(Q[i][1])); c.stroke() }); c.restore() }
    const desc = (MX.nt === 'ar' ? TFN[t].replace('y', 'ص').replace('-x', '−س').replace('x', 'س') : TFN[t]) + (t === 'trans' ? '  (' + a + ' ، ' + b + ')' : t === 'rot' ? '  ' + a + '°' : t === 'dil' ? '  ×' + a : ''); c.fillStyle = alpha('#fff', .92); c.fillRect(x0 + 8, y0 + 8, Math.min(W - 16, 28 + desc.length * 13), 40); lab(c, desc, x0 + 20, y0 + 28, 21, 'left', col, true);
    if (d.coords !== 0) Q.forEach((p, i) => lab(c, AL(String.fromCharCode(65 + i)) + "'(" + fmtN(p[0]) + (MX.nt === 'ar' ? ' ، ' : ', ') + fmtN(p[1]) + ')', x0 + 20, y0 + H - 22 - (Q.length - 1 - i) * 26, 19, 'left', PAL[0], true));
  };

  /* these are drawn at one design size and scaled as a whole, so the writing grows with the tool */
  MX.SCALED = new Set(['prob', 'bal', 'venn', 'ft', 'area', 'uc', 'seg', 'chart', 'tf', 'hund', 'clock', 'tree']);
  MX.zoomOf = o => { const d = o.d || {}; if (o.k === 'mani') return d.zm || 1; if (o.k === 'geo') { if (!d.w0 || !o.p) return 1; const q = fr(o.p); return (q[2] - q[0]) / d.w0 } if (!MX.SCALED.has(o.k) || !o.p) return 1; const f = fr(o.p), z = SZ[o.k](d); return Math.max(.05, Math.min((f[2] - f[0]) / z[0], (f[3] - f[1]) / z[1])) };
  MX.scaleWhole = k => { const f = R[k]; R[k] = (c, s) => { const z = MX.zoomOf(s), [x0, y0, x1, y1] = fr(s.p); if (Math.abs(z - 1) < .002 && k === 'geo') return f(c, s); c.save(); c.translate(x0, y0); c.scale(z, z); f(c, Object.assign({}, s, { p: [0, 0, (x1 - x0) / z, (y1 - y0) / z] })); c.restore() } }; MX.SCALED.forEach(MX.scaleWhole);

  /* register in the geometry-aware sets */
  ['chart', 'clock', 'venn', 'prob', 'pv', 'hund', 'area', 'ft', 'bal', 'uc', 'seg', 'tree', 'tf'].forEach(k => { R[k] && MX.ROT.add(k); MX.ROTATABLE.add(k); });
  ['clock', 'uc', 'ft', 'venn', 'bal', 'prob', 'hund', 'tf'].forEach(k => MX.UNIFORM.add(k));
})(window);

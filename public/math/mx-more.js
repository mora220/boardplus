/* BoardMath: extra tools — statistics charts, probability, clock, Venn, place value, hundred chart, area model,
   factor tree, balance scale, unit circle, line/ray/segment, formula library. Same stroke model as the rest. */
(function (G) {
  'use strict';
  const MX = G.MX, U = MX.U, R = MX.R, { fr, alpha, clamp, INK, SANS, TAU, rad, fm } = U, PAL = MX.PAL, dig = s => MX.dig(s);
  const SZ = MX.SZ = {};
  const AR = /[\u0621-\u064a\u066e-\u06ff]/;
  function lab(c, t, x, y, fs, al, col, b) { t = dig(t); c.save(); c.font = `${b ? 700 : 500} ${fs}px ${SANS}`; c.fillStyle = col || '#44506a'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; if (AR.test(t)) { c.direction = 'rtl'; MX.fT(c, t, x, y) } else { c.direction = 'ltr'; MX.fT(c, '\u202D' + MX.sgn(t) + '\u202C', x, y) } c.restore() }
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
        if (da > .18) { const m = a + da / 2; lab(c, d.pct === 0 ? fmtN(v) : fmtN(v / tot * 100) + '%', cx + Math.cos(m) * R0 * .66, cy + Math.sin(m) * R0 * .66, 22, 'center', '#fff', true) } a += da });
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
      rows.forEach((r, i) => { const X = px + (i + .5) * band, Y = py + ph - r[1] / ym * ph; c.fillStyle = '#fff'; c.strokeStyle = PAL[1]; c.lineWidth = 3.5; c.beginPath(); c.arc(X, Y, 8, 0, TAU); c.fill(); c.stroke(); if (d.vals !== 0) lab(c, fmtN(r[1]), X, Y - 22, 20, 'center', INK, true); lab(c, r[0], X, py + ph + 24, 21, 'center', INK) });
    } else rows.forEach((r, i) => {
      const f = r[1] / ym; c.fillStyle = d.one ? PAL[1] : PAL[i % 6];
      if (horiz) { const yy = py + i * band + band * .15, hh = band * .7; c.fillRect(px, yy, f * pw, hh); lab(c, r[0], px - 12, yy + hh / 2, 22, 'right', INK, true); if (d.vals !== 0) lab(c, fmtN(r[1]), px + f * pw + 8, yy + hh / 2, 21, 'left', INK, true) }
      else { const xx = px + i * band + band * .16, ww = band * .68; c.fillRect(xx, py + ph - f * ph, ww, f * ph); lab(c, r[0], xx + ww / 2, py + ph + 24, 21, 'center', INK, true); if (d.vals !== 0) lab(c, fmtN(r[1]), xx + ww / 2, py + ph - f * ph - 16, 21, 'center', INK, true) }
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
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, n = d.n === 3 ? 3 : 2, L = d.labels || ['A', 'B', 'C'], reg = d.reg || {};
    c.lineWidth = lw(s); c.strokeStyle = col; c.strokeRect(x0 + 4, y0 + 4, W - 8, H - 8); if (d.u !== 0) lab(c, d.uname || 'U', x0 + 30, y0 + 28, 26, 'center', col, true);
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
    lab(c, 'عدد المحاولات: ' + n, X + Wd / 2, Y + 24, 22, 'center', col, true);
    const fq = sp.keys.map(k => n ? (st.c[k] || 0) / n : 0), top = Math.max(.05, ...fq, ...(d.th === false ? [] : sp.theo)), ym = Math.min(1, Math.ceil(top * 10 + .0001) / 10);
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
    const d = s.d || {}, F = frame(s), col = s.c || INK, live = d.live || d.st;
    let { x0, y0, W, H } = F;
    if (d.kind === 'spin') {
      if (live) { const side = Math.min(H, W * .46); probStats(c, s, x0 + side + 14, y0 + 6, W - side - 20, H - 12); W = side; H = side }
      const labs = d.vals && d.vals.length ? d.vals : ['1', '2', '3', '4'], n = labs.length, cx = x0 + W / 2, cy = y0 + H / 2 + (live ? 0 : 10), r = Math.min(W, H) / 2 - (live ? 22 : 36);
      labs.forEach((t, i) => { const a0 = i * TAU / n - Math.PI / 2, a1 = (i + 1) * TAU / n - Math.PI / 2; c.fillStyle = alpha(PAL[i % 6], .8); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a0, a1); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); const am = (a0 + a1) / 2; lab(c, t, cx + Math.cos(am) * r * .64, cy + Math.sin(am) * r * .64, Math.max(16, Math.min(34, r * 1.6 / Math.max(n, 3))), 'center', '#fff', true) });
      c.strokeStyle = col; c.lineWidth = lw(s); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
      const a = rad(d.at == null ? 30 : d.at) - Math.PI / 2; c.lineWidth = 8; c.strokeStyle = INK; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * .86, cy + Math.sin(a) * r * .86); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(cx, cy, 13, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r * .98, cy + Math.sin(a) * r * .98); c.lineTo(cx + Math.cos(a - .1) * r * .78, cy + Math.sin(a - .1) * r * .78); c.lineTo(cx + Math.cos(a + .1) * r * .78, cy + Math.sin(a + .1) * r * .78); c.closePath(); c.fill();
      return;
    }
    const vals = d.vals && d.vals.length ? d.vals.slice(0, live ? 4 : 6) : [d.kind === 'coin' ? 'H' : 1], sz = 112, band = live ? 150 : H;
    if (live) probStats(c, s, x0 + 6, y0 + band, W - 12, H - band - 6);
    const sx = live ? x0 + (W - vals.length * 130) / 2 + 9 : x0 + 15 + 8;
    vals.forEach((v, i) => {
      const cx = sx + sz / 2 + i * 130, cy = y0 + band / 2, rot = live && d.spin ? ((i * 37 + (+d.spin || 0) * 53) % 40 - 20) * Math.PI / 180 : 0;
      c.save(); if (rot) { c.translate(cx, cy); c.rotate(rot); c.translate(-cx, -cy) }
      if (d.kind === 'coin') { const heads = !/^(t|ك|كتابة|tail)/i.test(String(v)); c.fillStyle = heads ? '#f3c34a' : '#d8d8de'; c.beginPath(); c.arc(cx, cy, sz / 2 - 4, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = lw(s); c.stroke(); c.lineWidth = 2; c.strokeStyle = alpha(col, .4); c.beginPath(); c.arc(cx, cy, sz / 2 - 14, 0, TAU); c.stroke(); lab(c, heads ? 'شعار' : 'كتابة', cx, cy, 26, 'center', INK, true) }
      else { c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(cx - sz / 2 + 4, cy - sz / 2 + 4, sz - 8, sz - 8, 20) : c.rect(cx - sz / 2 + 4, cy - sz / 2 + 4, sz - 8, sz - 8); c.fill(); c.strokeStyle = col; c.lineWidth = lw(s) + 1; c.stroke(); pips(c, cx, cy, sz, clamp(Math.round(+v) || 1, 1, 6), PAL[i % 2 ? 0 : 1] === PAL[1] ? INK : '#c02a2a') }
      c.restore();
    });
  };

  /* ======================================================================  PLACE VALUE  */
  SZ.pv = d => { const t = String(d.num || '').replace(/[\s,]/g, ''), [a, b] = t.split('.'), n = Math.max(3, Math.ceil((a || '').length / 3) * 3), dd = d.dec === 0 ? 0 : Math.min(3, (b || '').length); return [Math.max(380, (n + dd) * 92 + (dd ? 40 : 0) + 30), d.exp ? 250 : 190] };
  /* base-ten (Dienes) blocks: unit cubes, rods of ten, flats of a hundred, cubes of a thousand */
  function cube(c, x, y, sz, col) { const k = sz * .3; c.fillStyle = col; c.fillRect(x, y + k, sz, sz); c.fillStyle = alpha('#ffffff', .35); c.beginPath(); c.moveTo(x, y + k); c.lineTo(x + k, y); c.lineTo(x + sz + k, y); c.lineTo(x + sz, y + k); c.closePath(); c.fill(); c.fillStyle = alpha('#000000', .18); c.beginPath(); c.moveTo(x + sz, y + k); c.lineTo(x + sz + k, y); c.lineTo(x + sz + k, y + sz); c.lineTo(x + sz, y + sz + k); c.closePath(); c.fill(); c.strokeStyle = alpha('#000000', .35); c.lineWidth = 1; c.strokeRect(x, y + k, sz, sz) }
  function dienes(c, x, y, w, h, place, v) {
    const COL = ['#f2a33a', '#2f9e6a', '#2f5bd3', '#7b3fc4'][place];
    if (place === 0) { const u = Math.min(w / 6.2, 18); for (let i = 0; i < v; i++) cube(c, x + w / 2 - 2.6 * u + (i % 5) * u * 1.05, y + 4 + Math.floor(i / 5) * u * 1.4, u * .9, COL) }
    else if (place === 1) { const u = Math.min((h - 10) / 10.6, w / (v * 1.25 + .5)), rw = u; for (let i = 0; i < v; i++) { const rx = x + (w - (v * rw * 1.25)) / 2 + i * rw * 1.25; for (let j = 0; j < 10; j++) cube(c, rx, y + 4 + j * u, u * .95, COL) } }
    else if (place === 2) { const sz = Math.min(w * .62, h * .62), u = sz / 10, off = Math.min(6, (h - sz - 8) / Math.max(1, v - 1)); for (let i = 0; i < v; i++) { const fx = x + (w - sz) / 2 - (v - 1) * off / 2 + i * off, fy = y + 6 + (v - 1 - i) * off; c.fillStyle = COL; c.fillRect(fx, fy, sz, sz); c.strokeStyle = alpha('#ffffff', .5); c.lineWidth = 1; for (let j = 1; j < 10; j++) { c.beginPath(); c.moveTo(fx + j * u, fy); c.lineTo(fx + j * u, fy + sz); c.moveTo(fx, fy + j * u); c.lineTo(fx + sz, fy + j * u); c.stroke() } c.strokeStyle = alpha('#000000', .4); c.strokeRect(fx, fy, sz, sz) } }
    else { const sz = Math.min(w * .5, h * .5), off = Math.min(8, (h - sz * 1.3 - 8) / Math.max(1, v - 1)); for (let i = 0; i < v; i++) cube(c, x + (w - sz * 1.3) / 2 - (v - 1) * off / 2 + i * off, y + 6 + (v - 1 - i) * off, sz, COL) }
  }
  R.pv = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, t = String(d.num || '0').replace(/[\s,]/g, ''), [ip, fp = ''] = t.split('.'), n = Math.max(3, Math.ceil(ip.length / 3) * 3), dd = d.dec === 0 ? 0 : Math.min(3, fp.length), tot = n + dd, gap = dd ? 36 : 0, cw = (W - 20 - gap) / tot, X = i => x0 + 10 + i * cw + (i >= n ? gap : 0);
    const G3 = ['الآحاد', 'الآلاف', 'الملايين', 'المليارات'], U3 = ['مئات', 'عشرات', 'آحاد'], D3 = ['أعشار', 'مئوية', 'ألفية'], hy = y0 + 10, h1 = 36, h2 = 38, h3 = 78;
    for (let g = 0; g < n / 3; g++) { const gi = n / 3 - 1 - g, xa = X(g * 3), xb = X(g * 3 + 2) + cw; c.fillStyle = alpha(PAL[(gi % 3) === 0 ? 1 : gi % 3 === 1 ? 4 : 2], .85); c.fillRect(xa, hy, xb - xa, h1); lab(c, G3[gi], (xa + xb) / 2, hy + h1 / 2, 22, 'center', '#fff', true) }
    if (dd) { const xa = X(n), xb = X(n + dd - 1) + cw; c.fillStyle = alpha(PAL[3], .85); c.fillRect(xa, hy, xb - xa, h1); lab(c, 'الكسر العشري', (xa + xb) / 2, hy + h1 / 2, 20, 'center', '#fff', true) }
    for (let i = 0; i < tot; i++) { c.fillStyle = i < n ? alpha(PAL[((n / 3 - 1 - Math.floor(i / 3)) % 3) === 0 ? 1 : (n / 3 - 1 - Math.floor(i / 3)) % 3 === 1 ? 4 : 2], .12) : alpha(PAL[3], .12); c.fillRect(X(i), hy + h1, cw, h2); lab(c, i < n ? U3[i % 3] : D3[i - n], X(i) + cw / 2, hy + h1 + h2 / 2, i < n ? 20 : 17, 'center', INK, true);
      const idx = i < n ? ip.length - (n - i) : i - n, ch = i < n ? (idx >= 0 ? ip[idx] : '') : fp[idx] || ''; lab(c, ch, X(i) + cw / 2, hy + h1 + h2 + h3 / 2, 52, 'center', col, true) }
    c.strokeStyle = col; c.lineWidth = lw(s) * .7; c.strokeRect(x0 + 10, hy, W - 20, h1 + h2 + h3); c.beginPath(); for (let i = 1; i < tot; i++) { const xx = X(i) - (i === n && gap ? gap / 2 : 0); c.moveTo(xx, hy + h1); c.lineTo(xx, hy + h1 + h2 + h3) } c.moveTo(x0 + 10, hy + h1 + h2); c.lineTo(x0 + W - 10, hy + h1 + h2); c.stroke();
    if (dd) { c.fillStyle = PAL[0]; c.beginPath(); c.arc(X(n) - gap / 2, hy + h1 + h2 + h3 - 22, 7, 0, TAU); c.fill() }
    if (d.bk) { const yb = hy + h1 + h2 + h3 + 12, bh = 150; for (let i = 0; i < n; i++) { const place = n - 1 - i; if (place > 3) continue; const idx = ip.length - (n - i), v = idx >= 0 ? +ip[idx] || 0 : 0; if (v) dienes(c, X(i) + 4, yb, cw - 8, bh, place, v) } }
    if (d.exp) { const parts = []; for (let i = 0; i < ip.length; i++) if (ip[i] !== '0') parts.push(ip[i] + '0'.repeat(ip.length - 1 - i)); for (let i = 0; i < fp.length; i++) if (fp[i] !== '0') parts.push('0.' + '0'.repeat(i) + fp[i]); lab(c, 'الصورة الممتدة :', x0 + W - 16, y0 + H - 38, 23, 'right', INK, true); lab(c, parts.join(' + '), x0 + W - 190, y0 + H - 38, 23, 'right', col, true) }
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
  SZ.area = () => [640, 440];
  R.area = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, a = Math.abs(+d.a || 0), b = Math.abs(+d.b || 0), pa = d.split === 0 ? [a] : place(a), pb = d.split === 0 ? [b] : place(b), sum = arr => arr.reduce((u, v) => u + v, 0);
    const wts = (arr, tot) => arr.map(v => Math.max(.16, v / (tot || 1))), wa = wts(pa, a), wb = wts(pb, b), sa = sum(wa), sb = sum(wb), gx = 90, gy = 70, aw = W - gx - 24, ah = H - gy - (d.total === 0 ? 20 : 80);
    let xx = x0 + gx; pa.forEach((v, i) => { const w = wa[i] / sa * aw; lab(c, String(v), xx + w / 2, y0 + gy - 28, 28, 'center', PAL[0], true); let yy = y0 + gy; pb.forEach((u, j) => { const h = wb[j] / sb * ah; c.fillStyle = alpha(PAL[(i + j) % 6], .2); c.fillRect(xx, yy, w, h); c.strokeStyle = col; c.lineWidth = lw(s) * .7; c.strokeRect(xx, yy, w, h); if (d.fill !== 0) lab(c, String(v * u), xx + w / 2, yy + h / 2, Math.min(34, h * .5, w * .3), 'center', INK, true); yy += h }); xx += w });
    let yy = y0 + gy; pb.forEach((u, j) => { const h = wb[j] / sb * ah; lab(c, String(u), x0 + gx - 22, yy + h / 2, 28, 'right', PAL[1], true); yy += h });
    lab(c, a + ' × ' + b, x0 + 44, y0 + 34, 26, 'center', col, true);
    if (d.total !== 0) { const parts = []; pa.forEach(v => pb.forEach(u => parts.push(v * u))); lab(c, (d.fill === 0 ? '' : parts.map(String).join(' + ') + ' = ') + (a * b), x0 + W / 2, y0 + H - 34, 30, 'center', col, true) }
  };

  /* ======================================================================  FACTOR TREE  */
  const smallest = n => { for (let p = 2; p * p <= n; p++) if (n % p === 0) return p; return n };
  SZ.ft = () => [640, 470];
  R.ft = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, N = clamp(Math.round(+d.n) || 60, 2, 99999);
    const mk = n => { const p = smallest(n); return p === n ? { n, leaf: true } : { n, ch: [{ n: p, leaf: true }, mk(n / p)] } };
    const depth = t => t.ch ? 1 + Math.max(...t.ch.map(depth)) : 0, leaves = t => t.ch ? t.ch.reduce((a, x) => a + leaves(x), 0) : 1; const T = mk(N), dp = depth(T), lv = leaves(T), pr = []; (function f(t) { t.ch ? t.ch.forEach(f) : pr.push(t.n) })(T);
    const topY = y0 + 40, stepY = Math.min(88, (H - 120) / Math.max(1, dp)), rad0 = clamp(Math.min(stepY * .38, (W - 40) / (lv + 1) * .45), 16, 30); let leaf = 0;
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
  SZ.uc = d => d.coords ? [700, 700] : [560, 560];
  R.uc = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, cx = x0 + W / 2, cy = y0 + H / 2, r = Math.min(W, H) / 2 - (d.coords ? 120 : 62), th = ((+d.deg || 0) % 360 + 360) % 360, T = rad(th), px = cx + r * Math.cos(T), py = cy - r * Math.sin(T);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); c.strokeStyle = alpha(col, .25); c.lineWidth = 1.5; for (let i = -4; i <= 4; i++) if (i) { c.beginPath(); c.moveTo(cx + i * r / 2, cy - r - 8); c.lineTo(cx + i * r / 2, cy + r + 8); c.stroke() }
    c.strokeStyle = col; c.lineWidth = lw(s); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(cx - r - 26, cy); c.lineTo(cx + r + 26, cy); c.moveTo(cx, cy - r - 26); c.lineTo(cx, cy + r + 26); c.stroke(); c.fillStyle = col; U.arrowHead(c, cx + r + 26, cy, 0, 16, 7); U.arrowHead(c, cx, cy - r - 26, -Math.PI / 2, 16, 7);
    fm(c, 'x', cx + r + 38, cy + 18, 22, col); fm(c, 'y', cx + 40, cy - r - 34, 22, col); lab(c, '1', cx + r + 10, cy + 18, 18, 'left'); lab(c, '−1', cx - r - 10, cy + 18, 18, 'right'); lab(c, '1', cx + 14, cy - r - 8, 18, 'left'); lab(c, '−1', cx + 14, cy + r + 10, 18, 'left');
    if (d.special !== 0) for (let a = 0; a < 360; a += 15) { if (a % 30 && a % 45) continue; const X = cx + r * Math.cos(rad(a)), Y = cy - r * Math.sin(rad(a)); c.fillStyle = col; c.beginPath(); c.arc(X, Y, 5, 0, TAU); c.fill();
      const lx = cx + (r + (d.coords ? 34 : 28)) * Math.cos(rad(a)), ly = cy - (r + (d.coords ? 34 : 28)) * Math.sin(rad(a)); lab(c, a + '°', lx, ly, 17, 'center', PAL[1], true);
      if (d.coords) { const ref = a <= 90 ? a : a <= 180 ? 180 - a : a <= 270 ? a - 180 : 360 - a, q = Q[ref], cs = (a > 90 && a < 270 ? '-' : '') + q[0], sn = (a > 180 ? '-' : '') + q[1]; if (q) fm(c, '(' + (q[0] === '0' ? '0' : cs) + ', ' + (q[1] === '0' ? '0' : sn) + ')', cx + (r + 78) * Math.cos(rad(a)), cy - (r + 74) * Math.sin(rad(a)), 19, '#4a5675') } }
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
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, k = d.kind || 'seg', A = d.a || 'A', B = d.b || 'B', cy = y0 + H / 2 + 8;
    c.lineWidth = lw(s) + 1; c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
    if (k === 'par' || k === 'perp' || k === 'int') {
      const cx = x0 + W / 2, cyy = y0 + H / 2;
      if (k === 'par') { [-1, 1].forEach((sg, i) => { const yy = cyy + sg * 56; c.beginPath(); c.moveTo(x0 + 36, yy); c.lineTo(x0 + W - 36, yy); c.stroke(); U.arrowHead(c, x0 + W - 28, yy, 0, 18, 8); U.arrowHead(c, x0 + 28, yy, Math.PI, 18, 8); for (let j = 0; j <= i; j++) { const ax = cx + (j - i / 2) * 18 + 20; c.beginPath(); c.moveTo(ax - 8, yy - 12); c.lineTo(ax + 3, yy); c.lineTo(ax - 8, yy + 12); c.stroke() } }); lab(c, d.t1 || 'AB', x0 + 64, cyy - 84, 26, 'center', PAL[1], true); lab(c, d.t2 || 'CD', x0 + 64, cyy + 84, 26, 'center', PAL[1], true); if (d.sym !== 0) lab(c, 'AB ∥ CD', cx, cyy, 28, 'center', PAL[0], true) }
      else if (k === 'perp') { c.beginPath(); c.moveTo(x0 + 40, cyy + 40); c.lineTo(x0 + W - 40, cyy + 40); c.moveTo(cx, y0 + 20); c.lineTo(cx, y0 + H - 12); c.stroke(); c.lineWidth = 3; c.strokeStyle = PAL[0]; c.strokeRect(cx, cyy + 40 - 26, 26, 26); c.fillStyle = PAL[0]; c.beginPath(); c.arc(cx + 13, cyy + 40 - 13, 3.5, 0, TAU); c.fill(); if (d.sym !== 0) lab(c, 'AB ⊥ CD', x0 + W - 90, cyy - 40, 28, 'center', PAL[0], true) }
      else { c.beginPath(); c.moveTo(x0 + 40, y0 + 50); c.lineTo(x0 + W - 40, y0 + H - 50); c.moveTo(x0 + 40, y0 + H - 50); c.lineTo(x0 + W - 40, y0 + 50); c.stroke(); c.fillStyle = PAL[0]; c.beginPath(); c.arc(cx, cyy, 8, 0, TAU); c.fill(); lab(c, 'O', cx, cyy - 22, 26, 'center', PAL[0], true) }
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
  SZ.tree = d => [760, Math.max(380, (d.a || []).length * (d.b || []).length * 62 + 70)];
  R.tree = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, A = d.a && d.a.length ? d.a : [['H', '1/2'], ['T', '1/2']], B = d.b && d.b.length ? d.b : A, n1 = A.length, n2 = B.length, rows = n1 * n2, rh = (H - 50) / rows;
    const xr = x0 + 56, x1 = x0 + W * .36, x2 = x0 + W * .66, xo = x0 + W - 24, yr = y0 + H / 2;
    const dot = (x, y, t, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.fill(); c.strokeStyle = col; c.lineWidth = lw(s) * .7; c.stroke(); lab(c, t, x, y, Math.max(11, Math.min(22, 56 / String(t).length)), 'center', '#fff', true) };
    const br = (xa, ya, xb, yb, p) => { c.strokeStyle = col; c.lineWidth = lw(s) * .8; c.beginPath(); c.moveTo(xa + 22, ya + (yb - ya) * 22 / Math.hypot(xb - xa, yb - ya)); c.lineTo(xb - 22, yb - (yb - ya) * 22 / Math.hypot(xb - xa, yb - ya)); c.stroke(); fm(c, String(p), (xa + xb) / 2, (ya + yb) / 2 - 20 + (yb > ya ? -4 : 4), 24, PAL[0]) };
    const ys1 = A.map((_, i) => y0 + 25 + (i * n2 + (n2 - 1) / 2 + .5) * rh);
    A.forEach((a, i) => { br(xr, yr, x1, ys1[i], a[1]); B.forEach((b, j) => { const y = y0 + 25 + (i * n2 + j + .5) * rh; br(x1, ys1[i], x2, y, b[1]); dot(x2, y, b[0], PAL[(i * n2 + j) % 6]); if (d.out !== 0) { const pr = pmul(pf(a[1]), pf(b[1])); lab(c, a[0] + ' ' + b[0], xo - 130, y, 24, 'right', INK, true); if (pr) { lab(c, '=', xo - 100, y, 22, 'center', '#77839c'); fm(c, pr, xo - 50, y, 26, PAL[3]) } } }); dot(x1, ys1[i], a[0], PAL[(i + 1) % 6]) });
    dot(xr, yr, d.root || 'ابدأ', PAL[1]);
    if (d.out !== 0) lab(c, 'الاحتمال', xo - 50, y0 + 12, 19, 'center', '#77839c', true);
  };

  /* ======================================================================  TRANSFORMATIONS  */
  const TF = (t, a, b, p) => { const [x, y] = p, r = v => Math.round(v * 1e6) / 1e6; switch (t) { case 'trans': return [x + a, y + b]; case 'refx': return [x, -y]; case 'refy': return [-x, y]; case 'refd': return [y, x]; case 'refa': return [-y, -x]; case 'rot': { const q = rad(a); return [r(x * Math.cos(q) - y * Math.sin(q)), r(x * Math.sin(q) + y * Math.cos(q))] } case 'dil': return [x * a, y * a] } return p };
  const TFN = { trans: 'انسحاب', refx: 'انعكاس حول محور السينات', refy: 'انعكاس حول محور الصادات', refd: 'انعكاس حول المستقيم y = x', refa: 'انعكاس حول المستقيم y = -x', rot: 'دوران حول نقطة الأصل', dil: 'تكبير / تصغير' };
  SZ.tf = () => [680, 680];
  R.tf = function (c, s) {
    const d = s.d || {}, { x0, y0, W, H } = frame(s), col = s.c || INK, t = d.type || 'trans', a = d.a == null ? 3 : +d.a, b = d.b == null ? 2 : +d.b, P = (d.pts && d.pts.length ? d.pts : [[1, 1], [3, 1], [2, 3]]), Q = P.map(p => TF(t, a, b, p));
    let m = 5; P.concat(Q).forEach(p => { m = Math.max(m, Math.ceil(Math.abs(p[0])) + 1, Math.ceil(Math.abs(p[1])) + 1) }); m = Math.min(m, 30);
    const cx = x0 + W / 2, cy = y0 + H / 2, u = (Math.min(W, H) - 40) / (2 * m), X = v => cx + v * u, Y = v => cy - v * u;
    c.fillStyle = '#fff'; c.fillRect(x0, y0, W, H); c.strokeStyle = alpha(col, .14); c.lineWidth = 1; c.beginPath(); for (let i = -m; i <= m; i++) { c.moveTo(X(i), Y(-m)); c.lineTo(X(i), Y(m)); c.moveTo(X(-m), Y(i)); c.lineTo(X(m), Y(i)) } c.stroke();
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw(s); c.beginPath(); c.moveTo(X(-m) - 8, cy); c.lineTo(X(m) + 8, cy); c.moveTo(cx, Y(-m) + 8); c.lineTo(cx, Y(m) - 8); c.stroke(); U.arrowHead(c, X(m) + 10, cy, 0, 16, 7); U.arrowHead(c, cx, Y(m) - 10, -Math.PI / 2, 16, 7);
    const st = m > 12 ? 5 : m > 8 ? 2 : 1; for (let i = -m + 1; i < m; i++) if (i && i % st === 0) { lab(c, String(i), X(i), cy + 16, Math.min(17, u * .6), 'center', '#55627d'); lab(c, String(i), cx - 14, Y(i), Math.min(17, u * .6), 'right', '#55627d') }
    const poly = (pts, f, l, tag) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))); if (pts.length > 2) c.closePath(); c.fillStyle = alpha(f, .25); if (pts.length > 2) c.fill(); c.strokeStyle = f; c.lineWidth = lw(s) + 1; c.stroke(); pts.forEach((p, i) => { c.fillStyle = f; c.beginPath(); c.arc(X(p[0]), Y(p[1]), 6, 0, TAU); c.fill(); const g = pts.reduce((o, q) => [o[0] + q[0] / pts.length, o[1] + q[1] / pts.length], [0, 0]), dx = p[0] - g[0], dy = p[1] - g[1], L = Math.hypot(dx, dy) || 1; lab(c, String.fromCharCode(65 + i) + tag, X(p[0]) + dx / L * 24, Y(p[1]) - dy / L * 24, 22, 'center', f, true) }) };
    c.save(); c.setLineDash([9, 7]); c.lineWidth = 3; c.strokeStyle = PAL[3];
    if (t === 'refx') { c.beginPath(); c.moveTo(X(-m), cy); c.lineTo(X(m), cy); c.stroke() } else if (t === 'refy') { c.beginPath(); c.moveTo(cx, Y(-m)); c.lineTo(cx, Y(m)); c.stroke() } else if (t === 'refd') { c.beginPath(); c.moveTo(X(-m), Y(-m)); c.lineTo(X(m), Y(m)); c.stroke() } else if (t === 'refa') { c.beginPath(); c.moveTo(X(-m), Y(m)); c.lineTo(X(m), Y(-m)); c.stroke() }
    c.restore();
    poly(P, PAL[1], '', ''); poly(Q, PAL[0], '', "'");
    if (d.arrows !== 0 && (t === 'trans' || t === 'dil')) { c.save(); c.setLineDash([6, 6]); c.lineWidth = 2.5; c.strokeStyle = alpha(PAL[3], .9); P.forEach((p, i) => { c.beginPath(); c.moveTo(X(p[0]), Y(p[1])); c.lineTo(X(Q[i][0]), Y(Q[i][1])); c.stroke() }); c.restore() }
    const desc = TFN[t] + (t === 'trans' ? '  (' + a + ' ، ' + b + ')' : t === 'rot' ? '  ' + a + '°' : t === 'dil' ? '  ×' + a : ''); c.fillStyle = alpha('#fff', .92); c.fillRect(x0 + 8, y0 + 8, Math.min(W - 16, 28 + desc.length * 13), 40); lab(c, desc, x0 + 20, y0 + 28, 21, 'left', col, true);
    if (d.coords !== 0) Q.forEach((p, i) => lab(c, String.fromCharCode(65 + i) + "'(" + fmtN(p[0]) + ', ' + fmtN(p[1]) + ')', x0 + 20, y0 + H - 22 - (Q.length - 1 - i) * 26, 19, 'left', PAL[0], true));
  };

  /* register in the geometry-aware sets */
  ['chart', 'clock', 'venn', 'prob', 'pv', 'hund', 'area', 'ft', 'bal', 'uc', 'seg', 'tree', 'tf'].forEach(k => { R[k] && MX.ROT.add(k); MX.ROTATABLE.add(k); });
  ['clock', 'uc', 'ft', 'venn', 'bal', 'prob', 'hund', 'tf'].forEach(k => MX.UNIFORM.add(k));
  MX.LIB = null;
})(window);

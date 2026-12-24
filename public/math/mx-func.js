/* BoardPlus: functions the way the textbooks teach them.
   ftab  — the function table: input | rule | output, right to left; the inputs are always in ascending order and the outputs are
           worked out, so a row can never be wrong. d = { e, x0, st, n, xs, sub, pr, hy }
   fmach — the function machine: a number goes in, the rule works on it, a number comes out, and every pair is written in the
           record below, in order. d = { e, x, log:[x…], hr, t } */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.FUNC) return;
  const U = MX.U, R = MX.R, SZ = MX.SZ, LIVE = MX.LIVE, { fr, alpha, clamp, INK, SANS, TAU } = U, fm = (c, t, x, y, z, col, al) => U.fm(c, t, x, y + (/^[−-]?[\d.]+$/.test(t) ? z * .09 : 0), z, col, al), say = (m, r) => { try { toast(m, r) } catch (e) { } }, rnd = n => Math.floor(Math.random() * n);
  const VI = '#6b4ee6', RED = '#d6336c', BL = '#2b4aa0';

  /* ---------- the rule ---------- */
  const rule = e => String(e || 'x+4').replace(/^\s*(y|f\s*\(\s*x\s*\)|h)\s*=\s*/, '').trim() || 'x';
  const MEM = new Map(), fnOf = e => { let f = MEM.get(e); if (f === undefined) { try { f = MX.compile(MX.norm ? MX.norm(rule(e)) : rule(e)).f } catch (x) { f = null } if (MEM.size > 80) MEM.clear(); MEM.set(e, f) } return f };
  const at = (e, x) => { const f = fnOf(e); if (!f) return NaN; try { const v = f(x, 0, { a: 1, b: 1, c: 1 }); return isFinite(v) ? Math.round(v * 1e6) / 1e6 : NaN } catch (er) { return NaN } };
  /* a value as it is written in the book: a whole number, a short decimal, or a fraction */
  const show = v => { if (!isFinite(v)) return '"—"'; if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v)); if (Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-4 && String(Math.round(v * 1000) / 1000).length < 6) return String(Math.round(v * 1000) / 1000); for (let d = 2; d < 40; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-4) return Math.round(v * d) + '/' + d; return String(Math.round(v * 100) / 100) };
  /* the rule with the number put in place of x: 2x + 3 at 4 → 2 × 4 + 3 */
  const subst = (e, x) => { const n = x < 0 ? `(${x})` : String(x); return rule(e).replace(/(\d|\))\s*\*?\s*x(?![a-z])/g, '$1 × x').replace(/(^|[^a-z])x(?![a-z])/g, (m, a) => a + n).replace(/\*/g, ' × ').replace(/\s*([+\-])\s*(?=[\d(])/g, (m, o, i) => i ? ` ${o} ` : o).trim() };
  const pretty = e => rule(e).replace(/\*/g, ' × ').replace(/([^\s(^/+\-])\s*([+\-])\s*/g, '$1 $2 ');
  const xsOf = d => (Array.isArray(d.xs) && d.xs.length ? d.xs.map(Number).filter(isFinite) : Array.from({ length: clamp(d.n | 0 || 5, 1, 10) }, (_, i) => Math.round(((d.x0 == null ? 1 : +d.x0) + i * (+d.st || 1)) * 1e6) / 1e6)).sort((a, b) => a - b);
  MX.FUNC = { rule, at, show, subst, xsOf, pretty };
  const EX = [['x+4', 'x-3', '3x', 'x/2'], ['2x+1', '3x-2', '5-x', '10x'], ['x^2', 'x^2+1', '-x', '2x-5'], ['2^x', 'abs(x)', 'x^3', '1/x']];
  const examples = (A, B) => EX.map(L => B.rw(...L.map(e => B.pk(A.fm(pretty(e), 20), 'ru:' + e)))).join('');
  const readRule = v => { const e = rule(MX.typed(v).replace(/×/g, '*').replace(/÷/g, '/')); if (!e) return null; MEM.delete(e); if (!fnOf(e)) { say('راجع كتابة القاعدة، مثل: س + ٤', true); return null } return e };

  /* =====================================================================  FUNCTION TABLE  */
  const cols = d => [['x', 150], ['r', d.sub === 0 ? 0 : 270], ['y', 150], ['p', d.pr ? 190 : 0]].filter(c => c[1]), RH = 62;
  SZ.ftab = d => [cols(d).reduce((a, c) => a + c[1], 0), RH * (xsOf(d).length + 1) + 8];
  R.ftab = function (c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), X = xsOf(d), C = cols(d), w0 = C.reduce((a, q) => a + q[1], 0), h0 = RH * (X.length + 1) + 8, k = Math.min((x1 - x0) / w0, (y1 - y0) / h0), hid = new Set(d.hid || []), box = () => { c.beginPath(); c.roundRect ? c.roundRect(0, 0, w0, h0, 16) : c.rect(0, 0, w0, h0) };
    c.save(); c.translate(x0 + (x1 - x0 - w0 * k) / 2, y0); c.scale(k, k); c.save(); box(); c.fillStyle = '#fff'; c.fill(); c.clip(); c.fillStyle = '#e8edfb'; c.fillRect(0, 0, w0, RH + 8);
    let x = 0; C.forEach(([id, w], i) => {
      if (id === 'r') { c.fillStyle = '#faf9ff'; c.fillRect(x, RH + 8, w, h0) } const m = x + w / 2, hy = (RH + 8) / 2; fm(c, id === 'x' ? 'x' : id === 'y' ? 'y' : id === 'p' ? '(x, y)' : pretty(d.e), m, hy, id === 'r' ? fit(pretty(d.e), 36, w - 20) : 38, id === 'r' ? VI : BL);
      X.forEach((v, j) => { const y = 8 + RH * (j + 1.5), q = at(d.e, v), h = hid.has(j) || d.hy; if (id === 'x') fm(c, String(v), m, y, 36, INK); else if (id === 'r') { const t = subst(d.e, v); fm(c, t, m, y, fit(t, 32, w - 20), '#5f6b84') } else if (id === 'y') h ? U.txt(c, '؟', m, y, 36, 'center', '#e07b16', { b: 1 }) : fm(c, show(q), m, y, 37, RED); else fm(c, h ? `(${v}, ?)` : `(${v}, ${show(q)})`, m, y, 32, INK) });
      x += w; if (i < C.length - 1) { c.strokeStyle = '#c3cde2'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h0); c.stroke() }
    });
    c.strokeStyle = '#dbe2f0'; c.lineWidth = 1.4; c.beginPath(); for (let j = 1; j < X.length; j++) { c.moveTo(0, 8 + RH * (j + 1)); c.lineTo(w0, 8 + RH * (j + 1)) } c.stroke(); c.strokeStyle = '#8fa0c4'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, RH + 8); c.lineTo(w0, RH + 8); c.stroke(); c.restore(); box(); c.strokeStyle = '#8fa0c4'; c.lineWidth = 2.4; c.stroke(); c.restore();
  };
  const fit = (t, z, w) => { const b = MX.fmSize(t, z); return b.w > w ? z * w / b.w : z };
  /* another number of rows or columns keeps the size of the writing */
  function re(A, patch) { const o = A.get(), a = SZ.ftab(o.d), d = Object.assign({}, o.d, patch), b = SZ.ftab(d), f = fr(o.p), k = Math.min((f[2] - f[0]) / a[0], (f[3] - f[1]) / a[1]), z = Math.min(k, (H - 146) / b[1], (W - 30) / b[0]), w = b[0] * z, h = b[1] * z, x = clamp(f[2] - w, 10, W - w - 10), y = clamp(f[1], 10, Math.max(10, H - 134 - h)); A.set(patch, { p: [x, y, x + w, y + h].map(Math.round) }) }
  LIVE.ftab = {
    uniform: 1,
    act(a, o, A) {
      const d = o.d || {}, X = xsOf(d); if (a.startsWith('ru:')) return A.set({ e: a.slice(3), hid: [] });
      if (a === 'x-' || a === 'x+') { const st = +d.st || 1, v = (d.xs ? X[0] : d.x0 == null ? 1 : +d.x0) + (a === 'x+' ? 1 : -1); return A.set({ x0: v, xs: null, n: X.length }) } if (a === 's-' || a === 's+') { const L = [.1, .5, 1, 2, 3, 5, 10, 100], i = L.indexOf(+d.st || 1), n = L[clamp((i < 0 ? 2 : i) + (a === 's+' ? 1 : -1), 0, L.length - 1)]; return A.set({ st: n, x0: X[0], xs: null, n: X.length }) }
      if (a === 'n+' && X.length < 10) return re(A, d.xs ? { xs: X.concat(Math.round((X[X.length - 1] + (+d.st || 1)) * 1e6) / 1e6) } : { n: X.length + 1 }); if (a === 'n-' && X.length > 2) return re(A, d.xs ? { xs: X.slice(0, -1), hid: [] } : { n: X.length - 1, hid: [] });
      if (a === 'sub') return re(A, { sub: d.sub === 0 ? 1 : 0 }); if (a === 'pr') return re(A, { pr: d.pr ? 0 : 1 }); if (a === 'hy') return A.set({ hy: d.hy ? 0 : 1, hid: [] });
      if (a === 'gr') { const Y = X.map(v => at(d.e, v)).filter(isFinite), lo = Math.min(0, ...Y), hi = Math.max(0, ...Y), px = Math.max(1, Math.ceil((X[X.length - 1] - X[0]) * .15)), py = Math.max(1, Math.ceil((hi - lo) * .15)); return MX.beside(A, { k: 'graph', d: { fns: [{ e: 'y=' + rule(d.e), c: '#2f5bd3' }], pts: X.map(v => ({ x: v, y: at(d.e, v), c: RED })).filter(p => isFinite(p.y)), xmin: Math.min(-1, X[0] - px), xmax: Math.max(1, X[X.length - 1] + px), ymin: lo - py, ymax: hi + py } }) }
      if (a === 'mc') return MX.beside(A, { k: 'fmach', d: { e: d.e, x: X[0], log: [] } });
    },
    tap(o, x, y, w, h, A) { const d = o.d || {}, X = xsOf(d), k = w / SZ.ftab(d)[0]; let r = x / k; let q = 0, id = null; cols(d).forEach(([n, cw]) => { if (r >= q && r < q + cw) id = n; q += cw }); const j = Math.floor((y / k - 8) / RH) - 1; if ((id === 'y' || id === 'p') && j >= 0 && j < X.length) { const hid = d.hy ? X.map((_, i) => i) : (d.hid || []).slice(), i = hid.indexOf(j); i >= 0 ? hid.splice(i, 1) : hid.push(j); A.set({ hid, hy: 0 }) } }
  };
  MX.FIELD.ftab = (o, w, h) => {
    const d = o.d || {}, X = xsOf(d), k = w / SZ.ftab(d)[0], C = cols(d), L = [], xr = C.slice(0, 1).reduce((a, c) => a + c[1], 0); if (d.sub !== 0) L.push({ id: 'e', x: xr * k, y: 0, w: C[1][1] * k, h: (RH + 8) * k, v: pretty(d.e), math: 1, one: 1, set: (v, A) => { const e = readRule(v); if (e) A.set({ e, hid: [] }) } });
    X.forEach((v, j) => L.push({ id: 'x' + j, grp: 'x', x: 0, y: (8 + RH * (j + 1)) * k, w: C[0][1] * k, h: RH * k, v, num: 1, set: (t, A) => { const n = +t; if (t === '' || !isFinite(n)) return; const xs = X.slice(); xs[j] = n; const u = [...new Set(xs)]; if (u.length < xs.length) return say('هذه القيمة موجودة في الجدول'); A.set({ xs: u.sort((a, b) => a - b), hid: [] }) } })); return L;
  };
  MX.BAR.ftab = function (o, A) {
    const B = MX.B, d = o.d || {}, X = xsOf(d);
    return (d.sub === 0 ? '' : B.b('✎', 'القاعدة', '~field:e')) + B.pop('☰', 'أمثلة', 'ex', examples(A, B)) + B.sp + B.st('أول قيمة', 'x-', A.dig(X[0]), 'x+') + B.st('الزيادة', 's-', A.dig(+d.st || 1), 's+') + B.st('الصفوف', 'n-', A.dig(X.length), 'n+') + B.sp
      + B.b('؟', d.hy ? 'أظهر ' + A.sy('y') : 'أخفِ ' + A.sy('y'), 'hy', { on: d.hy }) + B.b('⊟', 'التعويض', 'sub', { on: d.sub !== 0 }) + B.b('⑴', 'أزواج مرتبة', 'pr', { on: d.pr }) + B.b('⌒', 'ارسمها', 'gr') + B.b('⚙', 'آلة الدالة', 'mc');
  };

  /* =====================================================================  FUNCTION MACHINE  */
  const MW = 820, MHH = 300, LG = 116;
  const logOf = d => [...new Set((d.log || []).map(Number))].filter(isFinite).sort((a, b) => a - b).slice(0, 9);
  SZ.fmach = () => [MW, MHH + LG]; const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  function gear(c, x, y, r, a, col) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8, w = .2; [[r * .78, q - w * 1.5], [r, q - w], [r, q + w], [r * .78, q + w * 1.5]].forEach(([R0, t], j) => c[i || j ? 'lineTo' : 'moveTo'](Math.cos(t) * R0, Math.sin(t) * R0)) } c.closePath(); c.fillStyle = col; c.fill(); c.fillStyle = '#4a33b8'; c.beginPath(); c.arc(0, 0, r * .34, 0, TAU); c.fill(); c.restore() }
  function ball(c, x, y, t, col, k) { const z = 34 * (k || 1), r = 36 * (k || 1); c.save(); c.shadowColor = 'rgba(30,24,80,.28)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); fm(c, t, x, y, fit(t, z, r * 1.6), '#fff') }
  R.fmach = function (c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), k = Math.min((x1 - x0) / MW, (y1 - y0) / (MHH + LG)), sg = MX.nt === 'ar' ? -1 : 1, X = v => sg < 0 ? MW - v : v, xv = d.x == null ? 3 : +d.x, yv = at(d.e, xv), t = d.t, run = t != null, cx = MW / 2, cy = 168, rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h) };
    c.save(); c.translate(x0 + (x1 - x0 - MW * k) / 2, y0); c.scale(k, k);
    /* belts */
    [[20, 262], [MW - 262, MW - 20]].forEach(([a, b]) => { rr(a, cy + 46, b - a, 20, 10); c.fillStyle = '#cfd6e8'; c.fill(); for (let i = 0; i < 6; i++) { c.fillStyle = '#9aa6c2'; c.beginPath(); c.arc(a + 14 + i * (b - a - 28) / 5, cy + 56, 5, 0, TAU); c.fill() } });
    const inX = 120, done = run && t > .55;
    if (!run || t < .42) ball(c, X(run ? inX + (290 - inX) * ease(t / .42) : inX), cy + 8, show(xv), '#2f5bd3', run ? 1 - .25 * ease((t - .25) / .17) : 1);
    if ((run && t > .58) || (!run && d.out)) ball(c, X(run ? 530 + (MW - 120 - 530) * ease((t - .58) / .42) : MW - 120), cy + 8, d.hy && !run ? '؟' : show(yv), RED, run ? .75 + .25 * ease((t - .58) / .2) : 1);
    /* the machine */
    const sh = run && t > .3 && t < .66 ? Math.sin(t * 90) * 3 : 0; c.save(); c.translate(sh, 0); c.save(); c.shadowColor = 'rgba(40,26,120,.3)'; c.shadowBlur = 22; c.shadowOffsetY = 9; const g = c.createLinearGradient(0, 40, 0, 270); g.addColorStop(0, '#7f63f0'); g.addColorStop(1, '#5a3fd0'); rr(cx - 170, 40, 340, 226, 30); c.fillStyle = g; c.fill(); c.restore();
    [-1, 1].forEach(q => { rr(cx + q * 176 - 20, cy - 42, 40, 96, 12); c.fillStyle = '#4a33b8'; c.fill() }); rr(cx - 142, 104, 284, 84, 18); c.fillStyle = '#fff'; c.fill(); c.font = `800 23px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillStyle = '#fff'; c.fillText('آلة الدالة', cx, 73);
    if (d.hr) U.txt(c, '؟', cx, 147, 56, 'center', '#e07b16', { b: 1 }); else { const e = run && t > .3 && t < .7 ? subst(d.e, xv) : pretty(d.e); fm(c, e, cx, 146, fit(e, 48, 256), '#2a2350') }
    const an = run ? t * 14 : 0; gear(c, cx - 44, 226, 24, an, '#cfc4ff'); gear(c, cx + 0, 226, 24, -an + .39, '#ffd36b'); gear(c, cx + 44, 226, 24, an, '#cfc4ff'); c.restore();
    c.font = `700 19px ${SANS}`; c.fillStyle = '#69728c'; c.fillText('المدخلة', X(inX), 92); c.fillText('المخرجة', X(MW - 120), 92);
    /* the record, in ascending order */
    const L = logOf(d), n = Math.max(6, L.length), hw = 86, cw = (MW - 40 - hw) / n, ty = MHH; c.save(); rr(20, ty, MW - 40, LG - 8, 14); c.fillStyle = '#fff'; c.fill(); c.clip(); c.fillStyle = '#e8edfb'; c.fillRect(X(20 + hw / 2) - hw / 2, ty, hw, LG); c.strokeStyle = '#c3cde2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(20, ty + (LG - 8) / 2); c.lineTo(MW - 20, ty + (LG - 8) / 2); for (let i = 0; i < n; i++) { c.moveTo(X(20 + hw + i * cw), ty); c.lineTo(X(20 + hw + i * cw), ty + LG) } c.stroke(); c.restore();
    fm(c, 'x', X(20 + hw / 2), ty + 27, 32, BL); fm(c, 'y', X(20 + hw / 2), ty + 81, 32, BL); L.forEach((v, i) => { const m = X(20 + hw + (i + .5) * cw), q = show(at(d.e, v)); fm(c, String(v), m, ty + 27, fit(String(v), 28, cw - 10), INK); d.hy ? U.txt(c, '؟', m, ty + 81, 28, 'center', '#e07b16', { b: 1 }) : fm(c, q, m, ty + 81, fit(q, 28, cw - 10), RED) }); rr(20, ty, MW - 40, LG - 8, 14); c.strokeStyle = '#8fa0c4'; c.lineWidth = 2; c.stroke(); void done;
    c.restore();
  };
  LIVE.fmach = {
    uniform: 1,
    act(a, o, A) {
      const d = o.d || {}, x = d.x == null ? 3 : +d.x; if (a.startsWith('ru:')) return A.set({ e: a.slice(3), log: [], out: 0, hr: 0 }); if (a === 'x+' || a === 'x-') return A.set({ x: x + (a === 'x+' ? 1 : -1), out: 0 });
      if (a === 'go') { if (!isFinite(at(d.e, x))) return say('لا يوجد ناتج لهذه القيمة'); return A.anim(1700, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { t: Math.round(t * 200) / 200 }) }), () => A.set({ out: 1, log: (d.log || []).filter(v => +v !== x).concat(x) })) }
      if (a === 'nx') return A.set({ x: x + 1, out: 0 }); if (a === 'hr') return A.set({ hr: d.hr ? 0 : 1 }); if (a === 'hy') return A.set({ hy: d.hy ? 0 : 1 }); if (a === 'clr') return A.set({ log: [], out: 0 });
      if (a === 'secret') { const p = 1 + rnd(9), q = 2 + rnd(5), e = [`x+${p}`, `${q}x`, `${q}x+${p}`, `x-${p}`][rnd(4)]; return A.set({ e, hr: 1, hy: 0, log: [], out: 0, x: 1 + rnd(5) }) }
      if (a === 'tb') { const L = logOf(d); return MX.beside(A, { k: 'ftab', d: Object.assign({ e: d.e, x0: 1, st: 1, n: 5, sub: 1 }, L.length > 1 ? { xs: L } : {}) }) }
    },
    tap(o, x, y, w, h, A) { const k = w / MW; if (y / k < MHH && Math.abs(x / k - MW / 2) < 190) LIVE.fmach.act('go', o, A) }
  };
  MX.FIELD.fmach = (o, w, h) => { const d = o.d || {}, k = w / MW, ar = o.nt === 'ar', bx = ar ? MW - 120 : 120; return [{ id: 'x', x: (bx - 44) * k, y: 130 * k, w: 88 * k, h: 90 * k, v: d.x == null ? 3 : d.x, num: 1, one: 1, set: (t, A) => { const n = +t; if (t !== '' && isFinite(n)) A.set({ x: n, out: 0 }) } }].concat(d.hr ? [] : [{ id: 'e', x: (MW / 2 - 142) * k, y: 104 * k, w: 284 * k, h: 84 * k, v: pretty(d.e), math: 1, one: 1, set: (v, A) => { const e = readRule(v); if (e) A.set({ e, log: [], out: 0 }) } }]) };
  MX.BAR.fmach = function (o, A) {
    const B = MX.B, d = o.d || {}, x = d.x == null ? 3 : +d.x;
    return B.b('▶', 'شغّل الآلة', 'go', { go: 1 }) + B.st('المدخلة', 'x-', A.dig(x), 'x+') + B.sp + (d.hr ? '' : B.b('✎', 'القاعدة', '~field:e')) + B.pop('☰', 'أمثلة', 'ex', examples(A, B)) + B.b('؟', d.hr ? 'أظهر القاعدة' : 'أخفِ القاعدة', 'hr', { on: d.hr }) + B.b('⚄', 'قاعدة سرية', 'secret') + B.sp + B.b('▦', 'جدول الدالة', 'tb') + B.b('↺', 'امسح السجل', 'clr');
  };
  MX.UNIFORM.add('ftab'); MX.UNIFORM.add('fmach');
  MX.kinds.ftab = { label: 'جدول الدالة' }; MX.kinds.fmach = { label: 'آلة الدالة' };
  MX.SAMPLE = Object.assign(MX.SAMPLE || {}, {
    ftab: { make: () => ({ k: 'ftab', d: { e: 'x+4', x0: 1, st: 1, n: 5, sub: 1 } }), pic: () => ({ k: 'ftab', d: { e: '2x+1', x0: 1, st: 1, n: 3, sub: 0, pr: 0 } }) },
    fmach: { make: () => ({ k: 'fmach', d: { e: 'x+4', x: 3, log: [] } }), pic: () => ({ k: 'fmach', d: { e: '2x+1', x: 3, out: 1, log: [1, 2, 3] } }) }
  });
})(window);

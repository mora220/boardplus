/* BoardPlus: algebra on the board, step by step. The object keeps only the question and how many steps are shown
   ({k:'cas', d:{src, op, me, n, ms, my:[…]}}); every device works the steps out itself with MX.ALG.
   Two ways to use it: ready steps revealed one at a time, or "I solve": you type your own line and it is checked. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || !MX.ALG || MX.CAS) return;
  const U = MX.U, { fr, SANS, TAU } = U, LIVE = MX.LIVE, ALG = MX.ALG, W0 = 1040, say = (m, r) => { try { toast(m, r) } catch (e) { } };
  const NAME = { der: 'المشتقة بالخطوات', int: 'التكامل بالخطوات', fac: 'التحليل بالخطوات', num: 'الحساب بالخطوات', sim: 'تبسيط المقدار بالخطوات', eq: 'حل المعادلة بالخطوات', ineq: 'حل المتباينة بالخطوات', sys: 'حل نظام معادلتين بالخطوات' };

  /* the worked steps of an object (kept, because drawing asks often) */
  const MEM = new Map();
  function work(d) {
    const key = JSON.stringify([d.src, d.op, d.me, d.lo, d.hi]); let r = MEM.get(key); if (r) return r;
    try { r = ALG.run(d.src || '', d.op || '', { me: d.me || 'auto', lo: d.lo, hi: d.hi }) } catch (e) { r = { err: /[؀-ۿ]/.test(e.message) ? e.message : 'لم أفهم المسألة، راجع كتابتها', steps: [] } }
    if (MEM.size > 60) MEM.clear(); MEM.set(key, r); return r;
  }
  const total = d => work(d).steps.length, shown = d => Math.max(1, Math.min(total(d), d.n || 1));

  /* ---------- Arabic text with {formulas} inside, right to left, wrapped ---------- */
  function rich(c, str, w, z) {
    const T = [], re = /\{([^{}]*)\}|(\s+)|([^\s{}]+)/g; let m, sp = false; c.font = `600 ${z}px ${SANS}`;
    while ((m = re.exec(str))) { if (m[2]) { sp = true; continue } if (m[1] != null) { let fz = z * 1.12, b = MX.fmSize(m[1], fz); if (b.w > w) { fz *= w / b.w; b = MX.fmSize(m[1], fz) } T.push({ f: m[1], w: b.w, h: b.h, z: fz, sp }) } else { const t = MX.dig(m[3]); T.push({ t, w: c.measureText(t).width, h: z * 1.35, sp }) } sp = false }
    const L = [[]]; let x = 0; T.forEach((t, i) => { const g = t.sp ? z * .34 : 1, glue = i + 1 < T.length && !T[i + 1].sp && T[i + 1].t && T[i + 1].t.length < 3 ? T[i + 1].w : 0; if (x && x + g + t.w + glue > w && t.sp) { L.push([]); x = 0 } t.g = x ? g : 0; x += t.g + t.w; L[L.length - 1].push(t) });
    const hs = L.map(l => Math.max(z * 1.45, ...l.map(t => t.h + 4))); return { L, hs, h: hs.reduce((a, b) => a + b, 0) };
  }
  function drawRich(c, r, xr, y, z, col, center) {
    r.L.forEach((l, i) => { const h = r.hs[i], w = l.reduce((s, t) => s + t.g + t.w, 0); let x = center ? center + w / 2 : xr; c.fillStyle = col; c.strokeStyle = col; l.forEach(t => { x -= t.g; if (t.f != null) MX.fmDraw(c, t.f, x - t.w, y + (h - t.h) / 2, t.z); else { c.font = `600 ${z}px ${SANS}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(t.t, x, y + h / 2 + 1) } x -= t.w }); y += h });
  }

  /* ---------- the card ---------- */
  const mc = document.createElement('canvas').getContext('2d'), REL = / (<=|>=|!=|~=|<|>|=) /;
  function rows(d) {
    const r = work(d), out = []; if (r.err) return [{ r: r.err, k: 'err' }];
    if (d.ms === 'me') { const s0 = r.steps[0]; out.push({ s: s0.s, r: d.op === 'fac' ? 'حلّل المقدار' : d.op === 'der' ? 'أوجد المشتقة' : d.op === 'int' ? 'أوجد التكامل' : r.k === 'num' ? 'احسب الناتج' : r.k === 'expr' ? 'بسّط المقدار' : 'اكتب خطواتك، وكل سطر يُفحص', k: 'src' }); (d.my || []).forEach(m => out.push({ s: m.s, r: m.ok ? (m.done ? 'وصلت إلى الحل' : 'خطوة صحيحة') : m.w || 'خطوة غير صحيحة', k: m.ok ? (m.done ? 'ans' : 'good') : 'bad', ok: m.ok })); return out }
    return r.steps.slice(0, shown(d));
  }
  const LAY = new Map(), WD = d => d.tk ? 600 : W0;
  function lay(d) {
    const key = JSON.stringify([d, MX.nt, MX.digits]); let L = LAY.get(key); if (L) return L; const R = rows(d), tk = d.tk, W0 = WD(d), hr = tk || (d.hr && d.ms !== 'me'), cw = hr ? W0 - 120 : 560, nw = 350; let y = 74;
    L = R.map(q => { const o = Object.assign({}, q); if (q.s) { let z = 37, b = MX.fmSize(q.s, z); if (b.w > cw) { z = Math.max(17, z * cw / b.w); b = MX.fmSize(q.s, z) } o.z = z; o.b = b } const under = tk && q.s && d.ms !== 'me' && q.k !== 'src'; if (q.r && (!hr || !q.s || under)) { const z = q.s ? 23 : 25; o.n = rich(mc, q.r, q.s && !under ? nw : W0 - 150, z); o.nz = z; o.un = under } o.h = under && o.n ? o.b.h + o.n.h + 26 : Math.max(q.s ? o.b.h + 22 : 0, o.n ? o.n.h + 16 : 0, 56); o.y = y; y += o.h; return o });
    L = { L, h: y + 20 }; if (LAY.size > 80) LAY.clear(); LAY.set(key, L); return L;
  }
  MX.SZ.cas = d => [WD(d), Math.max(200, Math.ceil(lay(d).h))]; MX.kinds.cas = { label: 'جبر خطوة بخطوة' };
  MX.R.cas = function (c, s) {
    const d = s.d || {}, [x0, y0, x1, y1] = fr(s.p), W = x1 - x0, Hh = y1 - y0, L = lay(d), W0 = WD(d), k = Math.min(W / W0, Hh / L.h), hr = d.tk || (d.hr && d.ms !== 'me'), rt = MX.nt === 'ar', r = work(d), last = L.L.length - 1;
    c.save(); c.translate(x0, y0); c.fillStyle = '#fff'; c.strokeStyle = '#d5dbea'; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(0, 0, W, Hh, 18) : c.rect(0, 0, W, Hh); c.fill(); c.stroke(); c.clip(); c.translate((W - W0 * k) / 2, 0); c.scale(k, k);
    c.fillStyle = '#f5f0fd'; c.fillRect(-W, 0, W0 + 2 * W, 54); c.fillStyle = '#5a2ea6'; c.font = `800 23px ${SANS}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(d.ms === 'me' ? 'حل بخطواتك' : NAME[r.kind === 'eq' || r.k === 'eq' ? (r.kind === 'ineq' ? 'ineq' : 'eq') : r.kind] || 'خطوة بخطوة', W0 - 28, 28);
    if (!r.err && d.ms !== 'me') { c.textAlign = 'left'; c.font = `700 18px ${SANS}`; c.fillStyle = '#7a859c'; c.fillText(MX.dig(`${last + 1} / ${r.steps.length}`), 28, 28) }
    const nx = 380, ax = hr ? W0 / 2 : nx + 20 + (W0 - 70 - nx - 20) / 2;
    L.L.forEach((q, i) => {
      const bg = q.k === 'ans' ? '#e6f7ec' : q.k === 'bad' || q.k === 'err' ? '#fdecea' : q.k === 'good' ? '#f3fbf6' : i === last && i && d.ms !== 'me' ? '#fff8e3' : ''; if (bg) { c.fillStyle = bg; c.beginPath(); c.roundRect ? c.roundRect(14, q.y + 3, W0 - 28, q.h - 6, 12) : c.rect(14, q.y + 3, W0 - 28, q.h - 6); c.fill() }
      else if (i) { c.strokeStyle = '#eef1f7'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(28, q.y); c.lineTo(W0 - 28, q.y); c.stroke() }
      const cy = q.y + q.h / 2, ic = q.k === 'good' || q.k === 'ans' || q.k === 'ok' ? '✓' : q.k === 'bad' || q.k === 'err' ? '✕' : i ? MX.dig(String(i)) : '';
      if (ic) { c.fillStyle = q.k === 'bad' || q.k === 'err' ? '#d63a2f' : ic === '✓' ? '#1f9d55' : '#ece4fa'; c.beginPath(); c.arc(W0 - 42, cy, 15, 0, TAU); c.fill(); c.fillStyle = ic === '✓' || ic === '✕' ? '#fff' : '#5a2ea6'; c.font = `800 17px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'ltr'; c.fillText(ic, W0 - 42, cy + 1) }
      if (q.s) {
        const m = q.s.split(REL), one = m.length === 3 && !/ أو | , |^sys/.test(q.s), col = q.k === 'ans' ? '#12703c' : q.k === 'bad' ? '#a32b22' : '#17213b'; let x = ax - q.b.w / 2;
        if (one) { const a = MX.fmSize(m[0] + ' ', q.z).w + q.z * .55, lo = hr ? 60 : nx + 14, hi = W0 - 74; x = Math.max(lo, Math.min(hi - q.b.w, rt ? ax - (q.b.w - a) : ax - a)) }
        c.fillStyle = c.strokeStyle = col; MX.fmDraw(c, q.s, x, q.un ? q.y + 10 : cy - q.b.h / 2, q.z);
        if (q.un) drawRich(c, q.n, 0, q.y + q.b.h + 14, q.nz, '#47396b', W0 / 2 - 14); else if (q.n) { const g = q.k === 'src' ? '#7a859c' : q.k === 'bad' ? '#a32b22' : '#47396b'; drawRich(c, q.n, nx - 16, cy - q.n.h / 2, q.nz, g) }
      } else if (q.n) drawRich(c, q.n, 0, cy - q.n.h / 2, q.nz, q.k === 'err' || q.k === 'bad' ? '#a32b22' : q.k === 'end' ? '#12703c' : '#44506a', W0 / 2 - 14);
    });
    c.restore();
  };
  /* the frame grows with the steps and stays on the board */
  function fit(o, d) {
    const f = fr(o.p), w = f[2] - f[0], k = w / WD(d), need = MX.withObj(Object.assign({}, o, { d }), () => lay(d).h) * k, B = typeof H === 'number' ? H : 1000; let y = f[1]; const h = Math.min(need, B - 16); if (y + h > B - 8) y = Math.max(8, B - 8 - h); return [f[0], y, f[2], y + h];
  }
  const upd = (A, patch) => { const o = A.get(), d = Object.assign({}, o.d || {}, patch); A.replace(Object.assign({}, o, { d, p: fit(o, d) })) };

  /* ---------- examples ---------- */
  const EX = [['حساب وكسور', [['3 + 4 * 2'], ['(12 - 4) * 3 + 6 ÷ 2'], ['2/3 + 1/4'], ['2 1/3 + 1 1/2'], ['3/4 ÷ 2/5'], ['12.5 + 3 * 0.4']]],
    ['معادلات ومتباينات', [['2x + 3 = 11'], ['3(x - 2) = 5x + 4'], ['(x + 1)/2 + x/3 = 5'], ['5 - 2x > 11'], ['|x - 3| = 5'], ['x + y = 5 ; x - y = 1'], ['3/x = 6']]],
    ['تربيعية وتحليل', [['x^2 - 5x + 6 = 0'], ['6x^2 + x - 2 = 0'], ['x^2 + 2x - 5 = 0'], ['x^2 - 5x + 6 >= 0'], ['x^2 + 7x + 12', 'fac'], ['4x^2 - 25', 'fac'], ['3x^3 - 12x', 'fac'], ['360', 'fac'], ['(x^2 - 9)/(x - 3)']]],
    ['ثانوي', [['x^3 - 6x^2 + 11x - 6 = 0'], ['sqrt(x + 1) = x - 5'], ['x^3 - 4x^2 + 5', 'der'], ['x^2 sin(x)', 'der'], ['(2x + 1)^5', 'der'], ['3x^2 + 4x - 5', 'int'], ['x^2', 'int', '0', '3']]]];
  /* one line typed by the solver → checked and added; returns the verdict */
  function addLine(A, line) {
    const o = A.get(), d = o.d || {}; line = String(line || '').replace(/"/g, ' ').trim(); if (!line) return null; let v; try { v = ALG.check(d.src, d.op || '', { me: d.me, lo: d.lo, hi: d.hi }, line) } catch (e) { say(/[؀-ۿ]/.test(e.message) ? e.message : 'لم أفهم هذا السطر، راجع كتابته', true); return null }
    const show = MX.norm(MX.unAr(line.replace(/÷/g, '§').replace(/أو|\bor\b/g, '@'))).replace(/§/g, ' ÷ ').replace(/\s*@\s*/g, ' " أو " ').replace(/\s*,\s*/g, ' , ').replace(/\s*(<=|>=|!=|=|<|>)\s*/g, ' $1 ').replace(/([^\s(^*/+\-=<>])\s*([+\-])\s*/g, '$1 $2 ').replace(/\s+/g, ' ').trim();
    const my = (d.my || []).filter((m, i, L) => m.ok || i < L.length - 1).concat({ s: show, ok: v.ok ? 1 : 0, done: v.done ? 1 : 0, w: v.why || '' }).slice(-14); upd(A, { my, bad: (d.bad || 0) + (v.ok ? 0 : 1) }); return v;
  }
  MX.CAS = { work, addLine, fit, EX };

  LIVE.cas = {
    prep(o) { o.d = Object.assign({ src: '2x + 3 = 11', n: 1 }, o.d || {}) },
    fixed: 0, uniform: 1, start: P => MX.hand.field('src'), tapFirst: (o, x, y, w, h) => y > 54 * (w / W0) + 74 * (w / W0),
    tap(o, x, y, w, h, A) { if (y > 54 * (w / W0)) LIVE.cas.act('nx', o, A) },
    input(k, v, o, A) {
      const d = o.d || {}; if (k === 'src') { v = clean(v); if (!v || v === d.src) return; const op = /[=<>]/.test(v) ? '' : d.op || ''; return upd(A, { src: v, op, n: 1, my: [], me: 'auto' }) }
      if (k === 'lo' || k === 'hi') return upd(A, { [k]: clean(v), n: 1 });
    },
    act(a, o, A, b) {
      const d = o.d || {}, r = work(d), n = shown(d), t = r.steps.length;
      if (a === 'nx') return n < t ? upd(A, { n: n + 1 }) : say('اكتمل الحل'); if (a === 'bk') return n > 1 && upd(A, { n: n - 1 }); if (a === 'al') return upd(A, { n: t }); if (a === 'n0') return upd(A, { n: 1 }); if (a === 'hr') return upd(A, { hr: d.hr ? 0 : 1 });
      if (a.startsWith('ms:')) return upd(A, { ms: a.slice(3), my: d.my || [] }); if (a.startsWith('op:')) return upd(A, { op: a.slice(3), n: 1, my: [] }); if (a.startsWith('me:')) return upd(A, { me: a.slice(3), n: 1 });
      if (a.startsWith('ex:')) { const [i, j] = a.slice(3).split('.'), x = EX[i][1][j]; return upd(A, { src: x[0], op: x[1] || '', lo: x[2] || '', hi: x[3] || '', n: 1, my: [], me: 'auto' }) }
      if (a === 'gr') return graph(d, r, A); if (a === 'nl') return line(r, A); if (a === 'ba') { const q = balOf(d); return jump(A, { k: 'bal', d: { q, l: side(q.lx, q.ln), r: side(q.rx, q.rn), t: 'eq' } }) }
    }
  };
  const ALG_show = s => s.includes(';') ? `sys(${s.split(';').map(x => x.trim()).join(', ')})` : s.replace(/^\|(.*)\| /, 'abs($1) ');
  const clean = v => String(v || '').replace(/[؛\n]+/g, ' ; ').replace(/\s+/g, ' ').trim();
  const html = (A, t) => MX.liveH.esc(t).replace(/\{([^{}]*)\}/g, (m, f) => A.fm(f.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), 18)); MX.CAS.html = html;
  /* the reason of the next worked step, matched to how far the solver has come */
  function hintOf(d) { const r = work(d), S = r.steps.filter(s => s.k !== 'ok' && s.k !== 'src'), my = (d.my || []).filter(m => m.ok), nrm = s => String(s).replace(/[\s()*]/g, ''); let i = -1; my.forEach(m => { const j = S.findIndex(s => nrm(s.s) === nrm(m.s)); if (j > i) i = j }); if (i < 0) i = Math.min(my.length, S.length) - 1; const s = S[i + 1] || S[S.length - 1]; return s ? s.r : 'أكمل حتى تصل إلى أبسط صورة' }
  MX.CAS.hintOf = hintOf;
  const side = (x, n) => (x ? (x === 1 ? '' : x) + 'x' : '') + (n || !x ? (x ? (n < 0 ? ' - ' + -n : ' + ' + n) : n) : '');
  function balOf(d) {                               // ax + b = cx + d with small whole numbers can go on the balance
    const m = String(d.src || '').match(/^\s*(\d?)\s*x\s*(?:\+\s*(\d+))?\s*=\s*(?:(\d?)\s*x\s*\+?)?\s*(\d*)\s*$/); if (!m) return null; const lx = +(m[1] || 1), ln = +(m[2] || 0), rx = /=\s*\d?\s*x/.test(d.src) ? +(m[3] || 1) : 0, rn = +(m[4] || 0); const xv = (rn - ln) / (lx - rx); return lx <= 6 && rx <= 6 && ln <= 14 && rn <= 24 && xv > 0 && xv < 13 && xv === Math.floor(xv) ? { xv, lx, ln, rx, rn } : null;
  }
  const jump = (A, n) => { const o = A.get(), f = fr(o.p); A.replace(Object.assign({}, o, { p: [f[0], 12, f[2], 12 + f[3] - f[1]] })); return MX.insert(n) };
  function graph(d, r, A) {
    const E = s => MX.ALG.st(MX.ALG.parse(s)); let F = [], xs = [0], ys = [0], v = r.v || 'x'; const y0 = s => { try { return MX.compile(s).f(0, 0, {}) } catch (e) { return 0 } }, at = (s, x) => { try { return MX.compile(s).f(x, 0, {}) } catch (e) { return NaN } };
    if (r.kind === 'sys') { F = r.src.slice(); if (r.sol.t === 'pt') { xs.push(r.sol.x); ys.push(r.sol.y) } } else if (r.kind === 'der') { F = ['y=' + E(d.src.replace(/^\s*[^=]*=/, '')), 'y=' + r.ans]; [-2, -1, 1, 2].forEach(x => ys.push(at(F[0].slice(2), x))) }
    else if (r.k === 'eq') { const e = MX.ALG.split(d.src), re = s => v === 'x' ? s : s.replace(new RegExp(v, 'g'), 'x'), a = re(E(e.L)), b = re(E(e.R)); F = ['y=' + a, 'y=' + b]; const S = r.sol.t === 'set' ? r.sol.x : r.sol.t === 'ray' ? [r.sol.x] : r.sol.t === 'iv' ? r.sol.iv.flat().filter(isFinite) : []; S.forEach(x => { xs.push(x); ys.push(at(b, x)) }) } else F = ['y=' + E(d.src)];
    ys = ys.filter(isFinite); const rg = L => { let a = Math.min(...L), b = Math.max(...L), m = Math.max(3, (b - a) * .45); a = Math.floor(a - m); b = Math.ceil(b + m); return [a, b] }, X = rg(xs), Y = rg(ys); if (X[1] - X[0] < 10) { X[0] -= 2; X[1] += 2 }
    jump(A, { k: 'graph', d: { fns: F.map((e, i) => ({ e, c: ['#2f5bd3', '#e0242f'][i] })), xmin: X[0], xmax: X[1], ymin: Y[0], ymax: Y[1] } });
  }
  function line(r, A) {
    const s = r.sol, P = s.t === 'set' ? s.x : s.t === 'ray' ? [s.x] : s.iv.flat().filter(isFinite), lo = Math.min(...P, 0), hi = Math.max(...P, 0), sp = Math.max(4, hi - lo), st = sp > 60 ? 20 : sp > 30 ? 10 : sp > 14 ? 5 : sp > 8 ? 2 : 1, a = Math.floor((lo - sp * .3) / st) * st, b = Math.ceil((hi + sp * .3) / st) * st, rd = x => Math.round(x * 1000) / 1000, d = { a, b, st };
    if (s.t === 'set') d.pts = P.map(v => ({ v: rd(v), sv: 1 })); else { const I = s.t === 'ray' ? [s.op[0] === '<' ? [-Infinity, s.x] : [s.x, Infinity]] : s.iv, inc = s.t === 'ray' ? s.op.length === 2 : s.inc; d.ints = I.filter(q => q[0] !== q[1]).map(([p, q]) => { const o = {}; if (isFinite(p)) { o.a = rd(p); if (!inc) o.oa = 1 } if (isFinite(q)) { o.b = rd(q); if (!inc) o.ob = 1 } return o }) }
    jump(A, { k: 'nl', d, p: null });
  }

  MX.CAS.balOf = balOf; MX.CAS.show = ALG_show;
  MX.FIELD.cas = (o, w, h) => { const k = w / WD(o.d), L = lay(o.d).L[0]; return [{ id: 'src', x: 20 * k, y: (L ? L.y : 74) * k, w: w - 40 * k, h: Math.max(60, L ? L.h : 60) * k, v: o.d.src || '', math: 1, raw: 1, set: (v, A) => LIVE.cas.input('src', v, A.get(), A) }] };
  MX.BAR.cas = function (o, A) {
    const B = MX.B, d = o.d || {}, r = work(d), k = r.k || 'eq', n = shown(d), t = r.steps.length, quad = r.kind === 'eq' && r.steps.some(s => /\^2/.test(s.s)), sol = r.sol && r.sol.t !== 'none' && r.sol.t !== 'all';
    return B.b('✎', 'المسألة', '~field:src') + B.pop('☰', 'أمثلة', 'ex', EX.map(([g, L], i) => B.hd(g) + B.rw(...L.map((x, j) => B.pk(A.fm((x[1] === 'int' ? 'int ' : '') + ALG_show(x[0]), 18) + (x[1] === 'fac' ? ' حلّل' : x[1] === 'der' ? ' اشتق' : ''), `ex:${i}.${j}`)))).join('')) + (k === 'expr' ? B.sg('المطلوب', [['op:', 'بسّط', ''], ['op:fac', 'حلّل', 'fac'], ['op:der', 'مشتقة', 'der'], ['op:int', 'تكامل', 'int']], d.op || '') : k === 'num' ? B.sg('المطلوب', [['op:', 'احسب', ''], ['op:fac', 'عوامل أولية', 'fac']], d.op || '') : '') + (quad ? B.sg('الطريقة', [['me:auto', 'تلقائي', 'auto'], ['me:fac', 'تحليل', 'fac'], ['me:gen', 'القانون العام', 'gen'], ['me:sq', 'إكمال المربع', 'sq']], d.me || 'auto') : '') + B.sp
      + B.b('➜', 'السابقة', 'bk', { off: n < 2 }) + B.b('←', 'الخطوة التالية', 'nx', { go: 1, off: n >= t }) + (n < t ? B.b('⇊', 'كل الخطوات', 'al') : B.b('↺', 'من الأول', 'n0', { off: t < 2 })) + B.b('؟', 'الأسباب', 'hr', { on: !d.hr })
      + (r.err ? '' : (/^(eq|ineq|der|sys)$/.test(r.kind) || (k === 'expr' && !d.op) ? B.b('⌒', 'ارسمها', 'gr') : '') + ((r.kind === 'ineq' || r.kind === 'eq') && sol ? B.b('↔', 'خط الأعداد', 'nl') : '') + (balOf(d) ? B.b('⚖', 'الميزان', 'ba') : ''));
  };
  MX.SAMPLE = Object.assign(MX.SAMPLE || {}, { cas: { make: () => ({ k: 'cas', d: { src: '2x + 3 = 11', n: 1 } }), pic: () => ({ k: 'tb', d: { r: 3, c: 1, hr: 0, cells: [['2x + 3 = 11'], ['2x = 8'], ['x = 4']] }, p: [0, 0, 330, 210] }) } });
})(window);

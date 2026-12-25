/* BoardPlus: what each math tool can do. Every tool is one object on the board; a change goes through the board's commit /
   sink / history, so all students see it at once and undo / redo work like any stroke.
   LIVE[kind]: act (a button), slide (a slider), input (typed text), tap / knobs / grab / surface (touching the tool itself).
   The hands and the bar are in mx-hand.js, the buttons of each tool in mx-bars.js. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || MX.LIVE) return;
  const LIVE = MX.LIVE = {}; MX.BAR = {}; MX.FIELD = {};
  const $ = (s, r) => (r || document).querySelector(s);
  const say = (m, red) => { try { toast(m, red) } catch (e) { } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BW = () => (typeof W !== 'undefined' ? W : 1600), BH = () => (typeof H !== 'undefined' ? H : 900);
  const fr = p => [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])];
  const rnd = n => Math.floor(Math.random() * n);

  /* ---------- writing ---------- */
  const HT = (board, id) => !!(MX.hand && MX.hand.touch(board, id));        // the picked-up tool repaints itself
  function put(board, id, o) { board.map.set(id, o); if (!HT(board, id)) board.mark(board.target); board.sink.write(id, o) }
  const KT = new Map(); function keep(id) { try { ACTIVE.add(id); clearTimeout(KT.get(id)); KT.set(id, setTimeout(() => { KT.delete(id); ACTIVE.delete(id) }, 900)) } catch (e) { } }
  MX.liveKeep = keep;
  function api(board, id, who) {
    const lift = () => { if (!(MX.hand && MX.hand.is(board, id))) MX.lift(board.map, id) }, show = () => { if (!HT(board, id)) board.mark(board.target) };
    const A = {
      board, id, who,
      get: () => board.map.get(id),
      dig: s => { const o = A.get() || {}, dg = o.dg || MX.digits; return MX.digOf(s, dg) },
      sy: t => MX.sy(t, (A.get() || {}).nt),
      fm: (t, z, c) => { const o = A.get() || {}; return MX.fmImg(t, { z, c, nt: o.nt, dg: o.dg || MX.digits }) },
      replace(nv, silent) {                       // a new version of the object, undoable
        const before = board.map.get(id); if (!before) return; keep(id); put(board, id, nv);
        if (!silent) board.record({ undo: () => put(board, id, before), redo: () => put(board, id, nv) });
      },
      set(patch, top) { const o = A.get(); if (!o) return; A.replace(Object.assign({}, o, top || {}, { d: Object.assign({}, o.d || {}, patch) })) },
      setLive(patch, top) {                       // while a hand moves: show + send (throttled), no history yet
        const o = A.get(); if (!o) return; if (!A.base) { A.base = o; lift() } const nv = Object.assign({}, o, top || {}, { d: Object.assign({}, o.d || {}, patch) });
        board.map.set(id, nv); show(); keep(id); const now = performance.now(); clearTimeout(A.lt); if (!(now - (A.sent || 0) < 110)) { A.sent = now; board.sink.write(id, nv) } else A.lt = setTimeout(() => { A.sent = performance.now(); const c = board.map.get(id); if (A.base && c) board.sink.write(id, c) }, 120);
      },
      endLive() { const before = A.base, nv = A.get(); A.base = null; clearTimeout(A.lt); MX.drop(board.map, id); if (!before || !nv) return; put(board, id, nv); if (before !== nv) board.record({ undo: () => put(board, id, before), redo: () => put(board, id, nv) }) },
      cancelLive() { const b = A.base; A.base = null; clearTimeout(A.lt); MX.drop(board.map, id); if (b) put(board, id, b) },          // a preview that never became a change
      grow(w, h) {                                // make the frame at least w × h (keeps the top-left corner)
        const o = A.get(); if (!o || !o.p) return null; const f = fr(o.p); if (f[2] - f[0] >= w && f[3] - f[1] >= h) return null; const nw = Math.max(w, f[2] - f[0]), nh = Math.max(h, f[3] - f[1]);
        const x = clamp(f[0], Math.min(8, BW() - nw - 8), Math.max(8, BW() - nw - 8)), y = clamp(f[1], Math.min(8, BH() - nh - 8), Math.max(8, BH() - nh - 8)); return [x, y, x + nw, y + nh];
      },
      /* a short animation: frames are shown locally and sent every ~140 ms, only the end result goes into the history */
      anim(ms, frameOf, done) {
        if (A.busy && A.stopAnim) A.stopAnim();
        const o0 = A.get(); if (!o0) return; const t0 = performance.now(); let sent = 0, off = false; A.busy = true; keep(id); lift();
        A.stopAnim = () => {                      // a button, a drag or delete while it plays: back to where it started, at once
          if (off) return; off = true; A.busy = false; A.stopAnim = null;
          if (board.map.has(id)) { board.map.set(id, o0); show(); board.sink.write(id, o0) } MX.drop(board.map, id);
        };
        const step = now => {
          if (off) return; const t = Math.min(1, (now - t0) / ms), o = A.get(); if (!o) { off = true; A.busy = false; A.stopAnim = null; MX.drop(board.map, id); return }
          if (t < 1) { const f = frameOf(t, o0); board.map.set(id, f); show(); if (now - sent > 140) { sent = now; keep(id); board.sink.write(id, f) } requestAnimationFrame(step) }
          else { off = true; board.map.set(id, o0); A.busy = false; A.stopAnim = null; MX.drop(board.map, id); done() }
        };
        requestAnimationFrame(step);
      }
    };
    return A;
  }
  MX.liveApi = api;

  /* =====================================================================  helpers for panels  */
  const btn = (a, t, cls, tip) => `<button data-l="${a}" class="${cls || ''}"${tip ? ` title="${esc(tip)}"` : ''}>${t}</button>`;
  const row = (label, inner) => `<div class="mxlr">${label ? `<span class="mxll">${label}</span>` : ''}<div class="mxlc">${inner}</div></div>`;
  const seg = (items, cur) => `<span class="mxlseg">${items.map(([a, t, v]) => `<button data-l="${a}" class="${v === cur ? 'on' : ''}">${t}</button>`).join('')}</span>`;
  const frac = (a, b, A) => { const g = (x, y) => y ? g(y, x % y) : x, q = g(a, b) || 1; return A.dig((a / q) + '/' + (b / q)) };
  const pct = (v, A) => A.dig((Math.round(v * 1000) / 10) + '%');
  MX.liveH = { btn, row, seg, frac, pct, esc };

  /* =====================================================================  PROBABILITY: dice, coins, spinner  */
  const FACE = () => String(1 + rnd(6)), COIN = () => (Math.random() < .5 ? 'شعار' : 'كتابة');
  function trial(d) {                           // one random trial → the new shown values
    const k = d.kind || 'dice', vals = d.vals && d.vals.length ? d.vals : ['1'];
    if (k === 'spin') { const n = vals.length, i = rnd(n); return { at: Math.round((i + .15 + Math.random() * .7) * 360 / n) } }
    return { vals: vals.map(() => k === 'coin' ? COIN() : FACE()) };
  }
  function addTo(st, key, n) { const c = Object.assign({}, st.c); c[key] = (c[key] || 0) + (n || 1); return { c, n: st.n + (n || 1) } }
  LIVE.prob = {
    prep(o) { o.d = Object.assign({ kind: 'dice', vals: ['1'] }, o.d || {}, { live: 1 }); delete o.p },   // frame sized by SZ with the chart
    act(a, o, A) {
      const d = o.d || {}, k = d.kind || 'dice';
      if (a.startsWith('pk:')) { const nk = a.slice(3); if (nk === k) return; const vals = nk === 'spin' ? ['1', '2', '3', '4'] : nk === 'coin' ? ['شعار'] : ['1']; const g = A.grow(...(MX.SZ.prob({ kind: nk, vals, live: 1 }))); return A.set({ kind: nk, vals, st: null, at: 30, live: 1 }, g ? { p: g } : null) }
      if (a.startsWith('pn:')) {
        const vals = (d.vals || ['1']).slice(), dn = +a.slice(3);
        if (k === 'spin') { const n = clamp(vals.length + dn, 2, 12), num = vals.every(v => /^\d+$/.test(v)); return A.set({ vals: num || n > vals.length ? Array.from({ length: n }, (_, i) => String(i + 1)) : vals.slice(0, n), st: null }) }
        const n = clamp(vals.length + dn, 1, 4); if (n === vals.length) return say(dn > 0 ? 'الحد الأقصى ٤' : 'واحد على الأقل');
        const nv = Array.from({ length: n }, (_, i) => vals[i] || (k === 'coin' ? 'شعار' : '1')), g = A.grow(...(MX.SZ.prob({ kind: k, vals: nv, live: 1 })));
        return A.set({ vals: nv, st: null }, g ? { p: g } : null);
      }
      if (a === 'th') return A.set({ th: d.th === false ? true : false });
      if (a === 'reset') return A.set({ st: null });
      if (a.startsWith('go:')) {
        const N = +a.slice(3), g = A.grow(...(MX.SZ.prob(Object.assign({}, d, { live: 1 })))); let st = d.st || { c: {}, n: 0 };
        if (N === 1) {                            // animated single trial
          const res = trial(d), end = Object.assign({}, d, res, { live: 1 });
          A.anim(k === 'spin' ? 1500 : 700, (t, o0) => {
            const f = Object.assign({}, o0, g ? { p: g } : {}), dd = Object.assign({}, o0.d, { live: 1 });
            if (k === 'spin') { const from = o0.d.at || 0, to = res.at + 360 * 4, e = 1 - Math.pow(1 - t, 3); dd.at = Math.round(from + (to - from) * e) % 360 } else { Object.assign(dd, trial(d)); dd.spin = 1 + rnd(9) }
            f.d = dd; return f;
          }, () => { st = addTo(st, MX.probKey(end), 1); delete end.spin; A.set(Object.assign(end, { st }), g ? { p: g } : null) });
          return;
        }
        const c = Object.assign({}, st.c); let last = null;
        for (let i = 0; i < N; i++) { last = trial(d); const key = MX.probKey(Object.assign({}, d, last)); c[key] = (c[key] || 0) + 1 }
        return A.set(Object.assign({}, last, { st: { c, n: st.n + N }, live: 1 }), g ? { p: g } : null);
      }
    }
  };

  /* =====================================================================  CLOCK  */
  const hm = d => [d.h == null ? 3 : d.h, d.m == null ? 0 : d.m];
  const norm = (h, m) => { let t = ((h * 60 + m) % 720 + 720) % 720; return { h: Math.floor(t / 60) || 12, m: t % 60 } };
  LIVE.clock = {
    tapHint: 'المس الساعة لتحريك عقرب الدقائق',
    act(a, o, A) {
      const d = o.d || {}, [h, m] = hm(d);
      if (a.startsWith('cl:')) return A.set(norm(h, m + +a.slice(3)));
      if (a === 'rand') return A.set({ h: 1 + rnd(12), m: rnd(12) * 5 });
      if (a === 'dig') { const g = !d.digital ? A.grow(330, 400) : null; return A.set({ digital: !d.digital }, g ? { p: g } : null) }
      if (a === 'run') { const t0 = h * 60 + m; A.anim(4000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, norm(0, t0 + Math.round(60 * t))) }), () => A.set(norm(0, t0 + 60))) }
    },
    tap(o, x, y, w, hgt, A) {
      const d = o.d || {}, R0 = Math.min(w, hgt - (d.digital ? 70 : 0)) / 2 - 10, cx = w / 2, cy = R0 + 10;
      if (Math.hypot(x - cx, y - cy) > R0 + 20) return;
      let ang = Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90; ang = (ang + 360) % 360; const mm = Math.round(ang / 6) % 60, [h, m] = hm(d);
      let hh = h; if (m >= 45 && mm < 15) hh = h + 1; else if (m < 15 && mm >= 45) hh = h - 1;   // passing 12 moves the hour
      A.set(norm(hh, mm));
    }
  };

  /* =====================================================================  HUNDRED CHART  */
  const isP = v => { if (v < 2) return false; for (let q = 2; q * q <= v; q++) if (v % q === 0) return false; return true };
  LIVE.hund = {
    tapHint: 'المس أي عدد لتلوينه',
    act(a, o, A) {
      const d = o.d || {};
      if (a.startsWith('mu:')) return A.set({ n: clamp((d.n > 1 ? d.n : 1) + +a.slice(3), 1, 50) });
      if (a.startsWith('fr:')) return A.set({ from: +a.slice(3), mk: [] });
      if (a.startsWith('hl:')) return A.set({ hl: 0 });
      if (a === 'sq') return A.set({ sq: !d.sq });
      if (a === 'pr') return A.set({ pr: !d.pr });
      if (a === 'clr') return A.set({ mk: [], n: 0, upto: 0 });
      if (a === 'rnd') { const from = d.from == null ? 1 : d.from, v = from + rnd(100); return A.set({ mk: [v] }) }
    },
    tap(o, x, y, w, h, A) {
      const d = o.d || {};
      if (d.kind === 'mul') { const N = clamp(d.n || 10, 2, 15), i = Math.floor((x - 10) / ((w - 20) / (N + 1))), j = Math.floor((y - 10) / ((h - 20) / (N + 1))); const v = i <= 0 ? j : i; if (v > 0 && v <= N) A.set({ hl: d.hl === v ? 0 : v }); return }
      const i = Math.floor((x - 10) / ((w - 20) / 10)), j = Math.floor((y - 10) / ((h - 20) / 10)); if (i < 0 || i > 9 || j < 0 || j > 9) return;
      const v = (d.from == null ? 1 : d.from) + j * 10 + i, mk = (d.mk || []).slice(), at = mk.indexOf(v); if (at >= 0) mk.splice(at, 1); else mk.push(v);
      A.set({ mk });
    }
  };
  void isP;

  /* =====================================================================  PLACE VALUE  */
  LIVE.pv = {
    act(a, o, A) {
      const d = o.d || {}, t = String(d.num || '0'), dec = (t.split('.')[1] || '').length, v = +t || 0;
      const fix = x => { const s = (Math.round(x * 1e6) / 1e6).toFixed(Math.min(6, Math.max(0, dec))); return String(Math.max(0, +s) === 0 ? '0' : s).replace(/^-/, '') };
      if (a.startsWith('pv:')) return A.set({ num: fix(v + +a.slice(3)) });
      if (a === 'rnd') { const n = Math.max(3, t.split('.')[0].length); return A.set({ num: String(Math.pow(10, n - 1) + rnd(9 * Math.pow(10, n - 1))) }) }
      if (a === 'x10') return A.set({ num: String(Math.round(v * 10 * 1e6) / 1e6) });
      if (a === 'd10') return A.set({ num: String(Math.round(v / 10 * 1e6) / 1e6) });
      if (a === 'exp') return A.set({ exp: !d.exp });
      if (a === 'bk') { const o0 = A.get(), f = fr(o0.p), need = d.bk ? null : (f[3] - f[1]) + 170; return A.set({ bk: !d.bk }, need ? { p: [f[0], f[1], f[2], f[1] + need] } : { p: [f[0], f[1], f[2], f[3] - 170 > f[1] + 120 ? f[3] - 170 : f[3]] }) }
    },
    input(k, val, o, A) { const t = String(val).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫,]/g, '.').replace(/[^\d.]/g, ''); if (t && isFinite(+t)) A.set({ num: t }); else say('اكتب عددًا صحيحًا أو عشريًا', true) }
  };


  const rng = (key, v, a, b, st, label) => `<label class="mxlsl"><span>${label}</span><input type="range" dir="ltr" data-rg="${key}" min="${a}" max="${b}" step="${st}" value="${v}"><output>${esc(P ? P.A.dig(v) : v)}</output></label>`;
  const num = (v, d) => { if (v == null || v === '') return d; const n = +String(v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫]/g, '.'); return isFinite(n) ? n : d };

  /* =====================================================================  FRACTION MODELS  */
  LIVE.fr = {
    act(a, o, A) {
      const d = o.d || {}, kind = d.kind || 'pie', mx = kind === 'set' ? 40 : 24, n = clamp(d.n | 0 || 4, 1, mx), k = clamp(d.k | 0, 0, n);
      if (a.startsWith('fk:')) return A.set({ kind: a.slice(3) });
      const kk = Array.isArray(d.sel) ? d.sel.length : k;
      if (a.startsWith('fn:')) { const nn = clamp(n + +a.slice(3), 1, mx); return A.set({ n: nn, k: Math.min(kk, nn), sel: null }) }
      if (a.startsWith('fkk:')) return A.set({ k: clamp(kk + +a.slice(4), 0, n), sel: null });
      if (a === 'eq2') { if (n * 2 > mx) return say('عدد الأجزاء كبير جدًا'); return A.set({ n: n * 2, k: kk * 2, sel: null }) }
      if (a === 'simp') { const g = (x, y) => y ? g(y, x % y) : x, q = g(kk, n) || 1; if (q === 1) return say('الكسر في أبسط صورة'); return A.set({ n: n / q, k: kk / q, sel: null }) }
      if (a === 'rnd') { const nn = 2 + rnd(Math.min(10, mx - 1)); return A.set({ n: nn, k: 1 + rnd(nn), sel: null }) }
      if (a === 'ord') return A.set({ sel: null, k: kk });
    }
  };

  /* =====================================================================  NUMBER LINE  */
  const nlRange = d => { let a = num(d.a, 0), b = num(d.b, 10); if (!(b > a)) b = a + 1; const den = Math.max(1, d.den | 0 || 4); let st = num(d.st, d.mode === 'frac' ? 1 / den : 1); if (!(st > 0)) st = 1; return { a, b, st, fine: st / (Math.max(0, d.sub | 0) + 1) } };
  LIVE.nl = {
    tapHint: 'المس الخط لوضع نقطة',
    act(a, o, A) {
      const d = o.d || {}, r = nlRange(d), J = (d.jumps || []).slice();
      if (a.startsWith('jp:')) { const L = num(d.jst, r.st) * +a.slice(3), from = J.length ? +J[J.length - 1].b : r.a, to = Math.round((from + L) * 1e6) / 1e6; if (to < r.a - 1e-9 || to > r.b + 1e-9) return say('القفزة تخرج عن خط الأعداد'); J.push({ a: from, b: to, l: (L > 0 ? '+' : '') + MX.fmt(L), dn: L < 0 ? 1 : 0 }); return A.set({ jumps: J }) }
      if (a === 'ju') { if (!J.length) return; J.pop(); return A.set({ jumps: J }) }
      if (a === 'qz') { const hide = !(d.pts || []).some(p => p.sv === 2); return A.set({ pts: (d.pts || []).map(p => Object.assign({}, p, { sv: hide ? 2 : 1 })) }) }
      if (a === 'clr') return A.set({ jumps: [], pts: [] });
    },
    input(k, val, o, A) {
      const v = num(val, NaN); if (!isFinite(v)) return say('اكتب عددًا', true); const d = o.d || {};
      if (k === 'js') { if (!(v > 0)) return say('طول القفزة أكبر من صفر', true); return A.set({ jst: v }) }
      const r = nlRange(d), a = k === 'a' ? v : r.a, b = k === 'b' ? v : r.b; if (!(b > a)) return say('النهاية أكبر من البداية', true);
      if ((b - a) / r.st > 60) return A.set({ a, b, st: (function () { let s = 1; while ((b - a) / s > 20) s *= s === 1 || String(s)[0] === '5' ? 2 : 2.5; return s })(), jumps: [] });
      A.set({ a, b, jumps: [] });
    },
    tap(o, x, y, w, h, A) {
      const d = o.d || {}, r = nlRange(d), m = 46, v0 = r.a + (x - m) / (w - 2 * m) * (r.b - r.a); if (v0 < r.a - r.fine / 2 || v0 > r.b + r.fine / 2) return;
      const v = Math.round(Math.round((v0 - r.a) / r.fine) * r.fine * 1e6) / 1e6 + r.a, pts = (d.pts || []).slice(), at = pts.findIndex(p => Math.abs(p.v - v) < r.fine / 2);
      if (at >= 0) pts.splice(at, 1); else pts.push({ v: Math.round(v * 1e6) / 1e6, sv: 1 });
      A.set({ pts });
    }
  };

  /* =====================================================================  BALANCE (equations as a scale)  */
  const side = (x, n) => { const t = []; if (x) t.push((x === 1 ? '' : x === -1 ? '-' : x) + 'x'); if (n || !x) t.push(n < 0 && t.length ? '- ' + (-n) : (t.length ? '+ ' : '') + n); return t.join(' ') };
  LIVE.bal = {
    act(a, o, A) {
      const d = o.d || {}; let q = d.q ? Object.assign({}, d.q) : null;
      const out = q2 => { const bal = q2.lx * q2.xv + q2.ln, bar = q2.rx * q2.xv + q2.rn; return { q: q2, l: side(q2.lx, q2.ln), r: side(q2.rx, q2.rn) + (d.sx ? '' : ''), t: bal === bar ? 'eq' : bal > bar ? 'l' : 'r' } };
      if (a === 'new') { const xv = 1 + rnd(9), lx = 1 + rnd(3), ln = 1 + rnd(9); return A.set(out({ xv, lx, ln, rx: 0, rn: lx * xv + ln })) }
      if (a === 'show') { if (!q) return; const r = !d.sx; const o2 = out(q); return A.set(Object.assign(o2, { sx: r, r: o2.r + (r ? `   (x = ${q.xv})` : '') })) }
      if (!q) return;
      const [, op, v] = a.split(':'), n = +v;
      if (op === 'n') { q.ln += n; q.rn += n } else if (op === 'x') { q.lx += n; q.rx += n } else if (op === 'L') q.ln += n; else if (op === 'R') q.rn += n;
      else if (op === 'm') { q.lx *= n; q.ln *= n; q.rx *= n; q.rn *= n }
      else if (op === 'd') { const k = n || q.lx || 1; if ([q.lx, q.ln, q.rx, q.rn].some(t => t % k)) return say('القسمة لا تعطي أعدادًا صحيحة — جرّب خطوة أخرى'); q.lx /= k; q.ln /= k; q.rx /= k; q.rn /= k }
      A.set(Object.assign(out(q), { sx: false }));
    }
  };

  /* =====================================================================  AREA MODEL / FACTOR TREE  */
  LIVE.area = {
    act(a, o, A) {
      const d = o.d || {};
      if (a.startsWith('a:')) { const [, k, v] = a.split(':'); return A.set({ [k]: clamp(Math.abs(+d[k] || 0) + +v, 1, 9999) }) }
      if (a === 'rnd') return A.set({ a: 11 + rnd(89), b: 2 + rnd(98) });
      if (a === 'split') return A.set({ split: d.split === 0 ? 1 : 0 });
      if (a === 'tot') return A.set({ total: d.total === 0 ? 1 : 0 });
    }
  };
  LIVE.ft = {
    act(a, o, A) { const n = clamp(Math.round(+(o.d || {}).n) || 60, 2, 99999); if (a === 'rnd') return A.set({ n: [12, 18, 24, 30, 36, 40, 48, 54, 60, 72, 84, 90, 96, 100, 120, 144, 180, 210, 360][rnd(19)] }); if (a === 'n:x2') return A.set({ n: Math.min(99999, n * 2) }); if (a.startsWith('n:')) return A.set({ n: clamp(n + +a.slice(2), 2, 99999) }) },
    input(k, v, o, A) { const n = Math.round(num(v, 0)); if (n >= 2 && n <= 99999) A.set({ n }); else say('من ٢ إلى ٩٩٩٩٩', true) }
  };

  /* =====================================================================  UNIT CIRCLE / ANGLE  */
  LIVE.uc = {
    slide: (k, v) => ({ deg: v }),
    act(a, o, A) { if (a.startsWith('u:')) return A.set({ deg: +a.slice(2) }); if (a === 'run') { const d0 = +(o.d || {}).deg || 0; A.anim(5000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { deg: Math.round(d0 + 360 * t) % 360 }) }), () => A.set({ deg: d0 })) } }
  };
  LIVE.ag = {
    slide: (k, v) => ({ deg: v }),
    act(a, o, A) { if (a.startsWith('g:')) return A.set({ deg: +a.slice(2) }); if (a === 'rnd') return A.set({ deg: 5 * (2 + rnd(68)) }); if (a === 'run') { const d0 = num((o.d || {}).deg, 60); A.anim(5000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { deg: Math.max(1, Math.round(359 * t)) }) }), () => A.set({ deg: d0 })) } }
  };

  /* =====================================================================  GRAPHS: parameters as live sliders  */
  function gParams(d) { const set = new Set(); (d.fns || []).forEach(f => { try { const q = MX.parseEq(f.e, !!d.deg); (q.c.par || []).forEach(p => set.add(p)); if (q.bound) (q.bound.c.par || []).forEach(p => set.add(p)) } catch (e) { } }); return [...set].sort() }
  LIVE.graph = {
    slide: (k, v, o) => ({ par: Object.assign({}, (o.d || {}).par, { [k.slice(2)]: v }) }),
    act(a, o, A) {
      const d = o.d || {};
      if (a === 'add') return A.set({ fns: (d.fns || []).concat([{ e: 'y=a*x+1', c: MX.PAL[(d.fns || []).length % 6] }]) });
      if (a === 'p0') return A.set({ par: {} });
      if (a === 'zi' || a === 'zo') { const f = a === 'zi' ? .5 : 2, c = k => ((+d[k + 'min'] || -10) + (+d[k + 'max'] || 10)) / 2, h = k => ((+d[k + 'max'] || 10) - (+d[k + 'min'] || -10)) / 2 * f; return A.set({ xmin: c('x') - h('x'), xmax: c('x') + h('x'), ymin: c('y') - h('y'), ymax: c('y') + h('y') }) }
      if (a === 'anim') { const p = gParams(d)[0]; if (!p) return; const v0 = (d.par || {})[p] != null ? d.par[p] : 1; A.anim(5000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { par: Object.assign({}, o0.d.par, { [p]: Math.round((-5 + 10 * (t < .5 ? t * 2 : 2 - t * 2)) * 10) / 10 }) }) }), () => A.set({ par: Object.assign({}, d.par, { [p]: v0 }) })) }
    },
    input(k, v, o, A) { v = MX.unAr(v).replace(/×/g, '*'); const i = +k.slice(1), fns = ((o.d || {}).fns || []).map(f => Object.assign({}, f)); if (!fns[i]) return; if (!String(v).trim()) fns.splice(i, 1); else {
        const parts = String(v).split(/[;؛]/).map(x => x.trim()).filter(Boolean);       // «y=2x+1; y=-x+3»: one line per function
        for (const p of parts) { try { MX.parseEq(p, !!(o.d || {}).deg) } catch (e) { return say(parts.length > 1 ? 'الدالة «' + p + '» غير مفهومة' : 'المعادلة غير مفهومة', true) } }
        const COLS = ['#2f5bd3', '#e0457b', '#1f9d55', '#e07b16', '#7b3fc4', '#0e9fb0'], used = () => new Set(fns.map(f => f.c));
        fns[i].e = parts[0]; parts.slice(1).forEach((p, j) => { const c = COLS.find(c => !used().has(c)) || COLS[(fns.length + j) % COLS.length]; fns.splice(i + 1 + j, 0, { e: p, c }) });
      } A.set({ fns }) }
  };

  /* =====================================================================  TRANSFORMATIONS  */
  LIVE.tf = {
    slide: (k, v) => ({ [k]: v }),
    act(a, o, A) { const d = o.d || {}; if (a.startsWith('t:')) { const t = a.slice(2); return A.set({ type: t, a: t === 'rot' ? 90 : t === 'dil' ? 2 : 3, b: 2 }) } if (a === 'arr') return A.set({ arrows: d.arrows === 0 ? 1 : 0 }) }
  };

  /* =====================================================================  CHARTS: change the data with +/−  */
  LIVE.chart = {
    act(a, o, A) {
      const d = o.d || {};
      if (a.startsWith('ct:')) return A.set({ type: a.slice(3) });
      if (a.startsWith('cv:')) { const [, i, v] = a.split(':'), rows = (d.rows || []).map(r => r.slice()); if (!rows[+i]) return; rows[+i][1] = Math.max(0, (+rows[+i][1] || 0) + +v); return A.set({ rows }) }
    }
  };


  /* =====================================================================  SHAPES (GeoGebra-style corners) and SOLIDS  */
  const SOLID = { cube: [6, 12, 8, 'مكعب'], cuboid: [6, 12, 8, 'متوازي مستطيلات'], tprism: [5, 9, 6, 'منشور ثلاثي'], pyr: [5, 8, 5, 'هرم رباعي'], cyl: [3, 2, 0, 'أسطوانة'], cone: [2, 1, 1, 'مخروط'], sph: [1, 0, 0, 'كرة'] };
  const regular = n => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [Math.round((.5 + .36 * Math.cos(a)) * 1000) / 1000, Math.round((.52 + .36 * Math.sin(a)) * 1000) / 1000] });
  LIVE.sh = {
    tapHint: 'اسحب أي رأس لتغيير الشكل',
    tapOk: o => !!(MX.POLY && MX.POLY[(o.d || {}).s]),
    act(a, o, A) {
      const d = o.d || {};
      if (a.startsWith('so:')) return A.set({ s: a.slice(3) });
      if (a === 'r3') return A.set(d.r3 && !d.net ? { r3: null, net: 0 } : { r3: d.r3 || { x: 22, y: 32 }, net: 0 });
      if (a === 'net') return A.set({ net: d.net ? 0 : 1, r3: d.r3 || { x: 22, y: 32 } });
      if (a === 'vx') return A.set({ vx: d.vx ? 0 : 1 });
      if (a.startsWith('cs:')) return A.set({ show: a.slice(3) });
      if (a === 'mz') return A.set({ mz: d.mz ? 0 : 1, rv: +d.rv || 3, r: 'r = ' + (+d.rv || 3) });
      if (a === 'hd') return A.set({ hid: d.hid === 0 ? 1 : 0 });
      if (a === 'spin') { const r0 = d.r3 || { x: 22, y: 32 }; A.anim(4000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { net: 0, r3: { x: r0.x, y: Math.round(r0.y + 360 * t) } }) }), () => A.set({ net: 0, r3: r0 })) }
      if (a.startsWith('rg:')) { const n = +a.slice(3), base = n === 3 ? 'tri-eq' : n === 4 ? 'sq' : d.s; return A.set({ s: MX.POLY[base] ? base : d.s, cv: regular(n), ma: 1 }) }
      if (a === 'ma') return A.set({ cv: d.cv || MX.polyStart(o), ma: !d.cv || d.ma === 0 ? 1 : 0 });
      if (a === 'ms') return A.set({ cv: d.cv || MX.polyStart(o), ms: d.ms ? 0 : 1 });
      if (a === 'rs') return A.set({ cv: null, ma: null, ms: null });
    },
    grab(o, x, y, w, h) { const cv = (o.d || {}).cv || MX.polyStart(o) || []; let best = -1, bd = 40; cv.forEach((q, i) => { const dd = Math.hypot(q[0] * w - x, q[1] * h - y); if (dd < bd) { bd = dd; best = i } }); return best >= 0 ? { i: best, cv } : null },
    move(o, g, x, y, w, h) { const cv = ((o.d || {}).cv || g.cv).map(q => q.slice()); cv[g.i] = [Math.round(clamp(x / w, .02, .98) * 1000) / 1000, Math.round(clamp(y / h, .02, .98) * 1000) / 1000]; return { cv, ma: (o.d || {}).ma === 0 ? 0 : 1 } }
  };

  /* =====================================================================  VENN  */
  const VR2 = [['a', 'A فقط'], ['ab', 'A و B'], ['b', 'B فقط'], ['out', 'خارجهما']], VR3 = [['a', 'A فقط'], ['b', 'B فقط'], ['c', 'C فقط'], ['ab', 'A و B فقط'], ['ac', 'A و C فقط'], ['bc', 'B و C فقط'], ['abc', 'الثلاث'], ['out', 'خارجها']];
  LIVE.venn = {
    act(a, o, A) { if (a.startsWith('vn:')) { const n = +a.slice(3), g = n === 3 ? A.grow(600, 520) : null; return A.set({ n }, g ? { p: g } : null) } },
    input(k, v, o, A) { const d = o.d || {}; if (k[0] === 'L') { const L = (d.labels || ['A', 'B', 'C']).slice(); L[+k.slice(1)] = String(v).slice(0, 20); return A.set({ labels: L }) } if (k.startsWith('r:')) return A.set({ reg: Object.assign({}, d.reg, { [k.slice(2)]: String(v).slice(0, 200) }) }) }
  };

  /* =====================================================================  VERTICAL OPERATIONS: the answer step by step  */
  LIVE.vo = {
    act(a, o, A) {
      const d = o.d || {}, op = d.op || '+';
      if (a.startsWith('op:')) return A.set({ op: a.slice(3), rv: null });
      if (a === 'rv0') return A.set({ rv: 0, show: 1 });
      if (a === 'rv1') return A.set({ rv: (d.rv == null ? 0 : d.rv) + 1, show: 1 });
      if (a === 'rvA') return A.set({ rv: null, show: 1 });
      if (a === 'sh') return A.set({ show: d.show === 0 ? 1 : 0 });
      if (a === 'st') return A.set({ steps: op === '÷' ? (d.steps === 0 ? 1 : 0) : (d.steps ? 0 : 1) });
      if (a === 'cr') return A.set({ cr: d.cr ? 0 : 1 });
      if (a === 'rnd') { const R = (lo, hi) => lo + rnd(hi - lo + 1); const p = op === '+' ? [R(100, 9999), R(100, 9999)] : op === '−' ? (x => [x, R(10, x - 1)])(R(200, 9999)) : op === '×' ? [R(12, 999), R(2, 99)] : (q => [q * R(10, 99), q])(R(2, 9)); return A.set({ a: String(p[0]), b: String(p[1]), rv: op === '÷' ? null : 0, show: op === '÷' ? 0 : 1 }) }
    },
    input(k, v, o, A) { const t = String(v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫,]/g, '.').replace(/[^\d.]/g, ''); if (!t) return say('اكتب عددًا', true); A.set({ [k]: t }) }
  };

  /* =====================================================================  TABLE: hide cells for a quiz  */
  LIVE.tb = {
    tapHint: 'المس أي خلية لإخفائها أو إظهارها',
    act(a, o, A) {
      const d = o.d || {}, R = clamp(d.r | 0 || 3, 1, 14), C = clamp(d.c | 0 || 3, 1, 12), r0 = d.hr !== 0 ? 1 : 0, c0 = d.hc ? 1 : 0, all = [];
      for (let j = r0; j < R; j++) for (let i = c0; i < C; i++) if (d.cells && d.cells[j] && d.cells[j][i]) all.push(j + ',' + i);
      if (a === 'sh') return A.set({ hid: [] });
      if (a === 'hc') { const ci = C - 1; return A.set({ hid: all.filter(k => +k.split(',')[1] === ci) }) }
      if (a === 'h3') { const pick = all.sort(() => Math.random() - .5).slice(0, 3); return A.set({ hid: pick }) }
    },
    tap(o, x, y, w, h, A) { const d = o.d || {}, R = clamp(d.r | 0 || 3, 1, 14), C = clamp(d.c | 0 || 3, 1, 12), i = Math.floor(x / (w / C)), j = Math.floor(y / (h / R)); if (i < 0 || i >= C || j < 0 || j >= R) return; const k = j + ',' + i, hid = (d.hid || []).slice(), at = hid.indexOf(k); if (at >= 0) hid.splice(at, 1); else hid.push(k); A.set({ hid }) }
  };


  /* =====================================================================  HANDLES per tool  */
  const angOf = (x, y, cx, cy) => ((Math.atan2(x - cx, -(y - cy)) * 180 / Math.PI) + 360) % 360;      // 0 = up, clockwise
  Object.assign(LIVE.clock, {
    knobs(o, w, h) { const d = o.d || {}, R0 = Math.min(w, h - (d.digital ? 70 : 0)) / 2 - 10, cx = w / 2, cy = R0 + 10, [hh, mm] = hm(d), ha = ((hh % 12) + mm / 60) * Math.PI / 6 - Math.PI / 2, ma = mm * Math.PI / 30 - Math.PI / 2;
      return [{ id: 'h', x: cx + Math.cos(ha) * R0 * .5, y: cy + Math.sin(ha) * R0 * .5, c: '#1d2640', tip: 'اسحب عقرب الساعات' }, { id: 'm', x: cx + Math.cos(ma) * R0 * .75, y: cy + Math.sin(ma) * R0 * .75, c: '#e0242f', tip: 'اسحب عقرب الدقائق' }] },
    knobMove(o, id, x, y, w, h) { const d = o.d || {}, R0 = Math.min(w, h - (d.digital ? 70 : 0)) / 2 - 10, a = angOf(x, y, w / 2, R0 + 10), [hh, m0] = hm(d);
      if (id === 'm') { const mm = Math.round(a / 6) % 60; let h2 = hh; if (m0 >= 45 && mm < 15) h2 = hh + 1; else if (m0 < 15 && mm >= 45) h2 = hh - 1; return norm(h2, mm) }
      let h2 = Math.round(a / 30 - m0 / 60); h2 = ((h2 % 12) + 12) % 12 || 12; return { h: h2, m: m0 } }
  });
  function agGeo(deg, w, h) { const a2 = -deg * Math.PI / 180, ex = Math.cos(a2), ey = Math.sin(a2), bx0 = Math.min(0, ex), bx1 = Math.max(1, ex), by0 = Math.min(0, ey), by1 = Math.max(0, ey), ext = Math.max(40, Math.min(w * .78 / (bx1 - bx0), h * .74 / (by1 - by0 || 1), 520));
    return { vx: (w - (bx1 - bx0) * ext) / 2 - bx0 * ext, vy: (h - (by1 - by0) * ext) / 2 - by0 * ext, ext, ex, ey } }
  Object.assign(LIVE.ag, {
    knobs(o, w, h) { const g = agGeo(clamp(num((o.d || {}).deg, 60), 1, 359), w, h); return [{ id: 'r', x: g.vx + g.ext * g.ex, y: g.vy + g.ext * g.ey, tip: 'اسحب الضلع لتغيير الزاوية' }] },
    knobGrab(o, id, x, y, w, h) { return agGeo(clamp(num((o.d || {}).deg, 60), 1, 359), w, h) },
    knobMove(o, id, x, y, w, h, g) { let dg = Math.atan2(-(y - g.vy), x - g.vx) * 180 / Math.PI; dg = Math.round((dg + 360) % 360); return { deg: clamp(dg, 1, 359) } }
  });
  Object.assign(LIVE.uc, {
    knobs(o, w, h) { const d = o.d || {}, g = MX.ucG(d, w, h), t = (+d.deg || 0) * Math.PI / 180; return [{ id: 'p', x: g.cx + g.r * Math.cos(t), y: g.cy - g.r * Math.sin(t), c: '#e0242f', tip: 'اسحب النقطة على الدائرة' }] },
    knobMove(o, id, x, y, w, h) { const g = MX.ucG(o.d || {}, w, h); let dg = Math.atan2(-(y - g.cy), x - g.cx) * 180 / Math.PI; dg = (dg + 360) % 360; const sp = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360].find(v => Math.abs(v - dg) < 2.5); return { deg: Math.round(sp != null ? sp % 360 : dg) } }
  });
  Object.assign(LIVE.nl, {
    knobs(o, w, h) { const d = o.d || {}, r = nlRange(d), m = 46, X = v => m + (v - r.a) / (r.b - r.a) * (w - 2 * m); return (d.pts || []).map((p, i) => ({ id: String(i), x: X(+p.v), y: h * .52, c: p.c || '#e0242f', tip: 'اسحب النقطة' })) },
    knobMove(o, id, x, y, w, h) { const d = o.d || {}, r = nlRange(d), m = 46, v0 = clamp(r.a + (x - m) / (w - 2 * m) * (r.b - r.a), r.a, r.b), v = Math.round((r.a + Math.round((v0 - r.a) / r.fine) * r.fine) * 1e6) / 1e6, pts = (d.pts || []).map(p => Object.assign({}, p)); if (!pts[+id]) return null; pts[+id].v = v; return { pts } }
  });
  function frParts(o, w, h) {
    const d = o.d || {}, kind = d.kind || 'pie', n = clamp(d.n | 0 || 4, 1, kind === 'set' ? 40 : 24), lw = Math.max(2, o.w || 4), lblH = d.lbl === 0 || kind === 'wall' ? 0 : Math.min(h * .28, 80), bh = h - lblH, out = [];
    if (n > 16) return out;
    if (kind === 'pie') { const r = Math.min(w, bh) / 2 - lw, cx = w / 2, cy = bh / 2; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / n, rr = n === 1 ? 0 : r * .62; out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]) } }
    else if (kind === 'bar') { const ww = w - lw * 2, hh = Math.min(bh * .8, ww / Math.max(2.4, n * .5)), by = (bh - hh) / 2; for (let i = 0; i < n; i++) out.push([lw + ww * (i + .5) / n, by + hh / 2]) }
    else if (kind === 'set') { const cols = clamp(d.cols | 0 || Math.ceil(Math.sqrt(n * w / Math.max(1, bh))), 1, n), rows = Math.ceil(n / cols), cs = Math.min(w / cols, bh / rows), bx = (w - cs * cols) / 2, by = (bh - cs * rows) / 2; for (let i = 0; i < n; i++) out.push([bx + (i % cols + .5) * cs, by + (Math.floor(i / cols) + .5) * cs]) }
    else if (kind === 'grid') { const cols = clamp(d.cols | 0 || Math.ceil(Math.sqrt(n)), 1, n), rows = Math.ceil(n / cols), cs = Math.min((w - lw * 2) / cols, bh / rows), bx = (w - cs * cols) / 2, by = (bh - cs * rows) / 2; for (let i = 0; i < n; i++) out.push([bx + (i % cols + .5) * cs, by + (Math.floor(i / cols) + .5) * cs]) }
    return out;
  }
  Object.assign(LIVE.fr, {
    knobs(o, w, h) { const d = o.d || {}, k = clamp(d.k | 0, 0, 40), on = i => Array.isArray(d.sel) ? d.sel.includes(i) : i < k; return frParts(o, w, h).map(([x, y], i) => ({ id: String(i), x, y, sm: 1, on: on(i), c: on(i) ? '#2f5bd3' : '#9aa6bf', tip: 'المس الجزء لتلوينه أو مسحه' })) },
    knobTap(o, id, A) { const d = o.d || {}, i = +id, n = clamp(d.n | 0 || 4, 1, 40), k = clamp(d.k | 0, 0, n), sel = new Set(Array.isArray(d.sel) ? d.sel : [...Array(k).keys()]); sel.has(i) ? sel.delete(i) : sel.add(i); const a = [...sel].sort((x, y) => x - y); A.set({ sel: a, k: a.length }) }
  });
  Object.assign(LIVE.sh, {
    tapOk: () => false,
    knobs(o, w, h) { const d = o.d || {}; if (d.s === 'sector') { const r = Math.min(w, h) / 2 - 24, a2 = clamp(num(d.ang, 70), 1, 359) * Math.PI / 360; return [{ id: 'sa', x: w / 2 - r * .3 + r * Math.cos(a2), y: h / 2 + r * Math.sin(a2), tip: 'اسحب لتغيير زاوية القطاع' }] } if (SOLID[d.s]) return d.r3 && !d.net ? [{ id: 'rot', x: w * .88, y: h * .88, c: '#7b3fc4', tip: 'اسحب لتدوير المجسم' }] : []; if (!MX.POLY || !MX.POLY[d.s]) return []; const cv = d.cv || MX.polyStart(o) || []; return cv.map((q, i) => ({ id: String(i), x: q[0] * w, y: q[1] * h, tip: 'اسحب الرأس' })) },
    slide: (k, v, o) => k === 'rv' ? { rv: v, r: ((o.d || {}).show === 'd' ? 'd = ' + (2 * v) : 'r = ' + v) } : { [k]: v },
    knobGrab(o, id, x, y) { return { x, y, r: Object.assign({ x: 22, y: 32 }, (o.d || {}).r3) } },
    knobMove(o, id, x, y, w, h, g) { if (id === 'sa') { const r = Math.min(w, h) / 2 - 24, a = Math.atan2(y - h / 2, x - (w / 2 - r * .3)) * 180 / Math.PI; return { ang: clamp(Math.round(Math.abs(a) * 2), 1, 359) } } if (id === 'rot') return { r3: { x: Math.round(clamp(g.r.x - (y - g.y) * .6, -89, 89)), y: Math.round(g.r.y + (x - g.x) * .6) } };
      const d = o.d || {}, cv = (d.cv || MX.polyStart(o) || []).map(q => q.slice()); if (!cv[+id]) return null; cv[+id] = [Math.round(clamp(x / w, .02, .98) * 1000) / 1000, Math.round(clamp(y / h, .02, .98) * 1000) / 1000]; return { cv, ma: d.cv ? (d.ma === 0 ? 0 : 1) : 1 } }
  });

})(window);

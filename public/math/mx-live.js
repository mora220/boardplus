/* BoardPlus: live math tools — every math object on the board gets a small ⚡ button; it opens a control panel
   (digits ١٢٣/123, right-to-left or left-to-right, edit, move) and, for tools with experiments, live controls:
   roll dice ×1/×10/×100/×1000 with a frequency chart, flip coins, spin a spinner, set a clock, mark a hundred chart…
   Everything is written to the object itself through the board's commit / sink / history, so every student sees the
   same result at once and undo / redo work like any stroke. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || MX.LIVE) return;
  const LIVE = MX.LIVE = {};
  const $ = (s, r) => (r || document).querySelector(s);
  const say = (m, red) => { try { toast(m, red) } catch (e) { } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BW = () => (typeof W !== 'undefined' ? W : 1600), BH = () => (typeof H !== 'undefined' ? H : 900);
  const fr = p => [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])];
  const rnd = n => Math.floor(Math.random() * n);

  MX.dirDef = (() => { try { return localStorage.getItem('mx_dir') || 'ltr' } catch (e) { return 'ltr' } })();
  MX.setDir = d => { MX.dirDef = d; try { localStorage.setItem('mx_dir', d) } catch (e) { } };

  /* ---------- which boards are mine (the teacher's own board, or the student's own answer board) ---------- */
  function mine() {
    const out = [];
    try { if (ROLE === 't' && tBoard && tBoard.map && T.code && !T.watch) out.push(['t', tBoard]) } catch (e) { }
    try { if (ROLE === 's' && S.board && S.board.map && S.code) out.push(['s', S.board]) } catch (e) { }
    return out;
  }

  /* ---------- writing ---------- */
  function put(board, id, o) { board.map.set(id, o); board.mark(board.target); board.sink.write(id, o) }
  function keep(id) { try { ACTIVE.add(id); setTimeout(() => ACTIVE.delete(id), 900) } catch (e) { } }
  function api(board, id, who) {
    const A = {
      board, id, who,
      get: () => board.map.get(id),
      dig: s => { const o = A.get() || {}, dg = o.dg || MX.digits; return dg === 'ar' ? String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/\./g, '٫') : String(s) },
      replace(nv, silent) {                       // a new version of the object, undoable
        const before = board.map.get(id); if (!before) return; keep(id); put(board, id, nv);
        if (!silent) board.record({ undo: () => { put(board, id, before); refresh() }, redo: () => { put(board, id, nv); refresh() } });
        refresh();
      },
      set(patch, top) { const o = A.get(); if (!o) return; A.replace(Object.assign({}, o, top || {}, { d: Object.assign({}, o.d || {}, patch) })) },
      grow(w, h) {                                // make the frame at least w × h (keeps the top-left corner)
        const o = A.get(); if (!o || !o.p) return null; const f = fr(o.p); if (f[2] - f[0] >= w && f[3] - f[1] >= h) return null;
        return [f[0], f[1], f[0] + Math.max(w, f[2] - f[0]), f[1] + Math.max(h, f[3] - f[1])];
      },
      /* a short animation: frames are shown locally and sent every ~140 ms, only the end result goes into the history */
      anim(ms, frameOf, done) {
        const o0 = A.get(); if (!o0) return; const t0 = performance.now(); let sent = 0; A.busy = true; keep(id);
        const step = now => {
          const t = Math.min(1, (now - t0) / ms), o = A.get(); if (!o) { A.busy = false; return }
          if (t < 1) { const f = frameOf(t, o0); board.map.set(id, f); board.mark(board.target); if (now - sent > 140) { sent = now; board.sink.write(id, f) } requestAnimationFrame(step) }
          else { board.map.set(id, o0); A.busy = false; done() }
        };
        requestAnimationFrame(step);
      }
    };
    return A;
  }

  /* ---------- the ⚡ buttons on the board ---------- */
  const LAY = new Map();         // board -> layer element
  function layer(board) {
    let el = LAY.get(board); if (el && el.isConnected) return el;
    el = document.createElement('div'); el.className = 'mxlv'; board.host.appendChild(el); LAY.set(board, el); return el;
  }
  function tick() {
    const live = new Set();
    const off = MX.isManip && MX.isManip();
    mine().forEach(([who, board]) => {
      const el = layer(board); el.hidden = !!off; if (off) return;
      const seen = new Set();
      board.map.forEach((o, id) => {
        if (!o || o.t !== 'mx' || o.k === 'calc') return; seen.add(id); live.add(id);
        let b = el.querySelector(`[data-lv="${CSS.escape(id)}"]`);
        if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'mxlvb'; b.dataset.lv = id; b.title = 'تحكّم تفاعلي'; b.innerHTML = '<span>⚡</span>'; b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); open(who, board, id) }); el.appendChild(b) }
        let bx; try { bx = MX.box(o) } catch (e) { return }
        if (!bx) return;
        b.style.left = clamp(bx[2], 0, BW()) / BW() * 100 + '%'; b.style.top = clamp(bx[1], 0, BH()) / BH() * 100 + '%';
        b.classList.toggle('on', !!(P && P.id === id));
      });
      el.querySelectorAll('[data-lv]').forEach(b => { if (!seen.has(b.dataset.lv)) b.remove() });
    });
    if (P && (!live.has(P.id) || !P.A.get())) close();
    else if (P) { place(); syncPanel() }
  }
  setInterval(tick, 450);

  /* ---------- the panel ---------- */
  let P = null;                  // { id, who, board, A, el, tapEl, sig }
  const TITLE = { prob: 'احتمالات', clock: 'ساعة', hund: 'لوحة المئة', pv: 'جدول المنازل' };
  function titleOf(o) { return TITLE[o.k] || ((MX.kinds[o.k] || {}).label) || ((MX.TILES || []).find(t => t[0] === o.k) || [])[2] || 'أداة رياضية' }
  function open(who, board, id) {
    if (P && P.id === id) return close();
    close();
    const A = api(board, id, who), el = document.createElement('div'); el.className = 'mxlp'; el.dir = 'rtl';
    P = { id, who, board, A, el, sig: '' }; document.body.appendChild(el);
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('click', onClick); el.addEventListener('change', onChange);
    render(); place(); tick();
  }
  function close() { if (!P) return; P.el.remove(); if (P.tapEl) P.tapEl.remove(); P = null; document.querySelectorAll('.mxlvb.on').forEach(b => b.classList.remove('on')) }
  MX.liveClose = close;
  function render() {
    if (!P) return; const o = P.A.get(); if (!o) return close();
    const L = LIVE[o.k], dg = o.dg || MX.digits, dir = o.dir || 'ltr';
    const head = `<div class="mxlh"><b>⚡ ${esc(titleOf(o))}</b>
      <span class="mxlseg" title="شكل الأرقام"><button data-l="dg:ar" class="${dg === 'ar' ? 'on' : ''}">١٢٣</button><button data-l="dg:en" class="${dg === 'en' ? 'on' : ''}">123</button></span>
      ${MX.FLIP.has(o.k) ? `<span class="mxlseg" title="اتجاه الكتابة"><button data-l="dir:rtl" class="${dir === 'rtl' ? 'on' : ''}" title="من اليمين لليسار">⇠ ع</button><button data-l="dir:ltr" class="${dir !== 'rtl' ? 'on' : ''}" title="من اليسار لليمين">E ⇢</button></span>` : ''}
      <button class="mxlx" data-l="x" title="إغلاق">✕</button></div>`;
    let body = ''; try { body = L && L.ui ? L.ui(o, P.A) : '' } catch (e) { console.warn('mx live', e) }
    const foot = `<div class="mxlf">${MX.kinds[o.k] && MX.kinds[o.k].edit ? '<button data-l="edit">✎ تعديل البيانات</button>' : ''}<button data-l="move">✋ تحريك وتكبير</button></div>`;
    P.el.innerHTML = head + (body ? `<div class="mxlb">${body}</div>` : `<div class="mxlb"><p class="mxlnote">${L ? '' : 'اختر شكل الأرقام والاتجاه، أو عدّل بيانات الأداة.'}</p></div>`) + foot;
    P.sig = JSON.stringify(o);
    tapLayer(o, L);
  }
  function syncPanel() {                         // the object changed (undo, another device, an animation) → redraw the panel
    if (!P || P.A.busy) return; const o = P.A.get(); if (!o) return; const sig = JSON.stringify(o); if (sig === P.sig) return;
    const f = document.activeElement; if (f && P.el.contains(f) && /INPUT|SELECT/.test(f.tagName)) return;
    render();
  }
  function refresh() { if (P) { P.sig = ''; syncPanel() } }
  function place() {
    if (!P) return; const o = P.A.get(); if (!o) return; const host = P.board.host.getBoundingClientRect(), el = P.el;
    let b; try { b = MX.box(o) } catch (e) { return }
    const sx = host.width / BW(), sy = host.height / BH(), L = host.left + b[0] * sx, R = host.left + b[2] * sx, T0 = host.top + b[1] * sy, B = host.top + b[3] * sy;
    const w = Math.min(360, innerWidth - 16), h = el.offsetHeight || 300; el.style.width = w + 'px';
    let x, y;
    if (innerWidth - R - 12 >= w) { x = R + 10; y = T0 }                       // beside the object, right
    else if (L - 12 >= w) { x = L - w - 10; y = T0 }                           // beside, left
    else if (innerHeight - B - 12 >= h) { x = (L + R) / 2 - w / 2; y = B + 10 }  // below
    else { x = innerWidth - w - 8; y = innerHeight - h - 8 }                    // corner
    el.style.left = clamp(x, 8, innerWidth - w - 8) + 'px'; el.style.top = clamp(y, 8, Math.max(8, innerHeight - h - 8)) + 'px';
    if (P.tapEl) { Object.assign(P.tapEl.style, { left: b[0] / BW() * 100 + '%', top: b[1] / BH() * 100 + '%', width: (b[2] - b[0]) / BW() * 100 + '%', height: (b[3] - b[1]) / BH() * 100 + '%' }) }
  }
  /* tools you can touch directly (hundred chart cells, clock face): a transparent layer over the object while the panel is open */
  function tapLayer(o, L) {
    if (!P) return; const want = !!(L && L.tap);
    if (!want) { if (P.tapEl) { P.tapEl.remove(); P.tapEl = null } return }
    if (P.tapEl) return;
    const t = document.createElement('div'); t.className = 'mxltap'; t.title = L.tapHint || 'المس الأداة'; P.board.host.appendChild(t); P.tapEl = t;
    t.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (!P) return; const ob = P.A.get(); if (!ob || !ob.p) return;
      const p = P.board.pt(e), f = fr(ob.p); let x = p[0] - f[0], y = p[1] - f[1];
      if (ob.dir === 'rtl' && MX.FLIP.has(ob.k)) x = (f[2] - f[0]) - x;
      if (ob.a) { const cx = (f[2] - f[0]) / 2, cy = (f[3] - f[1]) / 2, a = -ob.a * Math.PI / 180, dx = x - cx, dy = y - cy; x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a) }
      LIVE[ob.k].tap(ob, x, y, f[2] - f[0], f[3] - f[1], P.A);
    });
    place();
  }
  function onClick(e) {
    const b = e.target.closest('[data-l]'); if (!b || !P) return; const a = b.dataset.l, A = P.A, o = A.get(); if (!o) return;
    if (a === 'x') return close();
    if (a.startsWith('dg:')) return A.replace(Object.assign({}, o, { dg: a.slice(3) }));
    if (a.startsWith('dir:')) return A.replace(Object.assign({}, o, { dir: a.slice(4) }));
    if (a === 'move') { const id = P.id, who = P.who; close(); return MX.manipId && MX.manipId(who, id) }
    if (a === 'edit') { const k = MX.kinds[o.k]; if (k && k.edit) k.edit(o, nv => A.replace(Object.assign({}, nv, { dg: o.dg, dir: o.dir }))); return }
    const L = LIVE[o.k]; if (L && L.act) { if (A.busy) return; try { L.act(a, o, A, b) } catch (er) { console.warn('mx live', er) } }
  }
  function onChange(e) {
    const t = e.target.closest('[data-in]'); if (!t || !P) return; const o = P.A.get(), L = o && LIVE[o.k];
    if (L && L.input) try { L.input(t.dataset.in, t.value, o, P.A, t) } catch (er) { console.warn('mx live', er) }
  }

  /* ---------- new tools take the toolbox's digits and direction, and open their live panel ---------- */
  const ins = MX.insert;
  MX.insert = function (obj, opts) {
    const o = Object.assign({}, obj); if (!o.dg) o.dg = MX.digits; if (!o.dir && MX.FLIP.has(o.k)) o.dir = MX.dirDef;
    if (LIVE[o.k] && LIVE[o.k].prep) LIVE[o.k].prep(o);
    const id = ins.call(this, o, opts);
    if (id && LIVE[o.k] && LIVE[o.k].ui) setTimeout(() => { const m = mine().find(([, b]) => b.map.has(id)); if (m) { if (MX.endManip) MX.endManip(); open(m[0], m[1], id) } }, 250);
    return id;
  };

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
    ui(o, A) {
      const d = o.d || {}, k = d.kind || 'dice', sp = MX.probSpace(d), st = d.st || { c: {}, n: 0 }, n = (d.vals || []).length || 1;
      const verb = k === 'spin' ? 'دوّر' : k === 'coin' ? 'اقلب' : 'ارمِ';
      const last = st.n ? `<div class="mxlnote">آخر نتيجة: <b>${esc(A.dig(MX.probKey(d)))}</b>${sp.axis ? ` (${esc(sp.axis)})` : ''}</div>` : '';
      const tbl = `<table class="mxlt"><tr><th>الناتج</th><th>التكرار</th><th>التجريبي</th>${d.th === false ? '' : '<th>النظري</th>'}</tr>${sp.keys.map((key, i) => `<tr><td><b>${esc(A.dig(key))}</b></td><td>${A.dig(st.c[key] || 0)}</td><td>${st.n ? pct((st.c[key] || 0) / st.n, A) : '—'}</td>${d.th === false ? '' : `<td>${frac(sp.num[i], sp.den, A)} = ${pct(sp.theo[i], A)}</td>`}</tr>`).join('')}<tr class="tot"><td>المجموع</td><td>${A.dig(st.n)}</td><td>${st.n ? A.dig('100%') : '—'}</td>${d.th === false ? '' : `<td>${A.dig('100%')}</td>`}</tr></table>`;
      return row('', seg([['pk:dice', '🎲 نرد', 'dice'], ['pk:coin', '🪙 عملة', 'coin'], ['pk:spin', '🎡 قرص دوّار', 'spin']], k))
        + (k === 'spin' ? row('عدد الأجزاء', `${btn('pn:-1', '−')}<b class="mxlv1">${A.dig(n)}</b>${btn('pn:1', '+')}`) : row(k === 'coin' ? 'عدد العملات' : 'عدد مكعبات النرد', `${btn('pn:-1', '−')}<b class="mxlv1">${A.dig(n)}</b>${btn('pn:1', '+')}`))
        + `<div class="mxlgo">${btn('go:1', verb + ' مرة', 'big')}${btn('go:10', '×' + A.dig(10))}${btn('go:100', '×' + A.dig(100))}${btn('go:1000', '×' + A.dig(1000))}</div>`
        + last + tbl
        + `<div class="mxlrow2">${btn('th', d.th === false ? '👁 أظهر الاحتمال النظري' : '🙈 أخفِ الاحتمال النظري')}${btn('reset', '↺ تصفير النتائج', 'red')}</div>`
        + `<p class="mxlnote">كلما زاد عدد المحاولات اقترب الاحتمال التجريبي من النظري.</p>`;
    },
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
    ui(o, A) {
      const d = o.d || {}, [h, m] = hm(d), tt = A.dig(String(h % 12 || 12) + ':' + String(m).padStart(2, '0'));
      return `<div class="mxlbig">${d.digital ? tt : (d.hide ? '؟' : tt)}</div>`
        + row('الساعة', `${btn('cl:-60', '−١ ساعة')}${btn('cl:60', '+١ ساعة')}`)
        + row('الدقائق', `${btn('cl:-5', '−٥')}${btn('cl:-1', '−١')}${btn('cl:1', '+١')}${btn('cl:5', '+٥')}${btn('cl:15', '+ربع')}`)
        + `<div class="mxlrow2">${btn('rand', '🎲 وقت عشوائي')}${btn('run', '▶ مرور ساعة')}${btn('dig', d.digital ? '⌚ أخفِ الساعة الرقمية' : '⌚ أظهر الساعة الرقمية')}</div>`
        + `<p class="mxlnote">المس وجه الساعة على السبورة لتحريك عقرب الدقائق.</p>`;
    },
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
    ui(o, A) {
      const d = o.d || {}; if (d.kind === 'mul') return row('', `<p class="mxlnote">المس أي صف أو عمود على السبورة لتظليله.</p>`) + `<div class="mxlrow2">${btn('hl:0', '↺ إزالة التظليل', 'red')}${btn('sq', d.sq ? 'إخفاء المربعات' : 'تلوين المربعات الكاملة')}</div>`;
      const from = d.from == null ? 1 : d.from, mk = d.mk || [];
      return row('مضاعفات', `${btn('mu:-1', '−')}<b class="mxlv1">${d.n > 1 ? A.dig(d.n) : '—'}</b>${btn('mu:1', '+')}`)
        + row('يبدأ من', seg([['fr:0', A.dig(0), 0], ['fr:1', A.dig(1), 1], ['fr:101', A.dig(101), 101], ['fr:901', A.dig(901), 901]], from))
        + `<div class="mxlrow2">${btn('pr', d.pr ? 'إخفاء الأعداد الأولية' : '⭐ الأعداد الأولية')}${btn('rnd', '🎲 عدد عشوائي')}${btn('clr', '↺ مسح التلوين', 'red')}</div>`
        + `<p class="mxlnote">المس أي عدد على السبورة لتلوينه — الملوّن: ${A.dig(mk.length)}${mk.length ? ` · المجموع ${A.dig(mk.reduce((a, b) => a + b, 0))}` : ''}</p>`;
    },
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
    ui(o, A) {
      const d = o.d || {}, t = String(d.num || '0');
      return `<div class="mxlbig">${esc(A.dig(t))}</div>`
        + row('العدد', `<input class="mxli" data-in="num" value="${esc(t)}" inputmode="decimal" dir="ltr">`)
        + row('أضف', `${btn('pv:1', '+' + A.dig(1))}${btn('pv:10', '+' + A.dig(10))}${btn('pv:100', '+' + A.dig(100))}${btn('pv:1000', '+' + A.dig(1000))}`)
        + row('اطرح', `${btn('pv:-1', '−' + A.dig(1))}${btn('pv:-10', '−' + A.dig(10))}${btn('pv:-100', '−' + A.dig(100))}${btn('pv:-1000', '−' + A.dig(1000))}`)
        + `<div class="mxlrow2">${btn('rnd', '🎲 عدد عشوائي')}${btn('x10', '×' + A.dig(10))}${btn('d10', '÷' + A.dig(10))}${btn('exp', d.exp ? 'إخفاء الصورة الموسعة' : 'الصورة الموسعة')}</div>`;
    },
    act(a, o, A) {
      const d = o.d || {}, t = String(d.num || '0'), dec = (t.split('.')[1] || '').length, v = +t || 0;
      const fix = x => { const s = (Math.round(x * 1e6) / 1e6).toFixed(Math.min(6, Math.max(0, dec))); return String(Math.max(0, +s) === 0 ? '0' : s).replace(/^-/, '') };
      if (a.startsWith('pv:')) return A.set({ num: fix(v + +a.slice(3)) });
      if (a === 'rnd') { const n = Math.max(3, t.split('.')[0].length); return A.set({ num: String(Math.pow(10, n - 1) + rnd(9 * Math.pow(10, n - 1))) }) }
      if (a === 'x10') return A.set({ num: String(Math.round(v * 10 * 1e6) / 1e6) });
      if (a === 'd10') return A.set({ num: String(Math.round(v / 10 * 1e6) / 1e6) });
      if (a === 'exp') return A.set({ exp: !d.exp });
    },
    input(k, val, o, A) { const t = String(val).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫,]/g, '.').replace(/[^\d.]/g, ''); if (t && isFinite(+t)) A.set({ num: t }); else say('اكتب عددًا صحيحًا أو عشريًا', true) }
  };

  /* ---------- styles ---------- */
  const css = document.createElement('style'); css.id = 'mxlivecss';
  css.textContent = `
  .mxlv{position:absolute;inset:0;pointer-events:none;z-index:6}
  .mxlvb{position:absolute;transform:translate(-45%,-55%);pointer-events:auto;width:30px;height:30px;border-radius:50%;border:2px solid #fff;background:#7b3fc4;color:#fff;font-size:15px;line-height:1;display:grid;place-items:center;box-shadow:0 3px 10px rgba(60,30,120,.35);cursor:pointer;opacity:.82;padding:0}
  .mxlvb:hover,.mxlvb.on{opacity:1;transform:translate(-45%,-55%) scale(1.12);background:#e07b16}
  .mxltap{position:absolute;z-index:5;border:2px dashed rgba(224,123,22,.7);border-radius:12px;cursor:pointer;background:rgba(224,123,22,.04);touch-action:none}
  .mxlp{position:fixed;z-index:9998;background:#fff;border-radius:18px;box-shadow:0 14px 40px rgba(20,30,60,.28);border:1px solid #e6e9f2;font-family:inherit;max-height:calc(100vh - 16px);overflow:auto;color:#1d2640}
  .mxlh{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid #eef0f6;position:sticky;top:0;background:#fff;z-index:1;flex-wrap:wrap}
  .mxlh b{flex:1;font-size:15px;color:#5a2ea6;min-width:90px}
  .mxlx{border:0;background:#f1f3f8;border-radius:9px;width:30px;height:30px;cursor:pointer;font-size:14px}
  .mxlseg{display:inline-flex;background:#f1f3f8;border-radius:10px;padding:2px;gap:2px}
  .mxlseg button{border:0;background:transparent;border-radius:8px;padding:5px 9px;font:inherit;font-size:13px;cursor:pointer;color:#56617a;font-weight:700}
  .mxlseg button.on{background:#fff;color:#5a2ea6;box-shadow:0 1px 4px rgba(0,0,0,.12)}
  .mxlb{padding:10px 12px;display:flex;flex-direction:column;gap:8px}
  .mxlr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.mxll{font-size:13px;color:#56617a;min-width:74px;font-weight:700}
  .mxlc{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1}
  .mxlb button:not(.mxlseg button){border:1px solid #dfe3ee;background:#f8f9fc;border-radius:10px;padding:7px 11px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;color:#1d2640}
  .mxlb button:not(.mxlseg button):hover{background:#efe9fb;border-color:#c9b6f0}
  .mxlb button.big{background:#7b3fc4;color:#fff;border-color:#7b3fc4;font-size:16px;padding:9px 16px}
  .mxlb button.big:hover{background:#6a32ad}
  .mxlb button.red{color:#c0392b}
  .mxlgo{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .mxlrow2{display:flex;gap:6px;flex-wrap:wrap}
  .mxlv1{min-width:34px;text-align:center;font-size:18px}
  .mxlbig{font-size:34px;font-weight:800;text-align:center;color:#1d2640;letter-spacing:1px}
  .mxli{flex:1;min-width:120px;border:1px solid #dfe3ee;border-radius:10px;padding:8px 10px;font:inherit;font-size:16px}
  .mxlnote{margin:0;font-size:13px;color:#5f6b84;line-height:1.6}
  .mxlt{width:100%;border-collapse:collapse;font-size:13.5px;text-align:center}
  .mxlt th{background:#f3eefc;color:#5a2ea6;padding:5px 4px;font-weight:700}.mxlt td{padding:4px;border-bottom:1px solid #f0f2f7}
  .mxlt tr.tot td{font-weight:700;background:#fafbfd}
  .mxlf{display:flex;gap:6px;padding:8px 12px 12px;border-top:1px solid #eef0f6;flex-wrap:wrap}
  .mxlf button{flex:1;border:1px solid #dfe3ee;background:#fff;border-radius:10px;padding:7px 10px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;color:#3b4763}
  @media (max-width:600px){.mxlp{border-radius:16px 16px 0 0}}
  `;
  document.head.appendChild(css);
})(window);

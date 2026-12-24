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
    if (MX.playBoards) out.push(...MX.playBoards());
    return out;
  }

  /* ---------- writing ---------- */
  function put(board, id, o) { board.map.set(id, o); board.mark(board.target); board.sink.write(id, o) }
  const KT = new Map(); function keep(id) { try { ACTIVE.add(id); clearTimeout(KT.get(id)); KT.set(id, setTimeout(() => { KT.delete(id); ACTIVE.delete(id) }, 900)) } catch (e) { } }
  function api(board, id, who) {
    const A = {
      board, id, who,
      get: () => board.map.get(id),
      dig: s => { const o = A.get() || {}, dg = o.dg || MX.digits; return MX.digOf(s, dg) },
      sy: t => MX.sy(t, (A.get() || {}).nt),
      fm: (t, z, c) => { const o = A.get() || {}; return MX.fmImg(t, { z, c, nt: o.nt, dg: o.dg || MX.digits }) },
      replace(nv, silent) {                       // a new version of the object, undoable
        const before = board.map.get(id); if (!before) return; keep(id); put(board, id, nv);
        if (!silent) board.record({ undo: () => { put(board, id, before); refresh() }, redo: () => { put(board, id, nv); refresh() } });
        refresh();
      },
      set(patch, top) { const o = A.get(); if (!o) return; A.replace(Object.assign({}, o, top || {}, { d: Object.assign({}, o.d || {}, patch) })) },
      setLive(patch) {                            // while a slider moves: show + send (throttled), no history yet
        const o = A.get(); if (!o) return; if (!A.base) { A.base = o; MX.lift(board.map, id) } const nv = Object.assign({}, o, { d: Object.assign({}, o.d || {}, patch) });
        board.map.set(id, nv); board.mark(board.target); keep(id); const now = performance.now(); clearTimeout(A.lt); if (!(now - (A.sent || 0) < 110)) { A.sent = now; board.sink.write(id, nv) } else A.lt = setTimeout(() => { A.sent = performance.now(); const c = board.map.get(id); if (A.base && c) board.sink.write(id, c) }, 120);
      },
      endLive() { const before = A.base, nv = A.get(); A.base = null; clearTimeout(A.lt); MX.drop(board.map, id); if (!before || !nv) return; put(board, id, nv); board.record({ undo: () => { put(board, id, before); refresh() }, redo: () => { put(board, id, nv); refresh() } }); refresh() },
      cancelLive() { const b = A.base; A.base = null; clearTimeout(A.lt); MX.drop(board.map, id); if (b) put(board, id, b) },          // a preview that never became a change
      grow(w, h) {                                // make the frame at least w × h (keeps the top-left corner)
        const o = A.get(); if (!o || !o.p) return null; const f = fr(o.p); if (f[2] - f[0] >= w && f[3] - f[1] >= h) return null;
        return [f[0], f[1], f[0] + Math.max(w, f[2] - f[0]), f[1] + Math.max(h, f[3] - f[1])];
      },
      /* a short animation: frames are shown locally and sent every ~140 ms, only the end result goes into the history */
      anim(ms, frameOf, done) {
        const o0 = A.get(); if (!o0) return; const t0 = performance.now(); let sent = 0; A.busy = true; keep(id); MX.lift(board.map, id);
        const step = now => {
          const t = Math.min(1, (now - t0) / ms), o = A.get(); if (!o) { A.busy = false; MX.drop(board.map, id); return }
          if (t < 1) { const f = frameOf(t, o0); board.map.set(id, f); board.mark(board.target); if (now - sent > 140) { sent = now; keep(id); board.sink.write(id, f) } requestAnimationFrame(step) }
          else { board.map.set(id, o0); A.busy = false; MX.drop(board.map, id); done() }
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
        knobs(el, who, board, id, o);
      });
      el.querySelectorAll('[data-lv]').forEach(b => { if (!seen.has(b.dataset.lv)) b.remove() });
      el.querySelectorAll('[data-kn]').forEach(b => { if (!seen.has(b.dataset.kn)) b.remove() });
      el.querySelectorAll('[data-sf]').forEach(b => { if (!seen.has(b.dataset.sf)) b.remove() });
    });
    if (P && (!live.has(P.id) || !P.A.get())) close();
    else if (P) { place(); syncPanel() }
  }
  setInterval(tick, 1500);
  let tk = 0; MX.afterDraw = () => { if (tk) return; tk = requestAnimationFrame(() => { tk = 0; tick() }) };       // the handles follow the drawing itself
  let nearT = 0;
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; const now = performance.now(); if (now - nearT < 80) return; nearT = now;
    mine().forEach(([, board]) => { const el = LAY.get(board); if (!el) return; const r = board.host.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { el.querySelectorAll('.near').forEach(b => b.classList.remove('near')); return }
      const bx = (e.clientX - r.left) / r.width * BW(), by = (e.clientY - r.top) / r.height * BH();
      board.map.forEach((o, id) => { if (!o || o.t !== 'mx') return; let q; try { q = MX.box(o) } catch (er) { return } const on = q && bx > q[0] - 30 && bx < q[2] + 30 && by > q[1] - 30 && by < q[3] + 30; el.querySelectorAll(`[data-lv="${CSS.escape(id)}"],[data-kn="${CSS.escape(id)}"]`).forEach(b => b.classList.toggle('near', !!on)) });
    });
  }, { passive: true });


  /* ---------- handles: drag the tool's own parts on the board (clock hands, angle ray, points, fraction parts, corners) ---------- */
  function toBoard(o, x, y) {
    const f = fr(o.p), w = f[2] - f[0], h = f[3] - f[1]; if (o.dir === 'rtl' && MX.FLIP.has(o.k)) x = w - x;
    if (o.a) { const cx = w / 2, cy = h / 2, a = o.a * Math.PI / 180, dx = x - cx, dy = y - cy; x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a) }
    return [f[0] + x, f[1] + y];
  }
  function toLocal(o, bx, by) {
    const f = fr(o.p), w = f[2] - f[0], h = f[3] - f[1]; let x = bx - f[0], y = by - f[1];
    if (o.a) { const cx = w / 2, cy = h / 2, a = -o.a * Math.PI / 180, dx = x - cx, dy = y - cy; x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a) }
    if (o.dir === 'rtl' && MX.FLIP.has(o.k)) x = w - x;
    return [x, y, w, h];
  }
  function surface(el, who, board, id, o, L) {        // a whole tray you drag pieces on (free manipulatives)
    let sf = el.querySelector(`[data-sf="${CSS.escape(id)}"]`);
    if (!L.surface(o)) { if (sf) sf.remove(); return }
    if (!sf) {
      sf = document.createElement('div'); sf.className = 'mxsurf'; sf.dataset.sf = id; el.appendChild(sf);
      sf.addEventListener('pointerdown', e => {
        if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); const ob = board.map.get(id); if (!ob) return; const A = api(board, id, who);
        const [x, y, w, h] = toLocal(ob, ...board.pt(e)); const g = L.sDown(ob, x, y, w, h, A); if (!g) return; let moved = false; sf.setPointerCapture(e.pointerId);
        const mv = ev => { const o2 = board.map.get(id); if (!o2) return; const [x2, y2, w2, h2] = toLocal(o2, ...board.pt(ev)); if (!moved && Math.hypot(x2 - x, y2 - y) < 5) return; moved = true; const pt = L.sMove(o2, g, x2, y2, w2, h2); if (pt) A.setLive(pt) };
        const up = ev => { sf.removeEventListener('pointermove', mv); sf.removeEventListener('pointerup', up); sf.removeEventListener('pointercancel', up); const o2 = board.map.get(id); if (!o2) return; const [x2, y2, w2, h2] = toLocal(o2, ...board.pt(ev)); L.sUp(o2, g, x2, y2, w2, h2, A, moved); if (P && P.id === id) refresh() };
        sf.addEventListener('pointermove', mv); sf.addEventListener('pointerup', up); sf.addEventListener('pointercancel', up);
      });
    }
    const b = MX.box(o); Object.assign(sf.style, { left: b[0] / BW() * 100 + '%', top: b[1] / BH() * 100 + '%', width: (b[2] - b[0]) / BW() * 100 + '%', height: (b[3] - b[1]) / BH() * 100 + '%' });
  }
  MX.toLocal = toLocal; MX.liveApi = api;
  function knobs(el, who, board, id, o) {
    const L = LIVE[o.k]; if (L && L.surface && o.p) surface(el, who, board, id, o, L);
    if (!L || !L.knobs || !o.p) return;
    let K = []; const f = fr(o.p); try { K = L.knobs(o, f[2] - f[0], f[3] - f[1]) || [] } catch (e) { }
    const have = new Map(); el.querySelectorAll(`[data-kn="${CSS.escape(id)}"]`).forEach(b => have.set(b.dataset.k, b));
    K.forEach(k => {
      let b = have.get(String(k.id)); have.delete(String(k.id));
      if (!b) {
        b = document.createElement('div'); b.className = 'mxkn' + (k.sm ? ' sm' : '') + (k.ic ? ' ic' : ''); b.dataset.kn = id; b.dataset.k = k.id; el.appendChild(b);
        b.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation(); const ob = board.map.get(id); if (!ob) return; const Lk = LIVE[ob.k], A = api(board, id, who);
          const [x, y, w, h] = toLocal(ob, ...board.pt(e)); const g = Lk.knobGrab ? Lk.knobGrab(ob, b.dataset.k, x, y, w, h) : {}; let moved = false; b.setPointerCapture(e.pointerId); b.classList.add('drag');
          const mv = ev => { const o2 = board.map.get(id); if (!o2 || !Lk.knobMove) return; const [x2, y2, w2, h2] = toLocal(o2, ...board.pt(ev)); if (!moved && Math.hypot(x2 - x, y2 - y) < 4) return; moved = true; const pt = Lk.knobMove(o2, b.dataset.k, x2, y2, w2, h2, g); if (pt) { A.setLive(pt); knobs(el, who, board, id, board.map.get(id)) } };
          const up = () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); b.classList.remove('drag'); if (moved) A.endLive(); else if (Lk.knobTap) Lk.knobTap(board.map.get(id), b.dataset.k, A); if (P && P.id === id) refresh() };
          b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        });
      }
      const [bx, by] = toBoard(o, k.x, k.y); b.style.left = bx / BW() * 100 + '%'; b.style.top = by / BH() * 100 + '%'; b.style.setProperty('--kc', k.c || '#e07b16'); b.title = k.tip || 'اسحب'; if (k.ic && b.textContent !== k.ic) b.textContent = k.ic;
      b.classList.toggle('on', !!k.on);
    });
    have.forEach(b => b.remove());
  }

  /* ---------- the panel ---------- */
  let P = null;                  // { id, who, board, A, el, tapEl, sig }
  const TITLE = { prob: 'احتمالات', clock: 'ساعة', hund: 'لوحة المئة', pv: 'جدول المنازل', fr: 'نماذج الكسور', nl: 'خط الأعداد', bal: 'ميزان المعادلات', area: 'نموذج المساحة', ft: 'شجرة العوامل', uc: 'دائرة الوحدة', ag: 'زاوية', graph: 'رسم الدوال', tf: 'تحويلات هندسية', chart: 'رسم بياني', sh: 'شكل هندسي', venn: 'مخطط فن', vo: 'عملية رأسية', tb: 'جدول' };
  const NTK = new Set(['fm', 'graph', 'bal', 'uc', 'sh', 'ag', 'mani', 'tb', 'nl', 'tf', 'area', 'venn', 'seg', 'geo', 'chart', 'cas', 'g3']);
  function titleOf(o) { if (o.k === 'mani' && MX.MANI) return (MX.MANI[(o.d || {}).set || 'dn'] || {}).title || 'قطع حرة'; return TITLE[o.k] || ((MX.kinds[o.k] || {}).label) || ((MX.TILES || []).find(t => t[0] === o.k) || [])[2] || 'أداة رياضية' }
  function open(who, board, id) {
    if (P && P.id === id) return close();
    close();
    const A = api(board, id, who), el = document.createElement('div'); el.className = 'mxlp'; el.dir = 'rtl';
    P = { id, who, board, A, el, sig: '' }; document.body.appendChild(el);
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('click', onClick); el.addEventListener('change', onChange); el.addEventListener('input', onInput);
    render(); place(); tick();
  }
  function close() { if (!P) return; P.el.remove(); if (P.tapEl) P.tapEl.remove(); P = null; document.querySelectorAll('.mxlvb.on').forEach(b => b.classList.remove('on')) }
  MX.liveClose = close; MX.livePanel = () => { if (P) { P.sig = ''; render(); place() } };
  function render() {
    if (!P) return; const o = P.A.get(); if (!o) return close();
    const L = LIVE[o.k], dg = o.dg || MX.digits, dir = o.dir || 'ltr';
    const head = `<div class="mxlh"><b>⚡ ${esc(titleOf(o))}</b>
      <span class="mxlseg" title="شكل الأرقام"><button data-l="dg:ar" class="${dg === 'ar' ? 'on' : ''}">١٢٣</button><button data-l="dg:en" class="${dg !== 'ar' ? 'on' : ''}">123</button></span>
      ${NTK.has(o.k) ? `<span class="mxlseg" title="الرموز"><button data-l="nt:ar" class="${o.nt === 'ar' ? 'on' : ''}" title="رموز عربية من اليمين">س ص</button><button data-l="nt:en" class="${o.nt !== 'ar' ? 'on' : ''}" title="رموز لاتينية من اليسار">x y</button></span>` : ''}
      ${MX.FLIP.has(o.k) ? `<span class="mxlseg" title="اتجاه الكتابة"><button data-l="dir:rtl" class="${dir === 'rtl' ? 'on' : ''}" title="من اليمين لليسار">⇠ ع</button><button data-l="dir:ltr" class="${dir !== 'rtl' ? 'on' : ''}" title="من اليسار لليمين">E ⇢</button></span>` : ''}
      <button class="mxlx" data-l="x" title="إغلاق">✕</button></div>`;
    let body = ''; try { body = L && L.ui ? L.ui(o, P.A) : '' } catch (e) { console.warn('mx live', e) }
    const foot = `<div class="mxlf">${MX.kinds[o.k] && MX.kinds[o.k].edit ? '<button data-l="edit">✎ تعديل البيانات</button>' : ''}<button data-l="move">✋ تحريك وتكبير</button>${MX.TASKS && MX.TASKS[o.k === 'mani' ? (o.d || {}).set : o.k] ? '<button data-l="task">🎯 تحديات</button>' : ''}</div>`;
    P.el.innerHTML = head + (body ? `<div class="mxlb">${body}</div>` : `<div class="mxlb"><p class="mxlnote">${L ? '' : 'اختر شكل الأرقام والاتجاه، أو عدّل بيانات الأداة.'}</p></div>`) + foot;
    P.sig = JSON.stringify(o);
    tapLayer(o, L);
  }
  function syncPanel() {                         // the object changed (undo, another device, an animation) → redraw the panel
    if (!P || P.A.busy || P.A.base) return; const o = P.A.get(); if (!o) return; const sig = JSON.stringify(o); if (sig === P.sig) return;
    const f = document.activeElement; if (f && P.el.contains(f) && /INPUT|SELECT/.test(f.tagName)) return;
    render();
  }
  function refresh() { if (P) { P.sig = ''; syncPanel() } }
  function place() {
    if (!P) return; const o = P.A.get(); if (!o) return; const host = P.board.host.getBoundingClientRect(), el = P.el;
    let b; try { b = MX.box(o) } catch (e) { return }
    const sx = host.width / BW(), sy = host.height / BH(), L = host.left + b[0] * sx, R = host.left + b[2] * sx, T0 = host.top + b[1] * sy, B = host.top + b[3] * sy;
    if (innerWidth < 640) { el.classList.add('sheet'); el.style.width = ''; el.style.left = '0px'; el.style.top = 'auto'; if (P.tapEl) Object.assign(P.tapEl.style, { left: b[0] / BW() * 100 + '%', top: b[1] / BH() * 100 + '%', width: (b[2] - b[0]) / BW() * 100 + '%', height: (b[3] - b[1]) / BH() * 100 + '%' }); return }
    el.classList.remove('sheet');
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
    if (!P) return; const want = !!(L && (L.tap || L.grab) && (!L.tapOk || L.tapOk(o)));
    if (!want || !o.p) { if (P.tapEl) { P.tapEl.remove(); P.tapEl = null } return }
    if (P.tapEl) return;
    const t = document.createElement('div'); t.className = 'mxltap'; t.title = L.tapHint || 'المس الأداة'; P.board.host.appendChild(t); P.tapEl = t;
    const local = (e, ob) => {
      const p = P.board.pt(e), f = fr(ob.p); let x = p[0] - f[0], y = p[1] - f[1];
      if (ob.dir === 'rtl' && MX.FLIP.has(ob.k)) x = (f[2] - f[0]) - x;
      if (ob.a) { const cx = (f[2] - f[0]) / 2, cy = (f[3] - f[1]) / 2, a = -ob.a * Math.PI / 180, dx = x - cx, dy = y - cy; x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a) }
      return [x, y, f[2] - f[0], f[3] - f[1]];
    };
    let drag = null;
    t.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (!P) return; const ob = P.A.get(); if (!ob || !ob.p) return; const Lk = LIVE[ob.k], [x, y, w, h] = local(e, ob);
      if (Lk.grab) { const g = Lk.grab(ob, x, y, w, h); if (g != null) { drag = { g, pid: e.pointerId }; t.setPointerCapture(e.pointerId); return } }
      if (Lk.tap) Lk.tap(ob, x, y, w, h, P.A);
    });
    t.addEventListener('pointermove', e => { if (!drag || !P || e.pointerId !== drag.pid) return; const ob = P.A.get(); if (!ob) return; const [x, y, w, h] = local(e, ob); P.A.setLive(LIVE[ob.k].move(ob, drag.g, x, y, w, h)) });
    const up = e => { if (!drag || e.pointerId !== drag.pid) return; drag = null; if (P) P.A.endLive() };
    t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
    place();
  }
  function onClick(e) {
    const b = e.target.closest('[data-l]'); if (!b || !P) return; const a = b.dataset.l, A = P.A, o = A.get(); if (!o) return;
    if (a === 'x') return close();
    if (a.startsWith('dg:')) return A.replace(Object.assign({}, o, { dg: a.slice(3) }));
    if (a.startsWith('nt:')) return A.replace(Object.assign({}, o, { nt: a.slice(3) }));
    if (a.startsWith('dir:')) return A.replace(Object.assign({}, o, { dir: a.slice(4) }));
    if (a === 'task') { const who = P.who, k = o.k === 'mani' ? (o.d || {}).set : o.k; close(); return MX.openTasks(who, k) }
    if (a === 'move') { const id = P.id, who = P.who; close(); return MX.manipId && MX.manipId(who, id) }
    if (a === 'edit') { const k = MX.kinds[o.k]; if (k && k.edit) { MX.edNt = o.nt || 'en'; k.edit(o, nv => { MX.edNt = null; A.replace(Object.assign({}, nv, { dg: o.dg, dir: o.dir, nt: o.nt })) }) } return }
    const L = LIVE[o.k]; if (L && L.act) { if (A.busy) return; try { L.act(a, o, A, b) } catch (er) { console.warn('mx live', er) } }
  }
  function onInput(e) {                         // range sliders: live
    const t = e.target.closest('[data-rg]'); if (!t || !P) return; const o = P.A.get(), L = o && LIVE[o.k];
    const out = t.parentElement.querySelector('output'); if (out) out.textContent = P.A.dig(t.value);
    if (L && L.slide) try { P.A.setLive(L.slide(t.dataset.rg, +t.value, o)) } catch (er) { console.warn('mx live', er) }
  }
  function onChange(e) {
    if (e.target.closest('[data-rg]')) { if (P) P.A.endLive(); return }
    const t = e.target.closest('[data-in]'); if (!t || !P) return; const o = P.A.get(), L = o && LIVE[o.k];
    if (L && L.input) try { L.input(t.dataset.in, t.value, o, P.A, t) } catch (er) { console.warn('mx live', er) }
  }

  /* ---------- new tools take the toolbox's digits and direction, and open their live panel ---------- */
  const ins = MX.insert;
  MX.insert = function (obj, opts) {
    const o = Object.assign({}, obj); if (!o.dg) o.dg = MX.digits; if (!o.nt) o.nt = MX.ntDef; if (!o.dir && MX.FLIP.has(o.k)) o.dir = MX.dirDef;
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
        + `<div class="mxlrow2">${btn('rnd', '🎲 عدد عشوائي')}${btn('x10', '×' + A.dig(10))}${btn('d10', '÷' + A.dig(10))}${btn('exp', d.exp ? 'إخفاء الصورة الموسعة' : 'الصورة الموسعة')}${btn('bk', d.bk ? 'إخفاء قطع دينز' : '🧱 قطع دينز')}</div>`;
    },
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
  const num = (v, d) => { const n = +String(v == null ? '' : v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫]/g, '.'); return isFinite(n) ? n : d };

  /* =====================================================================  FRACTION MODELS  */
  LIVE.fr = {
    ui(o, A) {
      const d = o.d || {}, kind = d.kind || 'pie', n = clamp(d.n | 0 || 4, 1, kind === 'set' ? 40 : 24), k = Array.isArray(d.sel) ? d.sel.length : clamp(d.k | 0, 0, n);
      if (kind === 'wall') return `<p class="mxlnote">جدار الكسور يقارن الكسور ببعضها — غيّر نوع النموذج لتلوين الأجزاء.</p>` + row('النموذج', seg([['fk:pie', 'دائرة', 'pie'], ['fk:bar', 'شريط', 'bar'], ['fk:grid', 'شبكة', 'grid'], ['fk:set', 'مجموعة', 'set'], ['fk:wall', 'جدار', 'wall']], kind));
      return `<div class="mxlbig">${A.dig(k)} / ${A.dig(n)}</div>`
        + row('النموذج', seg([['fk:pie', 'دائرة', 'pie'], ['fk:bar', 'شريط', 'bar'], ['fk:grid', 'شبكة', 'grid'], ['fk:set', 'مجموعة', 'set'], ['fk:wall', 'جدار', 'wall']], kind))
        + row('المقام (الأجزاء)', `${btn('fn:-1', '−')}<b class="mxlv1">${A.dig(n)}</b>${btn('fn:1', '+')}`)
        + row('البسط (الملوّن)', `${btn('fkk:-1', '−')}<b class="mxlv1">${A.dig(k)}</b>${btn('fkk:1', '+')}`)
        + `<div class="mxlrow2">${btn('eq2', 'كسر مكافئ ×' + A.dig(2))}${btn('simp', 'بسّط')}${btn('rnd', '🎲 كسر عشوائي')}${Array.isArray(d.sel) ? btn('ord', 'رتّب الملوّن') : ''}</div><p class="mxlnote">المس أي جزء على السبورة لتلوينه أو مسحه.</p>`
        + `<p class="mxlnote">${A.dig(k)}/${A.dig(n)} = ${A.dig(Math.round(k / n * 1000) / 10)}% ${k > n ? '' : ''}</p>`;
    },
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
    ui(o, A) {
      const d = o.d || {}, r = nlRange(d), J = d.jumps || [], last = J.length ? +J[J.length - 1].b : (d.js != null ? d.js : r.a);
      return row('يبدأ / ينتهي', `<input class="mxli sm" data-in="a" value="${esc(r.a)}" dir="ltr"><input class="mxli sm" data-in="b" value="${esc(r.b)}" dir="ltr">`)
        + row('القفزة', `<input class="mxli sm" data-in="js" value="${esc(d.jst != null ? d.jst : r.st)}" dir="ltr" title="طول القفزة">${btn('jp:1', '↷ قفزة للأمام')}${btn('jp:-1', '↶ للخلف')}`)
        + `<p class="mxlnote">القفزات تبدأ من ${A.dig(last)} — النقاط: ${A.dig((d.pts || []).length)} — القفزات: ${A.dig(J.length)}</p>`
        + `<div class="mxlrow2">${btn('ju', '↩ تراجع عن آخر قفزة')}${btn('qz', (d.pts || []).some(p => p.sv === 2) ? 'أظهر قيم النقاط' : '؟ أخفِ قيم النقاط')}${btn('clr', '↺ مسح القفزات والنقاط', 'red')}</div>`
        + `<p class="mxlnote">المس خط الأعداد على السبورة لوضع نقطة، والمسها مرة ثانية لحذفها.</p>`;
    },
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
    ui(o, A) {
      const d = o.d || {}, q = d.q;
      if (!q) return `<p class="mxlnote">حوّل الميزان لمعادلة تحلّها خطوة بخطوة: ما تفعله بكفة تفعله بالأخرى.</p><div class="mxlrow2">${btn('new', '⚖ معادلة جديدة', 'big')}</div>`;
      const ok = q.lx === 1 && q.ln === 0 && q.rx === 0, bal = q.lx * q.xv + q.ln === q.rx * q.xv + q.rn;
      return `<div class="mxlbig">${A.fm(`${side(q.lx, q.ln)} ${bal ? '=' : '!='} ${side(q.rx, q.rn)}`, 32)}</div>`
        + row('على الكفتين', `${btn('b:n:-1', '−' + A.dig(1))}${btn('b:n:1', '+' + A.dig(1))}${btn('b:x:-1', '−' + A.sy('x'))}${btn('b:x:1', '+' + A.sy('x'))}`)
        + row('', `${btn('b:d:2', '÷' + A.dig(2))}${btn('b:d:3', '÷' + A.dig(3))}${btn('b:d:0', '÷ معامل ' + A.sy('x'))}${btn('b:m:2', '×' + A.dig(2))}`)
        + row('كفة واحدة', `${btn('b:L:1', '+' + A.dig(1) + ' للكفة الأولى')}${btn('b:R:1', '+' + A.dig(1) + ' للكفة الثانية')}`)
        + (ok ? `<p class="mxlnote" style="color:#1f9d55;font-weight:700">🎉 حُلّت المعادلة: ${A.fm(`x = ${q.rn}`, 20, '#1f9d55')}</p>` : '')
        + `<div class="mxlrow2">${btn('new', '⚖ معادلة جديدة')}${btn('show', (d.sx ? 'إخفاء قيمة ' : 'أظهر قيمة ') + A.sy('x'))}</div>`;
    },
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
    ui(o, A) {
      const d = o.d || {}, a = Math.abs(+d.a || 0), b = Math.abs(+d.b || 0);
      return `<div class="mxlbig" dir="ltr">${A.dig(a)} × ${A.dig(b)} = ${A.dig(a * b)}</div>`
        + row('العدد الأول', `${btn('a:a:-10', '−' + A.dig(10))}${btn('a:a:-1', '−' + A.dig(1))}${btn('a:a:1', '+' + A.dig(1))}${btn('a:a:10', '+' + A.dig(10))}`)
        + row('العدد الثاني', `${btn('a:b:-10', '−' + A.dig(10))}${btn('a:b:-1', '−' + A.dig(1))}${btn('a:b:1', '+' + A.dig(1))}${btn('a:b:10', '+' + A.dig(10))}`)
        + `<div class="mxlrow2">${btn('rnd', '🎲 مسألة عشوائية')}${btn('split', d.split === 0 ? 'جزّئ حسب المنازل' : 'بدون تجزئة')}${btn('tot', d.total === 0 ? 'أظهر الناتج' : '؟ أخفِ الناتج')}</div>`;
    },
    act(a, o, A) {
      const d = o.d || {};
      if (a.startsWith('a:')) { const [, k, v] = a.split(':'); return A.set({ [k]: clamp(Math.abs(+d[k] || 0) + +v, 1, 9999) }) }
      if (a === 'rnd') return A.set({ a: 11 + rnd(89), b: 2 + rnd(98) });
      if (a === 'split') return A.set({ split: d.split === 0 ? 1 : 0 });
      if (a === 'tot') return A.set({ total: d.total === 0 ? 1 : 0 });
    }
  };
  LIVE.ft = {
    ui(o, A) {
      const d = o.d || {}, n = clamp(Math.round(+d.n) || 60, 2, 99999);
      return `<div class="mxlbig">${A.dig(n)}</div>` + row('العدد', `${btn('n:-1', '−')}${btn('n:1', '+')}<input class="mxli sm" data-in="n" value="${n}" dir="ltr">`)
        + `<div class="mxlrow2">${btn('rnd', '🎲 عدد عشوائي')}${btn('n:x2', '×' + A.dig(2))}</div>`;
    },
    act(a, o, A) { const n = clamp(Math.round(+(o.d || {}).n) || 60, 2, 99999); if (a === 'rnd') return A.set({ n: [12, 18, 24, 30, 36, 40, 48, 54, 60, 72, 84, 90, 96, 100, 120, 144, 180, 210, 360][rnd(19)] }); if (a === 'n:x2') return A.set({ n: Math.min(99999, n * 2) }); if (a.startsWith('n:')) return A.set({ n: clamp(n + +a.slice(2), 2, 99999) }) },
    input(k, v, o, A) { const n = Math.round(num(v, 0)); if (n >= 2 && n <= 99999) A.set({ n }); else say('من ٢ إلى ٩٩٩٩٩', true) }
  };

  /* =====================================================================  UNIT CIRCLE / ANGLE  */
  LIVE.uc = {
    ui(o, A) {
      const d = o.d || {}, deg = ((+d.deg || 0) % 360 + 360) % 360, t = deg * Math.PI / 180, f = v => A.dig((Math.round(v * 1000) / 1000).toString());
      return rng('deg', deg, 0, 360, 1, 'الزاوية θ')
        + row('زوايا خاصة', [0, 30, 45, 60, 90, 120, 135, 150, 180, 270].map(v => btn('u:' + v, A.dig(v) + '°')).join(''))
        + `<div class="mxlrow2">${['sin', 'cos', 'tan'].map(n => { const v = Math[n](t); return Math.abs(v) > 1e9 ? '' : A.fm(`${n} θ = ${Math.round(v * 1000) / 1000}`, 19) }).join(' &nbsp; ')}</div>`
        + `<div class="mxlrow2">${btn('run', '▶ دوران كامل')}</div>`;
    },
    slide: (k, v) => ({ deg: v }),
    act(a, o, A) { if (a.startsWith('u:')) return A.set({ deg: +a.slice(2) }); if (a === 'run') { const d0 = +(o.d || {}).deg || 0; A.anim(5000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { deg: Math.round(d0 + 360 * t) % 360 }) }), () => A.set({ deg: d0 })) } }
  };
  LIVE.ag = {
    ui(o, A) {
      const d = o.d || {}, deg = clamp(num(d.deg, 60), 1, 359), kind = deg < 90 ? 'حادة' : deg === 90 ? 'قائمة' : deg < 180 ? 'منفرجة' : deg === 180 ? 'مستقيمة' : 'منعكسة';
      return `<div class="mxlbig">${A.dig(deg)}° <small style="font-size:16px;color:#5f6b84">${kind}</small></div>` + rng('deg', deg, 1, 359, 1, 'القياس')
        + row('', [30, 45, 60, 90, 120, 135, 180, 270].map(v => btn('g:' + v, A.dig(v) + '°')).join(''))
        + `<div class="mxlrow2">${btn('rnd', '🎲 زاوية عشوائية')}${btn('run', '▶ من ٠ إلى ٣٦٠')}</div>`;
    },
    slide: (k, v) => ({ deg: v }),
    act(a, o, A) { if (a.startsWith('g:')) return A.set({ deg: +a.slice(2) }); if (a === 'rnd') return A.set({ deg: 5 * (2 + rnd(68)) }); if (a === 'run') { const d0 = num((o.d || {}).deg, 60); A.anim(5000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { deg: Math.max(1, Math.round(359 * t)) }) }), () => A.set({ deg: d0 })) } }
  };

  /* =====================================================================  GRAPHS: parameters as live sliders  */
  function gParams(d) { const set = new Set(); (d.fns || []).forEach(f => { try { const q = MX.parseEq(f.e, !!d.deg); (q.c.par || []).forEach(p => set.add(p)); if (q.bound) (q.bound.c.par || []).forEach(p => set.add(p)) } catch (e) { } }); return [...set].sort() }
  LIVE.graph = {
    ui(o, A) {
      const d = o.d || {}, ps = gParams(d), P0 = d.par || {};
      const eqs = (d.fns || []).map((f, i) => `<div class="mxlr"><span class="mxdot" style="background:${esc(f.c || '#2f5bd3')}"></span><input class="mxli" data-in="e${i}" value="${esc(o.nt === 'ar' ? A.dig(MX.toAr(f.e)) : f.e)}" dir="${o.nt === 'ar' ? 'rtl' : 'ltr'}"></div>`).join('');
      return eqs + (ps.length ? ps.map(p => rng('p:' + p, P0[p] != null ? P0[p] : 1, -10, 10, .1, A.sy(p))).join('') + `<div class="mxlrow2">${btn('anim', '▶ حرّك ' + A.sy(ps[0]))}${btn('p0', '↺ القيم ١')}</div>` : `<p class="mxlnote">اكتب معادلة فيها حرف مثل y = a·x² + b لتظهر له شريحة تحرّك الرسم مباشرة.</p>`)
        + `<div class="mxlrow2">${btn('add', '＋ معادلة')}${btn('zi', '🔍＋ تكبير')}${btn('zo', '🔍− تصغير')}</div>`;
    },
    slide: (k, v, o) => ({ par: Object.assign({}, (o.d || {}).par, { [k.slice(2)]: v }) }),
    act(a, o, A) {
      const d = o.d || {};
      if (a === 'add') return A.set({ fns: (d.fns || []).concat([{ e: 'y=a*x+1', c: MX.PAL[(d.fns || []).length % 6] }]) });
      if (a === 'p0') return A.set({ par: {} });
      if (a === 'zi' || a === 'zo') { const f = a === 'zi' ? .5 : 2, c = k => ((+d[k + 'min'] || -10) + (+d[k + 'max'] || 10)) / 2, h = k => ((+d[k + 'max'] || 10) - (+d[k + 'min'] || -10)) / 2 * f; return A.set({ xmin: c('x') - h('x'), xmax: c('x') + h('x'), ymin: c('y') - h('y'), ymax: c('y') + h('y') }) }
      if (a === 'anim') { const p = gParams(d)[0]; if (!p) return; const v0 = (d.par || {})[p] != null ? d.par[p] : 1; A.anim(5000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { par: Object.assign({}, o0.d.par, { [p]: Math.round((-5 + 10 * (t < .5 ? t * 2 : 2 - t * 2)) * 10) / 10 }) }) }), () => A.set({ par: Object.assign({}, d.par, { [p]: v0 }) })) }
    },
    input(k, v, o, A) { v = MX.unAr(v).replace(/×/g, '*'); const i = +k.slice(1), fns = ((o.d || {}).fns || []).map(f => Object.assign({}, f)); if (!fns[i]) return; if (!String(v).trim()) fns.splice(i, 1); else { try { MX.parseEq(v, !!(o.d || {}).deg) } catch (e) { return say('المعادلة غير مفهومة', true) } fns[i].e = v } A.set({ fns }) }
  };

  /* =====================================================================  TRANSFORMATIONS  */
  LIVE.tf = {
    ui(o, A) {
      const d = o.d || {}, t = d.type || 'trans';
      return row('التحويل', seg([['t:trans', 'انسحاب', 'trans'], ['t:refx', 'انعكاس ' + A.sy('x'), 'refx'], ['t:refy', 'انعكاس ' + A.sy('y'), 'refy'], ['t:rot', 'دوران', 'rot'], ['t:dil', 'تمدد', 'dil']], t))
        + (t === 'trans' ? rng('a', d.a == null ? 3 : +d.a, -8, 8, 1, 'أفقي') + rng('b', d.b == null ? 2 : +d.b, -8, 8, 1, 'رأسي') : t === 'rot' ? rng('a', d.a == null ? 90 : +d.a, -270, 270, 90, 'الزاوية') : t === 'dil' ? rng('a', d.a == null ? 2 : +d.a, .5, 3, .5, 'المعامل') : '')
        + `<div class="mxlrow2">${btn('arr', d.arrows === 0 ? 'أظهر الأسهم' : 'إخفاء الأسهم')}</div>`;
    },
    slide: (k, v) => ({ [k]: v }),
    act(a, o, A) { const d = o.d || {}; if (a.startsWith('t:')) { const t = a.slice(2); return A.set({ type: t, a: t === 'rot' ? 90 : t === 'dil' ? 2 : 3, b: 2 }) } if (a === 'arr') return A.set({ arrows: d.arrows === 0 ? 1 : 0 }) }
  };

  /* =====================================================================  CHARTS: change the data with +/−  */
  LIVE.chart = {
    ui(o, A) {
      const d = o.d || {}, rows = d.rows || [], t = d.type || 'bar';
      if (['hist', 'dot', 'box'].includes(t)) return row('النوع', seg([['ct:bar', 'أعمدة', 'bar'], ['ct:line', 'خط', 'line'], ['ct:pie', 'دائري', 'pie'], ['ct:hist', 'مدرج', 'hist'], ['ct:dot', 'نقطي', 'dot'], ['ct:box', 'صندوق', 'box']], t)) + `<p class="mxlnote">عدّل الأرقام الخام من «تعديل البيانات».</p>`;
      return row('النوع', seg([['ct:bar', 'أعمدة', 'bar'], ['ct:hbar', 'أفقي', 'hbar'], ['ct:line', 'خط', 'line'], ['ct:pie', 'دائري', 'pie'], ['ct:dot', 'نقطي', 'dot']], t))
        + `<table class="mxlt">${rows.map((r, i) => `<tr><td><b>${esc(A.dig(r[0]))}</b></td><td>${btn('cv:' + i + ':-1', '−')}</td><td><b>${A.dig(r[1])}</b></td><td>${btn('cv:' + i + ':1', '+')}</td></tr>`).join('')}</table>`
        + `<p class="mxlnote">المجموع ${A.dig(rows.reduce((a, r) => a + (+r[1] || 0), 0))} · المتوسط ${A.dig(rows.length ? Math.round(rows.reduce((a, r) => a + (+r[1] || 0), 0) / rows.length * 100) / 100 : 0)} · الأكبر ${A.dig(rows.length ? Math.max(...rows.map(r => +r[1] || 0)) : 0)}</p>`;
    },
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
    ui(o, A) {
      const d = o.d || {}, k = d.s || 'tri-right';
      if (SOLID[k]) { const [F, E, V, nm] = SOLID[k];
        return `<div class="mxlbig" style="font-size:22px">${nm}</div><table class="mxlt"><tr><th>الأوجه</th><th>الأحرف</th><th>الرؤوس</th></tr><tr><td><b>${A.dig(F)}</b></td><td><b>${A.dig(E)}</b></td><td><b>${A.dig(V)}</b></td></tr></table>`
          + (V ? `<p class="mxlnote" dir="ltr" style="text-align:center">${A.dig(`${F} + ${V} − ${E} = ${F + V - E}`)} (أويلر)</p>` : '<p class="mxlnote">المجسمات المنحنية لا تنطبق عليها صيغة أويلر.</p>')
          + `<div class="mxlrow2">${btn('r3', d.r3 && !d.net ? '↺ الرسم الأصلي' : '🔄 مجسم ثلاثي الأبعاد', d.r3 && !d.net ? '' : 'big')}${btn('spin', '▶ لفّة كاملة')}${k !== 'sph' ? btn('net', d.net ? '🧊 رجّع المجسم' : '🗺 افرد الشبكة') : ''}</div>`
          + (d.r3 && !d.net ? `<div class="mxlrow2">${btn('vx', d.vx ? 'إخفاء الرؤوس' : '🔴 لوّن الرؤوس')}${btn('hd', d.hid === 0 ? 'أظهر الأحرف المخفية' : 'إخفاء الأحرف المخفية')}</div><p class="mxlnote">اسحب المقبض الدائري على السبورة لتدوير المجسم في كل الاتجاهات.</p>` : '')
          + row('مجسم آخر', Object.keys(SOLID).map(x => btn('so:' + x, SOLID[x][3], x === k ? 'big' : '')).join('')); }
      if (k === 'circ') { const v = +d.rv || 3; return rng('rv', v, .5, 20, .5, 'نصف القطر') + row('اعرض', seg([['cs:r', 'نصف القطر', 'r'], ['cs:d', 'القطر', 'd']], d.show || 'r'))
          + `<p class="mxlnote">نصف القطر ${A.dig(v)} · القطر ${A.dig(2 * v)} · المحيط ≈ ${A.dig(Math.round(2 * Math.PI * v * 100) / 100)} · المساحة ≈ ${A.dig(Math.round(Math.PI * v * v * 100) / 100)}</p>`
          + `<div class="mxlrow2">${btn('mz', d.mz ? 'إخفاء المحيط والمساحة' : '📏 اكتب المحيط والمساحة على الدائرة')}</div>` }
      if (k === 'sector') { const ang = clamp(num(d.ang, 70), 1, 359); return rng('ang', ang, 1, 359, 1, 'زاوية القطاع') + `<p class="mxlnote">${A.dig(ang)}° = ${A.dig(Math.round(ang / 360 * 1000) / 10)}% من الدائرة — اسحب المقبض على السبورة.</p>` }
      if (!MX.POLY || !MX.POLY[k]) return `<p class="mxlnote">غيّر الحجم واللون من «تعديل البيانات».</p>`;
      const cv = d.cv || MX.polyStart(o) || [], ang = cv.length ? MX.polyAngles(cv.map(q => [q[0] * 100, q[1] * 100])) : [], sum = Math.round(ang.reduce((a, b) => a + b, 0));
      return `<p class="mxlnote">اسحب الرؤوس البرتقالية على السبورة — القياسات تتغير مباشرة.</p>`
        + `<div class="mxlbig" style="font-size:20px">مجموع الزوايا = ${A.dig(sum)}° ${cv.length >= 3 ? `<small style="font-size:13px;color:#5f6b84">(${A.dig(cv.length - 2)} × ${A.dig(180)}°)</small>` : ''}</div>`
        + row('عدد الأضلاع', [3, 4, 5, 6, 8].map(n => btn('rg:' + n, A.dig(n))).join(''))
        + `<div class="mxlrow2">${btn('ma', !d.cv || d.ma === 0 ? '📐 أظهر الزوايا' : 'إخفاء الزوايا')}${btn('ms', d.ms ? 'إخفاء الأطوال' : '📏 أظهر أطوال الأضلاع')}${btn('rs', '↺ الشكل الأصلي')}</div>`;
    },
    act(a, o, A) {
      const d = o.d || {};
      if (a.startsWith('so:')) return A.set({ s: a.slice(3) });
      if (a === 'r3') return A.set(d.r3 && !d.net ? { r3: null, net: 0 } : { r3: d.r3 || { x: -22, y: 32 }, net: 0 });
      if (a === 'net') return A.set({ net: d.net ? 0 : 1, r3: d.r3 || { x: -22, y: 32 } });
      if (a === 'vx') return A.set({ vx: d.vx ? 0 : 1 });
      if (a.startsWith('cs:')) return A.set({ show: a.slice(3) });
      if (a === 'mz') return A.set({ mz: d.mz ? 0 : 1, rv: +d.rv || 3, r: 'r = ' + (+d.rv || 3) });
      if (a === 'hd') return A.set({ hid: d.hid === 0 ? 1 : 0 });
      if (a === 'spin') { const r0 = d.r3 || { x: -22, y: 32 }; A.anim(4000, (t, o0) => Object.assign({}, o0, { d: Object.assign({}, o0.d, { net: 0, r3: { x: r0.x, y: Math.round(r0.y + 360 * t) } }) }), () => A.set({ net: 0, r3: r0 })) }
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
    ui(o, A) {
      const d = o.d || {}, n = d.n === 3 ? 3 : 2, L = d.labels || ['A', 'B', 'C'], reg = d.reg || {}, cnt = k => String(reg[k] || '').split(/[,،]\s*/).filter(Boolean).length;
      return row('عدد المجموعات', seg([['vn:2', A.dig(2), 2], ['vn:3', A.dig(3), 3]], n))
        + row('الأسماء', L.slice(0, n).map((t, i) => `<input class="mxli sm" data-in="L${i}" value="${esc(t)}">`).join(''))
        + (n === 3 ? VR3 : VR2).map(([k, t]) => row(esc(t.replace(/A/g, L[0]).replace(/B/g, L[1]).replace(/C/g, L[2] || 'C')) + ` <small>(${A.dig(cnt(k))})</small>`, `<input class="mxli" data-in="r:${k}" value="${esc(reg[k] || '')}" placeholder="افصل بفاصلة">`)).join('')
        + `<p class="mxlnote">اكتب العناصر مفصولة بفاصلة، وتظهر داخل المنطقة على السبورة.</p>`;
    },
    act(a, o, A) { if (a.startsWith('vn:')) { const n = +a.slice(3), g = n === 3 ? A.grow(600, 520) : null; return A.set({ n }, g ? { p: g } : null) } },
    input(k, v, o, A) { const d = o.d || {}; if (k[0] === 'L') { const L = (d.labels || ['A', 'B', 'C']).slice(); L[+k.slice(1)] = String(v).slice(0, 20); return A.set({ labels: L }) } if (k.startsWith('r:')) return A.set({ reg: Object.assign({}, d.reg, { [k.slice(2)]: String(v).slice(0, 200) }) }) }
  };

  /* =====================================================================  VERTICAL OPERATIONS: the answer step by step  */
  LIVE.vo = {
    ui(o, A) {
      const d = o.d || {}, op = d.op || '+';
      return row('العملية', seg([['op:+', '+', '+'], ['op:−', '−', '−'], ['op:×', '×', '×'], ['op:÷', '÷', '÷']], op))
        + row('العددان', `<input class="mxli sm" data-in="a" value="${esc(d.a == null ? '' : d.a)}" dir="ltr"><input class="mxli sm" data-in="b" value="${esc(d.b == null ? '' : d.b)}" dir="ltr">`)
        + (op === '÷' ? `<div class="mxlrow2">${btn('sh', d.show === 0 ? 'أظهر الناتج' : '؟ أخفِ الناتج')}${btn('st', d.steps === 0 ? 'أظهر الخطوات' : 'إخفاء الخطوات')}</div>`
          : `<div class="mxlrow2">${btn('rv0', '؟ أخفِ الناتج')}${btn('rv1', '👣 أظهر خانة')}${btn('rvA', 'أظهر الكل')}${op === '×' ? btn('st', d.steps ? 'إخفاء الضرب الجزئي' : 'الضرب الجزئي') : btn('cr', d.cr ? 'إخفاء خانات الحمل' : 'خانات الحمل')}</div>`)
        + `<div class="mxlrow2">${btn('rnd', '🎲 مسألة عشوائية')}</div><p class="mxlnote">أخفِ الناتج ثم أظهره خانة خانة من اليمين بينما يحلّ الطلاب.</p>`;
    },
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
    ui(o, A) { const d = o.d || {}; return `<p class="mxlnote">المس أي خلية في الجدول على السبورة لإخفاء قيمتها (؟) — مناسب لجداول القيم والأنماط.</p><p class="mxlnote">المخفي: ${A.dig((d.hid || []).length)}</p><div class="mxlrow2">${btn('h3', '🎲 أخفِ ٣ خلايا')}${btn('hc', 'أخفِ آخر عمود')}${btn('sh', '👁 أظهر الكل')}</div>` },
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
    knobs(o, w, h) { const d = o.d || {}, r = Math.min(w, h) / 2 - (d.coords ? 120 : 62), t = (+d.deg || 0) * Math.PI / 180; return [{ id: 'p', x: w / 2 + r * Math.cos(t), y: h / 2 - r * Math.sin(t), c: '#e0242f', tip: 'اسحب النقطة على الدائرة' }] },
    knobMove(o, id, x, y, w, h) { let dg = Math.atan2(-(y - h / 2), x - w / 2) * 180 / Math.PI; dg = (dg + 360) % 360; const sp = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330, 360].find(v => Math.abs(v - dg) < 2.5); return { deg: Math.round(sp != null ? sp % 360 : dg) } }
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
    knobGrab(o, id, x, y) { return { x, y, r: Object.assign({ x: -22, y: 32 }, (o.d || {}).r3) } },
    knobMove(o, id, x, y, w, h, g) { if (id === 'sa') { const r = Math.min(w, h) / 2 - 24, a = Math.atan2(y - h / 2, x - (w / 2 - r * .3)) * 180 / Math.PI; return { ang: clamp(Math.round(Math.abs(a) * 2), 1, 359) } } if (id === 'rot') return { r3: { x: Math.round(clamp(g.r.x - (y - g.y) * .6, -89, 89)), y: Math.round(g.r.y + (x - g.x) * .6) } };
      const d = o.d || {}, cv = (d.cv || MX.polyStart(o) || []).map(q => q.slice()); if (!cv[+id]) return null; cv[+id] = [Math.round(clamp(x / w, .02, .98) * 1000) / 1000, Math.round(clamp(y / h, .02, .98) * 1000) / 1000]; return { cv, ma: d.cv ? (d.ma === 0 ? 0 : 1) : 1 } }
  });

  /* ---------- styles ---------- */
  const css = document.createElement('style'); css.id = 'mxlivecss';
  css.textContent = `
  .mxlv{position:absolute;inset:0;pointer-events:none;z-index:6}
  .mxlvb{position:absolute;z-index:4;transform:translate(-45%,-55%);pointer-events:auto;width:30px;height:30px;border-radius:50%;border:2px solid #fff;background:#7b3fc4;color:#fff;font-size:15px;line-height:1;display:grid;place-items:center;box-shadow:0 3px 10px rgba(60,30,120,.35);cursor:pointer;opacity:.82;padding:0}
  .mxlvb:hover,.mxlvb.on{opacity:1;transform:translate(-45%,-55%) scale(1.12);background:#e07b16}
  .mxdt0{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.25);margin-inline-end:5px;vertical-align:-1px}
  .mxfi{vertical-align:middle;max-width:100%}
  .mxsurf{position:absolute;z-index:1;pointer-events:auto;cursor:grab;touch-action:none;border-radius:16px}
  .mxkn{position:absolute;z-index:3;pointer-events:auto;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:var(--kc);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);cursor:grab;opacity:.78;touch-action:none;transition:transform .12s,opacity .12s}
  .mxkn:hover,.mxkn.drag{opacity:1;transform:scale(1.3)}.mxkn.drag{cursor:grabbing}
  .mxkn.ic{width:34px;height:34px;margin:-17px 0 0 -17px;background:#fff;color:#22304f;border:1.5px solid #d9deea;border-radius:11px;display:grid;place-items:center;font-size:17px;line-height:1;cursor:pointer;opacity:1!important}.mxkn.ic:hover{background:#f4eefc;transform:none}
  .mxlp .mxlb .mxgt{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}.mxlp .mxlb .mxgt button{padding:5px 2px;display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:11px}.mxlp .mxlb .mxgt button svg{width:23px;height:23px;color:#5a2ea6}.mxlp .mxlb .mxgt button span{font-size:11px;line-height:1.2;text-align:center}.mxlp .mxlb .mxgt button.on{background:#7b3fc4;border-color:#7b3fc4;color:#fff}.mxlp .mxlb .mxgt button.on svg{color:#fff}
  .mxlnote.hint{background:#fff7ea;border-radius:10px;padding:6px 10px;color:#8a4a06;font-weight:700}.mxrd summary{cursor:pointer;font-weight:700;font-size:14px;color:#5a2ea6;padding:3px 0}.mxrd .mxlrow2{margin-top:6px}
  .mxkn.sm{width:18px;height:18px;margin:-9px 0 0 -9px;border-width:2px;opacity:.55}.mxkn.sm.on{opacity:.9}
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
  .mxlb button.big:not(.mxlseg button){background:#7b3fc4;color:#fff;border-color:#7b3fc4;font-size:16px;padding:9px 16px}
  .mxlb button.big:not(.mxlseg button):hover{background:#6a32ad}
  .mxlb button.red:not(.mxlseg button){color:#c0392b}
  .mxlgo{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .mxlrow2{display:flex;gap:6px;flex-wrap:wrap}
  .mxlv1{min-width:34px;text-align:center;font-size:18px}
  .mxlbig{font-size:34px;font-weight:800;text-align:center;color:#1d2640;letter-spacing:1px}
  .mxli{flex:1;min-width:120px;border:1px solid #dfe3ee;border-radius:10px;padding:8px 10px;font:inherit;font-size:16px}
  .mxli.sm{flex:0 0 76px;min-width:0;text-align:center}
  .mxlsl{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:#56617a}.mxlsl span{min-width:60px}.mxlsl input{flex:1;accent-color:#7b3fc4}.mxlsl output{min-width:44px;text-align:center;color:#1d2640;font-size:15px}
  .mxdot{width:14px;height:14px;border-radius:50%;flex:0 0 14px}
  .mxlnote{margin:0;font-size:13px;color:#5f6b84;line-height:1.6}
  .mxlt{width:100%;border-collapse:collapse;font-size:13.5px;text-align:center}
  .mxlt th{background:#f3eefc;color:#5a2ea6;padding:5px 4px;font-weight:700}.mxlt td{padding:4px;border-bottom:1px solid #f0f2f7}
  .mxlt tr.tot td{font-weight:700;background:#fafbfd}
  .mxlf{display:flex;gap:6px;padding:8px 12px 12px;border-top:1px solid #eef0f6;flex-wrap:wrap}
  .mxlf button{flex:1;border:1px solid #dfe3ee;background:#fff;border-radius:10px;padding:7px 10px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;color:#3b4763}
  @media (hover:hover){.mxlvb{opacity:.28}.mxkn{opacity:.4}.mxkn.sm{opacity:.3}.mxkn.sm.on{opacity:.55}}
  .mxlvb.near{opacity:.85}.mxkn.near{opacity:.85}.mxkn.sm.near{opacity:.7}
  .mxlvb:hover,.mxkn:hover{opacity:1}
  .mxlp.sheet{left:0!important;right:0;bottom:0;top:auto!important;width:auto!important;max-height:52vh;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}
  .mxlp.sheet .mxlb button:not(.mxlseg button){padding:9px 12px;font-size:15px}
  `;
  document.head.appendChild(css);
})(window);

/* BoardMath: the math toolbox that sits on the board toolbar.
   - dock (tile menu), insertion at the centre of the board, and the "manipulator" (select / move / rotate / resize / edit / copy / delete)
   - everything is written through the board's own commit / sink / history, so undo, redo and realtime sync work exactly like pen strokes. */
(function (G) {
  'use strict';
  const MX = G.MX, $ = (s, r) => (r || document).querySelector(s);
  const KINDS = MX.kinds = {};           // kind -> { label, edit(obj, cb) }
  const ROTATABLE = new Set(['ruler', 'sqr', 'prot', 'sh', 'ag', 'fr', 'tb', 'nl']);
  const TEXTUAL = new Set(['fm', 'vo']);
  const uidf = () => (typeof uid === 'function' ? uid() : Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  const say = (m, red) => { try { toast(m, red) } catch (e) { } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fr = p => [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])];

  /* ---------- which board / toolbar are we acting on ---------- */
  MX.cur = null;                    // { board, tool, who }
  function ctxFor(who) {
    try { if (who === 't') return { board: tBoard, tool: tTool, who }; return { board: S.board, tool: S.tool, who } } catch (e) { return null }
  }

  /* ---------- writing to the board ---------- */
  function put(board, id, o) { board.map.set(id, o); board.mark(board.target); board.sink.write(id, o) }
  function del(board, id) { board.map.delete(id); board.mark(board.target); board.sink.remove(id) }
  function keep(id) { try { ACTIVE.add(id); setTimeout(() => ACTIVE.delete(id), 700) } catch (e) { } }
  MX.insert = function (obj, opts) {
    const c = MX.cur || ctxFor(typeof ROLE !== 'undefined' && ROLE === 't' ? 't' : 's'); if (!c || !c.board || !c.board.map) { say('افتح حصة أولًا', true); return null }
    const o = Object.assign({ t: 'mx' }, obj), id = uidf(), b = c.board;
    if (!o.c) { try { o.c = c.tool.get().c } catch (e) { } if (!o.c || /^#?(e0242f|ffffff)$/i.test(o.c)) o.c = '#15213a' }
    if (!o.w) o.w = 4;
    place(o, (opts && opts.at) || null);
    keep(id); b.commit(id, o); manip(c, id);
    return id;
  };
  const FRAME = {
    graph: [640, 384], nl: [900, 150], ag: [420, 260], prot: [480, 270], sqr: [300, 300], tb: null, ruler: null, fr: null, sh: [380, 320]
  };
  function sizeOf(o) {
    const d = o.d || {};
    if (MX.SZ && MX.SZ[o.k]) return MX.SZ[o.k](d);
    if (o.k === 'fr') return d.kind === 'wall' ? [840, 460] : d.kind === 'bar' ? [560, 210] : d.kind === 'grid' ? [340, 400] : d.kind === 'set' ? [480, 380] : [280, 330];
    if (o.k === 'ruler') { const cm = d.cm || 15; return [Math.min(1500, cm * 60), 70] }
    if (o.k === 'prot') return d.full ? [400, 400] : [480, 270];
    if (o.k === 'sqr') return d.k === 'sq3060' ? [240, 416] : [330, 330];
    if (o.k === 'tb') return [clamp((d.c || 3) * 150, 200, 1200), clamp((d.r || 3) * 70, 70, 800)];
    if (o.k === 'sh') { const s = d.s || ''; return /^(cube|cuboid|cyl|cone|pyr|sph|tprism)$/.test(s) ? [360, 320] : /^(circ|semi|sector)$/.test(s) ? [320, 320] : [380, 320] }
    return FRAME[o.k] || [400, 300];
  }
  MX.sizeOf = sizeOf; MX.FRAME = FRAME; MX.ROTATABLE = ROTATABLE; MX.UNIFORM = new Set(['prot', 'sqr', 'sh', 'ag', 'fr']);
  let nudge = 0;
  function place(o, at) {
    if (o.p && !at) return o;
    const cx = (at ? at[0] : W / 2) + nudge, cy = (at ? at[1] : H / 2) + nudge; nudge = (nudge + 36) % 180;
    if (TEXTUAL.has(o.k)) { const bx = MX.box(Object.assign({}, o, { x: 0, y: 0 })), w = bx[2] - bx[0], h = bx[3] - bx[1]; o.x = Math.round(cx - w / 2); o.y = Math.round(cy - h / 2); return o }
    const [w, h] = sizeOf(o), px = w > W - 16 ? cx - w / 2 : clamp(cx - w / 2, 8, W - w - 8), py = h > H - 16 ? Math.max(8, cy - h / 2) : clamp(cy - h / 2, 8, H - h - 8); o.p = [px, py, px + w, py + h].map(Math.round); return o;       // kept inside the board
  }

  /* =========================================================  the manipulator  */
  let M = null;
  function manip(c, selectId) {
    if (M) { M.select(selectId); return }
    const board = c.board, host = board.host;
    const ov = document.createElement('div'); ov.className = 'mxm'; host.appendChild(ov);
    const box = document.createElement('div'); box.className = 'mxbox'; box.hidden = true;
    box.innerHTML = '<i class="mx-rot" data-h="rot" title="تدوير"></i><i class="mx-rotl"></i><i class="mx-se" data-h="se" title="تغيير الحجم"></i>'; ov.appendChild(box);
    const bar = document.createElement('div'); bar.className = 'mxbar';
    bar.innerHTML = `<span class="mxbt">حرّك أو دوّر أو كبّر العنصر</span><button data-a="edit" title="تعديل البيانات">✎ تعديل</button><button data-a="dup" title="نسخ">⧉ نسخ</button><button data-a="del" class="red" title="حذف">🗑 حذف</button><button data-a="done" class="ok">✓ تم</button>`;
    host.appendChild(bar);
    M = { c, board, ov, box, bar, id: null, drag: null };
    /* while dragging, the object is taken out of the base layer (painted once) and drawn on a light live canvas each frame */
    const live = document.createElement('canvas'); live.className = 'lyr mxlive'; live.hidden = true; host.appendChild(live); const lctx = live.getContext('2d');
    G.MXHIDE = G.MXHIDE || new Set();
    const liveOn = id => { const base = board.L[board.target].cv; live.width = base.width; live.height = base.height; live.hidden = false; G.MXHIDE.add(id); board.mark(board.target); frame() };
    const liveOff = id => { clearTimeout(crispT); dirty = null; G.MXHIDE.delete(id); live.hidden = true; lctx.clearRect(0, 0, live.width, live.height); board.mark(board.target) };
    let rafL = 0; const schedule = () => { if (!rafL) rafL = requestAnimationFrame(frame) };
    /* only the region the object occupied last frame is cleared (cheap), not the whole board-sized canvas */
    let dirty = null, crispT = 0, crispMs = 0;
    const area = v => { const b = MX.box(v), k = board.k, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, r = Math.hypot(b[2] - b[0], b[3] - b[1]) / 2 + 48; return [(cx - r) * k, (cy - r) * k, 2 * r * k, 2 * r * k] };
    function paintLive(v, stretch) {
      const a = area(v), u = dirty ? [Math.min(a[0], dirty[0]), Math.min(a[1], dirty[1]), Math.max(a[0] + a[2], dirty[0] + dirty[2]), Math.max(a[1] + a[3], dirty[1] + dirty[3])] : [a[0], a[1], a[0] + a[2], a[1] + a[3]];
      lctx.clearRect(u[0] - 2, u[1] - 2, u[2] - u[0] + 4, u[3] - u[1] + 4); dirty = a;
      if (stretch && M.drag.orig && MX.drawStretch(lctx, v, board.k, M.drag.orig)) return false;
      const t0 = performance.now(); MX.draw(lctx, v, board.k); crispMs = performance.now() - t0; return true;
    }
    function frame() {
      rafL = 0; if (!M || M.ov !== ov || !M.id) return; const v = board.map.get(M.id);
      if (M.drag && v) {
        const resizing = M.drag.mode === 'se', stretch = resizing && crispMs > 7;
        const crisp = paintLive(v, stretch);
        if (!crisp) { clearTimeout(crispT); crispT = setTimeout(() => { if (M && M.drag && M.id) { const w = board.map.get(M.id); if (w) paintLive(w, false) } }, 110) }
      }
      layout();
    }
    const pt = e => board.pt(e);
    const inside = (v, p) => {
      if (!v || v.t !== 'mx') return false; const b = MX.box(v); if (!b) return false;
      if (v.a && ROTATABLE.has(v.k)) { const f = fr(v.p), cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2, a = -v.a * Math.PI / 180, dx = p[0] - cx, dy = p[1] - cy, x = cx + dx * Math.cos(a) - dy * Math.sin(a), y = cy + dx * Math.sin(a) + dy * Math.cos(a); return x >= f[0] - 12 && x <= f[2] + 12 && y >= f[1] - 12 && y <= f[3] + 12 }
      return p[0] >= b[0] - 10 && p[0] <= b[2] + 10 && p[1] >= b[1] - 10 && p[1] <= b[3] + 10;
    };
    const hit = p => { const ks = [...board.map.keys()].sort().reverse(); for (const k of ks) if (inside(board.map.get(k), p)) return k; return null };
    M.select = id => { M.id = id; layout() };
    function layout() {
      if (!M || M.ov !== ov) return;
      const v = M.id && board.map.get(M.id); if (!v) { box.hidden = true; M.id = null; bar.classList.remove('has'); return }
      bar.classList.add('has'); box.hidden = false; $('.mxbt', bar).textContent = (KINDS[v.k] && KINDS[v.k].label) || 'عنصر';
      let b, rot = 0, rotatable = false; if (ROTATABLE.has(v.k)) { b = fr(v.p); b = [b[0] - 6, b[1] - 6, b[2] + 6, b[3] + 6]; rot = v.a || 0; rotatable = true } else b = MX.box(v);
      Object.assign(box.style, { left: b[0] / W * 100 + '%', top: b[1] / H * 100 + '%', width: (b[2] - b[0]) / W * 100 + '%', height: (b[3] - b[1]) / H * 100 + '%', transform: `rotate(${rot}deg)` });
      box.classList.toggle('norot', !rotatable);
    }
    const shift = (o, dx, dy) => { const n = Object.assign({}, o); if (o.p) n.p = o.p.map((q, i) => Math.round((q + (i % 2 ? dy : dx)) * 10) / 10); if (typeof o.x === 'number') { n.x = Math.round(o.x + dx); n.y = Math.round(o.y + dy) } return n };
    let sendT = 0; const sync = (final) => { const now = performance.now(); if (!final && now - sendT < 80) return; sendT = now; board.sink.write(M.id, board.map.get(M.id)) };
    const down = e => {
      if (e.button > 0) return; e.preventDefault(); const p = pt(e), h = e.target.dataset && e.target.dataset.h;
      let v = M.id && board.map.get(M.id);
      if (h && v) { M.drag = { mode: h, orig: v, p0: p, pid: e.pointerId } }
      else if (v && inside(v, p)) M.drag = { mode: 'move', orig: v, p0: p, pid: e.pointerId };
      else { const id = hit(p); if (id) { M.select(id); v = board.map.get(id); M.drag = { mode: 'move', orig: v, p0: p, pid: e.pointerId } } else { M.select(null); return } }
      keep(M.id); ACTIVE.add(M.id); ov.setPointerCapture(e.pointerId); M.drag.moved = false;
    };
    const move = e => {
      const d = M.drag; if (!d || e.pointerId !== d.pid) return; const p = pt(e), o = d.orig; let n;
      if (d.mode === 'move') n = shift(o, p[0] - d.p0[0], p[1] - d.p0[1]);
      else if (d.mode === 'rot') {
        const f = fr(o.p), cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2; let a = Math.atan2(p[1] - cy, p[0] - cx) * 180 / Math.PI + 90; a = ((a + 540) % 360) - 180; const q = Math.round(a / 15) * 15; if (Math.abs(a - q) < 4 || e.shiftKey) a = q;
        n = Object.assign({}, o, { a: Math.round(a * 10) / 10 });
      } else if (d.mode === 'se') {
        if (TEXTUAL.has(o.k)) { const b0 = MX.box(o), dist0 = Math.hypot(d.p0[0] - o.x, d.p0[1] - o.y) || 1, f = clamp(Math.hypot(p[0] - o.x, p[1] - o.y) / dist0, .25, 6); n = Object.assign({}, o, { z: Math.round(clamp((o.z || 56) * f, 14, 400)) }) }
        else {
          const f0 = fr(o.p), cx = (f0[0] + f0[2]) / 2, cy = (f0[1] + f0[3]) / 2, a = -(o.a || 0) * Math.PI / 180, dx = p[0] - cx, dy = p[1] - cy;
          let lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a), hw = Math.max(30, Math.abs(lx)), hh = Math.max(24, Math.abs(ly));
          const ow = (f0[2] - f0[0]) / 2, oh = (f0[3] - f0[1]) / 2;
          if (MX.UNIFORM.has(o.k)) { const k = Math.max(hw / ow, hh / oh); hw = ow * k; hh = oh * k } else if (o.k === 'ruler') { hh = oh * (hw / ow) }
          n = Object.assign({}, o, { p: [cx - hw, cy - hh, cx + hw, cy + hh].map(q => Math.round(q)) });
        }
      }
      if (n) { if (!d.moved) { d.moved = true; liveOn(M.id) } board.map.set(M.id, n); sync(false); schedule() }
    };
    const up = e => {
      const d = M.drag; if (!d || e.pointerId !== d.pid) return; M.drag = null; const id = M.id, now = board.map.get(id); if (!now) return;
      if (d.moved) liveOff(id); sync(true); setTimeout(() => ACTIVE.delete(id), 700); layout();
      if (JSON.stringify(now) !== JSON.stringify(d.orig)) { const before = d.orig; board.record({ undo: () => { put(board, id, before); layout() }, redo: () => { put(board, id, now); layout() } }) }
    };
    ov.addEventListener('pointerdown', down); ov.addEventListener('pointermove', move); ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
    ov.addEventListener('dblclick', () => act('edit'));
    bar.addEventListener('pointerdown', e => e.stopPropagation());
    const act = a => {
      const id = M && M.id, v = id && board.map.get(id);
      if (a === 'done') return endManip();
      if (!v) return say('اختر عنصرًا أولًا: المس أي أداة رياضية على السبورة');
      if (a === 'del') { const old = v; del(board, id); board.record({ undo: () => { put(board, id, old); M && M.select(id) }, redo: () => del(board, id) }); M.select(null) }
      else if (a === 'dup') { const nid = uidf(), n = shift(v, 40, 40); keep(nid); board.commit(nid, n); M.select(nid) }
      else if (a === 'edit') { const k = KINDS[v.k]; if (!k || !k.edit) return say('هذا العنصر لا يحتاج تعديل بيانات'); k.edit(v, nv => { const old = board.map.get(id) || v; put(board, id, nv); board.record({ undo: () => put(board, id, old), redo: () => put(board, id, nv) }); layout() }) }
    };
    bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.a) });
    M.keyh = e => {
      if (/TEXTAREA|INPUT|SELECT/.test((e.target || {}).tagName || '')) return;
      if (e.key === 'Escape' || e.key === 'Enter') endManip(); else if ((e.key === 'Delete' || e.key === 'Backspace') && M.id) { e.preventDefault(); act('del') }
      else if (M.id && e.key.startsWith('Arrow')) { e.preventDefault(); const st = e.shiftKey ? 30 : 6, v = board.map.get(M.id); if (v) put(board, M.id, shift(v, { ArrowLeft: -st, ArrowRight: st }[e.key] || 0, { ArrowUp: -st, ArrowDown: st }[e.key] || 0)), layout() }
    };
    addEventListener('keydown', M.keyh);
    M.layout = layout; M.select(selectId || null);
    if (!selectId) say('المس أي أداة رياضية لتحريكها أو تدويرها أو تكبيرها');
  }
  function endManip() { if (!M) return; try { if (G.MXHIDE) G.MXHIDE.clear(); M.board.mark(M.board.target) } catch (e) { } removeEventListener('keydown', M.keyh); M.ov.remove(); M.bar.remove(); document.querySelectorAll('.mxlive').forEach(n => n.remove()); M = null; document.querySelectorAll('.mxdock button[data-tile="move"]').forEach(b => b.classList.remove('on')) }
  MX.endManip = endManip;
  MX.manip = who => { const c = ctxFor(who); if (!c) return; MX.cur = c; manip(c, null) };
  MX.manipId = (who, id) => { const c = ctxFor(who); if (!c) return; MX.cur = c; manip(c, id) };
  MX.isManip = () => !!M;

  /* =========================================================  dock (tile menu)  */
  const TILES = [
    ['fm', 'ƒ', 'صيغة ورموز', 'كسور وأسس وجذور ورموز رياضية', '#7b3fc4'],
    ['graph', '📈', 'رسم دوال', 'معادلات ومتباينات ونقاط', '#2f5bd3'],
    ['nl', '↔', 'خط الأعداد', 'صحيحة وعشرية وكسور وقفزات', '#0e9f9f'],
    ['fr', '◔', 'نماذج الكسور', 'دائرة وشريط وشبكة وجدار', '#e07b16'],
    ['sh', '△', 'أشكال هندسية', 'مثلثات ومضلعات ودائرة', '#1f9d55'],
    ['solid', '▣', 'مجسمات', 'مكعب وأسطوانة ومخروط…', '#d9534f'],
    ['ag', '∠', 'زاوية', 'برسم القوس والقياس', '#e0242f'],
    ['vo', '＋', 'عمليات رأسية', 'جمع وطرح وضرب وقسمة', '#16a06a'],
    ['tb', '▦', 'جدول', 'قيم أو منازل أو فارغ', '#6b7bd1'],
    ['ruler', '📏', 'مسطرة', 'بالسنتيمتر والملّيمتر', '#b58900'],
    ['prot', '◠', 'منقلة', 'نصف دائرة أو دائرة كاملة', '#2d5ea8'],
    ['sqr', '◺', 'مثلث رسم', '٤٥° أو ٣٠°-٦٠°', '#2b6f8a'],
    ['calc', '🖩', 'آلة حاسبة', 'عائمة وتدرج النتيجة', '#475569'],
    ['move', '✋', 'تحريك وتعديل', 'حرّك أو دوّر أو كبّر أي أداة', '#7c5cff']
  ];
  let dockEl = null;
  function closeDock() { if (dockEl) { dockEl.remove(); dockEl = null } document.removeEventListener('pointerdown', outside, true) }
  function outside(e) { if (dockEl && !dockEl.contains(e.target) && !e.target.closest('[data-mxbtn]')) closeDock() }
  MX.openDock = function (btn, who) {
    if (dockEl) { closeDock(); return }
    const c = ctxFor(who); if (!c || !c.board || !c.board.map) { say('افتح حصة أولًا', true); return } MX.cur = c;
    btn.setAttribute('data-mxbtn', '1');
    const el = document.createElement('div'); el.className = 'mxdock'; el.dir = 'rtl';
    el.innerHTML = `<div class="mxdh"><b>أدوات الرياضيات</b><span class="mxdg"><button data-dg="ar" class="${MX.digits === 'ar' ? 'on' : ''}">١٢٣</button><button data-dg="en" class="${MX.digits === 'en' ? 'on' : ''}">123</button></span><span class="mxdg" title="اتجاه الكتابة للأدوات الجديدة (خط الأعداد والجداول ولوحة المئة والرسوم)"><button data-dr="rtl" class="${MX.dirDef === 'rtl' ? 'on' : ''}" title="من اليمين لليسار">⇠ ع</button><button data-dr="ltr" class="${MX.dirDef !== 'rtl' ? 'on' : ''}" title="من اليسار لليمين">E ⇢</button></span><button class="mxx" data-x title="إغلاق">✕</button></div>
      ${MX.CATS.map(([t, ks]) => { const L = ks.filter(k => !(k === 'calc' && who === 's')).map(k => TILES.find(x => x[0] === k)).filter(Boolean); return L.length ? `<div class="mxcat">${t}</div><div class="mxgrid">${L.map(([k, g, n, s, col]) => `<button data-tile="${k}" style="--c:${col}" title="${s}"><i>${g}</i><span>${n}</span></button>`).join('')}</div>` : '' }).join('')}`;
    document.body.appendChild(el); dockEl = el;
    const r = btn.getBoundingClientRect(), w = Math.min(540, innerWidth - 16); el.style.width = w + 'px';
    const left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8); el.style.left = left + 'px';
    const below = r.bottom + 8 + 380 < innerHeight; el.style.top = below ? r.bottom + 8 + 'px' : ''; el.style.bottom = below ? '' : innerHeight - r.top + 8 + 'px';
    el.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) return closeDock();
      const g = e.target.closest('[data-dg]'); if (g) { MX.setDigits(g.dataset.dg); el.querySelectorAll('[data-dg]').forEach(b => b.classList.toggle('on', b === g)); try { c.board.mark() } catch (er) { } return }
      const dr = e.target.closest('[data-dr]'); if (dr) { if (MX.setDir) MX.setDir(dr.dataset.dr); el.querySelectorAll('[data-dr]').forEach(b => b.classList.toggle('on', b === dr)); return }
      const t = e.target.closest('[data-tile]'); if (!t) return; const k = t.dataset.tile; closeDock(); MX.run(k);
    });
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  };
  MX.TILES = TILES; MX.ctxFor = ctxFor;
  MX.CATS = [['عام', ['fm', 'lib', 'calc', 'move']], ['أعداد وحساب', ['vo', 'nl', 'fr', 'pv', 'hund', 'area', 'ft', 'clock']], ['جبر ودوال', ['graph', 'bal', 'uc', 'tb']], ['هندسة', ['sh', 'solid', 'ag', 'seg', 'ruler', 'prot', 'sqr']], ['إحصاء واحتمالات', ['chart', 'prob', 'venn']]];
  MX.run = function (k) {
    if (k === 'move') return MX.manip(MX.cur ? MX.cur.who : 't');
    if (k === 'calc') { try { if (ROLE === 's') return } catch (e) {} return MX.calculator && MX.calculator() }
    if (k === 'ruler') return MX.insert({ k: 'ruler', c: '#5b4a14', d: { cm: 15 } });
    if (k === 'prot') return MX.insert({ k: 'prot', d: {} });
    if (k === 'sqr') return MX.insert({ k: 'sqr', d: { k: 'sq45' } });
    const e = MX.ed && MX.ed[k]; if (e) e(null, o => MX.insert(o));
  };
  MX.reg = (kind, label, edit) => { KINDS[kind] = { label, edit } };
})(window);

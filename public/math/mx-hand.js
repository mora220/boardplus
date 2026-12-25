/* BoardPlus: working with math tools by hand, on the board itself (no windows).
   - tap a tool to pick it up: it gets a thin outline, and its few actions appear in one bar at the bottom of the board
   - drag it to move it, drag its own parts to change it, tap a number in it to type another one
   - while a tool is picked up it lives in its own small canvas, so moving it is a CSS transform and changing it repaints
     only that canvas; the board underneath is not redrawn
   Bars come from MX.BAR[kind](o, A) and numbers you can type from MX.FIELD[kind](o, w, h)  (mx-bars.js). */
(function (G) {
  'use strict';
  const MX = G.MX, LIVE = MX.LIVE, D = document; if (MX.hand) return;
  const $ = (s, r) => (r || D).querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BW = () => W, BH = () => H, PAD = 46, phone = () => innerWidth < 760 || innerHeight < 520;
  const fr = p => [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])];
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  MX.BAR = MX.BAR || {}; MX.FIELD = MX.FIELD || {};
  const HID = G.MXHIDE = G.MXHIDE || new Set();

  /* ---------- my boards ---------- */
  function mine() {
    const out = [];
    try { if (ROLE === 't' && tBoard && tBoard.map && T.code && !T.watch) out.push(['t', tBoard]) } catch (e) { }
    try { if (ROLE === 's' && S.board && S.board.map && S.code) out.push(['s', S.board]) } catch (e) { }
    return out;
  }
  const boardAt = t => mine().find(([, b]) => b.host.contains(t));

  /* ---------- the picked-up tool ---------- */
  let P = null;                       // { who, board, id, A, el, cv, ctx, ring, kn, bar, o, b, s }
  const obj = () => P && P.board.map.get(P.id);
  const TXT = new Set(['fm', 'vo']), turned = o => !!(o.a && MX.ROT.has(o.k));
  function frameOf(o) { return TXT.has(o.k) ? MX.box(o) : fr(o.p) }

  function pick(who, board, id, opt) {
    if (P && P.id === id && P.board === board) return P; drop(); const o = board.map.get(id); if (!o || o.t !== 'mx' || !MX.R[o.k]) return null; if (board.locked) return null;
    const el = D.createElement('div'); el.className = 'mxh'; el.innerHTML = '<canvas class="mxhc"></canvas><canvas class="mxhi" hidden></canvas><div class="mxhr"><i data-h="se" class="se"></i><i data-h="rot" class="rot"></i><i data-h="mv" class="mv"></i></div><div class="mxhk"></div>';
    board.host.appendChild(el);
    P = { who, board, id, el, cv: $('.mxhc', el), ink: $('.mxhi', el), ring: $('.mxhr', el), kn: $('.mxhk', el), A: MX.liveApi(board, id, who), o: null, pops: null, mode: null };
    P.ctx = P.cv.getContext('2d'); MX.cur = { board, who, tool: who === 't' ? tTool : S.tool };
    paint(); inkOver(); HID.add(id); board.mark(board.target); bar(true);
    if (opt && opt.fresh) { el.classList.add('new'); setTimeout(() => el.classList.remove('new'), 260) }
    return P;
  }
  function drop() {
    if (!P) return; closeField(true); const p = P; P = null; if (p.A.base) p.A.endLive(); if (p.raf) cancelAnimationFrame(p.raf);
    HID.delete(p.id); p.board.mark(p.board.target); if (p.bar) p.bar.remove(); if (p.pop) p.pop.remove(); p.ring.remove(); p.kn.remove(); D.body.classList.remove('mxon');
    requestAnimationFrame(() => requestAnimationFrame(() => p.el.remove()));        // the board shows it again before the copy goes
    const o = p.board.map.get(p.id), L = o && LIVE[o.k]; if (L && L.leave) L.leave(o, p.A);
  }

  /* ---------- drawing it ---------- */
  function scale(b) { const r = b.host.getBoundingClientRect(); return r.width / BW() }
  function paint() {
    if (!P) return; const o = obj(); if (!o) return drop(); const k = P.board.k, s = P.s = scale(P.board); let b; try { b = MX.box(o) } catch (e) { return }
    b = [b[0] - PAD, b[1] - PAD, b[2] + PAD, b[3] + PAD]; const L = LIVE[o.k]; if (L && L.spill) { const q = L.spill(o); if (q) b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])] }
    b = [Math.max(-300, b[0]), Math.max(-300, b[1]), Math.min(BW() + 300, b[2]), Math.min(BH() + 300, b[3])]; const w = Math.max(2, Math.ceil((b[2] - b[0]) * k)), h = Math.max(2, Math.ceil((b[3] - b[1]) * k)), c = P.ctx;
    if (P.cv.width !== w || P.cv.height !== h) { P.cv.width = w; P.cv.height = h; P.cv.style.width = w / k * s + 'px'; P.cv.style.height = h / k * s + 'px' } else { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h) }
    c.setTransform(1, 0, 0, 1, -b[0] * k, -b[1] * k); MX.drawNow(c, o, k); if (L && L.over) { c.setTransform(k, 0, 0, k, -b[0] * k, -b[1] * k); L.over(c, o, P.id) } P.b = b; P.o = o; at(0, 0); ring(o); if (field && field.f.under) under(o);
  }
  const at = (dx, dy) => { P.el.style.transform = `translate3d(${(P.b[0] + dx) * P.s}px,${(P.b[1] + dy) * P.s}px,0)` };
  function ring(o) {
    const s = P.s, f = frameOf(o), g = 9, x = (f[0] - g - P.b[0]) * s, y = (f[1] - g - P.b[1]) * s, w = (f[2] - f[0] + 2 * g) * s, h = (f[3] - f[1] + 2 * g) * s, L = LIVE[o.k];
    Object.assign(P.ring.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', transform: turned(o) ? `rotate(${o.a}deg)` : '' });
    P.ring.classList.toggle('rot', MX.ROTATABLE.has(o.k) && !(L && L.norot)); P.ring.classList.toggle('grip', !!(L && L.grip)); P.ring.classList.toggle('noz', !!(L && L.fixed)); P.ring.classList.toggle('low', f[1] < 60);
    knobs(o, f);
  }
  /* small round handles on the tool's own parts */
  function knobList(o) { const L = LIVE[o.k]; if (!L || !L.knobs || !o.p) return []; const f = fr(o.p), z = zm(o); try { return L.knobs(o, (f[2] - f[0]) / z, (f[3] - f[1]) / z) || [] } catch (e) { return [] } }
  function knobs(o) {
    const K = knobList(o).filter(k => !k.sm && !k.ic), box = P.kn; while (box.children.length > K.length) box.lastChild.remove(); while (box.children.length < K.length) box.appendChild(D.createElement('i'));
    K.forEach((k, i) => { const [x, y] = toBoard(o, k.x, k.y), e = box.children[i]; e.style.transform = `translate3d(${(x - P.b[0]) * P.s}px,${(y - P.b[1]) * P.s}px,0)`; e.style.setProperty('--kc', k.c || '#6b4ee6') });
  }
  /* writing that sits on top of the tool stays visible while it is picked up */
  function inkOver() {
    const m = P.board.map, b = P.b, L = [...m.keys()].filter(i => i > P.id).sort().filter(i => { const q = m.get(i); if (!q || HID.has(i)) return false; let z; try { z = strokeBox(q) } catch (e) { } return z && z[0] < b[2] && z[2] > b[0] && z[1] < b[3] && z[3] > b[1] });
    P.ink.hidden = !L.length; if (!L.length) return; const k = P.board.k, c = P.ink.getContext('2d'); P.ink.width = P.cv.width; P.ink.height = P.cv.height; P.ink.style.width = P.cv.style.width; P.ink.style.height = P.cv.style.height;
    c.setTransform(1, 0, 0, 1, -b[0] * k, -b[1] * k); L.forEach(i => { try { drawStroke(c, m.get(i), k) } catch (e) { } });
  }
  const soon = () => { if (P && !P.raf) P.raf = requestAnimationFrame(() => { if (P) { P.raf = 0; paint(); if (!P.A.base && !P.A.busy) bar() } }) };
  MX.hand = {
    /* called for every change of an object: true = it is the picked-up one and shows itself */
    touch(board, id) { if (!P || P.board !== board || P.id !== id) return false; soon(); return true },
    is: (board, id) => !!(P && P.board === board && P.id === id), pick, drop, get cur() { return P }, bar: () => bar(), field: i => openField(i)
  };
  MX.afterDraw = () => { if (P && obj() !== P.o && !P.g) soon() };                   // undo, redo, another device
  MX.isManip = () => false; MX.endManip = MX.liveClose = drop; MX.livePanel = () => soon();
  addEventListener('resize', () => { if (P) { P.cv.width = 0; soon(); setTimeout(() => P && (inkOver(), placeBar()), 60) } });

  /* ---------- coordinates ---------- */
  const zm = o => MX.zoomOf(o);
  function toBoard(o, x, y) {
    const f = fr(o.p), w = f[2] - f[0], h = f[3] - f[1], z = zm(o); x *= z; y *= z; if (MX.flipOf(o)) x = w - x;
    if (o.a) { const cx = w / 2, cy = h / 2, a = o.a * Math.PI / 180, dx = x - cx, dy = y - cy; x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a) }
    return [f[0] + x, f[1] + y];
  }
  function toLocal(o, bx, by) {
    const f = TXT.has(o.k) ? MX.box(o) : fr(o.p), w = f[2] - f[0], h = f[3] - f[1], z = zm(o); let x = bx - f[0], y = by - f[1];
    if (o.a) { const cx = w / 2, cy = h / 2, a = -o.a * Math.PI / 180, dx = x - cx, dy = y - cy; x = cx + dx * Math.cos(a) - dy * Math.sin(a); y = cy + dx * Math.sin(a) + dy * Math.cos(a) }
    if (MX.flipOf(o)) x = w - x;
    return [x / z, y / z, w / z, h / z];
  }
  MX.toLocal = toLocal; MX.toBoard = toBoard;
  const pt = (board, e) => { const r = board.ov.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW(), (e.clientY - r.top) / r.height * BH()] };
  const inside = (o, p, m) => { const [x, y, w, h] = toLocal(o, p[0], p[1]); return x >= -m && y >= -m && x <= w + m && y <= h + m };
  function hit(board, p) { const ks = [...board.map.keys()].sort().reverse(); for (const id of ks) { const o = board.map.get(id); if (!o || o.t !== 'mx' || o.lk || !MX.R[o.k]) continue; try { const L = LIVE[o.k]; if (L && L.touches ? L.touches(o, ...toLocal(o, p[0], p[1])) : inside(o, p, 4)) return id } catch (e) { } } return null }
  const shift = (o, dx, dy) => { const n = Object.assign({}, o), r = v => Math.round(v * 10) / 10; if (o.p) n.p = o.p.map((q, i) => r(q + (i % 2 ? dy : dx))); if (typeof o.x === 'number') { n.x = r(o.x + dx); n.y = r(o.y + dy) } return n };

  /* ---------- one place decides what a touch means ---------- */
  let W8 = null, lastInk = 0;
  const once = () => { try { if (localStorage.getItem('mx_tip_move')) return; localStorage.setItem('mx_tip_move', '1'); toast('لتحريك الأداة: المسها مرة واحدة الأول، وبعدين اسحبها. السحب من غير ما تمسكها بيكتب فوقها') } catch (e) { } };      // said once, the first time someone writes across a tool
  D.addEventListener('pointerdown', e => {
    if (e.button > 0) return; const t = e.target; if (!t.closest) return;
    if (t.closest('.mxb,.mxpp,.mxfe')) return;
    const m = boardAt(t);
    if (!m) { if (P && !t.closest('.mxmenu,.toast,.mxcalc')) { const h = t.closest('button,[role=button]'), u = h && /undo|redo|تراجع|إعادة/i.test(h.outerHTML.slice(0, 400)); if (!u && !t.closest('.mxkeep')) drop() } return }
    const [who, board] = m; if (board.locked || !board.map || board.placing || !(t === board.ov || t.closest('.mxh'))) return;
    if (field) closeField(true); const p = pt(board, e);
    if (P && P.g) { e.preventDefault(); e.stopPropagation(); return }                 // a second finger while dragging
    if (P && P.board === board) { const g = grab(e, p); if (g) { e.preventDefault(); e.stopPropagation(); return begin(g, e, p) } }
    const id = hit(board, p), tl = board.tool ? board.tool().t : 'pen'; W8 = { pid: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), id, board, who, was: !!P, ink: null };
    if (P) drop();
  }, true);
  D.addEventListener('pointerdown', e => { if (W8 && e.pointerId === W8.pid) W8.ink = W8.board.cur ? W8.board.cur.id : null });
  D.addEventListener('pointerup', e => {
    const w = W8; if (!w || e.pointerId !== w.pid) return; W8 = null; const tap = Math.hypot(e.clientX - w.x, e.clientY - w.y) < 8 && performance.now() - w.t < 420, now = performance.now(), tl = w.board.tool ? w.board.tool().t : 'pen'; if (['er', 'lasso', 'text', 'stamp'].includes(tl)) return;
    if (!w.ink) { if (tap && w.id && ['laser', 'cut'].includes(tl)) pick(w.who, w.board, w.id); return }
    if (!tap || (!w.was && !(w.id && now - lastInk > 1600))) { lastInk = now; if (w.id && !tap) once(); return }          // real writing (a dot while writing stays a dot)
    const b = w.board, i = b.hist.lastIndexOf(w.ink); b.map.delete(w.ink); if (i >= 0) b.hist.splice(i, 1); b.sink.remove(w.ink); b.mark(b.target); if (w.id) pick(w.who, b, w.id);
  });
  D.addEventListener('pointercancel', e => { if (W8 && e.pointerId === W8.pid) W8 = null });
  const near = (o, k, p) => { const [x, y] = toBoard(o, k.x, k.y); return Math.hypot(x - p[0], y - p[1]) };
  function grab(e, p) {
    const o = obj(); if (!o) return null; const h = e.target.dataset && e.target.dataset.h; if (h) return { m: h };
    const R0 = (e.pointerType === 'mouse' ? 20 : 30) / P.s, K = knobList(o).filter(k => !k.sm && !k.ic).map(k => [near(o, k, p), k]).filter(q => q[0] < R0).sort((a, b) => a[0] - b[0]); if (K.length) return { m: 'knob', k: String(K[0][1].id) };
    const L = LIVE[o.k]; if (L && L.reach ? L.reach(o, ...toLocal(o, p[0], p[1])) : inside(o, p, 10)) return { m: 'body' }; return null;
  }
  const halt = () => { if (P && P.A.busy && P.A.stopAnim) P.A.stopAnim(); return !(P && P.A.busy) };   // stop a running animation; false if it can't be stopped
  function begin(g, e, p) {
    if (!halt()) { P.g = null; return }
    const o = obj(), A = P.A, L = LIVE[o.k] || {}, board = P.board, loc = toLocal(o, p[0], p[1]); P.g = g; Object.assign(g, { o, p, moved: false, dx: 0, dy: 0 }); closePop(); if (A.busy) { P.g = null; return }
    if (g.m === 'knob') g.g = L.knobGrab ? L.knobGrab(o, g.k, ...loc) : {};
    else if (g.m === 'body' && L.surface && L.surface(o) && (!L.holds || L.holds(o, ...loc))) { const q = L.sDown(o, ...loc, A); if (q) { g.m = 'surf'; g.g = q } }
    else if (g.m === 'body' && L.grab) { const q = L.grab(o, ...loc); if (q != null) { g.m = 'part'; g.g = q } }
    if (g.m === 'mv') g.m = 'body';
    try { board.ov.setPointerCapture(e.pointerId) } catch (er) { } const pid = e.pointerId; P.el.classList.add('drag');
    const mv = ev => { if (ev.pointerId !== pid || !P) return; ev.preventDefault(); ev.stopPropagation(); const q = pt(board, ev); if (!g.moved) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < (ev.pointerType === 'mouse' ? 3 : 6)) return; g.moved = true; if (g.m === 'body') lift(g); if (['se', 'rot'].includes(g.m)) A.base = g.o } step(g, q, ev) };
    const up = ev => { if (ev.pointerId !== pid) return; ev.stopPropagation(); D.removeEventListener('pointermove', mv, true); D.removeEventListener('pointerup', up, true); D.removeEventListener('pointercancel', up, true); if (!P) return; P.g = null; P.el.classList.remove('drag'); finish(g, pt(board, ev), ev); setTimeout(placeBar, 40) };
    D.addEventListener('pointermove', mv, true); D.addEventListener('pointerup', up, true); D.addEventListener('pointercancel', up, true);
  }
  function lift(g) {                       // lines to line up with: the board's middle and the other tools
    P.ink.hidden = true; const X = [BW() / 2], Y = [BH() / 2]; P.board.map.forEach((q, i) => { if (!q || q.t !== 'mx' || i === P.id) return; try { const b = frameOf(q); X.push(b[0], (b[0] + b[2]) / 2, b[2]); Y.push(b[1], (b[1] + b[3]) / 2, b[3]) } catch (e) { } }); g.X = X; g.Y = Y; g.f = frameOf(g.o); g.sent = 0;
  }
  let gl = null;
  function guides(x, y) { if (!gl) { gl = D.createElement('div'); gl.className = 'mxgl'; gl.innerHTML = '<i></i><b></b>' } if (x == null && y == null) return gl.remove(); if (gl.parentNode !== P.board.host) P.board.host.appendChild(gl); gl.children[0].hidden = x == null; gl.children[1].hidden = y == null; if (x != null) gl.children[0].style.left = x / BW() * 100 + '%'; if (y != null) gl.children[1].style.top = y / BH() * 100 + '%' }
  const snap = (L, a) => { let best = null; a.forEach(v => L.forEach(u => { const d = u - v; if (Math.abs(d) < 7 && (!best || Math.abs(d) < Math.abs(best[0]))) best = [d, u] })); return best };
  function step(g, q, ev) {
    const o = g.o, A = P.A, L = LIVE[o.k] || {}, cur = obj(); if (!cur) return;
    if (g.m === 'body') {
      let dx = q[0] - g.p[0], dy = q[1] - g.p[1]; const f = g.f; const kx = Math.max(50, (f[2] - f[0]) * .5), ky = Math.max(40, (f[3] - f[1]) * .5); dx = clamp(dx, kx - f[2], BW() - kx - f[0]); dy = clamp(dy, ky - f[3], BH() - ky - f[1]);      // at least half of it stays on the board
      const sx = turned(o) ? null : snap(g.X, [f[0] + dx, (f[0] + f[2]) / 2 + dx, f[2] + dx]), sy = turned(o) ? null : snap(g.Y, [f[1] + dy, (f[1] + f[3]) / 2 + dy, f[3] + dy]); if (sx) dx += sx[0]; if (sy) dy += sy[0]; guides(sx && sx[1], sy && sy[1]);
      g.dx = dx; g.dy = dy; at(dx, dy); const now = performance.now(); if (now - g.sent > 95) { g.sent = now; MX.liveKeep(P.id); P.board.sink.write(P.id, shift(o, dx, dy)) } return;
    }
    if (g.m === 'knob' || g.m === 'surf' || g.m === 'part') { const loc = toLocal(cur, q[0], q[1]); let pa = null; try { pa = g.m === 'knob' ? L.knobMove && L.knobMove(cur, g.k, ...loc, g.g) : g.m === 'surf' ? L.sMove(cur, g.g, ...loc) : L.move(cur, g.g, ...loc) } catch (e) { console.warn('mx hand', e) } if (pa) A.setLive(pa); return }
    let n = null;
    if (g.m === 'rot') { const f = fr(o.p), cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2; let a = Math.atan2(q[1] - cy, q[0] - cx) * 180 / Math.PI + 90; a = ((a + 540) % 360) - 180; const t = Math.round(a / 15) * 15; if (Math.abs(a - t) < 3.5 || ev.shiftKey) a = t; n = Object.assign({}, o, { a: Math.round(a * 10) / 10 }) }
    else if (g.m === 'se') n = resize(o, g, [clamp(q[0], 6, BW() - 6), clamp(q[1], 6, BH() - 6)]);      // a corner never leaves the board
    if (n) { P.board.map.set(P.id, n); soon(); const now = performance.now(); if (now - (g.sent || 0) > 90) { g.sent = now; MX.liveKeep(P.id); P.board.sink.write(P.id, n) } }
  }
  function resize(o, g, q) {
    if (TXT.has(o.k)) { const f = clamp(Math.hypot(q[0] - o.x, q[1] - o.y) / (Math.hypot(g.p[0] - o.x, g.p[1] - o.y) || 1), .25, 6); return Object.assign({}, o, { z: Math.round(clamp((o.z || 56) * f, 14, 400)) }) }
    const f = fr(o.p), w = f[2] - f[0], h = f[3] - f[1];
    if (o.a) { const cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2, k = clamp(Math.hypot(q[0] - cx, q[1] - cy) / (Math.hypot(g.p[0] - cx, g.p[1] - cy) || 1), .25, 5); return Object.assign({}, o, { p: [cx - w * k / 2, cy - h * k / 2, cx + w * k / 2, cy + h * k / 2].map(Math.round) }) }
    let nw = Math.max(70, w + q[0] - g.p[0]), nh = Math.max(46, h + q[1] - g.p[1]); const L = LIVE[o.k];
    if (MX.UNIFORM.has(o.k) || o.k === 'ruler' || (L && L.uniform)) { const k = Math.max(Math.min(Math.max(nw / w, nh / h), Math.max(1, (BW() - 6 - f[0]) / w), Math.max(1, (BH() - 6 - f[1]) / h)), .18); nw = w * k; nh = h * k; if (o.k === 'mani') return Object.assign({}, o, { d: Object.assign({}, o.d, { zm: clamp(zm(o) * k, .25, 3) }), p: [f[0], f[1], f[0] + w * clamp(zm(o) * k, .25, 3) / zm(o), f[1] + h * clamp(zm(o) * k, .25, 3) / zm(o)] }) }
    return Object.assign({}, o, { p: [f[0], f[1], Math.round(f[0] + nw), Math.round(f[1] + nh)] });
  }
  function finish(g, q, ev) {
    const o = obj(), A = P.A, L = o && (LIVE[o.k] || {}); guides(); if (!o) return drop(); const loc = toLocal(o, q[0], q[1]);
    if (g.m === 'surf') { L.sUp(o, g.g, ...loc, A, g.moved); if (A.base) A.endLive(); inkOver(); return soon() }
    if (!g.moved) { if (g.m === 'knob') { if (L.knobTap) L.knobTap(o, g.k, A); return } if (g.m === 'body' || g.m === 'part') return tap(o, L, loc, q); return }
    if (g.m === 'body') { const n = shift(g.o, g.dx, g.dy); P.board.map.set(P.id, g.o); A.replace(n); paint(); return inkOver() }
    if (g.m === 'se' || g.m === 'rot') { A.base = null; const n = o; P.board.map.set(P.id, g.o); A.replace(n); return inkOver() }
    A.endLive();
  }
  function tap(o, L, loc, q) {
    const F = fieldsOf(o), i = F.findIndex(f => loc[0] >= f.x - 4 && loc[0] <= f.x + f.w + 4 && loc[1] >= f.y - 4 && loc[1] <= f.y + f.h + 4); if (i >= 0 && (!L.tapFirst || !L.tapFirst(o, ...loc))) return openField(i);
    const sm = knobList(o).filter(k => k.sm).map(k => [Math.hypot(k.x - loc[0], k.y - loc[1]), k]).sort((a, b) => a[0] - b[0])[0]; if (sm && sm[0] < 90) return L.knobTap(o, String(sm[1].id), P.A);
    if (L.tap) L.tap(o, ...loc, P.A);
  }
  D.addEventListener('wheel', e => { if (!P || !P.board.host.contains(e.target)) return; const o = obj(), L = o && LIVE[o.k]; if (!L || !L.wheel) return; const loc = toLocal(o, ...pt(P.board, e)); if (loc[0] < 0 || loc[1] < 0 || loc[0] > loc[2] || loc[1] > loc[3]) return; e.preventDefault(); const pa = L.wheel(o, e.deltaY, ...loc); if (pa) { P.A.setLive(pa); clearTimeout(P.wt); P.wt = setTimeout(() => P && P.A.endLive(), 260) } }, { passive: false });
  D.addEventListener('keydown', e => {
    if (!P || /TEXTAREA|INPUT|SELECT/.test((e.target || {}).tagName || '') || (e.target || {}).isContentEditable) return; const st = e.shiftKey ? 30 : 6, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
    if (e.key === 'Escape') drop(); else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); common('del') } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); common('dup') } else if (mv) { e.preventDefault(); P.A.replace(shift(obj(), mv[0], mv[1])) }
  });

  /* ---------- type a number right where it is written ---------- */
  let field = null;
  function fieldsOf(o) { const F = MX.FIELD[o.k]; if (!F) return []; const f = TXT.has(o.k) ? MX.box(o) : fr(o.p); try { return MX.withObj(o, () => F(o, (f[2] - f[0]) / zm(o), (f[3] - f[1]) / zm(o))) || [] } catch (e) { console.warn('mx field', e); return [] } }
  const west = v => String(v).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/٫/g, '.').replace(/٬/g, '').replace(/−/g, '-');
  MX.west = west; const touch = () => { try { return matchMedia('(pointer:coarse)').matches } catch (e) { return false } };
  /* what was typed → the way formulas are kept (words stay words) */
  MX.typed = v => { v = String(v).trim(); const w = v.replace(/جتا|ظتا|قتا|جذر|نق|هـ/g, ''); return /[ء-ي]{3,}/.test(w) ? west(v) : MX.unAr(v).replace(/−/g, '-') };
  const shown = (f, o, A) => { const v = f.v == null ? '' : String(f.v); return f.num ? A.dig(v) : f.math && o.nt === 'ar' && !/[ء-ي]/.test(v) ? A.dig(MX.toAr(v)) : f.math ? A.dig(v) : v };
  function openField(i) {
    if (!P || !halt()) return; closeField(true); closePop(); const o = obj(), F = fieldsOf(o), f = typeof i === 'number' ? F[i] : F.find(q => String(q.id) === String(i)); if (!f) return; const s = P.s, e = D.createElement('input'), b = MX.box(o), R0 = TXT.has(o.k) ? null : 1; e.className = 'mxfe' + (f.under ? ' un' : ''); e.dir = f.math ? (o.nt === 'ar' ? 'rtl' : 'ltr') : f.num ? 'ltr' : 'rtl'; Object.assign(e, { autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'next' }); e.inputMode = f.math && touch() ? 'none' : f.num ? 'decimal' : 'text';
    const c = f.under ? [(b[0] + b[2]) / 2, b[3] + 14 / s + 23 / s] : R0 ? toBoard(o, f.x + f.w / 2, f.y + f.h / 2) : [b[0] + f.x + f.w / 2, b[1] + f.y + f.h / 2], w = f.under ? Math.min(BW() * s - 16, Math.max(420, f.w * s + 60)) : clamp(f.w * s, f.math ? 96 : 58, BW() * s - 16), h = f.under ? 46 : clamp(f.h * s, 32, 64); let x = clamp(c[0] * s - w / 2, 8, Math.max(8, BW() * s - w - 8)), y = clamp(c[1] * s - h / 2, 6, BH() * s - h - (phone() ? 6 : 84));
    if (f.under && y < b[3] * s && y + h > b[1] * s) y = Math.max(6, b[1] * s - h - 14); Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', fontSize: clamp(h * .48, 16, 32) + 'px' });
    e.value = shown(f, o, P.A); if (f.ph) e.placeholder = f.ph; P.board.host.appendChild(e); field = { e, f, id: f.id, v0: e.value, o0: o };
    e.addEventListener('pointerdown', x => x.stopPropagation());
    e.addEventListener('input', () => { if (field && field.e === e && f.live && P) try { f.set(e.value, P.A, obj(), true) } catch (x) { } });
    e.addEventListener('keydown', x => { x.stopPropagation(); if (x.key === 'Enter' || x.key === 'Tab') { x.preventDefault(); nextField(x.shiftKey ? -1 : 1) } else if (x.key === 'Escape') { x.preventDefault(); closeField(false) } });
    e.addEventListener('blur', () => setTimeout(() => { if (field && field.e === e && D.activeElement !== e) closeField(true) }, 0)); e.focus({ preventScroll: true }); try { if (f.end) e.setSelectionRange(e.value.length, e.value.length); else e.select() } catch (x) { } if (f.math) bar();
  }
  /* a field under a formula follows it as it grows */
  function under(o) { const s = P.s, b = MX.box(o), e = field.e, w = e.offsetWidth, h = e.offsetHeight; let y = b[3] * s + 16; if (y + h > BH() * s - (phone() ? 6 : 84)) y = Math.max(6, b[1] * s - h - 16); e.style.left = clamp((b[0] + b[2]) / 2 * s - w / 2, 8, Math.max(8, BW() * s - w - 8)) + 'px'; e.style.top = y + 'px' }
  function nextField(st) { if (!field) return; const id = field.id, one = field.f.one; closeField(true); if (one || !P) return; const L = fieldsOf(obj()), j = L.findIndex(q => q.id === id), nx = L[j + st]; if (nx && nx.grp === (L[j] || {}).grp) openField(nx.id) }
  function closeField(save) {
    const q = field; if (!q) return; field = null; const v = q.e.value; q.e.remove(); if (!P) return; const A = P.A;
    if (q.f.live) { if (A.base) { if (save) A.endLive(); else A.cancelLive() } } else if (save && v !== q.v0) try { q.f.set(q.f.num ? west(v).trim() : v.trim(), A, obj()) } catch (e) { console.warn('mx field', e) }
    if (q.f.math) { P.h1 = P.h2 = null; bar() }
  }
  const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  /* keys for writing mathematics: they take the place of the bar while a formula is being typed */
  const K = p => svg(p), PG = [[['x', 'x'], ['y', 'y'], ['=', '='], ['+', '+'], ['-', '−'], ['*', '×'], ['÷', '÷'], ['/', K('<rect x="8.500" y="3" width="7" height="6" rx="1"/><path d="M5 12h14"/><rect x="8.500" y="15" width="7" height="6" rx="1"/>')], ['^2', K('<rect x="4" y="9" width="9" height="10" rx="1.500"/><path d="M16 5.200c.6-1.600 3.600-1.400 3.600.4 0 1.500-3.600 2.600-3.600 4.400h3.800" stroke-width="1.700"/>')], ['^', K('<rect x="4" y="9" width="9" height="10" rx="1.500"/><rect x="16" y="4" width="5" height="5.500" rx="1"/>')], ['sqrt(', K('<path d="M3 13l3-1 4 8 4-16h7"/>')], ['(', '('], [')', ')'], ['<', '<'], ['>', '>'], ['.', '.']], [['<=', '≤'], ['>=', '≥'], ['!=', '≠'], ['+-', '±'], ['pi', 'π'], ['θ', 'θ'], ['°', '°'], ['%', '%'], ['∞', '∞'], ['abs(', '|▫|'], ['_', '▫ₙ'], ['∠', '∠'], ['∥', '∥'], ['⊥', '⊥'], ['△', '△'], ['≅', '≅'], ['∈', '∈'], ['∪', '∪'], ['∩', '∩'], ['⊂', '⊂'], ['∅', '∅'], ['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'], ['log(', 'log'], ['sum_(i=1)^n ', '∑'], ['int_a^b ', '∫'], ['lim_(x->0) ', 'lim'], ['vec(', 'متجه'], ['bar(', 'قطعة'], ['mat(2, a, b, c, d)', 'مصفوفة']]];
  let page = 0;
  function pad() { const A = P.A, t = touch(), k = ([v, n]) => `<button type="button" class="ky" data-k="${esc(v)}">${v === 'x' || v === 'y' || /^(sin|cos|tan|log)\($/.test(v) || v === 'pi' ? A.sy(v === 'pi' ? 'π' : v.replace('(', '')) : n}</button>`; return `<div class="mxky${t ? ' t' : ''}" dir="ltr">${t ? '1234567890'.split('').map(n => `<button type="button" class="ky n" data-k="${A.dig(n)}">${A.dig(n)}</button>`).join('') : ''}${PG[page].map(k).join('')}<button type="button" class="ky w" data-k="~pg">${page ? 'رجوع' : 'رموز'}</button>${t ? '<button type="button" class="ky w" data-k="~kb">أبج</button><button type="button" class="ky w" data-k="~bs">⌫</button>' : ''}<button type="button" class="ky ok" data-k="~ok">✓</button></div>` }
  function key(k) {
    if (!field) return; const e = field.e; if (k === '~pg') { page = page ? 0 : 1; P.h1 = null; return bar() } if (k === '~ok') return closeField(true); if (k === '~kb') { e.inputMode = e.inputMode === 'none' ? 'text' : 'none'; e.blur(); return e.focus({ preventScroll: true }) }
    if ((k === 'x' || k === 'y') && obj().nt === 'ar') k = P.A.sy(k); else if (obj().nt === 'ar' && /^(sin|cos|tan|log)\($/.test(k)) k = P.A.sy(k.slice(0, -1)) + '('; let a = e.selectionStart == null ? e.value.length : e.selectionStart; const b = e.selectionEnd == null ? a : e.selectionEnd; if (k === '~bs') { if (a === b && a) a--; k = '' } e.setRangeText(k, a, b, 'end'); e.focus({ preventScroll: true }); e.dispatchEvent(new Event('input'));
  }

  /* ---------- the bar ---------- */
  MX.ICO = { copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M15.500 5.500v-.5a2 2 0 0 0-2-2H6A2.500 2.500 0 0 0 3.500 5.500V13a2 2 0 0 0 2 2H6"/>', trash: '<path d="M4 7h16M9.500 7V4.500h5V7M6.500 7l.8 12a1.500 1.500 0 0 0 1.500 1.500h6.400a1.500 1.500 0 0 0 1.500-1.500l.8-12M10 11v5.500M14 11v5.500"/>', more: '<circle cx="5.500" cy="12" r="1.300" fill="currentColor"/><circle cx="12" cy="12" r="1.300" fill="currentColor"/><circle cx="18.500" cy="12" r="1.300" fill="currentColor"/>', ok: '<path d="M4.500 12.500l5 5 10-11"/>' };
  Object.assign(MX.ICO, {"✎": "<path d=\"M4 20l1-4.200L16.300 4.500a2.200 2.200 0 0 1 3.200 3.200L8.200 19z M14.300 6.500l3.200 3.200\"/>", "☰": "<path d=\"M4 6h11M4 12h11M4 18h11\"/><circle cx=\"19.5\" cy=\"6\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.5\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.5\" cy=\"18\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/>", "◉": "<path d=\"M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "◌": "<path d=\"M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M4 4l16 16\"/>", "◫": "<path d=\"M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "⊟": "<rect x=\"4\" y=\"5\" width=\"16\" height=\"14\" rx=\"2.5\"/><path d=\"M9.500 5v14M14.500 5v14\"/>", "⑴": "<path d=\"M7.500 4.500c-3.200 4-3.200 11 0 15M16.500 4.500c3.200 4 3.200 11 0 15\"/><circle cx=\"9.8\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"14.2\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/>", "⌒": "<path d=\"M4 4v16h16M7 17c3-1 4-11 7-11 2.500 0 3 4 5.500 4\"/>", "⚙": "<circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"1.800\"/><path d=\"M12 2.500V6M12 18v3.500M2.500 12H6M18 12h3.500M5.300 5.300l2.500 2.500M16.200 16.200l2.500 2.500M18.700 5.300l-2.500 2.500M7.800 16.200l-2.500 2.500\"/>", "▶": "<path d=\"M7.500 5v14l11.500-7z\" fill=\"currentColor\"/>", "⚄": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"4\"/><circle cx=\"8.5\" cy=\"8.5\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15.5\" cy=\"8.5\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"8.5\" cy=\"15.5\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15.5\" cy=\"15.5\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/>", "▦": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2.5\"/><path d=\"M4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16\"/>", "↺": "<path d=\"M4.500 12a7.500 7.500 0 1 0 2.600-5.700M4.500 4v4.500H9\"/>", "↻": "<path d=\"M19.500 12a7.500 7.500 0 1 1-2.600-5.700M19.500 4v4.500H15\"/>", "⇋": "<path d=\"M12 3v18\" stroke-dasharray=\"2.500 2.500\"/><path d=\"M9 7L3.500 17H9z\" fill=\"currentColor\"/><path d=\"M15 7l5.500 10H15z\"/>", "✂": "<circle cx=\"6\" cy=\"7\" r=\"2.500\"/><circle cx=\"6\" cy=\"17\" r=\"2.500\"/><path d=\"M8.200 8.500L20 17M8.200 15.500L20 7\"/>", "≡": "<path d=\"M19 6H5M19 12H9M19 18h-6\"/>", "🔗": "<path d=\"M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1\"/>", "⊘": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M6.500 17.500l11-11\"/>", "▤": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/><path d=\"M4 9.300h16M4 14.700h16M12 9.300v5.400M8.500 14.700V20M15.500 14.700V20\"/>", "⊞": "<rect x=\"4\" y=\"4\" width=\"6.6\" height=\"6.6\" rx=\"1.8\"/><rect x=\"13.4\" y=\"4\" width=\"6.6\" height=\"6.6\" rx=\"1.8\"/><rect x=\"4\" y=\"13.4\" width=\"6.6\" height=\"6.6\" rx=\"1.8\"/><rect x=\"13.4\" y=\"13.4\" width=\"6.6\" height=\"6.6\" rx=\"1.8\"/>", "◩": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"1.5\"/><path d=\"M4 4l16 16M20 4l-8 8\"/>", "✣": "<path d=\"M9 9L4.500 4.500M15 9l4.500-4.500M9 15l-4.500 4.500M15 15l4.500 4.500M4.500 8V4.500H8M16 4.500h3.500V8M4.500 16v3.500H8M16 19.500h3.500V16\"/>", "✺": "<path d=\"M5.700 5.700h12.600v12.600H5.700z M12 3l9 9-9 9-9-9z\"/>", "¤": "<circle cx=\"12\" cy=\"12\" r=\"8.500\"/><circle cx=\"12\" cy=\"12\" r=\"4.800\"/>", "⌗": "<path d=\"M5 3v16h16M9 19v-4M5 11h4\"/><circle cx=\"15\" cy=\"8\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/>", "⬠": "<path d=\"M12 4l8 6-3 9.500H7L4 10z\"/><circle cx=\"12\" cy=\"4\" r=\"2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"20\" cy=\"10\" r=\"2\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"4\" cy=\"10\" r=\"2\" fill=\"currentColor\" stroke=\"none\"/>", "⬚": "<rect x=\"5\" y=\"5\" width=\"14\" height=\"14\" rx=\"2.5\" stroke-dasharray=\"3 3\"/>", "▀": "<rect x=\"4\" y=\"5\" width=\"16\" height=\"14\" rx=\"2.5\"/><path d=\"M5 6h14v4H5z\" fill=\"currentColor\"/><path d=\"M12 10v9\"/>", "▐": "<rect x=\"4\" y=\"5\" width=\"16\" height=\"14\" rx=\"2.5\"/><path d=\"M14.500 6H19v12h-4.500z\" fill=\"currentColor\"/><path d=\"M4 12h10.500\"/>", "⌚": "<rect x=\"3\" y=\"6.5\" width=\"18\" height=\"11\" rx=\"3\"/><path d=\"M7.500 10v4M16.500 10v4\"/><circle cx=\"12\" cy=\"10.6\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"13.6\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/>", "▚": "<rect x=\"4\" y=\"4\" width=\"8\" height=\"8\" rx=\"1.5\" fill=\"currentColor\"/><rect x=\"12\" y=\"12\" width=\"8\" height=\"8\" rx=\"1.5\" fill=\"currentColor\"/><rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"2\"/>", "∗": "<path d=\"M12 4.500v15M5.500 8.200l13 7.600M18.500 8.200l-13 7.600\"/>", "⇣": "<path d=\"M12 4v14M6 12.500l6 6 6-6\"/>", "⚖": "<path d=\"M12 4v16M8 20h8M4.500 7.500h15M4.500 7.500L2 14h5zM19.500 7.500L17 14h5z\"/>", "+": "<path d=\"M12 5v14M5 12h14\"/>", "−": "<path d=\"M5 12h14\"/>", "⛶": "<path d=\"M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5\"/>", "•": "<circle cx=\"12\" cy=\"12\" r=\"4.2\" fill=\"currentColor\" stroke=\"none\"/>", "✕": "<path d=\"M4 4v16h16\"/><path d=\"M8 7l8 8M16 7l-8 8\"/>", "⁘": "<circle cx=\"12\" cy=\"4.5\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17.5\" cy=\"6.8\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"19.5\" cy=\"12\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"17.5\" cy=\"17.2\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"19.5\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"6.5\" cy=\"17.2\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"4.5\" cy=\"12\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"6.5\" cy=\"6.8\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/>", "⇄": "<path d=\"M4 8h15l-3.500-3.500M20 16H5l3.500 3.500\"/>", "△": "<path d=\"M12 4.500L20.500 19h-17z\"/>", "⇢": "<path d=\"M3 12h15\" stroke-dasharray=\"4 3\"/><path d=\"M14.500 6.500L20 12l-5.500 5.500\"/>", "◈": "<path d=\"M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500\"/>", "✚": "<path d=\"M9 3h6v6h6v6h-6v6H9v-6H3V9h6zM9 9h6v6H9z\"/>", "┄": "<path d=\"M3 12h3.500M10.200 12h3.600M17.500 12H21\"/>", "◯": "<circle cx=\"12\" cy=\"12\" r=\"8\"/><path d=\"M12 12h8\"/>", "‖": "<path d=\"M4 19L19 7M9.500 11l3.500 5M12.500 8.600l3.500 5\"/>", "↔": "<path d=\"M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4\"/>", "▥": "<path d=\"M4 20h16\"/><path d=\"M7.500 17v-5M12 17V6M16.500 17V9.500\" stroke-width=\"3.200\"/>", "↧": "<path d=\"M18 5v14M15 16l3 3 3-3M4 6h9M7 12h6M10 18h3\"/>", "▭": "<rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"2\"/>", "◐": "<circle cx=\"12\" cy=\"12\" r=\"8.500\"/><path d=\"M12 3.500a8.500 8.500 0 0 1 0 17z\" fill=\"currentColor\"/>", "⊡": "<path d=\"M12 3l8 4.500v9L12 21l-8-4.500v-9z\"/><path d=\"M4 7.500l8 4.500 8-4.500M12 12v9\"/>", "⿰": "<rect x=\"3.5\" y=\"4\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"13.5\" y=\"4\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"3.5\" y=\"14\" width=\"7\" height=\"6\" rx=\"1.2\"/>", "≋": "<path d=\"M3 7.500c3-3 6 3 9 0s6 3 9 0M3 12.500c3-3 6 3 9 0s6 3 9 0M3 17.500c3-3 6 3 9 0s6 3 9 0\"/>", "▱": "<path d=\"M7 6h14l-4 12H3z\"/>", "←": "<path d=\"M19 12H5M11 6l-6 6 6 6\"/>", "➜": "<path d=\"M5 12h14M13 6l6 6-6 6\"/>", "⇊": "<path d=\"M8 4v14M4.500 14.500L8 18l3.500-3.500M16 4v14M12.500 14.500L16 18l3.500-3.500\"/>", "∴": "<path d=\"M9.500 18h5M10.500 21h3M12 3a6.500 6.500 0 0 0-3.700 11.800c.8.600 1.200 1.300 1.200 2.200h5c0-.9.400-1.600 1.200-2.200A6.500 6.500 0 0 0 12 3z\"/>", "⏮": "<path d=\"M18 5v14M6 5l9 7-9 7z\"/>", "┼": "<path d=\"M12 21V3M3 12h18M9.500 5.500L12 3l2.500 2.500M18.500 9.500L21 12l-2.500 2.500\"/>", "∩": "<path d=\"M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4\"/>", "📌": "<path d=\"M8.500 4h7l-1.200 6 3.200 3.500h-11L9.700 10zM12 13.500V21\"/>", "⌫": "<path d=\"M9 5h11v14H9l-6-7zM12 9.500l5 5M17 9.500l-5 5\"/>", "▮": "<rect x=\"8\" y=\"4\" width=\"8\" height=\"16\" rx=\"1.5\" fill=\"currentColor\"/>", "↷": "<path d=\"M4 17C5 7 17 6 19 15M19 16l2-5M19 16l-5-2.500\"/>", "↶": "<path d=\"M20 17C19 7 7 6 5 15M5 16l-2-5M5 16l5-2.500\"/>"});
  MX.ICO.rul = '<path d="M2.500 8.500h19v7.500h-19zM6.300 8.500v3M10.100 8.500v4.200M13.900 8.500v3M17.700 8.500v4.200"/>'; MX.icoOf = i => ico(i);
  const ico = i => MX.ICO[i] ? svg(MX.ICO[i]) : i[0] === '<' ? i : `<em>${i}</em>`;
  /* pieces a bar is made of */
  const B = MX.B = {
    b: (i, t, a, x) => { x = x || {}; return `<button type="button" class="bb${x.on ? ' on' : ''}${x.go ? ' go' : ''}${x.red ? ' red' : ''}" data-l="${esc(a)}"${x.off ? ' disabled' : ''}>${ico(i)}<span>${t}</span></button>` },
    st: (t, a, v, b, x) => `<div class="bs"><div><button type="button" data-l="${a}" data-rep>−</button><b>${v}</b><button type="button" data-l="${b}" data-rep>+</button></div><span>${t}</span></div>`,
    sg: (t, L, cur) => `<div class="bg"><div>${L.map(([a, n, v]) => `<button type="button" data-l="${esc(a)}" class="${v === cur ? 'on' : ''}">${n}</button>`).join('')}</div>${t ? `<span>${t}</span>` : ''}</div>`,
    rg: (t, k, v, a, b, s, u) => `<label class="br"><div><input type="range" dir="ltr" data-rg="${k}" min="${a}" max="${b}" step="${s}" value="${v}"><output dir="${P && obj().nt === 'ar' ? 'rtl' : 'ltr'}" data-u="${u || ''}">${P ? P.A.dig(v) : v}${u || ''}</output></div><span>${t}</span></label>`,
    in: (t, k, v, x) => { x = x || {}; return `<label class="bi" style="${x.w ? `width:${x.w}px` : ''}"><input data-in="${k}" value="${esc(v)}" ${x.live ? 'data-live' : ''} dir="${x.dir || 'auto'}" ${x.num ? 'inputmode="decimal"' : ''} placeholder="${esc(x.ph || '')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><span>${t}</span></label>` },
    pop: (i, t, id, html, x) => { if (P) P.pops[id] = html; return `<button type="button" class="bb${P && P.open === id ? ' open' : ''}${x && x.on ? ' on' : ''}" data-pop="${id}">${ico(i)}<span>${t}</span></button>` },
    pc: (k, t, a, o) => `<button type="button" class="bp" data-l="${esc(a)}" data-piece="${esc(k)}" title="${esc(t)}"><canvas data-pcv="${esc(k)}"></canvas>${o && o.t ? `<span>${o.t}</span>` : ''}</button>`,
    tx: (t, s) => `<div class="bt"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div>`, sp: '<i class="bx"></i>', pk: (t, a, on) => `<button type="button" class="pk${on ? ' on' : ''}" data-l="${esc(a)}">${t}</button>`, ti: (i, t, a, on) => `<button type="button" class="pi${on ? ' on' : ''}" data-l="${esc(a)}">${ico(i)}<span>${t}</span></button>`, hint: (t, stay) => { if (P) { P.hint = t; P.stay = stay } return '' }, hd: t => `<div class="ph">${t}</div>`, rw: (...a) => `<div class="pr">${a.join('')}</div>`
  };
  const COLS = ['#15213a', '#2f5bd3', '#e0242f', '#1f9d55', '#e07b16', '#7b3fc4'];
  function bar(first) {
    if (!P) return; const o = obj(); if (!o) return; if (!P.bar) { P.bar = D.createElement('div'); P.bar.className = 'mxb'; P.bar.dir = 'rtl'; P.bar.innerHTML = '<div class="mxbs"></div><div class="mxbe"></div>'; wire(P.bar); (phone() ? D.body : P.board.host).appendChild(P.bar); D.body.classList.add('mxon'); D.body.classList.toggle('mxph', phone()) }
    P.pops = {}; P.hint = ''; let h = ''; const f = MX.BAR[o.k]; P.bar.classList.toggle('kb', !!(field && field.f.math)); if (field && field.f.math) { const S1 = $('.mxbs', P.bar), q = pad(); if (P.h1 !== q) { S1.innerHTML = q; P.h1 = q } $('.mxbe', P.bar).innerHTML = P.h2 = ''; hint(''); return P.bar.classList.add('in') } try { h = f ? MX.withObj(o, () => f(o, P.A)) : '' } catch (e) { console.warn('mx bar', o.k, e) }
    const L = LIVE[o.k] || {}, ar = o.nt === 'ar', more = (L.color ? `<div class="pr">${COLS.map(c => `<button type="button" class="pc${(o.c || '') === c ? ' on' : ''}" data-c="col:${c}" style="--c:${c}" title="لون"></button>`).join('')}</div>` : '')
      + `<div class="pr">${B.sg('الأرقام والرموز', [['~nt:ar', '١٢٣ س ص', true], ['~nt:en', '123 x y', false]], ar)}${MX.FLIP.has(o.k) ? B.sg('الاتجاه', [['~dir:rtl', 'من اليمين', 'rtl'], ['~dir:ltr', 'من اليسار', 'ltr']], o.dir || 'ltr') : ''}</div><div class="pr">${B.b('📌', 'ثبّتها', '~lock')}<button type="button" class="bb onph" data-c="dup">${ico('copy')}<span>نسخ</span></button></div>`;
    const e = B.pop('more', 'المزيد', '_m', more) + `<button type="button" class="bb noph" data-c="dup">${ico('copy')}<span>نسخ</span></button><button type="button" class="bb red" data-c="del">${ico('trash')}<span>حذف</span></button><button type="button" class="bb ok" data-c="done">${ico('ok')}<span>تم</span></button>`;
    const S0 = $('.mxbs', P.bar), E0 = $('.mxbe', P.bar), fo = D.activeElement, typing = fo && fo.matches && fo.matches('.mxb input,.mxpp input');
    if (!typing || first) { if (P.h1 !== h) { const sc = S0.scrollLeft; S0.innerHTML = h; P.h1 = h; S0.scrollLeft = sc; thumbs(S0) } if (P.h2 !== e) { E0.innerHTML = e; P.h2 = e } } else sync(o);
    if (P.open) showPop(P.open, true); hint(P.hint); placeBar(); if (first) requestAnimationFrame(() => P && P.bar && P.bar.classList.add('in'));
  }
  function hint(t) { let e = $('.mxht', P.bar); if (!t) return e && e.remove(); if (!e) { e = D.createElement('div'); e.className = 'mxht'; P.bar.appendChild(e) } if (e.textContent !== t) { const n = e.cloneNode(false); n.textContent = t; n.classList.toggle('stay', !!P.stay); e.replaceWith(n) } }
  function sync() { P.h1 = null }                                     // redrawn when the typing is over
  function placeBar() {
    if (!P || !P.bar) return; const S0 = $('.mxbs', P.bar), E0 = $('.mxbe', P.bar), scr = S0.scrollWidth > S0.clientWidth + 4; S0.classList.toggle('scr', scr);
    /* more buttons than room: small arrows at the ends, so the teacher sees there is more */
    if (scr && !P.bar.querySelector('.mxar')) ['l', 'r'].forEach(sd => { const b = D.createElement('button'); b.type = 'button'; b.className = 'mxar ' + sd; b.title = 'أزرار أخرى'; b.textContent = sd === 'l' ? '‹' : '›'; b.addEventListener('click', ev => { ev.stopPropagation(); S0.scrollBy({ left: (sd === 'l' ? -1 : 1) * S0.clientWidth * .7, behavior: 'smooth' }) }); P.bar.appendChild(b) });
    P.bar.classList.toggle('hasar', scr); const al = P.bar.querySelector('.mxar.l'); if (al) al.style.left = (E0 ? E0.offsetWidth : 0) + 2 + 'px';
    const ends = () => { if (!P || !P.bar) return; const x = Math.abs(S0.scrollLeft), max = S0.scrollWidth - S0.clientWidth; P.bar.classList.toggle('atR', x < 4); P.bar.classList.toggle('atL', x > max - 4) };
    if (!S0.dataset.sw) { S0.dataset.sw = '1'; S0.addEventListener('scroll', ends, { passive: true }) } ends();
    /* the bar sits at the bottom of the board; when the tool is down there it moves to the top, so it never hides the tool or its corner */
    if (P.bar.parentNode === P.board.host) {
      const r = P.ring.getBoundingClientRect(), h = P.board.host.getBoundingClientRect(), bh = P.bar.offsetHeight + 16;
      const low = Math.max(0, Math.min(r.bottom + 28, h.bottom) - (h.bottom - bh)), high = Math.max(0, (h.top + bh) - Math.max(r.top - 56, h.top)), top = low > 0 && high < low;
      if (top !== P.bar.classList.contains('top')) P.bar.classList.toggle('top', top);
      const e = $('.mxht', P.bar); if (e) { e.style.top = e.style.bottom = ''; const a = P.bar.getBoundingClientRect(), q = e.getBoundingClientRect(); if (q.width && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom) { e.style.bottom = 'auto'; e.style.top = (top ? h.bottom - a.top - q.height - 12 : h.top - a.top + 12) + 'px' } }      // a hint that would cover the tool goes to the far edge
    }
    if (P.pop && P.pop.isConnected) placePop();
  }
  /* little pictures of the pieces */
  function thumbs(root) { root.querySelectorAll('canvas[data-pcv]').forEach(cv => { const k = cv.dataset.pcv, o = obj(); if (MX.pieceThumb) try { MX.withObj(o, () => MX.pieceThumb(cv, k, o)) } catch (e) { console.warn('mx piece', k, e) } }) }
  function showPop(id, keep) {
    if (!keep && P.open === id) return closePop(); const h = P.pops[id]; if (h == null) return closePop(); if (!P.pop) { P.pop = D.createElement('div'); P.pop.className = 'mxpp'; P.pop.dir = 'rtl'; wire(P.pop); D.body.appendChild(P.pop) }
    if (P.pop.dataset.id !== id || P.ph !== h) { const f = D.activeElement; if (!(keep && f && P.pop.contains(f) && f.matches('input'))) { const y = P.pop.scrollTop; P.pop.innerHTML = h; P.ph = h; if (P.pop.dataset.id === id) P.pop.scrollTop = y; P.pop.dataset.id = id; thumbs(P.pop) } } P.open = id; P.bar.querySelectorAll('[data-pop]').forEach(b => b.classList.toggle('open', b.dataset.pop === id)); placePop();
  }
  function closePop() { if (!P || !P.open) return; P.open = null; if (P.pop) { P.pop.remove(); P.pop = null; P.ph = null } if (P.bar) P.bar.querySelectorAll('.open').forEach(b => b.classList.remove('open')) }
  function placePop() { const b = P.bar.querySelector(`[data-pop="${P.open}"]`); if (!b || !P.pop) return; const r = b.getBoundingClientRect(), a = P.bar.getBoundingClientRect(), w = P.pop.offsetWidth; P.pop.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px'; if (P.bar.classList.contains('top')) { P.pop.style.bottom = 'auto'; P.pop.style.top = a.bottom + 8 + 'px'; P.pop.style.maxHeight = Math.min(460, innerHeight - a.bottom - 16) + 'px' } else { P.pop.style.top = 'auto'; P.pop.style.bottom = innerHeight - a.top + 8 + 'px'; P.pop.style.maxHeight = Math.min(460, a.top - 16) + 'px' } }
  function common(a) {
    if (a === 'done') return drop(); if (!halt()) return;
    const o = obj(), { board, id, who, A } = P;
    if (a.startsWith('col:')) return A.replace(Object.assign({}, o, { c: a.slice(4) }));
    const L = LIVE[o.k] || {}; if (a === 'del' && L.del && L.del(o, A)) return; if (a === 'dup' && L.dup && L.dup(o, A)) return;
    if (a === 'del') { drop(); const put = v => { board.map.set(id, v); board.mark(board.target); board.sink.write(id, v) }, del = () => { board.map.delete(id); board.mark(board.target); board.sink.remove(id) }; del(); board.record({ undo: () => put(o), redo: del }); return }
    if (a === 'dup') { const nid = uid(), f = frameOf(o), n = shift(o, f[2] + 40 > BW() ? -40 : 40, f[3] + 40 > BH() ? -40 : 40); drop(); MX.liveKeep(nid); board.commit(nid, n); pick(who, board, nid, { fresh: 1 }) }
  }
  function tilde(a) { if (!halt()) return; const o = obj(), A = P.A; if (a.startsWith('field:')) return openField(a.slice(6)); if (a === 'lock') { A.replace(Object.assign({}, o, { lk: 1 })); drop(); try { toast('ثُبّتت الأداة: اكتب فوقها براحتك. اضغط عليها مطولًا لفكّها') } catch (e) { } return } if (a.startsWith('nt:')) { const ar = a.slice(3) === 'ar'; MX.setNt(ar ? 'ar' : 'en'); MX.setDigits(ar ? 'ar' : 'en'); return A.replace(Object.assign({}, o, { nt: ar ? 'ar' : 'en', dg: ar ? 'ar' : 'en' })) } if (a.startsWith('dir:')) return A.replace(Object.assign({}, o, { dir: a.slice(4) })) }
  function run(a, b) { const o = obj(), L = LIVE[o.k]; if (a[0] === '~') return tilde(a.slice(1)); if (!halt()) return; const o1 = obj() || o; if (L && L.act) try { L.act(a, o1, P.A, b) } catch (e) { console.warn('mx act', a, e) } }
  function wire(el) {
    el.addEventListener('pointerdown', e => {
      e.stopPropagation(); const r = e.target.closest('[data-rep]'); if (r) { const a = r.dataset.l; let t = setTimeout(function f() { if (!P) return; run(a, r); t = setTimeout(f, 90) }, 420); const off = () => { clearTimeout(t); removeEventListener('pointerup', off, true); removeEventListener('pointercancel', off, true) }; addEventListener('pointerup', off, true); addEventListener('pointercancel', off, true) }
      const p = e.target.closest('[data-piece]'); if (p) pieceDrag(e, p); if (e.target.closest('.ky')) e.preventDefault();                 // the typing goes on
    });
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !P || b.dataset.dragged) return; if (b.dataset.k != null) return key(b.dataset.k); if (b.dataset.pop) return showPop(b.dataset.pop); if (b.dataset.c) return common(b.dataset.c); if (b.dataset.l != null) { run(b.dataset.l, b); if (P && b.matches('.pk,.pi,.pk0')) closePop() } });
    el.addEventListener('input', e => { if (!P) return; const t = e.target, o = obj(), L = LIVE[o.k]; if (t.dataset.rg) { const u = t.parentElement.querySelector('output'); if (u) u.textContent = P.A.dig(t.value) + (u.dataset.u || ''); if (L && L.slide) P.A.setLive(L.slide(t.dataset.rg, +t.value, o)) } else if (t.dataset.live != null && L && L.input) L.input(t.dataset.in, t.value, o, P.A, t, true) });
    el.addEventListener('change', e => { if (!P) return; const t = e.target, o = obj(), L = LIVE[o.k]; if (t.dataset.rg) return P.A.endLive(); if (t.dataset.in && L && L.input) { L.input(t.dataset.in, t.value, o, P.A, t, false) } });
    el.addEventListener('keydown', e => { if (!e.target.matches('input')) return; e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); e.target.blur() } });
    el.addEventListener('focusout', () => setTimeout(() => { if (P && !(D.activeElement && D.activeElement.matches('.mxb input,.mxpp input'))) bar() }, 0));
    el.addEventListener('wheel', e => { const s = e.target.closest('.mxbs'); if (s && s.scrollWidth > s.clientWidth && !e.deltaX) { s.scrollLeft -= e.deltaY; e.preventDefault() } }, { passive: false });
  }
  /* pull a piece out of the bar onto the board */
  function pieceDrag(e, b) {
    const x0 = e.clientX, y0 = e.clientY, id = e.pointerId, k = b.dataset.piece; let on = false; const o0 = obj(), L = LIVE[o0.k]; if (!L.pull) return;
    const mv = ev => { if (ev.pointerId !== id || !P) return; const q = pt(P.board, ev); if (!on) { if (y0 - ev.clientY < 14 || Math.abs(ev.clientX - x0) > (y0 - ev.clientY) * 2.2) return; on = true; b.dataset.dragged = 1; const o = obj(), [x, y] = toLocal(o, q[0], q[1]); P.A.setLive(L.pull(o, k, x, y)); P.g = { m: 'pull' } } ev.preventDefault(); const o = obj(), n = o.d.items.length - 1, [x, y] = toLocal(o, q[0], q[1]); P.A.setLive({ items: o.d.items.map((it, i) => i === n ? Object.assign({}, it, { x, y }) : it) }) };
    const up = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); setTimeout(() => delete b.dataset.dragged, 60); if (on && P) { P.g = null; const o = obj(); L.settle && L.settle(o, o.d.items.length - 1, P.A); if (P.A.base) P.A.endLive(); soon() } };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }
  /* a pinned tool: press it for a moment to free it */
  let hold = 0; D.addEventListener('pointerdown', e => { clearTimeout(hold); const m = e.target.closest && boardAt(e.target); if (!m || P) return; const [who, board] = m, p = pt(board, e), x = e.clientX, y = e.clientY; let mvd = false; const mv = ev => { if (Math.hypot(ev.clientX - x, ev.clientY - y) > 7) mvd = true }, off = () => { clearTimeout(hold); removeEventListener('pointermove', mv, true); removeEventListener('pointerup', off, true) }; addEventListener('pointermove', mv, true); addEventListener('pointerup', off, true);
    hold = setTimeout(() => { off(); if (mvd || P || !board.map) return; for (const id of [...board.map.keys()].sort().reverse()) { const o = board.map.get(id); if (o && o.t === 'mx' && o.lk && inside(o, p, 0)) { if (board.cur) { const c = board.cur.id; board.cur = null; board.map.delete(c); board.sink.remove(c) } W8 = null; const n = Object.assign({}, o); delete n.lk; board.map.set(id, n); board.sink.write(id, n); board.mark(board.target); return pick(who, board, id) } } }, 650) }, true);

  setInterval(() => { if (P && !P.g && (P.board.locked || !obj() || !P.board.host.isConnected)) drop() }, 600);

  /* ---------- a new tool: placed, picked up at once ---------- */
  const ins = MX.insert;
  MX.insert = function (obj0, opts) {
    drop(); const o = Object.assign({}, obj0); if (!o.dg) o.dg = MX.digits; if (!o.nt) o.nt = MX.ntDef; if (!o.dir && MX.FLIP.has(o.k)) o.dir = o.k === 'nl' ? 'ltr' : 'rtl';
    if (LIVE[o.k] && LIVE[o.k].prep) LIVE[o.k].prep(o); const id = ins.call(this, o, opts); if (!id) return id; const m = mine().find(([, b]) => b.map.has(id));
    if (m) { pick(m[0], m[1], id, { fresh: 1 }); const L = LIVE[o.k]; if (L && L.start && !(opts && opts.quiet)) setTimeout(() => P && P.id === id && L.start(P), 60) } return id;
  };

  const css = D.createElement('style'); css.textContent = `
  .mxh{position:absolute;left:0;top:0;z-index:7;pointer-events:none;will-change:transform}
  .mxhc,.mxhi{position:absolute;left:0;top:0;display:block}.mxhi[hidden]{display:none}
  .mxh.new .mxhc{animation:mxnew .24s cubic-bezier(.2,.9,.3,1.25)}@keyframes mxnew{from{transform:scale(.86);opacity:0}}
  .mxh.drag .mxhr{box-shadow:0 14px 34px -14px rgba(60,40,150,.45)}
  .mxhr{position:absolute;border:1.6px solid #8d78f2;border-radius:12px;transform-origin:50% 50%}
  .mxhr i{position:absolute;pointer-events:auto;touch-action:none;width:38px;height:38px;display:none}.mxhr i:after{content:"";position:absolute;inset:11px;border-radius:50%;background:#fff;border:2.5px solid #6b4ee6;box-shadow:0 1px 4px rgba(40,30,90,.25);transition:transform .12s}
  .mxhr i:hover:after,.mxh.drag .mxhr i:after{transform:scale(1.15)}
  .mxhr .se{display:block;right:-20px;bottom:-20px;cursor:nwse-resize}.mxhr.noz .se{display:none}
  .mxhr.rot .rot{display:block;left:50%;top:-50px;margin-left:-19px;cursor:grab}.mxhr.rot .rot:after{background:#6b4ee6 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 12a8 8 0 1 1-3-6.2'/%3E%3Cpath d='M20 4v5h-5'/%3E%3C/svg%3E") center/62% no-repeat;border-color:#fff}.mxhr.rot.low .rot{top:auto;bottom:-50px}
  .mxhr.grip .mv{display:block;left:50%;top:-26px;margin-left:-30px;width:60px;height:34px;cursor:move}.mxhr.grip .mv:after{inset:9px 8px;border-radius:9px;background:#6b4ee6;border-color:#fff}
  .mxhk i{position:absolute;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--kc);border:3px solid #fff;box-shadow:0 1px 5px rgba(20,20,60,.4)}
  @media (pointer:coarse){.mxhr i{width:46px;height:46px}.mxhr i:after{inset:13px}.mxhr .se{right:-24px;bottom:-24px}.mxhk i{width:22px;height:22px;margin:-11px 0 0 -11px}}
  .mxgl{position:absolute;inset:0;pointer-events:none;z-index:6}.mxgl i{position:absolute;top:0;bottom:0;width:0;border-left:1.5px dashed #a898f5}.mxgl b{position:absolute;left:0;right:0;height:0;border-top:1.5px dashed #a898f5}.mxgl [hidden]{display:none}
  .mxfe{position:absolute;z-index:9;border:2.5px solid #6b4ee6;border-radius:10px;background:#fff;color:#17213b;text-align:center;font-family:inherit;font-weight:700;padding:0 4px;box-shadow:0 6px 20px rgba(60,40,140,.22);outline:0}
  .mxb{position:absolute;z-index:30;left:50%;bottom:10px;transform:translate(-50%,24px);opacity:0;transition:transform .2s cubic-bezier(.2,.8,.3,1),opacity .16s;display:flex;align-items:stretch;max-width:calc(100% - 20px);background:#fff;border:1px solid #e8e6f4;border-radius:18px;box-shadow:0 10px 34px -8px rgba(52,40,120,.34),0 1px 3px rgba(40,30,90,.08);font-family:inherit;color:#2a3350;user-select:none;-webkit-user-select:none;touch-action:manipulation}
  .mxb.in{transform:translate(-50%,0);opacity:1}
  body>.mxb{position:fixed;z-index:9000;left:0;right:0;bottom:0;transform:translateY(100%);max-width:none;border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom)}body>.mxb.in{transform:none}
  .mxb.top{bottom:auto;top:10px;transform:translate(-50%,-24px)}.mxb.top.in{transform:translate(-50%,0)}.mxb.top .mxht{bottom:auto;top:calc(100% + 8px)}
  .mxar{display:none;position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:28px;height:46px;border:0;border-radius:11px;background:#f1eefc;color:#5636d8;font:inherit;font-size:24px;font-weight:800;line-height:1;cursor:pointer;box-shadow:0 1px 5px rgba(50,40,110,.22)}.mxar.r{right:2px}
  .mxb.hasar .mxar{display:block}.mxb.atR .mxar.r,.mxb.atL .mxar.l{display:none}
  .mxbs{display:flex;align-items:center;gap:2px;padding:6px 6px 6px 4px;overflow-x:auto;scrollbar-width:none;flex:1 1 auto;min-width:0}.mxbs::-webkit-scrollbar{display:none}.mxbs.scr{mask-image:linear-gradient(90deg,transparent 0,#000 22px,#000 calc(100% - 10px),transparent);-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 22px,#000 calc(100% - 10px),transparent)}
  .mxbe{display:flex;align-items:center;gap:2px;padding:6px;border-right:1px solid #eeecf7;flex:none}.mxbs:empty{padding:0}.mxbs:empty+.mxbe{border:0}
  .mxb .bb,.mxpp .bb{border:0;background:transparent;border-radius:12px;min-width:54px;height:54px;padding:4px 7px 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;color:#39435f;cursor:pointer;flex:none}
  .bb svg{width:23px;height:23px;display:block}.bb em{font-style:normal;font-weight:800;font-size:18px;line-height:23px;height:23px;white-space:nowrap}.bb span,.bs span,.bg>span,.br span,.bi span,.bt span{font-size:11.5px;line-height:1.25;font-weight:600;color:#69728c;white-space:nowrap}
  .bb:hover{background:#f5f3fd}.bb:active{transform:scale(.96)}.bb.on,.bb.open{background:#ece7fd;color:#5636d8}.bb.on span,.bb.open span{color:#5636d8}.bb.go{background:#6b4ee6;color:#fff;padding:4px 13px 3px}.bb.go span{color:#fff}.bb.go:hover{background:#5b3fd6}.bb.red:hover{background:#fdeeee;color:#cc2f2f}.bb.ok{color:#14834a}.bb.ok span{color:#14834a}.bb[disabled]{opacity:.35;pointer-events:none}
  .bs,.bg,.br,.bi,.bt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0 6px;flex:none;height:54px}
  .bs>div{display:flex;align-items:center;gap:0;background:#f5f4fb;border-radius:11px}.bs button{border:0;background:transparent;width:33px;height:32px;border-radius:11px;font:inherit;font-size:20px;font-weight:700;line-height:1;color:#5636d8;cursor:pointer;touch-action:manipulation}.bs button:hover{background:#e6e0fc}.bs b{min-width:34px;text-align:center;font-size:17px;color:#17213b}
  .bg>div{display:flex;background:#f5f4fb;border-radius:11px;padding:2px;gap:1px}.bg button{border:0;background:transparent;border-radius:9px;min-width:34px;height:30px;padding:0 9px;font:inherit;font-size:14px;font-weight:700;color:#5a6480;cursor:pointer;white-space:nowrap}.bg button.on{background:#fff;color:#5636d8;box-shadow:0 1px 4px rgba(50,40,110,.18)}
  .br{width:142px;align-items:stretch}.br>div{display:flex;align-items:center;gap:6px;height:32px}.br span{text-align:center}.br input{flex:1;min-width:0;accent-color:#6b4ee6;height:28px}.br output{min-width:38px;text-align:center;font-weight:800;font-size:14.5px;color:#17213b}
  .bi input{width:100%;height:33px;box-sizing:border-box;border:1.6px solid #ddd8f3;border-radius:11px;background:#fbfaff;padding:0 9px;font:inherit;font-size:16px;font-weight:700;color:#17213b;text-align:center}.bi{align-items:stretch;width:92px}.bi span{text-align:center}.bi input:focus{outline:0;border-color:#6b4ee6;background:#fff}
  .bt b{font-size:17px;color:#17213b;white-space:nowrap;line-height:28px}.bx{width:1px;height:34px;background:#eceaf6;margin:0 5px;flex:none}
  .onph{display:none!important}body>.mxb .noph{display:none}body>.mxb .mxbe .bb{min-width:44px;padding:4px 6px}body>.mxb .mxbe .bb span{display:none}body>.mxb~.mxpp .onph,body.mxph .mxpp .onph{display:flex!important}
  .mxb .bp,.mxpp .bp{border:0;background:transparent;border-radius:12px;padding:3px 4px;height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:grab;flex:none;touch-action:pan-x}.bp:hover{background:#f5f3fd}.bp canvas{height:44px;width:auto;display:block;pointer-events:none}
  .mxpp{position:fixed;z-index:9001;background:#fff;border:1px solid #e8e6f4;border-radius:18px;box-shadow:0 16px 44px -10px rgba(52,40,120,.4);padding:10px;max-width:min(560px,calc(100vw - 16px));overflow:auto;font-family:inherit;color:#2a3350;animation:mxpop .14s ease-out}@keyframes mxpop{from{transform:translateY(8px);opacity:0}}
  .mxpp .pr{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-start}.mxpp .pr+.pr{margin-top:6px}.mxpp .ph{font-size:12.5px;font-weight:800;color:#8a82ad;padding:8px 6px 4px}.mxpp .ph:first-child{padding-top:2px}
  .mxpp .pk{border:1px solid #e6e3f3;background:#fff;border-radius:11px;padding:7px 12px;font:inherit;font-size:14.5px;font-weight:700;color:#2a3350;cursor:pointer;min-height:38px}.mxpp .pk:hover{background:#f5f3fd;border-color:#cfc5f6}.mxpp .pk.on{background:#6b4ee6;color:#fff;border-color:#6b4ee6}
  .mxpp .pc{width:34px;height:34px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px #d6d2ea;background:var(--c);cursor:pointer}.mxpp .pc.on{box-shadow:0 0 0 3px #6b4ee6}
  .mxpp .pi{border:0;background:transparent;border-radius:12px;width:82px;padding:7px 3px;display:flex;flex-direction:column;align-items:center;gap:3px;font:inherit;color:#39435f;cursor:pointer}.mxpp .pi svg{width:25px;height:25px}.mxpp .pi span{font-size:12px;font-weight:600;line-height:1.25;text-align:center}.mxpp .pi:hover{background:#f5f3fd}.mxpp .pi.on{background:#6b4ee6;color:#fff}.mxpp .pg{display:flex;flex-wrap:wrap;max-width:346px}
  .dt{width:22px;height:22px;border-radius:50%;display:block;border:2px solid #fff;box-shadow:0 0 0 1.5px #cfd3e6}
  .mxht:not(.stay){animation:mxht 4s forwards}@keyframes mxht{0%,88%{opacity:1}100%{opacity:0}}
  .mxht{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);background:#2a2350;color:#fff;font-size:14px;font-weight:600;padding:6px 14px;border-radius:999px;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis;pointer-events:none}
  .mxky{display:flex;gap:3px;align-items:center}.ky{border:0;background:#f5f4fb;border-radius:10px;min-width:39px;height:44px;padding:0 7px;font:inherit;font-size:18px;font-weight:700;color:#26304c;cursor:pointer;touch-action:manipulation}.ky:hover{background:#e6e0fc}.ky:active{transform:scale(.94)}.ky svg{width:22px;height:22px;display:block;margin:auto}.ky.w{font-size:13.5px;color:#5636d8;background:#ece7fd}.ky.ok{background:#6b4ee6;color:#fff;min-width:52px}
  .mxky.t{display:grid;grid-template-columns:repeat(10,1fr);width:100%;gap:4px}.mxky.t .ky{min-width:0;padding:0;height:42px}.mxky.t .ky.n{background:#fff;box-shadow:inset 0 0 0 1.5px #e4e0f5}
  .mxb.kb{max-width:calc(100% - 12px)}.mxb.kb .mxbe{display:none}.mxb.kb .mxbs{mask-image:none!important;-webkit-mask-image:none!important}@media (pointer:coarse){.mxb.kb{width:min(720px,100%)}.mxb.kb .mxbs{overflow:visible}}
  .mxpp .bs,.mxpp .bg{height:auto;padding:4px}.mxpp .bg>div{flex-wrap:wrap}
  @media (prefers-reduced-motion:reduce){.mxb,.mxpp,.mxh.new .mxhc{transition:none;animation:none}}
  `; D.head.appendChild(css);
})(window);

"""PDF shown to students («عرض للطلاب»): the teacher has full control and every student sees exactly what he sees.

Before: the PDF page was always drawn fitted to the panel. There was no zoom, a pinch zoomed the whole web page
(blurry page, broken layout) and the students' screens did not follow.

Now (teacher):
  - pinch with two fingers, Ctrl + mouse wheel or a trackpad pinch, the − / + buttons or the + / − keys zoom the page
    around the fingers / the pointer; drag with one finger or the mouse moves the zoomed page; a double tap zooms in
    (or back to the whole page); «↔» fills the width; the percentage button returns to the whole page.
  - pages: ‹ › buttons, arrow keys, a swipe on the unzoomed page or the mouse wheel on the unzoomed page.
  - the zoomed page is re-drawn sharp for the part on screen (pdf.js tile), so small print stays readable.
Students: the panel follows the teacher's page and the exact part of the page he is looking at. What is synced is the
part of the page (centre + visible width/height as fractions of the page), not pixels, so a phone shows at least
what the teacher sees on a large screen. Students cannot zoom or move it themselves.

Writing on what is shown (PDF and uploaded video): the board's own tools write on it directly (pen, highlighter,
eraser, line, arrow, shapes, with the colour and size picked in the board toolbar), and the board's ↶ ↷ / Ctrl+Z, Ctrl+Y
undo and redo that writing. On the PDF two fingers zoom and move; ✋ makes one finger / the mouse move the page instead
(picking a board tool switches back to writing); an Apple Pencil always writes. On a video the pad covers the picture
and leaves the player's controls free. Each stroke is stored in the coordinates of its page / of the video picture
(width = 1600), so it stays on its spot with any zoom, move, page turn or screen size, for the teacher and every
student. Writing is kept per file for the class: showing the same file again brings it back. 🗑 clears it.
Ink: sessions/<code>/showInk/<file key>/p<page>/<id> (video: p0).

Live state: sessions/<code>/show/v = {x, y, w, h, z} (centre x/y, visible w/h as page fractions, teacher zoom).
"""

ADD_I18N = {
    "تكبير الصفحة": "Zoom in", "تصغير الصفحة": "Zoom out", "رجوع للصفحة كاملة": "Back to the whole page",
    "ملء العرض": "Fit width", "اكتب على الصفحة": "Write on the page", "تراجع عن آخر كتابة": "Undo the last stroke", "امسح كتابة الصفحة": "Clear the writing on this page", "مسح الكتابة من هذه الصفحة؟": "Clear the writing on this page?", "ستُمسح كل الكتابة على هذه الصفحة عندك وعند الطلاب.": "All writing on this page is cleared for you and every student.", "مسح": "Clear", "مسح الكتابة؟": "Clear the writing?", "تحريك الصفحة بإصبع واحد": "Move the page with one finger", "امسح الكتابة": "Clear the writing", "اكتب بأدوات السبورة، وكبّر أو حرّك الصفحة بإصبعين": "Write with the board tools; pinch or drag with two fingers to zoom and move", "اكتب بالقلم، وحرّك الصفحة بإصبعين": "Write with the pen, move the page with two fingers", "قرّب بإصبعين، واسحب لتحريك الصفحة": "Pinch to zoom, drag to move the page",
}

CSS = r"""
.showov .pdfv.pz{display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:contain}
.showov .pdfv.pz.zoomed{cursor:grab}
.showov .pdfv.pz.grab{cursor:grabbing}
.showov .pz .pzpage{position:absolute;left:0;top:0;background:#fff;box-shadow:0 12px 30px -10px rgba(0,0,0,.6);transform-origin:0 0;will-change:transform}
.showov canvas.vink{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2}
.showov .vpad{position:absolute;z-index:3;touch-action:none;cursor:crosshair;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.showov .pz canvas.pzink{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;max-height:none;box-shadow:none;background:transparent;pointer-events:none;z-index:2}
.showov .pdfv.pz.inkon{cursor:crosshair}
.showov .pdfbar.pzbar button.on{background:#7c5cff;color:#fff}
.showov .pz .pzpage canvas{display:block;width:100%;height:100%;max-width:none;max-height:none;box-shadow:none;background:#fff}
.showov .pz canvas.pztile{position:absolute;z-index:1;max-width:none;max-height:none;box-shadow:none;pointer-events:none;background:#fff}
.showov .pdfbar.pzbar{gap:4px;padding:5px 6px;max-width:calc(100% - 12px);flex-wrap:wrap;justify-content:center;border-radius:20px}
.showov .pdfbar.pzbar button{width:36px}
.showov .pdfbar.pzbar .pzl{width:auto;min-width:52px;padding:0 6px;font-size:12px;background:rgba(255,255,255,.14);color:#fff}
.showov .pdfbar.pzbar .pgl{min-width:72px;font-size:12px;white-space:nowrap}
.showov .pdfbar.pzbar i.sep{width:1px;height:22px;background:rgba(255,255,255,.3);margin:0 2px}
.showov .pzhint{position:absolute;top:8px;left:50%;translate:-50% 0;background:rgba(15,23,42,.78);color:#fff;border-radius:99px;padding:4px 12px;font-size:12px;font-weight:600;pointer-events:none;z-index:4;white-space:nowrap;transition:opacity .5s}
@media (max-width:520px){.showov .pdfbar.pzbar button{width:32px}.showov .pdfbar.pzbar .pgl{min-width:58px}}
"""

JS = r"""/* ======================= writing on what the teacher shows (PDF, video) with the board's own tools ======================= */
const showFileKey = src => { let h = 5381; for (const ch of String(src || '')) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return 'f' + h.toString(36) };
// cv: the ink canvas; host: the element it covers; xf(): {L, T, dw} = where the content (page / video picture) sits in host, dw its width
function makeShowInk(cv, host, isT, key, xf) {
  const IU = 1600, code = isT ? T.code : S.code, path = n => `sessions/${code}/showInk/${key}/p${n}`;
  const k = { map: new Map(), page: -1, unsub: null, raf: 0, mine: null, hist: {}, redoS: {}, cur: null };
  k.alive = () => host.isConnected;
  k.draw = () => {
    k.raf = 0; const r = host.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); const x = xf(); if (!x || !k.map.size) return;
    c.setTransform(d, 0, 0, d, x.L * d, x.T * d); const sc = x.dw / IU;
    [...k.map.keys()].sort().forEach(id => { try { drawStroke(c, k.map.get(id), sc) } catch (e) {} });
  };
  k.mark = () => { if (!k.raf) k.raf = requestAnimationFrame(k.draw) };
  k.setPage = n => {
    if (k.page === n || !code) return; if (k.unsub) k.unsub(); k.map.clear(); k.page = n; k.mark();
    const live = () => { if (k.alive()) return true; if (k.unsub) { k.unsub(); k.unsub = null } return false };
    const put = (id, v) => { if (!live() || k.page !== n) return; if (id !== k.mine) { if (v && v.t) k.map.set(id, v); else k.map.delete(id) } k.mark() };
    k.unsub = DB.onChild(path(n), { add: put, change: put, remove: id => { if (!live() || k.page !== n) return; k.map.delete(id); k.mark() } });
  };
  const toPage = p => { const x = xf(); return [Math.round((p[0] - x.L) / x.dw * IU * 10) / 10, Math.round((p[1] - x.T) / x.dw * IU * 10) / 10] };
  k.begin = (e, p) => {
    const x = xf(); if (!x || !isT) return;
    const t = (typeof tTool !== 'undefined' && tTool && tTool.get) ? tTool.get() : { t: 'pen', c: '#e0242f', w: 6 };
    const ty = ['pen', 'hl', 'er', 'line', 'arrow', 'rect', 'ell', 'cal'].includes(t.t) ? t.t : 'pen', shape = ['line', 'arrow', 'rect', 'ell'].includes(ty), [px, py] = toPage(p);
    // the same thickness on screen as the board pen, at the zoom it is written at
    const sk = { t: ty, c: t.c || '#e0242f', w: Math.round((t.w || 6) * .55 * IU / x.dw * 100) / 100, p: shape ? [px, py, px, py] : [px, py] }, id = uid();
    k.cur = { id, s: sk, shape, pid: e.pointerId, pen: e.pointerType === 'pen', last: performance.now(), lp: p, n: k.page };
    k.mine = id; k.map.set(id, sk); k.mark(); DB.set(`${path(k.page)}/${id}`, sk);
  };
  k.move = (e, pos) => {
    const c = k.cur; if (!c || e.pointerId !== c.pid || !xf()) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of (evs.length ? evs : [e])) {
      const p = pos(ev);
      if (c.shape) { const [x, y] = toPage(p); c.s.p[2] = x; c.s.p[3] = y }
      else if (Math.hypot(p[0] - c.lp[0], p[1] - c.lp[1]) >= 2) { c.s.p.push(...toPage(p)); c.lp = p }
    }
    k.draw(); const now = performance.now(); if (now - c.last > 70) { c.last = now; DB.set(`${path(c.n)}/${c.id}`, c.s) }
  };
  k.end = keep => {
    const c = k.cur; if (!c) return; k.cur = null;
    if (keep) { DB.set(`${path(c.n)}/${c.id}`, c.s); (k.hist[c.n] = k.hist[c.n] || []).push(c.id); k.redoS[c.n] = [] }
    else { k.map.delete(c.id); k.mark(); DB.remove(`${path(c.n)}/${c.id}`) }
    setTimeout(() => { if (k.mine === c.id) k.mine = null }, 800);
  };
  k.undo = () => { const h = k.hist[k.page] || []; let id; while ((id = h.pop()) && !k.map.has(id));
    if (!id) return false; const sv = k.map.get(id); (k.redoS[k.page] = k.redoS[k.page] || []).push([id, sv]); k.map.delete(id); k.draw(); DB.remove(`${path(k.page)}/${id}`); return true };
  k.redo = () => { const r = (k.redoS[k.page] || []).pop(); if (!r) return false;
    k.map.set(r[0], r[1]); k.draw(); DB.set(`${path(k.page)}/${r[0]}`, r[1]); (k.hist[k.page] = k.hist[k.page] || []).push(r[0]); return true };
  k.clear = async () => { if (!k.map.size) return; const n = k.page;
    if (await ask('مسح الكتابة؟', 'ستُمسح كل الكتابة على هذه الصفحة عندك وعند الطلاب.', 'مسح')) { if (k.page === n) { k.map.clear(); k.draw() } k.hist[n] = []; k.redoS[n] = []; DB.remove(path(n)) } };
  if (isT) window.__showInk = k;
  return k;
}
// while the teacher writes on something shown, the board's ↶ ↷ (and Ctrl+Z / Ctrl+Y) undo and redo that writing first
['undo', 'redo'].forEach(m => { const o = Board.prototype[m]; Board.prototype[m] = function () {
  const k = window.__showInk; if (typeof tBoard !== 'undefined' && this === tBoard && k && k.alive() && k[m]()) return true; return o.apply(this, arguments) } });
/* video: the teacher writes on the picture; each stroke stays on its spot of the picture on every screen */
function videoInk(sb, el, s, isT) {
  const cv = document.createElement('canvas'); cv.className = 'vink'; sb.appendChild(cv);
  const xf = () => { const r = sb.getBoundingClientRect(), e = el.getBoundingClientRect(), vw = el.videoWidth, vh = el.videoHeight; if (!vw || !vh || !e.width) return null;
    const f = Math.min(e.width / vw, e.height / vh), dw = vw * f, dh = vh * f; return { L: e.left - r.left + (e.width - dw) / 2, T: e.top - r.top + (e.height - dh) / 2, dw, dh } };
  const ink = makeShowInk(cv, sb, isT, showFileKey(s.src), xf); ink.setPage(0);
  el.addEventListener('loadedmetadata', () => ink.draw());
  const ro = new ResizeObserver(() => { if (!sb.isConnected) return ro.disconnect(); ink.mark() }); ro.observe(sb);
  if (!isT) return;
  // writing pad over the picture, leaving the player's controls at the bottom free
  const pad = document.createElement('div'); pad.className = 'vpad'; sb.appendChild(pad);
  const place = () => { const x = xf(); if (!x) { pad.style.display = 'none'; return } pad.style.display = '';
    const bottom = Math.min(x.T + x.dh, sb.clientHeight - 56); Object.assign(pad.style, { left: x.L + 'px', top: x.T + 'px', width: x.dw + 'px', height: Math.max(0, bottom - x.T) + 'px' }) };
  el.addEventListener('loadedmetadata', place); new ResizeObserver(place).observe(sb); place();
  const pos = e => { const r = sb.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
  pad.addEventListener('pointerdown', e => { if (ink.cur || (e.pointerType === 'mouse' && e.button !== 0)) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId) } catch (x) {} ink.begin(e, pos(e)) });
  pad.addEventListener('pointermove', e => ink.move(e, pos));
  const up = e => { if (ink.cur && e.pointerId === ink.cur.pid) ink.end(e.type !== 'pointercancel') };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  ['gesturestart', 'gesturechange'].forEach(ev => pad.addEventListener(ev, e => e.preventDefault()));
  const bar = sb.parentElement && sb.parentElement.querySelector('.sh');
  if (bar && !bar.querySelector('[data-a="vclr"]')) { const b = document.createElement('button'); b.dataset.a = 'vclr'; b.title = 'امسح الكتابة'; b.textContent = '🗑'; b.onclick = e => { e.stopPropagation(); ink.clear() }; bar.insertBefore(b, bar.querySelector('[data-a="end"]')) }
}
function pdfView(box, s, isT) {
  const ZMAX = 8, RB = isT ? 58 : 0, dpr = () => Math.min(window.devicePixelRatio || 1, 3);
  const st = { doc: null, cur: 0, want: s.page || 1, n: 0, pg: null, pw: 0, ph: 0, z: 1, cx: .5, cy: .5, rv: s.v || null, bs: 0, bpage: 0, btask: null, ttask: null, gen: 0, g: null, l: null };
  if (isT && s.v && s.v.z > 1) { st.z = +s.v.z || 1; st.cx = +s.v.x || .5; st.cy = +s.v.y || .5 }
  box.innerHTML = `<div class="pdfv pz${isT ? '' : ' stu'}"><div class="pzpage"></div><canvas class="pztile" style="display:none"></canvas><canvas class="pzink"></canvas>${isT ? '<span class="pzhint">اكتب بأدوات السبورة، وكبّر أو حرّك الصفحة بإصبعين</span>' : ''}</div>`
    + (isT ? '<div class="pdfbar pzbar"><button data-pg="-1" title="السابقة">›</button><span class="pgl">…</span><button data-pg="1" title="التالية">‹</button><i class="sep"></i><button data-z="out" title="تصغير الصفحة">−</button><button data-z="fit" class="pzl" title="رجوع للصفحة كاملة">100%</button><button data-z="in" title="تكبير الصفحة">+</button><button data-z="w" title="ملء العرض">↔</button><i class="sep"></i><button data-ink="hand" title="تحريك الصفحة بإصبع واحد">✋</button><button data-ink="clear" title="امسح كتابة الصفحة">🗑</button></div>' : '<div class="pdfpg">…</div>');
  const V = box.querySelector('.pdfv'), PG = V.querySelector('.pzpage'), lab = box.querySelector('.pgl') || box.querySelector('.pdfpg'), zl = box.querySelector('.pzl');
  let TL = V.querySelector('.pztile');
  /* writing on the page with the board's own tools: strokes kept in page coordinates, one list per page */
  const ink = makeShowInk(V.querySelector('.pzink'), V, isT, showFileKey(s.src), () => st.l);
  const drawInk = ink.draw;
  const hint = V.querySelector('.pzhint'); if (hint) setTimeout(() => { hint.style.opacity = '0'; setTimeout(() => hint.remove(), 600) }, 3500);
  /* geometry: f = scale that fits the whole page, z = zoom on top of it, (cx, cy) = page point (0..1) at the centre of the view */
  const geo = () => { const r = V.getBoundingClientRect(), W = Math.max(40, r.width), H = Math.max(40, r.height), ah = Math.max(40, H - (H > 300 ? RB : 0));
    return { W, H, ah, f: Math.max(.02, Math.min((W - 16) / st.pw, (ah - 16) / st.ph)) } };
  const clampView = g => { const dw = st.pw * g.f * st.z, dh = st.ph * g.f * st.z;
    st.cx = dw <= g.W ? .5 : Math.min(1 - g.W / 2 / dw, Math.max(g.W / 2 / dw, st.cx));
    st.cy = dh <= g.ah ? .5 : Math.min(1 - g.ah / 2 / dh, Math.max(g.ah / 2 / dh, st.cy)) };
  const layout = g => { const sc = g.f * st.z, dw = st.pw * sc, dh = st.ph * sc; return { sc, dw, dh, L: g.W / 2 - st.cx * dw, T: g.ah / 2 - st.cy * dh } };
  const tileKey = () => { const l = st.l, g = st.g; return l && g ? [st.cur, l.sc.toFixed(5), l.L.toFixed(1), l.T.toFixed(1), g.W | 0, g.H | 0].join('|') : '' };
  let tT = 0;
  const apply = () => {
    if (!st.pg) return; const g = st.g = geo();
    if (!isT) {                                  // student: show at least the part of the page the teacher sees
      const v = st.rv;
      if (v && v.w > 0 && v.h > 0) { const sc = Math.min(g.W / (Math.min(1, v.w) * st.pw), g.ah / (Math.min(1, v.h) * st.ph)); st.z = sc / g.f; st.cx = +v.x; st.cy = +v.y }
      else { st.z = 1; st.cx = st.cy = .5 }
    }
    st.z = Math.max(1, Math.min(ZMAX, st.z || 1)); if (!(st.cx >= 0 && st.cx <= 1)) st.cx = .5; if (!(st.cy >= 0 && st.cy <= 1)) st.cy = .5;
    clampView(g); const l = st.l = layout(g);
    PG.style.width = l.dw + 'px'; PG.style.height = l.dh + 'px'; PG.style.transform = `translate(${l.L}px,${l.T}px)`;
    V.classList.toggle('zoomed', st.z > 1.01); drawInk();
    if (zl) zl.textContent = Math.round(st.z * 100) + '%';
    // the sharp tile: only when the zoomed page needs more detail than the whole-page drawing has
    clearTimeout(tT);
    const need = l.sc * dpr() > st.bs * 1.05;
    if (need && TL.dataset.k === tileKey()) TL.style.display = '';
    else { TL.style.display = 'none'; if (need) tT = setTimeout(renderTile, isT ? 140 : 220) }
    if (st.bpage !== st.cur || Math.abs(baseScale(g) / (st.bs || 1) - 1) > .2) renderBase();
  };
  const baseScale = g => Math.min(g.f * dpr() * 2, Math.sqrt(8e6 / (st.pw * st.ph)));
  const renderBase = async () => {
    const g = st.g, pg = st.pg, n = st.cur; if (!g || !pg) return;
    const bs = baseScale(g), vp = pg.getViewport({ scale: bs }), c = document.createElement('canvas');
    c.width = Math.max(1, Math.floor(vp.width)); c.height = Math.max(1, Math.floor(vp.height));
    if (st.btask) try { st.btask.cancel() } catch (e) {}
    st.bs = bs; st.bpage = n;
    const task = st.btask = pg.render({ canvasContext: c.getContext('2d'), viewport: vp });
    try { await task.promise } catch (e) { if (st.btask === task) { st.bs = 0; st.bpage = 0 } return }
    if (st.cur !== n || st.btask !== task) return;
    const old = PG.firstElementChild; PG.replaceChildren(c); if (old) old.width = old.height = 0;
    apply();
  };
  const renderTile = async () => {
    const l = st.l, g = st.g, pg = st.pg, n = st.cur, d = dpr(); if (!l || !pg) return;
    const x0 = Math.max(0, l.L), y0 = Math.max(0, l.T), x1 = Math.min(g.W, l.L + l.dw), y1 = Math.min(g.H, l.T + l.dh); if (x1 - x0 < 2 || y1 - y0 < 2) return;
    const key = tileKey(), c = document.createElement('canvas'); c.className = 'pztile';
    c.width = Math.ceil((x1 - x0) * d); c.height = Math.ceil((y1 - y0) * d);
    if (st.ttask) try { st.ttask.cancel() } catch (e) {}
    const task = st.ttask = pg.render({ canvasContext: c.getContext('2d'), viewport: pg.getViewport({ scale: l.sc * d }), transform: [1, 0, 0, 1, -(x0 - l.L) * d, -(y0 - l.T) * d] });
    try { await task.promise } catch (e) { return }
    if (tileKey() !== key || st.cur !== n || !TL.isConnected) { c.width = c.height = 0; return }
    c.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`; c.dataset.k = key;
    const old = TL; V.replaceChild(c, old); old.width = old.height = 0; TL = c;
  };
  const label = () => { lab.textContent = `صفحة ${st.cur} / ${st.n}`; box.querySelectorAll('[data-pg]').forEach(b => { b.disabled = (+b.dataset.pg < 0 && st.cur <= 1) || (+b.dataset.pg > 0 && st.cur >= st.n) }) };
  const draw = async () => {
    if (!st.doc) return; const n = Math.max(1, Math.min(st.n, st.want)), gen = ++st.gen;
    if (n !== st.cur || !st.pg) {
      let pg; try { pg = await st.doc.getPage(n) } catch (e) { return }
      if (gen !== st.gen) return;
      const old = PG.firstElementChild; PG.replaceChildren(); if (old) old.width = old.height = 0;
      const v1 = pg.getViewport({ scale: 1 }); st.pg = pg; st.cur = n; st.pw = v1.width; st.ph = v1.height; st.bs = 0; st.bpage = 0; label(); ink.setPage(n);
    }
    apply();
  };
  /* teacher → students: the view, throttled */
  let pt = 0, ptT = 0;
  const viewObj = () => { const l = st.l, g = st.g, r = x => Math.round(x * 1e4) / 1e4;
    return { x: r(st.cx), y: r(st.cy), w: r(Math.min(1, g.W / l.dw)), h: r(Math.min(1, g.ah / l.dh)), z: r(st.z) } };
  const push = extra => {
    if (!isT || !st.l || !T.code) return; clearTimeout(ptT);
    const send = () => { pt = Date.now(); DB.update(`sessions/${T.code}/show`, Object.assign({ v: viewObj() }, extra || {})) };
    const wait = 90 - (Date.now() - pt); if (extra || wait <= 0) send(); else ptT = setTimeout(send, wait);
  };
  const setView = (z, cx, cy) => { st.z = z; st.cx = cx; st.cy = cy; apply(); push() };
  const zoomAt = (k, px, py) => {               // keep the page point under (px, py) where it is
    const g = st.g, l = st.l; if (!g || !l) return;
    const ux = (px - l.L) / l.dw, uy = (py - l.T) / l.dh, z = Math.max(1, Math.min(ZMAX, st.z * k)), dw = st.pw * g.f * z, dh = st.ph * g.f * z;
    setView(z, (g.W / 2 - (px - ux * dw)) / dw, (g.ah / 2 - (py - uy * dh)) / dh);
  };
  const goPage = d => { const n = Math.max(1, Math.min(st.n, st.cur + d)); if (!st.n || n === st.cur) return; st.want = n; st.cy = 0;
    draw().finally(() => push({ page: n })) };
  const fitW = () => { const g = st.g; if (!g) return; const zw = Math.min(ZMAX, (g.W - 4) / (st.pw * g.f));
    if (zw <= 1.03) return setView(1, .5, .5); setView(Math.abs(st.z - zw) < .02 ? 1 : zw, .5, Math.abs(st.z - zw) < .02 ? .5 : st.cy) };
  if (isT) {
    const penMode = on => { st.pen = on; V.classList.toggle('inkon', on); const b = box.querySelector('[data-ink="hand"]'); if (b) b.classList.toggle('on', !on) };
    penMode(true);
    box.onclick = async e => {
      const b = e.target.closest('[data-pg],[data-z],[data-ink]'); if (!b) return;
      if (b.dataset.pg) return goPage(+b.dataset.pg);
      if (b.dataset.ink === 'hand') return penMode(!st.pen);
      if (b.dataset.ink === 'clear') return ink.clear();
      const g = st.g; if (!g) return; const z = b.dataset.z;
      if (z === 'in') zoomAt(1.25, g.W / 2, g.ah / 2); else if (z === 'out') zoomAt(1 / 1.25, g.W / 2, g.ah / 2);
      else if (z === 'fit') setView(1, .5, .5); else if (z === 'w') fitW();
    };
    st.key = e => {
      if (!box.isConnected) return document.removeEventListener('keydown', st.key);
      if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || (document.activeElement || {}).isContentEditable) return;
      if (document.querySelector('.veil, dialog[open]')) return;
      const g = st.g;
      if (e.key === 'ArrowLeft' || e.key === 'PageDown') goPage(1);
      else if (e.key === 'ArrowRight' || e.key === 'PageUp') goPage(-1);
      else if (g && (e.key === '+' || e.key === '=')) { e.preventDefault(); zoomAt(1.25, g.W / 2, g.ah / 2) }
      else if (g && (e.key === '-' || e.key === '_')) { e.preventDefault(); zoomAt(1 / 1.25, g.W / 2, g.ah / 2) }
      else if (e.key === '0') setView(1, .5, .5);
    };
    document.addEventListener('keydown', st.key);
    const tb = $('#tTools');
    if (tb) { const pick = e => { if (!box.isConnected) return tb.removeEventListener('click', pick); if (e.target.closest('[data-t],[data-c],[data-w]')) penMode(true) }; tb.addEventListener('click', pick) }
    /* pointers: one finger / mouse drags the zoomed page, two fingers pinch, double tap zooms */
    const P = new Map(); let gs = null, lastTap = null;
    const pos = e => { const r = V.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
    const pinchStart = () => { const [a, b] = [...P.values()], l = st.l, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      gs = { m: 'p', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z0: st.z, ux: (m[0] - l.L) / l.dw, uy: (m[1] - l.T) / l.dh, moved: true } };
    const dragStart = (p, e) => { gs = { m: 'd', p0: p, cx0: st.cx, cy0: st.cy, t0: performance.now(), touch: e && e.pointerType !== 'mouse', moved: false } };
    V.addEventListener('pointerdown', e => {
      if (!st.l || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      if (ink.cur && ink.cur.pen && e.pointerType === 'touch') return;      // palm or finger while the Apple Pencil writes
      try { V.setPointerCapture(e.pointerId) } catch (x) {}
      P.set(e.pointerId, pos(e));
      if (P.size === 1 && (st.pen || e.pointerType === 'pen')) { gs = { m: 'i' }; return ink.begin(e, pos(e)) }
      if (P.size === 2 && gs && gs.m === 'i') { ink.end(false); gs = null }                    // a second finger: it was a pinch, not writing
      if (P.size === 2) pinchStart(); else if (P.size === 1) dragStart(pos(e), e);
      V.classList.toggle('grab', st.z > 1.01);
    });
    V.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId) || !gs) return; P.set(e.pointerId, pos(e)); const g = st.g;
      if (gs.m === 'i') return ink.move(e, pos);
      if (gs.m === 'p' && P.size >= 2) {
        const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const z = Math.max(1, Math.min(ZMAX, gs.z0 * d / gs.d0)), dw = st.pw * g.f * z, dh = st.ph * g.f * z;
        setView(z, (g.W / 2 - (m[0] - gs.ux * dw)) / dw, (g.ah / 2 - (m[1] - gs.uy * dh)) / dh);
      } else if (gs.m === 'd') {
        const p = pos(e), dx = p[0] - gs.p0[0], dy = p[1] - gs.p0[1]; if (Math.hypot(dx, dy) > 6) gs.moved = true;
        if (st.z > 1.01 && gs.moved) setView(st.z, gs.cx0 - dx / st.l.dw, gs.cy0 - dy / st.l.dh);
      }
    });
    const up = e => {
      if (!P.delete(e.pointerId)) return; const g0 = gs;
      if (g0 && g0.m === 'i') { if (ink.cur && e.pointerId === ink.cur.pid) { ink.end(true); gs = null; P.clear() } else if (!ink.cur) { gs = null; P.clear() } return }
      if (P.size === 1 && g0 && g0.m === 'p') { const [p] = [...P.values()]; dragStart(p); gs.moved = true; return }
      if (P.size) return; gs = null; V.classList.remove('grab');
      if (!g0 || g0.m !== 'd' || e.type === 'pointercancel') return;
      const p = pos(e), dx = p[0] - g0.p0[0], dy = p[1] - g0.p0[1], dt = performance.now() - g0.t0;
      if (!g0.moved && dt < 350) {                // a tap: two quick taps zoom in there (or back to the whole page)
        const now = performance.now();
        if (lastTap && now - lastTap.t < 330 && Math.hypot(p[0] - lastTap.p[0], p[1] - lastTap.p[1]) < 30) { lastTap = null; if (st.z > 1.05) setView(1, .5, .5); else zoomAt(2.5, p[0], p[1]) }
        else lastTap = { t: now, p };
        return;
      }
      if (st.z <= 1.01 && g0.touch && dt < 700 && Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) goPage(dx > 0 ? 1 : -1);   // swipe on the whole page turns it
      push();
    };
    V.addEventListener('pointerup', up); V.addEventListener('pointercancel', up);
    let acc = 0, lock = 0;
    V.addEventListener('wheel', e => {
      e.preventDefault(); if (!st.l) return; const p = pos(e), u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      if (e.ctrlKey || e.metaKey) return zoomAt(Math.exp(-Math.max(-50, Math.min(50, e.deltaY * u)) * .006), p[0], p[1]);
      if (st.z > 1.01) return setView(st.z, st.cx + e.deltaX * u / st.l.dw, st.cy + e.deltaY * u / st.l.dh);
      const now = performance.now(); if (now < lock) return; acc += e.deltaY * u;
      if (Math.abs(acc) > 120) { goPage(acc > 0 ? 1 : -1); acc = 0; lock = now + 450 }
    }, { passive: false });
  }
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => V.addEventListener(ev, e => e.preventDefault()));   // iPhone/iPad: never zoom the whole web page here
  V.addEventListener('dblclick', e => e.preventDefault());
  let rz = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (st.pg) apply() }) }); ro.observe(V);
  loadPdfJs().then(lib => lib.getDocument({ url: s.src }).promise).then(doc => { st.doc = doc; st.n = doc.numPages; return draw() })
    .catch(() => { ro.disconnect(); box.innerHTML = `<iframe src="${esc(s.src)}"></iframe>` });
  return { go: (p, n, s2) => {
    if (!isT && s2) st.rv = s2.v || null;
    const want = p || 1;
    if (want !== st.want) { st.want = want; if (isT) st.cy = 0; draw() }
    else if (!isT) apply();
  } };
}"""


def apply(s, rep):
    a = s.index('function pdfView(box, s, isT) {')
    end = "  return { go: p => { st.want = p || 1; if (st.want !== st.cur) draw() } };\n}"
    b = s.index(end, a) + len(end)
    assert s.count('function pdfView(box, s, isT) {') == 1
    s = s[:a] + JS + s[b:]
    s = rep(s, "    if (same) { if (ov._pdf) ov._pdf.go(s.page || 1, s.n); return sync(s) }",
            "    if (same) { if (ov._pdf) ov._pdf.go(s.page || 1, s.n, s); return sync(s) }")
    s = rep(s, "      if (isT) { ['play', 'pause', 'seeked'].forEach(ev => el.addEventListener(ev, send));", "      if (s.k === 'video') videoInk(ov.querySelector('.sb'), el, s, isT);\n      if (isT) { ['play', 'pause', 'seeked'].forEach(ev => el.addEventListener(ev, send));")
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    import json
    s = rep(s, 'const I18N = {', 'const I18N = {' + json.dumps(ADD_I18N, ensure_ascii=False)[1:-1] + ',')
    return s

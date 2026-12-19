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

Writing on what is shown (PDF and uploaded video) uses only the board's own toolbar: pen, qalam, smart pen (shapes),
handwriting pen (drawn as a pen), highlighter, eraser, text, laser pointer and lasso (select, drag, Delete), with the
colour and size picked there; ↶ ↷ / Ctrl+Z, Ctrl+Y undo and redo it, 🗑 clears it, ✥ makes one finger / the mouse
move the PDF page (picking a writing tool switches back). The floating PDF bar keeps only pages and zoom. On the PDF
two fingers zoom and move; an Apple Pencil always writes. On a video the pad covers the picture and leaves the
player's controls free. Each stroke is stored in the coordinates of its page / of the video picture (width = 1600),
so it stays on its spot with any zoom, move, page turn or screen size, for the teacher and every student. Writing is
kept per file for the class: showing the same file again brings it back. The laser is live only (showInk/<key>/laser).
Ink: sessions/<code>/showInk/<file key>/p<page>/<id> (video: p0).

Live state: sessions/<code>/show/v = {x, y, w, h, z} (centre x/y, visible w/h as page fractions, teacher zoom).
"""

ADD_I18N = {
    "تكبير الصفحة": "Zoom in", "تصغير الصفحة": "Zoom out", "رجوع للصفحة كاملة": "Back to the whole page",
    "ملء العرض": "Fit width", "اكتب على الصفحة": "Write on the page", "تراجع عن آخر كتابة": "Undo the last stroke", "امسح كتابة الصفحة": "Clear the writing on this page", "مسح الكتابة من هذه الصفحة؟": "Clear the writing on this page?", "ستُمسح كل الكتابة على هذه الصفحة عندك وعند الطلاب.": "All writing on this page is cleared for you and every student.", "مسح": "Clear", "صورة، صوت، فيديو، باوربوينت أو PDF": "Image, audio, video, PowerPoint or PDF", "مسح الكتابة؟": "Clear the writing?", "تحريك الصفحة بإصبع واحد": "Move the page with one finger", "امسح الكتابة": "Clear the writing", "اكتب بأدوات السبورة، وكبّر أو حرّك الصفحة بإصبعين": "Write with the board tools; pinch or drag with two fingers to zoom and move", "اكتب بالقلم، وحرّك الصفحة بإصبعين": "Write with the pen, move the page with two fingers", "قرّب بإصبعين، واسحب لتحريك الصفحة": "Pinch to zoom, drag to move the page",
}

CSS = r"""
.showov .pdfv.pz{display:block;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:contain}
.showov .pdfv.pz.zoomed{cursor:grab}
.showov .pdfv.pz.grab{cursor:grabbing}
.showov .pz .pzpage{position:absolute;left:0;top:0;background:#fff;box-shadow:0 12px 30px -10px rgba(0,0,0,.6);transform-origin:0 0;will-change:transform}
.showov canvas.vink{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2}
.showov .one .pdfbar [data-pg],.showov .one .pdfbar .pgl,.showov .one .pdfbar .pgl+button+i.sep,.showov .one .pdfpg{display:none}
.showov textarea.shtx{position:absolute;z-index:5;background:rgba(255,255,255,.85);border:1.5px dashed #2f5bd3;border-radius:4px;padding:0 4px;margin:0;line-height:1.3;resize:none;outline:none;min-width:60px;overflow:hidden;white-space:pre;font:600 16px "IBM Plex Sans Arabic","Readex Pro",sans-serif}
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

JS = r"""/* an image shown to students behaves like a one-page PDF: same zoom, sync and writing */
function imgDoc(src) {
  return new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => {
    const w = im.naturalWidth || 1, h = im.naturalHeight || 1;
    const page = { getViewport: ({ scale }) => ({ width: w * scale, height: h * scale, scale }),
      render: ({ canvasContext: c, viewport: vp, transform: tr }) => { let stop = false; return { cancel: () => { stop = true },
        promise: new Promise((res, rej) => requestAnimationFrame(() => { if (stop) return rej(new Error('cancel')); c.save(); c.fillStyle = '#fff'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); if (tr) c.setTransform(...tr); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, vp.width, vp.height); c.restore(); res() })) } } };
    ok({ numPages: 1, getPage: () => Promise.resolve(page) }) }; im.onerror = () => no(new Error('img')); im.src = src });
}
// big phone photos are made smaller before they are sent (quicker for every student); the original is sent if that fails
async function shrinkImage(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type || '') || f.size < 2.5 * 1048576 || !window.createImageBitmap) return f;
  try { const b = await createImageBitmap(f), r = Math.min(1, 2800 / Math.max(b.width, b.height)); if (r >= 1 && f.size < 8 * 1048576) return f;
    const c = document.createElement('canvas'); c.width = Math.round(b.width * r); c.height = Math.round(b.height * r); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const bl = await new Promise(res => c.toBlob(res, 'image/jpeg', .88)); if (!bl || bl.size >= f.size) return f;
    return new File([bl], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch (e) { return f }
}
/* ======================= writing on what the teacher shows (PDF, video) with the board's own tools ======================= */
const showFileKey = src => { let h = 5381; for (const ch of String(src || '')) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return 'f' + h.toString(36) };
// cv: the ink canvas; host: the element it covers; xf(): {L, T, dw} = where the content (page / video picture) sits in host, dw its width.
// Tools come from the board toolbar: pen, qalam, highlighter, eraser, smart pen (shapes), handwriting pen (as a pen), text,
// laser pointer and lasso (select, drag, Delete).
function makeShowInk(cv, host, isT, key, xf) {
  const IU = 1600, code = isT ? T.code : S.code, base = `sessions/${code}/showInk/${key}`, path = n => `${base}/p${n}`;
  const k = { map: new Map(), page: -1, unsub: null, raf: 0, mine: new Set(), hist: {}, redoS: {}, cur: null, sel: null, txt: null, lz: null, lzT: [] };
  k.alive = () => host.isConnected;
  const scr = () => { const x = xf(); return x ? x.dw / IU : 0 };          // screen px per page unit
  const bbox = s => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const add = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y) };
    if (s.t === 'text') { const n = String(s.s || '').split('\n').length, z = s.z || 40; add(s.x, s.y); add(s.x + (s.wd || z * 4), s.y + n * z * 1.3 + 4) }
    else { const p = s.p || []; for (let i = 0; i + 1 < p.length; i += 2) add(p[i], p[i + 1]); const r = (s.w || 5) * (s.t === 'er' ? 2.5 : s.t === 'hl' ? 2 : .5); a -= r; b -= r; c += r; d += r }
    return [a, b, c, d] };
  const selBox = () => { if (!k.sel) return null; let r = null; k.sel.ids.forEach(id => { const s = k.map.get(id); if (!s) return; const q = bbox(s); r = r ? [Math.min(r[0], q[0]), Math.min(r[1], q[1]), Math.max(r[2], q[2]), Math.max(r[3], q[3])] : q }); return r };
  k.draw = () => {
    k.raf = 0; const r = host.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); const x = xf(); if (!x) return;
    c.setTransform(d, 0, 0, d, x.L * d, x.T * d); const sc = x.dw / IU;
    [...k.map.keys()].sort().forEach(id => { try { drawStroke(c, k.map.get(id), sc) } catch (e) {} });
    const cu = k.cur;
    if (cu && cu.mode === 'lasso' && cu.poly.length > 2) { c.save(); c.setLineDash([6, 5]); c.strokeStyle = '#2f5bd3'; c.lineWidth = 1.5; c.fillStyle = 'rgba(47,91,211,.08)'; c.beginPath(); cu.poly.forEach(([px, py], i) => i ? c.lineTo(px * sc, py * sc) : c.moveTo(px * sc, py * sc)); c.closePath(); c.fill(); c.stroke(); c.restore() }
    const sb = selBox(); if (sb) { c.save(); c.setLineDash([6, 5]); c.strokeStyle = '#2f5bd3'; c.lineWidth = 1.5; c.strokeRect(sb[0] * sc - 6, sb[1] * sc - 6, (sb[2] - sb[0]) * sc + 12, (sb[3] - sb[1]) * sc + 12); c.restore() }
    // laser pointer: a glowing red dot with a short fading trail
    const now = performance.now(), lz = k.lzT.filter(q => q.p === k.page && now - q.t < 700); k.lzT = lz;
    if (lz.length) {
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      for (let i = 1; i < lz.length; i++) { if (lz[i].gap) continue; const al = Math.max(0, 1 - (now - lz[i].t) / 700); c.strokeStyle = `rgba(255,40,40,${al * .85})`; c.lineWidth = 6 * al + 1; c.beginPath(); c.moveTo(lz[i - 1].x * sc, lz[i - 1].y * sc); c.lineTo(lz[i].x * sc, lz[i].y * sc); c.stroke() }
      const e = lz[lz.length - 1]; if (k.lz && k.lz.on && k.lz.p === k.page) { c.shadowColor = '#ff2a2a'; c.shadowBlur = 14; c.fillStyle = '#ff2a2a'; c.beginPath(); c.arc(e.x * sc, e.y * sc, 7, 0, 7); c.fill() }
      c.restore(); k.mark();
    } else if (k.lz && k.lz.on && k.lz.p === k.page) { c.save(); c.shadowColor = '#ff2a2a'; c.shadowBlur = 14; c.fillStyle = '#ff2a2a'; c.beginPath(); c.arc(k.lz.x * sc, k.lz.y * sc, 7, 0, 7); c.fill(); c.restore() }
  };
  k.mark = () => { if (!k.raf) k.raf = requestAnimationFrame(k.draw) };
  const live = () => { if (k.alive()) return true; if (k.unsub) { k.unsub(); k.unsub = null } if (k.lzUn) { k.lzUn(); k.lzUn = null } return false };
  k.setPage = n => {
    if (k.page === n || !code) return; if (k.unsub) k.unsub(); k.map.clear(); k.sel = null; k.page = n; k.mark();
    const put = (id, v) => { if (!live() || k.page !== n) return; if (!k.mine.has(id)) { if (v && v.t) k.map.set(id, v); else k.map.delete(id) } k.mark() };
    k.unsub = DB.onChild(path(n), { add: put, change: put, remove: id => { if (!live() || k.page !== n) return; k.map.delete(id); k.mark() } });
  };
  if (!isT && code) k.lzUn = DB.onValue(`${base}/laser`, v => { if (!live()) return; k.lz = v; if (v && v.on) k.lzT.push({ x: v.x, y: v.y, p: v.p, t: performance.now(), gap: !!v.s }); k.mark() });
  const toPage = p => { const x = xf(); return [Math.round((p[0] - x.L) / x.dw * IU * 10) / 10, Math.round((p[1] - x.T) / x.dw * IU * 10) / 10] };
  const save = (id, v, n = k.page) => { k.mine.add(id); if (v) { k.map.set(id, v); DB.set(`${path(n)}/${id}`, v) } else { k.map.delete(id); DB.remove(`${path(n)}/${id}`) } setTimeout(() => k.mine.delete(id), 800) };
  const record = (n, e) => { (k.hist[n] = k.hist[n] || []).push(e); k.redoS[n] = [] };
  const tool = () => (typeof tTool !== 'undefined' && tTool && tTool.get) ? tTool.get() : { t: 'pen', c: '#e0242f', w: 6 };
  const inPoly = (x, y, poly) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o } return o };
  const sendLaser = (v, force) => { const now = performance.now(); if (!force && now - (k.lzSent || 0) < 50) return; k.lzSent = now; DB.set(`${base}/laser`, v) };
  k.begin = (e, p) => {
    const x = xf(); if (!x || !isT) return;
    if (k.txt) { k.txt.blur(); return }
    const t = tool(), [px, py] = toPage(p);
    if (t.t === 'text') return k.openText(p, px, py, t);
    if (t.t === 'laser') { k.cur = { mode: 'laser', pid: e.pointerId }; k.lz = { on: true, x: px, y: py, p: k.page }; k.lzT.push({ x: px, y: py, p: k.page, t: performance.now(), gap: true }); sendLaser({ on: true, x: px, y: py, p: k.page, s: 1 }, true); k.mark(); return }
    if (t.t === 'lasso') {
      const sb = selBox();
      if (sb && px >= sb[0] - 8 && px <= sb[2] + 8 && py >= sb[1] - 8 && py <= sb[3] + 8) { const old = new Map(); k.sel.ids.forEach(id => k.map.has(id) && old.set(id, JSON.parse(JSON.stringify(k.map.get(id))))); k.cur = { mode: 'drag', pid: e.pointerId, p0: [px, py], old, last: 0, n: k.page }; return }
      k.sel = null; k.cur = { mode: 'lasso', pid: e.pointerId, poly: [[px, py]] }; k.mark(); return;
    }
    k.sel = null;
    const ty = ['pen', 'cal', 'hl', 'er', 'line', 'arrow', 'rect', 'ell'].includes(t.t) ? t.t : 'pen', shape = ['line', 'arrow', 'rect', 'ell'].includes(ty);
    // the same thickness on screen as the board pen, at the zoom it is written at
    const w = t.t === 'hw' ? Math.min(t.w || 6, 6) : (t.w || 6);
    const sk = { t: ty, c: t.c || '#e0242f', w: Math.round(w * .55 * IU / x.dw * 100) / 100, p: shape ? [px, py, px, py] : [px, py] }, id = uid();
    k.cur = { mode: 'ink', id, s: sk, shape, smart: t.t === 'smart', pid: e.pointerId, pen: e.pointerType === 'pen', last: performance.now(), lp: p, n: k.page };
    k.mine.add(id); k.map.set(id, sk); k.mark(); DB.set(`${path(k.page)}/${id}`, sk);
  };
  k.move = (e, pos) => {
    const c = k.cur; if (!c || e.pointerId !== c.pid || !xf()) return;
    if (c.mode === 'laser') { const [x, y] = toPage(pos(e)); k.lz = { on: true, x, y, p: k.page }; k.lzT.push({ x, y, p: k.page, t: performance.now() }); sendLaser({ on: true, x, y, p: k.page }); k.mark(); return }
    if (c.mode === 'lasso') { c.poly.push(toPage(pos(e))); k.mark(); return }
    if (c.mode === 'drag') {
      const [x, y] = toPage(pos(e)), dx = x - c.p0[0], dy = y - c.p0[1];
      c.old.forEach((o, id) => { const n = JSON.parse(JSON.stringify(o)); if (n.t === 'text') { n.x += dx; n.y += dy } else n.p = n.p.map((v, i) => Math.round((v + (i % 2 ? dy : dx)) * 10) / 10); k.map.set(id, n) });
      k.draw(); const now = performance.now(); if (now - c.last > 90) { c.last = now; c.old.forEach((o, id) => save(id, k.map.get(id), c.n)) } return;
    }
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of (evs.length ? evs : [e])) {
      const p = pos(ev);
      if (c.shape) { const [x, y] = toPage(p); c.s.p[2] = x; c.s.p[3] = y }
      else if (Math.hypot(p[0] - c.lp[0], p[1] - c.lp[1]) >= 2) { c.s.p.push(...toPage(p)); c.lp = p }
    }
    k.draw(); const now = performance.now(); if (now - c.last > 70) { c.last = now; DB.set(`${path(c.n)}/${c.id}`, c.s) }
  };
  k.end = keep => {
    const c = k.cur; if (!c) return; k.cur = null;
    if (c.mode === 'laser') { k.lz = { on: false, p: k.page }; sendLaser({ on: false, p: k.page }, true); k.mark(); return }
    if (c.mode === 'lasso') { const poly = c.poly, ids = poly.length > 2 ? [...k.map.keys()].filter(id => { const s = k.map.get(id); if (s.t === 'text') return inPoly(s.x + 4, s.y + 4, poly); const p = s.p || []; for (let i = 0; i + 1 < p.length; i += 2) if (inPoly(p[i], p[i + 1], poly)) return true; return false }) : [];
      k.sel = ids.length ? { ids } : null; k.mark(); return }
    if (c.mode === 'drag') { const now = new Map(); c.old.forEach((o, id) => { now.set(id, k.map.get(id)); save(id, k.map.get(id), c.n) });
      if (JSON.stringify([...now.values()]) !== JSON.stringify([...c.old.values()])) record(c.n, { undo: () => c.old.forEach((o, id) => save(id, o, c.n)), redo: () => now.forEach((o, id) => save(id, o, c.n)) }); return }
    if (!keep) { k.map.delete(c.id); k.mark(); DB.remove(`${path(c.n)}/${c.id}`); setTimeout(() => k.mine.delete(c.id), 800); return }
    let sv = c.s;
    if (c.smart && typeof recognizeShape === 'function') { try { const r = recognizeShape(c.s.p); if (r) sv = { t: r.t, c: c.s.c, w: c.s.w, p: r.p.map(v => Math.round(v * 10) / 10) } } catch (x) {} }
    save(c.id, sv, c.n); k.draw(); const n = c.n, id = c.id; record(n, { undo: () => save(id, null, n), redo: () => save(id, sv, n) });
  };
  k.openText = (p, px, py, t) => {
    const x = xf(), ta = document.createElement('textarea'); ta.className = 'shtx'; ta.rows = 1; ta.setAttribute('dir', 'auto'); ta.spellcheck = false;
    ['autocorrect', 'autocapitalize', 'autocomplete'].forEach(a => ta.setAttribute(a, 'off'));
    const zb = t.z || { 3: 30, 6: 44, 12: 64 }[t.w] || 44, zs = zb * .55, z = Math.round(zs * IU / x.dw * 10) / 10;
    Object.assign(ta.style, { left: p[0] + 'px', top: p[1] + 'px', fontSize: zs + 'px', color: t.c || '#15213a' });
    host.appendChild(ta); k.txt = ta; setTimeout(() => ta.focus(), 0);
    const fit = () => { ta.style.width = '0'; ta.style.height = '0'; ta.style.width = Math.min(ta.scrollWidth + 8, host.clientWidth - p[0] - 4) + 'px'; ta.style.height = ta.scrollHeight + 'px' };
    ta.addEventListener('input', fit); fit();
    let done = false; const n = k.page;
    const fin = ok => { if (done) return; done = true; const v = ta.value.replace(/\s+$/, ''), wd = Math.round((ta.offsetWidth - 8) * IU / x.dw); ta.remove(); k.txt = null;
      if (ok && v && k.page === n) { const id = uid(), sv = { t: 'text', x: px, y: py, s: v, c: t.c || '#15213a', z, wd }; save(id, sv, n); k.draw(); record(n, { undo: () => save(id, null, n), redo: () => save(id, sv, n) }) } };
    ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); fin(true) } if (e.key === 'Escape') fin(false) });
    ta.addEventListener('pointerdown', e => e.stopPropagation());
    ta.addEventListener('blur', () => fin(true));
  };
  k.delSel = () => { if (!k.sel) return false; const n = k.page, gone = new Map(); k.sel.ids.forEach(id => { if (k.map.has(id)) { gone.set(id, k.map.get(id)); save(id, null, n) } }); k.sel = null; k.draw();
    if (gone.size) record(n, { undo: () => gone.forEach((o, id) => save(id, o, n)), redo: () => gone.forEach((o, id) => save(id, null, n)) }); return true };
  k.undo = () => { const e = (k.hist[k.page] || []).pop(); if (!e) return false; k.sel = null; e.undo(); (k.redoS[k.page] = k.redoS[k.page] || []).push(e); k.draw(); return true };
  k.redo = () => { const e = (k.redoS[k.page] || []).pop(); if (!e) return false; e.redo(); (k.hist[k.page] = k.hist[k.page] || []).push(e); k.draw(); return true };
  k.clear = async () => { if (!k.map.size) return false; const n = k.page;
    if (await ask('مسح الكتابة؟', 'ستُمسح كل الكتابة على هذه الصفحة عندك وعند الطلاب.', 'مسح')) { if (k.page === n) { k.map.clear(); k.sel = null; k.draw() } k.hist[n] = []; k.redoS[n] = []; DB.remove(path(n)) } return true };
  if (isT) {
    window.__showInk = k;
    const key = e => { if (!k.alive()) return document.removeEventListener('keydown', key); if (k.sel && (e.key === 'Delete' || e.key === 'Backspace') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); k.delSel() } };
    document.addEventListener('keydown', key);
  }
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
}
function pdfView(box, s, isT) {
  const ZMAX = 8, RB = isT ? 58 : 0, dpr = () => Math.min(window.devicePixelRatio || 1, 3);
  const st = { doc: null, cur: 0, want: s.page || 1, n: 0, pg: null, pw: 0, ph: 0, z: 1, cx: .5, cy: .5, rv: s.v || null, bs: 0, bpage: 0, btask: null, ttask: null, gen: 0, g: null, l: null };
  if (isT && s.v && s.v.z > 1) { st.z = +s.v.z || 1; st.cx = +s.v.x || .5; st.cy = +s.v.y || .5 }
  box.innerHTML = `<div class="pdfv pz${isT ? '' : ' stu'}"><div class="pzpage"></div><canvas class="pztile" style="display:none"></canvas><canvas class="pzink"></canvas>${isT ? '<span class="pzhint">اكتب بأدوات السبورة، وكبّر أو حرّك الصفحة بإصبعين</span>' : ''}</div>`
    + (isT ? '<div class="pdfbar pzbar"><button data-pg="-1" title="السابقة">›</button><span class="pgl">…</span><button data-pg="1" title="التالية">‹</button><i class="sep"></i><button data-z="out" title="تصغير الصفحة">−</button><button data-z="fit" class="pzl" title="رجوع للصفحة كاملة">100%</button><button data-z="in" title="تكبير الصفحة">+</button><button data-z="w" title="ملء العرض">↔</button></div>' : '<div class="pdfpg">…</div>');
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
    const moveBtn = () => { return document.querySelector('#tTools [data-x][data-i="move"]') };
    const penMode = on => { st.pen = on; V.classList.toggle('inkon', on); const b = moveBtn(); if (b) b.classList.toggle('on', !on) };
    penMode(true);
    window.__showHand = () => { if (!box.isConnected) return false; penMode(!st.pen); return true };   // the board's ✥ moves the page with one finger
    box.onclick = async e => {
      const b = e.target.closest('[data-pg],[data-z]'); if (!b) return;
      if (b.dataset.pg) return goPage(+b.dataset.pg);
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
  (s.k === 'img' ? imgDoc(s.src) : loadPdfJs().then(lib => lib.getDocument({ url: s.src }).promise)).then(doc => { st.doc = doc; st.n = doc.numPages; box.classList.toggle('one', st.n === 1); return draw() })
    .catch(() => { ro.disconnect(); box.innerHTML = s.k === 'img' ? `<img src="${esc(s.src)}" alt="" style="max-width:100%;max-height:100%;object-fit:contain">` : `<iframe src="${esc(s.src)}"></iframe>` });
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
    s = rep(s, "if (s.k === 'pdf' || isPpt(s)) body = '';", "if (s.k === 'pdf' || s.k === 'img' || isPpt(s)) body = '';")
    s = rep(s, "ov._pdf = s.k === 'pdf' ? pdfView(", "ov._pdf = (s.k === 'pdf' || s.k === 'img') ? pdfView(")
    s = rep(s, "s.k === 'pdf' ? '📄' :", "s.k === 'pdf' ? '📄' : s.k === 'img' ? '🖼️' :")
    s = rep(s, "  if (t === 'application/pdf' || /\\.pdf$/.test(n)) return 'pdf';\n  return null;\n}", "  if (t === 'application/pdf' || /\\.pdf$/.test(n)) return 'pdf';\n  if (/^image\\//.test(t) || /\\.(jpe?g|png|gif|webp|bmp|heic|heif)$/.test(n)) return 'img';\n  return null;\n}")
    s = rep(s, "if (/\\.pdf$/.test(p)) return { k: 'pdf', src: url };", "if (/\\.pdf$/.test(p)) return { k: 'pdf', src: url };\n  if (/\\.(jpe?g|png|gif|webp|bmp)$/.test(p)) return { k: 'img', src: url };")
    s = rep(s, "inp.accept = 'audio/*,video/*,", "inp.accept = 'image/*,audio/*,video/*,")
    s = rep(s, "<small>صوت، فيديو، باوربوينت أو PDF ·", "<small>صورة، صوت، فيديو، باوربوينت أو PDF ·")
    # iPhone/iPad: keep the file picker in the page until a file comes (else Safari drops it), and shrink big photos
    s = rep(s, "      inp.onchange = async () => {\n        const f = inp.files[0]; if (!f) return; err.textContent = '';", "      inp.className = 'appick'; inp.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none'; document.querySelectorAll('input.appick').forEach(x => x.remove()); document.body.appendChild(inp);\n      inp.onchange = async () => {\n        let f = inp.files[0]; inp.remove(); if (!f) return; err.textContent = '';\n        if (fileKind(f) === 'img') f = await shrinkImage(f);")
    s = rep(s, "onClick: () => imgEdit(!IE.on) },", "onClick: () => (window.__showHand && window.__showHand()) || imgEdit(!IE.on) },")
    s = rep(s, "onClick: () => clearMyBoard(base()) }", "onClick: async () => { const k = window.__showInk; if (k && k.alive() && k.map.size) return k.clear(); clearMyBoard(base()) } }")
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    import json
    s = rep(s, 'const I18N = {', 'const I18N = {' + json.dumps(ADD_I18N, ensure_ascii=False)[1:-1] + ',')
    return s

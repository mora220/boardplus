"""BoardPlus lesson library («مكتبة الدروس»): ready lessons and templates any teacher can start a class with in a minute.
The content lives in public/lib/lessons.json (fetched only when the library opens). Each lesson is a few board pages
(drawn here on a canvas as transparent pictures, so the page background still shows) and, for lessons, quiz questions.
«ابدأ الدرس» adds the pages to the class like «دروسي الجاهزة» does, and puts the questions in the teacher's question
bank as their own set («📚 <lesson>») so «كويز» can start them at once. Nothing of the library is stored on the server
until the teacher opens a lesson."""

CSS = r"""
.veil .dlg.libdlg{width:min(1120px,96vw);max-width:none;max-height:92vh;display:flex;flex-direction:column;padding:20px 22px;gap:0}
.libhd{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.libhd h3{margin:0;font-family:var(--f-display,inherit);font-size:26px;line-height:1.2}
.libhd .sub{color:var(--muted,#6b6f9a);font-size:14px;flex-basis:100%;margin-top:2px}
.libhd .grow{flex:1}
.libsrch{flex:1;min-width:180px;max-width:320px;height:42px;border-radius:14px;border:2px solid var(--line,#e6e2f7);background:var(--surface,#fff);padding:0 14px;font:inherit;color:inherit}
.libsrch:focus{outline:none;border-color:var(--accent,#7c5cff)}
.libchips{display:flex;gap:8px;overflow-x:auto;padding:12px 2px 10px;flex-shrink:0;scrollbar-width:thin}
.libchip{flex:0 0 auto;border:0;border-radius:999px;padding:8px 15px;background:var(--surface,#fff);color:var(--ink,#2b2d55);box-shadow:0 3px 0 var(--ring,#e6e2f7),0 0 0 2px var(--line,#e6e2f7) inset;font:inherit;font-weight:700;cursor:pointer;white-space:nowrap}
.libchip.on{background:var(--accent,#7c5cff);color:#fff;box-shadow:0 3px 0 var(--accent-2,#5636e0)}
.libgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:16px;overflow:auto;padding:6px 4px 14px;flex:1;min-height:0;align-content:start;grid-auto-rows:max-content}
.libgrid .libcard{height:auto;min-height:0;max-height:none;min-width:0;align-items:stretch;justify-content:flex-start;white-space:normal;line-height:normal}
.libcard{text-align:start;display:flex;flex-direction:column;border:0;border-radius:22px;background:var(--surface,#fff);box-shadow:0 4px 0 var(--ring,#e6e2f7),0 10px 24px rgba(43,45,85,.08);overflow:hidden;cursor:pointer;transition:transform .15s,box-shadow .15s;font:inherit;color:inherit;padding:0}
.libcard:hover,.libcard:focus-visible{transform:translateY(-3px);box-shadow:0 7px 0 var(--ring,#e6e2f7),0 14px 28px rgba(43,45,85,.12)}
.libcard .cv{flex:none;height:100px;display:grid;place-items:center;font-size:54px;position:relative}
.libcard .cv .tg{position:absolute;top:10px;inset-inline-start:10px;font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;color:#fff}
.libcard .bd{padding:12px 14px 14px;display:flex;flex-direction:column;gap:4px;flex:1}
.libcard b{font-size:16.5px;line-height:1.35;font-family:var(--f-display,inherit)}
.libcard small{color:var(--muted,#6b6f9a);font-size:13px;line-height:1.4}
.libcard .mt{margin-top:auto;padding-top:6px;font-size:12.5px;font-weight:700;color:var(--muted,#6b6f9a)}
.libempty{grid-column:1/-1;padding:28px;text-align:center;color:var(--muted,#6b6f9a);border:2px dashed var(--line,#e6e2f7);border-radius:18px}
.libdet{overflow:auto;flex:1;min-height:0;padding:4px 2px}
.libdet .ttl{display:flex;align-items:center;gap:14px;margin:10px 0 6px}
.libdet .ttl .em{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;font-size:38px;flex-shrink:0}
.libdet .ttl b{font-family:var(--f-display,inherit);font-size:24px;line-height:1.25;display:block}
.libdet .ttl small{color:var(--muted,#6b6f9a)}
.libdet p{margin:4px 0 8px;line-height:1.6}
.libdet h4{margin:14px 0 4px;font-size:15px;color:var(--muted,#6b6f9a)}
.libthumbs{display:flex;gap:14px;overflow-x:auto;padding:8px 2px 12px}
.libthumbs figure{margin:0;flex:0 0 auto;width:250px}
.libthumbs .im{width:250px;aspect-ratio:16/10;background:#fff;border-radius:14px;box-shadow:0 3px 0 var(--ring,#e6e2f7),0 6px 16px rgba(0,0,0,.08);overflow:hidden;display:grid;place-items:center;color:var(--muted,#6b6f9a)}
.libthumbs .im.grid{background-image:linear-gradient(#e3e9f4 1px,transparent 1px),linear-gradient(90deg,#e3e9f4 1px,transparent 1px);background-size:3.125% 5%}
.libthumbs .im.lines{background-image:linear-gradient(transparent 92%,#e3e9f4 92%);background-size:100% 7%;background-position:0 1%}
.libthumbs img{width:100%;height:100%;display:block}
.libthumbs figcaption{font-size:12px;color:var(--muted,#6b6f9a);text-align:center;margin-top:5px}
.libqs{list-style:none;margin:4px 0;padding:0;display:flex;flex-direction:column;gap:6px;counter-reset:q}
.libqs li{background:var(--surface-2,#f5f3ff);border-radius:12px;padding:8px 12px;line-height:1.5;counter-increment:q}
.libqs li::before{content:counter(q) ". ";font-weight:800;color:var(--accent,#7c5cff)}
.libqs li small{display:block;color:var(--ok,#16a34a);font-weight:700}
.libopt{display:flex;gap:10px;align-items:center;margin:10px 0 2px;font-weight:600;cursor:pointer}
.libopt input{width:20px;height:20px;accent-color:var(--accent,#7c5cff)}
.libact{display:flex;gap:8px;justify-content:flex-end;align-items:center;margin-top:12px;flex-wrap:wrap;flex-shrink:0}
.libact .note{margin-inline-end:auto;color:var(--muted,#6b6f9a);font-size:13px}
#tLib{position:relative}
#tLib.isnew::after{content:'جديد';position:absolute;top:-8px;inset-inline-end:-6px;background:var(--red,#e0457b);color:#fff;font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:999px;line-height:16px;box-shadow:0 2px 0 rgba(0,0,0,.12)}
html[lang=en] #tLib.isnew::after{content:'New'}
@media (max-width:640px){.veil .dlg.libdlg{padding:14px 12px}.libgrid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}.libcard .cv{height:80px;font-size:44px}.libthumbs figure,.libthumbs .im{width:200px}}
"""

JS = r"""
/* ---------- BoardPlus lesson library: ready lessons and templates (content in /lib/lessons.json) ---------- */
const LIB = { data: null, img: new Map(), busy: false, sub: 'all', q: '' };
async function libLoad() {
  if (LIB.data) return LIB.data;
  const r = await fetch('/lib/lessons.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('lib ' + r.status);
  LIB.data = await r.json(); return LIB.data;
}
const libSub = id => [...((LIB.data && LIB.data.cats) || []), ...((LIB.data && LIB.data.subjects) || [])].find(s => s.id === id) || { n: '', e: '📚', c: '#7c5cff' };
const libTag = l => [libSub(l.s).n, l.g].filter(Boolean).join(' · ');
const libAr = l => l.lang !== 'en';
const libN = (l, t) => libAr(l) ? String(t).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(t);
const libPagesOf = l => (l.goals ? [{ k: 'cover' }] : []).concat(l.pages || []);
function libMix(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const LIBF = { d: (s, w = 800) => `${w} ${s}px "Baloo Bhaijaan 2", "Tajawal", "IBM Plex Sans Arabic", sans-serif`, b: (s, w = 700) => `${w} ${s}px "Tajawal", "IBM Plex Sans Arabic", "Readex Pro", sans-serif` };
const LIBINK = '#2b2d55', LIBEMO = s => `${s}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
function libText(x, s, X, Y, size, { F = LIBF.b, w = 700, col = LIBINK, align = 'center', rtl = true, maxW = 1400 } = {}) {
  let fs = size; for (; fs > 16; fs -= 2) { x.font = F(fs, w); if (x.measureText(s).width <= maxW) break }
  x.font = F(fs, w); x.fillStyle = col; x.textAlign = align; x.textBaseline = 'middle'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillText(s, X, Y); return fs;
}
const libH = (x, s, maxW, fs, F = LIBF.b, w = 700) => rtHeight(rtLayout(x, s, maxW, fs, F, w), fs);
function libPara(x, s, ax, y, maxW, fs, rtl, col = LIBINK, align, F = LIBF.b, w = 700) { const L = rtLayout(x, s, maxW, fs, F, w); rtDraw(x, L, ax, y, fs, F, w, rtl, align || (rtl ? 'right' : 'left'), col); return rtHeight(L, fs) }
function libCell(x, s, cx, cy, w, h, fs0, rtl, col = LIBINK, F = LIBF.b, wt = 700) {   // centred text, wrapped and shrunk to fit a box
  if (!s) return; let fs = fs0; for (; fs > 18; fs -= 2) if (libH(x, s, w, fs, F, wt) <= h) break;
  const hh = libH(x, s, w, fs, F, wt); libPara(x, s, cx, cy - hh / 2, w, fs, rtl, col, 'center', F, wt);
}
function libDash(x, x1, x2, y, col) { x.save(); x.strokeStyle = col; x.lineWidth = 3; x.setLineDash([14, 12]); x.beginPath(); x.moveTo(x1, y); x.lineTo(x2, y); x.stroke(); x.restore() }
function libArrow(x, ax, ay, dx, dy) { const s = 22; x.beginPath(); x.moveTo(ax + dx * s, ay + dy * s); x.lineTo(ax - dy * s * .7, ay + dx * s * .7); x.lineTo(ax + dy * s * .7, ay - dx * s * .7); x.closePath(); x.fill() }
function libDraw(l, pg) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const S = libSub(l.s), C = S.c, rtl = libAr(l), N = t => libN(l, t), R = (a, b) => rtl ? a : b;
  const light = t => libMix(C, '#ffffff', t), dark = libMix(C, LIBINK, .45);
  if (pg.k !== 'cover') {     // page header: emoji badge, title, subject and grade
    rrect(x, 40, 26, 1520, 112, 34); x.fillStyle = light(.86); x.fill();
    const bx = R(1494, 106); x.beginPath(); x.arc(bx, 82, 44, 0, 7); x.fillStyle = C; x.fill();
    x.font = LIBEMO(46); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'ltr'; x.fillText(l.e, bx, 85);
    libText(x, N(pg.h || l.t), R(1420, 180), 84, 54, { F: LIBF.d, align: R('right', 'left'), rtl, maxW: l.g ? 1010 : 1240 });
    if (l.g) libText(x, N(libTag(l)), R(80, 1520), 84, 24, { align: R('left', 'right'), rtl, col: dark, maxW: 330 });
  }
  const K = pg.k;
  if (K === 'cover') {
    rrect(x, 150, 60, 1300, 880, 46); x.fillStyle = '#fff'; x.fill();
    x.save(); rrect(x, 150, 60, 1300, 880, 46); x.clip(); x.fillStyle = light(.82); x.fillRect(150, 60, 1300, 300); x.restore();
    rrect(x, 150, 60, 1300, 880, 46); x.lineWidth = 8; x.strokeStyle = light(.55); x.stroke();
    x.beginPath(); x.arc(800, 190, 92, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 6; x.strokeStyle = light(.5); x.stroke();
    x.font = LIBEMO(104); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'ltr'; x.fillText(l.e, 800, 196);
    libText(x, N(l.t), 800, 330, 74, { F: LIBF.d, rtl, maxW: 1160 });
    if (l.g) libText(x, N(libTag(l)), 800, 410, 34, { rtl, col: dark, maxW: 1100 });
    libText(x, rtl ? '🎯 أهداف الدرس' : '🎯 Lesson goals', R(1340, 260), 500, 40, { F: LIBF.d, rtl, col: dark, align: R('right', 'left') });
    (l.goals || []).slice(0, 4).forEach((g, i) => {
      const y = 585 + i * 82, bx = R(1325, 275); x.beginPath(); x.arc(bx, y, 23, 0, 7); x.fillStyle = C; x.fill();
      libText(x, '✓', bx, y + 2, 28, { col: '#fff', w: 800, rtl: false });
      libText(x, N(g), R(1285, 315), y, 36, { rtl, align: R('right', 'left'), maxW: 1000 });
    });
  } else if (K === 'text') {
    const lines = (pg.lines || []).map(N), Wd = 1340, tx = R(1462, 138), bx = R(1495, 105), top = 182;
    const ex = pg.ex ? { h: N(pg.ex.h || ''), lines: (pg.ex.lines || []).map(N) } : null;
    let efs = 44, exH = 0; if (ex) { for (; efs > 26; efs -= 2) { exH = 90 + ex.lines.reduce((h, s) => h + libH(x, s, 1300, efs) + 8, 0); if (exH <= 330) break } }
    const avail = ex ? Math.min(500, 930 - top - exH - 30) : 560; let fs = 44, gap = 22;
    for (; fs > 26; fs -= 2) { gap = fs * .5; if (lines.reduce((h, s) => h + libH(x, s, Wd, fs) + gap, -gap) <= avail) break }
    let y = top;
    lines.forEach(s => { const h = libH(x, s, Wd, fs); if (!/^[0-9٠-٩]+\./.test(s)) { x.beginPath(); x.arc(bx, y + Math.min(h, fs * 1.4) / 2, 10, 0, 7); x.fillStyle = C; x.fill() } y += libPara(x, s, tx, y, Wd, fs, rtl) + gap });
    if (ex) {
      const ey = y + 18; rrect(x, 90, ey, 1420, exH, 28); x.fillStyle = light(.9); x.fill(); x.lineWidth = 3; x.strokeStyle = light(.55); x.stroke();
      rrect(x, R(1494, 90), ey, 16, exH, 8); x.fillStyle = C; x.fill();
      libText(x, ex.h, R(1455, 145), ey + 44, 34, { F: LIBF.d, rtl, col: dark, align: R('right', 'left'), maxW: 1250 });
      let yy = ey + 80; ex.lines.forEach(s => { yy += libPara(x, s, 800, yy, 1300, efs, rtl, LIBINK, 'center') + 8 });
    }
  } else if (K === 'try') {
    const items = (pg.items || []).map(N), n = items.length, cols = n > 2 ? 2 : 1, rows = Math.ceil(n / cols), gx = 26, gy = 26, X0 = 60, X1 = 1540, Y0 = 172, Y1 = 968;
    const cw = (X1 - X0 - gx * (cols - 1)) / cols, ch = (Y1 - Y0 - gy * (rows - 1)) / rows;
    items.forEach((s, i) => {
      const cI = i % cols, rI = i / cols | 0, px = rtl ? X1 - (cI + 1) * cw - cI * gx : X0 + cI * (cw + gx), py = Y0 + rI * (ch + gy), tw = cw - 150;
      let fs = 40; for (; fs > 24; fs -= 2) if (libH(x, s, tw, fs) <= 120) break; const th = libH(x, s, tw, fs), sh = Math.max(96, th + 34);
      x.save(); rrect(x, px, py, cw, ch, 28); x.clip(); x.fillStyle = light(.88); x.fillRect(px, py, cw, sh); x.restore();
      rrect(x, px, py, cw, ch, 28); x.lineWidth = 4; x.strokeStyle = light(.5); x.stroke();
      const bx = rtl ? px + cw - 52 : px + 52; x.beginPath(); x.arc(bx, py + sh / 2, 30, 0, 7); x.fillStyle = C; x.fill();
      libText(x, N(i + 1), bx, py + sh / 2 + 2, 36, { F: LIBF.d, col: '#fff', rtl: false });
      libPara(x, s, rtl ? px + cw - 100 : px + 100, py + (sh - th) / 2, tw, fs, rtl);
    });
  } else if (K === 'table') {
    const cols = (pg.cols || []).map(N), nc = cols.length, data = Array.isArray(pg.rows) ? pg.rows.map(r => r.map(N)) : null, nr = data ? data.length : (+pg.rows || 4);
    const X0 = 60, X1 = 1540, Y0 = 178, hh = 92, rh = data ? Math.min(180, (952 - Y0 - hh) / nr) : (952 - Y0 - hh) / nr, rowHead = data && cols[0] === '';
    const ws = cols.map((_, i) => rowHead ? (i === 0 ? .22 : .78 / (nc - 1)) : 1 / nc).map(f => f * (X1 - X0));
    const xs = []; let acc = 0; ws.forEach(w => { xs.push(rtl ? X1 - acc - w : X0 + acc); acc += w });
    const TH = hh + nr * rh;
    x.save(); rrect(x, X0, Y0, X1 - X0, TH, 28); x.clip(); x.fillStyle = '#fff'; x.fillRect(X0, Y0, X1 - X0, TH);
    x.fillStyle = C; x.fillRect(X0, Y0, X1 - X0, hh);
    for (let r = 0; r < nr; r++) { if (data && r % 2) { x.fillStyle = light(.95); x.fillRect(X0, Y0 + hh + r * rh, X1 - X0, rh) } if (rowHead) { x.fillStyle = light(.86); x.fillRect(xs[0], Y0 + hh + r * rh, ws[0], rh) } }
    x.strokeStyle = light(.5); x.lineWidth = 3; x.beginPath();
    for (let i = 1; i < nc; i++) { const vx = rtl ? xs[i] + ws[i] : xs[i]; x.moveTo(vx, Y0); x.lineTo(vx, Y0 + TH) }
    for (let r = 1; r < nr; r++) { x.moveTo(X0, Y0 + hh + r * rh); x.lineTo(X1, Y0 + hh + r * rh) } x.stroke(); x.restore();
    rrect(x, X0, Y0, X1 - X0, TH, 28); x.lineWidth = 4; x.strokeStyle = light(.4); x.stroke();
    cols.forEach((s, i) => libCell(x, s, xs[i] + ws[i] / 2, Y0 + hh / 2, ws[i] - 30, hh - 14, 36, rtl, '#fff', LIBF.d, 800));
    if (data) data.forEach((row, r) => row.forEach((s, i) => i < nc && libCell(x, s, xs[i] + ws[i] / 2, Y0 + hh + r * rh + rh / 2, ws[i] - 34, rh - 20, 36, rtl, rowHead && i === 0 ? dark : LIBINK, rowHead && i === 0 ? LIBF.d : LIBF.b, rowHead && i === 0 ? 800 : 700)));
  } else if (K === 'venn') {
    const C2 = C === '#f97316' ? '#2f6fe4' : '#f97316', ca = R(1012, 588), cb = R(588, 1012), cy = 600, r = 330;
    [[ca, C], [cb, C2]].forEach(([cx, col]) => { x.save(); x.globalAlpha = .16; x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.restore(); x.lineWidth = 6; x.strokeStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke() });
    libText(x, N(pg.a || ''), ca + R(60, -60), 222, 40, { F: LIBF.d, rtl, col: libMix(C, LIBINK, .25), maxW: 520 });
    libText(x, N(pg.b || ''), cb + R(-60, 60), 222, 40, { F: LIBF.d, rtl, col: libMix(C2, LIBINK, .25), maxW: 520 });
    libText(x, rtl ? 'مشترك' : 'Both', 800, 962, 28, { F: LIBF.d, rtl, col: '#6b6f9a' });
    const list = (arr, cx, mw) => (arr || []).forEach((s, i) => libCell(x, N(s), cx, 480 + i * 70, mw, 60, 32, rtl));
    list(pg.ia, ca + R(130, -130), 250); list(pg.ib, cb + R(-130, 130), 250); list(pg.ic, 800, 190);
  } else if (K === 'map') {
    const items = (pg.items || []).map(N), n = pg.n || items.length || 6, cx = 800, cy = 580;
    const P = [...Array(n)].map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + 560 * Math.cos(a), cy + 292 * Math.sin(a)] });
    x.strokeStyle = light(.4); x.lineWidth = 7; x.lineCap = 'round'; P.forEach(([px, py]) => { x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py); x.stroke() });
    const bw = n > 6 ? 290 : 320; P.forEach(([px, py], i) => { rrect(x, px - bw / 2, py - 56, bw, 112, 30); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = C; x.stroke(); if (items[i]) libCell(x, items[i], px, py, bw - 30, 96, 38, rtl, LIBINK, LIBF.d, 800) });
    x.beginPath(); x.ellipse(cx, cy, 245, 112, 0, 0, 7); x.fillStyle = C; x.fill(); x.lineWidth = 6; x.strokeStyle = libMix(C, LIBINK, .2); x.stroke();
    libCell(x, N(pg.c || ''), cx, cy, 400, 180, 46, rtl, '#fff', LIBF.d, 800);
  } else if (K === 'exit') {
    const cl = [C, '#f97316', '#16a34a'], w = (1480 - 48) / 3;
    (pg.p || []).slice(0, 3).forEach((s, i) => {
      const col = cl[i] === C && i ? '#0ea5e9' : cl[i], px = rtl ? 1540 - (i + 1) * w - i * 24 : 60 + i * (w + 24), m = /^([0-9]+)\s+(.*)$/.exec(s) || [0, '', s];
      rrect(x, px, 178, w, 778, 32); x.fillStyle = libMix(col, '#ffffff', .9); x.fill(); x.lineWidth = 4; x.strokeStyle = libMix(col, '#ffffff', .5); x.stroke();
      x.beginPath(); x.arc(px + w / 2, 262, 54, 0, 7); x.fillStyle = col; x.fill();
      libText(x, N(m[1] || i + 1), px + w / 2, 268, 64, { F: LIBF.d, col: '#fff', rtl: false });
      libCell(x, N(m[2]), px + w / 2, 372, w - 50, 96, 36, rtl, libMix(col, LIBINK, .45), LIBF.d, 800);
      for (let y = 480; y < 930; y += 90) libDash(x, px + 34, px + w - 34, y, libMix(col, '#ffffff', .5));
    });
  } else if (K === 'boxes') {   // boxes with a heading each and lines to write on; c puts a word in the middle (Frayer model)
    const items = (pg.items || []).map(N), n = Math.max(1, items.length), cols = n === 4 ? 2 : Math.min(3, n), rows = Math.ceil(n / cols), gx = 26, gy = 26, X0 = 60, X1 = 1540, Y0 = 172, Y1 = 962;
    const cw = (X1 - X0 - gx * (cols - 1)) / cols, ch = (Y1 - Y0 - gy * (rows - 1)) / rows, pal = [C, '#f97316', '#16a34a', '#0ea5e9', '#e0457b', '#d97706'];
    items.forEach((s, i) => {
      const cI = i % cols, rI = i / cols | 0, px = rtl ? X1 - (cI + 1) * cw - cI * gx : X0 + cI * (cw + gx), py = Y0 + rI * (ch + gy), col = pal[i % pal.length], hh = 84;
      rrect(x, px, py, cw, ch, 28); x.fillStyle = libMix(col, '#ffffff', .92); x.fill();
      x.save(); rrect(x, px, py, cw, ch, 28); x.clip(); x.fillStyle = col; x.fillRect(px, py, cw, hh); x.restore();
      rrect(x, px, py, cw, ch, 28); x.lineWidth = 4; x.strokeStyle = libMix(col, '#ffffff', .45); x.stroke();
      libCell(x, s, px + cw / 2, py + hh / 2, cw - 40, hh - 12, 38, rtl, '#fff', LIBF.d, 800);
      for (let y = py + hh + 70; y < py + ch - 24; y += 76) libDash(x, px + 34, px + cw - 34, y, libMix(col, '#ffffff', .45));
    });
    if (pg.c) { const cx = 800, cy = Y0 + (Y1 - Y0) / 2; x.beginPath(); x.ellipse(cx, cy, 230, 104, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 8; x.strokeStyle = C; x.stroke(); libCell(x, N(pg.c), cx, cy, 340, 140, 44, rtl, dark, LIBF.d, 800) }
  } else if (K === 'flow') {    // steps in reading order joined by arrows: sequence of events, cause and effect
    const items = (pg.items || []).map(N), n = Math.max(1, items.length), ag = 70, X0 = 60, X1 = 1540, Y0 = 200, Y1 = 940, cw = (X1 - X0 - ag * (n - 1)) / n, pal = [C, '#f97316', '#16a34a', '#0ea5e9', '#e0457b'];
    items.forEach((s, i) => {
      const px = rtl ? X1 - (i + 1) * cw - i * ag : X0 + i * (cw + ag), col = pal[i % pal.length], hh = 96;
      rrect(x, px, Y0, cw, Y1 - Y0, 30); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = col; x.stroke();
      x.save(); rrect(x, px, Y0, cw, Y1 - Y0, 30); x.clip(); x.fillStyle = libMix(col, '#ffffff', .82); x.fillRect(px, Y0, cw, hh); x.restore();
      libCell(x, s, px + cw / 2, Y0 + hh / 2, cw - 40, hh - 14, 40, rtl, libMix(col, LIBINK, .4), LIBF.d, 800);
      for (let y = Y0 + hh + 80; y < Y1 - 30; y += 80) libDash(x, px + 30, px + cw - 30, y, libMix(col, '#ffffff', .5));
      if (i < n - 1) { const ax = rtl ? px - ag / 2 : px + cw + ag / 2, d = rtl ? -1 : 1; x.fillStyle = libMix(C, '#ffffff', .25); x.beginPath(); x.moveTo(ax + d * 26, 570); x.lineTo(ax - d * 20, 530); x.lineTo(ax - d * 20, 610); x.closePath(); x.fill() }
    });
  } else if (K === 'tree') {    // the main idea on top and its details under it
    const items = (pg.items || []).map(N), n = Math.max(1, items.length || pg.n || 3), gx = 30, X0 = 60, X1 = 1540, cw = (X1 - X0 - gx * (n - 1)) / n, ty = 180, th = 150, cy0 = 470, cy1 = 962;
    rrect(x, 440, ty, 720, th, 36); x.fillStyle = C; x.fill(); libCell(x, N(pg.c || ''), 800, ty + th / 2, 640, th - 30, 48, rtl, '#fff', LIBF.d, 800);
    x.strokeStyle = light(.35); x.lineWidth = 7; x.lineCap = 'round'; const my = (ty + th + cy0) / 2;
    x.beginPath(); x.moveTo(800, ty + th); x.lineTo(800, my);
    for (let i = 0; i < n; i++) { const cx = rtl ? X1 - i * (cw + gx) - cw / 2 : X0 + i * (cw + gx) + cw / 2; x.moveTo(cx, my); x.lineTo(cx, cy0) }
    const ends = [X0 + cw / 2, X1 - cw / 2]; x.moveTo(ends[0], my); x.lineTo(ends[1], my); x.stroke();
    for (let i = 0; i < n; i++) {
      const px = rtl ? X1 - (i + 1) * cw - i * gx : X0 + i * (cw + gx), hh = items[i] ? 84 : 0;
      rrect(x, px, cy0, cw, cy1 - cy0, 28); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 5; x.strokeStyle = C; x.stroke();
      if (hh) { x.save(); rrect(x, px, cy0, cw, cy1 - cy0, 28); x.clip(); x.fillStyle = light(.85); x.fillRect(px, cy0, cw, hh); x.restore(); libCell(x, items[i], px + cw / 2, cy0 + hh / 2, cw - 40, hh - 12, 36, rtl, dark, LIBF.d, 800) }
      for (let y = cy0 + hh + 74; y < cy1 - 24; y += 76) libDash(x, px + 30, px + cw - 30, y, light(.5));
    }
  } else if (K === 'numline') {
    const from = +pg.from || 0, to = +pg.to || 10, step = +pg.step || 1, cnt = Math.round((to - from) / step), X0 = 130, X1 = 1470, dx = (X1 - X0) / cnt;
    const fmt = v => { let s = String(Math.round(v * 1e6) / 1e6); if (rtl) s = s.replace('.', '٫'); return N(s) };
    const line = (y, labels) => {
      x.strokeStyle = LIBINK; x.fillStyle = LIBINK; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(X0 - 50, y); x.lineTo(X1 + 50, y); x.stroke();
      libArrow(x, X1 + 62, y, 1, 0); libArrow(x, X0 - 62, y, -1, 0);
      for (let i = 0; i <= cnt; i++) {
        const X = X0 + i * dx, v = from + i * step, major = cnt <= 10 || (step === 1 ? v % 5 === 0 : i % 5 === 0);
        x.strokeStyle = major ? C : LIBINK; x.lineWidth = major ? 5 : 4; x.beginPath(); x.moveTo(X, y - (major ? 26 : 16)); x.lineTo(X, y + (major ? 26 : 16)); x.stroke();
        if (labels) libText(x, fmt(v), X, y + 62, cnt > 12 ? 30 : 34, { F: LIBF.d, col: major ? dark : LIBINK, rtl: false, maxW: dx * 1.6 });
      }
    };
    line(460, true); libText(x, rtl ? 'خط أعداد للتمرين' : 'Practice line', 800, 700, 28, { rtl, col: '#6b6f9a' }); line(800, false);
  } else if (K === 'coord') {
    const n = pg.n || 10, u = 70, x0 = 560, y0 = 908;
    x.strokeStyle = '#d5dcec'; x.lineWidth = 2; x.beginPath(); for (let i = 1; i <= n; i++) { x.moveTo(x0 + i * u, y0); x.lineTo(x0 + i * u, y0 - n * u); x.moveTo(x0, y0 - i * u); x.lineTo(x0 + n * u, y0 - i * u) } x.stroke();
    x.strokeStyle = LIBINK; x.fillStyle = LIBINK; x.lineWidth = 5; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + n * u + 40, y0); x.moveTo(x0, y0); x.lineTo(x0, y0 - n * u - 40); x.stroke();
    libArrow(x, x0 + n * u + 52, y0, 1, 0); libArrow(x, x0, y0 - n * u - 52, 0, -1);
    for (let i = 0; i <= n; i++) { libText(x, N(i), x0 + i * u, y0 + 30, 26, { F: LIBF.d, rtl: false, col: '#6b6f9a' }); if (i) libText(x, N(i), x0 - 30, y0 - i * u, 26, { F: LIBF.d, rtl: false, col: '#6b6f9a' }) }
    libText(x, rtl ? 'س' : 'x', x0 + n * u + 60, y0 - 40, 36, { F: LIBF.d, col: C }); libText(x, rtl ? 'ص' : 'y', x0 + 42, y0 - n * u - 56, 36, { F: LIBF.d, col: C });
  } else if (K === 'fracbars') {
    const dens = pg.dens || [1, 2, 3, 4], k = dens.length, Y0 = 182, gap = 16, bh = Math.min(112, (958 - Y0 - gap * (k - 1)) / k), X0 = 130, X1 = 1470, Wd = X1 - X0;
    const pal = ['#ffd6e0', '#d6e4ff', '#d9f2e3', '#fff0c2', '#e6dcff', '#ffe0cc', '#d4f1f4', '#f2e1ff'];
    dens.forEach((d, j) => {
      const y = Y0 + j * (bh + gap), pw = Wd / d, fc = pal[j % pal.length];
      for (let p = 0; p < d; p++) {
        const px = X0 + p * pw; rrect(x, px + 3, y, pw - 6, bh, 16); x.fillStyle = fc; x.fill(); x.lineWidth = 3; x.strokeStyle = libMix(fc, LIBINK, .35); x.stroke();
        const lab = N(d === 1 ? '1' : '1/' + d), fs = Math.min(40, pw * .42, bh * .4); libCell(x, lab, px + pw / 2, y + bh / 2, pw - 10, bh - 6, fs, rtl, LIBINK, LIBF.d, 800);
      }
    });
  } else if (K === 'clock') {
    const ts = pg.times || [], n = ts.length || 1, cw = 1480 / n;
    ts.forEach((t, i) => {
      const cx = rtl ? 1540 - cw * (i + .5) : 60 + cw * (i + .5), cy = 450, Rr = Math.min(158, cw * .4), [hh, mm] = t.split(':').map(Number);
      x.beginPath(); x.arc(cx, cy, Rr, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 9; x.strokeStyle = C; x.stroke();
      for (let m = 0; m < 60; m++) { const a = m * Math.PI / 30, r1 = Rr - 10, r2 = Rr - (m % 5 ? 18 : 28); x.strokeStyle = m % 5 ? '#c6cbe0' : LIBINK; x.lineWidth = m % 5 ? 2 : 4; x.beginPath(); x.moveTo(cx + r1 * Math.sin(a), cy - r1 * Math.cos(a)); x.lineTo(cx + r2 * Math.sin(a), cy - r2 * Math.cos(a)); x.stroke() }
      for (let h = 1; h <= 12; h++) { const a = h * Math.PI / 6; libText(x, N(h), cx + Rr * .7 * Math.sin(a), cy - Rr * .7 * Math.cos(a) + 2, Rr * .19, { F: LIBF.d, rtl: false }) }
      const hand = (ang, len, lw, col) => { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + len * Math.sin(ang), cy - len * Math.cos(ang)); x.stroke() };
      hand(((hh % 12) + mm / 60) * Math.PI / 6, Rr * .48, 12, LIBINK); hand(mm * Math.PI / 30, Rr * .76, 8, C);
      x.beginPath(); x.arc(cx, cy, 11, 0, 7); x.fillStyle = LIBINK; x.fill();
      const lab = (pg.labels || [])[i]; if (lab) libCell(x, N(lab), cx, 720, cw - 40, 100, 36, rtl, dark, LIBF.d, 800); else libDash(x, cx - cw * .36, cx + cw * .36, 760, light(.4));
    });
  }
  return c;
}
async function libRender(l) {
  if (LIB.img.has(l.id)) return LIB.img.get(l.id);
  await Promise.all(['800 40px "Baloo Bhaijaan 2"', '700 40px "Tajawal"', '700 40px "IBM Plex Sans Arabic"'].map(f => document.fonts.load(f).catch(() => {})));
  const out = libPagesOf(l).map(pg => { const cv = libDraw(l, pg); return { src: cv.toDataURL('image/png'), bg: pg.bg || 'plain' } });
  LIB.img.set(l.id, out); return out;
}
async function libItem(l, q) {   // one library question → a question of the bank (same shape as the AI and manual ones)
  const N = t => libN(l, t), text = N(q.q);
  if (q.tf != null) return { img: await drawQuestion(text, [], 'tf'), ans: q.tf ? 'A' : 'B', kind: 'tf', text, opts: null };
  const opts = (q.o || []).map(N), order = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]] }
  const sh = order.map(i => opts[i]), ans = 'ABCD'[order.indexOf(q.a || 0)];
  return { img: await drawQuestion(text, sh, 'mc'), ans, kind: 'mc', text, opts: sh };
}
async function libQs(l) {      // the lesson's questions become the teacher's own set «📚 <lesson>»; opened again, the same set is reused
  if (!ME.uid || !(l.qs || []).length) return 0;
  const [sets, bank] = await Promise.all([DB.get(BANK() + '/qsets').catch(() => null), DB.get(BANK() + '/qbank').catch(() => null)]);
  let sid = Object.keys(sets || {}).find(k => sets[k] && sets[k].lib === l.id);
  const has = sid && Object.values(bank || {}).some(q => q && q.set === sid);
  if (!sid) { sid = 's' + uid(); const rec = { name: ('📚 ' + libN(l, l.t)).slice(0, 40), o: Date.now(), lib: l.id }; await DB.set(`${BANK()}/qsets/${sid}`, rec); QZ.sets = { ...(QZ.sets || {}), [sid]: rec } }
  if (!has) {
    let o = Object.values(bank || {}).reduce((m, q) => Math.max(m, (q && q.o) || 0), 0);
    for (const q of l.qs) { const it = await libItem(l, q); await DB.set(`${BANK()}/qbank/${uid()}`, { ...it, o: ++o, lim: clampLim(QZ.lim), src: 'lib', set: sid }) }
  }
  QZ.cur = sid; ls.set('rb_qset', sid); return l.qs.length;
}
async function libStart(l, withQs) {
  if (!T.code || LIB.busy || PG.busy) return; LIB.busy = true; const t = setTimeout(() => toast(EN ? 'Preparing the lesson…' : 'جاري تجهيز الدرس…'), 400);
  try {
    const pages = await libRender(l), P = pagesMeta(), blank = lsBlank(), ids = pages.map(() => 'p' + uid());
    for (let i = 0; i < pages.length; i++) { const b = `sessions/${T.code}/pages/${ids[i]}`; await DB.set(b, { info: { bgType: pages[i].bg, imgT: null, at: DB.now(), sids: [] } }); await DB.set(b + '/bgImg', pages[i].src) }
    const nq = withQs ? await libQs(l).catch(e => { console.error(e); return -1 }) : 0;
    clearTimeout(t); LIB.busy = false;
    await goPage(ids[0], { order: blank ? ids : [...P.order, ...ids], save: !blank });
    const np = pages.length, pw = np === 1 ? 'صفحة واحدة' : np === 2 ? 'صفحتان' : `${arDigits(np)} صفحات`;
    toast(EN ? `📚 «${l.t}» is on the board: ${np} page${np > 1 ? 's' : ''}${nq > 0 ? `, ${nq} questions ready in Quiz` : ''}` : `📚 «${libN(l, l.t)}» على السبورة: ${pw}${nq > 0 ? `، و${arDigits(nq)} أسئلة جاهزة في زر الكويز` : ''}${nq < 0 ? '، وتعذّر حفظ الأسئلة' : ''}`, nq < 0);
  } catch (e) { console.error(e); clearTimeout(t); LIB.busy = false; toast(EN ? 'Could not open the lesson. Check the internet.' : 'تعذر فتح الدرس. تأكد من الإنترنت وحاول مرة ثانية', true) }
}
function libOpen() {
  ls.set('bp_lib_seen', '1'); const nb = $('#tLib'); nb && nb.classList.remove('isnew');
  modal(`<div class="libhd"><h3>📚 ${EN ? 'Lesson library' : 'مكتبة الدروس'}</h3><div class="grow"></div><input class="libsrch" type="search" placeholder="${EN ? 'Search…' : 'ابحث عن قالب أو درس…'}" aria-label="${EN ? 'Search' : 'بحث'}"><button class="btn" id="libMine" type="button">💾 ${EN ? 'My lessons' : 'دروسي المحفوظة'}</button>
      <div class="sub">${EN ? 'Mind maps and templates for any subject, and every lesson you save or make with AI shows here as soon as it is ready.' : 'خرائط ذهنية وقوالب لأي مادة، وكل درس تحفظه أو تجهّزه بالذكاء الاصطناعي بيظهر هنا أول بأول.'}</div></div>
    <div class="libchips" role="tablist"></div><div class="libgrid"><div class="libempty">${EN ? 'Loading…' : 'جاري التحميل…'}</div></div>
    <div class="libact"><button class="btn" data-close>${EN ? 'Close' : 'إغلاق'}</button></div>`, async (v, close) => {
    const dlg = v.querySelector('.dlg'); dlg.classList.add('libdlg');
    v.querySelector('#libMine').onclick = () => { close(); lsMenu() };
    let D; try { D = await libLoad() } catch (e) { console.error(e); v.querySelector('.libgrid').innerHTML = `<div class="libempty">${EN ? 'Could not load the library. Check the internet.' : 'تعذر تحميل المكتبة. تأكد من الإنترنت وافتحها مرة ثانية.'}</div>`; return }
    const chips = v.querySelector('.libchips'), grid = v.querySelector('.libgrid'), srch = v.querySelector('.libsrch');
    const MINE = { id: 'mine', n: EN ? 'My lessons' : 'دروسي', e: '💾', c: '#0d9488' }, subs = [{ id: 'all', n: EN ? 'All' : 'الكل', e: '✨' }, MINE, ...(D.cats || [])];
    if (!subs.some(c => c.id === LIB.sub)) LIB.sub = 'all';
    let mine = [];   // the teacher's own lessons (saved from a class or made with AI), newest first
    try { const all = ME.uid ? (await DB.get(lsKey()).catch(() => null)) || {} : {}; mine = Object.entries(all).filter(([, m]) => m && m.n).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)) } catch (e) { console.error(e) }
    const day = t => { try { return new Date(t).toLocaleDateString(EN ? 'en-GB' : 'ar-EG-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long' }) } catch (e) { return '' } };
    const mineCard = ([id, m]) => { const nq = m.ai && m.ai.qs ? m.ai.qs.length : 0, np = m.c || 0;
      return `<button class="libcard" data-m="${id}" type="button"><div class="cv" style="background:${libMix(MINE.c, '#ffffff', .84)}"><span class="tg" style="background:${MINE.c}">${EN ? 'Mine' : 'دروسي'}</span>${m.ai ? '✨' : '💾'}</div><div class="bd"><b>${esc(m.n)}</b><small>${m.ai ? (EN ? 'Made with AI' : 'جهّزته بالذكاء الاصطناعي') : (EN ? 'Saved from a class' : 'حفظته من حصة')}${m.at ? ` · ${day(m.at)}` : ''}</small><span class="mt">${EN ? `${np} page${np > 1 ? 's' : ''}${nq ? ` · ${nq} questions` : ''}` : `${np === 1 ? 'صفحة واحدة' : np === 2 ? 'صفحتان' : `${arDigits(np)} صفحات`}${nq ? ` · ${arDigits(nq)} أسئلة` : ''}`}</span></div></button>` };
    const meta = l => { const np = libPagesOf(l).length, nq = (l.qs || []).length; return EN ? `${np} page${np > 1 ? 's' : ''}${nq ? ` · ${nq} questions` : ''}` : `${np === 1 ? 'صفحة واحدة' : np === 2 ? 'صفحتان' : `${arDigits(np)} صفحات`}${nq ? ` · ${arDigits(nq)} أسئلة` : ''}` };
    const norm = s => String(s || '').toLowerCase().replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    const paint = () => {
      chips.innerHTML = subs.map(s => `<button class="libchip${LIB.sub === s.id ? ' on' : ''}" data-s="${s.id}" role="tab" aria-selected="${LIB.sub === s.id}">${s.e} ${esc(s.n)}</button>`).join('');
      const q = norm(LIB.q.trim()), list = LIB.sub === 'mine' ? [] : D.lessons.filter(l => (LIB.sub === 'all' || l.s === LIB.sub) && (!q || norm([l.t, l.d, l.g, libSub(l.s).n].join(' ')).includes(q)));
      const my = LIB.sub === 'all' || LIB.sub === 'mine' ? mine.filter(([, m]) => !q || norm(m.n).includes(q)) : [];
      const none = LIB.sub === 'mine' && !q ? `<div class="libempty">${!ME.uid ? (EN ? 'Sign in to see your lessons here.' : 'سجّل الدخول عشان تظهر دروسك هنا.') : (EN ? 'No lessons yet. Save the pages of a class, or make a lesson with AI, and it shows here.' : 'لسه مفيش دروس. احفظ صفحات حصة أو جهّز درس بالذكاء الاصطناعي، وهيظهر هنا على طول.')}</div>` : `<div class="libempty">${EN ? 'Nothing matches your search.' : 'مفيش حاجة بالاسم ده. جرّب كلمة تانية.'}</div>`;
      grid.innerHTML = my.length + list.length ? my.map(mineCard).join('') + list.map(l => { const S = libSub(l.s); return `<button class="libcard" data-l="${l.id}" type="button"${libAr(l) ? '' : ' dir="ltr"'}><div class="cv" style="background:${libMix(S.c, '#ffffff', .84)}"><span class="tg" style="background:${S.c}">${esc(S.n)}</span>${l.e}</div><div class="bd"><b>${esc(libN(l, l.t))}</b>${l.g ? `<small>${esc(libN(l, l.g))}</small>` : ''}<small>${esc(libN(l, l.d))}</small><span class="mt">${meta(l)}</span></div></button>` }).join('')
        : none;
      grid.querySelectorAll('[data-l]').forEach(b => b.onclick = () => detail(D.lessons.find(l => l.id === b.dataset.l)));
      grid.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = mine.find(([id]) => id === b.dataset.m); close(); m && lsOpen(m[0], m[1]) });
    };
    chips.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; LIB.sub = b.dataset.s; paint() };
    srch.value = LIB.q; srch.oninput = () => { LIB.q = srch.value; paint() };
    const detail = async l => {
      const S = libSub(l.s), N = t => libN(l, t), pgs = libPagesOf(l), blank = lsBlank(), hasQ = (l.qs || []).length;
      const ansOf = q => q.tf != null ? (q.tf ? (libAr(l) ? 'صح' : 'True') : (libAr(l) ? 'خطأ' : 'False')) : N(q.o[q.a || 0]);
      dlg.innerHTML = `<div class="libhd"><button class="btn" id="libBack" type="button">‹ ${EN ? 'Library' : 'المكتبة'}</button><div class="grow"></div><button class="btn icon" data-close title="${EN ? 'Close' : 'إغلاق'}" aria-label="${EN ? 'Close' : 'إغلاق'}">✕</button></div>
        <div class="libdet"><div class="ttl"${libAr(l) ? '' : ' dir="ltr"'}><span class="em" style="background:${libMix(S.c, '#ffffff', .84)}">${l.e}</span><div><b>${esc(N(l.t))}</b><small>${esc(N(libTag(l)))}</small></div></div>
        <p${libAr(l) ? '' : ' dir="ltr"'}>${esc(N(l.d))}</p>
        <h4>${EN ? 'Board pages' : 'صفحات السبورة'}</h4><div class="libthumbs">${pgs.map((p, i) => `<figure><div class="im ${p.bg === 'grid' ? 'grid' : p.bg === 'lines' ? 'lines' : ''}">…</div><figcaption>${EN ? 'Page' : 'صفحة'} ${arDigits(i + 1)}</figcaption></figure>`).join('')}</div>
        ${hasQ ? `<h4>${EN ? 'Quiz questions' : 'أسئلة الكويز'}</h4><ol class="libqs"${libAr(l) ? '' : ' dir="ltr"'}>${l.qs.map(q => `<li>${esc(N(q.q))}<small>✓ ${esc(ansOf(q))}</small></li>`).join('')}</ol>
        <label class="libopt"><input type="checkbox" id="libQ" checked> ${EN ? `Add the ${hasQ} questions to Quiz (as a set named «📚 ${esc(l.t)}»)` : `جهّز الـ${arDigits(hasQ)} أسئلة في الكويز (مجموعة باسم «📚 ${esc(N(l.t))}»)`}</label>` : ''}</div>
        <div class="libact"><span class="note">${blank ? (EN ? 'The pages open on your board now.' : 'الصفحات هتفتح على سبورتك دلوقتي.') : (EN ? 'Your current pages stay; the lesson is added after them.' : 'صفحاتك الحالية مش هتتمسح، الدرس هيتضاف بعدها.')}</span><button class="btn" id="libBack2" type="button">${EN ? 'Back' : 'رجوع'}</button><button class="btn pri" id="libGo" type="button">${blank ? (EN ? '▶ Start this lesson' : '▶ ابدأ الدرس') : (EN ? '+ Add to my class' : '+ أضف الدرس للحصة')}</button></div>`;
      dlg.querySelector('#libBack').onclick = dlg.querySelector('#libBack2').onclick = () => { close(); libOpen() };
      dlg.querySelector('#libGo').onclick = () => { const q = dlg.querySelector('#libQ'); close(); libStart(l, !q || q.checked) };
      try { const imgs = await libRender(l); dlg.querySelectorAll('.libthumbs .im').forEach((d, i) => { if (imgs[i]) d.innerHTML = `<img alt="${EN ? 'Page' : 'صفحة'} ${i + 1}" src="${imgs[i].src}">` }) } catch (e) { console.error(e) }
    };
    paint();
  });
}
"""


BTN = '<button class="btn" id="tLib" title="مكتبة الدروس الجاهزة: دروس وقوالب تبدأ بها حصتك في دقيقة"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5V5a2 2 0 0 1 2-2h13v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H19v-5"/><path d="M9 7h6M9 11h4"/></svg><span class="hide-md">الدروس</span></button>\n    '


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip().replace('\n', '') + "\n.sc .rn{border:0;")
    s = rep(s, "/* ======================= show to students: audio, video, links, PowerPoint ======================= */",
            JS + "\n/* ======================= show to students: audio, video, links, PowerPoint ======================= */")
    s = rep(s, '<button class="btn" id="tQuiz" title="كويز سريع">', BTN + '<button class="btn" id="tQuiz" title="كويز سريع">')
    s = rep(s, "$('#tQuiz').onclick = openBuilder;",
            "$('#tQuiz').onclick = openBuilder; $('#tLib').onclick = libOpen; $('#tLib').classList.toggle('isnew', !ls.get('bp_lib_seen'));")
    # «دروسي الجاهزة» gets a way back to the library
    s = rep(s, '<div class="row"><button class="btn pri" id="lsNew">💾 احفظ صفحات الحصة كدرس</button>',
            '<div class="row"><button class="btn" id="lsLib">📚 مكتبة الدروس</button><button class="btn pri" id="lsNew">💾 احفظ صفحات الحصة كدرس</button>')
    s = rep(s, "    v.querySelector('#lsNew').onclick = () => { close(); lsSave() };",
            "    v.querySelector('#lsNew').onclick = () => { close(); lsSave() };\n    v.querySelector('#lsLib').onclick = () => { close(); libOpen() };")
    return s

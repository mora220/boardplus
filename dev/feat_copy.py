"""Copy from the board with Ctrl+C: draw around any part with the lasso («تحديد حر»), then «📋 نسخ» or Ctrl+C.
The clipboard gets a picture of exactly that part (question image, writing, marks) and, when typed or converted text is
inside, that text too, so it pastes as text in a text box and as a picture in WhatsApp, Word or the question maker.
Delete is still in the same menu. Works on the teacher board and on a student's board in the correction view."""

JS = r"""
/* ---------- copy a lasso selection (Ctrl+C) ---------- */
function bdRegion(bd, P) {
  const cvs = Object.values(bd.L).map(l => l.cv).filter(c => c.width); if (!cvs.length) return null;
  const k = cvs[0].width / W; let [a, b, c, d] = polyBox(P); a = Math.max(0, a - 6); b = Math.max(0, b - 6); c = Math.min(W, c + 6); d = Math.min(H, d + 6);
  const w = Math.max(1, Math.round((c - a) * k)), h = Math.max(1, Math.round((d - b) * k)), out = document.createElement('canvas'); out.width = w; out.height = h;
  const x = out.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.save(); x.beginPath();
  for (let i = 0; i < P.length; i += 2) { const px = (P[i] - a) * k, py = (P[i + 1] - b) * k; i ? x.lineTo(px, py) : x.moveTo(px, py) }
  x.closePath(); x.clip(); cvs.forEach(cv => x.drawImage(cv, Math.round(a * k), Math.round(b * k), w, h, 0, 0, w, h)); x.restore();
  return out;
}
function selText(...maps) {
  const T2 = []; maps.forEach(m => m && m.forEach(v => { if (v && v.t === 'text') T2.push(v) }));
  T2.sort((p, q) => Math.abs(p.y - q.y) > 20 ? p.y - q.y : q.x - p.x);
  return T2.map(v => String(v.s || '').replace(/[‪-‮⁦-⁩]/g, '')).join('\n').trim();
}
async function copySel(bd, P, txt) {
  const cv = bdRegion(bd, P);
  try {
    if (!cv || !window.ClipboardItem) throw 0;
    const it = { 'image/png': new Promise(r => cv.toBlob(r, 'image/png')) }; if (txt) it['text/plain'] = new Blob([txt], { type: 'text/plain' });
    await navigator.clipboard.write([new ClipboardItem(it)]);
    toast(txt ? '📋 تم نسخ الجزء المحدد (صورة + نص). الصقه بـ Ctrl+V' : '📋 تم نسخ الجزء المحدد كصورة. الصقه بـ Ctrl+V');
  } catch (e) {
    if (txt) { try { await navigator.clipboard.writeText(txt); return toast('📋 تم نسخ النص') } catch (_) {} }
    toast('المتصفح منع النسخ. جرّب Chrome أو Edge', true);
  }
}
addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.code !== 'KeyC' || (e.target && /TEXTAREA|INPUT/.test(e.target.tagName)) || e.target.isContentEditable) return;
  const b = document.querySelector('.lmenu [data-copy]'); if (b) { e.preventDefault(); b.click() }
}, true);
"""


def apply(s, rep):
    s = rep(s, "/* ---- images ---- */\nfunction fileToJpeg(", JS + "\n/* ---- images ---- */\nfunction fileToJpeg(")
    # the menu: a title for the selection, a copy button that Ctrl+C presses
    s = rep(s, "m.innerHTML = '<b>احذف من داخل التحديد:</b>' + items.map((x, i) => `<button data-i=\"${i}\">${x[0]}</button>`).join('')",
            "m.innerHTML = '<b>الجزء المحدد:</b>' + items.map((x, i) => `<button data-i=\"${i}\"${x[2] ? ' data-copy title=\"Ctrl+C\"' : ''}>${x[0]}</button>`).join('')")
    # teacher board
    s = rep(s, "  if (!imgHit) { done(); return cut(false) }\n  lassoMenu(bd, P, [...(L.del.size ? [['✏️ كتابتي فقط (الصورة تبقى)', () => cut(false)]] : []), [L.del.size ? '🖼️ كتابتي + هذا الجزء من الصورة' : '🖼️ هذا الجزء من الصورة', () => cut(true)]], done);",
            "  const cp = ['📋 نسخ (Ctrl+C)', () => copySel(bd, P, selText(L.del)), 1];\n  if (!imgHit) return lassoMenu(bd, P, [cp, ['🗑️ حذف', () => cut(false)]], done);\n  lassoMenu(bd, P, [cp, ...(L.del.size ? [['🗑️ حذف كتابتي فقط (الصورة تبقى)', () => cut(false)]] : []), [L.del.size ? '🗑️ حذف كتابتي + هذا الجزء من الصورة' : '🗑️ حذف هذا الجزء من الصورة', () => cut(true)]], done);")
    # a student's board in the correction view
    s = rep(s, "function fLasso(P, done) {\n  done(); const s = T.st.get(T.focus); if (!s) return;\n  const A = lassoSplit(s.strokes, P), M = lassoSplit(s.marks, P);\n  if (!A.del.size && !M.del.size) return toast('ما في شيء داخل التحديد');\n",
            "function fLasso(P, done) {\n  const s = T.st.get(T.focus); if (!s) return done();\n  const A = lassoSplit(s.strokes, P), M = lassoSplit(s.marks, P);\n  if (!A.del.size && !M.del.size) { done(); return toast('ما في شيء داخل التحديد') }\n  lassoMenu(fBoard, P, [['📋 نسخ (Ctrl+C)', () => copySel(fBoard, P, selText(A.del, M.del)), 1], ['🗑️ حذف', () => fLassoDel(A, M)]], done);\n}\nfunction fLassoDel(A, M) {\n")
    s = rep(s, "lasso: 'قص حر: ارسم حول أي جزء لحذفه'", "lasso: 'تحديد حر: ارسم حول أي جزء لنسخه (Ctrl+C) أو حذفه'")
    return s

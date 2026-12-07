"""The handwriting pen («قلم الكتابة الذكي»): write with your hand (finger, pen or mouse) and, a moment after you stop,
the ink turns into typed text in the same place and size, as if typed on a keyboard: Arabic words, numbers and math
symbols. A small bar under the text offers the other readings (tap one to swap), «English» to read it as English,
and «✍️ أبقِ خط اليد» to undo the conversion. Undo/redo work on it as one step. Recognition goes through the site's
own server (/api/hw) to Google's handwriting service; nothing is stored."""

CSS = r"""
.tb [data-t="hw"]{--ic:#0f766e}
.hwbar{position:absolute;z-index:6;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:92%;background:var(--surface);border-radius:14px;padding:6px;box-shadow:0 12px 28px -12px rgba(0,0,0,.45),0 0 0 1px var(--line);direction:rtl;transform:translateY(6px)}
.hwbar button{border:0;border-radius:10px;padding:6px 12px;background:var(--surface-2,#f1f5f9);color:var(--ink);font:700 16px var(--f-body,inherit);cursor:pointer;white-space:nowrap}
.hwbar button.on{background:var(--accent);color:#fff}
.hwbar .k{background:none;color:var(--muted);font-size:13px}
.hwbusy{position:absolute;z-index:6;border:2px dashed #0f766e;border-radius:12px;pointer-events:none;animation:hwP 1s ease-in-out infinite}
@keyframes hwP{50%{opacity:.35}}
"""

ICON = '<symbol id="i-hw" viewBox="0 0 24 24"><path d="M3 21l3-.8 8.6-8.6-2.2-2.2L3.8 18 3 21z"/><path d="M12.6 9.6l2.2 2.2"/><path d="M14 4h7M17.5 4v7"/></symbol>'

BOARD = r"""
  // handwriting pen: ink → typed text
  hwAdd(id, s) { if (!this.hwg) this.hwg = { ids: [], c: s.c, w: s.w }; this.hwg.ids.push(id); clearTimeout(this.hwg.tm); this.hwg.tm = setTimeout(() => this.hwRun(), 1100) }
  async hwRun(lang, again) {
    const g = again || this.hwg; if (!again) this.hwg = null; if (!g) return;
    const strokes = g.ids.map(id => this.map.get(id)).filter(s => s && s.p && s.p.length >= 2); if (!strokes.length && !g.strokes) return;
    const ss = g.strokes || strokes; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    ss.forEach(s => { for (let i = 0; i < s.p.length; i += 2) { a = Math.min(a, s.p[i]); c = Math.max(c, s.p[i]); b = Math.min(b, s.p[i + 1]); d = Math.max(d, s.p[i + 1]) } });
    const bw = Math.max(20, c - a), bh = Math.max(20, d - b); let tt = 0;
    const ink = ss.map(s => { const X = [], Y = [], T = []; for (let i = 0; i < s.p.length; i += 2) { X.push(Math.round(s.p[i] - a)); Y.push(Math.round(s.p[i + 1] - b)); T.push(tt += 12) } tt += 120; return [X, Y, T] });
    const busy = document.createElement('div'); busy.className = 'hwbusy'; Object.assign(busy.style, { left: (a - 10) / W * 100 + '%', top: (b - 10) / H * 100 + '%', width: (bw + 20) / W * 100 + '%', height: (bh + 20) / H * 100 + '%' }); this.host.appendChild(busy);
    let cands = []; lang = lang || HW_LANG;
    try { const r = await fetch('/api/hw', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ w: Math.round(bw), h: Math.round(bh), ink, lang }) }); const j = await r.json(); cands = (j.c || []).filter(Boolean) } catch (e) {}
    busy.remove();
    if (!cands.length) { if (!again) toast('ما قدرت أقرأ الكتابة… اكتب أوضح شوية أو بحجم أكبر', true); return }
    cands = [...new Set(cands.map(x => (lang === 'ar' && typeof arDigits === 'function' ? arDigits(x) : x).trim()).filter(Boolean))].slice(0, 6);
    const keep = t => /[\u0621-\u064A]/.test(t) ? t : '\u202D' + t + '\u202C';             // numbers and symbols stay in the order they were written
    const z = Math.max(22, Math.min(220, Math.round(bh * .78))), mk = t0 => { const txt = keep(t0), cx = document.createElement('canvas').getContext('2d'); cx.font = `600 ${z}px "IBM Plex Sans Arabic", "Readex Pro", sans-serif`; const wd = Math.round(Math.max(cx.measureText(txt).width, 10)) + 6, ar = isAr(txt); return { t: 'text', x: Math.round(ar ? c - wd : a), y: Math.round(b + bh / 2 - z * .72), s: txt, c: g.c, z, wd } };
    if (again) { const s = mk(cands[0]); this.map.set(again.tid, s); this.mark(this.target); this.sink.write(again.tid, s); return this.hwBar(again, cands, s, lang) }
    // swap the ink for the text, as one undo step
    const tid = uid(), ts = mk(cands[0]), ids = g.ids.filter(id => this.map.has(id));
    ids.forEach(id => { this.map.delete(id); this.sink.remove(id) }); this.hist = this.hist.filter(h => !ids.includes(h));
    this.map.set(tid, ts); this.mark(this.target); this.sink.write(tid, ts);
    const ent = { tid, strokes, ids, undo: () => { this.map.delete(tid); this.sink.remove(tid); ids.forEach((id, i) => { this.map.set(id, strokes[i]); this.sink.write(id, strokes[i]) }); this.mark(this.target) }, redo: () => { ids.forEach(id => { this.map.delete(id); this.sink.remove(id) }); const s = this.map.get(tid) || ent.last || ts; this.map.set(tid, s); this.sink.write(tid, s); this.mark(this.target) } };
    this.record(ent); this.hwBar({ tid, strokes, ids, ent }, cands, ts, lang);
  }
  hwBar(g, cands, s, lang) {
    if (this.hwb) this.hwb.remove(); const el = document.createElement('div'); el.className = 'hwbar'; this.hwb = el;
    el.innerHTML = cands.map((t, i) => `<button type="button" data-i="${i}" class="${i ? '' : 'on'}">${/[\u0621-\u064A]/.test(t) ? esc(t) : `<bdo dir="ltr">${esc(t)}</bdo>`}</button>`).join('') + `<button type="button" class="k" data-l="${lang === 'en' ? 'ar' : 'en'}">${lang === 'en' ? 'عربي' : 'English'}</button><button type="button" class="k" data-keep>✍️ أبقِ خط اليد</button>`;
    Object.assign(el.style, { left: Math.max(0, s.x) / W * 100 + '%', top: Math.min(H - 60, s.y + s.z * 1.4) / H * 100 + '%' }); this.host.appendChild(el);
    const bye = () => { el.remove(); if (this.hwb === el) this.hwb = null }; let tm = setTimeout(bye, 6000);
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('click', e => {
      clearTimeout(tm); tm = setTimeout(bye, 6000); const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.i != null) { const cur = this.map.get(g.tid); if (!cur) return bye(); const txt = (/[\u0621-\u064A]/.test(cands[+b.dataset.i]) ? cands[+b.dataset.i] : '\u202D' + cands[+b.dataset.i] + '\u202C'), cx = document.createElement('canvas').getContext('2d'); cx.font = `600 ${cur.z}px "IBM Plex Sans Arabic", sans-serif`; const wd = Math.round(cx.measureText(txt).width) + 6, right = cur.x + cur.wd, ns = { ...cur, s: txt, wd, x: isAr(txt) ? right - wd : cur.x }; this.map.set(g.tid, ns); this.sink.write(g.tid, ns); this.mark(this.target); if (g.ent) g.ent.last = ns; el.querySelectorAll('[data-i]').forEach(x => x.classList.toggle('on', x === b)); return }
      if (b.dataset.l) { bye(); return this.hwRun(b.dataset.l, { tid: g.tid, strokes: g.strokes, ent: g.ent, ids: g.ids }) }
      if (b.dataset.keep != null) { bye(); if (g.ent) { g.ent.undo(); this.hist = this.hist.filter(h => h !== g.ent) } }
    });
  }
"""

JS = r"""
/* ======================= handwriting pen: language ======================= */
let HW_LANG = 'ar';
"""

WORKER = r"""/* ---------------- handwriting → text (the board's handwriting pen) ---------------- */
async function handwriting(req) {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const t = await req.text(); if (t.length > 200000) return json({ error: 'big' }, 413);
  let b; try { b = JSON.parse(t) } catch (e) { return json({ error: 'bad' }, 400) }
  const lang = ['ar', 'en', 'fr'].includes(b.lang) ? b.lang : 'ar', ink = Array.isArray(b.ink) ? b.ink.slice(0, 200) : [];
  if (!ink.length) return json({ c: [] });
  const body = { options: 'enable_pre_space', requests: [{ writing_guide: { writing_area_width: Math.max(1, +b.w || 400), writing_area_height: Math.max(1, +b.h || 200) }, ink, language: lang }] };
  try {
    const r = await fetch('https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json(); return json({ c: j && j[0] === 'SUCCESS' && j[1] && j[1][0] ? (j[1][0][1] || []).slice(0, 8) : [] });
  } catch (e) { return json({ c: [] }) }
}

/* ---------------- Worker entry ---------------- */"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, '    <symbol id="i-smart" viewBox="0 0 24 24">', '    ' + ICON + '\n    <symbol id="i-smart" viewBox="0 0 24 24">')
    s = rep(s, "tools: ['pen', 'cal', 'smart', 'hl', 'er', 'lasso', 'laser', 'text'],", "tools: ['pen', 'cal', 'smart', 'hw', 'hl', 'er', 'lasso', 'laser', 'text'],")
    s = rep(s, "tools: ['pen', 'cal', 'smart', 'hl', 'er', 'text', 'cut', 'lasso'], stamps: true,", "tools: ['pen', 'cal', 'smart', 'hw', 'hl', 'er', 'text', 'cut', 'lasso'], stamps: true,")
    s = rep(s, "tools: ['pen', 'cal', 'smart', 'hl', 'er', 'lasso', 'text'],", "tools: ['pen', 'cal', 'smart', 'hw', 'hl', 'er', 'lasso', 'text'],")
    s = rep(s, "const FREE_T = ['pen', 'cal', 'hl', 'smart'];", "const FREE_T = ['pen', 'cal', 'hl', 'smart', 'hw'];")
    s = rep(s, "const names = { pen: 'قلم', ", "const names = { pen: 'قلم', hw: 'قلم الكتابة الذكي: اكتب بخط يدك ويتحول لكلام مكتوب (عربي، أرقام، رموز)', ")
    s = rep(s, "    const shape = ['line', 'arrow', 'rect', 'ell'].includes(t.t), smart = t.t === 'smart';\n    const s = { t: smart ? 'pen' : t.t, c: t.c, w: t.w, p: shape ? [x, y, x, y] : [x, y] };\n    const id = uid(); this.cur = { id, s, shape, smart };",
            "    const shape = ['line', 'arrow', 'rect', 'ell'].includes(t.t), smart = t.t === 'smart', hw = t.t === 'hw'; if (hw && this.hwg) clearTimeout(this.hwg.tm); if (this.hwb) { this.hwb.remove(); this.hwb = null }\n    const s = { t: smart || hw ? 'pen' : t.t, c: t.c, w: hw ? Math.min(t.w, 6) : t.w, p: shape ? [x, y, x, y] : [x, y] };\n    const id = uid(); this.cur = { id, s, shape, smart, hw };")
    s = rep(s, "    let { id, s, smart } = this.cur; this.cur = null;", "    let { id, s, smart, hw } = this.cur; this.cur = null;")
    s = rep(s, "    this.sink.write(id, s); this.hist.push(id);\n    if (s.t === 'er' && this.onErase) this.onErase(s);",
            "    this.sink.write(id, s); this.hist.push(id); if (hw) this.hwAdd(id, s);\n    if (s.t === 'er' && this.onErase) this.onErase(s);")
    s = rep(s, "  commit(id, s) { this.map.set(id, s);", BOARD.strip('\n') + "\n  commit(id, s) { this.map.set(id, s);")
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s


def apply_worker(w):
    assert w.count("/* ---------------- Worker entry ---------------- */") == 1
    w = w.replace("/* ---------------- Worker entry ---------------- */", WORKER)
    a = "      if (url.pathname.startsWith('/api/voice/')) return await voice(req, url, env);\n"
    assert w.count(a) == 1
    return w.replace(a, a + "      if (url.pathname === '/api/hw') return await handwriting(req);\n")

"""Three fixes after a lesson:
1. «عرض للطلاب» is the teacher's presentation, not a free copy for every student:
   - PDF files are drawn page by page (pdf.js) on every screen — so they also appear on phones, where a PDF inside a
     frame stays blank — and only the teacher turns the pages (◀ ▶); the students follow.
   - PowerPoint: shown through Microsoft's viewer one slide at a time (wdSlideIndex); the teacher turns the slides
     with ‹ › (or the arrow keys) and every screen jumps to the same slide; neighbouring slides are preloaded; the
     number of slides is read from the file.
   - links: the teacher chooses «👀 عرض فقط» (the default: students see it but cannot click, scroll or open it) or
     «🎮 الطلاب يتفاعلون» (for a game or an activity they play themselves). Word/Excel are view-only.
2. Attendance, «دخول حر»: a student marked absent by mistake can be marked present again (his row stays, every
   cell of the free-entry table can be tapped).
3. Football: the score bug on every screen shows the real score at once (the goal animation follows), so the teacher's
   screen and the phones always show the same score."""

CSS = r"""
.showov .pdfv{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#334155;overflow:hidden}
.showov .pdfv canvas{background:#fff;box-shadow:0 12px 30px -10px rgba(0,0,0,.6);max-width:100%;max-height:100%}
.showov .pdfbar{position:absolute;bottom:10px;left:50%;translate:-50% 0;display:flex;align-items:center;gap:8px;background:rgba(15,23,42,.88);color:#fff;border-radius:99px;padding:5px 8px;font-weight:700;z-index:4}
.showov .pdfbar button{width:40px;height:34px;border-radius:99px;border:0;background:#fff;color:#0f172a;font:800 18px/1 inherit;cursor:pointer}
.showov .pdfbar button:disabled{opacity:.35}
.showov .pdfbar span{min-width:84px;text-align:center;font-size:13px}
.showov .pdfpg{position:absolute;top:8px;left:8px;background:rgba(15,23,42,.8);color:#fff;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:700;z-index:4}
.showov .shblock{position:absolute;inset:0;z-index:3;cursor:not-allowed}
.shmode{display:flex;gap:6px;flex-wrap:wrap}
.shmode button{flex:1;min-width:140px;border:1.5px solid var(--line);background:var(--surface);border-radius:12px;padding:8px 10px;font:700 13px inherit;color:var(--ink);cursor:pointer;text-align:start}
.shmode button small{display:block;font-weight:500;color:var(--muted)}
.shmode button.on{border-color:var(--accent);background:var(--accent-soft)}
"""

JS = r"""
/* ======================= PowerPoint: the teacher turns the slides, everyone sees the same one ======================= */
const isPpt = s => s && s.k === 'office' && /\.(pptx?|ppsx?)$/i.test(s.name || '');
function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  if (!window.__zipLoad) window.__zipLoad = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; sc.onload = () => ok(window.JSZip); sc.onerror = () => { window.__zipLoad = null; no(new Error('zip')) }; document.head.appendChild(sc) });
  return window.__zipLoad;
}
function officeView(box, s, isT) {
  const st = { cur: 0, want: s.page || 1, n: s.n || 0, pool: new Map() };
  box.innerHTML = `<div class="pdfv pptv"></div><div class="shblock" title="${isT ? 'استخدم الأسهم بالأسفل لتقليب الشرائح' : 'المعلم يعرض'}"></div>${isT ? '<div class="pdfbar"><button data-pg="-1" title="السابقة">›</button><span>…</span><button data-pg="1" title="التالية">‹</button></div>' : '<div class="pdfpg">…</div>'}`;
  const host = box.querySelector('.pptv'), lab = box.querySelector('.pdfbar span') || box.querySelector('.pdfpg');
  const frame = n => { let f = st.pool.get(n); if (f) return f;
    f = document.createElement('iframe'); f.src = s.src + '&wdSlideIndex=' + n; f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff;opacity:0;transition:opacity .25s';
    f.onload = () => { f._ok = true; if (n === st.cur) show() }; host.appendChild(f); st.pool.set(n, f);
    if (st.pool.size > 5) { const far = [...st.pool.keys()].sort((a, b) => Math.abs(b - st.cur) - Math.abs(a - st.cur))[0]; if (far !== n && far !== st.cur) { st.pool.get(far).remove(); st.pool.delete(far) } }
    return f };
  const show = () => { const f = st.pool.get(st.cur); if (!f || !f._ok) return; setTimeout(() => { if (st.pool.get(st.cur) !== f) return; st.pool.forEach((x, k) => { x.style.opacity = k === st.cur ? '1' : '0'; x.style.zIndex = k === st.cur ? '1' : '0' }) }, 900) };
  const label = () => { lab.textContent = `شريحة ${st.cur}${st.n ? ' / ' + st.n : ''}`; box.querySelectorAll('[data-pg]').forEach(b => { b.disabled = (+b.dataset.pg < 0 && st.cur <= 1) || (+b.dataset.pg > 0 && st.n && st.cur >= st.n) }) };
  const go = n => { n = Math.max(1, st.n ? Math.min(st.n, n) : n); if (n === st.cur) return; st.cur = n; label(); frame(n); show(); if (!st.n || n + 1 <= st.n) frame(n + 1); if (n > 1) frame(n - 1) };
  box.onclick = e => { const b = e.target.closest('[data-pg]'); if (!b || !isT) return; const n = Math.max(1, st.cur + +b.dataset.pg); if (st.n && n > st.n) return; go(n); DB.update(`sessions/${T.code}/show`, { page: n }) };
  if (isT) { st.key = e => { if (!box.isConnected) return document.removeEventListener('keydown', st.key); if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (e.key === 'ArrowLeft' || e.key === 'PageDown') box.querySelector('[data-pg="1"]').click(); if (e.key === 'ArrowRight' || e.key === 'PageUp') box.querySelector('[data-pg="-1"]').click() }; document.addEventListener('keydown', st.key);
    if (!st.n) { let file = ''; try { file = new URL(s.src).searchParams.get('src') || '' } catch (e) {}
      if (file) loadJSZip().then(Z => fetch(file).then(r => r.arrayBuffer()).then(b => Z.loadAsync(b))).then(z => { const n = Object.keys(z.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length; if (n) { st.n = n; label(); DB.update(`sessions/${T.code}/show`, { n }) } }).catch(() => {}) } }
  go(st.want);
  return { go: (p, n) => { if (n && n !== st.n) { st.n = n; label() } go(p || 1) } };
}
/* ======================= PDF on every screen, pages turned by the teacher ======================= */
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!window.__pdfLoad) window.__pdfLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.onload = () => { try { pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; ok(pdfjsLib) } catch (e) { no(e) } }; s.onerror = () => { window.__pdfLoad = null; no(new Error('pdf')) }; document.head.appendChild(s) });
  return window.__pdfLoad;
}
function pdfView(box, s, isT) {
  const st = { doc: null, cur: 0, want: s.page || 1, task: null, n: 0 };
  box.innerHTML = `<div class="pdfv"><canvas></canvas></div>${isT ? '<div class="pdfbar"><button data-pg="-1" title="السابقة">›</button><span>…</span><button data-pg="1" title="التالية">‹</button></div>' : '<div class="pdfpg">…</div>'}`;
  const cv = box.querySelector('canvas'), lab = box.querySelector('.pdfbar span') || box.querySelector('.pdfpg');
  const draw = async () => {
    if (!st.doc) return; const n = Math.max(1, Math.min(st.n, st.want)); st.cur = n; lab.textContent = `صفحة ${n} / ${st.n}`;
    box.querySelectorAll('[data-pg]').forEach(b => { b.disabled = (+b.dataset.pg < 0 && n <= 1) || (+b.dataset.pg > 0 && n >= st.n) });
    try { const pg = await st.doc.getPage(n), v1 = pg.getViewport({ scale: 1 }), r = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      const sc = Math.max(.1, Math.min((r.width - 16) / v1.width, (r.height - (isT ? 60 : 16)) / v1.height)), vp = pg.getViewport({ scale: sc * dpr });
      if (st.task) try { st.task.cancel() } catch (e) {}
      const off = document.createElement('canvas'); off.width = vp.width; off.height = vp.height;
      st.task = pg.render({ canvasContext: off.getContext('2d'), viewport: vp }); await st.task.promise;
      if (st.cur !== n) return; cv.width = off.width; cv.height = off.height; cv.getContext('2d').drawImage(off, 0, 0); cv.style.width = vp.width / dpr + 'px'; cv.style.height = vp.height / dpr + 'px';
    } catch (e) {}
  };
  box.onclick = e => { const b = e.target.closest('[data-pg]'); if (!b || !isT) return; const n = Math.max(1, Math.min(st.n, st.cur + +b.dataset.pg)); if (n === st.cur) return; st.want = n; draw(); DB.update(`sessions/${T.code}/show`, { page: n }) };
  if (isT) { st.key = e => { if (!box.isConnected) return document.removeEventListener('keydown', st.key); if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (e.key === 'ArrowLeft' || e.key === 'PageDown') box.querySelector('[data-pg="1"]').click(); if (e.key === 'ArrowRight' || e.key === 'PageUp') box.querySelector('[data-pg="-1"]').click() }; document.addEventListener('keydown', st.key) }
  const ro = new ResizeObserver(() => { if (st.doc) draw() }); ro.observe(box);
  loadPdfJs().then(lib => lib.getDocument({ url: s.src }).promise).then(doc => { st.doc = doc; st.n = doc.numPages; draw() })
    .catch(() => { box.innerHTML = `<iframe src="${esc(s.src)}"></iframe>` });
  return { go: p => { st.want = p || 1; if (st.want !== st.cur) draw() } };
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # --- presentation: the panel
    s = rep(s, "    ${s.k === 'web' || s.k === 'pdf' ? `<a href=\"${esc(s.src)}\" target=\"_blank\" rel=\"noopener\">↗ افتح</a>` : ''}",
            "    ${(s.k === 'web' && (isT || s.mode === 'free')) ? `<a href=\"${esc(s.src)}\" target=\"_blank\" rel=\"noopener\">↗ افتح</a>` : ''}${s.k === 'web' && !isT && s.mode !== 'free' ? '<small style=\"opacity:.75;white-space:nowrap\">👀 عرض من المعلم</small>' : ''}")
    s = rep(s, "    const same = cur && cur.src === s.src && cur.k === s.k; cur = s;\n    if (same) return sync(s);",
            "    const same = cur && cur.src === s.src && cur.k === s.k && (cur.mode || '') === (s.mode || ''); cur = s;\n    if (same) { if (ov._pdf) ov._pdf.go(s.page || 1, s.n); return sync(s) }")
    s = rep(s, "    ov.innerHTML = head(s) + `<div class=\"sb\">${body}</div>` + (isT && (s.k === 'audio' || s.k === 'video') ? '' : '');",
            "    if (s.k === 'pdf' || isPpt(s)) body = '';\n"
            "    ov.innerHTML = head(s) + `<div class=\"sb\">${body}${!isT && ((s.k === 'office' && !isPpt(s)) || (s.k === 'web' && s.mode !== 'free')) ? '<div class=\"shblock\" title=\"المعلم يعرض\"></div>' : ''}</div>`;\n"
            "    ov._pdf = s.k === 'pdf' ? pdfView(ov.querySelector('.sb'), s, isT) : isPpt(s) ? officeView(ov.querySelector('.sb'), s, isT) : null;")
    # --- presentation: the teacher chooses how a link is shown
    s = rep(s, "    <small class=\"muted\">رابط يوتيوب، صفحة ويب، ملف صوت أو فيديو، أو عرض Google Slides</small>",
            "    <small class=\"muted\">رابط يوتيوب، صفحة ويب، ملف صوت أو فيديو، أو عرض Google Slides</small>\n"
            "    <div class=\"shmode\" id=\"shMode\"><button type=\"button\" data-m=\"view\" class=\"on\">👀 عرض فقط<small>الطلاب يشاهدون ولا يتحكمون</small></button><button type=\"button\" data-m=\"free\">🎮 الطلاب يتفاعلون<small>للعبة أو نشاط يحلّونه بأنفسهم</small></button></div>")
    s = rep(s, "    const start = (k, src, name) => { DB.set(`sessions/${T.code}/show`, { k, src, name: String(name || '').slice(0, 120), open: true, playing: false, t: 0, at: DB.ts() }); close() };",
            "    let mode = 'view'; v.querySelector('#shMode').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; v.querySelectorAll('#shMode [data-m]').forEach(x => x.classList.toggle('on', x === b)) };\n"
            "    const start = (k, src, name, m) => { DB.set(`sessions/${T.code}/show`, { k, src, name: String(name || '').slice(0, 120), open: true, playing: false, t: 0, at: DB.ts(), page: 1, mode: m || 'view' }); close() };")
    s = rep(s, "      start(r.k, r.src, nm);\n", "      start(r.k, r.src, nm, r.k === 'web' ? mode : 'view');\n")
    # --- attendance: free entry, absent cells can be tapped back to present
    s = rep(s, "    if (cls === 'free') rs.forEach(r => pres(r).forEach((v, n) => names.add(n)));",
            "    if (cls === 'free') rs.forEach(r => { (r.s || []).forEach(x => names.add(x.n)); Object.keys(r.man || {}).forEach(n => names.add(n)) });")
    s = rep(s, "return cls !== 'free' ? { c: 'ab', v: 'غ', k: r.k, n } : { c: '', v: '—' } });",
            "return cls !== 'free' || (r.s || []).some(x => x.n === n) || (r.man && n in r.man) ? { c: 'ab', v: 'غ', k: r.k, n } : { c: '', v: '—', k: r.k, n } });")
    # --- football: the score shown is the real score
    s = rep(s, "  function scoreBug(pop) { const s = host.querySelector('#fbSc'); if (s) { s.innerHTML = `<b>${G.shown.r}</b><i>-</i><b>${G.shown.b}</b>`;",
            "  function scoreBug(pop) { const s = host.querySelector('#fbSc'); if (s) { s.innerHTML = `<b>${Math.max(G.shown.r, G.want.r)}</b><i>-</i><b>${Math.max(G.shown.b, G.want.b)}</b>`;")
    s = rep(s, "setGoals(gl) { ['r', 'b'].forEach(t => { const tie = (gl.tie || {})[t] || [];", "setGoals(gl) { setTimeout(() => scoreBug(false), 0); ['r', 'b'].forEach(t => { const tie = (gl.tie || {})[t] || [];")
    return s

# The teacher's review of the questions after a game (the hardest questions first) is shown on every student's
# screen, live: the same question, the same answer bars, the answer when he reveals it, and everything he writes
# on it, in the same place. It closes on the students' screens when he closes it.
# Sync: sessions/{code}/rqv = { id (game), i, W, H, lay {c, r, pd, od, ow}, opts (html), head (html), ink {strokeId: stroke} }.

CODE = r'''
/* ======================= the question review, live on the students' screens ======================= */
const RQV = { t: 0, ink: {}, pend: new Map(), sendT: 0, el: null, last: null };
function rqvLay(v) {   // the teacher's exact layout, so the students' copy can be rebuilt at the same size
  const b = v.querySelector('.rqb'), o = v.querySelector('.rqopts'), q = v.querySelector('.rqo'); if (!b || !o) return null; const cb = getComputedStyle(b), r = b.getBoundingClientRect();
  const pick = (el, ks) => { if (!el) return {}; const c = getComputedStyle(el), x = {}; ks.forEach(k => x[k] = c[k]); return x };
  return { W: Math.round(r.width), H: Math.round(r.height), lay: { c: cb.gridTemplateColumns, r: cb.gridTemplateRows, pd: cb.padding, g: cb.gap, o: pick(o, ['display', 'flexDirection', 'flexWrap', 'gridTemplateColumns', 'gap', 'justifyContent']), q: pick(q, ['display', 'gridTemplateColumns', 'padding', 'gap', 'textAlign', 'flex', 'minWidth', 'fontSize']) } };
}
function rqvPub(v, i, extra) {
  if (ROLE !== 't' || !T.code || T.watch || !RACE.sq) return; const L = rqvLay(v); if (!L || !L.W) return;
  const head = v.querySelector('.rqh b') ? v.querySelector('.rqh b').outerHTML : '';
  const d = { id: RACE.sq.id, i, ...L, opts: v.querySelector('.rqopts').innerHTML, head, at: DB.ts(), ...(extra || {}) };
  (extra && extra.ink ? DB.set(`sessions/${T.code}/rqv`, d) : DB.update(`sessions/${T.code}/rqv`, d)).catch(() => {});   // a plain update keeps the writing
}
function rqvInk(id, s) {   // one stroke (or its removal; id null = clear all)
  if (ROLE !== 't' || !T.code || T.watch) return;
  if (id === null) { RQV.pend.clear(); DB.set(`sessions/${T.code}/rqv/ink`, null).catch(() => {}); return }
  RQV.pend.set(id, s ? { ...s, p: s.p.slice() } : null);
  if (!RQV.sendT) RQV.sendT = setTimeout(() => { RQV.sendT = 0; const up = {}; RQV.pend.forEach((v, k) => up[k] = v); RQV.pend.clear(); DB.update(`sessions/${T.code}/rqv/ink`, up).catch(() => {}) }, 90);
}
function rqvOff() { if (ROLE === 't' && T.code && !T.watch) DB.remove(`sessions/${T.code}/rqv`).catch(() => {}) }
/* the student */
function rqvShow(d) {
  RQV.last = d; const host = document.body, sq = RACE.sq;
  if (!d || !sq || d.id !== sq.id || !host) { if (RQV.el) { RQV.el.remove(); RQV.el = null } return }
  if (typeof FP !== 'undefined' && FP.on) fpClose();   // the teacher's explanation comes before free play
  let el = RQV.el; if (!el || !el.isConnected) {
    el = RQV.el = document.createElement('div'); el.className = 'rqv-s';
    el.innerHTML = `<div class="rqv-top"><span class="rqv-live">📡 المعلم بيشرح</span><span class="rqv-h"></span></div><div class="rqv-fit"><div class="rqv-m"><div class="rqb"><div class="rqimg"><img alt=""></div><div class="rqopts"></div><canvas class="rqcv rqv-cv"></canvas></div></div></div>`;
    host.appendChild(el); new ResizeObserver(() => rqvFit()).observe(el.querySelector('.rqv-fit'));
  }
  const m = el.querySelector('.rqv-m'), b = el.querySelector('.rqb'), o = el.querySelector('.rqopts');
  m.style.width = d.W + 'px'; m.style.height = d.H + 'px';
  const L = d.lay || {}; Object.assign(b.style, { gridTemplateColumns: L.c || '', gridTemplateRows: L.r || '', padding: L.pd || '', gap: L.g || '', height: '100%' }); Object.assign(o.style, L.o || {});
  el.querySelector('.rqv-h').innerHTML = d.head || ''; o.innerHTML = d.opts || ''; o.querySelectorAll('.rqo').forEach(x => Object.assign(x.style, L.q || {}));
  if (el.dataset.i !== String(d.i)) { el.dataset.i = String(d.i); const im = el.querySelector('img'); im.removeAttribute('src'); DB.get(`sessions/${S.code}/sqi/${d.i}`).catch(() => null).then(src => { if (src && RQV.el === el && el.dataset.i === String(d.i)) im.src = src }) }
  rqvFit(); rqvDraw();
}
function rqvFit() { const el = RQV.el, d = RQV.last; if (!el || !d) return; const f = el.querySelector('.rqv-fit'), r = f.getBoundingClientRect(), s = Math.min(r.width / d.W, r.height / d.H) || 1; const m = el.querySelector('.rqv-m'); m.style.transform = `scale(${s})`; m.style.left = ((r.width - d.W * s) / 2) + 'px'; m.style.top = ((r.height - d.H * s) / 2) + 'px'; rqvDraw() }
function rqvDraw() {
  const el = RQV.el, d = RQV.last; if (!el || !d) return; const cv = el.querySelector('.rqv-cv'), q = Math.min(3, (devicePixelRatio || 1) * (el.querySelector('.rqv-fit').getBoundingClientRect().width / d.W || 1) + .5);
  const w = Math.round(d.W * q), h = Math.round(d.H * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
  const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); Object.keys(d.ink || {}).sort().forEach(k => { try { drawStroke(x, d.ink[k], q) } catch (e) {} });
}
'''

CSS = r'''
/* ---------- the question review on the students' screens ---------- */
.rqv-s{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;background:#fbfcff;color:#16233d;direction:rtl}
.rqv-top{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#eef2ff;border-bottom:1px solid #dbe2f3;font-size:15px}
.rqv-live{background:#ef4444;color:#fff;font-weight:800;padding:4px 12px;border-radius:99px;animation:rqvP 1.6s ease-in-out infinite}@keyframes rqvP{50%{opacity:.75}}
.rqv-fit{position:relative;flex:1;min-height:0;overflow:hidden}
.rqv-m{position:absolute;transform-origin:0 0}
.rqv-m .rqb{display:grid;box-sizing:border-box}
.rqv-m .rqv-cv{pointer-events:none;cursor:default}
.rq-live{background:#ef4444;color:#fff;font-weight:800;font-size:12.5px;padding:3px 10px;border-radius:99px;margin-inline-start:6px;white-space:nowrap}
'''


def apply(s, r1):
    s = r1(s, "async function rqOpen(i, order) {", CODE.strip() + "\nasync function rqOpen(i, order) {")
    # inkPad reports every change of the writing
    s = r1(s, "function inkPad(box, map) {", "function inkPad(box, map, onInk) {")
    s = r1(s, "    cur = { id, s: { t: P.t, c: P.c, w: (P.t === 'er' ? 16 : 4) * P.k, p: pt(e) } }; map.set(id, cur.s); paint() });",
           "    cur = { id, s: { t: P.t, c: P.c, w: (P.t === 'er' ? 16 : 4) * P.k, p: pt(e) } }; map.set(id, cur.s); paint(); onInk && onInk(id, cur.s) });")
    s = r1(s, "(e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => cur.s.p.push(...pt(ev))); paint() });",
           "(e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => cur.s.p.push(...pt(ev))); paint(); onInk && onInk(cur.id, cur.s) });")
    s = r1(s, "['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { if (cur) { hist.push(cur.id); cur = null } }));",
           "['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { if (cur) { onInk && onInk(cur.id, cur.s); hist.push(cur.id); cur = null } }));")
    s = r1(s, "else if (b.dataset.pa === 'undo') { const id = hist.pop(); if (id) { map.delete(id); paint() } } else if (b.dataset.pa === 'clear') { map.clear(); hist.length = 0; paint() }",
           "else if (b.dataset.pa === 'undo') { const id = hist.pop(); if (id) { map.delete(id); paint(); onInk && onInk(id, null) } } else if (b.dataset.pa === 'clear') { map.clear(); hist.length = 0; paint(); onInk && onInk(null) }")
    # the teacher's review publishes itself
    s = r1(s, "  const k = sq.id + ':' + i; if (!RQ.ink.has(k)) RQ.ink.set(k, new Map()); v._pad = inkPad(v.querySelector('.rqb'), RQ.ink.get(k));\n  v._upd = () => { v.querySelector('.rqh').innerHTML = head(); v.querySelector('.rqopts').innerHTML = opts() };",
           """  const k = sq.id + ':' + i; if (!RQ.ink.has(k)) RQ.ink.set(k, new Map()); v._pad = inkPad(v.querySelector('.rqb'), RQ.ink.get(k), rqvInk);
  v._upd = () => { v.querySelector('.rqh').innerHTML = head(); v.querySelector('.rqopts').innerHTML = opts(); rqvPub(v, i) };
  { const ink = {}; RQ.ink.get(k).forEach((s, id) => ink[id] = s); requestAnimationFrame(() => rqvPub(v, i, { ink })); let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (v.isConnected) rqvPub(v, i, { ink: Object.fromEntries(RQ.ink.get(k)) }) }, 250) }); ro.observe(v.querySelector('.rqb')); v._ro = ro }""")
    s = r1(s, "    if (a === 'x') { v._pad.stop(); v.remove(); RACE.rv = null }", "    if (a === 'x') { v._pad.stop(); v._ro && v._ro.disconnect(); v.remove(); RACE.rv = null; rqvOff() }")
    s = r1(s, "    return `<b>📐 السؤال ${i + 1} من ${sq.n}</b>", "    return `<b>📐 السؤال ${i + 1} من ${sq.n}</b><span class=\"rq-live\" title=\"الطلاب شايفين السؤال والكتابة عليه\">📡 معروض للطلاب</span>")
    # the students listen
    s = r1(s, "  S.unsubs.push(DB.onValue(b + '/pick', pickedMe));", "  S.unsubs.push(DB.onValue(b + '/pick', pickedMe));\n  S.unsubs.push(DB.onValue(b + '/rqv', v => { try { rqvShow(v) } catch (e) { console.error(e) } }));")
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    s = r1(s, "  const b = `sessions/${T.code}`; RACE.open = false; raceEl('raceT').hidden = true;", "  const b = `sessions/${T.code}`; RACE.open = false; raceEl('raceT').hidden = true; DB.remove(`${b}/rqv`).catch(() => {});")
    return s

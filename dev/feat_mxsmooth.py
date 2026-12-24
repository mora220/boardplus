# Dec 24 2026: smooth math tools.
#  - while a tool is being dragged the board is not repainted: what lies under it and over it is kept as two pictures
#    (MXLIFT, in mx-smooth.js), so a drag costs the same on an empty board and on a full one, and writing over it stays put
#  - a change that arrives from someone else (teacher -> students, student -> teacher) glides instead of jumping (MX.tween)
#  - the tool scripts load side by side, and are fetched quietly ahead of time for the teacher
#  - the handles follow the board's own drawing (MX.afterDraw) instead of a slow timer

def apply(s, r1):
    s = r1(s, "function paintMap(ctx, map, k) { if (!map) return; const hid = window.MXHIDE;",
              "function paintMap(ctx, map, k) { if (!map) return; const lf = window.MXLIFT && MXLIFT.get(map); if (lf && lf.paint(ctx, map, k)) return; const hid = ctx.canvas.classList.contains('lyr') && window.MXHIDE;")       # exports and thumbnails draw everything
    s = r1(s, "    change: (k, v) => { if (!ACTIVE.has(k)) map.set(k, v); onChange('change', k) },",
              "    change: (k, v) => { if (!ACTIVE.has(k)) { const old = map.get(k); map.set(k, v); if (glide && v && v.t === 'mx' && old && window.MX && MX.tween && MX.tween(map, k, old, v, glide)) return onChange('tween', k) } onChange('change', k) },")
    s = r1(s, "function syncMap(path, map, onChange, isTeacherOwn) {", "function syncMap(path, map, onChange, glide) {")
    s = r1(s, "syncMap(b + '/tStrokes', S.tMap, () => S.board.mark('t'))", "syncMap(b + '/tStrokes', S.tMap, () => S.board.mark('t'), () => S.board && S.board.mark('t'))")
    s = r1(s, "syncMap(`${b}/sb/${sid}`, s.strokes, () => { queueThumb(sid); if (T.focus === sid) fBoard.mark('s') })",
              "syncMap(`${b}/sb/${sid}`, s.strokes, () => { queueThumb(sid); if (T.focus === sid) fBoard.mark('s') }, () => { if (T.focus !== sid) return false; fBoard.mark('s') })")
    s = r1(s, "else paintMap(l.ctx, l.data, this.k);\n    }", "else { paintMap(l.ctx, l.data, this.k); if (n === this.target && window.MX && MX.afterDraw) MX.afterDraw() }\n    }")
    s = r1(s, "s.src = src; s.onload = ok; s.onerror = no; document.body.appendChild(s) });",
              "s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.body.appendChild(s) });   // side by side, run in order")
    a = s.index("  MXL.p = ['expr', 'fm',"); b = s.index(".reduce((p, n) => p.then(() => one(`math/mx-${n}.js?v=${MXV}`)), css)", a)
    names = s[a + len("  MXL.p = "):b]
    s = s[:a] + "  MXL.p = Promise.all([css].concat(MXN.map(n => one(`math/mx-${n}.js?v=${MXV}`))))" + s[b + len(".reduce((p, n) => p.then(() => one(`math/mx-${n}.js?v=${MXV}`)), css)"):]
    s = r1(s, "function mxLoad() {", "const MXN = " + names + ";\n"
              "function mxAhead() { if (MXL.p || MXL.ah) return; MXL.ah = 1; MXN.map(n => `math/mx-${n}.js?v=${MXV}`).concat('math/mx.css?v=' + MXV).forEach(u => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l) }) }\n"
              "setTimeout(function look() { try { if (ROLE === 't' && T.code) return mxAhead() } catch (e) {} setTimeout(look, 15000) }, 9000);\n"
              "function mxLoad() {")
    return s

"""Edit typed text after it is on the board: with the text tool («كتابة نص») tap any text to change a word or a letter,
and the handwriting pen's bar gets «✏️ تعديل» to fix what the pen read. The edit is one undo step; clearing all the
text and leaving deletes it. Teacher correction marks (f:'h') are not editable this way."""


def apply(s, rep):
    s = rep(s, "  openText(x, y, t) {", "  textAt(x, y) {\n    const all = [...this.map.entries()];\n    for (let i = all.length - 1; i >= 0; i--) { const [id, v] = all[i]; if (!v || v.t !== 'text' || v.f) continue; const z = v.z || 40, ln = String(v.s || '').split('\\n'), w = v.wd || Math.max(...ln.map(l => l.length)) * z * .6; if (x >= v.x - 8 && x <= v.x + w + 8 && y >= v.y - 6 && y <= v.y + ln.length * z * 1.3 + 10) return { id, s: v } }\n    return null;\n  }\n  editText(id) { const v = this.map.get(id); if (v && v.t === 'text') this.openText(v.x, v.y, { c: v.c, z: v.z || 40 }, { id, s: v }) }\n  openText(x, y, t, ed) {")
    s = rep(s, "    this.host.appendChild(ta); this.txt = ta; setTimeout(() => ta.focus(), 0);",
            "    if (ed) { ta.value = String(ed.s.s || '').replace(/[\\u202A-\\u202E]/g, ''); this.map.delete(ed.id); this.mark(this.target); const dr = () => { const ar = /[\u0621-\u064A]/.test(ta.value); ta.setAttribute('dir', ar ? 'rtl' : 'ltr'); ta.style.unicodeBidi = ar ? '' : 'bidi-override' }; dr(); ta.addEventListener('input', dr) }\n    this.host.appendChild(ta); this.txt = ta; setTimeout(() => { ta.focus(); if (ed) { const n = ta.value.length; ta.setSelectionRange(n, n) } }, 0);")
    s = rep(s, "      if (ok && v) this.commit(uid(), { t: 'text', x, y, s: v, c: t.c, z, wd });",
            "      if (ed) {\n        const old = ed.s, lro = /\\u202D/.test(old.s || '') && !/[\\u0621-\\u064A]/.test(v), sv = lro ? '\\u202D' + v + '\\u202C' : v;\n        if (!ok || sv === old.s) { this.map.set(ed.id, old); this.mark(this.target); return }\n        const ns = v ? { ...old, s: sv, wd } : null, put = o => { if (o) { this.map.set(ed.id, o); this.sink.write(ed.id, o) } else { this.map.delete(ed.id); this.sink.remove(ed.id) } this.mark(this.target) };\n        put(ns); this.record({ undo: () => put(old), redo: () => put(ns) }); return;\n      }\n      if (ok && v) this.commit(uid(), { t: 'text', x, y, s: v, c: t.c, z, wd });")
    s = rep(s, "    if (t.t === 'text') { e.preventDefault(); return this.openText(x, y, t) }",
            "    if (t.t === 'text') { e.preventDefault(); const hv = this.textAt(x, y); return hv ? this.editText(hv.id) : this.openText(x, y, t) }")
    s = rep(s, "<button type=\"button\" class=\"k\" data-keep>✍️ أبقِ خط اليد</button>`;",
            "<button type=\"button\" class=\"k\" data-ed>✏️ تعديل</button><button type=\"button\" class=\"k\" data-keep>✍️ أبقِ خط اليد</button>`;")
    s = rep(s, "      if (b.dataset.keep != null) { bye();",
            "      if (b.dataset.ed != null) { bye(); return this.editText(g.tid) }\n      if (b.dataset.keep != null) { bye();")
    s = rep(s, "text: 'كتابة نص'", "text: 'كتابة نص (اضغط على أي كتابة لتعديلها)'")
    s = rep(s, r"ctx.fillText((ar ? '\u2067' : '\u2066') + ln + '\u2069',", r"ctx.fillText((ar ? '\u2067' : '\u2066') + mathLTR(ln) + '\u2069',")
    s = rep(s, "/* ======================= STUDENT ======================= */", MATH + "\n/* ======================= STUDENT ======================= */")
    return s


# a line that mixes Arabic words with math («س = ١٢+٣٠») keeps the math in the order it was written (left to right)
MATH = r"""const MATH_RUN = /[0-9\u0660-\u0669(][0-9\u0660-\u0669\s+\-\u2212\u00d7\u00f7=*/().,\u066b%<>\u2264\u2265]*[0-9\u0660-\u0669)]/g;
const mathLTR = ln => /[\u0621-\u064a]/.test(ln) ? ln.replace(MATH_RUN, m => /[+\-\u2212\u00d7\u00f7=*/<>\u2264\u2265%]/.test(m) ? '\u2066\u202d' + m.trim() + '\u202c\u2069' + (/\s$/.test(m) ? ' ' : '') : m).replace(/^/, '') : ln;
"""

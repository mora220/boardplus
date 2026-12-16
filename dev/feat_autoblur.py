"""Hiding the students' boards follows the timer, like locking them (Dec 2026):
when the teacher starts a timer the thumbnails are hidden (so nothing shows on a shared screen while the class
solves), and after the last correction, when the boards open again for the students, they show again.
The hide button still works by hand at any time."""


def apply(s, rep):
    s = rep(s, "  const setBlur = on => { document.body.classList.toggle('blurthumbs', on);",
            "  const setBlur = window.tSetBlur = on => { document.body.classList.toggle('blurthumbs', on);")
    s = rep(s, "    if (!m) return; T.meta = m;\n    if (!m.locked) { AU.first = null; AU.seen = new Set() }",
            "    if (!m) return; const te0 = T.metaTE; T.metaTE = +m.timerEnd || 0; T.meta = m;\n"
            "    if (te0 !== undefined && T.metaTE && T.metaTE !== te0 && T.metaTE > DB.now() && window.tSetBlur && !document.body.classList.contains('blurthumbs')) { tSetBlur(true); toast(EN ? 'Timer started: the boards are hidden until the corrections are done' : 'بدأ التايمر: السبورات اتخفت لحد ما تخلص التصحيح') }\n"
            "    if (!m.locked) { AU.first = null; AU.seen = new Set() }")
    s = rep(s, "    AU.first = null; AU.seen = new Set(); DB.update(`sessions/${T.code}/meta`, { locked: false });\n",
            "    AU.first = null; AU.seen = new Set(); DB.update(`sessions/${T.code}/meta`, { locked: false }); if (window.tSetBlur) tSetBlur(false);\n")
    s = rep(s, "'رجعت لأول سبورة صححتها، فتم فتح السبورات للطلاب ✓'", "'رجعت لأول سبورة صححتها، فتم فتح السبورات للطلاب وإظهارها ✓'")
    return s

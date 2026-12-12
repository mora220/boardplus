"""Student counter = every join to a class board. The old «إجمالي الطلاب» summed the names saved in teachers' class
lists, so it stopped growing once the classes were set up. Now each student who enters a live class counts (once per
class session, on the teacher's screen, so a refresh doesn't count twice; the same class tomorrow counts again).
The total starts from the old number, so nothing drops. Admin dashboard also gets «طالب اليوم».
Also fixes the admin dashboard list being squeezed to nothing under the live-class cards."""

CSS = r"""
.dlg .tlist,.dlg .alive,.dlg .afilt,.dlg .astats{flex-shrink:0}
.dlg .astats{grid-template-columns:repeat(5,1fr)}
@media(max-width:560px){.dlg .astats{grid-template-columns:repeat(3,1fr)}}
"""

JS = r"""
/* ---------- count every student who joins a class ---------- */
const JC = { q: 0, tm: 0 };
function joinCount(sid) {
  if (ROLE !== 't' || !T.code || T.watch || String(sid).startsWith('demo')) return;
  const k = 'bp_j_' + T.code; let seen; try { seen = JSON.parse(ls.get(k) || '[]') } catch (e) { seen = [] }
  if (seen.includes(sid)) return; seen.push(sid); ls.set(k, JSON.stringify(seen.slice(-600)));
  JC.q++; clearTimeout(JC.tm);
  JC.tm = setTimeout(() => { const n = JC.q; JC.q = 0; if (n && RT.api) RT.api('joins', { n }).catch(() => { JC.q += n }) }, 4000);
}
"""


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip() + "\n.sc .rn{border:0;")
    s = rep(s, "/* ---- images ---- */\nfunction fileToJpeg(", JS + "\n/* ---- images ---- */\nfunction fileToJpeg(")
    s = rep(s, "T.st.set(sid, s); cardMarks(s);", "T.st.set(sid, s); cardMarks(s); joinCount(sid);")
    s = rep(s, "[Object.values(list).reduce((n, t) => n + (+(t && t.students) || 0), 0), 'إجمالي الطلاب'], [(stats.days || {})[day] || 0, 'حصة اليوم']",
            "[stats.joins != null ? stats.joins : Object.values(list).reduce((n, t) => n + (+(t && t.students) || 0), 0), 'إجمالي الطلاب'], [(stats.days || {})[day] || 0, 'حصة اليوم'], [(stats.jdays || {})[day] || 0, 'طالب اليوم']")
    s = rep(s, "t.sessions || 0, t.students || 0,", "t.sessions || 0, t.joins != null ? t.joins : (t.students || 0),")
    return s

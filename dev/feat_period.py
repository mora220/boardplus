"""Period number with the class: when the teacher picks the class for a lesson he also picks which period it is
(1st to 8th). It is kept with the lesson (sessions/<code>/per), shown beside the class name in the header, written
into the attendance record, shown in the teacher's attendance report, and on the school's absence page.
Unlike the class, the period can still be corrected after students join."""

CSS = r"""
.perpick{display:flex;flex-direction:column;gap:6px;margin:4px 0 2px}
.perpick>b{font-size:15px}
.perpick .pers{display:flex;gap:5px}
.perpick .pers button{min-width:38px;flex:1 1 0;max-width:52px;height:40px;border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);font:800 16px var(--f-display,inherit);cursor:pointer}
.perpick .pers button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.perpick small{color:var(--muted)}
.att th .pno{display:inline-block;margin-top:2px;background:var(--accent);color:#fff;border-radius:99px;padding:0 7px;font-size:11px}
"""

JS = r"""
/* ======================= period number ======================= */
const PER_N = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة'];
const perName = n => EN ? `Period ${n}` : `الحصة ${PER_N[n - 1] || n}`;
const perPickHTML = cur => `<div class="perpick"><b>🔢 ${EN ? 'Which period?' : 'رقم الحصة في الجدول'}</b><div class="pers" id="perP">${PER_N.map((_, i) => `<button type="button" data-per="${i + 1}" class="${cur === i + 1 ? 'on' : ''}" title="${perName(i + 1)}">${i + 1}</button>`).join('')}</div>
  <small>${EN ? 'Shown with the class in the attendance and on the school link.' : 'يظهر مع الفصل في كشف الحضور وفي رابط الإدارة.'}</small></div>`;
function perBind(v, get, set) {
  const box = v.querySelector('#perP'); if (!box) return;
  box.onclick = e => { const b = e.target.closest('[data-per]'); if (!b) return; const n = +b.dataset.per; set(get() === n ? 0 : n); box.querySelectorAll('[data-per]').forEach(x => x.classList.toggle('on', +x.dataset.per === get())) };
}
async function savePer(n) { if (!T.code) return; n = +n || 0; if (n === (+T.per || 0)) return; if (n) await DB.set(`sessions/${T.code}/per`, n); else await DB.remove(`sessions/${T.code}/per`) }
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # the lesson keeps its period; the header chip shows it with the class
    s = rep(s, "  T.unsubs.push(DB.onValue(b + '/clist', v => { T.clist = v || null; renderClsChip(); attSync() }));",
            "  T.unsubs.push(DB.onValue(b + '/clist', v => { T.clist = v || null; renderClsChip(); attSync() }));\n  T.unsubs.push(DB.onValue(b + '/per', v => { T.per = +v || 0; renderClsChip(); attSync() }));")
    s = rep(s, "  b.classList.toggle('on', !!c); $('#tClsName').textContent = c ? `👥 ${c.name || 'الفصل'}` : '✍️ دخول حر';",
            "  b.classList.toggle('on', !!c); $('#tClsName').textContent = (c ? `👥 ${c.name || 'الفصل'}` : '✍️ دخول حر') + (T.per ? ` · ${EN ? 'P' : 'ح'}${T.per}` : '');")
    # the class window: pick the period too (still changeable after students join)
    s = rep(s, """    <div class="row"><button class="btn" id="clsAdd">＋ إضافة فصل</button><span class="grow"></span><button class="btn" data-close>إلغاء</button><button class="btn pri" id="clsOk">تأكيد</button></div>`, (v, close) => {""",
            """    ${perPickHTML(+T.per || 0)}
    <div class="row"><button class="btn" id="clsAdd">＋ إضافة فصل</button><span class="grow"></span><button class="btn" data-close>إلغاء</button><button class="btn pri" id="clsOk">تأكيد</button></div>`, (v, close) => {
    let per = +T.per || 0; perBind(v, () => per, n => { per = n });""")
    s = rep(s, "    v.querySelector('#clsOk').onclick = async () => { close(); await applyClass(pick, all) };",
            "    v.querySelector('#clsOk').onclick = async () => { close(); await savePer(per); await applyClass(pick, all) };")
    # the attendance record and the teacher's report
    s = rep(s, "  const rec = { d: ATT.start, code: T.code, cls: cl, s: [...by].map(([n, p]) => ({ n, p })), man: ATT.man || null };",
            "  const rec = { d: ATT.start, code: T.code, cls: cl, per: +T.per || null, s: [...by].map(([n, p]) => ({ n, p })), man: ATT.man || null };")
    s = rep(s, '<th>${fmtD(r.d)}<br><small>${fmtT(r.d)}</small>', '<th>${fmtD(r.d)}<br><small>${fmtT(r.d)}</small>${r.per ? `<br><span class="pno">${EN ? \'P\' : \'ح\'}${r.per}</span>` : \'\'}')
    s = rep(s, "...rs.map(r => fmtD(r.d) + ' ' + fmtT(r.d))", "...rs.map(r => fmtD(r.d) + ' ' + fmtT(r.d) + (r.per ? ' ح' + r.per : ''))")
    return s

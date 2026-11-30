"""Toolbar tidy-up and review flow:
- the attendance button gets a clipboard-with-ticks icon, and the laser tool a laser-pointer icon (pen + beam + dot);
- «ألعاب BoardPlus», «فصولي وأسماء الطلاب» and «كويز فوري بالذكاء الاصطناعي» leave the board toolbar
  (they stay reachable from the header and the home page);
- while the boards are locked the teacher reviews them one by one; when he comes back to the first board he
  corrected (after at least one other), the boards open again for the students by themselves."""

LASER = '<symbol id="i-laser" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5" fill="currentColor"/><circle cx="12" cy="12" r="7.5" opacity=".45"/><path d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5"/></symbol>'
LASER_NEW = ('<symbol id="i-laser" viewBox="0 0 24 24"><path d="M3.2 17.6l6.6-6.6 3.2 3.2-6.6 6.6a2.26 2.26 0 01-3.2-3.2z"/><path d="M8.2 12.6l3.2 3.2"/>'
             '<path d="M14.6 9.4l2.6-2.6" stroke-dasharray="1.6 2.2"/><circle cx="19.2" cy="4.8" r="2.3" fill="currentColor" stroke="none"/><path d="M19.2 .9v.9M23.1 4.8h-.9M21.9 2.1l-.6.6"/></symbol>'
             '<symbol id="i-att" viewBox="0 0 24 24"><rect x="4.5" y="4" width="15" height="17.5" rx="2.6"/><rect x="8.8" y="2.3" width="6.4" height="3.6" rx="1.3"/>'
             '<path d="M8 11.2l1.6 1.6 2.6-3M14.6 11h2.4M8 16.6l1.6 1.6 2.6-3M14.6 16.4h2.4"/></symbol>')

CSS = r"""
.undobar{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:90;display:flex;align-items:center;gap:14px;background:#1d1a3a;color:#fff;border-radius:16px;padding:10px 12px 10px 18px;font:700 16px var(--f-body,inherit);box-shadow:0 18px 40px -16px rgba(0,0,0,.5);overflow:hidden;animation:okIn .2s ease-out}
.undobar button{border:0;border-radius:12px;background:var(--k-sun,#ffc83d);color:#1d1a3a;font:800 16px inherit;padding:8px 16px;cursor:pointer}
.undobar i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--k-sun,#ffc83d);transform-origin:left;animation:ubar linear forwards}
@keyframes ubar{to{transform:scaleX(0)}}
"""

JS = r"""
/* ======================= undo after clearing my board ======================= */
function undoBar(msg, onUndo, ms = 12000) {
  let b = $('#undoBar'); if (b) b.remove(); b = document.createElement('div'); b.id = 'undoBar'; b.className = 'undobar';
  b.innerHTML = `<span>${msg}</span><button type="button">↩ ${EN ? 'Undo' : 'تراجع'}</button><i style="animation-duration:${ms}ms"></i>`; document.body.appendChild(b);
  const tm = setTimeout(() => b.remove(), ms); b.querySelector('button').onclick = async () => { clearTimeout(tm); b.remove(); await onUndo() };
}
async function clearMyBoard(p) {
  if (!(await ask('مسح سبورتك؟', 'سيُمسح كل ما كتبته وصورة السؤال من سبورتك وسبورات الطلاب. تقدر تتراجع بعد المسح.', 'مسح'))) return;
  const keys = ['/tStrokes', '/bgImg', '/imgs', '/meta/imgT'];
  const snap = await Promise.all(keys.map(k => DB.get(p + k).catch(() => null)));
  keys.forEach(k => DB.remove(p + k)); tBoard.clearHist();
  if (snap.some(v => v != null)) undoBar(EN ? 'Board cleared' : 'تم مسح السبورة', async () => {
    await Promise.all(keys.map((k, i) => snap[i] != null ? DB.set(p + k, snap[i]) : null)); toast(EN ? 'Board restored ✓' : 'رجعت السبورة كما كانت ✓');
  });
}
/* ======================= reopen the boards after the review round ======================= */
const AU = { first: null, seen: new Set() };
function reviewStep(sid) {
  if (!T.meta || !T.meta.locked) { AU.first = null; AU.seen = new Set(); return }
  if (!AU.first) { AU.first = sid; AU.seen = new Set([sid]); return }
  if (sid === AU.first && AU.seen.size > 1) {
    AU.first = null; AU.seen = new Set(); DB.update(`sessions/${T.code}/meta`, { locked: false });
    toast(EN ? 'Back to the first board: the boards are open again for the students ✓' : 'رجعت لأول سبورة صححتها، فتم فتح السبورات للطلاب ✓'); return
  }
  AU.seen.add(sid);
}
"""


def apply(s, rep):
    s = rep(s, LASER, LASER_NEW)
    s = rep(s, "{ icon: 'trophy', label: 'كشف الحضور والمشاركة',", "{ icon: 'att', label: 'كشف الحضور والمشاركة',")
    s = rep(s, "      { icon: 'clist', label: 'فصولي وأسماء الطلاب', onClick: () => openClasses() },\n", "")
    s = rep(s, "      { icon: 'ai', label: 'كويز فوري بالذكاء الاصطناعي', color: '#7b3fc4', onClick: () => openAI() },\n", "")
    s = rep(s, "      { icon: 'game', label: 'ألعاب BoardPlus', color: '#e07b16', onClick: () => openGames() },\n", "")
    s = rep(s, '.tb [data-i="trophy"]{--ic:#1f9d55}', '.tb [data-i="trophy"],.tb [data-i="att"]{--ic:#1f9d55}')
    s = rep(s, "onClick: async () => { if (await ask('مسح سبورتك؟', 'سيُمسح كل ما كتبته وصورة السؤال من سبورتك وسبورات الطلاب.', 'مسح')) { DB.remove(base() + '/tStrokes'); DB.remove(base() + '/bgImg'); DB.remove(base() + '/imgs'); DB.remove(base() + '/meta/imgT'); tBoard.clearHist() } } }",
            "onClick: () => clearMyBoard(base()) }")
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, "  const s = T.st.get(sid); if (!s) return; T.focus = sid; fBoard.clearHist();",
            "  const s = T.st.get(sid); if (!s) return; reviewStep(sid); T.focus = sid; fBoard.clearHist();")
    s = rep(s, "    $('#tLock').classList.toggle('on', !!m.locked);", "    if (!m.locked) { AU.first = null; AU.seen = new Set() }\n    $('#tLock').classList.toggle('on', !!m.locked);")
    # the default board background is plain white
    s = rep(s, "locked: false, bgType: 'grid', timerEnd: 0, owner: 'demo' }", "locked: false, bgType: 'plain', timerEnd: 0, owner: 'demo' }")
    s = rep(s, "quiz: null, tMap: new Map(), bg: { type: 'grid', img: null },", "quiz: null, tMap: new Map(), bg: { type: 'plain', img: null },")
    s = rep(s, "marks: new Map(), bg: { type: 'grid', img: null },", "marks: new Map(), bg: { type: 'plain', img: null },")
    # admin dashboard: «كل الحصص» and «حصة اليوم» swap places
    s = rep(s, "[(stats.days || {})[day] || 0, 'حصة اليوم'], [(stats.months || {})[mon] || 0, 'حصة هذا الشهر'], [stats.sessions || 0, 'كل الحصص']];",
            "[stats.sessions || 0, 'كل الحصص'], [(stats.months || {})[mon] || 0, 'حصة هذا الشهر'], [(stats.days || {})[day] || 0, 'حصة اليوم']];")
    return s

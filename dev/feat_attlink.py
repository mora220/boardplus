"""Absence link for the school: from the attendance report the teacher makes a private, read-only link (att.html) that
shows each class held, its day and time, and who was absent. Names only — no points, no boards. The teacher can
copy it, send it on WhatsApp, or stop it (a new link can be made later; the old one stops working)."""

CSS = r"""
.alnk{display:flex;flex-direction:column;gap:12px}
.alnk .lk{direction:ltr;text-align:left;font:600 13px/1.4 ui-monospace,monospace;background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;word-break:break-all;user-select:all}
.alnk ul{margin:0;padding-inline-start:20px;color:var(--muted);font-size:14px;line-height:1.7}
.alnk .row{flex-wrap:wrap}
"""

JS = r"""
/* ======================= absence link for the school ======================= */
const attLinkUrl = sh => `${location.origin}/att.html#u=${encodeURIComponent(ME.uid)}&k=${sh.k}`;
async function openAttLink() {
  let sh = await DB.get(BANK() + '/share/att').catch(() => null);
  const make = async () => { const a = new Uint8Array(16); crypto.getRandomValues(a); const k = [...a].map(x => x.toString(36).padStart(2, '0')).join('').slice(0, 32).padEnd(32, '0');
    sh = { k, name: String(ME.name || '').slice(0, 60), at: Date.now() }; await DB.set(BANK() + '/share/att', sh); return sh };
  if (!sh || !sh.k) await make(); else if ((ME.name || '') && sh.name !== ME.name) { sh.name = ME.name; DB.set(BANK() + '/share/att/name', ME.name) }
  modal(`<h3>🔗 رابط متابعة الغياب للإدارة</h3><div class="alnk">
    <p style="margin:0">أرسل هذا الرابط للإدارة، ويفتح بدون تسجيل دخول. يظهر لهم:</p>
    <ul><li>غياب اليوم: كل حصة عملتها بالفصل ووقت الحصة</li><li>أسماء الغائبين في كل حصة</li><li>ويقدروا يختاروا أي يوم تاني من التقويم</li></ul>
    <p class="muted" style="margin:0;font-size:13px">لا تظهر نقاط الطلاب ولا سبوراتهم. وأي تعديل تعمله في كشف الحضور يظهر في الرابط تلقائيًا.</p>
    <div class="lk" id="alU"></div>
    <div class="row"><button class="btn" id="alOff" type="button">⛔ إيقاف الرابط</button><span class="grow"></span><button class="btn" id="alWa" type="button">واتساب</button><button class="btn" id="alOpen" type="button">فتح</button><button class="btn pri" id="alCp" type="button">📋 نسخ الرابط</button></div></div>`, (v, close) => {
    const $v = q => v.querySelector(q), show = () => { $v('#alU').textContent = attLinkUrl(sh) }; show();
    $v('#alCp').onclick = () => copyText(attLinkUrl(sh));
    $v('#alOpen').onclick = () => window.open(attLinkUrl(sh), '_blank', 'noopener');
    $v('#alWa').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(`متابعة الغياب في حصص ${ME.name || 'المعلم'}:\n${attLinkUrl(sh)}`), '_blank', 'noopener');
    $v('#alOff').onclick = async () => { if (!(await ask('إيقاف الرابط؟', 'لن يفتح الرابط الحالي مع الإدارة. تقدر تعمل رابط جديد في أي وقت.', 'إيقاف'))) return;
      await DB.remove(BANK() + '/share/att'); toast('تم إيقاف الرابط'); close() };
  });
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, '<button class="btn" id="atX">⬇ تنزيل Excel</button>', '<button class="btn" id="atL" title="رابط للإدارة يعرض الغائبين في كل حصة">🔗 رابط للإدارة</button><button class="btn" id="atX">⬇ تنزيل Excel</button>')
    s = rep(s, "    $v('#atX').onclick = () => {", "    $v('#atL').onclick = openAttLink;\n    $v('#atX').onclick = () => {")
    return s

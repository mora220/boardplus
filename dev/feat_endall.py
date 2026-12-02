"""«إنهاء الحصة»: the teacher can end the class for everyone without opening a new one. The session is deleted (the
students get «انتهت الجلسة»), and the teacher sees an end card with «بدء حصة جديدة» or the home page."""

BTN = '<button class="btn" id="tEnd" title="إنهاء الحصة للجميع بدون فتح حصة جديدة"><svg class="ico"><use href="#i-x"/></svg><span class="hide-md">إنهاء الحصة</span></button>'

JS = r"""
/* ======================= end the class for everyone ======================= */
document.addEventListener('click', async e => {
  if (e.target.closest('#endNew')) { $('#endNew').hidden = true; teacherStart(); return }
  if (!e.target.closest('#tEnd')) return;
  if (T.watch) return toast('غير متاح وأنت داخل حصة معلم آخر');
  if (!(await ask('إنهاء الحصة للجميع؟', 'ستُغلق الحصة عند كل الطلاب وتُحذف سبوراتهم. الحضور والنقاط المحفوظة لا تتأثر.', 'إنهاء الحصة'))) return;
  const old = T.code; detach();
  try { const o = $('#owlT'); if (o) o.hidden = true } catch (x) {}
  await DB.remove(`sessions/${old}`).catch(() => {});
  if (ME.uid) { ls.del('rb_code_' + ME.uid); DB.remove(`teachers/${ME.uid}/live`).catch(() => {}) }
  T.code = '';
  $('#endTitle').textContent = 'انتهت الحصة ✓'; $('#endText').textContent = 'تم إغلاق الحصة عند كل الطلاب. تقدر تبدأ حصة جديدة في أي وقت.';
  $('#endNew').hidden = false; show('ended');
});
"""


def apply(s, rep):
    s = rep(s, '    <button class="btn" id="tNew" title="جلسة جديدة">', '    ' + BTN + '\n    <button class="btn" id="tNew" title="جلسة جديدة">')
    s = rep(s, '    <button class="btn pri big" id="endBack">الرجوع للصفحة الرئيسية</button>',
            '    <button class="btn pri big" id="endNew" hidden>بدء حصة جديدة</button>\n    <button class="btn pri big" id="endBack">الرجوع للصفحة الرئيسية</button>')
    s = rep(s, "$('#endBack').onclick = () => { history.replaceState(null, '', location.href.split('#')[0]); show('home') };",
            "$('#endBack').onclick = () => { $('#endNew').hidden = true; history.replaceState(null, '', location.href.split('#')[0]); show('home') };")
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

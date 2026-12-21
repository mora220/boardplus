# Print a leaderboard from old lessons in the attendance sheet (one lesson, or every lesson of the shown period).

CODE = r'''
/* ======================= attendance: printable leaderboard of past lessons ======================= */
function attLB(data, clsName, k0, fmtD, fmtT) {
  const { rs, rows } = data; if (!rs.length) return toast('لا توجد حصص في هذه الفترة', true);
  const lessonName = r => `${fmtD(r.d)} · ${fmtT(r.d)}${r.per ? ` · الحصة ${r.per}` : ''}`;
  const score = k => {   // [{n, p}] of the students who attended
    if (k === 'all') return rows.filter(x => x.pres).map(x => ({ n: x.n, p: x.tot, a: x.pres }));
    const i = rs.findIndex(r => r.k === k); if (i < 0) return [];
    return rows.map(x => x.cells[i]).filter(c => c && /^pr/.test(c.c)).map(c => ({ n: c.n, p: typeof c.v === 'number' ? c.v : 0 }));
  };
  const rank = l => { l.sort((a, b) => b.p - a.p || a.n.localeCompare(b.n, 'ar')); let pl = 0, last = null; l.forEach(x => { if (x.p !== last) { pl++; last = x.p } x.pl = pl }); return l };
  modal(`<h3>🏆 لوحة الصدارة من الحصص السابقة</h3>
    <div class="crtf"><label class="wide">الحصة<select class="inp" id="lbK"><option value="all">كل حصص الفترة المعروضة (${rs.length})</option>${rs.slice().reverse().map(r => `<option value="${r.k}">${esc(lessonName(r))}</option>`).join('')}</select></label>
      <label>عدد الطلاب في اللوحة<select class="inp" id="lbN"><option value="10">أول 10</option><option value="20">أول 20</option><option value="0">كل الطلاب</option></select></label>
      <label>العنوان<input class="inp" id="lbT" value="لوحة الصدارة"></label></div>
    <div id="lbL" style="margin:4px 0 8px"></div>
    <div class="row"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="lbGo">🖨 طباعة اللوحة</button></div>`, (v, close) => {
    { const dl = v.querySelector('.dlg'); dl.classList.add('crdlg'); dl.style.width = 'min(760px, 94vw)'; dl.style.maxWidth = '94vw' } const $c = q => v.querySelector(q);
    if (k0) $c('#lbK').value = k0;
    const cur = () => { const k = $c('#lbK').value, n = +$c('#lbN').value, l = rank(score(k)); return { k, l, cut: n ? l.filter(x => x.pl <= n) : l } };
    const pic = () => { const { k, l } = cur(), r = rs.find(x => x.k === k), n = +$c('#lbN').value;
      const when = k === 'all' ? `${rs.length} حصة · من ${fmtD(rs[0].d)} إلى ${fmtD(rs[rs.length - 1].d)}` : lessonName(r);
      const list = l.map(x => ({ sid: 'h:' + x.n, n: x.n, a: null, t: x.p, b: 0, q: x.p }));
      Object.assign(lbShotCanvas, { info: `${clsName || ''} · ${when}`, max: n ? Math.max(0, n - 3) : 999, title: '🏆 ' + ($c('#lbT').value.trim() || 'لوحة الصدارة') });
      try { return lbShotCanvas(list, null, false) } finally { lbShotCanvas.info = lbShotCanvas.max = lbShotCanvas.title = null } };
    const draw = () => { const c = pic(); $c('#lbL').innerHTML = c ? `<img src="${c.toDataURL('image/png')}" alt="لوحة الصدارة" style="width:100%;display:block;border-radius:10px">` : '<p class="muted" style="text-align:center;padding:14px">لا توجد نقاط في هذه الحصة</p>' };
    $c('#lbK').onchange = $c('#lbN').onchange = draw; $c('#lbT').onchange = draw; draw();
    $c('#lbGo').onclick = () => {
      const c = pic(); if (!c) return toast('لا توجد نقاط للطباعة', true);
      const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(fr);
      const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>${esc($c('#lbT').value || 'لوحة الصدارة')}</title>
        <style>@page{size:A4 ${c.height > c.width ? 'portrait' : 'landscape'};margin:6mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}img{max-width:100%;max-height:100%;border-radius:4mm}</style></head>
        <body><img id="im" src="${c.toDataURL('image/png')}"></body></html>`); d.close();
      let done = 0; const go = () => { if (done++) return; try { fr.contentWindow.focus(); fr.contentWindow.print() } catch (e) {} setTimeout(() => fr.remove(), 4000) };
      const im = d.getElementById('im'); if (im.complete) setTimeout(go, 150); else { im.onload = () => setTimeout(go, 150); setTimeout(go, 2000) }
    };
  });
}
'''


def apply(s, r1):
    # a 🏆 button in the sheet's buttons row and on top of every lesson column
    s = r1(s, '<button class="btn pri" id="atP">🖨 طباعة</button></div>`, (v, close) => {\n    v.querySelector(\'.dlg\').classList.add(\'attdlg\');',
           '<button class="btn" id="atLB" title="طباعة لوحة الصدارة لحصة سابقة أو لكل حصص الفترة">🏆 لوحة الصدارة</button><button class="btn pri" id="atP">🖨 طباعة</button></div>`, (v, close) => {\n    v.querySelector(\'.dlg\').classList.add(\'attdlg\');')
    s = r1(s, '${ed ? `<button class="attdel" data-del="${r.k}" title="حذف هذه الحصة">🗑</button>` : \'\'}',
           '${ed ? `<button class="attdel" data-del="${r.k}" title="حذف هذه الحصة">🗑</button><button class="attdel attlb" data-lb="${r.k}" title="طباعة لوحة الصدارة لهذه الحصة">🏆</button>` : \'\'}')
    s = r1(s, "      const del = e.target.closest('[data-del]'), td = e.target.closest('td[data-k]');",
           "      const lbb = e.target.closest('[data-lb]'); if (lbb) return attLB(build(), cls === 'free' ? 'دخول حر' : classes.get(cls), lbb.dataset.lb, fmtD, fmtT);\n      const del = e.target.closest('[data-del]'), td = e.target.closest('td[data-k]');")
    s = r1(s, "    $v('#atL').onclick = openAttLink;",
           "    $v('#atL').onclick = openAttLink;\n    $v('#atLB').onclick = () => attLB(build(), cls === 'free' ? 'دخول حر' : classes.get(cls), null, fmtD, fmtT);")
    s = r1(s, "/* ======================= attendance certificates", CODE.strip() + "\n\n/* ======================= attendance certificates")
    s = r1(s, "    <p class=\"muted\" style=\"margin:0;font-size:12.5px\">اضغط على خانة الطالب لتغييره بين حاضر وغائب · 🗑 فوق التاريخ لحذف الحصة</p>",
           "    <p class=\"muted\" style=\"margin:0;font-size:12.5px\">اضغط على خانة الطالب لتغييره بين حاضر وغائب · 🗑 فوق التاريخ لحذف الحصة · 🏆 لطباعة لوحة صدارتها</p>")
    s = r1(s, "else if (shown < 5) { rest.push(", "else if (shown < (lbShotCanvas.max || 5)) { rest.push(")
    s = r1(s, "x.fillText(lbInfoText().replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'), Wd / 2, 146);", "x.fillText(lbShotCanvas.info || lbInfoText().replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'), Wd / 2, 146);")
    s = r1(s, "x.fillText('🏆 لوحة الصدارة', Wd / 2, 98);", "x.fillText(lbShotCanvas.title || '🏆 لوحة الصدارة', Wd / 2, 98);")
    return s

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
    <div class="crlist" id="lbL"></div>
    <div class="row"><button class="btn" data-close>إغلاق</button><button class="btn pri" id="lbGo">🖨 طباعة اللوحة</button></div>`, (v, close) => {
    v.querySelector('.dlg').classList.add('crdlg'); const $c = q => v.querySelector(q);
    if (k0) $c('#lbK').value = k0;
    const cur = () => { const k = $c('#lbK').value, n = +$c('#lbN').value, l = rank(score(k)); return { k, l, cut: n ? l.filter(x => x.pl <= n) : l } };
    const draw = () => { const { l } = cur(); $c('#lbL').innerHTML = l.length ? l.map(x => `<div class="cri"><b style="min-width:2.2em">${x.pl <= 3 ? ['🥇', '🥈', '🥉'][x.pl - 1] : x.pl}</b><span>${esc(x.n)}</span><small>${x.p} نقطة</small></div>`).join('') : '<p class="muted" style="text-align:center;padding:14px">لا يوجد حضور في هذه الحصة</p>' };
    $c('#lbK').onchange = $c('#lbN').onchange = draw; draw();
    $c('#lbGo').onclick = () => {
      const { k, cut } = cur(); if (!cut.length) return toast('لا يوجد طلاب للطباعة', true);
      const r = rs.find(x => x.k === k), when = k === 'all' ? `${rs.length} حصة · من ${fmtD(rs[0].d)} إلى ${fmtD(rs[rs.length - 1].d)}` : lessonName(r);
      const by = p => cut.filter(x => x.pl === p), MED = [['#d4a017', '#fff4cc', '١'], ['#9aa4b2', '#eef1f5', '٢'], ['#c0773a', '#f8e6d6', '٣']];
      const step = (p, h) => { const g = by(p); if (!g.length) return '<div class="st"></div>'; const [A, L] = MED[p - 1], show = g.slice(0, 4);
        return `<div class="st"><div class="who">${show.map(x => `<b>${esc(x.n)}</b>`).join('')}${g.length > 4 ? `<small>+${g.length - 4}</small>` : ''}</div><div class="pts" style="color:${A}">${g[0].p} نقطة</div>
          <div class="blk" style="height:${h}mm;background:linear-gradient(${L},#fff);border-color:${A}"><span style="background:${A}">${['🥇', '🥈', '🥉'][p - 1]}</span><i style="color:${A}">${MED[p - 1][2]}</i></div></div>` };
      const rest = cut.filter(x => x.pl > 3);
      const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(fr);
      const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc($c('#lbT').value)}</title>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=Tajawal:wght@400;500;700;800&display=block">
        <style>@page{size:A4 portrait;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Tajawal,Tahoma,sans-serif;color:#1f2a44}
        .hd{text-align:center;padding:6mm 0 4mm;border-bottom:.6mm solid #d4a017;margin-bottom:6mm}.hd h1{font-family:"Aref Ruqaa",serif;font-size:15mm;margin:0;color:#b8862b;line-height:1.1}.hd p{margin:1.5mm 0 0;font-size:4.6mm}.hd small{font-size:3.8mm;opacity:.7}
        .pod{display:flex;justify-content:center;align-items:flex-end;gap:5mm;margin:4mm 0 8mm}.st{width:56mm;display:flex;flex-direction:column;align-items:center;text-align:center}
        .who{display:flex;flex-direction:column;gap:1mm;margin-bottom:1.5mm}.who b{font-size:5mm;line-height:1.25}.who small{font-size:3.6mm;opacity:.7}.pts{font-weight:800;font-size:4.6mm;margin-bottom:2mm}
        .blk{width:100%;border:.6mm solid;border-bottom-width:1.6mm;border-radius:3mm 3mm 0 0;position:relative;display:flex;flex-direction:column;align-items:center;padding-top:3mm}.blk span{width:13mm;height:13mm;border-radius:50%;display:grid;place-items:center;font-size:8mm}.blk i{font-style:normal;font-weight:800;font-size:13mm;margin-top:1mm}
        table{width:100%;border-collapse:separate;border-spacing:0 1.4mm;font-size:4.4mm}td{padding:2.2mm 4mm;background:#f6f7fb}td:first-child{width:16mm;text-align:center;font-weight:800;border-radius:0 2mm 2mm 0;color:#b8862b}td:last-child{width:34mm;text-align:center;font-weight:700;border-radius:2mm 0 0 2mm}
        .ft{text-align:center;font-size:3.4mm;opacity:.55;margin-top:6mm}</style></head><body>
        <div class="hd"><h1>🏆 ${esc($c('#lbT').value || 'لوحة الصدارة')}</h1><p><b>${esc(clsName || '')}</b></p><small>${esc(when)}</small></div>
        <div class="pod">${step(2, 40)}${step(1, 54)}${step(3, 32)}</div>
        ${rest.length ? `<table>${rest.map(x => `<tr><td>${x.pl}</td><td>${esc(x.n)}</td><td>${x.p} نقطة</td></tr>`).join('')}</table>` : ''}
        <div class="ft">${esc(ME.name || '')} · BoardPlus</div></body></html>`); d.close();
      const go = () => { try { fr.contentWindow.focus(); fr.contentWindow.print() } catch (e) {} setTimeout(() => fr.remove(), 4000) };
      let fired = false; const once = () => { if (!fired) { fired = true; go() } };
      try { d.fonts.ready.then(() => setTimeout(once, 300)) } catch (e) {} setTimeout(once, 2500);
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
    return s

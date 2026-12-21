# Attendance certificates (every teacher, own classes only): print a certificate for every student whose attendance in the
# chosen period reached a chosen percentage.

CODE = r'''
/* ======================= attendance certificates (every teacher) ======================= */
function attCerts(getData, clsName, from0, to0) {
  let from = from0, to = to0, rs = [], rows = [];
  let S = {}; try { S = JSON.parse(ls.get('rb_cert') || '{}') || {} } catch (e) {}
  if (S.uid ? S.uid !== ME.uid : !ME.admin) delete S.sign;   // another account on this device: sign with this teacher's own name
  const st = Object.assign({ pct: 80, title: 'شهادة حضور وتميّز', g: 'm', note: 'تقديرًا لالتزامه وحرصه على حضور الحصص، متمنين له دوام التوفيق والنجاح.', sign: ME.name || '', pal: 'gold', pts: 1, rg: 'sel' }, S);
  const fmt = d => d.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  const pctOf = x => Math.round(x.pres / rs.length * 100);
  const PAL = { gold: ['#b8862b', '#f4e7c5', '#1f2a44'], blue: ['#1f5fbf', '#dce9fb', '#0f2547'], green: ['#1f8a5b', '#dcf3e6', '#123a2a'] };
  modal(`<h3>🎓 شهادات الحضور</h3>
    <div class="crtf">
      <label class="wide">الفترة<select class="inp" id="crR"><option value="sel">الفترة المحددة في الكشف</option><option value="w0">هذا الأسبوع</option><option value="w1">الأسبوع الماضي</option><option value="m0">هذا الشهر</option><option value="m1">الشهر الماضي</option><option value="all">كل الحصص</option></select><small class="muted" id="crInfo" style="font-weight:400"></small></label>
      <label>أقل نسبة حضور<span class="crpct"><input class="inp" id="crP" type="number" min="1" max="100" value="${st.pct}">%</span></label>
      <label>الطلاب<select class="inp" id="crG"><option value="m">طلاب</option><option value="f">طالبات</option></select></label>
      <label class="wide">عنوان الشهادة<input class="inp" id="crT" value="${esc(st.title)}"></label>
      <label class="wide">اسم الدورة أو الفصل<input class="inp" id="crC" value="${esc(clsName || '')}"></label>
      <label class="wide">عبارة التقدير<textarea class="inp" id="crN" rows="2" style="min-height:44px">${esc(st.note)}</textarea></label>
      <label>اسم المعلم (التوقيع)<input class="inp" id="crS" value="${esc(st.sign)}"></label>
      <label>اللون<select class="inp" id="crL"><option value="gold">ذهبي</option><option value="blue">أزرق</option><option value="green">أخضر</option></select></label>
      <label class="crchk"><input type="checkbox" id="crPts"> كتابة مجموع النقاط في الشهادة</label>
    </div>
    <div class="crhead"><b id="crCnt"></b><span class="grow"></span><button class="btn" type="button" id="crAll">تحديد الكل</button></div>
    <div class="crlist" id="crList"></div>
    <div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="crGo">🖨 طباعة الشهادات</button></div>`, (v, close) => {
    v.querySelector('.dlg').classList.add('crdlg'); const $c = q => v.querySelector(q); $c('#crG').value = st.g; $c('#crL').value = st.pal; $c('#crR').value = st.rg; $c('#crPts').checked = !!st.pts;
    const load = () => { const k = $c('#crR').value, d0 = new Date(); d0.setHours(0, 0, 0, 0);
      if (k === 'sel') { from = from0; to = to0 } else if (k[0] === 'w') [from, to] = weekRange(-(+k[1])); else if (k[0] === 'm') { from = new Date(d0.getFullYear(), d0.getMonth() - (+k[1]), 1); to = new Date(from.getFullYear(), from.getMonth() + 1, 0) } else { from = new Date(0); to = new Date(Date.now() + 864e5) }
      ({ rs, rows } = getData(from, to)); if (k === 'all' && rs.length) { const ds = rs.map(r => r.d); from = new Date(Math.min(...ds)); to = new Date(Math.max(...ds)) }
      $c('#crInfo').textContent = rs.length ? `${clsName || ''} · من ${fmt(from)} إلى ${fmt(to)} · ${rs.length} حصة` : 'لا توجد حصص في هذه الفترة' };
    let off = new Set();
    const list = () => { if (!rs.length) return []; const p = Math.max(1, Math.min(100, +$c('#crP').value || 0)); return rows.filter(x => x.pres && pctOf(x) >= p) };
    const draw = () => { const l = list(); $c('#crList').innerHTML = l.length ? l.map(x => `<label class="cri"><input type="checkbox" data-n="${esc(x.n)}" ${off.has(x.n) ? '' : 'checked'}><span>${esc(x.n)}</span><small>${pctOf(x)}% · ${x.pres}/${rs.length} · ${x.tot} نقطة</small></label>`).join('') : `<p class="muted" style="text-align:center;padding:14px">لا يوجد طالب وصل لهذه النسبة</p>`;
      $c('#crCnt').textContent = `${l.filter(x => !off.has(x.n)).length} شهادة من ${rows.length} طالب` };
    $c('#crP').oninput = draw; $c('#crR').onchange = () => { off = new Set(); load(); draw() }; load();
    $c('#crList').onchange = e => { const n = e.target.dataset.n; if (n == null) return; e.target.checked ? off.delete(n) : off.add(n); draw() };
    $c('#crAll').onclick = () => { off = new Set(off.size ? [] : list().map(x => x.n)); draw() };
    draw();
    $c('#crGo').onclick = () => {
      const p = Math.max(1, Math.min(100, +$c('#crP').value || 0)), sel = list().filter(x => !off.has(x.n)); if (!sel.length) return toast('لا يوجد طلاب للطباعة', true);
      const o = { pct: p, title: $c('#crT').value.trim() || 'شهادة حضور', g: $c('#crG').value, note: $c('#crN').value.trim(), sign: $c('#crS').value.trim(), pal: $c('#crL').value, pts: $c('#crPts').checked ? 1 : 0, rg: $c('#crR').value, uid: ME.uid };
      try { ls.set('rb_cert', JSON.stringify(o)) } catch (e) {}
      const course = $c('#crC').value.trim(), [A, L, D] = PAL[o.pal] || PAL.gold, f_ = o.g === 'f';
      const note = f_ ? o.note.replace(/التزامه/g, 'التزامها').replace(/وحرصه/g, 'وحرصها').replace(/ له /g, ' لها ') : o.note;
      const page = x => `<section class="pg"><div class="fr"><i class="c c1"></i><i class="c c2"></i><i class="c c3"></i><i class="c c4"></i>
        <div class="seal">🎓</div><h1>${esc(o.title)}</h1><div class="orn">✦ ✦ ✦</div>
        <p class="lead">${f_ ? 'تُمنح هذه الشهادة للطالبة' : 'تُمنح هذه الشهادة للطالب'}</p>
        <div class="nm">${esc(x.n)}</div>
        <p class="txt">${f_ ? 'لحضورها' : 'لحضوره'} <b>${pctOf(x)}%</b> من حصص ${course ? `<b>${esc(course)}</b>` : 'الفصل'} في الفترة من <b>${fmt(from)}</b> إلى <b>${fmt(to)}</b><br>(${x.pres} ${x.pres > 10 ? 'حصة' : 'حصص'} من ${rs.length})</p>${o.pts ? `<div class="pts">${f_ ? 'وحصلت' : 'وحصل'} على مجموع <b>${x.tot}</b> ${x.tot > 10 || x.tot < 3 ? 'نقطة' : 'نقاط'} في الحصص</div>` : ''}
        ${note ? `<p class="note">${esc(note)}</p>` : ''}
        <div class="ft"><div><small>التاريخ</small><b>${fmt(new Date())}</b></div><div class="sg"><small>المعلم</small><b>${esc(o.sign)}</b><i></i></div></div>
        <div class="brand">BoardPlus</div></div></section>`;
      const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px'; document.body.appendChild(fr);
      const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(o.title)}</title>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@700&family=Tajawal:wght@400;500;700&display=block">
        <style>@page{size:A4 landscape;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Tajawal,Tahoma,sans-serif;color:${D}}
        .pg{width:297mm;height:210mm;padding:9mm;page-break-after:always;background:radial-gradient(ellipse at 50% 40%,#fff 55%,${L})}
        .fr{position:relative;height:100%;border:2.2mm double ${A};border-radius:3mm;padding:12mm 22mm 10mm;text-align:center;display:flex;flex-direction:column;align-items:center}
        .fr:before{content:"";position:absolute;inset:3.2mm;border:.4mm solid ${A};border-radius:2mm;opacity:.6;pointer-events:none}
        .c{position:absolute;width:20mm;height:20mm;border:1.2mm solid ${A};opacity:.9}.c1{top:5mm;right:5mm;border-left:0;border-bottom:0}.c2{top:5mm;left:5mm;border-right:0;border-bottom:0}.c3{bottom:5mm;right:5mm;border-left:0;border-top:0}.c4{bottom:5mm;left:5mm;border-right:0;border-top:0}
        .seal{width:20mm;height:20mm;border-radius:50%;background:${A};color:#fff;display:grid;place-items:center;font-size:11mm;box-shadow:0 0 0 1.5mm ${L},0 0 0 2mm ${A}}
        h1{font-family:"Aref Ruqaa",Amiri,serif;font-size:19mm;margin:4mm 0 0;line-height:1.1;color:${A}}.orn{color:${A};letter-spacing:3mm;font-size:4mm;margin:1mm 0 3mm}
        .lead{font-size:6mm;margin:0}.nm{font-family:Amiri,serif;font-weight:700;font-size:15mm;margin:2mm 0 3mm;padding:0 14mm 2mm;border-bottom:.5mm solid ${A};color:${D}}
        .txt{font-size:5.4mm;line-height:1.75;margin:0}.txt b{color:${A}}.pts{display:inline-block;margin-top:3mm;padding:1.6mm 7mm;border-radius:20mm;background:${L};border:.4mm solid ${A};font-size:5.4mm}.pts b{color:${A};font-size:6.6mm}.note{font-size:4.8mm;margin:3mm 0 0;opacity:.85;max-width:210mm}
        .ft{margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:flex-end;padding:0 6mm}.ft div{display:flex;flex-direction:column;align-items:center;gap:1mm;min-width:60mm}.ft small{font-size:3.8mm;opacity:.7}.ft b{font-size:5.2mm}.sg i{display:block;width:60mm;border-top:.4mm dashed ${A};margin-top:1mm}.sg b{margin-top:6mm}
        .brand{position:absolute;bottom:4.5mm;left:50%;transform:translateX(-50%);font-size:3mm;opacity:.45;letter-spacing:.5mm}</style></head>
        <body>${sel.map(page).join('')}</body></html>`); d.close();
      const go = () => { try { fr.contentWindow.focus(); fr.contentWindow.print() } catch (e) {} setTimeout(() => fr.remove(), 4000) };
      let fired = false; const once = () => { if (!fired) { fired = true; go() } };
      try { d.fonts.ready.then(() => setTimeout(once, 300)) } catch (e) {} setTimeout(once, 2500);
      close();
    };
  });
}
'''

CSS = '''.crtf{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px;margin-bottom:10px}.crtf label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.crtf .wide{grid-column:1/-1}.crtf textarea{resize:vertical;min-height:52px}
.crchk{flex-direction:row!important;align-items:center;gap:8px!important;grid-column:1/-1}.crpct{display:flex;align-items:center;gap:6px}.crpct .inp{width:90px}.crhead{display:flex;align-items:center;gap:8px;margin:4px 0 6px}
.crdlg{max-height:94vh;overflow:auto}.crdlg>.row{position:sticky;bottom:-1px;background:var(--card,#fff);padding-top:8px;margin-bottom:-4px;z-index:2}.crlist{min-height:90px;max-height:30vh;overflow:auto;border:1px solid var(--line,#e5e7eb);border-radius:10px;padding:4px}.cri{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;cursor:pointer}.cri:hover{background:rgba(0,0,0,.04)}.cri span{flex:1}.cri small{opacity:.7;font-variant-numeric:tabular-nums}
'''


def apply(s, r1):
    s = r1(s, '<button class="btn" id="atX">⬇ تنزيل Excel</button>',
           '<button class="btn" id="atX">⬇ تنزيل Excel</button><button class="btn" id="atCert" title="طباعة شهادة لكل طالب وصل لنسبة الحضور المطلوبة في الفترة المحددة">🎓 شهادات</button>')
    s = r1(s, "    $v('#atL').onclick = openAttLink;",
           "    $v('#atL').onclick = openAttLink;\n    if ($v('#atCert')) $v('#atCert').onclick = () => attCerts((f, t) => { const a = from, b = to; from = f; to = t; try { return build() } finally { from = a; to = b } }, cls === 'free' ? 'دخول حر' : classes.get(cls), from, to);")
    s = r1(s, "/* ======================= my classes ======================= */", CODE.strip() + "\n\n/* ======================= my classes ======================= */")
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    return s

"""Admin dashboard: «📧 نسخ الإيميلات» copies every registered teacher's e-mail (ready for the BCC field), and
«⬇️ ملف Excel» downloads a CSV (name, e-mail, classes, last sign-in). Admins only — the list is already shown there."""

JS_BTN = '<div class="row" style="gap:8px;flex-wrap:wrap;margin:0"><button class="btn" id="aMails" type="button">📧 نسخ إيميلات المعلمين</button><button class="btn" id="aCsv" type="button">⬇️ تنزيل القائمة (Excel)</button></div>\n    '


def apply(s, rep):
    s = rep(s, '    <input class="inp" id="aSearch" placeholder="ابحث باسم المعلم أو بريده" autocomplete="off">',
            '    ' + JS_BTN + '<input class="inp" id="aSearch" placeholder="ابحث باسم المعلم أو بريده" autocomplete="off">')
    s = rep(s, "    $v('#aSearch').oninput = e => {",
            "    const mails = () => [...new Set(Object.values(list).map(t => String((t && t.email) || '').trim().toLowerCase()).filter(e => /^\\S+@\\S+\\.\\S+$/.test(e) && !e.endsWith('@boardplus')))];\n"
            "    $v('#aMails').onclick = async () => { const m = mails(); if (!m.length) return toast('لا توجد إيميلات بعد', true); const txt = m.join(', ');\n"
            "      try { await navigator.clipboard.writeText(txt) } catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy') } catch (x) {} ta.remove() }\n"
            "      toast(`تم نسخ ${m.length} إيميل ✓ الصقها في خانة «نسخة مخفية BCC»`) };\n"
            "    $v('#aCsv').onclick = () => { const q = x => `\"${String(x == null ? '' : x).replace(/\"/g, '\"\"')}\"`, rows = [['الاسم', 'الإيميل', 'عدد الحصص', 'عدد الطلاب', 'آخر دخول']].concat(Object.values(list).filter(t => t && t.email).map(t => [t.name, t.email, t.sessions || 0, t.students || 0, t.last ? new Date(t.last).toISOString().slice(0, 16).replace('T', ' ') : '']));\n"
            "      const blob = new Blob(['\\ufeff' + rows.map(r => r.map(q).join(',')).join('\\n')], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'BoardPlus_teachers.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) };\n"
            "    $v('#aSearch').oninput = e => {")
    return s

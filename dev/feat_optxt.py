"""Answers as text: for questions made by the AI (whose four choices are known as text), the student's answer
buttons, in every game and in the classic mode, show the answer itself instead of «أ ب ج د», and the student's copy
of the question picture is cut to the question only, so the choices are not shown twice. Pasted pictures keep the
letters, since their choices live inside the picture."""

CSS = r"""
.frc{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.02;font-size:.86em;margin:0 .12em;direction:ltr}
.frc b{font-weight:inherit;padding:0 .14em}
.frc b:first-child{border-bottom:.09em solid currentColor;padding-bottom:.06em}
.frc b+b{padding-top:.06em}
.race .ropt.tx{font-size:clamp(16px,2.6vw,24px);line-height:1.3;padding:8px 10px;overflow-wrap:anywhere}
.rg-world.txt .gx-opt.rgl{font:800 clamp(14px,2.4vw,21px)/1.3 var(--f-body)}
.rg-world.txt .gx-opt.rgl .val{flex:1}
"""

JS = r"""
/* ======================= answers as text (AI questions) ======================= */
function sqOpt(i) { const o = RACE.sq && RACE.sq.opts && RACE.sq.opts[i]; const a = o && (Array.isArray(o) ? o : Object.values(o)); return a && a.length === 4 && a.every(x => typeof x === 'string' && x) ? a : null }
const optLong = i => { const o = sqOpt(i); return !!o && o.some(x => x.length > 6) };
const fracHTML = t => esc(String(t)).replace(/([0-9٠-٩]+)\s*\/\s*([0-9٠-٩]+)/g, '<span class="frc"><b>$1</b><b>$2</b></span>');   // a/b as a stacked fraction
function optText(c, kind, i) { const o = kind !== 'tf' && sqOpt(i); return o ? o['ABCD'.indexOf(c)] || optLabel(c, kind) : optLabel(c, kind) }
function cropQ(src) {
  return new Promise(res => { const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'), h = Math.round(im.height * .545); c.width = im.width; c.height = h; c.getContext('2d').drawImage(im, 0, 0, im.width, h, 0, 0, im.width, h); res(c.toDataURL('image/jpeg', .86)) } catch (e) { res(src) } }; im.onerror = () => res(src); im.src = src });
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # the teacher sends the four answers of AI questions with the quiz
    s = rep(s, "kind: src.map(q => q.kind || 'mc'), title:",
            "kind: src.map(q => q.kind || 'mc'), opts: src.map(q => (q.kind || 'mc') === 'mc' && (q.src === 'ai' || q.src === 'manual') && Array.isArray(q.opts) && q.opts.length === 4 ? q.opts.map(o => String(o).slice(0, 140)) : 0), title:")
    # the student's picture: the question only
    s = rep(s, "  const p = DB.get(`sessions/${S.code}/sqi/${i}`).catch(() => null); RACE.imgs.set(i, p);",
            "  const p = DB.get(`sessions/${S.code}/sqi/${i}`).catch(() => null).then(v => v && sqOpt(i) && ((RACE.sq.kind || [])[i] || 'mc') === 'mc' ? cropQ(v) : v); RACE.imgs.set(i, p);")
    # classic buttons
    s = rep(s, "${KIND_OPTS(kind).map((c, j) => `<button class=\"ropt o${j}\" data-c=\"${c}\" disabled>${optLabel(c, kind)}</button>`).join('')}",
            "${KIND_OPTS(kind).map((c, j) => `<button class=\"ropt o${j}${kind !== 'tf' && optLong(i) ? ' tx' : ''}\" data-c=\"${c}\" disabled>${fracHTML(optText(c, kind, i))}</button>`).join('')}")
    s = rep(s, "if (c) ok.innerHTML = `✓ تأكيد الإجابة <b>${optLabel(c, kind)}</b>`", "if (c) ok.innerHTML = `✓ تأكيد الإجابة <b>${fracHTML(optText(c, kind, i))}</b>`")
    s = rep(s, "الإجابة الصحيحة: ${optLabel(v.k, (RACE.sq.kind || [])[RACE.wait] || 'mc')}", "الإجابة الصحيحة: ${fracHTML(optText(v.k, (RACE.sq.kind || [])[RACE.li] || 'mc', RACE.li))}")
    s = rep(s, "btns.forEach(b => b.disabled = true); RACE.wait = i; DB.set(", "btns.forEach(b => b.disabled = true); RACE.wait = i; RACE.li = i; DB.set(")
    # games
    s = rep(s, "  const q = { o: letters.map(c => optLabel(c, kind)), a: -1 };", "  const q = { o: letters.map(c => fracHTML(optText(c, kind, i))), a: -1 };")
    s = rep(s, "<div class=\"rg-world g-${RG.gid}\">", "<div class=\"rg-world g-${RG.gid}${kind !== 'tf' && optLong(i) ? ' txt' : ''}\">")
    s = rep(s, "`الإجابة الصحيحة: ${optLabel(v.k, kind)}`", "`الإجابة الصحيحة: ${optText(v.k, kind, i)}`")
    return s

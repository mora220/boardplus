"""Cars and swimming standings tower: every student is listed (no more «و٣ سيارات أخرى»). Up to 12 it is the usual
single column; with more it widens into two columns (three past 30), filled top to bottom, rows a little tighter."""

CSS = r"""
.cr-tower.many{width:min(560px,62%);display:grid;grid-auto-flow:column;grid-template-columns:repeat(var(--cc,2),1fr);grid-template-rows:auto repeat(var(--rr,8),auto);column-gap:0}
.cr-tower.many h4{grid-column:1/-1;grid-row:1}
.cr-tower.many .r{padding:3px 10px;font-size:13px;border-inline-start:1px solid rgba(255,255,255,.07)}
.cr-tower.many.c3{width:min(780px,86%)}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    for kind, more in (('crTower', 'و${st.length - 12} سيارات أخرى'), ('swTower', 'و${st.length - 12} سبّاحين آخرين')):
        a = f"(st.length > 12 ? `<div class=\"r\"><b>…</b><i></i><span>{more}</span><em></em></div>` : '')"
        assert s.count(a) == 1, kind
        s = s.replace(a, "''")
        i = s.index(f"const tw = $('#{kind}'); if (tw) tw.innerHTML = ")
        j = s.index("st.slice(0, 12).map(", i)
        s = s[:j] + "st.map(" + s[j + len("st.slice(0, 12).map("):]
        k = s.index(f"const tw = $('#{kind}'); if (tw) tw.innerHTML = ")
        s = s[:k] + f"{{ const tw = $('#{kind}'); if (tw) {{ const cc = st.length > 30 ? 3 : 2; tw.classList.toggle('many', st.length > 12); tw.classList.toggle('c3', st.length > 30); tw.style.setProperty('--cc', cc); tw.style.setProperty('--rr', Math.ceil(st.length / cc)) }} }} " + s[k:]
    return s

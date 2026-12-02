"""«من يجيب؟» picks only among the students who raised their hand (still fairly: who has not been picked yet first)."""


def apply(s, rep):
    s = rep(s, "function pkOnline() { return [...T.st.entries()].filter(([, s]) => s && s.info && s.info.name && s.info.online)",
            "function pkOnline() { return [...T.st.entries()].filter(([, s]) => s && s.info && s.info.name && s.info.online && s.info.hand)")
    s = rep(s, "  if (!all.length) return toast('لا يوجد طلاب متصلون الآن', true);\n  const used = pkUsed(); let pool = all.filter(x => !used.has(x.sid)), round = false;\n  if (!pool.length) { used.clear(); pool = all; round = true }",
            "  if (!all.length) return toast('لا يوجد طالب رافع يده الآن ✋', true);\n  const used = pkUsed(); let pool = all.filter(x => !used.has(x.sid)), round = false;\n  if (!pool.length) pool = all;")
    s = rep(s, "ov.querySelector('.pk-left').textContent = left ? `بقي ${left} من ${all.length} لم يأتِ دورهم بعد` : 'جاء دور كل الطلاب المتصلين، الاختيار القادم يبدأ دورًا جديدًا';",
            "ov.querySelector('.pk-left').textContent = `✋ الاختيار من ${all.length} ${all.length === 1 ? 'طالب رافع يده' : 'طلاب رافعين أيديهم'}`;")
    s = rep(s, 'title="اختيار طالب بعدل: لا يتكرر أحد حتى يأتي دور الجميع"', 'title="اختيار طالب من الرافعين أيديهم ✋"')
    return s

"""AI questions (Gemini) come with Western digits; on the Arabic site they are turned into Arabic-Indic digits
(٠١٢٣٤٥٦٧٨٩) in the question and in the four answers, before the question picture is drawn."""


def apply(s, rep):
    s = rep(s, "async function aiToItem(q) {\n  if (!q || !q.q) return null; const text = String(q.q).trim();",
            "const arDigits = x => EN ? String(x) : String(x).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);\n"
            "async function aiToItem(q) {\n  if (!q || !q.q) return null; const text = arDigits(String(q.q).trim());")
    s = rep(s, "  const opts = (q.options || []).map(o => String(o).trim()).filter(Boolean).slice(0, 4); if (opts.length < 4) return null;\n"
               "  let ai = typeof q.answer === 'number' ? q.answer : 'ABCD'.indexOf(String(q.answer).toUpperCase()); if (ai < 0) ai = opts.indexOf(String(q.answer));",
            "  const opts = (q.options || []).map(o => arDigits(String(o).trim())).filter(Boolean).slice(0, 4); if (opts.length < 4) return null;\n"
            "  let ai = typeof q.answer === 'number' ? q.answer : 'ABCD'.indexOf(String(q.answer).toUpperCase()); if (ai < 0) ai = opts.indexOf(arDigits(String(q.answer).trim()));")
    return s

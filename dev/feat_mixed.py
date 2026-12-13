"""Mixed numbers (٢ ٣/٤) show the whole number on the LEFT of the fraction, as in the math books, in Arabic too:
in the question picture (canvas, rtDraw) and in the answer buttons / confirm / correct-answer text (fracHTML)."""

CSS = r"""
.mixn{display:inline-flex;align-items:center;gap:.18em;direction:ltr;unicode-bidi:isolate;vertical-align:middle}
"""


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip() + "\n.sc .rn{border:0;")
    # buttons and texts
    s = rep(s, "const fracHTML = t => esc(String(t)).replace(/([0-9٠-٩]+)\\s*\\/\\s*([0-9٠-٩]+)/g, '<span class=\"frc\"><b>$1</b><b>$2</b></span>');",
            "const fracHTML = t => esc(String(t)).replace(/([0-9٠-٩]+)\\s+([0-9٠-٩]+)\\s*\\/\\s*([0-9٠-٩]+)/g, '<span class=\"mixn\">$1<span class=\"frc\"><b>$2</b><b>$3</b></span></span>').replace(/([0-9٠-٩]+)\\s*\\/\\s*([0-9٠-٩]+)/g, '<span class=\"frc\"><b>$1</b><b>$2</b></span>');")
    # question picture: in a right-to-left line, draw the fraction first so the whole number lands on its left
    s = rep(s, "    const lh = rtLH(ln, fs), cy = y + lh / 2; let cur = align === 'center' ? (rtl ? ax + ln.w / 2 : ax - ln.w / 2) : ax;\n    for (const wd of ln.ws) {",
            "    const lh = rtLH(ln, fs), cy = y + lh / 2; let cur = align === 'center' ? (rtl ? ax + ln.w / 2 : ax - ln.w / 2) : ax;\n"
            "    const ws = ln.ws.slice(); if (rtl) for (let i = 0; i < ws.length - 1; i++) { const a = ws[i], b = ws[i + 1]; if (a.parts.length === 1 && a.parts[0].t != null && /^[0-9٠-٩]+$/.test(a.parts[0].t) && b.parts[0] && b.parts[0].f) { ws[i] = b; ws[i + 1] = a; i++ } }\n"
            "    for (const wd of ws) {")
    return s

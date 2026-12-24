# Dec 24 2026: a locked board no longer hides the student's work — no dim layer and no bear over the writing; the student
# sees the board (and the teacher's corrections) clearly, the tools are disabled, and a small strip at the top says it is locked.
CSS = """
.lockveil,body.kid .lockveil{inset:0 0 auto 0;background:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;pointer-events:none;display:flex;justify-content:center;padding-top:8px}
.lockveil>div,body.kid .lockveil>div{flex-direction:row!important;gap:8px!important;padding:6px 14px!important;border-radius:999px!important;font-size:14px!important;font-weight:700;box-shadow:0 4px 14px rgba(30,30,70,.18)!important;opacity:.95;max-width:92%}
.lockveil>div img,.lockveil>div canvas,.lockveil>div .kv-bear,.lockveil>div [class*=bear],.lockveil>div [class*=mascot],.lockveil .kveil-a{display:none!important}
.lockveil>div>svg.ico,body.kid .lockveil>div>svg.ico{display:inline-block!important;width:16px;height:16px}
body.s-locked #sTools button:not(#kMic),body.s-locked #sTools input,body.s-locked #sTools select{opacity:.35;pointer-events:none;filter:grayscale(.6)}
"""

def apply(s, r1):
    i = s.index('</style>'); s = s[:i] + CSS + s[i:]
    s = r1(s, "S.meta = mt; S.board.locked = !!mt.locked; S.veil.hidden = !mt.locked;",
           "S.meta = mt; S.board.locked = !!mt.locked; S.veil.hidden = !mt.locked; document.body.classList.toggle('s-locked', !!mt.locked);")
    s = r1(s, "السبورة مقفلة الآن، انتظر تصحيح المعلم</div>`", "السبورة مقفلة — تابع تصحيح المعلم</div>`")
    return s

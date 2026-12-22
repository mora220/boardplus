# Mic buttons: open = green, closed = red with the crossed-out mic (teacher's top button, the student's button, the menu row).
def apply(s, r1):
    s = r1(s, "    tb.hidden = !isT; tb.classList.toggle('live', !!isT && !VC.muted);",
           "    tb.hidden = !isT; tb.classList.toggle('live', !!isT && !VC.muted); tb.classList.toggle('vcoff', !!isT && VC.muted);\n    { let ic = tb.querySelector('.vcico'); if (!ic) { ic = document.createElement('span'); ic.className = 'vcico'; const old = tb.querySelector('svg.ico, .ic3'); old ? old.replaceWith(ic) : tb.prepend(ic) } const want = VC.muted ? 'off' : 'on'; if (ic.dataset.s !== want) { ic.dataset.s = want; ic.innerHTML = VC_ICO[want] } }")
    s = r1(s, "+ `<button type=\"button\" class=\"row${VC.muted ? '' : ' live'}\" data-v=\"mic\">",
           "+ `<button type=\"button\" class=\"row${VC.muted ? ' moff' : ' live'}\" data-v=\"mic\">")
    CSS = """
/* ---------- mic: open = green, closed = red ---------- */
#tMic .vcico{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%}#tMic .vcico svg{width:19px;height:19px}
#tMic.live .vcico{background:#16a34a;color:#fff}
#tMic.vcoff .vcico{background:#dc2626;color:#fff}
.kmic{background:#dc2626;color:#fff;box-shadow:0 3px 0 #991b1b}
.kmic.live{background:#16a34a;color:#fff;box-shadow:0 3px 0 #0f7a37}
.vcpop .row.moff{background:#fee2e2;color:#991b1b}.vcpop .row.moff small{color:#b91c1c}
"""
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    return s

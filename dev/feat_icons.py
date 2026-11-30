"""Coloured toolbar: every tool keeps its own colour (a soft tint behind the icon, the full colour when it is the
active tool), so the pen, eraser, laser, quiz, games… are found at a glance. Students' names on the cards use a
clearer face and may take two lines instead of being cut to «محـ…»."""

CSS = r"""
.tb button[data-t],.tb button[data-x],.tb button[data-ld]{color:var(--ic,var(--ink));background:color-mix(in srgb,var(--ic,var(--ink)) 9%,transparent);transition:background .15s,transform .15s}
.tb button[data-t]:hover,.tb button[data-x]:hover,.tb button[data-ld]:hover{background:color-mix(in srgb,var(--ic,var(--ink)) 18%,transparent);transform:translateY(-1px)}
.tb button[data-t].on{background:var(--ic,var(--accent));color:#fff;box-shadow:0 3px 0 color-mix(in srgb,var(--ic,var(--accent)) 65%,#000)}
.tb .ico{stroke-width:2.1}
.tb [data-t="pen"]{--ic:#6c4ce6}.tb [data-t="cal"]{--ic:#b23a7a}.tb [data-t="smart"]{--ic:#0e9488}.tb [data-t="hl"]{--ic:#d99100}
.tb [data-t="er"]{--ic:#e0566a}.tb [data-t="lasso"]{--ic:#2f7fd3}.tb [data-t="laser"]{--ic:#e0242f}.tb [data-t="text"]{--ic:#3b4a8c}
.tb [data-i="undo"],.tb [data-i="redo"]{--ic:#5b6190}
.tb [data-i="move"]{--ic:#2f7fd3}.tb [data-i="bg"]{--ic:#8a6cd8}.tb [data-i="clist"]{--ic:#0e8fb0}.tb [data-i="trophy"]{--ic:#1f9d55}
.tb [data-i="show"]{--ic:#0e9f6e}.tb [data-i="ai"]{--ic:#7b3fc4}.tb [data-i="game"]{--ic:#e07b16}.tb [data-i="full"]{--ic:#4a5280}.tb [data-i="trash"]{--ic:#e0242f}
.tb [data-i="hand"]{--ic:#e8a10f}.tb [data-i="img"],.tb [data-i="photo"]{--ic:#2f7fd3}
.sc .nm{font-family:"Tajawal",var(--f-display),sans-serif;font-weight:800;font-size:15px;line-height:1.2}
.sc .nm span{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "`<button data-ld=\"${i}\" title=\"${x.label}\"", "`<button data-ld=\"${i}\" data-i=\"${x.icon}\" title=\"${x.label}\"")
    s = rep(s, "`<button data-x=\"${i}\" title=\"${x.label}\"", "`<button data-x=\"${i}\" data-i=\"${x.icon}\" title=\"${x.label}\"")
    return s

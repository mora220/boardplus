"""Admin dashboard: under every teacher who is in a class now, how many students are in that class (online now, and
how many joined in all). Each live class's student list is followed live while the dashboard is open."""


def apply(s, rep):
    s = rep(s, "    const draw = () => {\n      drawStats();",
            "    const rc = {}, rsub = {};                                                   // live classes: students online / joined\n"
            "    const follow = code => { if (rsub[code]) return; rsub[code] = DB.onValue(`sessions/${code}/roster`, x => { const r = Object.values(x || {}).filter(y => y && y.name); rc[code] = { on: r.filter(y => y.online).length, all: r.length }; draw() }); uns.push(rsub[code]) };\n"
            "    const draw = () => {\n      drawStats();")
    s = rep(s, "          <div class=\"tinfo\"><b>${esc(t.name)}</b><span dir=\"ltr\">${esc(t.email || '')}</span><span>${t.sessions || 0} حصة · آخر دخول ${fmtD(t.last)}</span></div>",
            "          <div class=\"tinfo\"><b>${esc(t.name)}</b><span dir=\"ltr\">${esc(t.email || '')}</span><span>${t.sessions || 0} حصة · آخر دخول ${fmtD(t.last)}</span>${live ? (follow(t.live.code), `<span class=\"tstu\">👥 ${rc[t.live.code] ? `${rc[t.live.code].on} طالب متصل الآن${rc[t.live.code].all > rc[t.live.code].on ? ` من ${rc[t.live.code].all} دخلوا الحصة` : ''}` : '…'}</span>`) : ''}</div>")
    s = rep(s, '.selbox{', '.tinfo .tstu{color:#14895a;font-weight:700}\n.selbox{')
    return s

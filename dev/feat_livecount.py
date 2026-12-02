"""Admin dashboard: under every teacher who is in a class now, how many students are in that class (online now, and
how many joined in all). Each live class's student list is read every 15 s while the dashboard is open (plain requests, so watching many classes never opens extra live connections or trips the «disconnected» warning)."""


def apply(s, rep):
    s = rep(s, "    const draw = () => {\n      drawStats();",
            "    const rc = {}, rsub = {};                                                   // live classes: students online / joined\n"
            "    const follow = code => { if (rsub[code]) return; const poll = () => DB.get(`sessions/${code}/roster`).then(x => { const r = Object.values(x || {}).filter(y => y && y.name), n = { on: r.filter(y => y.online).length, all: r.length }; if (!rc[code] || rc[code].on !== n.on || rc[code].all !== n.all) { rc[code] = n; draw() } }).catch(() => {}); poll(); const iv = setInterval(poll, 15000); rsub[code] = 1; uns.push(() => clearInterval(iv)) };   // polled over plain requests: no extra live connections\n"
            "    const draw = () => {\n      drawStats();")
    s = rep(s, "          <div class=\"tinfo\"><b>${esc(t.name)}</b><span dir=\"ltr\">${esc(t.email || '')}</span><span>${t.sessions || 0} حصة · آخر دخول ${fmtD(t.last)}</span></div>",
            "          <div class=\"tinfo\"><b>${esc(t.name)}</b><span dir=\"ltr\">${esc(t.email || '')}</span><span>${t.sessions || 0} حصة · آخر دخول ${fmtD(t.last)}</span>${live ? (follow(t.live.code), `<span class=\"tstu\">👥 ${rc[t.live.code] ? `${rc[t.live.code].on} طالب متصل الآن${rc[t.live.code].all > rc[t.live.code].on ? ` من ${rc[t.live.code].all} دخلوا الحصة` : ''}` : '…'}</span>`) : ''}</div>")
    # the «disconnected» warning: only when the link is really down for a while, not right after the phone wakes up
    s = rep(s, "if (DB.mode === 'cloud') DB.connected(ok => { if (!ok) setTimeout(() => { if ($('#tConn').classList.contains('bad')) toast(",
            "if (DB.mode === 'cloud') DB.connected(ok => { if (!ok) setTimeout(() => { if ($('#tConn').classList.contains('bad') && !document.hidden && Date.now() - (window.BP_VIS || 0) > 12000) toast(")
    s = rep(s, "}, 6000) });", "}, 12000) });")
    s = rep(s, "/* ======================= STUDENT ======================= */", "window.BP_VIS = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden) window.BP_VIS = Date.now() });\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, '.selbox{', '.tinfo .tstu{color:#14895a;font-weight:700}\n.selbox{')
    return s

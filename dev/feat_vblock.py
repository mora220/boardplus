# Dec 24 2026: muting a student really silences him. The teacher's ✕ also blocks the student (sessions/<code>/vblock/<sid>,
# written by the teacher only; the server refuses a blocked student's microphone), every listener mutes a closed or
# blocked microphone on its own side (so an old or misbehaving student page cannot keep talking), and the teacher can
# unblock from the voice menu. Allowing student microphones again clears all blocks.

def apply(s, r1):
    s = r1(s, "  VC.uns.push(DB.onValue(`sessions/${code}/meta/vmic`, v => {         // the teacher decides whether students may talk",
           "  VC.uns.push(DB.onValue(`sessions/${code}/vblock`, v => {             // students the teacher has silenced\n"
           "    VC.blk = v || {};\n"
           "    if (VC.key !== 't' && VC.blk[VC.key] === true && VC.mic && !VC.muted) { vcMicOff(); toast('المعلم قفل مايكك') }\n"
           "    vcGate(); vcUI();\n"
           "  }));\n"
           "  VC.uns.push(DB.onValue(`sessions/${code}/meta/vmic`, v => {         // the teacher decides whether students may talk")
    s = r1(s, "    VC.allow = v === true;\n", "    VC.allow = v === true; vcGate();\n")
    s = r1(s, "    vcSync(); vcUI();\n  }));", "    vcSync(); vcGate(); vcUI();\n  }));")
    s = r1(s, "const vcOpen = () =>",
           "/* a listener only plays a student's microphone while it is open, allowed and not blocked — whatever that student's page does */\n"
           "function vcAudible(k) { if (k === 't') return true; const x = (VC.list || {})[k]; return !!(x && x.m !== true && VC.allow && !(VC.blk || {})[k]) }\n"
           "function vcGate() { VC.els.forEach((el, k) => { el.muted = !vcAudible(k) }) }\n"
           "const vcOpen = () =>")
    s = r1(s, "  el.srcObject = new MediaStream([track]);\n", "  el.srcObject = new MediaStream([track]); el.muted = !vcAudible(key);\n")
    s = r1(s, "const vcOpen = () => Object.entries(VC.list || {}).filter(([k, x]) => k !== 't' && x && x.s && x.m !== true);",
           "const vcOpen = () => Object.entries(VC.list || {}).filter(([k, x]) => k !== 't' && x && x.s && x.m !== true && !(VC.blk || {})[k]);")
    # the student's button: hidden while blocked; pressing it explains why
    s = r1(s, "  const sb = $('#kMic'); if (sb) { sb.hidden = !(isS && (VC.allow || !VC.muted));",
           "  const sb = $('#kMic'); if (sb) { sb.hidden = !(isS && ((VC.allow && !(VC.blk || {})[VC.key]) || !VC.muted));")
    s = r1(s, "  if (e.target.closest('#kMic')) { VC.muted ? (VC.allow ? vcMicOn() : toast('المعلم لم يفتح المايكات بعد')) : vcMicOff(); return }",
           "  if (e.target.closest('#kMic')) { VC.muted ? ((VC.blk || {})[VC.key] ? toast('المعلم قفل مايكك') : VC.allow ? vcMicOn() : toast('المعلم لم يفتح المايكات بعد')) : vcMicOff(); return }")
    # teacher: ✕ mutes and blocks; allowing again clears the blocks; blocked students listed with an unblock button
    s = r1(s, "  else if (v === 'allow') { DB.update(`sessions/${VC.code}/meta`, { vmic: !VC.allow }).catch(() => {}); if (VC.allow) vcMuteAll() }",
           "  else if (v === 'allow') { DB.update(`sessions/${VC.code}/meta`, { vmic: !VC.allow }).catch(() => {}); if (VC.allow) vcMuteAll(); else DB.remove(`sessions/${VC.code}/vblock`).catch(() => {}) }\n"
           "  else if (b.dataset.ub) { DB.remove(`sessions/${VC.code}/vblock/${b.dataset.ub}`).catch(() => {}); toast('اتفك القفل، يقدر يفتح المايك تاني') }")
    s = r1(s, "  else if (b.dataset.k) DB.update(`${VC.base}/${b.dataset.k}`, { m: true }).catch(() => {});",
           "  else if (b.dataset.k) { const k = b.dataset.k; DB.update(`${VC.base}/${k}`, { m: true }).catch(() => {}); DB.set(`sessions/${VC.code}/vblock/${k}`, true).catch(() => {}); VC.blk = Object.assign({}, VC.blk, { [k]: true }); vcGate(); vcUI(); toast('اتقفل مايكه، ومش هيقدر يفتحه إلا لما تفك القفل') }")
    s = r1(s, "  const b = e.target.closest('.vcpop [data-v], .vcpop .p[data-k]'); if (!b || VC.key !== 't') return;",
           "  const b = e.target.closest('.vcpop [data-v], .vcpop .p[data-k], .vcpop [data-ub]'); if (!b || VC.key !== 't') return;")
    s = r1(s, ": '<span class=\"none\">مفيش طالب فاتح المايك</span>'}</div>`;",
           ": '<span class=\"none\">مفيش طالب فاتح المايك</span>'}</div>`\n"
           "    + (() => { const bl = Object.keys(VC.blk || {}).filter(k => VC.blk[k] === true); if (!bl.length) return ''; const nm = k => { try { const x = T.st.get(k); if (x && x.info && x.info.name) return x.info.name } catch (e) {} return ((VC.list || {})[k] || {}).n || 'طالب' }; return `<div class=\"ppl\"><span class=\"none\">مقفول عليهم:</span>${bl.map(k => `<button type=\"button\" class=\"p\" data-ub=\"${esc(k)}\" title=\"فك القفل\">🔒 ${esc(nm(k))} · فك</button>`).join('')}</div>` })();")
    s = r1(s, "if (!d.contains(e.target) && !btn.contains(e.target)) { d.remove();", "if (e.target.isConnected && !d.contains(e.target) && !btn.contains(e.target)) { d.remove();")
    return s

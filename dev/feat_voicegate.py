# BoardPlus live voice for chosen teachers only (the admin switches each one on), a monthly usage meter and a cap.
# BoardPro keeps voice for everyone. Screen sharing stays BoardPro-only (gate = voice limited on this site).

CODE = r'''
/* ======================= live voice: usage meter (every listener reports the audio it received) ======================= */
const VCU = { last: 0 };
setInterval(async () => {
  if (!VC.pc || !VC.code) { VCU.last = 0; return }
  try { let b = 0; (await VC.pc.getStats()).forEach(r => { if (r.type === 'inbound-rtp' && (r.kind === 'audio' || r.mediaType === 'audio')) b += r.bytesReceived || 0 });
    const d = VCU.last ? b - VCU.last : 0; VCU.last = b;
    if (d > 0) fetch('/api/voice/use?code=' + VC.code, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ b: d }) }).catch(() => {});
  } catch (e) {}
}, 60000);
const gbTxt = b => { const g = (+b || 0) / 1e9; return g < .1 ? ((+b || 0) / 1e6).toFixed(0) + ' ميجا' : g.toFixed(g < 10 ? 2 : 1) + ' جيجا' };
'''


def apply(s, r1):
    # the voice check follows the class: the site may allow it for this teacher only
    s = r1(s, "  if (VC.on === null) { try { const r = await fetch('/api/voice/cfg'); VC.on = r.ok && (await r.json()).on === true } catch (e) { VC.on = false } }",
           "  if (VC.onCode !== code || (!VC.on && Date.now() - (VC.onT || 0) > 60000)) { VC.onCode = code; VC.onT = Date.now(); try { const r = await fetch('/api/voice/cfg?code=' + code), j = r.ok ? await r.json() : {}; VC.on = j.on === true; VC.gate = !!j.gate } catch (e) { VC.on = false } }")
    s = r1(s, "/* ======================= natural sounds (CC0 recordings in /snd) ======================= */", CODE.strip() + "\n\n/* ======================= natural sounds (CC0 recordings in /snd) ======================= */")
    # screen sharing: BoardPro only
    s = r1(s, "if (b) b.hidden = !(VC.on && role === 't'", "if (b) b.hidden = !(VC.on && !VC.gate && role === 't'")
    s = r1(s, "if (role === 's' && S.code && !S.kicked && VC.on && SS.subCode !== S.code)", "if (role === 's' && S.code && !S.kicked && VC.on && !VC.gate && SS.subCode !== S.code)")
    # admin panel: a switch per teacher, the month's usage and the cap
    s = r1(s, '    <label class="aiauto"><input type="checkbox" id="aApprove"> المعلمين الجدد يحتاجون موافقتي قبل ما يبدأون</label>',
           '    <label class="aiauto"><input type="checkbox" id="aApprove"> المعلمين الجدد يحتاجون موافقتي قبل ما يبدأون</label>\n    <div class="avoice" id="aVoice"></div>')
    s = r1(s, "      $v('#aStats').innerHTML = tiles.map(([n, l]) => `<div class=\"atile\"><b class=\"num\">${n}</b><span>${l}</span></div>`).join('');",
           """      $v('#aStats').innerHTML = tiles.map(([n, l]) => `<div class="atile"><b class="num">${n}</b><span>${l}</span></div>`).join('');
      { const mo = new Date().toISOString().slice(0, 7), u = ((stats.voice || {})[mo] || {}), cap = +settings.voiceCap || 800, used = (+u.b || 0) / 1e9, on = Object.values(list).filter(t => t && t.voice === true).length, pc = Math.min(100, used / cap * 100);
        const vb = $v('#aVoice'); if (vb && !vb.contains(document.activeElement)) vb.innerHTML = `<b>🎙️ الصوت المباشر</b><span>${on} معلم مفعّل له</span><span class="avbar" title="${pc.toFixed(1)}%"><i style="width:${pc}%;background:${pc > 85 ? '#ef4444' : pc > 60 ? '#f59e0b' : '#22c55e'}"></i></span><span>الشهر ده: <b>${gbTxt(u.b)}</b> من ${cap} جيجا ${pc >= 100 ? '· <b style="color:#ef4444">الصوت متقفل لحد الشهر الجاي</b>' : ''}</span><label>الحد الشهري <input class="inp num" id="aVCap" type="number" min="10" max="1000" step="10" value="${cap}"> جيجا</label><small class="muted">الـ ١٠٠٠ جيجا الأولى كل شهر مجانية. لو الاستهلاك وصل للحد، الصوت يتقفل لوحده لحد أول الشهر.</small>`;
        const ci = $v('#aVCap'); if (ci) ci.onchange = e => { const n = Math.max(10, Math.min(1000, Math.round(+e.target.value || 800))); DB.set('settings/voiceCap', n); toast(`الحد الشهري للصوت: ${n} جيجا`) } }""")
    s = r1(s, "    uns.push(DB.onValue('settings', x => { settings = x || {}; $v('#aApprove').checked = settings.approve === true }));",
           "    uns.push(DB.onValue('settings', x => { settings = x || {}; $v('#aApprove').checked = settings.approve === true; drawStats() }));")
    s = r1(s, "          <button class=\"btn\" data-act=\"toggle\">${t.active ? 'إيقاف' : 'تفعيل'}</button>",
           "          <button class=\"btn tvc${t.voice === true ? ' on' : ''}\" data-act=\"voice\" title=\"${t.voice === true ? 'الصوت المباشر مفعّل له — اضغط للإيقاف' : 'تفعيل الصوت المباشر لهذا المعلم'}\">🎙️ ${t.voice === true ? 'الصوت شغال' : 'الصوت'}${(() => { const x = (((stats.voice || {})[new Date().toISOString().slice(0, 7)] || {}).t || {})[id]; return x ? ` · ${gbTxt(x)}` : '' })()}</button>\n          <button class=\"btn\" data-act=\"toggle\">${t.active ? 'إيقاف' : 'تفعيل'}</button>")
    s = r1(s, "      if (b.dataset.act === 'toggle') { DB.update(`teachers/${id}`, { active: !t.active, suspended: t.active ? true : null });",
           "      if (b.dataset.act === 'voice') { DB.update(`teachers/${id}`, { voice: t.voice === true ? null : true }); toast(t.voice === true ? `اتقفل الصوت عند ${t.name}` : `🎙️ اتفعّل الصوت المباشر عند ${t.name} (يبدأ من الحصة الجاية)`); return }\n      if (b.dataset.act === 'toggle') { DB.update(`teachers/${id}`, { active: !t.active, suspended: t.active ? true : null });")
    CSS = """
/* ---------- admin: live voice ---------- */
.avoice{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:10px 12px;border:1.5px solid var(--line,#e3e7f0);border-radius:14px;margin:8px 0;font-size:13.5px}
.avoice .avbar{flex:1;min-width:120px;height:10px;border-radius:99px;background:#eef1f6;overflow:hidden}.avoice .avbar i{display:block;height:100%;border-radius:99px}
.avoice .inp{width:80px;display:inline-block;padding:4px 8px}.avoice small{flex-basis:100%}
.trow .tvc{white-space:nowrap}.trow .tvc.on{background:#dcfce7;color:#166534;border-color:#86efac}
"""
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    return s

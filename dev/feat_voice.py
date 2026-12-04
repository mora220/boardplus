"""Live voice in the class (BoardPro only): like a Zoom call, audio only.
Everyone in the class hears the teacher and any student whose microphone is open. The teacher's mic is in the top
icons with a menu: open/close his own mic, let students open theirs (off by default), mute one student or everyone.
Students get a mic button in their top bar only while the teacher allows it. The voice goes through
Cloudflare Realtime (an SFU), so each device sends its voice once whatever the class size. The bar only appears
when the server has a Realtime app configured (/api/voice/cfg), so BoardPlus itself shows nothing."""

CSS = r"""
#tMic{--ic:#16a34a;position:relative}
#tMic.live .ico{background:var(--ic);color:#fff}
#tMic.talk .ico{box-shadow:0 0 0 3px color-mix(in srgb,var(--ic) 35%,transparent)}
#tMic .vcn{position:absolute;top:0;inset-inline-end:0;min-width:17px;height:17px;padding:0 4px;border-radius:99px;background:#e0243c;color:#fff;font:800 10.5px/17px var(--f-body,inherit);text-align:center}
.vcpop{position:fixed;z-index:80;width:270px;background:var(--surface);border-radius:16px;padding:12px;box-shadow:0 20px 40px -16px rgba(0,0,0,.4),0 0 0 1px var(--line);display:grid;gap:8px;direction:rtl;font:600 13px var(--f-body,inherit);color:var(--ink)}
.vcpop h4{margin:0 0 2px;font:800 14px var(--f-display,inherit)}
.vcpop .row{display:flex;align-items:center;gap:10px;width:100%;border:0;border-radius:12px;padding:9px 10px;background:var(--surface-2,#f4f4fb);color:var(--ink);font:inherit;cursor:pointer;text-align:start}
.vcpop .row svg{width:20px;height:20px;flex:none}
.vcpop .row b{flex:1}
.vcpop .row small{color:var(--muted);font-weight:700}
.vcpop .row.live{background:#dcfce7;color:#14532d}.vcpop .row.live small{color:#15803d}
.vcpop .sw{width:38px;height:22px;border-radius:99px;background:#cbd5e1;position:relative;flex:none;transition:background .15s}
.vcpop .sw::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:inset-inline-start .15s}
.vcpop .on .sw{background:#16a34a}.vcpop .on .sw::after{inset-inline-start:19px}
.vcpop .row.danger{background:#fee2e2;color:#991b1b}
.vcpop .ppl{display:flex;flex-wrap:wrap;gap:6px}
.vcpop .p{border:0;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:99px;background:var(--surface-2,#f1f5f9);color:var(--ink);font:700 12px var(--f-body,inherit);cursor:pointer}
.vcpop .p.talk{background:#16a34a;color:#fff}
.vcpop .none{color:var(--muted);font-size:12px}
.kmic.live{background:#16a34a;color:#fff;box-shadow:0 3px 0 #0f7a37}
#vcSnd{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147482990;border:0;border-radius:99px;padding:10px 18px;background:#fbbf24;color:#141a33;font:800 14px var(--f-body,inherit);box-shadow:0 10px 24px -10px rgba(0,0,0,.5);cursor:pointer}
"""

JS = r"""
/* ======================= live voice (BoardPro): the class hears the teacher and open microphones ======================= */
const VC = { on: null, allow: false, ctx: '', code: '', key: '', name: '', base: '', pc: null, sid: '', mic: null, tx: null, muted: true, list: {}, pulled: new Map(), byMid: new Map(), q: Promise.resolve(), uns: [], els: new Map(), lastAll: 0, fail: new Map(), blocked: false };
const VC_ICO = { on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 9.5V6a3 3 0 00-5.8-1M9 9v2a3 3 0 004.6 2.5M5.5 11a6.5 6.5 0 0010.9 4.8M18.5 11a6.4 6.4 0 01-.5 2.4M12 17.5V21M3 3l18 18"/></svg>' };
async function vcApi(op, q, method, body) {
  const r = await fetch('/api/voice/' + op + '?' + new URLSearchParams(q), { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok || j.errorCode) throw new Error(j.errorDescription || j.error || ('voice ' + r.status)); return j;
}
const vcRun = f => (VC.q = VC.q.then(f).catch(e => console.warn('[voice]', e)));     // one negotiation at a time
async function vcPC() {
  if (VC.pc) return VC.pc;
  const j = await vcApi('new', { code: VC.code }, 'POST');
  const pc = new RTCPeerConnection({ iceServers: j.iceServers || [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle' });
  pc.ontrack = e => { const key = VC.byMid.get(e.transceiver.mid); if (key) vcPlay(key, e.track) };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && VC.pc === pc) { vcLeave(); setTimeout(() => vcTick(), 1500) } };
  VC.sid = j.sessionId; VC.pc = pc; return pc;
}
function vcLinked(pc, ms) {                            // wait until the audio connection is up
  return new Promise(ok => { if (pc.connectionState === 'connected') return ok(true); const t0 = Date.now(), iv = setInterval(() => { if (pc.connectionState === 'connected' || Date.now() - t0 > ms) { clearInterval(iv); ok(pc.connectionState === 'connected') } }, 150) });
}
async function vcReneg(res) {
  if (!res.requiresImmediateRenegotiation) return;
  await VC.pc.setRemoteDescription(res.sessionDescription);
  const ans = await VC.pc.createAnswer(); await VC.pc.setLocalDescription(ans);
  await vcApi('reneg', { sid: VC.sid }, 'PUT', { sessionDescription: { type: 'answer', sdp: VC.pc.localDescription.sdp } });
}
function vcPlay(key, track) {
  let el = VC.els.get(key); if (!el) { el = document.createElement('audio'); el.autoplay = true; el.playsInline = true; el.style.display = 'none'; document.body.appendChild(el); VC.els.set(key, el) }
  el.srcObject = new MediaStream([track]);
  el.play().catch(() => { VC.blocked = true; vcUI() });
}
async function vcPull(key, x) {
  const pc = await vcPC();
  const res = await vcApi('tracks', { sid: VC.sid }, 'POST', { tracks: [{ location: 'remote', sessionId: x.s, trackName: x.tr }] });
  const t = (res.tracks || [])[0]; if (t && t.mid && !t.errorCode) { VC.byMid.set(t.mid, key); VC.pulled.set(key, { s: x.s, mid: t.mid }) }
  await vcReneg(res);                                   // always finish the exchange, even when the track was not ready
  if (!t || t.errorCode || !t.mid) throw new Error((t && t.errorDescription) || 'pull');
}
function vcDrop(key) {
  const p = VC.pulled.get(key); VC.pulled.delete(key);
  const el = VC.els.get(key); if (el) { el.srcObject = null; el.remove(); VC.els.delete(key) }
  if (p && VC.pc) vcRun(() => vcApi('close', { sid: VC.sid }, 'PUT', { tracks: [{ mid: p.mid }], force: true }).catch(() => {}));
}
function vcSync() {                                    // pull every open microphone, drop the ones that left
  for (const [key, x] of Object.entries(VC.list || {})) {
    if (key === VC.key || !x || !x.s || !x.tr) continue;
    const p = VC.pulled.get(key); if (p && p.s === x.s) continue;
    if (p) vcDrop(key);
    if (Date.now() - (VC.fail.get(key) || 0) < 4000) continue;
    VC.pulled.set(key, { s: x.s, mid: '' });
    vcRun(() => vcPull(key, x).catch(e => { VC.pulled.delete(key); VC.fail.set(key, Date.now()); setTimeout(vcSync, 4200); throw e }));
  }
  for (const key of [...VC.pulled.keys()]) if (!(VC.list || {})[key] || !(VC.list[key] || {}).s) vcDrop(key);
}
async function vcMicOn() {
  if (!VC.mic) {
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) }
    catch (e) { toast('لازم تسمح للموقع باستخدام المايك من إعدادات المتصفح', true); return }
    VC.mic = st.getAudioTracks()[0];
    await new Promise((ok, no) => vcRun(async () => {
      try {
        const pc = await vcPC();
        VC.tx = pc.addTransceiver(VC.mic, { direction: 'sendonly' });
        const off = await pc.createOffer(); await pc.setLocalDescription(off);
        const res = await vcApi('tracks', { sid: VC.sid }, 'POST', { sessionDescription: { type: 'offer', sdp: pc.localDescription.sdp }, tracks: [{ location: 'local', mid: VC.tx.mid, trackName: 'mic' }] });
        await pc.setRemoteDescription(res.sessionDescription);
        if (!(await vcLinked(pc, 12000))) throw new Error('no link'); ok();
      } catch (e) { no(e); throw e }
    })).catch(() => { toast('تعذر تشغيل المايك، حاول مرة ثانية', true); try { VC.mic.stop() } catch (e) {} VC.mic = null });
    if (!VC.mic) return;
    const p = `${VC.base}/${VC.key}`;
    await DB.set(p, { s: VC.sid, tr: 'mic', m: false, n: VC.name }).catch(() => {});
    DB.onDisconnect(p, null);
  }
  VC.mic.enabled = true; VC.muted = false; DB.update(`${VC.base}/${VC.key}`, { m: false }).catch(() => {}); vcUI();
}
function vcMicOff(silent) {
  if (VC.mic) VC.mic.enabled = false; VC.muted = true;
  if (VC.mic && !silent) DB.update(`${VC.base}/${VC.key}`, { m: true }).catch(() => {}); vcUI();
}
function vcLeave() {
  VC.uns.forEach(u => { try { u() } catch (e) {} }); VC.uns = [];
  if (VC.mic && VC.base) { DB.cancelDisconnect(`${VC.base}/${VC.key}`); DB.remove(`${VC.base}/${VC.key}`).catch(() => {}) }
  try { VC.mic && VC.mic.stop() } catch (e) {} VC.mic = null; VC.tx = null; VC.muted = true;
  try { VC.pc && VC.pc.close() } catch (e) {} VC.pc = null; VC.sid = '';
  VC.els.forEach(el => { el.srcObject = null; el.remove() }); VC.els.clear(); VC.pulled.clear(); VC.byMid.clear(); VC.list = {}; VC.q = Promise.resolve(); VC.blocked = false; VC.allow = false;
  VC.ctx = ''; vcUI(); const pop = $('.vcpop'); if (pop) pop.remove();
}
function vcEnter(ctx, code, key, name) {
  VC.ctx = ctx; VC.code = code; VC.key = key; VC.name = name; VC.base = `sessions/${code}/voice`; VC.allow = false;
  VC.uns.push(DB.onValue(VC.base, v => {
    VC.list = v || {};
    const me = VC.list[VC.key];
    if (VC.mic && !VC.muted && me && me.m === true) { vcMicOff(true); if (VC.key !== 't') toast('المعلم قفل المايك') }
    vcSync(); vcUI();
  }));
  VC.uns.push(DB.onValue(`sessions/${code}/meta/vmic`, v => {         // the teacher decides whether students may talk
    VC.allow = v === true;
    if (!VC.allow && VC.key !== 't' && VC.mic && !VC.muted) { vcMicOff(); toast('المعلم قفل المايكات') }
    vcUI();
  }));
  vcUI();
}
const vcOpen = () => Object.entries(VC.list || {}).filter(([k, x]) => k !== 't' && x && x.s && x.m !== true);
function vcUI() {
  const isT = VC.ctx && VC.key === 't', isS = VC.ctx && VC.key !== 't';
  const tb = $('#tMic'); if (tb) {
    tb.hidden = !isT; tb.classList.toggle('live', !!isT && !VC.muted);
    const n = isT ? vcOpen().length : 0; let c = tb.querySelector('.vcn'); if (n && !c) { c = document.createElement('span'); c.className = 'vcn'; tb.appendChild(c) } if (c) { c.hidden = !n; c.textContent = n }
  }
  const sb = $('#kMic'); if (sb) { sb.hidden = !(isS && (VC.allow || !VC.muted)); sb.classList.toggle('live', !VC.muted); sb.innerHTML = VC.muted ? VC_ICO.off : VC_ICO.on; sb.title = VC.muted ? 'افتح المايك' : 'اقفل المايك' }
  let snd = $('#vcSnd'); if (VC.ctx && VC.blocked) { if (!snd) { snd = document.createElement('button'); snd.id = 'vcSnd'; snd.type = 'button'; snd.textContent = '🔊 اضغط لتشغيل الصوت'; document.body.appendChild(snd) } } else if (snd) snd.remove();
  const pop = $('.vcpop'); if (pop) { if (isT) vcPopFill(pop); else pop.remove() }
}
function vcPopFill(d) {
  const ppl = vcOpen();
  d.innerHTML = '<h4>🎙️ الصوت في الحصة</h4>'
    + `<button type="button" class="row${VC.muted ? '' : ' live'}" data-v="mic">${VC.muted ? VC_ICO.off : VC_ICO.on}<b>مايكي</b><small>${VC.muted ? 'مقفول' : 'مفتوح، الكل يسمعك'}</small></button>`
    + `<button type="button" class="row${VC.allow ? ' on' : ''}" data-v="allow"><b>السماح للطلاب بفتح المايك</b><span class="sw"></span></button>`
    + `<button type="button" class="row danger" data-v="all"><b>قفل مايكات الجميع</b></button>`
    + `<div class="ppl">${ppl.length ? ppl.map(([k, x]) => `<button type="button" class="p" data-k="${esc(k)}" title="اضغط لقفل مايكه">🎙️ ${esc(x.n || 'طالب')} ✕</button>`).join('') : '<span class="none">مفيش طالب فاتح المايك</span>'}</div>`;
}
function vcPop(btn) {
  const old = $('.vcpop'); if (old) { old.remove(); return }
  const d = document.createElement('div'); d.className = 'vcpop'; vcPopFill(d); document.body.appendChild(d);
  const r = btn.getBoundingClientRect(); d.style.top = (r.bottom + 8) + 'px'; d.style.left = Math.max(8, Math.min(innerWidth - d.offsetWidth - 8, r.left + r.width / 2 - d.offsetWidth / 2)) + 'px';
  setTimeout(() => document.addEventListener('click', function off(e) { if (!d.isConnected) return document.removeEventListener('click', off); if (!d.contains(e.target) && !btn.contains(e.target)) { d.remove(); document.removeEventListener('click', off) } }), 0);
}
function vcMuteAll() { const u = {}; for (const [k] of vcOpen()) u[k + '/m'] = true; if (Object.keys(u).length) DB.update(VC.base, u).catch(() => {}) }
document.addEventListener('click', e => {
  if (e.target.closest('#tMic')) { e.stopPropagation(); vcPop(e.target.closest('#tMic')); return }
  if (e.target.closest('#kMic')) { VC.muted ? (VC.allow ? vcMicOn() : toast('المعلم لم يفتح المايكات بعد')) : vcMicOff(); return }
  if (e.target.closest('#vcSnd')) { VC.blocked = false; VC.els.forEach(a => a.play().catch(() => { VC.blocked = true; vcUI() })); vcUI(); return }
  const b = e.target.closest('.vcpop [data-v], .vcpop .p[data-k]'); if (!b || VC.key !== 't') return;
  const v = b.dataset.v;
  if (v === 'mic') VC.muted ? vcMicOn() : vcMicOff();
  else if (v === 'allow') { DB.update(`sessions/${VC.code}/meta`, { vmic: !VC.allow }).catch(() => {}); if (VC.allow) vcMuteAll() }
  else if (v === 'all') { DB.update(`sessions/${VC.code}/meta`, { vmic: false }).catch(() => {}); vcMuteAll(); toast('تم قفل مايكات الجميع') }
  else if (b.dataset.k) DB.update(`${VC.base}/${b.dataset.k}`, { m: true }).catch(() => {});
}, true);
setInterval(() => {                                    // who is talking (from the audio levels the browser already measures)
  if (!VC.pc || !VC.ctx) return;
  const lv = new Map();
  for (const r of VC.pc.getReceivers()) { const tx = VC.pc.getTransceivers().find(t => t.receiver === r), key = tx && VC.byMid.get(tx.mid); if (!key) continue; const s = (r.getSynchronizationSources ? r.getSynchronizationSources() : [])[0]; if (s && Date.now() - s.timestamp < 600) lv.set(key, s.audioLevel || 0) }
  const talk = k => (lv.get(k) || 0) > 0.04;
  document.querySelectorAll('.vcpop .p[data-k]').forEach(p => p.classList.toggle('talk', talk(p.dataset.k)));
  const tb = $('#tMic'); if (tb) tb.classList.toggle('talk', [...lv.keys()].some(talk));
}, 250);
async function vcTick() {
  let role = ''; try { role = ROLE } catch (e) {}
  let ctx = '', code = '', key = '', name = '';
  if (role === 't' && T.code && !T.watch) { code = T.code; key = 't'; name = 'المعلم'; ctx = 't:' + code }
  else if (role === 's' && S.code && S.sid && !S.kicked) { code = S.code; key = S.sid; name = S.name || ''; ctx = 's:' + code + ':' + key }
  if (ctx === VC.ctx) return;
  if (VC.ctx) vcLeave();
  if (!ctx || !window.RTCPeerConnection) return;
  if (VC.on === null) { try { const r = await fetch('/api/voice/cfg'); VC.on = r.ok && (await r.json()).on === true } catch (e) { VC.on = false } }
  if (VC.on) vcEnter(ctx, code, key, name);
}
setInterval(vcTick, 1500);
window.addEventListener('pagehide', () => { if (VC.ctx) vcLeave() });
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    ico = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/></svg>'
    s = rep(s, '<span class="hide-md">الألوان</span></button>', '<span class="hide-md">الألوان</span></button>\n    <button class="btn" id="tMic" type="button" title="الصوت: المايكات" hidden>' + ico + '<span class="hide-md">الصوت</span></button>')
    s = rep(s, '<button class="kbtn ksnd" type="button" id="kSnd"></button>', '<button class="kbtn ksnd" type="button" id="kSnd"></button>\n    <button class="kbtn ksnd kmic" type="button" id="kMic" hidden></button>')
    return s

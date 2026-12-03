"""Live voice in the class (BoardPro only): like a Zoom call, audio only.
Every one in the class hears the teacher and any student whose microphone is open. Anyone can open their own
microphone; the teacher can mute one student (tap their name) or everyone at once. The voice goes through
Cloudflare Realtime (an SFU), so each device sends its voice once whatever the class size. The bar only appears
when the server has a Realtime app configured (/api/voice/cfg), so BoardPlus itself shows nothing."""

CSS = r"""
#vc{position:fixed;left:14px;bottom:14px;z-index:2147482990;display:flex;align-items:center;gap:6px;max-width:calc(100vw - 28px);background:#141a33;color:#fff;border-radius:99px;padding:5px;box-shadow:0 10px 24px -10px rgba(0,0,0,.55);font:700 13px var(--f-body,inherit);direction:rtl;user-select:none}
#vc[hidden]{display:none}
#vc button{border:0;border-radius:99px;height:34px;padding:0 12px;font:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px;background:#fff;color:#141a33;white-space:nowrap}
#vc .mic{background:#e0243c;color:#fff;min-width:34px;justify-content:center}
#vc .mic.live{background:#16a34a}
#vc .mic svg{width:18px;height:18px}
#vc .ppl{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;max-width:46vw}
#vc .ppl::-webkit-scrollbar{display:none}
#vc .p{flex:none;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:99px;background:rgba(255,255,255,.12);font-size:12px;cursor:default;transition:box-shadow .12s,background .12s}
#vc .p.talk{background:#16a34a;box-shadow:0 0 0 3px rgba(22,163,74,.35)}
#vc .p.mut{opacity:.55}
#vc.t .p.st{cursor:pointer}
#vc .all{background:transparent;color:#fecaca;border:1px solid rgba(254,202,202,.5)}
#vc .snd{background:#fbbf24;color:#141a33}
#vc .ttl{padding:0 6px;color:#cbd5e1;font-weight:600}
#vc.t{top:78px;bottom:auto}#vc.s{top:66px;bottom:auto}
@media (max-width:640px){#vc{left:8px}#vc.t{top:auto;bottom:8px}#vc .ttl{display:none}#vc .ppl{max-width:52vw}}
"""

JS = r"""
/* ======================= live voice (BoardPro): the class hears the teacher and open microphones ======================= */
const VC = { on: null, ctx: '', code: '', key: '', name: '', base: '', pc: null, sid: '', mic: null, tx: null, muted: true, list: {}, pulled: new Map(), byMid: new Map(), q: Promise.resolve(), uns: [], els: new Map(), lastAll: 0, fail: new Map(), blocked: false };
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
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && VC.pc === pc) { vcLeave(); VC.ctx = ''; setTimeout(() => vcTick(), 1500) } };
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
  el.play().then(() => {}).catch(() => { VC.blocked = true; vcUI() });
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
  VC.els.forEach(el => { el.srcObject = null; el.remove() }); VC.els.clear(); VC.pulled.clear(); VC.byMid.clear(); VC.list = {}; VC.q = Promise.resolve(); VC.blocked = false;
  const el = $('#vc'); if (el) el.hidden = true;
}
function vcEnter(ctx, code, key, name) {
  VC.ctx = ctx; VC.code = code; VC.key = key; VC.name = name; VC.base = `sessions/${code}/voice`;
  VC.uns.push(DB.onValue(VC.base, v => {
    VC.list = v || {};
    const me = VC.list[VC.key];
    if (VC.mic && !VC.muted && me && me.m === true) { vcMicOff(true); if (VC.key !== 't') toast('المعلم قفل المايك بتاعك') }
    vcSync(); vcUI();
  }));
  vcUI();
}
function vcUI() {
  let el = $('#vc'); if (!el) { el = document.createElement('div'); el.id = 'vc'; document.body.appendChild(el) }
  el.hidden = !VC.ctx; if (!VC.ctx) return;
  const isT = VC.key === 't'; el.classList.toggle('t', isT); el.classList.toggle('s', !isT);
  const ppl = Object.entries(VC.list || {}).filter(([k, x]) => x && x.s && k !== VC.key).sort((a, b) => (a[0] === 't' ? -1 : b[0] === 't' ? 1 : (a[1].m === true) - (b[1].m === true)));
  const chip = ([k, x]) => `<span class="p${k === 't' ? '' : ' st'}${x.m === true ? ' mut' : ''}" data-k="${esc(k)}" title="${isT && k !== 't' && x.m !== true ? 'اضغط لقفل مايكه' : ''}">${x.m === true ? '🔇' : '🎙️'} ${esc(k === 't' ? 'المعلم' : (x.n || 'طالب'))}</span>`;
  el.innerHTML = `<button type="button" class="mic${VC.muted ? '' : ' live'}" data-v="mic" title="${VC.muted ? 'افتح المايك' : 'اقفل المايك'}">${VC.muted ? VC_ICO.off : VC_ICO.on}<span class="ttl" style="color:inherit;padding:0">${VC.muted ? 'المايك مقفول' : 'المايك مفتوح'}</span></button>`
    + (VC.blocked ? '<button type="button" class="snd" data-v="snd">🔊 شغّل الصوت</button>' : '')
    + `<span class="ppl">${ppl.map(chip).join('')}</span>`
    + (isT && ppl.some(([k, x]) => k !== 't' && x.m !== true) ? '<button type="button" class="all" data-v="all">قفل الكل</button>' : '');
}
document.addEventListener('click', e => {
  const b = e.target.closest('#vc [data-v], #vc .p.st'); if (!b) return;
  if (b.dataset.v === 'mic') { VC.muted ? vcMicOn() : vcMicOff(); return }
  if (b.dataset.v === 'snd') { VC.blocked = false; VC.els.forEach(a => a.play().catch(() => { VC.blocked = true })); vcUI(); return }
  if (VC.key !== 't') return;
  if (b.dataset.v === 'all') { const u = {}; for (const [k, x] of Object.entries(VC.list || {})) if (k !== 't' && x && x.m !== true) u[k + '/m'] = true; if (Object.keys(u).length) DB.update(VC.base, u).catch(() => {}); return }
  const k = b.dataset.k, x = (VC.list || {})[k]; if (k && x && x.m !== true) DB.update(`${VC.base}/${k}`, { m: true }).catch(() => {});
});
setInterval(() => {                                    // who is talking (from the audio levels the browser already measures)
  if (!VC.pc || !VC.ctx) return; const el = $('#vc'); if (!el) return;
  const lv = new Map();
  for (const r of VC.pc.getReceivers()) { const tx = VC.pc.getTransceivers().find(t => t.receiver === r), key = tx && VC.byMid.get(tx.mid); if (!key) continue; const s = (r.getSynchronizationSources ? r.getSynchronizationSources() : [])[0]; if (s && Date.now() - s.timestamp < 600) lv.set(key, s.audioLevel || 0) }
  el.querySelectorAll('.p[data-k]').forEach(p => p.classList.toggle('talk', (lv.get(p.dataset.k) || 0) > 0.04));
}, 250);
async function vcTick() {
  let role = ''; try { role = ROLE } catch (e) {}
  let ctx = '', code = '', key = '', name = '';
  if (role === 't' && T.code && !T.watch) { code = T.code; key = 't'; name = 'المعلم'; ctx = 't:' + code }
  else if (role === 's' && S.code && S.sid && !S.kicked) { code = S.code; key = S.sid; name = S.name || ''; ctx = 's:' + code + ':' + key }
  if (ctx === VC.ctx) return;
  if (VC.ctx) vcLeave(); VC.ctx = '';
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
    return s

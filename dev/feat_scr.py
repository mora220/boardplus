# BoardPro: the teacher shares his screen (a window, a tab or the whole screen, with its sound when the browser
# allows) and every student watches it live, like Teams or Zoom. It rides on the same Cloudflare Realtime (SFU)
# proxy as the live voice (/api/voice/*), on its own connection. Shown only where that service is on (BoardPro).
# Sync: sessions/{code}/screen = { s: teacher's session id, v: video track name, a: audio track name | null, at }

CODE = r'''
/* ======================= screen sharing (BoardPro), like Teams / Zoom ======================= */
const SS = { st: null, pc: null, sid: '', code: '', v: null, a: null,  /* student */ spc: null, ssid: '', want: null, key: '', vid: null, min: false };
async function ssNewPC(code) {
  const j = await vcApi('new', { code }, 'POST');
  const pc = new RTCPeerConnection({ iceServers: j.iceServers || [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle' });
  return { pc, sid: j.sessionId };
}
async function ssStart() {
  if (SS.st) return ssStop();
  if (!T.code || T.watch) return toast('افتح حصة الأول', true);
  let st; try { st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 20, max: 30 }, width: { max: 1920 }, height: { max: 1080 } }, audio: true }) }
  catch (e) { if (e && e.name !== 'NotAllowedError') toast('تعذّر بدء مشاركة الشاشة', true); return }
  const v = st.getVideoTracks()[0], a = st.getAudioTracks()[0] || null; if (!v) return;
  try { v.contentHint = 'detail' } catch (e) {}
  SS.st = st; SS.code = T.code; ssUI(); toast('⏳ بنجهّز البث للطلاب…');
  try {
    const { pc, sid } = await ssNewPC(SS.code); SS.pc = pc; SS.sid = sid;
    const tv = pc.addTransceiver(v, { direction: 'sendonly', sendEncodings: [{ maxBitrate: 2500000, maxFramerate: 30 }] }), ta = a ? pc.addTransceiver(a, { direction: 'sendonly' }) : null;
    const off = await pc.createOffer(); await pc.setLocalDescription(off);
    const tracks = [{ location: 'local', mid: tv.mid, trackName: 'scr-v' }]; if (ta) tracks.push({ location: 'local', mid: ta.mid, trackName: 'scr-a' });
    const res = await vcApi('tracks', { sid }, 'POST', { sessionDescription: { type: 'offer', sdp: pc.localDescription.sdp }, tracks });
    await pc.setRemoteDescription(res.sessionDescription);
    if (!(await vcLinked(pc, 15000))) throw new Error('no link');
    const p = `sessions/${SS.code}/screen`; await DB.set(p, { s: sid, v: 'scr-v', a: ta ? 'scr-a' : null, at: DB.ts() }); DB.onDisconnect(p, null);
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && SS.pc === pc) { toast('انقطع البث، بنحاول تاني…', true); const s = SS.st; SS.st = null; ssClean(false); if (s) { SS.st = s; ssRestart() } } };
    toast('🖥 الطلاب شايفين شاشتك دلوقتي');
  } catch (e) { console.warn('[screen]', e); toast('تعذّر بث الشاشة للطلاب، حاول تاني', true); ssStop(); return }
  v.onended = () => ssStop();   // the browser's own «إيقاف المشاركة»
  ssUI();
}
async function ssRestart() { const st = SS.st; SS.st = null; try { st.getTracks().forEach(t => t.stop()) } catch (e) {} ssStart() }
function ssClean(stopTracks = true) {
  if (stopTracks && SS.st) try { SS.st.getTracks().forEach(t => t.stop()) } catch (e) {}
  try { SS.pc && SS.pc.close() } catch (e) {} SS.pc = null; SS.sid = '';
}
function ssStop() {
  if (SS.code) { DB.cancelDisconnect(`sessions/${SS.code}/screen`); DB.remove(`sessions/${SS.code}/screen`).catch(() => {}) }
  ssClean(true); SS.st = null; SS.code = ''; ssUI();
}
function ssUI() {
  const b = $('#tScr'); if (!b) return; const on = !!SS.st;
  b.classList.toggle('live', on); b.querySelector('span').textContent = on ? 'إيقاف المشاركة' : 'مشاركة الشاشة'; b.title = on ? 'إيقاف مشاركة الشاشة' : 'مشاركة الشاشة مع الطلاب (زي تيمز وزوم)';
}
/* the student: watch the teacher's screen */
async function ssWatch(x) {
  if (!x || !x.s) { SS.key = ''; ssLeave(); return }   // the teacher stopped sharing
  const key = x.s + ':' + x.v;
  if (key === SS.key) return; SS.key = key; ssLeave();
  const view = ssView(); const vid = view.querySelector('video'); view.querySelector('.ssw-st').textContent = '⏳ بيتوصّل بشاشة المعلم…';
  try {
    const { pc, sid } = await ssNewPC(S.code); if (SS.key !== key) { pc.close(); return } SS.spc = pc; SS.ssid = sid;
    const ms = new MediaStream(); vid.srcObject = ms;
    pc.ontrack = e => { ms.addTrack(e.track); vid.play().catch(() => { vid.muted = true; vid.play().catch(() => {}); view.querySelector('.ssw-snd').hidden = !ms.getAudioTracks().length }) };   // a browser that blocks sound: play muted, offer a button
    const tracks = [{ location: 'remote', sessionId: x.s, trackName: x.v }]; if (x.a) tracks.push({ location: 'remote', sessionId: x.s, trackName: x.a });
    const res = await vcApi('tracks', { sid }, 'POST', { tracks });
    if (res.requiresImmediateRenegotiation) { await pc.setRemoteDescription(res.sessionDescription); const ans = await pc.createAnswer(); await pc.setLocalDescription(ans); await vcApi('reneg', { sid }, 'PUT', { sessionDescription: { type: 'answer', sdp: pc.localDescription.sdp } }) }
    pc.onconnectionstatechange = () => { if (SS.spc !== pc) return; const s = pc.connectionState; if (s === 'connected') view.querySelector('.ssw-st').textContent = ''; if (s === 'failed') { SS.key = ''; setTimeout(() => ssWatch(SS.want), 1500) } };
    vid.onplaying = () => { view.querySelector('.ssw-st').textContent = '' };
  } catch (e) { console.warn('[screen]', e); if (SS.key === key) { SS.key = ''; view.querySelector('.ssw-st').textContent = '⏳ بنحاول نوصل تاني…'; setTimeout(() => ssWatch(SS.want), 2500) } }
}
function ssLeave() { try { SS.spc && SS.spc.close() } catch (e) {} SS.spc = null; SS.ssid = ''; const v = document.getElementById('ssView'); if (v) { const vid = v.querySelector('video'); if (vid) vid.srcObject = null; v.remove() } }
function ssView() {
  let v = document.getElementById('ssView'); if (v) return v;
  v = document.createElement('div'); v.id = 'ssView'; v.classList.toggle('min', SS.min);
  v.innerHTML = `<div class="ssw-top"><span class="ssw-live">🖥 شاشة المعلم</span><span class="ssw-st"></span><span class="grow"></span><button type="button" class="ssw-snd" hidden>🔊 تشغيل الصوت</button><button type="button" class="ssw-b" data-a="min" title="تصغير / تكبير">🗗</button><button type="button" class="ssw-b" data-a="fs" title="ملء الشاشة">⛶</button></div><video autoplay playsinline></video>`;
  v.onclick = e => { const b = e.target.closest('button'); if (!b) { if (v.classList.contains('min')) { SS.min = false; v.classList.remove('min') } return }
    const vid = v.querySelector('video');
    if (b.classList.contains('ssw-snd')) { vid.muted = false; vid.play().catch(() => {}); b.hidden = true }
    else if (b.dataset.a === 'min') { SS.min = !v.classList.contains('min'); v.classList.toggle('min', SS.min) }
    else if (b.dataset.a === 'fs') { try { document.fullscreenElement ? document.exitFullscreen() : (vid.requestFullscreen ? vid.requestFullscreen() : vid.webkitEnterFullscreen && vid.webkitEnterFullscreen()) } catch (x) {} } };
  document.body.appendChild(v); return v;
}
setInterval(() => {   // show the teacher's button where the live service is on; follow class changes
  let role = ''; try { role = ROLE } catch (e) {}
  const b = $('#tScr'); if (b) b.hidden = !(VC.on && role === 't' && T.code && !T.watch && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && !matchMedia('(pointer:coarse)').matches);
  if (SS.st && (role !== 't' || T.code !== SS.code)) ssStop();
  if (role === 's' && S.code && !S.kicked && VC.on && SS.subCode !== S.code) { if (SS.un) SS.un(); SS.subCode = S.code; SS.un = DB.onValue(`sessions/${S.code}/screen`, x => { SS.want = x; ssWatch(x) }) }
  if ((role !== 's' || !S.code) && SS.subCode) { if (SS.un) SS.un(); SS.un = null; SS.subCode = ''; SS.want = null; SS.key = ''; ssLeave() }
}, 1200);
document.addEventListener('click', e => { if (e.target.closest('#tScr')) ssStart() });
window.addEventListener('pagehide', () => { if (SS.st) ssStop() });
'''

CSS = r'''
/* ---------- screen sharing ---------- */
#tScr.live{background:#ef4444;color:#fff;border-color:#ef4444;animation:ssP 1.8s ease-in-out infinite}@keyframes ssP{50%{box-shadow:0 0 0 6px rgba(239,68,68,.25)}}
#ssView{position:fixed;inset:0;z-index:8000;background:#0b0f1a;display:flex;flex-direction:column;color:#fff;direction:rtl}
#ssView .ssw-top{display:flex;align-items:center;gap:8px;padding:8px 12px;background:rgba(0,0,0,.45);font:700 14px/1.2 var(--f-body,system-ui)}
#ssView .ssw-live{background:#ef4444;padding:4px 12px;border-radius:99px;font-weight:800}#ssView .ssw-st{opacity:.85}
#ssView .ssw-b,#ssView .ssw-snd{border:0;border-radius:10px;background:rgba(255,255,255,.16);color:#fff;font:800 15px/1 var(--f-body,system-ui);padding:8px 12px;cursor:pointer}
#ssView .ssw-snd{background:#22c55e}
#ssView video{flex:1;min-height:0;width:100%;object-fit:contain;background:#000}
#ssView.min{inset:auto;left:12px;bottom:12px;width:min(320px,46vw);height:auto;border-radius:14px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.5);cursor:pointer}
#ssView.min video{aspect-ratio:16/9;flex:none}#ssView.min .ssw-st,#ssView.min [data-a=fs]{display:none}
'''

ICON = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M12 7v6M9.5 9.5 12 7l2.5 2.5"/></svg>'


def apply(s, r1):
    s = r1(s, '    <button class="btn" id="tEnd" title="إنهاء الحصة للجميع',
           '    <button class="btn" id="tScr" type="button" title="مشاركة الشاشة مع الطلاب (زي تيمز وزوم)" hidden>' + ICON + '<span class="hide-md">مشاركة الشاشة</span></button>\n    <button class="btn" id="tEnd" title="إنهاء الحصة للجميع')
    s = r1(s, "/* ======================= natural sounds (CC0 recordings in /snd) ======================= */", CODE.strip() + "\n\n/* ======================= natural sounds (CC0 recordings in /snd) ======================= */")
    s = r1(s, "const UIH_TOP = [['tQuiz', 'كويز سريع'],", "const UIH_TOP = [['tScr', 'مشاركة الشاشة'], ['tQuiz', 'كويز سريع'],")
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    return s

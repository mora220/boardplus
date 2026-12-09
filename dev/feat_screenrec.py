"""Screen recording for the site owner (admin accounts only — they come from the ADMIN_EMAILS secret, no address in the
code), everywhere on the site: a small «⏺ تسجيل الشاشة» button floats at the bottom
of the screen (also inside full-screen views such as the football match). It records the screen / window / this tab
(the browser asks which) together with the teacher's microphone — and the tab's own sounds when the browser offers
them — with a 3-2-1 count-down, a running timer, pause/resume and stop. The video is saved on the teacher's device
(MP4 when the browser can, otherwise WebM). The button is a small floating dot that can be dragged anywhere; while
recording it shrinks to a timer and a small stop button. Phones cannot record their screen from a web page, so the button only
appears where it can work. Nothing is uploaded."""

CSS = r"""
#srec{position:fixed;left:14px;bottom:62px;z-index:2147483000;display:flex;align-items:center;gap:5px;background:#141a33;color:#fff;border-radius:99px;padding:3px;box-shadow:0 8px 20px -8px rgba(0,0,0,.55);font:700 11.5px var(--f-body,inherit);direction:ltr;user-select:none;touch-action:none;cursor:grab}
#srec[hidden]{display:none}
#srec.drag{cursor:grabbing;opacity:.85}
#srec button{border:0;border-radius:50%;width:28px;height:28px;padding:0;cursor:pointer;display:grid;place-items:center;background:#e0243c;color:#fff}
#srec .go i{width:10px;height:10px;border-radius:50%;background:#fff;display:block}
#srec .st i{width:10px;height:10px;border-radius:2px;background:#fff;display:block}
#srec.on{padding:3px 3px 3px 9px}
#srec.on .dot{width:7px;height:7px;border-radius:50%;background:#ff3b52;animation:srecB 1s infinite}
#srec .tm{font-variant-numeric:tabular-nums;min-width:34px;text-align:center}
@keyframes srecB{50%{opacity:.25}}
.srec-cd{position:fixed;inset:0;z-index:2147483001;display:grid;place-items:center;background:rgba(15,23,42,.35);color:#fff;font:900 140px/1 var(--f-display,inherit);text-shadow:0 10px 40px rgba(0,0,0,.5);pointer-events:none}
"""

JS = r"""
/* ======================= screen recording (teacher), with the microphone ======================= */
const SREC = { rec: null, chunks: [], t0: 0, acc: 0, tick: 0, streams: [], ctx: null };
function srecUI() {
  let el = $('#srec'); if (el) return el;
  el = document.createElement('div'); el.id = 'srec'; el.hidden = true; document.body.appendChild(el); srecIdle(); requestAnimationFrame(() => SREC.place && SREC.place(el)); return el;
}
function srecIdle() { const el = $('#srec'); if (!el) return; el.className = ''; el.innerHTML = '<button class="go" type="button" data-r="start" title="تسجيل الشاشة مع صوتك (اسحبه لتحريكه)"><i></i></button>' }
function srecLive() { const el = $('#srec'); el.className = 'on'; el.innerHTML = '<span class="dot"></span><span class="tm">00:00</span><button type="button" class="st" data-r="stop" title="إنهاء التسجيل وحفظه"><i></i></button>' }
// drag it anywhere; the place is remembered on this device
(function () {
  let st = null;
  const place = (el, x, y) => { x = Math.max(4, Math.min(innerWidth - el.offsetWidth - 4, x)); y = Math.max(4, Math.min(innerHeight - el.offsetHeight - 4, y)); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.bottom = 'auto'; return [x, y] };
  document.addEventListener('pointerdown', e => { const el = e.target.closest('#srec'); if (!el || e.button) return; const r = el.getBoundingClientRect(); st = { el, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false } }, true);
  document.addEventListener('pointermove', e => { if (!st) return; if (!st.moved && Math.hypot(e.clientX - st.x0, e.clientY - st.y0) < 5) return; st.moved = true; st.el.classList.add('drag'); st.pos = place(st.el, e.clientX - st.dx, e.clientY - st.dy) }, true);
  document.addEventListener('pointerup', () => { if (!st) return; st.el.classList.remove('drag'); if (st.moved) { SREC.noClick = Date.now(); try { ls.set('bp_srec_pos', JSON.stringify(st.pos)) } catch (e) {} } st = null }, true);
  SREC.place = el => { let p = null; try { p = JSON.parse(ls.get('bp_srec_pos') || 'null') } catch (e) {} if (p) place(el, p[0], p[1]) };
  addEventListener('resize', () => { const el = $('#srec'); if (el && el.style.top) place(el, parseFloat(el.style.left), parseFloat(el.style.top)) });
})();
const srecFmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function srecTime() { return (SREC.acc + (SREC.rec && SREC.rec.state === 'recording' ? Date.now() - SREC.t0 : 0)) / 1000 }
async function srecStart() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || !window.MediaRecorder) return toast('متصفحك لا يدعم تسجيل الشاشة. استخدم Chrome أو Edge على الكمبيوتر', true);
  let scr, mic = null;
  try { scr = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include', systemAudio: 'include' }) }
  catch (e) { return toast('تم إلغاء التسجيل') }
  try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }) } catch (e) { toast('بدون مايك: سيُسجَّل صوت الصفحة فقط', true) }
  // mix the microphone with the tab sounds into one audio track
  const tracks = [...scr.getVideoTracks()]; let ctx = null;
  const sa = scr.getAudioTracks(), ma = mic ? mic.getAudioTracks() : [];
  if (sa.length && !ma.length) tracks.push(...sa);                                       // only the page's sound
  else if (ma.length && !sa.length) tracks.push(...ma);                                  // only the microphone
  else if (sa.length || ma.length) { ctx = SREC.ac || new (window.AudioContext || window.webkitAudioContext)(); try { await ctx.resume() } catch (e) {} const dst = ctx.createMediaStreamDestination();
    if (sa.length) ctx.createMediaStreamSource(new MediaStream(sa)).connect(dst);
    if (ma.length) { const g = ctx.createGain(); g.gain.value = 1.2; ctx.createMediaStreamSource(new MediaStream(ma)).connect(g).connect(dst) }
    tracks.push(...dst.stream.getAudioTracks()) }
  if (tracks.length < 2) toast('التسجيل بدون صوت: اسمح للموقع بالمايك، أو فعّل «مشاركة صوت التبويب» عند اختيار الشاشة', true);
  const types = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'], type = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
  SREC.streams = [scr, mic].filter(Boolean); SREC.ctx = ctx; SREC.chunks = []; SREC.type = type;
  // 3-2-1, then record
  const cd = document.createElement('div'); cd.className = 'srec-cd'; (document.fullscreenElement || document.body).appendChild(cd);
  for (const n of [3, 2, 1]) { cd.textContent = n; await new Promise(r => setTimeout(r, 800)) } cd.remove();
  const rec = new MediaRecorder(new MediaStream(tracks), type ? { mimeType: type, videoBitsPerSecond: 4e6 } : {}); SREC.rec = rec;
  rec.ondataavailable = e => { if (e.data && e.data.size) SREC.chunks.push(e.data) };
  rec.onstop = srecSave;
  scr.getVideoTracks()[0].addEventListener('ended', () => { if (SREC.rec && SREC.rec.state !== 'inactive') SREC.rec.stop() });   // «stop sharing» from the browser bar
  rec.start(1000); SREC.t0 = Date.now(); SREC.acc = 0; srecLive();
  SREC.tick = setInterval(() => { const t = $('#srec .tm'); if (t) t.textContent = srecFmt(srecTime()) }, 500);
}
function srecSave() {
  clearInterval(SREC.tick); SREC.streams.forEach(s => s.getTracks().forEach(t => t.stop())); try { SREC.ctx && SREC.ctx.close() } catch (e) {}
  const mp4 = /mp4/.test(SREC.type || ''), blob = new Blob(SREC.chunks, { type: mp4 ? 'video/mp4' : 'video/webm' }), d = new Date();
  const name = `BoardPlus_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}-${String(d.getMinutes()).padStart(2, '0')}.${mp4 ? 'mp4' : 'webm'}`;
  if (blob.size) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(`تم حفظ التسجيل ✓ (${srecFmt(srecTime())}) في التنزيلات`) }
  SREC.rec = null; SREC.chunks = []; srecIdle();
}
document.addEventListener('click', e => {
  const b = e.target.closest('#srec [data-r]'); if (!b) return; if (Date.now() - (SREC.noClick || 0) < 300) return; const r = b.dataset.r;
  if (r === 'start') { try { SREC.ac = SREC.ac && SREC.ac.state !== 'closed' ? SREC.ac : new (window.AudioContext || window.webkitAudioContext)(); SREC.ac.resume() } catch (e) {} srecStart() }   // the sound mixer is made on the click, so it is allowed to run
  else if (r === 'stop' && SREC.rec) { if (SREC.rec.state === 'paused') SREC.rec.resume(); SREC.acc += SREC.rec.state === 'recording' ? Date.now() - SREC.t0 : 0; SREC.t0 = Date.now(); SREC.rec.stop() }
  else if (r === 'pause' && SREC.rec) {
    if (SREC.rec.state === 'recording') { SREC.rec.pause(); SREC.acc += Date.now() - SREC.t0; $('#srec').classList.add('paused'); b.textContent = '▶ متابعة' }
    else if (SREC.rec.state === 'paused') { SREC.rec.resume(); SREC.t0 = Date.now(); $('#srec').classList.remove('paused'); b.textContent = '⏸ إيقاف مؤقت' }
  }
});
// show it for teachers on computers, and keep it visible inside full-screen views
setInterval(() => {
  let role = ''; try { role = ROLE } catch (e) {}
  const can = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !matchMedia('(pointer:coarse)').matches;
  const el = srecUI(); const was = el.hidden; el.hidden = !(can && !/^boardplus\./.test(location.hostname) && ((role === 't' && ME.admin && !T.watch) || SREC.rec)); if (was && !el.hidden && SREC.place) SREC.place(el);
  const fs = document.fullscreenElement || document.body; if (el.parentNode !== fs) fs.appendChild(el);
}, 700);
window.addEventListener('beforeunload', e => { if (SREC.rec && SREC.rec.state !== 'inactive') { e.preventDefault(); e.returnValue = '' } });
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

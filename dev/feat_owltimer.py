"""Owl countdown: while the solving timer runs, a big countdown card with the owl stands on the teacher's screen
(good for the shared screen). It shows big digits inside a ring that empties, turns orange in the last ten
seconds with «باقي ١٠ ثواني!», and says «انتهى الوقت!» at the end. No music: the owl hoots when the timer starts,
every ten seconds and at the end (on the teacher's and the students' devices). The card never blocks the work:
it can be dragged anywhere or folded to a small pill."""

CSS = r"""
.owlt{position:fixed;left:22px;bottom:22px;z-index:60;display:flex;align-items:center;gap:6px;background:#fff;border-radius:28px;padding:10px 18px 10px 10px;
  box-shadow:0 24px 50px -22px rgba(54,32,160,.55),0 0 0 3px color-mix(in srgb,var(--k-grape,#7c5cff) 25%,transparent);touch-action:none;user-select:none;cursor:grab;direction:rtl}
.owlt .ow{width:108px;height:108px;flex:none;pointer-events:none}
.owlt .rg{position:relative;width:132px;height:132px;flex:none}
.owlt .rg svg{width:100%;height:100%;transform:rotate(-90deg)}
.owlt .rg circle{fill:none;stroke-width:11}
.owlt .rg .bk{stroke:#efeaff}
.owlt .rg .pr{stroke:var(--k-grape,#7c5cff);stroke-linecap:round;stroke-dasharray:339.3;transition:stroke-dashoffset .25s linear,stroke .3s}
.owlt .rg b{position:absolute;inset:0;display:grid;place-items:center;font:800 34px/1 var(--k-f1,var(--f-display,inherit));color:var(--k-ink,#2b2d55);direction:ltr;font-variant-numeric:tabular-nums}
.owlt.low .rg .pr{stroke:#ff8a00}
.owlt.low{animation:owlPulse 1s ease-in-out infinite}
.owlt.done .rg .pr{stroke:#e0242f}
.owlt .bb{position:absolute;bottom:calc(100% + 8px);left:18px;background:var(--k-grape,#6c4ce6);color:#fff;font:800 20px var(--k-f1,inherit);padding:6px 16px;border-radius:16px 16px 16px 4px;white-space:nowrap;box-shadow:0 10px 20px -10px rgba(86,54,224,.7)}
.owlt .mn{position:absolute;top:6px;right:8px;width:26px;height:26px;border-radius:50%;border:0;background:#f1eefc;color:#6b6f9a;font:800 16px/1 inherit;cursor:pointer}
.owlt.mini{padding:6px 14px 6px 6px;border-radius:99px}
.owlt.mini .ow{width:44px;height:44px}.owlt.mini .rg{width:58px;height:58px}.owlt.mini .rg b{font-size:17px}.owlt.mini .rg circle{stroke-width:9}.owlt.mini .mn{top:-8px;right:-8px}
@keyframes owlPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}
@media (prefers-reduced-motion:reduce){.owlt.low{animation:none}}
"""

JS = r"""
/* ======================= owl countdown card ======================= */
function owlHoot(n = 2, vol = .2) {
  const a = audio(); if (!a) return;
  for (let i = 0; i < n; i++) {
    const t = a.currentTime + i * .46, d = i === n - 1 ? .5 : .32, o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(), f = a.createBiquadFilter();
    o.type = 'sine'; o.frequency.setValueAtTime(470, t); o.frequency.linearRampToValueAtTime(405, t + d * .35); o.frequency.linearRampToValueAtTime(370, t + d);
    lfo.frequency.value = 6.5; lg.gain.value = 7; lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = 1300;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .06); g.gain.setValueAtTime(vol, t + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(f).connect(g).connect(a.destination); o.start(t); lfo.start(t); o.stop(t + d + .05); lfo.stop(t + d + .05);
  }
}
const OT = { end: 0, total: 1, h10: false, done: false, hideT: 0, mini: false, sEnd: 0, sH10: false, sDone: false };
try { OT.mini = localStorage.getItem('bp_owlmini') === '1' } catch (e) {}
function owlCard() {
  let el = $('#owlT'); if (el) return el;
  el = document.createElement('div'); el.id = 'owlT'; el.className = 'owlt' + (OT.mini ? ' mini' : ''); el.hidden = true;
  el.innerHTML = `<div class="ow"></div><div class="rg"><svg viewBox="0 0 132 132"><circle class="bk" cx="66" cy="66" r="54"/><circle class="pr" cx="66" cy="66" r="54"/></svg><b>00:00</b></div><span class="bb" hidden></span><button type="button" class="mn" title="${EN ? 'Fold' : 'تصغير'}">${OT.mini ? '+' : '–'}</button>`;
  document.body.appendChild(el);
  el.querySelector('.mn').onclick = e => { e.stopPropagation(); OT.mini = !OT.mini; el.classList.toggle('mini', OT.mini); e.target.textContent = OT.mini ? '+' : '–'; try { localStorage.setItem('bp_owlmini', OT.mini ? '1' : '0') } catch (x) {} };
  let d = null;                                                                   // drag anywhere so it never hides the work
  el.addEventListener('pointerdown', e => { if (e.target.closest('.mn')) return; const r = el.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top }; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing' });
  el.addEventListener('pointermove', e => { if (!d) return; const x = Math.max(4, Math.min(innerWidth - el.offsetWidth - 4, e.clientX - d.x)), y = Math.max(4, Math.min(innerHeight - el.offsetHeight - 4, e.clientY - d.y)); el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.bottom = 'auto' });
  el.addEventListener('pointerup', () => { d = null; el.style.cursor = '' });
  return el;
}
function owlSay(el, msg) { const b = el.querySelector('.bb'); if (!msg) { b.hidden = true; return } b.textContent = msg; b.hidden = false }
setInterval(() => {
  let role = ''; try { role = ROLE } catch (e) { return }
  if (role === 't' && T.code) {
    const end = +(T.meta && T.meta.timerEnd) || 0;
    if (!end) { if (OT.end && !OT.done) { const el = $('#owlT'); if (el) el.hidden = true; OT.end = 0 } return }
    const el = owlCard();
    if (end !== OT.end) {
      OT.end = end; OT.total = Math.max(1, (end - DB.now()) / 1000); OT.h10 = OT.total <= 10.5; OT.done = false; OT.bk = Math.ceil(OT.total / 10); clearTimeout(OT.hideT);
      el.hidden = false; el.classList.remove('low', 'done'); owlSay(el, ''); kidLottie(el.querySelector('.ow'), 'owl'); owlHoot(2);
    }
    const left = Math.max(0, (end - DB.now()) / 1000), s = Math.ceil(left);
    el.querySelector('.rg b').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    el.querySelector('.pr').style.strokeDashoffset = 339.3 * (1 - left / OT.total);
    el.classList.toggle('low', left > 0 && left <= 10);
    const bk = Math.ceil(left / 10); if (left > 0 && bk < OT.bk) { OT.bk = bk; owlHoot(2) }                      // the owl hoots every ten seconds
    if (left <= 10 && left > 0 && !OT.h10) { OT.h10 = true; owlSay(el, EN ? '10 seconds left!' : 'باقي ١٠ ثواني!') }
    if (left <= 0 && !OT.done) { OT.done = true; el.classList.add('done'); el.classList.remove('low'); owlHoot(3, .24); owlSay(el, EN ? "Time's up! ⏰" : 'انتهى الوقت! ⏰'); OT.hideT = setTimeout(() => { el.hidden = true; OT.end = 0 }, 4500) }
  } else if (role === 's' && S.code) {                                           // students: the owl's voice only
    const end = +(S.meta && S.meta.timerEnd) || 0; if (!end) { OT.sEnd = 0; return }
    if (end !== OT.sEnd) { OT.sEnd = end; OT.sDone = false; OT.sBk = Math.ceil((end - DB.now()) / 10000); owlHoot(2, .16) }
    const left = (end - DB.now()) / 1000;
    const bk = Math.ceil(left / 10); if (left > 0 && bk < OT.sBk) { OT.sBk = bk; owlHoot(2, .14) }
    if (left <= 0 && !OT.sDone) { OT.sDone = true; owlHoot(3, .18) }
  }
}, 250);
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

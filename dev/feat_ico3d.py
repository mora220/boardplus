"""Professional, expressive icons: the top bar tools and the board tools use colourful 3D icons from Microsoft's
Fluent Emoji set (MIT licence: free for any use, commercial included; https://github.com/microsoft/fluentui-emoji).
They are stored in public/ico/ as small 96 px WebP files (~78 KB together):
quiz memo, trophy, stopwatch, lock, bullseye, thinking face, palette, stop sign, sparkles, gear, studio microphone;
pen, fountain pen, set square, writing hand, crayon, sponge (eraser), magic wand (lasso), flashlight (laser),
keyboard (text), scissors (cut); students: raised hand, speaker / muted speaker; stamps: check mark, cross, star, 100, question mark. Lines/shapes and the
undo/redo/clear buttons keep their simple line icons, since a picture adds nothing there."""

CSS = r"""
.i3{width:26px;height:26px;display:block;object-fit:contain;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.12))}
.tb button .i3{width:27px;height:27px}
.tb button.on .i3{transform:scale(1.08)}
.tb button:hover .i3{transform:translateY(-1px)}
.tgrp .btn img.ico{background:color-mix(in srgb,var(--ic) 12%,transparent)!important;padding:3px!important;object-fit:contain;filter:drop-shadow(0 1px 1px rgba(0,0,0,.12))}
#tLock.on img.ico{background:color-mix(in srgb,var(--ic) 32%,transparent)!important}
#tMic.live img.ico{background:color-mix(in srgb,#16a34a 40%,transparent)!important}
.tb .stp.i3w{display:block}
#sHand img.ico{width:28px;height:28px;filter:drop-shadow(0 1px 0 rgba(0,0,0,.35)) drop-shadow(0 0 3px rgba(255,255,255,.7))}
"""

JS = r"""
/* ======================= 3D icons (Fluent Emoji, MIT) ======================= */
const ICO3 = { pen: 'pen', cal: 'cal', smart: 'smart', hw: 'hw', hl: 'hl', er: 'er', lasso: 'lasso', laser: 'laser', text: 'text', cut: 'cut' };
const ico3 = (k, cls = 'i3') => `<img class="${cls}" src="/ico/${k}.webp" alt="" draggable="false" decoding="async">`;
(function headIcons() {                                                      // the teacher's top bar
  const map = { tQuiz: 'quiz', tLB: 'lb', tTimerBtn: 'timer', tLock: 'lock', tPick: 'pick', tFeel: 'feel', tPal: 'pal', tEnd: 'end', tNew: 'new', tAdmin: 'admin', tMic: 'mic' };
  const run = () => Object.entries(map).forEach(([id, k]) => { const b = document.getElementById(id); if (!b) return; const old = b.querySelector('svg.ico'); if (old) { const im = document.createElement('img'); im.className = 'ico'; im.src = `/ico/${k}.webp`; im.alt = ''; im.draggable = false; old.replaceWith(im) } });
  run(); document.addEventListener('DOMContentLoaded', run); setTimeout(run, 1500);
})();
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "  let h = tools.map(t => `<button data-t=\"${t}\" title=\"${names[t]}\" aria-label=\"${names[t]}\">${svgI(t)}</button>`).join('');",
            "  let h = tools.map(t => `<button data-t=\"${t}\" title=\"${names[t]}\" aria-label=\"${names[t]}\">${ICO3[t] ? ico3(ICO3[t]) : svgI(t)}</button>`).join('');")
    s = rep(s, ".map(([k, g, n, c]) => `<button data-st=\"${k}\" title=\"${n}\" aria-label=\"${n}\"><span class=\"stp${k === 'great' ? ' w' : ''}\" style=\"${c}\">${g}</span></button>`).join('');",
            ".map(([k, g, n, c]) => `<button data-st=\"${k}\" title=\"${n}\" aria-label=\"${n}\">${ico3(k)}</button>`).join('');")
    s = rep(s, "/* ======================= toolbar ======================= */", JS.strip() + "\n\n/* ======================= toolbar ======================= */")
    # students: raise-hand and sound buttons; the sound toggle no longer touches the microphone button
    s = rep(s, '<button class="btn hand" id="sHand"><svg class="ico"><use href="#i-hand"/></svg><span>ارفع يدك</span></button>', '<button class="btn hand" id="sHand"><img class="ico i3" src="/ico/hand.webp" alt="" draggable="false"><span>ارفع يدك</span></button>')
    s = rep(s, "  document.querySelectorAll('.ksnd').forEach(b => { b.innerHTML = h;", "  document.querySelectorAll('.ksnd:not(.kmic)').forEach(b => { b.innerHTML = ico3(on ? 'snd' : 'mute');")
    s = rep(s, "  document.querySelectorAll('.ksnd').forEach(b => b.onclick = kidMute); kidSnd();", "  document.querySelectorAll('.ksnd:not(.kmic)').forEach(b => b.onclick = kidMute); kidSnd();")
    s = rep(s, "g.fromTo('.ksnd svg', { scale: .6 }", "g.fromTo('.ksnd:not(.kmic) img', { scale: .6 }")
    return s

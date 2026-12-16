"""The timer owl (the card that counts down while the students solve) is now the teacher's own thinking owl — glasses,
green jacket, a wing on his chin and a question mark (his rights, public/kid/owl-think.webp) — instead of the red Lottie
owl. It is brought to life with CSS: he rocks gently from his feet as if pondering, the question mark bobs with him, and
when time is running low he rocks faster; at the end he stops and hops once."""

CSS = r"""
.owlt .ow.owi{width:92px;height:150px;margin:-46px 2px 0 0;position:relative}
.owlt .ow.owi img{width:100%;height:100%;object-fit:contain;object-position:50% 100%;transform-origin:50% 100%;animation:owlThink 2.8s ease-in-out infinite;filter:drop-shadow(0 6px 6px rgba(40,30,90,.18))}
.owlt.low .ow.owi img{animation-duration:.95s}
.owlt.done .ow.owi img{animation:owlHop .6s ease-out 2}
.owlt.mini .ow.owi{width:40px;height:66px;margin-top:-20px}
@keyframes owlThink{0%,100%{transform:rotate(-3.5deg) translateY(0)}25%{transform:rotate(0deg) translateY(-3px)}50%{transform:rotate(3.5deg) translateY(0)}75%{transform:rotate(0deg) translateY(-3px)}}
@keyframes owlHop{0%,100%{transform:translateY(0) scale(1)}40%{transform:translateY(-14px) scale(1.04,.97)}70%{transform:translateY(0) scale(1.05,.94)}}
@media (prefers-reduced-motion:reduce){.owlt .ow.owi img{animation:none}}
"""

JS = r"""
function owlThinkImg(e) { if (!e) return; e.classList.add('owi'); if (!e.querySelector('img')) e.innerHTML = '<img src="kid/owl-think.webp" alt="" draggable="false">' }
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "async function kidLottie(el, n, o = {}) {", JS.strip() + "\nasync function kidLottie(el, n, o = {}) {")
    s = rep(s, "owlSay(el, ''); kidLottie(el.querySelector('.ow'), 'owl'); owlHoot(2);", "owlSay(el, ''); owlThinkImg(el.querySelector('.ow')); owlHoot(2);")
    return s

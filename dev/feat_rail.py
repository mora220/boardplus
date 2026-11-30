"""Bigger teacher board on wide screens: when the space beside the board is wider than the board can use (a laptop,
a shared window), the tools leave the bottom and stand as a slim rail beside the board, so the board takes the
freed height and grows into the empty sides. On tall or narrow screens nothing changes."""

CSS = r"""
.main.rail{flex-direction:row}
.main.rail .stage{padding:10px 8px 10px 10px}
.main.rail .tbwrap{padding:10px 0;align-items:center;justify-content:center;flex:none;display:flex}
.main.rail #tTools{display:grid;grid-template-columns:repeat(var(--rc,2),auto);grid-auto-flow:row;justify-items:center;align-content:center;gap:4px;max-height:100%;overflow:auto;scrollbar-width:none;padding:8px 6px;border-radius:22px}
.main.rail #tTools::-webkit-scrollbar{display:none}
.main.rail #tTools{overflow:visible}
.main.rail #tTools .szpop,.main.rail #tTools .palpop{bottom:auto;top:50%;left:calc(100% + 12px);right:auto;transform:translateY(-50%);translate:none;z-index:40}
.main.rail #tTools .sep{grid-column:1/-1;width:70%;height:2px;margin:2px auto;align-self:auto}
.main.rail #tTools .pager{grid-column:1/-1;flex-wrap:wrap;justify-content:center;max-width:calc(var(--rc,2) * 46px)}
.main.rail #tTools .pager .pl{order:-1;flex-basis:100%;text-align:center;height:26px;font-size:12.5px}
.main.rail #tTools .pager button{width:32px;height:32px}
"""

JS = r"""
/* ======================= tools as a rail on wide screens ======================= */
const RAIL = { on: false };
function railFit() {
  let r = ''; try { r = ROLE } catch (e) { return } const m = document.querySelector('.tbody .main'), tb = $('#tTools'); if (!m || !tb || r !== 't') return;
  const W = m.clientWidth, H = m.clientHeight; if (!W || !H) return;
  const tbH = RAIL.on ? (RAIL.tbH || 94) : ((m.querySelector('.tbwrap') || {}).offsetHeight || 94); if (!RAIL.on) RAIL.tbH = tbH;
  const below = Math.min(W - 24, (H - tbH - 24) * 1.6), beside = Math.min(W - 150, (H - 20) * 1.6);   // board width with the tools below vs. beside it
  const wide = W >= 700 && H >= 340 && beside > below + 30 && !matchMedia('(pointer:coarse) and (max-width:900px)').matches;
  if (wide !== RAIL.on) { RAIL.on = wide; m.classList.toggle('rail', wide) }
  if (!wide) { tb.style.removeProperty('--rc'); return }
  const btns = [...tb.children].filter(x => !x.classList.contains('sep') && !x.classList.contains('pager') && x.offsetParent !== null).length;
  const seps = tb.querySelectorAll('.sep').length, bh = (tb.querySelector('button') || {}).offsetHeight || 40;
  const avail = H - 20 - 16 - 90 - seps * 8;                                   // room for the buttons (minus padding, pager, separators)
  const rows = Math.max(4, Math.floor(avail / (bh + 4))), rc = Math.min(4, Math.max(1, Math.ceil(btns / rows)));
  tb.style.setProperty('--rc', rc);
}
setTimeout(() => { const go = () => { const m = document.querySelector('.tbody .main'); if (!m) return setTimeout(go, 400); new ResizeObserver(() => railFit()).observe(m); new MutationObserver(() => railFit()).observe($('#tTools'), { childList: true }); railFit() }; go() }, 0);
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

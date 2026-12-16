"""Leaderboard podium in 3D (three.js, engine in dev/pod_engine.js), asked for after the teacher compared ours with
Kahoot's: a lavender party hall with bunting, three navy blocks with gold/silver/bronze rims that rise in turn (third,
second, first), the place badge, names and points printed on each block's face, and on top of each block an original
cartoon character (owl, bear, cat, fox, panda, bunny, penguin, frog, robot or lion: always the same one for the same
student) in sneakers, cheering with both hands up in a V; the champion wears a gold crown and jumps; tied students
stand together; the student sees «أنت» over his own character; confetti falls. Places 4–8 are shown as chips under it.
While three.js loads (or if WebGL can't run) the old picture stays. The «📸 لقطة» copy still uses the picture."""
import os
ENGINE = open(os.path.join(os.path.dirname(__file__), 'pod_engine.js'), encoding='utf-8').read()

CSS = r"""
#lb3{order:1;position:relative;width:min(1400px,100%);height:clamp(320px,calc(100dvh - 250px),820px);margin:8px auto 0;border-radius:22px;overflow:hidden;box-shadow:0 18px 40px -18px rgba(30,20,90,.55);flex:none}
#lb3 canvas{display:block;width:100%!important;height:100%!important}
#lb3rest{order:1;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:10px auto 0;max-width:min(1100px,100%)}
#lb3rest span{display:inline-flex;align-items:center;gap:8px;background:#4a3c9e;color:#fff;border-radius:14px;padding:6px 14px;font:800 clamp(14px,1.9vh,18px) var(--k-f1,inherit)}
#lb3rest span b{display:grid;place-items:center;width:1.7em;height:1.7em;border-radius:50%;background:rgba(255,255,255,.18)}
#lb3rest span i{font-style:normal;color:#ffd166}
#lb3rest span.me{outline:3px solid #ff4d8d}
#lbView:fullscreen #lb3{height:calc(100vh - 140px)}
"""

JS = r"""
/* ---------- leaderboard podium in 3D ---------- */
const LB3 = { g: null, loading: false, fail: false };
function lb3Show(list, me) {
  const im = $('#lbImg'); if (LB3.fail || !im) return;
  const dl = denseRank((list || []).filter(r => r.t > 0)), places = [1, 2, 3].map(pl => dl.filter(r => r.pl === pl));
  let host = $('#lb3'), rest = $('#lb3rest');
  if (!dl.length) { if (host) host.hidden = true; if (rest) rest.hidden = true; return }
  if (!host) { host = document.createElement('div'); host.id = 'lb3'; host.hidden = true; im.before(host); rest = document.createElement('div'); rest.id = 'lb3rest'; rest.hidden = true; im.after(rest) }
  rest.innerHTML = dl.filter(r => r.pl > 3 && r.pl <= 8).slice(0, 8).map(r => `<span${r.sid === me ? ' class="me"' : ''}><b>${r.pl}</b>${esc(r.n || '')}<i>⭐ ${r.t}</i></span>`).join('');
  const replay = !LBP.played || LB3.replay;
  const go = () => { LB3.replay = false; LB3.g.set(places, me, replay); host.hidden = false; rest.hidden = !rest.innerHTML; im.hidden = true };
  if (LB3.g && host.contains(LB3.gc)) return go();
  if (LB3.g) { try { LB3.g.stop() } catch (e) {} LB3.g = null }
  LB3.replay = true; if (LB3.loading) return; LB3.loading = true;
  loadThree().then(() => { LB3.loading = false; try { host.hidden = false; LB3.g = podEngine(host, { rtl: !EN, meTxt: EN ? 'You' : 'أنت' }); LB3.gc = host.querySelector('canvas'); renderLB.last && renderLB(...renderLB.last) } catch (e) { console.error(e); LB3.fail = true; host.hidden = true } })
    .catch(() => { LB3.loading = false; LB3.fail = true });
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ---- student: quiz ---- */", (JS + ENGINE).strip() + "\n\n/* ---- student: quiz ---- */")
    s = rep(s, "    const cv = lbShotCanvas(list, me, innerWidth < 760 || innerWidth < innerHeight); im.hidden = !cv; $('#lbPod').hidden = $('#lbList').hidden = $('#lbInfo').hidden = !!cv; if (cv) im.src = cv.toDataURL('image/png');\n  }",
            "    const cv = lbShotCanvas(list, me, innerWidth < 760 || innerWidth < innerHeight); im.hidden = !cv; $('#lbPod').hidden = $('#lbList').hidden = $('#lbInfo').hidden = !!cv; if (cv) im.src = cv.toDataURL('image/png');\n    renderLB.last = [list, me]; if (cv) lb3Show(list, me); else { const h = $('#lb3'), r = $('#lb3rest'); if (h) h.hidden = true; if (r) r.hidden = true }\n  }")
    return s

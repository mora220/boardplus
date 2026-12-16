"""Leaderboard podium in 3D (three.js, engine in dev/pod_engine.js), asked for after the teacher compared ours with
Kahoot's: a lavender party hall with bunting, three navy blocks with gold/silver/bronze rims that rise in turn (third,
second, first), the place badge, names and points printed on each block's face, and on top of each block an animated
cartoon character (24: owls, monsters, a lucky cat and a panda from LottieFiles, plus Google Noto animated emoji
animals — penguin, chick, dog, dinosaurs, turtle, otter, hedgehog, octopus, monkey, sloth, chipmunk, unicorn — in public/kid/pod,
drawn live onto the podium through lottie_canvas; always the same one for the same student); the champion wears a gold crown and jumps; tied students
stand together; the student sees «أنت» over his own character; confetti falls. Places 4–8 are shown as chips under it.
Only in the admin's account (ME.admin; his session's tinfo.p3 tells his students); other teachers keep the picture. While three.js loads (or if WebGL can't run) the old picture stays. The «📸 لقطة» copy takes the live 3D podium (with a title and places 4–8)."""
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

/* the «📸 لقطة» picture: the live 3D podium, a title on the wall and places 4–8 under it */
function lb3Shot() {
  const host = $('#lb3'); if (!lb3On() || !LB3.g || !host || host.hidden) return null;
  const src = LB3.g.canvas(), W = src.width, H0 = src.height, sc = W / 1400, rest = [...document.querySelectorAll('#lb3rest span')];
  const band = rest.length ? Math.round(110 * sc) : Math.round(40 * sc), c = document.createElement('canvas'); const TOP = Math.round(140 * sc); c.width = W; c.height = TOP + H0 + band; const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, TOP); bg.addColorStop(0, '#5b4cc0'); bg.addColorStop(1, '#8f80d8'); x.fillStyle = '#4a3c9e'; x.fillRect(0, 0, W, c.height); x.fillStyle = bg; x.fillRect(0, 0, W, TOP); x.drawImage(src, 0, TOP);
  const F = getComputedStyle(document.body).fontFamily || 'sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  x.shadowColor = 'rgba(30,20,90,.45)'; x.shadowBlur = 14 * sc; x.fillStyle = '#fff'; x.font = `900 ${Math.round(58 * sc)}px ${F}`; x.fillText(EN ? '🏆 Leaderboard' : '🏆 لوحة الصدارة', W / 2, 62 * sc);
  x.font = `700 ${Math.round(24 * sc)}px ${F}`; x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(new Date().toLocaleDateString(EN ? 'en-GB' : 'ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 112 * sc); x.shadowColor = 'transparent';
  if (rest.length) {
    const items = rest.map(r => ({ pl: r.querySelector('b').textContent, n: r.childNodes[1] ? r.childNodes[1].textContent : '', p: r.querySelector('i').textContent, me: r.classList.contains('me') }));
    const cw = Math.min(260 * sc, (W - 40 * sc) / items.length - 14 * sc), ch = 60 * sc, y = TOP + H0 + (band - ch) / 2 - 8 * sc; let cx = W / 2 + (items.length * (cw + 14 * sc) - 14 * sc) / 2;
    items.forEach(it => { const x0 = cx - cw; x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.roundRect ? x.roundRect(x0, y, cw, ch, 16 * sc) : x.rect(x0, y, cw, ch); x.fill(); if (it.me) { x.strokeStyle = '#ff4d8d'; x.lineWidth = 4 * sc; x.stroke() }
      x.fillStyle = '#fff'; x.font = `900 ${Math.round(24 * sc)}px ${F}`; x.textAlign = 'right'; x.direction = 'rtl'; x.fillText(`${it.pl}. ${it.n}`.slice(0, 22), cx - 16 * sc, y + ch / 2); x.textAlign = 'left'; x.direction = 'ltr'; x.fillStyle = '#ffd166'; x.fillText(it.p, x0 + 14 * sc, y + ch / 2); cx -= cw + 14 * sc });
  }
  x.textAlign = 'center'; x.font = `800 ${Math.round(18 * sc)}px ${F}`; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText(/boardmath/i.test(location.host) ? 'BoardMath' : 'BoardPlus', W / 2, c.height - 16 * sc);
  return c;
}
/* ---------- leaderboard podium in 3D ---------- */
const LB3 = { g: null, loading: false, fail: false };
const lb3On = () => ROLE === 't' ? !!(ME && ME.admin) : !!S.p3;   // the admin's account only (his students see it too)
function lb3Show(list, me) {
  const im = $('#lbImg'); if (LB3.fail || !im) return;
  if (ROLE === 't' && ME && ME.admin && T.code && !T.watch && LB3.p3w !== T.code) { LB3.p3w = T.code; DB.update(`sessions/${T.code}/tinfo`, { p3: true }).catch(() => {}) }
  if (ROLE === 's' && !S.p3 && S.code && Date.now() - (LB3.chk || 0) > 20000) { LB3.chk = Date.now(); DB.get(`sessions/${S.code}/tinfo/p3`).then(v => { if (v) { S.p3 = true; renderLB.last && renderLB(...renderLB.last) } }).catch(() => {}) }
  if (!lb3On()) { const h = $('#lb3'), r = $('#lb3rest'); if (h) h.hidden = true; if (r) r.hidden = true; return }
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
    s = rep(s, "  const c = lbShotCanvas(); if (!c) return toast(", "  const c = lb3Shot() || lbShotCanvas(); if (!c) return toast(")
    s = rep(s, "  T.code = code; if (!watch) { DB.update(`sessions/${code}/tinfo`, { lang: LANG }).catch(() => {});",
            "  T.code = code; if (!watch) { DB.update(`sessions/${code}/tinfo`, { lang: LANG, p3: !!(ME && ME.admin) }).catch(() => {});")
    s = rep(s, "  DB.get(`sessions/${code}/tinfo`).then(ti => { ti = ti || {}; const nm = ti.name || ADMIN_NAME;",
            "  DB.get(`sessions/${code}/tinfo`).then(ti => { ti = ti || {}; S.p3 = !!ti.p3; const nm = ti.name || ADMIN_NAME;")
    return s

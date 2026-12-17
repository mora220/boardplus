"""Leaderboard podium in 3D (three.js, engine in dev/pod_engine.js), asked for after the teacher compared ours with
Kahoot's: a lavender party hall with bunting, three navy blocks with gold/silver/bronze rims that rise in turn (third,
second, first), the place badge, names and points printed on each block's face, and on top of each block one of the teacher's
own cartoon characters (eight superhero kids — red, gold, fire, lightning, energy, water, speed, trophy — and a footballer; his rights,
public/kid/pod2/p1–p9.webp; always the same one for the same student), gently bouncing and swaying; the champion wears a gold crown and jumps; tied students
stand together; the student sees «أنت» over his own character; confetti falls. Five places stand on the podium (1 in the middle, 2/4 to one side, 3/5 to the other); places 6–10 are chips under it.
Only in the admin's account (ME.admin; his session's tinfo.p3 tells his students); other teachers keep the picture. While three.js loads (or if WebGL can't run) the old picture stays. The «📸 لقطة» copy takes the live 3D podium (with a title and places 4–8)."""
import os
ENGINE = open(os.path.join(os.path.dirname(__file__), 'pod_engine.js'), encoding='utf-8').read()

CSS = r"""
#lb3{order:1;position:relative;width:min(1400px,100%);height:clamp(320px,calc(100dvh - 250px),820px);margin:8px auto 0;border-radius:22px;overflow:hidden;box-shadow:0 18px 40px -18px rgba(30,20,90,.55);flex:none}
#lb3 canvas{display:block;width:100%!important;height:100%!important}
#lb3rest{order:1;display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:8px;margin:10px auto 0;max-width:min(1100px,100%)}
#lb3rest .lb3col{display:flex;flex-direction:column;gap:6px}
#lb3rest span{display:inline-flex;align-items:center;gap:8px;background:var(--surface,#fff);color:var(--ink,#1f2433);border:1px solid var(--line,#e5e7f0);box-shadow:0 6px 14px -10px rgba(30,30,60,.35);border-radius:14px;padding:6px 14px;font:800 clamp(14px,1.9vh,18px) var(--k-f1,inherit)}
#lb3rest span b{display:grid;place-items:center;width:1.7em;height:1.7em;border-radius:50%;background:var(--accent-soft,#ece8ff);color:var(--accent,#7c5cff)}
#lb3rest span i{font-style:normal;color:#9a6a00;background:#fff4d6;border-radius:99px;padding:1px 9px}
#lb3rest span.me{outline:3px solid #ff4d8d}
#lbView:fullscreen #lb3{height:calc(100vh - 140px)}
"""

JS = r"""

/* the «📸 لقطة» picture: a calm title band in the theme colour, the live 3D podium, then places 4–8 as tidy cards */
function lb3Shot() {
  const host = $('#lb3'); if (!lb3On() || !LB3.g || !host || host.hidden) return null;
  const src = LB3.g.canvas(), W = src.width, H0 = src.height, sc = W / 1600, ac = LB3.acc || lb3Acc();
  const rest = [...document.querySelectorAll('#lb3rest span')].map(r => ({ pl: r.querySelector('b').textContent, n: (r.childNodes[1] && r.childNodes[1].textContent || '').trim(), p: r.querySelector('i').textContent.replace('⭐', '').trim(), me: r.classList.contains('me') }));
  // same place = one column, the tied students under each other; up to 4 columns a row
  const grp = []; rest.forEach(it => { const g = grp[grp.length - 1]; if (g && g[0].pl === it.pl) g.push(it); else grp.push([it]) });
  const per = Math.min(4, grp.length || 1), CH = 74 * sc, GAP = 16 * sc, RG = 26 * sc, rowsG = []; for (let k = 0; k < grp.length; k += per) rowsG.push(grp.slice(k, k + per));
  const rowH = rowsG.map(r => Math.max(...r.map(g => g.length)) * (CH + GAP) - GAP), restH = rowH.reduce((a, b) => a + b, 0) + Math.max(0, rowH.length - 1) * RG;
  const TOP = Math.round(150 * sc), BOT = rest.length ? Math.round(restH + 70 * sc) : Math.round(46 * sc);
  const c = document.createElement('canvas'); c.width = W; c.height = TOP + H0 + BOT; const x = c.getContext('2d'), F = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const pale = lb3Mix(ac, '#ffffff', .9), ink = lb3Mix(ac, '#1f2433', .55);
  x.fillStyle = pale; x.fillRect(0, 0, W, c.height); x.drawImage(src, 0, TOP);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
  x.fillStyle = ink; x.font = `900 ${Math.round(62 * sc)}px ${F}`; x.fillText(EN ? '🏆 Leaderboard' : '🏆 لوحة الصدارة', W / 2, 64 * sc);
  x.font = `700 ${Math.round(26 * sc)}px ${F}`; x.fillStyle = lb3Mix(ac, '#1f2433', .25); x.fillText(new Date().toLocaleDateString(EN ? 'en-GB' : 'ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 116 * sc);
  const rr = (x0, y0, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(x0, y0, w, h, r); else x.rect(x0, y0, w, h) };
  const fit = (t, mw) => { if (x.measureText(t).width <= mw) return t; while (t.length > 1 && x.measureText(t + '…').width > mw) t = t.slice(0, -1); return t + '…' };
  if (rest.length) {
    const cw = Math.min(360 * sc, (W - 80 * sc - (per - 1) * GAP) / per);
    const cells = []; let yy = TOP + H0 + 24 * sc;
    rowsG.forEach((r, ri) => { const rowW = r.length * cw + (r.length - 1) * GAP; r.forEach((g, ci) => g.forEach((it, si) => cells.push([it, W / 2 + rowW / 2 - ci * (cw + GAP), yy + si * (CH + GAP)]))); yy += rowH[ri] + RG });   // right to left
    cells.forEach(([it, x1, y0]) => {
      const x0 = x1 - cw;
      x.save(); x.shadowColor = 'rgba(30,30,60,.12)'; x.shadowBlur = 14 * sc; x.shadowOffsetY = 4 * sc; x.fillStyle = '#ffffff'; rr(x0, y0, cw, CH, 18 * sc); x.fill(); x.restore();
      if (it.me) { x.strokeStyle = '#ff4d8d'; x.lineWidth = 4 * sc; rr(x0, y0, cw, CH, 18 * sc); x.stroke() }
      const R = 20 * sc, cx = x1 - 12 * sc - R, cy = y0 + CH / 2; x.fillStyle = lb3Mix(ac, '#ffffff', .82); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      x.fillStyle = ink; x.textAlign = 'center'; x.direction = 'ltr'; x.font = `900 ${Math.round(24 * sc)}px ${F}`; x.fillText(it.pl, cx, cy + 1);
      const pw = 78 * sc; x.fillStyle = '#fff4d6'; rr(x0 + 10 * sc, cy - 18 * sc, pw, 36 * sc, 18 * sc); x.fill(); x.fillStyle = '#9a6a00'; x.font = `900 ${Math.round(20 * sc)}px ${F}`; x.fillText(`⭐ ${it.p}`, x0 + 10 * sc + pw / 2, cy + 1);
      x.fillStyle = '#1f2433'; x.textAlign = 'right'; x.direction = 'rtl'; x.font = `800 ${Math.round(24 * sc)}px ${F}`; x.fillText(fit(it.n, cw - 2 * R - pw - 44 * sc), cx - R - 10 * sc, cy + 1);
    });
  }
  x.textAlign = 'center'; x.direction = 'ltr'; x.font = `800 ${Math.round(18 * sc)}px ${F}`; x.fillStyle = lb3Mix(ac, '#ffffff', .4); x.fillText(/boardmath/i.test(location.host) ? 'BoardMath' : 'BoardPlus', W / 2, c.height - 20 * sc);
  return c;
}

/* ---------- leaderboard podium in 3D ---------- */
const LB3 = { g: null, loading: false, fail: false };
const lb3Acc = () => { try { return (PALS.find(p => p[0] === document.documentElement.dataset.pal) || PALS[0])[2] } catch (e) { return '#7c5cff' } };
const lb3Mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
const lb3On = () => ROLE === 't' ? !!(ME && ME.admin) : !!S.p3;   // the admin's account only (his students see it too)
function lb3Show(list, me) {
  const im = $('#lbImg'); if (LB3.fail || !im) return;
  if (ROLE === 't' && ME && ME.admin && T.code && !T.watch && LB3.p3w !== T.code) { LB3.p3w = T.code; DB.update(`sessions/${T.code}/tinfo`, { p3: true }).catch(() => {}) }
  if (ROLE === 's' && !S.p3 && S.code && Date.now() - (LB3.chk || 0) > 20000) { LB3.chk = Date.now(); DB.get(`sessions/${S.code}/tinfo/p3`).then(v => { if (v) { S.p3 = true; renderLB.last && renderLB(...renderLB.last) } }).catch(() => {}) }
  if (!lb3On()) { const h = $('#lb3'), r = $('#lb3rest'); if (h) h.hidden = true; if (r) r.hidden = true; return }
  const dl = denseRank((list || []).filter(r => r.t > 0)), places = [1, 2, 3, 4, 5].map(pl => dl.filter(r => r.pl === pl));
  let host = $('#lb3'), rest = $('#lb3rest');
  if (!dl.length) { if (host) host.hidden = true; if (rest) rest.hidden = true; return }
  if (!host) { host = document.createElement('div'); host.id = 'lb3'; host.hidden = true; im.before(host); rest = document.createElement('div'); rest.id = 'lb3rest'; rest.hidden = true; im.after(rest) }
  { const rs = dl.filter(r => r.pl > 5 && r.pl <= 10).slice(0, 8), gs = []; rs.forEach(r => { const g = gs[gs.length - 1]; if (g && g[0].pl === r.pl) g.push(r); else gs.push([r]) });   // tied places stacked under each other
    rest.innerHTML = gs.map(g => `<div class="lb3col">${g.map(r => `<span${r.sid === me ? ' class="me"' : ''}><b>${r.pl}</b>${esc(r.n || '')}<i>⭐ ${r.t}</i></span>`).join('')}</div>`).join('') }
  const replay = !LBP.played || LB3.replay;
  const go = () => { LB3.replay = false; LB3.g.set(places, me, replay); host.hidden = false; rest.hidden = !rest.innerHTML; im.hidden = true };
  const acc = lb3Acc(); if (LB3.g && LB3.acc !== acc) { try { LB3.g.stop() } catch (e) {} LB3.g = null }
  if (LB3.g && host.contains(LB3.gc)) return go();
  if (LB3.g) { try { LB3.g.stop() } catch (e) {} LB3.g = null }
  LB3.replay = true; if (LB3.loading) return; LB3.loading = true;
  loadThree().then(() => { LB3.loading = false; try { host.hidden = false; LB3.acc = lb3Acc(); LB3.g = podEngine(host, { rtl: !EN, meTxt: EN ? 'You' : 'أنت', acc: LB3.acc, n: 5 }); LB3.gc = host.querySelector('canvas'); renderLB.last && renderLB(...renderLB.last) } catch (e) { console.error(e); LB3.fail = true; host.hidden = true } })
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

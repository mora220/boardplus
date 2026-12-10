"""Leaderboard: «📸 لقطة» copies a designed picture of the leaderboard to the clipboard (Ctrl+V into WhatsApp, a slide,
a message); where the browser can't copy pictures it downloads the PNG instead. The picture: a night stage with
spotlights, a 3D podium for the top three (ties share a step), and ranks 4–12 as a list beside it.
The on-screen podium also gets spotlights, a stage shadow, medallion numbers and a glow for first place."""

CSS = r"""
#lbView .podium.lbp{position:relative}
#lbView .podium.lbp::before{content:"";position:absolute;inset:-60px -6% 0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse 17% 42% at 50% 42%,rgba(255,206,72,.42),transparent 100%),radial-gradient(ellipse 13% 36% at 22% 52%,rgba(150,170,255,.32),transparent 100%),radial-gradient(ellipse 13% 36% at 78% 52%,rgba(255,160,110,.32),transparent 100%)}
#lbView .podium.lbp::after{content:"";position:absolute;left:6%;right:6%;bottom:-30px;height:60px;z-index:-1;pointer-events:none;border-radius:50%;background:radial-gradient(closest-side,rgba(60,40,150,.30),transparent)}
#lbView .lbp .blk .face b{display:grid;place-items:center;width:1.22em;height:1.22em;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.6),rgba(255,255,255,.12) 62%);box-shadow:inset 0 0 0 4px rgba(255,255,255,.6),0 6px 14px rgba(0,0,0,.18)}
#lbView .lbp .p1 .avs .av{box-shadow:0 0 0 6px rgba(255,214,90,.38),0 0 42px 10px rgba(255,196,50,.55)}
#lbView:fullscreen{background:linear-gradient(#16123f,#3a2a8c);overflow:auto}#lbView:fullscreen #lbImg{max-height:calc(100vh - 86px);max-width:100%;border-radius:0;box-shadow:none}#lbView:fullscreen .myrank{order:2}
#lbImg{order:1;display:block;max-width:min(1500px,100%);max-height:calc(100dvh - 150px);width:auto;height:auto;object-fit:contain;margin:12px auto 0;border-radius:18px;box-shadow:0 18px 40px -18px rgba(30,20,90,.55)}
"""

JS = r"""
/* ---------- leaderboard picture → clipboard ---------- */
function lbShotCanvas(list, me, por) {
  list = list || computeLB(); const dl = denseRank(list.filter(r => r.t > 0)); if (!dl.length) return null;
  const rest = []; let shown = 0; dl.filter(r => r.pl > 3).forEach(m => { const g = rest.find(x => x.pl === m.pl); if (g) { g.ms.push(m); g.n += '، ' + m.n; if (m.sid === me) g.sid = me; shown++ } else if (shown < 5) { rest.push({ pl: m.pl, t: m.t, n: m.n, sid: m.sid, ms: [m] }); shown++ } });
  const Wd = por ? 1080 : 1600, floor = por ? 860 : (rest.length ? 740 : 900), Ht = por ? (rest.length ? floor + 70 + rest.length * 84 + 50 : floor + 110) : (rest.length ? floor + 64 + Math.ceil(rest.length / 5) * 88 + 64 : 1000), c = document.createElement('canvas'); c.width = Wd; c.height = Ht; const x = c.getContext('2d');
  const FF = getComputedStyle($('#lbView .qz-t') || document.body).fontFamily || 'sans-serif', F = (w, s) => `${w} ${s}px ${FF}`;
  x.direction = 'rtl';
  let g = x.createLinearGradient(0, 0, 0, Ht); g.addColorStop(0, '#16123f'); g.addColorStop(1, '#3a2a8c'); x.fillStyle = g; x.fillRect(0, 0, Wd, Ht);
  const cx = Wd / 2;
  [[cx, 'rgba(255,206,72,.32)', 300], [cx - 290, 'rgba(150,170,255,.24)', 230], [cx + 290, 'rgba(255,160,110,.24)', 230]].forEach(([sx, col, w]) => {
    x.save(); x.beginPath(); x.moveTo(sx - 40, 0); x.lineTo(sx + 40, 0); x.lineTo(sx + w, floor); x.lineTo(sx - w, floor); x.closePath();
    const lg = x.createLinearGradient(0, 0, 0, floor); lg.addColorStop(0, col); lg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = lg; x.fill(); x.restore() });
  const cols = ['#ffd65a', '#7cc4ff', '#ff8fa3', '#8ef0b5', '#c4a8ff', '#ffb36b']; let sd = 7;
  const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 90; i++) { x.save(); x.translate(rnd() * Wd, rnd() * 640); x.rotate(rnd() * 6); x.fillStyle = cols[i % cols.length]; x.globalAlpha = .75; x.fillRect(-6, -3, 12, 6); x.restore() }
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = F(800, 66); x.fillText('🏆 لوحة الصدارة', Wd / 2, 98);
  x.font = F(600, 26); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(lbInfoText().replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'), Wd / 2, 146);
  const ST = { 1: { h: 300, f: ['#ffe07a', '#f5b81c', '#b97d05'], t: '#fff1b8', ring: '#ffc83d' }, 2: { h: 215, f: ['#f4f7fb', '#c9d3e0', '#8f9db2'], t: '#ffffff', ring: '#c9d3e0' }, 3: { h: 160, f: ['#f6c08e', '#d98a45', '#9c561c'], t: '#ffdcb9', ring: '#f0a868' } };
  const bw = 250, gap = 24, pos = { 2: cx + bw + gap, 1: cx, 3: cx - bw - gap };
  x.save(); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(cx, floor + 6, bw * 1.9, 34, 0, 0, Math.PI * 2); x.fill(); x.restore();
  const ava = (ax, ay, r, n, ring) => { x.save(); x.beginPath(); x.arc(ax, ay, r, 0, Math.PI * 2); x.fillStyle = '#fff'; x.fill(); x.lineWidth = r * .16; x.strokeStyle = ring; x.stroke(); x.fillStyle = ring; x.font = F(800, r * 1.05); x.textBaseline = 'middle'; x.fillText((String(n || '؟').trim()[0]) || '؟', ax, ay + r * .06); x.restore() };
  const fit = (t, max, w, s) => { x.font = F(w, s); while (x.measureText(t).width > max && s > 14) { s -= 2; x.font = F(w, s) } return s };
  [3, 2, 1].forEach(pl => {
    const grp = dl.filter(r => r.pl === pl); if (!grp.length) return; const s = ST[pl], bx = pos[pl], top = floor - s.h, dp = 34;
    x.beginPath(); x.moveTo(bx - bw / 2, top); x.lineTo(bx + bw / 2, top); x.lineTo(bx + bw / 2 - dp, top - dp); x.lineTo(bx - bw / 2 + dp, top - dp); x.closePath(); x.fillStyle = s.t; x.fill();
    g = x.createLinearGradient(0, top, 0, floor); s.f.forEach((v, i) => g.addColorStop(i / 2, v)); x.fillStyle = g; x.fillRect(bx - bw / 2, top, bw, s.h);
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 3; x.strokeRect(bx - bw / 2 + 12, top + 12, bw - 24, s.h - 24);
    x.save(); x.beginPath(); x.arc(bx, top + 70, 46, 0, Math.PI * 2); x.fillStyle = 'rgba(255,255,255,.28)'; x.fill(); x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.7)'; x.stroke();
    x.fillStyle = '#fff'; x.font = F(800, 58); x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowOffsetY = 3; x.fillText(String(pl), bx, top + 74); x.restore();
    const show = grp.slice(0, 3), r = show.length > 1 ? 40 : pl === 1 ? 62 : 52, ay = top - dp - r - 92;
    if (pl === 1) { x.save(); x.beginPath(); x.arc(bx, ay, r + 30, 0, Math.PI * 2); const rg = x.createRadialGradient(bx, ay, r, bx, ay, r + 34); rg.addColorStop(0, 'rgba(255,200,60,.65)'); rg.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = rg; x.fill(); x.restore() }
    show.forEach((m, i) => ava(bx + (i - (show.length - 1) / 2) * (r * 2.2), ay, r, m.n, s.ring));
    if (pl === 1) { x.font = F(400, 54); x.fillText('👑', bx, ay - r - 14) }
    const nm = show.map(m => m.n).join('، ') + (grp.length > 3 ? ` +${grp.length - 3}` : '');
    x.fillStyle = '#fff'; fit(nm, bw + 60, 800, 32); x.fillText(nm, bx, top - dp - 52);
    const pt = `⭐ ${grp[0].t} نقطة`; x.font = F(700, 24); const pw = x.measureText(pt).width + 34;
    x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.roundRect(bx - pw / 2, top - dp - 40, pw, 36, 18); x.fill(); x.fillStyle = '#2a1f6b'; x.fillText(pt, bx, top - dp - 13);
  });
  if (rest.length && !por) {
    const per = Math.min(5, rest.length), cw = 284, chh = 72, gp = 16, x0 = Wd / 2 + (per * cw + (per - 1) * gp) / 2;
    rest.forEach((m, i) => {
      const row = Math.floor(i / 5), col = i % 5, rx = x0 - (col + 1) * cw - col * gp, ry = floor + 64 + row * (chh + 16), mid = ry + chh / 2;
      x.fillStyle = m.sid === me ? 'rgba(255,214,90,.22)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.roundRect(rx, ry, cw, chh, 18); x.fill(); if (m.sid === me) { x.strokeStyle = '#ffd65a'; x.lineWidth = 4; x.stroke() }
      x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.arc(rx + cw - 36, mid, 22, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.font = F(800, 24); x.textAlign = 'center'; x.fillText(String(m.pl), rx + cw - 36, mid + 1);
      x.textAlign = 'right'; if (m.ms && m.ms.length > 1) { const h = Math.ceil(m.ms.length / 2), L = [m.ms.slice(0, h), m.ms.slice(h)].map(g => g.map(y => y.n).join('، ')); let fs = 21; L.forEach(l => { fs = Math.min(fs, fit(l, cw - 140, 700, 21)) }); x.font = F(700, fs); x.fillText(L[0], rx + cw - 68, mid - fs * .6); x.fillText(L[1], rx + cw - 68, mid + fs * .7) } else { fit(m.n, cw - 140, 700, 26); x.fillText(m.n, rx + cw - 68, mid + 1) }
      x.textAlign = 'left'; x.font = F(700, 22); x.fillStyle = '#ffd65a'; x.fillText(`⭐ ${m.t}`, rx + 16, mid + 1); x.textBaseline = 'alphabetic';
    });
  } else if (rest.length) {
    const lx = por ? 90 : 70, lw = por ? 900 : 460; let ly = por ? floor + 60 : 215; const rh = por ? 84 : Math.min(70, (floor - ly) / rest.length);
    rest.forEach(m => {
      x.fillStyle = m.sid === me ? 'rgba(255,214,90,.22)' : 'rgba(255,255,255,.1)'; x.beginPath(); x.roundRect(lx, ly, lw, rh - 10, 16); x.fill(); if (m.sid === me) { x.strokeStyle = '#ffd65a'; x.lineWidth = 4; x.stroke() }
      const mid = ly + (rh - 10) / 2; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(lx + lw - 34, mid, 20, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#fff'; x.font = F(800, 22); x.textAlign = 'center'; x.fillText(String(m.pl), lx + lw - 34, mid + 1);
      x.textAlign = 'right'; fit(m.n, lw - 190, 700, 26); x.fillText(m.n, lx + lw - 68, mid + 1);
      x.textAlign = 'left'; x.font = F(700, 22); x.fillStyle = '#ffd65a'; x.fillText(`⭐ ${m.t}`, lx + 20, mid + 1);
      x.textBaseline = 'alphabetic'; ly += rh;
    });
    const more = dl.length - dl.filter(r => r.pl <= 3).length - rest.reduce((n, g) => n + g.ms.length, 0); if (more > 0) { x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.6)'; x.font = F(600, 20); x.fillText(`+${more} طالب`, lx + lw / 2, Math.min(floor + 24, ly + 18)) }
  }
  x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.5)'; x.font = F(700, 20); x.fillText('BoardPlus', Wd / 2, Ht - 34);
  return c;
}
async function lbShot() {
  const c = lbShotCanvas(); if (!c) return toast('ما في نقاط على لوحة الصدارة لسه', true);
  try {
    if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) throw 0;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => c.toBlob(r, 'image/png')) })]);
    toast('📸 تم نسخ لوحة الصدارة. الصقها بـ Ctrl+V');
  } catch (e) {
    const a = document.createElement('a'); a.download = 'لوحة-الصدارة.png'; a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
    toast('المتصفح ما سمح بالنسخ، فنزّلت الصورة على جهازك');
  }
}
setTimeout(() => { const b = document.getElementById('lbShot'); if (b) b.onclick = lbShot; const f = document.getElementById('lbFull'); if (f) f.onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : $('#lbView').requestFullscreen() } catch (e) {} } });
document.addEventListener('fullscreenchange', () => { const f = document.getElementById('lbFull'); if (f) f.innerHTML = document.fullscreenElement === $('#lbView') ? '🗗 <span class="hide-sm">تصغير</span>' : '⛶ <span class="hide-sm">ملء الشاشة</span>' });
"""


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip().replace('\n', '') + "\n.sc .rn{border:0;")
    s = rep(s, '<button class="btn danger" id="lbReset">',
            '<button class="btn" id="lbFull" type="button" title="ملء الشاشة">⛶ <span class="hide-sm">ملء الشاشة</span></button><button class="btn" id="lbShot" type="button" title="لقطة للوحة الصدارة تُنسخ للصقها بـ Ctrl+V">📸 لقطة</button><button class="btn danger" id="lbReset">')
    s = rep(s, "  $('#lbReset').hidden = $('#lbShow').hidden = true;", "  $('#lbReset').hidden = $('#lbShow').hidden = $('#lbShot').hidden = true;")
    s = rep(s, "function renderLB(list, me) {\n", "function renderLB(list, me) {\n" + STU)
    s = rep(s, "/* ---- student: quiz ---- */", JS + "\n/* ---- student: quiz ---- */")
    return s

# students see the same picture as the teacher's snapshot (portrait on phones), with their own row outlined
STU = r"""  {
    let im = $('#lbImg'); if (!im) { im = document.createElement('img'); im.id = 'lbImg'; im.alt = EN ? 'Leaderboard' : 'لوحة الصدارة'; $('#lbPod').before(im) }
    const cv = lbShotCanvas(list, me, innerWidth < 760 || innerWidth < innerHeight); im.hidden = !cv; $('#lbPod').hidden = $('#lbList').hidden = $('#lbInfo').hidden = !!cv; if (cv) im.src = cv.toDataURL('image/png');
  }
"""

"""Man of the match: a picture to keep. After the match the award card has a «📸 احفظ صورة رجل المباراة» button
(for the teacher, and for the student who won it). It films the man of the match in the stadium, both arms up
lifting a gold trophy (with handles and a base now) in front of the award board, from a low heroic angle, renders it
at 1080×1350 and lays a designed frame over it: MAN OF THE MATCH in gold, the student's name in the team colour, the
score, the points, the date and BoardPlus. On phones it opens the share sheet (WhatsApp, photos…), elsewhere the PNG
is downloaded. If the stadium is not there any more, a designed card without the 3D shot is saved instead."""

CSS = r"""
.motm-shot{display:inline-flex;align-items:center;gap:6px;margin-top:8px;border:0;border-radius:99px;padding:8px 16px;background:linear-gradient(#ffd75e,#e9a800);color:#3b2a00;font:900 14px var(--k-f1,inherit);box-shadow:0 3px 0 #b07f00;cursor:pointer}
.motm-shot:active{transform:translateY(2px);box-shadow:0 1px 0 #b07f00}
.motm-shot[disabled]{opacity:.6;cursor:wait}
"""

ENGINE_SNAP = r"""
    snap(name, t) {                                                            // the man of the match lifting the cup, 1080×1350
      if (!G.motm) this.motm(name, t);
      return new Promise(ok => setTimeout(() => {
        try {
          const W = 1080, H = 1350, pr = R.getPixelRatio(), sz = R.getSize(new T3.Vector2()), c2 = cam.clone(), p = G.cer && G.cer.p;
          if (p) { p.x = 0; p.z = -3.2; p.face = 0; p.m.root.position.set(0, .1, -3.2); p.m.root.rotation.set(0, 0, 0); if (p.m.hd) p.m.hd.rotation.y = 0; if (p.m.up) p.m.up.rotation.y = 0 }
          const bd = G.cer && G.cer.board; if (bd) bd.visible = false;
          const hid = P.filter(q => q !== p && q.m.root.visible && q.z > -6 && Math.abs(q.x) < 9); hid.forEach(q => q.m.root.visible = false);    // nobody in front of him
          const tagV = typeof meTag !== 'undefined' && meTag ? meTag.visible : null; if (tagV != null) meTag.visible = false;
          c2.aspect = W / H; c2.fov = 46; c2.position.set(1.0, 1.0, 1.7); c2.lookAt(0, 1.78, -3.2); c2.updateProjectionMatrix();
          R.setPixelRatio(1); R.setSize(W, H, false); R.render(scene, c2); const url = R.domElement.toDataURL('image/jpeg', .93); if (bd) bd.visible = true; hid.forEach(q => q.m.root.visible = true); if (tagV != null) meTag.visible = tagV;
          R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false); R.render(scene, cam); ok(url);
        } catch (e) { ok(null) }
      }, G.cer && now() - G.cer.t0 > 1.2 ? 60 : 1600));
    },
"""

JS = r"""
/* ======================= man of the match: a designed picture to save or share ======================= */
async function motmCompose(shot, o) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  try { await document.fonts.load("900 80px 'Baloo Bhaijaan 2'") } catch (e) {}
  const F = (w, s) => `${w} ${s}px 'Baloo Bhaijaan 2', 'Segoe UI', sans-serif`, tc = o.color || '#ffd23f';
  if (shot) { const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = shot }); if (im) x.drawImage(im, 0, 0, W, H) }
  else { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1b3d'); g.addColorStop(.55, '#123a2a'); g.addColorStop(1, '#1f7a3a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.globalAlpha = .1; x.fillStyle = '#fff'; for (let i = 0; i < 10; i++) x.fillRect(0, 700 + i * 70, W, 34); x.restore(); x.font = '420px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🏆', W / 2, 720) }
  let g = x.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(6,10,28,.92)'); g.addColorStop(.7, 'rgba(6,10,28,.45)'); g.addColorStop(1, 'rgba(6,10,28,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 420);
  g = x.createLinearGradient(0, H - 520, 0, H); g.addColorStop(0, 'rgba(6,10,28,0)'); g.addColorStop(.35, 'rgba(6,10,28,.75)'); g.addColorStop(1, 'rgba(6,10,28,.96)'); x.fillStyle = g; x.fillRect(0, H - 520, W, 520);
  // gold frame
  x.strokeStyle = '#f5c542'; x.lineWidth = 10; x.beginPath(); x.roundRect ? x.roundRect(26, 26, W - 52, H - 52, 34) : x.rect(26, 26, W - 52, H - 52); x.stroke();
  x.strokeStyle = 'rgba(245,197,66,.45)'; x.lineWidth = 3; x.beginPath(); x.roundRect ? x.roundRect(44, 44, W - 88, H - 88, 26) : x.rect(44, 44, W - 88, H - 88); x.stroke();
  // top: title
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.direction = 'ltr';
  const gold = x.createLinearGradient(0, 110, 0, 200); gold.addColorStop(0, '#fff2b0'); gold.addColorStop(.5, '#f5c542'); gold.addColorStop(1, '#c48a00');
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 18; x.fillStyle = gold; x.font = F(900, 92); x.fillText('MAN OF THE MATCH', W / 2, 190);
  x.shadowBlur = 10; x.direction = 'rtl'; x.fillStyle = '#ffffff'; x.font = F(800, 50); x.fillText('🏅 أفضل لاعب في المباراة', W / 2, 268); x.shadowBlur = 0;
  // bottom: name, team, score, points, date
  let fs = 132; const nm = String(o.name || '').slice(0, 22); x.font = F(900, fs); while (x.measureText(nm).width > W - 160 && fs > 60) { fs -= 6; x.font = F(900, fs) }
  x.shadowColor = tc; x.shadowBlur = 30; x.fillStyle = '#ffffff'; x.fillText(nm, W / 2, H - 300); x.shadowBlur = 0;
  x.fillStyle = tc; x.beginPath(); x.roundRect ? x.roundRect(W / 2 - 170, H - 268, 340, 12, 6) : x.rect(W / 2 - 170, H - 268, 340, 12); x.fill();
  x.fillStyle = '#ffffff'; x.font = F(800, 50); x.fillText(o.score || '', W / 2, H - 182);
  x.fillStyle = '#f5c542'; x.font = F(800, 40); x.fillText([o.team, o.pts ? `${o.pts.toLocaleString('ar-EG')} نقطة` : ''].filter(Boolean).join('  ·  '), W / 2, H - 120);
  x.fillStyle = 'rgba(255,255,255,.75)'; x.font = F(700, 30); x.fillText(new Date().toLocaleDateString('ar-SA', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, H - 74);
  // brand
  x.direction = 'ltr'; x.textAlign = 'left'; x.fillStyle = 'rgba(255,255,255,.95)'; x.font = F(900, 34); x.fillText('Board', 74, 104); const bw = x.measureText('Board').width; x.fillStyle = '#f5c542'; x.fillText('Plus', 74 + bw, 104);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
async function motmSave(btn) {
  const o = { name: btn.dataset.n, team: btn.dataset.tn, color: btn.dataset.tc, score: btn.dataset.sc, pts: +btn.dataset.pts || 0 }, t = btn.dataset.t;
  btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '⏳ جاري تجهيز الصورة…';
  try {
    const eng = ROLE === 't' ? FB.g : FB.s; let shot = null;
    if (eng && eng.snap) shot = await eng.snap(o.name, t);
    const blob = await motmCompose(shot, o), file = new File([blob], 'BoardPlus_رجل_المباراة.png', { type: 'image/png' });
    if (navigator.canShare && matchMedia('(pointer:coarse)').matches && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'رجل المباراة' }); return } catch (e) { if (e && e.name === 'AbortError') return } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast('تم حفظ صورة رجل المباراة ✓');
  } catch (e) { toast('تعذر تجهيز الصورة، حاول مرة ثانية', true) }
  finally { btn.disabled = false; btn.innerHTML = old }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-motm-shot]'); if (b && !b.disabled) motmSave(b) });
"""

CUP_OLD = """        const bowl = new T3.Mesh(new T3.LatheGeometry([[0, 0], [.1, .02], [.06, .12], [.05, .25], [.16, .32], [.2, .5], [.19, .62], [0, .6]].map(([a, b]) => new T3.Vector2(a, b)), 20), gold); cup.add(bowl);
        cup.position.set(0, 2.05, .1); pl2.m.root.add(cup); pl2.cup = cup }"""
CUP_NEW = """        const bowl = new T3.Mesh(new T3.LatheGeometry([[0, 0], [.13, 0], [.13, .04], [.08, .06], [.05, .12], [.04, .24], [.07, .28], [.15, .34], [.21, .48], [.22, .6], [.2, .64], [.18, .62], [0, .58]].map(([a, b]) => new T3.Vector2(a, b)), 28), gold); bowl.castShadow = true; cup.add(bowl);
        const base = new T3.Mesh(new T3.CylinderGeometry(.15, .17, .09, 20), new T3.MeshStandardMaterial({ color: 0x2b1d0e, roughness: .5 })); base.position.y = -.04; cup.add(base);
        [-1, 1].forEach(k => { const h = new T3.Mesh(new T3.TorusGeometry(.09, .018, 8, 16, Math.PI * 1.25), gold); h.position.set(k * .22, .47, 0); h.rotation.z = k > 0 ? -Math.PI * .62 : Math.PI * 1.62; cup.add(h) });
        cup.scale.setScalar(1.3); cup.position.set(0, 2.02, .06); pl2.m.root.add(cup); pl2.cup = cup }"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "G.cer = { p: pl2, t0: now() };", "G.cer = { p: pl2, t0: now(), board };")
    s = rep(s, "const cup = new T3.Group(), gold = new T3.MeshStandardMaterial({ color: 0xffc83d, metalness: .95, roughness: .2 });", "const cup = new T3.Group(), gold = new T3.MeshStandardMaterial({ color: 0xffc83d, metalness: .55, roughness: .22, emissive: 0x6b4a00, emissiveIntensity: .55 });")
    s = rep(s, CUP_OLD, CUP_NEW)
    s = rep(s, "    done: () => G.phase === 'end',", ENGINE_SNAP.strip('\n') + "\n    done: () => G.phase === 'end',")
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # the button on the teacher's award card
    s = rep(s, "<small>أفضل لاعب في المباراة · ${b.pts.toLocaleString()} نقطة</small></div></div>` : '' })()}",
            "<small>أفضل لاعب في المباراة · ${b.pts.toLocaleString()} نقطة</small><button type=\"button\" class=\"motm-shot\" data-motm-shot=\"1\" data-n=\"${esc(names(b.sid))}\" data-t=\"${team[b.sid] || ''}\" data-tn=\"${esc((TEAMS[team[b.sid]] || {}).n || '')}\" data-tc=\"${(TEAMS[team[b.sid]] || {}).c || ''}\" data-sc=\"${TEAMS.r.n} ${g.r} - ${g.b} ${TEAMS.b.n}\" data-pts=\"${b.pts}\">📸 احفظ صورة رجل المباراة</button></div></div>` : '' })()}")
    # and on the winner's own card
    s = rep(s, "<div class=\"motm\" style=\"margin:8px auto\"><span class=\"cup\">🏅</span><div><b>MAN OF THE MATCH</b><strong>أنت أفضل لاعب في المباراة!</strong></div></div>' : '';",
            "<div class=\"motm\" style=\"margin:8px auto\"><span class=\"cup\">🏅</span><div><b>MAN OF THE MATCH</b><strong>أنت أفضل لاعب في المباراة!</strong><button type=\"button\" class=\"motm-shot\" data-motm-shot=\"1\" data-n=\"' + esc(S.name || '') + '\" data-t=\"' + tm + '\" data-tn=\"' + esc((TEAMS[tm] || {}).n || '') + '\" data-tc=\"' + ((TEAMS[tm] || {}).c || '') + '\" data-sc=\"' + TEAMS.r.n + ' ' + g.r + ' - ' + g.b + ' ' + TEAMS.b.n + '\" data-pts=\"' + mm.pts + '\">📸 احفظ صورتك وأنت ترفع الكأس</button></div></div>' : '';")
    return s

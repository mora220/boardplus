"""Football match (⚽ مباراة كرة قدم), a third team mode beside «كل طالب بسرعته» and «شد الحبل».
The class is split into two teams exactly like the tug of war (same answering, same points, same analysis), but the
teacher's screen shows a live 3D match rendered with three.js: a floodlit stadium with tiered stands and a moving
crowd, a striped pitch with real markings, goals with nets, LED advertising boards, and 22 players in two kits with
a goalkeeper each, running, passing, pressing and tackling under a broadcast camera.
The answers drive the match: every correct answer wins the ball or pushes the attack for that team, and each time a
team's correct answers reach the next goal step it scores — a scripted attack, a shot in slow motion seen from behind
the goal, the keeper diving, the net, the roar of the crowd and the scorer's name (the student whose answer scored).
The score bug shows the minute (how far through the questions the class is). The final whistle shows the result."""

CSS = r"""
#raceT .fbw{position:absolute;inset:0;bottom:auto;height:62%;overflow:hidden;background:#0b1530}
#raceT.tugon.fbon .an{top:62%}
.fbw canvas{display:block;width:100%!important;height:100%!important}
.fbw .fb-load{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font:800 22px var(--k-f1,inherit);background:radial-gradient(circle at 50% 40%,#1f3b6e,#0b1530)}
.fb-bug{position:absolute;top:14px;left:16px;display:flex;align-items:stretch;direction:rtl;border-radius:10px;overflow:hidden;box-shadow:0 10px 24px -10px rgba(0,0,0,.6);font:800 20px/1 var(--k-f1,inherit);z-index:3}
.fb-bug>*{display:flex;align-items:center;padding:8px 12px}
.fb-bug .tm{color:#fff;gap:8px;direction:rtl}
.fb-bug .tm.r{background:linear-gradient(#e63946,#b81d2a)}.fb-bug .tm.b{background:linear-gradient(#2f6fe0,#1b4bb0)}
.fb-bug .sc i{font-style:normal;opacity:.5}
.fb-bug .sc{flex-direction:row!important;flex-wrap:nowrap}.fb-bug .sc b,.fb-bug .sc i{display:inline;margin:0}
.fb-bug .sc{direction:rtl;background:#fff;color:#141a33;font-size:24px;min-width:74px;justify-content:center;gap:6px;font-variant-numeric:tabular-nums}
.fb-bug .ck{background:#141a33;color:#9fe870;font-size:18px;min-width:60px;justify-content:center;font-variant-numeric:tabular-nums}
.fb-bug .sc.pop{animation:fbPop .7s ease-out}
@keyframes fbPop{30%{transform:scale(1.35);background:#ffd23f}}
.fb-side{position:absolute;top:14px;right:16px;display:flex;gap:8px;z-index:60}
#raceT.fbfull .fbw{height:100%}#raceT.fbfull .an{display:none}
.fb-side .rbtn{padding:8px 14px}
.fb-feed{position:absolute;left:16px;bottom:14px;display:flex;flex-direction:column-reverse;gap:6px;z-index:3;pointer-events:none}
.fb-feed i{font-style:normal;color:#fff;font:800 15px var(--k-f1,inherit);padding:5px 12px;border-radius:99px;background:rgba(20,26,51,.72);border-inline-start:5px solid var(--c);animation:fbIn .3s ease-out;white-space:nowrap}
@keyframes fbIn{from{opacity:0;transform:translateX(-20px)}}
.fb-com{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);color:#fff;background:rgba(20,26,51,.72);padding:7px 18px;border-radius:12px;font:700 16px var(--k-f1,inherit);z-index:3;white-space:nowrap;max-width:60%;overflow:hidden;text-overflow:ellipsis}
.fb-stat{position:absolute;right:16px;bottom:14px;display:flex;gap:6px;z-index:3}
.fb-stat span{color:#fff;font:800 14px var(--k-f1,inherit);padding:5px 10px;border-radius:10px;background:rgba(20,26,51,.72)}
.fb-ban{position:absolute;left:0;right:0;top:34%;text-align:center;z-index:4;pointer-events:none;animation:fbBan 3.2s ease-out forwards}
.fb-ban b{display:inline-block;font:900 clamp(40px,8vw,110px)/1 var(--k-f1,inherit);color:#fff;letter-spacing:2px;text-shadow:0 6px 0 rgba(0,0,0,.35),0 0 40px var(--c);-webkit-text-stroke:3px var(--c)}
.fb-ban small{display:block;margin-top:10px;font:800 clamp(18px,2.4vw,30px) var(--k-f1,inherit);color:#fff;text-shadow:0 3px 10px rgba(0,0,0,.6)}
@keyframes fbBan{0%{opacity:0;transform:scale(2.2)}12%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:scale(1.05)}}
.fbw .tg-win{z-index:6}
#raceS.fbs{background:repeating-linear-gradient(90deg,#2f8a34 0 12.5%,#37963b 12.5% 25%)}
#raceS.fbs::before{content:"";position:absolute;inset:12px;border:3px solid rgba(255,255,255,.35);border-radius:6px;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 0 58px,rgba(255,255,255,.35) 58px 61px,transparent 61px),linear-gradient(90deg,transparent calc(50% - 1.5px),rgba(255,255,255,.35) calc(50% - 1.5px) calc(50% + 1.5px),transparent calc(50% + 1.5px))}
#raceS.fbs>*{position:relative}
#raceS .fbslot{flex:0 0 34vh;min-height:150px;position:relative;margin:4px 10px 6px;border-radius:16px;overflow:hidden;box-shadow:0 8px 20px -8px rgba(0,0,0,.5);background:#0b1530}
.fbstu{position:absolute;inset:0}.fbstu canvas{display:block;width:100%!important;height:100%!important}
.fbstu .fb-ban b{font-size:44px;-webkit-text-stroke:2px var(--c)}.fbstu .fb-ban small{font-size:18px}
.fbsb{display:inline-flex;direction:rtl;border-radius:10px;overflow:hidden;font:900 18px/1 var(--k-f1,inherit);box-shadow:0 4px 10px -4px rgba(0,0,0,.4)}
.fbsb i{font-style:normal;color:#fff;padding:7px 11px}.fbsb i.r{background:#e63946}.fbsb i.b{background:#2f6fe0}
.tgm.fbm{background:linear-gradient(90deg,#fff 0 3px,#2f8a34 3px calc(100% - 3px),#fff calc(100% - 3px))!important}
.fbgoal{position:absolute!important;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(10,20,40,.62);animation:fbIn .25s ease-out}
.fbgoal b{font:900 64px/1 var(--k-f1,inherit);color:#fff;text-shadow:0 0 30px var(--c,#fff);animation:fbPop .8s ease-out}
.fbgoal.r{--c:#e63946}.fbgoal.b{--c:#2f6fe0}
.fbgoal small{font:800 26px var(--k-f1,inherit);color:#fff}
.fbgoal span{font:800 22px var(--k-f1,inherit);color:#fff;background:rgba(255,255,255,.15);padding:6px 16px;border-radius:12px;direction:ltr}
@media (prefers-reduced-motion:reduce){.fb-ban{animation:none}}
"""

JS = r"""
/* ======================= football match (three.js) ======================= */
const FB = { id: null, g: null, seen: null, loading: null, fail: false, asg: new Set() };
function loadThree() {
  if (window.THREE) return Promise.resolve();
  if (!FB.loading) FB.loading = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = ok; s.onerror = () => { FB.loading = null; no(new Error('three')) }; document.head.appendChild(s) });
  return FB.loading;
}
function footGoals(sq, st) { const step = Math.max(1, (sq.n || 1) * .45); return { r: Math.floor(st.pr / step + 1e-9), b: Math.floor(st.pb / step + 1e-9) } }
function footWin(sq) { const g = footGoals(sq, tugState(sq, RACE.a)); return g.r === g.b ? 'd' : g.r > g.b ? 'r' : 'b' }
function footStop() { if (FB.g) { try { FB.g.stop() } catch (e) {} FB.g = null } FB.id = null }
async function footFinish(auto) {
  const sq = RACE.sq; if (!sq || sq.st !== 'run') return;
  if (!auto && !(await ask('إنهاء المباراة؟', 'تنتهي المباراة بالنتيجة الحالية، وتُضاف نقاط كل طالب إلى لوحة الصدارة.', 'إنهاء'))) return;
  if (RACE.sq === sq && sq.st === 'run') tugFinish(footWin(sq), true);
}
function footBuild(el, sq) {
  footStop(); el.classList.add('tugon', 'fbon'); el.dataset.tug = sq.id; FB.id = sq.id; TUG.ending = false; FB.seen = null; FB.asg.clear();
  el.innerHTML = `<div class="tug fbw" id="fbS"><div class="fb-load">⚽ يجهّز الملعب…</div>
    <div class="fb-bug"><span class="tm r">${TEAMS.r.e} ${TEAMS.r.n}</span><span class="sc" id="fbSc"><b>0</b><i>-</i><b>0</b></span><span class="tm b">${TEAMS.b.n} ${TEAMS.b.e}</span><span class="ck" id="fbCk">0'</span></div>
    <div class="fb-side" id="tgAct"></div><div class="fb-feed" id="fbFeed"></div><div class="fb-com" id="fbCom">صافرة البداية… المباراة بدأت!</div><div class="fb-stat" id="fbStat"></div><div id="tgFx"></div></div><div class="an" id="tgAn"></div>`;
  loadThree().then(() => {
    if (FB.id !== sq.id || !el.querySelector('#fbS')) return;
    try { FB.g = footEngine(el.querySelector('#fbS'), sq); el.querySelector('.fb-load').remove(); drawRaceT() }
    catch (e) { console.error(e); FB.fail = true; el.querySelector('.fb-load').textContent = 'تعذّر تشغيل الملعب ثلاثي الأبعاد على هذا الجهاز' }
  }).catch(() => { const l = el.querySelector('.fb-load'); if (l) l.textContent = 'تعذّر تحميل الملعب — تحقق من الإنترنت' });
  FX.whistle(.8); setTimeout(() => FX.cheer(1.8, .3), 300);
}
function footFull(el, on) {
  el.classList.toggle('fbfull', on); const b = el.querySelector('#fbFull'); if (b) b.textContent = on ? '🗗 تصغير' : '⛶ ملء الشاشة';
  try { if (on && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}) } catch (e) {}
}
addEventListener('fullscreenchange', () => { const el = document.getElementById('raceT'); if (!document.fullscreenElement && el && el.classList.contains('fbfull')) { el.classList.remove('fbfull'); const b = el.querySelector('#fbFull'); if (b) b.textContent = '⛶ ملء الشاشة' } });
function footFeed(t, txt) {
  const f = $('#fbFeed'); if (!f) return; const i = document.createElement('i'); i.style.setProperty('--c', TEAMS[t].c); i.textContent = txt; f.prepend(i);
  while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => i.remove(), 6000);
}
function footCom(txt) { const c = $('#fbCom'); if (c) c.textContent = txt }
function drawFootT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#fbS')) footBuild(el, sq);
  const st = tugState(sq, RACE.a), team = sq.team || {}, end = sq.st === 'end', names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' };
  if (!end) { const cnt = { r: st.S.r.sz, b: st.S.b.sz }; for (const sid of T.st.keys()) { const s = T.st.get(sid); if (!team[sid] && s && s.info && s.info.name && !FB.asg.has(sid)) { const t = cnt.r <= cnt.b ? 'r' : 'b'; cnt[t]++; FB.asg.add(sid); DB.set(`sessions/${T.code}/sq/team/${sid}`, t) } } }
  const seen = FB.seen; FB.seen = new Set(); let total = 0, done = 0;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) {
    const k = sid + ':' + j; FB.seen.add(k); done++;
    if (seen && !seen.has(k) && team[sid] && !end) { if (v.ok) { footFeed(team[sid], `${v.p > 1 ? '⚡' : '💪'} ${names(sid)}`); FB.g && FB.g.answer(team[sid], names(sid)) } }
  }
  total = Math.max(1, (st.S.r.sz + st.S.b.sz) * (sq.n || 1));
  const gl = footGoals(sq, st);
  if (FB.g) { FB.g.setGoals(gl); FB.g.clock(Math.min(90, Math.round(done / total * 90))); if (end) { const g0 = FB.g, fin = () => { if (FB.g !== g0 || g0.done()) return; g0.final(sq.win || footWin(sq), gl); setTimeout(fin, 500) }; fin() } }
  const sc = $('#fbStat'); if (sc) sc.innerHTML = `<span style="color:#ffb3b9">✓ ${st.S.r.ok}</span><span style="color:#a9c6ff">✓ ${st.S.b.ok}</span><span>👥 ${st.S.r.sz} × ${st.S.b.sz}</span>`;
  $('#tgAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#tgAct').innerHTML = `<button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="fbExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء المباراة</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#fbExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = () => footFinish(false);
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (!end) { if (st.all) setTimeout(() => { if (RACE.sq === sq && sq.st === 'run' && tugState(sq, RACE.a).all) footFinish(true) }, 2500) }
  else if (!el.querySelector('.tg-win')) {
    const t0 = Date.now(), show = () => {
      if (FB.g && !FB.g.done() && Date.now() - t0 < 14000) return setTimeout(show, 600);
      if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#fbS')) return;
      const tot = raceTotals(RACE.a), t5 = denseRank(tot.filter(x => x.pts > 0).map(x => ({ ...x, t: x.pts }))).filter(x => x.pl <= 5), w = sq.win || footWin(sq), g = footGoals(sq, tugState(sq, RACE.a));
      const ov = document.createElement('div'); ov.className = 'tg-win';
      ov.innerHTML = `<div class="cup">${w === 'd' ? '🤝' : '🏆'}</div><h1 class="${w}">${w === 'd' ? 'تعادل! الفريقان أبطال' : `فاز ${TEAMS[w].n}! ${TEAMS[w].e}`}</h1>
        <div class="sc" style="color:#141a33;direction:ltr;font-weight:900">⚽ ${TEAMS.r.e} ${g.r} - ${g.b} ${TEAMS.b.e}</div>
        ${t5.length ? `<div class="t5">${t5.map(x => `<div><span>${medal(x.pl - 1)}</span><i class="dot" style="background:${(TEAMS[team[x.sid]] || {}).c || '#999'}"></i><b>${esc(names(x.sid))}</b><span class="pts">${x.pts.toLocaleString()}</span></div>`).join('')}</div>` : ''}
        <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
      el.querySelector('#fbS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
      ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
      setTimeout(() => { FX.fanfare(); SFX.applause(); confetti() }, 300);
    }; setTimeout(show, 3800);
  }
}

function footEngine(host, sq, opt = {}) {
  const T3 = THREE, X = 52.5, Z = 34, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R = new T3.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(opt.lite ? Math.min(devicePixelRatio || 1, 1.25) : Math.min(devicePixelRatio || 1, 1.75)); R.shadowMap.enabled = !opt.lite; R.shadowMap.type = T3.PCFSoftShadowMap;
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = .92;
  host.prepend(R.domElement);
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(27, 1, .5, 700);
  const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = R.capabilities.getMaxAnisotropy(); return t };
  scene.background = cnv(4, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#060b1f'); g.addColorStop(.55, '#15244d'); g.addColorStop(.8, '#3a3b6e'); g.addColorStop(1, '#6b5a7a'); x.fillStyle = g; x.fillRect(0, 0, w, h) });
  scene.fog = new T3.Fog(0x15244d, 170, 420);
  scene.add(new T3.HemisphereLight(0xdbe8ff, 0x23401c, .62));
  const sun = new T3.DirectionalLight(0xfff6e8, 1.25); sun.position.set(-35, 95, 45); sun.castShadow = !opt.lite; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 48, bottom: -48, near: 20, far: 260 }); sun.shadow.bias = -.0005; scene.add(sun);
  const fill = new T3.DirectionalLight(0xbcd2ff, .35); fill.position.set(50, 60, -60); scene.add(fill);
  // pitch: mown stripes, grain and real markings
  const PX = 2048 / 105;
  const pitchTex = cnv(2048, 1326, (x, w, h) => {
    for (let i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#2f7a2b' : '#388a33'; x.fillRect(i * w / 18, 0, w / 18 + 1, h) }
    for (let i = 0; i < 26000; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.035)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) }
    x.strokeStyle = 'rgba(245,250,245,.85)'; x.lineWidth = 3; const m = v => v * PX, cx = w / 2, cy = h / 2;
    x.strokeRect(2, 2, w - 4, h - 4); x.beginPath(); x.moveTo(cx, 0); x.lineTo(cx, h); x.stroke();
    x.beginPath(); x.arc(cx, cy, m(9.15), 0, 7); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill();
    [0, 1].forEach(s => { const gx = s ? w - 2 : 2, d = s ? -1 : 1;
      x.strokeRect(s ? gx - m(16.5) : gx, cy - m(20.16), m(16.5), m(40.32)); x.strokeRect(s ? gx - m(5.5) : gx, cy - m(9.16), m(5.5), m(18.32));
      x.beginPath(); x.arc(gx + d * m(11), cy, 4, 0, 7); x.fill();
      x.beginPath(); const a = Math.acos(5.5 / 9.15); x.arc(gx + d * m(11), cy, m(9.15), s ? Math.PI - a : -a, s ? Math.PI + a : a); x.stroke();
      [0, h].forEach(yy => { x.beginPath(); x.arc(gx, yy, m(1), 0, 7); x.stroke() }) });
  });
  const pitch = new T3.Mesh(new T3.PlaneGeometry(105, 68), new T3.MeshStandardMaterial({ map: pitchTex, roughness: .95 })); pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);
  const apron = new T3.Mesh(new T3.PlaneGeometry(150, 110), new T3.MeshStandardMaterial({ color: 0x2f6f2b, roughness: 1 })); apron.rotation.x = -Math.PI / 2; apron.position.y = -.02; apron.receiveShadow = true; scene.add(apron);
  // goals with nets
  const white = new T3.MeshStandardMaterial({ color: 0xffffff, roughness: .35, metalness: .2 });
  const netTex = cnv(256, 256, (x, w, h) => { x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2; for (let i = 0; i <= w; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke() } });
  netTex.wrapS = netTex.wrapT = T3.RepeatWrapping;
  const netMat = new T3.MeshBasicMaterial({ map: netTex, transparent: true, opacity: .75, side: T3.DoubleSide, depthWrite: false });
  const nets = [];
  [-1, 1].forEach(s => {
    const g = new T3.Group(), post = (l, r = .07) => new T3.Mesh(new T3.CylinderGeometry(r, r, l, 12), white);
    const p1 = post(2.44); p1.position.set(0, 1.22, -3.66); const p2 = p1.clone(); p2.position.z = 3.66; const bar = post(7.32); bar.rotation.x = Math.PI / 2; bar.position.set(0, 2.44, 0);
    [p1, p2, bar].forEach(m => { m.castShadow = true; g.add(m) });
    const tex = (w, h) => { const t = netTex.clone(); t.needsUpdate = true; t.repeat.set(w * 2, h * 2); return t };
    const plane = (w, h, tw, th) => new T3.Mesh(new T3.PlaneGeometry(w, h), Object.assign(netMat.clone(), { map: tex(tw, th) }));
    const back = plane(7.32, 2.44, 7.32, 2.44); back.rotation.y = Math.PI / 2; back.position.set(s * 2, 1.22, 0); g.add(back);
    const top = plane(2, 7.32, 2, 7.32); top.rotation.x = Math.PI / 2; top.position.set(s * 1, 2.44, 0); g.add(top);
    [-3.66, 3.66].forEach(zz => { const sd = plane(2, 2.44, 2, 2.44); sd.position.set(s * 1, 1.22, zz); g.add(sd) });
    g.position.x = s * X; scene.add(g); nets.push({ s, back });
  });
  // LED boards
  const adTex = cnv(1024, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#6c4ce6'); g.addColorStop(.5, '#2f6fe0'); g.addColorStop(1, '#6c4ce6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.font = "800 40px 'Baloo Bhaijaan 2', sans-serif"; x.textBaseline = 'middle'; x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.fillText(i % 2 ? '⚽ BoardPlus' : 'BoardPlus ★', 20 + i * 256, h / 2 + 2) } });
  adTex.wrapS = T3.RepeatWrapping;
  const board = (len, x0, z0, ry) => { const t = adTex.clone(); t.needsUpdate = true; t.repeat.set(len / 32, 1); const m = new T3.Mesh(new T3.BoxGeometry(len, .9, .15), [0, 0, 0, 0, new T3.MeshBasicMaterial({ map: t }), new T3.MeshBasicMaterial({ map: t })].map(v => v || new T3.MeshStandardMaterial({ color: 0x111827 }))); m.position.set(x0, .45, z0); m.rotation.y = ry; scene.add(m) };
  board(110, 0, -37.5, 0); board(110, 0, 37.5, Math.PI); board(60, -57, 0, Math.PI / 2); board(60, 57, 0, -Math.PI / 2);
  // stands and crowd
  const standMat = new T3.MeshStandardMaterial({ color: 0x2a2f45, roughness: .9 }), seats = [];
  const stand = (len, cx, cz, ry) => {
    const g = new T3.Group();
    for (let k = 0; k < (opt.lite ? 6 : 9); k++) { const s = new T3.Mesh(new T3.BoxGeometry(len, 1.2, 2.4), standMat); s.position.set(0, .6 + k * 1.2, -k * 2.4); s.receiveShadow = true; g.add(s); for (let i = -len / 2 + .6; i < len / 2 - .4; i += opt.lite ? 1.3 : .75) seats.push({ g, x: i + rnd(-.1, .1), y: 1.2 + k * 1.2, z: -k * 2.4 + .3 }) }
    const roof = new T3.Mesh(new T3.BoxGeometry(len + 2, .5, 26), new T3.MeshStandardMaterial({ color: 0x1b1f30 })); roof.position.set(0, 21, -11); g.add(roof);
    g.position.set(cx, 0, cz); g.rotation.y = ry; scene.add(g); g.updateMatrixWorld(); return g;
  };
  stand(124, 0, -42, 0); stand(80, -63, 0, Math.PI / 2); stand(80, 63, 0, -Math.PI / 2);
  const NC = seats.length, body = new T3.InstancedMesh(new T3.BoxGeometry(.46, .75, .34), new T3.MeshLambertMaterial(), NC), head = new T3.InstancedMesh(new T3.SphereGeometry(.15, 6, 5), new T3.MeshLambertMaterial(), NC);
  const pal = [0xe63946, 0xe63946, 0x2f6fe0, 0x2f6fe0, 0xffffff, 0x1c1c28, 0xffd23f, 0x6bbf59, 0xf2f2f2], skins = [0xf1c9a5, 0xd9a77a, 0xb57a4e, 0x8d5a37, 0xf6d5b5];
  const M4 = new T3.Matrix4(), V3 = new T3.Vector3(), C = new T3.Color(), base = [];
  seats.forEach((s, i) => { V3.set(s.x, s.y + .4, s.z).applyMatrix4(s.g.matrixWorld); base.push(V3.clone()); M4.makeTranslation(V3.x, V3.y, V3.z); body.setMatrixAt(i, M4); M4.makeTranslation(V3.x, V3.y + .55, V3.z); head.setMatrixAt(i, M4); body.setColorAt(i, C.setHex(pal[(Math.random() * pal.length) | 0]).convertSRGBToLinear()); head.setColorAt(i, C.setHex(skins[(Math.random() * skins.length) | 0]).convertSRGBToLinear()) });
  scene.add(body, head);
  // floodlights
  const glow = cnv(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(.25, 'rgba(255,250,220,.6)'); g.addColorStop(1, 'rgba(255,250,220,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w) });
  [[-70, -50], [70, -50], [-70, 50], [70, 50]].forEach(([x0, z0]) => {
    const pole = new T3.Mesh(new T3.CylinderGeometry(.5, .8, 46, 8), new T3.MeshStandardMaterial({ color: 0x3a3f55 })); pole.position.set(x0, 23, z0); scene.add(pole);
    const lamp = new T3.Mesh(new T3.BoxGeometry(7, 4, 1), new T3.MeshBasicMaterial({ color: 0xfffbe6 })); lamp.position.set(x0, 46, z0); lamp.lookAt(0, 0, 0); scene.add(lamp);
    const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glow, color: 0xfff6d8, blending: T3.AdditiveBlending, depthWrite: false })); sp.scale.set(26, 26, 1); sp.position.set(x0, 46, z0); scene.add(sp);
  });
  // players
  const kit = { r: { shirt: 0xe63946, shorts: 0xffffff, socks: 0xe63946, gk: 0xffd23f }, b: { shirt: 0x2f6fe0, shorts: 0x13204a, socks: 0x2f6fe0, gk: 0x22c55e } };
  const skinC = [0xe9b48a, 0xc98a5e, 0x9b6540, 0xf3c9a3, 0x70452a], hairC = [0x20140e, 0x3b2416, 0x111111, 0x5a3418];
  const mat = c => new T3.MeshStandardMaterial({ color: new T3.Color(c).convertSRGBToLinear(), roughness: .72 }), cyl = (rt, rb, h, m) => { const g = new T3.CylinderGeometry(rt, rb, h, 10); g.translate(0, -h / 2, 0); const o = new T3.Mesh(g, m); o.castShadow = true; return o };
  function makePlayer(t, gk, i) {
    const k = kit[t], shirt = mat(gk ? k.gk : k.shirt), shorts = mat(gk ? 0x1c1c28 : k.shorts), socks = mat(gk ? 0x1c1c28 : k.socks), skin = mat(skinC[(i + (t === 'b' ? 2 : 0)) % 5]), hair = mat(hairC[i % 4]), boot = mat(0x111111);
    const root = new T3.Group(); root.rotation.order = 'YXZ'; const leg = side => { const hip = new T3.Group(); hip.position.set(.12 * side, .95, 0); const th = cyl(.1, .085, .46, shorts); hip.add(th); const kn = new T3.Group(); kn.position.y = -.46; hip.add(kn); const sh = cyl(.08, .06, .44, socks); kn.add(sh); const bt = new T3.Mesh(new T3.BoxGeometry(.12, .1, .28), boot); bt.position.set(0, -.47, .06); bt.castShadow = true; kn.add(bt); root.add(hip); return { hip, kn } };
    const L = leg(1), Rr = leg(-1);
    const torso = new T3.Mesh(new T3.CylinderGeometry(.22, .17, .62, 12), shirt); torso.scale.z = .72; torso.position.y = 1.27; torso.castShadow = true; root.add(torso);
    const sh = new T3.Mesh(new T3.CylinderGeometry(.19, .21, .2, 12), shorts); sh.scale.z = .8; sh.position.y = .98; root.add(sh);
    const neck = new T3.Mesh(new T3.CylinderGeometry(.06, .07, .12, 8), skin); neck.position.y = 1.62; root.add(neck);
    const hd = new T3.Mesh(new T3.SphereGeometry(.13, 16, 12), skin); hd.scale.set(.92, 1.08, 1); hd.position.y = 1.77; hd.castShadow = true; root.add(hd);
    const hr = new T3.Mesh(new T3.SphereGeometry(.137, 16, 12, 0, Math.PI * 2, 0, Math.PI * .55), hair); hr.position.y = 1.79; hr.rotation.x = -.25; root.add(hr);
    const arm = side => { const s = new T3.Group(); s.position.set(.27 * side, 1.52, 0); const up = cyl(.065, .055, .3, shirt); s.add(up); const el = new T3.Group(); el.position.y = -.3; s.add(el); const lo = cyl(.05, .045, .28, gk ? shirt : skin); el.add(lo); const hnd = new T3.Mesh(new T3.SphereGeometry(.05, 8, 6), gk ? mat(0xf5f5f5) : skin); hnd.position.y = -.3; el.add(hnd); root.add(s); return { s, el } };
    const AL = arm(1), AR = arm(-1);
    scene.add(root); return { root, L, R: Rr, AL, AR, ph: Math.random() * 6 };
  }
  const FORM = [['gk', .015, 0], ['df', .2, -22], ['df', .18, -8], ['df', .18, 8], ['df', .2, 22], ['md', .44, -21], ['md', .42, -7], ['md', .42, 7], ['md', .44, 21], ['fw', .66, -7], ['fw', .66, 7]];
  const P = [];
  ['r', 'b'].forEach(t => FORM.forEach(([role, u, z], i) => { const dir = t === 'r' ? 1 : -1, hx = -dir * X + dir * u * 105; const m = makePlayer(t, role === 'gk', i); const p = { t, role, dir, hx, hz: z * (t === 'r' ? 1 : -1), x: hx, z: z, vx: 0, vz: 0, m, face: dir > 0 ? Math.PI / 2 : -Math.PI / 2, i, ph: Math.random() * 6 }; P.push(p) }));
  // ball
  const ballTex = cnv(256, 128, (x, w, h) => { x.fillStyle = '#fafafa'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1b'; for (let i = 0; i < 12; i++) { const cx = (i % 6) * w / 6 + (i < 6 ? 0 : w / 12), cy = i < 6 ? h * .3 : h * .72; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; x.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12) } x.fill() } });
  const ball = new T3.Mesh(new T3.SphereGeometry(.22, 24, 16), new T3.MeshStandardMaterial({ map: ballTex, roughness: .45 })); ball.castShadow = true; scene.add(ball);
  const B = { x: 0, z: 0, y: .22, owner: null, fl: null };
  // match state
  const G = { shown: { r: 0, b: 0 }, want: { r: 0, b: 0 }, scorer: { r: '', b: '' }, last: { r: '', b: '' }, push: { r: 0, b: 0 }, phase: 'play', until: 0, ts: 1, cel: null, end: null, minute: 0, next: 0, attack: null };
  const ownGoalX = t => t === 'r' ? -X : X, oppGoalX = t => t === 'r' ? X : -X;
  const near = (t, x, z, ex) => { let best = null, bd = 1e9; for (const p of P) if (p.t === t && p !== ex && p.role !== 'gk') { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = p } } return best };
  function kick(to, dur, h, after) { B.fl = { x0: B.x, z0: B.z, x1: to.x, z1: to.z, t: 0, dur, h, after }; B.owner = null; sfxKick() }
  function giveTo(p) { const dx = p.x - B.x, dz = p.z - B.z, d = Math.hypot(dx, dz); if (d < 1.2) { B.owner = p; B.fl = null; return } kick({ x: p.x, z: p.z }, clamp(d / 22, .35, 1.4), d > 25 ? 3 : .3, () => { B.owner = p }) }
  function kickoff(t) {
    P.forEach(p => { p.x = p.hx * .92; p.z = p.hz; if (p.role !== 'gk') p.x = clamp(p.x, p.t === 'r' ? -X : 1.5, p.t === 'r' ? -1.5 : X) });
    B.x = 0; B.z = 0; B.y = .22; B.fl = null; const f = P.find(p => p.t === t && p.role === 'fw'); f.x = -f.dir * .6; f.z = 0; B.owner = f; G.phase = 'play'; G.next = now() + 1.2; FX.whistle(.45);
  }
  // sounds: a low crowd bed, kicks
  let crowd = null;
  (() => { const a = audio(); if (!a) return; const n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; s.loop = true; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .5; const g = a.createGain(); g.gain.value = .035; s.connect(f).connect(g).connect(a.destination); s.start(); crowd = { s, g, a } })();
  const roar = (v, d) => { if (!crowd) return; const t = crowd.a.currentTime; crowd.g.gain.cancelScheduledValues(t); crowd.g.gain.setValueAtTime(crowd.g.gain.value, t); crowd.g.gain.linearRampToValueAtTime(v, t + .25); crowd.g.gain.linearRampToValueAtTime(.035, t + d) };
  function sfxKick() { try { SFX.tone(95, 0, .09, .22, 'sine'); SFX.tone(180, 0, .04, .06, 'square') } catch (e) {} }
  let T0 = performance.now(), simT = 0; const now = () => simT;
  // camera
  const camPos = new T3.Vector3(0, 24, 54), camLook = new T3.Vector3();
  function resize() { const w = host.clientWidth || 800, h = host.clientHeight || 450; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  function banner(t, big, small) { const fx = host.querySelector('#tgFx') || host; const d = document.createElement('div'); d.className = 'fb-ban'; d.style.setProperty('--c', TEAMS[t] ? TEAMS[t].c : '#6c4ce6'); d.innerHTML = `<b>${big}</b>${small ? `<small>${esc(small)}</small>` : ''}`; host.appendChild(d); setTimeout(() => d.remove(), 3300) }
  function scoreBug(pop) { const s = host.querySelector('#fbSc'); if (s) { s.innerHTML = `<b>${G.shown.r}</b><i>-</i><b>${G.shown.b}</b>`; if (pop) { s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop') } } }
  // decisions of the player on the ball
  function decide(p) {
    const gx = oppGoalX(p.t), dist = Math.abs(gx - p.x), mine = G.want[p.t] > G.shown[p.t];
    if (p === ME && !mine && now() - meT < 3.2) { G.next = now() + .5; return }
    if (mine && dist < 30) return shoot(p, true);
    const mates = P.filter(q => q.t === p.t && q !== p && q.role !== 'gk'), ahead = mates.filter(q => (q.x - p.x) * p.dir > 3);
    if (mine) { if (ahead.length && Math.random() < .75) { const q = ahead.sort((a, b) => Math.abs(gx - a.x) - Math.abs(gx - b.x))[0]; footCom(`${TEAMS[p.t].n} يبني هجمة خطيرة…`); return giveTo(q) } G.next = now() + rnd(.4, .8); return }
    if (dist < 22 && Math.random() < .4) return shoot(p, false);
    const pool = ahead.length && Math.random() < .6 ? ahead : mates, q = pool[(Math.random() * pool.length) | 0];
    if (q && Math.hypot(q.x - p.x, q.z - p.z) < 38) giveTo(q); G.next = now() + rnd(1.2, 2.4);
  }
  function shoot(p, scores) {
    const gx = oppGoalX(p.t), side = Math.random() < .5 ? -1 : 1, keeper = P.find(q => q.t !== p.t && q.role === 'gk');
    if (scores) {
      G.phase = 'shot'; G.ts = .32; G.attack = { t: p.t, p, until: now() + 1.4 }; footCom(`${G.scorer[p.t] || TEAMS[p.t].n} يسدد…`);
      const tz = side * rnd(1.8, 3.2), ty = rnd(.6, 2);
      kick({ x: gx + p.dir * .9, z: tz }, .95, ty + .8, () => goal(p.t, tz)); keeper.dive = { side: -side, t: now() };
    } else {
      const wide = Math.random() < .5, tz = wide ? side * rnd(4.5, 7) : side * rnd(.2, 1.5);
      footCom(wide ? `تسديدة من ${TEAMS[p.t].n}… خارج المرمى!` : `تسديدة قوية… والحارس يمسكها!`); roar(.09, 1.4);
      kick({ x: gx + (wide ? p.dir * 6 : -p.dir * .8), z: tz }, .9, wide ? 2.6 : 1.2, () => { if (wide) { const gk = P.find(q => q.t !== p.t && q.role === 'gk'); B.x = gx - p.dir * 5; B.z = 0; B.owner = gk; G.next = now() + 1.6 } else { B.owner = keeper; G.next = now() + 1.4 } });
    }
  }
  function goal(t, tz) {
    G.shown[t]++; G.lastGoal = t; scoreBug(true); G.phase = 'goal'; G.ts = 1; G.until = now() + 4.2; B.owner = null; B.fl = null; B.y = .6; B.x = oppGoalX(t) + (t === 'r' ? 1.4 : -1.4); B.z = tz;
    const net = nets.find(n => n.s === (t === 'r' ? 1 : -1)); if (net) { net.back.position.x = net.s * 2.5; setTimeout(() => net.back.position.x = net.s * 2, 500) }
    banner(t, 'هـــدف! ⚽', `${G.scorer[t] || TEAMS[t].n} · ${TEAMS[t].n} ${TEAMS[t].e}`); footCom(`هدف! ${TEAMS[t].n} يسجّل — النتيجة ${G.shown.r} - ${G.shown.b}`);
    FX.whistle(.35); try { FX.cheer(3.2, .42); SFX.applause() } catch (e) {} roar(.16, 4.5); G.cel = { t, until: now() + 4.2 };
  }
  // per-frame movement
  let step = function (dt) {
    const t = now();
    if (G.phase === 'goal' && t > G.until) { G.cel = null; kickoff(G.shown.r + G.shown.b ? (G.lastGoal === 'r' ? 'b' : 'r') : 'r') }
    if (G.phase === 'end') { }
    // ball flight / dribble
    if (B.fl) { const f = B.fl; f.t += dt / f.dur; const k = Math.min(1, f.t); B.x = f.x0 + (f.x1 - f.x0) * k; B.z = f.z0 + (f.z1 - f.z0) * k; B.y = .22 + Math.sin(k * Math.PI) * f.h; if (k >= 1) { B.fl = null; B.y = .22; const a = f.after; f.after = null; a && a() } }
    else if (B.owner) { const o = B.owner; B.x = o.x + Math.sin(o.face) * .55; B.z = o.z + Math.cos(o.face) * .55; B.y = .22 }
    if (G.phase === 'shot' && G.attack && t > G.attack.until + 1.5) { G.phase = 'play'; G.ts = 1 }
    // owner logic and tackles
    if (G.phase === 'play' && B.owner && t > G.next) decide(B.owner);
    if (G.phase === 'play' && B.owner && B.owner.role !== 'gk') {
      const o = B.owner, mine = G.want[o.t] > G.shown[o.t] || (o === ME && now() - meT < 3.2);
      for (const p of P) if (p.t !== o.t && p.role !== 'gk' && Math.hypot(p.x - o.x, p.z - o.z) < 1.25 && !mine && Math.random() < dt * (G.want[p.t] > G.shown[p.t] ? 4 : G.push[p.t] > 0 ? 3 : .55)) { B.owner = p; G.next = t + rnd(.5, 1.2); footCom(`${TEAMS[p.t].n} يقطع الكرة!`); sfxKick(); break }
    }
    // players
    const bx = B.x, bz = B.z, own = B.owner ? B.owner.t : (B.fl ? null : null);
    const presser = {}; ['r', 'b'].forEach(tt => { if (own && own !== tt) { const c = P.filter(p => p.t === tt && p.role !== 'gk').sort((a, b) => ((a.x - bx) ** 2 + (a.z - bz) ** 2) - ((b.x - bx) ** 2 + (b.z - bz) ** 2)); presser[tt] = c.slice(0, 2) } });
    for (const p of P) {
      let tx, tz, sp = 5.2;
      if (G.phase === 'goal' && G.cel) { if (p.t === G.cel.t) { tx = oppGoalX(p.t) - p.dir * 8; tz = (p.z > 0 ? 1 : -1) * 28; sp = 7.5 } else { tx = p.x; tz = p.z; sp = 0 } }
      else if (G.phase === 'end') { tx = p.x; tz = p.z; sp = 0 }
      else if (p.role === 'gk') { tx = ownGoalX(p.t) + p.dir * (1 + Math.max(0, 6 - Math.abs(bx - ownGoalX(p.t)) * .1)); tz = clamp(bz * .12, -3, 3); sp = 4 }
      else if (B.owner === p) { const gx = oppGoalX(p.t); tx = gx - p.dir * 6; tz = clamp(p.z * .9 + (Math.random() - .5), -20, 20); sp = G.want[p.t] > G.shown[p.t] ? 8.4 : 6.2 + (G.push[p.t] > 0 ? 1.4 : 0) }
      else if (B.fl && B.fl.after && Math.hypot(B.fl.x1 - p.x, B.fl.z1 - p.z) < 3 && p.t === (B.fl.team || p.t)) { tx = B.fl.x1; tz = B.fl.z1; sp = 6.5 }
      else if (presser[p.t] && presser[p.t].includes(p)) { tx = bx - p.dir * .8; tz = bz; sp = 6 }
      else { const att = own === p.t ? 8 : own ? -4 : 0; tx = clamp(p.hx + (bx - 0) * .5 + p.dir * att, -X + 2, X - 2); tz = clamp(p.hz * .85 + bz * .22, -Z + 2, Z - 2); sp = 4.6 }
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = d > .3 ? Math.min(sp, d * 2.2) : 0;
      p.vx += ((d ? dx / d * v : 0) - p.vx) * Math.min(1, dt * 4); p.vz += ((d ? dz / d * v : 0) - p.vz) * Math.min(1, dt * 4);
      p.x += p.vx * dt; p.z += p.vz * dt; const s = Math.hypot(p.vx, p.vz);
      if (s > .4) p.face = Math.atan2(p.vx, p.vz); else if (B.owner !== p) { const df = ((Math.atan2(bx - p.x, bz - p.z) - p.face) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; p.face += clamp(df, -dt * 3, dt * 3) }
      // pose
      const m = p.m; p.ph += dt * (2 + s * 1.9); const a = Math.min(1, s / 6), sw = Math.sin(p.ph) * .9 * a;
      m.L.hip.rotation.x = sw; m.R.hip.rotation.x = -sw; m.L.kn.rotation.x = Math.max(0, -Math.sin(p.ph)) * 1.2 * a; m.R.kn.rotation.x = Math.max(0, Math.sin(p.ph)) * 1.2 * a;
      m.AL.s.rotation.x = -sw * .8; m.AR.s.rotation.x = sw * .8; m.AL.el.rotation.x = -.6 * a - .15; m.AR.el.rotation.x = -.6 * a - .15;
      let y = Math.abs(Math.sin(p.ph)) * .06 * a, lean = .12 * a;
      if (p.role === 'gk' && p.dive && t - p.dive.t < 1.4) { const k = Math.min(1, (t - p.dive.t) / .45); m.root.rotation.z = p.dive.side * k * 1.25 * p.dir; y = Math.sin(k * Math.PI) * .5 } else { m.root.rotation.z = 0; if (p.dive && t - p.dive.t >= 1.4) p.dive = null }
      if (G.phase === 'goal' && G.cel && p.t === G.cel.t) { y += Math.abs(Math.sin(t * 7 + p.i)) * .35; m.AL.s.rotation.z = 2.6; m.AR.s.rotation.z = -2.6 } else { m.AL.s.rotation.z = .12; m.AR.s.rotation.z = -.12 }
      if (G.phase === 'end') { if (p.t === G.end) { y = Math.abs(Math.sin(t * 6 + p.i)) * .45; m.AL.s.rotation.z = 2.7; m.AR.s.rotation.z = -2.7 } else if (G.end !== 'd') { m.root.rotation.x = 0; lean = .5 } }
      m.root.position.set(p.x, y, p.z); m.root.rotation.y = p.face; m.root.rotation.x = lean;
    }
    ball.position.set(B.x, B.y, B.z); const bs = B.owner ? Math.hypot(B.owner.vx, B.owner.vz) : B.fl ? 18 : 0; ball.rotation.x += bs * dt / .22 * .6; ball.rotation.z += bs * dt * .3;
    // crowd
    const loud = G.phase === 'goal' || G.phase === 'end' ? 1 : G.phase === 'shot' ? .5 : .12;
    if (!opt.lite || (CR = (CR + 1) % 3) === 0) { for (let i = 0; i < NC; i += (loud > .4 ? 1 : 3)) { const b0 = base[i], j = Math.max(0, Math.sin(t * (6 + (i % 7)) + i)) * .35 * loud * ((i % 5) / 4 + .2); M4.makeTranslation(b0.x, b0.y + j, b0.z); body.setMatrixAt(i, M4); M4.makeTranslation(b0.x, b0.y + .55 + j, b0.z); head.setMatrixAt(i, M4) }
    body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true; }
    // camera: broadcast view; behind the goal for shots and goals
    if (G.phase === 'shot' && G.attack || (G.phase === 'goal' && t < G.until - 2.6)) { const gx = oppGoalX(G.attack ? G.attack.t : G.cel.t), s = Math.sign(gx); camPos.lerp(V3.set(gx + s * 14, 7.5, bz * .3 + 13 * -s), Math.min(1, dt * 2.5)); camLook.lerp(V3.set(B.x, 1, B.z), Math.min(1, dt * 5)) }
    else if (ME) { const fx = B.owner === ME || G.phase !== 'play' ? bx : (ME.x * .6 + bx * .4), fz = B.owner === ME || G.phase !== 'play' ? bz : (ME.z * .6 + bz * .4); camPos.lerp(V3.set(fx - ME.dir * 4, 13, fz + 24), Math.min(1, dt * 2)); camLook.lerp(V3.set(fx + ME.dir * 3, 0, fz - 1), Math.min(1, dt * 3)) }
    else { camPos.lerp(V3.set(clamp(bx * .8, -40, 40), 24, 54 + Math.abs(bz) * .1), Math.min(1, dt * 1.6)); camLook.lerp(V3.set(clamp(bx * .9, -45, 45), 0, bz * .35 - 1), Math.min(1, dt * 2.2)) }
    cam.position.copy(camPos); cam.lookAt(camLook);
  }
  let raf = 0, alive = true, FR = 0, CR = 0;
  function frame() {
    if (!alive) return; raf = requestAnimationFrame(frame);
    if (opt.lite && (FR = (FR + 1) % 2)) return;                               // phones: 30 fps is enough
    if (document.hidden) { T0 = performance.now(); return }
    const n = performance.now(), dt = Math.min(.1, (n - T0) / 1000); T0 = n; const sdt = dt * G.ts; simT += sdt;
    step(sdt); R.render(scene, cam);
  }
  // the student's own player: a ring under the feet and his name above
  let ME = null, meRing = null, meTag = null, meT = -99;
  if (opt.me) {
    ME = P.find(p => p.t === opt.me.t && p.role === 'fw');
    meRing = new T3.Mesh(new T3.RingGeometry(.75, 1, 32), new T3.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .95, side: T3.DoubleSide, depthWrite: false })); meRing.rotation.x = -Math.PI / 2; scene.add(meRing);
    const tg = cnv(512, 128, (x, w, h) => { x.fillStyle = 'rgba(20,26,51,.85)'; x.beginPath(); x.roundRect ? x.roundRect(8, 18, w - 16, h - 36, 40) : x.rect(8, 18, w - 16, h - 36); x.fill(); x.fillStyle = '#ffd23f'; x.font = "800 58px 'Baloo Bhaijaan 2', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⭐ ' + (opt.me.name || 'أنت'), w / 2, h / 2 + 4) });
    meTag = new T3.Sprite(new T3.SpriteMaterial({ map: tg, depthTest: false })); meTag.scale.set(4.2, 1.05, 1); scene.add(meTag);
  }
  const stepBase = step;
  step = dt => { stepBase(dt); if (ME) { meRing.position.set(ME.x, .03, ME.z); meRing.scale.setScalar(1 + Math.sin(simT * 5) * .08); meTag.position.set(ME.x, 2.9, ME.z) } };
  kickoff('r'); frame();
  return {
    answer(t, name, mine) { if (mine && ME) { meT = now(); G.last[t] = name; G.push[t] = 2; setTimeout(() => G.push[t] = 0, 4000); if (G.phase === 'play' && B.owner !== ME) { B.fl = null; giveTo(ME); G.next = now() + 1.1 } return }
      G.last[t] = name; G.push[t] = 2; setTimeout(() => G.push[t] = Math.max(0, G.push[t] - 1), 2500); setTimeout(() => G.push[t] = 0, 5000);
      if (G.phase === 'play' && (!B.owner || B.owner.t !== t) && !B.fl) { const p = near(t, B.x, B.z); if (p && Math.hypot(p.x - B.x, p.z - B.z) < 14) { giveTo(p); G.next = now() + .9; footCom(`${name} يفتك الكرة لـ${TEAMS[t].n}!`) } else footCom(`${TEAMS[t].n} يضغط بقوة…`) } },
    lose() { if (ME && B.owner === ME && G.phase === 'play') { const p = near(ME.t === 'r' ? 'b' : 'r', ME.x, ME.z); if (p) { B.owner = p; G.next = now() + 1; sfxKick() } } },
    setGoals(gl) { ['r', 'b'].forEach(t => { if (gl[t] > G.want[t]) { G.want[t] = gl[t]; G.scorer[t] = G.last[t]; if (ME && ME.t === t && now() - meT < 6 && G.phase === 'play') { if (B.owner !== ME) { B.fl = null; giveTo(ME) } G.next = now() + .5 } else if (G.phase === 'play' && (!B.owner || B.owner.t !== t)) { const p = P.filter(q => q.t === t && q.role === 'fw').sort((a, b) => Math.abs(oppGoalX(t) - a.x) - Math.abs(oppGoalX(t) - b.x))[0]; if (p) { B.fl = null; giveTo(p); G.next = now() + .8 } } } }) },
    clock(m) { G.minute = m; const c = host.querySelector('#fbCk'); if (c) c.textContent = m + "'" },
    done: () => G.phase === 'end',
    final(w, gl) { if (G.phase === 'end') return; if ((G.want.r > G.shown.r || G.want.b > G.shown.b) && !G.hold) { G.hold = performance.now(); } if (G.hold && performance.now() - G.hold < 8000 && (G.want.r > G.shown.r || G.want.b > G.shown.b)) return; G.shown = { ...gl }; scoreBug(true); G.phase = 'end'; G.end = w; G.ts = 1; B.owner = null; B.fl = null; FX.whistle(.6); setTimeout(() => FX.whistle(.6), 700); setTimeout(() => FX.whistle(1), 1400);
      banner(w === 'd' ? 'x' : w, 'نهاية المباراة', w === 'd' ? 'تعادل!' : `فاز ${TEAMS[w].n} ${gl.r} - ${gl.b}`); roar(.15, 5); const c = host.querySelector('#fbCk'); if (c) c.textContent = '90\'' },
    stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); try { crowd && crowd.s.stop() } catch (e) {} scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose() }) }); R.dispose(); R.domElement.remove() },
  };
}
/* the student: his own live match, his player follows his answers */
function footStopS() { if (FB.s) { try { FB.s.stop() } catch (e) {} } FB.s = null; FB.sid = null; FB.sseen = null }
function footMount(el, sq) {
  const slot = el.querySelector('.fbslot'), tm = (sq.team || {})[S.sid]; if (!slot || !tm) return;
  if (!FB.sh) { FB.sh = document.createElement('div'); FB.sh.className = 'fbstu' }
  slot.appendChild(FB.sh);
  if (FB.sid !== sq.id) { footStopS(); FB.sid = sq.id; loadThree().then(() => { if (FB.sid !== sq.id || FB.s) return; try { FB.s = footEngine(FB.sh, sq, { lite: true, me: { t: tm, name: S.name || '' } }); footStuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
}
const footSlot = sq => sq.vis === 'foot' && (sq.team || {})[S.sid] ? '<div class="fbslot"></div>' : '';
function footStuSync(sq) {
  if (!FB.s || FB.sid !== sq.id) return; const team = sq.team || {}, seen = FB.sseen; FB.sseen = new Set();
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; FB.sseen.add(k); if (seen && !seen.has(k) && v.ok && team[sid] && sid !== S.sid && sq.st !== 'end') FB.s.answer(team[sid], '', false) }
  const gl = footGoals(sq, tugState(sq, RACE.a)); FB.s.setGoals(gl); if (sq.st === 'end') FB.s.final(sq.win || 'd', gl);
}
function footTop(sq) {
  const tm = (sq.team || {})[S.sid], st = tugState(sq, RACE.a), g = footGoals(sq, st); if (!FB.s) footGoalPop(sq, g, tm); footStuSync(sq);
  return `<span class="pill2 tgp ${tm || ''}">${tm ? TEAMS[tm].e + ' <span class="rgn">' + TEAMS[tm].n + '</span>' : '⏳'}</span><span class="fbsb"><i class="r">${g.r}</i><i class="b">${g.b}</i></span><span class="tgm fbm" title="الكرة"><b style="left:${50 + st.off * 42}%">⚽</b></span>`;
}
function footGoalPop(sq, g, tm) {
  const k = sq.id, prev = FB.sg && FB.sg.k === k ? FB.sg : null; FB.sg = { k, r: g.r, b: g.b }; if (!prev || sq.st === 'end') return;
  ['r', 'b'].forEach(t => { if (g[t] > prev[t]) setTimeout(() => {
    const el = raceEl('raceS'); if (!el || el.hidden) return; const mine = tm === t, d = document.createElement('div'); d.className = 'fbgoal ' + t;
    d.innerHTML = `<b>⚽ هـدف!</b><small>${mine ? 'لفريقك! 🎉' : `لـ${TEAMS[t].n} ${TEAMS[t].e}`}</small><span>${TEAMS.r.e} ${g.r} - ${g.b} ${TEAMS.b.e}</span>`;
    el.appendChild(d); setTimeout(() => d.remove(), 2600);
    if (mine) { try { FX.cheer(1.8, .3); confetti() } catch (e) {} } else { try { FX.aww() } catch (e) {} }
  }, 60) });
}
function footHello(sq) {
  const tm = (sq.team || {})[S.sid];
  return `<div class="tghi"><h1>⚽ مباراة كرة قدم!</h1>${tm ? `<div class="tm ${tm}">أنت تلعب مع ${TEAMS[tm].n} ${TEAMS[tm].e}</div><p>كل إجابة صحيحة = هجمة لفريقك ⚽ وكل ما تجاوبوا صح أكثر تسجّلون أهداف!</p>` : '<div class="tm x">⏳ المعلم يوزّعك على فريق…</div>'}</div>`;
}
function footResult(sq) {
  const tm = (sq.team || {})[S.sid], w = sq.win; if (!w) return ''; const g = footGoals(sq, tugState(sq, RACE.a));
  if (w === 'd') return `<p class="tgres">🤝 تعادل ${g.r} - ${g.b}! الفريقان أبطال</p>`;
  if (tm === w) { setTimeout(() => { confetti(); FX.fanfare(); FX.cheer(2, .32) }, 200); return `<p class="tgres">🏆 فاز فريقك ${g.r} - ${g.b}! ${TEAMS[w].e}</p>` }
  return `<p class="tgres">⚽ فاز ${TEAMS[w].n} ${g.r} - ${g.b} هالمرة</p><p>المباراة الجاية لفريقك!</p>`;
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, '    <button class="btn" id="qTug" title="شد الحبل: فريقان، وكل إجابة صحيحة تشد الحبل لفريقك">🪢 <span>شد الحبل</span></button>\n',
            '    <button class="btn" id="qTug" title="شد الحبل: فريقان، وكل إجابة صحيحة تشد الحبل لفريقك">🪢 <span>شد الحبل</span></button>\n'
            '    <button class="btn" id="qFoot" title="مباراة كرة قدم: فريقان، والإجابات الصحيحة تصنع الهجمات والأهداف">⚽ <span>مباراة كرة قدم</span></button>\n')
    s = rep(s, "  $('#qTug').onclick = () => startRace(null, 'tug');", "  $('#qTug').onclick = () => startRace(null, 'tug');\n  $('#qFoot').onclick = () => startRace(null, 'foot');")
    s = rep(s, "mode: mode || 'race', team: mode === 'tug' ? tugSplit() : null",
            "mode: mode === 'foot' ? 'tug' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : null, team: mode === 'tug' || mode === 'foot' ? tugSplit() : null")
    s = rep(s, "function drawTugT(el) {\n  const sq = RACE.sq;", "function drawTugT(el) {\n  const sq = RACE.sq; if (sq.vis === 'foot') return drawFootT(el);\n  if (FB.g) footStop(); el.classList.remove('fbon');")
    s = rep(s, "function tugTop(sq) {\n", "function tugTop(sq) {\n  if (sq.vis === 'foot') return footTop(sq);\n")
    s = rep(s, "function tugHello(sq) {\n", "function tugHello(sq) {\n  if (sq.vis === 'foot') return footHello(sq);\n")
    s = rep(s, "function tugResult(sq) {\n", "function tugResult(sq) {\n  if (sq.vis === 'foot') return footResult(sq);\n")
    s = rep(s, "function closeRace() {\n", "function closeRace() {\n  footStop(); { const e = document.getElementById('raceT'); if (e && e.classList.contains('fbfull')) { e.classList.remove('fbfull'); try { document.fullscreenElement && document.exitFullscreen() } catch (x) {} } }\n")
    s = rep(s, "  if (sq.mode === 'tug') return drawTugT(el);\n  el.classList.remove('tugon');", "  if (sq.mode === 'tug') return drawTugT(el);\n  if (FB.g) footStop(); el.classList.remove('tugon', 'fbon');")
    s = rep(s, "el.classList.toggle('tg-r', tm === 'r'); el.classList.toggle('tg-b', tm === 'b') }", "el.classList.toggle('tg-r', tm === 'r'); el.classList.toggle('tg-b', tm === 'b'); el.classList.toggle('fbs', sq.vis === 'foot') }")
    s = rep(s, "  d.innerHTML = v.ok ? `✓ صح!<small>", "  const fbv = RACE.sq && RACE.sq.vis === 'foot'; if (fbv && v.ok) { try { SFX.tone(95, 0, .09, .22, 'sine') } catch (e) {} }\n  d.innerHTML = v.ok ? `${fbv ? '⚽ تمريرة ناجحة!' : '✓ صح!'}<small>")
    s = rep(s, "${v.c ? '✗ خطأ' : '⏰ انتهى الوقت'}", "${v.c ? (RACE.sq && RACE.sq.vis === 'foot' ? '❌ ضاعت الكرة' : '✗ خطأ') : '⏰ انتهى الوقت'}")
    s = rep(s, "  el.dataset.k = key; clearInterval(RACE.tick);\n", "  el.dataset.k = key; clearInterval(RACE.tick); if (sq.vis === 'foot') queueMicrotask(() => footMount(el, sq));\n")
    s = rep(s, "  if (!sq || ROLE !== 's') { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); return }", "  if (!sq || ROLE !== 's') { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); footStopS(); return }")
    s = rep(s, "<p><b>🎮 اختر طريقة اللعب</b></p>${rgCards()}", "${sq.vis === 'foot' ? '' : `<p><b>🎮 اختر طريقة اللعب</b></p>${rgCards()}`}")
    s = rep(s, "  if (RG.gid !== 'classic' && GMG[RG.gid]) return rgQuestion(", "  if (RG.gid !== 'classic' && GMG[RG.gid] && sq.vis !== 'foot') return rgQuestion(")
    s = rep(s, "${mine.go && i < n && sq.st !== 'end' ? `<button type=\"button\" class=\"pill2 rgsw\"", "${mine.go && i < n && sq.st !== 'end' && sq.vis !== 'foot' ? `<button type=\"button\" class=\"pill2 rgsw\"")
    s = rep(s, "  el.innerHTML = top + `<div class=\"tbar\"><i></i></div><div class=\"rqimg\">", "  el.innerHTML = top + footSlot(sq) + `<div class=\"tbar\"><i></i></div><div class=\"rqimg\">")
    s = rep(s, "    el.innerHTML = top + `<div class=\"center\">${sq.mode === 'tug' && key === 'end'", "    el.innerHTML = top + footSlot(sq) + `<div class=\"center\">${sq.mode === 'tug' && key === 'end'")
    s = rep(s, "  el.appendChild(d); RACE.fb = true; FX.react(v, el);", "  el.appendChild(d); RACE.fb = true; FX.react(v, el);\n  if (fbv && FB.s) { const tm = (RACE.sq.team || {})[S.sid]; v.ok ? FB.s.answer(tm, S.name || '', true) : FB.s.lose() }")
    return s

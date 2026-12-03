"""Car race (🏎️ سباق سيارات), a fourth quiz mode beside «كل طالب بسرعته», «شد الحبل» and «مباراة كرة قدم».
Every student drives his own car in a Grand Prix rendered with three.js (the engine lives in dev/car_engine.js):
a real circuit under a photographed sky that also lights the cars (Poly Haven HDRI and asphalt/grass textures, CC0,
in public/car/), rubbered racing line, kerbs, gravel, barriers with invented advertising, a gantry, pit building,
grandstands with a crowd that jumps when the cars pass and waves flags, trees and hills, a TV helicopter, and
open-wheel cars with rounded clear-coated bodywork, wings, halo, helmet, steering front wheels and real tyres.
Driving: the answers set where each car should be; the cars brake for corners, follow a racing line, go side by side
to overtake, touch wheels (sparks, a thud and a «احتكاك» line in the feed), pitch and roll, light the brake light,
fire the nitro after a quick right answer and spin with smoke after a wrong one. The race is 2-8 laps (one lap per
three questions). Cameras for the teacher: chase, onboard, trackside TV, helicopter, crowd and overview; fireworks
at the end. Each student sees his own car from behind.
Scoring: a race against the clock. A wrong answer (or running out of time) adds a 2-second penalty; the
classification is the race time after penalties (finished cars by time, the others by sectors done). Points for the
leaderboard are the usual quiz points."""

CSS = r"""
#raceT .crw{background:#9fc7ee}
#raceT .crw::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at 50% 50%,transparent 62%,rgba(0,0,0,.28) 100%)}
#raceT.caron .an{top:auto}
.cr-tower{position:absolute;top:14px;left:14px;z-index:3;width:min(270px,34%);max-height:calc(100% - 80px);overflow:hidden;border-radius:12px;background:rgba(14,18,36,.82);color:#fff;font:700 14px/1.25 var(--k-f1,inherit);box-shadow:0 12px 30px -14px rgba(0,0,0,.7);direction:rtl}
.cr-tower h4{margin:0;padding:8px 12px;font:900 15px var(--k-f1,inherit);background:linear-gradient(90deg,#e10600,#ff5a36);display:flex;justify-content:space-between;gap:8px}
.cr-tower .r{display:grid;grid-template-columns:24px 8px 1fr auto;gap:8px;align-items:center;padding:5px 12px;border-top:1px solid rgba(255,255,255,.07)}
.cr-tower .r b{font-variant-numeric:tabular-nums;text-align:center}
.cr-tower .r i{width:8px;height:18px;border-radius:2px}
.cr-tower .r span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cr-tower .r em{font-style:normal;font-size:12px;color:#b9c3e6;font-variant-numeric:tabular-nums;white-space:nowrap;direction:ltr}
.cr-tower .r.f em{color:#9fe870}.cr-tower .r.up{animation:crUp .8s ease-out}
@keyframes crUp{0%{background:rgba(159,232,112,.35)}}
.cr-lap{position:absolute;top:14px;left:50%;translate:-50% 0;z-index:3;background:rgba(14,18,36,.82);color:#fff;padding:7px 18px;border-radius:12px;font:900 18px var(--k-f1,inherit);white-space:nowrap}
.cr-lap small{color:#ffcf3a;margin-inline-start:8px}
.cr-lights{position:absolute;top:22%;left:50%;translate:-50% 0;z-index:5;display:flex;gap:12px;padding:12px 16px;border-radius:14px;background:#111;box-shadow:0 18px 40px -12px rgba(0,0,0,.8)}
.cr-lights i{width:clamp(26px,4vw,48px);aspect-ratio:1;border-radius:50%;background:#3a0b0b;box-shadow:inset 0 -4px 8px rgba(0,0,0,.6)}
.cr-lights i.on{background:radial-gradient(circle at 40% 35%,#ff8a80,#e10600 60%);box-shadow:0 0 22px #ff1a00}
.cr-lights.go i{background:radial-gradient(circle at 40% 35%,#b9ffb0,#16c60c 60%);box-shadow:0 0 22px #3dff2e}
#raceS.crs{background:linear-gradient(#3b3f48,#2a2d35)}
#raceS.crs::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(180deg,transparent 0 46px,rgba(255,255,255,.18) 46px 70px) center/6px 100% no-repeat}
#raceS.crs>*{position:relative}
.crpos{display:inline-flex;align-items:center;gap:6px;background:#e10600;color:#fff;border-radius:10px;padding:6px 12px;font:900 18px/1 var(--k-f1,inherit);box-shadow:0 4px 10px -4px rgba(0,0,0,.4)}
.crpos small{font-size:13px;opacity:.85}
.crstu .cr-hud{position:absolute;top:8px;right:10px;left:10px;display:flex;justify-content:space-between;pointer-events:none;z-index:3}
.crstu .cr-hud span{background:rgba(14,18,36,.78);color:#fff;border-radius:10px;padding:5px 10px;font:800 14px var(--k-f1,inherit)}
.crstu .cr-hud span.p{background:#e10600}
.crhi .car{font-size:64px;line-height:1}
.crhi ul{list-style:none;padding:0;margin:8px auto;display:grid;gap:6px;max-width:440px;text-align:start}
.crhi li{background:rgba(255,255,255,.12);border-radius:12px;padding:8px 12px;font-weight:700}
"""

JS = r"""
/* ======================= car race (three.js) ======================= */
const CR = { id: null, g: null, s: null, sid: null, seen: null, sseen: null, start: 0, fin: new Set(), stand: [] };
const CR_PEN = 2;
const CR_COL = ['#e10600', '#1e5bff', '#ffcf3a', '#16a34a', '#ff7a00', '#7c3aed', '#00b8d9', '#ff3d9a', '#ffffff', '#0f172a', '#8b5a2b', '#a3e635', '#c0c7d1', '#b91c1c', '#0ea5e9', '#f59e0b'];
function carStand(sq, a) {
  const n = sq.n || 0, out = [];
  for (const [sid, m] of Object.entries(a || {})) {
    if (!m || !m.go) continue; let d = 0; while (d < n && m[d]) d++; let w = 0; for (let j = 0; j < d; j++) if (!m[j].ok) w++;
    const go = +m.go.at || 0, last = d ? (+m[d - 1].at || go) : go;
    out.push({ sid, d, w, fin: d >= n && n > 0, go, last, t: Math.max(0, (last - go) / 1000) + CR_PEN * w, nitro: Object.values(m).filter(v => v && v.p > 1).length });
  }
  out.sort((x, y) => (y.fin - x.fin) || (x.fin ? x.t - y.t : (y.d - x.d) || (x.t - y.t)) || (x.sid < y.sid ? -1 : 1));
  return out;
}
function carColors(a) { const ids = Object.entries(a || {}).filter(([, m]) => m && m.go).sort((x, y) => ((+x[1].go.at || 0) - (+y[1].go.at || 0)) || (x[0] < y[0] ? -1 : 1)).map(x => x[0]); const c = {}; ids.forEach((sid, i) => { c[sid] = { col: CR_COL[i % CR_COL.length], idx: i } }); return c }
const carTime = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}` };
function carStop() { if (CR.g) { try { CR.g.stop() } catch (e) {} CR.g = null } CR.id = null }
function carStopS() { if (CR.s) { try { CR.s.stop() } catch (e) {} } CR.s = null; CR.sid = null; CR.sseen = null }

/*__CAR_ENGINE__*/
/* the data → cars (same for the teacher and the students) */
function carList(sq, meSid) {
  const a = RACE.a || {}, cols = carColors(a), n = sq.n || 0, now = DB.now(), out = [];
  for (const [sid, m] of Object.entries(a)) {
    if (!m || !m.go || !cols[sid]) continue; let d = 0; while (d < n && m[d]) d++;
    const last = d ? +m[d - 1].at || 0 : +m.go.at || 0, lim = +((sq.lim || [])[Math.min(d, n - 1)]) || 30;
    const creep = d >= n || sq.st === 'end' ? 0 : Math.min(.72, Math.max(0, (now - last) / 1000 / lim) * .72);
    const nm = ROLE === 't' ? ((T.st.get(sid) || {}).info || {}).name || '' : '';
    out.push({ sid, name: nm, col: cols[sid].col, idx: cols[sid].idx, d, fin: d >= n && n > 0, creep, me: sid === meSid });
  }
  return out;
}
function carEvents(sq, seenKey, onEv) {
  const seen = CR[seenKey], now = new Set(); CR[seenKey] = now;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; now.add(k); if (seen && !seen.has(k)) onEv(sid, +j, v) }
}
/* teacher: the broadcast */
function carBuild(el, sq) {
  carStop(); if (FB.g) footStop(); el.classList.add('tugon', 'fbon', 'caron'); el.dataset.tug = sq.id; CR.id = sq.id; CR.seen = null; CR.fin = new Set(); CR.prev = null;
  el.innerHTML = `<div class="tug fbw crw" id="crS"><div class="fb-load">🏎️ يجهّز الحلبة…</div>
    <div class="cr-tower" id="crTower"></div><div class="cr-lap" id="crLap"></div>
    <div class="fb-side" id="crAct"></div><div class="fb-feed" id="crFeed"></div><div class="fb-com" id="crCom">السيارات على خط البداية…</div></div><div class="an" id="crAn"></div>`;
  loadThree().then(() => {
    if (CR.id !== sq.id || !el.querySelector('#crS')) return;
    try { CR.g = carEngine(el.querySelector('#crS'), sq, { onHit: (a, b) => { const nm = x => ((T.st.get(x) || {}).info || {}).name || '—', c = carColors(RACE.a); carFeed((c[a] || {}).col || '#fff', `💥 احتكاك بين ${nm(a)} و${nm(b)}!`); carCom(`💥 صراع قوي بين ${nm(a)} و${nm(b)}!`) } }); el.querySelector('.fb-load').remove(); carLights(el.querySelector('#crS')); drawRaceT() }
    catch (e) { console.error(e); el.querySelector('.fb-load').textContent = 'تعذّر تشغيل الحلبة ثلاثية الأبعاد على هذا الجهاز' }
  }).catch(() => { const l = el.querySelector('.fb-load'); if (l) l.textContent = 'تعذّر تحميل الحلبة — تحقق من الإنترنت' });
}
function carLights(host) {
  const d = document.createElement('div'); d.className = 'cr-lights'; d.innerHTML = '<i></i><i></i><i></i><i></i><i></i>'; host.appendChild(d);
  const ls = [...d.children]; ls.forEach((l, i) => setTimeout(() => { l.classList.add('on'); try { SFX.tone(440, 0, .18, .12, 'square') } catch (e) {} }, 500 + i * 650));
  setTimeout(() => { d.classList.add('go'); try { SFX.tone(880, 0, .45, .16, 'square'); FX.cheer(1.6, .25) } catch (e) {} carCom('🟢 انطلق السباق!') }, 500 + 5 * 650 + 400);
  setTimeout(() => d.remove(), 500 + 5 * 650 + 1700);
}
function carCom(t) { const c = $('#crCom'); if (c) c.textContent = t }
function carFeed(hex, txt) { const f = $('#crFeed'); if (!f) return; const i = document.createElement('i'); i.style.setProperty('--c', hex); i.textContent = txt; f.prepend(i); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => i.remove(), 6500) }
async function carFinish(auto) {
  const sq = RACE.sq; if (!sq || sq.st !== 'run') return;
  if (!auto && !(await ask('إنهاء السباق؟', 'يظهر الترتيب النهائي بعد احتساب العقوبات، وتُضاف نقاط كل طالب إلى لوحة الصدارة.', 'إنهاء السباق'))) return;
  if (RACE.sq !== sq || sq.st !== 'run') return;
  const b = `sessions/${T.code}`, up = {};
  for (const [sid, m] of Object.entries(RACE.a || {})) { let p = 0; for (const [k, v] of Object.entries(m || {})) if (/^\d+$/.test(k) && v) p += v.p || 0; if (p) up[`${sid}/${sq.id}`] = p }
  if (Object.keys(up).length) await DB.update(b + '/qpts', up);
  await DB.update(b + '/sq', { st: 'end' });
}
function drawCarT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#crS')) carBuild(el, sq);
  const end = sq.st === 'end', n = sq.n || 0, names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' }, cols = carColors(RACE.a);
  const st = carStand(sq, RACE.a); CR.stand = st;
  carEvents(sq, 'seen', (sid, j, v) => {
    if (end || !cols[sid]) return; const c = cols[sid].col;
    if (v.ok && v.p > 1) { CR.g && CR.g.nitro(sid); carFeed(c, `🚀 نيترو: ${names(sid)}`) } else if (v.ok) { CR.g && CR.g.nitro(sid) } else { CR.g && CR.g.spin(sid); carFeed(c, `💥 انزلاق: ${names(sid)} +${CR_PEN}ث`); try { SFX.tone(160, 0, .3, .08, 'sawtooth') } catch (e) {} }
    if (j === n - 1 && !CR.fin.has(sid)) { CR.fin.add(sid); const pos = st.filter(x => x.fin).findIndex(x => x.sid === sid); carFeed(c, `🏁 ${names(sid)} يعبر خط النهاية`); carCom(`🏁 ${names(sid)} أنهى السباق${pos >= 0 ? ` · المركز ${pos + 1} حتى الآن` : ''}`); try { FX.cheer(1.4, .25) } catch (e) {} }
  });
  if (CR.g) { CR.g.sync(carList(sq, null)); CR.g.ranks(st.map(x => x.sid)) }
  if (!CR.tick) CR.tick = setInterval(() => { if (!CR.g || !RACE.sq || RACE.sq.vis !== 'car') { clearInterval(CR.tick); CR.tick = 0; return } CR.g.sync(carList(RACE.sq, null)) }, 1000);
  // timing tower
  const prev = CR.prev || {}; CR.prev = {}; st.forEach((x, i) => { CR.prev[x.sid] = i });
  const LP = carLaps(n), lead = st[0], lap = lead ? Math.min(LP, Math.floor(lead.d / Math.max(1, n) * LP) + 1) : 1;
  const tw = $('#crTower'); if (tw) tw.innerHTML = `<h4><span>🏁 الترتيب</span><span>${st.length} سيارة</span></h4>` + (st.length ? st.slice(0, 12).map((x, i) => `<div class="r${x.fin ? ' f' : ''}${prev[x.sid] != null && prev[x.sid] > i ? ' up' : ''}"><b>${i + 1}</b><i style="background:${cols[x.sid] ? cols[x.sid].col : '#999'}"></i><span>${esc(names(x.sid))}</span><em>${x.fin ? carTime(x.t) : `${x.d}/${n}`}${x.w ? ` +${x.w * CR_PEN}s` : ''}</em></div>`).join('') + (st.length > 12 ? `<div class="r"><b>…</b><i></i><span>و${st.length - 12} سيارات أخرى</span><em></em></div>` : '') : '<div class="r"><b></b><i></i><span>بانتظار ضغط الطلاب «ابدأ»</span><em></em></div>');
  const lp = $('#crLap'); if (lp) lp.innerHTML = end ? '🏁 انتهى السباق' : `اللفة ${lap} / ${LP}<small>${st.filter(x => x.fin).length ? `🏁 ${st.filter(x => x.fin).length} وصلوا` : ''}</small>`;
  $('#crAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#crAct').innerHTML = `<button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="crExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء السباق</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#crExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = () => carFinish(false);
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (!end) { const on = [...T.st.values()].filter(s => s && s.info && s.info.name && s.info.online).length; if (st.length && st.every(x => x.fin) && st.length >= on) setTimeout(() => { if (RACE.sq === sq && sq.st === 'run' && carStand(sq, RACE.a).every(x => x.fin)) carFinish(true) }, 4000) }
  else if (!el.querySelector('.tg-win')) setTimeout(() => {
    if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#crS')) return;
    const fin = carStand(sq, RACE.a), top = fin.slice(0, 3), rest = fin.slice(3, 10), ov = document.createElement('div'); ov.className = 'tg-win';
    const row = (x, i) => `<div><span>${medal(i)}</span><i class="dot" style="background:${(cols[x.sid] || {}).col || '#999'}"></i><b>${esc(names(x.sid))}</b><span class="pts">${x.fin ? '⏱️ ' + carTime(x.t) : `${x.d}/${n}`}${x.w ? ` <small>(+${x.w * CR_PEN}ث)</small>` : ''}</span></div>`;
    ov.innerHTML = `<div class="cup">🏆</div><h1>${top.length ? `${esc(names(top[0].sid))} يفوز بالسباق! 🏁` : 'انتهى السباق'}</h1><p style="margin:0;font-weight:700;opacity:.9">الترتيب بعد احتساب عقوبات الأخطاء (+${CR_PEN} ثوانٍ لكل خطأ)</p>
      ${fin.length ? `<div class="t5">${top.concat(rest).map((x, i) => row(x, i)).join('')}</div>` : ''}
      <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
    el.querySelector('#crS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
    ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
    setTimeout(() => { FX.fanfare(); SFX.applause(); confetti(); CR.g && CR.g.party() }, 300);
  }, 1500);
}
/* student: his own car, chase camera */
const carSlot = sq => sq.vis === 'car' && ((RACE.a || {})[S.sid] || {}).go ? '<div class="fbslot crslot"></div>' : '';
function carMount(el, sq) {
  const slot = el.querySelector('.crslot'); if (!slot) return;
  if (!CR.sh) { CR.sh = document.createElement('div'); CR.sh.className = 'fbstu crstu'; CR.sh.innerHTML = '<div class="cr-hud"><span class="p" id="crMeP"></span><span id="crMeQ"></span></div>' }
  slot.appendChild(CR.sh);
  if (CR.sid !== sq.id) { carStopS(); CR.sid = sq.id; loadThree().then(() => { if (CR.sid !== sq.id || CR.s) return; try { CR.s = carEngine(CR.sh, sq, { lite: true }); carStuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
  carStuSync(sq);
}
function carStuSync(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid), my = st[me];
  const p = CR.sh && CR.sh.querySelector('#crMeP'), q = CR.sh && CR.sh.querySelector('#crMeQ');
  if (p) p.textContent = me >= 0 ? `🏎️ المركز ${me + 1} / ${st.length}` : '🏎️';
  if (q) q.textContent = my ? (my.fin ? `🏁 ${carTime(my.t)}` : `القطاع ${Math.min(my.d + 1, sq.n)} / ${sq.n}${my.w ? ` · +${my.w * CR_PEN}ث` : ''}`) : '';
  if (!CR.s || CR.sid !== sq.id) return;
  carEvents(sq, 'sseen', (sid, j, v) => { if (sq.st === 'end') return; if (v.ok) CR.s.nitro(sid); else CR.s.spin(sid) });
  CR.s.sync(carList(sq, S.sid)); CR.s.ranks(st.map(x => x.sid));
  if (!CR.stick) CR.stick = setInterval(() => { if (!CR.s || !RACE.sq || RACE.sq.vis !== 'car') { clearInterval(CR.stick); CR.stick = 0; return } CR.s.sync(carList(RACE.sq, S.sid)) }, 1000);
}
function carTop(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid); carStuSync(sq);
  return `<span class="grow"></span>${me >= 0 ? `<span class="crpos">🏎️ ${me + 1}<small>/ ${st.length}</small></span>` : ''}`;
}
function carHello(sq) {
  return `<div class="crhi"><div class="car">🏎️</div><h1>سباق السيارات!</h1><ul><li>✅ كل إجابة صحيحة تقدّم سيارتك قطاعًا</li><li>🚀 الإجابة الصحيحة السريعة = نيترو</li><li>💥 الإجابة الخطأ = انزلاق و+${CR_PEN} ثوانٍ على وقتك</li><li>🏁 الفائز صاحب أقل وقت بعد العقوبات، فلا تتسرع!</li></ul></div>`;
}
function carEndHTML(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid), my = st[me];
  if (me < 0) return '<h1>🏁 انتهى السباق</h1>';
  if (me < 3) setTimeout(() => { try { confetti(); SFX.applause() } catch (e) {} }, 200);
  return `<h1>${medal(me)}</h1><p style="font-size:24px">🏁 مركزك في السباق ${me + 1} من ${st.length}</p><p>${my.fin ? `⏱️ وقتك ${carTime(my.t)}` : `أنهيت ${my.d} من ${sq.n} قطاعات`}${my.w ? ` · منها ${my.w * CR_PEN} ثوانٍ عقوبات` : ''}</p>`;
}
"""


import os
ENGINE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'car_engine.js'), encoding='utf-8').read().strip()


def apply(s, rep):
    global JS
    JS = JS.replace('/*__CAR_ENGINE__*/', ENGINE)
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # the button, next to the football one
    s = rep(s, '    <button class="btn" id="qFoot" title="مباراة كرة قدم: فريقان، والإجابات الصحيحة تصنع الهجمات والأهداف">⚽ <span>مباراة كرة قدم</span></button>\n',
            '    <button class="btn" id="qFoot" title="مباراة كرة قدم: فريقان، والإجابات الصحيحة تصنع الهجمات والأهداف">⚽ <span>مباراة كرة قدم</span></button>\n'
            '    <button class="btn" id="qCar" title="سباق سيارات: كل طالب يقود سيارته، الإجابة الصحيحة تقدّمه والخطأ يضيف ثوانٍ لوقته">🏎️ <span>سباق سيارات</span></button>\n')
    s = rep(s, "  $('#qFoot').onclick = () => startRace(null, 'foot');", "  $('#qFoot').onclick = () => startRace(null, 'foot');\n  $('#qCar').onclick = () => startRace(null, 'car');")
    s = rep(s, "mode: mode === 'foot' ? 'tug' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : null,",
            "mode: mode === 'foot' ? 'tug' : mode === 'car' ? 'race' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : mode === 'car' ? 'car' : null,")
    # teacher views
    s = rep(s, "  if (sq.mode === 'tug') return drawTugT(el);\n  if (FB.g) footStop(); el.classList.remove('tugon', 'fbon');",
            "  if (sq.mode === 'tug') { if (CR.g) carStop(); el.classList.remove('caron'); return drawTugT(el) }\n  if (sq.vis === 'car') return drawCarT(el);\n  if (FB.g) footStop(); if (CR.g) carStop(); el.classList.remove('tugon', 'fbon', 'caron');")
    s = rep(s, "function closeRace() {\n  footStop();", "function closeRace() {\n  footStop(); carStop(); carStopS();")
    # students
    s = rep(s, "  if (!sq || ROLE !== 's') { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); footStopS(); return }",
            "  if (!sq || ROLE !== 's') { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); footStopS(); carStopS(); return }")
    s = rep(s, "${mine.go && i < n && sq.st !== 'end' && sq.vis !== 'foot' ? ", "${mine.go && i < n && sq.st !== 'end' && sq.vis !== 'foot' && sq.vis !== 'car' ? ")
    s = rep(s, "${sq.mode === 'tug' ? tugTop(sq) : '<span class=\"grow\"></span>'}", "${sq.mode === 'tug' ? tugTop(sq) : sq.vis === 'car' ? carTop(sq) : '<span class=\"grow\"></span>'}")
    s = rep(s, "el.classList.toggle('fbs', sq.vis === 'foot') }", "el.classList.toggle('fbs', sq.vis === 'foot'); el.classList.toggle('crs', sq.vis === 'car') }")
    s = rep(s, "if (sq.vis === 'foot') queueMicrotask(() => footMount(el, sq));", "if (sq.vis === 'foot') queueMicrotask(() => footMount(el, sq)); if (sq.vis === 'car') queueMicrotask(() => carMount(el, sq));")
    s = rep(s, "${sq.mode === 'tug' ? tugHello(sq) : `<h1>🏁 استعد!</h1>", "${sq.mode === 'tug' ? tugHello(sq) : sq.vis === 'car' ? carHello(sq) : `<h1>🏁 استعد!</h1>")
    s = rep(s, "${sq.vis === 'foot' ? '' : `<p><b>🎮 اختر طريقة اللعب</b></p>${rgCards()}`}", "${sq.vis === 'foot' || sq.vis === 'car' ? '' : `<p><b>🎮 اختر طريقة اللعب</b></p>${rgCards()}`}")
    s = rep(s, "  if (RG.gid !== 'classic' && GMG[RG.gid] && sq.vis !== 'foot') return rgQuestion(", "  if (RG.gid !== 'classic' && GMG[RG.gid] && sq.vis !== 'foot' && sq.vis !== 'car') return rgQuestion(")
    s = s.replace("el.innerHTML = top + footSlot(sq) + ", "el.innerHTML = top + footSlot(sq) + carSlot(sq) + ")
    s = rep(s, "${key === 'end' ? `<h1>${medal(me)}</h1>", "${key === 'end' && sq.vis === 'car' ? carEndHTML(sq) : key === 'end' ? `<h1>${medal(me)}</h1>")
    s = rep(s, "if (key === 'end' && me >= 0 && me < 3 && sq.mode !== 'tug')", "if (key === 'end' && me >= 0 && me < 3 && sq.mode !== 'tug' && sq.vis !== 'car')")
    s = rep(s, "${fbv ? '⚽ تمريرة ناجحة!' : '✓ صح!'}", "${fbv ? '⚽ تمريرة ناجحة!' : RACE.sq && RACE.sq.vis === 'car' ? (v.p > 1 ? '🚀 نيترو!' : '🏎️ صح! تتقدّم') : '✓ صح!'}")
    s = rep(s, "(RACE.sq && RACE.sq.vis === 'foot' ? '❌ ضاعت الكرة' : '✗ خطأ')", "(RACE.sq && RACE.sq.vis === 'foot' ? '❌ ضاعت الكرة' : RACE.sq && RACE.sq.vis === 'car' ? `💥 انزلاق! +${CR_PEN} ثوانٍ` : '✗ خطأ')")
    s = rep(s, "${me >= 0 && mine.go ? `<span class=\"pill2\">${medal(me)} ${me + 1} من ${tot.length}</span>` : ''}</div>`;",
            "${me >= 0 && mine.go && sq.vis !== 'car' ? `<span class=\"pill2\">${medal(me)} ${me + 1} من ${tot.length}</span>` : ''}</div>`;")
    return s

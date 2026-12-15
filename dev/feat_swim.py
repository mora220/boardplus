"""Swimming race (🏊 سباق سباحة) — for the platform admin's account only (the button shows only when ME.admin).
Everyone races everyone (no teams): each student is a swimmer in his own lane of a 50 m pool. Right answers move him
forward, a quick right answer is a burst (bigger splashes, faster stroke), a wrong answer swallows water (he stops,
moves a little). Order: most right answers, then the quickest (same rule as the car race, carStand).
3D (three.js, dev/swim_engine.js): an indoor natatorium with shader water (waves, reflections of the roof lights,
wakes behind every swimmer), animated caustics on the tiled floor, lane ropes, backstroke flags, starting blocks with
lane numbers, touch pads that light up, a giant live results board, stands of fans; swimmers dive in when they press
«ابدأ», glide, then swim freestyle (arm recovery, body roll, breathing, flutter kick) with splashes and foam; a gold
leader line across the pool; floating name tags with the live position; medal places at the wall.
Sounds: real recordings, CC0 from Freesound (public/snd/sw_*.mp3, sources in public/snd/CREDITS.txt)."""

import os
ENGINE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'swim_engine.js'), encoding='utf-8').read().strip()

CSS = r"""
.sw-tags{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3}
.sw-tag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:5px;padding:3px 9px 3px 7px;border-radius:99px;background:rgba(5,15,35,.78);color:#fff;font:800 12.5px/1.2 var(--f-body,system-ui);white-space:nowrap;box-shadow:0 4px 12px -4px rgba(0,0,0,.5);backdrop-filter:blur(4px)}
.sw-tag i{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.7)}
.sw-tag b{color:#ffd54a;min-width:12px;text-align:center}
.sw-tag.me{background:#ffd54a;color:#0b1220}.sw-tag.me b{color:#0b1220}
.sw-title{position:absolute;top:12px;right:14px;z-index:4;display:flex;align-items:stretch;border-radius:12px;overflow:hidden;box-shadow:0 10px 26px -12px rgba(0,0,0,.6);font-family:var(--f-body,system-ui)}
.sw-title b{background:linear-gradient(135deg,#0ea5e9,#1d4ed8);color:#fff;padding:7px 14px;font-size:15px;font-weight:900}
.sw-title span{background:rgba(4,14,32,.85);color:#fff;padding:7px 12px;font:900 16px/1.3 ui-monospace,monospace;direction:ltr}
#raceS.sws{background:linear-gradient(180deg,#0b3b66,#0e6d96)}
"""

JS = r"""
/* ======================= swimming (admin only) ======================= */
const SW = { id: null, g: null, s: null, sid: null, seen: null, sseen: null, fin: new Set(), sh: null, party: null, sparty: null };
// the pool shows the ranking: distance = right answers; among equal right answers the quicker one is slightly ahead
function swList(sq, meSid) {
  const st = carStand(sq, RACE.a), ok = {}, off = {}, cnt = {}, done = {};
  st.forEach(x => { ok[x.sid] = x.ok; done[x.sid] = x.fin; off[x.sid] = cnt[x.ok] = (cnt[x.ok] || 0); cnt[x.ok]++ });
  // whoever has answered every question reaches the wall, even with mistakes; the order stays: most right answers, then the quickest
  return carList(sq, meSid).map(it => ({ ...it, prog: Math.max(0, (ok[it.sid] || 0) - .12 * (off[it.sid] || 0)), fin: !!done[it.sid] }));
}
function swStop() { if (SW.g) { try { SW.g.stop() } catch (e) {} SW.g = null } SW.id = null }
function swStopS() { if (SW.s) { try { SW.s.stop() } catch (e) {} } SW.s = null; SW.sid = null; SW.sseen = null; SW.sparty = null }
function swEvents(key, onEv) { const seen = SW[key], now = new Set(); SW[key] = now; for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; now.add(k); if (seen && !seen.has(k)) onEv(sid, +j, v) } }
function swCom(t) { const c = $('#swCom'); if (c) c.textContent = t }
function swFeed(hex, txt) { const f = $('#swFeed'); if (!f) return; const i = document.createElement('i'); i.style.setProperty('--c', hex); i.textContent = txt; f.prepend(i); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => i.remove(), 6500) }
function swBuild(el, sq) {
  swStop(); if (FB.g) footStop(); if (CR.g) carStop(); el.classList.add('tugon', 'fbon', 'caron'); el.dataset.tug = sq.id; SW.id = sq.id; SW.seen = null; SW.fin = new Set(); SW.prev = null;
  el.innerHTML = `<div class="tug fbw crw" id="swS"><div class="fb-load">🏊 يجهّز المسبح…</div><div class="sw-tags" id="swTags"></div>
    <div class="sw-title"><b>🏊 ٥٠ م حرة</b><span id="swClock">0:00</span></div>
    <div class="cr-tower" id="swTower"></div><div class="fb-side" id="swAct"></div><div class="fb-feed" id="swFeed"></div><div class="fb-com" id="swCom">السبّاحون على منصات البداية… اضغطوا «ابدأ» للقفز!</div></div><div class="an" id="swAn"></div>`;
  loadThree().then(() => {
    if (SW.id !== sq.id || !el.querySelector('#swS')) return;
    const nm = x => ((T.st.get(x) || {}).info || {}).name || '—';
    try { SW.g = swimEngine(el.querySelector('#swS'), sq, { onLead: sid => swCom(`🔥 ${nm(sid)} يتصدّر السباق!`), onTouch: (sid, p) => swCom(`🏁 ${nm(sid)} يلمس الحائط${p ? ` · المركز ${p}` : ''}`) }); el.querySelector('.fb-load').remove(); drawRaceT() }
    catch (e) { console.error(e); el.querySelector('.fb-load').textContent = 'تعذّر تشغيل المسبح ثلاثي الأبعاد على هذا الجهاز' }
  }).catch(() => { const l = el.querySelector('.fb-load'); if (l) l.textContent = 'تعذّر تحميل المسبح — تحقق من الإنترنت' });
}
function drawSwimT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#swS')) swBuild(el, sq);
  const end = sq.st === 'end', n = sq.n || 0, names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' }, cols = carColors(RACE.a), st = carStand(sq, RACE.a);
  swEvents('seen', (sid, j, v) => {
    if (end || !cols[sid]) return; const c = cols[sid].col;
    if (v.ok && v.p > 1) { SW.g && SW.g.boost(sid); swFeed(c, `⚡ انطلاقة سريعة: ${names(sid)}`) } else if (v.ok) { SW.g && SW.g.boost(sid) } else { SW.g && SW.g.slip(sid); swFeed(c, `💦 ${names(sid)} يبتلع الماء`) }
    if (j === n - 1 && !SW.fin.has(sid)) { SW.fin.add(sid); swFeed(c, `🏁 ${names(sid)} وصل الحائط`) }
  });
  if (SW.g) { SW.g.sync(swList(sq, null)); SW.g.ranks(st.map(x => x.sid)) }
  const prev = SW.prev || {}; SW.prev = {}; st.forEach((x, i) => { SW.prev[x.sid] = i });
  const tw = $('#swTower'); if (tw) tw.innerHTML = `<h4><span>🏊 الترتيب</span><span>${st.length} سبّاح</span></h4>` + (st.length ? st.slice(0, 12).map((x, i) => `<div class="r${x.fin ? ' f' : ''}${prev[x.sid] != null && prev[x.sid] > i ? ' up' : ''}"><b>${end && i < 3 ? medal(i) : i + 1}</b><i style="background:${cols[x.sid] ? cols[x.sid].col : '#999'}"></i><span data-kid="${x.sid}">${esc(names(x.sid))}</span><em>✓${x.ok}/${n}${x.fin ? ' · ' + carTime(x.t) : ''}</em></div>`).join('') + (st.length > 12 ? `<div class="r"><b>…</b><i></i><span>و${st.length - 12} سبّاحين آخرين</span><em></em></div>` : '') : '<div class="r"><b></b><i></i><span>بانتظار ضغط الطلاب «ابدأ»</span><em></em></div>');
  $('#swAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#swAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button><button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="swExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء السباق</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#swExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = () => carFinish(false);
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (!end) { const on = [...T.st.values()].filter(s => s && s.info && s.info.name && s.info.online).length; if (st.length && st.every(x => x.fin) && st.length >= on) setTimeout(() => { if (RACE.sq === sq && sq.st === 'run' && carStand(sq, RACE.a).every(x => x.fin)) carFinish(true) }, 5000) }
  else if (!el.querySelector('.tg-win') && SW.party !== sq.id) { SW.party = sq.id; SW.g && SW.g.party(carStand(sq, RACE.a).slice(0, 3).map(x => x.sid)); swCom('🏆 منصة التتويج'); setTimeout(() => {
    if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#swS')) return;
    const fin = carStand(sq, RACE.a), ov = document.createElement('div'); ov.className = 'tg-win';
    const row = (x, i) => `<div><span>${medal(i)}</span><i class="dot" style="background:${(cols[x.sid] || {}).col || '#999'}"></i><b data-kid="${x.sid}">${esc(names(x.sid))}</b><span class="pts">✓ ${x.ok}/${n} · ⏱️ ${carTime(x.t)}</span></div>`;
    ov.innerHTML = `<div class="cup">🏆</div><h1>${fin.length ? `${esc(names(fin[0].sid))} بطل السباحة! 🏊` : 'انتهى السباق'}</h1><p style="margin:0;font-weight:700;opacity:.9">الترتيب: الأكثر إجابات صحيحة، ثم الأسرع</p>
      ${fin.length ? `<div class="t5">${fin.slice(0, 10).map((x, i) => row(x, i)).join('')}</div>` : ''}
      <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
    el.querySelector('#swS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
    ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
    setTimeout(() => { FX.fanfare(); confetti() }, 300);
  }, 11000) }
}
/* student: his swimmer, a camera beside his lane */
const swSlot = sq => sq.vis === 'swim' && ((RACE.a || {})[S.sid] || {}).go ? '<div class="fbslot crslot swslot"></div>' : '';
function swMount(el, sq) {
  const slot = el.querySelector('.swslot'); if (!slot) return;
  if (!SW.sh) { SW.sh = document.createElement('div'); SW.sh.className = 'fbstu crstu'; SW.sh.innerHTML = '<div class="sw-tags" id="swTags"></div><div class="cr-hud"><span class="p" id="swMeP"></span><span id="swMeQ"></span></div>' }
  slot.appendChild(SW.sh);
  if (SW.sid !== sq.id) { swStopS(); SW.sid = sq.id; loadThree().then(() => { if (SW.sid !== sq.id || SW.s) return; try { SW.s = swimEngine(SW.sh, sq, { lite: true }); swStuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
  swStuSync(sq);
}
function swStuSync(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid), my = st[me];
  const p = SW.sh && SW.sh.querySelector('#swMeP'), q = SW.sh && SW.sh.querySelector('#swMeQ');
  if (p) p.textContent = me >= 0 ? `🏊 المركز ${me + 1} / ${st.length}` : '🏊';
  if (q) q.textContent = my ? (my.fin ? `🏁 ${carTime(my.t)}` : `✓ ${my.ok} · السؤال ${Math.min(my.d + 1, sq.n)} / ${sq.n}`) : '';
  if (!SW.s || SW.sid !== sq.id) return;
  swEvents('sseen', (sid, j, v) => { if (sq.st === 'end') return; if (v.ok) SW.s.boost(sid); else SW.s.slip(sid) });
  SW.s.sync(swList(sq, S.sid)); SW.s.ranks(st.map(x => x.sid)); if (sq.st === 'end' && !SW.sparty) { SW.sparty = sq.id; SW.s.party(st.slice(0, 3).map(x => x.sid)) }
}
function swTop(sq) { const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid); swStuSync(sq); return `<span class="grow"></span>${me >= 0 ? `<span class="crpos">🏊 ${me + 1}<small>/ ${st.length}</small></span>` : ''}` }
function swHello() { return `<div class="crhi"><div class="car">🏊</div><h1>سباق السباحة!</h1><ul><li>🏁 اضغط «ابدأ» لتقفز في الماء</li><li>✅ كل إجابة صحيحة تدفعك للأمام</li><li>⚡ الإجابة الصحيحة السريعة = انطلاقة قوية</li><li>💦 الإجابة الخطأ = تبتلع الماء وتتأخر</li><li>🏆 الأول: الأكثر إجابات صحيحة، ولو تساووا فالأسرع</li></ul></div>` }
function swEndHTML(sq) {
  const st = carStand(sq, RACE.a), me = st.findIndex(x => x.sid === S.sid), my = st[me]; if (me < 0) return '<h1>🏁 انتهى السباق</h1>';
  if (me < 3) setTimeout(() => { try { confetti(); SFX.applause() } catch (e) {} }, 200);
  return `<h1>${medal(me)}</h1><p style="font-size:24px">🏊 مركزك في السباق ${me + 1} من ${st.length}</p><p>✓ ${my.ok} من ${sq.n} إجابات صحيحة · ⏱️ ${carTime(my.t)}</p>`;
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", (JS + ENGINE).strip() + "\n\n/* ======================= STUDENT ======================= */")
    # the button: only for the platform admin
    s = rep(s, '    <button class="btn" id="qBask" ', '    <button class="btn" id="qSwim" hidden title="سباق سباحة (للمدير فقط): الكل ضد الكل، الأكثر إجابات صحيحة ثم الأسرع">🏊 <span>سباق سباحة</span></button>\n    <button class="btn" id="qBask" ')
    s = rep(s, "  $('#qBask').onclick = () => startRace(null, 'bask');", "  $('#qBask').onclick = () => startRace(null, 'bask');\n  $('#qSwim').onclick = () => { if (ME.admin) startRace(null, 'swim') };\n  setInterval(() => { const b = $('#qSwim'); if (b) b.hidden = !(ME && ME.admin) }, 1500);")
    s = rep(s, "mode === 'car' ? 'race' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : mode === 'car' ? 'car' :", "mode === 'car' || mode === 'swim' ? 'race' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : mode === 'car' ? 'car' : mode === 'swim' ? 'swim' :")
    # teacher
    s = rep(s, "  if (sq.vis === 'car') return drawCarT(el);\n", "  if (sq.vis === 'car') { swStop(); return drawCarT(el) }\n  if (sq.vis === 'swim') { if (CR.g) carStop(); return drawSwimT(el) }\n  swStop();\n")
    s = rep(s, "function closeRace() {\n  footStop(); carStop(); carStopS();", "function closeRace() {\n  footStop(); carStop(); carStopS(); swStop(); swStopS();")
    # students
    s = rep(s, "footStopS(); carStopS(); bbStopS(); return }", "footStopS(); carStopS(); bbStopS(); swStopS(); return }")
    s = rep(s, "sq.vis !== 'foot' && sq.vis !== 'car' && sq.vis !== 'bask' ? `<button", "sq.vis !== 'foot' && sq.vis !== 'car' && sq.vis !== 'bask' && sq.vis !== 'swim' ? `<button")
    s = rep(s, ": sq.vis === 'car' ? carTop(sq) : '<span class=\"grow\"></span>'}", ": sq.vis === 'car' ? carTop(sq) : sq.vis === 'swim' ? swTop(sq) : '<span class=\"grow\"></span>'}")
    s = rep(s, "el.classList.toggle('bks', sq.vis === 'bask') }", "el.classList.toggle('bks', sq.vis === 'bask'); el.classList.toggle('sws', sq.vis === 'swim') }")
    s = rep(s, "if (sq.vis === 'bask') queueMicrotask(() => bbMount(el, sq));", "if (sq.vis === 'bask') queueMicrotask(() => bbMount(el, sq)); if (sq.vis === 'swim') queueMicrotask(() => swMount(el, sq));")
    s = rep(s, ": sq.vis === 'car' ? carHello(sq) : `<h1>🏁 استعد!</h1>", ": sq.vis === 'car' ? carHello(sq) : sq.vis === 'swim' ? swHello(sq) : `<h1>🏁 استعد!</h1>")
    s = rep(s, "${sq.vis === 'foot' || sq.vis === 'car' || sq.vis === 'bask' ? '' : `<p><b>🎮 اختر طريقة اللعب", "${sq.vis === 'foot' || sq.vis === 'car' || sq.vis === 'bask' || sq.vis === 'swim' ? '' : `<p><b>🎮 اختر طريقة اللعب")
    s = rep(s, "sq.vis !== 'foot' && sq.vis !== 'car' && sq.vis !== 'bask') return rgQuestion(", "sq.vis !== 'foot' && sq.vis !== 'car' && sq.vis !== 'bask' && sq.vis !== 'swim') return rgQuestion(")
    assert s.count("el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + ") == 2
    s = s.replace("el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + ", "el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + swSlot(sq) + ")
    s = rep(s, "${key === 'end' && sq.vis === 'car' ? carEndHTML(sq) :", "${key === 'end' && sq.vis === 'swim' ? swEndHTML(sq) : key === 'end' && sq.vis === 'car' ? carEndHTML(sq) :")
    s = rep(s, "sq.mode !== 'tug' && sq.vis !== 'car')", "sq.mode !== 'tug' && sq.vis !== 'car' && sq.vis !== 'swim')")
    s = rep(s, ": RACE.sq && RACE.sq.vis === 'car' ? (v.p > 1 ? '🚀 نيترو!' : '🏎️ صح! تتقدّم') :", ": RACE.sq && RACE.sq.vis === 'car' ? (v.p > 1 ? '🚀 نيترو!' : '🏎️ صح! تتقدّم') : RACE.sq && RACE.sq.vis === 'swim' ? (v.p > 1 ? '⚡ انطلاقة قوية!' : '🏊 صح! تتقدّم') :")
    s = rep(s, ": RACE.sq && RACE.sq.vis === 'car' ? '💥 انزلاق!' :", ": RACE.sq && RACE.sq.vis === 'car' ? '💥 انزلاق!' : RACE.sq && RACE.sq.vis === 'swim' ? '💦 ابتلعت الماء!' :")
    s = rep(s, "mine.go && sq.vis !== 'car' ? `<span class=\"pill2\">", "mine.go && sq.vis !== 'car' && sq.vis !== 'swim' ? `<span class=\"pill2\">")
    return s

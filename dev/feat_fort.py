"""تحدي الجزيرة (🏝️ Island Challenge; the teacher asked for an educational name, not «معركة») — a Fortnite-style team game, admin account only (Dec 2026).
Two teams (the usual tug teams) roam a tropical island in 3D (dev/fort_engine.js): trees, palms, rocks, crates, a fort
for each team and a tower in the middle. Every right answer = one of your team's players aims at the nearest rival and
tags him with a paint ball (a fast right answer = two balls, 2 points); the tagged player staggers and keeps playing,
with a part of him now splashed in the other team's colour (more hits, more paint). The violet storm closes in as the questions go by, pulling everyone to the middle.
Score = tags; the team with more tags wins (equal = draw). Real CC0 sounds (public/snd/ft_*.mp3): battle music, storm wind,
blaster shots, paint splats, pops, a victory fanfare. Students see the same island, lighter, above their questions."""
import os
HERE = os.path.dirname(__file__)
ENGINE = open(os.path.join(HERE, 'fort_engine.js'), encoding='utf-8').read()
_b = open(os.path.join(HERE, 'bask_engine.js'), encoding='utf-8').read()
PEOPLE = _b[_b.index('  /* ---------- people ---------- */'):_b.index('  const P = []; const homeX')]
ENGINE = ENGINE.replace('  /*PEOPLE*/\n', PEOPLE)

JS = r"""
/* ======================= island battle (admin only) ======================= */
const FT = { id: null, g: null, seen: null, asg: new Set(), s: null, sid: null, sh: null, sseen: null };
function ftPts(sq, a) {   // every right answer = a tag for the team (a fast one = a double tag); ev['sid:j'] = { pts }
  const team = sq.team || {}, out = { r: 0, b: 0, ev: {}, per: {} };
  for (const [sid, m] of Object.entries(a || {})) { const t = team[sid]; if (t !== 'r' && t !== 'b') continue; let k = 0;
    for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const p = v.ok ? (v.p > 1 ? 2 : 1) : 0; out[t] += p; k += p; out.ev[sid + ':' + j] = { pts: p } }
    out.per[sid] = k }
  return out;
}
function ftWin(sq) { const p = ftPts(sq, RACE.a); return p.r === p.b ? 'd' : p.r > p.b ? 'r' : 'b' }
function ftStop() { if (FT.g) { try { FT.g.stop() } catch (e) {} FT.g = null } FT.id = null }
async function ftFinish(auto) {
  const sq = RACE.sq; if (!sq || sq.st !== 'run') return;
  if (!auto && !(await ask('إنهاء التحدي؟', 'ينتهي التحدي بالنتيجة الحالية، وتُضاف نقاط كل طالب إلى لوحة الصدارة.', 'إنهاء'))) return;
  if (RACE.sq === sq && sq.st === 'run') tugFinish(ftWin(sq), true);
}
function ftFeed(t, txt) { const f = $('#ftFeed'); if (!f) return; const i = document.createElement('i'); i.style.setProperty('--c', TEAMS[t].c); i.textContent = txt; f.prepend(i); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => i.remove(), 6000) }
function ftBuild(el, sq) {
  ftStop(); bbStop(); footStop(); el.classList.add('tugon', 'fbon'); el.dataset.tug = sq.id; FT.id = sq.id; TUG.ending = false; FT.seen = null; FT.asg.clear();
  el.innerHTML = `<div class="tug fbw" id="ftS"><div class="fb-load">🏝️ تجهيز الجزيرة…</div>
    <div class="fb-bug"><span class="tm r">${TEAMS.r.e} ${TEAMS.r.n}</span><span class="sc" id="ftSc"><b>0</b><i>-</i><b>0</b></span><span class="tm b">${TEAMS.b.n} ${TEAMS.b.e}</span><span class="ck" id="ftCk">🌀 العاصفة</span></div>
    <div class="fb-side" id="tgAct"></div><div class="fb-feed" id="ftFeed"></div><div class="fb-com" id="ftCom">🏝️ التحدي بدأ! كل إجابة صحيحة = كرة ألوان على الفريق الآخر</div><div class="fb-stat" id="ftStat"></div><div id="tgFx"></div></div><div class="an" id="tgAn"></div>`;
  loadThree().then(() => {
    if (FT.id !== sq.id || !el.querySelector('#ftS')) return;
    try { FT.g = ftEngine(el.querySelector('#ftS'), sq); el.querySelector('.fb-load').remove(); drawRaceT() }
    catch (e) { console.error(e); el.querySelector('.fb-load').textContent = 'تعذّر تشغيل الجزيرة ثلاثية الأبعاد على هذا الجهاز' }
  }).catch(() => { const l = el.querySelector('.fb-load'); if (l) l.textContent = 'تعذّر تحميل الجزيرة — تحقق من الإنترنت' });
}
function drawFortT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#ftS')) ftBuild(el, sq);
  const st = tugState(sq, RACE.a), team = sq.team || {}, end = sq.st === 'end', names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' };
  if (!end) { const cnt = { r: st.S.r.sz, b: st.S.b.sz }; for (const sid of T.st.keys()) { const s = T.st.get(sid); if (!team[sid] && s && s.info && s.info.name && !FT.asg.has(sid)) { const t = cnt.r <= cnt.b ? 'r' : 'b'; cnt[t]++; FT.asg.add(sid); DB.set(`sessions/${T.code}/sq/team/${sid}`, t) } } }
  const pts = ftPts(sq, RACE.a), seen = FT.seen; FT.seen = new Set(); let done = 0;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) {
    const k = sid + ':' + j; FT.seen.add(k); done++;
    if (seen && !seen.has(k) && team[sid] && !end) { const e = pts.ev[k]; if (e && e.pts > 0) { ftFeed(team[sid], `${e.pts > 1 ? '⚡ كرتين' : '🎯'} ${names(sid)}`); FT.g && FT.g.event(team[sid], e.pts, names(sid)); const c = $('#ftCom'); if (c) c.textContent = `${names(sid)} لوّن لاعب من ${TEAMS[team[sid] === 'r' ? 'b' : 'r'].n}! ${e.pts > 1 ? '⚡ ضربة مزدوجة' : '🎯'}` } }
  }
  const total = Math.max(1, (st.S.r.sz + st.S.b.sz) * (sq.n || 1)), k = Math.min(1, done / total);
  { const s = $('#ftSc'); if (s) s.innerHTML = `<b>${pts.r}</b><i>-</i><b>${pts.b}</b>`; const c = $('#ftCk'); if (c) c.textContent = `🌀 ${Math.round(k * 100)}%` }
  if (FT.g) { FT.g.clock(k); if (end) { const g0 = FT.g, fin = () => { if (FT.g !== g0 || g0.done()) return; g0.final(sq.win || ftWin(sq)); setTimeout(fin, 500) }; fin() } }
  const sc = $('#ftStat'); if (sc) sc.innerHTML = `<span style="color:#ffb3b9">🎯 ${pts.r}</span><span style="color:#a9c6ff">🎯 ${pts.b}</span><span>👥 ${st.S.r.sz} × ${st.S.b.sz}</span>`;
  $('#tgAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#tgAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button><button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="fbExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء التحدي</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#fbExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = () => ftFinish(false);
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (!end) { if (st.all) setTimeout(() => { if (RACE.sq === sq && sq.st === 'run' && tugState(sq, RACE.a).all) ftFinish(true) }, 2500) }
  else if (!el.querySelector('.tg-win')) {
    const t0 = Date.now(), show = () => {
      if (FT.g && !FT.g.done() && Date.now() - t0 < 15000) return setTimeout(show, 600);
      if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#ftS')) return;
      const tot = raceTotals(RACE.a), t5 = denseRank(tot.filter(x => x.pts > 0).map(x => ({ ...x, t: x.pts }))).filter(x => x.pl <= 5), w = sq.win || ftWin(sq), g = ftPts(sq, RACE.a);
      const ov = document.createElement('div'); ov.className = 'tg-win';
      ov.innerHTML = `<div class="cup">${w === 'd' ? '🤝' : '🏆'}</div><h1 class="${w}">${w === 'd' ? 'تعادل! الفريقان أبطال الجزيرة' : `النصر لـ${TEAMS[w].n}! ${TEAMS[w].e}`}</h1>
        <div class="sc" style="color:#141a33;direction:ltr;font-weight:900">🎯 ${TEAMS.r.e} ${g.r} - ${g.b} ${TEAMS.b.e}</div>
        ${t5.length ? `<div class="t5">${t5.map(x => `<div><span>${medal(x.pl - 1)}</span><i class="dot" style="background:${(TEAMS[team[x.sid]] || {}).c || '#999'}"></i><b data-kid="${x.sid}">${esc(names(x.sid))}</b><span class="pts">${x.pts.toLocaleString()}</span></div>`).join('')}</div>` : ''}
        <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
      el.querySelector('#ftS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
      ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
      setTimeout(() => confetti(), 300);
    }; setTimeout(show, 4200);
  }
}
/* the student: the same island live on his phone, lighter */
function ftStopS() { if (FT.s) { try { FT.s.stop() } catch (e) {} } FT.s = null; FT.sid = null; FT.sseen = null }
function ftMount(el, sq) {
  const slot = el.querySelector('.bkslot'), tm = (sq.team || {})[S.sid]; if (!slot || !tm) return;
  if (!FT.sh) { FT.sh = document.createElement('div'); FT.sh.className = 'bkstu' }
  slot.appendChild(FT.sh);
  if (FT.sid !== sq.id) { ftStopS(); FT.sid = sq.id; loadThree().then(() => { if (FT.sid !== sq.id || FT.s) return; try { FT.s = ftEngine(FT.sh, sq, { lite: true }); ftStuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
}
const ftSlot = sq => sq.vis === 'fort' && (sq.team || {})[S.sid] ? '<div class="bkslot"></div>' : '';
function ftStuSync(sq) {
  if (!FT.s || FT.sid !== sq.id) return; const team = sq.team || {}, seen = FT.sseen, pts = ftPts(sq, RACE.a); FT.sseen = new Set(); let done = 0;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; FT.sseen.add(k); done++; if (seen && !seen.has(k) && team[sid] && sq.st !== 'end') { const e = pts.ev[k]; if (e && e.pts > 0) FT.s.event(team[sid], e.pts, sid === S.sid ? (S.name || 'أنت') : '') } }
  const st = tugState(sq, RACE.a); FT.s.clock(Math.min(1, done / Math.max(1, (st.S.r.sz + st.S.b.sz) * (sq.n || 1)))); if (sq.st === 'end') FT.s.final(sq.win || 'd');
}
function ftOkTxt() { const v = ((RACE.a || {})[S.sid] || {}), js = Object.keys(v).filter(j => /^\d+$/.test(j)).map(Number), j = js.length ? Math.max(...js) : -1; return v[j] && v[j].p > 1 ? '⚡ كرتين! لوّنت لاعبَين' : '🎯 أصبت! لوّنت لاعب من الفريق الآخر' }
function ftTop(sq) {
  const tm = (sq.team || {})[S.sid], g = ftPts(sq, RACE.a); ftStuSync(sq);
  return `<span class="pill2 tgp ${tm || ''}">${tm ? TEAMS[tm].e + ' <span class="rgn">' + TEAMS[tm].n + '</span>' : '⏳'}</span><span class="fbsb"><i class="r">${g.r}</i><i class="b">${g.b}</i></span><span class="pill2" title="إصاباتك">🎯 ${g.per[S.sid] || 0}</span>`;
}
function ftHello(sq) {
  const tm = (sq.team || {})[S.sid];
  return `<div class="tghi"><h1>🏝️ تحدي الجزيرة!</h1>${tm ? `<div class="tm ${tm}">أنت مع ${TEAMS[tm].n} ${TEAMS[tm].e}</div><p>كل لاعب معاه مسدس ألوان 🔫🎨<br>كل إجابة صحيحة = كرة ألوان من فريقك على أقرب لاعب من الفريق الآخر 🎯<br>الإجابة الصحيحة السريعة = كرتين ⚡<br>العاصفة 🌀 بتقفل على الجزيرة مع كل سؤال<br>الفريق اللي يلوّن أكتر يفوز!</p>` : '<div class="tm x">⏳ ثواني ونحطك في فريق…</div>'}</div>`;
}
function ftResult(sq) {
  const tm = (sq.team || {})[S.sid], w = sq.win; if (!w) return ''; const g = ftPts(sq, RACE.a);
  if (w === 'd') return `<p class="tgres">🤝 تعادل ${g.r} - ${g.b}! الفريقان أبطال الجزيرة</p>`;
  if (tm === w) { setTimeout(() => { confetti(); FX.fanfare() }, 200); return `<p class="tgres">🏆 النصر لفريقك ${g.r} - ${g.b}! ${TEAMS[w].e}</p>` }
  return `<p class="tgres">🏝️ فاز ${TEAMS[w].n} ${g.r} - ${g.b} هالمرة</p><p>التحدي الجاي لفريقك!</p>`;
}
"""


def apply(s, rep):
    s = rep(s, "/* ======================= STUDENT ======================= */", (JS + ENGINE).strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, '🏊 <span>سباق سباحة</span></button>\n',
            '🏊 <span>سباق سباحة</span></button>\n    <button class="btn" id="qFort" hidden title="تحدي الجزيرة (للمدير فقط): فريقان يتسابقان على جزيرة، كل إجابة صحيحة = كرة ألوان تلوّن لاعب من الفريق الآخر">🏝️ <span>تحدي الجزيرة</span></button>\n')
    s = rep(s, "  $('#qSwim').onclick = () => { if (ME.admin) startRace(null, 'swim') };",
            "  $('#qSwim').onclick = () => { if (ME.admin) startRace(null, 'swim') };\n  $('#qFort').onclick = () => { if (ME.admin) startRace(null, 'fort') };\n  setInterval(() => { const b = $('#qFort'); if (b) b.hidden = !(ME && ME.admin) }, 1500);")
    s = rep(s, "mode: mode === 'foot' || mode === 'bask' ? 'tug'", "mode: mode === 'foot' || mode === 'bask' || mode === 'fort' ? 'tug'")
    s = rep(s, "mode === 'bask' ? 'bask' : null, team: mode === 'tug' || mode === 'foot' || mode === 'bask' ? tugSplit() : null",
            "mode === 'bask' ? 'bask' : mode === 'fort' ? 'fort' : null, team: mode === 'tug' || mode === 'foot' || mode === 'bask' || mode === 'fort' ? tugSplit() : null")
    s = rep(s, "  const sq = RACE.sq; if (sq.vis) tg3Stop(); if (sq.vis === 'bask') return drawBaskT(el);",
            "  const sq = RACE.sq; if (sq.vis) tg3Stop(); if (sq.vis === 'fort') return drawFortT(el); if (FT.g) ftStop(); if (sq.vis === 'bask') return drawBaskT(el);")
    s = rep(s, "if (FB.g) footStop(); if (CR.g) carStop(); bbStop(); tg3Stop();", "if (FB.g) footStop(); if (CR.g) carStop(); bbStop(); tg3Stop(); ftStop();")
    s = rep(s, "function closeRace() {\n  tg3Stop(); tg3StopS();", "function closeRace() {\n  ftStop(); ftStopS(); tg3Stop(); tg3StopS();")
    s = rep(s, "footStopS(); carStopS(); bbStopS(); swStopS(); tg3StopS(); return }", "footStopS(); carStopS(); bbStopS(); swStopS(); tg3StopS(); ftStopS(); return }")
    s = rep(s, "function tugTop(sq) {\n", "function tugTop(sq) {\n  if (sq.vis === 'fort') return ftTop(sq);\n")
    s = rep(s, "function tugHello(sq) {\n", "function tugHello(sq) {\n  if (sq.vis === 'fort') return ftHello(sq);\n")
    s = rep(s, "function tugResult(sq) {\n", "function tugResult(sq) {\n  if (sq.vis === 'fort') return ftResult(sq);\n")
    s = rep(s, "sq.vis !== 'bask' && sq.vis !== 'swim' ? `<button type=\"button\" class=\"pill2 rgsw\"", "sq.vis !== 'bask' && sq.vis !== 'swim' && sq.vis !== 'fort' ? `<button type=\"button\" class=\"pill2 rgsw\"")
    s = rep(s, "sq.vis === 'bask' || sq.vis === 'swim' ? '' : `<p><b>🎮 اختر طريقة اللعب", "sq.vis === 'bask' || sq.vis === 'swim' || sq.vis === 'fort' ? '' : `<p><b>🎮 اختر طريقة اللعب")
    n = s.count("el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + tgSlot(sq) + swSlot(sq) + ")
    assert n == 2, n
    s = s.replace("el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + tgSlot(sq) + swSlot(sq) + ", "el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + tgSlot(sq) + swSlot(sq) + ftSlot(sq) + ")
    s = rep(s, "if (sq.vis === 'swim') queueMicrotask(() => swMount(el, sq));", "if (sq.vis === 'swim') queueMicrotask(() => swMount(el, sq)); if (sq.vis === 'fort') queueMicrotask(() => ftMount(el, sq));")
    s = rep(s, "el.classList.toggle('bks', sq.vis === 'bask');", "el.classList.toggle('bks', sq.vis === 'bask' || sq.vis === 'fort');")
    s = rep(s, "sq.vis !== 'bask' && sq.vis !== 'swim') return rgQuestion(", "sq.vis !== 'bask' && sq.vis !== 'swim' && sq.vis !== 'fort') return rgQuestion(")
    s = rep(s, "${RACE.sq && RACE.sq.vis === 'bask' ? bbOkTxt() :", "${RACE.sq && RACE.sq.vis === 'fort' ? ftOkTxt() : RACE.sq && RACE.sq.vis === 'bask' ? bbOkTxt() :")
    s = rep(s, "(RACE.sq && RACE.sq.vis === 'bask' ? '❌ الرمية ضاعت' :", "(RACE.sq && RACE.sq.vis === 'fort' ? '❌ الكرة طاشت' : RACE.sq && RACE.sq.vis === 'bask' ? '❌ الرمية ضاعت' :")
    return s

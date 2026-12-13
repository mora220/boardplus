"""Basketball game (🏀 مباراة كرة سلة), a team mode beside شد الحبل and the football match.
The class is split into two teams exactly like the football match (same answering, same personal points for the
leaderboard, same analysis), and the teacher's screen shows a live 3D game (three.js, engine in dev/bask_engine.js):
an indoor arena with a maple court and FIBA lines, painted keys in the team colours, glass backboards, rims, nets
that swish, shot clocks, a lit bowl of fans, LED ribbons, a scorer's table, two referees and ten players.
Scoring, by the rules of the game:
  * every 3 answers from a team make one shot, scored (2 points) when at least 2 of the 3 are right; the shooter is,
    in turn, the team's most accurate and its fastest student;
  * three correct answers in a row, each answered inside the first quarter of its time, make the third one a
    three-pointer (3 points), then the count starts again;
  * a wrong answer (or no answer) is a missed shot: the ball hits the rim and the other team takes the rebound.
The team with more points when everyone has finished (or when the teacher ends it) wins. The clock shows the four
quarters by how far the class is through the questions.
All sounds are new, real recordings cut from CC0 Freesound clips (public/snd/bb_*.mp3, sources in public/snd/CREDITS.txt):
an NBA arena crowd, dribbles, the swish, the rim, sneaker squeaks, the buzzer, the cheer and a horn for the three-pointer.
The game's sound button sets their level too."""

import os
ENGINE = open(os.path.join(os.path.dirname(__file__), 'bask_engine.js'), encoding='utf-8').read()

CSS = r"""
#raceS.bks{background:linear-gradient(90deg,rgba(0,0,0,.05) 0 1px,transparent 1px) 0 0/22px 100%,linear-gradient(#d9a066,#c98a4d)}
#raceS .bkslot{flex:0 0 34vh;min-height:150px;position:relative;margin:4px 10px 6px;border-radius:16px;overflow:hidden;box-shadow:0 8px 20px -8px rgba(0,0,0,.5);background:#07090f}
.bkstu{position:absolute;inset:0}.bkstu canvas{display:block;width:100%!important;height:100%!important}
.bkstu .fb-ban b{font-size:40px;-webkit-text-stroke:2px var(--c)}.bkstu .fb-ban small{font-size:17px}
.fb-bug .ck.bk{min-width:118px;color:#ffd23f;direction:rtl}
.tgm.bkm{background:linear-gradient(90deg,#c98a4d,#e0aa70)!important}
"""

JS = r"""
/* ======================= basketball (three.js) ======================= */
const BK = { id: null, g: null, seen: null, asg: new Set(), s: null, sid: null, sh: null, sseen: null };
function bbPts(sq, a) {
  // every 3 answers from a team = one shot on the basket, made when at least 2 of the 3 are right (2 points);
  // the shot goes, in turn, to the team's most accurate and fastest students; a student's third quick right answer
  // in a row is his own three-pointer (3 points). ev['sid:j'] = { pts: -1 waiting | 0 miss | 2 | 3, by: shooter }
  const team = sq.team || {}, out = { r: 0, b: 0, per: {}, ev: {} }, all = [];
  for (const [sid, t] of Object.entries(team)) {
    const m = (a || {})[sid] || {}; out.per[sid] = {}; let run = 0;
    for (let j = 0; j < (sq.n || 0); j++) { const v = m[j]; if (!v) continue; let three = false; if (v.ok) { run = v.p > 1 ? run + 1 : 0; if (run >= 3) { three = true; run = 0 } } else run = 0; out.per[sid][j] = three ? 3 : 0; all.push({ sid, t, j, v, three }) }
  }
  all.sort((x, y) => (x.v.at || 0) - (y.v.at || 0));
  const S = { r: { g: [], n: 0, acc: {} }, b: { g: [], n: 0, acc: {} } };
  for (const e of all) {
    const st = S[e.t]; if (!st) continue; const k = e.sid + ':' + e.j, me = st.acc[e.sid] || (st.acc[e.sid] = { ok: 0, n: 0, dt: 0 });
    me.n++; if (e.v.ok) { me.ok++; me.dt += +e.v.dt || 0 }
    if (e.three) { out[e.t] += 3; out.ev[k] = { pts: 3, by: e.sid }; continue }
    st.g.push(e); if (st.g.length < 3) { out.ev[k] = { pts: -1, by: e.sid }; continue }
    const made = st.g.filter(x => x.v.ok).length >= 2; st.g = []; st.n++;
    const ids = Object.keys(st.acc), avg = id => st.acc[id].ok ? st.acc[id].dt / st.acc[id].ok : 1e9;
    const accu = ids.slice().sort((x, y) => (st.acc[y].ok / st.acc[y].n) - (st.acc[x].ok / st.acc[x].n) || st.acc[y].ok - st.acc[x].ok || avg(x) - avg(y))[0];
    const fast = ids.filter(id => st.acc[id].ok).sort((x, y) => avg(x) - avg(y))[0] || accu;
    if (made) out[e.t] += 2; out.ev[k] = { pts: made ? 2 : 0, by: st.n % 2 ? accu : fast };
  }
  return out;
}
function bbWin(sq) { const p = bbPts(sq, RACE.a); return p.r === p.b ? 'd' : p.r > p.b ? 'r' : 'b' }
function bbStop() { if (BK.g) { try { BK.g.stop() } catch (e) {} BK.g = null } BK.id = null }
async function bbFinish(auto) {
  const sq = RACE.sq; if (!sq || sq.st !== 'run') return;
  if (!auto && !(await ask('إنهاء المباراة؟', 'تنتهي المباراة بالنتيجة الحالية، وتُضاف نقاط كل طالب إلى لوحة الصدارة.', 'إنهاء'))) return;
  if (RACE.sq === sq && sq.st === 'run') tugFinish(bbWin(sq), true);
}
function bbFeed(t, txt) { const f = $('#bkFeed'); if (!f) return; const i = document.createElement('i'); i.style.setProperty('--c', TEAMS[t].c); i.textContent = txt; f.prepend(i); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => i.remove(), 6000) }
function bbBuild(el, sq) {
  bbStop(); footStop(); el.classList.add('tugon', 'fbon'); el.dataset.tug = sq.id; BK.id = sq.id; TUG.ending = false; BK.seen = null; BK.asg.clear();
  el.innerHTML = `<div class="tug fbw" id="bkS"><div class="fb-load">🏀 يجهّز الصالة…</div>
    <div class="fb-bug"><span class="tm r">${TEAMS.r.e} ${TEAMS.r.n}</span><span class="sc" id="bkSc"><b>0</b><i>-</i><b>0</b></span><span class="tm b">${TEAMS.b.n} ${TEAMS.b.e}</span><span class="ck bk" id="bkCk">Q1  10:00</span></div>
    <div class="fb-side" id="tgAct"></div><div class="fb-feed" id="bkFeed"></div><div class="fb-com" id="bkCom">رمية البداية… المباراة بدأت!</div><div class="fb-stat" id="bkStat"></div><div id="tgFx"></div></div><div class="an" id="tgAn"></div>`;
  loadThree().then(() => {
    if (BK.id !== sq.id || !el.querySelector('#bkS')) return;
    try { BK.g = bbEngine(el.querySelector('#bkS'), sq); el.querySelector('.fb-load').remove(); drawRaceT() }
    catch (e) { console.error(e); el.querySelector('.fb-load').textContent = 'تعذّر تشغيل الصالة ثلاثية الأبعاد على هذا الجهاز' }
  }).catch(() => { const l = el.querySelector('.fb-load'); if (l) l.textContent = 'تعذّر تحميل الصالة — تحقق من الإنترنت' });
}
function drawBaskT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#bkS')) bbBuild(el, sq);
  const st = tugState(sq, RACE.a), team = sq.team || {}, end = sq.st === 'end', names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' };
  if (!end) { const cnt = { r: st.S.r.sz, b: st.S.b.sz }; for (const sid of T.st.keys()) { const s = T.st.get(sid); if (!team[sid] && s && s.info && s.info.name && !BK.asg.has(sid)) { const t = cnt.r <= cnt.b ? 'r' : 'b'; cnt[t]++; BK.asg.add(sid); DB.set(`sessions/${T.code}/sq/team/${sid}`, t) } } }
  const pts = bbPts(sq, RACE.a), seen = BK.seen; BK.seen = new Set(); let done = 0;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) {
    const k = sid + ':' + j; BK.seen.add(k); done++;
    if (seen && !seen.has(k) && team[sid] && !end) { const e = pts.ev[k]; if (e && e.pts >= 0) { if (e.pts) bbFeed(team[sid], `${e.pts === 3 ? '🔥 ثلاثية' : '🏀 +٢'} ${names(e.by)}`); BK.g && BK.g.event(team[sid], e.pts, names(e.by)) } }
  }
  const total = Math.max(1, (st.S.r.sz + st.S.b.sz) * (sq.n || 1));
  if (BK.g) { BK.g.setScore({ r: pts.r, b: pts.b }); BK.g.clock(Math.min(1, done / total)); if (end) { const g0 = BK.g, fin = () => { if (BK.g !== g0 || g0.done()) return; g0.final(sq.win || bbWin(sq)); setTimeout(fin, 500) }; fin() } }
  const sc = $('#bkStat'); if (sc) sc.innerHTML = `<span style="color:#ffb3b9">✓ ${st.S.r.ok}</span><span style="color:#a9c6ff">✓ ${st.S.b.ok}</span><span>👥 ${st.S.r.sz} × ${st.S.b.sz}</span>`;
  $('#tgAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#tgAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button><button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="fbExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء المباراة</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#fbExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = () => bbFinish(false);
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (!end) { if (st.all) setTimeout(() => { if (RACE.sq === sq && sq.st === 'run' && tugState(sq, RACE.a).all) bbFinish(true) }, 2500) }
  else if (!el.querySelector('.tg-win')) {
    const t0 = Date.now(), show = () => {
      if (BK.g && !BK.g.done() && Date.now() - t0 < 15000) return setTimeout(show, 600);
      if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#bkS')) return;
      const tot = raceTotals(RACE.a), t5 = denseRank(tot.filter(x => x.pts > 0).map(x => ({ ...x, t: x.pts }))).filter(x => x.pl <= 5), w = sq.win || bbWin(sq), g = bbPts(sq, RACE.a);
      const ov = document.createElement('div'); ov.className = 'tg-win';
      ov.innerHTML = `<div class="cup">${w === 'd' ? '🤝' : '🏆'}</div><h1 class="${w}">${w === 'd' ? 'تعادل! الفريقان أبطال' : `فاز ${TEAMS[w].n}! ${TEAMS[w].e}`}</h1>
        <div class="sc" style="color:#141a33;direction:ltr;font-weight:900">🏀 ${TEAMS.r.e} ${g.r} - ${g.b} ${TEAMS.b.e}</div>
        ${t5.length ? `<div class="t5">${t5.map(x => `<div><span>${medal(x.pl - 1)}</span><i class="dot" style="background:${(TEAMS[team[x.sid]] || {}).c || '#999'}"></i><b data-kid="${x.sid}">${esc(names(x.sid))}</b><span class="pts">${x.pts.toLocaleString()}</span></div>`).join('')}</div>` : ''}
        <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
      el.querySelector('#bkS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
      ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
      setTimeout(() => { FX.fanfare(); confetti() }, 300);
    }; setTimeout(show, 4200);
  }
}
/* the student: the same game live on his phone, lighter */
function bbStopS() { if (BK.s) { try { BK.s.stop() } catch (e) {} } BK.s = null; BK.sid = null; BK.sseen = null }
function bbMount(el, sq) {
  const slot = el.querySelector('.bkslot'), tm = (sq.team || {})[S.sid]; if (!slot || !tm) return;
  if (!BK.sh) { BK.sh = document.createElement('div'); BK.sh.className = 'bkstu' }
  slot.appendChild(BK.sh);
  if (BK.sid !== sq.id) { bbStopS(); BK.sid = sq.id; loadThree().then(() => { if (BK.sid !== sq.id || BK.s) return; try { BK.s = bbEngine(BK.sh, sq, { lite: true }); bbStuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
}
const bbSlot = sq => sq.vis === 'bask' && (sq.team || {})[S.sid] ? '<div class="bkslot"></div>' : '';
function bbStuSync(sq) {
  if (!BK.s || BK.sid !== sq.id) return; const team = sq.team || {}, seen = BK.sseen, pts = bbPts(sq, RACE.a); BK.sseen = new Set();
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; BK.sseen.add(k); if (seen && !seen.has(k) && team[sid] && sq.st !== 'end') { const e = pts.ev[k]; if (e && e.pts >= 0) BK.s.event(team[sid], e.pts, '') } }
  BK.s.setScore({ r: pts.r, b: pts.b }); if (sq.st === 'end') BK.s.final(sq.win || 'd');
}
function bbOkTxt() {
  const sq = RACE.sq, per = sq ? (bbPts(sq, RACE.a).per[S.sid] || {}) : {}, js = Object.keys(per).map(Number), j = js.length ? Math.max(...js) : -1;
  if (per[j] === 3) return '🔥 ثلاثية!';
  const e = sq && bbPts(sq, RACE.a).ev[S.sid + ':' + j]; return e && e.pts === 2 ? '🏀 سلة لفريقك! +٢' : '✓ صح! ساعدت فريقك في الهجمة';
}
function bbTop(sq) {
  const tm = (sq.team || {})[S.sid], g = bbPts(sq, RACE.a), per = g.per[S.sid] || {}; bbStuSync(sq);
  let run = 0; for (let j = 0; j < (sq.n || 0); j++) { const v = ((RACE.a || {})[S.sid] || {})[j]; if (!v) break; run = v.ok && v.p > 1 && per[j] !== 3 ? run + 1 : 0 }
  return `<span class="pill2 tgp ${tm || ''}">${tm ? TEAMS[tm].e + ' <span class="rgn">' + TEAMS[tm].n + '</span>' : '⏳'}</span><span class="fbsb"><i class="r">${g.r}</i><i class="b">${g.b}</i></span><span class="pill2" title="ثلاث إجابات صحيحة سريعة متتالية = رمية ثلاثية">🔥 ${run}/3</span>`;
}
function bbHello(sq) {
  const tm = (sq.team || {})[S.sid];
  return `<div class="tghi"><h1>🏀 مباراة كرة سلة!</h1>${tm ? `<div class="tm ${tm}">أنت تلعب مع ${TEAMS[tm].n} ${TEAMS[tm].e}</div><p>كل ٣ إجابات من فريقك = رمية على السلة، تدخل (نقطتان) لو ٢ منها على الأقل صح 🏀<br>يسددها الأسرع والأدق في الفريق بالتناوب<br>٣ إجابات صحيحة متتالية منك في أول ربع الوقت = رمية ثلاثية 🔥</p>` : '<div class="tm x">⏳ المعلم يوزّعك على فريق…</div>'}</div>`;
}
function bbResult(sq) {
  const tm = (sq.team || {})[S.sid], w = sq.win; if (!w) return ''; const g = bbPts(sq, RACE.a);
  if (w === 'd') return `<p class="tgres">🤝 تعادل ${g.r} - ${g.b}! الفريقان أبطال</p>`;
  if (tm === w) { setTimeout(() => { confetti(); FX.fanfare() }, 200); return `<p class="tgres">🏆 فاز فريقك ${g.r} - ${g.b}! ${TEAMS[w].e}</p>` }
  return `<p class="tgres">🏀 فاز ${TEAMS[w].n} ${g.r} - ${g.b} هالمرة</p><p>المباراة الجاية لفريقك!</p>`;
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", (JS + ENGINE).strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, '🏎️ <span>سباق سيارات</span></button>\n',
            '🏎️ <span>سباق سيارات</span></button>\n    <button class="btn" id="qBask" title="مباراة كرة سلة: فريقان، كل ٣ إجابات من الفريق رمية (تدخل لو ٢ منها صح)، و٣ إجابات سريعة متتالية من طالب رمية ثلاثية">🏀 <span>مباراة كرة سلة</span></button>\n')
    s = rep(s, "  $('#qCar').onclick = () => startRace(null, 'car');", "  $('#qCar').onclick = () => startRace(null, 'car');\n  $('#qBask').onclick = () => startRace(null, 'bask');")
    s = rep(s, "mode: mode === 'foot' ? 'tug' : mode === 'car' ? 'race' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : mode === 'car' ? 'car' : null, team: mode === 'tug' || mode === 'foot' ? tugSplit() : null",
            "mode: mode === 'foot' || mode === 'bask' ? 'tug' : mode === 'car' ? 'race' : (mode || 'race'), vis: mode === 'foot' ? 'foot' : mode === 'car' ? 'car' : mode === 'bask' ? 'bask' : null, team: mode === 'tug' || mode === 'foot' || mode === 'bask' ? tugSplit() : null")
    # teacher
    s = rep(s, "function drawTugT(el) {\n  const sq = RACE.sq; if (sq.vis === 'foot') return drawFootT(el);",
            "function drawTugT(el) {\n  const sq = RACE.sq; if (sq.vis === 'bask') return drawBaskT(el); if (BK.g) bbStop(); if (sq.vis === 'foot') return drawFootT(el);")
    s = rep(s, "if (FB.g) footStop(); if (CR.g) carStop(); el.classList.remove('tugon', 'fbon', 'caron');", "if (FB.g) footStop(); if (CR.g) carStop(); bbStop(); el.classList.remove('tugon', 'fbon', 'caron');")
    s = rep(s, "function closeRace() {\n  footStop(); carStop(); carStopS();", "function closeRace() {\n  footStop(); carStop(); carStopS(); bbStop(); bbStopS();")
    # students
    s = rep(s, "footStopS(); carStopS(); return }", "footStopS(); carStopS(); bbStopS(); return }")
    s = rep(s, "function tugTop(sq) {\n", "function tugTop(sq) {\n  if (sq.vis === 'bask') return bbTop(sq);\n")
    s = rep(s, "function tugHello(sq) {\n", "function tugHello(sq) {\n  if (sq.vis === 'bask') return bbHello(sq);\n")
    s = rep(s, "function tugResult(sq) {\n", "function tugResult(sq) {\n  if (sq.vis === 'bask') return bbResult(sq);\n")
    s = rep(s, "  if (RG.gid !== 'classic' && GMG[RG.gid] && sq.vis !== 'foot' && sq.vis !== 'car') return rgQuestion(", "  if (RG.gid !== 'classic' && GMG[RG.gid] && sq.vis !== 'foot' && sq.vis !== 'car' && sq.vis !== 'bask') return rgQuestion(")
    s = rep(s, "sq.st !== 'end' && sq.vis !== 'foot' && sq.vis !== 'car' ? `<button", "sq.st !== 'end' && sq.vis !== 'foot' && sq.vis !== 'car' && sq.vis !== 'bask' ? `<button")
    s = rep(s, "${sq.vis === 'foot' || sq.vis === 'car' ? '' : `<p><b>🎮 اختر طريقة اللعب", "${sq.vis === 'foot' || sq.vis === 'car' || sq.vis === 'bask' ? '' : `<p><b>🎮 اختر طريقة اللعب")
    assert s.count("el.innerHTML = top + footSlot(sq) + carSlot(sq) + ") == 2
    s = s.replace("el.innerHTML = top + footSlot(sq) + carSlot(sq) + ", "el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + ")
    s = rep(s, "if (sq.vis === 'car') queueMicrotask(() => carMount(el, sq));", "if (sq.vis === 'car') queueMicrotask(() => carMount(el, sq)); if (sq.vis === 'bask') queueMicrotask(() => bbMount(el, sq));")
    s = rep(s, "el.classList.toggle('crs', sq.vis === 'car') }", "el.classList.toggle('crs', sq.vis === 'car'); el.classList.toggle('bks', sq.vis === 'bask') }")
    s = rep(s, "${fbv ? '⚽ تمريرة ناجحة!' :", "${RACE.sq && RACE.sq.vis === 'bask' ? bbOkTxt() : fbv ? '⚽ تمريرة ناجحة!' :")
    s = rep(s, "(RACE.sq && RACE.sq.vis === 'foot' ? '❌ ضاعت الكرة' :", "(RACE.sq && RACE.sq.vis === 'bask' ? '❌ الرمية ضاعت' : RACE.sq && RACE.sq.vis === 'foot' ? '❌ ضاعت الكرة' :")
    return s

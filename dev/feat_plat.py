"""Platform race (🏁 سباق المنصّات) — a two-team side-scrolling platform game, original art and characters.
The class is split into two teams like the other team games, shown in green and purple (not red and blue).
Each team has its own lane on the same course (grass hills, desert dunes, a night city) and its own hero, a kid
runner with a cape and teammates running behind. Every right answer moves the hero on; on the way he jumps over
pits, stomps the spiky beetles («شوكي»), bumps star crates, bounces on springs and climbs steps by himself.
A quick right answer (the worker's p = 2) gives rocket shoes and a dash.
Progress is the team's average points per member (the same measure as شد الحبل, so team sizes don't matter); the
first team to reach the trophy gate wins, otherwise the team further on when everyone has finished or the teacher ends.
Our usual rules: the shared (teacher) screen shows only right answers (names pop above the hero), never who answered
wrong; a wrong answer makes the hero stumble on that student's own screen only. Points go to the leaderboard as usual.
2D canvas engine in dev/plat_engine.js (no files to load)."""

import os
ENGINE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plat_engine.js'), encoding='utf-8').read().strip()

CSS = r"""
#qzBuild>.top>#qPlat{order:30;--g:#7c3aed;min-height:var(--h-ctl);border:0;border-radius:var(--r-md);color:var(--ink);background:color-mix(in srgb,var(--g) 13%,var(--surface));box-shadow:0 3px 0 color-mix(in srgb,var(--g) 40%,transparent)}
#qzBuild>.top>#qPlat:hover{background:color-mix(in srgb,var(--g) 20%,var(--surface));filter:none}
#qzBuild>.top>#qPlat span{font-weight:700}
.pfw{background:#5db7f5}
.pfw .pf-cv{position:absolute;inset:0;display:block;width:100%!important;height:100%!important}
.pf-hud{position:absolute;left:12px;z-index:3;display:flex;align-items:stretch;border-radius:12px;overflow:hidden;box-shadow:0 8px 20px -10px rgba(0,0,0,.55);font:800 17px/1 var(--k-f1,system-ui);direction:rtl;pointer-events:none}
.pf-hud>*{display:flex;align-items:center;gap:6px;padding:7px 11px;white-space:nowrap}
.pf-hud .tm{color:#fff}
.pf-hud.r{top:12px}.pf-hud.r .tm{background:linear-gradient(#16a34a,#0d6b30)}
.pf-hud.b{top:calc(50% + 8px)}.pf-hud.b .tm{background:linear-gradient(#8b3fd9,#5b1f99)}
.pf-hud .st{background:rgba(255,255,255,.92);color:#1b2340;font-variant-numeric:tabular-nums}
.pf-hud .pc{background:#141a33;color:#ffd23f;min-width:54px;justify-content:center;font-variant-numeric:tabular-nums}
.pf-map{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,56%);z-index:3;direction:ltr;pointer-events:none}
.pf-map .trk{position:relative;height:12px;border-radius:99px;background:rgba(20,26,51,.75);box-shadow:0 0 0 3px rgba(255,255,255,.85),0 6px 16px -6px rgba(0,0,0,.5)}
.pf-map .trk i{position:absolute;right:-14px;top:50%;transform:translateY(-55%);font-style:normal;font-size:24px}
.pf-map .trk s{position:absolute;top:2px;bottom:2px;width:2px;background:rgba(255,255,255,.45)}
.pf-map .d{position:absolute;top:50%;width:22px;height:22px;margin-left:-11px;border-radius:50%;border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.4);transition:left .4s linear}
.pf-map .d.r{background:#16a34a;transform:translateY(-78%)}.pf-map .d.b{background:#8b3fd9;transform:translateY(-22%)}
#pfS .fb-com{background:rgba(255,255,255,.9);color:#1b2340}
#pfS .tg-win h1{text-shadow:0 4px 0 rgba(0,0,0,.35)}
#raceS .pfslot{flex:0 0 36vh;min-height:160px;position:relative;margin:4px 10px 6px;border-radius:16px;overflow:hidden;box-shadow:0 8px 20px -8px rgba(0,0,0,.5);background:#5db7f5}
.pfstu{position:absolute;inset:0}.pfstu .pf-cv{position:absolute;inset:0;display:block;width:100%!important;height:100%!important}
.pfstu .pf-map{top:auto;bottom:10px;transform:translateX(-50%);width:62%}
.pfstu .pf-map .d{width:18px;height:18px;margin-left:-9px}
#raceS.pfs.tg-r{background:linear-gradient(160deg,#0b4d22,#16a34a 55%,#0b4d22)}
#raceS.pfs.tg-b{background:linear-gradient(160deg,#3b1366,#8b3fd9 55%,#3b1366)}
#raceS.pfs .tgp.r,.pfhi .tm.r{background:#16a34a!important}
#raceS.pfs .tgp.b,.pfhi .tm.b{background:#8b3fd9!important}
#raceS.pfs .fbsb i.r{background:#16a34a}#raceS.pfs .fbsb i.b{background:#8b3fd9}
"""

JS = r"""
/* ======================= platform race (سباق المنصّات) ======================= */
const PFT = { r: { n: 'الفريق الأخضر', e: '🟢', c: '#16a34a', l: '#a7f3c0' }, b: { n: 'الفريق البنفسجي', e: '🟣', c: '#8b3fd9', l: '#dcc2ff' } };
const PF = { id: null, g: null, seen: null, asg: new Set(), s: null, sid: null, sh: null, sseen: null, reach: null, lead: 0, said: 0, hud: 0, cp: {}, party: null };
const pfL = sq => Math.max(3, (sq.n || 1) * .85);   // the team's average points per member that reach the trophy gate
function pfState(sq) { const st = tugState(sq, RACE.a); return { st, r: { p: st.pr, sz: st.S.r.sz }, b: { p: st.pb, sz: st.S.b.sz }, L: pfL(sq) } }
const pfPct = (sq, p) => Math.min(100, Math.round(p / pfL(sq) * 100));
function pfStop() { if (PF.g) { try { PF.g.stop() } catch (e) {} PF.g = null } PF.id = null; PF.reach = null }
function pfStopS() { if (PF.s) { try { PF.s.stop() } catch (e) {} } PF.s = null; PF.sid = null; PF.sseen = null }
// sounds through the board's own audio (unlocked on the first tap, follows the 🔊 volume)
const PFSND = { jump: [[440, 0, .07, .07, 'triangle'], [700, .05, .09, .06, 'triangle']], star: [[1568, 0, .05, .06], [2093, .04, .05, .05], [2637, .08, .1, .045]],
  stomp: [[190, 0, .08, .13, 'square'], [110, .06, .12, .11, 'triangle']], crate: [[330, 0, .05, .1, 'square'], [660, .04, .06, .07, 'triangle'], [990, .09, .12, .06]],
  spring: [[300, 0, .06, .08, 'triangle'], [450, .05, .06, .08, 'triangle'], [650, .1, .06, .08, 'triangle'], [900, .15, .14, .07, 'triangle']],
  boost: [[220, 0, .1, .06, 'sawtooth'], [440, .08, .1, .06, 'sawtooth'], [880, .16, .2, .055, 'sawtooth']], trip: [[300, 0, .12, .08, 'triangle'], [200, .1, .2, .08, 'triangle']],
  flag: [[784, 0, .1, .09], [1047, .09, .1, .09], [1319, .18, .24, .09]], fin: [[523, 0, .13, .12], [784, .13, .13, .12], [1047, .26, .13, .12], [1568, .39, .55, .11]] };
function pfSnd(k) { if (!(typeof obAudio === 'function' ? obAudio() : audio())) return; try { for (const [f, t, d, v, ty] of PFSND[k] || []) SFX.tone(f, t, d, v, ty || 'sine') } catch (e) {} }
function pfCom(t) { const c = $('#pfCom'); if (c) c.textContent = t; PF.said = Date.now() }
async function pfFinish(win, auto) {
  const sq = RACE.sq; if (!sq || sq.st !== 'run') return;
  if (!auto && !(await ask('إنهاء السباق؟', 'يفوز الفريق المتقدم الآن، وتُضاف نقاط كل طالب إلى لوحة الصدارة.', 'إنهاء'))) return;
  if (RACE.sq === sq && sq.st === 'run') tugFinish(win || null, true);
}
function pfMapHTML() { return `<div class="pf-map"><div class="trk"><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s><i>🏆</i><b class="d r"></b><b class="d b"></b></div></div>` }
// lane badges and the course map on the teacher's screen (a few times a second, from the engine)
function pfHud(g) {
  const now = Date.now(); if (now - PF.hud < 220) return; PF.hud = now; const sq = RACE.sq; if (!sq || !g) return; const ps = pfState(sq);
  ['r', 'b'].forEach(t => { const p = g.pos(t), h = $('#pfH' + t); if (!p) return;
    if (h) h.innerHTML = `<span class="tm">${PFT[t].e} ${PFT[t].n}</span><span class="st">👥 ${ps[t].sz} · ⭐ ${p.stars}</span><span class="pc">${Math.round(p.f * 100)}%</span>`;
    const d = document.querySelector('#pfS .pf-map .d.' + t); if (d) d.style.left = (p.f * 100) + '%';
    if (p.cp > (PF.cp[t] || 0) && sq.st !== 'end') { PF.cp[t] = p.cp; pfCom(`🚩 ${PFT[t].n} عدّى ${p.cp * 25}% من الطريق!`) } });
}
function pfBuild(el, sq) {
  pfStop(); if (FB.g) footStop(); if (CR.g) carStop(); bbStop(); el.classList.add('tugon', 'fbon'); el.dataset.tug = sq.id; PF.id = sq.id; TUG.ending = false; PF.seen = null; PF.asg.clear(); PF.reach = null; PF.lead = 0; PF.cp = {}; PF.party = null;
  el.innerHTML = `<div class="tug fbw pfw" id="pfS"><div class="pf-hud r" id="pfHr"></div><div class="pf-hud b" id="pfHb"></div>${pfMapHTML()}
    <div class="fb-side" id="tgAct"></div><div class="fb-com" id="pfCom">🏁 الفريقين على خط البداية… كل إجابة صحيحة تحرّك بطل فريقك!</div><div id="tgFx"></div></div><div class="an" id="tgAn"></div>`;
  try { PF.g = platEngine(el.querySelector('#pfS'), sq, { snd: pfSnd, names: true, onFrame: pfHud, onFinish: t => { if (RACE.sq === sq && sq.st === 'run') pfCom(`🏆 ${PFT[t].n} وصل بوابة الكأس!`) } }) }
  catch (e) { console.error(e); el.querySelector('#pfS').insertAdjacentHTML('beforeend', '<div class="fb-load">تعذّر تشغيل السباق على هذا الجهاز</div>') }
}
function drawPlatT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#pfS')) pfBuild(el, sq);
  const ps = pfState(sq), st = ps.st, team = sq.team || {}, end = sq.st === 'end', names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' };
  // students who join after the start go to the smaller team
  if (!end) { const cnt = { r: st.S.r.sz, b: st.S.b.sz }; for (const sid of T.st.keys()) { const s = T.st.get(sid); if (!team[sid] && s && s.info && s.info.name && !PF.asg.has(sid)) { const t = cnt.r <= cnt.b ? 'r' : 'b'; cnt[t]++; PF.asg.add(sid); DB.set(`sessions/${T.code}/sq/team/${sid}`, t) } } }
  // only right answers show here: the hero runs on and the student's name pops above him
  const seen = PF.seen; PF.seen = new Set();
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; PF.seen.add(k); if (seen && !seen.has(k) && v.ok && team[sid] && !end && PF.g) PF.g.event(team[sid], v.p > 1 ? 'super' : 'ok', names(sid)) }
  if (PF.g) { PF.g.sync(ps); if (end) PF.g.final(sq.win || 'd') }
  $('#tgAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#tgAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button><button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="fbExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء السباق</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#fbExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = () => pfFinish(null, false);
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (!end) {
    const L = ps.L, lead = Math.abs(st.pr - st.pb) < 1e-9 ? 0 : st.pr > st.pb ? 1 : -1;
    if (seen && lead && lead !== PF.lead && Date.now() - PF.said > 2500) pfCom(lead > 0 ? '🔥 الفريق الأخضر في المقدّمة!' : '🔥 الفريق البنفسجي في المقدّمة!');
    PF.lead = lead;
    // the first team whose average reaches the gate wins, once its hero has run in (or after a few seconds)
    const reach = st.pr >= L || st.pb >= L ? (st.pr >= st.pb ? 'r' : 'b') : null;
    if (reach && PF.reach !== sq.id) { PF.reach = sq.id; const t0 = Date.now(), wait = () => { if (RACE.sq !== sq || sq.st !== 'run') return; const p = PF.g && PF.g.pos(reach); if ((p && p.fin) || Date.now() - t0 > 7000) pfFinish(reach, true); else setTimeout(wait, 300) }; wait() }
    else if (!reach && st.all) setTimeout(() => { if (RACE.sq === sq && sq.st === 'run' && tugState(sq, RACE.a).all) pfFinish(null, true) }, 2500);
  } else if (!el.querySelector('.tg-win') && PF.party !== sq.id) {
    PF.party = sq.id; const w = sq.win || 'd'; pfCom(w === 'd' ? '🤝 تعادل! الفريقان أبطال' : `🏆 فاز ${PFT[w].n}!`); try { FX.fanfare() } catch (e) {}
    const t0 = Date.now(), show = () => {
      if (PF.g && !PF.g.done() && Date.now() - t0 < 12000) return setTimeout(show, 500);
      if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#pfS')) return;
      const tot = raceTotals(RACE.a), t5 = denseRank(tot.filter(x => x.pts > 0).map(x => ({ ...x, t: x.pts }))).filter(x => x.pl <= 5), q = pfState(sq);
      const ov = document.createElement('div'); ov.className = 'tg-win';
      ov.innerHTML = `<div class="cup">${w === 'd' ? '🤝' : '🏆'}</div><h1 style="color:${w === 'd' ? '#fff' : PFT[w].l}">${w === 'd' ? 'تعادل! الفريقان أبطال' : `فاز ${PFT[w].n}! ${PFT[w].e}`}</h1>
        <div class="sc" style="color:#141a33;direction:ltr;font-weight:900">🏁 ${PFT.r.e} ${pfPct(sq, q.r.p)}% · ${PFT.b.e} ${pfPct(sq, q.b.p)}%</div>
        ${t5.length ? `<div class="t5">${t5.map(x => `<div><span>${medal(x.pl - 1)}</span><i class="dot" style="background:${(PFT[team[x.sid]] || {}).c || '#999'}"></i><b data-kid="${x.sid}">${esc(names(x.sid))}</b><span class="pts">${x.pts.toLocaleString()}</span></div>`).join('')}</div>` : ''}
        <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
      el.querySelector('#pfS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
      ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
      setTimeout(() => { FX.fanfare(); confetti() }, 300);
    }; setTimeout(show, 2500);
  }
}
/* the student: his own team's lane on his phone, the map with both teams under it; his wrong answer = a stumble only he sees */
const pfSlot = sq => sq.vis === 'plat' && (sq.team || {})[S.sid] ? '<div class="pfslot"></div>' : '';
function pfMount(el, sq) {
  const slot = el.querySelector('.pfslot'), tm = (sq.team || {})[S.sid]; if (!slot || !tm) return;
  if (!PF.sh) { PF.sh = document.createElement('div'); PF.sh.className = 'pfstu'; PF.sh.innerHTML = pfMapHTML() }
  slot.appendChild(PF.sh);
  if (PF.sid !== sq.id || !PF.s) { pfStopS(); PF.sid = sq.id; try { PF.s = platEngine(PF.sh, sq, { lite: true, team: tm, names: false, snd: pfSnd }) } catch (e) { console.error(e) } }
  pfStuSync(sq);
}
function pfStuSync(sq) {
  const ps = pfState(sq);
  if (PF.sh) ['r', 'b'].forEach(t => { const d = PF.sh.querySelector('.d.' + t); if (d) d.style.left = Math.min(100, ps[t].p / ps.L * 100) + '%' });
  if (!PF.s || PF.sid !== sq.id) return; const team = sq.team || {}, tm = team[S.sid], seen = PF.sseen; PF.sseen = new Set();
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; PF.sseen.add(k); if (seen && !seen.has(k) && sid !== S.sid && v.ok && team[sid] === tm && sq.st !== 'end') PF.s.event(tm, v.p > 1 ? 'super' : 'ok', '') }
  PF.s.sync(ps); if (sq.st === 'end') PF.s.final(sq.win || 'd');
}
// the moment his own answer is marked
function pfAnswer(v) { const sq = RACE.sq; if (!sq || sq.vis !== 'plat' || !PF.s) return; const tm = (sq.team || {})[S.sid]; if (!tm) return; if (v.ok) PF.s.event(tm, v.p > 1 ? 'super' : 'ok', ''); else { PF.s.trip(tm); setTimeout(() => pfSnd('trip'), 300) } }
function pfTop(sq) {
  const tm = (sq.team || {})[S.sid], ps = pfState(sq); pfStuSync(sq);
  return `<span class="pill2 tgp ${tm || ''}">${tm ? PFT[tm].e + ' <span class="rgn">' + PFT[tm].n + '</span>' : '⏳'}</span><span class="fbsb" title="تقدّم الفريقين"><i class="r">${pfPct(sq, ps.r.p)}%</i><i class="b">${pfPct(sq, ps.b.p)}%</i></span>`;
}
function pfHello(sq) {
  const tm = (sq.team || {})[S.sid];
  return `<div class="tghi pfhi"><h1>🏁 سباق المنصّات!</h1>${tm ? `<div class="tm ${tm}">أنت في ${PFT[tm].n} ${PFT[tm].e}</div><p>كل إجابة صحيحة = بطل فريقك يجري ويقفز لقدّام 🏃<br>الإجابة الصحيحة السريعة = حذاء صاروخي ⚡<br>أول فريق يوصل بوابة الكأس 🏆 يكسب<br>التقدّم بمتوسط الفريق، فكل إجابة منك تفرق</p>` : '<div class="tm x">⏳ المعلم يوزّعك على فريق…</div>'}</div>`;
}
function pfResult(sq) {
  const tm = (sq.team || {})[S.sid], w = sq.win; if (!w) return '';
  if (w === 'd') return '<p class="tgres">🤝 تعادل! الفريقان أبطال</p>';
  if (tm === w) { setTimeout(() => { confetti(); FX.fanfare() }, 200); return `<p class="tgres">🏆 فاز فريقك! ${PFT[w].e}</p>` }
  return `<p class="tgres">🏁 فاز ${PFT[w].n} هالمرة</p><p>السباق الجاي لفريقك!</p>`;
}
"""

I18N = '"سباق المنصّات": "Platform race", "سباق المنصّات: فريقان، وكل إجابة صحيحة تحرّك بطل فريقك ويقفز فوق الحفر والعقبات، وأول فريق يوصل بوابة الكأس يكسب": "Platform race: two teams, every right answer moves your team\'s hero over pits and obstacles, and the first team to the trophy gate wins", "⏹ إنهاء السباق": "⏹ End the race", "إنهاء السباق؟": "End the race?", "الفريق الأخضر": "Green team", "الفريق البنفسجي": "Purple team", '


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", (JS + ENGINE).strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, 'const I18N = {', 'const I18N = {' + I18N)
    # the button, beside the other games
    s = rep(s, '🏀 <span>مباراة كرة سلة</span></button>\n',
            '🏀 <span>مباراة كرة سلة</span></button>\n    <button class="btn" id="qPlat" title="سباق المنصّات: فريقان، وكل إجابة صحيحة تحرّك بطل فريقك ويقفز فوق الحفر والعقبات، وأول فريق يوصل بوابة الكأس يكسب">🏁 <span>سباق المنصّات</span></button>\n')
    s = rep(s, "  $('#qFort').onclick = () => startRace(null, 'fort');", "  $('#qFort').onclick = () => startRace(null, 'fort');\n  $('#qPlat').onclick = () => startRace(null, 'plat');")
    s = rep(s, "mode: mode === 'foot' || mode === 'rl' || mode === 'bask' || mode === 'fort' ? 'tug'", "mode: mode === 'foot' || mode === 'rl' || mode === 'bask' || mode === 'fort' || mode === 'plat' ? 'tug'")
    s = rep(s, "mode === 'fort' ? 'fort' : null, team: mode === 'tug' || mode === 'foot' || mode === 'rl' || mode === 'bask' || mode === 'fort' ? tugSplit() : null",
            "mode === 'fort' ? 'fort' : mode === 'plat' ? 'plat' : null, team: mode === 'tug' || mode === 'foot' || mode === 'rl' || mode === 'bask' || mode === 'fort' || mode === 'plat' ? tugSplit() : null")
    # teacher
    s = rep(s, "  const sq = RACE.sq; if (sq.vis) tg3Stop(); if (sq.vis === 'fort') return drawFortT(el);",
            "  const sq = RACE.sq; if (sq.vis) tg3Stop(); if (sq.vis === 'plat') return drawPlatT(el); if (PF.g) pfStop(); if (sq.vis === 'fort') return drawFortT(el);")
    s = rep(s, "  if (sq.vis !== 'obby') obStop();\n", "  if (sq.vis !== 'obby') obStop();\n  if (sq.vis !== 'plat') pfStop();\n")
    s = rep(s, "function closeRace() {\n  obStop(); obStopS();", "function closeRace() {\n  pfStop(); pfStopS(); obStop(); obStopS();")
    # students
    s = rep(s, "tg3StopS(); ftStopS(); obStopS(); return }", "tg3StopS(); ftStopS(); obStopS(); pfStopS(); return }")
    s = rep(s, "sq.vis !== 'fort' && sq.vis !== 'obby' ? `<button type=\"button\" class=\"pill2 rgsw\"", "sq.vis !== 'fort' && sq.vis !== 'obby' && sq.vis !== 'plat' ? `<button type=\"button\" class=\"pill2 rgsw\"")
    s = rep(s, "function tugTop(sq) {\n", "function tugTop(sq) {\n  if (sq.vis === 'plat') return pfTop(sq);\n")
    s = rep(s, "function tugHello(sq) {\n", "function tugHello(sq) {\n  if (sq.vis === 'plat') return pfHello(sq);\n")
    s = rep(s, "function tugResult(sq) {\n", "function tugResult(sq) {\n  if (sq.vis === 'plat') return pfResult(sq);\n")
    s = rep(s, "el.classList.toggle('obs', sq.vis === 'obby') }", "el.classList.toggle('obs', sq.vis === 'obby'); el.classList.toggle('pfs', sq.vis === 'plat') }")
    s = rep(s, "if (sq.vis === 'obby') queueMicrotask(() => obMount(el, sq));", "if (sq.vis === 'obby') queueMicrotask(() => obMount(el, sq)); if (sq.vis === 'plat') queueMicrotask(() => pfMount(el, sq));")
    s = rep(s, "sq.vis === 'fort' || sq.vis === 'obby' ? '' : `<p><b>🎮 اختر طريقة اللعب", "sq.vis === 'fort' || sq.vis === 'obby' || sq.vis === 'plat' ? '' : `<p><b>🎮 اختر طريقة اللعب")
    assert s.count("ftSlot(sq) + obSlot(sq) + ") == 2
    s = s.replace("ftSlot(sq) + obSlot(sq) + ", "ftSlot(sq) + obSlot(sq) + pfSlot(sq) + ")
    s = rep(s, "sq.vis !== 'fort' && sq.vis !== 'obby') return rgQuestion(", "sq.vis !== 'fort' && sq.vis !== 'obby' && sq.vis !== 'plat') return rgQuestion(")
    s = rep(s, "${RACE.sq && RACE.sq.vis === 'fort' ? ftOkTxt() :", "${RACE.sq && RACE.sq.vis === 'plat' ? (v.p > 1 ? '⚡ حذاء صاروخي! فريقك انطلق' : '🏃 صح! بطل فريقك قفز لقدّام') : RACE.sq && RACE.sq.vis === 'fort' ? ftOkTxt() :")
    s = rep(s, "(RACE.sq && RACE.sq.vis === 'fort' ? '❌ الكرة طاشت' :", "(RACE.sq && RACE.sq.vis === 'plat' ? '💫 اتزحلق! ركّز في اللي بعده' : RACE.sq && RACE.sq.vis === 'fort' ? '❌ الكرة طاشت' :")
    s = rep(s, "FX.react(v, el); obAnswer(v);", "FX.react(v, el); obAnswer(v); pfAnswer(v);")
    # the analysis under the game colours each student's dot by his team
    s = rep(s, "c: tm === 'r' ? '#e63946' : tm === 'b' ? '#2f6fe0' : '' };", "c: tm === 'r' ? (sq.vis === 'plat' ? '#16a34a' : TEAMS.r.c) : tm === 'b' ? (sq.vis === 'plat' ? '#8b3fd9' : '#2f6fe0') : '' };")
    # the players list names the teams green and purple in this game
    s = rep(s, '<h4><i style="background:${TEAMS[t].c}"></i>${esc(TEAMS[t].n)}', '<h4><i style="background:${(sq.vis === \'plat\' ? PFT : TEAMS)[t].c}"></i>${esc((sq.vis === \'plat\' ? PFT : TEAMS)[t].n)}')
    return s

"""تحدي الجزيرة (🏝️ Island Challenge; the teacher asked for an educational name, not «معركة») — a Fortnite-style team game, for every teacher (admin-only until Dec 19, 2026).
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
/* ======================= island challenge ======================= */
// the island has a green team and a blue team: no red anywhere, so no paint can ever look like blood
const FT_G = { n: 'الفريق الأخضر', e: '🟢', c: '#1fa64f', p: '#2fd36a' }, FT_R0 = { ...TEAMS.r };
function ftSkin(on) { const w = on ? FT_G : FT_R0; if (TEAMS.r.c !== w.c) { TEAMS.r.n = w.n; TEAMS.r.e = w.e; TEAMS.r.c = w.c } }
const FT = { id: null, g: null, seen: null, asg: new Set(), s: null, sid: null, sh: null, sseen: null, lead: null, sc: null };
function ftPts(sq, a) {   // every right answer = one paint shot; every 3rd right answer of a team (in time order) = one rival fully coloured = 1 point
  const team = sq.team || {}, out = { r: 0, b: 0, n: { r: 0, b: 0 }, m: { r: 0, b: 0 }, ev: {}, per: {}, col: {}, log: [] }, L = [];
  for (const [sid, m] of Object.entries(a || {})) { const t = team[sid]; if (t !== 'r' && t !== 'b') continue; out.per[sid] = 0; out.col[sid] = 0;
    for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v && v.ok) L.push({ sid, t, k: sid + ':' + j, at: +v.at || 0 }) }
  L.sort((x, y) => x.at - y.at || (x.k < y.k ? -1 : 1));
  let run = { t: null, n: 0 };
  L.forEach((e, i) => { const c = ++out.n[e.t], done = c % 3 === 0; out.per[e.sid]++;
    if (done) { out[e.t]++; out.col[e.sid]++; out.log.push(e.t); run = run.t === e.t ? { t: e.t, n: run.n + 1 } : { t: e.t, n: 1 } }
    out.ev[e.k] = { i, step: (c - 1) % 3 + 1, done, streak: done ? run.n : 0 } });
  out.m.r = out.n.r % 3; out.m.b = out.n.b % 3; return out;
}
function ftWin(sq) { const p = ftPts(sq, RACE.a); return p.r === p.b ? 'd' : p.r > p.b ? 'r' : 'b' }
const ftDots = m => '<i class="ftm">' + [0, 1, 2].map(k => `<u class="${k < m ? 'on' : ''}"></u>`).join('') + '</i>';
function ftStop() { if (FT.g) { try { FT.g.stop() } catch (e) {} FT.g = null } FT.id = null }
async function ftFinish(auto) {
  const sq = RACE.sq; if (!sq || sq.st !== 'run') return;
  if (!auto && !(await ask('إنهاء التحدي؟', 'ينتهي التحدي بالنتيجة الحالية، وتُضاف نقاط كل طالب إلى لوحة الصدارة.', 'إنهاء'))) return;
  if (RACE.sq === sq && sq.st === 'run') tugFinish(ftWin(sq), true);
}
function ftFeed(t, txt) { const f = $('#ftFeed'); if (!f) return; const i = document.createElement('i'); i.style.setProperty('--c', TEAMS[t].c); i.textContent = txt; f.prepend(i); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => i.remove(), 6000) }
function ftBuild(el, sq) {
  ftStop(); bbStop(); footStop(); el.classList.add('tugon', 'fbon', 'ftg'); el.dataset.tug = sq.id; FT.id = sq.id; TUG.ending = false; FT.seen = null; FT.asg.clear(); FT.lead = null; FT.sc = null;
  el.innerHTML = `<div class="tug fbw" id="ftS"><div class="fb-load">🏝️ تجهيز الجزيرة…</div>
    <div class="fb-bug"><span class="tm r">${TEAMS.r.e} ${TEAMS.r.n} <span id="ftMr"></span></span><span class="sc" id="ftSc"><b>0</b><i>-</i><b>0</b></span><span class="tm b"><span id="ftMb"></span> ${TEAMS.b.n} ${TEAMS.b.e}</span><span class="ck" id="ftCk">🌀 العاصفة</span></div>
    <div class="fb-side" id="tgAct"></div><div class="fb-feed" id="ftFeed"></div><div class="fb-com" id="ftCom">🏝️ التحدي بدأ! كل إجابة صحيحة = طلقة ألوان، وكل ٣ إجابات صحيحة = لاعب من الفريق التاني يتلوّن بالكامل 🎨</div><div class="fb-stat" id="ftStat"></div><div id="tgFx"></div></div><div class="an" id="tgAn"></div>`;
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
  const pts = ftPts(sq, RACE.a), seen = FT.seen, fresh = []; FT.seen = new Set(); let done = 0;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) {
    const k = sid + ':' + j; FT.seen.add(k); done++;
    if (seen && !seen.has(k) && team[sid] && !end && pts.ev[k]) fresh.push({ sid, k, e: pts.ev[k] });
  }
  fresh.sort((x, y) => x.e.i - y.e.i).forEach(({ sid, e }) => { const t = team[sid], nm = names(sid);
    ftFeed(t, e.done ? `🎨 ${nm} كمّل التلوين` : `🎯 ${nm} (${e.step}/3)`); FT.g && FT.g.event(t, { step: e.step, done: e.done, name: nm, streak: e.streak });
    const c = $('#ftCom'); if (c) c.textContent = e.done ? `🎨 ${nm} كمّل تلوين لاعب من ${TEAMS[t === 'r' ? 'b' : 'r'].n}!${e.streak > 1 ? ` 🔥 سلسلة ×${e.streak}` : ''}` : `🎯 ${nm} أصاب! خزان ${TEAMS[t].n} ${e.step}/3` });
  const lead = pts.r === pts.b ? null : pts.r > pts.b ? 'r' : 'b'; if (FT.g && !end) FT.g.tower(lead);
  const total = Math.max(1, (st.S.r.sz + st.S.b.sz) * (sq.n || 1)), k = Math.min(1, done / total);
  { const s = $('#ftSc'), key = pts.r + '-' + pts.b; if (s) { s.innerHTML = `<b>${pts.r}</b><i>-</i><b>${pts.b}</b>`; if (FT.sc !== null && FT.sc !== key) { s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop') } FT.sc = key }
    const c = $('#ftCk'); if (c) c.textContent = `🌀 ${Math.round(k * 100)}%`; ['r', 'b'].forEach(t => { const m = $('#ftM' + t); if (m) m.innerHTML = ftDots(pts.m[t]) }) }
  if (FT.g) { FT.g.clock(k); if (end) { const g0 = FT.g, fin = () => { if (FT.g !== g0 || g0.done()) return; g0.final(sq.win || ftWin(sq)); setTimeout(fin, 500) }; fin() } }
  const sc = $('#ftStat'); if (sc) sc.innerHTML = `<span style="color:#9ff0bb">🎯 ${pts.n.r}</span><span style="color:#a9c6ff">🎯 ${pts.n.b}</span><span>👥 ${st.S.r.sz} × ${st.S.b.sz}</span>`;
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
      const best = t => { let b = null; for (const sid of Object.keys(g.col)) if (team[sid] === t && (g.col[sid] > 0 || g.per[sid] > 0) && (!b || g.col[sid] > g.col[b] || (g.col[sid] === g.col[b] && g.per[sid] > g.per[b]))) b = sid; return b };
      const mvp = ['r', 'b'].map(t => { const b = best(t); return b ? `<div style="--c:${TEAMS[t].c}"><span>🖌️ أمهر رسّام في ${TEAMS[t].n}</span><b data-kid="${b}">${esc(names(b))}</b><small>🎨 ${g.col[b]} · 🎯 ${g.per[b]}</small></div>` : '' }).join('');
      const ov = document.createElement('div'); ov.className = 'tg-win';
      ov.innerHTML = `<div class="cup">${w === 'd' ? '🤝' : '🏆'}</div><h1 class="${w}">${w === 'd' ? 'تعادل! الفريقان أبطال الجزيرة' : `النصر لل${TEAMS[w].n.replace(/^ال/, '')}! ${TEAMS[w].e}`}</h1>
        <div class="sc" style="color:#141a33;direction:ltr;font-weight:900">🎨 ${TEAMS.r.e} ${g.r} - ${g.b} ${TEAMS.b.e}</div>
        ${mvp ? `<div class="ft-mvp">${mvp}</div>` : ''}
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
  if (!FT.s || FT.sid !== sq.id) return; const team = sq.team || {}, seen = FT.sseen, pts = ftPts(sq, RACE.a), fresh = []; FT.sseen = new Set(); let done = 0;
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; FT.sseen.add(k); done++; if (seen && !seen.has(k) && team[sid] && sq.st !== 'end' && pts.ev[k]) fresh.push({ sid, e: pts.ev[k] }) }
  fresh.sort((x, y) => x.e.i - y.e.i).forEach(({ sid, e }) => FT.s.event(team[sid], { step: e.step, done: e.done, streak: e.streak, name: sid === S.sid ? (S.name || 'أنت') : '' }));
  const st = tugState(sq, RACE.a); FT.s.clock(Math.min(1, done / Math.max(1, (st.S.r.sz + st.S.b.sz) * (sq.n || 1)))); if (sq.st !== 'end') FT.s.tower(pts.r === pts.b ? null : pts.r > pts.b ? 'r' : 'b'); else FT.s.final(sq.win || (pts.r === pts.b ? 'd' : pts.r > pts.b ? 'r' : 'b'));
}
function ftOkTxt() {
  const v = ((RACE.a || {})[S.sid] || {}), js = Object.keys(v).filter(j => /^\d+$/.test(j)).map(Number), j = js.length ? Math.max(...js) : -1, e = RACE.sq ? ftPts(RACE.sq, RACE.a).ev[S.sid + ':' + j] : null;
  if (!e) return '🎯 أصبت! طلقتك راحت على الفريق التاني';
  return e.done ? '🎨 كمّلت التلوين! لاعب من الفريق التاني اتلوّن بالكامل وراح يغسل' : `🎯 أصبت! التلوين ${e.step} من 3 — كمان ${3 - e.step} ويتلوّن بالكامل`;
}
function ftTop(sq) {
  const tm = (sq.team || {})[S.sid], g = ftPts(sq, RACE.a); ftStuSync(sq);
  return `<span class="pill2 tgp ${tm || ''}">${tm ? TEAMS[tm].e + ' <span class="rgn">' + TEAMS[tm].n + '</span>' : '⏳'}</span><span class="fbsb"><i class="r">${g.r}</i><i class="b">${g.b}</i></span>${tm ? `<span class="pill2" title="خزان فريقك: كل ٣ إجابات صحيحة = تلوين كامل">🎨 ${ftDots(g.m[tm])}</span>` : ''}`;
}
function ftHello(sq) {
  const tm = (sq.team || {})[S.sid];
  return `<div class="tghi"><h1>🏝️ تحدي الجزيرة!</h1>${tm ? `<div class="tm ${tm}">أنت مع ${TEAMS[tm].n} ${TEAMS[tm].e}</div><p>كل لاعب معاه مسدس ألوان ونضارة حماية 🔫🥽<br>كل إجابة صحيحة = طلقة ألوان من فريقك 🎯<br>كل ٣ إجابات صحيحة من فريقك = لاعب من الفريق التاني يتلوّن بالكامل 🎨 ويروح يغسل 🚿<br>الفريق المتقدّم يرفع علمه على البرج 🏳️، والعاصفة 🌀 بتقفل مع كل سؤال<br>الفريق اللي يلوّن لاعبين أكتر يفوز!</p>` : '<div class="tm x">⏳ ثواني ونحطك في فريق…</div>'}</div>`;
}
function ftResult(sq) {
  const tm = (sq.team || {})[S.sid], w = sq.win; if (!w) return ''; const g = ftPts(sq, RACE.a), me = g.col[S.sid] ? `<p>🎨 كمّلت تلوين ${g.col[S.sid] === 1 ? 'لاعب واحد' : g.col[S.sid] + (g.col[S.sid] <= 10 ? ' لاعبين' : ' لاعب')} بنفسك</p>` : '';
  if (w === 'd') return `<p class="tgres">🤝 تعادل ${g.r} - ${g.b}! الفريقان أبطال الجزيرة</p>${me}`;
  if (tm === w) { setTimeout(() => { confetti(); FX.fanfare() }, 200); return `<p class="tgres">🏆 النصر لفريقك ${g.r} - ${g.b}! ${TEAMS[w].e}</p>${me}` }
  return `<p class="tgres">🏝️ فاز ${TEAMS[w].n} ${g.r} - ${g.b} هالمرة</p><p>التحدي الجاي لفريقك!</p>${me}`;
}
"""

CSS = r"""
/* ---------- island challenge: the green team (never red) ---------- */
.ftg .fb-bug .tm.r{background:linear-gradient(#22b357,#138a3e)}
.ftg .fbsb i.r,.race.ftg .fbsb i.r{background:#1fa64f}
.race.ftg .tgp.r{background:#1fa64f!important}
.race.ftg.tg-r{background:linear-gradient(160deg,#0a3a1c,#1c9446 55%,#0a3a1c)}
.ftg .tghi .tm.r{background:#1fa64f}
.ftg .tg-win h1.r{color:#a6f2c2}
.ftg .tg-pop.r,.ftg .tg-line.l b{background:#1fa64f}.ftg .tg-pan.r{background:linear-gradient(135deg,#1fa64f,#0f6b31)}.ftg .fbgoal.r{--c:#1fa64f}
.ftm{display:inline-flex;gap:3px;vertical-align:middle;font-style:normal}
.ftm u{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.28);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7)}
.ftm u.on{background:#ffd23f;box-shadow:0 0 6px #ffd23f}
.fb-bug .tm .ftm{margin:0 4px}
.ft-ban{position:absolute;left:50%;top:22%;translate:-50% 0;z-index:6;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;opacity:0;scale:.6;transition:opacity .25s,scale .35s cubic-bezier(.3,1.6,.5,1)}
.ft-ban.on{opacity:1;scale:1}
.ft-ban.sm b{font-size:clamp(18px,2.4vw,30px);-webkit-text-stroke:1px var(--c)}
.ft-ban b{font:900 clamp(26px,4.4vw,58px)/1.05 var(--k-f1,inherit);color:#fff;-webkit-text-stroke:2px var(--c);text-shadow:0 0 24px var(--c),0 6px 0 rgba(0,0,0,.25);white-space:nowrap}
.ft-ban small{font:800 clamp(13px,1.6vw,20px)/1.2 var(--k-f1,inherit);color:#fff;background:var(--c);padding:5px 14px;border-radius:99px;box-shadow:0 6px 16px rgba(0,0,0,.25);white-space:nowrap}
.bkstu .ft-ban{top:14%}.bkstu .ft-ban b{font-size:26px;-webkit-text-stroke:1.5px var(--c)}.bkstu .ft-ban small{font-size:12px;padding:3px 10px}
.ft-mvp{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.ft-mvp div{display:flex;flex-direction:column;align-items:center;gap:2px;background:var(--c);color:#fff;border-radius:16px;padding:8px 18px;box-shadow:0 8px 20px rgba(0,0,0,.25)}
.ft-mvp span{font-size:14px;font-weight:700;opacity:.92}.ft-mvp b{font:900 22px var(--k-f1,inherit)}.ft-mvp small{font-size:14px;font-weight:700}
"""



def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", (JS + ENGINE).strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, '🏊 <span>سباق سباحة</span></button>\n',
            '🏊 <span>سباق سباحة</span></button>\n    <button class="btn" id="qFort" title="تحدي الجزيرة: فريقان يتسابقان على جزيرة، كل إجابة صحيحة = كرة ألوان تلوّن لاعب من الفريق الآخر">🏝️ <span>تحدي الجزيرة</span></button>\n')
    s = rep(s, "  $('#qSwim').onclick = () => startRace(null, 'swim');",
            "  $('#qSwim').onclick = () => startRace(null, 'swim');\n  $('#qFort').onclick = () => startRace(null, 'fort');")
    s = rep(s, "mode: mode === 'foot' || mode === 'bask' ? 'tug'", "mode: mode === 'foot' || mode === 'bask' || mode === 'fort' ? 'tug'")
    s = rep(s, "mode === 'bask' ? 'bask' : null, team: mode === 'tug' || mode === 'foot' || mode === 'bask' ? tugSplit() : null",
            "mode === 'bask' ? 'bask' : mode === 'fort' ? 'fort' : null, team: mode === 'tug' || mode === 'foot' || mode === 'bask' || mode === 'fort' ? tugSplit() : null")
    s = rep(s, "  const sq = RACE.sq; if (sq.vis) tg3Stop(); if (sq.vis === 'bask') return drawBaskT(el);",
            "  const sq = RACE.sq; if (sq.vis) tg3Stop(); if (sq.vis === 'fort') return drawFortT(el); el.classList.remove('ftg'); if (FT.g) ftStop(); if (sq.vis === 'bask') return drawBaskT(el);")
    s = rep(s, "  drawRaceFab(); const el = raceEl('raceT'), sq = RACE.sq;\n", "  drawRaceFab(); const el = raceEl('raceT'), sq = RACE.sq; ftSkin(!!(sq && sq.vis === 'fort')); if (!(sq && sq.vis === 'fort')) el.classList.remove('ftg');\n")
    s = rep(s, "function drawRaceS() {\n  const el = raceEl('raceS'), sq = RACE.sq;\n", "function drawRaceS() {\n  const el = raceEl('raceS'), sq = RACE.sq; ftSkin(!!(sq && sq.vis === 'fort')); el.classList.toggle('ftg', !!(sq && sq.vis === 'fort'));\n")
    s = rep(s, "if (FB.g) footStop(); if (CR.g) carStop(); bbStop(); tg3Stop();", "if (FB.g) footStop(); if (CR.g) carStop(); bbStop(); tg3Stop(); ftStop();")
    s = rep(s, "function closeRace() {\n  tg3Stop(); tg3StopS();", "function closeRace() {\n  ftStop(); ftStopS(); ftSkin(false); tg3Stop(); tg3StopS();")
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

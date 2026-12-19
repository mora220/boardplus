"""Jump adventure (🧗 مغامرة القفز) — replaces the plain «كل طالب بسرعته» button with an original 3D platform game.
Same self-paced quiz underneath (sq / sqa / sqk, the worker's scoring, endRace adds the points to the leaderboard):
every student answers at his own pace; each right answer is a run of hops to the next checkpoint flag on a course of
floating sky islands (a quick right answer is a super jump), a wrong answer is a fall into the clouds and a respawn at
the same flag, shown on that student's own screen only.
Our usual game rules: the shared (teacher) screen names only the top five by points, never shows who answered wrong
(no falls there, the other players are nameless avatars), and every student sees his own rank and points.
3D: three.js r128 via loadThree(), engine in dev/obby_engine.js."""

import os
ENGINE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'obby_engine.js'), encoding='utf-8').read().strip()

CSS = r"""
.ob-tags{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3}
.ob-tag{position:absolute;left:0;top:0;display:flex;align-items:center;gap:5px;padding:3px 10px 3px 8px;border-radius:99px;background:rgba(255,255,255,.92);color:#1b2340;font:800 13px/1.25 var(--f-body,system-ui);white-space:nowrap;box-shadow:0 4px 12px -4px rgba(20,40,90,.45)}
.ob-tag i{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 2px #fff}
.ob-tag b{color:#d97706;min-width:12px;text-align:center}
.ob-tag.me{background:#ffd54a;color:#1b2340}.ob-tag.me b{color:#1b2340}
#obS{background:#cdeaff}
#obS .fb-load{background:radial-gradient(circle at 50% 40%,#bfe6ff,#5fb2f0);color:#11325e}
#obS .cr-tower{background:rgba(255,255,255,.9);color:#1b2340;box-shadow:0 12px 30px -14px rgba(20,40,90,.55)}
#obS .cr-tower h4{background:linear-gradient(90deg,#16a34a,#22c55e);color:#fff}
#obS .cr-tower .r{border-top-color:rgba(20,40,90,.08)}
#obS .cr-tower .r em{color:#16794a;font-weight:800}
#obS .cr-tower .r.lk{display:block;font-size:12px;font-weight:700;color:#55607e;text-align:center;padding:6px 10px}
#obS .fb-com{background:rgba(255,255,255,.88);color:#1b2340}
.ob-title{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:4;display:flex;border-radius:12px;overflow:hidden;box-shadow:0 10px 26px -12px rgba(20,40,90,.5);font-family:var(--f-body,system-ui)}
.ob-title b{background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;padding:7px 14px;font-size:15px;font-weight:900;white-space:nowrap}
.ob-title span{background:rgba(255,255,255,.92);color:#1b2340;padding:7px 12px;font-weight:800;white-space:nowrap}
#raceS.obs{background:linear-gradient(180deg,#5fb2f0,#a9dcff 60%,#e6f6ff);color:#11325e}
#raceS.obs .rtop .pill2{background:rgba(255,255,255,.85);color:#11325e}
#raceS.obs .crhi li{background:rgba(255,255,255,.7);color:#11325e}
#raceS.obs .center{color:#11325e}
#raceS.obs .obslot{flex-basis:42vh}
#raceS.obs .fb{inset:auto 0 0 0;min-height:30%;border-radius:22px 22px 0 0;font-size:38px;box-shadow:0 -10px 30px -12px rgba(0,0,0,.35)}
.ob-pos{display:inline-flex;align-items:center;gap:6px;background:#16a34a;color:#fff;border-radius:10px;padding:6px 12px;font-weight:900;box-shadow:0 4px 10px -4px rgba(0,0,0,.3)}
.ob-hud{position:absolute;top:8px;right:10px;left:10px;display:flex;justify-content:space-between;pointer-events:none;z-index:3}
.ob-hud span{background:rgba(255,255,255,.9);color:#11325e;border-radius:10px;padding:5px 10px;font-weight:800;font-size:14px}
.ob-hud span.p{background:#16a34a;color:#fff}
@media (prefers-reduced-motion:reduce){#raceS.obs .fb{animation:none}}
"""

JS = r"""
/* ======================= jump adventure (مغامرة القفز) ======================= */
const OB = { id: null, g: null, s: null, sid: null, seen: null, sseen: null, sh: null, party: null, sparty: null, lead: null, ws: 0 };
const obOk = (sq, sid) => { const m = (RACE.a || {})[sid] || {}; let k = 0; for (let j = 0; j < (sq.n || 0); j++) if (m[j] && m[j].ok) k++; return k };
// the top five by points (same rule as the self-paced board): sid -> place
function obTop5(tot) { const r = {}; denseRank(tot.filter(x => x.pts > 0).map(x => ({ ...x, t: x.pts }))).filter(x => x.pl <= 5).forEach(x => { r[x.sid] = x.pl }); return r }
// players who pressed «ابدأ» and were not taken out; names only for the top five (teacher) — the student sees only himself
function obList(sq, meSid, top) {
  const a = RACE.a || {}, cols = carColors(a), out = sq.out || {}, list = [];
  for (const [sid, m] of Object.entries(a)) {
    if (!m || !m.go || !cols[sid] || out[sid]) continue;
    const pl = top ? top[sid] : 0;
    list.push({ sid, col: cols[sid].col, idx: cols[sid].idx, cp: obOk(sq, sid), me: sid === meSid, name: pl ? ((T.st.get(sid) || {}).info || {}).name || '' : '', rank: pl || 0 });
  }
  return list;
}
function obStop() { if (OB.g) { try { OB.g.stop() } catch (e) {} OB.g = null } OB.id = null }
function obStopS() { if (OB.s) { try { OB.s.stop() } catch (e) {} } OB.s = null; OB.sid = null; OB.sseen = null; OB.sparty = null }
function obEvents(key, onEv) { const seen = OB[key], now = new Set(); OB[key] = now; for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; now.add(k); if (seen && !seen.has(k)) onEv(sid, +j, v, k) } }
// game sounds go through the board's own audio (audio() is opened on the first tap, so iPhone/iPad let it play,
// and it follows the 🔊 volume button); iOS also plays it with the silent switch on while the game is open
function obAudio() { try { const s = navigator.audioSession; if (s && s.type !== 'playback') s.type = 'playback' } catch (e) {} return audio() }
const OBSND = { hop: [[520, 0, .07, .09, 'triangle'], [780, .06, .09, .08, 'triangle']], big: [[300, 0, .08, .07, 'sawtooth'], [500, .06, .08, .07, 'sawtooth'], [800, .12, .08, .07, 'sawtooth'], [1200, .18, .2, .07, 'sawtooth']], flag: [[988, 0, .08, .12], [1319, .07, .24, .12]], fall: [[620, 0, .14, .1, 'triangle'], [420, .12, .16, .1, 'triangle'], [250, .25, .3, .1, 'triangle']], fin: [[523, 0, .14, .13], [659, .13, .14, .13], [784, .26, .14, .13], [1047, .39, .45, .13]] };
function obSnd(k) { if (!obAudio()) return; try { for (const [f, t, d, v, ty] of OBSND[k] || []) SFX.tone(f, t, d, v, ty || 'sine') } catch (e) {} }
function obCom(t) { const c = $('#obCom'); if (c) c.textContent = t }
function obBuild(el, sq) {
  obStop(); if (FB.g) footStop(); if (CR.g) carStop(); swStop(); el.classList.add('tugon', 'fbon', 'caron'); el.dataset.tug = sq.id; OB.id = sq.id; OB.seen = null; OB.lead = null; OB.party = null;
  el.innerHTML = `<div class="tug fbw crw" id="obS"><div class="fb-load">🧗 نجهّز جزر المغامرة…</div><div class="ob-tags" id="obTags"></div>
    <div class="ob-title"><b>🧗 مغامرة القفز</b><span>${esc(sq.title || '')}</span></div>
    <div class="cr-tower" id="obTower"></div><div class="fb-side" id="obAct"></div><div class="fb-com" id="obCom">الكل على جزيرة البداية… اضغطوا «ابدأ» وانطلقوا!</div></div><div class="an" id="obAn"></div>`;
  loadThree().then(() => {
    if (OB.id !== sq.id || !el.querySelector('#obS')) return;
    try { OB.g = obbyEngine(el.querySelector('#obS'), sq, { tags: el.querySelector('#obTags'), onFinish: () => { const t = Date.now(); if (t - (OB.ws || 0) > 1500) { OB.ws = t; obSnd('fin') } } }); el.querySelector('.fb-load').remove(); drawRaceT() }
    catch (e) { console.error(e); el.querySelector('.fb-load').textContent = 'تعذّر تشغيل المغامرة ثلاثية الأبعاد على هذا الجهاز' + (/dbg/.test(location.search) ? ' — ' + (e && e.message) : '') }
  }).catch(() => { const l = el.querySelector('.fb-load'); if (l) l.textContent = 'تعذّر تحميل المغامرة — تحقق من الإنترنت' });
}
function drawObbyT(el) {
  const sq = RACE.sq; if (el.dataset.tug !== sq.id || !el.querySelector('#obS')) obBuild(el, sq);
  const end = sq.st === 'end', n = sq.n || 0, names = sid => { const s = T.st.get(sid); return s ? s.info.name : '—' };
  const tot = raceTotals(RACE.a).filter(x => x.go && !(sq.out || {})[x.sid]), top = obTop5(tot);
  // only right answers move someone on this screen; a wrong answer shows nothing here
  obEvents('seen', (sid, j, v, k) => { if (end || !v.ok || !OB.g) return; OB.g.go(sid, v.p > 1 ? 'super' : 'ok', obOk(sq, sid), k); const t = Date.now(); if (t - (OB.ts || 0) > 350) { OB.ts = t; obSnd(v.p > 1 ? 'big' : 'hop'); if (v.p > 1 && t - (OB.tc || 0) > 2500) { OB.tc = t; try { FX.cheer(.9, .18) } catch (e) {} } } });
  if (OB.g) OB.g.sync(obList(sq, null, top));
  const fin = tot.filter(x => x.n >= n && n > 0).length, lead = Object.keys(top).find(s => top[s] === 1 && Object.values(top).filter(p => p === 1).length === 1);
  if (!end) { const now = Date.now(); if (lead && lead !== OB.lead && OB.lead !== null) { OB.said = now; obCom(`🔥 ${names(lead)} في الصدارة!`) } else if (now - (OB.said || 0) > 5000) obCom(tot.length ? `👥 بدأ ${tot.length} · 🏁 وصل النهاية ${fin}` : 'الكل على جزيرة البداية… اضغطوا «ابدأ» وانطلقوا!'); OB.lead = lead || '' }
  const t5 = denseRank(tot.filter(x => x.pts > 0).map(x => ({ ...x, t: x.pts }))).filter(x => x.pl <= 5), cols = carColors(RACE.a);
  const tw = $('#obTower'); if (tw) tw.innerHTML = `<h4><span>🏆 الخمسة الأوائل</span><span>👥 ${tot.length} · 🏁 ${fin}</span></h4>` + (t5.length ? t5.map(x => `<div class="r"><b>${medal(x.pl - 1)}</b><i style="background:${cols[x.sid] ? cols[x.sid].col : '#999'}"></i><span data-kid="${x.sid}">${esc(names(x.sid))}</span><em>${x.pts.toLocaleString()}</em></div>`).join('') : `<div class="r"><b></b><i></i><span>${tot.length ? 'لم يجب أحد بعد…' : 'بانتظار ضغط الطلاب «ابدأ»'}</span><em></em></div>`) + '<div class="r lk">🔒 يظهر الخمسة الأوائل فقط · كل طالب يرى ترتيبه على جهازه</div>';
  $('#obAn').innerHTML = anHTML(sq, RACE.a); { const rv = el.querySelector('.rq-view'); if (rv && rv._upd) rv._upd() }
  const full = el.classList.contains('fbfull');
  $('#obAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button><button class="rbtn" id="fbFull">${full ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` + (end ? '<button class="rbtn red" id="obExit">✕ خروج</button>' : '<button class="rbtn" id="rcHide">إغلاق مؤقت</button><button class="rbtn red" id="rcEnd">⏹ إنهاء اللعبة</button>');
  el.querySelector('#fbFull').onclick = () => footFull(el, !el.classList.contains('fbfull'));
  { const x = el.querySelector('#obExit'); if (x) x.onclick = () => { footFull(el, false); closeRace() } }
  const c = el.querySelector('#rcEnd'); if (c) c.onclick = endRace;
  const h = el.querySelector('#rcHide'); if (h) h.onclick = () => { RACE.open = false; el.hidden = true; drawRaceFab() };
  if (end && !el.querySelector('.tg-win') && OB.party !== sq.id) { OB.party = sq.id; OB.g && OB.g.party(); try { FX.fanfare(); FX.cheer(1.8, .3) } catch (e) {} obCom('🏆 احتفال خط النهاية!'); setTimeout(() => {
    if (RACE.sq !== sq || el.querySelector('.tg-win') || !el.querySelector('#obS')) return;
    const ov = document.createElement('div'); ov.className = 'tg-win'; const w = t5.filter(x => x.pl === 1);
    ov.innerHTML = `<div class="cup">🏆</div><h1>${w.length ? `${w.map(x => esc(names(x.sid))).join(' و')} بطل المغامرة! 🧗` : 'انتهت المغامرة'}</h1>
      ${t5.length ? `<div class="t5">${t5.map(x => `<div><span>${medal(x.pl - 1)}</span><i class="dot" style="background:${(cols[x.sid] || {}).col || '#999'}"></i><b data-kid="${x.sid}">${esc(names(x.sid))}</b><span class="pts">${x.pts.toLocaleString()}</span></div>`).join('')}</div>` : ''}
      <p style="margin:0;font-weight:700;opacity:.9">🔒 يظهر الخمسة الأوائل فقط · كل طالب يرى ترتيبه على جهازه</p>
      <div style="display:flex;gap:10px"><button class="rbtn" id="tgHard" style="background:#e0244f">📉 الأسئلة الأقل إجابة صحيحة</button><button class="rbtn" id="tgOk">إغلاق</button></div>`;
    el.querySelector('#obS').appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace;
    ov.querySelector('#tgHard').onclick = () => { ov.remove(); const o = hardOrder(sq, RACE.a); if (o.length) rqOpen(o[0], o); else toast('لا توجد إجابات بعد') };
    setTimeout(() => { FX.fanfare(); confetti() }, 300);
  }, 6000) }
}
/* student: his own adventurer, the camera behind him; the others are nameless kids on the same course */
const obSlot = sq => sq.vis === 'obby' && ((RACE.a || {})[S.sid] || {}).go ? '<div class="fbslot crslot obslot"></div>' : '';
function obMount(el, sq) {
  const slot = el.querySelector('.obslot'); if (!slot) return;
  if (!OB.sh) { OB.sh = document.createElement('div'); OB.sh.className = 'fbstu crstu'; OB.sh.innerHTML = '<div class="ob-tags"></div><div class="ob-hud"><span class="p" id="obMeP"></span><span id="obMeQ"></span></div>' }
  slot.appendChild(OB.sh);
  if (OB.sid !== sq.id) { obStopS(); OB.sid = sq.id; loadThree().then(() => { if (OB.sid !== sq.id || OB.s) return; try { OB.s = obbyEngine(OB.sh, sq, { lite: true, tags: OB.sh.querySelector('.ob-tags'), onHop: k => { if (k !== 'run') obSnd(k === 'big' ? 'big' : 'hop') }, onFlag: (i, f) => obSnd(f ? 'fin' : 'flag') }); obStuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
  obStuSync(sq);
}
function obStuSync(sq) {
  const ok = obOk(sq, S.sid), p = OB.sh && OB.sh.querySelector('#obMeP'), q = OB.sh && OB.sh.querySelector('#obMeQ');
  if (p) p.textContent = `🚩 ${ok} / ${sq.n}`;
  if (q) { const m = (RACE.a || {})[S.sid] || {}; let d = 0; while (d < sq.n && m[d]) d++; q.textContent = d >= sq.n ? '🏁 خلصت المغامرة' : `السؤال ${d + 1} / ${sq.n}` }
  if (!OB.s || OB.sid !== sq.id) return;
  obEvents('sseen', (sid, j, v, k) => { if (sq.st === 'end') return; if (sid === S.sid) OB.s.go(sid, v.ok ? (v.p > 1 ? 'super' : 'ok') : 'fall', obOk(sq, sid), k); else if (v.ok) OB.s.go(sid, 'ok', obOk(sq, sid), k) });
  OB.s.sync(obList(sq, S.sid, null)); if (sq.st === 'end' && !OB.sparty) { OB.sparty = sq.id; OB.s.party() }
}
// the moment his own answer is marked: jump (or fall) at once, under the feedback banner
function obAnswer(v) { const sq = RACE.sq; if (!sq || sq.vis !== 'obby' || !OB.s || RACE.li == null) return; if (!v.ok) setTimeout(() => obSnd('fall'), 350); OB.s.go(S.sid, v.ok ? (v.p > 1 ? 'super' : 'ok') : 'fall', obOk(sq, S.sid), S.sid + ':' + RACE.li) }
function obTop(sq) { obStuSync(sq); return '<span class="grow"></span>' }
function obHello() { return `<div class="crhi"><div class="car">🧗</div><h1>مغامرة القفز!</h1><ul><li>🚀 اضغط «ابدأ» وانطلق على جزر السحاب</li><li>✅ كل إجابة صحيحة = تقفز للعلم اللي بعده</li><li>⚡ الإجابة الصحيحة السريعة = قفزة خارقة ونقاط أكثر</li><li>💨 الإجابة الخطأ = تقع وترجع لنفس العلم (على شاشتك بس)</li><li>🏆 الترتيب بالنقاط، والشاشة الكبيرة تعرض الخمسة الأوائل فقط</li></ul></div>` }
"""

# preview/demo mode (no server): grade the self-paced answers like the worker's sqMark, so the game can be tried there
LOCAL = r"""  const localSqMark = o => {
    const m = /^sessions\/([^/]+)\/sqa\/([^/]+)\/(\d+)$/.exec(o[0] || ''), v = o[1]; if (!m || !v || typeof v !== 'object' || 'ok' in v) return o;
    const b = `sessions/${m[1]}`, sq = getAt(b + '/sq') || {}, mine = getAt(`${b}/sqa/${m[2]}`) || {}, i = +m[3], now = Date.now();
    const start = i === 0 ? ((mine.go && +mine.go.at) || +sq.at || now) : ((mine[i - 1] && +mine[i - 1].at) || now);
    const lim = +((sq.lim || [])[i]) || 30, dt = Math.max(0, (now - start) / 1000), key = getAt(`${b}/sqk/${i}`) || '';
    const ok = !!v.c && v.c === key && dt <= lim + 4; let streak = 0; for (let j = i - 1; j >= 0 && mine[j] && mine[j].ok; j--) streak++;
    const pts = ok ? Math.round(500 + 500 * Math.max(0, 1 - dt / lim)) + Math.min(streak, 5) * 50 : 0;
    return [o[0], { c: v.c || '', at: now, ok, k: key, dt: Math.round(dt * 10) / 10, pts, p: ok ? (dt <= lim / 4 ? 2 : 1) : 0, s: ok ? streak + 1 : 0 }];
  };
  const write = ops => { ops = ops.map(localSqMark); apply(ops); if (bc) bc.postMessage({ ops }); return Promise.resolve() };"""

I18N = '"مغامرة القفز": "Jump adventure", "مغامرة القفز: كل طالب يحل بسرعته، وكل إجابة صحيحة تقفز به بين جزر السحاب": "Jump adventure: every student answers at their own pace, and each right answer jumps them across the sky islands", "كل طالب يقفز بين جزر السحاب بإجاباته الصحيحة، بسرعته.": "Every student hops across the sky islands with their right answers, at their own pace.", '


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", (JS + ENGINE).strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, 'const I18N = {', 'const I18N = {' + I18N)
    # the button and the home page card: «كل طالب بسرعته» becomes «مغامرة القفز» (same self-paced quiz underneath)
    s = rep(s, '<button class="btn" id="qRace" title="كويز السباق: كل طالب يحل الأسئلة بسرعته">🏁 <span>كل طالب بسرعته</span></button>',
            '<button class="btn" id="qRace" title="مغامرة القفز: كل طالب يحل بسرعته، وكل إجابة صحيحة تقفز به بين جزر السحاب">🧗 <span>مغامرة القفز</span></button>')
    s = rep(s, "  $('#qRace').onclick = () => startRace();", "  $('#qRace').onclick = () => startRace(null, 'obby');")
    s = rep(s, '<span class="em">🏁</span><b>كل طالب بسرعته</b><span>كل طالب يحل الأسئلة بترتيبه، والأسرع والأدق يتصدر.</span>',
            '<span class="em">🧗</span><b>مغامرة القفز</b><span>كل طالب يقفز بين جزر السحاب بإجاباته الصحيحة، بسرعته.</span>')
    s = rep(s, "mode === 'car' || mode === 'swim' ? 'race'", "mode === 'car' || mode === 'swim' || mode === 'obby' ? 'race'")
    s = rep(s, "mode === 'swim' ? 'swim' :", "mode === 'swim' ? 'swim' : mode === 'obby' ? 'obby' :")
    # teacher
    s = rep(s, "  if (sq.mode === 'tug') { if (CR.g) carStop(); el.classList.remove('caron'); return drawTugT(el) }",
            "  if (sq.vis !== 'obby') obStop();\n  if (sq.mode === 'tug') { if (CR.g) carStop(); el.classList.remove('caron'); return drawTugT(el) }")
    s = rep(s, "  if (sq.vis === 'swim') { if (CR.g) carStop(); return drawSwimT(el) }\n  swStop();\n",
            "  if (sq.vis === 'swim') { if (CR.g) carStop(); return drawSwimT(el) }\n  if (sq.vis === 'obby') { if (CR.g) carStop(); return drawObbyT(el) }\n  swStop();\n")
    s = rep(s, "function closeRace() {\n  ftStop();", "function closeRace() {\n  obStop(); obStopS(); ftStop();")
    s = rep(s, "#raceT #swAct'", "#raceT #swAct, #raceT #obAct'")
    # students
    s = rep(s, "swStopS(); tg3StopS(); ftStopS(); return }", "swStopS(); tg3StopS(); ftStopS(); obStopS(); return }")
    s = rep(s, "sq.vis !== 'swim' && sq.vis !== 'fort' ? `<button type=\"button\" class=\"pill2 rgsw\"", "sq.vis !== 'swim' && sq.vis !== 'fort' && sq.vis !== 'obby' ? `<button type=\"button\" class=\"pill2 rgsw\"")
    s = rep(s, ": sq.vis === 'swim' ? swTop(sq) : '<span class=\"grow\"></span>'}", ": sq.vis === 'swim' ? swTop(sq) : sq.vis === 'obby' ? obTop(sq) : '<span class=\"grow\"></span>'}")
    s = rep(s, "el.classList.toggle('sws', sq.vis === 'swim') }", "el.classList.toggle('sws', sq.vis === 'swim'); el.classList.toggle('obs', sq.vis === 'obby') }")
    s = rep(s, "if (sq.vis === 'fort') queueMicrotask(() => ftMount(el, sq));", "if (sq.vis === 'fort') queueMicrotask(() => ftMount(el, sq)); if (sq.vis === 'obby') queueMicrotask(() => obMount(el, sq));")
    s = rep(s, ": sq.vis === 'swim' ? swHello(sq) : `<h1>🏁 استعد!</h1>", ": sq.vis === 'swim' ? swHello(sq) : sq.vis === 'obby' ? obHello(sq) : `<h1>🏁 استعد!</h1>")
    s = rep(s, "sq.vis === 'swim' || sq.vis === 'fort' ? '' : `<p><b>🎮 اختر طريقة اللعب", "sq.vis === 'swim' || sq.vis === 'fort' || sq.vis === 'obby' ? '' : `<p><b>🎮 اختر طريقة اللعب")
    assert s.count("swSlot(sq) + ftSlot(sq) + ") == 2
    s = s.replace("swSlot(sq) + ftSlot(sq) + ", "swSlot(sq) + ftSlot(sq) + obSlot(sq) + ")
    s = rep(s, "sq.vis !== 'swim' && sq.vis !== 'fort') return rgQuestion(", "sq.vis !== 'swim' && sq.vis !== 'fort' && sq.vis !== 'obby') return rgQuestion(")
    s = rep(s, ": RACE.sq && RACE.sq.vis === 'swim' ? (v.p > 1 ? '⚡ انطلاقة قوية!' : '🏊 صح! تتقدّم') :", ": RACE.sq && RACE.sq.vis === 'swim' ? (v.p > 1 ? '⚡ انطلاقة قوية!' : '🏊 صح! تتقدّم') : RACE.sq && RACE.sq.vis === 'obby' ? (v.p > 1 ? '🚀 قفزة خارقة!' : '🧗 قفزة ناجحة!') :")
    s = rep(s, ": RACE.sq && RACE.sq.vis === 'swim' ? '💦 ابتلعت الماء!' :", ": RACE.sq && RACE.sq.vis === 'swim' ? '💦 ابتلعت الماء!' : RACE.sq && RACE.sq.vis === 'obby' ? '💨 وقعت! ترجع لنفس العلم' :")
    s = rep(s, "el.appendChild(d); RACE.fb = true; FX.react(v, el);", "el.appendChild(d); RACE.fb = true; FX.react(v, el); obAnswer(v);")
    s = rep(s, "key === 'end' ? `<h1>${medal(me)}</h1>", "key === 'end' ? `<h1>${me < 3 || sq.vis !== 'obby' ? medal(me) : '🏅'}</h1>")
    # rank 4+ would read «5 5 من 9» (medal() falls back to the number), so the jump game shows a medal there
    s = rep(s, '<span class="pill2">${medal(me)} ${me + 1} من ${tot.length}</span>', '<span class="pill2">${me < 3 || sq.vis !== \'obby\' ? medal(me) : \'🏅\'} ${me + 1} من ${tot.length}</span>')
    # demo mode grades too
    s = rep(s, "  const write = ops => { apply(ops); if (bc) bc.postMessage({ ops }); return Promise.resolve() };", LOCAL)
    return s

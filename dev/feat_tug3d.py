"""شد الحبل ثلاثي الأبعاد (🪢) — the plain tug-of-war game drawn live in three.js (engine in dev/tug_engine.js).
The game's rules, teams and scoring are unchanged (tugState / tugPull / tugFinish); only the scene is new:
a sunset grass field with a mud pit in the middle, chalk centre line and dashed team finish lines with flags,
a real rope that sags, trembles under tension and jerks on every pull, two teams of up to six pullers leaning
back with heels dug in (they heave together on each right answer), a referee with a whistle, a wooden
grandstand of fans that bounce with the pulls, team banners and waving flags. At the end the losers are pulled
off their feet into the grass with a mud splash, the winners jump with fists up, and confetti falls.
Sounds are continuous and real (CC0 Freesound clips, public/snd/tg_*.mp3, sources in CREDITS.txt): an outdoor
crowd egging on the teams, a marching drum loop whose tempo and level rise with the tension, rope friction that
grows with the heat of the pull, the rope snapping tight on each pull with the team's heave shout, the referee's whistle, students cheering and a
mud splat. The game's sound button sets their level. The 2D panels stay on top; if 3D can't run, the old 2D
scene is shown. A drone camera circles the teams every 20-30 s; full-screen button as in the other 3D games. Students in the plain tug see the same scene, lighter, above their questions."""

import os, re
HERE = os.path.dirname(__file__)
ENGINE = open(os.path.join(HERE, 'tug_engine.js'), encoding='utf-8').read()
_b = open(os.path.join(HERE, 'bask_engine.js'), encoding='utf-8').read()
PEOPLE = _b[_b.index('  /* ---------- people ---------- */'):_b.index('  const P = []; const homeX')]
assert 'function mkPlayer' in PEOPLE and 'function faceTex' in PEOPLE
ENGINE = ENGINE.replace('  /*PEOPLE*/\n', PEOPLE)

CSS = r"""
.tg3d{position:absolute;inset:0;z-index:1}.tg3d canvas{display:block;width:100%!important;height:100%!important}
.tug.t3 .tg-sky,.tug.t3 .tg-crowd,.tug.t3 .tg-field{display:none}
.tug.t3 .tg-mid2 .t{text-shadow:0 3px 8px rgba(0,0,0,.45)}
.tug .tg-load3{position:absolute;inset:auto 0 46% 0;z-index:2;text-align:center;color:#fff;font:900 20px var(--f-display);text-shadow:0 2px 6px rgba(0,0,0,.4)}
#raceT.fbfull .tug{position:fixed;inset:0;height:auto;z-index:60}
.tgstu{position:absolute;inset:0}.tgstu canvas{display:block;width:100%!important;height:100%!important}
"""

JS = r"""
/* ======================= tug of war in 3D (three.js) ======================= */
const TG3 = { id: null, g: null, s: null, sid: null, sh: null, sseen: null };
function tg3Stop() { if (TG3.g) { try { TG3.g.stop() } catch (e) {} TG3.g = null } TG3.id = null }
function tg3Mount(el, sq) {
  tg3Stop(); TG3.id = sq.id; const sc = el.querySelector('#tugS'); if (!sc) return;
  const host = document.createElement('div'); host.className = 'tg3d'; sc.prepend(host);
  const ld = document.createElement('div'); ld.className = 'tg-load3'; ld.textContent = '🪢 يجهّز الملعب…'; sc.appendChild(ld);
  const fail = () => { ld.remove(); host.remove(); sc.classList.remove('t3'); FX.whistle(.7); FX.cheer(1.6, .3) };
  loadThree().then(() => {
    if (TG3.id !== sq.id || !host.isConnected) return;
    try { TG3.g = tgEngine(host, sq); sc.classList.add('t3'); ld.remove(); drawRaceT() } catch (e) { console.error(e); fail() }
  }).catch(fail);
}
/* the student: the same rope, lighter */
function tg3StopS() { if (TG3.s) { try { TG3.s.stop() } catch (e) {} } TG3.s = null; TG3.sid = null; TG3.sseen = null }
const tgSlot = sq => sq.mode === 'tug' && !sq.vis && (sq.team || {})[S.sid] ? '<div class="bkslot"></div>' : '';
function tg3MountS(el, sq) {
  const slot = el.querySelector('.bkslot'), tm = (sq.team || {})[S.sid]; if (!slot || !tm) return;
  if (!TG3.sh) { TG3.sh = document.createElement('div'); TG3.sh.className = 'tgstu' }
  slot.appendChild(TG3.sh);
  if (TG3.sid !== sq.id || !TG3.s) { tg3StopS(); TG3.sid = sq.id; loadThree().then(() => { if (TG3.sid !== sq.id || TG3.s) return; try { TG3.s = tgEngine(TG3.sh, sq, { lite: true }); tg3StuSync(sq) } catch (e) { console.error(e) } }).catch(() => {}) }
}
function tg3StuSync(sq) {
  if (!TG3.s || TG3.sid !== sq.id) return; const team = sq.team || {}, seen = TG3.sseen, st = tugState(sq, RACE.a); TG3.sseen = new Set();
  for (const [sid, m] of Object.entries(RACE.a || {})) for (const [j, v] of Object.entries(m || {})) if (/^\d+$/.test(j) && v) { const k = sid + ':' + j; TG3.sseen.add(k); if (seen && !seen.has(k) && v.ok && team[sid] && sq.st !== 'end') TG3.s.pull(team[sid], v.p || 1) }
  TG3.s.setTeams(st.S.r.sz, st.S.b.sz); TG3.s.setOff(st.off); if (sq.st === 'end' && sq.win) TG3.s.final(sq.win);
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", (JS + ENGINE).strip() + "\n\n/* ======================= STUDENT ======================= */")
    # teacher: mount the 3D scene into the tug board (the 2D panels stay on top)
    s = rep(s, "  FX.whistle(.7); setTimeout(() => tugBanner('🪢 ابدأوا الشد!'), 200); FX.cheer(1.6, .3);\n}",
            "  tg3Mount(el, sq); setTimeout(() => tugBanner('🪢 ابدأوا الشد!'), 200);\n}")
    s = rep(s, "function drawTugT(el) {\n  const sq = RACE.sq;", "function drawTugT(el) {\n  const sq = RACE.sq; if (sq.vis) tg3Stop();")
    s = rep(s, "  $('#tgMove').style.transform = `translateX(${off * maxS}%)`;\n",
            "  $('#tgMove').style.transform = `translateX(${off * maxS}%)`;\n  if (TG3.g) { TG3.g.setTeams(st.S.r.sz, st.S.b.sz); TG3.g.setOff(st.off); if (end && sq.win) TG3.g.final(sq.win) }\n")
    s = rep(s, "  const r = tm.getBoundingClientRect(), S0 = sc.getBoundingClientRect();\n  for (let i = 0; i < 6; i++) {",
            "  let r = tm.getBoundingClientRect(); const S0 = sc.getBoundingClientRect();\n  if (TG3.g) { TG3.g.pull(t, p); const q = TG3.g.scr(t); r = { left: S0.left + q.x - 110, width: 220, top: S0.top + q.y, bottom: S0.top + q.y + 140 } }\n  if (!TG3.g) for (let i = 0; i < 6; i++) {")
    s = rep(s, "if (now - TUG.last > 260) { TUG.last = now; FX.heave(); FX.cheer(.9, .18) }", "if (!TG3.g && now - TUG.last > 260) { TUG.last = now; FX.heave(); FX.cheer(.9, .18) }")
    s = rep(s, "    el.appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace; ov.querySelector('#tgHard')",
            "    if (TG3.g) { ov.style.visibility = 'hidden'; setTimeout(() => { ov.style.visibility = '' }, 3600) }\n    el.appendChild(ov); ov.querySelector('#tgOk').onclick = closeRace; ov.querySelector('#tgHard')")
    s = rep(s, "    FX.whistle(.9); setTimeout(() => { FX.fanfare(); FX.cheer(2.6, .38); SFX.applause(); confetti() }, 600); setTimeout(confetti, 1500);",
            "    const g3 = !!TG3.g; if (!g3) FX.whistle(.9); setTimeout(() => { FX.fanfare(); if (!g3) { FX.cheer(2.6, .38); SFX.applause() } confetti() }, g3 ? 3600 : 600); setTimeout(confetti, g3 ? 4500 : 1500);")
    s = rep(s, "if (FB.g) footStop(); if (CR.g) carStop(); bbStop();", "if (FB.g) footStop(); if (CR.g) carStop(); bbStop(); tg3Stop();")
    s = rep(s, "function closeRace() {\n  footStop();", "function closeRace() {\n  tg3Stop(); tg3StopS(); footStop();")
    # full screen, like the other 3D games
    s = rep(s, r'''  $('#tgAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button>` + (end ? '' : '<button class="rbtn red" id="rcEnd">⏹ إنهاء</button><button class="rbtn" id="rcHide">إغلاق مؤقت</button>');''',
            r'''  $('#tgAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button>` + (TG3.g ? `<button class="rbtn" id="fbFull">${el.classList.contains('fbfull') ? '🗗 تصغير' : '⛶ ملء الشاشة'}</button>` : '') + (end ? '' : '<button class="rbtn red" id="rcEnd">⏹ إنهاء</button><button class="rbtn" id="rcHide">إغلاق مؤقت</button>');
  { const f = el.querySelector('#fbFull'); if (f) f.onclick = () => footFull(el, !el.classList.contains('fbfull')) }''')
    # students
    s = rep(s, "footStopS(); carStopS(); bbStopS(); swStopS(); return }", "footStopS(); carStopS(); bbStopS(); swStopS(); tg3StopS(); return }")
    s = rep(s, "  const tm = (sq.team || {})[S.sid], st = tugState(sq, RACE.a);\n  return `<span class=\"pill2 tgp",
            "  const tm = (sq.team || {})[S.sid], st = tugState(sq, RACE.a); if (!sq.vis) tg3StuSync(sq);\n  return `<span class=\"pill2 tgp")
    n = s.count("el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + ")
    assert n == 2, n
    s = s.replace("el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + ", "el.innerHTML = top + footSlot(sq) + carSlot(sq) + bbSlot(sq) + tgSlot(sq) + ")
    s = rep(s, "if (sq.vis === 'bask') queueMicrotask(() => bbMount(el, sq));", "if (sq.vis === 'bask') queueMicrotask(() => bbMount(el, sq)); if (sq.mode === 'tug' && !sq.vis) queueMicrotask(() => tg3MountS(el, sq));")
    return s

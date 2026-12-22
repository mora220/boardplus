# Free play: a student who has answered every question no longer just waits; he can play the same game with its
# ordinary rules, just for fun, against the computer on his own device. Nothing is saved, nothing reaches the
# teacher, and it closes by itself when the teacher ends the game.
# Games so far: «مغامرة القفز» (obby).

CODE = r'''
/* ======================= free play after the quiz (just for fun, against the computer) ======================= */
const FP = { g: null, tm: [], vis: '', bots: [] };
const FP_GAMES = { obby: { t: '🧗 مغامرة القفز', go: fpObby }, plat: { t: '🏃 سباق المنصّات', go: fpPlat }, fort: { t: '🏝️ تحدي الجزيرة', go: fpFort }, foot: { t: '⚽ كرة القدم', go: o => fpFoot(o, false) }, rl: { t: '🚀 روكيت ليق', go: o => fpFoot(o, true) }, '': { t: '💪 شد الحبل', go: fpTug }, bask: { t: '🏀 كرة السلة', go: fpBask }, swim: { t: '🏊 السباحة', go: fpSwim } };
const fpKey = sq => sq.vis === 'foot' && sq.rl ? 'rl' : sq.mode === 'tug' && !sq.vis ? '' : sq.vis || 'none';
const fpBtn = sq => (sq = { vis: fpKey(sq) }, FP_GAMES[sq.vis]) ? `<button class="btn pri fp-go" id="fpGo" type="button">🎮 العب ${FP_GAMES[sq.vis].t.replace(/^\S+\s/, '')} للتسلية</button><p class="muted" style="font-size:13px;margin-top:6px">لحد ما زمايلك يخلصوا — لعب بس، مش هيأثر على نقاطك</p>` : '';
function fpClose() {
  FP.tm.forEach(t => { clearInterval(t); clearTimeout(t) }); FP.tm = [];
  if (FP.g) { try { FP.g.stop() } catch (e) {} FP.g = null }
  const o = document.getElementById('fpOv'); if (o) o.remove(); document.body.classList.remove('fpon'); FP.on = false; if (FP.vis === 'fort' && !(RACE.sq && RACE.sq.vis === 'fort')) { try { ftSkin(false) } catch (e) {} } FP.vis = '';
}
function fpOpen(vis) {
  fpClose(); const G = FP_GAMES[vis]; if (!G) return; FP.vis = vis; FP.on = true;
  const o = document.createElement('div'); o.id = 'fpOv';
  o.innerHTML = `<div class="fp-top"><b>${G.t} · للتسلية</b><span id="fpInfo"></span><button class="fp-x" id="fpX" type="button" aria-label="إغلاق">✕</button></div><div class="fp-host"></div><div class="fp-msg" id="fpMsg" hidden></div><div class="fp-ctl" id="fpCtl"></div>`;
  document.body.appendChild(o); document.body.classList.add('fpon'); o.querySelector('#fpX').onclick = fpClose;
  audio(); loadThree().then(() => { if (FP.on && FP.vis === vis && document.getElementById('fpOv') === o) G.go(o) }).catch(() => { o.querySelector('.fp-host').innerHTML = '<p class="fp-err">تعذّر تحميل اللعبة — تحقق من الإنترنت</p>' });
}
function fpMsg(html, btns) { const m = document.getElementById('fpMsg'); if (!m) return; m.hidden = !html; m.innerHTML = html ? `<div>${html}</div>${btns || ''}` : '' }
function fpToast(t) { const o = document.getElementById('fpOv'); if (!o) return; const i = document.createElement('i'); i.className = 'fp-toast'; i.textContent = t; o.appendChild(i); setTimeout(() => i.remove(), 1800) }

/* ---------- «مغامرة القفز»: hold the button, let go when the needle is in the green, reach the trophy before the computer ---------- */
function fpObby(o) {
  const host = o.querySelector('.fp-host'), N = 8, ME = 'me';
  host.innerHTML = '<div class="ob-tags"></div>';
  const order = [], bots = [{ sid: 'b1', name: '🤖 سريع', col: '#4cc9f0' }, { sid: 'b2', name: '🤖 نطّاط', col: '#ff6b6b' }, { sid: 'b3', name: '🤖 هادي', col: '#b388ff' }];
  const g = FP.g = obbyEngine(host, { id: 'fp' + Date.now(), n: N }, { lite: true, tags: host.querySelector('.ob-tags'),
    onHop: k => { if (k !== 'run') obSnd(k === 'big' ? 'big' : 'hop') }, onFlag: (i, f) => { obSnd(f ? 'fin' : 'flag'); info() },
    onFinish: sid => { if (order.includes(sid)) return; order.push(sid); const b = bots.find(x => x.sid === sid); if (b) fpToast(`${b.name} وصل للكأس!`); if (sid === ME) done() } });
  g.sync([{ sid: ME, me: true, col: '#ffd54a', idx: 0, cp: 0 }, ...bots.map((b, i) => ({ sid: b.sid, col: b.col, idx: i + 1, name: b.name, cp: 0 }))]);
  const info = () => { const J = g.jumpInfo(ME), at = J ? J.at : order.includes(ME) ? N : null, e = document.getElementById('fpInfo'); if (e && at != null) e.textContent = `🚩 ${at} / ${N}` };
  const ctl = o.querySelector('#fpCtl');
  ctl.innerHTML = `<div class="fp-meter"><i class="z"></i><i class="n"></i></div><button class="fp-big" id="fpJump" type="button">⬆️ اضغط مطوّلًا وسيب عند الأخضر</button>`;
  const z = ctl.querySelector('.z'), nd = ctl.querySelector('.n'), btn = ctl.querySelector('#fpJump');
  let J = null, maxD = 1, hold = 0, t0 = 0, raf = 0, k = 0, hk = '';
  const aim = () => { J = g.jumpInfo(ME); if (!J) { z.style.width = '0'; return } const key = J.at + ':' + J.j; if (key !== hk) { hk = key; maxD = J.need * (1.55 + Math.random() * .55) } maxD = Math.max(maxD, (J.need + J.tol) * 1.08); z.style.left = ((J.need - J.tol) / maxD * 100) + '%'; z.style.width = (2 * J.tol / maxD * 100) + '%' };
  const tick = () => { if (!hold) return; k = 1 - Math.abs(((performance.now() - t0) / 1000 * 1.25) % 2 - 1); nd.style.left = (k * 100) + '%'; raf = requestAnimationFrame(tick) };
  btn.onpointerdown = e => { e.preventDefault(); if (hold || order.includes(ME)) return; aim(); if (!J) return; hold = 1; t0 = performance.now(); btn.classList.add('on'); tick() };
  const up = () => { if (!hold) return; hold = 0; cancelAnimationFrame(raf); btn.classList.remove('on'); const r = g.jump(ME, k * maxD); if (!r) return;
    if (!r.ok) { setTimeout(() => obSnd('fall'), 350); fpToast(r.short ? '💨 قصيرة! رجعت للعلم' : '💨 طويلة أوي! رجعت للعلم') } else if (r.perfect) fpToast('⚡ قفزة مثالية!') ; setTimeout(info, 900) };
  btn.onpointerup = up; btn.onpointerleave = up; btn.onpointercancel = up;
  // the computer players: most of their jumps land, some fall
  const next = {}; bots.forEach((b, i) => next[b.sid] = performance.now() + 1500 + i * 400);
  FP.tm.push(setInterval(() => { if (!hold) aim() }, 120));   // the green zone follows the moving islands
  FP.tm.push(setInterval(() => { const now = performance.now(); for (const b of bots) { if (now < next[b.sid] || order.includes(b.sid)) continue; const I = g.jumpInfo(b.sid); if (!I) continue;
    const okj = Math.random() < (b.sid === 'b1' ? .8 : b.sid === 'b2' ? .72 : .66); g.jump(b.sid, okj ? I.need + (Math.random() - .5) * I.tol : I.need + (Math.random() < .5 ? -1 : 1) * (I.tol + .7)); next[b.sid] = now + 1100 + Math.random() * 1300 } }, 200));
  function done() { const pl = order.indexOf(ME) + 1, e = document.getElementById('fpInfo'); if (e) e.textContent = `🚩 ${N} / ${N}`; z.style.width = '0'; g.party(); obSnd('fin'); confetti();
    fpMsg(`<b style="font-size:26px">${pl === 1 ? '🏆 المركز الأول!' : pl === 2 ? '🥈 المركز التاني' : pl === 3 ? '🥉 المركز التالت' : '🏁 وصلت!'}</b><p>وصلت للكأس ${pl === 1 ? 'قبل الكمبيوتر 💪' : ''}</p>`, '<button class="btn pri" id="fpAgain" type="button">🔁 العب تاني</button>');
    const a = document.getElementById('fpAgain'); if (a) a.onclick = () => fpOpen('obby') }
  info();
}
/* ---------- «سباق المنصّات»: your hero runs by himself, you tap to jump over pits and beetles, race the computer to the trophy gate ---------- */
function fpPlat(o) {
  const host = o.querySelector('.fp-host'); host.classList.add('pfw');
  let fin = null; const t0 = performance.now(), dur = 38 + Math.random() * 8;
  const g = FP.g = platEngine(host, { id: 'fp' + Date.now(), n: 10 }, { man: 'r', names: false, snd: pfSnd,
    onFall: () => fpToast('😵 وقعت! رجعت ورا شوية'), onHurt: () => fpToast('🪲 اقفز فوق الخنفسة!'),
    onFinish: t => { if (fin) return; fin = t; g.final(t); end(t) } });
  FP.tm.push(setInterval(() => { if (fin) return; g.sync({ L: 1, b: { sz: 1, p: Math.min(1, (performance.now() - t0) / 1000 / dur) } });
    const p = g.pos('r'), e = document.getElementById('fpInfo'); if (p && e) e.textContent = `⭐ ${p.stars} · ${Math.round(p.f * 100)}%` }, 100));
  const ctl = o.querySelector('#fpCtl');
  ctl.innerHTML = `<div class="fp-leg"><span style="color:#86efac">● أنت فوق</span><span style="color:#d8b4fe">● الكمبيوتر تحت</span></div><button class="fp-big" id="fpJump" type="button">⬆️ اقفز</button>`;
  const btn = ctl.querySelector('#fpJump'), jump = e => { if (e) e.preventDefault(); if (!fin) { g.jump(); btn.classList.add('on'); setTimeout(() => btn.classList.remove('on'), 120) } };
  btn.onpointerdown = jump; host.onpointerdown = jump;
  const key = e => { if (e.code === 'Space' || e.code === 'ArrowUp') { if (!document.getElementById('fpOv')) return document.removeEventListener('keydown', key); jump(e) } }; document.addEventListener('keydown', key);
  function end(t) { setTimeout(() => { if (FP.g !== g) return; const p = g.pos('r'); confetti();
    fpMsg(t === 'r' ? `<b style="font-size:26px">🏆 كسبت الكمبيوتر!</b><p>جمعت ⭐ ${p ? p.stars : 0} نجمة</p>` : `<b style="font-size:24px">🤖 الكمبيوتر وصل الأول</b><p>المرة الجاية تكسبه! جمعت ⭐ ${p ? p.stars : 0}</p>`, '<button class="btn pri" id="fpAgain" type="button">🔁 العب تاني</button>');
    const a = document.getElementById('fpAgain'); if (a) a.onclick = () => fpOpen('plat') }, 1600) }
}
/* ---------- «تحدي الجزيرة»: walk with the joystick, fire paint at the nearest rival in front of you; 3 hits = fully coloured; 2 minutes ---------- */
function fpFort(o) {
  const host = o.querySelector('.fp-host'), DUR = 120; let t0 = performance.now(), over = false;
  try { ftSkin(true) } catch (e) {}
  const g = FP.g = ftEngine(host, { id: 'fp' + Date.now(), n: 10, team: {} }, { play: true, lite: true,
    onScore: (t, me) => { if (me) fpToast('😂 اتلوّنت! روح اغسل وارجع') } });
  const ctl = o.querySelector('#fpCtl'); ctl.classList.add('fp-row');
  ctl.innerHTML = `<div class="fp-joy" id="fpJoy"><i></i></div><button class="fp-fire" id="fpFire" type="button">🎨<small>اضرب</small></button>`;
  const joy = ctl.querySelector('#fpJoy'), knob = joy.querySelector('i'); let jid = null;
  const setJ = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2; let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m } knob.style.transform = `translate(${dx * R * .55}px,${dy * R * .55}px)`; g.move(dx, dy) };
  joy.onpointerdown = e => { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); setJ(e) };
  joy.onpointermove = e => { if (e.pointerId === jid) setJ(e) };
  joy.onpointerup = joy.onpointercancel = e => { if (e.pointerId !== jid) return; jid = null; knob.style.transform = ''; g.move(0, 0) };
  const fire = e => { if (e) e.preventDefault(); if (over) return; const r = g.fire(); const b = ctl.querySelector('#fpFire'); if (b && r) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120) } };
  ctl.querySelector('#fpFire').onpointerdown = fire;
  const K = new Set(), kv = () => { const x = (K.has('ArrowRight') || K.has('KeyD') ? 1 : 0) - (K.has('ArrowLeft') || K.has('KeyA') ? 1 : 0), z = (K.has('ArrowDown') || K.has('KeyS') ? 1 : 0) - (K.has('ArrowUp') || K.has('KeyW') ? 1 : 0); g.move(x, z) };
  const kd = e => { if (!document.getElementById('fpOv')) { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); return } if (e.code === 'Space') return fire(e); if (/Arrow|Key[WASD]/.test(e.code)) { e.preventDefault(); K.add(e.code); kv() } };
  const ku = e => { K.delete(e.code); kv() }; document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
  FP.tm.push(setInterval(() => { if (over || FP.g !== g) return; const el = (performance.now() - t0) / 1000, left = Math.max(0, DUR - el), sc = g.score(), e = document.getElementById('fpInfo');
    if (e) e.textContent = `⏱ ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · 🟢 ${sc.r} - ${sc.b} 🔵`;
    g.clock(Math.min(1, el / DUR) * .6); g.tower(sc.r === sc.b ? null : sc.r > sc.b ? 'r' : 'b');
    if (left <= 0) { over = true; const w = sc.r === sc.b ? 'd' : sc.r > sc.b ? 'r' : 'b'; g.final(w); setTimeout(() => { if (FP.g !== g) return;
      fpMsg(`<b style="font-size:26px">${w === 'r' ? '🏆 فريقك كسب!' : w === 'b' ? '🤖 الفريق الأزرق كسب' : '🤝 تعادل!'}</b><p>🟢 ${sc.r} - ${sc.b} 🔵</p>`, '<button class="btn pri" id="fpAgain" type="button">🔁 العب تاني</button>');
      const a = document.getElementById('fpAgain'); if (a) a.onclick = () => fpOpen('fort') }, 3200) } }, 250));
}
/* ---------- «كرة القدم» and «روكيت ليق»: drive your forward/car with the joystick, pass or shoot; 3 minutes against the computer ---------- */
function fpFoot(o, rl) {
  const host = o.querySelector('.fp-host'), DUR = 180, key = rl ? 'rl' : 'foot'; let t0 = performance.now(), over = false;
  host.innerHTML = '<div id="tgFx"></div>';
  const g = FP.g = footEngine(host, { id: 'fp' + Date.now(), rl: rl ? 1 : 0, n: 10, team: {} }, { lite: true, play: true, me: { t: 'r', name: 'أنت' } });
  const ctl = o.querySelector('#fpCtl'); ctl.classList.add('fp-row');
  ctl.innerHTML = `<div class="fp-joy" id="fpJoy"><i></i></div><div class="fp-btns"><button class="fp-fire fp-pass" id="fpPass" type="button">👟<small>باص</small></button><button class="fp-fire fp-shot" id="fpShot" type="button">${rl ? '💥' : '⚽'}<small>شوط</small></button></div>`;
  const joy = ctl.querySelector('#fpJoy'), knob = joy.querySelector('i'); let jid = null;
  const setJ = e => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2; let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m } knob.style.transform = `translate(${dx * R * .55}px,${dy * R * .55}px)`; g.move(dx, dy) };
  joy.onpointerdown = e => { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); setJ(e) };
  joy.onpointermove = e => { if (e.pointerId === jid) setJ(e) };
  joy.onpointerup = joy.onpointercancel = e => { if (e.pointerId !== jid) return; jid = null; knob.style.transform = ''; g.move(0, 0) };
  const press = (id, f) => { const b = ctl.querySelector(id); b.onpointerdown = e => { e.preventDefault(); if (over) return; const r = f(); if (r === null || r === false) return fpToast('خد الكورة الأول 🏃'); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120) } };
  press('#fpShot', () => g.shot()); press('#fpPass', () => g.pass());
  const K = new Set(), kv = () => { const x = (K.has('ArrowRight') || K.has('KeyD') ? 1 : 0) - (K.has('ArrowLeft') || K.has('KeyA') ? 1 : 0), z = (K.has('ArrowDown') || K.has('KeyS') ? 1 : 0) - (K.has('ArrowUp') || K.has('KeyW') ? 1 : 0); g.move(x, z) };
  const kd = e => { if (!document.getElementById('fpOv')) { document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); return } if (e.code === 'Space') { e.preventDefault(); return g.shot() } if (e.code === 'KeyE' || e.code === 'Enter') return g.pass(); if (/Arrow|Key[WASD]/.test(e.code)) { e.preventDefault(); K.add(e.code); kv() } };
  const ku = e => { K.delete(e.code); kv() }; document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
  let last = '0-0';
  FP.tm.push(setInterval(() => { if (over || FP.g !== g) return; const el = (performance.now() - t0) / 1000, left = Math.max(0, DUR - el), sc = g.score(), e = document.getElementById('fpInfo');
    if (e) e.textContent = `⏱ ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · ${TEAMS.r.e} ${sc.r} - ${sc.b} ${TEAMS.b.e}`;
    g.clock(Math.min(90, Math.floor(el / DUR * 90))); ctl.querySelector('#fpShot').classList.toggle('ready', g.hasBall()); ctl.querySelector('#fpPass').classList.toggle('ready', g.hasBall());
    if (left <= 0) { over = true; const w = sc.r === sc.b ? 'd' : sc.r > sc.b ? 'r' : 'b'; g.final(w, sc); setTimeout(() => { if (FP.g !== g) return;
      fpMsg(`<b style="font-size:26px">${w === 'r' ? '🏆 فريقك كسب!' : w === 'b' ? '🤖 الكمبيوتر كسب' : '🤝 تعادل!'}</b><p>${TEAMS.r.e} ${sc.r} - ${sc.b} ${TEAMS.b.e}</p>`, '<button class="btn pri" id="fpAgain" type="button">🔁 العب تاني</button>');
      const a = document.getElementById('fpAgain'); if (a) a.onclick = () => fpOpen(key) }, 3500) } }, 250));
}
/* ---------- «شد الحبل»: tap «اسحب» as fast as you can; every 10 taps in a row a big heave; the computer pulls in bursts ---------- */
function fpTug(o) {
  const host = o.querySelector('.fp-host'), keep = FP.tugKeep || { W: { r: 0, b: 0 }, round: 1 }; FP.tugKeep = null; let off = 0, over = false, taps = 0, streak = 0, lastTap = 0, round = keep.round; const W = { ...keep.W };
  const g = FP.g = tgEngine(host, { id: 'fp' + Date.now(), n: 10 }, { lite: true }); g.setTeams(5, 5);
  const ctl = o.querySelector('#fpCtl');
  ctl.innerHTML = `<div class="fp-leg"><span style="color:#ff9aa2">● فريقك (الأحمر)</span><span style="color:#93c5fd">● الكمبيوتر (الأزرق)</span></div><button class="fp-big fp-tug" id="fpPull" type="button">💪 اسحب! اسحب!</button>`;
  const btn = ctl.querySelector('#fpPull'), info = () => { const e = document.getElementById('fpInfo'); if (e) e.textContent = `الجولة ${round} · 🔴 ${W.r} - ${W.b} 🔵` };
  const tap = e => { if (e) e.preventDefault(); if (over) return; const t = performance.now(); streak = t - lastTap < 400 ? streak + 1 : 1; lastTap = t; taps++;
    const big = streak % 10 === 0; off -= big ? .12 : .05; g.pull('r', big ? 2 : 1); if (big) fpToast('🔥 شدّة قوية!'); btn.classList.add('on'); setTimeout(() => btn.classList.remove('on'), 70) };
  btn.onpointerdown = tap; const kd = e => { if (!document.getElementById('fpOv')) return document.removeEventListener('keydown', kd); if (e.code === 'Space' && !e.repeat) tap(e) }; document.addEventListener('keydown', kd);
  let bot = { rate: 5, until: 0 }, acc = 0, lt = performance.now();
  FP.tm.push(setInterval(() => { if (over || FP.g !== g) return; const t = performance.now(), dt = (t - lt) / 1000; lt = t;
    if (t > bot.until) bot = { rate: 2.8 + Math.random() * 2.6 + round * .3, until: t + 1200 + Math.random() * 2200 };
    acc += bot.rate * dt; while (acc >= 1) { acc--; off += .05; g.pull('b', 1) }
    g.setOff(off);
    if (Math.abs(off) >= 1) { over = true; const w = off < 0 ? 'r' : 'b'; W[w]++; g.final(w); info();
      setTimeout(() => { if (FP.g !== g) return; const fin = W.r === 2 || W.b === 2;
        fpMsg(fin ? `<b style="font-size:26px">${W.r === 2 ? '🏆 فريقك كسب الكمبيوتر!' : '🤖 الكمبيوتر كسب'}</b><p>🔴 ${W.r} - ${W.b} 🔵</p>` : `<b style="font-size:24px">${w === 'r' ? '💪 كسبت الجولة!' : '😅 الكمبيوتر كسب الجولة'}</b><p>🔴 ${W.r} - ${W.b} 🔵 · أول واحد يكسب جولتين</p>`,
          fin ? '<button class="btn pri" id="fpAgain" type="button">🔁 العب تاني</button>' : '<button class="btn pri" id="fpNext" type="button">▶️ الجولة اللي بعدها</button>');
        const a = document.getElementById('fpAgain'); if (a) a.onclick = () => fpOpen('');
        const nx = document.getElementById('fpNext'); if (nx) nx.onclick = () => { FP.tugKeep = { W: { ...W }, round: round + 1 }; fpOpen('') } }, 3400) } }, 50));
  info();
}
/* ---------- «كرة السلة»: hold and let go when the needle is in the green (centre = three-pointer); 90 seconds against the computer ---------- */
function fpBask(o) {
  const host = o.querySelector('.fp-host'), DUR = 90; let t0 = performance.now(), over = false; const sc = { r: 0, b: 0 };
  host.innerHTML = '<div id="tgFx"></div>';
  const g = FP.g = bbEngine(host, { id: 'fp' + Date.now(), n: 10, team: {} }, { lite: true }), G = g._dbg.G;
  const ctl = o.querySelector('#fpCtl');
  ctl.innerHTML = `<div class="fp-meter"><i class="z"></i><i class="z3"></i><i class="n"></i></div><button class="fp-big" id="fpShoot" type="button">🏀 اضغط مطوّلًا وسيب عند الأخضر</button>`;
  const z = ctl.querySelector('.z'), z3 = ctl.querySelector('.z3'), nd = ctl.querySelector('.n'), btn = ctl.querySelector('#fpShoot');
  let c = .5, w = .22, hold = 0, ts = 0, k = 0, raf = 0;
  const aim = () => { c = .3 + Math.random() * .4; w = .18 + Math.random() * .08; z.style.left = ((c - w / 2) * 100) + '%'; z.style.width = (w * 100) + '%'; z3.style.left = ((c - w / 6) * 100) + '%'; z3.style.width = (w / 3 * 100) + '%' }; aim();
  const busy = () => G.q.length > 0, idleB = () => !G.q.length && !G.step;
  const tick = () => { if (!hold) return; k = 1 - Math.abs(((performance.now() - ts) / 1000 * 1.35) % 2 - 1); nd.style.left = (k * 100) + '%'; raf = requestAnimationFrame(tick) };
  btn.onpointerdown = e => { e.preventDefault(); if (over || hold) return; if (busy()) return fpToast('⏳ استنى الرمية اللي قبلها'); hold = 1; ts = performance.now(); btn.classList.add('on'); tick() };
  const up = () => { if (!hold) return; hold = 0; cancelAnimationFrame(raf); btn.classList.remove('on'); const d = Math.abs(k - c), pts = d <= w / 6 ? 3 : d <= w / 2 ? 2 : 0;
    sc.r += pts; g.setScore({ ...sc }); g.event('r', pts, 'أنت'); fpToast(pts === 3 ? '🔥 ثلاثية!' : pts ? '🏀 سلة!' : '😬 ضاعت'); aim() };
  btn.onpointerup = btn.onpointerleave = btn.onpointercancel = up;
  let nb = performance.now() + 4000;
  FP.tm.push(setInterval(() => { if (over || FP.g !== g) return; const t = performance.now(), el = (t - t0) / 1000, left = Math.max(0, DUR - el), e = document.getElementById('fpInfo');
    if (e) e.textContent = `⏱ ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · 🔴 ${G.shown.r} - ${G.shown.b} 🔵`;
    g.clock(Math.min(1, el / DUR));
    if (t > nb && idleB()) { nb = t + 4200 + Math.random() * 3000; const r = Math.random(), pts = r < .14 ? 3 : r < .58 ? 2 : 0; sc.b += pts; g.setScore({ ...sc }); g.event('b', pts, '🤖') }
    if (left <= 0) { over = true; const wn = sc.r === sc.b ? 'd' : sc.r > sc.b ? 'r' : 'b'; g.final(wn); setTimeout(() => { if (FP.g !== g) return;
      fpMsg(`<b style="font-size:26px">${wn === 'r' ? '🏆 كسبت الكمبيوتر!' : wn === 'b' ? '🤖 الكمبيوتر كسب' : '🤝 تعادل!'}</b><p>🔴 ${sc.r} - ${sc.b} 🔵</p>`, '<button class="btn pri" id="fpAgain" type="button">🔁 العب تاني</button>');
      const a = document.getElementById('fpAgain'); if (a) a.onclick = () => fpOpen('bask') }, 9500) } }, 200));
}
/* ---------- «السباحة»: tap the left and right strokes one after the other; the same side twice = a slip; 3 computer swimmers ---------- */
function fpSwim(o) {
  const host = o.querySelector('.fp-host'), N = 100; let over = false, last = '', prog = 0; const fin = [];
  host.innerHTML = '<div id="swTags"></div>';
  const g = FP.g = swimEngine(host, { id: 'fp' + Date.now(), n: N }, { lite: true });
  const bots = [{ sid: 'b1', name: '🤖 دولفين', col: '#4cc9f0', sp: 0 }, { sid: 'b2', name: '🤖 قرش', col: '#ff6b6b', sp: 0 }, { sid: 'b3', name: '🤖 سلحفاة', col: '#b388ff', sp: 0 }];
  bots.forEach((b, i) => { b.v = 3.8 + i * .4 + Math.random() * .6; b.p = 0 });
  const list = () => [{ sid: 'me', name: 'أنت', me: true, col: '#ffd54a', idx: 0, prog, fin: fin.includes('me') }, ...bots.map((b, i) => ({ sid: b.sid, name: b.name, col: b.col, idx: i + 1, prog: b.p, fin: fin.includes(b.sid) }))];
  g.sync(list());
  const ctl = o.querySelector('#fpCtl'); ctl.classList.add('fp-row');
  ctl.innerHTML = `<button class="fp-fire fp-st" data-s="L" type="button">💪<small>شمال</small></button><span class="fp-hint">بدّل بين الزرارين بسرعة</span><button class="fp-fire fp-st" data-s="R" type="button">💪<small>يمين</small></button>`;
  const stroke = (side, b) => { if (over || fin.includes('me')) return; if (side === last) { prog = Math.max(0, prog - .6); g.slip('me'); fpToast('💦 بدّل الإيد!'); last = ''; return } last = side; prog = Math.min(N, prog + 1.25); if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 80) } };
  ctl.querySelectorAll('.fp-st').forEach(b => b.onpointerdown = e => { e.preventDefault(); stroke(b.dataset.s, b) });
  const kd = e => { if (!document.getElementById('fpOv')) return document.removeEventListener('keydown', kd); if (e.repeat) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') stroke('L'); if (e.code === 'ArrowRight' || e.code === 'KeyD') stroke('R') }; document.addEventListener('keydown', kd);
  let lt = performance.now(), go = performance.now() + 1500;
  FP.tm.push(setInterval(() => { if (over || FP.g !== g) return; const t = performance.now(), dt = (t - lt) / 1000; lt = t;
    if (t > go) bots.forEach(b => { if (fin.includes(b.sid)) return; b.v += (Math.random() - .5) * dt * 2; b.v = Math.max(3.4, Math.min(5.6, b.v)); b.p = Math.min(N, b.p + b.v * dt); if (b.p >= N) fin.push(b.sid) });
    if (prog >= N && !fin.includes('me')) fin.push('me');
    g.sync(list()); const ord = ['me', ...bots.map(b => b.sid)].sort((a, b) => (fin.includes(b) - fin.includes(a)) || (fin.indexOf(a) - fin.indexOf(b)) || ((b === 'me' ? prog : bots.find(x => x.sid === b).p) - (a === 'me' ? prog : bots.find(x => x.sid === a).p))); g.ranks(ord);
    const e = document.getElementById('fpInfo'); if (e) e.textContent = `🏊 ${Math.round(prog)} / ${N} م · المركز ${ord.indexOf('me') + 1}`;
    if (fin.includes('me') && !over) { over = true; const pl = fin.indexOf('me') + 1; g.party(fin.concat(ord.filter(x => !fin.includes(x)))); setTimeout(() => { if (FP.g !== g) return;
      fpMsg(`<b style="font-size:26px">${pl === 1 ? '🥇 المركز الأول!' : pl === 2 ? '🥈 المركز التاني' : pl === 3 ? '🥉 المركز التالت' : '🏁 وصلت!'}</b><p>${pl === 1 ? 'سبقت الكمبيوتر 💪' : 'المرة الجاية تسبقهم!'}</p>`, '<button class="btn pri" id="fpAgain" type="button">🔁 العب تاني</button>');
      const a = document.getElementById('fpAgain'); if (a) a.onclick = () => fpOpen('swim') }, 2500) } }, 100));
}
document.addEventListener('click', e => { const b = e.target.closest('#fpGo'); if (b && RACE.sq) fpOpen(fpKey(RACE.sq)) });
'''

CSS = r'''
/* ---------- free play overlay ---------- */
body.fpon .fbslot,body.fpon .bkslot{display:none!important}
#fpOv{position:fixed;inset:0;z-index:9000;background:#0d1530;display:flex;flex-direction:column;color:#fff;touch-action:none;user-select:none;-webkit-user-select:none}
#fpOv .fp-top{display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(0,0,0,.35);font-size:15px}
#fpOv .fp-top b{flex:1}#fpOv #fpInfo{font-weight:800;background:rgba(255,255,255,.14);padding:4px 12px;border-radius:99px}
#fpOv .fp-x{width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px;cursor:pointer}
#fpOv .fp-host{position:relative;flex:1;min-height:0}#fpOv .fp-host canvas{display:block;width:100%!important;height:100%!important}
#fpOv .fp-ctl{padding:12px 14px calc(14px + env(safe-area-inset-bottom));background:rgba(0,0,0,.35);display:flex;flex-direction:column;gap:10px;align-items:center}
#fpOv .fp-meter{position:relative;width:min(520px,100%);height:18px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden;direction:ltr}
#fpOv .fp-meter .z{position:absolute;top:0;bottom:0;background:#22c55e;border-radius:99px;box-shadow:0 0 12px #22c55e}
#fpOv .fp-meter .n{position:absolute;top:-3px;bottom:-3px;width:6px;margin-left:-3px;left:0;background:#fff;border-radius:3px;box-shadow:0 0 8px #fff}
#fpOv .fp-big{width:min(520px,100%);padding:16px;border:0;border-radius:18px;background:linear-gradient(#ffd54a,#f59e0b);color:#3b2300;font:900 18px/1.2 var(--f-body,system-ui);box-shadow:0 6px 0 #b45309;cursor:pointer;touch-action:none}
#fpOv .fp-big.on{transform:translateY(4px);box-shadow:0 2px 0 #b45309;filter:brightness(1.08)}
#fpOv .fp-msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(10,15,40,.55);text-align:center;z-index:5;padding:20px}
#fpOv .fp-msg[hidden]{display:none}#fpOv .fp-msg p{margin:6px 0 0;font-size:16px}
#fpOv .fp-toast{position:absolute;top:70px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.6);padding:8px 16px;border-radius:99px;font:800 15px/1.2 var(--f-body,system-ui);font-style:normal;z-index:6;animation:fpT 1.8s ease both;white-space:nowrap}
@keyframes fpT{0%{opacity:0;transform:translate(-50%,-8px)}12%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
#fpOv .fp-leg{display:flex;gap:16px;font:800 13px/1 var(--f-body,system-ui)}
#fpOv .fp-ctl.fp-row{flex-direction:row;justify-content:space-between;direction:ltr}
#fpOv .fp-joy{position:relative;width:128px;height:128px;border-radius:50%;background:rgba(255,255,255,.12);border:2px solid rgba(255,255,255,.25);touch-action:none}
#fpOv .fp-joy i{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(255,255,255,.85);box-shadow:0 4px 12px rgba(0,0,0,.35)}
#fpOv .fp-fire{width:112px;height:112px;border-radius:50%;border:0;background:radial-gradient(circle at 40% 35%,#4ade80,#16a34a);color:#fff;font-size:38px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 6px 0 #0f6b30;touch-action:none;cursor:pointer}
#fpOv .fp-fire small{font:900 14px/1 var(--f-body,system-ui);margin-top:2px}#fpOv .fp-fire.on{transform:translateY(4px);box-shadow:0 2px 0 #0f6b30}
#fpOv .fp-btns{display:flex;gap:12px;align-items:flex-end}#fpOv .fp-pass{width:84px;height:84px;font-size:28px;background:radial-gradient(circle at 40% 35%,#60a5fa,#2563eb);box-shadow:0 6px 0 #1e3a8a}
#fpOv .fp-fire.ready{animation:fpR 1s ease-in-out infinite}@keyframes fpR{50%{filter:brightness(1.25);transform:scale(1.05)}}
#fpOv .fp-meter .z3{position:absolute;top:0;bottom:0;background:#facc15;border-radius:99px;box-shadow:0 0 10px #facc15}
#fpOv .fp-tug{background:linear-gradient(#ff8a8a,#e11d48);color:#fff;box-shadow:0 6px 0 #9f1239}#fpOv .fp-tug.on{box-shadow:0 2px 0 #9f1239}
#fpOv .fp-st{background:radial-gradient(circle at 40% 35%,#38bdf8,#0369a1);box-shadow:0 6px 0 #0c4a6e}#fpOv .fp-hint{font:800 13px/1.3 var(--f-body,system-ui);opacity:.8;text-align:center;flex:1}
#fpOv .fp-err{padding:40px;text-align:center}
.fp-go{margin-top:14px;font-size:17px;padding:12px 22px}
'''


def apply(s, r1):
    s = r1(s, "/* ======================= STUDENT ======================= */", CODE.strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = r1(s, "${key === 'done' ? '<p>انتظر حتى ينهي المعلم الكويز</p>' : ''}", "${key === 'done' ? '<p>انتظر حتى ينهي المعلم الكويز</p>' + fpBtn(sq) : ''}")
    s = r1(s, "  el.dataset.k = key; clearInterval(RACE.tick);", "  el.dataset.k = key; if (key !== 'done' && FP.on) fpClose(); clearInterval(RACE.tick);")
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    return s

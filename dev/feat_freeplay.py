# Free play: a student who has answered every question no longer just waits; he can play the same game with its
# ordinary rules, just for fun, against the computer on his own device. Nothing is saved, nothing reaches the
# teacher, and it closes by itself when the teacher ends the game.
# Games so far: «مغامرة القفز» (obby).

CODE = r'''
/* ======================= free play after the quiz (just for fun, against the computer) ======================= */
const FP = { g: null, tm: [], vis: '', bots: [] };
const FP_GAMES = { obby: { t: '🧗 مغامرة القفز', go: fpObby } };
const fpBtn = sq => FP_GAMES[sq.vis] ? `<button class="btn pri fp-go" id="fpGo" type="button">🎮 العب ${FP_GAMES[sq.vis].t.replace(/^\S+\s/, '')} للتسلية</button><p class="muted" style="font-size:13px;margin-top:6px">لحد ما زمايلك يخلصوا — لعب بس، مش هيأثر على نقاطك</p>` : '';
function fpClose() {
  FP.tm.forEach(t => { clearInterval(t); clearTimeout(t) }); FP.tm = [];
  if (FP.g) { try { FP.g.stop() } catch (e) {} FP.g = null }
  const o = document.getElementById('fpOv'); if (o) o.remove(); document.body.classList.remove('fpon'); FP.vis = '';
}
function fpOpen(vis) {
  fpClose(); const G = FP_GAMES[vis]; if (!G) return; FP.vis = vis;
  const o = document.createElement('div'); o.id = 'fpOv';
  o.innerHTML = `<div class="fp-top"><b>${G.t} · للتسلية</b><span id="fpInfo"></span><button class="fp-x" id="fpX" type="button" aria-label="إغلاق">✕</button></div><div class="fp-host"></div><div class="fp-msg" id="fpMsg" hidden></div><div class="fp-ctl" id="fpCtl"></div>`;
  document.body.appendChild(o); document.body.classList.add('fpon'); o.querySelector('#fpX').onclick = fpClose;
  audio(); loadThree().then(() => { if (FP.vis === vis && document.getElementById('fpOv') === o) G.go(o) }).catch(() => { o.querySelector('.fp-host').innerHTML = '<p class="fp-err">تعذّر تحميل اللعبة — تحقق من الإنترنت</p>' });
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
document.addEventListener('click', e => { const b = e.target.closest('#fpGo'); if (b && RACE.sq) fpOpen(RACE.sq.vis) });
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
#fpOv .fp-err{padding:40px;text-align:center}
.fp-go{margin-top:14px;font-size:17px;padding:12px 22px}
'''


def apply(s, r1):
    s = r1(s, "/* ======================= STUDENT ======================= */", CODE.strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = r1(s, "${key === 'done' ? '<p>انتظر حتى ينهي المعلم الكويز</p>' : ''}", "${key === 'done' ? '<p>انتظر حتى ينهي المعلم الكويز</p>' + fpBtn(sq) : ''}")
    s = r1(s, "  el.dataset.k = key; clearInterval(RACE.tick);", "  el.dataset.k = key; if (key !== 'done' && FP.vis) fpClose(); clearInterval(RACE.tick);")
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    return s

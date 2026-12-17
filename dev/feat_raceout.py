"""Players list in the games (tug of war, football, basketball, swimming, cars): a «👥 اللاعبين» button in the game's
bar opens the list of everyone in the game — by team for the team games — with their right answers, and lets the teacher
take a student out of the game (or bring him back). What he already answered stays counted (the teacher's choice);
his screen leaves the game with a short note and he can't answer any more. Stored as sq/out/{sid}."""

CSS = r"""
.plbtn{white-space:nowrap}
#plPanel{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:rgba(20,20,40,.35)}
#plPanel .pp{background:var(--surface,#fff);color:var(--ink,#1f2433);border-radius:20px;box-shadow:0 30px 60px -20px rgba(20,20,60,.45);width:min(760px,94vw);max-height:84vh;display:flex;flex-direction:column;overflow:hidden}
#plPanel header{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid var(--line,#e7e8f0);font:900 19px var(--f-display,inherit)}
#plPanel header .x{margin-inline-start:auto;border:0;background:var(--accent-soft,#efeaff);color:var(--accent,#7c5cff);border-radius:12px;padding:6px 12px;font:800 15px inherit;cursor:pointer}
#plPanel .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;padding:14px 18px;overflow:auto}
#plPanel h4{margin:0 0 8px;font:900 16px inherit;display:flex;align-items:center;gap:8px}
#plPanel h4 i{width:12px;height:12px;border-radius:50%;display:inline-block}
#plPanel .row{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:12px;background:var(--bg-soft,#f6f6fb);margin-bottom:6px;font:700 15px inherit}
#plPanel .row .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#plPanel .row .k{color:#2a9d6a;font-weight:800;font-size:13px}
#plPanel .row button{border:0;border-radius:10px;padding:5px 10px;font:800 13px inherit;cursor:pointer;background:#ffe3e6;color:#c0283c}
#plPanel .row.out{opacity:.55}#plPanel .row.out .n{text-decoration:line-through}
#plPanel .row.out button{background:#e2f6ec;color:#1f7a50}
#plPanel .empty{opacity:.6;font-size:14px}
"""

JS = r"""
/* ---------- players list in the games: see everyone and take a student out ---------- */
function plOpen() {
  const sq = RACE.sq; if (!sq || ROLE !== 't') return; let p = $('#plPanel'); if (!p) { p = document.createElement('div'); p.id = 'plPanel'; document.body.appendChild(p); p.onclick = e => { if (e.target === p || e.target.closest('.x')) p.remove() } }
  const a = RACE.a || {}, out = sq.out || {}, team = sq.team || {}, n = sq.n || 0, nm = sid => ((T.st.get(sid) || {}).info || {}).name || 'طالب';
  const ok = sid => { const m = a[sid] || {}; let k = 0; for (let j = 0; j < n; j++) if (m[j] && m[j].ok) k++; return k };
  const row = sid => `<div class="row${out[sid] ? ' out' : ''}"><span class="n">${esc(nm(sid))}</span><span class="k">✓ ${ok(sid)}</span><button data-sid="${esc(sid)}">${out[sid] ? '↩ رجّعه' : '✕ إخراج'}</button></div>`;
  let cols;
  if (Object.keys(team).length) cols = ['r', 'b'].map(t => { const ids = Object.keys(team).filter(s => team[s] === t).sort((x, y) => nm(x).localeCompare(nm(y), 'ar')); return `<div><h4><i style="background:${TEAMS[t].c}"></i>${esc(TEAMS[t].n)} (${ids.filter(s => !out[s]).length})</h4>${ids.map(row).join('') || '<div class="empty">لا يوجد لاعبين</div>'}</div>` }).join('');
  else { const ids = Object.keys(a).filter(s => a[s] && a[s].go).sort((x, y) => nm(x).localeCompare(nm(y), 'ar')); cols = `<div><h4>المتسابقون (${ids.filter(s => !out[s]).length})</h4>${ids.map(row).join('') || '<div class="empty">لم يبدأ أحد بعد</div>'}</div>` }
  p.innerHTML = `<div class="pp"><header>👥 اللاعبين<button class="x" type="button">إغلاق</button></header><div class="cols">${cols}</div></div>`;
  p.querySelectorAll('.row button').forEach(b => b.onclick = () => { const sid = b.dataset.sid, o = !(RACE.sq.out || {})[sid]; RACE.sq.out = { ...(RACE.sq.out || {}), [sid]: o || null }; if (!o) delete RACE.sq.out[sid]; DB.update(`sessions/${T.code}/sq/out`, { [sid]: o ? true : null }).catch(() => {}); toast(o ? `تم إخراج ${nm(sid)} من اللعبة` : `رجع ${nm(sid)} للعبة`); plOpen() });
}
function plBtn() {
  if (ROLE !== 't' || !RACE.sq) return; const bar = document.querySelector('#raceT #tgAct, #raceT #crAct, #raceT #swAct'); if (!bar || bar.querySelector('.plbtn')) return;
  const b = document.createElement('button'); b.className = 'rbtn plbtn'; b.type = 'button'; b.textContent = '👥 اللاعبين'; b.onclick = plOpen; bar.insertBefore(b, bar.children[1] || null);
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "function drawRaceT() {\n", JS.strip() + "\nfunction drawRaceT() {\n  queueMicrotask(() => { try { plBtn(); if ($('#plPanel')) plOpen() } catch (e) {} });\n")
    s = rep(s, "  if (!sq || ROLE !== 's') { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); footStopS(); carStopS(); bbStopS(); swStopS(); tg3StopS(); return }",
            "  const kicked = !!(sq && ROLE === 's' && (sq.out || {})[S.sid]); if (kicked && RACE.kickedId !== sq.id) { RACE.kickedId = sq.id; toast('أخرجك المعلم من اللعبة — تابع على السبورة 👋') }\n"
            "  if (!sq || ROLE !== 's' || kicked) { el.hidden = true; el.dataset.k = ''; clearInterval(RACE.tick); footStopS(); carStopS(); bbStopS(); swStopS(); tg3StopS(); return }")
    return s

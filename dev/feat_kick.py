"""Remove a student from inside the quiz and the games: tap the student's name (answer chips in the quiz, the top-5 /
standings lists in the race, tug-of-war, football and car race) → «🚪 إخراج من الحصة». Same removal as the ✕ on the
student's card (roster, board and marks), shown even when the game is in full screen."""

CSS = r"""
body.role-t [data-kid],#teacher [data-kid],#qzRun [data-kid]{cursor:pointer}
[data-kid]:hover{text-decoration:underline dotted;text-underline-offset:3px}
.kidm{position:fixed;z-index:2147483003;background:var(--surface,#fff);color:var(--ink,#15213a);border:1px solid var(--line,#d6deeb);border-radius:14px;padding:10px;box-shadow:0 14px 34px -12px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:6px;min-width:190px;direction:rtl;font-family:var(--f-body,inherit)}
.kidm b{font-size:14px;padding:0 4px 4px;border-bottom:1px solid var(--line,#e3e8f0)}
.kidm button{border:0;border-radius:10px;padding:8px 10px;font:700 14px/1.3 inherit;font-family:inherit;cursor:pointer;text-align:start}
.kidm .go{background:#fdecee;color:#c81e3a}.kidm .go:hover{background:#fbd5db}
.kidm .no{background:transparent;color:inherit}
"""

JS = r"""
/* ---------- remove a student by tapping their name in the quiz / games ---------- */
function kickNow(sid) { const b = `sessions/${T.code}`; DB.remove(`${b}/roster/${sid}`); DB.remove(`${b}/sb/${sid}`); DB.remove(`${b}/mk/${sid}`) }
function kidMenu(el, sid, name) {
  const old = document.querySelector('.kidm'); if (old) old.remove();
  const m = document.createElement('div'); m.className = 'kidm';
  m.innerHTML = `<b>${esc(name)}</b><button type="button" class="go">🚪 إخراج من الحصة</button><button type="button" class="no">إلغاء</button>`;
  (document.fullscreenElement || document.body).appendChild(m);
  const r = el.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  m.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
  const bye = () => { m.remove(); removeEventListener('pointerdown', off, true) }, off = e => { if (!m.contains(e.target)) bye() };
  setTimeout(() => addEventListener('pointerdown', off, true));
  m.querySelector('.go').onclick = () => { bye(); if (!T.st.has(sid)) return; kickNow(sid); toast(`تم إخراج ${name} من الحصة`) };
  m.querySelector('.no').onclick = bye;
}
addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-kid]'); if (!el || ROLE !== 't' || !T.code || T.watch) return;
  const s = T.st.get(el.dataset.kid); if (!s || !s.info) return;
  e.stopPropagation(); e.preventDefault(); kidMenu(el, s.sid || el.dataset.kid, s.info.name || '');
}, true);
"""


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip().replace('\n', '') + "\n.sc .rn{border:0;")
    s = rep(s, "/* ---- images ---- */\nfunction fileToJpeg(", JS + "\n/* ---- images ---- */\nfunction fileToJpeg(")
    # games: names in the top-5 / standings lists
    for a, b in [("<b>${esc(names(x.sid))}</b>", "<b data-kid=\"${x.sid}\">${esc(names(x.sid))}</b>"),
                 ("<span>${esc(names(x.sid))}</span>", "<span data-kid=\"${x.sid}\">${esc(names(x.sid))}</span>")]:
        assert a in s, a
        s = s.replace(a, b)
    # quiz: answer chips and the answered / not answered lists
    s = rep(s, "if (!a) return `<span class=\"ach none\">${nm}</span>`;\n    return `<span class=\"ach done\">${nm} ✓</span>`;",
            "if (!a) return `<span class=\"ach none\" data-kid=\"${s.sid}\">${nm}</span>`;\n    return `<span class=\"ach done\" data-kid=\"${s.sid}\">${nm} ✓</span>`;")
    s = rep(s, "dn.map(s => `<span class=\"qn\">${esc(s.info.name)}</span>`)", "dn.map(s => `<span class=\"qn\" data-kid=\"${s.sid}\">${esc(s.info.name)}</span>`)")
    s = rep(s, "nt.map(s => `<span class=\"qn\">${esc(s.info.name)}</span>`)", "nt.map(s => `<span class=\"qn\" data-kid=\"${s.sid}\">${esc(s.info.name)}</span>`)")
    return s

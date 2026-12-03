"""Three things:
1. No monster avatars for students (so the site suits every grade): the «اختر صاحبك» picker is gone, students show
   the first letter of their name in a coloured circle, and the leaderboard uses initials.
2. Colour themes: the teacher picks the site colour (🎨 الألوان): purple, blue, green, orange, pink, teal or navy.
   It is remembered on his device and sent with the class, so his students' screens take the same colour.
3. The tools above the boards are clearer: every tool is a coloured icon in a soft tile with a short name under it
   (on wide screens), the emoji tools got proper icons, and the active lock is highlighted."""

PALS = [  # id, name, accent, accent-2, soft, ring, wall
    ('grape', 'بنفسجي', '#7c5cff', '#5636e0', '#efeaff', '#e4dcff', '#eff1fb'),
    ('blue', 'أزرق', '#2f6fe0', '#1d4fae', '#e6efff', '#d4e3ff', '#eef3fc'),
    ('green', 'أخضر', '#16a34a', '#0f7a37', '#e3f6ea', '#c9ecd5', '#eef8f1'),
    ('orange', 'برتقالي', '#f97316', '#c2570c', '#fff0e3', '#ffd9bb', '#fdf6ef'),
    ('pink', 'وردي', '#e0457b', '#b8285c', '#fde8f0', '#f6cddd', '#fcf2f6'),
    ('teal', 'فيروزي', '#0d9488', '#0b6f66', '#dff5f2', '#bfe8e2', '#eef8f7'),
    ('navy', 'كحلي', '#334155', '#1e293b', '#e7ebf1', '#d2d9e3', '#f1f4f8'),
]

CSS = "\n".join(
    f'html[data-pal="{i}"],html[data-pal="{i}"] body.kid,html[data-pal="{i}"] .kj{{--accent:{a};--accent-2:{a2};--accent-soft:{so};--ring:{r};--wall:{w};--k-grape:{a};--k-grape-d:{a2};--k-grape-s:{so};--k-ring:{r};--surface-2:{so}}}'
    for i, n, a, a2, so, r, w in PALS if i != 'grape') + r"""
html[data-pal]:not([data-pal="grape"]) :is(.btn.pri,.btn.pri:hover,.tb button[data-t].on,.codebox,.empty .bigcode,#kjoin #jGo,.h-code,#qsOpts .opt.pick,.jguest button,.jgnote button){background:linear-gradient(color-mix(in srgb,var(--accent) 78%,#fff),var(--accent))!important;border-color:transparent!important}
html[data-pal]:not([data-pal="grape"]) :is(.btn.pri,.codebox,#kjoin #jGo){box-shadow:0 4px 0 var(--accent-2)!important}
html[data-pal]:not([data-pal="grape"]) :is(.owlt .rg .pr){stroke:var(--accent)!important}
html[data-pal]:not([data-pal="grape"]) .owlt .bb{background:var(--accent)!important}
/* no avatar picker */
#kjMe,.field:has(> #kjAvas){display:none!important}
.kme-ava.ini{background:var(--accent);color:#fff;font:800 20px/1 var(--k-f1,inherit)}
/* theme picker */
.thpop{position:fixed;z-index:80;background:var(--surface);border-radius:16px;padding:12px;box-shadow:0 20px 40px -16px rgba(0,0,0,.4),0 0 0 1px var(--line);display:grid;grid-template-columns:repeat(4,auto);gap:10px}
.thpop button{border:0;background:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;font:700 11.5px inherit;color:var(--ink)}
.thpop button i{width:34px;height:34px;border-radius:50%;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18)}
.thpop button.on i{outline:3px solid var(--ink);outline-offset:2px}
.thpop h4{grid-column:1/-1;margin:0;font:800 14px var(--f-display,inherit)}
/* tools above the boards */
.tgrp .btn{--ic:var(--accent);padding:4px 3px!important}
.tgrp{gap:1px!important}
.tgrp .btn .ico{width:30px;height:30px;padding:6.5px;border-radius:10px;background:color-mix(in srgb,var(--ic) 14%,transparent);color:var(--ic);transition:transform .15s,background .15s}
.tgrp .btn:hover .ico{transform:translateY(-1px);background:color-mix(in srgb,var(--ic) 22%,transparent)}
#tQuiz{--ic:#7c3aed}#tLB{--ic:#e2a400}#tTimerBtn{--ic:#0ea5e9}#tLock{--ic:#ef4444}#tPick{--ic:#f97316}#tFeel{--ic:#16a34a}#tPal{--ic:#ec4899}#tEnd{--ic:#64748b}#tNew{--ic:#2563eb}#tAdmin{--ic:#0d9488}
#tLock.on .ico{background:var(--ic);color:#fff}
.tgrp .btn.warn{background:transparent}
@media (min-width:1600px){
  .tgrp .btn{flex-direction:column;gap:3px;padding:4px 5px!important;min-width:56px;font-size:11px;line-height:1.1;font-weight:700;color:var(--muted)}
  .tgrp .btn .hide-md{display:block!important;white-space:nowrap}
  .tgrp .btn:hover{color:var(--ink)}
}
"""

ICO = {
    'pick': '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3"/></svg>',
    'feel': '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.2 1.8 3.5 1.8 3.5-1.8 3.5-1.8"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="3"/></svg>',
    'pal': '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 100 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.7-1.3-.7-2.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 004-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7.2" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/></svg>',
}

JS = r"""
/* ======================= colour themes ======================= */
const PALS = __PALS__;
function applyPal(id) { if (!PALS.some(p => p[0] === id)) id = 'grape'; document.documentElement.dataset.pal = id; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = PALS.find(p => p[0] === id)[2]; return id }
let MYPAL = applyPal(ls.get('bp_pal') || 'grape');
function openPal(btn) {
  const old = $('.thpop'); if (old) { old.remove(); return }
  const d = document.createElement('div'); d.className = 'thpop'; d.innerHTML = '<h4>🎨 ألوان الموقع</h4>' + PALS.map(([id, n, a]) => `<button type="button" data-p="${id}" class="${id === MYPAL ? 'on' : ''}"><i style="background:${a}"></i>${n}</button>`).join('');
  document.body.appendChild(d); const r = btn.getBoundingClientRect(); d.style.top = (r.bottom + 8) + 'px'; d.style.left = Math.max(8, Math.min(innerWidth - d.offsetWidth - 8, r.left + r.width / 2 - d.offsetWidth / 2)) + 'px';
  d.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; MYPAL = applyPal(b.dataset.p); ls.set('bp_pal', MYPAL); d.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); if (T.code && !T.watch) DB.update(`sessions/${T.code}/meta`, { pal: MYPAL }).catch(() => {}) };
  setTimeout(() => document.addEventListener('click', function off(e) { if (!d.contains(e.target) && e.target !== btn && !btn.contains(e.target)) { d.remove(); document.removeEventListener('click', off) } }), 0);
}
document.addEventListener('click', e => { const b = e.target.closest('#tPal'); if (b) { e.stopPropagation(); openPal(b) } }, true);
setInterval(() => {                                                   // the class follows the teacher's colour
  let role = ''; try { role = ROLE } catch (e) {}
  if (role === 't' && T.code && !T.watch && T.meta && T.meta.pal !== MYPAL) { T.meta.pal = MYPAL; DB.update(`sessions/${T.code}/meta`, { pal: MYPAL }).catch(() => {}) }
  else if (role === 's' && S.meta && S.meta.pal && document.documentElement.dataset.pal !== S.meta.pal) applyPal(S.meta.pal);
}, 1500);
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip().replace('__PALS__', repr([list(p[:3]) for p in PALS]).replace("'", '"')) + "\n\n/* ======================= STUDENT ======================= */")
    # 1. avatars
    s = rep(s, "  await DB.set(rp, { name, ava: KID.ava, online: true,", "  await DB.set(rp, { name, ava: null, online: true,")
    s = rep(s, "function kidMe() { const el = $('#kMeAva'); if (el) { el.innerHTML = KID_AVA.svg(KID.ava); el.style.setProperty('--t', kAvaTint(KID.ava)) } }",
            "function kidMe() { const el = $('#kMeAva'); if (el) { el.textContent = ((S.name || '؟').trim()[0] || '؟'); el.classList.add('ini') } }")
    s = s.replace("اكتب اسمك واختر صاحبك", "اكتب اسمك")
    s = rep(s, "  const a = r.a; if (a != null && !isNaN(+a) && typeof KID_AVA !== 'undefined') return", "  const a = null; if (a != null && !isNaN(+a) && typeof KID_AVA !== 'undefined') return")
    # 3. tools
    s = rep(s, '<button class="btn" id="tPick" title="اختيار طالب من الرافعين أيديهم ✋">🎯 <span class="hide-md">من يجيب؟</span></button>',
            '<button class="btn" id="tPick" title="اختيار طالب من الرافعين أيديهم ✋">' + ICO['pick'] + '<span class="hide-md">من يجيب؟</span></button>')
    s = rep(s, '<button class="btn" id="tFeel" title="كيف فهمتم؟ كل طالب يقيّم فهمه، والإجابات تصلك أنت فقط">🚦 <span class="hide-md">كيف فهمتم؟</span></button>',
            '<button class="btn" id="tFeel" title="كيف فهمتم؟ كل طالب يقيّم فهمه، والإجابات تصلك أنت فقط">' + ICO['feel'] + '<span class="hide-md">كيف فهمتم؟</span></button>\n'
            '    <button class="btn" id="tPal" type="button" title="ألوان الموقع">' + ICO['pal'] + '<span class="hide-md">الألوان</span></button>')
    s = rep(s, '<span class="hide-md">قفل سبورات الطلاب</span></button>', '<span class="hide-md">قفل السبورات</span></button>')
    s = rep(s, '<span class="hide-md">جلسة جديدة</span></button></div>', '<span class="hide-md">حصة جديدة</span></button></div>')
    s = rep(s, "$('#tLock').lastElementChild.textContent = m.locked ? 'فتح سبورات الطلاب' : 'قفل سبورات الطلاب';", "$('#tLock').lastElementChild.textContent = m.locked ? 'فتح السبورات' : 'قفل السبورات';")
    return s

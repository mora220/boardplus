# ⚙️ in the teacher's top bar: choose which top-bar buttons and which board tools show. Hidden items are hidden with
# a style rule (so it survives the toolbar re-drawing itself), kept on the device and in the teacher's account.

CODE = r'''
/* ======================= ⚙️ choose the buttons and tools that show ======================= */
const UIH = { set: new Set(), st: null };
const UIH_TOP = [['tQuiz', 'كويز سريع'], ['tLB', 'لوحة الصدارة'], ['tTimerBtn', 'مؤقت للحل'], ['tLock', 'قفل سبورات الطلاب'], ['tPick', 'اختيار طالب'], ['tFeel', 'كيف فهمتم؟'], ['tPal', 'ألوان الموقع'], ['tMic', 'الصوت: المايكات'], ['tEnd', 'إنهاء الحصة'], ['tNew', 'حصة جديدة'], ['tCls', 'الفصل / دخول حر'], ['tConn', 'حالة الاتصال'], ['tLang', 'اللغة'], ['tQR', 'رمز QR'], ['tCopy', 'نسخ رابط الدخول']];
function uihCss() {
  const sel = [...UIH.set].map(k => { const [a, b] = k.split(':'); return a === 'top' ? `#${b}` : a === 't' ? `#tTools [data-t="${b}"]` : a === 'i' ? `#tTools [data-i="${b}"]` : a === 'pal' ? '#tTools .palwrap' : '' }).filter(Boolean);
  if (!UIH.st) { UIH.st = document.createElement('style'); UIH.st.id = 'uiHide'; document.head.appendChild(UIH.st) }
  UIH.st.textContent = sel.length ? sel.join(',') + '{display:none!important}' : '';
}
function uihSave() { const a = [...UIH.set]; try { ls.set('rb_uihide', JSON.stringify(a)) } catch (e) {} if (typeof ME !== 'undefined' && ME && ME.uid) DB.set(`teachers/${ME.uid}/uihide`, a.length ? a : null).catch(() => {}); uihCss() }
function uihInit() {
  try { UIH.set = new Set(JSON.parse(ls.get('rb_uihide') || '[]')) } catch (e) {} uihCss();
  if (typeof ME !== 'undefined' && ME && ME.uid) DB.get(`teachers/${ME.uid}/uihide`).then(v => { if (Array.isArray(v)) { UIH.set = new Set(v); try { ls.set('rb_uihide', JSON.stringify(v)) } catch (e) {} uihCss() } }).catch(() => {});
}
function uihItems() {   // what the board toolbar holds right now
  const out = [], seen = new Set(), nm = b => String(b.getAttribute('title') || '').split(/[:(]/)[0].trim();
  document.querySelectorAll('#tTools [data-ld], #tTools [data-t], #tTools [data-x], #tTools .palbtn').forEach(b => {
    const k = b.dataset.t ? 't:' + b.dataset.t : b.dataset.i ? 'i:' + b.dataset.i : b.classList.contains('palbtn') ? 'pal:' : ''; if (!k || seen.has(k)) return; seen.add(k);
    out.push([k, nm(b) || k, b.innerHTML]) });
  return out;
}
function openUiSet() {
  const tile = (k, n, ic) => `<label class="uis-t${UIH.set.has(k) ? ' off' : ''}"><input type="checkbox" data-k="${k}" ${UIH.set.has(k) ? '' : 'checked'}><span class="uis-i">${ic}</span><span class="uis-n">${esc(n)}</span><i class="uis-sw"></i></label>`;
  const top = UIH_TOP.filter(([id]) => document.getElementById(id)).map(([id, n]) => { const b = document.getElementById(id), svg = b.querySelector('svg, .ic3'); return tile('top:' + id, n, svg ? svg.outerHTML : '•') }).join('');
  const tools = uihItems().map(([k, n, ic]) => tile(k, n, ic)).join('');
  modal(`<h3 class="aih">${svgI('gear')}إعدادات السبورة</h3><p class="muted" style="margin:0 0 10px;font-size:13px">اختار الأزرار والأدوات اللي تظهر عندك. اللي تقفله يختفي من الشاشة ويرجع وقت ما تحب.</p>
    <div class="uis-h">أزرار الشريط اللي فوق</div><div class="uis-g">${top}</div>
    <div class="uis-h">أدوات السبورة</div><div class="uis-g">${tools}</div>
    <div class="row"><button class="btn" id="uisAll" type="button">↺ إرجاع الكل</button><span class="grow"></span><button class="btn pri" data-close>تم</button></div>`, v => {
    v.querySelector('.dlg').classList.add('uis-dlg');
    v.addEventListener('change', e => { const c = e.target.closest('[data-k]'); if (!c) return; const k = c.dataset.k; if (c.checked) UIH.set.delete(k); else UIH.set.add(k); c.closest('.uis-t').classList.toggle('off', !c.checked); uihSave() });
    v.querySelector('#uisAll').onclick = () => { UIH.set.clear(); uihSave(); v.querySelectorAll('[data-k]').forEach(c => { c.checked = true; c.closest('.uis-t').classList.remove('off') }) };
  });
}
'''

CSS = r'''
/* ---------- ⚙️ board settings ---------- */
.uis-dlg{width:min(720px,94vw);max-width:94vw;max-height:90vh;overflow:auto}
.uis-h{font-weight:800;font-size:14px;margin:12px 2px 8px;color:var(--muted,#5b6478)}
.uis-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.uis-t{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1.5px solid var(--line,#e3e7f0);border-radius:12px;cursor:pointer;background:var(--surface,#fff);user-select:none;transition:opacity .15s,border-color .15s}
.uis-t input{position:absolute;opacity:0;pointer-events:none}
.uis-t .uis-i{width:26px;height:26px;display:grid;place-items:center;flex:none}.uis-t .uis-i svg,.uis-t .uis-i .ic3{width:22px;height:22px}
.uis-t .uis-n{flex:1;font-size:13px;font-weight:700;line-height:1.25}
.uis-t .uis-sw{width:30px;height:18px;border-radius:99px;background:#22c55e;position:relative;flex:none}.uis-t .uis-sw::after{content:"";position:absolute;top:2px;right:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:right .15s}
.uis-t.off{opacity:.55;border-style:dashed}.uis-t.off .uis-sw{background:#cbd2df}.uis-t.off .uis-sw::after{right:14px}
.uis-t:has(input:focus-visible){outline:2px solid var(--accent,#6c4ce6);outline-offset:2px}
'''

GEAR = '<symbol id="i-gear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></symbol>'


def apply(s, r1):
    if 'id="i-gear"' not in s:
        s = r1(s, '    <symbol id="i-trash"', '    ' + GEAR + '\n    <symbol id="i-trash"')
    s = r1(s, '    <button class="btn langbtn" id="tLang" type="button"></button>',
           '    <button class="btn icon" id="tUiSet" type="button" title="إعدادات السبورة: اختار الأزرار والأدوات اللي تظهر" aria-label="إعدادات السبورة"><svg class="ico"><use href="#i-gear"/></svg></button>\n    <button class="btn langbtn" id="tLang" type="button"></button>')
    s = r1(s, "/* ======================= toolbar ======================= */", CODE.strip() + "\n\n/* ======================= toolbar ======================= */")
    s = r1(s, "  { const sp = document.createElement('span'); sp.className = 'sep'; $('#tTools').append(sp, $('#tPager')) }",
           "  { const sp = document.createElement('span'); sp.className = 'sep'; $('#tTools').append(sp, $('#tPager')) }\n  uihInit(); { const g = $('#tUiSet'); if (g) g.onclick = openUiSet }")
    i = s.index("</style>"); s = s[:i] + CSS + s[i:]
    return s

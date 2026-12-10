"""Dec 10 asks:
- «العبها ككويز» (the classic quiz): every correct answer inside the time gets the same point; no double points for
  speed. Tug-of-war, football and the car race keep their speed rules (they score elsewhere).
- Man of the match: on a computer the picture is copied to the clipboard (Ctrl+V), like the leaderboard snapshot;
  phones still share/save it.
- Platform admin dashboard: «حصص شغالة الآن» cards on top (teacher, code, students online, enter), filters
  (all / in a class now / waiting / suspended), and a full-screen mode where teachers show as a grid of cards."""

CSS = r"""
.alive h4{margin:4px 0 8px;font-size:15px;display:flex;gap:8px;align-items:center}
.alive h4 span{background:#1f9d55;color:#fff;border-radius:99px;padding:0 9px;font-size:12px;line-height:1.7}
.algrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.alc{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1.5px solid #bfe8cf;background:linear-gradient(180deg,#f2fbf5,#fff);border-radius:14px}
.alc img{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none;box-shadow:0 0 0 3px #1f9d55}
.alc div{display:flex;flex-direction:column;min-width:0;flex:1;font-size:12.5px;color:var(--muted)}
.alc b{color:var(--ink);font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.afilt{display:flex;gap:6px;flex-wrap:wrap}
.afilt button{border:1.5px solid var(--line,#d6deeb);background:var(--surface,#fff);border-radius:99px;padding:5px 12px;font:600 13px/1.4 inherit;font-family:inherit;cursor:pointer;color:inherit}
.afilt button.on{background:#2f5bd3;border-color:#2f5bd3;color:#fff}
.dlg.wide.afull{width:100vw;max-width:none;height:100vh;max-height:none;border-radius:0;margin:0;overflow:auto;padding:22px clamp(16px,3vw,44px)}
.dlg.afull .astats .atile b{font-size:34px}
.dlg.afull .tlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:10px;max-height:none;overflow:visible}
.dlg.afull .algrid{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
.dlg.afull .trow{align-content:flex-start}
"""

JS = r"""
const admLiveT = t => !!(t && t.live && t.live.code && DB.now() - (t.live.at || 0) < 6 * 3600e3);
const admF = (t, f) => !f || (f === 'live' ? admLiveT(t) : f === 'wait' ? !t.active && !t.suspended : f === 'off' ? !!t.suspended : true);
function admLive(box, list, rc, follow) {
  if (!box) return; const L = Object.entries(list).filter(([, t]) => t && t.name && admLiveT(t)).sort((a, b) => (b[1].live.at || 0) - (a[1].live.at || 0));
  box.hidden = !L.length; if (!L.length) return;
  box.innerHTML = `<h4>🟢 حصص شغالة الآن <span>${L.length}</span></h4><div class="algrid">` + L.map(([id, t]) => { follow(t.live.code); const r = rc[t.live.code];
    return `<div class="alc"><img src="${photoOf(t.name, t.photo)}" alt="" referrerpolicy="no-referrer"><div><b>${esc(t.name)}</b><span>كود الحصة <b class="num" style="font-size:13px">${esc(t.live.code)}</b></span><span>👥 ${r ? `${r.on} طالب متصل${r.all > r.on ? ` من ${r.all}` : ''}` : '…'}</span></div>${id === ME.uid ? '' : `<button class="btn pri" type="button" data-lw="${esc(t.live.code)}" data-n="${esc(t.name)}">👁 دخول</button>`}</div>` }).join('') + '</div>';
}
async function motmSave(btn) {
  if (matchMedia('(pointer:coarse)').matches || !window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) return motmSaveOld(btn);
  const o = { name: btn.dataset.n, team: btn.dataset.tn, color: btn.dataset.tc, score: btn.dataset.sc, pts: +btn.dataset.pts || 0 }, t = btn.dataset.t;
  btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '⏳ جاري تجهيز الصورة…';
  const blobP = (async () => { const eng = ROLE === 't' ? FB.g : FB.s; let shot = null; if (eng && eng.snap) shot = await eng.snap(o.name, t); return motmCompose(shot, o) })();
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobP })]); toast('📸 تم نسخ صورة رجل المباراة. الصقها بـ Ctrl+V') }
  catch (e) {
    try { const blob = await blobP, a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'BoardPlus_رجل_المباراة.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('المتصفح ما سمح بالنسخ، فنزّلت الصورة على جهازك') }
    catch (x) { toast('تعذر تجهيز الصورة، حاول مرة ثانية', true) }
  } finally { btn.disabled = false; btn.innerHTML = old }
}
"""


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip().replace('\n', '') + "\n.sc .rn{border:0;")
    # quiz: one point for any correct answer in time
    s = rep(s, "up[`${sid}/${r.qid}`] = a.c === ans ? (dt <= lim / 4 ? QUIZ_FAST : QUIZ_OK) : 0;", "up[`${sid}/${r.qid}`] = a.c === ans ? QUIZ_OK : 0;")
    s = rep(s, "والإجابة الصحيحة في الكويز نقطتان لو كانت في أول ربع الوقت، ونقطة بعده.", "وكل إجابة صحيحة في الكويز قبل انتهاء الوقت = نقطة.")
    s = rep(s, "const QUIZ_FAST = 2, QUIZ_OK = 1;   // الإجابة الصحيحة: نقطتان في أول ربع الوقت، ونقطة بعده", "const QUIZ_FAST = 1, QUIZ_OK = 1;   // الكويز: كل إجابة صحيحة قبل انتهاء الوقت = نقطة (الألعاب لها حساب السرعة الخاص بها)")
    # man of the match → clipboard on computers
    s = rep(s, "async function motmSave(btn) {", "async function motmSaveOld(btn) {")
    s = rep(s, "/* ---- images ---- */\nfunction fileToJpeg(", JS + "\n/* ---- images ---- */\nfunction fileToJpeg(")
    s = rep(s, "\">📸 احفظ صورة رجل المباراة", "\">📸 انسخ صورة رجل المباراة")
    # admin dashboard
    s = rep(s, "modal(`<h3 class=\"aih\">${svgI('users')}لوحة الإدارة</h3>\n    <div class=\"astats\" id=\"aStats\"></div>",
            "modal(`<h3 class=\"aih\">${svgI('users')}لوحة الإدارة<button class=\"btn\" id=\"aFull\" type=\"button\" style=\"margin-inline-start:auto\">⛶ ملء الشاشة</button></h3>\n    <div class=\"astats\" id=\"aStats\"></div><div class=\"alive\" id=\"aLive\" hidden></div>")
    s = rep(s, "<input class=\"inp\" id=\"aSearch\" placeholder=\"ابحث باسم المعلم أو بريده\" autocomplete=\"off\">",
            "<input class=\"inp\" id=\"aSearch\" placeholder=\"ابحث باسم المعلم أو بريده\" autocomplete=\"off\"><div class=\"afilt\" id=\"aFilt\"><button type=\"button\" data-f=\"\" class=\"on\">الكل</button><button type=\"button\" data-f=\"live\">في حصة الآن</button><button type=\"button\" data-f=\"wait\">بانتظار الموافقة</button><button type=\"button\" data-f=\"off\">موقوف</button></div>")
    s = rep(s, "const uns = []; let list = {}, settings = {}, stats = {}, q = '';", "const uns = []; let list = {}, settings = {}, stats = {}, q = '', fl = '';")
    s = rep(s, "(!q || (t.name + ' ' + (t.email || '')).toLowerCase().includes(q)))", "(!q || (t.name + ' ' + (t.email || '')).toLowerCase().includes(q)) && admF(t, fl))")
    s = rep(s, "    const draw = () => {\n      drawStats();", "    const draw = () => {\n      drawStats(); admLive($v('#aLive'), list, rc, follow);")
    s = rep(s, "    $v('#aSearch').oninput = e => {",
            "    $v('#aLive').onclick = e => { const b = e.target.closest('[data-lw]'); if (b) { close(); watchSession(b.dataset.lw, b.dataset.n) } };\n"
            "    $v('#aFilt').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; fl = b.dataset.f; $v('#aFilt').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw() };\n"
            "    const aFs = on => { const d = v.querySelector('.dlg'); d.classList.toggle('afull', on); $v('#aFull').textContent = on ? '🗗 تصغير' : '⛶ ملء الشاشة' };\n"
            "    $v('#aFull').onclick = () => { const on = !v.querySelector('.dlg').classList.contains('afull'); aFs(on); try { if (on && v.requestFullscreen) v.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}) } catch (x) {} };\n"
            "    const fsc = () => { if (!document.fullscreenElement && v.querySelector('.dlg').classList.contains('afull')) aFs(false) }; document.addEventListener('fullscreenchange', fsc);\n"
            "    uns.push(() => { document.removeEventListener('fullscreenchange', fsc); if (document.fullscreenElement === v) document.exitFullscreen().catch(() => {}) });\n"
            "    $v('#aSearch').oninput = e => {")
    return s

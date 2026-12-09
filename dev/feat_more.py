"""Three teacher asks (Dec 2026):
1. «تحدّث»: speech to text (browser speech recognition, ar-SA) in the question dialog and as a board button with its own icon
   (a mic beside lines of text). On the board the words open as editable text so a slip can be fixed before Enter.
2. Game sound: one master level for every sound (mute + volume slider) — a button in the quiz header for the teacher,
   and the students' sound button now opens the same slider.
3. In the ٢ / ٣ big-board view each student's board gets the four correction marks (✓ ✗ ★ ممتاز): pick one, tap the
   spot on that student's board. Points and the praise line work as in the correction view."""

CSS = r"""
.dictating{background:#e0242f!important;color:#fff!important;border-color:#e0242f!important;animation:dictP 1s infinite}
@keyframes dictP{50%{box-shadow:0 0 0 6px rgba(224,36,47,.25)}}
.vpop{position:fixed;z-index:2147483002;background:var(--surface,#fff);color:var(--ink,#15213a);border:1px solid var(--line,#d6deeb);border-radius:14px;padding:8px 12px;box-shadow:0 12px 30px -10px rgba(0,0,0,.35);display:flex;align-items:center;gap:10px;direction:rtl;font:700 13px var(--f-body,inherit)}
.vpop input[type=range]{width:150px;accent-color:#6c4ce6;direction:ltr}
.vpop button{border:0;background:transparent;border-radius:10px;padding:2px;cursor:pointer;line-height:0}
.vpop .ic3{width:32px;height:32px}
.vpop .pc{min-width:38px;text-align:center;font-variant-numeric:tabular-nums}
#rVol .ic3{width:26px;height:26px}
.sc .mkbar{display:none}
.grid.bigcols .sc .mkbar{display:flex;gap:6px;margin-inline-start:14px;flex:none;margin-inline-end:auto}
.grid.bigcols .sc .nm span{flex:0 1 auto}
.mkbar button{border:0;background:transparent;padding:2px;border-radius:9px;cursor:pointer;line-height:0}
.mkbar button.on{box-shadow:0 0 0 2.5px #2f5bd3;background:#eef3ff}
.mkbar .ic3{width:32px;height:32px}
.sc.placing canvas{cursor:crosshair;outline:3px dashed #2f5bd3;outline-offset:-3px}
"""

JS = r"""
/* ---------- speech to text («تحدّث») ---------- */
const DICT = { r: null };
const dictFix = t => {
  const N = '([0-9٠-٩]+)';
  [[/\s*(?:زائد|plus)\s*/g, ' + '], [/\s*(?:ناقص|minus)\s*/g, ' − '], [/\s*(?:يساوي|تساوي|equals)\s*/g, ' = '], [/\s*(?:مقسوما? على|قسمة)\s*/g, ' ÷ '], [/\s*(?:ضرب|في|times|x)\s*/g, ' × ']]
    .forEach(([w, o]) => { t = t.replace(new RegExp(N + '(' + w.source + ')' + N, 'g'), (m, a, _, b) => a + o + b) });
  return arDigits(t.replace(/\s+/g, ' ').trim());
};
function dictate(btn, onText) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast('تحويل الصوت لنص يحتاج متصفح Chrome أو Safari حديث');
  if (DICT.r) { try { DICT.r.stop() } catch (e) {} return }
  const r = new SR(); r.lang = EN ? 'en-US' : 'ar-SA'; r.interimResults = false; r.continuous = true; r.maxAlternatives = 1;
  let fin = '';
  r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) fin += ' ' + e.results[i][0].transcript };
  r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('اسمح للموقع باستخدام المايك من إعدادات المتصفح'); else if (e.error === 'no-speech') toast('ما سمعتش كلام، جرّب تاني'); else if (e.error !== 'aborted') toast('تعذّر تحويل الصوت لنص، تأكد من الإنترنت') };
  r.onend = () => { DICT.r = null; btn && btn.classList.remove('dictating'); const t = fin.trim(); if (t) onText(dictFix(t)) };
  try { r.start(); DICT.r = r; btn && btn.classList.add('dictating'); toast('🎙️ اتكلم… ولما تخلص اضغط الزر تاني') } catch (e) { toast('تعذّر تشغيل المايك') }
}
function boardDictate(bd, tb, btnSel) {
  const btn = document.querySelector(btnSel);
  dictate(btn, txt => {
    let y = 60; bd.map.forEach(v => { if (!v || v.f) return; if (v.t === 'text') y = Math.max(y, v.y + String(v.s || '').split('\n').length * (v.z || 40) * 1.3); else if (v.p) for (let i = 1; i < v.p.length; i += 2) y = Math.max(y, v.p[i]) });
    const st = tb.get ? tb.get() : {}, z = st.z || 44; y = Math.min(H - z * 1.6, y + 30);
    bd.openText(W * .06, y, { c: st.c || '#15213a', z });
    const ta = bd.txt; if (ta) { ta.value = txt; ta.dispatchEvent(new Event('input')); toast('راجع الكلام واضغط Enter للتثبيت') }
  });
}

/* ---------- game sound: one master level ---------- */
const VOL = { v: Math.min(1, Math.max(0, parseFloat(ls.get('bp_vol') || '1'))) };
if (!(VOL.v >= 0)) VOL.v = 1;
function volHook(a) { try { const d = a.destination, g = a.createGain(); g.connect(d); Object.defineProperty(a, 'destination', { value: g, configurable: true }); a.__mg = g; g.gain.value = window.KMUTE ? 0 : VOL.v } catch (e) {} }
function volApply() { try { if (AC && AC.__mg) AC.__mg.gain.setTargetAtTime(window.KMUTE ? 0 : VOL.v, AC.currentTime, .05) } catch (e) {} }
function volIcons() { const m = !!window.KMUTE || !VOL.v, b = document.getElementById('rVol'); if (b) { b.innerHTML = ico3(m ? 'mute' : 'snd'); b.title = 'صوت اللعبة'; } document.querySelectorAll('.gvol').forEach(x => x.textContent = gvolLbl()); try { kidSnd() } catch (e) {} }
function volMute(m) { window.KMUTE = m; try { KID.muted = m } catch (e) {} ls.set('bp_mute', m ? '1' : '0'); if (!m) audio(); volApply(); volIcons() }
function volPop(btn) {
  const old = document.querySelector('.vpop'); if (old) { old.remove(); if (old._b === btn) return }
  const p = document.createElement('div'); p.className = 'vpop'; p._b = btn;
  p.innerHTML = '<button type="button" class="vm"></button><input type="range" min="0" max="100" step="5" aria-label="مستوى الصوت"><span class="pc"></span>';
  (document.fullscreenElement || document.body).appendChild(p);
  const r = btn.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight;
  p.style.top = (r.bottom + 8 + ph > innerHeight ? r.top - ph - 8 : r.bottom + 8) + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - pw - 8, r.left + r.width / 2 - pw / 2)) + 'px';
  const rg = p.querySelector('input'), pc = p.querySelector('.pc'), vm = p.querySelector('.vm');
  const upd = () => { const m = !!window.KMUTE, n = m ? 0 : Math.round(VOL.v * 100); rg.value = n; pc.textContent = n + '٪'; vm.innerHTML = ico3(m || !VOL.v ? 'mute' : 'snd'); vm.title = m ? 'تشغيل الصوت' : 'كتم الصوت' };
  rg.oninput = () => { const v = rg.value / 100; if (v > 0) { VOL.v = v; ls.set('bp_vol', String(v)); if (window.KMUTE) volMute(false) } else volMute(true); volApply(); volIcons(); upd() };
  vm.onclick = () => { if (window.KMUTE || !VOL.v) { if (!VOL.v) { VOL.v = .6; ls.set('bp_vol', '0.6') } volMute(false) } else volMute(true); upd() };
  upd();
  setTimeout(() => { const off = e => { if (!p.contains(e.target) && !btn.contains(e.target)) { p.remove(); removeEventListener('pointerdown', off, true) } }; addEventListener('pointerdown', off, true) });
}
const gvolLbl = () => (window.KMUTE || !VOL.v ? '🔇' : '🔊') + ' الصوت';
addEventListener('click', e => { const b = e.target.closest('.gvol'); if (b) volPop(b) });
setTimeout(() => { const b = document.getElementById('rVol'); if (b) b.onclick = () => volPop(b); volIcons() });

/* ---------- the four correction marks on each board in the ٢ / ٣ view ---------- */
const CM = { sid: '', k: '' };
const CM_KINDS = [['ok', 'علامة صح'], ['no', 'علامة خطأ'], ['star', 'نجمة'], ['great', 'ختم ممتاز']];
function cardMarks(s) {
  const bar = document.createElement('div'); bar.className = 'mkbar';
  bar.innerHTML = CM_KINDS.map(([k, n]) => `<button type="button" data-mk="${k}" title="${n}: اختره ثم اضغط مكانه على سبورة الطالب" aria-label="${n}">${ico3(k)}</button>`).join('');
  const nm = s.card.querySelector('.nm span'); nm ? nm.after(bar) : s.card.appendChild(bar);
}
function cmClear() { document.querySelectorAll('.sc.placing').forEach(c => c.classList.remove('placing')); document.querySelectorAll('.mkbar button.on').forEach(b => b.classList.remove('on')); CM.sid = ''; CM.k = '' }
function cardMarkClick(s, e) {
  if (!$('#sGrid').classList.contains('bigcols')) return false;
  const b = e.target.closest('.mkbar button');
  if (b) { const same = CM.sid === s.sid && CM.k === b.dataset.mk; cmClear(); if (!same) { CM.sid = s.sid; CM.k = b.dataset.mk; b.classList.add('on'); s.card.classList.add('placing') } return true }
  if (e.target.closest('.mkbar')) return true;
  if (CM.sid === s.sid && e.target === s.cv) {
    const r = s.cv.getBoundingClientRect(), x = Math.round((e.clientX - r.left) / r.width * W), y = Math.round((e.clientY - r.top) / r.height * H);
    cardStamp(s, CM.k, x, y); cmClear(); return true;
  }
  if (CM.sid) { cmClear(); return e.target === s.cv }
  return false;
}
function cardStamp(s, k, x, y) {
  const b = `sessions/${T.code}`, id = uid();
  DB.set(`${b}/mk/${s.sid}/${id}`, { t: 'stamp', k, x, y, z: 80 });
  if (k === 'no') return;
  DB.set(`${b}/pts/${s.sid}/${id}`, STAMP_PTS); try { SFX.chime() } catch (e) {}
  const txt = praiseText(s.info && s.info.name), z = 54, m = document.createElement('canvas').getContext('2d'); m.font = `700 ${z}px "Aref Ruqaa", serif`;
  const w = Math.ceil(m.measureText(txt).width) + 10, gap = k === 'great' ? 90 : 55;
  let tx = x - gap - w; if (tx < 20) tx = Math.min(W - w - 20, x + gap);
  const ty = Math.max(10, Math.min(H - 80, y - z * .7));
  DB.set(`${b}/mk/${s.sid}/${uid()}`, { t: 'text', f: 'h', x: tx, y: ty, s: txt, c: '#e0242f', z, wd: w, of: id });
}
"""

DICT_SYM = '<symbol id="i-dict" viewBox="0 0 24 24"><rect x="14" y="2.5" width="5" height="9" rx="2.5"/><path d="M11.5 9.5a5 5 0 0 0 10 0M16.5 14.5V17M2.5 7h8M2.5 11h7M2.5 15h9M2.5 19h12"/></symbol>'


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip().replace('\n', '') + "\n.sc .rn{border:0;")
    s = rep(s, '<symbol id="i-mic"', DICT_SYM + '<symbol id="i-mic"')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS + "\n/* ======================= STUDENT ======================= */")
    # 1. speech to text
    s = rep(s, "      { icon: 'show', label: 'عرض للطلاب: صورة سؤال، صوت، فيديو، رابط، باوربوينت', color: '#0e9f6e', onClick: openShow },",
            "      { icon: 'dict', label: 'تحدّث: حوّل كلامك لكتابة على السبورة', color: '#16a34a', onClick: () => boardDictate(tBoard, tTool, '#tTools [data-i=\"dict\"]') },\n      { icon: 'show', label: 'عرض للطلاب: صورة سؤال، صوت، فيديو، رابط، باوربوينت', color: '#0e9f6e', onClick: openShow },")
    s = rep(s, "      { icon: 'mic', label: 'تسجيل صوت',",
            "      { icon: 'dict', label: 'تحدّث: حوّل كلامك لكتابة على سبورتك', color: '#16a34a', onClick: () => boardDictate(S.board, S.tool, '#sTools [data-i=\"dict\"]') },\n      { icon: 'mic', label: 'تسجيل صوت',")
    s = rep(s, 'id="qedHw" title="اكتب بخط يدك في المربع ويتحول لنص في المكان الذي تكتب فيه (السؤال أو أحد الخيارات)">✍️ اكتب بخط اليد</button>',
            'id="qedHw" title="اكتب بخط يدك في المربع ويتحول لنص في المكان الذي تكتب فيه (السؤال أو أحد الخيارات)">✍️ اكتب بخط اليد</button><button type="button" class="btn frb" id="qedMic" title="تحدّث ويتحول كلامك لنص في المكان الذي تكتب فيه (السؤال أو أحد الخيارات)">${svgI(\'dict\')} تحدّث</button>')
    s = rep(s, "    if (e.target.closest('#qedHw')) {",
            "    if (e.target.closest('#qedMic')) { const f = lastRf && lastRf.isConnected ? lastRf : $q('#qedQ'), rg = lastRange; dictate(e.target.closest('#qedMic'), txt => { rfInsert(f, txt, rg && f.contains(rg.startContainer) ? rg : null); later() }); return }\n    if (e.target.closest('#qedHw')) {")
    # 2. sound
    s = rep(s, "if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();",
            "if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); volHook(AC) }")
    s = rep(s, "forEach(b => b.onclick = kidMute); kidSnd();", "forEach(b => b.onclick = () => volPop(b)); kidSnd();")
    s = rep(s, '<button class="btn" id="rEnd">إنهاء الكويز</button>',
            '<button class="btn icon" id="rVol" type="button" title="صوت اللعبة" aria-label="صوت اللعبة"></button><button class="btn" id="rEnd">إنهاء الكويز</button>')
    s = s.replace('innerHTML = `<button class="rbtn" id="fbFull">', 'innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button><button class="rbtn" id="fbFull">')
    s = rep(s, """${end ? '<button class="rbtn" id="rcClose">إغلاق</button>'""", """<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button>${end ? '<button class="rbtn" id="rcClose">إغلاق</button>'""")
    s = rep(s, """$('#tgAct').innerHTML = end ? '' : '<button class="rbtn red" id="rcEnd">⏹ إنهاء</button><button class="rbtn" id="rcHide">إغلاق مؤقت</button>';""", """$('#tgAct').innerHTML = `<button class="rbtn gvol" type="button" title="صوت اللعبة">${gvolLbl()}</button>` + (end ? '' : '<button class="rbtn red" id="rcEnd">⏹ إنهاء</button><button class="rbtn" id="rcHide">إغلاق مؤقت</button>');""")
    # 3. marks on the big boards
    s = rep(s, "T.st.set(sid, s); setTimeout(() => attSync(), 300);", "T.st.set(sid, s); cardMarks(s); setTimeout(() => attSync(), 300);")
    s = rep(s, "card.onclick = e => { if (e.target.closest('.rm'))", "card.onclick = e => { if (cardMarkClick(s, e)) return; if (e.target.closest('.rm'))")
    return s

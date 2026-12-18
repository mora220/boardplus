"""BoardPlus AI lesson prep («جهّز درس بالذكاء الاصطناعي»): the teacher gives a photo of a textbook page, some pages
of a PDF, or just a lesson title and grade, and picks how many board pages to make. The AI writes the lesson in the
same JSON shape as public/lib/lessons.json (cover goals, explanation, examples, practice, tables, mind maps, Venn,
number lines, exit ticket) plus quiz questions; the pages are drawn by the library's own painter and saved in
«دروسي الجاهزة», so the lesson opens in any class like any saved lesson, and its questions become a quiz set.

The AI runs exactly like «كويز فوري بالذكاء الاصطناعي»: the teacher's own free Gemini key (kept in their browser),
their own Claude API key, or no key at all by copying the request into claude.ai and pasting the answer back.
Nothing here costs the site owner anything and no key is kept on the server."""

CSS = r"""
.apshots{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 0}
.apshots figure{margin:0;position:relative;width:92px;height:118px;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 0 0 2px var(--line,#e6e2f7)}
.apshots img{width:100%;height:100%;object-fit:cover;display:block}
.apshots button{position:absolute;top:4px;inset-inline-end:4px;width:26px;height:26px;border-radius:50%;border:0;background:rgba(43,45,85,.75);color:#fff;font-size:14px;line-height:26px;padding:0;cursor:pointer}
.appdf{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0}
.appdf .nm{font-weight:700;color:var(--muted,#6b6f9a);font-size:14px}
.apintro{margin:0 0 8px;color:var(--muted,#6b6f9a);font-size:14px}
.libthumbs .im img.bk{object-fit:contain;background:#f4f5fa}
.libhd #libAI{white-space:nowrap}
"""

JS = r"""
/* ---------- AI lesson prep: book page, PDF pages or a lesson title → board pages + quiz, saved in «دروسي الجاهزة» ---------- */
function apPrompt(o) {
  const content = o.np >= 3 ? o.np - 1 : o.np;
  const from = o.src === 'topic' ? `عن درس «${o.lesson}»${o.subj ? ` في مادة ${o.subj}` : ''}، كما يُدرَّس عادةً في هذا الصف`
    : o.src === 'pdf' ? `من صفحات الكتاب المرفقة${o.from ? ` (الصفحات ${o.from} إلى ${o.to} من ملف PDF)` : ''}، وابنِ الدرس على محتواها فقط`
    : 'من صورة صفحة الكتاب المرفقة، وابنِ الدرس على محتواها فقط';
  return `أنت معلم خبير ومصمم دروس. جهّز درسًا على السبورة لطلاب ${o.level || 'المرحلة الابتدائية'} ${from}.${o.notes ? `\nملاحظات المعلم: ${o.notes}` : ''}
المطلوب: ${content} صفحة سبورة بالضبط${o.np >= 3 ? ' (غير صفحة الغلاف التي تُبنى من الأهداف)' : ''}، و${o.nq} أسئلة للكويز${o.nq ? '' : ' (اترك qs فارغة)'}.
اختر لكل صفحة نوعًا مناسبًا من هذه الأنواع:
- شرح: {"k":"text","h":"عنوان الصفحة","lines":["من 3 إلى 5 جمل قصيرة"],"ex":{"h":"مثال","lines":["سطر أو سطران"]}} (ex اختياري)
- تدريب يحلّه الطلاب على سبوراتهم: {"k":"try","h":"حُلّ على سبورتك","items":["من 2 إلى 4 تمارين قصيرة"]}
- جدول: {"k":"table","h":"...","cols":["من 2 إلى 4 أعمدة"],"rows":[["خلية","خلية"]]} (حتى 5 صفوف، اترك الخلية "" لو الطلاب سيملؤونها، ولو أول عمود عناوين صفوف اجعل أول عنصر في cols "")
- مقارنة (شكل فن): {"k":"venn","h":"...","a":"الأول","b":"الثاني","ia":["ما يخص الأول"],"ib":["ما يخص الثاني"],"ic":["المشترك"]} (حتى 3 في كل جزء)
- خريطة ذهنية: {"k":"map","h":"...","c":"الفكرة الرئيسة","items":["من 4 إلى 6 أفكار فرعية قصيرة"]}
- خط أعداد: {"k":"numline","h":"...","from":0,"to":10,"step":1} (من 4 إلى 20 قسمًا)
- نماذج كسور: {"k":"fracbars","h":"...","dens":[1,2,3,4]}
- تذكرة خروج في آخر الدرس: {"k":"exit","h":"تذكرة الخروج","p":["3 أشياء تعلمتها اليوم","2 ...","1 ..."]}
القواعد:
- اكتب بلغة المحتوى، وبأسلوبك أنت، ولا تنسخ فقرات الكتاب حرفيًا. لو الدرس بالإنجليزية اكتب كل شيء بالإنجليزية واجعل lang "en".
- الجمل قصيرة وواضحة تناسب السبورة (أقل من 20 كلمة في السطر).
- رتّب الصفحات: شرح ثم أمثلة ثم تدريب، وفي الآخر تدريب أو تذكرة خروج.
- اكتب الأرقام بالأرقام 0-9، والكسر بالشكل بسط/مقام مثل 3/4، واحسب أي عملية بدقة وتحقق منها مرتين.
- الأسئلة: اختيار من متعدد {"q":"...","o":["...","...","...","..."],"a":0} (4 خيارات مختلفة، و a رقم الخيار الصحيح من 0 إلى 3) أو صح وخطأ {"q":"عبارة","tf":true}. نوّع بينهما.
- s واحدة من: ${o.subs} (واختر tpl لو المادة غير موجودة)، و e إيموجي واحد يناسب الدرس.
أعد JSON فقط دون أي نص آخر، بهذا الشكل:
{"t":"عنوان الدرس","s":"math","e":"🍕","g":"الصف الخامس","d":"وصف الدرس في سطر","lang":"ar","goals":["من 2 إلى 4 أهداف قصيرة"],"pages":[...],"qs":[...]}`;
}
function apParse(txt) {
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}'); if (a < 0 || b < a) throw new SyntaxError('no json');
  const j = JSON.parse(txt.slice(a, b + 1)); if (!j || typeof j !== 'object' || Array.isArray(j)) throw new SyntaxError('not object'); return j;
}
function apFix(j, o, D) {        // whatever the AI sent → a lesson the library painter can draw safely
  const S = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 220);
  const A = (v, n) => (Array.isArray(v) ? v : []).map(S).filter(Boolean).slice(0, n);
  const subs = D.subjects.map(s => s.id), l = { t: S(j.t).slice(0, 60) || o.lesson || 'درس جديد', s: subs.includes(j.s) ? j.s : 'tpl', g: S(j.g).slice(0, 40) || o.level || '', d: S(j.d), ai: 1 };
  if (j.lang === 'en') l.lang = 'en';
  const em = typeof j.e === 'string' ? j.e.trim() : ''; l.e = em && [...em].length <= 4 && !/[A-Za-z0-9\u0600-\u06ff]/.test(em) ? em : libSub(l.s).e;
  const pages = [];
  for (const p of (Array.isArray(j.pages) ? j.pages : [])) {
    if (!p || typeof p !== 'object') continue; const k = p.k, h = S(p.h).slice(0, 60);
    if (k === 'text') { const lines = A(p.lines, 6); if (!lines.length) continue; const el = p.ex && A(p.ex.lines, 3); pages.push(el && el.length ? { k, h, lines, ex: { h: S(p.ex.h).slice(0, 40) || (l.lang ? 'Example' : 'مثال'), lines: el } } : { k, h, lines }) }
    else if (k === 'try') { const items = A(p.items, 6); if (items.length) pages.push({ k, h, items }) }
    else if (k === 'table') {
      const cols = (Array.isArray(p.cols) ? p.cols : []).map(S).slice(0, 4); if (cols.length < 2 || cols.every(c => !c)) continue;
      const rows = Array.isArray(p.rows) ? p.rows.filter(Array.isArray).slice(0, 6).map(r => cols.map((_, i) => S(r[i]).slice(0, 80))) : [];
      pages.push({ k, h, cols, rows: rows.length ? rows : 4 });
    }
    else if (k === 'venn') { if (S(p.a) && S(p.b)) pages.push({ k, h, a: S(p.a).slice(0, 30), b: S(p.b).slice(0, 30), ia: A(p.ia, 3), ib: A(p.ib, 3), ic: A(p.ic, 3) }) }
    else if (k === 'map') { const items = A(p.items, 6).map(s => s.slice(0, 60)); if (S(p.c)) pages.push({ k, h, c: S(p.c).slice(0, 40), items, n: Math.max(3, items.length) }) }
    else if (k === 'numline') {
      const f = +p.from, t = +p.to, st = +p.step; if (![f, t, st].every(Number.isFinite) || st <= 0 || t <= f) continue;
      const c = Math.round((t - f) / st); if (c >= 2 && c <= 20 && Math.abs(f + c * st - t) < 1e-6) pages.push({ k, h, from: f, to: t, step: st });
    }
    else if (k === 'fracbars') { const dens = (Array.isArray(p.dens) ? p.dens : []).map(n => Math.round(+n)).filter(n => n >= 1 && n <= 12).slice(0, 6); if (dens.length) pages.push({ k, h, dens }) }
    else if (k === 'exit') { const pp = A(p.p, 3); if (pp.length === 3) pages.push({ k, h, p: pp }) }
  }
  l.pages = pages.slice(0, o.np >= 3 ? o.np - 1 : o.np);
  const goals = o.np >= 3 ? A(j.goals, 4).map(s => s.slice(0, 90)) : []; if (goals.length) l.goals = goals;
  l.qs = [];
  for (const q of (Array.isArray(j.qs) ? j.qs : [])) {
    if (!q || !S(q.q)) continue;
    const tf = typeof q.tf === 'boolean' ? q.tf : typeof q.answer === 'boolean' ? q.answer : null;
    if (tf != null) { l.qs.push({ q: S(q.q), tf }); continue }
    const op = (Array.isArray(q.o) ? q.o : Array.isArray(q.options) ? q.options : []).map(S), a = Math.round(+(q.a != null ? q.a : q.answer));
    if (op.length === 4 && op.every(Boolean) && new Set(op).size === 4 && a >= 0 && a <= 3) l.qs.push({ q: S(q.q), o: op, a });
  }
  l.qs = l.qs.slice(0, o.nq);
  if (!l.pages.length && !l.goals) throw { msg: 'الرد ما فيه صفحات درس صالحة. جرّب مرة ثانية.' };
  if (!l.lang) {            // Arabic lessons: decimal point → Arabic decimal mark (digits themselves are turned when drawn)
    const fix = v => typeof v === 'string' ? v.replace(/(\d)\.(\d)/g, '$1٫$2') : Array.isArray(v) ? v.map(fix) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v;
    return fix(l);
  }
  return l;
}
const apPw = n => n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتان' : n <= 10 ? `${arDigits(n)} صفحات` : `${arDigits(n)} صفحة`;
const apImgPart = s => { const [meta, b64] = s.split(','); return { mt: (meta.match(/data:(.*?);/) || [])[1] || 'image/jpeg', b64 } };
async function apGemini(key, prompt, shots) {
  let models = [];
  try { models = await geminiModels(key) } catch (e) { if (e.status === 400 || e.status === 403) throw e }
  const PREF = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest'];
  models = [...PREF.filter(m => !models.length || models.includes(m)), ...models.filter(m => !PREF.includes(m))];
  const cached = ls.get('rb_gm_model'); if (cached && models.includes(cached)) models = [cached, ...models.filter(m => m !== cached)];
  const parts = [...shots.map(s => { const p = apImgPart(s); return { inlineData: { mimeType: p.mt, data: p.b64 } } }), { text: prompt }];
  let last = null;
  for (const model of models.slice(0, 6)) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.5, responseMimeType: 'application/json' } })
    });
    if (res.ok) {
      const j = await res.json(), txt = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
      try { const o = apParse(txt); ls.set('rb_gm_model', model); return o } catch (e) {}
      last = { status: 200, t: 'empty or unreadable answer from ' + model, g: true }; continue;
    }
    last = { status: res.status, t: await res.text(), g: true };
    if ((res.status === 400 && /API_KEY|api key/i.test(last.t)) || res.status === 403) break;
  }
  throw last;
}
async function apClaude(key, prompt, shots) {
  let last = null;
  for (const model of AI_MODELS) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model, max_tokens: 8000, messages: [{ role: 'user', content: [...shots.map(s => { const p = apImgPart(s); return { type: 'image', source: { type: 'base64', media_type: p.mt, data: p.b64 } } }), { type: 'text', text: prompt }] }] })
    });
    if (res.ok) { const j = await res.json(); return apParse((j.content || []).map(c => c.text || '').join('')) }
    last = { status: res.status, t: await res.text() };
    if (!(res.status === 404 || (res.status === 400 && /model/i.test(last.t)))) break;
  }
  throw last;
}
async function apPdfShots(doc, from, to) {     // chosen PDF pages → JPEG pictures (for the AI, and for the board if asked)
  const out = [];
  for (let i = from; i <= to; i++) {
    const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), sc = Math.min(3, 1600 / Math.max(v0.width, v0.height)), vp = pg.getViewport({ scale: sc });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise; out.push(c.toDataURL('image/jpeg', .84));
  }
  return out;
}
async function apSave(l, book) {      // the drawn pages (and the book pages if asked) → «دروسي الجاهزة»
  const id = 'l' + uid(); l.id = id;
  const pages = [...book.map(src => ({ src, bg: 'plain', bk: 1 })), ...await libRender(l)];
  for (let i = 0; i < pages.length; i++) { const k = lsPage(id, i); await DB.set(k, { bgType: pages[i].bg, imgT: null }); await DB.set(k + '/bgImg', pages[i].src) }
  const meta = { n: libN(l, l.t).slice(0, 40), c: pages.length, at: DB.now(), ai: l };
  await DB.set(`${lsKey()}/${id}`, meta); return { id, meta, pages };
}
function apPickFiles(accept, multi, fn) {   // iPhone/iPad Safari drops the change event of a file input that is not in the page, so it stays in the page until a file comes
  document.querySelectorAll('input.appick').forEach(x => x.remove());
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.multiple = !!multi; inp.className = 'appick'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
  inp.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
  let got = false;
  const take = () => { if (got) return; const fs = [...(inp.files || [])]; if (!fs.length) return; got = true; inp.remove(); fn(fs) };
  inp.addEventListener('change', take); inp.addEventListener('input', take); inp.addEventListener('cancel', () => inp.remove());
  document.body.appendChild(inp); inp.click();
}
const apKind = f => {          // by type, and by name when the phone sends no type (files from iCloud, HEIC photos)
  const n = String((f && f.name) || '').toLowerCase(), t = String((f && f.type) || '').toLowerCase();
  if (t === 'application/pdf' || /\.pdf$/.test(n)) return 'pdf';
  if (/^image\//.test(t) || /\.(jpe?g|png|gif|webp|heic|heif|bmp|tiff?)$/.test(n)) return 'img';
  if (/\.(docx?|pptx?|ppsx?|xlsx?|pages|key|numbers)$/.test(n) || /msword|officedocument|powerpoint|excel|spreadsheet|presentation/.test(t)) return 'office';
  return '';
};
const apNoKind = f => apKind(f) === 'office' ? 'ملفات Word وPowerPoint مش مدعومة هنا. احفظ الملف بصيغة PDF واختاره، أو صوّر صفحة الكتاب.'
  : 'نوع الملف ده مش مدعوم. اختار صورة لصفحة الكتاب أو ملف PDF.';
const apReadBuf = f => f.arrayBuffer ? f.arrayBuffer() : new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsArrayBuffer(f) });
async function apImgFile(f) {   // a photo → JPEG (object URL first: it reads HEIC on iPhone and files with no type)
  let u = '';
  try {
    u = URL.createObjectURL(f); const im = await loadImg(u);
    if (im && im.width) {
      const r = Math.min(1, 1600 / im.width, 1600 / im.height), c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .85);
    }
  } catch (e) { console.error(e) } finally { if (u) URL.revokeObjectURL(u) }
  return fileToJpeg(f, 1600, 1600);
}
function aiPrepOpen() {
  if (!ME.uid) return toast('سجّل الدخول أولاً', true);
  if (QZ.run) return toast('فيه كويز شغال الآن. أنهه أولًا', true);
  let shots = [], pdf = null, busy = false; QZ.aiOpen = true;
  let mode = ls.get('rb_ai_mode2') || 'gemini', src = ls.get('rb_ap_src') || 'img';
  const gk0 = ls.get('rb_gm_key') || '', ck0 = ls.get('rb_ai_key') || '', np0 = +ls.get('rb_ap_np') || 4, nq0 = ls.get('rb_ap_nq') || '5';
  modal(`<h3 class="aih">${svgI('ai')}جهّز درس بالذكاء الاصطناعي</h3>
    <p class="apintro">اختار مصدر الدرس وعدد الصفحات، والذكاء الاصطناعي يعمل صفحات السبورة وأسئلة الكويز، ويحفظ الدرس في «دروسي الجاهزة».</p>
    <div class="seg aimode aisrc" id="apSrc"><button data-s="img">📷 صفحة الكتاب</button><button data-s="pdf">📄 ملف PDF</button><button data-s="topic">✏️ عنوان الدرس</button></div>
    <div id="apImg"><div class="aidrop" id="apDrop" tabindex="0" role="button">${svgI('img')}<span>الصق صورة صفحة الكتاب هنا (Ctrl + V) أو اضغط لرفعها. تقدر تضيف لحد ٤ صور.</span></div>
      <div class="apshots" id="apShots"></div>${T.bg.img ? `<button class="btn" id="apBoard" type="button">${svgI('img')}<span>استخدم الصورة اللي على السبورة</span></button>` : ''}</div>
    <div id="apPdf"><div class="appdf"><button class="btn" id="apPick" type="button">📄 اختار ملف PDF</button><span class="nm" id="apFile"></span></div>
      <div class="aigrid" id="apRange" hidden><label>من صفحة<input class="inp" id="apFrom" type="number" min="1" value="1"></label><label>إلى صفحة<input class="inp" id="apTo" type="number" min="1" value="1"></label></div>
      <small class="muted">تقدر تختار لحد ٦ صفحات من الملف.</small></div>
    <div class="aitopic" id="apTopic">
      <label>المادة<input class="inp" id="apSubj" placeholder="مثال: علوم" value="${esc(ls.get('rb_ap_subj') || '')}"></label>
      <label>عنوان الدرس<input class="inp" id="apLesson" placeholder="مثال: دورة الماء في الطبيعة"></label>
      <label class="full">ملاحظات (اختياري)<input class="inp" id="apNotes" placeholder="مثال: المنهج السعودي، ركّز على أمثلة من الحياة"></label>
      <small>المحتوى من معلومات الذكاء الاصطناعي العامة عن الدرس، راجعه قبل الحصة.</small></div>
    <div class="aigrid">
      <label>الصف<input class="inp" id="apLevel" placeholder="مثال: الصف الخامس" value="${esc(ls.get('rb_ai_level') || '')}"></label>
      <label>عدد صفحات السبورة<select class="inp" id="apNp">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}"${n === np0 ? ' selected' : ''}>${apPw(n)}</option>`).join('')}</select></label>
      <label>أسئلة الكويز<select class="inp" id="apNq">${['0', '3', '5', '8', '10'].map(n => `<option value="${n}"${n === nq0 ? ' selected' : ''}>${n === '0' ? 'بدون أسئلة' : arDigits(n) + ' أسئلة'}</option>`).join('')}</select></label>
    </div>
    <label class="aiauto" id="apBookL"><input type="checkbox" id="apBook"${ls.get('rb_ap_book') === '1' ? ' checked' : ''}> حط صفحات الكتاب نفسها في أول الدرس</label>
    <div class="seg aimode" id="apMode"><button data-m="gemini">فوري ومجاني (Gemini)</button><button data-m="claude">Claude API</button><button data-m="copy">نسخ ولصق من Claude</button></div>
    <div id="apGem"><details class="aikey"${gk0 ? '' : ' open'}><summary>مفتاح Gemini المجاني${gk0 ? ' ✓ محفوظ' : ' (مرة واحدة فقط)'}</summary>
      <ol class="howto"><li>افتح <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> وادخل بحساب Google.</li><li>اضغط <b dir="ltr">Create API key</b> وانسخ المفتاح.</li><li>الصقه هنا. يُحفظ في متصفحك وما تحتاجه مرة ثانية.</li></ol>
      <input class="inp" id="apGk" type="password" dir="ltr" placeholder="AIza..." value="${esc(gk0)}" autocomplete="off">
      <small>مجاني من Google بحد استخدام يومي، وما يحتاج بطاقة.</small></details></div>
    <div id="apCl"><details class="aikey"${ck0 ? '' : ' open'}><summary>مفتاح Claude API${ck0 ? ' ✓ محفوظ' : ''}</summary>
      <input class="inp" id="apCk" type="password" dir="ltr" placeholder="sk-ant-..." value="${esc(ck0)}" autocomplete="off">
      <small>مفتاح Claude API له رصيد منفصل عن اشتراك Claude Pro.</small></details></div>
    <div id="apFree" class="aisteps">
      <div class="step"><b>1</b><div>انسخ الطلب <button class="btn" id="apCopy" type="button">${svgI('copy')}<span>نسخ الطلب</span></button></div></div>
      <div class="step"><b>2</b><div>افتح <a href="https://claude.ai/new" target="_blank" rel="noopener">محادثة جديدة في Claude</a>، والصق الطلب <span id="apStep2"></span></div></div>
      <div class="step"><b>3</b><div>انسخ رد Claude والصقه هنا:</div></div>
      <textarea class="inp aipaste" id="apPaste" rows="4" dir="auto" placeholder='{"t":"...","pages":[...],"qs":[...]}'></textarea>
    </div>
    <p class="err" id="apErr"></p>
    <div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="apGo">${svgI('ai')}<span>جهّز الدرس</span></button></div>`,
  (v, close) => {
    const dlg = v.querySelector('.dlg'); dlg.classList.add('wide');
    const $v = q => v.querySelector(q), go = $v('#apGo'), err = $v('#apErr'), drop = $v('#apDrop');
    const paint = () => {
      v.querySelectorAll('#apSrc button').forEach(b => b.classList.toggle('on', b.dataset.s === src));
      v.querySelectorAll('#apMode button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
      $v('#apImg').hidden = src !== 'img'; $v('#apPdf').hidden = src !== 'pdf'; $v('#apTopic').hidden = src !== 'topic'; $v('#apBookL').hidden = src === 'topic';
      $v('#apGem').hidden = mode !== 'gemini'; $v('#apCl').hidden = mode !== 'claude'; $v('#apFree').hidden = mode !== 'copy';
      $v('#apStep2').textContent = src === 'topic' ? 'فقط.' : src === 'pdf' ? 'وأرفق ملف الـ PDF.' : 'وأرفق صورة صفحة الكتاب.';
      go.lastElementChild.textContent = mode === 'copy' ? 'اعمل الدرس من الرد' : 'جهّز الدرس'; err.textContent = '';
    };
    $v('#apSrc').onclick = e => { const b = e.target.closest('button'); if (!b) return; src = b.dataset.s; ls.set('rb_ap_src', src); paint(); if (src === 'topic') setTimeout(() => $v('#apLesson').focus(), 30) };
    $v('#apMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; ls.set('rb_ai_mode2', mode); paint() };
    const thumbs = () => { $v('#apShots').innerHTML = shots.map((s, i) => `<figure><img src="${s}" alt="صفحة ${i + 1}"><button type="button" data-x="${i}" aria-label="حذف">✕</button></figure>`).join('') };
    $v('#apShots').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { shots.splice(+b.dataset.x, 1); thumbs() } };
    const say = m => { err.textContent = m; toast(m, true) };
    const addShot = async f => {
      if (!f) return; const k = apKind(f);
      if (k === 'pdf') return openPdf(f);
      if (k !== 'img') return say(apNoKind(f));
      if (src !== 'img') { src = 'img'; ls.set('rb_ap_src', src); paint() }
      if (shots.length >= 4) return say('أقصى حاجة ٤ صور في الدرس الواحد.');
      err.textContent = '';
      try { shots.push(await apImgFile(f)); thumbs() }
      catch (e) { console.error(e); say(/hei[cf]/i.test(f.type + f.name) ? 'المتصفح ما قدرش يقرأ صورة HEIC. خد لقطة شاشة للصفحة أو غيّر صيغة الكاميرا إلى JPG وجرّب تاني.' : 'تعذر قراءة الصورة. جرّب صورة تانية.') }
    };
    const openPdf = async f => {
      if (src !== 'pdf') { src = 'pdf'; ls.set('rb_ap_src', src); paint() }
      err.textContent = ''; pdf = null; $v('#apRange').hidden = true;
      if (f.size > 80 * 1048576) { $v('#apFile').textContent = ''; return say('ملف الـ PDF كبير جدًا (أكتر من ٨٠ ميجا). اختار ملف أصغر أو الصفحات المطلوبة بس.') }
      $v('#apFile').textContent = `جاري فتح ${f.name || 'الملف'}…`;
      let lib;
      try { lib = await loadPdfJs() } catch (e) { console.error(e); $v('#apFile').textContent = ''; return say('تعذر تحميل قارئ ملفات PDF. تأكد من الإنترنت وجرّب تاني.') }
      try {
        pdf = await lib.getDocument({ data: new Uint8Array(await apReadBuf(f)) }).promise;
        $v('#apFile').textContent = `${f.name || 'ملف PDF'}: ${apPw(pdf.numPages)}`; $v('#apRange').hidden = false;
        $v('#apFrom').max = $v('#apTo').max = pdf.numPages; $v('#apFrom').value = 1; $v('#apTo').value = Math.min(pdf.numPages, 2);
      } catch (e) {
        console.error(e); pdf = null; $v('#apFile').textContent = '';
        say(e && e.name === 'PasswordException' ? 'ملف الـ PDF ده محمي بكلمة سر. افتح الحماية أو اختار ملف تاني.' : 'تعذر فتح ملف الـ PDF. ممكن يكون تالف أو مش PDF. جرّب ملف تاني.');
      }
    };
    const takeFiles = async fs => {
      const pd = fs.find(f => apKind(f) === 'pdf'), im = fs.filter(f => apKind(f) === 'img');
      if (pd && !im.length) return openPdf(pd);
      if (!im.length) return say(apNoKind(fs[0]));
      for (const f of im) await addShot(f);
    };
    QZ.aiSet = addShot;
    new MutationObserver((m, o) => { if (!v.isConnected) { o.disconnect(); QZ.aiOpen = false; QZ.aiSet = null } }).observe(document.body, { childList: true });
    drop.onclick = () => apPickFiles('image/*', true, takeFiles);
    drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drop.click() } };
    const bb = $v('#apBoard'); if (bb) bb.onclick = () => {
      const im = T.bg.img, r = Math.min(1, 1600 / im.width, 1600 / im.height), c = document.createElement('canvas');
      c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      if (shots.length < 4) { shots.push(c.toDataURL('image/jpeg', .85)); thumbs() }
    };
    $v('#apPick').onclick = () => apPickFiles('application/pdf,.pdf', false, takeFiles);
    const opts = () => ({
      src, np: +$v('#apNp').value || 4, nq: +$v('#apNq').value || 0, level: $v('#apLevel').value.trim(),
      subj: $v('#apSubj').value.trim(), lesson: $v('#apLesson').value.trim(), notes: $v('#apNotes').value.trim(),
      from: src === 'pdf' ? Math.round(+$v('#apFrom').value || 1) : 0, to: src === 'pdf' ? Math.round(+$v('#apTo').value || 1) : 0
    });
    const subsTxt = async () => (await libLoad()).subjects.map(s => `${s.id} (${s.n})`).join('، ');
    const check = (o, needPics) => {
      if (o.src === 'topic' && !o.lesson) throw { msg: 'اكتب عنوان الدرس أولًا.' };
      if (o.src === 'img' && needPics && !shots.length) throw { msg: 'الصق صورة صفحة الكتاب أولًا (Ctrl + V) أو ارفعها.' };
      if (o.src === 'pdf') {
        if (!pdf) throw { msg: 'اختار ملف الـ PDF أولًا.' };
        if (o.from < 1 || o.to < o.from || o.to > pdf.numPages) throw { msg: `اختار صفحات من ١ إلى ${arDigits(pdf.numPages)}.` };
        if (o.to - o.from > 5) throw { msg: 'أقصى حاجة ٦ صفحات من الملف في الدرس الواحد.' };
      }
    };
    $v('#apCopy').onclick = async () => {
      const o = opts(); try { check(o, false) } catch (e) { err.textContent = e.msg; return }
      const txt = apPrompt({ ...o, subs: await subsTxt() });
      try { await navigator.clipboard.writeText(txt); toast('تم نسخ الطلب') }
      catch (e) { modal(`<h3>انسخ الطلب</h3><textarea class="inp" rows="9" readonly dir="rtl">${esc(txt)}</textarea><div class="row"><button class="btn pri" data-close>تم</button></div>`, w => { const ta = w.querySelector('textarea'); ta.focus(); ta.select() }) }
    };
    const done = (l, saved) => {
      const N = t => libN(l, t), S = libSub(l.s), ar = libAr(l);
      const ansOf = q => q.tf != null ? (q.tf ? (ar ? 'صح' : 'True') : (ar ? 'خطأ' : 'False')) : N(q.o[q.a || 0]);
      dlg.classList.remove('wide'); dlg.classList.add('libdlg');
      dlg.innerHTML = `<div class="libhd"><h3>✨ الدرس جاهز واتحفظ في «دروسي»</h3><div class="grow"></div><button class="btn icon" data-close title="إغلاق" aria-label="إغلاق">✕</button></div>
        <div class="libdet"><div class="ttl"${ar ? '' : ' dir="ltr"'}><span class="em" style="background:${libMix(S.c, '#ffffff', .84)}">${l.e}</span><div><b>${esc(N(l.t))}</b><small>${esc(S.n)}${l.g ? ' · ' + esc(N(l.g)) : ''}</small></div></div>
        ${l.d ? `<p${ar ? '' : ' dir="ltr"'}>${esc(N(l.d))}</p>` : ''}
        <h4>صفحات السبورة</h4><div class="libthumbs">${saved.pages.map((p, i) => `<figure><div class="im"><img${p.bk ? ' class="bk"' : ''} alt="صفحة ${i + 1}" src="${p.src}"></div><figcaption>صفحة ${arDigits(i + 1)}${p.bk ? ' من الكتاب' : ''}</figcaption></figure>`).join('')}</div>
        ${l.qs.length ? `<h4>أسئلة الكويز</h4><ol class="libqs"${ar ? '' : ' dir="ltr"'}>${l.qs.map(q => `<li>${esc(N(q.q))}<small>✓ ${esc(ansOf(q))}</small></li>`).join('')}</ol>` : ''}</div>
        <div class="libact"><span class="note">راجع المحتوى قبل الحصة، الذكاء الاصطناعي ممكن يغلط. وتقدر تكتب على الصفحات وتعدّل زي ما تحب.</span><button class="btn" id="apMore" type="button">✨ درس تاني</button><button class="btn pri" id="apOpen" type="button">▶ افتحه على السبورة</button></div>`;
      dlg.querySelector('#apMore').onclick = () => { close(); aiPrepOpen() };
      dlg.querySelector('#apOpen').onclick = () => { close(); lsOpen(saved.id, saved.meta) };
    };
    go.onclick = async () => {
      if (busy) return; err.textContent = ''; const o = opts(), book = src !== 'topic' && $v('#apBook').checked, label = go.lastElementChild.textContent;
      ls.set('rb_ai_level', o.level); ls.set('rb_ap_np', String(o.np)); ls.set('rb_ap_nq', String(o.nq)); ls.set('rb_ap_book', book ? '1' : '0'); if (o.subj) ls.set('rb_ap_subj', o.subj);
      busy = true; go.disabled = true;
      try {
        check(o, mode !== 'copy' || book);
        const D = await libLoad(), prompt = apPrompt({ ...o, subs: await subsTxt() });
        let pics = src === 'img' ? shots.slice() : [];
        if (src === 'pdf' && (mode !== 'copy' || book)) { go.lastElementChild.textContent = 'جاري قراءة صفحات الملف…'; pics = await apPdfShots(pdf, o.from, o.to) }
        let j;
        if (mode === 'copy') {
          const txt = $v('#apPaste').value.trim(); if (!txt) throw { msg: 'الصق رد Claude في المربع أولًا.' };
          try { j = apParse(txt) } catch (e) { throw { msg: 'الرد ما فيه درس مفهوم. انسخ رد Claude كاملًا.' } }
        } else {
          const key = (mode === 'gemini' ? $v('#apGk') : $v('#apCk')).value.trim();
          if (!key) { v.querySelector(mode === 'gemini' ? '#apGem details' : '#apCl details').open = true; throw { msg: mode === 'gemini' ? 'الصق مفتاح Gemini المجاني أولًا (مرة واحدة فقط).' : 'اكتب مفتاح Claude API أولًا.' } }
          ls.set(mode === 'gemini' ? 'rb_gm_key' : 'rb_ai_key', key);
          go.lastElementChild.textContent = 'جاري تجهيز الدرس… (ممكن ياخد دقيقة)';
          j = mode === 'gemini' ? await apGemini(key, prompt, pics) : await apClaude(key, prompt, pics);
        }
        const l = apFix(j, o, D);
        go.lastElementChild.textContent = 'جاري رسم الصفحات وحفظها…';
        const saved = await apSave(l, book ? pics : []);
        busy = false; done(l, saved);
      } catch (e) { console.error(e); err.textContent = aiErrMsg(e); go.disabled = false; go.lastElementChild.textContent = label; busy = false }
    };
    paint();
  });
}
"""


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip().replace('\n', '') + "\n.sc .rn{border:0;")
    s = rep(s, "/* ======================= show to students: audio, video, links, PowerPoint ======================= */",
            JS + "\n/* ======================= show to students: audio, video, links, PowerPoint ======================= */")
    # the library and «دروسي الجاهزة» both open it
    s = rep(s, """<button class="btn" id="libMine" type="button">💾 ${EN ? 'My lessons' : 'دروسي المحفوظة'}</button>""",
            """<button class="btn" id="libMine" type="button">💾 ${EN ? 'My lessons' : 'دروسي المحفوظة'}</button><button class="btn pri" id="libAI" type="button">✨ ${EN ? 'Make a lesson with AI' : 'جهّز درس بالذكاء الاصطناعي'}</button>""")
    s = rep(s, "    v.querySelector('#libMine').onclick = () => { close(); lsMenu() };",
            "    v.querySelector('#libMine').onclick = () => { close(); lsMenu() };\n    v.querySelector('#libAI').onclick = () => { close(); aiPrepOpen() };")
    s = rep(s, '<div class="row"><button class="btn" id="lsLib">📚 مكتبة الدروس</button>',
            '<div class="row"><button class="btn" id="lsAI">✨ جهّز درس بالذكاء الاصطناعي</button><button class="btn" id="lsLib">📚 مكتبة الدروس</button>')
    s = rep(s, "    v.querySelector('#lsLib').onclick = () => { close(); libOpen() };",
            "    v.querySelector('#lsLib').onclick = () => { close(); libOpen() };\n    v.querySelector('#lsAI').onclick = () => { close(); aiPrepOpen() };")
    # a lesson made by the AI shows its questions in the list, and opening it puts them in Quiz
    s = rep(s, "<b>${esc(m.n)}</b><small>${m.c || 0} ${m.c === 1 ? 'صفحة' : 'صفحات'} · ${day(m.at)}</small>",
            "<b>${m.ai ? '✨ ' : ''}${esc(m.n)}</b><small>${m.c || 0} ${m.c === 1 ? 'صفحة' : 'صفحات'}${m.ai && m.ai.qs && m.ai.qs.length ? ` · ${arDigits(m.ai.qs.length)} أسئلة` : ''} · ${day(m.at)}</small>")
    s = rep(s, """    await goPage(ids[0], { order, save: !blank });
    toast(`📚 فُتح «${meta.n}»: ${pages.length} ${pages.length === 1 ? 'صفحة' : 'صفحات'}${blank ? '' : ' بعد صفحاتك الحالية'}`);""",
            """    await goPage(ids[0], { order, save: !blank });
    const nq = meta.ai && (meta.ai.qs || []).length ? await libQs({ ...meta.ai, id }).catch(e => { console.error(e); return -1 }) : 0;
    toast(`📚 فُتح «${meta.n}»: ${pages.length} ${pages.length === 1 ? 'صفحة' : 'صفحات'}${blank ? '' : ' بعد صفحاتك الحالية'}${nq > 0 ? `، و${arDigits(nq)} أسئلة جاهزة في زر الكويز` : ''}`, nq < 0);""")
    return s

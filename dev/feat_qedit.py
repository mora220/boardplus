"""Write a question yourself («كتابة سؤال»: multiple choice or true/false, with fractions) and edit the questions the AI writes: every AI question in the question bank gets a ✏️ button. It opens a window with
the question text, the four choices (or true / false) and the right answer; changes are checked (no empty text or
choices, an answer must be picked), the question picture is drawn again, and the bank is updated for everyone. The
switch between «اختيار من متعدد» and «صح / خطأ» is available in the same window."""

CSS = r"""
.qed-bg{position:fixed;inset:0;z-index:120;background:rgba(15,23,42,.5);display:grid;place-items:center;padding:16px}
.qed{width:min(620px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--surface);border-radius:20px;padding:18px;box-shadow:0 30px 60px -20px rgba(0,0,0,.5);display:grid;gap:12px;direction:rtl}
.qed h3{margin:0;font:800 18px var(--f-display,inherit);display:flex;align-items:center;gap:8px}
.qed label.f{display:grid;gap:6px;font-weight:700;font-size:13px;color:var(--muted)}
.qed textarea{width:100%;min-height:86px;resize:vertical;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;font:600 16px var(--f-body,inherit);color:var(--ink);background:var(--surface)}
.qed,.qed *{box-sizing:border-box}
.qed{overflow-x:hidden}
.qed .qeops{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:8px}
.qed .op{min-width:0}
@media (max-width:560px){.qed .qeops{grid-template-columns:1fr!important}}
.qed .op{display:flex;align-items:center;gap:8px;border:1.5px solid var(--line);border-radius:12px;padding:6px 8px 6px 10px;background:var(--surface)}
.qed .op.ok{border-color:#16a34a;background:#f0fdf4}
.qed .op b{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent);flex:none}
.qed .op.ok b{background:#16a34a;color:#fff}
.qed .op input[type=text]{flex:1;min-width:60px;width:auto;height:auto;box-shadow:none;border:0;outline:0;background:none;font:600 16px var(--f-body,inherit);color:var(--ink);padding:6px 0}
.qed .op .right{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--muted);white-space:nowrap;cursor:pointer}
.qed .tfr{display:flex;gap:8px}
.qed .tfr button{flex:1;border:1.5px solid var(--line);border-radius:12px;padding:12px;background:var(--surface);font:800 16px var(--f-body,inherit);cursor:pointer;color:var(--ink)}
.qed .tfr button.on{border-color:#16a34a;background:#16a34a;color:#fff}
.qed .rf{min-height:46px;border:1.5px solid var(--line);border-radius:12px;padding:6px 12px;font:600 18px/2.3 var(--f-body,inherit);color:var(--ink);background:var(--surface);outline:0;white-space:pre-wrap;word-break:break-word}
.qed .rf.q{min-height:90px}
.qed .rf:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.qed .op .rf{flex:1;min-width:0;border:0;box-shadow:none!important;padding:2px 0;min-height:40px}
.qfr{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 4px;line-height:1;user-select:none}
.qfr input{width:2.6em;text-align:center;border:1.5px solid var(--line);border-radius:7px;padding:2px;font:800 16px var(--f-body,inherit);color:var(--ink);background:var(--surface-2,#f6f7fb)}
.qfr input:focus{outline:0;border-color:var(--accent)}
.qfr i{display:block;width:100%;height:2.5px;border-radius:2px;background:var(--ink);margin:3px 0}
.qed .frb{justify-self:start;display:inline-flex;align-items:center;gap:8px}
.qed .frb .mini{display:inline-flex;flex-direction:column;align-items:center;font:900 12px/1 var(--f-body,inherit)}
.qed .frb .mini i{width:12px;height:2px;background:currentColor;margin:2px 0}
.qed .err{color:#dc2626;font-weight:700;font-size:13px;min-height:16px}
.qed .act{display:flex;gap:8px;justify-content:flex-start}
.qed .pv{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff}
.qed .pv img{display:block;width:100%}
"""

JS = r"""
/* ======================= edit an AI question (text, choices, right answer) ======================= */
function rfFrac(n, d) { const s = document.createElement('span'); s.className = 'qfr'; s.contentEditable = 'false'; s.innerHTML = `<input inputmode="numeric" aria-label="البسط" placeholder="بسط"><i></i><input inputmode="numeric" aria-label="المقام" placeholder="مقام">`; const [a, b] = s.querySelectorAll('input'); a.value = n; b.value = d; return s }
function rfSet(el, v) { el.textContent = ''; String(v || '').replace(/([0-9٠-٩]+)\s*\/\s*([0-9٠-٩]+)/g, '\u0000$1/$2\u0000').split('\u0000').forEach(p => { const m = p.match(/^([0-9٠-٩]+)\/([0-9٠-٩]+)$/); el.appendChild(m ? rfFrac(m[1], m[2]) : document.createTextNode(p)) }) }
function rfGet(el) { let out = ''; el.childNodes.forEach(n => { if (n.nodeType === 3) out += n.textContent; else if (n.classList && n.classList.contains('qfr')) { const [a, b] = n.querySelectorAll('input'); if (a.value.trim() || b.value.trim()) out += ` ${a.value.trim() || '؟'}/${b.value.trim() || '؟'} ` } else if (n.nodeName === 'BR') out += ' '; else out += rfGet(n) }); return out.replace(/\s+/g, ' ').trim() }
async function qEdit(id) {
  const isNew = !id, q = isNew ? { text: '', kind: 'mc', opts: ['', '', '', ''], ans: '' } : QZ.bank.find(x => x.id === id); if (!q || (!isNew && !q.text)) return;
  let kind = q.kind === 'tf' ? 'tf' : 'mc', opts = (q.opts || []).slice(0, 4); while (opts.length < 4) opts.push('');
  let ans = q.ans || '';
  const bg = document.createElement('div'); bg.className = 'qed-bg';
  bg.innerHTML = `<div class="qed" role="dialog" aria-label="تعديل السؤال"><h3>${isNew ? '✍️ سؤال جديد' : '✏️ تعديل السؤال'}</h3>
    <div class="seg kseg" style="justify-self:start"><button type="button" data-k="mc">اختيار من متعدد</button><button type="button" data-k="tf">صح / خطأ</button></div>
    <label class="f">نص السؤال</label><div class="rf q" id="qedQ" contenteditable="true" role="textbox" aria-multiline="true" aria-label="نص السؤال"></div><button type="button" class="btn frb" id="qedFr" title="يُدرج كسرًا في المكان الذي تكتب فيه (السؤال أو أحد الخيارات)"><span class="mini">٣<i></i>٤</span>إدراج كسر</button>
    <div id="qedBody"></div><div class="pv"><img alt="معاينة السؤال"></div><div class="err" id="qedErr"></div>
    <div class="act"><button type="button" class="btn pri" id="qedSave">${isNew ? 'إضافة السؤال' : 'حفظ التعديل'}</button>${isNew ? '<button type="button" class="btn" id="qedMore">إضافة وسؤال آخر</button>' : ''}<button type="button" class="btn" id="qedPv">معاينة</button><button type="button" class="btn" id="qedX">إلغاء</button></div></div>`;
  document.body.appendChild(bg); const $q = s => bg.querySelector(s); rfSet($q('#qedQ'), q.text); let lastRf = $q('#qedQ'), lastRange = null, pvT = 0;
  let paint = () => {
    bg.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
    read(true); $q('#qedBody').innerHTML = kind === 'tf'
      ? `<label class="f">الإجابة الصحيحة</label><div class="tfr"><button type="button" data-a="A" class="${ans === 'A' ? 'on' : ''}">صح ✓</button><button type="button" data-a="B" class="${ans === 'B' ? 'on' : ''}">خطأ ✗</button></div>`
      : `<label class="f">الخيارات (اضغط «الصحيحة» بجانب الإجابة الصحيحة)</label><div class="qeops">${'ABCD'.split('').map((c, i) => `<div class="op${ans === c ? ' ok' : ''}"><b>${optLabel(c, 'mc')}</b><div class="rf" contenteditable="true" role="textbox" data-o="${i}" aria-label="الخيار ${optLabel(c, 'mc')}"></div><label class="right"><input type="radio" name="qedA" value="${c}" ${ans === c ? 'checked' : ''}>الصحيحة</label></div>`).join('')}</div>`;
  };
  const read = keep => { bg.querySelectorAll('[data-o]').forEach(d => opts[+d.dataset.o] = rfGet(d)) };
  const fill = () => bg.querySelectorAll('[data-o]').forEach(d => rfSet(d, opts[+d.dataset.o] || ''));
  const paint0 = paint; paint = () => { paint0(); fill() };
  paint();
  const build = async () => {
    read(); const text = arDigits(rfGet($q('#qedQ')).trim()), err = $q('#qedErr'); err.textContent = '';
    if (!text) { err.textContent = 'اكتب نص السؤال.'; return null } if (/؟\/|\/؟/.test([text, ...(kind === 'mc' ? opts : [])].join(' '))) { err.textContent = 'أكمل البسط والمقام في كل كسر.'; return null }
    if (kind === 'mc') { const o = opts.map(x => arDigits(String(x || '').trim())); if (o.some(x => !x)) { err.textContent = 'اكتب الخيارات الأربعة.'; return null } if (new Set(o).size < 4) { err.textContent = 'في خيارين متشابهين، غيّر واحد منهم.'; return null } if (!'ABCD'.includes(ans) || !ans) { err.textContent = 'اختر الإجابة الصحيحة.'; return null } return { text, opts: o, ans, kind, img: await drawQuestion(text, o, 'mc') } }
    if (ans !== 'A' && ans !== 'B') { err.textContent = 'اختر صح أو خطأ.'; return null }
    return { text, opts: null, ans, kind, img: await drawQuestion(text, [], 'tf') };
  };
  const preview = async () => { read(); const text = arDigits(rfGet($q('#qedQ')).trim()); if (!text) return; const o = opts.map(v => arDigits(String(v || '').trim())); $q('.pv img').src = await drawQuestion(text, kind === 'tf' ? [] : o, kind) };
  const later = () => { clearTimeout(pvT); pvT = setTimeout(preview, 350) };
  bg.addEventListener('focusin', e => { const f = e.target.closest('.rf'); if (f) lastRf = f });
  document.addEventListener('selectionchange', function sc() { if (!bg.isConnected) return document.removeEventListener('selectionchange', sc); const sel = getSelection(); if (sel.rangeCount && lastRf && lastRf.contains(sel.anchorNode)) lastRange = sel.getRangeAt(0).cloneRange() });
  bg.addEventListener('input', e => { const f = e.target; if (f.matches && f.matches('.qfr input')) { const v = arDigits(f.value.replace(/[^0-9٠-٩]/g, '')); if (v !== f.value) f.value = v } later() });
  bg.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.rf') && (e.target.closest('[data-o]') || e.target.closest('.qfr'))) e.preventDefault() });
  preview();
  const close = () => bg.remove();
  bg.addEventListener('click', async e => {
    if (e.target === bg || e.target.closest('#qedX')) return close();
    const k = e.target.closest('[data-k]'); if (k) { read(); if (k.dataset.k !== kind) { kind = k.dataset.k; ans = '' } paint(); later(); return }
    const a = e.target.closest('[data-a]'); if (a) { ans = a.dataset.a; paint(); later(); return }
    if (e.target.matches('input[name=qedA]')) { read(); ans = e.target.value; paint(); later(); return }
    if (e.target.closest('#qedFr')) { e.preventDefault(); const sp = rfFrac('', ''), f = lastRf && lastRf.isConnected ? lastRf : $q('#qedQ'); if (lastRange && f.contains(lastRange.startContainer) && !lastRange.startContainer.closest?.('.qfr')) { lastRange.collapse(false); lastRange.insertNode(sp) } else f.appendChild(sp); sp.after(document.createTextNode(' ')); sp.querySelector('input').focus(); later(); return }
    if (e.target.closest('#qedPv')) { const r = await build(); if (r) { const pv = $q('.pv'); pv.hidden = false; pv.firstElementChild.src = r.img } return }
    if (e.target.closest('#qedSave, #qedMore')) {
      const b = e.target.closest('#qedSave, #qedMore'), more = b.id === 'qedMore'; b.disabled = true; const r = await build(); if (!r) { b.disabled = false; return }
      try {
        if (isNew) { await DB.set(`${BANK()}/qbank/${uid()}`, { ...r, o: nextOrder(), lim: clampLim(QZ.lim), src: 'manual', set: curSet() }); toast('✓ أُضيف السؤال') }
        else { await DB.update(`${BANK()}/qbank/${id}`, r); toast('✓ تم حفظ تعديل السؤال') }
        if (more) { b.disabled = false; opts = ['', '', '', '']; ans = ''; rfSet($q('#qedQ'), ''); paint(); $q('.pv img').removeAttribute('src'); $q('#qedQ').focus() } else close();
      } catch (err) { b.disabled = false; $q('#qedErr').textContent = 'تعذر الحفظ، حاول مرة ثانية.' }
    }
  });
  bg.addEventListener('keydown', e => { if (e.key === 'Escape') close() });
  setTimeout(() => $q('#qedQ').focus(), 30); bg.querySelector('#qedPv').hidden = true;
}
document.addEventListener('click', e => { const b = e.target.closest('#qList [data-qedit]'); if (b) { e.stopPropagation(); qEdit(b.closest('.qcard').dataset.id) } const w = e.target.closest('#qWrite'); if (w) qEdit(null) }, true);
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, '<button class="btn" id="qPaste"><svg class="ico"><use href="#i-paste"/></svg><span class="hide-sm">لصق صورة</span></button>',
            '<button class="btn" id="qWrite" title="اكتب سؤالًا بنفسك: اختيار من متعدد أو صح وخطأ"><svg class="ico"><use href="#i-text"/></svg><span class="hide-sm">كتابة سؤال</span></button>\n    <button class="btn" id="qPaste"><svg class="ico"><use href="#i-paste"/></svg><span class="hide-sm">لصق صورة</span></button>')
    s = rep(s, "${q.src === 'ai' ? '<span class=\"aitag\" title=\"كتبه الذكاء الاصطناعي\">✨</span>' : ''}<span class=\"grow\"></span>",
            "${q.src === 'ai' ? '<span class=\"aitag\" title=\"كتبه الذكاء الاصطناعي\">✨</span>' : ''}<span class=\"grow\"></span>${q.text ? `<button class=\"btn icon\" data-qedit aria-label=\"تعديل السؤال والخيارات\" title=\"تعديل السؤال والخيارات\">${svgI('pen')}</button>` : ''}")
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

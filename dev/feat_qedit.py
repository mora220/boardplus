"""Edit the questions the AI writes: every AI question in the question bank gets a ✏️ button. It opens a window with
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
.qed .err{color:#dc2626;font-weight:700;font-size:13px;min-height:16px}
.qed .act{display:flex;gap:8px;justify-content:flex-start}
.qed .pv{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#fff}
.qed .pv img{display:block;width:100%}
"""

JS = r"""
/* ======================= edit an AI question (text, choices, right answer) ======================= */
async function qEdit(id) {
  const q = QZ.bank.find(x => x.id === id); if (!q || !q.text) return;
  let kind = q.kind === 'tf' ? 'tf' : 'mc', opts = (q.opts || []).slice(0, 4); while (opts.length < 4) opts.push('');
  let ans = q.ans || '';
  const bg = document.createElement('div'); bg.className = 'qed-bg';
  bg.innerHTML = `<div class="qed" role="dialog" aria-label="تعديل السؤال"><h3>✏️ تعديل السؤال</h3>
    <div class="seg kseg" style="justify-self:start"><button type="button" data-k="mc">اختيار من متعدد</button><button type="button" data-k="tf">صح / خطأ</button></div>
    <label class="f">نص السؤال<textarea id="qedQ" maxlength="400"></textarea></label>
    <div id="qedBody"></div><div class="pv" hidden><img alt="معاينة السؤال"></div><div class="err" id="qedErr"></div>
    <div class="act"><button type="button" class="btn pri" id="qedSave">حفظ التعديل</button><button type="button" class="btn" id="qedPv">معاينة</button><button type="button" class="btn" id="qedX">إلغاء</button></div></div>`;
  document.body.appendChild(bg); const $q = s => bg.querySelector(s); $q('#qedQ').value = q.text;
  const paint = () => {
    bg.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
    $q('#qedBody').innerHTML = kind === 'tf'
      ? `<label class="f">الإجابة الصحيحة</label><div class="tfr"><button type="button" data-a="A" class="${ans === 'A' ? 'on' : ''}">صح ✓</button><button type="button" data-a="B" class="${ans === 'B' ? 'on' : ''}">خطأ ✗</button></div>`
      : `<label class="f">الخيارات (اضغط «الصحيحة» بجانب الإجابة الصحيحة)</label><div class="qeops">${'ABCD'.split('').map((c, i) => `<div class="op${ans === c ? ' ok' : ''}"><b>${optLabel(c, 'mc')}</b><input type="text" data-o="${i}" maxlength="80" value="${esc(opts[i] || '')}" aria-label="الخيار ${optLabel(c, 'mc')}"><label class="right"><input type="radio" name="qedA" value="${c}" ${ans === c ? 'checked' : ''}>الصحيحة</label></div>`).join('')}</div>`;
  };
  paint();
  const read = () => { bg.querySelectorAll('[data-o]').forEach(inp => opts[+inp.dataset.o] = inp.value) };
  const build = async () => {
    read(); const text = arDigits($q('#qedQ').value.trim()), err = $q('#qedErr'); err.textContent = '';
    if (!text) { err.textContent = 'اكتب نص السؤال.'; return null }
    if (kind === 'mc') { const o = opts.map(x => arDigits(String(x || '').trim())); if (o.some(x => !x)) { err.textContent = 'اكتب الخيارات الأربعة.'; return null } if (new Set(o).size < 4) { err.textContent = 'في خيارين متشابهين، غيّر واحد منهم.'; return null } if (!'ABCD'.includes(ans) || !ans) { err.textContent = 'اختر الإجابة الصحيحة.'; return null } return { text, opts: o, ans, kind, img: await drawQuestion(text, o, 'mc') } }
    if (ans !== 'A' && ans !== 'B') { err.textContent = 'اختر صح أو خطأ.'; return null }
    return { text, opts: null, ans, kind, img: await drawQuestion(text, [], 'tf') };
  };
  const close = () => bg.remove();
  bg.addEventListener('click', async e => {
    if (e.target === bg || e.target.closest('#qedX')) return close();
    const k = e.target.closest('[data-k]'); if (k) { read(); if (k.dataset.k !== kind) { kind = k.dataset.k; ans = '' } paint(); return }
    const a = e.target.closest('[data-a]'); if (a) { ans = a.dataset.a; paint(); return }
    if (e.target.matches('input[name=qedA]')) { read(); ans = e.target.value; paint(); return }
    if (e.target.closest('#qedPv')) { const r = await build(); if (r) { const pv = $q('.pv'); pv.hidden = false; pv.firstElementChild.src = r.img } return }
    if (e.target.closest('#qedSave')) {
      const b = e.target.closest('#qedSave'); b.disabled = true; const r = await build(); if (!r) { b.disabled = false; return }
      try { await DB.update(`${BANK()}/qbank/${id}`, r); toast('✓ تم حفظ تعديل السؤال'); close() } catch (err) { b.disabled = false; $q('#qedErr').textContent = 'تعذر الحفظ، حاول مرة ثانية.' }
    }
  });
  bg.addEventListener('keydown', e => { if (e.key === 'Escape') close() });
  setTimeout(() => $q('#qedQ').focus(), 30);
}
document.addEventListener('click', e => { const b = e.target.closest('#qList [data-qedit]'); if (b) { e.stopPropagation(); qEdit(b.closest('.qcard').dataset.id) } }, true);
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "${q.src === 'ai' ? '<span class=\"aitag\" title=\"كتبه الذكاء الاصطناعي\">✨</span>' : ''}<span class=\"grow\"></span>",
            "${q.src === 'ai' ? '<span class=\"aitag\" title=\"كتبه الذكاء الاصطناعي\">✨</span>' : ''}<span class=\"grow\"></span>${q.text ? `<button class=\"btn icon\" data-qedit aria-label=\"تعديل السؤال والخيارات\" title=\"تعديل السؤال والخيارات\">${svgI('pen')}</button>` : ''}")
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

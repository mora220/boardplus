"""Temporary entry by name in a class lesson: under the class list the join screen offers «دخول مؤقت» for a visitor,
a supervisor or a student trying the lesson. He types any name and takes part like everyone (board, quiz, games,
points), but he is marked as a guest: the teacher sees a «زائر» tag on his card, and he is never written into the
attendance. If the teacher links him to a name from the class list, he becomes a normal student of the class."""

CSS = r"""
.jguest{display:flex;justify-content:center;margin-top:10px}
.jguest button{border:0;background:none;color:var(--k-grape,#6c4ce6);font:800 15px inherit;text-decoration:underline;text-underline-offset:4px;cursor:pointer;padding:6px 10px}
.jgnote{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#fff7e0;color:#7a5600;border-radius:14px;padding:8px 12px;font-weight:700;font-size:14px;margin-top:8px}
.jgnote button{border:0;background:none;color:var(--k-grape,#6c4ce6);font:800 14px inherit;text-decoration:underline;cursor:pointer;padding:0}
.sc.guest .nm::after{content:"زائر";flex:none;margin-inline-start:6px;background:#fff1c9;color:#8a6100;border-radius:99px;padding:1px 8px;font-size:11px;font-weight:800}
html[lang="en"] .sc.guest .nm::after{content:"Guest"}
"""

JS = r"""
/* ======================= temporary (guest) entry in a class lesson ======================= */
const JG = { on: false };
function guestMode(on) {
  JG.on = !!on; const inp = $('#jName'), box = $('#jList'), go = $('#jGo'); let note = $('#jgNote');
  if (on) {
    if (box) box.hidden = true; inp.hidden = false; inp.readOnly = false; inp.value = ''; inp.placeholder = EN ? 'Type your name' : 'اكتب اسمك'; go.textContent = EN ? 'Join as a guest' : 'دخول مؤقت';
    if (!note) { note = document.createElement('div'); note.id = 'jgNote'; note.className = 'jgnote'; inp.after(note) }
    note.innerHTML = `👤 ${EN ? 'Guest entry: you take part normally, but you are not counted in the attendance.' : 'دخول مؤقت: تشارك في الحصة عادي، ولا يُسجَّل اسمك في كشف الحضور.'} <button type="button" id="jgBack">${EN ? 'Back to the class list' : 'رجوع لقائمة الأسماء'}</button>`; note.hidden = false;
    note.querySelector('#jgBack').onclick = () => { guestMode(false); classPicker($('#jCode').value.replace(/\D/g, '')) };
    inp.focus();
  } else if (note) note.hidden = true;
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # the class list offers the temporary entry
    s = rep(s, """    <div class="jnames">${cl.names.map(n => `<button type="button" class="jn" ${used.has(n) ? 'disabled' : ''} data-n="${esc(n)}">${esc(n)}${used.has(n) ? ' ✓' : ''}</button>`).join('')}</div>`;""",
            """    <div class="jnames">${cl.names.map(n => `<button type="button" class="jn" ${used.has(n) ? 'disabled' : ''} data-n="${esc(n)}">${esc(n)}${used.has(n) ? ' ✓' : ''}</button>`).join('')}</div>
    <div class="jguest"><button type="button" id="jgOpen">👤 ${EN ? 'Not on the list? Temporary entry (visitor, supervisor)' : 'مش في القائمة؟ دخول مؤقت (زائر أو مشرف)'}</button></div>`;
  guestMode(false); box.querySelector('#jgOpen').onclick = () => guestMode(true);""")
    s = rep(s, "  const free = () => { if (box) box.hidden = true; inp.hidden = false; go.textContent = go.dataset.t0 };",
            "  const free = () => { if (box) box.hidden = true; inp.hidden = false; go.textContent = go.dataset.t0; guestMode(false) };\n  if (JG.on) return;")
    s = rep(s, "  if (/^\\d{6}$/.test(code) && !$('#jName').readOnly) { const cl =", "  if (/^\\d{6}$/.test(code) && !$('#jName').readOnly && !JG.on) { const cl =")
    # the roster keeps the guest mark (also when the guest comes back)
    s = rep(s, "  await DB.set(rp, { name, ava: KID.ava, online: true, hand: prev ? !!prev.hand : false, joined: prev && prev.joined || DB.now(), ...(prev && prev.renamed ? { renamed: true } : {}) });",
            "  const guest = prev ? !!prev.guest && !prev.renamed : JG.on;\n"
            "  await DB.set(rp, { name, ava: KID.ava, online: true, hand: prev ? !!prev.hand : false, joined: prev && prev.joined || DB.now(), ...(prev && prev.renamed ? { renamed: true } : {}), ...(guest ? { guest: true } : {}) });")
    # the teacher: a «زائر» tag, never in the attendance; linking him to a class name makes him a student
    s = rep(s, "function stuAva(card, info) {\n", "function stuAva(card, info) {\n  if (card.classList.contains('guest') !== !!info.guest) { card.classList.toggle('guest', !!info.guest); setTimeout(() => attSync(true), 300) }\n")
    s = rep(s, "  const by = new Map(); T.st.forEach((s, sid) => { const n = String((s.info && s.info.name) || '').trim(); if (!n) return;",
            "  const by = new Map(); T.st.forEach((s, sid) => { const n = String((s.info && s.info.name) || '').trim(); if (!n || (s.info && s.info.guest)) return;")
    s = rep(s, "  await DB.update(`sessions/${T.code}/roster/${sid}`, { name: name.slice(0, 30), renamed: true });",
            "  await DB.update(`sessions/${T.code}/roster/${sid}`, { name: name.slice(0, 30), renamed: true, ...(T.clist && (T.clist.names || []).includes(name) ? { guest: null } : {}) });")
    return s

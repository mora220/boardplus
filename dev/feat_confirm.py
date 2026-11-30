"""Confirm before sending (quiz for everyone, and the self-paced race / tug of war with the usual buttons): the first
tap only picks an answer (it lights up, the others dim) and a big «تأكيد الإجابة» button appears; tapping it, or the
same answer again, sends it. Picking another answer just moves the choice. If time runs out while an answer is
picked but not confirmed, the picked answer is sent, so a slow tap is not lost."""

CSS = r"""
#qsOpts .opt.pick{transform:translateY(-3px);box-shadow:0 0 0 5px #fff,0 0 0 10px var(--k-grape,#6c4ce6),0 14px 26px -10px rgba(0,0,0,.45)}
#qsOpts.picking .opt:not(.pick){opacity:.55}
.qsok,.rok{display:flex;align-items:center;justify-content:center;gap:10px;width:min(560px,100%);margin:8px auto 0;min-height:60px;border:0;border-radius:20px;background:linear-gradient(#2fd08f,#17a86f);color:#fff;
  font:800 24px var(--k-f1,var(--f-display,inherit));box-shadow:0 6px 0 #0f7d52,0 18px 30px -16px rgba(15,125,82,.8);cursor:pointer;animation:okIn .22s ease-out}
.qsok:active,.rok:active{transform:translateY(4px);box-shadow:0 2px 0 #0f7d52}
.qsok b,.rok b{background:rgba(255,255,255,.25);border-radius:12px;padding:0 12px}
@keyframes okIn{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
.race .rok{width:auto;margin:0 14px 10px;flex-shrink:0}
.race .ropts.picking .ropt:not(.pick){opacity:.5}
.race .ropt.pick{transform:translateY(-3px);box-shadow:0 0 0 4px #fff,0 0 0 8px rgba(255,255,255,.45),0 10px 0 rgba(0,0,0,.25)}
@media (prefers-reduced-motion:reduce){.qsok,.rok{animation:none}}
"""

JS = r"""
/* ======================= confirm the answer before sending ======================= */
function stuSendAns(c) {
  const q = S.quiz; if (!q || q.st !== 'q' || S.myAns || !c) return;
  S.myAns = c; S.pick = null; paintStu(); try { KSFX.coin() } catch (e) {}
  DB.set(`sessions/${S.code}/qa/${q.qid}/${S.sid}`, { c: S.myAns, at: DB.ts() }).catch(() => { S.myAns = null; paintStu(); toast('تعذر إرسال إجابتك، حاول مرة ثانية', true) });
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # quiz for everyone: pick, then confirm
    s = rep(s, "    S.qid = q.qid; S.myAns = null; S.lt = null;", "    S.qid = q.qid; S.myAns = null; S.pick = null; S.lt = null;")
    s = rep(s, "    else if (S.myAns) cls += c === S.myAns ? ' chosen' : ' dim';\n",
            "    else if (S.myAns) cls += c === S.myAns ? ' chosen' : ' dim';\n    else if (S.pick === c && !closed) cls += ' pick';\n")
    s = rep(s, "  $('#qsMsg').innerHTML = q.st === 'r' ? S.res : S.myAns ? 'تم إرسال إجابتك ✓ انتظر إعلان الإجابة' : closed ? 'انتهى الوقت ⏱️' : 'اختر الإجابة الصحيحة';",
            "  const picking = !!S.pick && !S.myAns && !closed && q.st === 'q'; $('#qsOpts').classList.toggle('picking', picking);\n"
            "  $('#qsMsg').innerHTML = picking ? `<button type=\"button\" class=\"qsok\" id=\"qsOk\">✓ تأكيد الإجابة <b>${optLabel(S.pick, k)}</b></button>` : q.st === 'r' ? S.res : S.myAns ? 'تم إرسال إجابتك ✓ انتظر إعلان الإجابة' : closed ? 'انتهى الوقت ⏱️' : 'اختر الإجابة، ثم اضغط تأكيد';")
    s = rep(s, """  S.myAns = b.dataset.o; paintStu();
  DB.set(`sessions/${S.code}/qa/${q.qid}/${S.sid}`, { c: S.myAns, at: DB.ts() }).catch(() => { S.myAns = null; paintStu(); toast('تعذر إرسال إجابتك، حاول مرة ثانية', true) });
};""", """  if (S.pick === b.dataset.o) return stuSendAns(S.pick);
  S.pick = b.dataset.o; paintStu();
};
$('#qsMsg').addEventListener('click', e => { if (e.target.closest('#qsOk') && S.pick) stuSendAns(S.pick) });""")
    s = rep(s, "  if (left !== S.lt) { const was = S.lt; S.lt = left;",
            "  if (left <= 0 && S.pick && !S.myAns) stuSendAns(S.pick);\n  if (left !== S.lt) { const was = S.lt; S.lt = left;")
    # race / tug of war with the usual buttons
    s = rep(s, """    <div class="ropts${kind === 'tf' ? ' two' : ''}">${KIND_OPTS(kind).map((c, j) => `<button class="ropt o${j}" data-c="${c}" disabled>${optLabel(c, kind)}</button>`).join('')}</div>`;""",
            """    <button type="button" class="rok" hidden></button><div class="ropts${kind === 'tf' ? ' two' : ''}">${KIND_OPTS(kind).map((c, j) => `<button class="ropt o${j}" data-c="${c}" disabled>${optLabel(c, kind)}</button>`).join('')}</div>`;""")
    s = rep(s, "  btns.forEach(b => b.onclick = () => send(b.dataset.c));",
            "  let pick = null; const ok = el.querySelector('.rok'), box = el.querySelector('.ropts');\n"
            "  const setPick = c => { pick = c; btns.forEach(b => b.classList.toggle('pick', b.dataset.c === c)); box.classList.toggle('picking', !!c); ok.hidden = !c; if (c) ok.innerHTML = `✓ تأكيد الإجابة <b>${optLabel(c, kind)}</b>` };\n"
            "  btns.forEach(b => b.onclick = () => { if (sent) return; if (pick === b.dataset.c) { ok.hidden = true; return send(pick) } setPick(b.dataset.c); try { KSFX.tap() } catch (e) {} });\n"
            "  ok.onclick = () => { if (pick && !sent) { ok.hidden = true; send(pick) } };")
    s = rep(s, "FX.count(left * lim); if (left <= 0) send('') }, 100);", "FX.count(left * lim); if (left <= 0) { ok.hidden = true; send(pick || '') } }, 100);")
    return s

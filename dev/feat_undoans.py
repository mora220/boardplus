"""Live quiz: a student who has sent an answer can take it back («تراجع») and choose again while more than 7 seconds
remain. Answers stay hidden until the teacher reveals, so nothing is learnt by undoing; the new answer is timed
from when it is sent again. The room refuses the undo when 7 seconds or less remain."""

CSS = r"""
.qsundo{display:inline-flex;align-items:center;gap:6px;margin-inline-start:10px;border:0;border-radius:99px;padding:7px 14px;background:#fff;color:#b45309;box-shadow:0 0 0 2px #fbbf24 inset;font:800 14px var(--k-f1,inherit);cursor:pointer}
.qsundo:active{transform:translateY(2px)}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, ": S.myAns ? 'تم إرسال إجابتك ✓ انتظر إعلان الإجابة' : closed",
            ": S.myAns ? 'تم إرسال إجابتك ✓ انتظر إعلان الإجابة' + (q.st === 'q' && timeLeft(q) > 7 ? '<button type=\"button\" class=\"qsundo\" id=\"qsUndo\">↩️ تراجع عن الإجابة</button>' : '') : closed")
    s = rep(s, "$('#qsMsg').addEventListener('click', e => { if (e.target.closest('#qsOk') && S.pick) stuSendAns(S.pick) });",
            """$('#qsMsg').addEventListener('click', e => {
  if (e.target.closest('#qsOk') && S.pick) stuSendAns(S.pick);
  if (e.target.closest('#qsUndo')) {                    // take the answer back and choose again
    const q = S.quiz; if (!q || q.st !== 'q' || !S.myAns || timeLeft(q) <= 7) return paintStu();
    const was = S.myAns; S.myAns = null; S.pick = was; paintStu();
    DB.remove(`sessions/${S.code}/qa/${q.qid}/${S.sid}`).catch(() => { if (S.quiz && S.quiz.qid === q.qid) { S.myAns = was; S.pick = null; paintStu() } toast('لا يمكن التراجع الآن', true) });
  }
});""")
    s = rep(s, "if (left === 0 && was > 0) paintStu() }", "if (left === 0 && was > 0) paintStu(); if (S.myAns && was > 7 && left <= 7) paintStu() }")
    return s

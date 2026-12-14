"""Google Meet add-on support on the board.

1) ?teach=CODE (the Meet main stage of the teacher who showed the board):
   open the teacher sign-in and, once signed in, reopen that class if it is
   active and belongs to this teacher.
2) Google sign-in inside an iframe (Meet side panel / main stage): Firebase's
   own popup flow can't finish there because the iframe's storage is
   partitioned under meet.google.com. So the iframe opens /auth-pop.html as a
   first-party popup, which signs in with Google and posts the Google
   credential back; the iframe then signs in with signInWithCredential
   (plain API calls, works with partitioned storage).
"""


def apply(s, rep):
    # 1) reopen the Meet class after sign-in
    s = rep(s, "  show('teacher'); initTeacherUI(); applyTeacherBrand();\n  let code = ls.get('rb_code_' + ME.uid);\n",
            "  show('teacher'); initTeacherUI(); applyTeacherBrand();\n  let code = ls.get('rb_code_' + ME.uid);\n"
            "  // opened from the Google Meet add-on as the class's teacher: reopen that class if it is this teacher's\n"
            "  const want = ss.get('rb_meet_teach'); if (want) { ss.del('rb_meet_teach'); try { const w = await DB.get(`sessions/${want}/meta`); if (w && w.active && (!w.owner || w.owner === ME.uid)) code = want; else toast('الحصة ' + want + ' مش حصتك أو انتهت، فتحتلك حصتك', true) } catch (e) {} }\n")
    s = rep(s, "(function boot() {\n",
            "(function boot() {\n"
            "  const mt = location.search.match(/[?&]teach=(\\d{6})/);\n"
            "  if (mt) { ss.set('rb_meet_teach', mt[1]); ss.set('rb_admin', '1') }\n")

    # 2) Google sign-in from inside an iframe goes through a first-party popup
    s = rep(s, "        const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });\n",
            "        if (window.top !== window) {\n"
            "          const w = window.open('/auth-pop.html', 'bp_auth', 'width=460,height=620');\n"
            "          if (!w) throw { code: 'auth/popup-blocked' };\n"
            "          const cr = await new Promise((res, rej) => {\n"
            "            const done = () => { removeEventListener('message', on); clearInterval(t) };\n"
            "            const on = e => { if (e.origin !== location.origin || !e.data || !e.data.bpAuth) return; done(); const a = e.data.bpAuth; a.err ? rej({ code: a.err }) : res(a) };\n"
            "            addEventListener('message', on);\n"
            "            const t = setInterval(() => { let c = false; try { c = w.closed } catch (x) {} if (c) { setTimeout(() => { done(); rej({ code: 'auth/popup-closed-by-user' }) }, 400) } }, 800);\n"
            "          });\n"
            "          const c = await fa.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(cr.idToken || null, cr.accessToken || null));\n"
            "          return { uid: c.user.uid };\n"
            "        }\n"
            "        const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });\n")
    # 3) inside Meet the stage is short: keep the teacher board in the board-focus layout (tools on the side, board big)
    #    until the teacher leaves it themselves (exit-full button / ⛶); re-checked every second so a late re-render can't undo it
    s = rep(s, "function toggleFull(on) {\n  if (on === undefined) on = !document.body.classList.contains('tfull');\n",
            "let MEET_FULL = window.top !== window || /[?&]meet=1/.test(location.search);\n"
            "setInterval(() => { if (MEET_FULL && ROLE === 't' && !$('#teacher').hidden && !document.body.classList.contains('tfull')) { document.body.classList.add('tfull'); const b = document.querySelector('#tTools use[href=\"#i-full\"]'); b && b.closest('button').classList.add('on') } }, 1000);\n"
            "function toggleFull(on) {\n  if (on === undefined) on = !document.body.classList.contains('tfull');\n  if (!on) MEET_FULL = false;\n")
    # 4) the normal (non-focus) teacher layout inside Meet: compact header, slim tabs, one-row toolbar
    s = rep(s, "const FIREBASE_CONFIG = {", "if (window.top !== window || /[?&]meet=1/.test(location.search)) document.documentElement.classList.add('inmeet');\nconst FIREBASE_CONFIG = {")
    s = rep(s, "\n</style>\n", "\n" + MEET_CSS + "\n</style>\n")
    return s


MEET_CSS = """
/* ---- inside Google Meet (short stage): compact teacher layout ---- */
html.inmeet body:not(.tfull) #teacher .top{gap:6px;row-gap:4px;padding-top:6px;padding-bottom:4px}
html.inmeet body:not(.tfull) #teacher .top .brand .word,html.inmeet body:not(.tfull) #teacher .top .brand .sub,html.inmeet body:not(.tfull) #teacher #tClock,html.inmeet body:not(.tfull) #teacher .codebox .lbl{display:none}
html.inmeet body:not(.tfull) #teacher .top .brand{padding:0;min-height:0;background:none;border:0;box-shadow:none}
html.inmeet body:not(.tfull) #teacher .top .brand .ava{width:30px;height:30px}
html.inmeet body:not(.tfull) #teacher .codebox{padding:2px 4px 2px 10px;gap:4px;min-height:0}
html.inmeet body:not(.tfull) #teacher .codebox .val{font-size:17px}
html.inmeet body:not(.tfull) #teacher .codebox .btn{width:28px;height:28px;min-height:0;padding:0}
html.inmeet body:not(.tfull) #teacher .top .btn,html.inmeet body:not(.tfull) #teacher .top .pill{min-height:0;padding-top:3px;padding-bottom:3px;font-size:12px}
html.inmeet body:not(.tfull) #teacher .tgrp .btn .ico{width:26px;height:26px;padding:5px}
html.inmeet body:not(.tfull) #teacher .mtabs{margin-top:2px}
html.inmeet body:not(.tfull) #teacher .mtabs .btn{padding:3px 8px;min-height:0;font-size:13px}
html.inmeet body:not(.tfull) #teacher .tbwrap{padding-bottom:4px}
html.inmeet body:not(.tfull) #teacher .tb{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;gap:3px;padding:3px;scrollbar-width:thin;max-width:100%}
html.inmeet body:not(.tfull) #teacher .tb button{width:30px;height:30px;flex:none}
html.inmeet body:not(.tfull) #teacher .tb>*{flex:none}
"""

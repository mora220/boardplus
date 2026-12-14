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
    return s

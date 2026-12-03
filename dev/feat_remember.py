"""Stay signed in: the teacher's sign-in is remembered on the device (localStorage, and Firebase keeps its own
login), so opening the site again goes straight to his class until he presses «خروج». Join links for students
still win, so a student link opened on the teacher's device opens the student page."""


def apply(s, rep):
    s = rep(s, "  ss.set('rb_admin', '1'); teacherStart();", "  ls.set('rb_admin', '1'); teacherStart();")
    s = s.replace("ss.del('rb_admin')", "ls.del('rb_admin'); ss.del('rb_admin')")
    s = rep(s, "  if (ss.get('rb_admin') === '1') { DB.authReady.then(", "  if (ls.get('rb_admin') === '1' || ss.get('rb_admin') === '1') { DB.authReady.then(")
    # signing in from the button always opens a fresh sign-in (Google shows its account chooser), so after «خروج» a
    # teacher can enter with another account or create a new one instead of landing in the previous account
    s = rep(s, "    let u = DB.user(); if (!u) u = await DB.signIn(kind, d);", "    if (DB.user() && !(kind === 'email' && d.reset)) { try { await DB.signOut() } catch (e) {} }\n    let u = await DB.signIn(kind, d);")
    return s

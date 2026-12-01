"""More ways for a teacher to sign in: besides Google, «Apple» and e-mail + password (with «new account» and
«forgot password»). New e-mail accounts give their name (it is what the students see) and get a verification
e-mail. The server already accepts any Firebase sign-in; admin rights still need a verified address.
Both providers must be switched on once in the Firebase console (Authentication → Sign-in method)."""

CSS = r"""
.abtn{background:#000;color:#fff;border:1px solid #000;gap:12px;font-weight:600}
.abtn:hover{background:#1c1c1e}
.aor{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:13px;margin:12px 0 8px}
.aor::before,.aor::after{content:"";flex:1;height:1px;background:var(--line)}
.aem{display:flex;flex-direction:column;gap:8px}
.aem input{width:100%;font:600 16px inherit;padding:11px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink)}
.aem input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}
.aem .row{display:flex;gap:8px}.aem .row .btn{flex:1}
.aem .lnk{border:0;background:none;color:var(--accent);font:700 13px inherit;cursor:pointer;padding:2px;align-self:flex-start}
.aem .ok{color:#14895a;font-weight:700;font-size:14px;margin:0}
"""

HTML = r"""
      <button class="btn big abtn" type="button" id="aSign"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9c-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8 2.2-1.3 3.1-2.5c1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z"/></svg><span>المتابعة باستخدام Apple</span></button>
      <div class="aor">أو بالبريد الإلكتروني</div>
      <form class="aem" id="aEm" novalidate>
        <input type="text" id="aName" placeholder="اسمك كما يظهر للطلاب (أ. محمد)" autocomplete="name" hidden>
        <input type="email" id="aMail" placeholder="البريد الإلكتروني" autocomplete="email" dir="ltr" required>
        <input type="password" id="aPass" placeholder="كلمة المرور (6 أحرف أو أكثر)" autocomplete="current-password" dir="ltr" required>
        <div class="row"><button class="btn pri" type="submit" id="aGo">دخول</button><button class="btn" type="button" id="aNew">حساب جديد</button></div>
        <button class="lnk" type="button" id="aForgot">نسيت كلمة المرور؟</button>
      </form>"""

SIGNIN = r"""    async signIn(kind = 'google', d = {}) {
      if (fa && kind === 'email') {
        if (d.reset) { await fa.sendPasswordResetEmail(d.email); return null }
        if (d.create) { const c = await fa.createUserWithEmailAndPassword(d.email, d.pass); try { await c.user.updateProfile({ displayName: d.name }); await c.user.getIdToken(true); c.user.sendEmailVerification().catch(() => {}) } catch (e) {} return { uid: c.user.uid } }
        const c = await fa.signInWithEmailAndPassword(d.email, d.pass); return { uid: c.user.uid };
      }
      if (fa && kind === 'apple') {
        const p = new firebase.auth.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: 'ar' });
        try { const c = await fa.signInWithPopup(p); return { uid: c.user.uid } }
        catch (e) { if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) { await fa.signInWithRedirect(p); return null } throw e }
      }
"""

BIND = r"""
$('#gSign').onclick = () => signWith('google', {}, $('#gSign'));
$('#aSign').onclick = () => signWith('apple', {}, $('#aSign'));
{ let make = false; const f = $('#aEm'), nm = $('#aName'), go = $('#aGo'), nw = $('#aNew'), mail = $('#aMail'), pass = $('#aPass');
  const mode = m => { make = m; nm.hidden = !m; go.textContent = m ? 'إنشاء الحساب' : 'دخول'; nw.textContent = m ? 'عندي حساب' : 'حساب جديد'; pass.autocomplete = m ? 'new-password' : 'current-password'; if (m) nm.focus() };
  nw.onclick = () => mode(!make);
  f.onsubmit = e => { e.preventDefault(); const err = $('#aErr'), email = mail.value.trim(), pw = pass.value;
    if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'اكتب بريدًا إلكترونيًا صحيحًا.'; mail.focus(); return }
    if (pw.length < 6) { err.textContent = 'كلمة المرور لازم تكون 6 أحرف أو أكثر.'; pass.focus(); return }
    if (make && nm.value.trim().length < 2) { err.textContent = 'اكتب اسمك اللي يظهر للطلاب.'; nm.focus(); return }
    signWith('email', { email, pass: pw, create: make, name: nm.value.trim().slice(0, 40) }, go) };
  $('#aForgot').onclick = async () => { const err = $('#aErr'), email = mail.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'اكتب بريدك أولًا، ثم اضغط «نسيت كلمة المرور؟».'; mail.focus(); return }
    try { await DB.signIn('email', { email, reset: true }); err.textContent = ''; toast('أرسلنا رابط تغيير كلمة المرور إلى بريدك ✉️') } catch (x) { err.textContent = (x && x.code) === 'auth/user-not-found' ? 'لا يوجد حساب بهذا البريد.' : 'تعذر الإرسال. تأكد من البريد وحاول مرة ثانية.' } };
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    i = s.index('<button class="btn big gbtn" type="button" id="gSign">'); j = s.index('</button>', i) + len('</button>')
    s = s[:j] + HTML + s[j:]
    s = rep(s, '<p class="hint" style="margin:0">سجّل بحساب Google وابدأ أول حصة خلال دقيقة</p>', '<p class="hint" style="margin:0">سجّل بحساب Google أو Apple أو بريدك، وابدأ أول حصة خلال دقيقة</p>')
    s = rep(s, "    async signIn() {\n      if (fa) {\n", SIGNIN + "      if (fa) {\n")
    # one sign-in flow for every provider
    a = "$('#gSign').onclick = async () => {\n  const btn = $('#gSign'), err = $('#aErr'); err.textContent = ''; btn.disabled = true;\n  try {\n    let u = DB.user(); if (!u) u = await DB.signIn();"
    i = s.index(a); j = s.index("\n};\n", i) + 4
    body = s[i:j].replace(a, "async function signWith(kind, d, btn) {\n  const err = $('#aErr'); err.textContent = ''; btn.disabled = true;\n  try {\n    let u = DB.user(); if (!u) u = await DB.signIn(kind, d);")
    body = body.replace("      : 'تعذر تسجيل الدخول. حاول مرة ثانية.'",
        "      : c === 'auth/wrong-password' || c === 'auth/invalid-credential' || c === 'auth/invalid-login-credentials' ? 'البريد أو كلمة المرور غير صحيحة.'\n"
        "      : c === 'auth/user-not-found' ? 'لا يوجد حساب بهذا البريد. اضغط «حساب جديد».'\n"
        "      : c === 'auth/email-already-in-use' ? 'هذا البريد مسجّل من قبل. ادخل بكلمة المرور، أو بزر Google لو سجلت به.'\n"
        "      : c === 'auth/weak-password' ? 'كلمة المرور ضعيفة. اختر 6 أحرف أو أكثر.'\n"
        "      : c === 'auth/invalid-email' ? 'البريد الإلكتروني غير صحيح.'\n"
        "      : c === 'auth/too-many-requests' ? 'محاولات كثيرة. انتظر قليلًا ثم حاول مرة ثانية.'\n"
        "      : c === 'auth/account-exists-with-different-credential' ? 'هذا البريد مسجّل بطريقة دخول أخرى. جرّب Google أو البريد.'\n"
        "      : c === 'auth/operation-not-allowed' ? (kind === 'apple' ? 'الدخول بحساب Apple غير مفعّل بعد. استخدم Google أو البريد.' : 'الدخول بالبريد غير مفعّل بعد. استخدم Google.')\n"
        "      : 'تعذر تسجيل الدخول. حاول مرة ثانية.'")
    s = s[:i] + body + BIND + s[j:]
    return s

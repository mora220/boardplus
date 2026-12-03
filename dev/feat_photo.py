"""Teachers can change their profile photo (also when they signed in with Google): tap the photo next to the name.
The picture is cropped to a square, made small (256 px JPEG) and saved on the profile; the class the teacher is in
shows it at once. A Google sign-in no longer replaces a photo the teacher chose («photoSet»); «صورة Google» goes back."""

CSS = r"""
#teacher .brand .ava{cursor:pointer;transition:box-shadow .2s}
#teacher .brand .ava:hover{box-shadow:0 0 0 3px var(--accent-soft),0 0 0 5px var(--accent)}
.phdlg{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}
.phdlg img{width:128px;height:128px;border-radius:50%;object-fit:cover;box-shadow:0 10px 26px -12px rgba(0,0,0,.45);border:4px solid #fff}
.phdlg .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
"""

JS = r"""
/* ======================= change the profile photo ======================= */
function squarePhoto(file) {
  return new Promise((ok, no) => { const fr = new FileReader(); fr.onerror = no; fr.onload = () => { const im = new Image(); im.onerror = no; im.onload = () => {
    const s = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
    x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256); ok(c.toDataURL('image/jpeg', .85)) }; im.src = fr.result }; fr.readAsDataURL(file) });
}
async function setMyPhoto(photo, chosen) {
  ME.photo = photo || ''; applyTeacherBrand();
  await DB.update(`teachers/${ME.uid}`, { photo: ME.photo || null, photoSet: chosen ? true : null });
  if (T.code && !T.watch) DB.update(`sessions/${T.code}/tinfo`, { photo: ME.photo }).catch(() => {});
}
function openPhoto() {
  if (!ME.uid || ME.uid === 'demo') return toast('سجّل الدخول أولًا لتغيير صورتك', true);
  modal(`<div class="phdlg"><h3 class="aih" style="margin:0">صورتك الشخصية</h3><img id="phPrev" src="${photoOf(ME.name, ME.photo)}" alt="" referrerpolicy="no-referrer"><p class="muted" style="margin:0">تظهر لطلابك عند الدخول للحصة وفي أعلى السبورة.</p>
    <div class="row"><button class="btn pri" id="phPick">📷 اختيار صورة</button><button class="btn" id="phGoogle">↺ صورة Google</button><button class="btn" id="phNone">بدون صورة</button></div>
    <input type="file" id="phFile" accept="image/*" hidden><div class="row"><button class="btn" data-close>إغلاق</button></div></div>`, (v, close) => {
    const f = v.querySelector('#phFile'), prev = v.querySelector('#phPrev');
    v.querySelector('#phPick').onclick = () => f.click();
    f.onchange = async () => { const file = f.files && f.files[0]; if (!file) return; try { const d = await squarePhoto(file); prev.src = d; await setMyPhoto(d, true); toast('تم تغيير صورتك ✓') } catch (e) { toast('تعذّر حفظ الصورة، جرّب صورة أخرى', true) } };
    v.querySelector('#phGoogle').onclick = async () => { let g = ''; try { const u = window.firebase && firebase.auth && firebase.auth().currentUser; g = (u && (u.photoURL || (u.providerData || []).map(p => p.photoURL).find(Boolean))) || '' } catch (e) {}
      if (!g) return toast('حسابك ما فيه صورة من Google', true); prev.src = g; try { await setMyPhoto(g, false); toast('رجعت صورة Google ✓') } catch (e) { toast('تعذّر الحفظ', true) } };
    v.querySelector('#phNone').onclick = async () => { prev.src = photoOf(ME.name, ''); try { await setMyPhoto('', true); toast('تم حذف الصورة') } catch (e) { toast('تعذّر الحفظ', true) } };
  });
}
document.addEventListener('click', e => { if (e.target.closest('#teacher .brand .ava') && !T.watch) openPhoto() });
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    s = rep(s, '<div class="brand"><img class="ava" src="" alt=""><div><div class="word">Board<b>Plus</b></div><div class="sub tname">',
            '<div class="brand"><img class="ava" src="" alt="" title="تغيير صورتك" referrerpolicy="no-referrer"><div><div class="word">Board<b>Plus</b></div><div class="sub tname">')
    return s

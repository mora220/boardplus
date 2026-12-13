"""Ready lessons («دروس جاهزة»): prepare board pages before class and keep them on the teacher's account.
«📚» beside the page buttons (and the pages menu) saves every page of the current class — the teacher's writing, the
question picture, pictures on the board, the background — as a named lesson in the teacher's own storage
(banks/<uid>, the same place as the question bank and classes, never wiped). In any class, any day, the lesson opens
as pages after the current ones (or replaces a blank board), so the same lesson can be given to every class.
Students' work is never saved into a lesson."""

CSS = r"""
.pager .pl2{font-size:15px}
.lslist{display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow:auto;margin:10px 0}
.lslist .ls{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1.5px solid var(--line,#e3e8f0);border-radius:14px;background:var(--surface,#fff)}
.lslist .ls div{flex:1;min-width:0}.lslist .ls b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lslist .ls small{color:var(--muted,#6b7280)}
.lslist .ls .btn{padding:7px 12px}
.lsempty{padding:18px;text-align:center;color:var(--muted,#6b7280);border:1.5px dashed var(--line,#e3e8f0);border-radius:14px}
"""

JS = r"""
/* ---------- ready lessons: board pages kept on the teacher's account ---------- */
const LS = { busy: false };
const lsKey = () => `${BANK()}/libs`, lsPage = (id, i) => `${BANK()}/libp/${id}_${i}`;
async function lsPagesNow() {   // every page of this class: the live one from the board, the others from their snapshots
  const P = pagesMeta(), out = [];
  for (const id of P.order) {
    if (id === P.cur) out.push({ bgType: T.bg.type || 'grid', imgT: T.bg.tr || null, tStrokes: mapObj(T.tMap), bgImg: T.bg.img && T.bg.img.src ? T.bg.img.src : null, imgs: Object.keys(IMGS.raw).length ? { ...IMGS.raw } : null });
    else { const b = `sessions/${T.code}/pages/${id}`, [info, ts, img, ims] = await Promise.all([DB.get(b + '/info'), DB.get(b + '/tStrokes'), DB.get(b + '/bgImg'), DB.get(b + '/imgs')]); out.push({ bgType: (info || {}).bgType || 'grid', imgT: (info || {}).imgT || null, tStrokes: ts || null, bgImg: img || null, imgs: ims || null }) }
  }
  return out;
}
async function lsSave() {
  if (!T.code || LS.busy) return; if (!ME.uid) return toast('سجّل الدخول أولاً', true);
  const name = await askText('اسم الدرس الجاهز', '', 'حفظ'); if (!name) return;
  LS.busy = true; const t = toast('جاري حفظ الصفحات…');
  try {
    const pages = await lsPagesNow(), id = 'l' + uid();
    for (let i = 0; i < pages.length; i++) { const pg = pages[i], k = lsPage(id, i); await DB.set(k, { bgType: pg.bgType, imgT: pg.imgT }); await Promise.all([DB.set(k + '/tStrokes', pg.tStrokes), DB.set(k + '/bgImg', pg.bgImg), DB.set(k + '/imgs', pg.imgs)]) }
    await DB.set(`${lsKey()}/${id}`, { n: name.trim().slice(0, 40), c: pages.length, at: DB.now() });
    toast(`✓ حُفظ «${name.trim()}» (${pages.length} ${pages.length === 1 ? 'صفحة' : 'صفحات'}) في دروسك الجاهزة`);
  } catch (e) { console.error(e); toast('تعذر حفظ الدرس. ربما الصور كبيرة جداً، جرّب صفحات أقل', true) }
  LS.busy = false;
}
const lsBlank = () => { const P = pagesMeta(); return P.order.length === 1 && !T.tMap.size && !(T.bg.img && T.bg.img.src) && !Object.keys(IMGS.raw).length };
async function lsOpen(id, meta) {
  if (!T.code || LS.busy || PG.busy) return; LS.busy = true; const t = setTimeout(() => toast('جاري فتح الدرس…'), 500);
  try {
    const pages = []; for (let i = 0; i < (meta.c || 0); i++) pages.push(await DB.get(lsPage(id, i)));
    if (!pages.length || pages.some(p => !p)) throw new Error('missing');
    const P = pagesMeta(), blank = lsBlank(), ids = pages.map(() => 'p' + uid());
    for (let i = 0; i < pages.length; i++) {
      const pg = pages[i], b = `sessions/${T.code}/pages/${ids[i]}`;
      await DB.set(b, { info: { bgType: pg.bgType || 'grid', imgT: pg.imgT || null, at: DB.now(), sids: [] } });
      await Promise.all([DB.set(b + '/tStrokes', pg.tStrokes || null), DB.set(b + '/bgImg', pg.bgImg || null), DB.set(b + '/imgs', pg.imgs || null)]);
    }
    const order = blank ? ids : [...P.order, ...ids];
    clearTimeout(t); LS.busy = false;
    await goPage(ids[0], { order, save: !blank });
    toast(`📚 فُتح «${meta.n}»: ${pages.length} ${pages.length === 1 ? 'صفحة' : 'صفحات'}${blank ? '' : ' بعد صفحاتك الحالية'}`);
  } catch (e) { console.error(e); clearTimeout(t); LS.busy = false; toast('تعذر فتح الدرس. تأكد من الإنترنت', true) }
}
async function lsMenu() {
  if (!ME.uid) return toast('سجّل الدخول أولاً', true);
  const all = (await DB.get(lsKey()).catch(() => null)) || {}, rows = Object.entries(all).filter(([, m]) => m && m.n).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const day = t => { try { return new Date(t).toLocaleDateString('ar-SA-u-nu-arab', { day: 'numeric', month: 'long' }) } catch (e) { return '' } };
  modal(`<h3>📚 دروسي الجاهزة</h3><p class="muted" style="margin:0">جهّز صفحات السبورة قبل الحصة واحفظها هنا، وافتحها في أي فصل وفي أي يوم. حلول الطلاب لا تُحفظ في الدرس.</p>
    <div class="lslist">${rows.length ? rows.map(([id, m]) => `<div class="ls"><div><b>${esc(m.n)}</b><small>${m.c || 0} ${m.c === 1 ? 'صفحة' : 'صفحات'} · ${day(m.at)}</small></div><button class="btn pri" data-lo="${id}">افتح</button><button class="btn" data-ld="${id}" title="حذف" aria-label="حذف">${svgI('trash')}</button></div>`).join('') : '<div class="lsempty">لا توجد دروس محفوظة بعد. جهّز صفحاتك ثم اضغط «احفظ صفحات الحصة كدرس».</div>'}</div>
    <div class="row"><button class="btn pri" id="lsNew">💾 احفظ صفحات الحصة كدرس</button><button class="btn" data-close>إغلاق</button></div>`, (v, close) => {
    v.querySelector('#lsNew').onclick = () => { close(); lsSave() };
    v.querySelectorAll('[data-lo]').forEach(b => b.onclick = () => { close(); lsOpen(b.dataset.lo, all[b.dataset.lo]) });
    v.querySelectorAll('[data-ld]').forEach(b => b.onclick = async () => {
      const id = b.dataset.ld, m = all[id]; close();
      if (!(await ask('حذف الدرس؟', `سيُحذف «${m.n}» من دروسك الجاهزة. لن يتأثر ما فُتح منه في الحصص.`, 'حذف'))) return;
      await DB.remove(`${lsKey()}/${id}`).catch(() => {}); for (let i = 0; i < (m.c || 0); i++) DB.remove(lsPage(id, i)).catch(() => {});
      toast('حُذف الدرس'); lsMenu();
    });
  });
}
"""


def apply(s, rep):
    s = rep(s, ".sc .rn{border:0;", CSS.strip().replace('\n', '') + "\n.sc .rn{border:0;")
    s = rep(s, "/* ======================= show to students: audio, video, links, PowerPoint ======================= */",
            JS + "\n/* ======================= show to students: audio, video, links, PowerPoint ======================= */")
    s = rep(s, '<button class="pa" id="pgAdd" title="صفحة جديدة" aria-label="صفحة جديدة">+</button>',
            '<button class="pa" id="pgAdd" title="صفحة جديدة" aria-label="صفحة جديدة">+</button><button class="pa pl2" id="pgLib" title="دروسي الجاهزة: احفظ صفحات الحصة أو افتح درساً جهّزته" aria-label="دروسي الجاهزة">📚</button>')
    s = rep(s, "$('#pgAdd').onclick = addPage;", "$('#pgAdd').onclick = addPage; $('#pgLib').onclick = lsMenu;")
    s = rep(s, "<div class=\"row\"><button class=\"btn danger\" id=\"pgDel\">${svgI('trash')} حذف هذه الصفحة</button><button class=\"btn pri\" id=\"pgNew\">+ صفحة جديدة</button>",
            "<div class=\"row\"><button class=\"btn danger\" id=\"pgDel\">${svgI('trash')} حذف هذه الصفحة</button><button class=\"btn\" id=\"pgLs\">📚 دروسي الجاهزة</button><button class=\"btn pri\" id=\"pgNew\">+ صفحة جديدة</button>")
    s = rep(s, "    v.querySelector('#pgNew').onclick = () => { close(); addPage() };", "    v.querySelector('#pgNew').onclick = () => { close(); addPage() };\n    v.querySelector('#pgLs').onclick = () => { close(); lsMenu() };")
    return s

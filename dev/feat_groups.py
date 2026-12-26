# Dec 26 2026: groups (rooms). The teacher splits the class at random or by hand; every group shares ONE board, he can give a
# group a different board (any page of his, a blank one or a picture), and his voice goes to the group he picks: opening it also
# lets that group's students talk, and nobody else hears them.
#   sessions/<code>/grp        {on, at, g:{gid:{n,c,i}}, m:{sid:{g,n}}, to:'all'|gid}   (written by the teacher only)
#   sessions/<code>/gs/<gid>   the group's shared writing (members write; every stroke carries its writer in `u`)
#   sessions/<code>/gm/<gid>   the teacher's correction on the group's board
#   sessions/<code>/gb/<gid>   the group's own board {bgType,imgT,tStrokes,bgImg,imgs}; missing = the class board, live

SYM = '<symbol id="p-grp" viewBox="0 0 256 256"><path d="M230.4,219.19A8,8,0,0,1,224,232H32a8,8,0,0,1-6.4-12.8A67.88,67.88,0,0,1,53,197.51a40,40,0,1,1,53.93,0,67.42,67.42,0,0,1,21,14.29,67.42,67.42,0,0,1,21-14.29,40,40,0,1,1,53.93,0A67.85,67.85,0,0,1,230.4,219.19ZM27.2,126.4a8,8,0,0,0,11.2-1.6,52,52,0,0,1,83.2,0,8,8,0,0,0,12.8,0,52,52,0,0,1,83.2,0,8,8,0,0,0,12.8-9.61A67.85,67.85,0,0,0,203,93.51a40,40,0,1,0-53.93,0,67.42,67.42,0,0,0-21,14.29,67.42,67.42,0,0,0-21-14.29,40,40,0,1,0-53.93,0A67.88,67.88,0,0,0,25.6,115.2,8,8,0,0,0,27.2,126.4Z"/></symbol>'

BTN = '''    <button class="btn" id="tGrp" type="button" title="المجموعات: كل مجموعة على سبورة واحدة"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="8" cy="8" r="3.2"/><circle cx="16" cy="8" r="3.2"/><path d="M2.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5M14 15c3.5-1.3 6.700.5 7.500 4"/></svg><span class="hide-md">المجموعات</span></button>
'''

CODE = r'''
/* ======================= groups (rooms): one shared board per group, and the teacher's voice goes to the group he picks ======================= */
const GR = { v: null, st: new Map(), rt: 0 };
const GR_COL = ['#2f6fed', '#0d9488', '#ea8a0c', '#7c3aed', '#2f9e44', '#d6409f', '#0ea5e9', '#a16207', '#4f46e5', '#6b8e23'], GR_MAX = 10;
const grL = (ar, en) => EN ? en : ar;
const grOn = () => !!(GR.v && GR.v.on === true);
const grIds = v => Object.entries(((v || GR.v || {}).g) || {}).sort((a, b) => (a[1].i || 0) - (b[1].i || 0)).map(x => x[0]);
const grOf = sid => { const x = grOn() && GR.v.m && GR.v.m[sid]; return x && GR.v.g[x.g] ? x.g : '' };               // the group of a student, '' when none
const grMem = (gid, v) => Object.entries(((v || GR.v || {}).m) || {}).filter(([, x]) => x && x.g === gid).map(([sid, x]) => ({ sid, n: String(x.n || '') })).sort((a, b) => a.n.localeCompare(b.n, 'ar'));
const grName = gid => ((GR.v && GR.v.g && GR.v.g[gid]) || {}).n || '';
const grIs = id => GR.st.has(id);                                       // an open board that belongs to a group, not to a student
const grP = (k, id) => grIs(id) ? (k === 'sb' ? 'gs' : 'gm') : k;       // where its writing is kept
const fSt = id => T.st.get(id) || GR.st.get(id);
const grPts = (id, k, v) => { for (const sid of grIs(id) ? grMem(id).map(x => x.sid).filter(x => T.st.has(x)) : [id]) DB.set(`sessions/${T.code}/pts/${sid}/${k}`, v) };    // a mark on a group's board counts for each member
const grVoice = () => !!(VC.ctx && VC.key === 't');
const grShort = (n, all) => { const p = String(n).trim().split(/\s+/); return all.filter(x => x.n.trim().split(/\s+/)[0] === p[0]).length > 1 ? p.slice(0, 2).join(' ') : p[0] };
const grMic = on => on ? VC_ICO.on : VC_ICO.off;

/* ---------- teacher: the groups live beside the board, in place of the students' boards ---------- */
function grT(v) {
  GR.v = v && v.g ? v : null; const on = grOn();
  for (const gid of [...GR.st.keys()]) if (!on || !GR.v.g[gid]) grDropT(gid);
  if (on) for (const gid of grIds()) if (!GR.st.has(gid)) grAddT(gid);
  document.body.classList.toggle('grp-on', on);
  const b = $('#tGrp'); if (b) b.classList.toggle('on', on);
  grDraw(); vcGrp(); if (on) grRoster();
}
function grReset() { clearTimeout(GR.rt); for (const gid of [...GR.st.keys()]) grDropT(gid); GR.v = null; document.body.classList.remove('grp-on'); const b = $('#tGrp'); if (b) b.classList.remove('on'); grDraw() }
function grAddT(gid) {
  const card = document.createElement('div'); card.className = 'sc gc'; card.tabIndex = 0; card.innerHTML = `<canvas width="${TP}" height="${TH}"></canvas><div class="gch"></div><div class="gcm"></div>`;
  const cv = () => { const c = document.createElement('canvas'); c.width = TP; c.height = TH; return c };
  const s = { sid: gid, gid, info: GR.v.g[gid] ? { name: GR.v.g[gid].n, online: true } : {}, strokes: new Map(), marks: new Map(), card, cv: card.querySelector('canvas'), offS: cv(), offM: cv(), base: cv(), baseDirty: true, own: null, mkEl: {}, unsubs: [] };
  GR.st.set(gid, s); const b = `sessions/${T.code}`;
  card.onclick = e => { const m = e.target.closest('[data-talk]'); if (m) { e.stopPropagation(); return grTalk(gid) } openFocus(gid) };
  card.onkeydown = e => { if (e.key === 'Enter' && e.target === card) openFocus(gid) };
  s.unsubs.push(syncMap(`${b}/gs/${gid}`, s.strokes, (kind, key) => { queueThumb(gid); if (T.focus === gid) { fBoard.mark('s'); if (kind !== 'remove') grTag(fBoard, s.strokes.get(key)) } }, () => { if (T.focus !== gid) return false; fBoard.mark('s') }));
  s.unsubs.push(syncMap(`${b}/gm/${gid}`, s.marks, () => { queueThumb(gid); if (T.focus === gid) fBoard.mark('m') }));
  s.unsubs.push(DB.onValue(`${b}/gb/${gid}`, async x => { const n = s.bn = (s.bn || 0) + 1, own = await grBoardOf(x); if (s.bn !== n) return; s.own = own; s.baseDirty = true; queueThumb(gid); if (T.focus === gid) grLayers(s); grDraw() }));
  $('#gGrid').appendChild(card); queueThumb(gid);
}
function grDropT(gid) { const s = GR.st.get(gid); if (!s) return; if (T.focus === gid) closeFocus(); s.unsubs.forEach(u => u()); s.card.remove(); GR.st.delete(gid) }
async function grBoardOf(x) { return x ? { bg: { type: x.bgType || 'plain', img: await loadImg(x.bgImg), tr: x.imgT || null, more: await loadMore(x.imgs) }, t: new Map(Object.entries(x.tStrokes || {})) } : null }
function grLayers(s) { const o = s && s.own; fBoard.set('bg', o ? o.bg : T.bg); fBoard.set('t', o ? o.t : T.tMap) }
function grBase(s) {        // what lies under the group's writing in its small picture
  if (!s.own) return baseThumb; if (s.baseDirty) { s.baseDirty = false; const c = s.base.getContext('2d'), o = s.own; c.clearRect(0, 0, TP, TH); paintBg(c, TK, o.bg.type, o.bg.img, o.bg.tr, o.bg.more); paintMap(c, o.t, TK) } return s.base;
}
const grLive = sid => { const x = (VC.list || {})[sid]; return !!(x && x.s && x.m !== true && vcCan(sid) && !(VC.blk || {})[sid]) };       // an open microphone that is allowed
function grSet(el, h) { if (el && el.__h !== h) { el.__h = h; el.innerHTML = h } }
function grDraw() {
  const bar = $('#gBar'); if (!bar) return; const on = grOn(); bar.hidden = !on; if (!on) return;
  const ids = grIds(), to = GR.v.to || 'all', live = grVoice() && !VC.muted;
  grSet(bar, `<b>${EN ? ids.length + (ids.length === 1 ? ' group' : ' groups') : ids.length === 1 ? 'مجموعة واحدة' : ids.length === 2 ? 'مجموعتان' : ids.length + ' مجموعات'}</b><span class="grow"></span>`
    + (grVoice() ? `<button type="button" class="btn gvb${to === 'all' && live ? ' live' : ''}" data-g="all" title="${grL('صوتك يوصل لكل المجموعات', 'Every group hears you')}">${grMic(to === 'all' && live)}<span>${grL('صوتي للكل', 'Talk to all')}</span></button>` : '')
    + `<button type="button" class="btn" data-g="edit">${grL('تعديل', 'Edit')}</button><button type="button" class="btn danger" data-g="end">${grL('إنهاء', 'End')}</button>`);
  for (const gid of ids) {
    const s = GR.st.get(gid); if (!s) continue; const g = GR.v.g[gid], mem = grMem(gid), with_ = to === gid; s.info.name = g.n; s.card.style.setProperty('--gc', g.c); s.card.classList.toggle('with', with_ && grVoice());
    const hand = mem.some(x => ((T.st.get(x.sid) || {}).info || {}).hand); s.card.classList.toggle('raised', hand);
    grSet(s.card.querySelector('.gch'), `<i class="gdot"></i><b>${esc(g.n)}</b>${s.own ? `<small>${grL('سبورة خاصة', 'Own board')}</small>` : ''}`
      + (grVoice() ? `<button type="button" class="gmic${with_ && live ? ' live' : with_ ? ' in' : ''}" data-talk title="${with_ && live ? grL('أنت مع المجموعة. اضغط لتخرج منها ويتقفل مايكك', 'You are with this group. Tap to leave and mute') : grL('كلّم هذه المجموعة وحدها', 'Talk to this group only')}" aria-label="${grL('كلّم المجموعة', 'Talk to the group')}">${grMic(with_ && live)}</button>` : ''));
    grSet(s.card.querySelector('.gcm'), mem.length ? mem.map(x => { const i = (T.st.get(x.sid) || {}).info || {}; return `<span class="${i.online ? '' : 'off'}${grLive(x.sid) ? ' mic' : ''}" data-gk="${esc(x.sid)}" title="${esc(x.n)}">${i.hand ? '✋ ' : ''}${esc(grShort(x.n, mem))}</span>` }).join('') : `<em>${grL('ما فيها طلاب', 'No students')}</em>`);
  }
  { const box = $('#gGrid'), want = ids.map(g => (GR.st.get(g) || {}).card).filter(Boolean); if (want.some((c, i) => box.children[i] !== c)) box.append(...want) }          // moved only when the order changed, so the list keeps its scroll
  if (T.focus && grIs(T.focus)) grHead();
}
/* whoever comes in after the split gets a group by himself: his old one if he changed device, otherwise the smallest */
function grRoster() {
  clearTimeout(GR.rt); GR.rt = setTimeout(() => {
    if (!grOn() || T.watch || !T.code) return; const up = {}, m = GR.v.m || {}, ids = grIds(), cnt = {}, came = []; if (!ids.length) return; ids.forEach(g => cnt[g] = 0);
    T.st.forEach((s, sid) => { const x = m[sid]; if (x && x.g in cnt && s.info.online) cnt[x.g]++ });
    T.st.forEach((s, sid) => {
      const n = s.info && s.info.name, x = m[sid]; if (!n) return;
      if (x && x.g in cnt) { if (x.n !== n) up[`m/${sid}/n`] = n; return }
      if (!s.info.online) return;
      const tw = Object.entries(m).find(([k, y]) => k !== sid && y && y.n === n && y.g in cnt && !((T.st.get(k) || {}).info || {}).online);
      const g = tw ? tw[1].g : ids.reduce((a, b) => cnt[b] < cnt[a] ? b : a); if (tw) up[`m/${tw[0]}`] = null; cnt[g]++; up[`m/${sid}`] = { g, n }; came.push([n, g]);
    });
    if (!Object.keys(up).length) return; DB.update(`sessions/${T.code}/grp`, up).catch(() => {});
    if (came.length === 1) toast(grL(`${came[0][0]} دخل ${grName(came[0][1])}`, `${came[0][0]} joined ${grName(came[0][1])}`)); else if (came.length) toast(grL(`دخل ${came.length} طلاب وتوزعوا على المجموعات`, `${came.length} students joined the groups`));
  }, 500);
  grDraw();
}
/* ---------- the open board of one group ---------- */
function grHead() {
  const g = grIs(T.focus), f = $('#focus'); f.classList.toggle('room', g);
  $('#fWipe').lastElementChild.textContent = g ? grL('مسح سبورة المجموعة', 'Clear the group board') : grL('مسح سبورة الطالب', 'Clear student board');
  $('#fRename').title = g ? grL('تعديل اسم المجموعة', 'Rename the group') : grL('تعديل اسم الطالب', 'Rename the student'); $('#fShare').title = g ? grL('يظهر شغل المجموعة على سبورة الفصل بدون اسمها', "Show this group's work to the class") : grL('يظهر حل الطالب على سبورات الجميع بدون اسمه', "Show this solution to the class without the name");
  $('#fPrev').title = g ? grL('المجموعة السابقة', 'Previous group') : grL('السابق', 'Previous'); $('#fNext').title = g ? grL('المجموعة التالية', 'Next group') : grL('التالي', 'Next');
  $('#fMem').hidden = $('#fBrd').hidden = !g; $('#fTalk').hidden = !g || !grVoice(); if (!g) return;
  const gid = T.focus, mem = grMem(gid), with_ = (GR.v.to || 'all') === gid, live = with_ && !VC.muted; f.style.setProperty('--gc', GR.v.g[gid].c); $('#fName').textContent = grName(gid); $('#fHand').hidden = true;
  { const d = $('#focus .nm .st'); d.style.cssText = `width:11px;height:11px;border-radius:50%;background:${GR.v.g[gid].c}` }
  grSet($('#fMem'), mem.map(x => { const i = (T.st.get(x.sid) || {}).info || {}; return `<span class="${i.online ? '' : 'off'}${grLive(x.sid) ? ' mic' : ''}" data-gk="${esc(x.sid)}" title="${esc(x.n)}">${i.hand ? '✋ ' : ''}${esc(grShort(x.n, mem))}</span>` }).join(''));
  const b = $('#fTalk'); b.className = 'btn gvb' + (live ? ' live' : with_ ? ' in' : ''); grSet(b, `${grMic(live)}<span>${live ? grL('أنت معهم، اضغط للخروج', 'You are with them. Leave') : with_ ? grL('افتح مايكك معهم', 'Turn on your mic') : grL('كلّم المجموعة', 'Talk to the group')}</span>`);
}
/* the teacher's voice: to everyone, or inside one group (its students may then talk, and only they and he hear it) */
async function grTalk(to, keep) {
  if (!grOn() || !grVoice() || T.watch) return; const p = `sessions/${T.code}/grp/to`, cur = GR.v.to || 'all';
  if (cur === to && !keep && !VC.muted) { vcMicOff(); if (to !== 'all') { await DB.set(p, 'all').catch(() => {}); toast(grL(`خرجت من ${grName(to)} وتقفل المايك`, `You left ${grName(to)} and your mic is off`)) } return }
  if (cur !== to) await DB.set(p, to).catch(() => {});
  if (VC.muted) await vcMicOn();
  if (!VC.muted) toast(to === 'all' ? grL('كل المجموعات تسمعك الآن', 'Every group hears you now') : grL(`${grName(to)} فقط تسمعك وتقدر تكلمك`, `Only ${grName(to)} hears you and can answer`));
}
async function grEnd() {
  if (!(await ask(grL('إنهاء المجموعات؟', 'End the groups?'), grL('يرجع كل طالب لسبورته. شغل المجموعات يبقى محفوظًا في هذه الحصة، وتقدر تكمّله من زر المجموعات.', "Every student goes back to their own board. The groups' work is kept in this class and you can continue it from the Groups button."), grL('إنهاء', 'End'), false))) return;
  if (grVoice() && !VC.muted && GR.v && GR.v.to && GR.v.to !== 'all') vcMicOff();          // he was talking to one group: the class must not hear him by surprise
  await DB.update(`sessions/${T.code}/grp`, { on: false, to: 'all' }).catch(() => toast(grL('تعذر الإنهاء. تأكد من الإنترنت', 'Could not end. Check your connection'), true));
}
/* ---------- a different board for a group ---------- */
async function grSetBoard(gid, pg) {
  const s = GR.st.get(gid); if (!s) return; const b = `sessions/${T.code}`;
  if (s.strokes.size && !(await ask(grL('تغيير سبورة المجموعة؟', 'Change the group board?'), grL('كتابة المجموعة الحالية ستُمسح وتبدأ على السبورة الجديدة.', "The group's current writing is cleared and they start on the new board."), grL('تغيير', 'Change'), false))) return;
  try { await DB.update(b, { [`gs/${gid}`]: null, [`gm/${gid}`]: null, [`gb/${gid}`]: pg || null }); fBoard.clearHist(); toast(grL(`وصلت السبورة الجديدة إلى ${grName(gid)}`, `${grName(gid)} has the new board`)) }
  catch (e) { toast(grL('تعذر تغيير السبورة. تأكد من الإنترنت', 'Could not change the board. Check your connection'), true) }
}
function grBoards(gid) {
  const s = GR.st.get(gid); if (!s) return;
  modal(`<h3>${grL('سبورة', 'Board of')} ${esc(grName(gid))}</h3><p>${grL('اختار ما تشتغل عليه هذه المجموعة وحدها.', 'Choose what this group works on.')}</p><div class="grb"><button type="button" data-b="class" class="${s.own ? '' : 'on'}"><canvas width="240" height="150"></canvas><span>${grL('سبورة الفصل (مباشرة)', 'Class board (live)')}</span></button><button type="button" data-b="blank"><canvas width="240" height="150"></canvas><span>${grL('سبورة فاضية', 'Blank board')}</span></button></div>
    <div class="row"><label class="btn grup" tabindex="0">${svgI('img')}${grL('ارفع صورة', 'Upload a picture')}<input type="file" accept="image/*" hidden></label><span class="grow"></span><button class="btn" data-close>${grL('إغلاق', 'Close')}</button></div>`, async (v, close) => {
    v.querySelector('.dlg').classList.add('grbd'); const box = v.querySelector('.grb'), k = 240 / W;
    const cx = b => b.querySelector('canvas').getContext('2d'), blank = { bgType: T.bg.type || 'plain' };
    { const [a, z] = box.children; cx(a).drawImage(baseThumb, 0, 0, 240, 150); paintBg(cx(z), k, blank.bgType) }
    let pages = []; const pick = async b => { close(); await grSetBoard(gid, b.dataset.b === 'class' ? null : b.dataset.b === 'blank' ? blank : pages[+b.dataset.b]) };
    box.onclick = e => { const b = e.target.closest('[data-b]'); if (b) pick(b) };
    v.querySelector('input').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const img = await fileToJpeg(f, 1600, 1000); close(); grSetBoard(gid, { bgType: 'plain', bgImg: img }) } catch (x) { toast(grL('تعذر قراءة الصورة', 'Could not read the picture'), true) } };
    pages = await lsPagesNow().catch(() => []); if (!v.isConnected) return;
    pages.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.b = i; b.innerHTML = `<canvas width="240" height="150"></canvas><span>${grL('نسخة من صفحة', 'Copy of page')} ${i + 1}</span>`; box.appendChild(b); grBoardOf(p).then(o => { paintBg(cx(b), k, o.bg.type, o.bg.img, o.bg.tr, o.bg.more); paintMap(cx(b), o.t, k) }) });
  });
}
/* ---------- the split: at random or by hand, both on the same sheet ---------- */
function grOpen() {
  if (!T.code) return; if (T.watch) return toast(grL('غير متاح وأنت داخل حصة معلم آخر', "Not available inside another teacher's class"));
  const edit = grOn(), here = [...T.st.entries()].filter(([sid, s]) => s.info && s.info.name && (s.info.online || (edit && grOf(sid)))).map(([sid, s]) => ({ sid, n: s.info.name })).sort((a, b) => a.n.localeCompare(b.n, 'ar'));
  if (here.length < 2) return toast(grL('المجموعات تحتاج طالبين على الأقل', 'Groups need at least two students'), true);
  const by = new Map(here.map(x => [x.sid, x])), top = Math.min(GR_MAX, here.length), P = pagesMeta().order.length;
  const D = { mode: 'rand', n: 0, g: [], free: [], pick: null }, dn = i => grL(`مجموعة ${i + 1}`, `Group ${i + 1}`), mk = i => ({ gid: '', n: dn(i), c: GR_COL[i % GR_COL.length], sids: [], b: 'class' });
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const size = n => { D.n = Math.max(1, Math.min(top, n)); while (D.g.length > D.n) D.free.push(...D.g.pop().sids); while (D.g.length < D.n) { const g = mk(D.g.length), used = D.g.map(x => x.c); g.c = GR_COL.find(c => !used.includes(c)) || g.c; D.g.push(g) } };
  const deal = () => { D.g.forEach(g => g.sids = []); D.free = []; shuffle(here).forEach((x, i) => D.g[i % D.n].sids.push(x.sid)); D.pick = null };
  const rest = () => { shuffle(D.free).forEach(sid => D.g.reduce((a, b) => b.sids.length < a.sids.length ? b : a).sids.push(sid)); D.free = [] };
  const move = (sid, k) => { D.g.forEach(g => g.sids = g.sids.filter(x => x !== sid)); D.free = D.free.filter(x => x !== sid); (k === 'free' ? D.free : D.g[+k].sids).push(sid); D.pick = null; draw() };
  if (edit) { D.mode = 'pick'; D.g = grIds().map(gid => ({ gid, n: grName(gid), c: GR.v.g[gid].c, sids: grMem(gid).map(x => x.sid).filter(x => by.has(x)), b: GR.st.get(gid) && GR.st.get(gid).own ? 'keep' : 'class' })); D.n = D.g.length; const inn = new Set(D.g.flatMap(g => g.sids)); D.free = here.filter(x => !inn.has(x.sid)).map(x => x.sid) }
  else { size(+ls.get('bp_grn') || Math.max(2, Math.round(here.length / 4))); if (D.n < 2) size(2); deal() }
  let root, box, drag = null, ended = 0;
  const chip = sid => `<button type="button" class="gr-ch${D.pick === sid ? ' on' : ''}" data-s="${esc(sid)}">${esc(by.get(sid).n)}</button>`;
  const opts = g => [g.b === 'keep' || g.kept ? ['keep', grL('سبورتها الحالية', 'Its current board')] : null, ['class', grL('سبورة الفصل', 'Class board')], ['blank', grL('سبورة فاضية', 'Blank board')], ...Array.from({ length: P }, (_, i) => ['p' + i, grL(`نسخة من صفحة ${i + 1}`, `Copy of page ${i + 1}`)])].filter(Boolean).map(([k, t]) => `<option value="${k}"${g.b === k ? ' selected' : ''}>${t}</option>`).join('');
  const draw = () => {
    box.innerHTML = `<div class="gr-ctl"><div class="gr-num"><span>${grL('عدد المجموعات', 'Groups')}</span><button type="button" class="btn icon" data-n="-1" aria-label="${grL('أقل', 'Fewer')}"${D.n <= 1 ? ' disabled' : ''}>−</button><b class="num">${D.n}</b><button type="button" class="btn icon" data-n="1" aria-label="${grL('أكثر', 'More')}"${D.n >= top ? ' disabled' : ''}>+</button></div>
        <div class="seg gr-seg"><button type="button" data-m="rand" class="${D.mode === 'rand' ? 'on' : ''}">${grL('عشوائي', 'Random')}</button><button type="button" data-m="pick" class="${D.mode === 'pick' ? 'on' : ''}">${grL('بالاختيار', 'By hand')}</button></div>
        <span class="grow"></span>${D.mode === 'rand' ? `<button type="button" class="btn" data-a="mix">${grL('اخلط من جديد', 'Shuffle again')}</button>` : ''}${P > 1 ? `<button type="button" class="btn" data-a="pages">${grL('صفحة مختلفة لكل مجموعة', 'A different page for each')}</button>` : ''}</div>
      <p class="gr-hint">${D.pick ? grL('اضغط على المجموعة التي ينتقل إليها', 'Tap the group to move to') : grL('لنقل طالب: اسحبه، أو اضغط على اسمه ثم على المجموعة.', 'To move a student: drag the name, or tap it and then tap the group.')}</p>
      ${D.free.length ? `<div class="gr-tray${D.pick ? ' aim' : ''}" data-box="free"><span class="gr-tl">${grL('بدون مجموعة', 'Not in a group')}</span>${D.free.map(chip).join('')}<button type="button" class="btn gr-rest" data-a="rest">${grL('وزّع الباقي', 'Deal the rest')}</button></div>` : ''}
      <div class="gr-grid">${D.g.map((g, i) => `<div class="gr-box${D.pick ? ' aim' : ''}" data-box="${i}" style="--gc:${g.c}"><div class="gr-h"><i class="gdot"></i><input value="${esc(g.n)}" maxlength="24" data-i="${i}" aria-label="${grL('اسم المجموعة', 'Group name')}"><small class="num">${g.sids.length}</small></div><div class="gr-l">${g.sids.map(chip).join('')}</div><label class="gr-b"><span>${grL('السبورة', 'Board')}</span><select data-i="${i}">${opts(g)}</select></label></div>`).join('')}</div>`;
  };
  modal(`<h3>${edit ? grL('تعديل المجموعات', 'Edit the groups') : grL('تقسيم المجموعات', 'Split into groups')}</h3>${!edit && GR.v && grIds().length ? `<div class="gr-last"><span>${grL('آخر مجموعات في هذه الحصة محفوظة بسبوراتها.', 'The last groups of this class are kept with their boards.')}</span><button type="button" class="btn" data-a="back">${grL('كمّلها', 'Continue them')}</button></div>` : ''}<div class="gr-body"></div>
    <div class="row">${edit ? `<button type="button" class="btn danger" data-a="end">${grL('إنهاء المجموعات', 'End the groups')}</button><span class="grow"></span>` : ''}<button class="btn" data-close>${grL('إلغاء', 'Cancel')}</button><button type="button" class="btn pri" data-a="go">${edit ? grL('حفظ التعديل', 'Save') : grL('ابدأ المجموعات', 'Start the groups')}</button></div>`, (v, close) => {
    root = v; v.querySelector('.dlg').classList.add('gr-dlg'); box = v.querySelector('.gr-body'); draw();
    v.addEventListener('click', e => { if (Date.now() - ended < 90) { e.stopImmediatePropagation(); e.preventDefault() } }, true);          // the click that follows a drag is not a click
    v.addEventListener('input', e => { if (e.target.matches('.gr-h input')) D.g[+e.target.dataset.i].n = e.target.value });
    v.addEventListener('change', e => { if (e.target.matches('.gr-b select')) { const g = D.g[+e.target.dataset.i]; if (g.b === 'keep') g.kept = true; g.b = e.target.value } });
    v.addEventListener('click', async e => {
      const b = e.target.closest('button'), a = b && b.dataset.a;
      if (b && b.dataset.s) { D.pick = D.pick === b.dataset.s ? null : b.dataset.s; return draw() }
      if (b && b.dataset.n) { const all = !D.free.length; size(D.n + +b.dataset.n); if (D.mode === 'rand') deal(); else if (all && D.free.length) rest(); return draw() }
      if (b && b.dataset.m) { D.mode = b.dataset.m; if (D.mode === 'rand') deal(); else { D.free = here.map(x => x.sid); D.g.forEach(g => g.sids = []); D.pick = null } return draw() }
      if (a === 'mix') { deal(); return draw() } if (a === 'rest') { rest(); return draw() }
      if (a === 'pages') { D.g.forEach((g, i) => { if (g.b === 'keep') g.kept = true; g.b = 'p' + i % P }); draw(); if (P < D.n) toast(grL(`عندك ${P} صفحات، فتكررت على باقي المجموعات`, `You have ${P} pages, so they repeat`)); return }
      if (a === 'end') { close(); return grEnd() }
      if (a === 'back') { close(); await DB.update(`sessions/${T.code}/grp`, { on: true, to: 'all' }).catch(() => {}); return }
      if (a === 'go') { b.disabled = true; if (D.free.length) rest(); if (await grSave(D, by, edit)) close(); else b.disabled = false; return }
      const z = e.target.closest('[data-box]'); if (z && D.pick && !e.target.closest('input, select, label')) move(D.pick, z.dataset.box);
    });
    const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest('.gr-dlg [data-box]') };
    v.addEventListener('pointerdown', e => { const c = e.target.closest('.gr-ch'); if (c && !(e.button > 0)) drag = { sid: c.dataset.s, c, x: e.clientX, y: e.clientY, id: e.pointerId } });
    v.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.g) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return; const g = drag.g = drag.c.cloneNode(true); g.classList.add('ghost'); document.body.appendChild(g); drag.c.classList.add('away'); try { v.setPointerCapture(e.pointerId) } catch (x) {} }
      drag.g.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%)`; const o = at(e); if (o !== drag.o) { drag.o && drag.o.classList.remove('over'); drag.o = o; o && o.classList.add('over') }
    });
    const up = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.g) return; ended = Date.now(); d.g.remove(); const o = e.type === 'pointerup' ? at(e) : null; if (o) move(d.sid, o.dataset.box); else draw() };
    v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
  });
}
async function grSave(D, by, edit) {
  const b = `sessions/${T.code}`, gs = D.g.filter(g => g.sids.length); if (!gs.length) { toast(grL('ضع الطلاب في المجموعات أولًا', 'Put the students in groups first'), true); return false }
  const changed = g => !!g.gid && g.b !== 'keep' && !(g.b === 'class' && !(GR.st.get(g.gid) || {}).own), lose = gs.filter(g => changed(g) && GR.st.get(g.gid) && GR.st.get(g.gid).strokes.size);
  if (lose.length && !(await ask(grL('تغيير السبورة؟', 'Change the board?'), grL(`كتابة ${lose.map(g => esc(g.n)).join(' و')} ستُمسح لأن سبورتها تغيرت.`, `The writing of ${lose.map(g => esc(g.n)).join(', ')} is cleared because its board changed.`), grL('تغيير', 'Change'), false))) return false;
  try {
    const pages = gs.some(g => /^p\d/.test(g.b)) ? await lsPagesNow() : [], G = {}, M = {}, jobs = [], old = edit ? { ...((GR.v || {}).m || {}) } : {};
    if (!edit) await DB.update(b, { grp: null, gs: null, gm: null, gb: null });                       // a new split starts clean
    gs.forEach((g, i) => {
      const gid = g.gid || 'g' + uid() + i, pg = g.b === 'blank' ? { bgType: T.bg.type || 'plain' } : /^p\d/.test(g.b) ? pages[+g.b.slice(1)] || null : null;
      G[gid] = { n: String(g.n || '').trim().slice(0, 24) || grL(`مجموعة ${i + 1}`, `Group ${i + 1}`), c: g.c, i }; g.sids.forEach(sid => M[sid] = { g: gid, n: by.get(sid).n });
      if (!g.gid ? pg : changed(g)) jobs.push(DB.update(b, { [`gs/${gid}`]: null, [`gm/${gid}`]: null, [`gb/${gid}`]: pg }));
    });
    if (edit) { for (const gid of grIds()) if (!G[gid]) jobs.push(DB.update(b, { [`gs/${gid}`]: null, [`gm/${gid}`]: null, [`gb/${gid}`]: null })); for (const [sid, x] of Object.entries(old)) if (!M[sid] && x && G[x.g] && !((T.st.get(sid) || {}).info || {}).online) M[sid] = x }   // a student who is away keeps his place
    await Promise.all(jobs);
    await DB.set(b + '/grp', { on: true, at: DB.now(), g: G, m: M, to: edit && G[(GR.v || {}).to] ? GR.v.to : 'all' });
    if (!edit) { ls.set('bp_grn', String(D.n)); try { SFX.chime() } catch (e) {} } return true;
  } catch (e) { console.warn('[groups]', e); toast(grL('تعذر حفظ المجموعات. تأكد من الإنترنت', 'Could not save the groups. Check your connection'), true); return false }
}

/* ---------- student: the group's board takes the place of his own, and his own waits for him ---------- */
S.own = S.mine; S.gid = ''; S.gUn = [];
S.wp = () => S.gid ? `sessions/${S.code}/gs/${S.gid}` : `sessions/${S.code}/sb/${S.sid}`;
S.put = (id, s) => DB.set(`${S.wp()}/${id}`, S.gid ? { ...s, u: S.sid } : s).catch(() => {});
S.del = id => DB.remove(`${S.wp()}/${id}`);
function grS(v) {
  GR.v = v && v.g ? v : null; const gid = grOf(S.sid), was = S.gid;
  if (gid !== was) { if (gid) { grIn(gid); toast(grL(`أنت الآن في ${grName(gid)}، وكلكم تكتبون على سبورة واحدة`, `You are in ${grName(gid)}: you all write on one board`)) } else { grOut(); grBack(); toast(grL('انتهت المجموعات ورجعت لسبورتك', 'The groups ended. This is your own board')) } }
  grStrip(); vcGrp();
}
function grOut() { S.gUn.forEach(u => u && u()); S.gUn = []; S.gid = ''; S.mine = S.own; document.querySelectorAll('.gtag').forEach(x => x.remove()) }
function grSwitch() { try { window.MX && MX.hand && MX.hand.drop() } catch (e) {} S.board.clearHist(); if (S.board.txt) S.board.txt.blur() }
function grBack() { grSwitch(); S.board.set('bg', S.bg); S.board.set('t', S.tMap); S.board.set('s', S.mine); S.board.set('m', S.marks) }
function grIn(gid) {
  grSwitch(); grOut(); S.gid = gid; const M = S.mine = new Map(), K = new Map(), b = `sessions/${S.code}`; S.gAt = Date.now(); let bn = 0, first = true;
  S.board.set('bg', S.bg); S.board.set('t', S.tMap); S.board.set('s', M); S.board.set('m', K);
  S.gUn.push(syncMap(`${b}/gs/${gid}`, M, (kind, key) => { if (!mxMine(M, key)) S.board.mark('s'); if (kind !== 'remove') grTag(S.board, M.get(key)) }, () => S.board.mark('s')));
  S.gUn.push(syncMap(`${b}/gm/${gid}`, K, (kind, key) => { if (Date.now() - S.gAt < 1500) S.board.mark('m'); else S.onMk(K)(kind, key) }));
  S.gUn.push(DB.onValue(`${b}/gb/${gid}`, async x => {
    const n = ++bn, o = await grBoardOf(x); if (n !== bn || S.gid !== gid) return; S.board.set('bg', o ? o.bg : S.bg); S.board.set('t', o ? o.t : S.tMap);
    if (!first) { S.board.clearHist(); toast(grL('المعلم غيّر سبورة مجموعتكم', 'The teacher changed your group board')) } first = false;
  }));
}
function grStrip() {
  const el = $('#sGrp'); if (!el) return; const gid = S.gid; el.hidden = !gid; if (!gid || !GR.v) return; const mem = grMem(gid), g = GR.v.g[gid] || {}, voice = !!VC.ctx && VC.key !== 't', to = GR.v.to, withT = voice && to === gid, tOn = withT && (VC.list || {}).t && VC.list.t.m !== true;
  el.style.setProperty('--gc', g.c || '#2f6fed'); mem.sort((a, b) => (b.sid === S.sid) - (a.sid === S.sid));
  grSet(el, `<b class="sg-n">${esc(g.n || '')}</b><span class="sg-m">${withT ? `<span class="tch${tOn ? ' mic' : ''}" data-gk="t">${grL('المعلم معكم', 'Teacher is here')}</span>` : ''}${mem.map(x => `<span class="${x.sid === S.sid ? 'me' : ''}${(x.sid === S.sid ? voice && !VC.muted : grLive(x.sid)) ? ' mic' : ''}" data-gk="${esc(x.sid)}" style="--uc:${grUc(x.sid)}">${x.sid === S.sid ? grL('أنت', 'You') : esc(grShort(x.n, mem))}</span>`).join('')}</span>`
    + (voice && VC.allow && VC.muted && !(VC.blk || {})[VC.key] ? `<button type="button" class="sg-mic" id="sgMic">${grMic(true)}<span>${grL('افتح المايك', 'Turn on mic')}</span></button>` : ''));
}
async function grWipeMine() {
  if (!(await ask(grL('مسح كتابتك؟', 'Clear your writing?'), grL('يُمسح ما كتبته أنت فقط، وتبقى كتابة زملائك وتصحيح المعلم.', "Only your own writing is cleared. Your classmates' writing stays."), grL('مسح', 'Clear')))) return;
  const up = {}; S.mine.forEach((s, id) => { if (s && (!s.u || s.u === S.sid)) { up[id] = null; if (s.t === 'media') DB.remove(`sessions/${S.code}/media/${S.sid}/${s.mid}`) } }); if (Object.keys(up).length) DB.update(S.wp(), up).catch(() => {}); S.board.clearHist();
}
/* the name of whoever is writing follows his pen for a moment */
const grUc = sid => { const g = grOf(sid), i = grMem(g).findIndex(x => x.sid === sid); return GR_COL[(Math.max(0, i) * 3 + 1) % GR_COL.length] };
function grTag(bd, s) {
  if (!s || !s.u || !grOn() || (ROLE === 's' && (s.u === S.sid || Date.now() - (S.gAt || 0) < 1500))) return;
  const x = GR.v.m && GR.v.m[s.u], p = s.p && s.p.length > 1 ? s.p.slice(-2) : s.x != null ? [s.x, s.y] : null; if (!x || !p) return;
  const L = bd.gtags || (bd.gtags = new Map()); let e = L.get(s.u); if (!e || !e.isConnected) { e = document.createElement('span'); e.className = 'gtag'; bd.host.appendChild(e); L.set(s.u, e) }
  e.textContent = grShort(x.n, grMem(x.g)); e.style.setProperty('--uc', grUc(s.u)); e.style.left = Math.max(1, Math.min(90, p[0] / W * 100)) + '%'; e.style.top = Math.max(6, Math.min(97, p[1] / H * 100)) + '%';
  clearTimeout(e.tm); e.tm = setTimeout(() => { e.remove(); L.delete(s.u) }, 1400);
}
document.addEventListener('click', e => {
  if (e.target.closest('#tGrp')) return grOpen();
  if (e.target.closest('#sgMic')) return void vcMicOn();
  if (e.target.closest('#fTalk')) return void (grIs(T.focus) && grTalk(T.focus));
  if (e.target.closest('#fBrd')) return grIs(T.focus) && grBoards(T.focus);
  const b = e.target.closest('#gBar [data-g]'); if (b) { const a = b.dataset.g; a === 'all' ? grTalk('all') : a === 'edit' ? grOpen() : grEnd() }
});
(() => { const b = $('#tGrp span:last-child'); if (EN && b) { b.textContent = 'Groups'; $('#tGrp').title = 'Groups: each group shares one board' } })();
'''

CSS = r'''
/* ---------- groups (rooms) ---------- */
@media(min-width:1481px){#teacher>.top>.tgrp{order:1}#teacher>.top>.mtabs{order:2}}          /* the named buttons keep a row of their own; settings, language and exit stay up with the code */
#tMic:has(.vcn:not([hidden])) .hide-md{padding-inline-end:14px}
@media(max-width:640px){body.kid #sHand span.ic3{display:grid}}          /* the hand itself was hidden together with its words on phones */
.gdot{width:11px;height:11px;border-radius:50%;background:var(--gc);flex:none}
#tGrp.on{box-shadow:0 0 0 2px var(--accent),0 3px 0 var(--ring)}
.gbar{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:2px solid var(--surface-2);flex-wrap:wrap}.gbar[hidden]{display:none}.gbar>b{font-family:var(--f-display);font-size:15px}.gbar .btn{padding-inline:10px;font-size:14px;gap:5px}
.gvb svg,.gmic svg,.sg-mic svg{width:18px;height:18px;flex:none}
.btn.gvb.live,.gmic.live{background:#16a34a!important;color:#fff!important;border-color:#16a34a!important;box-shadow:0 3px 0 #0f7a37!important}
.btn.gvb.in,.gmic.in{color:#0f7a37;box-shadow:0 0 0 2px #16a34a!important}
#gGrid{display:none;grid-template-columns:repeat(auto-fill,minmax(min(100%,calc(var(--thumb,160px)*1.5)),1fr))}
body.grp-on #gGrid{display:grid}body.grp-on #sGrid,body.grp-on #sortSeg{display:none}
body.grp-on.gridmode #gGrid{grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr))}
.gc.with{box-shadow:0 0 0 3px #16a34a,0 4px 0 #0f7a37}
.gch{display:flex;align-items:center;gap:7px;padding:4px 3px 0;min-width:0}.gch b{font-family:var(--f-display);font-weight:800;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gch small{color:var(--muted);font-size:12px;white-space:nowrap}
.gmic{margin-inline-start:auto;width:38px;height:38px;border-radius:12px;border:0;background:var(--surface-2);color:var(--muted);display:grid;place-items:center;cursor:pointer;flex:none}.gmic:hover{color:#0f7a37}
.gcm,.fmem{display:flex;flex-wrap:wrap;gap:5px;padding:0 3px 3px;min-width:0}
.gcm span,.fmem span,.sg-m span{background:var(--surface-2);border-radius:999px;padding:2px 9px;font-size:13px;font-weight:700;white-space:nowrap;max-width:140px;overflow:hidden;text-overflow:ellipsis}
.gcm em{font-style:normal;color:var(--muted);font-size:13px}
.gcm .off,.fmem .off{opacity:.45}
.gcm .mic,.fmem .mic,.sg-m .mic{background:#dcfce7;color:#0f6b31}.gcm .talk,.fmem .talk,.sg-m .talk{box-shadow:0 0 0 2px #16a34a}
.fmem{padding:0;flex:0 1 auto}#fMem[hidden]{display:none}#focus.room .fhint{display:none}
.sgrp{display:flex;align-items:center;gap:8px;padding-block:2px 6px;min-width:0}.sgrp[hidden]{display:none}
.sg-n{font-family:var(--f-display);font-weight:800;font-size:15px;background:var(--gc);color:#fff;border-radius:999px;padding:3px 14px;white-space:nowrap;flex:none}
.sg-m{display:flex;gap:6px;overflow-x:auto;min-width:0;padding:3px;scrollbar-width:none}.sg-m::-webkit-scrollbar{display:none}.sg-m span{background:var(--surface);flex:none}
.sg-m span:not(.tch)::before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--uc);margin-inline-end:6px}
.sg-mic{margin-inline-start:auto;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;background:#16a34a;color:#fff;font:800 15px var(--f-display);padding:8px 16px;box-shadow:0 3px 0 #0f7a37;cursor:pointer;flex:none;min-height:40px}
.gtag{position:absolute;z-index:6;pointer-events:none;transform:translate(6px,-130%);background:var(--uc);color:#fff;font:700 13px var(--f-display);border-radius:8px;padding:1px 8px;white-space:nowrap;transition:left .08s linear,top .08s linear}
.dlg.gr-dlg{width:min(980px,96vw);max-width:96vw;max-height:94vh}.gr-body{display:flex;flex-direction:column;gap:12px}
.gr-ctl{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.gr-num{display:flex;align-items:center;gap:8px;font-weight:700}.gr-num b{font-size:22px;min-width:28px;text-align:center;font-family:var(--f-display)}.gr-num .btn{font-size:20px;line-height:1}
.gr-seg button{padding-inline:16px;min-height:40px;font-size:15px}
.dlg .gr-hint{font-size:14px}
.gr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.gr-box{background:var(--surface-2);border-radius:var(--r-lg,22px);padding:12px;display:flex;flex-direction:column;gap:10px;min-width:0;transition:box-shadow .12s}
.gr-h{display:flex;align-items:center;gap:8px}.gr-h input{flex:1;min-width:0;border:0;background:transparent;font:800 17px var(--f-display);color:var(--ink);padding:2px 4px;border-radius:8px}.gr-h input:hover,.gr-h input:focus{background:var(--surface)}.gr-h small{font-size:15px;font-weight:800;color:var(--muted)}
.gr-l{display:flex;flex-wrap:wrap;gap:6px;min-height:42px;flex:1;align-content:flex-start}
.gr-ch{border:0;background:var(--surface);color:var(--ink);border-radius:999px;padding:0 13px;min-height:36px;font:700 14px var(--f-body);box-shadow:0 2px 0 var(--ring);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gr-ch.on{background:var(--accent);color:#fff;box-shadow:0 2px 0 var(--accent-2)}.gr-ch.away{opacity:.3}
.gr-ch.ghost{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;box-shadow:0 10px 22px -8px rgba(43,45,85,.5);cursor:grabbing}
.gr-box.aim,.gr-tray.aim{cursor:pointer}.gr-box.aim{box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--accent) 35%,transparent)}.gr-box.over,.gr-tray.over,.gr-box.aim:hover{box-shadow:inset 0 0 0 3px var(--accent)}
.gr-tray{border:2px dashed var(--line);border-radius:var(--r-lg,22px);padding:10px 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:56px}.gr-tl{color:var(--muted);font-weight:700;font-size:14px;margin-inline-end:6px}.gr-rest{margin-inline-start:auto}
.gr-b{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);font-weight:700}.gr-b select{flex:1;min-width:0;min-height:36px;border:0;border-radius:10px;background:var(--surface);color:var(--ink);font:700 14px var(--f-body);padding:0 8px}
.gr-last{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--surface-2);border-radius:var(--r-md,16px);padding:10px 14px;font-size:14px}.gr-last span{flex:1;min-width:180px}
.dlg.grbd{width:min(720px,96vw)}.grb{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}.grb button{border:0;background:var(--surface-2);border-radius:16px;padding:8px;cursor:pointer;display:flex;flex-direction:column;gap:6px;font:700 14px var(--f-body);color:var(--ink)}.grb button:hover,.grb button.on{box-shadow:0 0 0 3px var(--accent)}.grb canvas{width:100%;aspect-ratio:16/10;border-radius:10px;background:#fff}
.vcpop .gto{display:flex;flex-wrap:wrap;gap:6px;padding:4px 2px 8px}.vcpop .gto span{flex-basis:100%;font-size:13px;color:var(--muted);font-weight:700}.vcpop .gto button{border:0;border-radius:999px;background:var(--surface-2);color:var(--ink);font:700 14px var(--f-body);min-height:36px;padding:0 14px;cursor:pointer}.vcpop .gto button.on{background:#16a34a;color:#fff}
@media(max-width:700px){.dlg.gr-dlg{padding:16px}.gr-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.gr-box{padding:10px}.gr-ch{min-height:42px}.gr-b span{display:none}.sg-n{font-size:14px;padding:3px 11px}.fmem{order:9;flex-basis:100%}}
@media(prefers-reduced-motion:reduce){.gtag{transition:none}}
'''


def apply(s, r1):
    # ---- markup
    s = r1(s, '<symbol id="p-quiz"', SYM + '<symbol id="p-quiz"')
    s = r1(s, '    <button class="btn" id="tPal" type="button"', BTN + '    <button class="btn" id="tPal" type="button"')
    s = r1(s, '      <div class="grid" id="sGrid"></div>', '      <div class="gbar" id="gBar" hidden></div>\n      <div class="grid" id="sGrid"></div>\n      <div class="grid" id="gGrid"></div>')
    s = r1(s, '    <span class="fhint hide-sm">قلم التصحيح يظهر للطالب فورًا</span>', '    <span class="fmem" id="fMem" hidden></span>\n    <span class="fhint hide-sm">قلم التصحيح يظهر للطالب فورًا</span>')
    s = r1(s, '    <button class="btn" id="fShare"', '    <button class="btn gvb" id="fTalk" type="button" hidden></button>\n    <button class="btn" id="fBrd" type="button" title="سبورة مختلفة لهذه المجموعة" hidden><svg class="ico"><use href="#i-img"/></svg><span class="hide-sm">غيّر السبورة</span></button>\n    <button class="btn" id="fShare"')
    s = r1(s, '  <div class="stage"><div id="sBoard"></div></div>', '  <div class="sgrp gut" id="sGrp" hidden></div>\n  <div class="stage"><div id="sBoard"></div></div>')
    s = r1(s, 'ICOC = {"quiz"', 'ICOC = {"grp": "#0284c7", "quiz"')
    s = r1(s, "tFeel: 'feel', tPal: 'pal',", "tFeel: 'feel', tGrp: 'grp', tPal: 'pal',")
    s = r1(s, "['tFeel', 'كيف فهمتم؟'], ['tPal'", "['tFeel', 'كيف فهمتم؟'], ['tGrp', EN ? 'Groups' : 'المجموعات'], ['tPal'")
    s = r1(s, 'const I18N = {', 'const I18N = {"المجموعات: كل مجموعة على سبورة واحدة": "Groups: each group shares one board", "غيّر السبورة": "Change board", "سبورة مختلفة لهذه المجموعة": "A different board for this group", ')
    # ---- teacher: thumbnails, open board, pages
    s = r1(s, "else T.st.forEach((_, k) => thumbQ.add(k)); if (!thumbRaf)", "else { T.st.forEach((_, k) => thumbQ.add(k)); GR.st.forEach((_, k) => thumbQ.add(k)) } if (!thumbRaf)")
    s = r1(s, "  thumbQ.forEach(sid => {\n    const s = T.st.get(sid); if (!s) return;", "  thumbQ.forEach(sid => {\n    const s = fSt(sid); if (!s) return;")
    s = r1(s, "c.drawImage(baseThumb, 0, 0); c.drawImage(s.offS, 0, 0)", "c.drawImage(s.gid ? grBase(s) : baseThumb, 0, 0); c.drawImage(s.offS, 0, 0)")
    s = r1(s, "onClick: async () => { const s = T.st.get(T.focus); if (!s || !s.marks.size) return; if (await ask('مسح كل تصحيحك على هذا الطالب؟'", "onClick: async () => { const s = fSt(T.focus); if (!s || !s.marks.size) return; if (await ask(s.gid ? grL('مسح كل تصحيحك على هذه المجموعة؟', 'Clear all your corrections on this group?') : 'مسح كل تصحيحك على هذا الطالب؟'")
    s = r1(s, "write: (id, s) => { DB.set(`${base()}/mk/${T.focus}/${id}`, s); if (s.t === 'stamp' && (s.k === 'ok' || s.k === 'great' || s.k === 'star')) DB.set(`${base()}/pts/${T.focus}/${id}`, STAMP_PTS) },",
              "write: (id, s) => { DB.set(`${base()}/${grP('mk', T.focus)}/${T.focus}/${id}`, s); if (s.t === 'stamp' && (s.k === 'ok' || s.k === 'great' || s.k === 'star')) grPts(T.focus, id, STAMP_PTS) },")
    s = r1(s, "$('#fRename').onclick = () => T.focus && renameStudent(T.focus);", "$('#fRename').onclick = async () => { if (!T.focus) return; const g = T.focus; if (!grIs(g)) return renameStudent(g); const n = await askText(grL('اسم المجموعة', 'Group name'), grName(g), grL('حفظ الاسم', 'Save')); if (n) DB.set(`${base()}/grp/g/${g}/n`, n.slice(0, 24)) };")
    s = r1(s, "$('#fWipe').onclick = async () => { const s = T.st.get(T.focus); if (!s) return;", "$('#fWipe').onclick = async () => { const s = fSt(T.focus); if (!s) return; if (s.gid) { if (await ask(grL(`مسح سبورة ${esc(s.info.name)}؟`, `Clear the board of ${esc(s.info.name)}?`), grL('سيُحذف كل ما كتبته المجموعة. تصحيحك والنقاط يبقيان.', \"Everything the group wrote is deleted. Your corrections and the points stay.\"), grL('مسح', 'Clear'))) DB.remove(`${base()}/gs/${s.gid}`); return }")
    s = r1(s, "$('#clrAll').onclick = async () => { ", "$('#clrAll').onclick = async () => { if (grOn()) { if (await ask(grL('مسح سبورات كل المجموعات؟', 'Clear every group board?'), grL('سيُمسح ما كتبته كل مجموعة وتصحيحك عليه. سبورتك تبقى كما هي.', 'The writing of every group and your corrections on it are deleted. Your board stays.'), grL('مسح الكل', 'Clear all'))) DB.update(base(), { gs: null, gm: null }); return } ")
    s = r1(s, "  const s = T.st.get(sid); if (!s) return; reviewStep(sid); T.focus = sid; fBoard.clearHist();", "  const s = fSt(sid); if (!s) return; reviewStep(sid); T.focus = sid; fBoard.clearHist(); grLayers(s); grHead();")
    s = r1(s, "function fillFocusHead() {\n  const s = T.st.get(T.focus); if (!s) return;", "function fillFocusHead() {\n  if (grIs(T.focus)) return grHead(); const s = T.st.get(T.focus); if (!s) return;")
    s = r1(s, "function stepFocus(d) { const list = ordered();", "function stepFocus(d) { const list = grIs(T.focus) ? grIds().map(g => GR.st.get(g)).filter(Boolean) : ordered();")
    s = r1(s, "  const st = T.st.get(T.focus); const txt = praiseText(st && st.info.name), z = 54;", "  const st = fSt(T.focus); const txt = st && st.gid ? (EN ? ['Well done, team!', 'Great teamwork!', 'Excellent, all of you!'] : ['أحسنتم!', 'عمل جماعي رائع!', 'ممتاز يا فريق!'])[Math.random() * 3 | 0] : praiseText(st && st.info.name), z = 54;")
    s = r1(s, "fBoard.map.set(pid, ps); fBoard.mark('m'); DB.set(`sessions/${T.code}/mk/${T.focus}/${pid}`, ps);", "fBoard.map.set(pid, ps); fBoard.mark('m'); DB.set(`sessions/${T.code}/${grP('mk', T.focus)}/${T.focus}/${pid}`, ps);")
    s = r1(s, "function fLasso(P, done) {\n  const s = T.st.get(T.focus);", "function fLasso(P, done) {\n  const s = fSt(T.focus);")
    s = r1(s, "if (Object.keys(up).length) DB.update(`sessions/${T.code}/sb/${T.focus}`, up);\n  A.del.forEach(v => { if (v && v.t === 'media') DB.remove(`sessions/${T.code}/media/${T.focus}/${v.mid}`) });",
              "if (grIs(T.focus)) Object.values(up).forEach(v => { if (v && !(GR.v.m || {})[v.u]) v.u = (grMem(T.focus)[0] || {}).sid || '' });\n  if (Object.keys(up).length) DB.update(`sessions/${T.code}/${grP('sb', T.focus)}/${T.focus}`, up);\n  A.del.forEach(v => { if (v && v.t === 'media') DB.remove(`sessions/${T.code}/media/${v.sid || T.focus}/${v.mid}`) });")
    s = r1(s, "if (Object.keys(mup).length) DB.update(`sessions/${T.code}/mk/${T.focus}`, mup);", "if (Object.keys(mup).length) DB.update(`sessions/${T.code}/${grP('mk', T.focus)}/${T.focus}`, mup);")
    s = r1(s, "function cutStudent(x0, y0, x1, y1) {\n  const s = T.st.get(T.focus);", "function cutStudent(x0, y0, x1, y1) {\n  const s = fSt(T.focus);")
    s = r1(s, "if (n) DB.update(`sessions/${T.code}/sb/${T.focus}`, del);", "if (n) DB.update(`sessions/${T.code}/${grP('sb', T.focus)}/${T.focus}`, del);")
    s = r1(s, "if (v && v.t === 'media') DB.remove(`sessions/${T.code}/media/${T.focus}/${v.mid}`) });\n  const lost = marks.length", "if (v && v.t === 'media') DB.remove(`sessions/${T.code}/media/${v.sid || T.focus}/${v.mid}`) });\n  const lost = marks.length")
    s = r1(s, "  const sid = T.focus, s = T.st.get(sid); if (!s) return 0; const up = {}, pts = {}; let lost = 0;", "  const sid = T.focus, s = fSt(sid); if (!s) return 0; const up = {}, pts = {}, own = s.gid ? grMem(sid).map(x => x.sid).filter(x => T.st.has(x)) : [sid]; let lost = 0;")
    s = r1(s, "const p = (T.pts[sid] || {})[id]; if (p) lost += +p; s.marks.delete(id) });", "const p = (T.pts[own[0]] || {})[id]; if (p) lost += +p; s.marks.delete(id) });")
    s = r1(s, "DB.update(`sessions/${T.code}/mk/${sid}`, up); DB.update(`sessions/${T.code}/pts/${sid}`, pts);\n", "DB.update(`sessions/${T.code}/${grP('mk', sid)}/${sid}`, up); own.forEach(x => DB.update(`sessions/${T.code}/pts/${x}`, pts));\n")
    s = r1(s, "function eraseMarks(er) {\n  const s = T.st.get(T.focus);", "function eraseMarks(er) {\n  const s = fSt(T.focus);")
    s = r1(s, "async function shareSolution() {\n  const s = T.st.get(T.focus);", "async function shareSolution() {\n  const s = fSt(T.focus);")
    s = r1(s, "'يظهر حل الطالب على سبورتك وسبورات الطلاب بدون اسمه، لتناقشوه معًا.'", "s.gid ? grL('يظهر شغل المجموعة على سبورة الفصل بدون اسمها، لتناقشوه معًا.', \"The group's work shows on the class board without its name, so you can discuss it.\") : 'يظهر حل الطالب على سبورتك وسبورات الطلاب بدون اسمه، لتناقشوه معًا.'")
    s = r1(s, "  try { paintBg(x, 1, T.bg.type, T.bg.img, T.bg.tr, T.bg.more) } catch (e) {}\n  paintMap(x, s.strokes, 1);\n  closeFocus();", "  const o = s.own, bg = o ? o.bg : T.bg; try { paintBg(x, 1, bg.type, bg.img, bg.tr, bg.more) } catch (e) {}\n  if (o) paintMap(x, o.t, 1); paintMap(x, s.strokes, 1);\n  closeFocus(); if (o) await addPage();                 // another board: it gets a page of its own on the class board")
    s = r1(s, "P.order.splice(i + 1, 0, id); goPage(id, { order: P.order }) }", "P.order.splice(i + 1, 0, id); return goPage(id, { order: P.order }) }")
    s = r1(s, "if (m) w.push(DB.set(`${p}/mk/${sid}`, m)) });\n", "if (m) w.push(DB.set(`${p}/mk/${sid}`, m)) });\n  GR.st.forEach((s, gid) => { if (s.own) return; const a = mapObj(s.strokes), m = mapObj(s.marks); if (a) w.push(DB.set(`${p}/gs/${gid}`, a)); if (m) w.push(DB.set(`${p}/gm/${gid}`, m)) });      // groups on the class board turn the page with it\n")
    s = r1(s, "  w.push(DB.set(b + '/tStrokes', ts || null), DB.set(b + '/bgImg', img || null), DB.set(b + '/imgs', ims || null));\n", "  GR.st.forEach((s, gid) => { if (!s.own) for (const k of ['gs', 'gm']) w.push(DB.get(`${p}/${k}/${gid}`).then(v => DB.set(`${b}/${k}/${gid}`, v || null))) });\n  w.push(DB.set(b + '/tStrokes', ts || null), DB.set(b + '/bgImg', img || null), DB.set(b + '/imgs', ims || null));\n")
    s = r1(s, "  T.unsubs.push(DB.onChild(b + '/roster', { add: addStudent, change: updStudent, remove: dropStudent }));", "  T.unsubs.push(DB.onChild(b + '/roster', { add: (k, v) => { addStudent(k, v); grRoster() }, change: (k, v) => { updStudent(k, v); grRoster() }, remove: k => { dropStudent(k); if (grOf(k) && !T.watch) DB.remove(`${b}/grp/m/${k}`).catch(() => {}) } }));\n  T.unsubs.push(DB.onValue(b + '/grp', grT));")
    s = r1(s, "function detach() {\n", "function detach() {\n  grReset();\n")
    s = r1(s, "else if (a === 'groups') openGroups() };", "else if (a === 'groups') { pkClose(); grOpen() } };")
    a, z = s.index("function openGroups(size) {"), s.index("async function shareSolution() {")
    s = s[:a] + s[z:]
    # ---- student: one path for everything he writes
    s = r1(s, "onClick: async () => { if (await ask('مسح حلك؟'", "onClick: async () => { if (S.gid) return grWipeMine(); if (await ask('مسح حلك؟'")
    s = r1(s, "sink: { write: (id, s) => DB.set(`sessions/${S.code}/sb/${S.sid}/${id}`, s), remove: id => DB.remove(`sessions/${S.code}/sb/${S.sid}/${id}`) } });", "sink: { write: (id, s) => S.put(id, s), remove: id => S.del(id) } });")
    s = r1(s, "{ const old = S.mine.get(id); S.mine.delete(id); bd.mark('s'); DB.remove(`sessions/${S.code}/sb/${S.sid}/${id}`); if (old) bd.record({ undo: () => { S.mine.set(id, old); bd.mark('s'); DB.set(`sessions/${S.code}/sb/${S.sid}/${id}`, old) }, redo: () => { S.mine.delete(id); bd.mark('s'); DB.remove(`sessions/${S.code}/sb/${S.sid}/${id}`) } }) }",
              "{ const old = S.mine.get(id); S.mine.delete(id); bd.mark('s'); S.del(id); if (old) bd.record({ undo: () => { S.mine.set(id, old); bd.mark('s'); S.put(id, old) }, redo: () => { S.mine.delete(id); bd.mark('s'); S.del(id) } }) }")
    s = r1(s, "else { DB.remove(`sessions/${T.code}/sb/${s.sid}/${id}`);", "else { DB.remove(`sessions/${T.code}/${grP('sb', T.focus)}/${grIs(T.focus) ? T.focus : s.sid}/${id}`);")
    s = r1(s, "  S.unsubs.push(syncMap(`${b}/mk/${sid}`, S.marks, (kind, key) => {\n", "  S.onMk = M => (kind, key) => {\n")
    s = r1(s, "    const v = S.marks.get(key) || {};\n", "    const v = M.get(key) || {};\n")
    s = r1(s, "bd.classList.add('pulse'); setTimeout(() => bd.classList.remove('pulse'), 1400) }\n  }));\n", "bd.classList.add('pulse'); setTimeout(() => bd.classList.remove('pulse'), 1400) }\n  };\n  S.unsubs.push(syncMap(`${b}/mk/${sid}`, S.marks, (kind, key) => { if (!S.gid) S.onMk(S.marks)(kind, key) }));\n  S.unsubs.push(DB.onValue(b + '/grp', grS));\n")
    s = r1(s, "S.unsubs.forEach(u => u && u()); S.unsubs = []; S.tMap.clear(); S.mine.clear();", "S.unsubs.forEach(u => u && u()); S.unsubs = []; if (S.gid) { grOut(); grBack() } GR.v = null; grStrip(); S.tMap.clear(); S.mine.clear();")
    # ---- voice: only the people of my room reach me
    s = r1(s, "function vcSync() {                                    // pull every open microphone, drop the ones that left",
              "/* groups: the teacher hears (and is heard by) the group he is with; students hear their own group, and the teacher when he talks to all or to them */\n"
              "function vcHear(k) {\n  if (!grOn()) return true; const to = GR.v.to || 'all';\n  if (VC.key === 't') return to !== 'all' && grOf(k) === to;\n  const me = grOf(VC.key); return k === 't' ? to === 'all' || to === me : grOf(k) === me;\n}\n"
              "const vcCan = k => VC.vmic === true || (grOn() && !!grOf(k) && grOf(k) === GR.v.to);          // allowed to talk: everyone may, or the teacher is with his group\n"
              "function vcPerm() {\n  const was = VC.allow; VC.allow = VC.key === 't' ? VC.vmic === true : vcCan(VC.key); if (VC.key === 't') return;\n"
              "  if (!VC.allow && VC.mic && !VC.muted) { VC.auto = grOn(); vcMicOff(); toast(grOn() ? grL('المعلم خرج من مجموعتكم وتقفل المايك', 'The teacher left your group and the mic is off') : 'المعلم قفل المايكات') }\n"
              "  else if (VC.allow && !was && VC.auto && VC.mic && VC.muted && !(VC.blk || {})[VC.key]) { VC.auto = false; vcMicOn(); toast(grL('المعلم معكم، والمايك مفتوح', 'The teacher is here and your mic is on')) }          // he had opened it himself in this class; it only closed when the teacher left\n}\n"
              "function vcGrp() { if (!VC.ctx) return; vcPerm(); vcSync(); vcGate(); vcUI() }\n"
              "function vcSync() {                                    // pull every open microphone of my room, drop the ones that left")
    s = r1(s, "    const p = VC.pulled.get(key); if (p && p.s === x.s) continue;\n    if (p) vcDrop(key);", "    const p = VC.pulled.get(key); if (!vcHear(key)) { if (p) vcDrop(key); continue }\n    if (p && p.s === x.s) continue;\n    if (p) vcDrop(key);")
    s = r1(s, "    VC.allow = v === true; vcGate();\n    if (!VC.allow && VC.key !== 't' && VC.mic && !VC.muted) { vcMicOff(); toast('المعلم قفل المايكات') }\n    vcUI();", "    VC.vmic = v === true; vcPerm(); vcGate(); vcUI();")
    s = r1(s, "VC.base = `sessions/${code}/voice`; VC.allow = false;", "VC.base = `sessions/${code}/voice`; VC.allow = VC.vmic = VC.auto = false;")
    s = r1(s, "VC.q = Promise.resolve(); VC.blocked = false; VC.allow = false;", "VC.q = Promise.resolve(); VC.blocked = false; VC.allow = VC.vmic = VC.auto = false;")
    s = r1(s, "function vcAudible(k) { if (k === 't') return true; const x = (VC.list || {})[k]; return !!(x && x.m !== true && VC.allow && !(VC.blk || {})[k]) }", "function vcAudible(k) { if (!vcHear(k)) return false; if (k === 't') return true; const x = (VC.list || {})[k]; return !!(x && x.m !== true && vcCan(k) && !(VC.blk || {})[k]) }")
    s = r1(s, "  const pop = $('.vcpop'); if (pop) { if (isT) vcPopFill(pop); else pop.remove() }\n}", "  const pop = $('.vcpop'); if (pop) { if (isT) vcPopFill(pop); else pop.remove() }\n  if (tb) { const w = tb.querySelector('.hide-md'), g = grOn() && GR.v.to !== 'all' ? grName(GR.v.to) : ''; if (w) w.textContent = g || grL('الصوت', 'Voice') }\n  ROLE === 't' ? grDraw() : grStrip();\n}")
    s = r1(s, "'مفتوح، الكل يسمعك'}</small></button>`", "grOn() && grName(GR.v.to) ? grL('مفتوح مع ', 'On with ') + esc(grName(GR.v.to)) : 'مفتوح، الكل يسمعك'}</small></button>`\n    + (grOn() ? `<div class=\"gto\"><span>${grL('صوتي يصل إلى', 'Who hears me')}</span>${[['all', grL('الكل', 'All')], ...grIds().map(g => [g, grName(g)])].map(([k, n]) => `<button type=\"button\" data-v=\"to\" data-to=\"${k}\" class=\"${(GR.v.to || 'all') === k ? 'on' : ''}\">${esc(n)}</button>`).join('')}</div>` : '')")
    s = r1(s, "data-v=\"allow\"><b>السماح للطلاب بفتح المايك</b>", "data-v=\"allow\"><b>${grOn() ? grL('كل مجموعة تتكلم مع بعضها', 'Each group can talk together') : 'السماح للطلاب بفتح المايك'}</b>")
    s = r1(s, "  if (v === 'mic') VC.muted ? vcMicOn() : vcMicOff();\n", "  if (v === 'mic') VC.muted ? vcMicOn() : vcMicOff();\n  else if (v === 'to') grTalk(b.dataset.to, true);\n")
    s = r1(s, "p.classList.toggle('talk', talk(p.dataset.k)));", "p.classList.toggle('talk', talk(p.dataset.k)));\n  document.querySelectorAll('[data-gk]').forEach(p => p.classList.toggle('talk', talk(p.dataset.gk)));")
    s = r1(s, "/* ======================= image move / zoom (teacher) ", CODE.strip('\n') + "\n\n/* ======================= image move / zoom (teacher) ")
    i = s.index('</style>'); s = s[:i] + CSS + s[i:]
    return s

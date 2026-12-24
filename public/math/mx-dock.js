/* BoardPlus: the math toolbox menu — a real picture of every tool, search, school stage, recently used, the writing
   system (Mashriq / Maghreb / international), one tap to insert and drag-and-drop onto the board. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.dock2) return; MX.dock2 = 1;
  const $ = (s, r) => (r || document).querySelector(s), say = (m, r) => { try { toast(m, r) } catch (e) { } };
  const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* what a tool looks like, and what one tap inserts ("now" = straight onto the board, no form first) */
  const S = MX.SAMPLE = Object.assign({
    fm: { k: 'fm', s: 'x = (-b +- sqrt(b^2 - 4ac))/(2a)', z: 44 }, lib: { k: 'fm', s: 'a^2 + b^2 = c^2', z: 44 },
    vo: { k: 'vo', d: { op: '+', a: '347', b: '285' }, z: 56, now: 1 },
    nl: { k: 'nl', d: { a: 0, b: 10, pts: [{ v: 4, sv: 1 }] }, box: [560, 150], now: 1 },
    fr: { k: 'fr', d: { kind: 'pie', n: 6, k: 4 }, now: 1 }, pv: { k: 'pv', d: { num: '2345' }, now: 1 }, hund: { k: 'hund', d: { n: 7 }, now: 1 },
    area: { k: 'area', d: { a: 24, b: 36, split: 1, total: 1, fill: 1 }, now: 1 }, ft: { k: 'ft', d: { n: 60 }, now: 1 }, clock: { k: 'clock', d: { h: 10, m: 10 }, now: 1 },
    graph: { k: 'graph', d: { fns: [{ e: 'y=x^2-3', c: '#2f5bd3' }], xmin: -6, xmax: 6, ymin: -4, ymax: 4 }, box: [420, 280], now: 1, put: { d: { fns: [{ e: 'y=a*x^2+b', c: '#2f5bd3' }], par: { a: 1, b: -2 }, xmin: -10, xmax: 10, ymin: -6, ymax: 6 } } },
    bal: { k: 'bal', d: { q: { xv: 4, lx: 2, ln: 3, rx: 0, rn: 11 }, l: '2x + 3', r: '11', t: 'eq' }, now: 1 },
    uc: { k: 'uc', d: { deg: 50, special: 1, vals: 0 }, now: 1, put: { d: { deg: 60, special: 1, vals: 1 } } },
    tb: { k: 'tb', d: { r: 3, c: 4, hr: 0, hc: 1, cells: [['x', '1', '2', '3'], ['y', '4', '8', '12'], ['', '', '', '']] }, box: [420, 240] },
    sh: { k: 'sh', d: { s: 'tri-sca' } }, solid: { k: 'sh', d: { s: 'cube', r3: { x: -22, y: 32 } } }, ag: { k: 'ag', d: { deg: 60 }, now: 1 },
    seg: { k: 'seg', d: { kind: 'seg', a: 'A', b: 'B' } }, ruler: { k: 'ruler', c: '#5b4a14', d: { cm: 6 }, now: 1 }, prot: { k: 'prot', d: {}, now: 1 }, sqr: { k: 'sqr', d: { k: 'sq45' }, now: 1 },
    tf: { k: 'tf', d: { type: 'trans', a: 3, b: 2, pts: [[1, 1], [3, 1], [2, 3]] }, now: 1 },
    chart: { k: 'chart', d: { type: 'bar', rows: [['أ', 4], ['ب', 7], ['ج', 5], ['د', 9]], vals: 1 }, now: 1 },
    prob: { k: 'prob', d: { kind: 'dice', vals: ['5', '3'] }, now: 1, put: { d: { kind: 'dice', vals: ['1'] } } },
    venn: { k: 'venn', d: { n: 2, labels: ['A', 'B'], reg: { a: '1, 3', ab: '2', b: '4' } }, now: 1 },
    tree: { k: 'tree', d: { a: [['H', '1/2'], ['T', '1/2']], b: [['H', '1/2'], ['T', '1/2']], root: 'ابدأ', out: 1 } }
  }, MX.SAMPLE || {});
  /* p = primary, m = middle, s = secondary; the words are for searching */
  const INFO = Object.assign({
    fm: ['pms', 'معادلة كتابة رموز كسر أس جذر قانون'], lib: ['ms', 'قوانين مساحة محيط حجم'], calc: ['pms', 'حاسبة'], move: ['pms', 'تحريك تكبير'],
    vo: ['p', 'جمع طرح ضرب قسمة مطولة رأسي'], nl: ['pm', 'خط اعداد صحيحة عشرية قفز'], fr: ['pm', 'كسور بسط مقام جزء'], pv: ['p', 'منازل قيمة منزلية آلاف مئات'], hund: ['p', 'مئة مضاعفات اولية انماط عد'],
    area: ['pm', 'ضرب مساحة تجزئة توزيع'], ft: ['pm', 'عوامل اولية تحليل قاسم مضاعف'], clock: ['p', 'وقت زمن دقائق ساعات'], graph: ['ms', 'دالة منحنى معادلة خطية تربيعية رسم بياني'], bal: ['pms', 'ميزان معادلة حل متغير'],
    uc: ['s', 'مثلثات جيب تمام ظل دائرة وحدة'], tb: ['pms', 'جدول قيم نمط'], sh: ['pms', 'مثلث مربع مستطيل مضلع دائرة شكل'], solid: ['pms', 'مجسم مكعب هرم اسطوانة مخروط شبكة حجم'], ag: ['pm', 'زاوية حادة منفرجة قائمة'],
    seg: ['m', 'مستقيم شعاع قطعة'], ruler: ['pm', 'مسطرة طول قياس'], prot: ['pm', 'منقلة قياس زاوية'], sqr: ['pm', 'مثلث رسم'], tf: ['ms', 'انسحاب انعكاس دوران تمدد تحويل'],
    chart: ['pms', 'اعمدة احصاء بيانات تمثيل دائري'], prob: ['pms', 'نرد عملة قرص احتمال تجربة'], venn: ['ms', 'فن مجموعات تقاطع اتحاد'], tree: ['ms', 'شجرة احتمال'],
    dn: ['p', 'دينز احاد عشرات مئات مكعبات'], at: ['ms', 'جبر بلاط مقدار س'], pb: ['p', 'انماط سداسي معين تبليط'], tg: ['p', 'تانجرام'], cp: ['pms', 'احداثيات نقطة زوج مرتب مستوى']
  }, MX.INFO || {});
  MX.INFO = INFO;

  /* ---------- pictures ---------- */
  const TH = new Map(), TW = 132, THH = 84;
  function thumb(s, cv) {
    const key = JSON.stringify([s.k, s.s, s.d, MX.digits, MX.ntDef]); const hit = TH.get(key), c = cv.getContext('2d'); cv.width = TW * 2; cv.height = THH * 2;
    if (hit) { c.drawImage(hit, 0, 0); return }
    const o = Object.assign({ t: 'mx', c: '#22304f', w: 5, nt: MX.ntDef, dg: MX.digits }, s); if (!o.p && o.k !== 'fm' && o.k !== 'vo') { const z = s.box || MX.sizeOf(o); o.p = [0, 0, z[0], z[1]] } if (o.x == null) { o.x = 0; o.y = 0 }
    try { const b = MX.box(o), k = Math.min((cv.width - 12) / (b[2] - b[0]), (cv.height - 10) / (b[3] - b[1]), 3); c.save(); c.translate((cv.width - (b[2] - b[0]) * k) / 2 - b[0] * k, (cv.height - (b[3] - b[1]) * k) / 2 - b[1] * k); MX.drawNow(c, o, k); c.restore() } catch (e) { }
    const keep = document.createElement('canvas'); keep.width = cv.width; keep.height = cv.height; keep.getContext('2d').drawImage(cv, 0, 0); if (TH.size > 160) TH.clear(); TH.set(key, keep);
  }
  let q = [], qr = 0;
  const pump = () => { qr = 0; const t0 = performance.now(); while (q.length && performance.now() - t0 < 9) { const [s, cv] = q.shift(); if (cv.isConnected) thumb(s, cv) } if (q.length) qr = requestAnimationFrame(pump) };
  const later = (s, cv) => { q.push([s, cv]); if (!qr) qr = requestAnimationFrame(pump) };

  /* ---------- inserting ---------- */
  const SHAPES = [['tri-sca', 'مثلث'], ['tri-right', 'قائم الزاوية'], ['tri-iso', 'متساوي الساقين'], ['tri-eq', 'متساوي الأضلاع'], ['sq', 'مربع'], ['rect', 'مستطيل'], ['par', 'متوازي أضلاع'], ['rho', 'معين'], ['trap', 'شبه منحرف'], ['kite', 'طائرة ورقية'], ['pent', 'خماسي'], ['hex', 'سداسي'], ['hept', 'سباعي'], ['oct', 'ثماني'], ['circ', 'دائرة'], ['semi', 'نصف دائرة'], ['sector', 'قطاع دائري']];
  const SOLIDS = [['cube', 'مكعب'], ['cuboid', 'متوازي مستطيلات'], ['tprism', 'منشور ثلاثي'], ['pyr', 'هرم رباعي'], ['cyl', 'أسطوانة'], ['cone', 'مخروط'], ['sph', 'كرة']];
  const shObj = s => SOLIDS.some(x => x[0] === s) ? { k: 'sh', d: { s, r3: { x: -22, y: 32 } } } : { k: 'sh', d: { s } };
  const clone = o => JSON.parse(JSON.stringify(o));
  const PAGES = { sh: ['أشكال هندسية', SHAPES], solid: ['مجسمات', SOLIDS] };
  function used(k) { const r = [k].concat(LS.get('mx_rec', []).filter(x => x !== k)).slice(0, 6); LS.set('mx_rec', r) }
  function put(k, at) {
    used(k.split(':')[0]);
    if (k.startsWith('sh:')) return MX.insert(shObj(k.slice(3)), at ? { at } : undefined);
    const s = S[k];
    if (s && s.now) { const o = clone(s); delete o.now; delete o.box; const pu = o.put; delete o.put; return MX.insert(Object.assign(o, pu || {}), at ? { at } : undefined) }
    if (at) { const ins = MX.insert; MX.insert = (o, op) => { MX.insert = ins; return ins(o, Object.assign({ at }, op)) }; try { return MX.run(k) } finally { setTimeout(() => { MX.insert = ins }, 0) } }
    return MX.run(k);
  }
  MX.putTool = put;

  /* ---------- the menu ---------- */
  let el = null, who = 't', stage = LS.get('mx_stage', 'all');
  const outside = e => { if (el && !el.contains(e.target) && !e.target.closest('[data-mxbtn]')) close() };
  const onKey = e => { if (e.key === 'Escape') close() };
  function close() { if (!el) return; el.remove(); el = null; q = []; document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', onKey) }
  MX.closeDock = close;
  const SYS = [['ma', 'المشرق', 'ar', 'ar', '١٢٣ · س ص'], ['mg', 'المغرب العربي', 'fr', 'en', '1,5 · x y'], ['in', 'دولي', 'en', 'en', '1.5 · x y']];
  const sysNow = () => (SYS.find(x => x[2] === MX.digits && x[3] === MX.ntDef) || [])[0];
  const tile = ([k, , n, d, c]) => `<button type="button" class="mxt" data-tile="${k}" style="--c:${c}" title="${esc(d)}">${S[k] ? `<canvas data-th="${k}"></canvas>` : `<i>${(MX.TILES.find(t => t[0] === k) || [])[1]}</i>`}<span>${n}</span></button>`;
  const norm = t => String(t).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْ]/g, '').toLowerCase();
  function list(query) {
    const T = MX.TILES.filter(t => !((t[0] === 'calc' || t[0] === 'cas') && who === 's')), by = k => T.find(t => t[0] === k), okS = k => stage === 'all' || !INFO[k] || INFO[k][0].includes(stage);
    if (query) { const w = norm(query).split(/\s+/).filter(Boolean).map(x => x.replace(/^ال/, '')), L = T.filter(t => { const h = norm(t[2] + ' ' + t[3] + ' ' + ((INFO[t[0]] || [])[1] || '')); return w.every(x => h.includes(x)) }); return L.length ? `<div class="mxg2">${L.map(tile).join('')}</div>` : '<p class="mxnone">لا توجد أداة بهذا الاسم — جرّب كلمة أخرى مثل: كسر، زاوية، احتمال</p>' }
    const rec = LS.get('mx_rec', []).map(by).filter(Boolean);
    return `<button type="button" class="mxchb" data-tasks><b>🎯 تحديات بتصحيح تلقائي</b><span>${who === 't' ? 'أسئلة يحلّها الطلاب بالأدوات — أرسلها للفصل وتابع النتائج مباشرة' : 'تدرّب بأسئلة تحلّها بتحريك الأداة'}</span></button>` + (rec.length ? `<div class="mxcat">المستخدمة مؤخرًا</div><div class="mxg2 rec">${rec.map(tile).join('')}</div>` : '')
      + MX.CATS.map(([t, ks]) => { const L = ks.filter(okS).map(by).filter(Boolean); return L.length ? `<div class="mxcat">${t}</div><div class="mxg2">${L.map(tile).join('')}</div>` : '' }).join('');
  }
  function fill(query) { const b = $('.mxdb', el); b.innerHTML = list(query); b.scrollTop = 0; b.querySelectorAll('canvas[data-th]').forEach(cv => later(S[cv.dataset.th], cv)) }
  function page(k) {
    const [t, L] = PAGES[k], b = $('.mxdb', el);
    b.innerHTML = `<div class="mxcat"><button type="button" class="mxback" data-back>→ رجوع</button>${t}</div><div class="mxg2">${L.map(([s, n]) => `<button type="button" class="mxt" data-tile="sh:${s}" style="--c:#1f9d55"><canvas data-sh="${s}"></canvas><span>${n}</span></button>`).join('')}</div>`;
    b.scrollTop = 0; b.querySelectorAll('canvas[data-sh]').forEach(cv => later(shObj(cv.dataset.sh), cv));
  }
  function head() {
    const cur = sysNow();
    return `<div class="mxdh2"><b>أدوات الرياضيات</b><input type="search" class="mxq" placeholder="ابحث: كسر، زاوية، احتمال…" aria-label="بحث في الأدوات"><button type="button" class="mxx" data-x title="إغلاق">✕</button></div>
      <div class="mxsys" title="شكل الأرقام والرموز في الأدوات الجديدة">${SYS.map(([id, n, , , ex]) => `<button type="button" data-sys="${id}" class="${id === cur ? 'on' : ''}"><b>${n}</b><small dir="${id === 'ma' ? 'rtl' : 'ltr'}">${ex}</small></button>`).join('')}<button type="button" data-dr class="dir ${MX.dirDef === 'rtl' ? 'on' : ''}" title="خط الأعداد والجداول ولوحة المئة تبدأ من اليمين"><b>من اليمين</b><small>${MX.dirDef === 'rtl' ? 'مفعّل' : 'متوقف'}</small></button></div>
      <div class="mxst">${[['all', 'كل المراحل'], ['p', 'ابتدائي'], ['m', 'متوسط / إعدادي'], ['s', 'ثانوي']].map(([k, n]) => `<button type="button" data-st="${k}" class="${stage === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  }
  MX.openDock = function (btn, w) {
    if (el) { close(); return } if (MX.endManip) MX.endManip(); if (MX.liveClose) MX.liveClose();
    const c = MX.ctxFor(w); if (!c || !c.board || !c.board.map) { say('افتح حصة أولًا', true); return } MX.cur = c; who = w; btn.setAttribute('data-mxbtn', '1');
    el = document.createElement('div'); el.className = 'mxdock2'; el.dir = 'rtl'; el.innerHTML = `<div class="mxdt">${head()}</div><div class="mxdb"></div>`; document.body.appendChild(el);
    const r = btn.getBoundingClientRect(), W0 = Math.min(720, innerWidth - 16);
    if (innerWidth < 640) el.classList.add('sheet');
    else { el.style.width = W0 + 'px'; el.style.left = Math.max(8, Math.min(innerWidth - W0 - 8, r.left + r.width / 2 - W0 / 2)) + 'px'; const up = r.top > innerHeight - r.bottom; if (up) el.style.bottom = innerHeight - r.top + 10 + 'px'; else el.style.top = r.bottom + 10 + 'px'; el.style.maxHeight = Math.max(320, (up ? r.top : innerHeight - r.bottom) - 22) + 'px' }
    fill('');
    el.addEventListener('input', e => { if (e.target.matches('.mxq')) fill(e.target.value.trim()) });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.mxq')) { const f = $('.mxt', $('.mxdb', el)); if (f) f.click() } });
    el.addEventListener('click', e => {
      if (e.target.closest('[data-x]')) return close();
      const s = e.target.closest('[data-sys]'); if (s) { const x = SYS.find(y => y[0] === s.dataset.sys); MX.setDigits(x[2]); MX.setNt(x[3]); $('.mxdt', el).innerHTML = head(); fill(''); try { MX.cur.board.mark() } catch (er) { } return }
      if (e.target.closest('[data-dr]')) { MX.setDir(MX.dirDef === 'rtl' ? 'ltr' : 'rtl'); $('.mxdt', el).innerHTML = head(); fill(''); return }
      const st = e.target.closest('[data-st]'); if (st) { stage = st.dataset.st; LS.set('mx_stage', stage); el.querySelectorAll('[data-st]').forEach(b => b.classList.toggle('on', b === st)); fill(''); return }
      if (e.target.closest('[data-back]')) return fill('');
      if (e.target.closest('[data-tasks]')) { const w = who; close(); return MX.openTasks(w) }
      const t = e.target.closest('[data-tile]'); if (!t || t.dataset.dragged) return; const k = t.dataset.tile; if (PAGES[k]) return page(k); close(); put(k);
    });
    el.addEventListener('pointerdown', startDrag);
    setTimeout(() => document.addEventListener('pointerdown', outside, true), 0); document.addEventListener('keydown', onKey);
    if (innerWidth >= 900 && matchMedia('(hover:hover)').matches) setTimeout(() => { const i = el && $('.mxq', el); if (i) i.focus({ preventScroll: true }) }, 60);
  };

  /* drag a tool from the menu and drop it where you want it (mouse and pen at once, finger after a short hold) */
  function startDrag(e) {
    const t = e.target.closest('[data-tile]'); if (!t || e.button > 0 || PAGES[t.dataset.tile] || t.dataset.tile === 'move' || t.dataset.tile === 'calc') return;
    const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch'; let g = null, armed = !touch, hold = touch ? setTimeout(() => { armed = true; make(x0, y0); if (navigator.vibrate) navigator.vibrate(12) }, 260) : 0;
    const make = (x, y) => { if (g) return; const cv = t.querySelector('canvas'); g = document.createElement('div'); g.className = 'mxghost'; if (cv) { const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; k.getContext('2d').drawImage(cv, 0, 0); g.appendChild(k) } else g.textContent = t.innerText; document.body.appendChild(g); t.dataset.dragged = '1'; el.classList.add('dim'); at(x, y) };
    const at = (x, y) => { g.style.transform = `translate(${x - 90}px,${y - 60}px)` };
    const mv = ev => { if (ev.pointerId !== e.pointerId) return; if (!armed) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 9) end(); return } if (!g) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; make(ev.clientX, ev.clientY) } at(ev.clientX, ev.clientY); ev.preventDefault() };
    const stopT = ev => { if (g) ev.preventDefault() };
    const end = () => { clearTimeout(hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', end); document.removeEventListener('touchmove', stopT); if (g) g.remove(); if (el) el.classList.remove('dim'); setTimeout(() => { delete t.dataset.dragged }, 60) };
    const up = ev => { if (ev.pointerId !== e.pointerId) return; const had = !!g; end(); if (!had || !MX.cur) return; const r = MX.cur.board.host.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return; const p = [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H], k = t.dataset.tile; close(); put(k, p) };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', end); document.addEventListener('touchmove', stopT, { passive: false });
  }

  const css = document.createElement('style');
  css.textContent = `
  .mxdock2{position:fixed;z-index:90;background:#fff;border:1px solid #e3e7f1;border-radius:22px;box-shadow:0 24px 70px -16px rgba(23,33,59,.5);display:flex;flex-direction:column;overflow:hidden;font-family:inherit;color:#17213b;transition:opacity .15s}
  .mxdock2.dim{opacity:.12;pointer-events:none}
  .mxdt{padding:12px 14px 8px;border-bottom:1px solid #eef1f7;display:flex;flex-direction:column;gap:9px}
  .mxdh2{display:flex;align-items:center;gap:10px}.mxdh2 b{font-size:17px;white-space:nowrap}.mxq{flex:1;min-width:0;border:1.5px solid #dfe5ef;border-radius:12px;padding:8px 12px;font:inherit;font-size:15px;background:#f7f9fd}.mxq:focus{outline:0;border-color:#7b3fc4;background:#fff}
  .mxsys{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.mxsys button{border:1.5px solid #e3e7f1;border-radius:12px;background:#fff;padding:5px 4px;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;color:#3b4763}.mxsys button b{font-size:13.5px}.mxsys button small{font-size:12px;color:#7a859c}
  .mxsys button.on{border-color:#7b3fc4;background:#f4eefc;color:#5a2ea6}.mxsys button.dir{border-style:dashed}
  .mxst{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.mxst button{border:0;border-radius:999px;background:#f1f3f9;padding:5px 13px;font:inherit;font-size:13px;font-weight:700;color:#56617a;white-space:nowrap;cursor:pointer}.mxst button.on{background:#17213b;color:#fff}
  .mxdb{overflow:auto;padding:4px 14px 14px;flex:1;overscroll-behavior:contain}
  .mxdb .mxcat{margin:12px 2px 7px}.mxback{border:0;background:#f1f3f9;border-radius:9px;padding:4px 10px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
  .mxchb{width:100%;border:0;border-radius:16px;background:linear-gradient(90deg,#7b3fc4,#4f6ff0);color:#fff;font:inherit;padding:11px 16px;margin-top:10px;display:flex;flex-direction:column;align-items:flex-start;gap:1px;cursor:pointer;text-align:start}.mxchb b{font-size:16px}.mxchb span{font-size:13px;opacity:.92}
  .mxg2{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}.mxg2.rec{grid-template-columns:repeat(6,1fr)}
  .mxt{border:1.5px solid #e6eaf3;border-radius:14px;background:#fff;padding:6px 5px 7px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:grab;font:inherit;transition:transform .12s,border-color .12s,box-shadow .12s;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .mxt:hover{border-color:var(--c);box-shadow:0 8px 18px -12px var(--c);transform:translateY(-2px)}.mxt:active{transform:scale(.97)}
  .mxt canvas{width:100%;aspect-ratio:132/84;border-radius:9px;background:#fbfcff;pointer-events:none}.mxt i{font-style:normal;width:100%;aspect-ratio:132/84;border-radius:9px;display:grid;place-items:center;font-size:27px;color:var(--c);background:#f7f8fc}
  .mxt span{font-size:13px;font-weight:700;line-height:1.25;text-align:center;color:#17213b}
  .mxnone{padding:26px 10px;text-align:center;color:#6b7894}
  .mxghost{position:fixed;left:0;top:0;z-index:99999;width:180px;padding:8px;background:#fff;border-radius:14px;box-shadow:0 18px 40px -10px rgba(23,33,59,.5);pointer-events:none;opacity:.93}.mxghost canvas{width:100%;display:block}
  .mxdock2.sheet{left:0;right:0;bottom:0;max-height:82vh;border-radius:22px 22px 0 0;padding-bottom:env(safe-area-inset-bottom)}
  .mxdock2.sheet .mxg2,.mxdock2.sheet .mxg2.rec{grid-template-columns:repeat(3,1fr)}.mxdock2.sheet .mxsys button b{font-size:12.5px}.mxdock2.sheet .mxsys button small{font-size:11px}
  @media (prefers-reduced-motion:reduce){.mxt,.mxdock2{transition:none}}
  `;
  document.head.appendChild(css);
})(window);

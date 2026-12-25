/* BoardPlus: the math menu — opens from the π button: the branches on the right, a real picture of every tool beside them.
   One tap puts the tool on the board; or drag it to where you want it. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.dock2) return; MX.dock2 = 1;
  const $ = (s, r) => (r || document).querySelector(s), say = (m, r) => { try { toast(m, r) } catch (e) { } }, LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
  const ar = () => MX.ntDef === 'ar', J = o => JSON.parse(JSON.stringify(o)), solid = s => MX.SOLIDS.some(x => x[0] === s), shObj = s => solid(s) ? { k: 'sh', d: { s, r3: { x: 22, y: 32 } } } : { k: 'sh', d: { s } };

  /* make = what a tap puts on the board, pic = its picture in the menu (when it is not the same) */
  const S = Object.assign(MX.SAMPLE || {}, {
    fm: { make: () => ({ k: 'fm', s: '', z: 64 }), pic: () => ({ k: 'fm', s: 'x = (-b +- sqrt(b^2 - 4ac))/(2a)', z: 44 }) }, lib: { pic: () => ({ k: 'fm', s: ar() ? '"المساحة" = pi r^2' : 'A = pi r^2', z: 44 }) }, calc: {},
    tb: { make: () => ({ k: 'tb', d: { r: 3, c: 4, hr: 1, hc: 0, cells: [] } }), pic: () => ({ k: 'tb', d: { r: 3, c: 3, cells: [['x', 'y', 'z'], ['1', '4', '7'], ['2', '5', '8']] }, box: [360, 220] }) },
    vo: { make: () => ({ k: 'vo', d: { op: '+', a: '347', b: '285', rv: 0 }, z: 72 }), pic: () => ({ k: 'vo', d: { op: '+', a: '347', b: '285' }, z: 56 }) },
    pv: { make: () => ({ k: 'pv', d: { num: '4352', wd: 1 } }), pic: () => ({ k: 'pv', d: { num: '435' } }) }, hund: { make: () => ({ k: 'hund', d: { n: 0 } }), pic: () => ({ k: 'hund', d: { n: 7 } }) }, mul: { make: () => ({ k: 'hund', d: { kind: 'mul', n: 10 } }), pic: () => ({ k: 'hund', d: { kind: 'mul', n: 6, hl: 4 } }) },
    nl: { make: () => ({ k: 'nl', d: { a: 0, b: 10 } }), pic: () => ({ k: 'nl', d: { a: 0, b: 5, pts: [{ v: 3, sv: 1 }] }, box: [420, 150] }) }, nlf: { make: () => ({ k: 'nl', d: { mode: 'frac', den: 4, a: 0, b: 2 } }), pic: () => ({ k: 'nl', d: { mode: 'frac', den: 4, a: 0, b: 1 }, box: [420, 150] }) },
    area: { make: () => ({ k: 'area', d: { a: 24, b: 13 } }) }, ft: { make: () => ({ k: 'ft', d: { n: 60 } }) },
    fr: { make: () => ({ k: 'fr', c: '#2f5bd3', d: { kind: 'pie', n: 4, k: 3 } }) }, frw: { make: () => ({ k: 'fr', c: '#2f5bd3', d: { kind: 'wall' } }) },
    bal: { make: () => ({ k: 'bal', d: { q: { xv: 4, lx: 2, ln: 3, rx: 0, rn: 11 }, l: '2x + 3', r: '11', t: 'eq' } }) },
    graph: { make: () => ({ k: 'graph', d: { fns: [{ e: 'y=x+2', c: '#2f5bd3' }], xmin: -8, xmax: 8, ymin: -6, ymax: 6 } }), pic: () => ({ k: 'graph', d: { fns: [{ e: 'y=x^2-3', c: '#2f5bd3' }], xmin: -6, xmax: 6, ymin: -4, ymax: 4, leg: 0 }, box: [420, 280] }) },
    uc: { make: () => ({ k: 'uc', d: { deg: 60, special: 1, vals: 1 } }), pic: () => ({ k: 'uc', d: { deg: 50, special: 0, vals: 0 } }) },
    sh: { make: () => shObj('tri-sca') }, solid: { make: () => shObj('cube') }, ag: { make: () => ({ k: 'ag', d: { deg: 60 } }) }, seg: { make: () => ({ k: 'seg', d: { kind: 'seg', a: 'A', b: 'B' } }) }, tf: { make: () => ({ k: 'tf', d: { type: 'refy', a: 3, b: 2, pts: [[1, 1], [4, 1], [3, 3]] } }) },
    ruler: { make: () => ({ k: 'ruler', c: '#5b4a14', d: { cm: 15 } }), pic: () => ({ k: 'ruler', c: '#5b4a14', d: { cm: 5 } }) }, prot: { make: () => ({ k: 'prot', d: {} }) }, sqr: { make: () => ({ k: 'sqr', d: { k: 'sq45' } }) }, clock: { make: () => ({ k: 'clock', d: { h: 10, m: 10 } }) },
    chart: { make: () => ({ k: 'chart', d: { type: 'bar', rows: [['الأحد', 4], ['الاثنين', 7], ['الثلاثاء', 5], ['الأربعاء', 9]], vals: 1 } }), pic: () => ({ k: 'chart', d: { type: 'bar', rows: [['أ', 4], ['ب', 7], ['ج', 5], ['د', 9]], vals: 0 } }) }, pie: { make: () => ({ k: 'chart', d: { type: 'pie', rows: [['كرة القدم', 12], ['السباحة', 6], ['الجري', 4]] } }), pic: () => ({ k: 'chart', d: { type: 'pie', rows: [['أ', 12], ['ب', 6], ['ج', 4]] } }) },
    dice: { make: () => ({ k: 'prob', d: { kind: 'dice', vals: ['3', '5'] } }) }, coin: { make: () => ({ k: 'prob', d: { kind: 'coin', vals: ['شعار'] } }), pic: () => ({ k: 'prob', d: { kind: 'coin', vals: ['شعار', 'كتابة'] } }) }, spin: { make: () => ({ k: 'prob', d: { kind: 'spin', vals: ['1', '2', '3', '4', '5', '6'], at: 40 } }) },
    tree: { make: () => ({ k: 'tree', d: { a: [['شعار', '1/2'], ['كتابة', '1/2']], b: [['شعار', '1/2'], ['كتابة', '1/2']], out: 1 } }) }, venn: { make: () => ({ k: 'venn', d: { n: 2, labels: ['A', 'B'], reg: {} } }), pic: () => ({ k: 'venn', d: { n: 2, labels: ['A', 'B'], reg: { a: '1, 3', ab: '2', b: '4' } } }) }
  });
  MX.SAMPLE = S;
  /* the branches; "page" tiles open a second list inside the same menu */
  const BR = MX.BRANCHES = [
    ['num', '١٢٣', 'الأعداد والعمليات', [['pv', 'القيمة المنزلية'], ['dn', 'قطع دينز'], ['vo', 'الجمع والضرب رأسيًا'], ['area', 'نموذج الضرب'], ['mul', 'جدول الضرب'], ['hund', 'لوحة المئة'], ['nl', 'خط الأعداد'], ['ct', 'الموجب والسالب'], ['rd', 'قضبان الأعداد'], ['ft', 'العوامل الأولية']]],
    ['frac', '½', 'الكسور', [['fr', 'نموذج الكسر'], ['fb', 'قطع الكسور'], ['fc', 'دائرة الكسور'], ['frw', 'جدار الكسور'], ['nlf', 'كسور على خط الأعداد']]],
    ['alg', 'س', 'الجبر والمعادلات', [['bal', 'ميزان المعادلة'], ['cas', 'حل بالخطوات'], ['fmach', 'آلة الدالة'], ['ftab', 'جدول الدالة'], ['at', 'القطع الجبرية']]],
    ['fun', '⌒', 'الدوال والتمثيل', [['graph', 'رسم الدوال'], ['cp', 'المستوى الإحداثي'], ['uc', 'دائرة الوحدة'], ['g3f', 'دوال ثلاثية الأبعاد']]],
    ['geo', '△', 'الهندسة', [['sh', 'أشكال هندسية', 1], ['solid', 'مجسمات', 1], ['geo', 'ارسم وحرّك'], ['thm', 'نظريات تتحرك', 1], ['seg', 'مستقيم وشعاع'], ['ag', 'زاوية'], ['tf', 'تحويلات هندسية'], ['g3', 'مكعبات وحجم'], ['g3s', 'مقاطع المجسمات'], ['pb', 'أشكال الأنماط'], ['tg', 'تانجرام'], ['gi', 'زخرفة إسلامية']]],
    ['mes', 'rul', 'القياس', [['ruler', 'مسطرة'], ['prot', 'منقلة'], ['sqr', 'مثلث الرسم'], ['clock', 'ساعة'], ['mn', 'نقود']]],
    ['sta', '▥', 'الإحصاء والاحتمال', [['chart', 'أعمدة بيانية'], ['pie', 'قطاعات دائرية'], ['dice', 'حجر النرد'], ['coin', 'عملة معدنية'], ['spin', 'القرص الدوّار'], ['tree', 'شجرة الاحتمال'], ['venn', 'أشكال فن']]],
    ['wri', 'ƒ', 'الكتابة والجداول', [['fm', 'اكتب معادلة'], ['lib', 'قوانين جاهزة', 1], ['tb', 'جدول'], ['calc', 'آلة حاسبة']]]
  ];
  const HIDE = { s: new Set(['cas', 'calc']) }, toolsOf = b => b[3].filter(t => !(HIDE[who] && HIDE[who].has(t[0])));

  /* ---------- pictures ---------- */
  const TH = new Map(), CW = 300, CH = 184;
  function thumb(s, cv, key) {
    key += MX.digits + MX.ntDef; const hit = TH.get(key), c = cv.getContext('2d'); cv.width = CW; cv.height = CH; if (hit) return c.drawImage(hit, 0, 0);
    try {
      const o = Object.assign({ t: 'mx', c: '#22304f', w: 5, nt: MX.ntDef, dg: MX.digits, dir: ar() ? 'rtl' : 'ltr' }, s.pic ? s.pic() : s.make()); if (o.k === 'nl') o.dir = 'ltr'; if (!o.p && o.k !== 'fm' && o.k !== 'vo') { const z = o.box || MX.sizeOf(o); o.p = [0, 0, z[0], z[1]] } if (o.x == null) { o.x = 0; o.y = 0 }
      const b = o.k === 'geo' ? crop(o) : MX.box(o), k = Math.min((CW - 22) / (b[2] - b[0]), (CH - 22) / (b[3] - b[1]), 2.4); c.save(); c.translate((CW - (b[2] - b[0]) * k) / 2 - b[0] * k, (CH - (b[3] - b[1]) * k) / 2 - b[1] * k); MX.drawNow(c, o, k); c.restore();
    } catch (e) { console.warn('mx menu', key, e) }
    const keep = document.createElement('canvas'); keep.width = CW; keep.height = CH; keep.getContext('2d').drawImage(cv, 0, 0); if (TH.size > 160) TH.clear(); TH.set(key, keep);
  }
  /* a drawing fills its picture: only the part that holds points */
  function crop(o) { const V = MX.GEO.solve(o.d.ob), X = [], Y = []; V.forEach(v => { if (!v) return; if (v.k === 'p') { X.push(v.x); Y.push(v.y) } if (v.k === 'c') { X.push(v.x - v.r, v.x + v.r); Y.push(v.y - v.r, v.y + v.r) } }); const a = Math.max(0, Math.min(...X) - 44), b = Math.max(0, Math.min(...Y) - 44); return [o.p[0] + a, o.p[1] + b, o.p[0] + Math.min(o.p[2] - o.p[0], Math.max(...X) + 44), o.p[1] + Math.min(o.p[3] - o.p[1], Math.max(...Y) + 44)] }
  let q = [], qr = 0; const pump = () => { qr = 0; const t0 = performance.now(); while (q.length && performance.now() - t0 < 10) { const [s, cv, k] = q.shift(); if (cv.isConnected) thumb(s, cv, k) } if (q.length) qr = requestAnimationFrame(pump) }, later = (s, cv, k) => { q.push([s, cv, k]); if (!qr) qr = requestAnimationFrame(pump) };

  /* ---------- putting a tool on the board ---------- */
  function build(k) { if (k.startsWith('sh:')) return shObj(k.slice(3)); if (k.startsWith('th:')) return MX.GEO.make(k.slice(3)); if (k.startsWith('law:')) { const [i, j] = k.slice(4).split('.'), x = MX.LAWS[i][1][j]; return { k: 'fm', s: ar() && x[2] ? x[2] : x[1], z: 60, q: 1 } } const s = S[k]; return s && s.make ? J(s.make()) : null }
  MX.putTool = function (k, at) { if (k === 'calc') return MX.calculator && MX.calculator(); const o = build(k); if (!o) return null; const quiet = o.q; delete o.q; delete o.box; return MX.insert(o, { at: at || null, quiet }) };

  /* ---------- the menu ---------- */
  let el = null, who = 't', cur = LS.get('mx_br', 'num');
  const outside = e => { if (el && !el.contains(e.target) && !e.target.closest('[data-mxbtn]')) close() }, onKey = e => { if (e.key === 'Escape') close() };
  function close() { if (!el) return; el.remove(); el = null; q = []; document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', onKey) }
  MX.closeDock = close; setInterval(() => { if (el && MX.cur && MX.cur.board && MX.cur.board.locked) close() }, 700);
  const tile = (k, n, page) => `<button type="button" class="mxt" data-tile="${k}"${page ? ' data-page' : ''}>${k === 'calc' ? '<i>＝</i>' : `<canvas data-th="${k}"></canvas>`}<span>${n}</span></button>`;
  function draw() { el.querySelectorAll('canvas[data-th]').forEach(cv => { const k = cv.dataset.th; later(k.includes(':') ? { make: () => build(k) } : S[k], cv, k) }) }
  function branch(id) { cur = id; LS.set('mx_br', id); const b = BR.find(x => x[0] === id) || BR[0]; $('.mxg', el).innerHTML = toolsOf(b).map(t => tile(t[0], t[1], t[2])).join(''); $('.mxg', el).scrollTop = 0; el.querySelectorAll('[data-br]').forEach(x => { const on = x.dataset.br === b[0]; x.classList.toggle('on', on); if (on && el.classList.contains('sheet')) x.scrollIntoView({ block: 'nearest', inline: 'center' }) }); draw() }
  function page(k) {
    const back = t => `<div class="mxbk"><button type="button" data-back>→</button><b>${t}</b></div>`; let h;
    if (k === 'sh') h = back('أشكال هندسية') + MX.SHAPES.map(([s, n]) => tile('sh:' + s, n)).join(''); else if (k === 'solid') h = back('مجسمات') + MX.SOLIDS.map(x => tile('sh:' + x[0], x[1])).join('');
    else if (k === 'thm') h = back('نظريات تتحرك') + MX.GEO.RGRP.map(([t, L]) => `<div class="mxgh">${t}</div>` + L.map(x => tile('th:' + x, MX.GEO.READY[x][0])).join('')).join('');
    else h = back('قوانين جاهزة') + MX.LAWS.map(([t, L], i) => `<div class="mxgh">${t}</div>` + L.map((x, j) => tile(`law:${i}.${j}`, x[0])).join('')).join('');
    $('.mxg', el).innerHTML = h; $('.mxg', el).scrollTop = 0; draw();
  }
  MX.openDock = function (btn, w) {
    if (el) return close(); if (MX.hand) MX.hand.drop(); const c = MX.ctxFor(w); if (!c || !c.board || !c.board.map) return say('افتح حصة أولًا', true); MX.cur = c; who = w; btn.setAttribute('data-mxbtn', '1');
    el = document.createElement('div'); el.className = 'mxmenu'; el.dir = 'rtl';
    el.innerHTML = `<div class="mxbr">${BR.filter(b => toolsOf(b).length).map(b => `<button type="button" data-br="${b[0]}"><i>${MX.icoOf(b[1])}</i><span>${b[2]}</span></button>`).join('')}<div class="mxsw" title="شكل الأرقام والرموز في الأدوات"><button type="button" data-sw="ar" class="${ar() ? 'on' : ''}">١٢٣ س ص</button><button type="button" data-sw="en" class="${ar() ? '' : 'on'}">123 x y</button></div></div><div class="mxg"></div>`;
    document.body.appendChild(el); const r = btn.getBoundingClientRect(), W0 = Math.min(820, innerWidth - 16);
    if (innerWidth < 700) el.classList.add('sheet'); else { const up = r.top > innerHeight - r.bottom, room = (up ? r.top : innerHeight - r.bottom) - 20, side = room < 380; el.style.width = W0 + 'px'; el.style.height = Math.min(520, side ? innerHeight - 24 : room) + 'px'; el.style.left = Math.max(8, Math.min(innerWidth - W0 - 8, side ? (r.left > innerWidth / 2 ? r.left - W0 - 10 : r.right + 10) : r.left + r.width / 2 - W0 / 2)) + 'px'; if (side) el.style.top = Math.max(12, Math.min(innerHeight - 12 - Math.min(520, innerHeight - 24), r.top + r.height / 2 - 260)) + 'px'; else if (up) el.style.bottom = innerHeight - r.top + 10 + 'px'; else el.style.top = r.bottom + 10 + 'px' }
    { const h = c.board.host.getBoundingClientRect(), x = parseFloat(el.style.left); if (!el.classList.contains('sheet') && h.width > W0) el.style.left = Math.max(h.left + 6, Math.min(h.right - W0 - 6, x)) + 'px' }          // over the board, not over the students
    branch(BR.some(b => b[0] === cur) ? cur : 'num');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-br]'); if (b) return branch(b.dataset.br); if (e.target.closest('[data-back]')) return branch(cur);
      const s = e.target.closest('[data-sw]'); if (s) { MX.setDigits(s.dataset.sw); MX.setNt(s.dataset.sw); el.querySelectorAll('[data-sw]').forEach(x => x.classList.toggle('on', x === s)); return branch(cur) }
      const t = e.target.closest('[data-tile]'); if (!t || t.dataset.dragged) return; const k = t.dataset.tile; if (t.dataset.page != null) return page(k); close(); MX.putTool(k);
    });
    el.addEventListener('pointerdown', startDrag); setTimeout(() => document.addEventListener('pointerdown', outside, true), 0); document.addEventListener('keydown', onKey);
  };

  /* drag a tool from the menu to its place (mouse and pen at once, finger after a short hold) */
  function startDrag(e) {
    const t = e.target.closest('[data-tile]'); if (!t || e.button > 0 || t.dataset.page != null || t.dataset.tile === 'calc') return;
    const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch'; let g = null, armed = !touch, hold = touch ? setTimeout(() => { armed = true; make(x0, y0); if (navigator.vibrate) navigator.vibrate(12) }, 260) : 0;
    const make = (x, y) => { if (g) return; const cv = t.querySelector('canvas'); g = document.createElement('div'); g.className = 'mxghost'; const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; k.getContext('2d').drawImage(cv, 0, 0); g.appendChild(k); document.body.appendChild(g); t.dataset.dragged = '1'; el.classList.add('dim'); at(x, y) };
    const at = (x, y) => { g.style.transform = `translate3d(${x - 95}px,${y - 60}px,0)` };
    const mv = ev => { if (ev.pointerId !== e.pointerId) return; if (!armed) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 9) end(); return } if (!g) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; make(ev.clientX, ev.clientY) } at(ev.clientX, ev.clientY); ev.preventDefault() };
    const stopT = ev => { if (g) ev.preventDefault() }, end = () => { clearTimeout(hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', end); document.removeEventListener('touchmove', stopT); if (g) g.remove(); if (el) el.classList.remove('dim'); setTimeout(() => { delete t.dataset.dragged }, 60) };
    const up = ev => { if (ev.pointerId !== e.pointerId) return; const had = !!g; end(); if (!had || !MX.cur) return; const r = MX.cur.board.host.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return; const k = t.dataset.tile; close(); MX.putTool(k, [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H]) };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', end); document.addEventListener('touchmove', stopT, { passive: false });
  }

  const css = document.createElement('style'); css.textContent = `
  .mxmenu{position:fixed;z-index:9100;background:#fff;border:1px solid #e6e3f3;border-radius:22px;box-shadow:0 24px 70px -18px rgba(44,32,110,.5);display:flex;overflow:hidden;font-family:inherit;color:#17213b;transition:opacity .14s;animation:mxpop .14s ease-out}.mxmenu.dim{opacity:.1;pointer-events:none}
  .mxbr{flex:0 0 206px;background:#f7f5fd;padding:10px;display:flex;flex-direction:column;gap:2px;overflow:auto;scrollbar-width:none}.mxbr>button{border:0;background:transparent;border-radius:13px;display:flex;align-items:center;gap:10px;padding:8px 9px;font:inherit;font-size:15px;font-weight:700;color:#3c4660;cursor:pointer;text-align:start;white-space:normal;line-height:1.2}.mxmenu.sheet .mxbr>button{white-space:nowrap}
  .mxbr>button i{font-style:normal;flex:0 0 36px;height:36px;border-radius:11px;background:#fff;color:#6b4ee6;display:grid;place-items:center;font-size:17px;font-weight:800;box-shadow:0 1px 3px rgba(60,40,140,.12)}.mxbr i em{font-style:normal}.mxbr i svg{width:21px;height:21px}.mxbr>button:hover{background:#ece8fb}.mxbr>button.on{background:#6b4ee6;color:#fff}
  .mxsw{margin-top:auto;display:flex;background:#eae5fa;border-radius:11px;padding:3px;gap:2px}.mxsw button{flex:1;border:0;background:transparent;border-radius:9px;padding:6px 2px;font:inherit;font-size:13px;font-weight:700;color:#6a6390;cursor:pointer;white-space:nowrap}.mxsw button.on{background:#fff;color:#5636d8;box-shadow:0 1px 4px rgba(50,40,110,.18)}
  .mxg{flex:1;min-width:0;overflow:auto;padding:14px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-content:start;overscroll-behavior:contain}
  .mxt{border:0;background:transparent;border-radius:16px;padding:0 0 6px;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:grab;font:inherit;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.mxt canvas,.mxt i{width:100%;aspect-ratio:300/184;border-radius:14px;background:#f8f8fc;pointer-events:none;transition:box-shadow .12s,background .12s;font-style:normal;display:grid;place-items:center;font-size:30px;color:#6b4ee6;font-weight:800}
  @media (hover:hover){.mxt:hover canvas,.mxt:hover i{background:#fff;box-shadow:0 0 0 2px #8d78f2}}.mxt:active{transform:scale(.97)}.mxt span{font-size:14px;font-weight:700;line-height:1.3;text-align:center;color:#26304c;padding:0 2px}.mxt[data-page] span:after{content:" ‹";color:#8d78f2}
  .mxbk{grid-column:1/-1;display:flex;align-items:center;gap:10px;font-size:16px}.mxbk button{border:0;background:#f1eefc;color:#5636d8;border-radius:11px;width:40px;height:36px;font:inherit;font-size:19px;font-weight:800;cursor:pointer}.mxgh{grid-column:1/-1;font-size:14px;font-weight:800;color:#8a82ad;padding-top:6px}
  .mxghost{position:fixed;left:0;top:0;z-index:99999;width:190px;pointer-events:none;filter:drop-shadow(0 14px 18px rgba(44,32,110,.35))}.mxghost canvas{width:100%;display:block}
  .mxmenu.sheet{left:0;right:0;bottom:0;height:min(72vh,560px);border-radius:22px 22px 0 0;flex-direction:column;padding-bottom:env(safe-area-inset-bottom)}.mxmenu.sheet .mxbr{flex:none;flex-direction:row;overflow-x:auto;padding:10px;gap:6px}.mxmenu.sheet .mxbr>button{padding:6px 12px 6px 14px;font-size:14px;flex:none;background:#fff}.mxmenu.sheet .mxbr>button.on{background:#6b4ee6}.mxmenu.sheet .mxbr>button i{flex-basis:28px;height:28px;font-size:14px;box-shadow:none;background:#f1eefc}.mxmenu.sheet .mxsw{margin:0;flex:none;align-items:center;order:-1}.mxmenu.sheet .mxsw button{padding:6px 10px}.mxmenu.sheet .mxg{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:12px}.mxmenu.sheet .mxt span{font-size:12.5px}
  @media (prefers-reduced-motion:reduce){.mxmenu{animation:none}}`; document.head.appendChild(css);
})(window);

/* BoardMath: editors and dock tiles for the extra tools (see mx-more.js). */
(function (G) {
  'use strict';
  const MX = G.MX, ED = MX.ed, { dlg, H, V, C, CV, mk, COLS, e } = MX.EDU, dig = s => MX.dig(s);
  const rowsOf = t => String(t || '').split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => { const m = /^(.*?)[\s]*[:：,،=\t][\s]*(-?[\d.٠-٩٫]+)\s*$/.exec(l) || /^(.*\S)\s+(-?[\d.]+)$/.exec(l); return m ? [m[1].trim(), +String(m[2]).replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace('٫', '.')] : null }).filter(Boolean);
  const ta = (id, v, rows, ph) => `<textarea class="inp mxta" id="${id}" rows="${rows || 4}" dir="auto" placeholder="${e(ph || '')}">${e(v)}</textarea>`;
  const col = (root, id) => CV(root, id) || COLS[0];
  const chips = (list, attr) => `<div class="mxchips">${list.map(([v, t]) => `<button type="button" ${attr}="${e(v)}">${t}</button>`).join('')}</div>`;
  const fill = (root, refresh, attr, id) => root.addEventListener('click', ev => { const b = ev.target.closest('[' + attr + ']'); if (b) { root.querySelector('#' + id).value = b.getAttribute(attr); refresh() } });

  /* ---- statistics charts ---- */
  ED.chart = function (old, cb) {
    const d0 = old ? old.d : {}, rows0 = (d0.rows || [['السبت', 4], ['الأحد', 7], ['الإثنين', 5], ['الثلاثاء', 9], ['الأربعاء', 6]]).map(r => r[0] + ': ' + r[1]).join('\n');
    dlg({
      title: 'رسوم بيانية وإحصاء', edit: !!old,
      form: `${H.row('نوع الرسم', H.sel('hT', [['bar', 'أعمدة'], ['hbar', 'أعمدة أفقية'], ['line', 'خط بياني'], ['pie', 'دائري'], ['pict', 'صور (مخطط بالرموز)'], ['hist', 'مدرج تكراري'], ['dot', 'مخطط نقطي'], ['box', 'صندوق وشعيرات']], d0.type || 'bar'))}
        ${H.row('العنوان', H.txt('hTi', d0.title || ''))}
        ${H.row('البيانات — سطر لكل عمود: الاسم: القيمة', ta('hR', rows0, 5, 'الأحد: 5'))}
        ${H.row('أرقام خام (للمدرج والنقطي والصندوق) — افصل بمسافة', ta('hN', (d0.nums || []).join(' ') || '3 5 5 6 7 7 7 8 9 12', 2))}
        <div class="mxgrid4">${H.row('عنوان المحور الرأسي', H.txt('hYt', d0.yt || ''))}${H.row('عنوان المحور الأفقي', H.txt('hXt', d0.xt || ''))}${H.row('طول الفئة (المدرج)', H.num('hBw', d0.bw || '', 0, null, 'any'))}${H.row('قيمة الرمز الواحد', H.num('hUn', d0.unit || 1, 0.1, null, 'any'))}</div>
        <div class="mxopts">${H.chk('hV', 'إظهار القيم على الأعمدة', d0.vals !== 0)}${H.chk('hOne', 'لون واحد للأعمدة', !!d0.one)}${H.chk('hP', 'النسبة المئوية في الدائري', d0.pct !== 0)}</div>${H.row('اللون', H.colors('hC', old ? old.c : COLS[0]))}`,
      get(root) {
        const rows = rowsOf(V(root, 'hR')), nums = V(root, 'hN').split(/[\s,،;]+/).map(Number).filter(x => isFinite(x) && x !== 0 || x === 0 && false), type = V(root, 'hT');
        if (['bar', 'hbar', 'line', 'pie', 'pict'].includes(type) && !rows.length) throw new Error('اكتب بيانات بالشكل: الاسم: القيمة');
        if (['hist', 'dot', 'box'].includes(type) && !nums.length) throw new Error('اكتب أرقامًا مفصولة بمسافة');
        return mk('chart', old, { type, title: V(root, 'hTi').trim(), rows, nums, yt: V(root, 'hYt').trim(), xt: V(root, 'hXt').trim(), bw: +V(root, 'hBw') || 0, unit: +V(root, 'hUn') || 1, vals: C(root, 'hV') ? 1 : 0, one: C(root, 'hOne') ? 1 : 0, pct: C(root, 'hP') ? 1 : 0 }, { c: col(root, 'hC') });
      }, done: cb
    });
  };

  /* ---- clock ---- */
  ED.clock = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'ساعة تناظرية', edit: !!old,
      form: `<div class="mxgrid4">${H.row('الساعة', H.num('kH', d0.h != null ? d0.h : 3, 0, 23, 1))}${H.row('الدقائق', H.num('kM', d0.m != null ? d0.m : 0, 0, 59, 1))}</div>
        ${chips([['0', '٠٠'], ['15', '١٥'], ['30', '٣٠'], ['45', '٤٥']], 'data-m')}<div class="mxopts">${H.chk('kD', 'إظهار الوقت رقميًا', !!d0.digital)}</div>${H.row('اللون', H.colors('kC', old ? old.c : COLS[0]))}`,
      ready(root, refresh) { fill(root, refresh, 'data-m', 'kM') },
      get(root) { const h = +V(root, 'kH'), m = +V(root, 'kM'); if (!(h >= 0 && h < 24 && m >= 0 && m < 60)) throw new Error('الساعة من ٠ إلى ٢٣ والدقائق من ٠ إلى ٥٩'); return mk('clock', old, { h, m, digital: C(root, 'kD') ? 1 : 0 }, { c: col(root, 'kC') }) }, done: cb
    });
  };

  /* ---- Venn ---- */
  ED.venn = function (old, cb) {
    const d0 = old ? old.d : {}, r0 = d0.reg || {};
    dlg({
      title: 'مخطط فن', edit: !!old,
      form: `${H.row('عدد المجموعات', H.sel('vN', [[2, 'مجموعتان'], [3, 'ثلاث مجموعات']], d0.n || 2))}
        <div class="mxgrid4">${H.row('اسم المجموعة الأولى', H.txt('vA', (d0.labels || [])[0] || 'A'))}${H.row('اسم الثانية', H.txt('vB', (d0.labels || [])[1] || 'B'))}${H.row('اسم الثالثة', H.txt('vC', (d0.labels || [])[2] || 'C'))}${H.row('اسم المجموعة الشاملة', H.txt('vU', d0.uname || 'U'))}</div>
        ${H.sec('العناصر (افصل بفاصلة)')}<div class="mxgrid4">${H.row('الأولى فقط', H.txt('r_a', r0.a || '1, 2, 3'))}${H.row('الثانية فقط', H.txt('r_b', r0.b || '5, 6'))}${H.row('المشتركة', H.txt('r_ab', r0.ab || '4'))}${H.row('خارج المجموعات', H.txt('r_out', r0.out || '7'))}${H.row('الثالثة فقط (٣)', H.txt('r_c', r0.c || ''))}${H.row('الأولى والثالثة (٣)', H.txt('r_ac', r0.ac || ''))}${H.row('الثانية والثالثة (٣)', H.txt('r_bc', r0.bc || ''))}${H.row('الثلاث معًا (٣)', H.txt('r_abc', r0.abc || ''))}</div>`,
      get(root) { const reg = {}; ['a', 'b', 'c', 'ab', 'ac', 'bc', 'abc', 'out'].forEach(k => { const t = V(root, 'r_' + k).trim(); if (t) reg[k] = t }); return mk('venn', old, { n: +V(root, 'vN'), labels: [V(root, 'vA') || 'A', V(root, 'vB') || 'B', V(root, 'vC') || 'C'], uname: V(root, 'vU') || 'U', reg }, { c: COLS[0] }) }, done: cb
    });
  };

  /* ---- probability ---- */
  ED.prob = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'احتمالات: نرد وعملات وقرص دوّار', edit: !!old,
      form: `${H.row('الأداة', H.sel('pK', [['dice', 'مكعبات نرد'], ['coin', 'عملات معدنية'], ['spin', 'قرص دوّار']], d0.kind || 'dice'))}
        ${H.row('القيم — افصل بفاصلة (نرد: ١ إلى ٦ — عملة: H أو T — القرص: أي نص)', H.txt('pV', (d0.vals || ['3', '5']).join(', ')))}
        ${H.row('اتجاه المؤشر بالدرجات (للقرص)', H.num('pA', d0.at != null ? d0.at : 30, 0, 359, 1))}${H.row('اللون', H.colors('pC', old ? old.c : COLS[0]))}`,
      get(root) { const vals = V(root, 'pV').split(/[,،\s]+/).filter(Boolean); if (!vals.length) throw new Error('اكتب قيمة واحدة على الأقل'); return mk('prob', old, { kind: V(root, 'pK'), vals, at: +V(root, 'pA') || 0 }, { c: col(root, 'pC') }) }, done: cb
    });
  };

  /* ---- place value ---- */
  ED.pv = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'جدول المنازل (القيمة المكانية)', edit: !!old,
      form: `${H.row('العدد (مثال: 4503217.86)', H.txt('mN', d0.num || '4503217.86', 'dir="ltr" inputmode="decimal"'))}<div class="mxopts">${H.chk('mE', 'إظهار الصورة الممتدة', d0.exp !== 0)}${H.chk('mD', 'إظهار الكسور العشرية', d0.dec !== 0)}</div>${H.row('اللون', H.colors('mC', old ? old.c : COLS[0]))}`,
      get(root) { const t = V(root, 'mN').replace(/[\s,]/g, ''); if (!/^\d{1,12}(\.\d{1,3})?$/.test(t)) throw new Error('اكتب عددًا حتى ١٢ خانة وثلاث منازل عشرية'); return mk('pv', old, { num: t, exp: C(root, 'mE') ? 1 : 0, dec: C(root, 'mD') ? 1 : 0 }, { c: col(root, 'mC') }) }, done: cb
    });
  };

  /* ---- hundred chart / multiplication grid ---- */
  ED.hund = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'لوحة المئة وجدول الضرب', edit: !!old,
      form: `${H.row('النوع', H.sel('hK', [['h100', 'لوحة المئة'], ['mul', 'جدول الضرب']], d0.kind || 'h100'))}
        <div class="mxgrid4">${H.row('تلوين مضاعفات العدد', H.num('hN', d0.n || 0, 0, 100, 1))}${H.row('تظليل حتى العدد', H.num('hU', d0.upto || 0, 0, 200, 1))}${H.row('تبدأ اللوحة من', H.num('hF', d0.from != null ? d0.from : 1, -1000, 1000, 1))}${H.row('حجم جدول الضرب (٢–١٥)', H.num('hS', d0.kind === 'mul' ? d0.n : 10, 2, 15, 1))}${H.row('إبراز عدد في جدول الضرب', H.num('hH', d0.hl || 0, 0, 15, 1))}</div><div class="mxopts">${H.chk('hSq', 'إبراز المربعات (جدول الضرب)', !!d0.sq)}</div>${H.row('اللون', H.colors('hC', old ? old.c : COLS[0]))}`,
      get(root) { const kind = V(root, 'hK'); return mk('hund', old, kind === 'mul' ? { kind, n: +V(root, 'hS') || 10, hl: +V(root, 'hH') || 0, sq: C(root, 'hSq') ? 1 : 0 } : { kind, n: +V(root, 'hN') || 0, upto: +V(root, 'hU') || 0, from: +V(root, 'hF') }, { c: col(root, 'hC') }) }, done: cb
    });
  };

  /* ---- area model ---- */
  ED.area = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'نموذج المساحة (ضرب)', edit: !!old,
      form: `<div class="mxgrid4">${H.row('العدد الأول', H.num('aA', d0.a || 23, 1, 9999, 1))}${H.row('العدد الثاني', H.num('aB', d0.b || 14, 1, 9999, 1))}</div><div class="mxopts">${H.chk('aS', 'تجزئة حسب المنازل', d0.split !== 0)}${H.chk('aF', 'إظهار نواتج الأجزاء (يمكن إخفاؤها لحلّ الطلاب)', d0.fill !== 0)}${H.chk('aT', 'إظهار الناتج الكلي', d0.total !== 0)}</div>${H.row('اللون', H.colors('aC', old ? old.c : COLS[0]))}`,
      get(root) { const a = +V(root, 'aA'), b = +V(root, 'aB'); if (!(a >= 1 && b >= 1)) throw new Error('اكتب عددين صحيحين موجبين'); return mk('area', old, { a: Math.round(a), b: Math.round(b), split: C(root, 'aS') ? 1 : 0, fill: C(root, 'aF') ? 1 : 0, total: C(root, 'aT') ? 1 : 0 }, { c: col(root, 'aC') }) }, done: cb
    });
  };

  /* ---- factor tree ---- */
  ED.ft = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'شجرة العوامل', edit: !!old,
      form: `${H.row('العدد (٢ إلى ٩٩٩٩٩)', H.num('fN', d0.n || 60, 2, 99999, 1))}${chips([[12, '١٢'], [36, '٣٦'], [60, '٦٠'], [84, '٨٤'], [100, '١٠٠'], [210, '٢١٠']], 'data-n')}${H.row('اللون', H.colors('fC', old ? old.c : COLS[0]))}`,
      ready(root, refresh) { fill(root, refresh, 'data-n', 'fN') },
      get(root) { const n = Math.round(+V(root, 'fN')); if (!(n >= 2 && n <= 99999)) throw new Error('اكتب عددًا بين ٢ و ٩٩٩٩٩'); return mk('ft', old, { n }, { c: col(root, 'fC') }) }, done: cb
    });
  };

  /* ---- balance scale ---- */
  ED.bal = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'ميزان المعادلات', edit: !!old,
      form: `${H.row('الكفة اليمنى (صيغة)', H.txt('bL', d0.l != null ? d0.l : 'x + 3', 'dir="ltr"'))}${H.row('الكفة اليسرى (صيغة)', H.txt('bR', d0.r != null ? d0.r : '7', 'dir="ltr"'))}
        ${H.row('حالة الميزان', H.sel('bT', [['eq', 'متوازن ='], ['l', 'الأولى أثقل'], ['r', 'الثانية أثقل']], d0.t || 'eq'))}<p class="mxhint">الميزان يُظهر معنى التساوي: ما نفعله بكفة نفعله بالأخرى.</p>${H.row('اللون', H.colors('bC', old ? old.c : COLS[0]))}`,
      get(root) { return mk('bal', old, { l: V(root, 'bL'), r: V(root, 'bR'), t: V(root, 'bT') }, { c: col(root, 'bC') }) }, done: cb
    });
  };

  /* ---- unit circle ---- */
  ED.uc = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'دائرة الوحدة (مثلثات)', edit: !!old,
      form: `${H.row('الزاوية θ بالدرجات (اتركه فارغًا لإخفائها)', H.num('uD', d0.deg != null ? d0.deg : 30, 0, 360, 'any'))}${chips([0, 30, 45, 60, 90, 120, 135, 150, 180, 270].map(x => [x, x + '°']), 'data-d')}
        <div class="mxopts">${H.chk('uS', 'الزوايا الخاصة', d0.special !== 0)}${H.chk('uK', 'الإحداثيات الدقيقة', !!d0.coords)}${H.chk('uV', 'قيم sin cos tan', d0.vals !== 0)}</div>${H.row('اللون', H.colors('uC', old ? old.c : COLS[0]))}`,
      ready(root, refresh) { fill(root, refresh, 'data-d', 'uD') },
      get(root) { const t = V(root, 'uD').trim(); return mk('uc', old, { deg: t === '' ? '' : +t, special: C(root, 'uS') ? 1 : 0, coords: C(root, 'uK') ? 1 : 0, vals: C(root, 'uV') ? 1 : 0 }, { c: col(root, 'uC') }) }, done: cb
    });
  };

  /* ---- line / ray / segment ---- */
  ED.seg = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'مستقيم وشعاع وقطعة', edit: !!old,
      form: `${H.row('النوع', H.sel('sK', [['seg', 'قطعة مستقيمة'], ['ray', 'شعاع'], ['line', 'مستقيم'], ['par', 'مستقيمان متوازيان'], ['perp', 'مستقيمان متعامدان'], ['int', 'مستقيمان متقاطعان']], d0.kind || 'seg'))}
        <div class="mxgrid4">${H.row('النقطة الأولى', H.txt('sA', d0.a || 'A'))}${H.row('النقطة الثانية', H.txt('sB', d0.b || 'B'))}${H.row('الطول (مثل 5 cm)', H.txt('sL', d0.len || '', 'dir="ltr"'))}</div>${H.row('اللون', H.colors('sC', old ? old.c : COLS[0]))}`,
      get(root) { return mk('seg', old, { kind: V(root, 'sK'), a: V(root, 'sA') || 'A', b: V(root, 'sB') || 'B', len: V(root, 'sL').trim() }, { c: col(root, 'sC') }) }, done: cb
    });
  };

  /* ---- probability tree ---- */
  const brOf = t => String(t || '').split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => { const m = /^(.*?)\s*[:：=]\s*(\S+)$/.exec(l); return m ? [m[1].trim(), m[2]] : null }).filter(Boolean);
  ED.tree = function (old, cb) {
    const d0 = old ? old.d : {}, j = a => (a || []).map(r => r[0] + ': ' + r[1]).join('\n');
    dlg({
      title: 'شجرة الاحتمالات', edit: !!old,
      form: `${H.row('المرحلة الأولى — سطر لكل فرع: الاسم: الاحتمال (مثل 1/2 أو 0.3)', ta('tA', j(d0.a) || 'H: 1/2\nT: 1/2', 3))}${H.row('المرحلة الثانية', ta('tB', j(d0.b) || 'H: 1/2\nT: 1/2', 3))}
        ${H.row('نص الجذر', H.txt('tR', d0.root || 'ابدأ'))}<div class="mxopts">${H.chk('tO', 'إظهار النواتج واحتمال كل ناتج', d0.out !== 0)}</div>${H.row('اللون', H.colors('tC', old ? old.c : COLS[0]))}`,
      get(root) { const a = brOf(V(root, 'tA')), b = brOf(V(root, 'tB')); if (!a.length || !b.length) throw new Error('اكتب فرعًا واحدًا على الأقل في كل مرحلة بالشكل: الاسم: الاحتمال'); if (a.length * b.length > 24) throw new Error('عدد النواتج كبير (الأقصى ٢٤)'); return mk('tree', old, { a, b, root: V(root, 'tR'), out: C(root, 'tO') ? 1 : 0 }, { c: col(root, 'tC') }) }, done: cb
    });
  };

  /* ---- transformations ---- */
  ED.tf = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'تحويلات هندسية', edit: !!old,
      form: `${H.row('رؤوس الشكل — نقطة في كل سطر: x, y', ta('fP', (d0.pts || [[1, 1], [3, 1], [2, 3]]).map(p => p.join(', ')).join('\n'), 4))}
        ${H.row('نوع التحويل', H.sel('fT', [['trans', 'انسحاب'], ['refx', 'انعكاس حول محور السينات'], ['refy', 'انعكاس حول محور الصادات'], ['refd', 'انعكاس حول y = x'], ['refa', 'انعكاس حول y = -x'], ['rot', 'دوران حول الأصل'], ['dil', 'تكبير / تصغير']], d0.type || 'trans'))}
        <div class="mxgrid4">${H.row('الانسحاب أفقيًا / الزاوية / معامل التكبير', H.num('fA', d0.a != null ? d0.a : 3, -50, 360, 'any'))}${H.row('الانسحاب رأسيًا', H.num('fB', d0.b != null ? d0.b : 2, -50, 50, 'any'))}</div>
        <div class="mxopts">${H.chk('fK', 'إحداثيات الصورة', d0.coords !== 0)}${H.chk('fW', 'أسهم الحركة', d0.arrows !== 0)}</div>${H.row('اللون', H.colors('fC', old ? old.c : COLS[0]))}`,
      get(root) { const pts = V(root, 'fP').split(/\n+/).map(l => l.split(/[,،\s]+/).filter(Boolean).map(Number)).filter(p => p.length >= 2 && p.every(isFinite)).map(p => [p[0], p[1]]); if (pts.length < 1 || pts.length > 8) throw new Error('اكتب من نقطة إلى ٨ نقاط، كل نقطة في سطر'); return mk('tf', old, { pts, type: V(root, 'fT'), a: +V(root, 'fA'), b: +V(root, 'fB'), coords: C(root, 'fK') ? 1 : 0, arrows: C(root, 'fW') ? 1 : 0 }, { c: col(root, 'fC') }) }, done: cb
    });
  };

  /* ---- formula library ---- */
  const Lb = [
    ['هندسة — مساحات ومحيطات', [['مساحة المستطيل', 'A = l × w'], ['محيط المستطيل', 'P = 2(l + w)'], ['مساحة المربع', 'A = s^2'], ['محيط المربع', 'P = 4s'], ['مساحة المثلث', 'A = 1/2 × b × h'], ['مساحة متوازي الأضلاع', 'A = b × h'], ['مساحة المعين', 'A = (d_1 × d_2)/2'], ['مساحة شبه المنحرف', 'A = ((a + b)/2) × h'], ['مساحة الدائرة', 'A = pi r^2'], ['محيط الدائرة', 'C = 2 pi r'], ['نظرية فيثاغورث', 'a^2 + b^2 = c^2'], ['مجموع زوايا المثلث', '"A" + "B" + "C" = 180°']]],
    ['هندسة — حجوم', [['حجم المكعب', 'V = s^3'], ['حجم متوازي المستطيلات', 'V = l × w × h'], ['حجم الأسطوانة', 'V = pi r^2 h'], ['حجم المخروط', 'V = 1/3 pi r^2 h'], ['حجم الهرم', 'V = 1/3 B h'], ['حجم الكرة', 'V = 4/3 pi r^3'], ['المساحة الجانبية للأسطوانة', 'S = 2 pi r h'], ['مساحة سطح الكرة', 'S = 4 pi r^2']]],
    ['جبر', [['الفرق بين مربعين', 'a^2 - b^2 = (a - b)(a + b)'], ['مربع مجموع', '(a + b)^2 = a^2 + 2ab + b^2'], ['مربع فرق', '(a - b)^2 = a^2 - 2ab + b^2'], ['الصيغة العامة', 'ax^2 + bx + c = 0'], ['القانون العام', 'x = (-b +- sqrt(b^2 - 4ac))/(2a)'], ['المميز', 'Delta = b^2 - 4ac'], ['معادلة خط مستقيم', 'y = mx + b'], ['الميل', 'm = (y_2 - y_1)/(x_2 - x_1)'], ['المسافة بين نقطتين', 'd = sqrt((x_2 - x_1)^2 + (y_2 - y_1)^2)'], ['منتصف قطعة', 'M = ((x_1 + x_2)/2, (y_1 + y_2)/2)'], ['قوانين الأسس', 'a^m × a^n = a^(m+n)']]],
    ['حساب ونسب', [['النسبة المئوية', 'p% = part/whole × 100'], ['السرعة', 'v = d/t'], ['الوسط الحسابي', 'bar(x) = (sum x)/n'], ['الربح البسيط', 'I = P × r × t'], ['القاسم المشترك الأكبر', 'GCD(a, b)'], ['المضاعف المشترك الأصغر', 'LCM(a, b) = (a × b)/GCD(a, b)'], ['تحويل الكسر لعدد كسري', '17/5 = 3 2/5']]],
    ['مصفوفات', [['مصفوفة ٢×٢', 'A = mat(2, a, b, c, d)'], ['مصفوفة الوحدة', 'I = mat(3, 1, 0, 0, 0, 1, 0, 0, 0, 1)'], ['المحدد', 'det(2, a, b, c, d) = ad - bc'], ['جمع مصفوفتين', 'mat(2, 1, 2, 3, 4) + mat(2, 5, 6, 7, 8) = mat(2, 6, 8, 10, 12)'], ['ضرب مصفوفة في عدد', '2 × bmat(2, 1, 3, 0, 4) = bmat(2, 2, 6, 0, 8)'], ['معكوس مصفوفة', 'A^(-1) = 1/(ad - bc) mat(2, d, -b, -c, a)']]],
    ['مثلثات', [['sin', 'sin θ = "opp"/"hyp"'], ['cos', 'cos θ = "adj"/"hyp"'], ['tan', 'tan θ = "opp"/"adj"'], ['متطابقة فيثاغورث', 'sin^2 θ + cos^2 θ = 1'], ['قانون الجيب', 'a/(sin A) = b/(sin B) = c/(sin C)'], ['قانون جيب التمام', 'c^2 = a^2 + b^2 - 2ab cos C']]],
    ['تفاضل وتكامل', [['مشتقة القوة', 'd/dx x^n = n x^(n-1)'], ['تعريف المشتقة', "f'(x) = lim_(h->0) (f(x+h) - f(x))/h"], ['تكامل القوة', 'int x^n dx = x^(n+1)/(n+1) + C'], ['التكامل المحدود', 'int_a^b f(x) dx = F(b) - F(a)'], ['نهاية', 'lim_(x->0) (sin x)/x = 1'], ['المتسلسلة', 'sum_(n=1)^∞ 1/n^2 = pi^2/6']]],
    ['احتمال وإحصاء', [['الاحتمال', 'P(A) = "n(A)"/"n(S)"'], ['التباديل', 'P(n, r) = n!/((n-r)!)'], ['التوافيق', 'C(n, r) = n!/(r!(n-r)!)'], ['الانحراف المعياري', 'σ = sqrt((sum (x - mu)^2)/n)'], ['احتمال متتامة', "P(A') = 1 - P(A)"]]],
  ];
  MX.LIB = Lb;
  ED.lib = function (old, cb) {
    dlg({
      title: 'قوانين جاهزة', edit: false,
      form: `${H.row('القسم', H.sel('lC', Lb.map((g, i) => [i, g[0]]), 0))}<div id="lList" class="mxlib"></div>${H.row('الصيغة (يمكنك تعديلها)', `<textarea class="inp mxta" id="lS" rows="2" dir="ltr"></textarea>`)}${H.row('الحجم', '<input type="range" id="lZ" min="34" max="110" value="62">')}${H.row('اللون', H.colors('lCl', COLS[0]))}`,
      ready(root, refresh) {
        const list = root.querySelector('#lList'), sel = root.querySelector('#lC'), s = root.querySelector('#lS'), draw = () => { list.innerHTML = Lb[+sel.value][1].map(([n, f], i) => `<button type="button" data-i="${i}">${e(n)}</button>`).join(''); const first = Lb[+sel.value][1][0]; s.value = first[1]; refresh() };
        sel.addEventListener('change', draw); list.addEventListener('click', ev => { const b = ev.target.closest('[data-i]'); if (b) { s.value = Lb[+sel.value][1][+b.dataset.i][1]; refresh() } }); draw();
      },
      get(root) { const t = V(root, 'lS').trim(); if (!t) throw new Error('اختر صيغة'); return { t: 'mx', k: 'fm', s: t, z: +V(root, 'lZ'), c: CV(root, 'lCl') || COLS[0], x: 0, y: 0 } }, done: cb
    });
  };

  /* ---- register + tiles ---- */
  const REG = [['chart', 'رسم بياني', 'chart'], ['clock', 'ساعة', 'clock'], ['venn', 'مخطط فن', 'venn'], ['prob', 'احتمالات', 'prob'], ['pv', 'جدول المنازل', 'pv'], ['hund', 'لوحة المئة', 'hund'], ['area', 'نموذج المساحة', 'area'], ['ft', 'شجرة العوامل', 'ft'], ['bal', 'ميزان', 'bal'], ['uc', 'دائرة الوحدة', 'uc'], ['seg', 'مستقيم', 'seg'], ['tree', 'شجرة احتمالات', 'tree'], ['tf', 'تحويلات هندسية', 'tf']];
  REG.forEach(([k, l, ed]) => MX.reg(k, l, ED[ed]));
  const add = (k, g, n, s, c) => { if (!MX.TILES.some(t => t[0] === k)) MX.TILES.push([k, g, n, s, c]) };
  add('lib', '∑', 'قوانين جاهزة', 'مساحات وحجوم وجبر ومثلثات', '#8a4fff');
  add('chart', '▮', 'رسم بياني', 'أعمدة، خط، دائري، مدرج، صندوق', '#2f5bd3');
  add('prob', '⚀', 'احتمالات', 'نرد وعملات وقرص دوّار', '#e07b16');
  add('venn', '⊜', 'مخطط فن', 'مجموعتان أو ثلاث', '#0e9f9f');
  add('clock', '◷', 'ساعة', 'اضبط الوقت بنفسك', '#d9534f');
  add('pv', '▤', 'جدول المنازل', 'آحاد وعشرات حتى المليارات', '#7b3fc4');
  add('hund', '▦', 'لوحة المئة', 'ومضاعفات وجدول الضرب', '#1f9d55');
  add('area', '▩', 'نموذج المساحة', 'ضرب بالتجزئة', '#e0242f');
  add('ft', '⑂', 'شجرة العوامل', 'تحليل لعوامل أولية', '#16a06a');
  add('bal', '⚖', 'ميزان', 'تساوي ومعادلات', '#b58900');
  add('uc', '◎', 'دائرة الوحدة', 'sin و cos و tan', '#2d5ea8');
  add('seg', '⟷', 'مستقيم وشعاع', 'قطعة وشعاع وتوازي وتعامد', '#2b6f8a');
  add('tree', '⑃', 'شجرة احتمالات', 'فروع ونواتج وضرب الاحتمالات', '#c2410c');
  add('tf', '⇄', 'تحويلات هندسية', 'انسحاب وانعكاس ودوران وتكبير', '#0f766e');
  MX.CATS.forEach(g => { if (g[0] === 'هندسة') g[1].push('tf'); if (g[0] === 'إحصاء واحتمالات') g[1].push('tree') });
  const run = MX.run; MX.run = function (k) { if (k === 'lib') return ED.lib(null, o => { o.x = 0; o.y = 0; MX.insert(o) }); return run(k) };
})(window);

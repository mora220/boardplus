/* BoardMath: the editors (one small dialog per tool, with a live preview). */
(function (G) {
  'use strict';
  const MX = G.MX, ED = MX.ed = {}, PAL = MX.PAL, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLS = ['#15213a', '#2f5bd3', '#e0242f', '#1f9d55', '#e07b16', '#7b3fc4'];
  const FILLS = ['', '#9ec5ff', '#ffd88a', '#ffb3b3', '#a8e6c1', '#d8b8ff'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const toNum = (s, d) => { try { const v = MX.calc(String(s)); return isFinite(v) ? v : d } catch (er) { return d } };
  const list = s => String(s || '').split(/[,،|\n]+/).map(x => x.trim()).filter(x => x !== '');

  /* ---------- form helpers ---------- */
  const H = {
    row: (l, inner, cls) => `<label class="mxr ${cls || ''}"><span>${l}</span>${inner}</label>`,
    txt: (id, v, o) => `<input class="inp" id="${id}" value="${e(v)}" ${o || ''}>`,
    num: (id, v, min, max, step) => `<input class="inp" type="number" id="${id}" value="${e(v)}" ${min != null ? `min="${min}"` : ''} ${max != null ? `max="${max}"` : ''} step="${step || 'any'}">`,
    sel: (id, opts, v) => `<select class="jpick" id="${id}">${opts.map(([k, n]) => `<option value="${e(k)}" ${String(k) === String(v) ? 'selected' : ''}>${e(n)}</option>`).join('')}</select>`,
    chk: (id, l, on) => `<label class="mxchk"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${l}</span></label>`,
    colors: (id, v, arr, none) => `<span class="mxcols" data-for="${id}" data-v="${e(v || '')}">${(arr || COLS).map(c => `<button type="button" data-col="${c}" class="${c === (v || '') ? 'on' : ''}" style="${c ? 'background:' + c : ''}" title="${c ? 'لون' : 'بدون'}">${c ? '' : '∅'}</button>`).join('')}</span>`,
    area: (id, v, rows, ph) => `<textarea class="inp mxta" id="${id}" rows="${rows || 3}" dir="ltr" placeholder="${e(ph || '')}">${e(v)}</textarea>`,
    sec: t => `<div class="mxsec">${t}</div>`,
  };
  const V = (root, id) => { const x = $('#' + id, root); return x ? x.value : '' };
  const C = (root, id) => { const x = $('#' + id, root); return !!(x && x.checked) };
  const CV = (root, id) => { const x = $(`.mxcols[data-for="${id}"]`, root); return x ? x.dataset.v : '' };

  /* ---------- the shared dialog ---------- */
  function paint(cv, o) {
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    const p = Object.assign({}, o); p.a = 0;
    if (p.k === 'fm' || p.k === 'vo') { p.x = 0; p.y = 0 } else { const f = MX.sizeOf(o); p.p = [0, 0, f[0], f[1]] }
    const b = MX.box(p), bw = Math.max(10, b[2] - b[0]), bh = Math.max(10, b[3] - b[1]), k = Math.min((cv.width - 40) / bw, (cv.height - 40) / bh, p.k === 'fm' || p.k === 'vo' ? 2.2 : 1.7);
    c.save(); c.translate((cv.width - bw * k) / 2 - b[0] * k, (cv.height - bh * k) / 2 - b[1] * k); MX.draw(c, p, k); c.restore();
  }
  function dlg(o) {
    const html = `<div class="mxd"><h3>${o.title}</h3><div class="mxbody"><div class="mxf">${o.form}</div><div class="mxp"><canvas class="mxcv" width="760" height="520"></canvas><div class="mxerr" aria-live="polite"></div></div></div>
      <div class="row"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="mxok">${o.edit ? 'حفظ التعديل' : 'إدراج على السبورة'}</button></div></div>`;
    modal(html, (v, close) => {
      const root = $('.mxd', v), cv = $('.mxcv', root), err = $('.mxerr', root); let raf = 0;
      const refresh = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { try { const ob = o.get(root); err.textContent = ob.warn || ''; if (!ob.nt) ob.nt = MX.edNt || MX.ntDef; paint(cv, ob) } catch (er) { err.textContent = er.message || String(er) } }) };
      root.addEventListener('input', refresh); root.addEventListener('change', refresh);
      root.addEventListener('click', ev => {
        const b = ev.target.closest('.mxcols button'); if (b) { const w = b.parentElement; w.dataset.v = b.dataset.col; $$('button', w).forEach(x => x.classList.toggle('on', x === b)) }
        if (ev.target.closest('button')) setTimeout(refresh, 0);
      });
      o.ready && o.ready(root, refresh); refresh();
      $('#mxok', root).onclick = () => { try { const ob = o.get(root); delete ob.warn; close(); o.done(ob) } catch (er) { err.textContent = er.message || String(er) } };
    });
  }
  const keepPos = (old, n) => { if (!old) return n; ['p', 'x', 'y', 'a'].forEach(k => { if (old[k] != null) n[k] = old[k] }); if (old.k === 'fm' || old.k === 'vo') { } return n };
  const mk = (k, old, d, extra) => keepPos(old, Object.assign({ t: 'mx', k, d }, extra || {}));

  /* ================================================================= formula and symbols */
  const SYM = [
    ['أساسية', '+ − × ÷ ± = ≠ ≈ < > ≤ ≥ ( ) [ ] { } % ° ′ ″ ∞ ‰'],
    ['هندسة', '∠ △ ⊥ ∥ ≅ ∼ ° ⌒ □ ○ ▱ ◇ π ⟂ ∡ ⊿'],
    ['مجموعات', 'ℕ ℤ ℚ ℝ ℂ ∈ ∉ ⊂ ⊄ ⊆ ∪ ∩ ∅ ∀ ∃ ∴ ∵ ¬ ∧ ∨ ⇒ ⇔'],
    ['يونانية', 'α β γ δ ε θ λ μ π ρ σ τ φ ω Δ Σ Ω Φ Θ Π'],
    ['أسهم وأخرى', '→ ← ↑ ↓ ↔ ⇒ ⇐ ⇔ ∝ ∂ ∇ ½ ⅓ ¼ ¾ ⅔ ⅛ ⁿ ² ³ √ ∛ ∫ ∑ ∏'],
  ];
  const TPL = [
    ['كسر', '(a)/(b)', 1, 2], ['مصفوفة ٢×٢', 'mat(2, a, b, c, d)', 7, 8], ['مصفوفة ٣×٣', 'mat(3, 1, 0, 0, 0, 1, 0, 0, 0, 1)', 7, 8], ['محدد', 'det(2, a, b, c, d)', 7, 8], ['أُس', 'x^2', 2, 3], ['دليل', 'x_1', 2, 3], ['جذر', 'sqrt(x)', 5, 6], ['جذر نوني', 'root(3, x)', 9, 10], ['مطلق', 'abs(x)', 4, 5],
    ['مجموع', 'sum_(i=1)^n i', 0, 0], ['تكامل', 'int_a^b f(x) dx', 0, 0], ['نهاية', 'lim_(x->0) f(x)', 0, 0], ['متجه', 'vec(AB)', 4, 6], ['قطعة', 'bar(AB)', 4, 6], ['قوس', 'arc(AB)', 4, 6], ['نظام معادلات', 'sys(x + y = 5, x - y = 1)', 0, 0], ['نص', '"نص"', 1, 3],
  ];
  ED.fm = function (old, cb) {
    const s0 = old ? old.s : '1/2 + 3/4 = 5/4', z0 = old ? old.z : 64, c0 = old ? old.c : COLS[0];
    const symTabs = SYM.map(([n], i) => `<button type="button" data-st="${i}" class="${i ? '' : 'on'}">${n}</button>`).join('');
    dlg({
      title: 'صيغة رياضية', edit: !!old,
      form: `${H.row('اكتب هنا (كل سطر في سطر)', H.area('fmT', s0, 4, '1/2 + x^2'))}
        <div class="mxsec">قوالب جاهزة</div><div class="mxchips" id="fmTpl">${TPL.map((t, i) => `<button type="button" data-t="${i}">${t[0]}</button>`).join('')}</div>
        <div class="mxsec">رموز</div><div class="mxtabs">${symTabs}</div><div class="mxchips mxsyms" id="fmSym"></div>
        ${H.row('الحجم', `<input type="range" id="fmZ" min="28" max="150" value="${z0}">`)}${H.row('اللون', H.colors('fmC', c0))}
        <p class="mxhint">اكتب 1/2 فيظهر كسر. استخدم ^ للأس مثل x^2 ، و _ للدليل مثل a_1 ، و sqrt(x) للجذر. للأعداد: اكتبها بالإنجليزي أو العربي.</p>`,
      ready(root, refresh) {
        const ta = $('#fmT', root), sym = $('#fmSym', root);
        const ins = (txt, a, b) => { ta.focus(); const s = ta.selectionStart, en = ta.selectionEnd; ta.setRangeText(txt, s, en, 'end'); if (b > a) ta.setSelectionRange(s + a, s + b); refresh() };
        const fill = i => { sym.innerHTML = SYM[i][1].split(' ').map(ch => `<button type="button" data-ch="${e(ch)}">${e(ch)}</button>`).join('') }; fill(0);
        root.addEventListener('pointerdown', ev => { if (ev.target.closest('#fmTpl button, #fmSym button')) ev.preventDefault() });
        root.addEventListener('click', ev => {
          const t = ev.target.closest('#fmTpl button'); if (t) { const q = TPL[+t.dataset.t]; return ins(q[1], q[2], q[3]) }
          const ch = ev.target.closest('#fmSym button'); if (ch) return ins(ch.dataset.ch, 0, 0);
          const tb = ev.target.closest('.mxtabs button'); if (tb) { $$('.mxtabs button', root).forEach(x => x.classList.toggle('on', x === tb)); fill(+tb.dataset.st) }
        });
      },
      get(root) { const s = V(root, 'fmT'); if (!s.trim()) throw new Error('اكتب الصيغة أولًا'); return mk('fm', old, null, { s, z: +V(root, 'fmZ'), c: CV(root, 'fmC') || COLS[0], d: undefined }) },
      done: cb
    });
  };

  /* ================================================================= graph */
  const PRES = [['مستقيم', 'y=2x+1'], ['قطع مكافئ', 'y=x^2'], ['مقلوب', 'y=1/x'], ['جذر', 'y=sqrt(x)'], ['تكعيبية', 'y=x^3'], ['قيمة مطلقة', 'y=abs(x)'], ['جيب', 'y=sin(x)'], ['جيب تمام', 'y=cos(x)'], ['ظل', 'y=tan(x)'], ['لوغاريتم', 'y=ln(x)'], ['أسية', 'y=2^x'], ['دائرة', 'x^2+y^2=25'], ['خط رأسي', 'x=3'], ['متباينة', 'y>x+1'], ['باراميترات', 'y=a*x^2+b*x+c']];
  ED.graph = function (old, cb) {
    const d0 = old ? old.d : {}, st = { fns: (d0.fns && d0.fns.length ? d0.fns : [{ e: 'y=x^2', c: PAL[0] }]).map(f => Object.assign({}, f)), par: Object.assign({}, d0.par || {}) };
    const fsz = old ? MX.sizeOf(old) : [640, 384];
    const v = (k, dflt) => d0[k] != null ? d0[k] : dflt;
    const pts0 = (d0.pts || []).map(p => `${p.x}, ${p.y}${p.l ? ', ' + p.l : ''}`).join('\n');
    dlg({
      title: 'رسم دوال ومعادلات', edit: !!old,
      form: `<div class="mxsec">المعادلات</div><div id="gRows"></div><div class="mxchips"><button type="button" id="gAdd" class="add">+ معادلة جديدة</button></div>
        <div class="mxchips" id="gPre">${PRES.map((p, i) => `<button type="button" data-p="${i}">${p[0]}</button>`).join('')}</div><div id="gPar" class="mxpar"></div>
        <div class="mxsec">حدود الرسم</div>
        <div class="mxgrid4">${H.row('x من', H.num('gx0', v('xmin', -10)))}${H.row('x إلى', H.num('gx1', v('xmax', 10)))}${H.row('y من', H.num('gy0', v('ymin', -6)))}${H.row('y إلى', H.num('gy1', v('ymax', 6)))}</div>
        <div class="mxchips"><button type="button" id="gEq">تساوي المحورين</button><button type="button" data-r="-10,10,-6,6">المستوى كله</button><button type="button" data-r="0,10,0,6">الربع الأول</button><button type="button" data-r="-7,7,-3,3">للدوال المثلثية</button></div>
        <div class="mxopts">${H.chk('gGrid', 'شبكة', d0.grid !== 0)}${H.chk('gNum', 'أرقام المحاور', d0.num !== 0)}${H.chk('gLeg', 'عرض المعادلات', d0.leg !== 0)}${H.chk('gIc', 'نقاط التقاطع', !!d0.ic)}${H.chk('gDeg', 'الزوايا بالدرجات', !!d0.deg)}${H.chk('gFill', 'خلفية بيضاء', d0.fill !== 0)}</div>
        <div class="mxsec">نقاط (س , ص , اسم)</div>${H.area('gPts', pts0, 2, '2, 3, A\n-1, 4, auto')}`,
      ready(root, refresh) {
        const rows = $('#gRows', root);
        const drawRows = () => { rows.innerHTML = st.fns.map((f, i) => `<div class="gr" data-i="${i}"><button type="button" class="gc" data-c style="background:${f.c || PAL[i % 6]}" title="لون المعادلة"></button><input class="inp gi" dir="ltr" value="${e(f.e)}" placeholder="y = x^2"><button type="button" class="gx" data-x title="حذف">✕</button></div>`).join('') };
        const params = () => {
          const set = new Set(); st.fns.forEach(f => { try { const q = MX.parseEq(f.e, C(root, 'gDeg')); (q.c.par || []).forEach(p => set.add(p)); if (q.bound) (q.bound.c.par || []).forEach(p => set.add(p)) } catch (er) { } });
          const names = [...set].sort(), box = $('#gPar', root), sig = names.join(',');
          if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = names.length ? '<div class="mxsec">متغيّرات (حرّكها فيتحرك الرسم)</div>' + names.map(n => `<label class="mxsl"><b>${n}</b><input type="range" data-pn="${n}" min="-10" max="10" step="0.1" value="${st.par[n] != null ? st.par[n] : 1}"><output>${st.par[n] != null ? st.par[n] : 1}</output></label>`).join('') : '' }
        };
        drawRows(); params();
        root.addEventListener('input', ev => {
          const gi = ev.target.closest('.gi'); if (gi) { st.fns[+gi.parentElement.dataset.i].e = gi.value; params() }
          const pn = ev.target.dataset && ev.target.dataset.pn; if (pn) { st.par[pn] = +ev.target.value; ev.target.nextElementSibling.textContent = ev.target.value }
        });
        root.addEventListener('click', ev => {
          const t = ev.target;
          if (t.closest('[data-x]')) { const i = +t.closest('.gr').dataset.i; st.fns.splice(i, 1); drawRows(); params() }
          else if (t.closest('[data-c]')) { const i = +t.closest('.gr').dataset.i, cur = PAL.indexOf(st.fns[i].c); st.fns[i].c = PAL[(cur + 1) % PAL.length]; drawRows() }
          else if (t.closest('#gAdd')) { st.fns.push({ e: '', c: PAL[st.fns.length % PAL.length] }); drawRows(); const l = $$('.gi', root); l[l.length - 1].focus() }
          else if (t.closest('[data-p]')) { const p = PRES[+t.closest('[data-p]').dataset.p]; st.fns.push({ e: p[1], c: PAL[st.fns.length % PAL.length] }); drawRows(); params() }
          else if (t.closest('[data-r]')) { const r = t.closest('[data-r]').dataset.r.split(',').map(Number); ['gx0', 'gx1', 'gy0', 'gy1'].forEach((id, i) => $('#' + id, root).value = r[i]) }
          else if (t.closest('#gEq')) { const x0 = +V(root, 'gx0'), x1 = +V(root, 'gx1'), y0 = +V(root, 'gy0'), y1 = +V(root, 'gy1'), h = (x1 - x0) * fsz[1] / fsz[0] / 2, yc = (y0 + y1) / 2; $('#gy0', root).value = MX.clean(yc - h); $('#gy1', root).value = MX.clean(yc + h) }
        });
      },
      get(root) {
        const pts = V(root, 'gPts').split('\n').map(l => l.split(/[,،]/).map(x => x.trim())).filter(a => a.length >= 2 && a[0] !== '' && a[1] !== '').map(a => ({ x: toNum(a[0], NaN), y: toNum(a[1], NaN), l: (a.slice(2).join(', ') || '') })).filter(p => isFinite(p.x) && isFinite(p.y));
        const d = { xmin: +V(root, 'gx0'), xmax: +V(root, 'gx1'), ymin: +V(root, 'gy0'), ymax: +V(root, 'gy1'), fns: st.fns.filter(f => f.e.trim()).map(f => ({ e: f.e.trim(), c: f.c })), par: st.par, pts, grid: C(root, 'gGrid') ? 1 : 0, num: C(root, 'gNum') ? 1 : 0, leg: C(root, 'gLeg') ? 1 : 0, ic: C(root, 'gIc') ? 1 : 0, deg: C(root, 'gDeg') ? 1 : 0, fill: C(root, 'gFill') ? 1 : 0 };
        if (!(d.xmax > d.xmin) || !(d.ymax > d.ymin)) throw new Error('حدود الرسم غير صحيحة: يجب أن تكون القيمة العليا أكبر من الدنيا');
        let warn = ''; d.fns.forEach(f => { try { MX.parseEq(f.e, !!d.deg) } catch (er) { warn = warn || `«${f.e}»: ${er.message}` } });
        const o = mk('graph', old, d); o.warn = warn; return o;
      },
      done: cb
    });
  };

  /* ================================================================= number line */
  const letters = 'ABCDEFGHIJKLMNOP';
  ED.nl = function (old, cb) {
    const d0 = old ? old.d : {}, mode0 = d0.mode || 'int';
    const pts0 = (d0.pts || []).map(p => `${p.src != null ? p.src : p.v} ${p.l || ''}`.trim()).join('\n');
    const jp0 = (d0.jumps || []).map(j => `${j.a} ${j.b} ${j.l || ''}`.trim()).join('\n');
    const in0 = (d0.ints || []).map(q => `${q.oa ? '(' : '['}${q.a == null ? '-inf' : q.a}, ${q.b == null ? 'inf' : q.b}${q.ob ? ')' : ']'}`).join('\n');
    dlg({
      title: 'خط الأعداد', edit: !!old,
      form: `<div class="mxgrid4">${H.row('من', H.num('nA', d0.a != null ? d0.a : 0))}${H.row('إلى', H.num('nB', d0.b != null ? d0.b : 10))}${H.row('خطوة الترقيم', H.num('nS', d0.st != null ? d0.st : 1, 0, null, 'any'))}${H.row('أجزاء بين كل رقمين', H.num('nSub', d0.sub || 0, 0, 9, 1))}</div>
        ${H.row('نوع الأرقام', H.sel('nMode', [['int', 'صحيحة'], ['dec', 'عشرية'], ['frac', 'كسور']], mode0))}
        <div id="nFr" ${mode0 === 'frac' ? '' : 'hidden'}>${H.row('المقام', H.num('nDen', d0.den || 4, 1, 24, 1))}${H.chk('nMixed', 'أعداد كسرية (٢ ١/٢)', !!d0.mixed)}${H.chk('nRaw', 'بدون اختصار (٢/٤)', !!d0.raw)}</div>
        ${H.chk('nLab', 'إظهار الأرقام', d0.lab !== 0)}
        <div class="mxsec">نقاط: القيمة ثم الاسم (سطر لكل نقطة)</div>${H.area('nPts', pts0, 3, '3/4 A\n2.5 B')}
        ${H.row('قيمة النقطة', H.sel('nSv', [['0', 'لا تُظهر'], ['1', 'اكتب القيمة فوق الحرف'], ['2', 'علامة ؟ (ليجدها الطلاب)']], (d0.pts && d0.pts[0] && d0.pts[0].sv) || 0))}
        <div class="mxsec">قفزات: من ثم إلى ثم الكتابة</div>${H.area('nJp', jp0, 2, '0 3 +3')}
        <div class="mxsec">فترات: مثل [-1, 3) أو (2, inf)</div>${H.area('nIn', in0, 2, '[-1, 3)')}`,
      ready(root) { $('#nMode', root).addEventListener('change', () => { $('#nFr', root).hidden = V(root, 'nMode') !== 'frac' }) },
      get(root) {
        const mode = V(root, 'nMode'), den = clamp(+V(root, 'nDen') || 4, 1, 24); let a = toNum(V(root, 'nA'), 0), b = toNum(V(root, 'nB'), 10), st = toNum(V(root, 'nS'), 1);
        if (!(b > a)) throw new Error('الحد الأعلى يجب أن يكون أكبر من الأدنى'); if (!(st > 0)) throw new Error('الخطوة يجب أن تكون أكبر من صفر');
        if (mode === 'frac' && !$('#nS', root).dataset.touched && !old) { }
        if ((b - a) / st > 80) throw new Error('عدد العلامات كبير جدًا: كبّر الخطوة');
        const sv = +V(root, 'nSv');
        const pts = V(root, 'nPts').split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => { const m = l.match(/^(\S+)\s*(.*)$/); const v = toNum(m[1], NaN); return { v, src: m[1], l: m[2] || letters[i] || '', sv } }).filter(p => isFinite(p.v));
        const jumps = V(root, 'nJp').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(\S+)\s+(\S+)\s*(.*)$/); if (!m) return null; const A = toNum(m[1], NaN), B = toNum(m[2], NaN); return isFinite(A) && isFinite(B) ? { a: A, b: B, l: m[3], dn: B < A } : null }).filter(Boolean);
        const ints = V(root, 'nIn').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([\[\(])\s*([^,]+?)\s*,\s*([^\]\)]+?)\s*([\]\)])$/); if (!m) return null; const lo = /inf/i.test(m[2]) ? null : toNum(m[2], NaN), hi = /inf/i.test(m[3]) ? null : toNum(m[3], NaN); return (lo === null || isFinite(lo)) && (hi === null || isFinite(hi)) ? { a: lo, b: hi, oa: m[1] === '(', ob: m[4] === ')' } : null }).filter(Boolean);
        const d = { a, b, st, mode, den, sub: +V(root, 'nSub') || 0, lab: C(root, 'nLab') ? 1 : 0, mixed: C(root, 'nMixed') ? 1 : 0, raw: C(root, 'nRaw') ? 1 : 0, pts, jumps, ints };
        return mk('nl', old, d);
      },
      done: cb
    });
  };

  /* ================================================================= fraction models */
  ED.fr = function (old, cb) {
    const d0 = old ? old.d : {}, c0 = old ? old.c : '#2f5bd3';
    dlg({
      title: 'نماذج الكسور', edit: !!old,
      form: `${H.row('الشكل', H.sel('fKind', [['pie', 'دائرة'], ['bar', 'شريط'], ['grid', 'شبكة'], ['set', 'مجموعة عناصر'], ['wall', 'جدار الكسور']], d0.kind || 'pie'))}
        <div id="fNK" ${d0.kind === 'wall' ? 'hidden' : ''}><div class="mxgrid4">${H.row('البسط (المظلل)', H.num('fK', d0.k != null ? d0.k : 3, 0, 40, 1))}${H.row('المقام (الأجزاء)', H.num('fN', d0.n || 4, 1, 40, 1))}</div></div>
        <div id="fW" ${d0.kind === 'wall' ? '' : 'hidden'}>${H.row('المقامات (بفاصلة)', H.txt('fRows', (d0.rows || [1, 2, 3, 4, 6, 8]).join(', ')))}</div>
        ${H.chk('fLbl', 'كتابة الكسر', d0.lbl !== 0)}${H.row('اللون', H.colors('fC', c0, ['#2f5bd3', '#e0242f', '#1f9d55', '#e07b16', '#7b3fc4', '#0e9f9f']))}`,
      ready(root) { $('#fKind', root).addEventListener('change', () => { const w = V(root, 'fKind') === 'wall'; $('#fNK', root).hidden = w; $('#fW', root).hidden = !w }) },
      get(root) {
        const kind = V(root, 'fKind'), n = clamp(+V(root, 'fN') || 1, 1, 40), k = clamp(+V(root, 'fK') || 0, 0, n);
        const rows = list(V(root, 'fRows')).map(x => clamp(parseInt(x, 10) || 1, 1, 24)).slice(0, 12);
        const o = mk('fr', old, { kind, n, k, rows, lbl: C(root, 'fLbl') ? 1 : 0 }, { c: CV(root, 'fC') || '#2f5bd3' }); if (old) { const f = MX.sizeOf(old), nf = MX.sizeOf(o); if (old.d.kind !== kind && old.p) { const cx = (old.p[0] + old.p[2]) / 2, cy = (old.p[1] + old.p[3]) / 2; o.p = [cx - nf[0] / 2, cy - nf[1] / 2, cx + nf[0] / 2, cy + nf[1] / 2].map(Math.round) } } return o;
      },
      done: cb
    });
  };

  /* ================================================================= shapes and solids */
  const S2D = [['tri-right', 'قائم الزاوية'], ['tri-iso', 'متساوي الساقين'], ['tri-eq', 'متساوي الأضلاع'], ['tri-sca', 'مختلف الأضلاع'], ['sq', 'مربع'], ['rect', 'مستطيل'], ['par', 'متوازي أضلاع'], ['rho', 'معين'], ['trap', 'شبه منحرف'], ['kite', 'طائرة ورقية'], ['pent', 'خماسي'], ['hex', 'سداسي'], ['hept', 'سباعي'], ['oct', 'ثماني'], ['circ', 'دائرة'], ['semi', 'نصف دائرة'], ['sector', 'قطاع دائري']];
  const S3D = [['cube', 'مكعب'], ['cuboid', 'متوازي مستطيلات'], ['tprism', 'منشور ثلاثي'], ['cyl', 'أسطوانة'], ['cone', 'مخروط'], ['pyr', 'هرم'], ['sph', 'كرة']];
  const hintSides = { 'tri-right': 'AB, BC, CA', sq: 'AB, BC, CD, DA', rect: 'AB, BC, CD, DA' };
  function shapeEd(list0, title) {
    return function (old, cb) {
      const d0 = old ? old.d : {}, first = d0.s || list0[0][0], c0 = old ? old.c : COLS[0];
      dlg({
        title, edit: !!old,
        form: `<div class="mxgal" id="shG">${list0.map(([k, n]) => `<button type="button" data-s="${k}" class="${k === first ? 'on' : ''}" title="${n}"><canvas width="132" height="104"></canvas><span>${n}</span></button>`).join('')}</div><input type="hidden" id="shS" value="${first}">
          <div id="shV">${H.row('أسماء الرؤوس (مثل ABC أو فارغ)', H.txt('shVt', d0.v == null ? '' : (Array.isArray(d0.v) ? d0.v.join('') : d0.v), 'dir="ltr" placeholder="تلقائي"'))}</div>
          ${H.row('أطوال الأضلاع / الأبعاد (بفاصلة بالترتيب)', H.txt('shSd', (d0.sd || []).join(', '), 'placeholder="٣ سم, ٤ سم, ٥ سم"'))}
          <div id="shA">${H.row('قياسات الزوايا (بفاصلة)', H.txt('shAn', (d0.an || []).join(', '), 'dir="ltr" placeholder="90°, 45°, 45°"'))}</div>
          <div id="shC" hidden>${H.row('الدائرة: ما يُرسم', H.sel('shShow', [['r', 'نصف القطر'], ['d', 'القطر'], ['n', 'بدون']], d0.show || 'r'))}${H.row('نص نصف القطر/القطر', H.txt('shR', d0.r == null ? '' : d0.r, 'dir="ltr" placeholder="r"'))}</div>
          <div id="shSec" hidden>${H.row('زاوية القطاع', H.num('shAng', d0.ang || 70, 1, 359, 1))}</div>
          <div id="shCu" hidden><div class="mxgrid4">${H.row('الطول', H.num('shL', d0.rl || 1.5, .3, 4, '.1'))}${H.row('العرض', H.num('shW', d0.rw || 1, .3, 4, '.1'))}${H.row('الارتفاع', H.num('shH', d0.rh || 1, .3, 4, '.1'))}</div></div>
          <div class="mxopts" id="shO">${H.chk('shRt', 'علامة الزاوية القائمة', d0.rt !== 0)}${H.chk('shTk', 'علامات تساوي الأضلاع', d0.tk !== 0)}</div>
          ${H.row('التظليل', H.colors('shF', d0.fill || '', FILLS))}${H.row('لون الخط', H.colors('shLc', c0))}`,
        ready(root, refresh) {
          const poly = k => /^(tri|sq|rect|par|rho|trap|kite|pent|hex|hept|oct)/.test(k);
          const thumbs = () => $$('#shG button', root).forEach(b => { const cv = $('canvas', b), c = cv.getContext('2d'); c.clearRect(0, 0, 132, 104); const o = { t: 'mx', k: 'sh', p: [0, 0, 340, 270], c: '#15213a', w: 7, d: { s: b.dataset.s, v: '', rt: 1, tk: 1 } }; c.save(); c.scale(132 / 340, 104 / 270); MX.draw(c, o, 1); c.restore() });
          const show = () => { const k = V(root, 'shS'); $('#shV', root).hidden = !poly(k) && k !== 'circ' && k !== 'semi' ? false : false; $('#shA', root).hidden = !poly(k); $('#shC', root).hidden = !(k === 'circ' || k === 'semi' || k === 'sector'); $('#shSec', root).hidden = k !== 'sector'; $('#shCu', root).hidden = k !== 'cuboid'; $('#shO', root).hidden = !poly(k) };
          thumbs(); show();
          $('#shG', root).addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; $$('#shG button', root).forEach(x => x.classList.toggle('on', x === b)); $('#shS', root).value = b.dataset.s; show(); refresh() });
        },
        get(root) {
          const s = V(root, 'shS'), vt = V(root, 'shVt').trim(), d = { s, fill: CV(root, 'shF') || '', sd: list(V(root, 'shSd')), an: list(V(root, 'shAn')) };
          if (vt !== '') d.v = vt.replace(/[\s,،]/g, ''); else if ($('#shVt', root).dataset.touched) d.v = '';
          if (!C(root, 'shRt')) d.rt = 0; if (!C(root, 'shTk')) d.tk = 0;
          if (s === 'circ' || s === 'semi' || s === 'sector') { d.show = V(root, 'shShow'); d.r = V(root, 'shR') || undefined; d.ang = +V(root, 'shAng') || 70 }
          if (s === 'cuboid') { d.rl = +V(root, 'shL'); d.rw = +V(root, 'shW'); d.rh = +V(root, 'shH') }
          const o = mk('sh', old, d, { c: CV(root, 'shLc') || COLS[0] }); if (old && old.p && old.d.s !== s) { const nf = MX.sizeOf(o), cx = (old.p[0] + old.p[2]) / 2, cy = (old.p[1] + old.p[3]) / 2; o.p = [cx - nf[0] / 2, cy - nf[1] / 2, cx + nf[0] / 2, cy + nf[1] / 2].map(Math.round) }
          return o;
        },
        done: cb
      });
    };
  }
  ED.sh = shapeEd(S2D, 'أشكال هندسية');
  ED.solid = shapeEd(S3D, 'مجسمات');
  ED.shEdit = (old, cb) => (/^(cube|cuboid|tprism|cyl|cone|pyr|sph)$/.test(old.d.s) ? ED.solid : ED.sh)(old, cb);

  /* ================================================================= angle */
  ED.ag = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'زاوية', edit: !!old,
      form: `${H.row('القياس بالدرجات', H.num('aD', d0.deg != null ? d0.deg : 60, 1, 359, 'any'))}<div class="mxchips">${[30, 45, 60, 90, 120, 135, 180, 270].map(x => `<button type="button" data-d="${x}">${MX.dig(x)}°</button>`).join('')}</div>
        ${H.row('أسماء الرؤوس (مثل BAC)', H.txt('aV', d0.v || '', 'dir="ltr" placeholder="ABC"'))}${H.row('نص القياس (اتركه فارغًا ليُكتب القياس)', H.txt('aL', d0.lb || '', 'dir="ltr" placeholder="x"'))}${H.row('لون الخط', H.colors('aC', old ? old.c : COLS[0]))}`,
      ready(root, refresh) { root.addEventListener('click', ev => { const b = ev.target.closest('[data-d]'); if (b) { $('#aD', root).value = b.dataset.d; refresh() } }) },
      get(root) { const deg = +V(root, 'aD'); if (!(deg > 0 && deg < 360)) throw new Error('القياس بين ١ و ٣٥٩'); return mk('ag', old, { deg, v: V(root, 'aV').trim(), lb: V(root, 'aL').trim() || undefined }, { c: CV(root, 'aC') || COLS[0] }) },
      done: cb
    });
  };

  /* ================================================================= vertical operations, long division */
  ED.vo = function (old, cb) {
    const d0 = old ? old.d : {};
    dlg({
      title: 'عمليات رأسية وقسمة طويلة', edit: !!old,
      form: `${H.row('العملية', H.sel('oOp', [['+', 'جمع +'], ['−', 'طرح −'], ['×', 'ضرب ×'], ['÷', 'قسمة طويلة ÷']], d0.op || '+'))}
        <div class="mxgrid4">${H.row('العدد الأول (المقسوم)', H.txt('oA', d0.a != null ? d0.a : '3456', 'dir="ltr" inputmode="decimal"'))}${H.row('العدد الثاني (المقسوم عليه)', H.txt('oB', d0.b != null ? d0.b : '789', 'dir="ltr" inputmode="decimal"'))}</div>
        <div class="mxopts">${H.chk('oHide', 'إخفاء الناتج (ليحلّه الطلاب)', d0.show === 0)}${H.chk('oSteps', 'إظهار الخطوات (ضرب وقسمة)', d0.steps == null ? true : !!d0.steps)}${H.chk('oCr', 'خانات الاستلاف/الحمل (جمع وطرح)', !!d0.cr)}</div>
        ${H.row('الحجم', `<input type="range" id="oZ" min="34" max="110" value="${old ? old.z || 56 : 56}">`)}${H.row('اللون', H.colors('oC', old ? old.c : COLS[0]))}
        <p class="mxhint">القسمة الطويلة تعمل بالأعداد الصحيحة. الأرقام العشرية متاحة في الجمع والطرح والضرب.</p>`,
      get(root) {
        const op = V(root, 'oOp'), a = V(root, 'oA').trim(), b = V(root, 'oB').trim(); if (!a || !b) throw new Error('اكتب العددين');
        if (op === '÷') { if (/[.٫]/.test(a + b)) throw new Error('القسمة الطويلة تقبل أعدادًا صحيحة فقط'); if (!(parseInt(b, 10) > 0)) throw new Error('المقسوم عليه يجب أن يكون أكبر من صفر') }
        const d = { op, a, b, show: C(root, 'oHide') ? 0 : 1, steps: C(root, 'oSteps') ? 1 : 0, cr: C(root, 'oCr') ? 1 : 0 };
        return mk('vo', old, d, { z: +V(root, 'oZ'), c: CV(root, 'oC') || COLS[0] });
      },
      done: cb
    });
  };

  /* ================================================================= table */
  ED.tb = function (old, cb) {
    const d0 = old ? old.d : {}, st = { r: d0.r || 4, c: d0.c || 3, cells: (d0.cells || [['x', 'y'], ['1', '2'], ['2', '4'], ['3', '6']]).map(r => r.slice()) };
    dlg({
      title: 'جدول', edit: !!old,
      form: `<div class="mxgrid4">${H.row('الصفوف', H.num('tR', st.r, 1, 14, 1))}${H.row('الأعمدة', H.num('tC', st.c, 1, 12, 1))}</div>
        <div class="mxchips"><button type="button" data-tp="val">جدول قيم (س، ص)</button><button type="button" data-tp="plc">جدول المنازل</button><button type="button" data-tp="mul">جدول ضرب</button><button type="button" data-tp="blank">فارغ</button></div>
        <div class="mxopts">${H.chk('tHr', 'تظليل الصف الأول', d0.hr !== 0)}${H.chk('tHc', 'تظليل العمود الأول', !!d0.hc)}</div><div id="tGrid" class="mxtg"></div>${H.row('لون الخطوط', H.colors('tCol', old ? old.c : COLS[0]))}
        <p class="mxhint">في الخلايا يمكنك كتابة كسور مثل 3/4 وأسس مثل x^2.</p>`,
      ready(root, refresh) {
        const grid = $('#tGrid', root);
        const build = () => { st.r = clamp(+V(root, 'tR') || 1, 1, 14); st.c = clamp(+V(root, 'tC') || 1, 1, 12); grid.style.setProperty('--cols', st.c); grid.innerHTML = Array.from({ length: st.r }, (_, j) => Array.from({ length: st.c }, (_, i) => `<input class="inp" data-j="${j}" data-i="${i}" dir="ltr" value="${e((st.cells[j] || [])[i] || '')}">`).join('')).join('') };
        build();
        root.addEventListener('input', ev => { const t = ev.target; if (t.id === 'tR' || t.id === 'tC') { build(); return } if (t.dataset && t.dataset.j != null) { const j = +t.dataset.j, i = +t.dataset.i; (st.cells[j] = st.cells[j] || [])[i] = t.value } });
        root.addEventListener('click', ev => {
          const b = ev.target.closest('[data-tp]'); if (!b) return; const k = b.dataset.tp;
          if (k === 'val') { st.cells = [['x', 'y'], ['1', '2'], ['2', '4'], ['3', '6']]; $('#tR', root).value = 4; $('#tC', root).value = 2 }
          else if (k === 'plc') { st.cells = [['آلاف', 'مئات', 'عشرات', 'آحاد'], ['', '', '', '']]; $('#tR', root).value = 2; $('#tC', root).value = 4 }
          else if (k === 'mul') { st.cells = Array.from({ length: 6 }, (_, j) => [`${j + 1} × 3`, `${(j + 1) * 3}`]); $('#tR', root).value = 6; $('#tC', root).value = 2 }
          else st.cells = [];
          build(); refresh();
        });
      },
      get(root) {
        const r = clamp(+V(root, 'tR') || 1, 1, 14), c = clamp(+V(root, 'tC') || 1, 1, 12), cells = Array.from({ length: r }, (_, j) => Array.from({ length: c }, (_, i) => (st.cells[j] || [])[i] || ''));
        const o = mk('tb', old, { r, c, cells, hr: C(root, 'tHr') ? 1 : 0, hc: C(root, 'tHc') ? 1 : 0 }, { c: CV(root, 'tCol') || COLS[0] });
        if (old && old.p && (old.d.r !== r || old.d.c !== c)) { const f = MX.sizeOf(o), cx = (old.p[0] + old.p[2]) / 2, cy = (old.p[1] + old.p[3]) / 2; o.p = [cx - f[0] / 2, cy - f[1] / 2, cx + f[0] / 2, cy + f[1] / 2].map(Math.round) }
        return o;
      },
      done: cb
    });
  };

  /* ================================================================= instruments (rotation, length…) */
  ED.inst = function (old, cb) {
    const k = old.k, d0 = old.d || {};
    let extra = '';
    if (k === 'ruler') extra = H.row('الطول', H.sel('iCm', [['10', '١٠ سم'], ['15', '١٥ سم'], ['20', '٢٠ سم'], ['30', '٣٠ سم']], d0.cm || 15)) + H.chk('iFl', 'التدريج من الأسفل', !!d0.fl);
    if (k === 'prot') extra = H.chk('iFull', 'منقلة دائرية كاملة (٣٦٠°)', !!d0.full);
    if (k === 'sqr') extra = H.row('النوع', H.sel('iK', [['sq45', '٤٥° - ٤٥° - ٩٠°'], ['sq3060', '٣٠° - ٦٠° - ٩٠°']], d0.k || 'sq45'));
    dlg({
      title: k === 'ruler' ? 'مسطرة' : k === 'prot' ? 'منقلة' : 'مثلث رسم', edit: true,
      form: `${extra}${H.row('زاوية الدوران (بالدرجات)', H.num('iA', old.a || 0, -360, 360, 'any'))}<div class="mxchips"><button type="button" data-a="-15">−١٥°</button><button type="button" data-a="-1">−١°</button><button type="button" data-a="0">٠°</button><button type="button" data-a="1">+١°</button><button type="button" data-a="15">+١٥°</button><button type="button" data-a="90">٩٠°</button></div>
        <p class="mxhint">يمكنك تدوير الأداة مباشرة على السبورة بالمقبض الدائري الذي يظهر أعلاها.</p>`,
      ready(root, refresh) { root.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b) return; const v = +b.dataset.a, i = $('#iA', root); i.value = v === 0 ? 0 : MX.clean((+i.value || 0) + v); refresh() }) },
      get(root) {
        const n = Object.assign({}, old, { a: ((+V(root, 'iA') || 0) % 360) }); n.d = Object.assign({}, d0);
        if (k === 'ruler') { const cm = +V(root, 'iCm'); if (cm !== (d0.cm || 15)) { const f = fr0(old.p), cx = (f[0] + f[2]) / 2, cy = (f[1] + f[3]) / 2, w = Math.min(1500, cm * 60), h = (f[3] - f[1]); n.p = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2].map(Math.round) } n.d.cm = cm; n.d.fl = C(root, 'iFl') ? 1 : 0 }
        if (k === 'prot') n.d.full = C(root, 'iFull') ? 1 : 0;
        if (k === 'sqr') n.d.k = V(root, 'iK');
        return n;
      },
      done: cb
    });
  };
  const fr0 = p => [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])];

  MX.EDU = { dlg, H, V, C, CV, mk, COLS, list, toNum, e, $, $$ };
  MX.reg('fm', 'صيغة رياضية', ED.fm); MX.reg('graph', 'رسم دوال', ED.graph); MX.reg('nl', 'خط الأعداد', ED.nl); MX.reg('fr', 'نموذج كسور', ED.fr);
  MX.reg('sh', 'شكل هندسي', ED.shEdit); MX.reg('ag', 'زاوية', ED.ag); MX.reg('vo', 'عملية حسابية', ED.vo); MX.reg('tb', 'جدول', ED.tb);
  MX.reg('ruler', 'مسطرة', ED.inst); MX.reg('prot', 'منقلة', ED.inst); MX.reg('sqr', 'مثلث رسم', ED.inst);
})(window);

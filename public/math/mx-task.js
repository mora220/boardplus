/* BoardPlus: challenges — questions that are answered by moving the tool itself, checked at once.
   Solo practice for anyone; or the teacher sends one set to the whole class (sessions/<code>/mxq) and follows every
   student live (sessions/<code>/mxr/<sid>). Everybody gets the same questions: they grow from one shared seed. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || !MX.LIVE || MX.TASKS) return;
  const LIVE = MX.LIVE, $ = (s, r) => (r || document).querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const say = (m, r) => { try { toast(m, r) } catch (e) { } }, esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), near = (a, b) => Math.abs(a - b) < 1e-6;
  const isP = v => { if (v < 2) return false; for (let q = 2; q * q <= v; q++) if (v % q === 0) return false; return true };
  const HR = ['', 'الواحدة', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة'];
  const cnt = (it, t, n) => it.filter(q => q.t === t && (n == null || !!q.n === n)).length, val = it => it.reduce((s, q) => s + (q.v || 0), 0);
  const inv = it => it.reduce((s, q) => s + 1 / q.v, 0);
  const CUR = { sar: ['ريال', [500, 200, 100, 50, 20, 10, 5], [2, 1, .5, .25]], egp: ['جنيه', [200, 100, 50, 20, 10, 5], [1, .5, .25]], aed: ['درهم', [500, 200, 100, 50, 20, 10, 5], [1, .5, .25]], kwd: ['دينار', [20, 10, 5, 1], [.5, .25]], qar: ['ريال', [500, 200, 100, 50, 10, 5, 1], [.5, .25]], jod: ['دينار', [50, 20, 10, 5, 1], [.5, .25]], mad: ['درهم', [200, 100, 50, 20], [10, 5, 2, 1, .5]] };

  /* each generator: (r: 0..1 random, lv: 1..3, e: {n: digits, f: formula picture, cur}) -> { q, o, ok(d), sol, hint, bar, sl } */
  const TK = MX.TASKS = {
    clock: { name: 'الساعة', st: 'p', lv: ['ربع ونصف', 'خمس دقائق', 'أي دقيقة'], gen(R, lv, e) {
      const h = 1 + R(12), m = lv === 1 ? R(4) * 15 : lv === 2 ? R(12) * 5 : R(60), nx = h % 12 + 1, w = m === 0 ? HR[h] + ' تمامًا' : m === 15 ? HR[h] + ' والربع' : m === 30 ? HR[h] + ' والنصف' : HR[nx] + ' إلا ربعًا';
      return { q: `اضبط الساعة على ${lv === 1 ? 'الساعة ' + w : `<b dir="ltr">${e.n(h + ':' + String(m).padStart(2, '0'))}</b>`}`, o: { k: 'clock', d: { h: h === 12 && !m ? 6 : 12, m: 0 } }, ok: d => d.h % 12 === h % 12 && d.m === m, sol: { h, m }, hint: 'العقرب القصير للساعات والطويل للدقائق، وكل رقم = ' + e.n(5) + ' دقائق' } } },
    fr: { name: 'تلوين الكسور', st: 'pm', lv: ['كسر مباشر', 'كسر مكافئ', 'نسبة وعشري'], gen(R, lv, e) {
      const kind = ['pie', 'bar', 'grid'][R(3)]; let n, k, t; if (lv === 1) { n = 3 + R(6); k = 1 + R(n - 1); t = e.f(`${k}/${n}`) } else if (lv === 2) { const b = 2 + R(4), a = 1 + R(b - 1), g = gcd(a, b), mu = 2 + R(b > 4 ? 1 : 2); n = b * mu; k = a * mu; t = e.f(`${a / g}/${b / g}`) } else { const [a, b, s] = [[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 5, 20], [2, 5, 40], [3, 5, 60], [4, 5, 80], [3, 10, 30], [7, 10, 70], [9, 10, 90]][R(10)]; n = b === 2 ? 8 : b === 4 ? 8 : 10; k = n * a / b; t = `<b>${R(2) ? e.n(s) + '٪' : e.n(String(s / 100))}</b>` }
      return { q: `لوّن ${t} من الشكل`, o: { k: 'fr', d: { kind, n, k: 0, sel: [], lbl: 0 } }, ok: d => (d.sel ? d.sel.length : d.k) === k, sol: { k, sel: null }, hint: `الشكل مقسوم إلى ${e.n(n)} أجزاء متساوية` } } },
    nl: { name: 'خط الأعداد', st: 'pm', lv: ['حتى ٢٠', 'أعداد صحيحة', 'أعداد عشرية'], gen(R, lv, e) {
      const S = lv === 1 ? { a: 0, b: 20, st: 10, sub: 9 } : lv === 2 ? { a: -10, b: 10, st: 5, sub: 4 } : { a: 0, b: 2, st: 1, sub: 9 }, f = S.st / (S.sub + 1); let v; do v = S.a + Math.round(R(Math.round((S.b - S.a) / f) + 1)) * f; while (near(v % S.st, 0)); v = Math.round(v * 10) / 10; if (lv === 2 && v > 0 && R(3)) v = -v;
      return { q: `اسحب النقطة إلى ${e.f(String(v))}`, o: { k: 'nl', d: Object.assign({ pts: [{ v: S.a, sv: 0 }] }, S), p: [0, 0, 900, 170] }, ok: d => near((d.pts[0] || {}).v, v), sol: { pts: [{ v, sv: 1 }] }, hint: 'احسب قيمة كل تدريج صغير أولًا' } } },
    ag: { name: 'رسم الزوايا', st: 'pm', lv: ['زوايا مشهورة', 'تقدير بفارق ٦°', 'تقدير بفارق ٣°'], gen(R, lv, e) {
      const v = lv === 1 ? [45, 90, 135, 180][R(4)] : 20 + R(lv === 2 ? 15 : 30) * (lv === 2 ? 10 : 5), tol = lv === 3 ? 3 : 6;
      return { q: `اسحب الضلع لترسم زاوية قياسها <b>${e.n(v)}°</b>`, o: { k: 'ag', d: { deg: 4 + R(3) * 2, lb: '؟' }, p: [0, 0, 560, 400] }, ok: d => Math.abs(d.deg - v) <= tol, sol: { deg: v, lb: null }, hint: 'الزاوية القائمة ٩٠° مثل ركن الورقة — قارن بها', now: d => `زاويتك ${e.n(d.deg)}°`, exact: { deg: v, lb: null } } } },
    dn: { name: 'قطع دينز', st: 'p', lv: ['عشرات وآحاد', 'مئات', 'طرح بالكسر'], gen(R, lv, e) {
      if (lv === 3) { const a = 21 + R(29), b = 1 + R(9) + R(2) * 10, x = a - b, it = []; if (x < 1 || a % 10 >= b % 10) return TK.dn.gen(R, lv, e); for (let i = 0; i < Math.floor(a / 10); i++) it.push({ t: 'r', x: 70 + i * 52, y: 190, a: 0 }); for (let i = 0; i < a % 10; i++) it.push({ t: 'u', x: 380 + (i % 3) * 40, y: 90 + Math.floor(i / 3) * 40, a: 0 }); return { q: `أمامك ${e.n(a)}. احذف منها ما يساوي <b>${e.n(b)}</b>`, o: { k: 'mani', d: { set: 'dn', items: it, hd: 0 }, p: [0, 0, 760, 470] }, ok: d => cnt(d.items, 'u') + cnt(d.items, 'r') * 10 === x, sol: { items: tens(x) }, hint: 'المس العشرة مرتين لتكسرها ١٠ آحاد، ثم احذف', bar: [] } }
      const v = lv === 1 ? 11 + R(80) : 100 + R(300); return { q: `كوّن العدد <b>${e.n(v)}</b> بأقل عدد من القطع`, o: { k: 'mani', d: { set: 'dn', items: [], hd: 0 }, p: [0, 0, lv === 1 ? 760 : 1040, lv === 1 ? 470 : 640] }, ok: d => { const u = cnt(d.items, 'u'), r = cnt(d.items, 'r'), f = cnt(d.items, 'f'); return u + r * 10 + f * 100 === v && u < 10 && r < 10 }, sol: { items: tens(v) }, hint: 'كل ١٠ آحاد = عشرة واحدة', bar: [['ad:u', 'واحد'], ['ad:r', 'عشرة']].concat(lv === 1 ? [] : [['ad:f', 'مئة']]) } } },
    fb: { name: 'جمع الكسور بالقطع', st: 'pm', lv: ['كوّن الكسر', 'قطعتان مختلفتان', 'أكمل الواحد'], gen(R, lv, e) {
      const mk = L => { let X = 40; return L.map(v => { const w = 720 / v, q = { t: 'fb', v, x: Math.round((X + w / 2) * 10) / 10, y: 91, a: 0 }; X += w; return q }) }, bar = [2, 3, 4, 6, 8, 12].map(v => ['ad:fb.' + v, e.f('1/' + v)]), o = { k: 'mani', d: { set: 'fb', items: [], hd: 0 }, p: [0, 0, 800, 330] };
      if (lv === 1) { const n = [3, 4, 6, 8][R(4)], k = 2 + R(n - 2), g = gcd(k, n); return { q: `كوّن ${e.f(`${k / g}/${n / g}`)} برصّ قطع الكسور`, o, bar, ok: d => near(inv(d.items), k / n), sol: { items: mk(Array(k).fill(n)) }, hint: 'الإطار المتقطع هو الواحد الصحيح' } }
      if (lv === 2) { const L = [[2, 4], [2, 3], [3, 6], [4, 8], [2, 8], [3, 4], [6, 12], [2, 6], [3, 12], [4, 12]][R(10)], n = L[0] + L[1], m = L[0] * L[1], g = gcd(n, m); return { q: `كوّن ${e.f(`${n / g}/${m / g}`)} بقطعتين مختلفتين`, o, bar, ok: d => d.items.length === 2 && d.items[0].v !== d.items[1].v && near(inv(d.items), n / m), sol: { items: mk(L) }, hint: 'جرّب قطعة كبيرة ثم أكمل بقطعة أصغر' } }
      const S = [[2, 3, 6], [2, 4, 4], [3, 3, 3], [2, 6, 3], [4, 4, 2], [3, 6, 2]][R(6)], v = S[0]; return { q: `ابدأ بقطعة ${e.f('1/' + v)} وأكمل حتى الواحد الصحيح بنوع آخر من القطع`, o: Object.assign({}, o, { d: { set: 'fb', items: mk([v]), hd: 0 } }), bar, ok: d => near(inv(d.items), 1) && d.items.some(q => q.v === v) && new Set(d.items.map(q => q.v)).size > 1, sol: { items: mk(v === 3 ? [3, 2, 6] : v === 4 ? [4, 4, 2] : [2, 4, 4]) }, hint: 'املأ الإطار المتقطع كله' } } },
    ct: { name: 'الأعداد الصحيحة', st: 'm', lv: ['جمع عددين', 'أعداد أكبر', 'تمثيل بعدد محدد'], gen(R, lv, e) {
      const row = (p, q) => [...Array(p).keys()].map(i => ({ t: 'ct', x: 60 + (i % 10) * 62, y: 90 + Math.floor(i / 10) * 62, a: 0 })).concat([...Array(q).keys()].map(i => ({ t: 'ct', n: 1, x: 60 + (i % 10) * 62, y: 240 + Math.floor(i / 10) * 62, a: 0 }))), bar = [['ad:ct', '🟡 +'], ['ad:ct-', '🔴 −'], ['zp1', '⚖ احذف زوجًا صفريًا']], p0 = [0, 0, 680, 380];
      if (lv === 3) { const v = R(9) - 4, n = Math.abs(v) + 2 * (1 + R(3)); return { q: `مثّل العدد ${e.f(String(v))} باستخدام <b>${e.n(n)}</b> عدّادات بالضبط`, o: { k: 'mani', d: { set: 'ct', items: [], hd: 0 }, p: p0 }, bar: bar.slice(0, 2), ok: d => d.items.length === n && cnt(d.items, 'ct', false) - cnt(d.items, 'ct', true) === v, sol: { items: row((n + v) / 2, (n - v) / 2) }, hint: 'إضافة موجب مع سالب لا تغيّر القيمة' } }
      const mx = lv === 1 ? 5 : 9, a = 1 + R(mx), b = 1 + R(mx); return { q: `أوجد ناتج ${e.f(`${a} + (-${b})`)} بحذف الأزواج الصفرية`, o: { k: 'mani', d: { set: 'ct', items: row(a, b), hd: 0 }, p: p0 }, bar, ok: d => { const p = cnt(d.items, 'ct', false), q = cnt(d.items, 'ct', true); return p - q === a - b && Math.min(p, q) === 0 }, sol: { items: row(Math.max(0, a - b), Math.max(0, b - a)) }, hint: 'كل موجب مع سالب = صفر، فاحذفهما معًا' } } },
    cp: { name: 'المستوى الإحداثي', st: 'pms', lv: ['الربع الأول', 'كل الأرباع', 'أكمل الشكل'], gen(R, lv, e) {
      const p0 = [0, 0, 600, 600]; if (lv === 3) { const x = -5 + R(5), y = -5 + R(5), w = 3 + R(4), h = 3 + R(4), s = R(2), P = s ? [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] : [[x, y], [x + w, y], [x + w + 1, y + h], [x + 1, y + h]], k = R(4), a = P[k]; return { q: `ضع الرأس الرابع ليكتمل ${s ? 'المستطيل' : 'متوازي الأضلاع'}`, o: { k: 'mani', d: { set: 'cp', R: 7, items: P.filter((_, i) => i !== k).map(q => ({ x: q[0], y: q[1] })) }, p: p0 }, ok: d => d.items.length === 4 && d.items.some(q => q.x === a[0] && q.y === a[1]) || (!s && d.items.length === 4 && para(d.items)), sol: { items: P.map(q => ({ x: q[0], y: q[1] })), join: 1 }, hint: 'الضلعان المتقابلان متوازيان ومتساويان' } }
      const x = lv === 1 ? 1 + R(6) : R(13) - 6, y = lv === 1 ? 1 + R(6) : R(13) - 6; return { q: `ضع نقطة عند ${e.f(`(${x}, ${y})`)}`, o: { k: 'mani', d: { set: 'cp', R: 6, items: [], lb: 0 }, p: p0 }, ok: d => d.items.length === 1 && d.items[0].x === x && d.items[0].y === y, sol: { items: [{ x, y }], lb: 1 }, hint: `العدد الأول على محور ${MX.sy('x', e.nt)} والثاني على محور ${MX.sy('y', e.nt)}` } } },
    hund: { name: 'لوحة المئة', st: 'p', lv: ['جمع وطرح', 'مضاعفات', 'أعداد أولية'], gen(R, lv, e) {
      let S, q, h; if (lv === 1) { const a = 21 + R(50), b = 11 + R(29), s = R(2); S = [s ? a + b : a > b ? a - b : a + b]; q = `لوّن ناتج ${e.f(`${a} ${S[0] === a + b ? '+' : '-'} ${b}`)}`; h = 'النزول صفًا = زيادة ١٠' } else if (lv === 2) { const m = 4 + R(9), t = m * (4 + R(3)); S = []; for (let v = m; v <= t; v += m) S.push(v); q = `لوّن كل مضاعفات <b>${e.n(m)}</b> من ${e.n(m)} حتى ${e.n(t)}`; h = 'لاحظ النمط الذي ترسمه المضاعفات' } else { const a = 10 * (1 + R(7)); S = []; for (let v = a; v <= a + 20; v++) if (isP(v)) S.push(v); q = `لوّن الأعداد الأولية بين ${e.n(a)} و ${e.n(a + 20)}`; h = 'الأولي له قاسمان فقط: ١ ونفسه' }
      return { q, o: { k: 'hund', d: { from: 1, mk: [], n: 0 }, p: [0, 0, 640, 640] }, ok: d => (d.mk || []).length === S.length && S.every(v => d.mk.includes(v)), sol: { mk: S }, hint: h } } },
    mn: { name: 'النقود', st: 'p', lv: ['كوّن المبلغ', 'بأقل عدد', 'بالأجزاء'], gen(R, lv, e) {
      const C = CUR[e.cur] || CUR.sar, all = C[1].concat(C[2]).sort((a, b) => b - a), one = all.includes(1); let v = lv === 1 ? 5 * (2 + R(18)) : lv === 2 ? 11 + R(180) : 5 + R(60) + (R(3) + 1) * .25; if (!one) v = Math.round(v / 5) * 5; if (lv === 3 && !all.includes(.25)) v = Math.floor(v) + .5; let r = v, L = []; all.forEach(c => { while (r + 1e-9 >= c) { L.push(c); r = Math.round((r - c) * 1000) / 1000 } }); const it = L.map((c, i) => ({ t: C[1].includes(c) ? 'mn' : 'mc', v: c, x: 110 + (i % 5) * 184, y: 70 + Math.floor(i / 5) * 92, a: 0 }));
      return { q: `ادفع <b>${e.n(v)} ${MX.unit(v, C[0])}</b>${lv === 2 ? ' بأقل عدد من القطع' : ''}`, o: { k: 'mani', d: { set: 'mn', cur: e.cur, items: [], hd: 0 }, p: [0, 0, 960, 400] }, ok: d => near(val(d.items), v) && (lv !== 2 || d.items.length === L.length), sol: { items: it }, hint: 'ابدأ بأكبر ورقة لا تزيد عن المبلغ', bar: all.filter(c => c <= Math.max(v, 1) * 1.6).map(c => [`ad:${C[1].includes(c) ? 'mn' : 'mc'}.${c}`, e.n(c)]) } } },
    bal: { name: 'حل المعادلات', st: 'ms', lv: ['خطوة واحدة', 'خطوتان', 'المجهول في الطرفين'], gen(R, lv, e) {
      const xv = 1 + R(lv === 1 ? 9 : 6), lx = lv === 1 ? 1 : 2 + R(2), rx = lv === 3 ? 1 + R(lx - 1) : 0, ln = 1 + R(6), q = { xv, lx, ln, rx, rn: (lx - rx) * xv + ln }, S = (x, n) => (x ? (x === 1 ? '' : x) + 'x' : '') + (n || !x ? (x ? (n < 0 ? ' - ' + -n : ' + ' + n) : n) : ''), X = MX.sy('x', e.nt);
      return { q: `حل المعادلة ${e.f(`${S(lx, ln)} = ${S(rx, q.rn)}`)}`, o: { k: 'bal', d: { q, l: S(lx, ln), r: S(rx, q.rn), t: 'eq' } }, auto: 1, ok: d => d.q.lx === 1 && d.q.ln === 0 && d.q.rx === 0, sol: { q: { xv, lx: 1, ln: 0, rx: 0, rn: xv }, l: 'x', r: String(xv), t: 'eq' }, hint: `تخلّص من الأعداد أولًا، ثم اقسم على معامل ${X}`, bar: [['b:n:-1', '−' + e.n(1) + ' من الطرفين'], ['b:n:1', '+' + e.n(1)]].concat(lv === 3 ? [['b:x:-1', '−' + X + ' من الطرفين']] : [], lv > 1 ? [['b:d:0', '÷ معامل ' + X]] : []) } } },
    g3: { name: 'المكعبات والمناظر', st: 'pm', lv: ['ابنِ بالأبعاد', 'ابنِ بالحجم', 'من المناظر'], gen(R, lv, e) {
      const G = MX.G3, n = G.N, o = { k: 'g3', d: { m: 'cub', h: '', r: [28, 328], vw: 0 } }, bar = [['md:+', '➕ أضف'], ['md:-', '➖ احذف']], bx = d => G.isBox(G.hs(d));
      if (lv === 1) { const l = 2 + R(3), w = 1 + R(3), h = 1 + R(3), S = [l, w].sort().join(); return { q: `ابنِ متوازي مستطيلات طوله <b>${e.n(l)}</b> وعرضه <b>${e.n(w)}</b> وارتفاعه <b>${e.n(h)}</b>`, o, bar, ok: d => { const b = bx(d); return !!b && [b[0], b[1]].sort().join() === S && b[2] === h }, sol: { h: G.box(l, w, h) }, hint: `الطبقة الواحدة فيها ${e.n(l * w)} مكعبات` } }
      if (lv === 2) { const [l, w, h] = [[3, 2, 2], [4, 2, 2], [3, 3, 2], [4, 3, 2], [2, 2, 2], [3, 2, 3], [5, 2, 2], [4, 2, 3], [3, 3, 3], [5, 3, 2]][R(10)], v = l * w * h; return { q: `ابنِ متوازي مستطيلات حجمه <b>${e.n(v)}</b> وحدة مكعبة وارتفاعه <b>${e.n(h)}</b>`, o, bar, ok: d => { const b = bx(d); return !!b && b[2] === h && b[0] * b[1] * b[2] === v }, sol: { h: G.box(l, w, h) }, hint: `مساحة القاعدة = الحجم ÷ الارتفاع = ${e.n(v / h)}` } }
      const H = Array(n * n).fill(0), k = 4 + R(3); let x = 1, y = 1; for (let i = 0; i < k; i++) { const c = y * n + x; H[c] = Math.min(3, H[c] + 1); const q = [[1, 0], [0, 1], [-1, 0], [0, 0]][R(4)]; x = clamp(x + q[0], 0, 3); y = clamp(y + q[1], 0, 3) } const V = G.views(H), T = G.trim(V); return { q: 'ابنِ مجسمًا له المناظر الثلاثة المرسومة', o: { k: 'g3', d: { m: 'cub', h: '', r: [28, 328], tv: V } }, tall: [0, 0, 640, 930], bar, ok: d => G.trim(G.views(G.hs(d))) === T, sol: { h: H.join('') }, hint: 'ابدأ بالمنظر من أعلى لتعرف أماكن الأعمدة، ثم حدد ارتفاعها' } } },
    cas: { name: 'حل بالخطوات', st: 'ms', lv: ['خطوتان', 'أقواس وطرفان', 'تربيعية'], gen(R, lv, e) {
      const nz = n => { let v; do v = R(2 * n + 1) - n; while (!v); return v }, s = v => v < 0 ? ` - ${-v}` : ` + ${v}`, x = nz(lv === 1 ? 9 : 6); let src;
      if (lv === 1) { const a = 2 + R(7), b = nz(9); src = `${a}x${s(b)} = ${a * x + b}` } else if (lv === 2) { const a = 2 + R(4), b = nz(5); if (R(2)) { let c = 1 + R(5); if (c === a) c++; src = `${a}(x${s(b)}) = ${c === 1 ? '' : c}x${s(a * (x + b) - c * x || 0)}`.replace(' + 0', '') } else { const m = 2 + R(4), X = x * m; src = `x/${m}${s(b)} = ${x + b}` } } else { let y; do y = nz(6); while (y === -x); src = `x^2${s(-(x + y)).replace(/ ([+-]) 1$/, ' $1 ')}x${s(x * y)} = 0` }
      return { q: `حل المعادلة ${e.f(src)} واكتب خطواتك`, o: { k: 'cas', d: { src, ms: 'me', tk: 1, my: [] } }, inp: 1, ok: d => { const m = (d.my || [])[(d.my || []).length - 1]; return !!(m && m.ok && m.done) }, slip: d => d.bad > 0, sol: { ms: 'sol', n: 99 }, hint: d => MX.CAS.hintOf(d) } } },
    at: { name: 'تمثيل المقادير', st: 'ms', lv: ['حد وعدد', 'مع السالب', 'تربيعي'], gen(R, lv, e) {
      const c2 = lv === 3 ? 1 + R(2) : 0, sg = () => lv > 1 && R(2) ? -1 : 1, c1 = (1 + R(3)) * sg(), c0 = (1 + R(5)) * sg(), t = (c, s) => { const a = Math.abs(c); return (a === 1 && s ? '' : a) + s }, ex = (c2 ? t(c2, 'x^2') + (c1 < 0 ? ' - ' : ' + ') : c1 < 0 ? '-' : '') + t(c1, 'x') + (c0 < 0 ? ' - ' : ' + ') + Math.abs(c0), it = []; let x = 90; for (let i = 0; i < c2; i++) { it.push({ t: 'ax2', x, y: 120, a: 0 }); x += 130 } x += 0; for (let i = 0; i < Math.abs(c1); i++) { it.push({ t: 'ax', x, y: 120, a: 0, n: c1 < 0 ? 1 : 0 }); x += 52 } for (let i = 0; i < Math.abs(c0); i++) it.push({ t: 'a1', x: x + 20 + (i % 3) * 48, y: 90 + Math.floor(i / 3) * 48, a: 0, n: c0 < 0 ? 1 : 0 });
      return { q: `مثّل المقدار ${e.f(ex)} بالقطع`, o: { k: 'mani', d: { set: 'at', items: [], hd: 0 }, p: [0, 0, 760, 330] }, ok: d => ['ax2', 'ax', 'a1'].every((k, i) => cnt(d.items, k, false) - cnt(d.items, k, true) === [c2, c1, c0][i]), sol: { items: it }, hint: 'القطعة الحمراء سالبة', bar: (lv === 3 ? [['ad:ax2', e.f('x^2', 18)]] : []).concat([['ad:ax', e.f('x', 18)], ['ad:a1', e.n(1)]], lv > 1 ? [['ad:ax-', '🔴 ' + e.f('-x', 18)], ['ad:a1-', '🔴 ' + e.f('-1', 18)]] : []) } } },
    graph: { name: 'طابق الرسم', st: 'ms', lv: ['إزاحة مستقيم', 'ميل ومقطع', 'قطع مكافئ'], gen(R, lv, e) {
      const nz = n => { let v; do v = R(2 * n + 1) - n; while (!v); return v }, a = lv === 1 ? 1 : lv === 2 ? nz(3) : nz(2), b = nz(4), f = lv === 3 ? 'x^2' : 'x', eq = (p, q) => `y=${p}*${f}+${q}`;
      return { q: `حرّك الشرائح حتى ينطبق رسمك الأزرق على الأحمر`, o: { k: 'graph', d: { fns: [{ e: eq(`(${a})`, `(${b})`), c: '#e0242f' }, { e: eq('a', 'b'), c: '#2f5bd3' }], par: { a: lv === 1 ? 1 : lv === 2 ? 1 : (a > 0 ? -1 : 1), b: 0 }, xmin: -8, xmax: 8, ymin: -6, ymax: 6, leg: 0 }, p: [0, 0, 720, 540] }, sl: (lv === 1 ? [] : [['p:a', MX.sy('a', e.nt), -4, 4, 1]]).concat([['p:b', MX.sy('b', e.nt), -6, 6, 1]]), top: e.f(`y = ${lv === 1 ? '' : 'a '}${f} + b`, 24), ok: d => d.par.a === a && d.par.b === b, sol: { par: { a, b } }, hint: `${MX.sy('b', e.nt)} هو مكان القطع مع المحور الرأسي` } } },
    uc: { name: 'دائرة الوحدة', st: 's', lv: ['قيم ٠ و١', 'نصف', 'جذور وظل'], gen(R, lv, e) {
      const L = lv === 1 ? [['sin', '1', 1], ['sin', '-1', -1], ['cos', '-1', -1], ['cos', '0', 0]] : lv === 2 ? [['sin', '1/2', .5], ['sin', '-1/2', -.5], ['cos', '1/2', .5], ['cos', '-1/2', -.5]] : [['sin', 'sqrt(2)/2', Math.SQRT1_2], ['cos', '-sqrt(2)/2', -Math.SQRT1_2], ['cos', 'sqrt(3)/2', Math.sqrt(3) / 2], ['sin', '-sqrt(3)/2', -Math.sqrt(3) / 2], ['tan', '1', 1], ['tan', '-1', -1]], [f, t, v] = L[R(L.length)], s = [...Array(24).keys()].map(i => i * 15).find(a => Math.abs(Math[f](a * Math.PI / 180) - v) < 1e-6);
      return { q: `حرّك النقطة إلى زاوية فيها ${e.f(`${f} θ = ${t}`)}`, o: { k: 'uc', d: { deg: s === 15 ? 30 : 15, special: 1, vals: 0 }, p: [0, 0, 600, 600] }, ok: d => Math.abs(Math[f](d.deg * Math.PI / 180) - v) < .012, sol: { deg: s, vals: 1 }, hint: `${MX.sy('cos', e.nt)} أفقي و${MX.sy('sin', e.nt)} رأسي` } } }
  };
  const tens = v => { const it = []; let x = 0; for (let i = 0; i < Math.floor(v / 100); i++) it.push({ t: 'f', x: 140 + i * 40, y: 180 + i * 60, a: 0 }); x = v >= 100 ? 460 : 60; for (let i = 0; i < Math.floor(v / 10) % 10; i++) it.push({ t: 'r', x: x + i * 40, y: 190, a: 0 }); x += 440; if (v < 100) x = 60 + (Math.floor(v / 10) % 10) * 40 + 40; for (let i = 0; i < v % 10; i++) it.push({ t: 'u', x: x + (i % 3) * 34, y: 90 + Math.floor(i / 3) * 34, a: 0 }); return it };
  const para = P => { for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 1, 3, 2]]) if (P[a].x + P[c].x === P[b].x + P[d].x && P[a].y + P[c].y === P[b].y + P[d].y) return true; return false };
  const clone = o => JSON.parse(JSON.stringify(o));
  function build(c) {                         // the list of questions of one set
    const e = { n: t => MX.digOf(t, c.dg), nt: c.nt, cur: c.cur || 'sar', f: (s, z) => MX.fmImg(s, { z: z || 27, nt: c.nt, dg: c.dg, c: '#1d2640' }) }, out = [], seen = new Set();
    for (let i = 0; i < c.n; i++) { let q; const k = c.ks[i % c.ks.length]; for (let t = 0; t < 12; t++) { const r = rng(c.seed + i * 7919 + t * 104729), R = n => Math.floor(r() * n); q = TK[k].gen(R, c.lv, e); q.key = q.q + JSON.stringify(q.sol); if (!seen.has(q.key)) break } seen.add(q.key); q.k = k; out.push(q) }
    return out;
  }
  MX.taskBuild = build;

  /* =====================================================  playing (student or solo)  */
  let PL = null;
  MX.playBoards = () => PL ? [['q', PL.board]] : [];
  function stop(ask) { if (!PL) return; if (ask && PL.live && PL.i < PL.Q.length && !confirm('تخرج من التحدي؟ تقدر ترجع له بعدين.')) return; const p = PL; PL = null; p.el.remove(); p.ro.disconnect(); if (p.live && p.i < p.Q.length) chip(p.c) }
  function chip(c) { let b = $('#mxback'); if (b) b.remove(); b = document.createElement('button'); b.id = 'mxback'; b.type = 'button'; b.textContent = '🎯 ارجع للتحدي'; b.onclick = () => { b.remove(); play(c, true) }; document.body.appendChild(b) }
  function play(c, live, mine) {
    if (PL) { PL.el.remove(); PL.ro.disconnect(); PL = null } const bk = $('#mxback'); if (bk) bk.remove(); if (MX.liveClose) MX.liveClose(); if (MX.closeDock) MX.closeDock();
    const Q = build(c), el = document.createElement('div'); el.className = 'mxplay'; el.dir = 'rtl';
    el.innerHTML = `<div class="mxph"><b>🎯 ${esc(c.ks.length > 1 ? 'تحدي منوّع' : TK[c.ks[0]].name)}</b><div class="mxdots">${Q.map(() => '<i></i>').join('')}</div><button type="button" class="mxx" data-q="x" title="إغلاق">✕</button></div><div class="mxpq"></div><div class="mxqv"><div class="mxqh"></div></div><div class="mxsl"></div><div class="mxpb"></div><div class="mxpf"><span class="mxfb" aria-live="polite"></span><button type="button" class="go" data-q="ok">تحقّق ✓</button></div>`;
    document.body.appendChild(el);
    const board = new Board($('.mxqh', el), { layers: ['bg', 't'], target: 't', tool: () => ({ t: 'pen', c: '#000', w: 1 }), sink: { write() { }, remove() { } } }); board.locked = true; board.set('t', new Map());
    PL = { c, live, Q, el, board, i: 0, r: '', tr: 0, t0: Date.now(), id: 'q', done: false };
    if (mine && mine.id === c.id && mine.r) { PL.r = String(mine.r); PL.i = Math.min(Q.length, PL.r.length) }
    PL.ro = new ResizeObserver(fit); PL.ro.observe($('.mxqv', el));
    el.addEventListener('click', onClick); el.addEventListener('input', onSlide); el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-line]')) { e.preventDefault(); typed() } }); el.addEventListener('change', e => { if (e.target.matches('[data-rg]') && PL) PL.A.endLive() });
    /* tools that are tapped (hundred chart) */
    $('.mxqh', el).addEventListener('pointerdown', e => { if (!PL || PL.done) return; const o = PL.board.map.get('q'), L = o && LIVE[o.k]; if (!L || !L.tap || L.surface || L.knobs || e.target.closest('.mxkn')) return; const [x, y, w, h] = MX.toLocal(o, ...PL.board.pt(e)); L.tap(o, x, y, w, h, PL.A) }, true);
    show(); return PL;
  }
  function fit() {
    if (!PL) return; const v = $('.mxqv', PL.el), o = PL.board.map.get('q'); if (!o || !$('.mxqh', PL.el)) return; const b = MX.box(o), pad = 26, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2, s = Math.min(v.clientWidth / w, v.clientHeight / h), H0 = $('.mxqh', PL.el);
    Object.assign(H0.style, { width: W * s + 'px', height: H * s + 'px', left: (v.clientWidth - w * s) / 2 - (b[0] - pad) * s + 'px', top: (v.clientHeight - h * s) / 2 - (b[1] - pad) * s + 'px' }); PL.board.resize();
  }
  const fb = (t, c) => { const f = $('.mxfb', PL.el); f.innerHTML = t || ''; f.className = 'mxfb ' + (c || '') };
  function show() {
    const p = PL, el = p.el; if (p.i >= p.Q.length) return finish();
    const q = p.q = p.Q[p.i]; p.tr = 0; p.done = false; el.classList.remove('good', 'bad');
    const o = Object.assign({ t: 'mx', c: '#15213a', w: 4, nt: p.c.nt, dg: p.c.dg }, clone(q.o)); if (q.tall && innerHeight > innerWidth * 1.1) o.p = q.tall; const z = o.p ? [o.p[2], o.p[3]] : MX.sizeOf(o); o.p = [(W - z[0]) / 2, (H - z[1]) / 2, (W + z[0]) / 2, (H + z[1]) / 2].map(Math.round);
    p.board.clearHist(); p.board.set('t', new Map([['q', o]])); p.A = MX.liveApi(p.board, 'q', 'q');
    $('.mxpq', el).innerHTML = `<small>سؤال ${MX.digOf(p.i + 1, p.c.dg)} من ${MX.digOf(p.Q.length, p.c.dg)}</small><div>${q.q}</div>`;
    if (q.inp) $('.mxpb', el).innerHTML = `<div class="mxcin"><label class="mxcq"><input data-line dir="auto"${MX.CAS.IM()} autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="السطر التالي" aria-label="السطر التالي"></label><button type="button" class="ut" data-q="undo">↩</button></div>${MX.CAS.keys(p.A, o.d.src, 'data-key')}`;
    else $('.mxpb', el).innerHTML = (q.bar || []).map(([a, t]) => `<button type="button" data-act="${a}">${t}</button>`).join('') + (/^mani$/.test(q.o.k) && q.o.d.set !== 'cp' ? '<button type="button" class="ut" data-q="reset">🧹 من الأول</button>' : '') + '<button type="button" class="ut" data-q="undo">↩ تراجع</button>';
    $('.mxsl', el).innerHTML = (q.sl || []).length ? (q.top || '') + q.sl.map(([k, n, a, b, s]) => `<label><span>${n}</span><input type="range" dir="ltr" data-rg="${k}" min="${a}" max="${b}" step="${s}" value="${(o.d.par || {})[k.slice(2)] || 0}"><output>${MX.digOf(String((o.d.par || {})[k.slice(2)] || 0), p.c.dg)}</output></label>`).join('') : '';
    const go = $('.go', el); go.dataset.q = 'ok'; go.textContent = q.inp ? 'أضف السطر ✓' : 'تحقّق ✓'; fb(''); dots(); fit(); requestAnimationFrame(fit); if (MX.afterDraw) MX.afterDraw();
  }
  const dots = () => PL.el.querySelectorAll('.mxdots i').forEach((d, i) => { d.className = i < PL.r.length ? { 1: 'g', h: 'h', 0: 'b' }[PL.r[i]] : i === PL.i ? 'cur' : '' });
  const beep = L => { try { L.forEach(([f, t, d]) => SFX.tone(f, t, d, .16, 'sine')) } catch (e) { } };
  function mark(ch) { const p = PL; p.r += ch; p.done = true; dots(); if (p.live) try { DB.set(`sessions/${S.code}/mxr/${S.sid}`, { id: p.c.id, r: p.r, t: Math.round((Date.now() - p.t0) / 1000) }).catch(() => { }) } catch (e) { } }
  function next(d) { const p = PL; p.i++; setTimeout(() => { if (PL === p) show() }, d) }
  function check(auto) {
    const p = PL; if (!p || p.done) return; const o = p.board.map.get('q'); let ok = false; try { ok = !!p.q.ok(o.d) } catch (e) { }
    if (ok) { if (p.q.exact) p.board.map.set('q', Object.assign({}, o, { d: Object.assign({}, o.d, { lb: null }) })), p.board.mark('t'); mark(p.tr || (p.q.slip && p.q.slip(o.d)) ? 'h' : '1'); p.el.classList.add('good'); fb(['أحسنت! 🎉', 'ممتاز! ⭐', 'رائع! 👏', 'صحيح! ✅'][p.i % 4], 'g'); beep([[660, 0, .12], [880, .1, .16], [1175, .2, .22]]); return next(1150) }
    if (auto) return; p.tr++; p.el.classList.remove('bad'); void p.el.offsetWidth; p.el.classList.add('bad'); beep([[220, 0, .16], [180, .12, .2]]);
    if (p.tr === 1) return fb(`${p.q.now ? p.q.now(o.d) + ' — ' : ''}${p.q.inp ? 'لم تصل إلى الحل بعد' : 'حاول مرة ثانية'}. 💡 ${typeof p.q.hint === 'function' ? MX.CAS.html(p.A, p.q.hint(o.d)) : p.q.hint}`, 'b');
    mark('0'); p.A.set(p.q.sol); if (p.q.inp) { const z = p.board.map.get('q'); p.A.replace(Object.assign({}, z, { p: MX.CAS.fit(z, z.d) }), 1) } fb('هذه هي الإجابة الصحيحة — تأمّلها ثم أكمل', 'b'); const go = $('.go', p.el); go.dataset.q = 'nx'; go.textContent = 'التالي ←'; setTimeout(fit, 30);
  }
  function finish() {
    const p = PL, g = [...p.r].filter(c => c === '1').length, h = [...p.r].filter(c => c === 'h').length, n = p.Q.length, dg = t => MX.digOf(t, p.c.dg), st = g + h * .5 >= n * .9 ? 3 : g + h * .5 >= n * .6 ? 2 : 1;
    p.el.classList.remove('good', 'bad'); p.el.classList.add('end'); $('.mxpq', p.el).innerHTML = ''; $('.mxsl', p.el).innerHTML = ''; $('.mxpb', p.el).innerHTML = ''; dots();
    $('.mxqv', p.el).innerHTML = `<div class="mxend"><div class="mxstars">${'⭐'.repeat(st)}</div><h3>${st === 3 ? 'عمل رائع!' : st === 2 ? 'أحسنت، تقدّم جميل!' : 'محاولة جيدة، والتدريب يصنع الفرق'}</h3><p>صحيحة من أول مرة: <b>${dg(g)}</b> من ${dg(n)}${h ? ` · من المحاولة الثانية: <b>${dg(h)}</b>` : ''}</p></div>`;
    const go = $('.go', p.el); go.dataset.q = 'again'; go.textContent = p.live ? 'تدرّب أكثر 🔁' : 'مرة أخرى 🔁'; fb(p.live ? 'وصلت نتيجتك للمعلم' : '', 'g'); if (st > 1) try { confetti() } catch (e) { }
  }
  function onClick(e) {
    if (!PL) return; const b = e.target.closest('button'); if (!b) return; const q = b.dataset.q, p = PL;
    if (q === 'x') return stop(true); if (q === 'ok') return p.q.inp && $('[data-line]', p.el).value.trim() ? typed() : check(); if (q === 'nx') { p.i++; return show() }
    if (q === 'again') return play(Object.assign({}, p.c, { id: 'solo', seed: Math.floor(Math.random() * 1e9) }), false);
    if (q === 'reset') { if (!p.done) p.A.set(Object.assign({ sel: null, ms: null }, clone(p.q.o.d))); return }
    if (b.dataset.key) return MX.casType($('[data-line]', p.el), /^k:[xy]$/.test(b.dataset.key) ? p.A.sy(b.dataset.key[2]) : b.dataset.key.slice(2));
    if (q === 'undo') { if (!p.done && p.board.hist.length) p.board.undo(); if (p.q.inp) fit(); return }
    if (b.dataset.act && !p.done) { const o = p.board.map.get('q'), L = LIVE[o.k]; L.act(b.dataset.act, o, p.A, b); if (p.q.auto) check(true) }
  }
  /* a typed step: it is checked at once; reaching the answer finishes the question */
  function typed() { const p = PL, f = p && $('[data-line]', p.el); if (!f || p.done || !f.value.trim()) return; const v = MX.CAS.addLine(p.A, f.value); if (!v) return; if (v.ok) f.value = ''; fit(); fb(v.ok ? 'خطوة صحيحة ✓' : esc(v.why || 'راجع هذه الخطوة'), v.ok ? 'g' : 'b'); if (v.done) check(true); else f.focus({ preventScroll: true }) }
  function onSlide(e) { const t = e.target.closest('[data-rg]'); if (!t || !PL || PL.done) return; const o = PL.board.map.get('q'); t.parentElement.querySelector('output').textContent = MX.digOf(t.value, PL.c.dg); PL.A.setLive(LIVE[o.k].slide(t.dataset.rg, +t.value, o)) }

  /* =====================================================  choosing a set  */
  const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } };
  MX.openTasks = function (who, pre) {
    const s0 = LS('mx_task', { ks: ['fr'], lv: 1, n: 5, cur: 'sar' }), s = { ks: pre ? [pre] : s0.ks.filter(k => TK[k]), lv: s0.lv, n: s0.n, cur: s0.cur || 'sar' }, dg = MX.digits, D = t => MX.digOf(t, dg); if (!s.ks.length) s.ks = ['fr'];
    const v = document.createElement('div'); v.className = 'mxtk'; v.dir = 'rtl'; document.body.appendChild(v); const cv = new Map();
    const draw = () => {
      const one = s.ks.length === 1 ? TK[s.ks[0]] : null;
      v.innerHTML = `<div class="mxtd" role="dialog" aria-modal="true" aria-label="تحديات"><div class="mxth"><b>🎯 تحديات بتصحيح تلقائي</b><button type="button" class="mxx" data-k="x">✕</button></div>
        <p>الطالب يجيب بتحريك الأداة نفسها، والتصحيح فوري مع تلميح. اختر نوعًا أو أكثر.</p>
        <div class="mxtg">${Object.keys(TK).map(k => `<button type="button" class="mxt ${s.ks.includes(k) ? 'on' : ''}" data-t="${k}" aria-pressed="${s.ks.includes(k)}" style="--c:#7b3fc4"><canvas data-c="${k}"></canvas><span>${TK[k].name}</span></button>`).join('')}</div>
        <div class="mxto"><div><small>المستوى</small><span class="mxlseg">${[1, 2, 3].map(i => `<button type="button" data-lv="${i}" class="${s.lv === i ? 'on' : ''}">${one ? one.lv[i - 1] : ['سهل', 'متوسط', 'متقدم'][i - 1]}</button>`).join('')}</span></div>
        <div><small>عدد الأسئلة</small><span class="mxlseg">${[3, 5, 8, 10].map(i => `<button type="button" data-n="${i}" class="${s.n === i ? 'on' : ''}">${D(i)}</button>`).join('')}</span></div>
        ${s.ks.includes('mn') ? `<div><small>العملة</small><select data-cur>${[['sar', 'ريال سعودي'], ['egp', 'جنيه مصري'], ['aed', 'درهم إماراتي'], ['kwd', 'دينار كويتي'], ['qar', 'ريال قطري'], ['jod', 'دينار أردني'], ['mad', 'درهم مغربي']].map(([k, n]) => `<option value="${k}"${k === s.cur ? ' selected' : ''}>${n}</option>`).join('')}</select></div>` : ''}</div>
        <div class="mxtf">${who === 't' ? '<button type="button" class="sec" data-k="try">▶ جرّبه بنفسك</button><button type="button" class="pri" data-k="send">📤 أرسله لكل الطلاب</button>' : '<button type="button" class="pri" data-k="try">▶ ابدأ</button>'}</div></div>`;
      v.querySelectorAll('canvas[data-c]').forEach(c => { const k = c.dataset.c; c.width = 264; c.height = 168; let im = cv.get(k); if (!im) { im = document.createElement('canvas'); im.width = 264; im.height = 168; try { const q = build({ ks: [k], n: 1, lv: 1, seed: 11, nt: MX.ntDef, dg })[0], sm = ['dn', 'ct', 'mn', 'at', 'fb'].includes(k) && MX.SAMPLE[k], o = Object.assign({ t: 'mx', c: '#22304f', w: 5, nt: MX.ntDef, dg }, clone(sm || q.o)); if (!sm) o.d = Object.assign({}, o.d, q.sol); const z = o.p ? [o.p[2], o.p[3]] : MX.sizeOf(o); o.p = [0, 0, z[0], z[1]]; const b = MX.box(o), f = Math.min(250 / (b[2] - b[0]), 156 / (b[3] - b[1])), x = im.getContext('2d'); x.translate((264 - (b[2] - b[0]) * f) / 2 - b[0] * f, (168 - (b[3] - b[1]) * f) / 2 - b[1] * f); MX.drawNow(x, o, f) } catch (e) { console.warn('task pic', k, e) } cv.set(k, im) } c.getContext('2d').drawImage(im, 0, 0) });
    };
    draw();
    const cfg = () => ({ id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), ks: s.ks, lv: s.lv, n: s.n, cur: s.cur, seed: Math.floor(Math.random() * 1e9), nt: MX.ntDef, dg: MX.digits });
    v.addEventListener('change', e => { if (e.target.matches('[data-cur]')) s.cur = e.target.value });
    v.addEventListener('click', e => {
      if (e.target === v) return v.remove(); const b = e.target.closest('button'); if (!b) return; const y = $('.mxtg', v).scrollTop;
      if (b.dataset.t) { const k = b.dataset.t; s.ks = s.ks.includes(k) ? (s.ks.length > 1 ? s.ks.filter(x => x !== k) : s.ks) : (s.ks.length === 1 && !s.touched ? [k] : s.ks.concat(k)); s.touched = 1; draw(); $('.mxtg', v).scrollTop = y; return }
      if (b.dataset.lv) { s.lv = +b.dataset.lv; draw(); $('.mxtg', v).scrollTop = y; return } if (b.dataset.n) { s.n = +b.dataset.n; draw(); $('.mxtg', v).scrollTop = y; return }
      const k = b.dataset.k; if (k === 'x') return v.remove(); try { localStorage.setItem('mx_task', JSON.stringify({ ks: s.ks, lv: s.lv, n: s.n, cur: s.cur })) } catch (er) { }
      if (k === 'try') { v.remove(); return play(cfg(), false) } if (k === 'send') { v.remove(); return send(cfg()) }
    });
  };

  /* =====================================================  the teacher's side  */
  let TB = null;
  async function send(c) {
    if (!T0() || !G_T().st || !G_T().st.size) say('لا يوجد طلاب الآن — سيظهر التحدي لكل من يدخل');
    try { await DB.remove(`sessions/${G_T().code}/mxr`); await DB.set(`sessions/${G_T().code}/mxq`, Object.assign({ st: 'run', at: Date.now() }, c)); track(c) } catch (e) { say('تعذّر الإرسال — تحقق من الاتصال', true) }
  }
  const G_T = () => { try { return T } catch (e) { return {} } }, T0 = () => { try { return ROLE === 't' && !!G_T().code } catch (e) { return false } };
  function track(c) {
    if (TB) TB.off(); const Q = build(c), code = G_T().code, el = document.createElement('div'); el.className = 'mxtb'; el.dir = 'rtl'; document.body.appendChild(el);
    let R = {}, open = false, names = false, un = null; const D = t => MX.digOf(t, c.dg);
    const nameOf = sid => { try { const s = G_T().st.get(sid); return (s && s.info && s.info.name) || 'طالب' } catch (e) { return 'طالب' } };
    const draw = () => {
      const st = [...(G_T().st || new Map()).keys()], ids = [...new Set(st.concat(Object.keys(R)))].filter(i => (R[i] && R[i].id === c.id) || st.includes(i)), n = c.n, rows = ids.map(i => ({ i, r: (R[i] && R[i].id === c.id && String(R[i].r)) || '', t: (R[i] && R[i].t) || 0 })), fin = rows.filter(r => r.r.length >= n).length, ans = rows.reduce((a, r) => a + r.r.length, 0), ok = rows.reduce((a, r) => a + [...r.r].filter(x => x === '1').length, 0), y = ($('.mxtbl', el) || {}).scrollTop || 0;
      rows.sort((a, b) => b.r.length - a.r.length || a.t - b.t);
      el.innerHTML = `<div class="mxth"><b>🎯 ${esc(c.ks.length > 1 ? 'تحدي منوّع' : TK[c.ks[0]].name)}</b><span class="mxnum">${D(fin)} من ${D(rows.length)} خلّصوا</span><button type="button" class="mxx" data-k="min" title="تصغير">${open ? '▁' : '▔'}</button></div>
        <div class="mxprg"><i style="width:${rows.length ? ans / (rows.length * n) * 100 : 0}%"></i></div>
        ${open ? `<div class="mxcols">${Q.map((q, j) => { const a = rows.filter(r => r.r.length > j), g = a.filter(r => r.r[j] === '1').length, p = a.length ? Math.round(g / a.length * 100) : null; return `<button type="button" data-qi="${j}" title="اعرض السؤال على السبورة للمناقشة"><b>س${D(j + 1)}</b><i class="${p == null ? '' : p < 50 ? 'lo' : p < 80 ? 'md' : 'hi'}" style="--h:${p == null ? 4 : Math.max(6, p)}%"></i><small>${p == null ? '—' : D(p) + '٪'}</small></button>` }).join('')}</div><p class="mxlnote">نسبة من أصابوا من أول مرة. المس أي سؤال لتعرضه على السبورة وتناقشه.</p>
        <div class="mxtbl">${rows.map(r => `<div><span>${esc(nameOf(r.i))}</span><em>${Array.from({ length: n }, (_, j) => `<i class="${j < r.r.length ? (names ? { 1: 'g', h: 'h', 0: 'b' }[r.r[j]] : 'dn') : ''}"></i>`).join('')}</em></div>`).join('') || '<p class="mxlnote">في انتظار الطلاب…</p>'}</div>
        <div class="mxtf"><button type="button" class="sec" data-k="nm">${names ? '🙈 أخفِ الصح والخطأ' : '👁 أظهر الصح والخطأ لكل طالب'}</button><button type="button" class="sec" data-k="pt">⭐ أضف النقاط</button><button type="button" class="pri" data-k="end">إنهاء التحدي</button></div>` : `<div class="mxtf"><span class="mxlnote">${ans ? `صحيح من أول مرة: ${D(Math.round(ok / ans * 100))}٪` : 'وصل التحدي للطلاب'}</span><button type="button" class="sec" data-k="min">النتائج ▾</button></div>`}`;
      const l = $('.mxtbl', el); if (l) l.scrollTop = y;
    };
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
      if (b.dataset.qi) { const q = Q[+b.dataset.qi], o = Object.assign({ nt: c.nt, dg: c.dg }, clone(q.o)); delete o.p; MX.cur = MX.ctxFor('t'); MX.insert(o); say('السؤال على سبورتك — حلّه معهم'); return }
      if (k === 'min') { open = !open; return draw() } if (k === 'nm') { names = !names; return draw() }
      if (k === 'pt') { let n = 0; for (const [i, r] of Object.entries(R)) { if (!r || r.id !== c.id) continue; const g = [...String(r.r)].filter(x => x === '1').length; if (g) { n++; DB.set(`sessions/${code}/pts/${i}/${c.id}`, g).catch(() => { }) } } say(n ? `أضفنا نقطة لكل إجابة صحيحة من أول مرة (${D(n)} طالب)` : 'لا توجد إجابات صحيحة بعد'); return }
      if (k === 'end') { try { await DB.update(`sessions/${code}/mxq`, { st: 'end' }) } catch (er) { } off(); say('انتهى التحدي') }
    });
    const off = () => { if (un) un(); clearInterval(iv); el.remove(); TB = null }, iv = setInterval(draw, 5000); un = DB.onValue(`sessions/${code}/mxr`, v => { R = v || {}; draw() }); TB = { off, id: c.id }; draw();
  }
  /* called by the page when the session's challenge changes */
  MX.taskSignal = function (role, q, mine) {
    if (role === 's') { if (!q || q.st !== 'run') { const b = $('#mxback'); if (b) b.remove(); if (PL && PL.live && PL.i < PL.Q.length) { const p = PL; PL = null; p.el.remove(); p.ro.disconnect(); say('أنهى المعلم التحدي') } return } if (PL && PL.live && PL.c.id === q.id) return; if (mine && mine.id === q.id && String(mine.r || '').length >= q.n) return; play(q, true, mine) }
    else if (q && q.st === 'run' && (!TB || TB.id !== q.id)) track(q); else if (!q && TB) TB.off();
  };

  const css = document.createElement('style');
  css.textContent = `
  .mxplay,.mxtk{position:fixed;inset:0;z-index:99980;font-family:inherit;color:#17213b}.mxplay{background:linear-gradient(180deg,#f3eefe,#eaf3ff);display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
  .mxph{display:flex;align-items:center;gap:12px;padding:10px 14px}.mxph b{font-size:16px;color:#5a2ea6;white-space:nowrap}.mxdots{flex:1;display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.mxdots i{width:22px;height:8px;border-radius:5px;background:#d6dbea}.mxdots i.cur{background:#7b3fc4}.mxdots i.g{background:#22a55b}.mxdots i.h{background:#e6b325}.mxdots i.b{background:#e0463a}
  .mxpq{text-align:center;padding:2px 16px 8px;font-size:clamp(19px,2.6vw,29px);font-weight:800;line-height:1.7}.mxpq small{display:block;font-size:13px;color:#6b7894;font-weight:700}.mxpq img{margin:0 5px}
  .mxqv{position:relative;flex:1;min-height:160px;margin:0 12px;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px -18px rgba(40,30,90,.5);border:3px solid transparent;transition:border-color .2s}.mxqh.mxqh{position:absolute!important;inset:auto;right:auto;margin:0!important;max-width:none!important;max-height:none!important;min-width:0;min-height:0;aspect-ratio:auto!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:0;background:#fff;overflow:visible;transform:none!important;flex:none}.mxplay .mxx,.mxtk .mxx,.mxtb .mxx,.mxdock2 .mxx{border:0!important;box-shadow:none;background:#eef0f7;border-radius:11px;width:36px;height:36px;font-size:15px;color:#3b4763;cursor:pointer;display:grid;place-items:center;flex:none}.mxqh .mxlvb,.mxqh .mxltap{display:none!important}.mxqh .mxkn{opacity:.95!important;width:30px;height:30px;margin:-15px 0 0 -15px}.mxqh .mxkn.sm{width:26px;height:26px;margin:-13px 0 0 -13px}.mxqh .mxkn.ic{width:40px;height:40px;margin:-20px 0 0 -20px}
  .mxplay.good .mxqv{border-color:#22a55b}.mxplay.bad .mxqv{border-color:#e0463a;animation:mxsh .32s}@keyframes mxsh{25%{transform:translateX(-7px)}60%{transform:translateX(6px)}}
  .mxsl{display:flex;gap:10px 26px;flex-wrap:wrap;justify-content:center;align-items:center;padding:8px 16px 0}.mxsl label{display:flex;align-items:center;gap:10px;font-weight:800;font-size:19px}.mxsl input{width:min(300px,52vw);accent-color:#2f5bd3;height:30px}.mxsl output{min-width:34px;text-align:center}
  .mxlp .mxsl{flex-wrap:nowrap;padding:0;font-size:13.5px;justify-content:flex-start;gap:8px;width:100%}.mxlp .mxsl span{white-space:nowrap;font-weight:700}.mxlp .mxsl input{width:auto;min-width:0;flex:1;height:26px}.mxlp .mxsl output{min-width:38px;font-weight:800}
  .mxpb{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding:10px 12px 0}.mxpb button{border:1.5px solid #d3d9ea;background:#fff;border-radius:14px;padding:9px 16px;font:inherit;font-size:17px;font-weight:800;min-height:46px;min-width:52px;cursor:pointer;color:#17213b}.mxpb button:active{transform:scale(.95)}.mxpb .ut{font-size:14px;color:#56617a;background:#f4f6fb}
  .mxcin{display:flex;gap:8px;align-items:center;width:min(760px,100%)}.mxcin .mxcq{flex:1}.mxcin .mxcq input{height:48px}.mxpb .mxky{width:min(760px,100%)}.mxpb .mxky button{min-height:38px;min-width:0;padding:5px 0;border-radius:10px;font-size:16px}
  .mxpf{display:flex;align-items:center;gap:14px;padding:10px 16px 14px}.mxfb{flex:1;font-weight:700;font-size:16px;line-height:1.6}.mxfb.g{color:#1a8a4a;font-size:20px}.mxfb.b{color:#b3372c}.mxpf .go,.mxtf .pri{border:0;border-radius:16px;background:#7b3fc4;color:#fff;font:inherit;font-size:18px;font-weight:800;padding:12px 28px;cursor:pointer;box-shadow:0 4px 0 #5a2ea6}.mxpf .go:active,.mxtf .pri:active{transform:translateY(3px);box-shadow:0 1px 0 #5a2ea6}
  .mxend{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:16px}.mxstars{font-size:58px;letter-spacing:6px}.mxend h3{margin:0;font-size:26px}.mxend p{margin:0;font-size:18px;color:#44506a}
  #mxback{position:fixed;bottom:88px;left:50%;transform:translateX(-50%);z-index:9000;border:0;border-radius:999px;background:#7b3fc4;color:#fff;font:inherit;font-weight:800;font-size:16px;padding:11px 24px;box-shadow:0 10px 26px -8px rgba(90,46,166,.8);cursor:pointer}
  .mxtk{background:rgba(23,26,50,.45);display:grid;place-items:center;padding:12px}.mxtd{background:#fff;border-radius:24px;width:min(820px,100%);max-height:94vh;display:flex;flex-direction:column;padding:16px;gap:10px;box-shadow:0 30px 80px -20px rgba(20,20,60,.6)}.mxtd>p{margin:0;color:#56617a;font-size:14.5px}
  .mxth{display:flex;align-items:center;gap:10px}.mxth b{flex:1;font-size:18px}.mxtg{display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:max-content;gap:8px;overflow:auto;padding:2px;flex:1 1 auto;min-height:min(405px,50vh)}.mxtg .mxt{cursor:pointer}.mxtg .mxt.on{border-color:#7b3fc4;background:#f4eefc;box-shadow:0 0 0 2px #7b3fc4 inset}
  .mxto{display:flex;gap:10px 22px;flex-wrap:wrap}.mxto small{display:block;font-weight:800;color:#56617a;margin-bottom:4px;font-size:13px}.mxto .mxlseg button{padding:8px 13px;font-size:14.5px}.mxto select{border:1px solid #dfe3ee;border-radius:10px;padding:8px;font:inherit}
  .mxtf{display:flex;gap:10px;justify-content:flex-end;align-items:center;flex-wrap:wrap}.mxtf .sec{border:1.5px solid #d9deea;background:#fff;border-radius:13px;font:inherit;font-weight:700;font-size:14.5px;padding:10px 15px;cursor:pointer;color:#3b4763}.mxtf .pri{font-size:16px;padding:11px 20px}
  .mxtb{position:fixed;z-index:85;left:58px;bottom:14px;width:min(400px,calc(100vw - 72px));background:#fff;border:1px solid #e3e7f1;border-radius:20px;box-shadow:0 22px 60px -18px rgba(23,33,59,.55);padding:12px 14px;display:flex;flex-direction:column;gap:9px;font-family:inherit;color:#17213b}.mxtb .mxth b{font-size:15.5px}.mxnum{font-size:13.5px;font-weight:800;color:#5a2ea6}.mxprg{height:8px;border-radius:5px;background:#eceff7;overflow:hidden}.mxprg i{display:block;height:100%;background:#7b3fc4;border-radius:5px;transition:width .4s}
  .mxcols{display:flex;gap:5px;height:104px}.mxcols button{flex:1;height:100%;align-self:stretch;border:1px solid #e6eaf3;border-radius:10px;background:#fbfcff;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;padding:4px 2px;font:inherit;cursor:pointer;min-width:0}.mxcols b{font-size:12px;order:3}.mxcols small{font-size:11px;order:1;color:#56617a}.mxcols i{order:2;width:62%;flex:0 0 auto;height:calc(var(--h)*.52);background:#cfd6e6;border-radius:4px 4px 0 0}.mxcols i.hi{background:#22a55b}.mxcols i.md{background:#e6b325}.mxcols i.lo{background:#e0463a}
  .mxtbl{max-height:min(34vh,260px);overflow:auto;display:flex;flex-direction:column;gap:4px}.mxtbl>div{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700}.mxtbl span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mxtbl em{display:flex;gap:3px}.mxtbl em i{width:15px;height:15px;border-radius:4px;background:#e8ecf5}.mxtbl i.dn{background:#a98bdc}.mxtbl i.g{background:#22a55b}.mxtbl i.h{background:#e6b325}.mxtbl i.b{background:#e0463a}
  @media (max-width:640px){.mxtg{grid-template-columns:repeat(3,1fr)}.mxpf{flex-wrap:wrap}.mxpf .go{width:100%}.mxdots i{width:14px}.mxpq{font-size:19px}.mxto .mxlseg button{padding:7px 9px;font-size:13px}}
  body:has(.mxplay) #srec{bottom:auto;top:62px}
  @media (prefers-reduced-motion:reduce){.mxplay.bad .mxqv{animation:none}}
  `;
  document.head.appendChild(css);
})(window);

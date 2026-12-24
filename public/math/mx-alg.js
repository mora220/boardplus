/* BoardPlus: step-by-step algebra engine (no drawing here).
   MX.ALG.run(src, op, opt) -> { steps:[{ s:'formula', r:'سبب بالعربي وفيه {صيغ}', k }], sol, ans, kind }
   Exact arithmetic (fractions of whole numbers); every line is built from the previous one, nothing is guessed. */
(function (G) {
  'use strict';
  const MX = G.MX = G.MX || {}; if (MX.ALG) return;
  const bad = m => { throw new Error(m) };

  /* ---------- exact numbers ---------- */
  const ab = a => a < 0n ? -a : a, gcd = (a, b) => { a = ab(a); b = ab(b); while (b) [a, b] = [b, a % b]; return a || 1n }, lcm = (a, b) => ab(a * b) / gcd(a, b);
  const q = (n, d) => { n = BigInt(n); d = d == null ? 1n : BigInt(d); if (!d) bad('القسمة على صفر غير معرّفة'); if (d < 0n) { n = -n; d = -d } const g = gcd(n, d); return { n: n / g, d: d / g } };
  const O = q(0), I = q(1), add = (a, b) => q(a.n * b.d + b.n * a.d, a.d * b.d), neg = a => ({ n: -a.n, d: a.d }), sub = (a, b) => add(a, neg(b)), mul = (a, b) => q(a.n * b.n, a.d * b.d), div = (a, b) => b.n ? q(a.n * b.d, a.d * b.n) : bad('القسمة على صفر غير معرّفة');
  const z0 = a => a.n === 0n, is1 = a => a.n === 1n && a.d === 1n, isI = a => a.d === 1n, eq = (a, b) => a.n === b.n && a.d === b.d, sg = a => a.n > 0n ? 1 : a.n < 0n ? -1 : 0, cmp = (a, b) => sg(sub(a, b)), abs = a => ({ n: ab(a.n), d: a.d }), F = a => Number(a.n) / Number(a.d);
  const pw = (a, k) => { let r = I; for (let i = 0; i < Math.abs(k); i++) r = mul(r, a); return k < 0 ? div(I, r) : r };
  const rt = n => { if (n < 0n) return null; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x * x === n ? x : null };
  const qrt = a => { const n = rt(a.n), d = rt(a.d); return n == null || d == null ? null : q(n, d) };
  function dstr(a) { let d = a.d, k = 0; while (d % 10n === 0n) { d /= 10n; k++ } while (d % 5n === 0n) { d /= 5n; k++ } while (d % 2n === 0n) { d /= 2n; k++ } if (d !== 1n) return null; let v = ab(a.n) * 10n ** BigInt(k) / a.d, s = v.toString().padStart(k + 1, '0'); if (k) s = (s.slice(0, -k) + '.' + s.slice(-k)).replace(/\.?0+$/, ''); return (a.n < 0n ? '-' : '') + s }
  let DEC = false;                                  // the question was typed with decimals → answer with decimals
  const ns = a => isI(a) ? a.n.toString() : (DEC && dstr(a) && dstr(a).length < 9 ? dstr(a) : (a.n < 0n ? '-' : '') + `${ab(a.n)}/${a.d}`);
  const isDec = a => !isI(a) && DEC && dstr(a) && dstr(a).length < 9;

  /* ---------- reading ---------- */
  const FN = ['arcsin', 'arccos', 'arctan', 'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'log', 'exp', 'abs', 'ln', 'pi'];
  function lex(src) {
    const s = MX.norm(MX.unAr(String(src)).replace(/÷/g, '§').replace(/٪/g, '%')), t = []; let i = 0, sp = false;
    while (i < s.length) {
      const c = s[i]; if (/\s/.test(c)) { sp = true; i++; continue }
      if (/[0-9.]/.test(c)) { const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) bad('فاصلة عشرية في غير مكانها'); t.push({ k: 'n', v: m[0], sp }); i += m[0].length }
      else if (/[A-Za-z]/.test(c)) { const h = FN.find(f => s.startsWith(f, i)); t.push({ k: h && h !== 'pi' ? 'f' : 'v', v: h || c, sp }); i += (h || c).length }
      else if ('+-*/§^(),%'.includes(c)) { t.push({ k: 'o', v: c, sp }); i++ }
      else bad('رمز غير مفهوم: ' + c);
      sp = false;
    }
    return t;
  }
  const N = v => ({ t: 'n', v }), Ni = v => N(q(v)), V = v => ({ t: 'v', v });
  function parse(src) {
    const t = lex(src); let i = 0; const op = v => t[i] && t[i].k === 'o' && t[i].v === v, starts = () => t[i] && (t[i].k !== 'o' || t[i].v === '(');
    if (!t.length) bad('اكتب مسألة أولًا');
    const A = () => { let a = M(); while (op('+') || op('-')) { const o = t[i++].v; a = { t: o, a, b: M() } } return a };
    const M = () => { let a = Un(); for (; ;) { if (op('*')) { i++; a = { t: '*', a, b: Un(), x: 1 } } else if (op('§')) { i++; a = { t: '§', a, b: Un() } } else if (starts()) a = { t: '*', a, b: Fr() }; else return a } };
    const Fr = () => { let a = Pw(); while (op('/')) { i++; let n = false; while (op('-') || op('+')) if (t[i++].v === '-') n = !n; const b = Pw(); a = { t: '/', a, b: n ? { t: 'neg', a: b } : b } } return a };
    const Un = () => { if (op('-')) { i++; return { t: 'neg', a: Un() } } if (op('+')) { i++; return Un() } return Fr() };
    const Pw = () => { let a = At(); if (op('%')) { i++; a = { t: '/', a, b: Ni(100) } } if (op('^')) { i++; const b = Un(); return { t: '^', a, b: b.t === 'p' ? b.a : b } } return a };
    const group = () => { i++; const e = A(); if (!op(')')) bad('قوس ناقص'); i++; return e };
    const At = () => {
      const k = t[i]; if (!k) bad('المسألة ناقصة');
      if (k.k === 'n') { i++; const w = numOf(k.v), a = t[i], b = t[i + 1], c = t[i + 2]; if (isI(w) && a && a.k === 'n' && a.sp && b && b.k === 'o' && b.v === '/' && c && c.k === 'n') { i += 3; return { t: 'mx', w: w.n, n: BigInt(a.v), d: BigInt(c.v) } } if (/\./.test(k.v)) DEC = true; return N(w) }
      if (op('(')) { const e = group(); return { t: 'p', a: e } }
      if (k.k === 'v') { i++; return V(k.v) }
      if (k.k === 'f') { i++; let pow = null; if (op('^')) { i++; pow = At() } const a = op('(') ? group() : Pw(); const f = k.v === 'exp' ? { t: '^', a: V('e'), b: a } : { t: 'f', f: k.v, a }; return pow ? { t: '^', a: f, b: pow } : f }
      bad('رمز في غير مكانه: ' + (k.v === '§' ? '÷' : k.v));
    };
    const r = A(); if (i < t.length) bad('رمز زائد: ' + t[i].v); return r;
  }
  const numOf = s => { const [a, b = ''] = s.split('.'); return q(BigInt((a || '0') + b), 10n ** BigInt(b.length)) };

  /* ---------- writing (in the formula language of the board) ---------- */
  const prec = o => o.t === '+' || o.t === '-' ? 1 : o.t === 'neg' ? 1.5 : o.t === 'n' ? (o.v.n < 0n ? 1.5 : isI(o.v) || isDec(o.v) ? 5 : 3) : o.t === '*' || o.t === '§' ? 2 : o.t === '/' ? 3 : o.t === 'mx' ? 3 : o.t === '^' ? 4 : 5;
  function st(o, p) {
    p = p || 0; let s;
    if (o.t === 'n') s = ns(o.v); else if (o.t === 'v') s = o.v; else if (o.t === 'mx') s = `${o.w} ${o.n}/${o.d}`;
    else if (o.t === '+') s = st(o.a, 1) + ' + ' + st(o.b, 1.6); else if (o.t === '-') s = st(o.a, 1) + ' - ' + st(o.b, 1.6);
    else if (o.t === 'neg') s = '-' + st(o.a, 2); else if (o.t === 'p') s = '(' + st(o.a) + ')';
    else if (o.t === '*') { const a = st(o.a, 2), b = st(o.b, o.x ? 2.1 : 2.6); s = o.x || /^[\d.]/.test(b) ? `${a} * ${b}` : /^[a-z]{2}/i.test(b) && /[a-z\d)]$/i.test(a) && !/^\d+$/.test(a) && FN.some(f => b.startsWith(f)) || /\/\d+$/.test(a) ? `${a} ${b}` : a + b }
    else if (o.t === '§') s = st(o.a, 2) + ' ÷ ' + st(o.b, 2.1);
    else if (o.t === '/') s = `(${st(o.a.t === 'p' ? o.a.a : o.a)})/(${st(o.b.t === 'p' ? o.b.a : o.b)})`;
    else if (o.t === '^') { const e = st(o.b); s = st(o.a, 4.5) + '^' + (/^(\d+|[a-z])$/i.test(e) ? e : `(${e})`) } else if (o.t === 'f') s = o.f + '(' + st(o.a) + ')';
    return prec(o) < p ? '(' + s + ')' : s;
  }
  const flatP = o => o.t === 'p' ? flatP(o.a) : o;

  /* ---------- values ---------- */
  function val(o) {                                 // exact value of a plain number expression, or null
    if (o.t === 'n') return o.v; if (o.t === 'mx') return q(o.w * o.d + o.n, o.d); if (o.t === 'p') return val(o.a); if (o.t === 'v') return null; if (o.t === 'neg') { const a = val(o.a); return a && neg(a) }
    if (o.t === 'f') { const a = val(o.a); if (!a) return null; return o.f === 'sqrt' ? qrt(a) : o.f === 'abs' ? abs(a) : null }
    const a = val(o.a), b = val(o.b); if (!a || !b) return null;
    if (o.t === '+') return add(a, b); if (o.t === '-') return sub(a, b); if (o.t === '*') return mul(a, b); if (o.t === '/' || o.t === '§') return div(a, b);
    if (o.t === '^') return isI(b) && ab(b.n) < 40n ? (z0(a) && b.n < 0n ? bad('القسمة على صفر غير معرّفة') : pw(a, Number(b.n))) : null; return null;
  }
  const JS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: a => 1 / Math.tan(a), sec: a => 1 / Math.cos(a), csc: a => 1 / Math.sin(a), arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, sqrt: Math.sqrt, cbrt: Math.cbrt, log: Math.log10, ln: Math.log, abs: Math.abs };
  function ev(o, E) {
    switch (o.t) {
      case 'n': return F(o.v); case 'mx': return Number(o.w) + Number(o.n) / Number(o.d); case 'p': return ev(o.a, E); case 'v': return o.v in E ? E[o.v] : o.v === 'pi' ? Math.PI : o.v === 'e' ? Math.E : NaN; case 'neg': return -ev(o.a, E); case 'f': return JS[o.f](ev(o.a, E));
      case '+': return ev(o.a, E) + ev(o.b, E); case '-': return ev(o.a, E) - ev(o.b, E); case '*': return ev(o.a, E) * ev(o.b, E); case '/': case '§': return ev(o.a, E) / ev(o.b, E); case '^': return Math.pow(ev(o.a, E), ev(o.b, E));
    }
  }
  const kids = o => [o.a, o.b].filter(Boolean), vars = (o, S) => { S = S || new Set(); if (o.t === 'v' && o.v !== 'pi' && o.v !== 'e') S.add(o.v); kids(o).forEach(k => vars(k, S)); return S }, has = (o, f) => f(o) || kids(o).some(k => has(k, f));
  const put = (o, v, x, up) => o.t === 'v' && o.v === v ? (up === '*' || up === '^' || up === 'neg' || (x.t === 'n' && x.v.n < 0n) || x.t !== 'n' ? { t: 'p', a: x } : x) : Object.assign({}, o, o.a ? { a: put(o.a, v, x, o.t) } : {}, o.b ? { b: put(o.b, v, x, o.t) } : {});

  /* ---------- polynomials: Map  'x^2,y^1' -> coefficient ---------- */
  const mk = es => es.filter(e => e[1]).sort((a, b) => a[0] < b[0] ? -1 : 1).map(e => e[0] + '^' + e[1]).join(','), mo = k => k ? k.split(',').map(e => { const [v, n] = e.split('^'); return [v, +n] }) : [];
  const pc = c => { const m = new Map(); if (!z0(c)) m.set('', c); return m }, padd = (a, b, s) => { const r = new Map(a); b.forEach((c, k) => { const v = add(r.get(k) || O, s === -1 ? neg(c) : c); if (z0(v)) r.delete(k); else r.set(k, v) }); return r };
  const pmul = (a, b) => { let r = new Map(); a.forEach((c, k) => b.forEach((d, l) => { const e = new Map(mo(k)); mo(l).forEach(([v, n]) => e.set(v, (e.get(v) || 0) + n)); const kk = mk([...e]), w = add(r.get(kk) || O, mul(c, d)); if (z0(w)) r.delete(kk); else r.set(kk, w) })); return r };
  const psc = (a, c) => { const r = new Map(); if (!z0(c)) a.forEach((v, k) => r.set(k, mul(v, c))); return r };
  function poly(o) {
    const c = val(o); if (c) return pc(c); let a, b;
    switch (o.t) {
      case 'v': return o.v === 'pi' || o.v === 'e' ? null : new Map([[o.v + '^1', I]]); case 'p': return poly(o.a); case 'neg': a = poly(o.a); return a && psc(a, q(-1));
      case '+': case '-': a = poly(o.a); b = a && poly(o.b); return b ? padd(a, b, o.t === '-' ? -1 : 1) : null; case '*': a = poly(o.a); b = a && poly(o.b); return b ? pmul(a, b) : null;
      case '/': case '§': b = val(o.b); a = b && poly(o.a); return a ? psc(a, div(I, b)) : null;
      case '^': b = val(o.b); if (!b || !isI(b) || b.n < 0n || b.n > 12n) return null; a = poly(o.a); if (!a) return null; { let r = pc(I); for (let i = 0; i < Number(b.n); i++) r = pmul(r, a); return r }
    } return null;
  }
  const pdeg = (p, v) => { let d = 0; p.forEach((c, k) => { d = Math.max(d, mo(k).reduce((s, e) => s + (v == null || e[0] === v ? e[1] : 0), 0)) }); return d };
  const co = (p, v) => { const r = Array(pdeg(p, v) + 1).fill(O); for (const [k, c] of p) { const m = mo(k); if (m.length > 1 || (m[0] && m[0][0] !== v)) return null; r[m[0] ? m[0][1] : 0] = c } return r };
  const un = (a, v) => { const m = new Map(); a.forEach((c, i) => { if (!z0(c)) m.set(i ? v + '^' + i : '', c) }); return m };
  const pval = (a, x) => a.reduceRight((s, c) => add(mul(s, x), c), O);
  const mstr = k => mo(k).map(([v, n]) => n === 1 ? v : v + '^' + n).join('');
  /* one signed term: coefficient × body */
  const tstr = (c, b) => { const n = abs(c); if (!b) return ns(n); if (is1(n)) return b; if (isI(n) || isDec(n)) return ns(n) + b; return `(${n.n === 1n ? '' : n.n}${b})/(${n.d})` };
  const join = L => L.length ? L.map(([c, b], i) => (sg(c) < 0 ? (i ? ' - ' : '-') : i ? ' + ' : '') + tstr(c, b)).join('') : '0';
  const order = p => [...p].sort((x, y) => { const a = mo(x[0]), b = mo(y[0]), d = b.reduce((s, e) => s + e[1], 0) - a.reduce((s, e) => s + e[1], 0); if (d) return d; for (const v of [...new Set(a.concat(b).map(e => e[0]))].sort()) { const g = L => (L.find(e => e[0] === v) || [0, 0])[1], w = g(b) - g(a); if (w) return w } return 0 });
  const ps = p => join(order(p).map(([k, c]) => [c, mstr(k)]));
  const us = (a, v) => ps(un(a, v));

  /* ---------- a side of an equation as a list of terms (coefficient, bracket factors, denominators) ---------- */
  function terms(o, s, out) {
    s = s || I; out = out || []; if (o.t === '+') { terms(o.a, s, out); return terms(o.b, s, out) } if (o.t === '-') { terms(o.a, s, out); return terms(o.b, neg(s), out) } if (o.t === 'neg') return terms(o.a, neg(s), out);
    const t = term(o); t.c = mul(t.c, s); if (!z0(t.c)) out.push(t); return out;
  }
  function term(o) {
    const v = val(o); if (v) return { c: v, f: [], g: [] };
    if (o.t === 'p') { const i = flatP(o); return i.t === '+' || i.t === '-' ? { c: I, f: [i], g: [] } : term(i) }
    if (o.t === 'neg') { const a = term(o.a); return { c: neg(a.c), f: a.f, g: a.g } }
    if (o.t === '*') { const a = term(o.a), b = term(o.b); return { c: mul(a.c, b.c), f: a.f.concat(b.f), g: a.g.concat(b.g) } }
    if (o.t === '/' || o.t === '§') { const a = term(o.a), b = term(o.b); return { c: div(a.c, b.c), f: a.f.concat(b.g), g: a.g.concat(b.f) } }
    return { c: I, f: [o], g: [] };
  }
  const isSum = o => o.t === '+' || o.t === '-';
  function fbody(f) { const m = new Map(), R = []; f.forEach(o => { const p = !isSum(o) && !has(o, z => z.t === 'f') && poly(o); if (p && p.size === 1 && is1([...p.values()][0])) mo([...p.keys()][0]).forEach(([v, n]) => m.set(v, (m.get(v) || 0) + n)); else R.push(o) }); const a = mstr(mk([...m])); return a + (a && R.length && !isSum(R[0]) ? ' ' : '') + R.map(o => st(o, 2.6)).join('') }
  const tline = L => L.length ? L.map((t, i) => { const alone = t.f.length === 1 && isSum(t.f[0]) && !t.g.length && sg(t.c) > 0, b = alone && is1(t.c) ? st(t.f[0]) : t.f.length ? fbody(t.f) : ''; let s; if (t.g.length) { const n = abs(t.c); s = `(${t.f.length ? (n.n === 1n ? '' : n.n) + (n.n === 1n && t.f.length === 1 ? st(t.f[0]) : b) : n.n})/(${n.d === 1n ? (t.g.length === 1 ? st(t.g[0]) : fbody(t.g)) : n.d + fbody(t.g)})` } else if (t.f.length === 1 && isSum(t.f[0]) && !isI(t.c) && !isDec(t.c) && ab(t.c.n) === 1n) s = `(${st(t.f[0])})/(${t.c.d})`; else s = tstr(t.c, b); return (sg(t.c) < 0 ? (i ? ' - ' : '-') : i ? ' + ' : '') + s }).join('') : '0';
  const tpoly = t => t.g.length ? null : t.f.reduce((p, o) => { const r = p && poly(o); return r ? pmul(p, r) : null }, pc(t.c));
  const nice = x => { const r = Math.round(x * 1000) / 1000; return String(Object.is(r, -0) ? 0 : r) };

  /* ---------- square roots ---------- */
  const surd = n => { let k = 1n, m = n; for (let p = 2n; p * p <= m && p < 5000n; p++) while (m % (p * p) === 0n) { m /= p * p; k *= p } return [k, m] };   // √n = k√m
  const sq = n => { const [k, m] = surd(n); return m === 1n ? String(k) : (k === 1n ? '' : k) + `sqrt(${m})` };

  const RN = { '=': '=', '<': '<', '>': '>', '<=': '<=', '>=': '>=' }, FL = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' };
  const T3 = { '<': 'أصغر من', '>': 'أكبر من', '<=': 'أصغر من أو يساوي', '>=': 'أكبر من أو يساوي' };

  /* =====================================================================  EQUATIONS AND INEQUALITIES IN ONE UNKNOWN  */
  function equation(Ls, op, Rs, opt) {
    const L = parse(Ls), R = parse(Rs), out = [], line = (s, r, k) => { const p = out[out.length - 1]; if (p && p.s === s && s) { if (r && !p.r) p.r = r; return } out.push({ s, r: r || '', k: k || '' }) }, W = op === '=' ? 'الطرفين' : 'طرفي المتباينة';
    const vs = [...new Set([...vars(L), ...vars(R)])]; if (!vs.length) { const a = val(L), b = val(R); if (!a || !b) bad('لا يوجد مجهول في المسألة'); const c = cmp(a, b), ok = { '=': c === 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[op]; line(`${st(L)} ${op} ${st(R)}`, 'العبارة'); line(`${ns(a)} ${op} ${ns(b)}`, ok ? 'عبارة صحيحة ✓' : 'عبارة خاطئة ✗', 'end'); return { steps: out, kind: 'eq', sol: { t: ok ? 'all' : 'none' } } }
    const v = opt && opt.v && vs.includes(opt.v) ? opt.v : vs.includes('x') ? 'x' : vs[0]; if (vs.length > 1) bad('في المعادلة أكثر من مجهول. اكتب معادلتين بينهما فاصلة ; ليُحلّ النظام');
    line(`${st(L)} ${op} ${st(R)}`, op === '=' ? 'المعادلة' : 'المتباينة', 'src');
    let A = terms(L), B = terms(R), exc = []; const all = () => A.concat(B), show = r => line(`${tline(A)} ${op} ${tline(B)}`, r);
    const fnv = t => t.f.concat(t.g).some(o => has(o, z => (z.t === 'f' && vars(z.a).size) || (z.t === '^' && !poly(z)) || (z.t === '/' && vars(z.b).size)));
    /* an absolute value or a square root: put it alone first */
    if (all().some(fnv)) {
      const S = A.map(t => ({ t, s: 1 })).concat(B.map(t => ({ t, s: -1 }))).filter(x => fnv(x.t)), X = S[0].t, u = X.f[0]; if (S.length !== 1 || X.f.length !== 1 || X.g.length || u.t !== 'f' || !['sqrt', 'abs'].includes(u.f) || op !== '=') return numeric(L, R, op, v, out);
      const swap = S[0].s < 0; if (swap) [A, B] = [B, A]; const rest = A.filter(t => t !== X).map(tpoly), RB = B.map(tpoly), inn = poly(u.a); if (!inn || rest.concat(RB).some(p => !p)) return numeric(L, R, op, v, out);
      if (swap) line(`${tline(A)} = ${tline(B)}`, 'نبدّل الطرفين');
      let rp = RB.reduce((s, p) => padd(s, p), pc(O)); const rs = rest.reduce((s, p) => padd(s, p), pc(O)); rp = padd(rp, rs, -1); const nm = `${u.f}(${ps(inn)})`; if (rs.size) line(`${join([[X.c, nm]])} = ${ps(rp)}`, u.f === 'abs' ? 'نجعل القيمة المطلقة وحدها في طرف' : 'نجعل الجذر وحده في طرف');
      if (!is1(X.c)) { rp = psc(rp, div(I, X.c)); line(`${nm} = ${ps(rp)}`, `نقسم الطرفين على {${ns(X.c)}}`) }
      const c = co(rp, v), k = rp.size === 0 ? O : c && c.length === 1 ? c[0] : null; if (k && sg(k) < 0) { line('', u.f === 'abs' ? 'القيمة المطلقة لا تكون سالبة، إذن لا يوجد حل' : 'الجذر التربيعي لا يكون سالبًا، إذن لا يوجد حل', 'end'); return { steps: out, kind: 'eq', v, sol: { t: 'none' } } }
      const eqs = u.f === 'abs' ? [[inn, rp], [inn, psc(rp, q(-1))]] : [[inn, pmul(rp, rp)]]; let S2 = [];
      if (u.f === 'abs' && !(k && z0(k))) line(`${ps(inn)} = ${ps(rp)} " أو " ${ps(inn)} = ${ps(psc(rp, q(-1)))}`, 'ما بداخل القيمة المطلقة يساوي العدد أو معكوسه'); else if (u.f === 'sqrt') line(`${ps(inn)} = ${k ? ns(mul(k, k)) : `(${ps(rp)})^2`}`, 'نربّع الطرفين'); if (u.f === 'abs' && k && z0(k)) eqs.pop(); if (u.f === 'sqrt' && !k) line(`${ps(inn)} = ${ps(pmul(rp, rp))}`, 'نفكّ القوس');
      eqs.forEach(([l, r], i) => { const sb = equation(ps(l), '=', ps(r), { v }); sb.steps.slice(1).filter(x => x.k !== 'ok').forEach(x => line(x.s, (eqs.length > 1 && x === sb.steps[1] ? `الحالة ${i ? 'الثانية' : 'الأولى'}: ` : '') + x.r, '')); if (u.f === 'sqrt') { const w = out[out.length - 1]; w.r = 'قيم مرشحة للحل، نتحقق منها بالتعويض' } if (sb.sol.t === 'set') S2 = S2.concat(sb.sol.x.map((x, j) => ({ x, s: sb.sol.s[j] }))) });
      const fine = S2.filter((z, i) => Math.abs(ev(L, { [v]: z.x }) - ev(R, { [v]: z.x })) < 1e-6 && S2.findIndex(y => Math.abs(y.x - z.x) < 1e-9) === i), off = S2.filter(z => !fine.includes(z)); return finish(out, v, fine.map(z => z.x).sort((a, b) => a - b), fine.sort((a, b) => a.x - b.x).map(z => z.s), off.length ? `بالتعويض: {${off.map(z => `${v} = ${z.s}`).join(' , ')}} لا يحقق المعادلة الأصلية فنرفضه` : '');
    }
    /* the unknown in a denominator: name the forbidden values, multiply by the common denominator */
    if (all().some(t => t.g.length)) {
      if (op !== '=') return numeric(L, R, op, v, out); const dens = []; all().forEach(t => t.g.forEach(o => { const p = poly(o); if (!p) bad('هذه المعادلة خارج ما أحلّه بالخطوات'); if (!dens.some(d => ps(d) === ps(p))) dens.push(p) })); let nn = 1n; all().forEach(t => { nn = lcm(nn, t.c.d) });
      dens.forEach(d => { const r = rroots(co(d, v)); r.forEach(x => { if (!exc.some(e => eq(e, x))) exc.push(x) }) }); if (exc.length) line(exc.map(x => `${v} != ${ns(x)}`).join(' , '), 'قيم تجعل المقام صفرًا، نستبعدها');
      const D = dens.reduce((p, d) => pmul(p, d), pc(q(nn))), side = T => T.reduce((s, t) => { let p = psc(D, t.c); t.f.forEach(o => { p = pmul(p, poly(o)) }); t.g.forEach(o => { p = pdiv(p, poly(o), v) }); return padd(s, p) }, pc(O)), Lp = side(A), Rp = side(B), dt = dens.map(d => ps(d)), ds = (nn === 1n ? '' : String(nn)) + (dt.length === 1 && nn === 1n ? dt[0] : dens.map(d => d.size === 1 ? ps(d) : `(${ps(d)})`).join(''));
      line(`${ps(Lp)} = ${ps(Rp)}`, `نضرب الطرفين في المقام المشترك {${ds}} ونختصر`); return polyEq(Lp, op, Rp);
    }
    const inner = t => t.f.some(o => { const p = poly(o); return !p || [...p.values()].some(c => !isI(c)) }); if (all().some(t => !tpoly(t))) return numeric(L, R, op, v, out);
    const mono = t => { const p = tpoly(t); return order(p).map(([k, c]) => ({ c, f: k ? [monoAst(k)] : [], g: [] })) }, needEx = () => all().some(t => t.f.some(isSum) && (t.f.length > 1 || !is1(t.c)) || t.f.some(o => o.t === '^' && isSum(flatP(o.a)))), expand = () => { if (needEx()) { A = A.flatMap(mono); B = B.flatMap(mono); show('نفكّ الأقواس بالتوزيع') } else { A = A.flatMap(mono); B = B.flatMap(mono) } };
    if (all().some(inner)) expand();
    const m = all().reduce((s, t) => lcm(s, isDec(t.c) ? 1n : t.c.d), 1n); if (m > 1n) { A.forEach(t => { t.c = mul(t.c, q(m)) }); B.forEach(t => { t.c = mul(t.c, q(m)) }); show(`نضرب ${W} في {${m}} للتخلص من المقامات`) }
    expand(); const sum = T => T.reduce((s, t) => padd(s, tpoly(t)), pc(O)); const LP = sum(A), RP = sum(B), less = LP.size + RP.size < A.length + B.length; if (less) line(`${ps(LP)} ${op} ${ps(RP)}`, 'نجمع الحدود المتشابهة'); else if (Math.max(pdeg(LP), pdeg(RP)) > 1) line(`${ps(LP)} ${op} ${ps(RP)}`, 'نرتّب الحدود'); return polyEq(LP, op, RP);

    function polyEq(P, op, Q) {
      const D = padd(P, Q, -1), d = pdeg(D, v);
      if (d < 1) { const c = D.get('') || O, s = sg(c), ok = { '=': s === 0, '<': s < 0, '>': s > 0, '<=': s <= 0, '>=': s >= 0 }[op]; if (pdeg(P, v)) line(`${ns(P.get('') || O)} ${op} ${ns(Q.get('') || O)}`, `نطرح {${ps(padd(P, pc(P.get('') || O), -1))}} من ${W}`); line('', ok ? 'عبارة صحيحة دائمًا: كل الأعداد حلول' : 'عبارة خاطئة: لا يوجد حل', 'end'); return { steps: out, kind: 'eq', v, op, sol: { t: ok ? 'all' : 'none' } } }
      return d === 1 ? linear(P, op, Q) : higher(P, op, Q, D);
    }
    function linear(P, op, Q) {
      let [b, a = O] = co(P, v), [d, c = O] = co(Q, v); const xs = k => join([[k, v]]), wr = () => line(`${us([b, a], v)} ${op} ${us([d, c], v)}`, wr.r);
      if (z0(a)) { [a, b, c, d] = [c, d, a, b]; op = FL[op]; wr.r = op === '=' ? 'نبدّل الطرفين' : 'نبدّل الطرفين فينقلب الرمز'; wr() }
      else if (!z0(c)) { wr.r = sg(c) > 0 ? `نطرح {${xs(c)}} من ${W}` : `نضيف {${xs(neg(c))}} إلى ${W}`; a = sub(a, c); c = O; wr() }
      if (!z0(b)) { wr.r = sg(b) > 0 ? `نطرح {${ns(b)}} من ${W}` : `نضيف {${ns(neg(b))}} إلى ${W}`; d = sub(d, b); b = O; wr() }
      if (!is1(a)) { const f = op !== '=' && sg(a) < 0, tail = f ? '، والعدد سالب فينقلب رمز المتباينة' : ''; if (f) op = FL[op]; const r = isI(a) || isDec(a) ? (eq(a, q(-1)) ? `نضرب ${W} في {-1}` : `نقسم ${W} على {${ns(a)}}`) : `نضرب ${W} في المقلوب {${ns(div(I, a))}}`; if (!isI(div(d, a)) && !isDec(div(d, a)) && isI(a) && isI(d) && gcd(a.n, d.n) > 1n) { line(`${v} ${op} ${sg(mul(a, d)) < 0 ? '-' : ''}${ab(d.n)}/${ab(a.n)}`, r + tail); d = div(d, a); a = I; wr.r = 'نبسّط الكسر' } else { d = div(d, a); a = I; wr.r = r + tail } wr() }
      if (op !== '=') { const e = out[out.length - 1]; e.k = 'ans'; line('', `كل عدد ${T3[op]} {${ns(d)}} حل للمتباينة`, 'end'); return { steps: out, kind: 'ineq', v, op, sol: { t: 'ray', op, x: F(d), s: ns(d) } } }
      return finish(out, v, [F(d)], [ns(d)], '', [d]);
    }
    function finish(o, v, xs, ss, note, Qs) {
      if (note) line('', note);
      if (exc.length && Qs) { const keep = Qs.map((x, i) => i).filter(i => !exc.some(e => Qs[i] && eq(e, Qs[i]))); if (keep.length < xs.length) { xs.forEach((x, i) => { if (!keep.includes(i)) line('', `{${v} = ${ss[i]}} مستبعد لأنه يجعل المقام صفرًا`) }); xs = keep.map(i => xs[i]); ss = keep.map(i => ss[i]); Qs = keep.map(i => Qs[i]) } }
      if (!xs.length) { line('', 'لا يوجد حل', 'end'); return { steps: o, kind: 'eq', v, sol: { t: 'none' } } }
      const last = o[o.length - 1], fin = ss.map(s => `${v} = ${s}`).join(' " أو " '); if (last.s !== fin) line(fin, 'الحل', 'ans'); else last.k = 'ans';
      if (Qs && Qs.length === 1 && Qs[0] && !has(L, z => z.t === 'f')) { const n = N(Qs[0]); if (!isI(Qs[0]) && !isDec(Qs[0])) { const e = o[o.length - 1], d = dstr(Qs[0]), w = Qs[0].n / Qs[0].d, r = ab(Qs[0].n) % Qs[0].d, x = []; if (w) x.push(`{${w} ${r}/${Qs[0].d}}`); if (d && d.length < 8) x.push(`{${d}}`); if (x.length) e.r += ` (أي ${x.join(' = ')})` } line(`${st(put(L, v, n))} = ${st(put(R, v, n))}`, `التحقق: كل طرف يساوي {${ns(val(put(L, v, n)))}} ✓`, 'ok') }
      return { steps: o, kind: 'eq', v, sol: { t: 'set', x: xs, s: ss } };
    }
    function higher(P, op, Q, D) {
      let c = co(D, v), n = c.length - 1; const zero = () => line(`${us(c, v)} ${op} 0`, zero.r), me = (opt && opt.me) || 'auto';
      /* a·x² = k : take the root directly */
      if (n === 2 && z0(c[1]) && op === '=' && me === 'auto' && !z0(c[0])) {
        const a = c[2], k = neg(c[0]), x2 = v + '^2'; if (Q.size > 1 || (Q.size === 1 && !Q.has('')) || P.size > 1) line(`${join([[a, x2]])} = ${ns(k)}`, `نجعل {${x2}} في طرف والعدد في الطرف الآخر`); const r = div(k, a); if (!is1(a)) line(`${x2} = ${ns(r)}`, `نقسم الطرفين على {${ns(a)}}`);
        if (sg(r) < 0) { line('', 'مربع أي عدد حقيقي لا يكون سالبًا، إذن لا يوجد حل حقيقي', 'end'); return { steps: out, kind: 'eq', v, sol: { t: 'none' } } }
        const s = qrt(r), t = s ? ns(s) : isI(r) ? sq(r.n) : r.d !== 1n && rt(r.d) ? `(${sq(r.n)})/(${rt(r.d)})` : `(${sq(r.n * r.d)})/(${r.d})`; line(`${v} = +-${t}`, 'نأخذ الجذر التربيعي للطرفين (موجب وسالب)'); const x = Math.sqrt(F(r)); return finish(out, v, [-x, x], ['-' + t, t], s ? '' : `أي {${v} ~= ${nice(-x)}} أو {${v} ~= ${nice(x)}}`, s ? [neg(s), s] : null);
      }
      if (Q.size) { zero.r = 'ننقل كل الحدود إلى طرف واحد ليصبح الطرف الآخر صفرًا'; zero() }
      let m = c.reduce((s, x) => lcm(s, x.d), 1n), g = c.reduce((s, x) => gcd(s, x.n * (m / x.d)), 0n); if (sg(c[n]) < 0) g = -g; const k = q(m, g);
      if (!is1(k)) { if (sg(k) < 0) op = FL[op]; c = c.map(x => mul(x, k)); zero.r = (isI(k) ? `نضرب ${W} في {${ns(k)}}` : `نقسم ${W} على {${ns(div(I, k))}}`) + (sg(k) < 0 && op !== '=' ? ' فينقلب الرمز' : ''); zero() }
      let rts = [], srt = [], Qs = [];
      if (n === 2) {
        const [C, B, A2] = c, dl = sub(mul(B, B), mul(q(4), mul(A2, C))), sd = qrt(dl);
        if (me === 'sq') { const r = square(A2, B, C); if (r) return r }
        else if ((me === 'auto' || me === 'fac') && sd) { factorSteps(c, v, out, line, ` ${op} 0`); }
        else { if (me === 'fac') line('', 'لا تتحلل بأعداد نسبية، فنستعمل القانون العام'); line(`a = ${ns(A2)} , b = ${ns(B)} , c = ${ns(C)}`, 'نحدد المعاملات للقانون العام'); const pr = x => sg(x) < 0 ? `(${ns(x)})` : ns(x); line(`Delta = b^2 - 4ac = ${pr(B)}^2 - 4 * ${pr(A2)} * ${pr(C)} = ${ns(dl)}`, 'المميّز'); if (sg(dl) >= 0) { const t = 2n * A2.n, [k2, m2] = surd(dl.n); line(`${v} = (-b +- sqrt(Delta))/(2a) = (${ns(neg(B))} +- sqrt(${ns(dl)}))/(${t})`, op === '=' ? 'نعوّض في القانون العام' : 'أصفار المقدار بالقانون العام'); if (!sd) { const g2 = gcd(gcd(B.n, k2), t), b2 = -B.n / g2, k3 = k2 / g2, t2 = t / g2, rs = k3 === 1n ? `sqrt(${m2})` : `${k3}sqrt(${m2})`; const f = s => { const top = b2 === 0n ? (s < 0 ? '-' : '') + rs : `${b2} ${s === 0 ? '+-' : s < 0 ? '-' : '+'} ${rs}`; return t2 === 1n ? top : `(${top})/(${t2})` }; if (k2 > 1n || g2 > 1n) line(`${v} = ${f(0)}`, op === '=' ? 'نبسّط الجذر والكسر' : 'أصفار المقدار بعد التبسيط'); srt = [f(-1), f(1)] } } }
        if (sg(dl) < 0) { line('', 'المميّز سالب، إذن لا توجد جذور حقيقية', op === '=' ? 'end' : ''); if (op === '=') return { steps: out, kind: 'eq', v, sol: { t: 'none' } } }
        else if (sd) { Qs = [div(sub(neg(B), sd), mul(q(2), A2)), div(add(neg(B), sd), mul(q(2), A2))]; if (z0(dl)) Qs.pop(); rts = Qs.map(F); srt = Qs.map(ns) } else { rts = [-1, 1].map(s => (-F(B) + s * Math.sqrt(F(dl))) / 2 / F(A2)); Qs = null }
      } else {
        const fz = factorSteps(c, v, out, line, ` ${op} 0`); Qs = fz.roots; rts = Qs.map(F); srt = Qs.map(ns); if (fz.rest) { const rc = co(fz.rest, v); if (rc.length === 3) { const [C, B, A2] = rc, dl = sub(mul(B, B), mul(q(4), mul(A2, C))); if (sg(dl) < 0) line('', `{${us(rc, v)}} مميّزه سالب فليس له جذور حقيقية`); else { const e = equation(us(rc, v), '=', '0', { v, me: 'gen' }); if (e.sol.t === 'set') { rts = rts.concat(e.sol.x); srt = srt.concat(e.sol.s); line(`${v} = ${e.sol.s.join(` " أو " ${v} = `)}`, `جذرا {${us(rc, v)}} بالقانون العام`) } Qs = null } } else { const ex = nroots(x => rc.reduceRight((s, k) => s * x + F(k), 0)); if (ex.length) { line('', `العامل {${us(rc, v)}} لا يتحلل بأعداد نسبية، وجذوره تقريبية من الرسم`); rts = rts.concat(ex); srt = srt.concat(ex.map(nice)); Qs = null } } }
        const ix = rts.map((_, i) => i).sort((a, b) => rts[a] - rts[b]); rts = ix.map(i => rts[i]); srt = ix.map(i => srt[i]); if (Qs) Qs = ix.map(i => Qs[i]);
      }
      if (op === '=') { if (n === 2 && Qs && Qs.length === 1) { const r = finish(out, v, rts, srt, '', Qs); const a = r.steps.find(x => x.k === 'ans'); if (a) a.r = 'جذر واحد مكرر'; return r } return finish(out, v, rts, srt, Qs || !rts.length ? '' : `أي ${rts.map(x => `{${v} ~= ${nice(x)}}`).join(' أو ')}`, Qs) }
      /* sign study */
      const fx = x => c.reduceRight((s, k) => s * x + F(k), 0), pts = [-Infinity, ...rts, Infinity], want = op[0] === '>' ? 1 : -1, inc = op.length === 2, iv = []; for (let i = 0; i + 1 < pts.length; i++) { const lo = pts[i], hi = pts[i + 1], x = lo === -Infinity ? (hi === Infinity ? 0 : hi - 1) : hi === Infinity ? lo + 1 : (lo + hi) / 2; if (Math.sign(fx(x)) === want) iv.push([i, i + 1]) }
      const mg = []; iv.forEach(([a, b]) => { const p = mg[mg.length - 1]; if (p && p[1] === a && inc) p[1] = b; else mg.push([a, b]) }); if (inc) rts.forEach((x, i) => { if (!mg.some(([a, b]) => a <= i + 1 && b >= i + 1)) mg.push([i + 1, i + 1]) }); mg.sort((a, b) => a[0] - b[0]);
      const nm = i => srt[i - 1], le = inc ? '<=' : '<', E = rts.length + 1, tx = mg.map(([a, b]) => a === b ? `${v} = ${nm(a)}` : a === 0 && b === E ? null : a === 0 ? `${v} ${le} ${nm(b)}` : b === E ? `${v} ${inc ? '>=' : '>'} ${nm(a)}` : `${nm(a)} ${le} ${v} ${le} ${nm(b)}`);
      if (rts.length) line(rts.map((_, i) => `${v} = ${srt[i]}`).join(' , '), 'أصفار المقدار تقسم خط الأعداد إلى فترات، نختبر إشارة كل فترة');
      if (!mg.length) { line('', 'لا توجد فترة تحقق المتباينة: لا يوجد حل', 'end'); return { steps: out, kind: 'ineq', v, op, sol: { t: 'none' } } } if (tx.includes(null)) { line('', 'المتباينة صحيحة لكل الأعداد الحقيقية', 'end'); return { steps: out, kind: 'ineq', v, op, sol: { t: 'all' } } }
      line(tx.join(' " أو " '), `الفترات التي يكون فيها المقدار ${want > 0 ? 'موجبًا' : 'سالبًا'}${inc ? ' أو صفرًا' : ''}`, 'ans'); return { steps: out, kind: 'ineq', v, op, sol: { t: 'iv', iv: mg.map(([a, b]) => [pts[a], pts[b]]), inc } };

      function square(A, B, C) {
        if (op !== '=') return null; let b = div(B, A), k = neg(div(C, A)); if (!is1(A)) line(`${us([div(C, A), b, I], v)} = 0`, `نقسم الطرفين على {${ns(A)}} ليصبح معامل {${v}^2} واحدًا`); line(`${us([O, b, I], v)} = ${ns(k)}`, 'ننقل الحد الثابت'); const h = div(b, q(2)), h2 = mul(h, h), r = add(k, h2); if (z0(b)) return null;
        line(`${us([h2, b, I], v)} = ${ns(k)} + ${ns(h2)}`, `نضيف مربع نصف معامل {${v}} إلى الطرفين: {(${ns(h)})^2 = ${ns(h2)}}`); line(`(${us([h, I], v)})^2 = ${ns(r)}`, 'الطرف الأول مربع كامل'); if (sg(r) < 0) { line('', 'المربع لا يكون سالبًا، إذن لا يوجد حل حقيقي', 'end'); return { steps: out, kind: 'eq', v, sol: { t: 'none' } } }
        const s = qrt(r), t = s ? ns(s) : isI(r) ? sq(r.n) : `(${sq(rt(r.d) ? r.n : r.n * r.d)})/(${rt(r.d) || r.d})`; line(`${us([h, I], v)} = ${z0(r) ? '0' : '+-' + t}`, 'نأخذ الجذر التربيعي للطرفين'); const x = Math.sqrt(F(r)), hh = -F(h); if (z0(r)) return finish(out, v, [hh], [ns(neg(h))], '', [neg(h)]);
        const nh = ns(neg(h)); if (s) { const S = [sub(neg(h), s), add(neg(h), s)]; return finish(out, v, S.map(F), S.map(ns), '', S) } line(`${v} = ${nh} +- ${t}`, sg(h) > 0 ? `نطرح {${ns(h)}} من الطرفين` : `نضيف {${nh}} إلى الطرفين`); return finish(out, v, [hh - x, hh + x], [`${nh} - ${t}`, `${nh} + ${t}`], `أي {${v} ~= ${nice(hh - x)}} أو {${v} ~= ${nice(hh + x)}}`, null);
      }
    }
  }
  const monoAst = k => mo(k).map(([v, n]) => n === 1 ? V(v) : { t: '^', a: V(v), b: Ni(n) }).reduce((a, b) => ({ t: '*', a, b }));
  const rroots = c => { if (!c) return []; const r = []; let g = facts(c); g.f.forEach(x => { if (x.length === 2) { const z = neg(div(x[0], x[1])); if (!r.some(y => eq(y, z))) r.push(z) } }); return r };
  function pdiv(p, d, v) { const a = co(p, v), b = co(d, v); if (!a || !b) bad('هذه المعادلة خارج ما أحلّه بالخطوات'); const r = a.slice(), out = Array(Math.max(1, a.length - b.length + 1)).fill(O); for (let i = a.length - b.length; i >= 0; i--) { const k = div(r[i + b.length - 1], b[b.length - 1]); out[i] = k; b.forEach((c, j) => { r[i + j] = sub(r[i + j], mul(k, c)) }) } if (r.some(x => !z0(x))) bad('هذه المعادلة خارج ما أحلّه بالخطوات'); return un(out, v) }
  const nroots = f => { const r = [], n = 8000, a = -40, h = 80 / n; let p = f(a); for (let i = 1; i <= n; i++) { const x = a + i * h, y = f(x); if (y === 0) r.push(x); else if (isFinite(p) && isFinite(y) && p * y < 0) { let l = x - h, u = x, fl = p; for (let k = 0; k < 60; k++) { const m = (l + u) / 2, fm = f(m); if (fl * fm <= 0) u = m; else { l = m; fl = fm } } if (Math.abs(f((l + u) / 2)) < 1e-5) r.push((l + u) / 2) } p = y } return r.filter((x, i) => !i || Math.abs(x - r[i - 1]) > 1e-6).slice(0, 8) };
  function numeric(L, R, op, v, out) {
    if (op !== '=') bad('هذه المتباينة خارج ما أحلّه بالخطوات. جرّب رسمها'); const r = nroots(x => ev(L, { [v]: x }) - ev(R, { [v]: x })); out.push({ s: '', r: 'هذه المعادلة لا تُحل بخطوات جبرية بسيطة، فنبحث عن تقاطع رسم الطرفين', k: '' });
    if (!r.length) { out.push({ s: '', r: 'لا يظهر تقاطع بين {-40} و {40}', k: 'end' }); return { steps: out, kind: 'eq', v, num: 1, sol: { t: 'none' } } } out.push({ s: r.map(x => `${v} ~= ${nice(x)}`).join(' " أو " '), r: 'الحل التقريبي من الرسم بين {-40} و {40}', k: 'ans' }); return { steps: out, kind: 'eq', v, num: 1, sol: { t: 'set', x: r, s: r.map(nice) } };
  }

  /* =====================================================================  FACTORING  */
  /* all rational linear factors of a polynomial with rational coefficients: { k, f:[coeff arrays] } */
  function facts(c) {
    c = c.slice(); const m = c.reduce((s, x) => lcm(s, x.d), 1n); let g = c.reduce((s, x) => gcd(s, x.n * (m / x.d)), 0n); if (sg(c[c.length - 1]) < 0) g = -g; const k = q(g, m); c = c.map(x => div(x, k)); const f = [];
    while (c.length > 1 && z0(c[0])) { f.push([O, I]); c.shift() }
    const dv = n => { n = ab(n); const r = []; for (let i = 1n; i * i <= n && i < 20000n; i++) if (n % i === 0n) { r.push(i); if (i * i !== n) r.push(n / i) } return r.sort((a, b) => a < b ? -1 : 1) };
    for (let go = true; go && c.length > 2;) { go = false; const P = dv(c[0].n), Q = dv(c[c.length - 1].n); find: for (const b of Q) for (const a of P) for (const s of [1n, -1n]) { const r = q(s * a, b); if (z0(pval(c, r))) { f.push([neg(q(r.n)), q(r.d)]); const d = [neg(q(r.n)), q(r.d)], o = Array(c.length - 1).fill(O), t = c.slice(); for (let i = c.length - 2; i >= 0; i--) { o[i] = div(t[i + 1], d[1]); t[i] = sub(t[i], mul(o[i], d[0])) } c = o; go = true; break find } } }
    if (c.length > 1) f.push(c); return { k, f };
  }
  const fstr = (L, v, k) => { const C = []; L.forEach(f => { const s = us(f, v), h = C.find(x => x[0] === s); if (h) h[1]++; else C.push([s, 1, f]) }); C.sort((a, b) => (a[0] === v ? -1 : b[0] === v ? 1 : 0)); const one = C.length === 1 && C[0][1] === 1 && (!k || is1(k)); return (k && !is1(k) ? (eq(k, q(-1)) ? '-' : ns(k)) : '') + C.map(([s, n, f]) => (f.length === 2 && z0(f[0]) && is1(f[1]) ? s : one ? s : `(${s})`) + (n > 1 ? '^' + n : '')).join('') };
  /* writes the factoring lines for integer coefficients; tail = ' = 0' in an equation, '' in an expression */
  function factorSteps(c, v, out, line, tail, pre) {
    const P = pre || '', G2 = facts(c), roots = []; G2.f.forEach(f => { if (f.length === 2) { const z = neg(div(f[0], f[1])); if (!roots.some(y => eq(y, z))) roots.push(z) } });
    const T = s => P + s + tail; let w = c, k = ''; if (c.length > 2 && z0(c[0])) { let i = 0; while (z0(w[0])) { w = w.slice(1); i++ } k = i === 1 ? v : `${v}^${i}`; line(T(`${k}(${us(w, v)})`), `نُخرج العامل المشترك {${k}}`) }
    const f0 = fstr(G2.f, v), fin = T(P && G2.f.length === 1 && G2.f[0].length > 1 && us(G2.f[0], v).includes(' ') ? `(${f0})` : f0);
    if (w.length === 3) quad(w); else if (w.length > 3) {
      if (w.length === 4 && z0(w[1]) && z0(w[2]) && cb(w[0]) != null && cb(w[3]) != null && G2.f.some(f => f.length === 2)) { const a = cb(w[3]), b = cb(w[0]); line(T(k + fstr(facts(w).f, v)), sg(q(b)) > 0 ? 'مجموع مكعبين: {a^3 + b^3 = (a + b)(a^2 - ab + b^2)}' : 'فرق بين مكعبين: {a^3 - b^3 = (a - b)(a^2 + ab + b^2)}') }
      else if (w.length === 5 && z0(w[1]) && z0(w[3]) && qrt(w[4]) && sg(w[0]) < 0 && qrt(neg(w[0]))) { const a = qrt(w[4]), b = qrt(neg(w[0])), x2 = join([[a, v + '^2']]); line(T(`${k}(${x2} - ${ns(b)})(${x2} + ${ns(b)})`), 'فرق بين مربعين: {a^2 - b^2 = (a - b)(a + b)}') }
      else { let cur = w, done = k; for (const f of facts(w).f.slice()) { if (cur.length <= 3 || f.length !== 2) break; const r = neg(div(f[0], f[1])); cur = co(pdiv(un(cur, v), un(f, v), v), v); done += `(${us(f, v)})`; line(T(`${done}(${us(cur, v)})`), `{${v} = ${ns(r)}} يجعل المقدار صفرًا، إذن {${us(f, v)}} عامل، ونقسم عليه`) } if (cur.length === 3) quad(cur, done) }
    }
    line(fin, 'التحليل النهائي', tail ? '' : 'ans');
    if (tail.trim().startsWith('=') && roots.length) { const L = G2.f.filter((f, i) => f.length === 2 && G2.f.findIndex(g => us(g, v) === us(f, v)) === i); if (L.length > 1) line(L.map(f => us(f, v) + ' = 0').join(' " أو " '), 'حاصل الضرب صفر، إذن أحد العوامل صفر') }
    return { roots, rest: G2.f.find(f => f.length > 2) ? un(G2.f.find(f => f.length > 2), v) : null, final: fin };
    function cb(x) { if (!isI(x)) return null; const r = BigInt(Math.round(Math.cbrt(Number(x.n)))); return r * r * r === x.n ? r : null }
    function quad(w, d0) {
      const [C, B, A] = w, d = d0 || k, dl = sub(mul(B, B), mul(q(4), mul(A, C))), s = qrt(dl); if (!s || !isI(s) || z0(C)) return; const W2 = fstr(facts(w).f, v);
      if (z0(B)) return line(T(d + W2), 'فرق بين مربعين: {a^2 - b^2 = (a - b)(a + b)}'); if (z0(dl)) return line(T(d + W2), 'مربع كامل: {a^2 +- 2ab + b^2 = (a +- b)^2}');
      const p = div(add(B, s), q(2)), r = div(sub(B, s), q(2)), n2 = x => sg(x) < 0 ? `(${ns(x)})` : ns(x); if (is1(A)) return line(T(d + W2), `عددان حاصل ضربهما {${ns(C)}} ومجموعهما {${ns(B)}}: هما {${ns(p)}} و {${ns(r)}}`);
      const br = s => d || P ? `${d}(${s})` : s; line(T(br(join([[A, v + '^2'], [p, v], [r, v], [C, '']]))), `عددان حاصل ضربهما {${ns(A)} * ${n2(C)} = ${ns(mul(A, C))}} ومجموعهما {${ns(B)}}: هما {${ns(p)}} و {${ns(r)}}`);
      const g = q(gcd(A.n, p.n)), i1 = [div(p, g), div(A, g)], h = div(r, i1[1]); line(T(br(`${is1(g) ? '' : ns(g)}${v}(${us(i1, v)}) ${sg(h) < 0 ? '-' : '+'} ${is1(abs(h)) ? '' : ns(abs(h))}(${us(i1, v)})`)), 'نُخرج العامل المشترك من كل حدّين'); line(T(d + W2), `نُخرج {${us(i1, v)}} عاملًا مشتركًا`);
    }
  }
  function factor(src) {
    const o = parse(src), p = poly(o), out = [], line = (s, r, k) => { const l = out[out.length - 1]; if (l && l.s === s) { if (k) l.k = k; return } out.push({ s, r, k: k || '' }) }; if (!p) bad('اكتب مقدارًا من حدود مثل {x^2 + 5x + 6}'); const vs = [...vars(o)];
    line(st(o), 'المقدار', 'src'); if (!vs.length) { const n = val(o); if (!n || !isI(n) || n.n < 2n) bad('اكتب مقدارًا فيه متغير، أو عددًا أكبر من ١'); return primes(n.n, out) } line(ps(p), p.size < terms(o).length ? 'نجمع الحدود المتشابهة' : has(o, z => z.t === 'p') ? 'نفكّ الأقواس ونرتّب الحدود' : 'نرتّب الحدود');
    /* common factor of all the terms */
    const ks = [...p.keys()], cs = [...p.values()], m = cs.reduce((s, x) => lcm(s, x.d), 1n); let g = cs.reduce((s, x) => gcd(s, x.n * (m / x.d)), 0n); const lead = order(p)[0]; if (sg(lead[1]) < 0) g = -g; const gk = q(g, m), ge = mk(vs.map(v => [v, Math.min(...ks.map(k => (mo(k).find(e => e[0] === v) || [0, 0])[1]))]));
    let r = p, pre = ''; if (!is1(gk) || ge) { r = new Map(); p.forEach((c, k) => { const e = new Map(mo(k)); mo(ge).forEach(([v, n]) => e.set(v, e.get(v) - n)); r.set(mk([...e]), div(c, gk)) }); const f = join([[gk, mstr(ge)]]); if (r.size === 1 && r.has('')) { line(f, 'حد واحد لا يحتاج تحليلًا', 'ans'); return { steps: out, kind: 'fac', ans: f } } pre = f === '1' ? '' : f === '-1' ? '-' : f; line(`${pre}(${ps(r)})`, pre === '-' ? 'نُخرج الإشارة السالبة' : `نُخرج العامل المشترك الأكبر {${pre}}`) }
    const vv = [...new Set([...r.keys()].flatMap(k => mo(k).map(e => e[0])))]; let fin;
    if (vv.length === 1) { const c = co(r, vv[0]); if (c.length === 2) fin = `${pre}${pre ? '(' : ''}${ps(r)}${pre ? ')' : ''}`; else fin = factorSteps(c, vv[0], out, line, '', pre).final }
    else if (vv.length === 2 && [...r.keys()].every(k => mo(k).reduce((s, e) => s + e[1], 0) === 2)) { const [a, b] = vv.sort(), c = [r.get(b + '^2') || O, r.get(`${a}^1,${b}^1`) || O, r.get(a + '^2') || O]; if (!z0(c[2]) && !z0(c[0])) { const f = facts(c); if (f.f.length > 1) { const w = f.f.map(z => join([[z[1], a], [z[0], b]])), same = w[0] === w[1]; fin = pre + (same ? `(${w[0]})^2` : w.map(z => `(${z})`).join('')); line(fin, z0(c[1]) ? 'فرق بين مربعين: {a^2 - b^2 = (a - b)(a + b)}' : same ? 'مربع كامل' : `عددان حاصل ضربهما {${ns(mul(c[2], c[0]))}} ومجموعهما {${ns(c[1])}}`, 'ans') } } }
    const l = out[out.length - 1]; if (l.k !== 'ans' && l.k !== 'src') l.k = 'ans'; if (out.length < 2 || (out.length === 2 && fin && out[1].s === ps(p) && !pre)) { out.push({ s: '', r: vv.length === 1 && co(r, vv[0]).length === 3 ? 'لا يتحلل بأعداد نسبية (المميّز ليس مربعًا كاملًا)' : 'لا يتحلل أكثر من ذلك بأعداد نسبية', k: 'end' }) }
    return { steps: out, kind: 'fac', ans: fin || l.s, p };
  }
  function primes(n, out) { let m = n; const L = []; for (let p = 2n; p * p <= m; p++) while (m % p === 0n) { L.push(p); m /= p; out.push({ s: `${n} = ${L.join(' * ')} * ${m}`, r: `نقسم على العدد الأولي {${p}}`, k: '' }) } L.push(m); if (L.length === 1) { out.push({ s: '', r: 'عدد أولي: لا يقبل القسمة إلا على نفسه وعلى واحد', k: 'end' }); return { steps: out, kind: 'fac', ans: String(n) } } const l = out[out.length - 1]; if (l.s.endsWith(' * 1')) out.pop(); const C = []; L.filter(x => x > 1n).forEach(x => { const h = C.find(c => c[0] === x); if (h) h[1]++; else C.push([x, 1]) }); const s = C.map(([a, b]) => b > 1 ? `${a}^${b}` : a).join(' * '); out.push({ s: `${n} = ${s}`, r: 'العوامل الأولية بالصورة الأسية', k: 'ans' }); return { steps: out, kind: 'fac', ans: s } }

  /* =====================================================================  EXPAND AND SIMPLIFY  */
  function simplify(src) {
    const o = parse(src), out = [], line = (s, r, k) => { const l = out[out.length - 1]; if (l && l.s === s) { if (k) l.k = k; return } out.push({ s, r, k: k || '' }) }; line(st(o), 'المقدار', 'src'); const p = poly(o);
    if (p) { const T = terms(o); if (T.some(t => t.f.some(f => isSum(f) || (f.t === '^' && isSum(flatP(f.a)))))) { const X = T.flatMap(t => order(tpoly(t)).map(([k, c]) => ({ c, f: k ? [monoAst(k)] : [], g: [] }))); line(tline(X), 'نفكّ الأقواس بالتوزيع') } line(ps(p), 'نجمع الحدود المتشابهة', 'ans'); if (out.length === 1) out.push({ s: '', r: 'المقدار في أبسط صورة', k: 'end' }); return { steps: out, kind: 'sim', ans: ps(p), p } }
    const r = rat(o), vs = [...vars(o)]; if (!r || vs.length !== 1) { const f = N2A(nf(o)); line(st(f), 'أبسط صورة', 'ans'); return { steps: out, kind: 'sim', ans: st(f) } } const v = vs[0], fr = (a, b) => b === '1' ? a : `(${a})/(${b})`;
    line(fr(ps(r[0]), ps(r[1])), 'نوحّد المقامات ونجمع البسط'); const A = facts(co(r[0], v)), B = facts(co(r[1], v)), k = div(A.k, B.k), sh = (F0, k) => { const s = fstr(F0, v); return F0.length ? (k === 1n ? s : k + (F0.length === 1 ? `(${s})` : s)) : String(k) }, tp = ab(k.n), bt = k.d, sn = sg(k) < 0 ? '-' : '';
    if (A.f.length > 1 || B.f.length > 1) line(sn + fr(sh(A.f, tp), sh(B.f, bt)), 'نحلّل البسط والمقام'); const af = A.f.slice(), bf = [], cut = []; B.f.forEach(f => { const i = af.findIndex(g => us(g, v) === us(f, v)); if (i >= 0) { cut.push(us(f, v)); af.splice(i, 1) } else bf.push(f) });
    const pr = L => ps(L.reduce((s, f) => pmul(s, un(f, v)), pc(I))), top = af.length ? (tp === 1n ? pr(af) : ps(psc(af.reduce((s, f) => pmul(s, un(f, v)), pc(I)), q(tp)))) : String(tp), bot = bf.length ? (bt === 1n ? pr(bf) : bt + `(${pr(bf)})`) : String(bt), ans = (sn && top.includes(' ') && bot === '1' ? `-(${top})` : sn + fr(top, bot)); line(ans, cut.length ? `نختصر العامل المشترك {${cut.join(' , ')}}` : 'أبسط صورة', 'ans');
    const ex = rroots(co(r[1], v)); if (ex.length) out.push({ s: ex.map(x => `${v} != ${ns(x)}`).join(' , '), r: 'قيم مستبعدة لأنها تجعل المقام صفرًا', k: 'ok' }); return { steps: out, kind: 'sim', ans };
  }
  function rat(o) {                                 // [numerator, denominator] as polynomials
    const p = poly(o); if (p) return [p, pc(I)]; let a, b; switch (o.t) { case 'p': return rat(o.a); case 'neg': a = rat(o.a); return a && [psc(a[0], q(-1)), a[1]]; case '*': a = rat(o.a); b = a && rat(o.b); return b && [pmul(a[0], b[0]), pmul(a[1], b[1])]; case '/': case '§': a = rat(o.a); b = a && rat(o.b); return b && [pmul(a[0], b[1]), pmul(a[1], b[0])]; case '+': case '-': a = rat(o.a); b = a && rat(o.b); if (!b) return null; { const s = o.t === '-' ? -1 : 1; if (ps(a[1]) === ps(b[1])) return [padd(a[0], b[0], s), a[1]]; return [padd(pmul(a[0], b[1]), pmul(b[0], a[1]), s), pmul(a[1], b[1])] } case '^': b = val(o.b); a = b && isI(b) && ab(b.n) < 7n && rat(o.a); if (!a) return null; { let n = pc(I), d = pc(I); for (let i = 0; i < Math.abs(Number(b.n)); i++) { n = pmul(n, a[0]); d = pmul(d, a[1]) } return b.n < 0n ? [d, n] : [n, d] } } return null;
  }

  /* =====================================================================  ARITHMETIC: THE ORDER OF OPERATIONS, FRACTIONS  */
  function arith(src) {
    let o = parse(src); const out = [{ s: st(o), r: 'المسألة', k: 'src' }], push = r => { const s = st(o); if (out[out.length - 1].s !== s) out.push({ s, r, k: '' }) }; const exact = val(o), num = ev(o, {});
    const isN = x => x.t === 'n' || (x.t === 'neg' && x.a.t === 'n'), raw = x => x.t === '/' && x.a.t === 'n' && x.b.t === 'n' && isI(x.a.v) && isI(x.b.v), ready = x => isN(x) || raw(x) || (x.t === 'neg' && raw(x.a)) || (x.t === 'p' && ready(x.a) && (sg(val(x)) < 0 || raw(x.a))), nd = x => { x = flatP(x); if (x.t === 'neg') { const [n, d] = nd(x.a); return [-n, d] } if (raw(x)) return [x.a.v.n, x.b.v.n]; const v = val(x); return [v.n, v.d] }, mkf = (n, d) => { if (!d) bad('القسمة على صفر غير معرّفة'); if (d < 0n) { n = -n; d = -d } return d === 1n ? N(q(n)) : n < 0n ? { t: 'neg', a: { t: '/', a: Ni(-n), b: Ni(d) } } : { t: '/', a: Ni(n), b: Ni(d) } };
    const isF = x => { x = flatP(x); return raw(x.t === 'neg' ? x.a : x) }, wrap = x => { const v = val(x); return x; };
    /* one operation inside this node → [new node, what was done] */
    function one(x) {
      let r; const inP = has(x, z => z.t === 'p' && !ready(z));
      if (x.t === 'p') { if (ready(x.a)) return null; r = one(x.a); return r && [{ t: 'p', a: r[0] }, r[1].startsWith('الأقواس') ? r[1] : 'الأقواس أولًا: ' + r[1]] }
      if (inP) for (const k of ['a', 'b']) if (x[k] && has(x[k], z => z.t === 'p' && !ready(z))) { r = one(x[k]); return r && [Object.assign({}, x, { [k]: r[0] }), r[1]] }
      return lvl(x, 'mx') || lvl(x, 'f') || lvl(x, '^') || lvl(x, 'pct') || chain(x) || lvl(x, '*') || lvl(x, '+');
    }
    function lvl(x, w) {
      if (!x || x.t === 'n') return null; for (const k of ['a', 'b']) if (x[k]) { const r = lvl(x[k], w); if (r) return [Object.assign({}, x, { [k]: r[0] }), r[1]] }
      if (w === 'mx' && x.t === 'mx') return [mkf(x.w * x.d + x.n, x.d), `نحوّل العدد الكسري إلى كسر غير فعلي: {(${x.w} * ${x.d} + ${x.n})/(${x.d})}`];
      if (w === 'f' && x.t === 'f' && ready(x.a)) { const v = val(x); return v ? [N(v), x.f === 'sqrt' ? `الجذر: {${st(x)} = ${ns(v)}}` : `القيمة المطلقة: {${st(x)} = ${ns(v)}}`] : null }
      if (w === '^' && x.t === '^' && ready(x.a) && ready(x.b)) { const v = val(x); if (!v) return null; const n = Number(val(x.b).n), s = n > 1 && n < 6 ? ` = ${Array(n).fill(st(x.a, 2.1)).join(' * ')}` : ''; return [isI(v) || isDec(v) ? N(v) : mkf(v.n, v.d), `الأسس: {${st(x)}${s} = ${ns(v)}}`] }
      if (w === 'pct' && x.t === '/' && !raw(x) && ready(x.a) && ready(x.b)) { const a = nd(x.a), b = nd(x.b), v = val(x); if (isDec(v)) return [N(v), `{${st(x)} = ${ns(v)}}`]; if (a[1] === 1n && b[1] === 1n) return [mkf(a[0], b[0]), 'الكسر']; return [mkf(a[0] * b[1], a[1] * b[0]), 'قسمة كسرين: نضرب في مقلوب المقام'] }
      if (w === '*' && (x.t === '*' || x.t === '§') && ready(x.a) && ready(x.b)) {
        const v = val(x), a = nd(x.a), b = nd(x.b), fr = isF(x.a) || isF(x.b); if (x.t === '§' && fr) return [{ t: '*', a: x.a, b: mkf(b[1], b[0]), x: 1 }, `القسمة على {${st(flatP(x.b))}} هي الضرب في مقلوبه {${st(mkf(b[1], b[0]))}}`];
        if (x.t === '*' && fr) return [mkf(a[0] * b[0], a[1] * b[1]), `نضرب البسط في البسط والمقام في المقام: {(${a[0] < 0n ? `(${a[0]})` : a[0]} * ${b[0] < 0n ? `(${b[0]})` : b[0]})/(${a[1]} * ${b[1]})}`]; const T = Object.assign({}, x, { x: 1 }); return isI(v) || isDec(v) ? [N(v), `${x.t === '*' ? 'الضرب' : 'القسمة'}: {${st(T)} = ${ns(v)}}`] : [mkf(a[0] * b[1], a[1] * b[0]), 'لا تقبل القسمة بدون باقٍ، فنكتبها كسرًا'];
      }
      if (w === '+' && (x.t === '+' || x.t === '-') && ready(x.a) && ready(x.b)) { const v = val(x), a = nd(x.a), b = nd(x.b); if (isF(x.a) || isF(x.b)) { const s = x.t === '+' ? a[0] + b[0] : a[0] - b[0]; return [mkf(s, a[1]), `المقامات متساوية: {(${a[0]} ${x.t} ${b[0] < 0n ? `(${b[0]})` : b[0]})/(${a[1]})}`] } return [N(v), `${x.t === '+' ? 'الجمع' : 'الطرح'}: {${st(x)} = ${ns(v)}}`] }
      if (w === '+' && x.t === 'neg' && x.a.t === 'p' && ready(x.a)) return [N(neg(val(x.a))), 'معكوس العدد']; return null;
    }
    /* a sum of fractions with different denominators: one common denominator for all of them */
    function chain(x) {
      if (x.t === 'p') { const r = chain(x.a); return r && [{ t: 'p', a: r[0] }, r[1]] } if (x.t !== '+' && x.t !== '-') return null; const L = []; let ok = true; const go = y => { if (y.t === '+' || y.t === '-') { go(y.a); go(y.b) } else if (ready(y)) L.push(y); else ok = false }; go(x); if (!ok || !L.some(isF)) return null; const ds = L.map(y => nd(y)[1]), m = ds.reduce(lcm, 1n); if (ds.every(d => d === m)) return null;
      const re = y => { if (y.t === '+' || y.t === '-') return { t: y.t, a: re(y.a), b: re(y.b) }; const [n, d] = nd(y); const f = mkf(n * (m / d), m); return n < 0n ? { t: 'p', a: f } : f }; return [re(x), `نوحّد المقامات، والمقام المشترك {${m}}`];
    }
    const clean = x => { if (x.t === 'p') { const i = clean(x.a); return ready(i) && !(sg(val(i)) < 0 || isF(i)) ? i : { t: 'p', a: i } } return Object.assign({}, x, x.a ? { a: clean(x.a) } : {}, x.b ? { b: clean(x.b) } : {}) };
    const dropLast = x => { x = flatP(x); return x };
    for (let i = 0; i < 60; i++) { if (ready(dropLast(o))) { o = dropLast(o); break } const r = one(o); if (!r) break; o = clean(r[0]); if (ready(dropLast(o))) o = dropLast(o); push(r[1]) }
    if (exact) { const [n, d] = ready(o) ? nd(o) : [exact.n, exact.d], g = gcd(n, d); if (d > 1n && g > 1n) { o = mkf(n / g, d / g); push(`نبسّط بقسمة البسط والمقام على {${g}}`) } const l = out[out.length - 1]; l.k = 'ans'; if (!isI(exact) && !isDec(exact)) { const x = [], w = ab(exact.n) / exact.d, r = ab(exact.n) % exact.d, ds = dstr(exact); if (w) x.push(`{${exact.n < 0n ? '-' : ''}${w} ${r}/${exact.d}}`); if (ds && ds.length < 9) x.push(`{${ds}}`); if (x.length) out.push({ s: '', r: 'ويساوي أيضًا ' + x.join(' = '), k: 'ok' }) } return { steps: out, kind: 'num', ans: ns(exact), x: F(exact) } }
    if (!isFinite(num)) bad('لا يمكن حساب هذه المسألة'); out.push({ s: `~= ${nice(num)}`, r: 'القيمة التقريبية', k: 'ans' }); return { steps: out, kind: 'num', ans: nice(num), x: num };
  }

  /* =====================================================================  TWO EQUATIONS, TWO UNKNOWNS  */
  function system(E) {
    if (E.length !== 2) bad('اكتب معادلتين بمجهولين'); const P = E.map(e => { const m = e.split('='); if (m.length !== 2) bad('كل سطر يحتاج علامة ='); const a = parse(m[0]), b = parse(m[1]); return { a, b, p: padd(poly(a) || bad('النظام غير خطي'), poly(b) || bad('النظام غير خطي'), -1) } }), vs = [...new Set(P.flatMap(z => [...vars(z.a), ...vars(z.b)]))].sort(); if (vs.length !== 2) bad('النظام يحتاج مجهولين بالضبط'); const [x, y] = vs; if (P.some(z => pdeg(z.p) !== 1)) bad('النظام غير خطي');
    let C = P.map(z => [z.p.get(x + '^1') || O, z.p.get(y + '^1') || O, neg(z.p.get('') || O)]); const out = [], line = (s, r, k) => { if (out.length && out[out.length - 1].s === s) return; out.push({ s, r: r || '', k: k || '' }) }, es = c => `${join([[c[0], x], [c[1], y]].filter(t => !z0(t[0])))} = ${ns(c[2])}`, sys = (a, b) => `sys(${a}, ${b})`;
    line(sys(`${st(P[0].a)} = ${st(P[0].b)}`, `${st(P[1].a)} = ${st(P[1].b)}`), 'نظام معادلتين', 'src'); const cl = c => { const m = c.reduce((s, z) => isDec(z) ? s : lcm(s, z.d), 1n); return m > 1n ? c.map(z => mul(z, q(m))) : c }; C = C.map(cl); line(sys(es(C[0]), es(C[1])), 'نكتب كل معادلة: المجهولان في طرف والعدد في الطرف الآخر');
    const D = sub(mul(C[0][0], C[1][1]), mul(C[1][0], C[0][1])); if (z0(D)) { const same = z0(sub(mul(C[0][0], C[1][2]), mul(C[1][0], C[0][2]))) && z0(sub(mul(C[0][1], C[1][2]), mul(C[1][1], C[0][2]))); line('', same ? 'المعادلتان متكافئتان: عدد لا نهائي من الحلول' : 'المستقيمان متوازيان: لا يوجد حل', 'end'); return { steps: out, kind: 'sys', vs, sol: { t: same ? 'all' : 'none' } } }
    let one = C.findIndex(c => z0(c[0]) || z0(c[1])), S = {}, frm; if (one >= 0) { const i = z0(C[one][0]) ? 1 : 0; S[vs[i]] = div(C[one][2], C[one][i]); line(`${vs[i]} = ${ns(S[vs[i]])}`, 'من المعادلة التي فيها مجهول واحد'); frm = [i, 1 - one] }
    else {
      const cost = i => { const l = C[0][i], r = C[1][i]; if (isI(l) && isI(r)) { const m = lcm(l.n, r.n); return Number(m / ab(l.n) + m / ab(r.n)) - (sg(l) !== sg(r) ? .5 : 0) } return 99 }, i = cost(1) <= cost(0) ? 1 : 0, l = C[0][i], r = C[1][i]; let k0, k1; if (isI(l) && isI(r)) { const m = lcm(l.n, r.n); k0 = q(m / ab(l.n)); k1 = q(m / ab(r.n)) } else { k0 = abs(r); k1 = abs(l) }
      const M = [C[0].map(z => mul(z, k0)), C[1].map(z => mul(z, k1))]; if (!is1(k0) || !is1(k1)) line(sys(es(M[0]), es(M[1])), [!is1(k0) ? `نضرب الأولى في {${ns(k0)}}` : '', !is1(k1) ? `${is1(k0) ? 'نضرب' : 'و'} الثانية في {${ns(k1)}}` : ''].filter(Boolean).join(' ') + ` ليتساوى معامل {${vs[i]}}`);
      const plus = sg(M[0][i]) !== sg(M[1][i]), Z = M[0].map((z, j) => plus ? add(z, M[1][j]) : sub(z, M[1][j])), j = 1 - i; line(`${join([[Z[j], vs[j]]])} = ${ns(Z[2])}`, `${plus ? 'نجمع المعادلتين' : 'نطرح المعادلة الثانية من الأولى'} فيُحذف {${vs[i]}}`); S[vs[j]] = div(Z[2], Z[j]); line(`${vs[j]} = ${ns(S[vs[j]])}`, `نقسم الطرفين على {${ns(Z[j])}}`); frm = [j, is1(abs(C[1][i])) && !is1(abs(C[0][i])) ? 1 : 0];
    }
    const [j, e] = frm, i = 1 - j, c = C[e], kn = S[vs[j]], pr = z => sg(z) < 0 || !isI(z) ? `(${ns(z)})` : `(${ns(z)})`; const T = [[c[0], x], [c[1], y]].map(([k, n], m) => m === j ? [k, is1(abs(k)) && sg(kn) >= 0 ? ns(kn) : pr(kn)] : [k, n]); line(`${join(T)} = ${ns(c[2])}`, `نعوّض عن {${vs[j]}} في المعادلة ${e ? 'الثانية' : 'الأولى'}`); const rr = sub(c[2], mul(c[j], kn)); line(`${join([[c[i], vs[i]]])} = ${ns(rr)}`, 'نحسب ثم ننقل العدد'); S[vs[i]] = div(rr, c[i]); line(`${vs[i]} = ${ns(S[vs[i]])}`, `نقسم الطرفين على {${ns(c[i])}}`);
    line(`${x} = ${ns(S[x])} , ${y} = ${ns(S[y])}`, `نقطة تقاطع المستقيمين {(${ns(S[x])}, ${ns(S[y])})}`, 'ans'); return { steps: out, kind: 'sys', vs, sol: { t: 'pt', x: F(S[x]), y: F(S[y]) }, src: E };
  }

  /* =====================================================================  DERIVATIVES AND INTEGRALS  */
  /* normal form: a sum of { c, m: Map key -> { b: node, e: Q } } */
  const cst = o => !vars(o).size;
  function nf(o) {
    const c = val(o); if (c) return z0(c) ? [] : [{ c, m: new Map() }]; const base = (b, e) => [{ c: I, m: new Map([[st(b), { b, e: e || I }]]) }];
    switch (o.t) {
      case 'v': return base(o); case 'p': return nf(o.a); case 'neg': return scale(nf(o.a), q(-1)); case '+': return plus(nf(o.a), nf(o.b)); case '-': return plus(nf(o.a), scale(nf(o.b), q(-1)));
      case '*': return times(nf(o.a), nf(o.b)); case '/': case '§': return times(nf(o.a), power(nf(o.b), q(-1))); case 'f': if (o.f === 'sqrt') return power(nf(o.a), q(1, 2)); if (o.f === 'cbrt') return power(nf(o.a), q(1, 3)); return base({ t: 'f', f: o.f, a: N2A(nf(o.a)) });
      case '^': { const e = val(o.b); if (e) return power(nf(o.a), e); return base({ t: '^', a: N2A(nf(o.a)), b: N2A(nf(o.b)) }) }
    } return base(o);
  }
  const key = t => [...t.m].map(([k, x]) => k + '^' + ns(x.e)).sort().join('|'), scale = (L, k) => L.map(t => ({ c: mul(t.c, k), m: t.m }));
  const plus = (A, B) => { const r = []; A.concat(B).forEach(t => { const k = key(t), h = r.find(x => x.k === k); if (h) h.t = { c: add(h.t.c, t.c), m: t.m }; else r.push({ k, t }) }); return r.map(x => x.t).filter(t => !z0(t.c)) };
  const tm = (a, b) => { const m = new Map(a.m); b.m.forEach((x, k) => { const h = m.get(k), e = h ? add(h.e, x.e) : x.e; if (z0(e)) m.delete(k); else m.set(k, { b: x.b, e }) }); return { c: mul(a.c, b.c), m } };
  const cont = L => { const c = L.map(t => t.c), m = c.reduce((s, x) => lcm(s, x.d), 1n); let g = c.reduce((s, x) => gcd(s, x.n * (m / x.d)), 0n); if (sg(c[0]) < 0) g = -g; return q(g, m) };
  const box = (L, e) => { if (L.length === 1) return L[0]; const k = cont(L), M = scale(L, div(I, k)), b = N2A(M), c = isI(e) && ab(e.n) < 9n ? pw(k, Number(e.n)) : null; return c ? { c, m: new Map([[st(b), { b, e, s: 1 }]]) } : { c: I, m: new Map([[st(N2A(L)), { b: N2A(L), e, s: 1 }]]) } };
  function times(A, B) { if (!A.length || !B.length) return []; if (A.length === 1 && B.length === 1) return open([tm(A[0], B[0])]); if (A.length === 1 && !A[0].m.size) return scale(B, A[0].c); if (B.length === 1 && !B[0].m.size) return scale(A, B[0].c); return open([tm(box(A, I), box(B, I))]) }
  const open = L => L.length === 1 && L[0].m.size === 1 && [...L[0].m.values()][0].s && is1([...L[0].m.values()][0].e) ? scale(nf([...L[0].m.values()][0].b), L[0].c) : L;
  function power(L, e) { if (!L.length) return sg(e) > 0 ? [] : bad('القسمة على صفر غير معرّفة'); if (L.length > 1) return open([box(L, e)]); const t = L[0], m = new Map(); t.m.forEach((x, k) => m.set(k, Object.assign({}, x, { e: mul(x.e, e) }))); let c = isI(e) ? pw(t.c, Number(e.n)) : null; if (!c) { const r = e.d === 2n ? qrt(t.c) : null; if (r) c = pw(r, Number(e.n)); else { if (!is1(t.c)) { m.set(ns(t.c), { b: N(t.c), e }) } c = I } } return [{ c, m }] }
  function N2A(L) {
    if (!L.length) return Ni(0); const rank = b => b.t === 'n' ? 0 : b.t === 'v' ? 1 : b.t === '^' ? 2 : isSum(b) ? 3 : 4; const dg = t => { let d = 0; t.m.forEach(x => { if (x.b.t === 'v') d += F(x.e) }); return d }; L = L.slice().sort((a, b) => dg(b) - dg(a));
    const one = t => { const up = [], dn = []; [...t.m.values()].sort((a, b) => rank(a.b) - rank(b.b)).forEach(({ b, e }) => { const x = abs(e), z = is1(x) ? b : eq(x, q(1, 2)) ? { t: 'f', f: 'sqrt', a: b } : eq(x, q(1, 3)) ? { t: 'f', f: 'cbrt', a: b } : { t: '^', a: b, b: N(x) }; (sg(e) > 0 ? up : dn).push(z) }); const n = abs(t.c), pr = (k, F0) => { const f = k === 1n && F0.length ? F0 : [Ni(k)].concat(F0); return f.reduce((a, b) => ({ t: '*', a, b })) }; return n.d === 1n && !dn.length ? pr(n.n, up) : { t: '/', a: pr(n.n, up), b: pr(n.d, dn) } };
    return L.reduce((a, t, i) => i ? { t: sg(t.c) < 0 ? '-' : '+', a, b: one(t) } : sg(t.c) < 0 ? { t: 'neg', a: one(t) } : one(t), null);
  }
  const tidy = o => { const p = poly(o), a = st(N2A(nf(o))); if (!p) return a; const b = ps(p); return b.length <= a.length + 4 || !/\)\^/.test(a) ? b : a };
  const X = (a, b) => ({ t: '*', a, b, x: 1 }), DF = { sin: u => ({ t: 'f', f: 'cos', a: u }), cos: u => ({ t: 'neg', a: { t: 'f', f: 'sin', a: u } }), tan: u => ({ t: '^', a: { t: 'f', f: 'sec', a: u }, b: Ni(2) }), cot: u => ({ t: 'neg', a: { t: '^', a: { t: 'f', f: 'csc', a: u }, b: Ni(2) } }), sec: u => X({ t: 'f', f: 'sec', a: u }, { t: 'f', f: 'tan', a: u }), csc: u => ({ t: 'neg', a: X({ t: 'f', f: 'csc', a: u }, { t: 'f', f: 'cot', a: u }) }), ln: u => ({ t: '/', a: Ni(1), b: u }), log: u => ({ t: '/', a: Ni(1), b: X(u, { t: 'f', f: 'ln', a: Ni(10) }) }), arcsin: u => ({ t: '/', a: Ni(1), b: { t: 'f', f: 'sqrt', a: { t: '-', a: Ni(1), b: { t: '^', a: u, b: Ni(2) } } } }), arccos: u => ({ t: 'neg', a: DF.arcsin(u) }), arctan: u => ({ t: '/', a: Ni(1), b: { t: '+', a: Ni(1), b: { t: '^', a: u, b: Ni(2) } } }) };
  function D(o, v) {
    if (!vars(o).has(v)) return Ni(0); const u = o.a, w = o.b;
    switch (o.t) {
      case 'v': return Ni(1); case 'p': return D(u, v); case 'neg': return { t: 'neg', a: D(u, v) }; case '+': case '-': return { t: o.t, a: D(u, v), b: D(w, v) };
      case '*': return cst(u) ? X(u, D(w, v)) : cst(w) ? X(w, D(u, v)) : { t: '+', a: X(D(u, v), w), b: X(u, D(w, v)) }; case '/': case '§': return cst(w) ? { t: '/', a: D(u, v), b: w } : { t: '/', a: { t: '-', a: X(D(u, v), w), b: X(u, D(w, v)) }, b: { t: '^', a: w, b: Ni(2) } };
      case '^': if (cst(w)) return X(X(w, { t: '^', a: u, b: { t: '-', a: w, b: Ni(1) } }), D(u, v)); if (cst(u)) return X(X(o, u.t === 'v' && u.v === 'e' ? Ni(1) : { t: 'f', f: 'ln', a: u }), D(w, v)); bad('هذه الدالة خارج ما أشتقه بالخطوات');
      case 'f': if (o.f === 'sqrt') return { t: '/', a: D(u, v), b: X(Ni(2), o) }; if (o.f === 'cbrt') return D({ t: '^', a: u, b: N(q(1, 3)) }, v); if (!DF[o.f]) bad('هذه الدالة خارج ما أشتقه بالخطوات'); return X(DF[o.f](u), D(u, v));
    }
  }
  const mainVar = o => { const s = vars(o); return s.has('x') ? 'x' : [...s][0] || 'x' };
  function derive(src) {
    const o = parse(src.replace(/^\s*(y|ص|[fd]\(x\)|د\(س\))\s*=/, '')), v = mainVar(o), out = [{ s: `f(${v}) = ${st(o)}`, r: 'الدالة', k: 'src' }], fp = `f'(${v})`, d = D(o, v), ans = tidy(d); if (vars(o).size > 1) bad('اكتب دالة في متغير واحد');
    const parts = []; const go = (x, s) => { x = flatP(x); if (x.t === '+' || x.t === '-') { go(x.a, s); go(x.b, x.t === '-' ? -s : s) } else if (x.t === 'neg') go(x.a, -s); else parts.push([x, s]) }; go(o, 1);
    const p = poly(o); if (p && !has(o, z => (z.t === '*' && !cst(z.a) && !cst(z.b)) || (z.t === '^' && isSum(flatP(z.a))))) { const T = parts.map(([x, s]) => { const t = poly(x), [k, c] = [...t][0] || ['', O], n = k ? mo(k)[0][1] : 0; return [s < 0 ? neg(c) : c, n] }); out.push({ s: `${fp} = ${T.map(([c, n], i) => { const a = abs(c), sgn = sg(c) < 0 ? (i ? ' - ' : '-') : i ? ' + ' : ''; return sgn + (n === 0 ? '0' : n === 1 ? ns(a) : `${n} * ${is1(a) ? '' : ns(a)}${v}^(${n}-1)`) }).join('')}`, r: `نشتق كل حد: ننزل الأس ونطرح منه واحدًا {(${v}^n)' = n ${v}^(n-1)}`, k: '' }) }
    else {
      const name = x => x.t === '*' && !cst(x.a) && !cst(x.b) ? 'قاعدة الضرب: {(f g)\' = f\' g + f g\'}' : (x.t === '/' || x.t === '§') && !cst(x.b) ? 'قاعدة القسمة: {(f/g)\' = (f\' g - f g\')/(g^2)}' : x.t === '^' && cst(x.b) && flatP(x.a).t !== 'v' ? `قاعدة السلسلة: {(u^n)' = n u^(n-1) * u'} حيث {u = ${st(flatP(x.a))}}` : x.t === '^' && !cst(x.b) ? `الدالة الأسية: {(e^u)' = e^u * u'}` : x.t === 'f' ? (flatP(x.a).t === 'v' ? `مشتقة {${x.f}(${v})}` : `قاعدة السلسلة: نشتق {${x.f}(u)} ثم نضرب في مشتقة {u = ${st(x.a)}}`) : x.t === '*' ? name(flatP(cst(x.a) ? x.b : x.a)) : 'قاعدة القوة';
      const NZ = parts.filter(([x]) => !cst(x)); NZ.forEach(([x]) => { const dx = D(x, v), rw = st(rawTidy(dx)), t = tidy(dx); const y = cst(x.a || x) && x.t === '*' ? flatP(x.b) : x; if (y.t === '*' && !cst(y.a) && !cst(y.b)) out.push({ s: `(${st(flatP(y.a))})' = ${tidy(D(y.a, v))} , (${st(flatP(y.b))})' = ${tidy(D(y.b, v))}`, r: 'نشتق كل عامل وحده', k: '' }); if ((y.t === '/' || y.t === '§') && !cst(y.b)) out.push({ s: `(${st(flatP(y.a))})' = ${tidy(D(y.a, v))} , (${st(flatP(y.b))})' = ${tidy(D(y.b, v))}`, r: 'نشتق البسط والمقام كلًا وحده', k: '' }); const lhs = NZ.length === 1 && parts.length === 1 ? fp : `(${st(x)})'`; out.push({ s: `${lhs} = ${rw}`, r: name(x), k: '' }); const srt = z => z.split(/ (?=[+-] )/).map(q => q.replace(/^\+ /, '')).sort().join(); if (srt(t) !== srt(rw)) out.push({ s: `${lhs} = ${t}`, r: 'نبسّط', k: '' }) });
    }
    const fin = `${fp} = ${ans}`; if (out[out.length - 1].s === fin || (parts.length === 1 && out[out.length - 1].s.startsWith(fp) && out[out.length - 1].s.split(/ [=+-] /).sort().join() === fin.split(/ [=+-] /).sort().join())) out[out.length - 1].k = 'ans'; else out.push({ s: fin, r: p ? 'نبسّط' : 'المشتقة', k: 'ans' }); return { steps: out, kind: 'der', v, ans, ast: o, d };
  }
  /* the raw rule result without ×1, ×0 and +0 */
  function rawTidy(o) {
    if (!kids(o).length) return o; const a = o.a && rawTidy(o.a), b = o.b && rawTidy(o.b), va = a && val(a), vb = b && val(b);
    if (o.t === 'p') return a; if (o.t === '+') return va && z0(va) ? b : vb && z0(vb) ? a : { t: '+', a, b }; if (o.t === '-') return vb && z0(vb) ? a : va && z0(va) ? { t: 'neg', a: b } : va && vb ? N(sub(va, vb)) : { t: '-', a, b };
    if (o.t === '*') { if ((va && z0(va)) || (vb && z0(vb))) return Ni(0); if (va && is1(va)) return b; if (vb && is1(vb)) return a; return { t: '*', a, b } } if (o.t === '^') { if (vb && is1(vb)) return a; return { t: '^', a, b } } return Object.assign({}, o, { a }, o.b ? { b } : {});
  }
  function integral(src, opt) {
    const o = parse(src), v = mainVar(o), p = poly(o), L = p ? order(p).map(([k, c]) => ({ c, m: new Map(k ? [[v, { b: V(v), e: q(mo(k)[0][1]) }]] : []) })) : nf(o), out = [{ s: `int ${isSum(o) ? `(${st(o)})` : st(o)} d${v}`, r: 'التكامل', k: 'src' }]; if (vars(o).size > 1) bad('اكتب دالة في متغير واحد');
    if (p && (has(o, z => z.t === '*' && !cst(z.a) && !cst(z.b)) || has(o, z => z.t === '^' && isSum(flatP(z.a))))) out.push({ s: `int (${ps(p)}) d${v}`, r: 'نفكّ الأقواس أولًا', k: '' }); const R = [], why = new Set(), lin = u => { const c = poly(u) && co(poly(u), v); return c && c.length === 2 ? c[1] : null };
    L.forEach(t => {
      if (!t.m.size) { why.add('تكامل الثابت {k} هو {k ' + v + '}'); return R.push({ t: '*', a: N(t.c), b: V(v) }) } if (t.m.size !== 1) bad('هذا التكامل خارج ما أحلّه بالخطوات'); const { b, e } = [...t.m.values()][0]; let k, F0;
      if (b.t === 'v' && b.v === v || (isSum(b) && lin(b))) { const a = b.t === 'v' ? I : lin(b); if (eq(e, q(-1))) { why.add(`{int 1/${v} d${v} = ln|${v}|}`); F0 = { t: 'f', f: 'ln', a: { t: 'f', f: 'abs', a: b } }; k = div(t.c, a) } else { why.add(`نزيد الأس واحدًا ونقسم على الأس الجديد {int ${v}^n d${v} = (${v}^(n+1))/(n+1)}`); const n = add(e, I); F0 = { t: '^', a: b, b: N(n) }; k = div(t.c, mul(n, a)) } }
      else if (b.t === 'f' && lin(b.a) && ['sin', 'cos', 'sec'].includes(b.f) && (b.f === 'sec' ? eq(e, q(2)) : is1(e))) { k = div(t.c, lin(b.a)); if (b.f === 'sin') k = neg(k); F0 = { t: 'f', f: { sin: 'cos', cos: 'sin', sec: 'tan' }[b.f], a: b.a }; why.add(b.f === 'sin' ? `{int sin(${v}) d${v} = -cos(${v})}` : b.f === 'cos' ? `{int cos(${v}) d${v} = sin(${v})}` : `{int sec^2(${v}) d${v} = tan(${v})}`) }
      else if (b.t === '^' && b.a.t === 'v' && b.a.v === 'e' && lin(b.b) && is1(e)) { k = div(t.c, lin(b.b)); F0 = b; why.add(`{int e^${v} d${v} = e^${v}}`) } else bad('هذا التكامل خارج ما أحلّه بالخطوات'); R.push({ t: '*', a: N(k), b: F0 });
    });
    const S = R.length ? R.reduce((a, b) => ({ t: '+', a, b })) : Ni(0), F1 = poly(S) ? ps(poly(S)) : st(N2A(nf(S)));
    if (p && L.length) out.push({ s: `= ${L.map((t, i) => { const e = t.m.size ? [...t.m.values()][0].e : O, n = add(e, I), a = abs(t.c); return (sg(t.c) < 0 ? (i ? ' - ' : '-') : i ? ' + ' : '') + `(${is1(a) ? '' : ns(a)}${v}^(${ns(e)}+1))/(${ns(n)})` }).join('')} + C`, r: [...why].join(' و '), k: '' });
    const bd = opt && opt.lo !== '' && opt.hi !== '' && opt.lo != null && opt.hi != null; out.push({ s: `= ${F1} + C`, r: p ? 'نبسّط، و {C} ثابت التكامل' : [...why].join(' و '), k: bd ? '' : 'ans' });
    if (bd) { const lo = parse(String(opt.lo)), hi = parse(String(opt.hi)), a = put(S, v, lo), b = put(S, v, hi), x = ev(b, {}) - ev(a, {}), ex = val(b) && val(a) ? sub(val(b), val(a)) : null; out[0].s = `int_(${st(lo)})^(${st(hi)}) ${isSum(o) ? `(${st(o)})` : st(o)} d${v}`; if (!isFinite(x)) bad('الدالة غير معرّفة على هذه الفترة'); out.push({ s: ex ? `F(${st(hi)}) - F(${st(lo)}) = ${ns(val(b))} - ${sg(val(a)) < 0 ? `(${ns(val(a))})` : ns(val(a))}` : `F(${st(hi)}) - F(${st(lo)})`, r: 'نعوّض بالحد الأعلى ثم الأدنى ونطرح', k: '' }); out.push({ s: ex ? `= ${ns(ex)}` : `~= ${nice(x)}`, r: 'قيمة التكامل المحدد', k: 'ans' }); return { steps: out, kind: 'int', v, ans: ex ? ns(ex) : nice(x), ast: o, x } }
    return { steps: out, kind: 'int', v, ans: F1, ast: o, F: S };
  }

  /* =====================================================================  ENTRY POINTS  */
  const REL = /(<=|>=|=<|=>|<|>|=)/;
  const split = src => { const s = MX.norm(MX.unAr(String(src).replace(/÷/g, '§'))).replace(/§/g, '÷').replace(/=</g, '<=').replace(/=>/g, '>='), m = s.split(REL); return m.length === 3 ? { L: m[0], op: m[1], R: m[2] } : m.length === 1 ? null : bad('اكتب علامة = واحدة') };
  const isSys = src => /[;؛\n]/.test(String(src).trim()) && String(src).split(/[;؛\n]/).filter(x => x.trim()).length > 1;
  function kindOf(src) { if (isSys(src)) return 'sys'; if (REL.test(MX.norm(String(src)))) return 'eq'; DEC = false; return vars(parse(src)).size ? 'expr' : 'num' }
  function run(src, op, opt) {
    DEC = false; src = String(src || '').trim(); if (!src) bad('اكتب مسألة أولًا'); if (src.length > 140) bad('المسألة طويلة جدًا');
    if (/\./.test(MX.norm(MX.unAr(src))) && !/\/|÷/.test(src)) DEC = true; const dec = DEC, k = kindOf(src); DEC = dec;
    let r; if (k === 'sys') r = system(src.split(/[;؛\n]/).filter(x => x.trim()).map(x => MX.norm(MX.unAr(x)))); else if (op === 'der') r = derive(src); else if (op === 'int') r = integral(src, opt); else if (k === 'eq') { const e = split(src); r = equation(e.L, e.op, e.R, opt) } else if (op === 'fac') r = factor(src); else if (k === 'num') r = arith(src); else r = simplify(src);
    r.k = k; return r;
  }
  /* is the student's own line a correct next step? compares solution sets, or values of the expressions */
  const same = (a, b) => a === b || (isFinite(a) && isFinite(b) && Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b)));
  const setOf = (src, v) => { const P = String(src).split(/أو|\bor\b|[,،]/).filter(x => x.trim()); let all = [], t = 'set'; for (const s of P) { const e = split(s); if (!e) bad('اكتب معادلة فيها ='); const x = MX.norm(e.R).trim(), pm = /^\+-|^±/.test(x); const go = R => { DEC = false; const r = equation(e.L, e.op, R, { v }); if (r.sol.t === 'set') all = all.concat(r.sol.x); else t = r.sol.t; return r }; if (pm) { go(x.replace(/^\+-|^±/, '')); go('-(' + x.replace(/^\+-|^±/, '') + ')') } else { const r = go(e.R); if (P.length === 1) return r } } return { sol: { t: all.length ? 'set' : t, x: all }, kind: 'eq' } };
  const sameSol = (a, b) => { if (a.t === 'iv' || b.t === 'iv' || a.t === 'ray' || b.t === 'ray') { const n = z => z.t === 'ray' ? { iv: [z.op[0] === '<' ? [-Infinity, z.x] : [z.x, Infinity]], inc: z.op.length === 2 } : z; const p = n(a), r = n(b); return !!(p.iv && r.iv) && p.inc === r.inc && p.iv.length === r.iv.length && p.iv.every((u, i) => same(u[0], r.iv[i][0]) && same(u[1], r.iv[i][1])) } if (a.t !== b.t) return false; if (a.t !== 'set') return true; const u = L => L.filter((x, i) => L.findIndex(y => same(x, y)) === i); const p = u(a.x), r = u(b.x); return p.length === r.length && p.every(x => r.some(y => Math.abs(x - y) < 1e-6 * Math.max(1, Math.abs(x)))) };
  function solved(src, v) { const P = String(src).split(/أو|\bor\b|[,،]/).filter(x => x.trim()).map(x => MX.norm(MX.unAr(x))); return P.every(p => { const e = split(p); if (!e) return false; const l = e.L.trim(), r = e.R.trim(); try { return (l === v && !vars(parse(r.replace(/^\+-|^±/, ''))).size) || (r === v && !vars(parse(l)).size) } catch (x) { return false } }) }
  function check(src, op, opt, lineSrc) {
    const R0 = run(src, op, opt); lineSrc = String(lineSrc).replace(/^\s*=/, '').trim(); if (!lineSrc) bad('اكتب خطوتك');
    if (R0.k === 'sys') { if (R0.sol.t !== 'pt') bad('هذا النظام ليس له حل وحيد'); const E = String(lineSrc).split(/[;؛\n,،]/).filter(x => x.trim()), env = { [R0.vs[0]]: R0.sol.x, [R0.vs[1]]: R0.sol.y }; const ok = E.every(x => { const e = split(x); return e && same(ev(parse(e.L), env), ev(parse(e.R), env)) }); const found = new Set(E.filter(x => { const e = split(x); return e && R0.vs.includes(e.L.trim()) && !vars(parse(e.R)).size }).map(x => split(x).L.trim())); return { ok, done: ok && found.size === 2, why: ok ? '' : 'حل النظام لا يحقق هذا السطر' } }
    if (R0.k === 'eq') { const L = setOf(lineSrc, R0.v), ok = sameSol(R0.sol, L.sol); let why = ''; if (!ok) { why = 'هذه الخطوة تغيّر حل المسألة'; if (R0.kind === 'eq' && R0.sol.t === 'set' && L.sol.t === 'set') { const miss = R0.sol.x.filter(x => !L.sol.x.some(y => same(x, y))); if (L.sol.x.length < R0.sol.x.length && L.sol.x.every(x => R0.sol.x.some(y => same(x, y)))) why = 'صحيحة لكنها ناقصة: هناك حل آخر'; else if (miss.length === R0.sol.x.length && same(-R0.sol.x[0], L.sol.x[0])) why = 'راجع الإشارة' } else if (R0.sol.t === 'ray' && L.sol.t === 'ray' && same(R0.sol.x, L.sol.x)) why = 'راجع رمز المتباينة: ينقلب عند الضرب أو القسمة على عدد سالب' } return { ok, done: ok && (R0.sol.t === 'set' || R0.sol.t === 'ray' ? solved(lineSrc, R0.v) : true), why } }
    if (split(lineSrc)) lineSrc = split(lineSrc).R; const A = parse(lineSrc), tgt = R0.kind === 'der' ? R0.d : R0.kind === 'int' ? R0.ast : parse(src), vs = new Set([...vars(tgt), ...vars(A)]); let U = A; if (R0.kind === 'int' && R0.x == null) { const v = R0.v; U = D(put(A, 'C', Ni(0)), v); vs.delete('C') } if (R0.x != null) { const ok = same(ev(A, {}), R0.x) || Math.abs(ev(A, {}) - R0.x) < 5e-4 && !/\//.test(lineSrc); return { ok, done: ok && (A.t === 'n' || !!val(A) && st(A).length <= String(R0.ans).length + 4 && !has(A, z => ['+', '-', '*', '§', '^', 'mx', 'f'].includes(z.t))), why: ok ? '' : 'القيمة تغيّرت في هذه الخطوة' } }
    let ok = true, n = 0; for (let i = 0; i < 24 && n < 8; i++) { const E = {}; vs.forEach(v => { E[v] = .37 + i * .61 + (v.charCodeAt(0) % 5) * .23 }); const a = ev(tgt, E), b = ev(U, E); if (!isFinite(a) || !isFinite(b)) continue; n++; if (!same(a, b)) { ok = false; break } } const nrm = s => String(s).replace(/[\s*]/g, ''); return { ok: ok && n > 2, done: ok && n > 2 && nrm(st(A)).length <= nrm(st(parse(R0.kind === 'int' ? R0.ans.replace(/ln\|([^|]*)\|/g, 'ln(abs($1))') : R0.ans))).length + (R0.kind === 'int' ? 3 : 0) && (R0.kind !== 'fac' || !isSum(flatP(A))), why: ok ? '' : 'المقدار لم يعد مساويًا للأصل' };
  }
  MX.ALG = { run, check, kindOf, parse, st, ev, vars, split };
})(typeof window !== 'undefined' ? window : globalThis);

/* BoardMath: math expression engine.
   Safe by construction: user text is tokenised and re-emitted from a whitelist, it is never passed to eval. */
(function (G) {
  'use strict';
  const MX = G.MX = G.MX || {};

  /* ---------- normalising what a teacher might type ---------- */
  const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };
  function norm(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0);
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, m => '^' + [...m].map(c => SUP[c]).join(''));
    s = s.replace(/٫/g, '.').replace(/،/g, ',').replace(/[−–—]/g, '-').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/')
      .replace(/√/g, ' sqrt ').replace(/π/g, ' pi ').replace(/∞/g, ' inf ').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠/g, '!=');
    let open = true; s = s.replace(/\|/g, () => (open = !open) ? ')' : 'abs(');
    return s;
  }
  MX.norm = norm;

  /* ---------- runtime scope (the only things compiled code can touch) ---------- */
  const D2R = Math.PI / 180;
  function mkScope(deg) {
    const tr = f => deg ? a => f(a * D2R) : f, inv = f => deg ? a => f(a) / D2R : f;
    const S = {
      sin: tr(Math.sin), cos: tr(Math.cos), tan: tr(Math.tan),
      cot: tr(a => 1 / Math.tan(a)), sec: tr(a => 1 / Math.cos(a)), csc: tr(a => 1 / Math.sin(a)),
      asin: inv(Math.asin), acos: inv(Math.acos), atan: inv(Math.atan),
      sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
      ln: Math.log, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign, min: Math.min, max: Math.max,
      log: (a, b) => b === undefined ? Math.log10(a) : Math.log(b) / Math.log(a),
      log2: Math.log2, mod: (a, b) => ((a % b) + b) % b, fact: n => { if (n < 0 || n !== Math.floor(n) || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r },
      pow: (a, b) => {
        if (a < 0 && b !== Math.floor(b)) { const q = 1 / b, r = Math.round(q); if (Math.abs(q - r) < 1e-9 && r % 2 !== 0) return -Math.pow(-a, b) }
        return Math.pow(a, b);
      }
    };
    return S;
  }
  const SC = { rad: mkScope(false), deg: mkScope(true) };
  const FN = ['asin', 'acos', 'atan', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'sqrt', 'cbrt', 'abs', 'ln', 'log2', 'log', 'exp', 'floor', 'ceil', 'round', 'sign', 'min', 'max', 'mod', 'fact'];
  const ALIAS = { arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
  const CONST = { pi: 'Math.PI', e: 'Math.E', inf: 'Infinity', tau: '(2*Math.PI)' };
  const NAMES = [...FN, 'pi', 'inf', 'tau'].sort((a, b) => b.length - a.length);

  function lex(s) {
    const t = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue }
      if (/[0-9.]/.test(c)) {
        let j = i; while (j < s.length && /[0-9]/.test(s[j])) j++;
        if (s[j] === '.') { j++; while (j < s.length && /[0-9]/.test(s[j])) j++ }
        if (s.slice(i, j) === '.') throw new Error('فاصلة عشرية في غير مكانها');
        t.push({ k: 'n', v: s.slice(i, j) }); i = j; continue;
      }
      if (/[A-Za-z]/.test(c)) {
        let j = i; while (j < s.length && /[A-Za-z]/.test(s[j])) j++;
        const w = s.slice(i, j);
        for (let p = 0; p < w.length;) {
          const hit = NAMES.find(n => w.startsWith(n, p));
          if (hit) { t.push({ k: 'i', v: hit }); p += hit.length } else { t.push({ k: 'i', v: w[p] }); p++ }
        }
        i = j; continue;
      }
      if ('+-*/^(),!'.includes(c)) { t.push({ k: 'o', v: c }); i++; continue }
      throw new Error('رمز غير مفهوم: ' + c);
    }
    return t;
  }

  /* compile an expression in x, y (and parameters a, b, c, …) to a JS function */
  const cache = new Map();
  function compile(src, deg) {
    const key = (deg ? 'd:' : 'r:') + src; if (cache.has(key)) return cache.get(key);
    const tk = lex(norm(src)); let i = 0; const par = new Set(); let ux = false, uy = false;
    const isOp = v => tk[i] && tk[i].k === 'o' && tk[i].v === v;
    const startsAtom = () => { const t = tk[i]; return t && (t.k === 'n' || t.k === 'i' || (t.k === 'o' && t.v === '(')) };
    function add() { let a = mul(); while (isOp('+') || isOp('-')) { const o = tk[i++].v; a = `(${a}${o}${mul()})` } return a }
    function mul() {
      let a = unary();
      for (; ;) {
        if (isOp('*')) { i++; a = `(${a}*${unary()})` }
        else if (isOp('/')) { i++; a = `(${a}/${unary()})` }
        else if (startsAtom()) a = `(${a}*${pow()})`;
        else break;
      }
      return a;
    }
    function unary() { if (isOp('-')) { i++; return `(-${unary()})` } if (isOp('+')) { i++; return unary() } return pow() }
    function pow() { let a = post(); if (isOp('^')) { i++; return `S.pow(${a},${unary()})` } return a }
    function post() { let a = atom(); while (isOp('!')) { i++; a = `S.fact(${a})` } return a }
    function atom() {
      const t = tk[i++]; if (!t) throw new Error('المعادلة ناقصة');
      if (t.k === 'n') return t.v.startsWith('.') ? '0' + t.v : t.v;
      if (t.k === 'o' && t.v === '(') { const e = add(); if (!isOp(')')) throw new Error('قوس ناقص'); i++; return `(${e})` }
      if (t.k === 'i') {
        const v = t.v;
        if (FN.includes(v)) {
          const f = ALIAS[v] || v, args = [];
          if (isOp('(')) {
            i++; if (!isOp(')')) { args.push(add()); while (isOp(',')) { i++; args.push(add()) } }
            if (!isOp(')')) throw new Error('قوس ناقص'); i++;
          } else args.push(pow());
          return `S.${f}(${args.join(',')})`;
        }
        if (v in CONST) return CONST[v];
        if (v === 'x') { ux = true; return 'x' }
        if (v === 'y') { uy = true; return 'y' }
        par.add(v); return `(P.${v}===undefined?1:P.${v})`;
      }
      throw new Error('رمز في غير مكانه: ' + t.v);
    }
    const code = add();
    if (i < tk.length) throw new Error('رمز زائد: ' + tk[i].v);
    const fn = new Function('S', 'x', 'y', 'P', `return ${code}`);
    const S = deg ? SC.deg : SC.rad;
    const out = { f: (x, y, P) => fn(S, x, y, P || {}), par: [...par], ux, uy };
    if (cache.size > 400) cache.clear(); cache.set(key, out);
    return out;
  }
  MX.compile = compile;

  /* classify what the teacher typed: y = f(x), x = f(y), an implicit curve, or an inequality */
  function stripF(s) { return /^[a-zA-Z]\(\s*x\s*\)$/.test(s) ? 'y' : s }
  MX.parseEq = function (src, deg) {
    const s = norm(MX.unAr(src)).trim(); if (!s) throw new Error('اكتب معادلة');
    const m = s.match(/^(.*?)(<=|>=|=<|=>|!=|<|>|=)(.*)$/);
    if (!m) { const c = compile(s, deg); return { kind: 'fn', c, src: s } }
    let L = stripF(m[1].trim()), op = m[2], R = stripF(m[3].trim());
    if (op === '=<') op = '<='; if (op === '=>') op = '>=';
    if (!L || !R) throw new Error('طرف المعادلة ناقص');
    if (op === '!=') throw new Error('الرمز ≠ لا يُرسم');
    const flip = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' };
    if (op === '=') {
      if (L === 'y' && !/\by\b/.test(R)) return { kind: 'fn', c: compile(R, deg), src: s };
      if (R === 'y' && !/\by\b/.test(L)) return { kind: 'fn', c: compile(L, deg), src: s };
      if (L === 'x' && !/\by\b/.test(R)) return { kind: 'xfn', c: compile(R, deg), src: s };
      if (R === 'x' && !/\by\b/.test(L)) return { kind: 'xfn', c: compile(L, deg), src: s };
      const g = compile(`(${L})-(${R})`, deg); return { kind: 'imp', c: g, src: s };
    }
    // inequality: shade where  (L - R) op 0, draw the boundary as the matching equation
    const g = compile(`(${L})-(${R})`, deg), b = MX.parseEq(L + '=' + R, deg);
    return { kind: 'ineq', c: g, op, bound: b, src: s };
  };

  /* evaluate a plain number expression (for the calculator and for number-line labels) */
  MX.calc = function (src, deg) {
    const c = compile(src, deg);
    if (c.ux || c.uy || c.par.length) throw new Error('الآلة الحاسبة لا تقبل متغيرات');
    return c.f(0, 0, {});
  };

  /* ---------- number helpers ---------- */
  MX.digits = (() => { try { return localStorage.getItem('mx_digits') || 'ar' } catch (e) { return 'ar' } })();
  MX.setDigits = d => { MX.digits = d; try { localStorage.setItem('mx_digits', d) } catch (e) { } };
  /* digits: 'ar' ١٢٣ with ٫ — 'en' 123 with . — 'fr' 123 with a decimal comma (Morocco, Algeria, Tunisia) */
  MX.digOf = (s, dg) => dg === 'ar' ? String(s).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/(?<=[٠-٩])\.(?=[٠-٩])/g, '٫') : dg === 'fr' ? String(s).replace(/(\d)\.(?=\d)/g, '$1,') : String(s);
  MX.dig = s => MX.digOf(s, MX.digits);
  /* symbols: 'en' x, y, sin (left to right) — 'ar' س، ص، جا (the whole formula is laid out right to left) */
  MX.nt = 'en';
  MX.ntDef = (() => { try { return localStorage.getItem('mx_nt2') || 'ar' } catch (e) { return 'en' } })();
  MX.setNt = v => { MX.ntDef = v; try { localStorage.setItem('mx_nt2', v) } catch (e) { } };
  MX.ARS = { a: 'أ', b: 'ب', c: 'جـ', d: 'د', e: 'هـ', f: 'د', g: 'ر', h: 'ع', i: 'ت', j: 'ي', k: 'ك', l: 'ل', m: 'م', n: 'ن', o: 'و', p: 'ح', q: 'ق', r: 'نق', s: 'ف', t: 'ن', u: 'ع', v: 'ع', w: 'و', x: 'س', y: 'ص', z: 'ع',
    A: 'أ', B: 'ب', C: 'جـ', D: 'د', E: 'هـ', F: 'و', G: 'ز', H: 'ح', I: 'ط', J: 'ي', K: 'ك', L: 'ل', M: 'م', N: 'ن', O: 'م', P: 'ح', Q: 'ق', R: 'ر', S: 'س', T: 'ت', U: 'ش', V: 'ع', W: 'ل', X: 'س', Y: 'ص', Z: 'ع', 'π': 'ط' };
  MX.ARF = { sin: 'جا', cos: 'جتا', tan: 'ظا', cot: 'ظتا', sec: 'قا', csc: 'قتا', log: 'لو', ln: 'لط', lim: 'نهــا', min: 'أصغر', max: 'أكبر', gcd: 'ق.م.أ', lcm: 'م.م.أ', mod: 'باقي', exp: 'هـ', det: 'محدد' };
  /* equations typed with Arabic symbols: ص = أ س^2 + ب  <->  y = a*x^2 + b */
  const BACK = { 'جتا': 'cos', 'ظتا': 'cot', 'قتا': 'csc', 'جا': 'sin', 'ظا': 'tan', 'قا': 'sec', 'لو': 'log', 'لط': 'ln', 'جذر': 'sqrt', 'نق': 'r', 'ط': 'pi', 'هـ': 'e', 'ه': 'e', 'جـ': 'c', 'ج': 'c', 'س': 'x', 'ص': 'y', 'أ': 'a', 'ا': 'a', 'آ': 'a', 'ب': 'b', 'د': 'd', 'م': 'm', 'ن': 'n', 'ك': 'k', 'ل': 'l', 'ع': 'h', 'ق': 'q', 'ف': 's', 'و': 'w', 'ي': 'j' };
  const BRE = new RegExp(Object.keys(BACK).sort((a, b) => b.length - a.length).join('|'), 'g');
  MX.unAr = t => /[؀-ۿ]/.test(t = String(t)) ? t.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/،/g, ',').replace(BRE, m => { const v = BACK[m]; return v.length > 1 ? ' ' + v + ' ' : v }).replace(/ (sin|cos|tan|cot|sec|csc|log|ln|sqrt) +\(/g, '$1(').trim() : t;
  MX.toAr = t => String(t).replace(/pi|[A-Za-z]+/g, w => w === 'pi' ? 'ط' : w === 'sqrt' ? 'جذر' : MX.ARF[w] || [...w].map(c => MX.ARS[c] || c).join('')).replace(/\*/g, '×');
  MX.sy = (t, nt) => (nt || MX.nt) === 'ar' ? (MX.ARS[t] || MX.ARF[t] || t) : t;             // one symbol or function name
  /* a plain label that is only a negative number: in Arabic notation the sign is read first, so it stands on the right */
  MX.sgn = t => MX.nt === 'ar' ? String(t).replace(/^([\u202A-\u202E]?)([−-]?)([0-9٠-٩][0-9٠-٩٫.,]*)([°%]?)([\u202C]?)$/, (m, a, sg, n, u, z) => a + u + n + (sg ? '−' : '') + z) : t;      // so do ° and %, read after the number
  /* a plain line of numbers and signs (200 + 40 = 240) is read from the right in Arabic notation */
  MX.line = t => MX.nt === 'ar' && / [=+×÷−<>] /.test(t) && !/[ء-ي]/.test(t) ? String(t).split(' ').reverse().map(q => MX.sgn(q)).join(' ') : MX.sgn(t);
  MX.clean = v => { if (!isFinite(v)) return v; const r = parseFloat(v.toPrecision(12)); return Object.is(r, -0) ? 0 : r };
  MX.fmt = (v, dec) => { v = MX.clean(v); let s = dec == null ? String(v) : v.toFixed(dec); if (/e/.test(s)) s = v.toFixed(6).replace(/\.?0+$/, ''); return MX.dig(s).replace(/^-/, '−') };
  MX.niceStep = function (range, target) {
    const raw = range / Math.max(1, target), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  };
  MX.gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b] } return a || 1 };
  MX.lcm = (a, b) => Math.abs(a * b) / MX.gcd(a, b);
  MX.decimals = step => { const s = String(MX.clean(step)); const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1 };
})(typeof window !== 'undefined' ? window : globalThis);

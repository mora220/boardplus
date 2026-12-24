/* BoardMath: formula layout on canvas.
   Friendly syntax: 1/2 + x^2   (a+b)/(c-d)   sqrt(x+1)   root(3,x)   sum_(i=1)^n   int_0^1   vec(AB)   bar(x)   "نص"   a_1
   Several lines are allowed (one per row). Everything is drawn with canvas paths and text, so it syncs as a tiny JSON object. */
(function (G) {
  'use strict';
  const MX = G.MX;
  const SERIF = '"Cambria Math","STIX Two Math","Noto Serif","Times New Roman",serif';
  const SANS = '"IBM Plex Sans Arabic","Readex Pro",sans-serif';
  const mctx = document.createElement('canvas').getContext('2d');
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', omega: 'ω', Delta: 'Δ', Sigma: 'Σ', Omega: 'Ω', Pi: 'Π', Theta: 'Θ', Phi: 'Φ', inf: '∞', infty: '∞', deg: '°', degree: '°', cdot: '·', times: '×', div: '÷', pm: '±', neq: '≠', approx: '≈', leq: '≤', geq: '≥', angle: '∠', triangle: '△', perp: '⊥', parallel: '∥', therefore: '∴', because: '∵', in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩', emptyset: '∅', forall: '∀', exists: '∃', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', Leftarrow: '⇐', Leftrightarrow: '⇔' };
  const UPRIGHT = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'log', 'ln', 'lim', 'min', 'max', 'gcd', 'lcm', 'mod', 'exp', 'det']);
  const BINOP = new Set(['+', '−', '×', '÷', '±', '=', '≠', '≈', '≤', '≥', '<', '>', '→', '⇒', '⇔', '∈', '∉', '⊂', '∪', '∩', '∥', '⊥', '∴', '∵', '≡', '∝', '←', '⇐', '∧', '∨', '*', '-', ':']);
  const OPCH = '+-*=<>:!~≠≈≤≥±×÷→←⇒⇐⇔∈∉⊂∪∩∥⊥∴∵≡∝∧∨';

  /* ---------- tokenizer ---------- */
  function tokenize(src) {
    const out = []; let i = 0, sp = false; const s = String(src);
    const push = t => { t.sp = sp; sp = false; out.push(t) };
    while (i < s.length) {
      const c = s[i];
      if (c === ' ' || c === '\t') { sp = true; i++; continue }
      if (c === '"') { const j = s.indexOf('"', i + 1), e = j < 0 ? s.length : j; push({ k: 'txt', v: s.slice(i + 1, e) }); i = e + 1; continue }
      if (/[0-9٠-٩]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] || ''))) { let j = i; while (j < s.length && /[0-9٠-٩.٫]/.test(s[j])) j++; push({ k: 'num', v: s.slice(i, j) }); i = j; continue }
      if (/[A-Za-zͰ-Ͽ]/.test(c)) { let j = i; while (j < s.length && /[A-Za-zͰ-Ͽ]/.test(s[j])) j++; push({ k: 'id', v: s.slice(i, j) }); i = j; continue }
      if (/[؀-ۿ]/.test(c)) { let j = i; while (j < s.length && /[؀-ۿ]/.test(s[j])) j++; push({ k: 'txt', v: s.slice(i, j) }); i = j; continue }
      if (c === '\\') { let j = i + 1; while (j < s.length && /[A-Za-z]/.test(s[j])) j++; const w = s.slice(i + 1, j); if (w === 'frac') push({ k: 'id', v: 'frac' }); else if (w === 'sqrt') push({ k: 'id', v: 'sqrt' }); else if (GREEK[w]) push({ k: 'sym', v: GREEK[w] }); else if (w) push({ k: 'id', v: w }); i = j; continue }
      const two = s.substr(i, 2), three = s.substr(i, 3);
      if (three === '<=>') { push({ k: 'op', v: '⇔' }); i += 3; continue }
      if (two === '<=') { push({ k: 'op', v: '≤' }); i += 2; continue }
      if (two === '>=') { push({ k: 'op', v: '≥' }); i += 2; continue }
      if (two === '!=') { push({ k: 'op', v: '≠' }); i += 2; continue }
      if (two === '~=') { push({ k: 'op', v: '≈' }); i += 2; continue }
      if (two === '->') { push({ k: 'op', v: '→' }); i += 2; continue }
      if (two === '=>') { push({ k: 'op', v: '⇒' }); i += 2; continue }
      if (two === '+-') { push({ k: 'op', v: '±' }); i += 2; continue }
      if (c === '-' || c === '−' || c === '–') { push({ k: 'op', v: '−' }); i++; continue }
      if (c === '*') { push({ k: 'op', v: '×' }); i++; continue }
      if ('^_/'.includes(c)) { push({ k: c }); i++; continue }
      if ('({['.includes(c)) { push({ k: 'open', v: c }); i++; continue }
      if (')}]'.includes(c)) { push({ k: 'close', v: c }); i++; continue }
      if (c === ',' || c === ';') { push({ k: 'comma', v: c }); i++; continue }
      if (c === '|') { push({ k: 'bar' }); i++; continue }
      if (c === '&') { i++; continue }
      if (OPCH.includes(c)) { push({ k: 'op', v: c }); i++; continue }
      push({ k: 'sym', v: c }); i++;
    }
    return out;
  }

  const WORDS = new Set(['sqrt', 'root', 'frac', 'vec', 'bar', 'hat', 'arc', 'dot', 'tilde', 'abs', 'floor', 'ceil', 'sum', 'prod', 'int', 'oint', 'lim', 'sys', 'cases', 'mat', 'bmat', 'det']);
  const isWord = v => WORDS.has(v) || !!GREEK[v] || UPRIGHT.has(v);
  /* ---------- parser → tree ---------- */
  function parse(src) {
    const tk = tokenize(src); let i = 0;
    const peek = () => tk[i];
    function row(stop) {
      const items = [];
      while (i < tk.length) {
        const t = tk[i];
        if (t.k === 'close' && stop) { break }
        if (t.k === 'close') { items.push({ t: 'sym', v: t.v }); i++; continue }
        if (t.k === 'comma' && stop === ',') break;
        const it = chain(); if (it) items.push(it);
      }
      return { t: 'row', items };
    }
    function primary() {
      const t = tk[i++]; if (!t) return null;
      if (t.k === 'num') return { t: 'num', v: t.v };
      if (t.k === 'txt') return { t: 'txt', v: t.v };
      if (t.k === 'op') return { t: 'op', v: t.v };
      if (t.k === 'sym') return { t: 'sym', v: t.v };
      if (t.k === 'comma') return { t: 'sym', v: t.v, comma: 1 };
      if (t.k === 'bar') return { t: 'sym', v: '|' };
      if (t.k === 'open') {
        const r = row(')'); const c = tk[i]; if (c && c.k === 'close') i++;
        return { t: 'paren', o: t.v, c: t.v === '(' ? ')' : t.v === '[' ? ']' : '}', body: r };
      }
      if (t.k === 'id') return ident(t.v);
      return { t: 'sym', v: t.v || (t.k === '^' || t.k === '_' || t.k === '/' ? t.k : '') };
    }
    function arg() { const t = tk[i]; if (t && t.k === 'open') { i++; const r = row(')'); if (tk[i] && tk[i].k === 'close') i++; return r } const p = primary(); return { t: 'row', items: p ? [p] : [] } }
    function args() {
      const t = tk[i]; if (!t || t.k !== 'open') return [arg()];
      i++; const a = [row(','), ]; while (tk[i] && tk[i].k === 'comma') { i++; a.push(row(',')) } if (tk[i] && tk[i].k === 'close') i++; return a;
    }
    function ident(v) {
      const lo = v;
      if (v === 'sqrt' || v === '√') { const a = args(); return { t: 'sqrt', body: a[0] } }
      if (v === 'root') { const a = args(); return a.length > 1 ? { t: 'sqrt', idx: a[0], body: a[1] } : { t: 'sqrt', body: a[0] } }
      if (v === 'frac') { const a = args(); const b = tk[i] && tk[i].k === 'open' ? args() : []; return { t: 'frac', n: a[0], d: (a[1] || b[0] || { t: 'row', items: [] }) } }
      if (v === 'vec' || v === 'bar' || v === 'hat' || v === 'arc' || v === 'dot' || v === 'tilde') { const a = args(); return { t: 'acc', k: v, body: a[0] } }
      if (v === 'abs') { const a = args(); return { t: 'paren', o: '|', c: '|', body: a[0] } }
      if (v === 'floor') { const a = args(); return { t: 'paren', o: '⌊', c: '⌋', body: a[0] } }
      if (v === 'ceil') { const a = args(); return { t: 'paren', o: '⌈', c: '⌉', body: a[0] } }
      if (v === 'sum' || v === 'prod' || v === 'int' || v === 'oint') return { t: 'big', k: v };
      if (v === 'lim') return { t: 'lim' };
      if (v === 'mat' || v === 'bmat' || v === 'det') { const a = args(), f = a[0] && a[0].items && a[0].items[0], cols = Math.max(1, Math.min(8, f && f.t === 'num' ? parseInt(f.v, 10) || 2 : 2)); return { t: 'mat', cols, cells: a.slice(1), o: v === 'det' ? '|' : v === 'bmat' ? '[' : '(', c: v === 'det' ? '|' : v === 'bmat' ? ']' : ')' } }
      if (v === 'sys' || v === 'cases') { const a = args(); return { t: 'sys', rows: a } }
      if (GREEK[v]) return { t: 'sym', v: GREEK[v], g: 1 };
      if (UPRIGHT.has(v)) return { t: 'fname', v };
      // a run of letters: single letters are variables
      return { t: 'var', v };
    }
    function scripts(base) {
      let sup = null, sub = null;
      for (; ;) {
        const t = tk[i];
        if (t && t.k === '^' && !sup) { i++; sup = scriptArg() }
        else if (t && t.k === '_' && !sub) { i++; sub = scriptArg() }
        else break;
      }
      return sup || sub ? { t: 'script', base, sup, sub } : base;
    }
    function scriptArg() {
      const t = tk[i]; if (!t) return { t: 'row', items: [] };
      if (t.k === 'open') { i++; const r = row(')'); if (tk[i] && tk[i].k === 'close') i++; return r }
      if (t.k === 'op' && (t.v === '−' || t.v === '+') && tk[i + 1] && (tk[i + 1].k === 'num' || tk[i + 1].k === 'id')) { i++; const n = primary(); return { t: 'row', items: [{ t: 'op', v: t.v, un: 1 }, n] } }
      if (t.k === 'num') { i++; return { t: 'row', items: [{ t: 'num', v: t.v }] } }
      if (t.k === 'id') {
        if (t.v.length > 1 && !isWord(t.v)) { tk[i] = Object.assign({}, t, { v: t.v.slice(1), sp: false }); return { t: 'row', items: [{ t: 'var', v: t.v[0] }] } }
        i++; return { t: 'row', items: [ident(t.v)] };
      }
      const p = primary(); return { t: 'row', items: p ? [p] : [] };
    }
    function atom() {
      const p = primary(); if (!p) return null;
      if (p.t === 'big') { const sc = scripts(p); return sc }
      if (p.t === 'var' && p.v.length > 1 && !GREEK[p.v]) {   // x y z glued: split, keep scripts on the last letter
        const letters = [...p.v]; const last = { t: 'var', v: letters.pop() };
        return { t: 'chain', items: [...letters.map(v => ({ t: 'var', v })), scripts(last)] };
      }
      return scripts(p);
    }
    function chain() {
      const first = atom(); if (!first) return null;
      if ((first.t === 'sym' && first.comma) || first.t === 'op') return first;
      let cur = first;
      const items = [cur];
      // juxtaposed items with no space between them form one chain (2x, 3(x+1), x^2y)
      const glue = () => { const t = tk[i]; return t && !t.sp && (t.k === 'num' || t.k === 'id' || t.k === 'open' || t.k === 'txt') && cur.t !== 'op' };
      while (glue()) { const a = atom(); if (!a) break; items.push(a); cur = a }
      let node = items.length === 1 ? items[0] : { t: 'chain', items };
      // fractions:  a/b  (left associative), numerator is the whole chain before the slash
      while (tk[i] && tk[i].k === '/' && node.t !== 'op') {
        i++;
        const nx = tk[i]; if (!nx || nx.k === 'close') { return { t: 'chain', items: [node, { t: 'sym', v: '/' }] } }
        const d = chainNoFrac();
        node = { t: 'frac', n: unwrap(node), d: unwrap(d) };
      }
      return node;
    }
    function chainNoFrac() {
      let neg = false; if (tk[i] && tk[i].k === 'op' && tk[i].v === '−') { neg = true; i++ }
      const first = atom(); if (!first) return { t: 'row', items: [] };
      const items = [first]; let cur = first;
      const glue = () => { const t = tk[i]; return t && !t.sp && (t.k === 'num' || t.k === 'id' || t.k === 'open' || t.k === 'txt') };
      while (glue()) { const a = atom(); if (!a) break; items.push(a); cur = a }
      const n = items.length === 1 ? items[0] : { t: 'chain', items };
      return neg ? { t: 'row', items: [{ t: 'op', v: '−', un: 1 }, n] } : n;
    }
    function unwrap(n) { return n && n.t === 'paren' && n.o === '(' ? n.body : n }
    const r = row(null); return r;
  }

  /* ---------- layout: every box has w, a (above baseline), d (below), draw(ctx, x, baselineY) ---------- */
  const fontOf = (z, it, bold, fam) => `${it ? 'italic ' : ''}${bold ? '700 ' : '500 '}${z}px ${fam || SERIF}`;
  /* right-to-left notation: the layout below stays as it is and the whole formula is mirrored; every piece of text is
     then turned back, except the signs whose mirror image is the Arabic sign (√ and fractions are lines, so they follow) */
  let RT = false; const TURNS = new Set([...'<>≤≥→⇒←⇐∈∉⊂∫∮∠∝']);
  function textBox(str, z, o) {
    o = o || {}; mctx.font = fontOf(z, o.it, o.bold, o.fam);
    const w = mctx.measureText(str).width;
    const asc = o.asc != null ? o.asc : (/[bdfhklt0-9A-Z(\[{|]/.test(str) || o.fam === SANS ? .76 : .55) * z, desc = o.desc != null ? o.desc : (/[gjpqy,;(\[{|]/.test(str) ? .24 : 0) * z + (o.fam === SANS ? .12 * z : 0);
    return { w, a: asc, d: desc, draw(c, x, y) { c.font = fontOf(z, o.it, o.bold, o.fam); c.textBaseline = 'alphabetic'; c.direction = o.rtl ? 'rtl' : 'ltr'; c.textAlign = o.rtl ? 'right' : 'left'; if (RT && !TURNS.has(str)) { c.save(); c.translate(2 * x + w, 0); c.scale(-1, 1); c.fillText(str, o.rtl ? x + w : x, y); c.restore() } else c.fillText(str, o.rtl ? x + w : x, y) } };
  }
  function hbox(list, gap) {
    let w = 0, a = 0, d = 0; const xs = [];
    list.forEach((b, i) => { xs.push(w + (i ? (gap || 0) : 0)); w = xs[i] + b.w; a = Math.max(a, b.a); d = Math.max(d, b.d) });
    return { w, a, d, draw(c, x, y) { list.forEach((b, i) => b.draw(c, x + xs[i], y)) } };
  }
  const EMPTY = z => ({ w: .35 * z, a: .5 * z, d: 0, draw() { }, empty: 1 });
  const digits = v => MX.dig(v);

  function lay(n, z, st) {
    st = st || {};
    switch (n.t) {
      case 'row': return layRow(n.items, z, st);
      case 'num': return textBox(digits(n.v), z, { fam: st.fam || SERIF });
      case 'txt': { const ar = /[؀-ۿ]/.test(n.v); return textBox(n.v, z * (ar ? .95 : 1), { fam: ar ? SANS : SERIF, rtl: ar, asc: .8 * z, desc: .3 * z }) }
      case 'var': if (st.ar) return arBox(MX.ARS[n.v] || n.v, z); return textBox(n.v, z, { it: true });
      case 'fname': if (st.ar) return arBox(MX.ARF[n.v] || n.v, z); return textBox(n.v, z, {});
      case 'sym': if (st.ar && (n.v === 'π' || n.v === ',' || n.v === '%' || n.v === '?')) return arBox({ π: 'ط', ',': '،', '%': '٪', '?': '؟' }[n.v], z);
      { const mono = n.g && /[α-ωΑ-Ω]/.test(n.v); return textBox(n.v, z, { it: mono && /[α-ω]/.test(n.v), asc: .74 * z, desc: .2 * z }) }
      case 'op': return textBox(n.v, z, { asc: .66 * z, desc: .1 * z });
      case 'chain': return hbox(n.items.map(x => lay(x, z, st)), 0);
      case 'script': return layScript(n, z, st);
      case 'frac': return layFrac(n, z, st);
      case 'sqrt': return laySqrt(n, z, st);
      case 'paren': return layParen(n, z, st);
      case 'acc': return layAcc(n, z, st);
      case 'big': return textBox('', z, {});
      case 'lim': return st.ar ? arBox(MX.ARF.lim, z) : textBox('lim', z, {});
      case 'sys': return laySys(n, z, st);
      case 'mat': return layMat(n, z, st);
    }
    return EMPTY(z);
  }
  const arBox = (t, z) => /[؀-ۿ]/.test(t) ? textBox(t, z * .92, { fam: SANS, rtl: true, asc: .8 * z, desc: (/[جحخعغصضسشنقمرزوي]/.test(t) ? .3 : .06) * z }) : textBox(t, z, { it: true });
  function layRow(items, z, st) {
    const bs = []; let prevOp = true, prevNum = false;
    for (let k = 0; k < items.length; k++) {
      const n = items[k];
      if (n.t === 'op' || (n.t === 'sym' && BINOP.has(n.v))) {
        const unary = prevOp && (n.v === '−' || n.v === '+' || n.v === '±');
        const b = lay(n, z, st);
        const pad = unary || n.un ? 0 : (n.v === ':' ? .18 : .26) * z;
        bs.push({ w: b.w + pad * 2, a: b.a, d: b.d, draw(c, x, y) { b.draw(c, x + pad, y) } });
        prevOp = true; prevNum = false; continue;
      }
      if (n.t === 'sym' && n.comma) { const b = lay(n, z, st); bs.push({ w: b.w + .35 * z, a: b.a, d: b.d, draw(c, x, y) { b.draw(c, x, y) } }); prevOp = true; continue }
      // big operators take their limits from the scripts that follow
      if (n.t === 'script' && n.base && n.base.t === 'big') { bs.push(layBig(n, z, st)); prevOp = false; continue }
      if (n.t === 'big') { bs.push(layBig({ base: n }, z, st)); prevOp = false; continue }
      if (n.t === 'script' && n.base && n.base.t === 'lim') { bs.push(layLim(n, z, st)); prevOp = false; continue }
      if (n.t === 'lim') { bs.push(layLim({ base: n }, z, st)); prevOp = false; continue }
      let b = lay(n, z, st);
      if (n.t === 'fname') { const inner = b; b = { w: inner.w + .14 * z, a: inner.a, d: inner.d, draw(c, x, y) { inner.draw(c, x, y) } } }
      // a gap between a number and a following fraction / chain (mixed numbers: 2 1/2)
      if (bs.length && prevNum && (n.t === 'frac')) bs.push({ w: .18 * z, a: 0, d: 0, draw() { } });
      bs.push(b); prevOp = false; prevNum = n.t === 'num';
      if (n.t === 'txt' && k < items.length - 1) bs.push({ w: .25 * z, a: 0, d: 0, draw() { } });
    }
    if (!bs.length) return EMPTY(z);
    return hbox(bs, 0);
  }
  function layScript(n, z, st) {
    const base = lay(n.base, z, st), zs = z * .68;
    const sup = n.sup ? lay(n.sup, zs, st) : null, sub = n.sub ? lay(n.sub, zs, st) : null;
    const up = Math.max(.42 * z, base.a * .62), dn = Math.max(.2 * z, base.d + .12 * z);
    const w = base.w + Math.max(sup ? sup.w : 0, sub ? sub.w : 0) + .04 * z;
    const a = Math.max(base.a, sup ? up + sup.a : 0), d = Math.max(base.d, sub ? dn + sub.d : 0);
    return {
      w, a, d, draw(c, x, y) {
        base.draw(c, x, y);
        if (sup) sup.draw(c, x + base.w + .03 * z, y - up);
        if (sub) sub.draw(c, x + base.w + .03 * z, y + dn);
      }
    };
  }
  function layFrac(n, z, st) {
    const zn = z * .92, nb = lay(n.n, zn, st), db = lay(n.d, zn, st), ax = .27 * z, g = .12 * z, th = Math.max(1.4, z * .055);
    const w = Math.max(nb.w, db.w) + .3 * z;
    return {
      w, a: ax + g + nb.d + nb.a + th / 2, d: Math.max(0, db.a + db.d + g - ax + th / 2),
      draw(c, x, y) {
        const ny = y - ax - g - nb.d, dy = y - ax + g + db.a;
        nb.draw(c, x + (w - nb.w) / 2, ny); db.draw(c, x + (w - db.w) / 2, dy);
        c.fillRect(x + .06 * z, y - ax - th / 2, w - .12 * z, th);
      }
    };
  }
  function laySqrt(n, z, st) {
    const b = lay(n.body, z, st), idx = n.idx ? lay(n.idx, z * .5, st) : null;
    const pad = .1 * z, h = b.a + b.d + pad * 1.4, tw = .62 * z, th = Math.max(1.4, z * .06);
    const ix = idx ? Math.max(0, idx.w - .28 * z) : 0;
    return {
      w: ix + tw + b.w + pad, a: b.a + pad * 1.6, d: b.d,
      draw(c, x, y) {
        const x0 = x + ix, top = y - b.a - pad * 1.6, bot = y + b.d;
        c.save(); c.lineWidth = th; c.lineJoin = 'miter'; c.lineCap = 'butt';
        c.beginPath(); c.moveTo(x0, y - h * .38); c.lineTo(x0 + tw * .22, y - h * .45); c.lineTo(x0 + tw * .5, bot); c.lineTo(x0 + tw, top); c.lineTo(x0 + tw + b.w + pad, top); c.stroke(); c.restore();
        b.draw(c, x0 + tw + pad * .3, y);
        if (idx) idx.draw(c, x, top + idx.a + idx.d + .1 * z);
      }
    };
  }
  function delimPath(c, ch, x, top, bot, w, th, left) {
    const mid = (top + bot) / 2, h = bot - top; c.save(); c.lineWidth = th; c.lineCap = 'round'; c.beginPath();
    const s = left ? 1 : -1, x0 = left ? x + w : x, x1 = left ? x + w * .22 : x + w * .78;
    if (ch === '(' || ch === ')') { c.moveTo(x0, top); c.quadraticCurveTo(x1 - s * w * .15, mid, x0, bot) }
    else if (ch === '[' || ch === ']') { c.moveTo(x0, top); c.lineTo(x1, top); c.lineTo(x1, bot); c.lineTo(x0, bot) }
    else if (ch === '{' || ch === '}') { const q = h / 4; c.moveTo(x0, top); c.quadraticCurveTo(x0 - s * w * .3, top, x0 - s * w * .3, top + q); c.lineTo(x0 - s * w * .3, mid - q * .4); c.quadraticCurveTo(x0 - s * w * .3, mid, x1, mid); c.quadraticCurveTo(x0 - s * w * .3, mid, x0 - s * w * .3, mid + q * .4); c.lineTo(x0 - s * w * .3, bot - q); c.quadraticCurveTo(x0 - s * w * .3, bot, x0, bot) }
    else if (ch === '|') { const xm = x + w / 2; c.moveTo(xm, top); c.lineTo(xm, bot) }
    else if (ch === '⌊' || ch === '⌋' || ch === '⌈' || ch === '⌉') { const up = ch === '⌈' || ch === '⌉'; c.moveTo(x0, up ? top : bot); c.lineTo(x1, up ? top : bot); c.lineTo(x1, up ? bot : top) }
    c.stroke(); c.restore();
  }
  function layParen(n, z, st) {
    const b = lay(n.body, z, st), tall = b.a + b.d > z * 1.15, dw = tall ? .3 * z : (n.o === '|' ? .22 * z : .3 * z);
    const top = Math.max(b.a, .78 * z) + .06 * z, bot = Math.max(b.d, .22 * z) + .04 * z, th = Math.max(1.4, z * .055);
    const gap = .08 * z;
    return {
      w: b.w + dw * 2 + gap * 2, a: top, d: bot,
      draw(c, x, y) {
        delimPath(c, n.o, x, y - top, y + bot, dw, th, true);
        b.draw(c, x + dw + gap, y);
        delimPath(c, n.c, x + dw + gap * 2 + b.w, y - top, y + bot, dw, th, false);
      }
    };
  }
  function layAcc(n, z, st) {
    const b = lay(n.body, z, st), th = Math.max(1.4, z * .05), h = .2 * z;
    return {
      w: b.w, a: b.a + h + .06 * z, d: b.d,
      draw(c, x, y) {
        b.draw(c, x, y); const ty = y - b.a - .1 * z; c.save(); c.lineWidth = th; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
        if (n.k === 'vec') { c.moveTo(x, ty); c.lineTo(x + b.w, ty); c.moveTo(x + b.w - .14 * z, ty - .09 * z); c.lineTo(x + b.w, ty); c.lineTo(x + b.w - .14 * z, ty + .09 * z) }
        else if (n.k === 'bar') { c.moveTo(x, ty); c.lineTo(x + b.w, ty) }
        else if (n.k === 'arc') { c.arc(x + b.w / 2, ty + .22 * z, b.w / 2, Math.PI * 1.15, Math.PI * 1.85) }
        else if (n.k === 'hat') { c.moveTo(x + b.w / 2 - .12 * z, ty + .04 * z); c.lineTo(x + b.w / 2, ty - .06 * z); c.lineTo(x + b.w / 2 + .12 * z, ty + .04 * z) }
        else if (n.k === 'dot') { c.arc(x + b.w / 2, ty, Math.max(1.5, z * .045), 0, 7) }
        else { c.moveTo(x + b.w * .1, ty + .03 * z); c.quadraticCurveTo(x + b.w * .3, ty - .08 * z, x + b.w * .5, ty); c.quadraticCurveTo(x + b.w * .7, ty + .08 * z, x + b.w * .9, ty - .03 * z) }
        c.stroke(); c.restore();
      }
    };
  }
  function layBig(n, z, st) {
    const k = n.base.k, big = z * 1.55, sup = n.sup ? lay(n.sup, z * .62, st) : null, sub = n.sub ? lay(n.sub, z * .62, st) : null;
    const glyph = k === 'sum' ? '∑' : k === 'prod' ? '∏' : k === 'int' ? '∫' : '∮';
    const g = st.ar && k === 'sum' ? textBox('مجـ', z * 1.15, { fam: SANS, rtl: true, asc: .85 * z, desc: .62 * z }) : textBox(glyph, big, { fam: SERIF, asc: .62 * big, desc: .26 * big });
    const lim = k === 'sum' || k === 'prod';
    if (lim) {
      const w = Math.max(g.w, sup ? sup.w : 0, sub ? sub.w : 0) + .08 * z;
      const a = g.a + (sup ? sup.a + sup.d + .12 * z : 0), d = g.d + (sub ? sub.a + sub.d + .12 * z : 0);
      return {
        w, a: a - .2 * z, d: d - .38 * z, draw(c, x, y) {
          const gy = y + .22 * z; g.draw(c, x + (w - g.w) / 2, gy);
          if (sup) sup.draw(c, x + (w - sup.w) / 2, gy - g.a - .12 * z - sup.d);
          if (sub) sub.draw(c, x + (w - sub.w) / 2, gy + g.d + .02 * z + sub.a);
        }
      };
    }
    const w = g.w + Math.max(sup ? sup.w : 0, sub ? sub.w : 0) + .1 * z;
    return {
      w, a: g.a - .1 * z, d: g.d + (sub ? .05 * z : 0), draw(c, x, y) {
        const gy = y + .18 * z; g.draw(c, x, gy);
        if (sup) sup.draw(c, x + g.w * .85, gy - g.a * .85);
        if (sub) sub.draw(c, x + g.w * .45, gy + g.d * .9 + sub.a * .5);
      }
    };
  }
  function layLim(n, z, st) {
    const t = st.ar ? arBox(MX.ARF.lim, z) : textBox('lim', z, {}), sub = n.sub ? lay(n.sub, z * .66, st) : null;
    const w = Math.max(t.w, sub ? sub.w : 0) + .1 * z;
    return { w, a: t.a, d: t.d + (sub ? sub.a + sub.d + .08 * z : 0), draw(c, x, y) { t.draw(c, x + (w - t.w) / 2, y); if (sub) sub.draw(c, x + (w - sub.w) / 2, y + t.d + .08 * z + sub.a) } };
  }
  function layMat(n, z, st) {
    const C = n.cols, cells = n.cells.map(r => lay(r, z, st)), R = Math.max(1, Math.ceil(cells.length / C)), cw = Array(C).fill(0), ra = Array(R).fill(.5 * z), rd = Array(R).fill(.1 * z), gx = .55 * z, gy = .24 * z;
    cells.forEach((b, k) => { const i = k % C, j = Math.floor(k / C); cw[i] = Math.max(cw[i], b.w); ra[j] = Math.max(ra[j], b.a); rd[j] = Math.max(rd[j], b.d) });
    const bw = cw.reduce((a, b) => a + b, 0) + gx * (C - 1), bh = ra.reduce((a, b) => a + b, 0) + rd.reduce((a, b) => a + b, 0) + gy * (R - 1), dw = .3 * z, gap = .1 * z, th = Math.max(1.4, z * .055);
    return {
      w: bw + dw * 2 + gap * 2, a: bh / 2 + .27 * z, d: bh / 2 - .27 * z, draw(c, x, y) {
        const top = y - (bh / 2 + .27 * z), bot = y + bh / 2 - .27 * z + 0; delimPath(c, n.o, x, top, bot, dw, th, true); delimPath(c, n.c, x + dw + gap * 2 + bw, top, bot, dw, th, false);
        let cy = top, k = 0; for (let j = 0; j < R; j++) { let cx = x + dw + gap; for (let i = 0; i < C; i++, k++) { const b = cells[k]; if (b) b.draw(c, cx + (cw[i] - b.w) / 2, cy + ra[j]); cx += cw[i] + gx } cy += ra[j] + rd[j] + gy }
      }
    };
  }
  function laySys(n, z, st) {
    const rows = n.rows.map(r => lay(r, z, st)), g = .22 * z;
    let h = 0, w = 0; rows.forEach(r => { h += r.a + r.d + g; w = Math.max(w, r.w) }); h -= g;
    const dw = .34 * z;
    return {
      w: w + dw + .12 * z, a: h / 2 + .27 * z, d: h / 2 - .27 * z, draw(c, x, y) {
        const top = y - (h / 2 + .27 * z), bot = y + h / 2 - .27 * z; delimPath(c, '{', x, top, bot, dw, Math.max(1.4, z * .055), true);
        let cy = top; rows.forEach(r => { r.draw(c, x + dw + .12 * z, cy + r.a); cy += r.a + r.d + g });
      }
    };
  }

  /* ---------- public API ---------- */
  const cache = new Map();
  function build(s, z) {
    const ar = MX.nt === 'ar', key = MX.digits + (ar ? 'R' : 'L') + z + '|' + s; let hit = cache.get(key); if (hit) return hit;
    const lines = String(s || '').split('\n').map(l => lay(parse(l), z, { ar }));
    const gap = .42 * z; let w = 0, h = 0; const ys = [];
    lines.forEach((b, i) => { if (i) h += gap; ys.push(h + b.a); h += b.a + b.d; w = Math.max(w, b.w) });
    hit = { w: Math.max(w, 4), h: Math.max(h, z * .8), lines, ys };
    if (cache.size > 300) cache.clear(); cache.set(key, hit); return hit;
  }
  /* draw a formula with its top-left corner at (x, y), font size z, colour already set on ctx */
  MX.fmDraw = function (c, s, x, y, z) {
    const b = build(s, z); c.save(); c.lineWidth = Math.max(1.2, z * .05);
    c.strokeStyle = c.fillStyle; c.lineCap = 'round';
    const r0 = RT; RT = MX.nt === 'ar'; if (RT) { c.translate(2 * x + b.w, 0); c.scale(-1, 1) }
    try { b.lines.forEach((l, i) => l.draw(c, x, y + b.ys[i])) } finally { RT = r0 } c.restore(); return b;
  };
  MX.fmSize = (s, z) => { const b = build(s, z); return { w: b.w, h: b.h } };
  /* draw centred in a box (used for labels inside shapes, tables, number lines) */
  MX.fmCenter = function (c, s, cx, cy, z) { const b = build(s, z); MX.fmDraw(c, s, cx - b.w / 2, cy - b.h / 2, z); return b };
  /* a formula as an inline picture for panels and lists: right digits, right symbols, right direction */
  const IMG = new Map();
  MX.fmImg = function (s, o) {
    o = o || {}; const z = o.z || 22, key = [s, z, o.c, o.nt, o.dg].join('|'); if (IMG.has(key)) return IMG.get(key);
    const html = (MX.withObj || ((q, f) => f()))({ nt: o.nt || 'en', dg: o.dg }, () => { const b = MX.fmSize(s, z), k = 2.5, cv = document.createElement('canvas'), w = b.w + 6, h = b.h + 6; cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = c.strokeStyle = o.c || '#1d2640'; MX.fmDraw(c, s, 3, 3, z); return `<img class="mxfi" alt="${String(s).replace(/"/g, '')}" src="${cv.toDataURL()}" style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px">` });
    if (IMG.size > 400) IMG.clear(); IMG.set(key, html); return html;
  };
  MX.parseFm = parse;
  MX.GREEK = GREEK;
})(window);

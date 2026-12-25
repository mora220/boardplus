/* BoardMath: floating scientific calculator (does not sync; its result can be written on the board). */
(function (G) {
  'use strict';
  const MX = G.MX, $ = (s, r) => (r || document).querySelector(s);
  let el = null, deg = true, last = null;              // school trigonometry is in degrees
  MX.calculator = function () {
    if (el) { el.remove(); el = null; return }
    el = document.createElement('div'); el.className = 'mxcalc'; el.dir = 'ltr';
    const keys = [['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'], ['(', '('], [')', ')'],
      ['sqrt(', '√'], ['^2', 'x²'], ['^', '^'], ['pi', 'π'], ['⌫', '⌫'],
      ['7'], ['8'], ['9'], ['/', '÷'], ['C', 'C'],
      ['4'], ['5'], ['6'], ['*', '×'], ['ans', 'السابق'],
      ['1'], ['2'], ['3'], ['-', '−'], ['deg', 'درجات'],
      ['0'], ['.'], ['=', '='], ['+'], ['ins', '↧']];
    el.innerHTML = `<div class="mxch"><b>آلة حاسبة</b><button data-k="x">✕</button></div><input id="mxcIn" dir="ltr" autocomplete="off" inputmode="none" placeholder="0"><div class="mxcr" id="mxcOut">&nbsp;</div>
      <div class="mxck">${keys.map(k => `<button data-k="${k[0]}" class="${/^[0-9.]$/.test(k[0]) ? 'n' : k[0] === '=' ? 'eq' : /^[\/*\-+]$/.test(k[0]) ? 'op' : k[0] === 'deg' ? 'on sm' : k[0] === 'ans' ? 'sm' : ''}">${k[1] || (/^[0-9]$/.test(k[0]) ? MX.dig(k[0]) : k[0] === '.' && MX.digits === 'ar' ? '٫' : k[0])}</button>`).join('')}</div>
      <div class="mxcn">اضغط ↧ لكتابة العملية ونتيجتها على السبورة</div>`;
    document.body.appendChild(el);
    try { const h = (MX.cur && MX.cur.board && MX.cur.board.host || document.querySelector('#tBoard')).getBoundingClientRect(); if (h.width > 300) { el.style.left = Math.round(h.left + 12) + 'px'; el.style.top = Math.round(Math.max(8, h.top + 12)) + 'px'; el.style.bottom = 'auto' } } catch (e) { }      // over the board, not over the students
    const inp = $('#mxcIn', el), out = $('#mxcOut', el), degBtn = el.querySelector('[data-k="deg"]');
    const run = () => {
      const s = inp.value.trim(); if (!s) return null;
      try { const v = MX.calc(s.replace(/\bans\b/g, last == null ? '0' : '(' + last + ')'), deg); if (!isFinite(v)) throw new Error('غير معرّف'); last = MX.clean(+v.toPrecision(12)); out.textContent = '= ' + MX.dig(String(last)); out.classList.remove('bad'); return last }
      catch (e) { out.textContent = e.message; out.classList.add('bad'); return null }
    };
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); run() } });
    inp.addEventListener('input', () => { if (inp.value.trim()) { try { const v = MX.calc(inp.value.replace(/\bans\b/g, last == null ? '0' : '(' + last + ')'), deg); out.textContent = isFinite(v) ? '= ' + MX.dig(String(MX.clean(+v.toPrecision(12)))) : ''; out.classList.remove('bad') } catch (e) { out.textContent = ' ' } } else out.innerHTML = '&nbsp;' });
    el.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return; const k = b.dataset.k;
      if (k === 'x') { el.remove(); el = null; return }
      if (k === 'C') { inp.value = ''; out.innerHTML = '&nbsp;'; return }
      if (k === '⌫') { inp.value = inp.value.slice(0, -1); inp.dispatchEvent(new Event('input')); return }
      if (k === '=') { run(); return }
      if (k === 'deg') { deg = !deg; b.textContent = deg ? 'درجات' : 'راديان'; b.classList.toggle('on', deg); inp.dispatchEvent(new Event('input')); return }
      if (k === 'ins') { const v = run(); if (v == null) return; const ex = inp.value.trim(); MX.insert({ k: 'fm', z: 64, s: `${ex} = ${v}` }); return }
      inp.value += k === 'pi' ? 'pi' : k; inp.dispatchEvent(new Event('input'));
    });
    let drag = null; $('.mxch', el).addEventListener('pointerdown', ev => { if (ev.target.closest('button')) return; const r = el.getBoundingClientRect(); drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top }; ev.currentTarget.setPointerCapture(ev.pointerId) });
    $('.mxch', el).addEventListener('pointermove', ev => { if (!drag) return; el.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - drag.dx)) + 'px'; el.style.top = Math.max(0, Math.min(innerHeight - 60, ev.clientY - drag.dy)) + 'px'; el.style.bottom = 'auto'; el.style.right = 'auto' });
    $('.mxch', el).addEventListener('pointerup', () => { drag = null });
    inp.focus();
  };
})(window);

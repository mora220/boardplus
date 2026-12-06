"""Fractions in AI questions: the AI is asked to write fractions as numerator/denominator (and mixed numbers as
«٢ ٣/٤»); the question picture draws every a/b as a real stacked fraction (numerator, bar, denominator) in Hindi
digits, in the question and in the choices, right-to-left for Arabic. The edit window shows each fraction as two
stacked boxes (البسط over المقام) that are edited in place, with a «إدراج كسر» button; the preview updates live."""

DRAW = r"""async function drawQuestion(q, opts, kind) {
  try { await document.fonts.load('700 40px "IBM Plex Sans Arabic"') } catch (e) {}
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1000; const x = c.getContext('2d');
  const F = (s, w = 700) => `${w} ${s}px "IBM Plex Sans Arabic", "Readex Pro", Tahoma, sans-serif`;
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1600, 1000);
  const rtl = isAr(q); x.fillStyle = '#15213a';
  const top = 70, bottom = kind === 'tf' ? 760 : 520; let fs = kind === 'tf' ? 104 : 88, L = null;
  for (; fs >= 32; fs -= 4) { L = rtLayout(x, q, 1440, fs, F, 700); if (rtHeight(L, fs) <= bottom - top) break }
  const bh0 = rtHeight(L, fs), y0 = kind === 'tf' ? top + (bottom - top - bh0) / 2 : top + Math.max(0, (bottom - top - bh0) / 2 - 20);
  rtDraw(x, L, kind === 'tf' ? 800 : rtl ? 1520 : 80, y0, fs, F, 700, rtl, kind === 'tf' ? 'center' : 'start', '#15213a');
  if (kind === 'tf') {
    x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'top'; x.font = F(50, 600); x.fillStyle = '#5b6983'; x.fillText(EN ? 'True or false?' : 'صح أم خطأ؟', 800, 860);
    return c.toDataURL('image/jpeg', .86);
  }
  const COL = { A: '#2f5bd3', B: '#e07b16', C: '#1f9d55', D: '#7b3fc4' }, TINT = { A: '#eaf0fd', B: '#fdf1e5', C: '#e6f5ec', D: '#f1eafa' };
  const bw = 700, bh = 190, cols = rtl ? [820, 80] : [80, 820], rows = [560, 780];
  'ABCD'.split('').forEach((Lt, i) => {
    const bx = cols[i % 2], by = rows[i >> 1];
    x.fillStyle = TINT[Lt]; x.strokeStyle = COL[Lt]; x.lineWidth = 4; rrect(x, bx, by, bw, bh, 24); x.fill(); x.stroke();
    const cx = rtl ? bx + bw - 62 : bx + 62, cy = by + bh / 2;
    x.fillStyle = COL[Lt]; x.beginPath(); x.arc(cx, cy, 40, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fff'; x.font = F(42); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(LET[Lt], cx, cy + 2);
    const t = String(opts[i] || ''), ort = isAr(t) || (rtl && !/[A-Za-z]/.test(t));
    let s = 60, OL = null; for (; s >= 26; s -= 3) { OL = rtLayout(x, t, bw - 160, s, F, 600); if (OL.lines.length <= 2 && rtHeight(OL, s) <= bh - 16) break } OL.lines = OL.lines.slice(0, 2);
    rtDraw(x, OL, rtl ? bx + bw - 122 : bx + 122, cy - rtHeight(OL, s) / 2, s, F, 600, ort, 'start', '#15213a');
  });
  return c.toDataURL('image/jpeg', .86);
}
// rich text for question pictures: words + stacked fractions a/b
const RT_FR = /([0-9٠-٩]+)\/([0-9٠-٩]+)/g;
function rtParts(w) { const out = []; let last = 0, m; RT_FR.lastIndex = 0; while ((m = RT_FR.exec(w))) { if (m.index > last) out.push({ t: w.slice(last, m.index) }); out.push({ f: [m[1], m[2]] }); last = m.index + m[0].length } if (last < w.length) out.push({ t: w.slice(last) }); return out }
function rtLayout(x, text, maxW, fs, F, wt) {
  const words = String(text).replace(/([0-9٠-٩]+)\s*\/\s*([0-9٠-٩]+)/g, '$1/$2').split(/\s+/).filter(Boolean).map(wd => {
    const parts = rtParts(wd); let w = 0;
    for (const p of parts) { if (p.t != null) { x.font = F(fs, wt); p.w = x.measureText(p.t).width } else { x.font = F(fs * .74, wt); p.w = Math.max(x.measureText(p.f[0]).width, x.measureText(p.f[1]).width) + fs * .26 } w += p.w }
    return { parts, w, fr: parts.some(p => p.f) };
  });
  x.font = F(fs, wt); const sp = x.measureText(' ').width, lines = []; let cur = [], cw = 0;
  for (const wd of words) { const nw = cur.length ? cw + sp + wd.w : wd.w; if (nw > maxW && cur.length) { lines.push({ ws: cur, w: cw }); cur = [wd]; cw = wd.w } else { cur.push(wd); cw = nw } }
  if (cur.length) lines.push({ ws: cur, w: cw }); lines.forEach(l => l.fr = l.ws.some(w => w.fr)); return { lines, sp };
}
const rtLH = (l, fs) => l.fr ? fs * 2.3 : fs * 1.4, rtHeight = (L, fs) => L.lines.reduce((h, l) => h + rtLH(l, fs), 0);
function rtDraw(x, L, ax, y, fs, F, wt, rtl, align, col) {
  for (const ln of L.lines) {
    const lh = rtLH(ln, fs), cy = y + lh / 2; let cur = align === 'center' ? (rtl ? ax + ln.w / 2 : ax - ln.w / 2) : ax;
    for (const wd of ln.ws) {
      for (const p of wd.parts) {
        x.fillStyle = col;
        if (p.t != null) { x.font = F(fs, wt); x.textBaseline = 'middle'; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left'; x.fillText(p.t, cur, cy + fs * .05) }
        else { const fx = rtl ? cur - p.w / 2 : cur + p.w / 2, bw = p.w - fs * .12; x.font = F(fs * .74, wt); x.textAlign = 'center'; x.direction = 'ltr';
          x.textBaseline = 'bottom'; x.fillText(p.f[0], fx, cy - fs * .07); x.textBaseline = 'top'; x.fillText(p.f[1], fx, cy + fs * .1); x.fillRect(fx - bw / 2, cy - Math.max(2, fs * .03), bw, Math.max(3, fs * .06)) }
        cur += rtl ? -p.w : p.w;
      }
      cur += rtl ? -L.sp : L.sp;
    }
    y += lh;
  }
}"""

RULE_AR = "- اكتب أي كسر بالشكل بسط/مقام مثل 3/4، والعدد الكسري مثل 2 3/4 (بمسافة بين العدد والكسر).\n- لا تضع حروفًا أو أرقامًا قبل الخيارات."
RULE_EN = "- True/false: write a full statement; mix true and false statements.\n- Write every fraction as numerator/denominator like 3/4, and mixed numbers like 2 3/4."


def apply(s, rep):
    i = s.index("async function drawQuestion(q, opts, kind) {")
    j = s.index("  return c.toDataURL('image/jpeg', .86);\n}\n", s.index("'ABCD'.split('').forEach((L, i) => {", i)) + len("  return c.toDataURL('image/jpeg', .86);\n}\n")
    s = s[:i] + DRAW + "\n" + s[j:]
    assert s.count("- لا تضع حروفًا أو أرقامًا قبل الخيارات.") == 2 and s.count("- True/false: write a full statement; mix true and false statements.") == 2
    s = s.replace("- لا تضع حروفًا أو أرقامًا قبل الخيارات.", RULE_AR).replace("- True/false: write a full statement; mix true and false statements.", RULE_EN)
    return s

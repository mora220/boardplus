# BoardMath merged into BoardPlus (Dec 22 2026): the math tools (equation editor, calculator, graphs, matrices,
# probability tree, transformations, ...) from public/math/ — an icon next to the board's clear button, for the
# teacher and for the student. The scripts load the first time they are needed (the icon, or a board that holds a
# math object), so the page stays light for everyone else.

CODE = r'''
/* ======================= math tools (from BoardMath), loaded on demand ======================= */
const MXL = { p: null }, MXV = '__MXV__';
function mxLoad() {
  if (window.MX && window.MX.openDock) return Promise.resolve(window.MX); if (MXL.p) return MXL.p;
  const css = fetch('math/mx.css?v=' + MXV).then(r => r.text()).then(t => { const st = document.createElement('style'); st.id = 'mxcss'; st.textContent = t; document.head.appendChild(st) });   // as text: works whatever type the server gives the file
  const one = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.appendChild(s) });
  MXL.p = ['expr', 'fm', 'draw', 'ui', 'ed', 'more', 'more-ed', 'calc', 'smooth', 'live', 'mani', 'geo', 'alg', 'cas', '3d', 'task', 'dock'].reduce((p, n) => p.then(() => one(`math/mx-${n}.js?v=${MXV}`)), css)
    .then(() => { try { [typeof tBoard !== 'undefined' ? tBoard : null, typeof S !== 'undefined' ? S.board : null].forEach(b => b && b.mark && b.mark()) } catch (e) {} window.dispatchEvent(new Event('resize')); return window.MX })
    .catch(e => { MXL.p = null; toast('تعذّر تحميل أدوات الرياضيات — تحقق من الإنترنت', true); throw e });
  return MXL.p;
}
function mxOpen(b, who) { mxLoad().then(MX => MX && MX.openDock(b, who)).catch(() => {}) }
'''


def apply(s, r1):
    import hashlib, glob
    hv = hashlib.md5(b''.join(open(f, 'rb').read() for f in sorted(glob.glob(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', 'public', 'math', '*'))))).hexdigest()[:8]
    s = r1(s, '    <symbol id="i-trash"', '    <symbol id="i-math" viewBox="0 0 24 24"><path d="M4 7.5h16"/><path d="M9 7.5c0 4-.5 8-2 11"/><path d="M15 7.5v8.5c0 1.6 1 2.5 3 2.5"/></symbol>\n    <symbol id="i-trash"')
    s = r1(s, "function drawStroke(ctx, s, k) {", CODE.strip().replace('__MXV__', hv) + "\nfunction drawStroke(ctx, s, k) {\n  if (s.t === 'mx') { if (window.MX && MX.draw) return MX.draw(ctx, s, k); mxLoad().catch(() => {}); return }")
    s = r1(s, "function paintMap(ctx, map, k) { if (!map) return; [...map.keys()].sort().forEach(id => drawStroke(ctx, map.get(id), k)) }",
           "function paintMap(ctx, map, k) { if (!map) return; const hid = window.MXHIDE; [...map.keys()].sort().forEach(id => { if (hid && hid.size && hid.has(id)) return; drawStroke(ctx, map.get(id), k) }) }")
    s = r1(s, "function strokeBox(s) {", "function strokeBox(s) {\n  if (s.t === 'mx') return window.MX ? MX.box(s) : null;")
    s = r1(s, "      { icon: 'trash', label: 'مسح سبورتي',", "      { icon: 'math', label: 'أدوات الرياضيات', color: '#7b3fc4', onClick: b => mxOpen(b, 't') },\n      { icon: 'trash', label: 'مسح سبورتي',")
    s = r1(s, "      { icon: 'trash', label: 'مسح حلي',", "      { icon: 'math', label: 'أدوات الرياضيات', color: '#7b3fc4', onClick: b => mxOpen(b, 's') },\n      { icon: 'trash', label: 'مسح حلي',")
    return s

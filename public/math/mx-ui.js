/* BoardPlus math tools: putting a tool on the board. Everything is written through the board's own commit / sink / history,
   so undo, redo and the live lesson treat a tool exactly like a pen stroke. */
(function (G) {
  'use strict';
  const MX = G.MX; MX.kinds = {};
  const say = (m, red) => { try { toast(m, red) } catch (e) { } }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  MX.cur = null;                    // { board, tool, who }
  MX.ctxFor = who => { try { return who === 't' ? { board: tBoard, tool: tTool, who } : { board: S.board, tool: S.tool, who } } catch (e) { return null } };
  MX.insert = function (obj, opts) {
    const c = MX.cur || MX.ctxFor(typeof ROLE !== 'undefined' && ROLE === 't' ? 't' : 's'); if (!c || !c.board || !c.board.map) { say('افتح حصة أولًا', true); return null }
    const o = Object.assign({ t: 'mx' }, obj), id = uid(), b = c.board;
    if (!o.c) { try { o.c = c.tool.get().c } catch (e) { } if (!o.c || /^#?(e0242f|ffffff)$/i.test(o.c)) o.c = '#15213a' }
    if (!o.w) o.w = 4;
    place(o, (opts && opts.at) || null, b); if (MX.liveKeep) MX.liveKeep(id); b.commit(id, o); return id;
  };
  MX.FRAME = { graph: [640, 480], nl: [1100, 170], ag: [420, 300], prot: [560, 315], sqr: [300, 300], sh: [380, 320] };
  MX.ROTATABLE = new Set(['ruler', 'sqr', 'prot', 'sh', 'ag', 'fr', 'tb', 'nl']); MX.UNIFORM = new Set(['prot', 'sqr', 'sh', 'ag', 'fr']);
  const sizeOf = MX.sizeOf = function (o) {
    const d = o.d || {};
    if (MX.SZ && MX.SZ[o.k]) return MX.SZ[o.k](d);
    if (o.k === 'fr') return d.kind === 'wall' ? [900, 500] : d.kind === 'bar' ? [620, 230] : d.kind === 'grid' ? [360, 420] : d.kind === 'set' ? [480, 380] : [320, 380];
    if (o.k === 'ruler') { const cm = d.cm || 15; return [Math.min(1500, cm * 60), 70] }
    if (o.k === 'prot') return d.full ? [440, 440] : [560, 315];
    if (o.k === 'sqr') return d.k === 'sq3060' ? [240, 416] : [330, 330];
    if (o.k === 'tb') return [clamp((d.c || 3) * 150, 200, 1200), clamp((d.r || 3) * 70, 70, 800)];
    if (o.k === 'sh') { const s = d.s || ''; return /^(cube|cuboid|cyl|cone|pyr|sph|tprism)$/.test(s) ? [400, 360] : /^(circ|semi|sector)$/.test(s) ? [340, 340] : [420, 360] }
    return MX.FRAME[o.k] || [400, 300];
  };
  const BIG = { geo: 1.45, clock: 1.3, prob: 1.6, ag: 1.35, sh: 1.3, fr: 1.2, ftab: 1.3, pv: 1.35, tb: 1.15, chart: 1.2, fmach: 1.15, hund: 1.2, ft: 1.15, venn: 1.2, bal: 1.2, graph: 1.2, uc: 1.25, tf: 1.1, area: 1.15, mani: 1, seg: 1.3, prot: 1.2, sqr: 1.1 };      // readable from the back of the class
  /* a new tool lands in the middle, or in the emptiest spot when the middle is taken */
  function place(o, at, board) {
    if (o.p && !at) return o; let w, h;
    if (o.k === 'fm' || o.k === 'vo') { const b = MX.box(Object.assign({}, o, { x: 0, y: 0 })); w = b[2] - b[0]; h = b[3] - b[1]; if (o.k === 'fm' && !String(o.s || '').trim()) { w = Math.max(w, 760); h = Math.max(h, 110) } } else { [w, h] = sizeOf(o); const z = Math.min((BIG[o.k] || 1) * (board.host.clientWidth < 600 ? 1.45 : 1), (H - 150) / h, (W - 40) / w); if (z > 1) { w *= z; h *= z; if (o.k === 'mani' && o.d.zm) o.d = Object.assign({}, o.d, { zm: Math.round(o.d.zm * z * 1000) / 1000 }) } }
    const lo = v => Math.max(8, v), fit = (x, y) => [w > W - 16 ? (W - w) / 2 : clamp(x - w / 2, 8, W - w - 8), h > H - 146 ? lo((H - 126 - h) / 2) : clamp(y - h / 2, 14, H - h - 132)]; let best = null;
    if (at) best = fit(at[0], at[1]);
    else {
      const B = []; try { const add = s => { const b = strokeBox(s); if (!b) return; if (o.k === 'fm' && s.k === 'fm') b[2] = Math.max(b[2], b[0] + 760); B.push(b) }; board.map.forEach(add); if (typeof S !== 'undefined' && S && S.board === board && S.tMap) S.tMap.forEach(add) /* a student's tool keeps clear of the teacher's writing too */ } catch (e) { }
      const G = 18, cost = (x, y) => B.reduce((s, b) => s + Math.max(0, Math.min(x + w, b[2] + G) - Math.max(x, b[0] - G)) * Math.max(0, Math.min(y + h, b[3] + G) - Math.max(y, b[1] - G)), 0); let c0 = Infinity;
      const c = fit(.5 * W, .45 * H), C = [c];                 // the middle first, then every spot on a grid: the emptiest one near the middle wins
      for (let y = 14; y <= H - h - 132 + 1; y += 30) for (let x = 8; x <= W - w - 8 + 1; x += 40) C.push(fit(x + w / 2, y + h / 2));
      C.forEach(p => { const k = cost(p[0], p[1]) + Math.hypot(p[0] - c[0], p[1] - c[1]) * 12; if (k < c0) { c0 = k; best = p } });
    }
    if (o.k === 'fm' || o.k === 'vo') { const b = MX.box(Object.assign({}, o, { x: 0, y: 0 })); o.x = Math.round(best[0] - b[0]); o.y = Math.round(best[1] - b[1] + (o.k === 'fm' && !String(o.s || '').trim() ? Math.max(0, (h - (b[3] - b[1])) / 2) : 0)) } else o.p = [best[0], best[1], best[0] + w, best[1] + h].map(Math.round);
    return o;
  }
  MX.place = place;
  MX.reg = (kind, label) => { MX.kinds[kind] = { label } };
})(window);

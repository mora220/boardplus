/* BoardPlus: smooth movement for math objects.
   LIFT  — while one object moves, everything drawn before it and after it on that layer is kept as two pictures; each
           frame is then: picture, object, picture. The board's strokes are not repainted, and ink over a tool stays put.
   TWEEN — an object changed by someone else glides from its old state to the new one. */
(function (G) {
  'use strict';
  const MX = G.MX; if (!MX || MX.lift) return;
  const LIFT = G.MXLIFT = new Map();                  // stroke map -> lift
  const hidden = id => G.MXHIDE && G.MXHIDE.size && G.MXHIDE.has(id);          // the picked-up tool (mx-hand.js) shows itself
  function make(map, id) {
    let snap = null, w = 0, h = 0, k0 = 0; const A = document.createElement('canvas'), B = document.createElement('canvas');
    const L = {
      id, cur: null, n: 0,
      paint(ctx, m, k) {
        const cv = ctx.canvas; if (!cv.classList.contains('lyr') || !m.has(id)) return false;      // thumbnails and exports draw the normal way
        const ok = snap && w === cv.width && h === cv.height && k0 === k && snap.size === m.size && [...m].every(([i, o]) => i === id || snap.get(i) === o);
        if (!ok) {
          w = A.width = B.width = cv.width; h = A.height = B.height = cv.height; k0 = k; snap = new Map(m); L.over = false; const a = A.getContext('2d'), b = B.getContext('2d');
          [...m.keys()].sort().forEach(i => { if (i === id || hidden(i)) return; if (i > id) { L.over = true; drawStroke(b, m.get(i), k) } else drawStroke(a, m.get(i), k) });
        }
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(A, 0, 0); ctx.restore();
        if (!hidden(id)) MX.drawNow(ctx, L.cur ? L.cur() || m.get(id) : m.get(id), k);
        if (L.over) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(B, 0, 0); ctx.restore() }
        return true;
      }
    };
    return L;
  }
  MX.lift = (map, id) => { const l = LIFT.get(map); if (l && l.id === id) { l.cur = null; return l } const n = make(map, id); LIFT.set(map, n); return n };
  MX.drop = (map, id) => { const l = LIFT.get(map); if (l && (id == null || l.id === id)) LIFT.delete(map) };

  /* ---------- gliding ---------- */
  const mix = (a, b, t) => a + (b - a) * t, turn = (a, b, t, full) => a + ((((b - a) % full) + full * 1.5) % full - full / 2) * t;
  const num = v => typeof v === 'number' && isFinite(v), r1 = v => Math.round(v * 10) / 10;
  const list = (a, b, t) => Array.isArray(a) && Array.isArray(b) && a.length === b.length ? b.map((v, i) => Array.isArray(v) ? list(a[i], v, t) : num(v) && num(a[i]) ? mix(a[i], v, t) : v) : b;
  function between(o, v, t) {
    const n = Object.assign({}, v), a = o.d || {}, b = v.d || {}, d = n.d = Object.assign({}, b);
    if (o.p && v.p) n.p = list(o.p, v.p, t);
    if (num(o.x) && num(v.x)) { n.x = mix(o.x, v.x, t); n.y = mix(o.y, v.y, t) }
    if (o.a != null || v.a != null) n.a = turn(o.a || 0, v.a || 0, t, 360);
    if (a.cv && b.cv) d.cv = list(a.cv, b.cv, t);
    if (a.r3 && b.r3) d.r3 = { x: mix(a.r3.x, b.r3.x, t), y: turn(a.r3.y, b.r3.y, t, 360) };
    if (num(a.at) && num(b.at)) d.at = turn(a.at, b.at, t, 360);
    if (num(+a.deg) && num(+b.deg) && b.deg != null && a.deg != null && !b.fns) d.deg = Math.round(v.k === 'uc' ? turn(+a.deg, +b.deg, t, 360) : mix(+a.deg, +b.deg, t));
    if (num(a.ang) && num(b.ang)) d.ang = Math.round(mix(a.ang, b.ang, t));
    if (a.par && b.par) { d.par = Object.assign({}, b.par); for (const q in b.par) if (num(a.par[q]) && num(b.par[q])) d.par[q] = r1(mix(a.par[q], b.par[q], t)) }
    if (v.k === 'clock' && num(b.m) && num(a.m)) { const T = q => (q.h % 12) * 60 + q.m, m = Math.round(turn(T(a), T(b), t, 720) + 720) % 720; d.h = Math.floor(m / 60) || 12; d.m = m % 60 }
    if (v.k === 'mani' && b.set !== 'cp' && Array.isArray(a.items) && Array.isArray(b.items) && a.items.length === b.items.length) {
      const same = b.items.every((q, i) => a.items[i].t === q.t), moved = !same && b.items.length && b.items.length === a.items.length;
      if (same) d.items = b.items.map((q, i) => { const p = a.items[i]; return Object.assign({}, q, { x: mix(p.x, q.x, t), y: mix(p.y, q.y, t), a: turn(p.a || 0, q.a || 0, t, 360) }) });
      else if (moved) d.items = b.items;
    }
    if (v.k === 'geo' && Array.isArray(a.ob) && Array.isArray(b.ob) && a.ob.length === b.ob.length) d.ob = b.ob.map((q, i) => num(q.x) && num(a.ob[i].x) ? Object.assign({}, q, { x: mix(a.ob[i].x, q.x, t), y: mix(a.ob[i].y, q.y, t) }) : num(q.u) && num(a.ob[i].u) && Math.abs(q.u - a.ob[i].u) < 3 ? Object.assign({}, q, { u: mix(a.ob[i].u, q.u, t) }) : q);
    return n;
  }
  const RUN = new Map();                              // map -> { id, from, to, t0, ms }
  MX.tween = function (map, id, old, v, draw) {
    if (old.k !== v.k || document.hidden) return false;
    const now = performance.now(); let R = RUN.get(map), from = old;
    if (R && R.id === id) from = R.now(now); else if (R) { RUN.delete(map); MX.drop(map, R.id) }
    const ms = R && R.id === id ? Math.max(90, Math.min(260, (now - R.t0) * 1.15)) : 130;           // as long as the gap between two updates
    const N = { id, t0: now, ms, now: t => { const u = Math.min(1, (t - now) / ms); try { return u >= 1 ? v : between(from, v, u) } catch (e) { return v } } };
    if (draw() === false) { RUN.delete(map); return false }
    RUN.set(map, N); const L = MX.lift(map, id); L.cur = () => N.now(performance.now());
    const step = () => {
      if (RUN.get(map) !== N) return; const u = (performance.now() - now) / ms;
      if (u > 1) { L.cur = null; if (u > 4) { RUN.delete(map); MX.drop(map, id); draw(); return } if (!N.end) { N.end = 1; draw() } setTimeout(step, 60); return }     // stay lifted a moment: the next update is usually near
      if (draw() === false) { RUN.delete(map); MX.drop(map, id); return } requestAnimationFrame(step);
    };
    requestAnimationFrame(step); return true;
  };
  MX.between = between;
})(window);

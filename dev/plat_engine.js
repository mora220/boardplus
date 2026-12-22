/* ======================= platform race engine (سباق المنصّات) — 2D canvas, all art drawn here (original) ======================= */
// Two lanes (one per team) on the same course: grass hills → desert dunes → night city, ending at the trophy gate.
// The team's hero runs to the point its answers reached and jumps on its own over pits, beetles, crates, springs and steps.
// opts: lite (student: one lane, opts.team), snd(kind), names (show who answered), onFinish(team)
function platEngine(root, sq, opts) {
  const o = opts || {}, lite = !!o.lite, LANES = lite ? [o.team || 'r'] : ['r', 'b'];
  const COL = { r: { c: '#16a34a', d: '#0d6b30', l: '#86efac', n: 'الأخضر' }, b: { c: '#8b3fd9', d: '#5b1f99', l: '#d8b4fe', n: 'البنفسجي' } };
  const cv = document.createElement('canvas'); cv.className = 'pf-cv'; root.prepend(cv);
  const ctx = cv.getContext('2d');
  let seed = 7; for (const ch of String(sq.id || 'pf')) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 };
  const n = Math.max(1, +sq.n || 1), CL = Math.round(46 + n * 11), START = 3, FIN = CL - 9;
  /* ---------------- the course ---------------- */
  const segs = [], arcs = [], feats = [], stars = [], deco = [];
  let x = 11, gh = 0, s0 = -40;
  const seg = (a, b, h) => segs.push({ a, b, h });
  const BAG = ['stars', 'pit', 'enemy', 'crate', 'step', 'enemy', 'arc', 'pit', 'spring', 'crate', 'enemy', 'step', 'stars', 'pit'];
  let bi = Math.floor(rnd() * BAG.length);
  while (x < FIN - 12) {
    const t = BAG[bi++ % BAG.length], gap = 4.5 + rnd() * 3;
    if (t === 'pit') {
      const w = 2 + Math.floor(rnd() * 2); seg(s0, x, gh); arcs.push({ a: x - 1.3, b: x + w + 1.3, ya: gh, yb: gh, h: 1.9 + w * .3 }); s0 = x + w; feats.push({ k: 'pit', x, w });
      x += w + 1.3 + gap;
    } else if (t === 'enemy') {
      const ex = x + 2.5; feats.push({ k: 'en', x: ex, y: gh, ph: rnd() * 6 }); arcs.push({ a: x, b: ex, ya: gh, yb: gh, h: 2.3 }); arcs.push({ a: ex, b: ex + 2.4, ya: gh, yb: gh, h: 1.6 });
      x = ex + 2.4 + gap;
    } else if (t === 'crate') {
      const cx = x + 2; feats.push({ k: 'cr', x: cx, y: gh + 3.45 }); arcs.push({ a: cx - 1.9, b: cx + 1.9, ya: gh, yb: gh, h: 2.0 });
      x = cx + 1.9 + gap;
    } else if (t === 'step' && gh < 1.5) {
      const dh = gh >= .5 ? 1 : 1 + Math.floor(rnd() * 2), xu = x + 1.6, L = 8 + rnd() * 4;
      seg(s0, xu, gh); arcs.push({ a: xu - 1.6, b: xu + .9, ya: gh, yb: gh + dh, h: 1.1 + dh * .4 }); gh += dh; s0 = xu;
      for (let k = 0; k < 3; k++) stars.push(xu + 3 + k * 1.1);
      if (rnd() < .5) feats.push({ k: 'plat', x: xu + 2, w: 3, y: gh + 3.6 });
      const xd = xu + L; seg(s0, xd, gh); arcs.push({ a: xd - .4, b: xd + 1.5, ya: gh, yb: gh - dh, h: .75 }); gh -= dh; s0 = xd;
      x = xd + 1.5 + gap;
    } else if (t === 'spring') {
      const xw = x + 3.4; feats.push({ k: 'sp', x: xw - 2.1, y: gh }); feats.push({ k: 'wall', x: xw, w: 1.3, y: gh, h: 3 });
      arcs.push({ a: xw - 2.1, b: xw + 3.6, ya: gh, yb: gh, h: 4.9, spring: 1 });
      for (let k = 0; k < 3; k++) stars.push(xw - .6 + k * 1.3);
      x = xw + 3.6 + gap;
    } else if (t === 'arc') {
      arcs.push({ a: x, b: x + 4.6, ya: gh, yb: gh, h: 2.6 }); for (let k = 0; k < 5; k++) stars.push(x + .7 + k * .8);
      x += 4.6 + gap;
    } else {
      for (let k = 0; k < 4; k++) stars.push(x + 1 + k * 1.1); if (rnd() < .6) feats.push({ k: 'plat', x: x + .5, w: 3.5, y: gh + 3.8 });
      x += 5.5 + gap;
    }
  }
  seg(s0, CL + 60, gh);
  arcs.sort((p, q) => p.a - q.a);
  const ground = X => { for (const g of segs) if (X >= g.a && X <= g.b) return g.h; return null };
  const arcAt = X => { for (const a of arcs) { if (X < a.a) return null; if (X <= a.b) return a } return null };
  const path = X => { const a = arcAt(X); if (a) { const u = (X - a.a) / (a.b - a.a); return a.ya + (a.yb - a.ya) * u + a.h * 4 * u * (1 - u) } const g = ground(X); return g == null ? 0 : g };
  const starY = stars.map(sx => path(sx) + .85);
  const cps = [.25, .5, .75].map(f => { let cx = START + (FIN - START) * f; for (let k = 0; k < 30 && (ground(cx) == null || arcAt(cx)); k++) cx += .7; return cx });
  // scenery (seeded): bushes/palms/lamps on the ground, clouds and far shapes
  for (let X = 0; X < CL + 30; X += 2.4 + rnd() * 3.5) { const g = ground(X); if (g != null && !feats.some(f => Math.abs(f.x - X) < 1.6)) deco.push({ x: X, y: g, k: Math.floor(rnd() * 3), s: .8 + rnd() * .5 }) }
  const clouds = Array.from({ length: Math.ceil(CL / 7) }, (_, i) => ({ x: i * 7 + rnd() * 5, y: 4.3 + rnd() * 1.6, s: .7 + rnd() * .8 }));
  /* ---------------- zones: day hills → desert sunset → night city ---------------- */
  const ZS = [
    { sk: ['#5db7f5', '#cdeeff'], far: '#8fd0a0', mid: '#5fb873', top: '#4cc24a', top2: '#2f9a34', dirt: '#9b6a3c', dirt2: '#7d532d' },
    { sk: ['#ff9f5a', '#ffe3a6'], far: '#f3c27a', mid: '#e2a75a', top: '#f6d38a', top2: '#e0b261', dirt: '#d39a55', dirt2: '#b37d3d' },
    { sk: ['#1d2257', '#5b4fa8'], far: '#2b2e6e', mid: '#3a3a86', top: '#7b8bb8', top2: '#5a6a9a', dirt: '#4a4f7a', dirt2: '#383c63' }
  ];
  const hx = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})` };
  const zoneAt = X => { const f = Math.max(0, Math.min(1, X / FIN)) * 3 - .5, i = Math.max(0, Math.min(1, Math.floor(f))), t = Math.max(0, Math.min(1, (f - i - .7) / .6)); return f < .5 ? { a: 0, b: 0, t: 0 } : { a: Math.min(2, i), b: Math.min(2, i + 1), t: i >= 2 ? 0 : t } };
  const zc = (X, k) => { const z = zoneAt(X); return z.t ? mix(ZS[z.a][k], ZS[z.b][k], z.t) : ZS[z.a][k] };
  const zIdx = X => { const z = zoneAt(X); return z.t > .5 ? z.b : z.a };
  /* ---------------- teams ---------------- */
  const L = {}; for (const t of LANES) L[t] = { x: START, tx: START, ph: 0, dash: 0, trip: 0, stars: 0, pops: [], parts: [], cam: START - 5, camY: 0, gy: 0, en: new Set(), crt: {}, st: new Set(), cp: 0, sz: 1, fin: 0, cel: 0, air: false, spr: {}, last: 0 };
  if (o.man && L[o.man]) Object.assign(L[o.man], { man: 1, y: ground(START) || 0, vy: 0, og: true, safe: START, offT: 0 });   // free play: this hero is driven by the player (run + jump)
  const VT = lite ? 6.3 : 6.4;
  let win = null, finT = 0, raf = 0, stopped = false, W = 0, H = 0, dpr = 1, last = performance.now(), Lp = Math.max(3, n * .85);
  const sndT = {}; const snd = (k, gapMs) => { const t = performance.now(); if (t - (sndT[k] || 0) < (gapMs || 90)) return; sndT[k] = t; try { o.snd && o.snd(k) } catch (e) {} };
  function part(T, X, Y, c, k, nn) { for (let i = 0; i < (nn || 8); i++) T.parts.push({ x: X, y: Y, vx: (Math.random() - .5) * (k === 'conf' ? 9 : 5), vy: Math.random() * (k === 'conf' ? 9 : 5) + 1, c: Array.isArray(c) ? c[i % c.length] : c, l: 1, k: k || 'spark', r: Math.random() * 6 }) }
  /* ---------------- drawing helpers ---------------- */
  function rr(X, Y, w, h, r) { ctx.beginPath(); ctx.moveTo(X + r, Y); ctx.arcTo(X + w, Y, X + w, Y + h, r); ctx.arcTo(X + w, Y + h, X, Y + h, r); ctx.arcTo(X, Y + h, X, Y, r); ctx.arcTo(X, Y, X + w, Y, r); ctx.closePath() }
  function star5(cx, cy, R, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .45 : R, a = rot + i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) } ctx.closePath() }
  function limb(x1, y1, x2, y2, w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }
  // the hero: an original kid runner with a cape; team r wears flight goggles and spiky hair, team b a round space helmet
  function hero(t, px, py, s, ph, air, sc, st, vi) {
    const C = COL[t], k = s * sc, SK = ['#f2c49b', '#d9a77a', '#b97d4f', '#f6d5b5', '#c98f62'][(vi || 0) % 5], HR = ['#2a1a12', '#4a2c17', '#111', '#6b3e1e', '#3a2416'][(vi || 0) % 5], sw = Math.sin(ph), cw = Math.cos(ph);
    ctx.save(); ctx.translate(px, py);
    if (st && st.trip > 0) ctx.rotate(Math.sin(st.trip * 20) * .15);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 0, k * .42, k * .09, 0, 0, 7); ctx.fill();
    const hip = -k * .62, sh = -k * 1.08;
    // cape
    ctx.fillStyle = C.d; ctx.beginPath(); ctx.moveTo(-k * .08, sh); const wv = Math.sin(performance.now() / 120 + ph) * k * .08;
    ctx.quadraticCurveTo(-k * .55, sh + k * .2 + wv, -k * (air ? .75 : .6), hip + k * .12 + wv); ctx.lineTo(-k * .25, hip + k * .02); ctx.closePath(); ctx.fill();
    // legs
    const lg = air ? [[.32, -.1], [-.2, .12]] : [[sw * .42, -Math.max(0, -cw) * .12], [-sw * .42, -Math.max(0, cw) * .12]];
    lg.forEach(([dx, dy], i) => { const fx = dx * k, fy = (dy - .02) * k; limb(i ? -k * .06 : k * .06, hip, fx, fy - k * .08, k * .17, i ? '#273049' : '#323c5c');
      ctx.fillStyle = '#fff'; rr(fx - k * .1, fy - k * .14, k * .27, k * .14, k * .06); ctx.fill(); ctx.fillStyle = C.c; ctx.fillRect(fx - k * .02, fy - k * .12, k * .1, k * .04) });
    // back arm
    limb(-k * .05, sh + k * .08, -k * .05 - (air ? -k * .25 : sw * k * .3), sh + k * .4, k * .14, SK);
    // body
    const bg = ctx.createLinearGradient(0, sh, 0, hip); bg.addColorStop(0, C.c); bg.addColorStop(1, C.d);
    ctx.fillStyle = bg; rr(-k * .26, sh - k * .03, k * .52, hip - sh + k * .12, k * .17); ctx.fill();
    ctx.fillStyle = '#fff'; star5(0, sh + k * .22, k * .1, 0); ctx.fill();
    ctx.fillStyle = '#2b2f45'; ctx.fillRect(-k * .26, hip - k * .01, k * .52, k * .08);
    // head
    const hy = sh - k * .31; ctx.fillStyle = SK; ctx.beginPath(); ctx.arc(k * .03, hy, k * .31, 0, 7); ctx.fill();
    if (t === 'r') {
      ctx.fillStyle = HR; ctx.beginPath(); ctx.moveTo(-k * .26, hy - k * .02); for (let i = 0; i < 6; i++) ctx.lineTo(-k * .26 + i * k * .1 + k * .05, hy - k * (i % 2 ? .3 : .44)); ctx.lineTo(k * .3, hy - k * .08); ctx.quadraticCurveTo(k * .05, hy - k * .2, -k * .26, hy - k * .02); ctx.fill();
      ctx.fillStyle = C.c; ctx.fillRect(-k * .26, hy - k * .15, k * .56, k * .07); ctx.fillStyle = '#bff3ff'; ctx.strokeStyle = '#1d4d2f'; ctx.lineWidth = k * .03;
      ctx.beginPath(); ctx.arc(k * .12, hy - k * .13, k * .07, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(-k * .04, hy - k * .13, k * .07, 0, 7); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(230,240,255,.95)'; ctx.strokeStyle = C.c; ctx.lineWidth = k * .06; ctx.beginPath(); ctx.arc(k * .03, hy - k * .02, k * .36, Math.PI * .95, Math.PI * 2.05); ctx.stroke();
      ctx.fillStyle = C.l; ctx.beginPath(); ctx.arc(k * .03, hy - k * .38, k * .07, 0, 7); ctx.fill(); ctx.strokeStyle = C.d; ctx.lineWidth = k * .03; ctx.beginPath(); ctx.moveTo(k * .03, hy - k * .38); ctx.lineTo(k * .03, hy - k * .31); ctx.stroke();
      ctx.fillStyle = HR; ctx.beginPath(); ctx.arc(k * .0, hy - k * .1, k * .26, Math.PI, Math.PI * 1.9); ctx.fill();
    }
    // face
    const blink = (performance.now() / 1000 + ph * .1) % 3.2 < .12;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(k * .17, hy + k * .01, k * .07, blink ? k * .01 : k * .08, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b1f33'; if (!blink) { ctx.beginPath(); ctx.arc(k * .19, hy + k * .02, k * .035, 0, 7); ctx.fill() }
    ctx.strokeStyle = '#7a3a22'; ctx.lineWidth = k * .035; ctx.beginPath(); st && st.trip > 0 ? ctx.arc(k * .16, hy + k * .17, k * .05, Math.PI * 1.1, Math.PI * 1.9) : ctx.arc(k * .14, hy + k * .1, k * .08, .2, 1.4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,120,.35)'; ctx.beginPath(); ctx.arc(k * .08, hy + k * .1, k * .05, 0, 7); ctx.fill();
    // front arm
    const ax = air ? k * .28 : sw * -k * .3; limb(k * .05, sh + k * .08, k * .05 + ax, sh + (air ? -k * .25 : k * .38), k * .14, SK);
    ctx.restore();
  }
  // «شوكي»: an original spiky shell beetle
  function beetle(px, py, s, ph, sq2) {
    ctx.save(); ctx.translate(px, py); const k = s, sqz = sq2 || 0;
    ctx.scale(1 + sqz * .5, 1 - sqz * .72);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 0, k * .5, k * .08, 0, 0, 7); ctx.fill();
    const st = Math.sin(ph * 2) * k * .06; ctx.fillStyle = '#3b2a1e'; [-.25, 0, .25].forEach(dx => { ctx.beginPath(); ctx.ellipse(dx * k + st, -k * .05, k * .08, k * .06, 0, 0, 7); ctx.fill() });
    const g = ctx.createRadialGradient(-k * .1, -k * .5, k * .05, 0, -k * .3, k * .55); g.addColorStop(0, '#ffb15c'); g.addColorStop(1, '#b4501c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -k * .28, k * .48, k * .34, 0, Math.PI, 0); ctx.lineTo(k * .48, -k * .1); ctx.lineTo(-k * .48, -k * .1); ctx.fill();
    ctx.fillStyle = '#fff3d6'; [-.3, -.1, .1, .3].forEach((dx, i) => { ctx.beginPath(); const bx = dx * k, by = -k * (.5 + (i % 2 ? .08 : 0)) - Math.cos(dx * 3) * k * .05; ctx.moveTo(bx - k * .07, by + k * .1); ctx.lineTo(bx, by - k * .12); ctx.lineTo(bx + k * .07, by + k * .1); ctx.fill() });
    ctx.fillStyle = '#ffe6c2'; ctx.fillRect(-k * .48, -k * .16, k * .96, k * .08);
    if (sqz > .5) { ctx.fillStyle = '#fff'; ctx.font = `900 ${k * .5}px sans-serif`; ctx.fillText('✦', -k * .1, -k * .1) }
    else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(k * .17, -k * .22, k * .09, k * .1, 0, 0, 7); ctx.ellipse(-k * .05, -k * .22, k * .09, k * .1, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#1b1f33'; ctx.beginPath(); ctx.arc(k * .14, -k * .2, k * .04, 0, 7); ctx.arc(-k * .08, -k * .2, k * .04, 0, 7); ctx.fill();
      ctx.strokeStyle = '#1b1f33'; ctx.lineWidth = k * .04; ctx.beginPath(); ctx.moveTo(-k * .14, -k * .34); ctx.lineTo(k * .0, -k * .3); ctx.moveTo(k * .26, -k * .34); ctx.lineTo(k * .1, -k * .3); ctx.stroke() }
    ctx.restore();
  }
  function crate(px, py, s, used, bump) {
    ctx.save(); ctx.translate(px, py - bump * s * .35); const k = s * .92;
    ctx.fillStyle = used ? '#8a7a66' : '#c98a3e'; rr(-k / 2, -k, k, k, k * .1); ctx.fill();
    ctx.strokeStyle = used ? '#5d5143' : '#7c4b17'; ctx.lineWidth = k * .07; rr(-k / 2 + k * .05, -k + k * .05, k * .9, k * .9, k * .08); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-k * .42, -k * .92); ctx.lineTo(k * .42, -k * .08); ctx.stroke();
    if (!used) { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#a5560e'; ctx.lineWidth = k * .05; star5(0, -k * .5, k * .26, 0); ctx.fill(); ctx.stroke() }
    ctx.restore();
  }
  function starIcon(px, py, s, t) { const sx = Math.abs(Math.cos(t * 3)); ctx.save(); ctx.translate(px, py); ctx.scale(.35 + sx * .65, 1); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#d98a00'; ctx.lineWidth = s * .05; star5(0, 0, s * .3, 0); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(-s * .07, -s * .09, s * .05, 0, 7); ctx.fill(); ctx.restore() }
  /* ---------------- one lane ---------------- */
  function lane(t, top, lh, now) {
    const T = L[t], s = lh / VT, vw = W / s, base = top + lh - 1.25 * s + T.camY * s;
    const sx = X => (X - T.cam) * s, sy = Y => base - Y * s, x0 = T.cam - 2, x1 = T.cam + vw + 2;
    ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, lh); ctx.clip();
    const mid = T.cam + vw / 2;
    const z = zoneAt(mid), skA = z.t ? mix(ZS[z.a].sk[0], ZS[z.b].sk[0], z.t) : ZS[z.a].sk[0], skB = z.t ? mix(ZS[z.a].sk[1], ZS[z.b].sk[1], z.t) : ZS[z.a].sk[1];
    const sk2 = ctx.createLinearGradient(0, top, 0, top + lh); sk2.addColorStop(0, skA); sk2.addColorStop(1, skB); ctx.fillStyle = sk2; ctx.fillRect(0, top, W, lh);
    const zi = zIdx(mid);
    // sun / moon and night stars
    if (zi === 2) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { const px = ((i * 137.5 - T.cam * s * .05) % W + W) % W, py = top + ((i * 53) % (lh * .55)); ctx.fillRect(px, py, 2, 2) } ctx.fillStyle = '#fff5cf'; ctx.beginPath(); ctx.arc(W * .82, top + lh * .2, s * .7, 0, 7); ctx.fill(); ctx.fillStyle = skA; ctx.beginPath(); ctx.arc(W * .82 + s * .3, top + lh * .17, s * .6, 0, 7); ctx.fill() }
    else { ctx.fillStyle = zi === 1 ? 'rgba(255,240,180,.95)' : 'rgba(255,250,210,.95)'; ctx.beginPath(); ctx.arc(W * .8, top + lh * (zi === 1 ? .34 : .2), s * (zi === 1 ? 1.1 : .8), 0, 7); ctx.fill() }
    // far layer
    ctx.fillStyle = zc(mid, 'far'); ctx.beginPath(); ctx.moveTo(0, top + lh);
    for (let px = 0; px <= W + 10; px += 10) { const wx = T.cam * .25 + px / s; const y = zi === 2 ? 3.2 + (Math.floor(wx * .9) % 3) * .9 + ((Math.floor(wx * 1.7) % 2) ? .6 : 0) : 3 + Math.sin(wx * .35) * .9 + Math.sin(wx * .11) * .7; ctx.lineTo(px, sy(y + 1)) }
    ctx.lineTo(W, top + lh); ctx.fill();
    if (zi === 2) { ctx.fillStyle = 'rgba(255,214,120,.55)'; for (let px = 0; px < W; px += 14) { const wx = Math.floor((T.cam * .25 + px / s) * 4); if ((wx * 7) % 5 === 0) ctx.fillRect(px, sy(2.4 + (wx % 3) * .5), 4, 5) } }
    // clouds
    for (const c of clouds) { const px = (c.x - T.cam * .45) * s; if (px < -4 * s || px > W + 4 * s) continue; const py = sy(c.y); ctx.fillStyle = zi === 2 ? 'rgba(160,170,230,.25)' : 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(px, py, s * .6 * c.s, 0, 7); ctx.arc(px + s * .6 * c.s, py - s * .25 * c.s, s * .7 * c.s, 0, 7); ctx.arc(px + s * 1.2 * c.s, py, s * .5 * c.s, 0, 7); ctx.fill() }
    // mid hills
    ctx.fillStyle = zc(mid, 'mid'); ctx.beginPath(); ctx.moveTo(0, top + lh);
    for (let px = 0; px <= W + 10; px += 8) { const wx = T.cam * .55 + px / s; ctx.lineTo(px, sy(1.2 + Math.max(0, Math.sin(wx * .5)) * 1.6 + Math.sin(wx * .17) * .4)) }
    ctx.lineTo(W, top + lh); ctx.fill();
    // scenery on the ground
    for (const d of deco) { if (d.x < x0 || d.x > x1) continue; const px = sx(d.x), py = sy(d.y), zz = zIdx(d.x), k = s * d.s;
      if (zz === 0) { if (d.k === 2) { ctx.fillStyle = '#7a4a24'; ctx.fillRect(px - k * .08, py - k * 1.3, k * .16, k * 1.3); ctx.fillStyle = '#2f9a34'; ctx.beginPath(); ctx.arc(px, py - k * 1.5, k * .55, 0, 7); ctx.arc(px - k * .35, py - k * 1.2, k * .4, 0, 7); ctx.arc(px + k * .35, py - k * 1.2, k * .4, 0, 7); ctx.fill() } else { ctx.fillStyle = '#3fb046'; ctx.beginPath(); ctx.arc(px, py - k * .2, k * .35, Math.PI, 0); ctx.arc(px + k * .4, py - k * .15, k * .28, Math.PI, 0); ctx.fill(); if (d.k) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px + k * .1, py - k * .35, k * .06, 0, 7); ctx.fill() } } }
      else if (zz === 1) { if (d.k === 2) { ctx.strokeStyle = '#8a5a2c'; ctx.lineWidth = k * .14; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + k * .2, py - k, px + k * .1, py - k * 1.9); ctx.stroke(); ctx.fillStyle = '#3f9a3a'; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .6; ctx.beginPath(); ctx.ellipse(px + k * .1 + Math.cos(a) * k * .45, py - k * 1.9 + Math.sin(a) * k * .25 + k * .1, k * .5, k * .1, a, 0, 7); ctx.fill() } } else { ctx.fillStyle = '#4f9a48'; rr(px - k * .1, py - k * .8, k * .2, k * .8, k * .1); ctx.fill(); if (d.k) { rr(px - k * .35, py - k * .55, k * .15, k * .3, k * .07); ctx.fill() } } }
      else { ctx.fillStyle = '#2c3060'; ctx.fillRect(px - k * .05, py - k * 1.5, k * .1, k * 1.5); ctx.fillStyle = '#ffe28a'; ctx.beginPath(); ctx.arc(px, py - k * 1.55, k * .14, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,226,138,.18)'; ctx.beginPath(); ctx.arc(px, py - k * 1.55, k * .55, 0, 7); ctx.fill() } }
    // pits: a dark drop between the ground pieces
    for (const f of feats) { if (f.k !== 'pit' || f.x + f.w < x0 || f.x > x1) continue; const X0 = sx(f.x), X1 = sx(f.x + f.w), Y = sy(ground(f.x - .1) || 0) + s * .2, pg = ctx.createLinearGradient(0, Y, 0, top + lh); pg.addColorStop(0, 'rgba(30,20,40,.55)'); pg.addColorStop(1, 'rgba(10,6,20,.95)'); ctx.fillStyle = pg; ctx.fillRect(X0, Y, X1 - X0, top + lh - Y) }
    // ground
    for (const g of segs) { if (g.b < x0 || g.a > x1) continue; const a = Math.max(g.a, x0), b = Math.min(g.b, x1), X0 = sx(a), X1 = sx(b), Y = sy(g.h);
      const dg = ctx.createLinearGradient(0, Y, 0, top + lh); dg.addColorStop(0, zc(a + 2, 'dirt')); dg.addColorStop(1, zc(a + 2, 'dirt2')); ctx.fillStyle = dg; ctx.fillRect(X0, Y, X1 - X0, top + lh - Y);
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; for (let r = 1; Y + r * s * .5 < top + lh; r++) { ctx.beginPath(); ctx.moveTo(X0, Y + r * s * .5); ctx.lineTo(X1, Y + r * s * .5); ctx.stroke(); for (let c = Math.ceil(a) + (r % 2) * .5; c < b; c += 1) { ctx.beginPath(); ctx.moveTo(sx(c), Y + (r - 1) * s * .5 + s * .1); ctx.lineTo(sx(c), Y + r * s * .5); ctx.stroke() } }
      ctx.fillStyle = zc(a + 2, 'top'); ctx.fillRect(X0, Y - s * .12, X1 - X0, s * .32); ctx.fillStyle = zc(a + 2, 'top2'); ctx.fillRect(X0, Y + s * .16, X1 - X0, s * .07);
      if (g.a > x0) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(X0, Y, s * .12, top + lh - Y) } if (g.b < x1) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(X1 - s * .12, Y, s * .12, top + lh - Y) } }
    // features
    for (const f of feats) { if (f.x + (f.w || 1) < x0 || f.x - 1 > x1) continue;
      if (f.k === 'plat') { const X0 = sx(f.x), Y = sy(f.y); ctx.fillStyle = zc(f.x, 'dirt'); rr(X0, Y, f.w * s, s * .55, s * .2); ctx.fill(); ctx.fillStyle = zc(f.x, 'top'); rr(X0, Y - s * .08, f.w * s, s * .24, s * .1); ctx.fill() }
      else if (f.k === 'wall') { const X0 = sx(f.x) - f.w * s / 2, Y = sy(f.y + f.h); ctx.fillStyle = zIdx(f.x) === 1 ? '#c98f4c' : zIdx(f.x) === 2 ? '#5a5f92' : '#8b8f98'; ctx.fillRect(X0, Y, f.w * s, f.h * s); ctx.strokeStyle = 'rgba(0,0,0,.2)'; ctx.lineWidth = 2; for (let r = 0; r < f.h * 2; r++) { ctx.beginPath(); ctx.moveTo(X0, Y + r * s * .5); ctx.lineTo(X0 + f.w * s, Y + r * s * .5); ctx.stroke() } ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(X0, Y, f.w * s, s * .12) }
      else if (f.k === 'sp') { const used = T.spr[f.x], c = used ? Math.max(0, 1 - (now - used) / 300) : 0, X0 = sx(f.x), Y = sy(f.y); ctx.strokeStyle = '#555c6e'; ctx.lineWidth = s * .08; ctx.beginPath(); for (let i = 0; i <= 4; i++) ctx.lineTo(X0 + (i % 2 ? s * .25 : -s * .25), Y - i * s * (.13 - c * .08)); ctx.stroke(); ctx.fillStyle = '#ffcc33'; rr(X0 - s * .45, Y - s * (.62 - c * .32), s * .9, s * .16, s * .08); ctx.fill() }
      else if (f.k === 'cr') { const h = T.crt[f.x], b = h ? Math.max(0, 1 - (now - h) / 250) : 0; crate(sx(f.x), sy(f.y), s, !!h, b * Math.sin(b * 3)) }
      else if (f.k === 'en') { const dead = T.en.has(f.x), dt = dead ? (now - dead_t(T, f.x)) / 1000 : 0; if (dead && dt > 1.2) continue; const near = Math.abs(T.x - f.x) < 4, off = dead || near ? 0 : Math.sin(now / 700 + f.ph) * .7;
        ctx.globalAlpha = dead ? Math.max(0, 1 - dt / 1.2) : 1; beetle(sx(f.x + off), sy(f.y), s * .95, now / 150 + f.ph, dead ? 1 : 0); ctx.globalAlpha = 1 }
    }
    // stars
    stars.forEach((X, i) => { if (X < x0 || X > x1 || T.st.has(i)) return; starIcon(sx(X), sy(starY[i]), s, now / 1000 + i * .3) });
    // checkpoints
    cps.forEach((X, i) => { if (X < x0 || X > x1) return; const px = sx(X), py = sy(ground(X) || 0), up = T.cp > i; ctx.fillStyle = '#e9ecf3'; ctx.fillRect(px - s * .04, py - s * 2.3, s * .08, s * 2.3); ctx.fillStyle = up ? COL[t].c : '#b8bfcf'; ctx.beginPath(); const wv = Math.sin(now / 200) * s * .06; ctx.moveTo(px + s * .04, py - s * 2.3); ctx.lineTo(px + s * .9, py - s * 2.05 + wv); ctx.lineTo(px + s * .04, py - s * 1.75); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `800 ${s * .3}px sans-serif`; ctx.fillText(`${(i + 1) * 25}%`, px + s * .12, py - s * 1.95) });
    // the trophy gate
    if (FIN + 4 > x0 && FIN - 4 < x1) { const px = sx(FIN), py = sy(ground(FIN) || 0); ctx.fillStyle = '#e8e2d0'; ctx.strokeStyle = '#a89a72'; ctx.lineWidth = s * .06;
      [-1.6, 1.6].forEach(dx => { ctx.fillRect(px + dx * s - s * .35, py - s * 4, s * .7, s * 4); ctx.strokeRect(px + dx * s - s * .35, py - s * 4, s * .7, s * 4) });
      ctx.beginPath(); ctx.arc(px, py - s * 4, s * 1.95, Math.PI, 0); ctx.arc(px, py - s * 4, s * 1.25, 0, Math.PI, true); ctx.closePath(); ctx.fill(); ctx.stroke();
      ['r', 'b'].forEach((tt, i) => { const fx = px + (i ? 1.6 : -1.6) * s; ctx.fillStyle = COL[tt].c; ctx.beginPath(); const wv = Math.sin(now / 180 + i) * s * .08; ctx.moveTo(fx, py - s * 4.4); ctx.lineTo(fx + s * .8 * (i ? 1 : -1), py - s * 4.1 + wv); ctx.lineTo(fx, py - s * 3.8); ctx.fill(); ctx.fillStyle = '#ccc'; ctx.fillRect(fx - s * .03, py - s * 4.5, s * .06, s * .8) });
      ctx.font = `${s * 1.3}px serif`; ctx.textAlign = 'center'; ctx.fillText('🏆', px, py - s * 5.8 + Math.sin(now / 300) * s * .1); ctx.textAlign = 'start';
      ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = -3; i <= 3; i++) { ctx.fillStyle = i % 2 ? '#1b1f33' : '#fff'; ctx.fillRect(px - s * 1.25 + (i + 3) * s * .36, py - s * .08, s * .36, s * .12) } }
    // teammates behind the hero, then the hero
    const fol = Math.min(4, Math.max(0, T.sz - 1));
    for (let i = fol; i >= 1; i--) { const fx = Math.max(START - 1.4 * i, T.x - i * 1.25), air = !!arcAt(fx); hero(t, sx(fx), sy(path(fx)), s, T.ph - i * 1.3, air, .72, null, i) }
    const air = T.man ? !T.og : !!arcAt(T.x), bob = !T.man && T.x >= T.tx - .01 && !air && !T.fin ? Math.abs(Math.sin(now / 260)) * s * .03 : 0;
    let hy = sy(T.man ? T.y : path(T.x)); if (T.fin || (win && win === t)) hy -= Math.abs(Math.sin(now / 220)) * s * 1.1;
    if (T.dash > 0) { for (let i = 1; i < 6; i++) { ctx.globalAlpha = .18 * (6 - i) / 5; hero(t, sx(T.x - i * .35), sy(path(T.x - i * .35)), s, T.ph - i * .3, air, 1, null) } ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,200,60,.85)'; ctx.beginPath(); ctx.ellipse(sx(T.x) - s * .25, hy - s * .1, s * (.25 + Math.random() * .15), s * .09, 0, 0, 7); ctx.fill() }
    if (T.dash > 0 || (win === t)) { ctx.fillStyle = `rgba(255,230,120,${.25 + Math.sin(now / 90) * .1})`; ctx.beginPath(); ctx.arc(sx(T.x), hy - s * .8, s * .95, 0, 7); ctx.fill() }
    if (zIdx(T.x) === 2) { const gx = sx(T.x - 1.5), gg = ctx.createRadialGradient(gx, hy - s, s * .2, gx, hy - s, s * 3.2); gg.addColorStop(0, 'rgba(255,240,200,.38)'); gg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = gg; ctx.fillRect(gx - s * 3.3, hy - s * 4.3, s * 6.6, s * 6.6) }
    hero(t, sx(T.x), hy - bob, s, T.ph, air || T.fin || win === t, 1, T);
    // particles
    for (const p of T.parts) { ctx.globalAlpha = Math.max(0, p.l); ctx.fillStyle = p.c; if (p.k === 'conf') { ctx.save(); ctx.translate(sx(p.x), sy(p.y)); ctx.rotate(p.r); ctx.fillRect(-s * .08, -s * .04, s * .16, s * .08); ctx.restore() } else if (p.k === 'dust') { ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), s * .12 * (1.5 - p.l), 0, 7); ctx.fill() } else { star5(sx(p.x), sy(p.y), s * .1, p.r); ctx.fill() } } ctx.globalAlpha = 1;
    // names of the students who moved the team (teacher screen)
    ctx.textAlign = 'center'; ctx.font = `900 ${Math.max(13, s * .42)}px system-ui,sans-serif`;
    T.pops.forEach((p, i) => { const a = Math.min(1, p.l * 2.5); ctx.globalAlpha = a; const py = hy - s * 2.35 - (T.pops.length - 1 - i) * s * .78 - (1 - p.l) * s * .5, tw = ctx.measureText(p.t).width + s * .6;
      ctx.fillStyle = p.sup ? '#ffcf33' : '#fff'; rr(sx(T.x) - tw / 2, py - s * .45, tw, s * .62, s * .3); ctx.fill(); ctx.strokeStyle = COL[t].c; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = COL[t].d; ctx.fillText(p.t, sx(T.x), py) });
    ctx.globalAlpha = 1; ctx.textAlign = 'start';
    // lane tint line
    ctx.restore();
    ctx.fillStyle = COL[t].c; ctx.fillRect(0, top + lh - 4, W, 4);
  }
  const deadAt = {}; function dead_t(T, X) { return (deadAt[T.key] || {})[X] || 0 }
  LANES.forEach(t => { L[t].key = t; deadAt[t] = {} });
  /* ---------------- free play: the player's own hero (auto-run, jump, gravity) ---------------- */
  const RUN = 5.4, GRAV = 30, JV = 12.6;
  function manMove(T, t, dt, now) {
    if (T.fin) { T.vy = 0; return }
    const ox = T.x; let nx = T.x + (T.trip > 0 ? RUN * .15 : RUN) * dt;
    // walls and high steps block the way while the hero is below their top
    for (const f of feats) if (f.k === 'wall') { const x0 = f.x - f.w / 2 - .3; if (ox <= x0 + .001 && nx > x0 && T.y < f.y + f.h - .05) nx = x0 }
    const g1 = ground(nx); if (g1 != null && g1 > T.y + .35) nx = ox;
    T.x = nx; T.ph += (nx - ox) * 2.4;
    T.vy -= GRAV * dt; let ny = T.y + T.vy * dt, land = null;
    const g = ground(T.x); if (g != null && T.y >= g - .4 && ny <= g) land = g;
    for (const f of feats) {
      if (f.k === 'plat' && T.vy <= 0 && T.x >= f.x - .2 && T.x <= f.x + f.w + .2 && T.y >= f.y - .05 && ny <= f.y) land = Math.max(land == null ? -99 : land, f.y);
      if (f.k === 'wall' && T.vy <= 0 && Math.abs(T.x - f.x) <= f.w / 2 + .25 && T.y >= f.y + f.h - .05 && ny <= f.y + f.h) land = Math.max(land == null ? -99 : land, f.y + f.h);
    }
    if (land != null && T.vy <= 0) { if (!T.og && T.vy < -6) part(T, T.x, land, 'rgba(255,255,255,.7)', 'dust', 5); ny = land; T.vy = 0; T.og = true; if (g != null && Math.abs(land - g) < .01) T.safe = T.x } else { if (T.og) T.offT = now; T.og = false }
    T.y = ny;
    for (const f of feats) {
      if (f.k === 'sp' && T.og && Math.abs(T.x - f.x) < .55 && Math.abs(T.y - f.y) < .3) { T.vy = 17.5; T.og = false; T.spr[f.x] = now; snd('spring') }
      if (f.k === 'cr' && !T.crt[f.x] && T.vy > 0 && Math.abs(T.x - f.x) < .75 && T.y + 1.6 >= f.y - .1 && T.y + 1.6 <= f.y + .6) { T.crt[f.x] = now; T.stars += 3; T.vy = -1; snd('crate'); part(T, f.x, f.y + .5, '#ffd23f', 'spark', 12) }
      if (f.k === 'en' && !T.en.has(f.x) && Math.abs(T.x - f.x) < .6 && T.y < f.y + 1) {
        if (T.vy < 0 && T.y > f.y + .3) { T.en.add(f.x); deadAt[t][f.x] = now; T.vy = 9; snd('stomp'); part(T, f.x, f.y + .3, ['#ffd23f', '#fff'], 'spark', 9) }
        else if (T.trip <= 0) { T.trip = .8; T.x = Math.max(START, T.x - 1.3); T.vy = 6; T.og = false; snd('trip'); part(T, T.x + .3, T.y + 1.4, '#ffffff', 'spark', 6); try { o.onHurt && o.onHurt() } catch (e) {} }
      }
    }
    stars.forEach((X, i) => { if (!T.st.has(i) && Math.abs(X - T.x) < .5 && Math.abs(starY[i] - (T.y + .8)) < 1) { T.st.add(i); T.stars++; snd('star', 70); part(T, X, starY[i], '#ffe066', 'spark', 5) } });
    if (T.y < -5) { T.x = Math.max(START, T.safe - 1.2); T.y = (ground(T.x) == null ? 0 : ground(T.x)) + 1.5; T.vy = 0; T.trip = .5; snd('trip'); try { o.onFall && o.onFall() } catch (e) {} }
    cps.forEach((X, i) => { if (X > ox && X <= T.x && T.cp <= i) { T.cp = i + 1; snd('flag'); part(T, X + .4, (ground(X) || 0) + 2, [COL[t].c, '#fff', '#ffd23f'], 'conf', 16) } });
    if (!T.fin && T.x >= FIN - .01) { T.fin = 1; T.y = ground(FIN) || 0; snd('fin'); part(T, FIN, (ground(FIN) || 0) + 3, [COL[t].c, COL[t].l, '#ffd23f', '#fff'], 'conf', 40); try { o.onFinish && o.onFinish(t) } catch (e) {} }
  }
  /* ---------------- update ---------------- */
  function step(T, t, dt, now) {
    if (T.man) manMove(T, t, dt, now); else {
    const gap = T.tx - T.x, sp = T.trip > 0 ? 0 : (T.dash > 0 ? 12 : 6.8) + Math.max(0, gap - 4) * 1.3, nx = Math.min(T.tx, T.x + sp * dt), ox = T.x;
    if (nx > ox) {
      T.ph += (nx - ox) * 2.4; T.x = nx;
      const a0 = arcAt(ox), a1 = arcAt(nx);
      if (a1 && a1 !== a0) { if (a1.spring) { T.spr[a1.a] = now; snd('spring') } else snd('jump', 140) }
      if (a0 && !a1) { part(T, nx, path(nx), 'rgba(255,255,255,.7)', 'dust', 5) }
      for (const f of feats) { if (f.x <= ox || f.x > nx) continue;
        if (f.k === 'en' && !T.en.has(f.x)) { T.en.add(f.x); deadAt[t][f.x] = now; snd('stomp'); part(T, f.x, f.y + .3, ['#ffd23f', '#fff'], 'spark', 9) }
        if (f.k === 'cr' && !T.crt[f.x]) { T.crt[f.x] = now; T.stars += 3; snd('crate'); part(T, f.x, f.y + .5, '#ffd23f', 'spark', 12) } }
      stars.forEach((X, i) => { if (X > ox && X <= nx + .3 && !T.st.has(i)) { T.st.add(i); T.stars++; snd('star', 70); part(T, X, starY[i], '#ffe066', 'spark', 5) } });
      cps.forEach((X, i) => { if (X > ox && X <= nx && T.cp <= i) { T.cp = i + 1; snd('flag'); part(T, X + .4, (ground(X) || 0) + 2, [COL[t].c, '#fff', '#ffd23f'], 'conf', 16) } });
      if (!T.fin && T.x >= FIN - .01) { T.fin = 1; snd('fin'); part(T, FIN, (ground(FIN) || 0) + 3, [COL[t].c, COL[t].l, '#ffd23f', '#fff'], 'conf', 40); try { o.onFinish && o.onFinish(t) } catch (e) {} }
    }
    }
    if (T.dash > 0) T.dash -= dt; if (T.trip > 0) T.trip -= dt;
    if (win === t && Math.random() < dt * 3) part(T, T.x + (Math.random() - .5) * 6, path(T.x) + 3 + Math.random() * 2, [COL[t].c, COL[t].l, '#ffd23f', '#fff', '#ff7ab8'], 'conf', 14);
    for (const p of T.parts) { p.x += p.vx * dt * .5; p.y += p.vy * dt * .5; p.vy -= (p.k === 'conf' ? 6 : 14) * dt; p.r += dt * 4; p.l -= dt * (p.k === 'conf' ? .45 : 1.4) }
    T.parts = T.parts.filter(p => p.l > 0).slice(-260);
    for (const p of T.pops) p.l -= dt * .42; T.pops = T.pops.filter(p => p.l > 0);
    const s = (lite ? H : H / 2) / VT, vw = W / s, want = Math.max(-1, Math.min(CL - vw + 2, T.x - vw * (lite ? .3 : .34)));
    T.cam += (want - T.cam) * Math.min(1, dt * 4);
    const gy = ground(T.x); if (gy != null) T.gy = gy; T.camY += (Math.max(0, (T.gy || 0) - .6) + (T.x > FIN - 7 ? 1.6 : 0) - T.camY) * Math.min(1, dt * 3);
  }
  function frame(now) {
    if (stopped) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const r = root.getBoundingClientRect(), d = Math.min(lite ? 1.5 : 2, window.devicePixelRatio || 1);
    if (r.width < 2 || r.height < 2) return;
    if (Math.round(r.width) !== W || Math.round(r.height) !== H || d !== dpr) { W = Math.round(r.width); H = Math.round(r.height); dpr = d; cv.width = W * dpr; cv.height = H * dpr }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LANES.forEach(t => step(L[t], t, dt, now));
    if (lite) lane(LANES[0], 0, H, now);
    else { lane('r', 0, Math.floor(H / 2), now); lane('b', Math.floor(H / 2), H - Math.floor(H / 2), now) }
    if (o.onFrame) try { o.onFrame(api) } catch (e) {}
  }
  raf = requestAnimationFrame(frame);
  const api = {
    lanes: LANES, FIN, START,
    // prog: the team's average points per member (the same measure as شد الحبل), L: the points that reach the gate
    sync(st) { Lp = st.L || Lp; for (const t of LANES) { const T = L[t], v = st[t]; if (!v) continue; T.sz = v.sz || 1; const tx = START + (FIN - START) * Math.max(0, Math.min(1, (v.p || 0) / Lp)); if (tx > T.tx) T.tx = tx } },
    event(t, kind, name) { const T = L[t]; if (!T) return; if (kind === 'super') { T.dash = 1.6; snd('boost', 250) } if (name && o.names !== false) { T.pops.push({ t: (kind === 'super' ? '⚡ ' : '+ ') + name, l: 1, sup: kind === 'super' }); if (T.pops.length > 3) T.pops.shift() } },
    trip(t) { const T = L[t]; if (T) { T.trip = .7; part(T, T.x + .3, path(T.x) + 1.6, '#ffffff', 'spark', 6) } },
    pos(t) { const T = L[t]; return T ? { f: Math.max(0, Math.min(1, (T.x - START) / (FIN - START))), stars: T.stars, fin: !!T.fin, cp: T.cp } : null },
    jump() { const T = L[o.man]; if (!T || T.fin || win) return false; if (T.og || performance.now() - T.offT < 120) { T.vy = JV; T.og = false; T.offT = 0; snd('jump', 60); return true } return false },
    final(w) { if (win) return; win = w || 'd'; finT = performance.now(); if (w && w !== 'd' && L[w]) { const T = L[w]; part(T, T.x, path(T.x) + 3, [COL[w].c, COL[w].l, '#ffd23f', '#fff'], 'conf', 50) } },
    done() { return !!win && performance.now() - finT > 3800 },
    stop() { stopped = true; cancelAnimationFrame(raf); cv.remove() }
  };
  return api;
}

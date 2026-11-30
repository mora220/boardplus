"""Leaderboard, a proper stage: a centred podium that fills the screen, gold/silver/bronze blocks that rise one after
another (third, second, then first), each student's own buddy above the block (tied students stand together, each
name on its own line), a crown that sways on the first place, confetti and a short fanfare. The student also gets a
card with his own buddy, his place out of how many and his points. The entrance plays once per opening, not on every
points update."""

CSS = r"""
#lbView .qz-body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(10px,2.4vh,26px);overflow:hidden auto;position:relative}
#lbView .lbinfo{order:0;font-size:clamp(15px,1.9vh,20px)}
#lbView .podium.lbp{order:1;display:flex;align-items:flex-end;justify-content:center;gap:clamp(8px,1.6vw,22px);width:min(980px,100%);padding:0;margin:clamp(34px,7vh,70px) 0 0;height:auto;flex:none}
#lbView .myrank{order:2}
#lbView #lbList{order:3}
.lbp .pc{flex:1 1 0;max-width:300px;min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;width:auto;height:auto;background:none;padding:0;border-radius:0;color:var(--ink,#2b2d55)}
.lbp .who{display:flex;flex-direction:column;align-items:center;gap:6px;padding-bottom:12px;position:relative}
.lbp .p1 .who{padding-top:calc(var(--avs)*.42)}
.lbp .avs{display:flex;justify-content:center;direction:ltr;position:relative}
.lbp .av{width:var(--avs,84px);height:var(--avs,84px);border-radius:50%;display:grid;place-items:center;background:#fff;border:5px solid var(--ring);box-shadow:0 12px 24px -12px rgba(40,20,120,.45);font:800 calc(var(--avs,84px)*.42) var(--k-f1,var(--f-display,inherit));color:var(--ring);overflow:hidden;flex:none}
.lbp .av + .av{margin-left:calc(var(--avs,84px)*-.3)}
.lbp .av svg,.lbp .av .kava{width:88%;height:88%}
.lbp .av.more{background:var(--ring);color:#fff;font-size:calc(var(--avs,84px)*.32)}
.lbp .p1{--ring:#f2b01e;--avs:clamp(70px,12vh,112px)}
.lbp .p2{--ring:#9fb0c6;--avs:clamp(58px,9.5vh,88px)}
.lbp .p3{--ring:#d08b4c;--avs:clamp(54px,8.6vh,80px)}
.lbp .crown{position:absolute;top:calc(var(--avs)*-.08);left:50%;font-size:calc(var(--avs)*.5);line-height:1;transform-origin:50% 100%;translate:-50% 0;filter:drop-shadow(0 4px 6px rgba(160,100,0,.35))}
.lbp .nm{display:flex;flex-direction:column;gap:1px;font:800 clamp(16px,2.6vh,26px)/1.2 var(--k-f1,var(--f-display,inherit));max-width:100%}
.lbp .nm span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lbp .nm small{font:700 clamp(12px,1.7vh,16px) inherit;color:var(--muted,#6b6f9a)}
.lbp .pts{display:inline-flex;align-items:center;gap:6px;background:#fff;border-radius:99px;padding:4px 14px;font:800 clamp(14px,2.1vh,20px) var(--k-f1,inherit);box-shadow:0 8px 18px -10px rgba(40,20,120,.4)}
.lbp .pts i{font-style:normal}
.lbp .blk{width:100%;border-radius:22px 22px 8px 8px;position:relative;display:flex;align-items:flex-start;justify-content:center;padding-top:14px;overflow:hidden;
  box-shadow:inset 0 -10px 0 rgba(0,0,0,.08),0 18px 34px -20px rgba(40,20,120,.55);transform-origin:50% 100%}
.lbp .blk::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.45) 45%,transparent 60%);translate:-120% 0}
.lbp .blk b{font:800 clamp(40px,8vh,84px)/1 var(--k-f1,var(--f-display,inherit));color:rgba(255,255,255,.95);text-shadow:0 4px 0 rgba(0,0,0,.12)}
.lbp .p1 .blk{height:clamp(130px,26vh,270px);background:linear-gradient(180deg,#ffd65a,#f2a71b)}
.lbp .p2 .blk{height:clamp(95px,18vh,190px);background:linear-gradient(180deg,#dfe7f1,#a9b8cc)}
.lbp .p3 .blk{height:clamp(70px,13vh,140px);background:linear-gradient(180deg,#f0b47c,#c97c3d)}
.lbp .pc.me .av{box-shadow:0 0 0 6px color-mix(in srgb,var(--ring) 35%,transparent),0 12px 24px -12px rgba(40,20,120,.45)}
.lbp .pc.me .nm span.me{color:var(--k-grape,#6c4ce6)}
/* entrance: blocks rise 3 > 2 > 1, then the people drop in */
.lbp.go .blk{animation:lbRise .7s cubic-bezier(.2,.9,.3,1.15) both}
.lbp.go .blk::after{animation:lbShine 1.1s ease-out both}
.lbp.go .who{animation:lbDrop .55s cubic-bezier(.2,.9,.3,1.3) both}
.lbp.go .p3 .blk{animation-delay:.1s}.lbp.go .p3 .blk::after{animation-delay:.7s}.lbp.go .p3 .who{animation-delay:.55s}
.lbp.go .p2 .blk{animation-delay:.6s}.lbp.go .p2 .blk::after{animation-delay:1.2s}.lbp.go .p2 .who{animation-delay:1.05s}
.lbp.go .p1 .blk{animation-delay:1.1s}.lbp.go .p1 .blk::after{animation-delay:1.8s}.lbp.go .p1 .who{animation-delay:1.6s}
.lbp .crown{animation:lbSway 2.4s ease-in-out infinite}
@keyframes lbRise{from{transform:scaleY(0)}to{transform:none}}
@keyframes lbDrop{from{opacity:0;transform:translateY(-60px) scale(.7)}to{opacity:1;transform:none}}
@keyframes lbShine{to{translate:120% 0}}
@keyframes lbSway{0%,100%{rotate:-8deg}50%{rotate:8deg}}
.lbconf{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
.lbconf i{position:absolute;top:-20px;width:10px;height:16px;border-radius:3px;animation:lbFall var(--d) linear var(--w) both}
@keyframes lbFall{to{transform:translate(var(--x),110vh) rotate(var(--r))}}
/* the student's own card */
#lbView .myrank.mine{display:flex;align-items:center;gap:14px;background:#fff;border-radius:22px;padding:10px 22px 10px 14px;box-shadow:0 14px 30px -18px rgba(40,20,120,.45);font:800 clamp(17px,2.6vh,24px) var(--k-f1,var(--f-display,inherit));color:var(--ink,#2b2d55);text-align:start}
#lbView .myrank.mine .av{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:#f3efff;border:4px solid var(--k-grape,#7c5cff);overflow:hidden;font-size:24px;color:var(--k-grape,#7c5cff);flex:none}
#lbView .myrank.mine .av svg,#lbView .myrank.mine .av .kava{width:88%;height:88%}
#lbView .myrank.mine small{display:block;font:700 15px inherit;color:var(--muted,#6b6f9a)}
#lbView .myrank.mine .mp{margin-inline-start:6px;background:var(--k-sun,#ffc83d);border-radius:99px;padding:4px 14px;font-size:.85em;white-space:nowrap}
@media (max-width:560px){.lbp .nm{font-size:15px}.lbp .pts{padding:3px 9px;font-size:13px}.lbp .blk b{font-size:38px}#lbView .myrank.mine{width:min(94%,420px);font-size:17px;padding:10px 14px}#lbView .myrank.mine small{font-size:13px}#lbView .myrank.mine>div{flex:1;min-width:0}}
@media (prefers-reduced-motion:reduce){.lbp.go .blk,.lbp.go .who,.lbp .crown,.lbconf i,.lbp.go .blk::after{animation:none}}
"""

JS = r"""
/* ======================= leaderboard stage ======================= */
const LBP = { played: false };
function lbAva(r) {
  const a = r.a; if (a != null && !isNaN(+a) && typeof KID_AVA !== 'undefined') return `<span class="av" style="--t:${KID_AVA.color(+a)[2]}">${KID_AVA.svg(+a)}</span>`;
  return `<span class="av">${esc((r.n || '؟').trim()[0] || '؟')}</span>`;
}
function lbConfetti(host) {
  const c = document.createElement('div'); c.className = 'lbconf'; const col = ['#7c5cff', '#ffc83d', '#1fc58f', '#3fa9f5', '#ff7f7f', '#ff9638'];
  c.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${col[i % col.length]};--d:${2.4 + Math.random() * 1.8}s;--w:${1.7 + Math.random() * .9}s;--x:${(Math.random() - .5) * 240}px;--r:${(Math.random() * 3 - 1.5) * 360}deg"></i>`).join('');
  host.appendChild(c); setTimeout(() => c.remove(), 6000);
}
function renderPodium(pod, places, me) {
  pod.classList.add('lbp');
  const html = [1, 0, 2].filter(i => places[i].length).map(i => { const g = places[i], mine = g.some(r => r.sid === me), show = g.slice(0, 4), more = g.length - show.length;
    const names = g.slice(0, 3).map(r => `<span${r.sid === me ? ' class="me"' : ''}>${esc(r.n)}</span>`).join('') + (g.length > 3 ? `<small>+${g.length - 3} ${EN ? 'more' : 'آخرين'}</small>` : '');
    return `<div class="pc p${i + 1}${mine ? ' me' : ''}"><div class="who">${i === 0 ? '<span class="crown">👑</span>' : ''}<div class="avs">${show.map(lbAva).join('')}${more > 0 ? `<span class="av more">+${more}</span>` : ''}</div>
      <div class="nm">${names}</div><span class="pts"><i>⭐</i>${g[0].t} ${EN ? 'pts' : 'نقطة'}</span></div><div class="blk"><b>${i + 1}</b></div></div>` }).join('');
  const sig = html.length + ':' + html.slice(0, 400);
  if (pod.dataset.sig === sig) return; pod.dataset.sig = sig; pod.innerHTML = html; if (LBP.played && !LBP.tm) pod.classList.remove('go');
  if (!LBP.played) {
    LBP.played = true; pod.classList.remove('go'); void pod.offsetWidth; pod.classList.add('go'); clearTimeout(LBP.tm); LBP.tm = setTimeout(() => { pod.classList.remove('go'); LBP.tm = 0 }, 2700);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lbConfetti($('#lbView .qz-body'));
    try { setTimeout(() => KSFX.tada(), 1650); setTimeout(() => FX.cheer(1.2, .18), 1700) } catch (e) {}
  }
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # every row carries the student's buddy so the podium can show it (students get the same list)
    s = rep(s, "return { sid: s.sid, n: s.info.name, b, q, t: b + q } })",
            "return { sid: s.sid, n: s.info.name, a: s.info.ava == null ? null : s.info.ava, b, q, t: b + q } })")
    s = rep(s, """  pod.innerHTML = [1, 0, 2].filter(i => places[i].length).map(i => { const g = places[i], mine = g.some(r => r.sid === me);
    return `<div class="pd p${i + 1}${mine ? ' me' : ''}"><div class="pa">${g.length > 1 ? '👥' : esc((g[0].n.trim()[0]) || '؟')}</div><div class="pn${g.length > 1 ? ' many' : ''}">${g.map(r => esc(r.n)).join('، ')}</div><div class="pp">${g[0].t} نقطة</div><div class="pb">${i + 1}</div></div>` }).join('');""",
            "  renderPodium(pod, places, me);")
    s = rep(s, "  mr.hidden = !me; if (me) mr.textContent = my === 1 ?",
            "  mr.hidden = !me; mr.classList.toggle('mine', !!me); if (me) { const r = list.find(x => x.sid === me) || { n: S.name || '', a: S.ava, t: 0 };\n"
            "    const msg = my === 1 ? (EN ? `🥇 You are first of ${all}!` : `🥇 أنت الأول من ${all}! ما شاء الله عليك`) : my <= 3 ? (EN ? `🎉 You are ${my} of ${all}` : `🎉 ترتيبك ${my} من ${all}`) : (EN ? `You are ${my} of ${all}` : `ترتيبك ${my} من ${all}`);\n"
            "    mr.innerHTML = `${lbAva(r)}<div>${msg}<small>${my > 3 ? (EN ? 'Keep going, you are close to the top 💪' : 'استمر، أنت قريب من القمة 💪') : (EN ? 'Well done!' : 'أحسنت!')}</small></div><span class=\"mp\">⭐ ${r.t || 0}</span>` }\n"
            "  if (false) mr.textContent = my === 1 ?")
    # play the entrance again each time the board is opened
    s = rep(s, "function openTeacherLB() { $('#lbView').hidden = false; renderTeacherLB() }",
            "function openTeacherLB() { if ($('#lbView').hidden) { LBP.played = false; $('#lbPod').dataset.sig = '' } $('#lbView').hidden = false; renderTeacherLB() }")
    s = rep(s, "if (!S.lbClosed) { $('#lbView').hidden = false; renderLB(q.lb || [], S.sid) }",
            "if (!S.lbClosed) { if ($('#lbView').hidden) { LBP.played = false; $('#lbPod').dataset.sig = '' } $('#lbView').hidden = false; renderLB(q.lb || [], S.sid) }")
    return s

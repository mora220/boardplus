"""Tug of war, a better-looking stadium: cartoon players with big determined eyes, gritted teeth, headbands, team
jerseys with a number and a collar, shorts, socks and trainers, fists gripping the rope, and a sweat drop on every
heave; the crowd waves team flags; chalk sidelines on the pitch, a shadow under the rope, and the title in a clear
white pill instead of white text over the clouds."""

CSS = r"""
.tg-mid2 .t{background:#fff;color:#2b2d55;padding:6px 22px;border-radius:99px;text-shadow:none;box-shadow:0 8px 20px -8px rgba(0,0,0,.35)}
.tg-mid2 .p{background:rgba(29,26,58,.55);backdrop-filter:blur(2px)}
.tg-field::after{content:"";position:absolute;left:0;right:0;top:6%;bottom:5%;border-top:4px solid rgba(255,255,255,.75);border-bottom:4px solid rgba(255,255,255,.75);pointer-events:none}
.tg-field{background:repeating-linear-gradient(90deg,#4cb54e 0 8%,#43a845 8% 16%)}
.tg-move::before{content:"";position:absolute;left:3%;right:3%;top:calc(44% + 38px);height:10px;border-radius:50%;background:rgba(0,0,0,.14);filter:blur(3px)}
.tg-team.heave .tp .bd{animation:tgHeave .45s ease-out,tgStrain .5s ease-in-out .45s infinite alternate}
.tg-team.b .tp text{transform:scaleX(-1);transform-box:fill-box;transform-origin:center}
.tg-team .tp .sw{opacity:0}
.tg-team.heave .tp .sw{animation:tgSweat .75s ease-out}
@keyframes tgSweat{0%{opacity:1;transform:none}100%{opacity:0;transform:translate(-8px,12px)}}
.tg-team .tp .mo{transform-origin:48px 32px}
.tg-team.heave .tp .mo{animation:tgYell .45s ease-out}
@keyframes tgYell{40%{transform:scale(1.35)}}
.tg-crowd .fl{animation:tgFlagW 1.2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:0 100%}
.tg-crowd .fl.d2{animation-delay:-.6s}
.tug.loud .tg-crowd .fl{animation-duration:.5s}
@keyframes tgFlagW{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}
@media (prefers-reduced-motion:reduce){.tg-team.heave .tp .sw,.tg-team.heave .tp .mo,.tg-crowd .fl{animation:none}}
"""

JS = r"""
/* ======================= tug of war: cartoon players ======================= */
function tgPerson(c, i) {
  const skin = ['#f2c9a0', '#d9a77a', '#b97d4f', '#f6d5b5', '#8d5a37'][i % 5], hair = ['#2b1a10', '#4a2c17', '#151515', '#6b3e1e', '#2b1a10'][i % 5];
  const dk = c === '#e63946' ? '#9d1c26' : c === '#2f6fe0' ? '#173f8f' : 'rgba(0,0,0,.45)', shoe = ['#1d1d2b', '#3a3a4f', '#22223a'][i % 3];
  const hairs = ['M25 22 Q26 6 41 7 Q56 8 55 21 Q48 13 35 16 Z', 'M25 23 Q24 8 38 6 Q52 5 56 17 Q50 12 42 14 Q33 12 25 23 Z', 'M26 20 Q30 7 42 8 Q55 9 55 19 L52 16 L48 19 L44 15 L40 19 L36 15 L32 19 Z'];
  return `<svg class="tp" viewBox="0 0 80 120"><ellipse cx="40" cy="116" rx="27" ry="4.5" fill="rgba(0,0,0,.2)"/><g class="bd">
    <path d="M36 84 L26 106" stroke="${skin}" stroke-width="7.5" stroke-linecap="round"/><path d="M45 84 L58 105" stroke="${skin}" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M26 105 L24.5 110" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/><path d="M58 104 L60.5 109" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M14 114 Q14 107 22 107 L28 108 Q31 110 30 114 Z" fill="${shoe}"/><path d="M14 114 H30" stroke="#fff" stroke-width="2"/>
    <path d="M56 113 Q56 106 63 106 L70 107 Q73 109 72 113 Z" fill="${shoe}"/><path d="M56 113 H72" stroke="#fff" stroke-width="2"/>
    <rect x="29" y="72" width="23" height="15" rx="5" fill="${dk}"/>
    <rect x="27" y="38" width="27" height="38" rx="12" fill="${c}"/><path d="M33 39 Q40 45 47 39" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
    <rect x="27" y="62" width="27" height="4" fill="#fff" opacity=".3"/>
    <text x="34" y="60" font-size="12.5" font-weight="900" fill="#fff" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif">${i + 1}</text>
    <path d="M45 47 Q60 53 75 63" stroke="${skin}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M42 53 Q59 60 75 70" stroke="${skin}" stroke-width="7" stroke-linecap="round" fill="none"/>
    <circle cx="45" cy="47" r="5.5" fill="${c}"/><circle cx="41.5" cy="53" r="5.5" fill="${c}"/>
    <circle cx="76" cy="63.5" r="4.6" fill="${skin}" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/><circle cx="76" cy="70" r="4.6" fill="${skin}" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>
    <circle cx="40" cy="24" r="15.5" fill="${skin}"/><circle cx="29" cy="26" r="3.2" fill="${skin}" stroke="rgba(0,0,0,.12)"/>
    <path d="${hairs[i % 3]}" fill="${hair}"/>
    <rect x="25" y="17" width="31" height="5.5" rx="2.5" fill="${c}"/><rect x="25" y="18.6" width="31" height="1.6" fill="#fff" opacity=".6"/>
    <path d="M45 15.5 L52.5 18.5" stroke="#3a2416" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="49" cy="24" rx="3.6" ry="4" fill="#fff"/><circle cx="50.4" cy="24.6" r="2.1" fill="#1d1d2b"/><circle cx="51.1" cy="23.8" r=".7" fill="#fff"/>
    <circle cx="44" cy="30.5" r="3" fill="#ff8a8a" opacity=".45"/>
    <g class="mo"><rect x="44.5" y="31" width="9.5" height="5.2" rx="2.6" fill="#7a2d1b"/><path d="M45.5 33.6 H53" stroke="#fff" stroke-width="1.5"/></g>
    <path class="sw" d="M31 11 q-3 4 0 6 q3 -2 0 -6z" fill="#8fd3ff"/></g></svg>`;
}
"""

FLAGS = r"""function tgCrowd() {
  const cols = ['#e63946', '#2f6fe0', '#ffd166', '#f1faee', '#ff8fab', '#8ecae6', '#e63946', '#2f6fe0'], rows = [[18, 26], [36, 22], [56, 18]];
  const flags = Array.from({ length: 14 }, (_, i) => { const x = 30 + i * 70 + (i % 2) * 18, c = i % 2 ? '#2f6fe0' : '#e63946'; return `<g class="fl${i % 3 ? '' : ' d2'}"><path d="M${x} 62 V30" stroke="#444" stroke-width="2"/><path d="M${x} 30 l26 6 l-26 7 z" fill="${c}"/></g>` }).join('');
  return `<svg viewBox="0 0 1000 100" preserveAspectRatio="none">${rows.map(([y, sp], r) => `<g class="row r${r + 1}">${Array.from({ length: Math.ceil(1000 / sp) + 1 }, (_, i) => { const x = i * sp + (r % 2) * sp / 2, c = cols[(i * 7 + r * 3) % cols.length]; return `<rect x="${x - 7}" y="${y + 9}" width="14" height="40" rx="6" fill="${c}"/><circle cx="${x}" cy="${y + 4}" r="6" fill="#f2c9a0"/>` }).join('')}</g>`).join('')}${flags}</svg>`;
}"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "function tgPerson(c, i) {", "function tgPersonOld(c, i) {")
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    i = s.index("function tgCrowd() {"); j = s.index("\n}\n", i) + 2
    s = s[:i] + FLAGS + s[j:]
    return s

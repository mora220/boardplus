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
.tg-team .tp image{filter:drop-shadow(0 2px 1px rgba(0,0,0,.2))}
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
  // a real-looking avatar head (DiceBear «avataaars», free licence) on a drawn body; the drawn head shows if offline
  const SK = ['edb98a', 'd08b5b', 'ae5d29', 'ffdbb4', '614335'], sk = '#' + SK[i % 5], hair = ['#2b1a10', '#4a2c17', '#151515', '#6b3e1e', '#2b1a10'][i % 5];
  const team = c === '#e63946' ? 'r' : 'b', dk = team === 'r' ? '#9d1c26' : '#173f8f', shoe = ['#1d1d2b', '#3a3a4f', '#22223a'][i % 3];
  const tops = ['shortFlat', 'shortWaved', 'theCaesar', 'shortCurly', 'sides', 'shortRound', 'frizzle', 'theCaesarAndSidePart'];
  const url = `https://api.dicebear.com/9.x/avataaars/svg?seed=${team}${i}x&top=${tops[(i * 3 + (team === 'r' ? 0 : 1)) % tops.length]}&skinColor=${SK[i % 5]}&mouth=${i % 2 ? 'screamOpen' : 'grimace'}&eyebrows=angryNatural&eyes=${i % 3 ? 'squint' : 'default'}&clothing=shirtCrewNeck&clothesColor=${c.slice(1)}&accessoriesProbability=0&facialHairProbability=0&hairColor=${['2c1b18', '4a312c', '724133', '2c1b18', 'a55728'][i % 5]}`;
  const g = 'tgj' + team;
  return `<svg class="tp" viewBox="0 0 80 120"><defs><clipPath id="tgh"><circle cx="40" cy="21" r="21"/></clipPath>
      <linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${dk}"/></linearGradient>
      <linearGradient id="tgsk${i}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${sk}"/><stop offset="1" stop-color="${sk}" stop-opacity=".82"/></linearGradient></defs>
    <ellipse cx="40" cy="116" rx="27" ry="4.5" fill="rgba(0,0,0,.22)"/><g class="bd">
    <path d="M36 84 L26 106" stroke="${sk}" stroke-width="7.5" stroke-linecap="round"/><path d="M45 84 L58 105" stroke="${sk}" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M26 105 L24.5 110" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/><path d="M58 104 L60.5 109" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M13 114 Q13 106.5 22 106.5 L28 107.5 Q31.5 110 30.5 114 Z" fill="${shoe}"/><path d="M13 114 H30.5" stroke="#fff" stroke-width="2.2"/>
    <path d="M55 113 Q55 105.5 63 105.5 L70 106.5 Q73.5 109 72.5 113 Z" fill="${shoe}"/><path d="M55 113 H72.5" stroke="#fff" stroke-width="2.2"/>
    <path d="M28 74 h25 v10 q0 4 -4 4 h-17 q-4 0 -4 -4z" fill="${dk}"/>
    <path d="M26 46 q0 -8 9 -8 h11 q9 0 9 8 v26 q0 5 -5 5 h-19 q-5 0 -5 -5z" fill="url(#${g})"/>
    <path d="M28 62 h25" stroke="#fff" stroke-width="3" opacity=".35"/>
    <text x="34" y="59" font-size="12" font-weight="900" fill="#fff" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif">${i + 1}</text>
    <path d="M45 47 Q60 53 75 63" stroke="${sk}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M42 53 Q59 60 75 70" stroke="${sk}" stroke-width="7" stroke-linecap="round" fill="none"/>
    <path d="M45 47 Q60 53 75 63" stroke="rgba(0,0,0,.12)" stroke-width="2" stroke-linecap="round" fill="none" transform="translate(0 2.5)"/>
    <circle cx="45" cy="46.5" r="6" fill="${c}"/><circle cx="41.5" cy="53" r="6" fill="${c}"/>
    <circle cx="76" cy="63.5" r="4.8" fill="${sk}" stroke="rgba(0,0,0,.2)" stroke-width="1.2"/><circle cx="76" cy="70" r="4.8" fill="${sk}" stroke="rgba(0,0,0,.2)" stroke-width="1.2"/>
    <g class="fbh" style="display:none"><circle cx="40" cy="23" r="15" fill="${sk}"/><path d="M25 21 Q27 7 41 7 Q55 8 55 20 Q48 13 35 16 Z" fill="${hair}"/><ellipse cx="48" cy="23" rx="3" ry="3.5" fill="#fff"/><circle cx="49" cy="23.5" r="1.8" fill="#1d1d2b"/></g>
    <image href="${url}" x="10.6" y="-3.15" width="58.8" height="58.8" clip-path="url(#tgh)" onerror="this.previousElementSibling.style.display='';this.remove()"/>
    <path class="sw" d="M20 8 q-3 4 0 6 q3 -2 0 -6z" fill="#8fd3ff"/></g></svg>`;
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

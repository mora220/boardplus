"""Tug of war, a better-looking stadium: players drawn in an animated-series style (outlines, two-tone shading, real proportions) with big determined eyes, gritted teeth, headbands, team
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
.tg-team .tp{width:clamp(72px,9.4vw,136px);margin:0 -16px}
.tg-team{translate:0 -50%}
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
  // an original sports character drawn in an animated-series style: outlines, two-tone shading, real proportions
  const SK = [['#e9b48a', '#c98f66'], ['#c98a5e', '#a56a43'], ['#9b6540', '#7a4c2e'], ['#f3c9a3', '#d6a37d'], ['#70452a', '#56331d']][i % 5];
  const HR = ['#20140e', '#3b2416', '#111', '#5a3418', '#20140e'][i % 5];
  const team = c === '#e63946' ? 'r' : 'b', dk = team === 'r' ? '#a3202c' : '#1d4fae', pants = team === 'r' ? '#3a2a2a' : '#26304a', ol = '#2a1a12';
  const hair = [
    `<path d="M33 19 Q33 9 42 9 Q51 9 52 17 L50 15 L48 18 L45 14 L42 18 L39 14 L36 18 Z" fill="${HR}" stroke="${ol}" stroke-width="1"/>`,
    `<path d="M33 20 Q31 8 43 8 Q53 8 52 18 Q48 12 41 13 Q36 14 33 20 Z" fill="${HR}" stroke="${ol}" stroke-width="1"/><path d="M41 13 Q46 11 50 14" stroke="#fff" stroke-opacity=".25" stroke-width="1.2" fill="none"/>`,
    `<path d="M33 19 Q32 10 38 9 Q40 6 44 8 Q48 6 50 10 Q54 12 52 18 Q47 13 40 14 Q36 15 33 19Z" fill="${HR}" stroke="${ol}" stroke-width="1"/><circle cx="38" cy="10" r="2" fill="${HR}"/><circle cx="46" cy="8.5" r="2" fill="${HR}"/>`
  ][i % 3];
  return `<svg class="tp" viewBox="0 0 80 120"><ellipse cx="42" cy="114" rx="28" ry="4.5" fill="rgba(0,0,0,.22)"/><g class="bd" stroke-linejoin="round" stroke-linecap="round">
    <!-- back leg -->
    <path d="M36 70 L28 88 L22 105" stroke="${ol}" stroke-width="9.6" fill="none"/><path d="M36 70 L28 88 L22 105" stroke="${pants}" stroke-width="7.6" fill="none"/>
    <path d="M14.5 111 Q14 104 21 103.5 L26 104 Q29 107 28.5 111 Z" fill="#f4f4f4" stroke="${ol}" stroke-width="1.1"/><path d="M14.5 111 H28.5" stroke="${dk}" stroke-width="2"/>
    <!-- front leg (bracing) -->
    <path d="M45 70 L57 85 L62 104" stroke="${ol}" stroke-width="10" fill="none"/><path d="M45 70 L57 85 L62 104" stroke="${pants}" stroke-width="8" fill="none"/>
    <path d="M52 80 L57 85 L60 95" stroke="#fff" stroke-opacity=".12" stroke-width="2.4" fill="none"/>
    <path d="M56 111 Q56 103.5 63 103 L69 103.5 Q72.5 106.5 72 111 Z" fill="#f4f4f4" stroke="${ol}" stroke-width="1.1"/><path d="M56 111 H72" stroke="${dk}" stroke-width="2"/>
    <!-- back arm -->
    <path d="M40 43 L57 56 L73 69" stroke="${ol}" stroke-width="7.2" fill="none"/><path d="M40 43 L57 56 L73 69" stroke="${SK[1]}" stroke-width="5.4" fill="none"/><path d="M39.5 43 L46 48" stroke="${ol}" stroke-width="9"/><path d="M39.5 43 L46 48" stroke="${dk}" stroke-width="7"/>
    <!-- torso -->
    <path d="M34 39 Q42 34 51 38 L53 55 Q52 66 49 72 L35 72 Q32 62 33 50 Z" fill="${c}" stroke="${ol}" stroke-width="1.2"/>
    <path d="M34 39 Q37 37 40 36.5 Q38 52 39 72 L35 72 Q32 62 33 50 Z" fill="${dk}" opacity=".55"/>
    <path d="M38 37 Q42.5 41 47.5 37" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/>
    <path d="M34.5 66 L50.5 66" stroke="#fff" stroke-width="3" opacity=".85"/><path d="M34.5 66 L50.5 66" stroke="${ol}" stroke-width=".8" opacity=".5" transform="translate(0 1.8)"/>
    <text x="45" y="58" font-size="9.5" font-weight="900" fill="#fff" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif">${i + 1}</text>
    <!-- neck + head -->
    <g transform="translate(42 33) scale(1.14) translate(-42 -33)">
    <path d="M39 31 L40 37 L45 37 L45.5 31" fill="${SK[1]}" stroke="${ol}" stroke-width="1"/>
    <path d="M33.5 21 Q33 12 42 11.5 Q51 11.5 51.5 20 Q52 26 49.5 30 Q46.5 33.5 42 33 Q37 32.5 35 28.5 Q33.5 25 33.5 21 Z" fill="${SK[0]}" stroke="${ol}" stroke-width="1.2"/>
    <path d="M35 28.5 Q37 32.5 42 33 Q38 30 37.5 24 Q35.5 25 35 28.5Z" fill="${SK[1]}" opacity=".7"/>
    <ellipse cx="35.5" cy="23.5" rx="2.2" ry="3" fill="${SK[1]}" stroke="${ol}" stroke-width=".9"/>
    ${hair}
    <path d="M43.5 18.2 L50 19.6" stroke="${ol}" stroke-width="1.9"/>
    <path d="M45 21.6 Q47.5 20.6 50 21.8 Q47.6 23.6 45 21.6Z" fill="#fff" stroke="${ol}" stroke-width=".8"/><circle cx="48.2" cy="21.9" r="1.05" fill="#24150e"/>
    <path d="M51.3 22 Q53.2 25 51.4 26" fill="none" stroke="${ol}" stroke-width="1"/>
    <g class="mo"><path d="M45.5 28.6 Q48.5 27.8 51 28.4 Q50.6 30.6 48 30.7 Q46 30.6 45.5 28.6Z" fill="#fff" stroke="${ol}" stroke-width=".9"/><path d="M46 29.5 H50.6" stroke="${ol}" stroke-width=".5"/></g>
    </g>
    <!-- front arm -->
    <path d="M44 41 L59 50 L73 62" stroke="${ol}" stroke-width="7.6" fill="none"/><path d="M44 41 L59 50 L73 62" stroke="${SK[0]}" stroke-width="5.8" fill="none"/>
    <path d="M43 40.5 L50.5 45.2" stroke="${ol}" stroke-width="9.4"/><path d="M43 40.5 L50.5 45.2" stroke="${c}" stroke-width="7.4"/>
    <path d="M66 56 L70 59.5" stroke="${ol}" stroke-width="6.8"/><path d="M66 56 L70 59.5" stroke="${dk}" stroke-width="5"/>
    <circle cx="75" cy="63.5" r="3.9" fill="${SK[0]}" stroke="${ol}" stroke-width="1.1"/><circle cx="75" cy="70" r="3.9" fill="${SK[1]}" stroke="${ol}" stroke-width="1.1"/>
    <path class="sw" d="M31 12 q-2.5 3.5 0 5 q2.5 -1.5 0 -5z" fill="#8fd3ff" stroke="${ol}" stroke-width=".5"/></g></svg>`;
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

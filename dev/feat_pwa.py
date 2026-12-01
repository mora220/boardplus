"""BoardPlus as an app on the laptop: a web-app manifest with icons and a pass-through service worker make the site
installable from Chrome or Edge (Windows, Mac, Chromebook, Android). On the home page a «ثبّت BoardPlus على جهازك»
pill appears when the browser offers it; once installed the board opens in its own window from the desktop and the
taskbar, like any program. Nothing is cached, so updates still arrive at once."""

CSS = r"""
.pwa{position:fixed;left:18px;bottom:18px;z-index:70;display:flex;align-items:center;gap:10px;background:#fff;border-radius:18px;padding:8px 8px 8px 14px;box-shadow:0 18px 40px -16px rgba(54,32,160,.55),0 0 0 2px color-mix(in srgb,var(--k-grape,#7c5cff) 30%,transparent);font:800 15px var(--k-f2,inherit);color:var(--k-ink,#2b2d55);animation:okIn .3s ease-out}
.pwa img{width:34px;height:34px}
.pwa .go{border:0;border-radius:12px;background:var(--k-grape,#7c5cff);color:#fff;font:800 15px inherit;padding:9px 14px;cursor:pointer}
.pwa .x{border:0;background:none;color:#8a8fb5;font:800 18px inherit;cursor:pointer;padding:4px 6px}
"""

JS = r"""
/* ======================= install as an app ======================= */
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
const PWA = { ev: null };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.ev = e; pwaPill() });
addEventListener('appinstalled', () => { PWA.ev = null; const p = $('#pwaPill'); if (p) p.remove(); toast(EN ? 'BoardPlus is installed ✓ Open it from your desktop or Start menu' : 'تم تثبيت BoardPlus ✓ افتحه من سطح المكتب أو قائمة ابدأ') });
function pwaPill() {
  if (!PWA.ev || $('#pwaPill') || matchMedia('(display-mode: standalone)').matches) return;
  let snooze = 0; try { snooze = +localStorage.getItem('bp_pwa_no') || 0 } catch (e) {} if (Date.now() - snooze < 7 * 864e5) return;
  if ($('#home') && $('#home').hidden) return setTimeout(pwaPill, 4000);
  const d = document.createElement('div'); d.id = 'pwaPill'; d.className = 'pwa';
  d.innerHTML = `<img src="/icons/icon-192.png" alt=""><span>${EN ? 'Install BoardPlus on this computer' : 'ثبّت BoardPlus على جهازك'}</span><button type="button" class="go">${EN ? 'Install' : 'تثبيت'}</button><button type="button" class="x" aria-label="${EN ? 'Not now' : 'ليس الآن'}">×</button>`;
  document.body.appendChild(d);
  d.querySelector('.go').onclick = async () => { const e = PWA.ev; if (!e) return; d.remove(); e.prompt(); try { await e.userChoice } catch (x) {} PWA.ev = null };
  d.querySelector('.x').onclick = () => { d.remove(); try { localStorage.setItem('bp_pwa_no', Date.now()) } catch (x) {} };
}
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

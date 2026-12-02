"""Pages update themselves: every build gets an id (written into the page and into public/version.json). Open pages
check version.json now and then (every 90 s and whenever the tab comes back), and when a newer build is out they
reload at a safe moment: not during a running quiz/game/match, not while someone is typing, and only after 8 s
without touching the screen (or at once if the tab is in the background). Teachers and students come back into their
class by themselves after the reload. A guard stops reload loops if the new page is not served yet."""

JS = r"""
/* ======================= the page updates itself when a new version is published ======================= */
const BUILD = '__BUILD__';
(function autoUpd() {
  if (BUILD.startsWith('__')) return;
  let fresh = null, act = Date.now();
  ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(e => addEventListener(e, () => { act = Date.now() }, { passive: true, capture: true }));
  const busy = () => {
    try { if (RACE.sq && RACE.sq.st === 'run') return true } catch (e) {}
    const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.value) return true;
    return !document.hidden && Date.now() - act < 8000;
  };
  const check = async () => {
    try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = (await r.json()).v; if (v && v !== BUILD) fresh = v } catch (e) {}
  };
  setInterval(() => {
    if (!fresh || busy()) return;
    let tried = ''; try { tried = sessionStorage.getItem('bp_upd') || '' } catch (e) {}
    if (tried === fresh) return;                                                 // already reloaded for this version once
    try { sessionStorage.setItem('bp_upd', fresh) } catch (e) {}
    location.reload();
  }, 3000);
  setInterval(check, 90000); setTimeout(check, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check() });
})();
"""


def apply(s, rep):
    s = rep(s, "/* ======================= boot ======================= */", JS.strip() + "\n\n/* ======================= boot ======================= */")
    return s

/* BoardPlus inside Microsoft Teams — shared helpers for the pages Teams loads (/teams/…) */
(function () {
  const T = window.microsoftTeams;
  // Teams wants app.initialize() soon after load; outside Teams it rejects, and the page falls back to the plain site
  const wait = ms => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
  const ready = T ? Promise.race([T.app.initialize().then(() => T.app.getContext()).then(c => { try { T.app.notifySuccess() } catch (e) {} return c }), wait(8000)]) : Promise.reject(new Error('no sdk'));
  // the board (an iframe of this site) asks for Google sign-in; Teams' own sign-in window does it and the result goes back to the board
  addEventListener('message', async e => {
    if (e.origin !== location.origin || !e.data || !e.data.bpTeamsAuth || !e.source) return;
    let out;
    try {
      const r = await T.authentication.authenticate({ url: location.origin + '/teams/auth', width: 460, height: 640, isExternal: false });
      out = JSON.parse(r || '{}'); if (!out.idToken && !out.accessToken) out = { err: 'auth/internal-error' };
    } catch (x) { const m = String(x && x.message || x); out = { err: /cancel/i.test(m) ? 'auth/popup-closed-by-user' : 'auth/internal-error' } }
    try { e.source.postMessage({ bpAuth: out }, location.origin) } catch (x) {}
  });
  const board = (src, host) => {
    const f = document.createElement('iframe'); f.src = src; f.allow = 'microphone; camera; clipboard-read; clipboard-write; fullscreen; autoplay';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#f6f5ff';
    (host || document.body).appendChild(f); return f;
  };
  const code6 = v => String(v || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').slice(0, 6);
  window.BPT = { ready, board, code6 };
})();

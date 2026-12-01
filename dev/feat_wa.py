"""Contact the developer on WhatsApp: a round WhatsApp button on the home page (bottom corner) that opens a chat
with the developer with a ready greeting."""

CSS = r"""
.wafab{position:fixed;right:18px;bottom:18px;z-index:69;width:58px;height:58px;border-radius:50%;background:#25d366;display:grid;place-items:center;box-shadow:0 14px 30px -10px rgba(18,140,72,.7);text-decoration:none;transition:transform .15s}
.wafab:hover{transform:scale(1.07)}
.wafab:focus-visible{outline:3px solid #128c48;outline-offset:3px}
.wafab svg{width:32px;height:32px}
.wafab span{position:absolute;right:66px;white-space:nowrap;background:#fff;color:#1f2937;font:800 14px var(--k-f2,inherit);padding:7px 12px;border-radius:12px;box-shadow:0 8px 20px -10px rgba(0,0,0,.35);opacity:0;pointer-events:none;transition:opacity .15s}
.wafab:hover span,.wafab:focus-visible span{opacity:1}
#home[hidden]~.wafab,body:not(.onhome) .wafab{display:none}
@media (max-width:560px){.wafab{bottom:84px;right:12px;width:52px;height:52px}}
"""

JS = r"""
/* ======================= WhatsApp: contact the developer ======================= */
(() => {
  const a = document.createElement('a'); a.className = 'wafab'; a.target = '_blank'; a.rel = 'noopener';
  a.href = 'https://wa.me/966564826388?text=' + encodeURIComponent('السلام عليكم أ. محمد، أتواصل معك بخصوص منصة BoardPlus: ');
  a.setAttribute('aria-label', EN ? 'Contact the developer on WhatsApp' : 'تواصل مع المطوّر على واتساب');
  a.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 3.2A12.7 12.7 0 0 0 5.1 22.4L3.3 28.8l6.6-1.7A12.7 12.7 0 1 0 16 3.2zm0 23.2a10.5 10.5 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.5 10.5 0 1 1 16 26.4zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.6 8.6 0 0 1-4.3-3.7c-.3-.6.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.8.8a3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.2-.3-.3-.6-.4z"/></svg><span>${EN ? 'Contact the developer' : 'تواصل مع المطوّر'}</span>`;
  document.body.appendChild(a);
  const sync = () => document.body.classList.toggle('onhome', !!$('#home') && !$('#home').hidden);
  sync(); new MutationObserver(sync).observe($('#home'), { attributes: true, attributeFilter: ['hidden'] });
})();
"""


def apply(s, rep):
    s = rep(s, '.selbox{', CSS.strip() + '\n.selbox{')
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    return s

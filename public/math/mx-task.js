/* Kept for pages that were opened before Dec 24 2026 and ask for this file by its old name: it brings the three files they do not know about. */
(function () { if (window.MX && MX.hand) return; ['hand', 'func', 'bars'].forEach(function (n) { var x = new XMLHttpRequest(); x.open('GET', 'math/mx-' + n + '.js?v=o1', false); x.send(); if (x.status === 200) (0, eval)(x.responseText) }) })();

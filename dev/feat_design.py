# Design system layer (see DESIGN.md): shared tokens + the screens where the look was weakest.
# CSS only: no markup, no behaviour. Applied last, so it sits at the end of the main <style>.

CSS = r'''
/* ===================== design system (DESIGN.md) ===================== */
:root{
  --sp-1:4px;--sp-2:8px;--sp-3:12px;--sp-4:16px;--sp-5:24px;--sp-6:32px;
  --r-xs:8px;--r-sm:12px;--r-md:16px;--r-lg:22px;--r-xl:28px;--r-pill:999px;
  --fs-xs:12px;--fs-sm:13px;--fs-md:15px;--fs-lg:17px;--fs-xl:20px;--fs-2xl:26px;--fs-3xl:34px;
  --h-ctl:40px;--h-ctl-lg:46px;--h-chip:44px;
  --dur-fast:.12s;--dur:.2s;--ease:cubic-bezier(.2,.8,.2,1);
  --g-race:#3b3f75;--g-tug:#e0457b;--g-foot:#16a34a;--g-car:#f97316;--g-swim:#0ea5e9;--g-fort:#0d9488;--g-bask:#d97706;
}
:focus-visible{outline:3px solid color-mix(in srgb,var(--accent) 75%,transparent);outline-offset:2px}

/* ---- teacher top bar: one family of chips, same height ---- */
#teacher>.top>:is(.clock,#tCls,.pill){min-height:var(--h-chip);border-radius:var(--r-md);border:0;box-shadow:0 3px 0 var(--ring)}
#teacher>.top>.clock{justify-content:center;padding:4px 14px}
#teacher>.top>#tCls{background:var(--surface);padding-inline:14px}
#teacher>.top>#tCls.on{color:var(--accent);box-shadow:0 3px 0 var(--ring),inset 0 0 0 2px color-mix(in srgb,var(--accent) 45%,transparent)}
#teacher>.top>.pill{padding-inline:14px;font-size:var(--fs-sm)}
#teacher>.top>.pill:not(.demo):not(.tlive){background:var(--surface)}

/* ---- quiz setup: two clear rows instead of one long strip ----
   row 1: close + title | add questions | settings
   row 2: "how to play": start (the one filled button) first, then the games in their colours */
#qzBuild>.top{column-gap:var(--sp-2);row-gap:var(--sp-3);padding-block:var(--sp-3)}
#qzBuild>.top>#qClose{order:1}
#qzBuild>.top>.qz-t{order:2}
#qzBuild>.top>.grow{order:3}
#qzBuild>.top>#qAI{order:4}
#qzBuild>.top>#qWrite{order:5}
#qzBuild>.top>#qPaste{order:6}
#qzBuild>.top>#qUpload{order:7}
#qzBuild>.top>.lim{order:8;margin-inline-start:var(--sp-2);padding-inline-start:var(--sp-3);border-inline-start:1.5px solid var(--line);min-height:var(--h-ctl)}
#qzBuild>.top>#qAns{order:9}
#qzBuild>.top::before{content:"";order:20;flex:1 0 100%;height:1.5px;border-radius:2px;background:var(--line)}
#qzBuild>.top::after{content:"طريقة اللعب";order:21;font-family:var(--f-display);font-weight:800;font-size:var(--fs-sm);color:var(--muted);white-space:nowrap;margin-inline-end:var(--sp-1)}
html[lang="en"] #qzBuild>.top::after{content:"How to play"}
#qzBuild>.top>#qStart{order:22;min-height:var(--h-ctl-lg);padding-inline:22px;font-size:var(--fs-lg);border-radius:var(--r-md)}
#qzBuild>.top>#qRace{order:23;--g:var(--g-race)}
#qzBuild>.top>#qTug{order:24;--g:var(--g-tug)}
#qzBuild>.top>#qFoot{order:25;--g:var(--g-foot)}
#qzBuild>.top>#qCar{order:26;--g:var(--g-car)}
#qzBuild>.top>#qSwim{order:27;--g:var(--g-swim)}
#qzBuild>.top>#qFort{order:28;--g:var(--g-fort)}
#qzBuild>.top>#qBask{order:29;--g:var(--g-bask)}
#qzBuild>.top>:is(#qRace,#qTug,#qFoot,#qCar,#qSwim,#qFort,#qBask){min-height:var(--h-ctl);border:0;border-radius:var(--r-md);color:var(--ink);background:color-mix(in srgb,var(--g) 13%,var(--surface));box-shadow:0 3px 0 color-mix(in srgb,var(--g) 40%,transparent)}
#qzBuild>.top>:is(#qRace,#qTug,#qFoot,#qCar,#qSwim,#qFort,#qBask):hover{background:color-mix(in srgb,var(--g) 20%,var(--surface));filter:none}
#qzBuild>.top>:is(#qRace,#qTug,#qFoot,#qCar,#qSwim,#qFort,#qBask):not(:disabled):active{box-shadow:0 1px 0 color-mix(in srgb,var(--g) 40%,transparent)}
#qzBuild>.top>:is(#qRace,#qTug,#qFoot,#qCar,#qSwim,#qFort,#qBask) span{font-weight:700}
#qzBuild>.top>:is(#qAI,#qWrite,#qPaste,#qUpload,#qAns){min-height:var(--h-ctl);border-radius:var(--r-md)}
@media (max-width:640px){
  #qzBuild>.top>.lim{border:0;padding:0;margin:0}
  #qzBuild>.top::after{flex:1 0 100%}
}
'''


def apply(s, rep):
    i = s.index('</style>')
    return s[:i] + CSS.strip() + '\n' + s[i:]

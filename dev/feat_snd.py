"""Natural sounds instead of synthesized noise: real recordings (all CC0 / public domain, from freesound.org, trimmed,
softened and levelled into public/snd/) for the football match, the car race and the shared cheers:
- stadium  : football crowd ambience (Vogyik, #868982)      - goal    : soccer stadium goal reaction (itmightgetloud, #829453)
- cheer    : steady crowd roar (benfree, #130568)            - applause: outdoor applause (kyles, #629852)
- race_crowd: outdoor cheering crowd for the race grandstands (kyles, #455659)
(segments chosen without horns, whistles or single loud voices)
- whistle / whistle_long : referee whistles (Rosa-Orenes256 #538422, SpliceSound #218318)
- kick     : soccer ball kick (bittermelonheart, #555042)
- race     : IndyCar race ambience (Josh Herman, #235261)    - pass1..3: race cars passing (Heigh-hoo, #14833)
- crash    : two cars bump (craigsmith, #675466)
Beds loop seamlessly by crossfading overlapping copies; everything goes through one soft compressor so nothing
clips. If a file is not loaded yet (or fails) the old synthesized sound plays instead."""

JS = r"""
/* ======================= natural sounds (CC0 recordings in /snd) ======================= */
const SND = { buf: {}, loading: {}, bus: null };
function sndOut(a) {
  if (SND.bus && SND.bus.context === a) return SND.bus;
  const c = a.createDynamicsCompressor(); c.threshold.value = -14; c.knee.value = 12; c.ratio.value = 3; c.attack.value = .01; c.release.value = .25;
  const g = a.createGain(); g.gain.value = .9; g.connect(c).connect(a.destination); SND.bus = g; return g;
}
function sndLoad(n) {
  const a = audio(); if (!a) return Promise.resolve(null); if (SND.buf[n]) return Promise.resolve(SND.buf[n]);
  if (!SND.loading[n]) SND.loading[n] = fetch('/snd/' + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer() }).then(b => new Promise((ok, no) => a.decodeAudioData(b, ok, no))).then(b => (SND.buf[n] = b)).catch(() => { delete SND.loading[n]; return null });
  return SND.loading[n];
}
function sndPlay(n, vol = 1, opt = {}) {          // a one-shot; null when not loaded yet (the caller falls back)
  const a = audio(), b = SND.buf[n]; if (!a || !b) { if (a) sndLoad(n); return null }
  const s = a.createBufferSource(); s.buffer = b; s.playbackRate.value = opt.rate || 1;
  const g = a.createGain(), t = a.currentTime + (opt.at || 0), off = opt.off || 0, dur = Math.min(opt.dur || b.duration, b.duration - off);
  g.gain.setValueAtTime(opt.fin ? 0 : vol, t); if (opt.fin) g.gain.linearRampToValueAtTime(vol, t + opt.fin);
  if (opt.dur) { g.gain.setValueAtTime(vol, t + Math.max(opt.fin || 0, dur - (opt.fout || .8))); g.gain.linearRampToValueAtTime(0, t + dur) }
  s.connect(g).connect(sndOut(a)); s.start(t, off, dur + .02); return { s, g };
}
function sndBed(n, vol = 0) {                     // a seamless loop (overlapping copies that crossfade); set() moves its level smoothly
  const a = audio(); if (!a) return null;
  const out = a.createGain(); out.gain.value = vol; out.connect(sndOut(a));
  let alive = true, tm = 0; const X = 1.5, srcs = new Set();
  const go = () => {
    if (!alive) return; const b = SND.buf[n]; if (!b) { sndLoad(n).then(x => alive && x && go()); return }
    const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime, D = b.duration;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + X); g.gain.setValueAtTime(1, t + D - X); g.gain.linearRampToValueAtTime(0, t + D);
    s.buffer = b; s.connect(g).connect(out); s.start(t); s.stop(t + D + .05); srcs.add(s); s.onended = () => srcs.delete(s);
    tm = setTimeout(go, (D - X) * 1000);
  };
  go();
  return {
    set(v, r = .5) { const t = a.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(Math.max(0, v), t, r / 3) },
    stop() { alive = false; clearTimeout(tm); const t = a.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, .15); setTimeout(() => { srcs.forEach(s => { try { s.stop() } catch (e) {} }); out.disconnect() }, 900) },
  };
}
// the shared whistles, cheers and applause now use the recordings
(() => {
  const w0 = FX.whistle.bind(FX), c0 = FX.cheer.bind(FX), a0 = SFX.applause.bind(SFX); let lastCheer = 0, live = 0;
  FX.whistle = (d = .55) => { if (!sndPlay(d >= .6 ? 'whistle_long' : 'whistle', .7)) w0(d) };
  FX.cheer = (d = 1.3, v = .3) => {
    const b = SND.buf.cheer; if (!b) { sndLoad('cheer'); return c0(d, v) }
    const now = performance.now(); if (now - lastCheer < 350 || live >= 2) return; lastCheer = now;
    const len = Math.min(b.duration - .2, d + 1.2), off = Math.random() * Math.max(0, b.duration - len);
    const h = sndPlay('cheer', Math.min(.9, v * 2.1), { off, dur: len, fin: .2, fout: 1 }); if (h) { live++; h.s.onended = () => live-- }
  };
  SFX.applause = () => { if (!sndPlay('applause', .6, { fin: .3 })) a0() };
  const pre = () => { ['whistle', 'whistle_long', 'cheer', 'applause'].forEach(sndLoad); removeEventListener('pointerdown', pre, true) };
  addEventListener('pointerdown', pre, true);
})();
"""


def apply(s, rep):
    s = rep(s, "/* ======================= STUDENT ======================= */", JS.strip() + "\n\n/* ======================= STUDENT ======================= */")
    # ---- football: a real stadium bed that swells, the goal roar, a real kick ----
    s = rep(s, "(() => { const a = audio(); if (!a) return; const n = a.sampleRate * 2, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; s.loop = true; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .5; const g = a.createGain(); g.gain.value = .035; s.connect(f).connect(g).connect(a.destination); s.start(); crowd = { s, g, a } })();",
            "(() => { const bed = sndBed('stadium', 0); if (!bed) return; bed.set(.45, 2); crowd = { bed, tm: 0 }; ['goal', 'kick', 'whistle', 'whistle_long'].forEach(sndLoad) })();")
    s = rep(s, "const roar = (v, d) => { if (!crowd) return; const t = crowd.a.currentTime; crowd.g.gain.cancelScheduledValues(t); crowd.g.gain.setValueAtTime(crowd.g.gain.value, t); crowd.g.gain.linearRampToValueAtTime(v, t + .25); crowd.g.gain.linearRampToValueAtTime(.035, t + d) };",
            "const roar = (v, d) => { if (!crowd) return; crowd.bed.set(Math.min(1, .45 + v * 4), .3); clearTimeout(crowd.tm); crowd.tm = setTimeout(() => crowd && crowd.bed.set(.45, 2), d * 600) };")
    s = rep(s, "function sfxKick() { try { SFX.tone(95, 0, .09, .22, 'sine'); SFX.tone(180, 0, .04, .06, 'square') } catch (e) {} }",
            "function sfxKick() { try { if (!sndPlay('kick', .55, { rate: .9 + Math.random() * .2 })) { SFX.tone(95, 0, .09, .22, 'sine'); SFX.tone(180, 0, .04, .06, 'square') } } catch (e) {} }")
    s = rep(s, "try { FX.cheer(3.2, .42); SFX.applause() } catch (e) {} roar(.16, 4.5);",
            "try { if (!sndPlay('goal', .95, { fin: .1 })) { FX.cheer(3.2, .42); SFX.applause() } } catch (e) {} roar(.16, 4.5);")
    s = rep(s, "try { crowd && crowd.s.stop() } catch (e) {}", "try { crowd && crowd.bed.stop(); crowd && clearTimeout(crowd.tm); crowd = null } catch (e) {}")
    # ---- car race: real race ambience + crowd, cars passing the trackside cameras, a real bump ----
    s = rep(s, """  let snd = null; if (!lite) { try { const a = audio(); if (a) { const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 70; o2.frequency.value = 71.5; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(a.destination); o.start(); o2.start();
    const nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const ns = a.createBufferSource(); ns.buffer = nb; ns.loop = true; const nf = a.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = .6; const ng = a.createGain(); ng.gain.value = 0; ns.connect(nf).connect(ng).connect(a.destination); ns.start();
    snd = { o, o2, g, ng, ns, a } } } catch (e) {} }
  const sT = setInterval(() => { if (!snd) return; let v = 0; C.forEach(c => { v = Math.max(v, c.v) }); const t = snd.a.currentTime, f = 55 + v * 3.2, on = !document.hidden; snd.o.frequency.setTargetAtTime(f, t, .25); snd.o2.frequency.setTargetAtTime(f * 1.02, t, .25); snd.g.gain.setTargetAtTime(on ? .01 + Math.min(.03, v * .0006) : 0, t, .3); snd.ng.gain.setTargetAtTime(on ? .012 + excite * .05 + (celebrate > 0 ? .05 : 0) : 0, t, .5) }, 250);""",
            """  let snd = null; if (!lite) { try { const race = sndBed('race', 0), crowd = sndBed('race_crowd', 0); if (race) { snd = { race, crowd, pt: 0 }; ['pass1', 'pass2', 'pass3', 'crash'].forEach(sndLoad) } } catch (e) {} }
  const sT = setInterval(() => {                    // race ambience follows the pace, the crowd swells at the stands, cars flash past trackside cameras
    if (!snd) return; let v = 0; C.forEach(c => { v = Math.max(v, c.v) }); const on = !document.hidden;
    snd.race.set(on ? (v > 1 ? .3 + Math.min(.3, v * .005) : .08) : 0, 1.2); snd.crowd.set(on ? .12 + excite * .6 + (celebrate > 0 ? .35 : 0) : 0, 1);
    const now = performance.now(); if (on && v > 5 && (camMode === 'tv' || camMode === 'crowd') && now - snd.pt > 5000 && Math.random() < .3) { snd.pt = now; sndPlay('pass' + (1 + ((Math.random() * 3) | 0)), .5, { rate: .95 + Math.random() * .1 }) }
  }, 250);""")
    s = rep(s, "if (!lite) { try { SFX.tone(95, 0, .14, .12, 'square'); SFX.tone(1800, .02, .08, .03, 'sawtooth') } catch (e) {} }",
            "if (!lite) { try { if (!sndPlay('crash', .4, { rate: .9 + Math.random() * .2 })) { SFX.tone(95, 0, .14, .12, 'square'); SFX.tone(1800, .02, .08, .03, 'sawtooth') } } catch (e) {} }")
    s = rep(s, "try { if (snd) { snd.g.gain.value = 0; snd.ng.gain.value = 0; snd.o.stop(); snd.o2.stop(); snd.ns.stop() } } catch (e) {}",
            "try { if (snd) { snd.race.stop(); snd.crowd.stop(); snd = null } } catch (e) {}")
    # softer start lights and spin
    s = rep(s, "try { SFX.tone(440, 0, .18, .12, 'square') } catch (e) {}", "try { SFX.tone(440, 0, .22, .1, 'sine') } catch (e) {}")
    s = rep(s, "try { SFX.tone(880, 0, .45, .16, 'square'); FX.cheer(1.6, .25) } catch (e) {}", "try { SFX.tone(880, 0, .5, .13, 'sine'); FX.cheer(1.6, .25) } catch (e) {}")
    s = rep(s, "try { SFX.tone(160, 0, .3, .08, 'sawtooth') } catch (e) {}", "try { if (!sndPlay('crash', .2, { rate: 1.25 })) SFX.tone(160, 0, .3, .08, 'sawtooth') } catch (e) {}")
    return s

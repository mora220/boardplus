# One rule for every game that credits a goal/basket to a student:
# take turns with no repeats (nobody scores twice before every eligible teammate has scored once);
# within a turn: most right answers up to this moment, then the fastest, then by name;
# a student with no right answer at all is never picked.
CODE = r'''
function scorerPick(mem, stat, cnt, nm) {   // stat[sid] = { ok, dt } (dt = total seconds of the right answers); cnt[sid] = goals so far
  const el = mem.filter(x => stat[x] && stat[x].ok > 0); if (!el.length) return '';
  const low = Math.min(...el.map(x => cnt[x] || 0)), av = x => stat[x].dt / stat[x].ok;
  const c = el.filter(x => (cnt[x] || 0) === low).sort((x, y) => stat[y].ok - stat[x].ok || av(x) - av(y) || String((nm && nm(x)) || '').localeCompare(String((nm && nm(y)) || ''), 'ar') || (x < y ? -1 : 1))[0];
  cnt[c] = (cnt[c] || 0) + 1; return c;
}
'''


def apply(s, r1):
    s = r1(s, "function footGoals(sq) {", CODE.strip() + "\nfunction footGoals(sq) {")
    # football / rocket league: the stats count only the answers up to the end of the block that made the goal
    a = s.index("    const pick = (w, blk) => {\n      const mem = Object.keys(team)")
    b = s.index("      cnt[c] = (cnt[c] || 0) + 1; return c;\n    };", a) + len("      cnt[c] = (cnt[c] || 0) + 1; return c;\n    };")
    s = s[:a] + """    const pick = (w, blk) => {
      const mem = Object.keys(team).filter(x => team[x] === w); if (!mem.length) return '';
      const upto = blk && blk.length ? Math.max(...blk.map(x => x.at)) : Infinity, stat = {};
      for (const x of L[w]) { if (x.at > upto || !x.ok) continue; const g = stat[x.sid] || (stat[x.sid] = { ok: 0, dt: 0 }); g.ok++; g.dt += x.dt }
      return scorerPick(mem, stat, cnt, key);
    };""" + s[b:]
    # basketball: the shot goes to the next student in the same turn order
    s = r1(s, "const S = { r: { g: [], n: 0, acc: {} }, b: { g: [], n: 0, acc: {} } };", "const S = { r: { g: [], n: 0, acc: {}, cnt: {} }, b: { g: [], n: 0, acc: {}, cnt: {} } };")
    s = r1(s, "out[e.t] += made; out.ev[k] = { pts: made, by: st.n % 2 ? accu : fast };",
           "out[e.t] += made; out.ev[k] = { pts: made, by: scorerPick(ids, st.acc, st.cnt) };")
    s = r1(s, "  // the shot goes, in turn, to the team's most accurate and fastest students.", "  // the shot goes, in turn with no repeats, to the team's students with the most right answers so far, then the fastest (never one with no right answer).")
    return s

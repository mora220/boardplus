# Dec 24 2026: Rocket League goal moves, as in Mawhiba Test's rocket football (its commits f2afde8, ada56c4, 1484df5 —
# goal explosion with a dome of light, cars blown away, slow motion and a goal camera; scripted Rocket-League plays when a
# car shoots) — plus five more plays, so there are ten. The 4-car teams with a keeper stay as they are in BoardPlus.
import json, os

NEW = r"""
    { id: 'speed', en: 'SPEED FLIP', ar: 'سبيد فليب', L: 22, kc: 1.3, end: 2.3, boost: [[0, 1.25]], tch: [1.3],
      car: [[0, 0, 0, 0, 0, 0], [.35, 4, 0, .03, 0, 0], [.6, 7, .7, 0, .5, 1.4], [.9, 10.5, 1, 0, 1.2, 4.6], [1.1, 13.5, .4, 0, .4, TAU], [1.3, 15.5, 0, 0, 0, TAU], [2.3, 18, 0, 0, 0, TAU]],
      ball: [[0, 'g'], [1.3, 'g']], arc: .5, fly: .5 },
    { id: 'breezi', en: 'BREEZI FLICK', ar: 'بريزي فليك', L: 18, kc: 1.62, end: 2.65, boost: [[.2, 1.05]], tch: [.15, 1.62],
      car: [[0, 0, 0, 0, 0, 0], [.5, 5, 0, 0, 0, 0], [1, 10, 0, 0, 0, 0], [1.2, 11.5, 1.2, .5, Math.PI, 0], [1.4, 12.5, 2, .4, 3 * Math.PI, 0], [1.62, 13.2, 2.2, .2, 5 * Math.PI, -1.6], [1.85, 13.8, 2, 0, 6 * Math.PI, -3.8], [2.1, 14.4, 1, 0, 6 * Math.PI, -TAU], [2.65, 15.4, 0, 0, 6 * Math.PI, -TAU]],
      ball: [[0, 'g'], [.15, 'g'], [.5, 'r', 0, 0], [1.2, 'r', 0, 0], [1.62, 'r', .6, -.3]], arc: 2.6, fly: .75 },
    { id: 'ceil', en: 'CEILING SHOT', ar: 'تسديدة السقف', L: 28, kc: 2.6, end: 3.7, boost: [[.3, 1.4], [2.2, 2.6]], tch: [.4, 2.6],
      car: [[0, 0, 0, 0, 0, 0], [.4, 4, 0, .1, 0, 0], [.8, 7, 2, 1.1, 0, 0], [1.3, 10, 6, 1.4, 0, 0], [1.7, 12, 9, .4, Math.PI, 0], [2, 13.5, 9.4, 0, Math.PI, 0], [2.3, 15, 8, -.2, 1.5 * Math.PI, 0], [2.6, 17, 6, .3, TAU, 0], [3, 19, 3, 0, TAU, 0], [3.7, 21, 0, 0, TAU, 0]],
      ball: [[0, 'g'], [.4, 'g'], [1.2, 'p', 13, 7], [2, 'p', 16, 5.6], [2.6, 'p', 17.6, 6.4]], arc: .7, fly: .55 },
    { id: 'back', en: 'BACKFLIP SHOT', ar: 'شقلبة خلفية', L: 22, kc: 1.75, end: 2.8, boost: [[.4, 1.3]], tch: [.4, 1.75],
      car: [[0, 0, 0, 0, 0, 0], [.4, 4, 0, .05, 0, 0], [.7, 6, 1.2, .6, 0, 0], [1.1, 9, 3.2, .7, 0, 0], [1.4, 11, 4.2, .3, 0, -1.5], [1.75, 12.6, 4.4, 0, 0, -3.6], [2.05, 13.6, 3.4, 0, 0, -5.4], [2.4, 14.6, 1.2, 0, 0, -TAU], [2.8, 15.6, 0, 0, 0, -TAU]],
      ball: [[0, 'g'], [.4, 'g'], [1.1, 'p', 12, 5.5], [1.75, 'p', 13.2, 6.3]], arc: 1.2, fly: .6 },
    { id: 'tornado', en: 'TORNADO SPIN', ar: 'دوّامة الإعصار', L: 24, kc: 2.3, end: 3.4, boost: [[.5, 2.3]], tch: [.4, 1.2, 1.9],
      car: [[0, 0, 0, 0, 0, 0], [.4, 4, 0, .05, 0, 0], [.7, 6.5, 1, .5, 0, 0], [1.1, 9, 3, .7, Math.PI, 0], [1.5, 11.5, 4.4, .8, 3 * Math.PI, 0], [1.9, 14, 5, .8, 5 * Math.PI, 0], [2.3, 16, 5.2, .4, 6 * Math.PI, .6], [2.6, 17, 4.4, 0, 6 * Math.PI, 3.8], [2.9, 17.8, 2.6, 0, 6 * Math.PI, TAU], [3.4, 19, 0, 0, 6 * Math.PI, TAU]],
      ball: [[0, 'g'], [.4, 'g'], [1.2, 'p', 11, 6], [1.9, 'p', 14.6, 7], [2.3, 'p', 16.6, 6.6]], arc: .6, fly: .55 },"""


def apply(s, r1):
    ops = json.load(open(os.path.join(os.path.dirname(__file__), 'rltricks_ops.json'), encoding='utf-8'))
    for _, old, new in ops:
        s = r1(s, old, new)
    s = r1(s, "  const TRK = [\n", "  const TRK = [" + NEW + "\n")
    s = r1(s, "    setGoals(gl) { setTimeout(() => scoreBug(false), 0);", "    trick: id => { G.forceTrk = id },\n    setGoals(gl) { setTimeout(() => scoreBug(false), 0);")
    # every scored goal is one of the ten plays (a missed shot sometimes too), never the same play twice in a row
    return s

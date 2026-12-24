# Dec 24 2026: math tools worked by hand on the board (public/math/mx-hand.js).
#  - while a tool is being moved, the echo of one's own change (every ~80 ms) no longer repaints the whole board, its
#    background and every student's thumbnail: the tool shows itself, and the thumbnails follow half a second later

def apply(s, r1):
    s = r1(s, "syncMap(b + '/tStrokes', T.tMap, () => baseChanged())", "syncMap(b + '/tStrokes', T.tMap, (kind, key) => baseChanged(key))")
    s = r1(s, "function baseChanged() { baseDirty = true;",
              "let baseLater = 0; const mxMine = (map, key) => { const o = key && ACTIVE.has(key) && map.get(key); return !!(o && o.t === 'mx') };          // my own math tool, still in my hand\n"
              "function baseChanged(key) { if (mxMine(T.tMap, key)) { clearTimeout(baseLater); baseLater = setTimeout(() => { baseDirty = true; fBoard && fBoard.mark('t'); queueThumb() }, 500); return } baseDirty = true;")
    s = r1(s, "syncMap(`${b}/sb/${sid}`, S.mine, () => S.board.mark('s'))", "syncMap(`${b}/sb/${sid}`, S.mine, (kind, key) => { if (!mxMine(S.mine, key)) S.board.mark('s') })")
    return s

# Admin panel: the «⛶ ملء الشاشة» button becomes the owner's name «محمد رجب».
def apply(s, r1):
    s = r1(s, '<button class="btn" id="aFull" type="button" style="margin-inline-start:auto">⛶ ملء الشاشة</button></h3>',
           '<span class="aown" style="margin-inline-start:auto;font-weight:800;font-size:15px;opacity:.85">محمد رجب</span></h3>')
    s = r1(s, "    $v('#aFull').onclick = () =>", "    if ($v('#aFull')) $v('#aFull').onclick = () =>")
    s = r1(s, "d.classList.toggle('afull', on); $v('#aFull').textContent =", "d.classList.toggle('afull', on); if ($v('#aFull')) $v('#aFull').textContent =")
    return s

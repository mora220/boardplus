from PIL import Image, ImageDraw
S=8
def color(sz=192):
    W=sz*S; im=Image.new('RGBA',(W,W),'#7c5cff'); d=ImageDraw.Draw(im)
    # symbol from favicon (48-unit grid, content spans ~9..40) scaled into the middle ~62% of the tile
    k=W*0.62/31; ox=(W-31*k)/2-9*k; oy=(W-29.4*k)/2-11*k
    P=lambda x,y:(ox+x*k,oy+y*k)
    d.rounded_rectangle([P(9.5,11),P(38.5,31)],radius=3.5*k,fill='white')
    d.line([P(15,21.5),P(19.6,25.7),P(29,15.6)],fill='#ff5a6a',width=int(3.6*k),joint='curve')
    for (x,y) in [(15,21.5),(29,15.6)]:
        r=1.8*k; cx,cy=P(x,y); d.ellipse([cx-r,cy-r,cx+r,cy+r],fill='#ff5a6a')
    d.rounded_rectangle([P(12,34.5),P(36,38.5)],radius=2*k,fill=(255,255,255,140))
    d.rounded_rectangle([P(31,32.6),P(40,40.4)],radius=2*k,fill='#ffd23f')
    return im.resize((sz,sz),Image.LANCZOS)
def outline(sz=32):
    W=sz*S; im=Image.new('RGBA',(W,W),(0,0,0,0)); d=ImageDraw.Draw(im); w=(255,255,255,255)
    k=W/32
    P=lambda x,y:(x*k,y*k)
    d.rounded_rectangle([P(3,4),P(29,22)],radius=3*k,outline=w,width=int(2*k))
    d.line([P(9,13.5),P(13.5,17.5),P(22,9)],fill=w,width=int(2.4*k),joint='curve')
    for (x,y) in [(9,13.5),(22,9)]:
        r=1.2*k; cx,cy=P(x,y); d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=w)
    d.rounded_rectangle([P(4,25),P(20,28)],radius=1.5*k,fill=w)
    d.rounded_rectangle([P(22,23.5),P(28.5,29.5)],radius=1.6*k,fill=w)
    im=im.resize((sz,sz),Image.LANCZOS)
    px=im.load()
    for y in range(sz):
        for x in range(sz):
            a=px[x,y][3]; px[x,y]=(255,255,255,a)
    return im
import sys
out=sys.argv[1]
color().save(out+'/color.png'); outline().save(out+'/outline.png')

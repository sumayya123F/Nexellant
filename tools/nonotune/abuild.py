import json
from texture import P
from solver import analyse,count
from PIL import Image,ImageDraw,ImageFont
def solve_fix(sol):
    n=len(sol);rc,cc,u,st=analyse(sol);flips=[]
    while u:
        best=None
        for r in range(n):
            for c in range(n):
                if st[r][c]!=-1: continue
                g2=[row[:] for row in sol];g2[r][c]^=1;u2=analyse(g2)[2]
                if best is None or u2<best[0]: best=(u2,r,c)
        _,r,c=best;sol[r][c]^=1;flips.append((r,c));rc,cc,u,st=analyse(sol)
    assert count(rc,cc)==1
    return sol,flips,rc,cc
out=[];rep=[]
for p in P:
    rows=p['rows'];n=len(rows)
    sol=[[1 if ch.isupper() else 0 for ch in row] for row in rows]
    sol,flips,rc,cc=solve_fix(sol)
    rows=[list(r) for r in rows]
    for r,c in flips:   # keep the colour picture identical: only the cell's filled/empty flag changes
        ch=rows[r][c];col=p['pal'].get(ch,p['bg']) if ch!='.' else p['bg']
        nch=('#' if sol[r][c] else '~') if ch in '.#~' else (ch.upper() if sol[r][c] else ch.lower())
        if nch.lower()==nch.upper(): nch=chr(0x100+len(p['pal']))
        nch=nch.upper() if sol[r][c] else nch.lower()
        p['pal'][nch]=col;rows[r][c]=nch
    rows=[''.join(r) for r in rows];p['rows']=rows
    assert [[1 if ch.isupper() else 0 for ch in row] for row in rows]==sol
    colors=[[p['pal'].get(ch,p['bg']) if ch!='.' else p['bg'] for ch in row] for row in rows]
    dens=sum(map(sum,sol))/n/n
    print(f"{p['id']:15} {p['difficulty']:6} {n}x{n} filled {dens:.0%}  flips {flips}")
    out.append(dict(id=p['id'],title=p['title'],difficulty=p['difficulty'],size=n,
        solution=[''.join(map(str,r)) for r in sol],colors=colors,art="owner's image, redrawn as pixel art"))
    rep.append((p,sol,colors,rc,cc,flips))
json.dump({'version':2,'note':'Solving is black/white: 1 = filled, 0 = empty. colors = full-colour reveal for every cell. Each puzzle has exactly one solution and is solvable by row/column logic alone.','puzzles':out},open('puzzles.json','w'),indent=1)
font=ImageFont.load_default(size=13);small=ImageFont.load_default(size=10);big=ImageFont.load_default(size=18)
def panel(p,sol,colors,rc,cc,flips):
    n=len(sol);B=300;cs=B/n;cl=86
    im=Image.new('RGB',(cl+B+24+B+16,cl+B+50),'#fbf8f1');d=ImageDraw.Draw(im)
    d.text((10,8),f"{p['title']} - {p['difficulty']} {n}x{n}",fill='#3b2f2f',font=big)
    oy=40;ox=cl;f=small if n>10 else font;lh=11 if n>10 else 14
    for r in range(n):
        d.text((ox-5,oy+cl+r*cs+cs/2),' '.join(map(str,rc[r])) or '0',fill='#2b2550',font=f,anchor='rm')
    for c in range(n):
        for i,v in enumerate(reversed(cc[c] or [0])):
            d.text((ox+c*cs+cs/2,oy+cl-5-i*lh),str(v),fill='#2b2550',font=f,anchor='ms')
    for r in range(n):
        for c in range(n):
            d.rectangle([ox+c*cs,oy+cl+r*cs,ox+(c+1)*cs,oy+cl+(r+1)*cs],fill='#ffffff',outline='#c9c3e0')
    for i in range(0,n+1,5):
        d.line([ox,oy+cl+i*cs,ox+B,oy+cl+i*cs],fill='#6c63a8',width=2);d.line([ox+i*cs,oy+cl,ox+i*cs,oy+cl+B],fill='#6c63a8',width=2)
    rx=ox+B+24;ry=oy+cl
    for r in range(n):
        for c in range(n):
            d.rectangle([rx+c*cs,ry+r*cs,rx+(c+1)*cs,ry+(r+1)*cs],fill=colors[r][c])
    d.text((rx,oy+cl-8),'solved picture',fill='#8a7a5a',font=small,anchor='ls')
    return im
ps=[panel(*t) for t in rep]
W=ps[0].width;H=ps[0].height;cols=2
sheet=Image.new('RGB',(W*cols+30,(H+10)*((len(ps)+1)//cols)+60),'#f3ede0')
ImageDraw.Draw(sheet).text((15,15),'NONOTUNE - pixel-art puzzles from your images (puzzle with clues | solved picture)',fill='#3b2f2f',font=big)
for i,q in enumerate(ps): sheet.paste(q,(10+(i%cols)*(W+10),50+(i//cols)*(H+10)))
sheet.save('nonotune-puzzles.png');print(sheet.size)

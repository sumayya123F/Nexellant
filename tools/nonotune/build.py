import json
from masks import *
from PIL import Image,ImageDraw,ImageFont
P=[ # id, title, difficulty, mask, file, size, coverage
('gem-easy','Gem','Easy','diamond2','diamond.jpg',5,.5),
('gem','Gem','Medium','diamond3','diamond.jpg',10,.6),
('ring','Ring','Medium','ring','ring.png',10,.5),
('ice-cream','Ice Cream','Medium','ice_cream','ice-cream.png',10,.5),
('burger','Burger','Medium','burger2','burger.jpg',10,.5),
('feather-hat','Feather Hat','Hard','feather_hat','feather-hat.jpg',15,.5),
('bow-hat','Bow Hat','Hard','bow_hat','bow-hat.png',15,.5),
('snow-cabin','Snow Cabin','Hard','snow2','snow-cabin.jpg',15,.4),
('beach','Beach','Hard','beach2','beach.jpg',15,.5),
('mountains','Mountains','Expert','mountains2','mountains.jpg',20,.5),
('sunset-lake','Sunset Lake','Expert','sunset3','sunset-lake.jpg',20,.4),
('lighthouse','Lighthouse','Expert','lighthouse2','lighthouse.jpg',20,.5),
('desert','Desert','Expert','desert2','desert.jpg',20,.4)]
out=[];report=[]
for pid,title,diff,mk,f,n,cov in P:
    a=load(S+f);m=globals()[mk](a);g,col=grid_from_mask(a,m,n,cov=cov,crop=f!='beach.jpg')
    rc,cc,u,st=analyse(g);flips=0
    while u:
        best=None
        for r in range(n):
            for c in range(n):
                if st[r][c]!=-1: continue
                g2=[row[:] for row in g];g2[r][c]^=1
                u2=analyse(g2)[2]
                if best is None or u2<best[0]: best=(u2,r,c)
        _,r,c=best;g[r][c]^=1;flips+=1
        if g[r][c]:
            nb=[col[rr][cc2] for rr,cc2 in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)) if 0<=rr<n and 0<=cc2<n and col[rr][cc2]]
            col[r][c]=nb[0] if nb else '#888888'
        else: col[r][c]=None
        rc,cc,u,st=analyse(g)
    sols=count(rc,cc)
    if flips: print(pid,'adjusted cells:',flips)
    assert u==0 and sols==1,(pid,u,sols)
    out.append({'id':pid,'title':title,'difficulty':diff,'size':n,
      'solution':[''.join(str(v) for v in row) for row in g],
      'colors':[[c for c in row] for row in col],'art':'owner'})
    report.append((pid,title,diff,n,sum(map(sum,g)),g,col,rc,cc))
    print(pid,diff,n,'filled',sum(map(sum,g)),'unique+line-solvable')
json.dump({'version':1,'note':'Solutions: 1 = punched hole (filled), 0 = empty. Each puzzle is solvable by row/column logic alone and has exactly one solution. colors = reveal colour per filled cell.','puzzles':out},open('puzzles.json','w'),indent=1)

# preview sheet: blank grid with clues | music-box reveal
font=ImageFont.load_default(size=13);small=ImageFont.load_default(size=10);big=ImageFont.load_default(size=18)
def panel(t):
    pid,title,diff,n,_,g,col,rc,cc=t
    B=300;cs=B/n;cl=70
    im=Image.new('RGB',(cl+B+20+B+20,cl+B+46),'#fbf8f1');d=ImageDraw.Draw(im)
    d.text((10,8),f'{title} - {diff} {n}x{n}',fill='#3b2f2f',font=big)
    oy=40;ox=cl
    for r in range(n):
        txt=' '.join(map(str,rc[r])) or '0'
        d.text((ox-6,oy+cl+r*cs+cs/2),txt,fill='#3b2f2f',font=small if n>10 else font,anchor='rm')
    for c in range(n):
        vals=cc[c] or [0]
        for i,v in enumerate(reversed(vals)):
            d.text((ox+c*cs+cs/2,oy+cl-6-i*11),str(v),fill='#3b2f2f',font=small,anchor='ms')
    for r in range(n+1):
        w=2 if r%5==0 else 1
        d.line([ox,oy+cl+r*cs,ox+B,oy+cl+r*cs],fill='#b9ab90',width=w)
    for c in range(n+1):
        w=2 if c%5==0 else 1
        d.line([ox+c*cs,oy+cl,ox+c*cs,oy+cl+B],fill='#b9ab90',width=w)
    # music-box roll reveal
    rx=ox+B+20;ry=oy+cl
    d.rounded_rectangle([rx,ry,rx+B,ry+B],8,fill='#efe3c8',outline='#c9b48a')
    for r in range(n):
        d.line([rx+4,ry+r*cs+cs/2,rx+B-4,ry+r*cs+cs/2],fill='#e2d2ae')
    for r in range(n):
        for c in range(n):
            if g[r][c]:
                pad=cs*.1
                d.ellipse([rx+c*cs+pad,ry+r*cs+pad,rx+(c+1)*cs-pad,ry+(r+1)*cs-pad],fill=col[r][c])
    d.text((rx,oy+cl-8),'solved: holes light up',fill='#8a7a5a',font=small,anchor='ls')
    return im
ps=[panel(t) for t in report]
W=ps[0].width;H=ps[0].height;cols=2
sheet=Image.new('RGB',(W*cols+30,(H+10)*((len(ps)+1)//cols)+60),'#f3ede0')
ImageDraw.Draw(sheet).text((15,15),'NONOTUNE - first puzzles from your art (puzzle with clues  |  solved music-box reveal)',fill='#3b2f2f',font=big)
for i,p in enumerate(ps): sheet.paste(p,(10+(i%cols)*(W+10),50+(i//cols)*(H+10)))
sheet.save('nonotune-puzzles.png');print(sheet.size)

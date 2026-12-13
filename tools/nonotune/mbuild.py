# Builds the giant murals into puzzles.json (run after abuild.py, in the same folder as its puzzles.json).
# Each 40x40 mural is cut into four 20x20 pieces; every piece must have exactly one solution and be
# solvable by row/column logic alone. Where a piece is not, cells are flipped filled<->empty while the
# colour picture stays identical (same rule as abuild.py).
import json
from PIL import Image,ImageDraw,ImageFont
from murals import MURALS
from solver import analyse,count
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
    return sol,flips
data=json.load(open('puzzles.json'))
data['puzzles']=[p for p in data['puzzles'] if p['difficulty']!='Mural'];data['murals']=[]
sheet=[]
for m in MURALS:
    rows=[list(r) for r in m['rows']];pal=m['pal'];assert len(rows)==40 and all(len(r)==40 for r in rows)
    ids=[]
    for k,(r0,c0) in enumerate([(0,0),(0,20),(20,0),(20,20)]):
        sub=[[1 if rows[r0+r][c0+c].isupper() else 0 for c in range(20)] for r in range(20)]
        sub,flips=solve_fix(sub)
        for r,c in flips:
            ch=rows[r0+r][c0+c];col=pal[ch];nch=chr(0x100+len(pal));nch=nch.upper() if sub[r][c] else nch.lower()
            if nch.upper()==nch.lower(): nch=('#' if sub[r][c] else '~')+str(len(pal))   # fallback, never expected
            pal[nch]=col;rows[r0+r][c0+c]=nch
        colors=[[pal[rows[r0+r][c0+c]] for c in range(20)] for r in range(20)]
        pid=f"{m['id']}-{k+1}";ids.append(pid)
        print(f"{pid:16} filled {sum(map(sum,sub))/400:.0%}  flips {flips}")
        data['puzzles'].append(dict(id=pid,title=f"{m['title']} (part {k+1})",difficulty='Mural',size=20,
            solution=[''.join(map(str,r)) for r in sub],colors=colors,art=m['art']))
    data['murals'].append(dict(id=m['id'],title=m['title'],size=40,pieces=ids))
    sheet.append((m,rows,pal))
json.dump(data,open('puzzles.json','w'),indent=1)
# preview: the four pieces (filled cells) and the joined colour mural
big=ImageFont.load_default(size=18)
for m,rows,pal in sheet:
    cs=9;im=Image.new('RGB',(40*cs*2+60,40*cs+60),'#f3ede0');d=ImageDraw.Draw(im)
    d.text((15,12),f"{m['title']} - 40x40 mural = four 20x20 puzzles (left: filled cells, right: the picture)",fill='#3b2f2f',font=big)
    for r in range(40):
        for c in range(40):
            x=20+c*cs+(6 if c>=20 else 0);y=45+r*cs+(6 if r>=20 else 0)
            d.rectangle([x,y,x+cs-1,y+cs-1],fill='#1d1f4a' if rows[r][c].isupper() else '#ffffff')
            X=40*cs+50+c*cs;d.rectangle([X,45+r*cs,X+cs-1,45+r*cs+cs-1],fill=pal[rows[r][c]])
    im.save(f"{m['id']}.png")

# Texture pass: adds Typer-Quest-like detail (dither, snow, ripples, speckles) to the hand-made scenes.
import hashlib
from art import P
def rnd(*a):
    return int(hashlib.md5(repr(a).encode()).hexdigest()[:8],16)/0xffffffff
def grid(rows): return [list(r) for r in rows]
def rows_of(g): return [''.join(r) for r in g]
def sub(g,rs,frm,to,cond=lambda r,c:True):
    for r in rs:
        for c in range(len(g[r])):
            if g[r][c] in frm and cond(r,c): g[r][c]=to
def speckle(g,rs,frm,to,dens,seed,spread=True):
    for r in rs:
        for c in range(len(g[r])):
            if g[r][c] in frm and rnd(seed,r,c)<dens:
                if spread and any(0<=r+dr<len(g) and 0<=c+dc<len(g) and g[r+dr][c+dc]==to for dr,dc in ((0,-1),(-1,0))): continue
                g[r][c]=to
def checker(g,r,frm,to,phase=0): sub(g,[r],frm,to,lambda rr,c:(c+phase)%2==0)
def dashes(g,r,frm,to,start,length=2,gap=3):
    for c in range(len(g[r])):
        if (c-start)%(length+gap)<length and g[r][c] in frm: g[r][c]=to
X={p['id']:p for p in P}
# Snow Cabin: the sky becomes a filled colour full of empty snowflakes; roof trim becomes an empty outline
p=X['snow-cabin'];g=grid(p['rows'])
sub(g,range(0,11),'.','Q');sub(g,range(15),'W','t')
speckle(g,range(0,11),'Q','w',.22,'snow')
sub(g,[11],'S','H');checker(g,12,'s','H',0);checker(g,12,'S','H',0);sub(g,[12],'S','g');dashes(g,13,'s','H',1,2,4);speckle(g,[14],'s','H',.25,'drift')
p['rows']=rows_of(g);p['pal'].update(Q='#9fd3d3',w='#ffffff',t='#fbfbfb',H='#bcdde6',g='#eef8fb')
# Sunset Lake: dithered sky gradient and water ripples
p=X['sunset-lake'];g=grid(p['rows'])
sub(g,[1,2],'o','O');checker(g,3,'o','O',0);checker(g,4,'o','O',1)
dashes(g,10,'a','A',2,2,3);dashes(g,12,'a','A',4,2,3);dashes(g,13,'a','A',0,1,2)
p['rows']=rows_of(g);p['pal'].update(O='#c9391c',A='#c84a22')
# Beach: deep-blue top of the sky dithers into light blue; ripples; foam and sand speckles
p=X['beach'];g=grid(p['rows'])
sub(g,[0],'k','K');checker(g,1,'k','K',0);checker(g,2,'k','K',1);checker(g,3,'k','K',0)
speckle(g,[4],'k','K',.2,'sky')
dashes(g,9,'S','w',0,2,3);dashes(g,10,'S','w',3,2,3);dashes(g,11,'S','w',1,2,3)
speckle(g,[13,14],'n','N',.35,'sand');speckle(g,[12],'S','f',.2,'foam')
p['rows']=rows_of(g);p['pal'].update(K='#0b5fb0',N='#cfc4a8',f='#e9f3f1')
# Lighthouse: sky dithers from orange into a filled red band; sea ripples; cliff speckles; light beam
p=X['lighthouse'];g=grid(p['rows'])
checker(g,8,'o','Q',0);checker(g,9,'o','Q',1);sub(g,[10],'o','Q');sub(g,[11],'q','Q')
speckle(g,[10,11],'Q','q',.18,'sky2')
for r,st in ((13,0),(14,2),(15,4),(16,1)): dashes(g,r,'S','r',st,2,4)
speckle(g,range(13,20),'P','p',.12,'cliff')
for r,c0 in ((3,8),(4,8)):
    for c in range(c0,c0+3):
        if g[r][c]=='o': g[r][c]='b'
p['rows']=rows_of(g);p['pal'].update(Q='#e05a45',b='#ffe3a6')
# Mountains: rock texture, flowers in the meadow, extra trees
p=X['mountains'];g=grid(p['rows'])
speckle(g,range(5,12),'DM','m',.16,'rock');speckle(g,range(12,20),'G','g',.2,'flowers')
speckle(g,range(12,19),'G','T',.06,'trees')
p['rows']=rows_of(g);p['pal'].update(m='#b9c7cb',g='#f3d36b')
# Desert: sky dithers from deep orange (filled) at the top to light; ground pebbles
p=X['desert'];g=grid(p['rows'])
sub(g,[0],'y','Y');checker(g,1,'y','Y',0);checker(g,2,'y','Y',1);speckle(g,[3],'y','Y',.3,'ds')
speckle(g,range(11,15),'H','h',.12,'hills')
p['rows']=rows_of(g);p['pal'].update(Y='#e9783e')
# Birds at Dawn: peach sky dithers into a filled pink band; misty treeline; poppy-meadow flowers
p=X['meadow-birds'];g=grid(p['rows'])
checker(g,5,'p','Q',0);checker(g,6,'q','Q',1);sub(g,[7,8,9],'q','Q');speckle(g,[8,9],'Q','q',.2,'pink')
checker(g,12,'f','F',0)
speckle(g,range(13,20),'G','v',.12,'poppy');speckle(g,range(13,20),'G','r',.12,'poppy2');speckle(g,range(13,20),'G','w',.06,'daisy')
p['rows']=rows_of(g);p['pal'].update(Q='#e59a93',F='#7fb3ba',r='#e04a3a')

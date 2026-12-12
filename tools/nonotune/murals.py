# Giant murals: four 20x20 puzzles that join into one 40x40 picture (and four verses of one song).
# Each mural starts from one of the owner's images quantised to 40x40 (uppercase = filled, lowercase = empty),
# then gets a Typer-Quest-style texture pass so no quarter is a big solid block.
from texture import rnd,grid,rows_of,sub,speckle,checker,dashes

MURALS=[]

# Island Shore: the owner's beach image as a 40x40 mural
pal={'C': '#0088e2', 'e': '#66d8e5', 'a': '#dfe7e2', 'h': '#c4d9ce', 'G': '#0cd1f7', 'F': '#058558', 'D': '#709a7c'}
pal.update(k='#8fd3f5',w='#ffffff',W='#0a6fc0',N='#c9bb98',S='#ef8f74',r='#a5ecf6')
g=grid([
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCeaCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCChaaahheeCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCaaaaaaaaahCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCChhaaaaaaheCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCeaaaGCCCCCCC',
    'CCCCCCeeGCCCCCCCCCCCCCCCCCCGhaaaeCCCCCCC',
    'CCCCChaaaheGCCCCCCCCCCCCCGeaaaaaeCCCCCCC',
    'CCCCeaaaaaaaaGCCCCCCCCCGeaaaaaaaaeGGCCCC',
    'GGGGhaaaaaaheGGGGGGGGGGeaaaaaaaaaaaaGGGG',
    'GGGGGeeGGGGGGGGGGGGGGGeaaaaaaaaaaaheGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGeeeeGeGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGeaeeGGGGG',
    'GGGGGGGGGGGGCFFGGGGGGGGGGGGGGGGehahGGGGG',
    'GGGGGGGGGGGCFFFFFFFFCGGGGGGGGGGCCCCCGGGG',
    'CFFFFFFFCFFFFFFFFFFFFFFFCCFFFFFFFFFFFFFF',
    'DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDeeDD',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
    'eGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGeee',
    'eeeGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGeeeeeh',
    'hheeeGGGGGGGGGGGGGGGGGGGGGGGGGGGeeeehhhh',
    'hhhhheeeeGGGGGGGGGGGGGGGGGGGGeeehhhhhhhh',
    'hhhhhhhheeeeeeeeeeeeeeeeeeeeehhhhhhhhhhh',
    'aahhhhhhhhhhhhheehheeehhhhhhaaahhhhhhhah',
    'haaahaaaaaaaaaaaahhhhaaaaaahaaahhhhhhhhh',
    'hhaahhhaaaaaaaaaaaaaaaaaaaaaahhhhhhhhhhh',
    'hhhaahhaaaaaaaaaaaaaaaaaaaaaaaahhhhhhhaa',
    'aahhhhhahaaaaaaaaaaaaaaaaaaaahahhhhhaaaa',
    'aaaaaahhhhhaaaaaaaaaaaaaaaahhhhaaaaaaaaa',
    'aaaaaaaaaahaaaaaaaaaaaaaahhhaaaaaaaaaaaa',
    'aaaaaaaaaaaahhaaaaaaaaahhhaaaaaaaaaaaaaa',
    'aaaaaaaaaaaaaahaaaaaahaaaaaaaaaaaaaaaaaa',
    'aaaaaaaaaaaaaaahaaahaaaaaaaaaaaaaaaaaaaa',
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
])
# sky: a deep-blue band at the very top, pale haze dithered in towards the horizon
sub(g,[0],'C','W')
speckle(g,range(1,9),'C','k',.07,'sky')
for r in (9,10,11): checker(g,r,'CG','k',r%2)
speckle(g,[12,13,14],'G','k',.33,'haze')
# white gulls (empty V shapes) in the sky
for r,c in [(1,4),(3,33),(5,25),(7,10),(2,16),(4,37)]:
    for dr,dc in ((0,0),(0,2),(1,1)):
        if g[r+dr][c+dc] in 'CW': g[r+dr][c+dc]='w'
# sea: ripple dashes, closer together towards the shore
for r,(start,length,gap) in zip(range(19,28),[(0,2,6),(4,2,6),(1,3,5),(5,2,5),(2,3,4),(0,2,4),(3,3,3),(1,2,3),(0,3,3)]):
    dashes(g,r,'G','r',start,length,gap)
# sand: diagonal wind ripples (4 filled, 2 empty on every row) and a few shells
for r in range(30,40):
    dashes(g,r,'a','N',r%6,4,2)
for r,c in [(33,6),(36,18),(34,31),(38,36),(31,23)]:
    if g[r][c] in 'aN': g[r][c]='S'
MURALS.append(dict(id='mural-shore',title='Island Shore',pal=pal,rows=rows_of(g),art="owner's beach image as a 40x40 mural"))

# Hand-made NONOTUNE pixel art based on the owner's images.
# Uppercase letter = filled cell, lowercase letter or '.' = empty cell (the letter still gives its reveal colour).
def circle_scene(n,r0):
    c=(n-1)/2;g=[]
    for r in range(n):
        row=[]
        for k in range(n):
            row.append('k' if (r-c)**2+(k-c)**2<=r0*r0 else '.')
        g.append(row)
    for r in range(n):
        for k in range(n):
            if g[r][k]=='k' and any(not(0<=r+dr<n and 0<=k+dk<n) or g[r+dr][k+dk]=='.' for dr,dk in ((1,0),(-1,0),(0,1),(0,-1))):
                g[r][k]='F'
    return g
def paint(g,r,k,ch):
    if 0<=r<len(g) and 0<=k<len(g) and g[r][k] not in '.F': g[r][k]=ch
def mountains():
    n=20;g=circle_scene(n,9.6)
    for apex_r,apex_c,ch,depth in ((1,10,'D',4),(6,4,'M',2),(5,16,'M',2)):   # back peak first, then the two front mountains
        for r in range(apex_r,13):
            w=r-apex_r
            for k in range(apex_c-w,apex_c+w+1): paint(g,r,k,ch)
        for r in range(apex_r,apex_r+depth):          # snow cap (empty cells)
            w=r-apex_r
            for k in range(apex_c-w,apex_c+w+1): paint(g,r,k,'n')
        w=depth
        for k in range(apex_c-w,apex_c+w+1,2): paint(g,apex_r+depth,k,'n')   # snow drips
    for r in range(9,n):                                    # back hill (right) and meadow
        for k in range(n):
            if r>=12 or (r>=9 and k>=11+(12-r)*2-3): paint(g,r,k,'H' if r<12 else 'G')
    for r,k in ((12,7),(13,7),(14,6),(15,6),(16,7),(17,8),(18,8),(19,7)): paint(g,r,k,'a')   # winding path
    for r,k in ((12,3),(12,4),(13,3),(11,14),(11,15),(15,13),(16,13),(16,14),(17,3),(18,4),(14,16)): paint(g,r,k,'T')
    return [''.join(row) for row in g]
def sunset():
    return [
".....FFFFF.....",
"...FFoooooFF...",
"..FWWooooKooF..",
".FWWWoooooKooF.",
".FooooYYYooWWF.",
"FooooYYYYYoWWWF",
"FNNoMYYYYYMNoNF",
"FNNNMMYYYMMNNNF",
"FMNNNMMMMMNNNMF",
"FaaaaRRRRRaaaaF",
".FaaaaRRRaaaaF.",
".FaRRaaRaaRRaF.",
"..FaaaaRaaaaF..",
"...FFaaaaaFF...",
".....FFFFF....."]
P=[
dict(id='gem-easy',title='Gem',difficulty='Easy',bg='#2a1660',pal=dict(P='#c44ee0',B='#3b5bdb',p='#f2b8ff'),rows=[
".PPP.",
"PPpPP",
"BBBBB",
".BBB.",
"..B.."]),
dict(id='ice-cream-easy',title='Ice Cream',difficulty='Easy',bg='#cdeefa',pal=dict(R='#d9213b',P='#f7a8d8',p='#ffffff',C='#e5c38c'),rows=[
"..R..",
".PpP.",
"PPPPP",
".CCC.",
"..C.."]),
dict(id='ring',title='Ring',difficulty='Medium',bg='#fdfbf6',pal=dict(B='#2f7de1',b='#bfe6ff',G='#e0a82e',D='#a8691c',V='#9b6bd6',y='#f8e08a'),rows=[
"...BBBB...",
"..BBbBBB..",
"..DBBBBD..",
".GVGDDGVG.",
"GGD....DGG",
"GD......DG",
"GD......DG",
"GGD....DGG",
".GGGyyGGG.",
"...GGGG..."]),
dict(id='burger',title='Burger',difficulty='Medium',bg='#fffdf8',pal=dict(O='#ef9a45',s='#fbe7c4',R='#ee5b4f',Y='#f9c440',M='#4e2a14',L='#8cc63f',l='#d9f2a6'),rows=[
"...OOOO...",
".OOsOOOsO.",
"OOOOOsOOOO",
"OsOOOOOOsO",
".RRRRRRRR.",
"YYYYYYYYYY",
"MMMMYYMMMM",
"LLlLLlLLlL",
".OOOOOOOO.",
"..OOOOOO.."]),
dict(id='feather-hat',title='Feather Hat',difficulty='Medium',bg='#fbfbfb',pal=dict(R='#c9342b',r='#f4a39b',K='#1b1b1b',k='#6d6d6d',G='#7a7a7a'),rows=[
"........R.",
".......RR.",
"......RRR.",
"......RrR.",
".......RR.",
"...KKKKRR.",
"...KkKKKK.",
"...KKKKKK.",
".GGGGGGGGG",
"KKKKKKKKK."]),
dict(id='bow-hat',title='Bow Hat',difficulty='Medium',bg='#fbfbfb',pal=dict(G='#6a9a3a',R='#c0262a',B='#8a8ff0',Y='#f2c230',o='#e39a3c'),rows=[
"..........",
"....GGGG..",
"...GGGGGG.",
"...GGGGGG.",
"BB.BRRRRR.",
"BBYBRRRRR.",
"BB.BGGGGG.",
"GGGGGGGGGG",
"GooooooooG",
".GGGGGGGG."]),
dict(id='snow-cabin',title='Snow Cabin',difficulty='Hard',bg='#acd9d8',pal=dict(n='#eaf5f8',T='#1f3a2d',W='#f5f5f5',R='#b41c16',c='#f5e6c8',K='#2a0b0b',d='#ffffff',B='#4a2a1a',S='#cfe7ee',s='#eef8fb'),rows=[
".n.....W.....n.",
".T....WRW....T.",
"nnn..WRRRW..nnn",
"TTT.WRRcRRW.TTT",
"TTTWRRRRRRRWTTT",
"nnnWRRRRRRRWnnn",
"TTTRKKRRRKKRTTT",
"TTTRKKRdRKKRTTT",
"nnnRRRRdRRRRnnn",
"TTTRRRRdRRRRTTT",
".B.RRRRdRRRR.B.",
"SSSSSSSSSSSSSSS",
"sSSssSSSSSssSSs",
"sssssssssssssss",
"sssssssssssssss"]),
dict(id='sunset-lake',title='Sunset Lake',difficulty='Hard',bg='#efe6d8',pal=dict(F='#f2dcc0',o='#e65a2a',W='#f6efe6',K='#6b2f2a',Y='#f3c45c',N='#b4561a',M='#6b2f2a',a='#e3622d',R='#f09a55'),rows=sunset()),
dict(id='beach',title='Beach',difficulty='Hard',bg='#1f8fe0',pal=dict(k='#1f8fe0',W='#ffffff',I='#1f7a4a',d='#efe6cf',S='#2fd0e6',w='#9cecf5',F='#e9f3f1',n='#e8e2d4'),rows=[
"kkkkkkkkkkkkkkk",
"kkWWkkkkkkkkkkk",
"kWWWWkkkkkWWkkk",
"kkkkkkkkWWWWWkk",
"kkkkkkkkkkkkkkk",
"kkkIIIkkkIIIkkk",
"IIIIIIIIIIIIIII",
"ddddddddddddddd",
"SSSSSSSSSSSSSSS",
"SSSwwSSSSSwwSSS",
"SSSSSSSwwSSSSSS",
"SSwwSSSSSSSSwwS",
"FFSSSSSSSSSSSFF",
"nFFFSSSSSSSFFFn",
"nnnFFFFFFFFFnnn"]),
dict(id='lighthouse',title='Lighthouse',difficulty='Expert',bg='#e0c7ae',pal=dict(o='#ef9a52',q='#e2574a',R='#e4301f',Y='#f5b041',g='#fbe6c8',W='#f6dcc0',K='#5a1f2b',c='#f3c69b',U='#f2b98a',S='#d8443a',r='#f5a37a',P='#4d1c3b',p='#7a3a62'),rows=[
"oooooRoooooooooooooo",
"ooooRRRooooooooooooo",
"oooRRRRRoooooooooooo",
"oooYgggYoooWWWoooooo",
"oooYgggYooWWWWWooWoo",
"ooKKKKKKKoooooooWWWo",
"oooKRRRKoooooooWWWWW",
"oooKcccKoooooooooooo",
"oooKRRRKoooooooooooo",
"oooKcKcKooooooUUUooo",
"PPoKRRRKoooooUUUUUoo",
"PPPKcccKqqqqqUUUUUqq",
"PPPKRRRKSSSSSSSSSSSS",
"PPPKcKcKSSSSSrrrSSSS",
"PPPPPPPPPPSSSSrSSSSS",
"PPPPPPPPPPPPSSSSSSSS",
"PPpPPPPPPPPPPPPSSSSS",
".PPPPPpPPPPPPPPPPPS.",
"..PPPPPPPPPPpPPPPP..",
"....PPPPPPPPPPPPP..."]),
dict(id='mountains',title='Mountains',difficulty='Expert',bg='#dceeee',pal=dict(F='#c3dde3',k='#a9d8ee',M='#7f98a0',D='#5f7f86',n='#f1f6f8',H='#4f8a5c',G='#8bb15f',a='#c9a06a',T='#1f4a2c'),rows=mountains()),
dict(id='desert',title='Desert',difficulty='Expert',bg='#f4a365',pal=dict(y='#f4a365',z='#f8c58f',C='#3a1c17',o='#f08a4b',M='#c9604f',h='#d77a5c',H='#9e4637',g='#c8664e',B='#3a1a15',e='#6e3027'),rows=[
"yyyyyyyyyyyyyyyyyyyy",
"yyyyyyzzzzzyyyyyyyyy",
"yyCCyyyyyyyyyyyyyyyy",
"yyCCyyyyyyyzzzyCCyyy",
"yyCCyCyyyyyyyyyCCyyy",
"yyCCyCyyyyyyyyyCCyCy",
"CyCCyCyyyoooyCyCCyCy",
"CyCCyCyooooooCyCCyCy",
"CyCCCCoCCooooCoCCCCo",
"CCCCMMooCoMMoCCCCMMo",
"MMCCMMMMCMMMMMMCCMMM",
"hhCChhhMMMhhhhhCChhh",
"HHCCHHhhhhHHHHHCCHHH",
"HHCCHHHHhhHHHHHCCHHH",
"HHCCHHHHHHHHgHHHHgHH",
"BBBBBBeBBBBBBBeBBBBB",
"BBBeBBBBBBBeBBBBBBeB",
"BBBBBBBBeBBBBBBBBBBB",
"BeBBBBBBBBBBBBeBBBBB",
"BBBBBBBeBBBBBBBBBBeB"]),
dict(id='meadow-birds',title='Birds at Dawn',difficulty='Expert',bg='#f6cfa6',pal=dict(p='#f6cfa6',q='#eba39a',K='#2b2f33',U='#fff4d6',T='#8aa3a4',t='#c7d6d6',f='#a9d3d8',G='#3f7f86',v='#8b6fc0',w='#ffffff'),rows=[
"pppppppppppppppppppp",
"pKKpKKpppppppppppppp",
"pppKpppppppKKpKKpppp",
"pppppppppppppKpppppp",
"ppppppppppppppppKKpK",
"pppKKpKKpppppppppKpp",
"qqqqqKqqqUUUqqqqqqqq",
"qqqqqqqqUUUUUqqqqqqq",
"qKKqKKqqUUUUUqqKKqKK",
"qqqKqqqqqUUUqqqqqKqq",
"qTTqqqTTTqqqqqqTTqTT",
"TTTTtTTTTTTtttTTTTTT",
"ffffffffffffffffffff",
"GGfGGGGGfGGGGfGGGGfG",
"GGGvGGGGGGGGvGGGGGGG",
"GvGGGGwGGGGGGGGGwGGG",
"GGGGGGGGGvGGGGGGGGvG",
"GGwGGGGGGGGGGvGGGGGG",
"GGGGGvGGGGGGGGGGwGGG",
"GGGGGGGGGGGwGGGGGGGG"]),
]

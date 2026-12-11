# Colour nonogram solver. Cell values: 0 = background (empty), 1..K = colours.
# Clue = list of (length, colour). Same-colour neighbouring blocks need a gap; different colours may touch.
def cclues(line):
    out=[];prev=0;ln=0
    for v in line:
        if v==prev and v: ln+=1
        else:
            if prev: out.append((ln,prev))
            prev=v;ln=1 if v else 0
    if prev: out.append((ln,prev))
    return out

def line_solve(clue,dom,full):
    # dom: list of bitmasks of possible values per cell; returns new list or None
    n=len(dom);k=len(clue);E=1
    ok=[[False]*(k+1) for _ in range(n+2)]
    ok[n][k]=True
    def fits(i,j):
        L,c=clue[j];end=i+L;b=1<<c
        if end>n: return None
        for t in range(i,end):
            if not dom[t]&b: return None
        if j+1<k and clue[j+1][1]==c:
            if end>=n or not dom[end]&E: return None
            return end+1
        return end
    nxt={}
    for i in range(n,-1,-1):
        for j in range(k,-1,-1):
            if i==n: ok[i][j]=(j==k);continue
            v=False
            if dom[i]&E and ok[i+1][j]: v=True
            if j<k:
                e=fits(i,j)
                if e is not None and e<=n and ok[e][j+1]: v=True
            ok[i][j]=v
    if not ok[0][0]: return None
    poss=[0]*n
    reach=[[False]*(k+1) for _ in range(n+2)];reach[0][0]=True
    for i in range(n):
        for j in range(k+1):
            if not reach[i][j]: continue
            if dom[i]&E and ok[i+1][j]: reach[i+1][j]=True;poss[i]|=E
            if j<k:
                e=fits(i,j)
                if e is not None and e<=n and ok[e][j+1]:
                    L,c=clue[j]
                    for t in range(i,i+L): poss[t]|=1<<c
                    if e==i+L+1: poss[i+L]|=E
                    reach[e][j+1]=True
    return [dom[t]&poss[t] for t in range(n)]

def propagate(rc,cc,g):
    R=len(rc);C=len(cc);ch=True
    while ch:
        ch=False
        for r in range(R):
            nl=line_solve(rc[r],g[r],None)
            if nl is None or 0 in nl: return None
            if nl!=g[r]: g[r]=nl;ch=True
        for c in range(C):
            col=[g[r][c] for r in range(R)]
            nl=line_solve(cc[c],col,None)
            if nl is None or 0 in nl: return None
            if nl!=col:
                for r in range(R): g[r][c]=nl[r]
                ch=True
    return g

def single(m): return m&(m-1)==0
def analyse(grid,K):
    R=len(grid);C=len(grid[0]);ALL=(1<<(K+1))-1
    rc=[cclues(row) for row in grid];cc=[cclues([grid[r][c] for r in range(R)]) for c in range(C)]
    g=propagate(rc,cc,[[ALL]*C for _ in range(R)])
    unknown=sum(not single(v) for row in g for v in row)
    return rc,cc,unknown,g

def count(rc,cc,K,g=None,limit=2):
    R=len(rc);C=len(cc);ALL=(1<<(K+1))-1
    if g is None: g=[[ALL]*C for _ in range(R)]
    g=propagate(rc,cc,[row[:] for row in g])
    if g is None: return 0
    for r in range(R):
        for c in range(C):
            if not single(g[r][c]):
                tot=0;m=g[r][c]
                for v in range(K+1):
                    if m>>v&1:
                        g2=[row[:] for row in g];g2[r][c]=1<<v
                        tot+=count(rc,cc,K,g2,limit-tot)
                        if tot>=limit: return tot
                return tot
    return 1

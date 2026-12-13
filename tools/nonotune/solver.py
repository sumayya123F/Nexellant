# Nonogram line solver + uniqueness counter
def clues(line):
    out=[];c=0
    for v in line:
        if v: c+=1
        elif c: out.append(c);c=0
    if c: out.append(c)
    return out

def line_solve(clue,line):
    n=len(line);k=len(clue)
    ok=[[False]*(k+1) for _ in range(n+2)]
    ok[n][k]=True; ok[n+1][k]=True
    def blockfits(i,j):
        L=clue[j];end=i+L
        if end>n: return None
        for t in range(i,end):
            if line[t]==0: return None
        if end<n and line[end]==1: return None
        return end
    for i in range(n-1,-1,-1):
        for j in range(k,-1,-1):
            v=False
            if line[i]!=1 and ok[i+1][j]: v=True
            if not v and j<k:
                end=blockfits(i,j)
                if end is not None:
                    nxt=end if end==n else end+1
                    if ok[nxt][j+1]: v=True
            ok[i][j]=v
    if not ok[0][0]: return None
    can0=[False]*n;can1=[False]*n
    reach=[[False]*(k+1) for _ in range(n+2)];reach[0][0]=True
    for i in range(n):
        for j in range(k+1):
            if not reach[i][j]: continue
            if line[i]!=1 and ok[i+1][j]:
                reach[i+1][j]=True;can0[i]=True
            if j<k:
                end=blockfits(i,j)
                if end is not None:
                    nxt=end if end==n else end+1
                    if ok[nxt][j+1]:
                        for t in range(i,end): can1[t]=True
                        if end<n: can0[end]=True
                        reach[nxt][j+1]=True
    res=[]
    for i in range(n):
        if can0[i] and can1[i]: res.append(-1)
        elif can1[i]: res.append(1)
        else: res.append(0)
    return res

def propagate(rc,cc,g):
    R=len(rc);C=len(cc)
    changed=True
    while changed:
        changed=False
        for r in range(R):
            if -1 not in g[r]: 
                if clues(g[r])!=rc[r]: return None
                continue
            nl=line_solve(rc[r],g[r])
            if nl is None: return None
            if nl!=g[r]: g[r]=nl;changed=True
        for c in range(C):
            col=[g[r][c] for r in range(R)]
            if -1 not in col:
                if clues(col)!=cc[c]: return None
                continue
            nl=line_solve(cc[c],col)
            if nl is None: return None
            if nl!=col:
                for r in range(R): g[r][c]=nl[r]
                changed=True
    return g

def count(rc,cc,g=None,limit=2):
    R=len(rc);C=len(cc)
    if g is None: g=[[-1]*C for _ in range(R)]
    g=propagate(rc,cc,[row[:] for row in g])
    if g is None: return 0
    for r in range(R):
        for c in range(C):
            if g[r][c]==-1:
                tot=0
                for v in (1,0):
                    g2=[row[:] for row in g];g2[r][c]=v
                    tot+=count(rc,cc,g2,limit-tot)
                    if tot>=limit: return tot
                return tot
    return 1

def analyse(grid):
    R=len(grid);C=len(grid[0])
    rc=[clues(row) for row in grid];cc=[clues([grid[r][c] for r in range(R)]) for c in range(C)]
    g=propagate(rc,cc,[[-1]*C for _ in range(R)])
    unknown=sum(v==-1 for row in g for v in row)
    return rc,cc,unknown,g

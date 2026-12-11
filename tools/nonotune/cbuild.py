import json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
from csolver import analyse,count,cclues
S='src/'
def load_full(path):
    im=Image.open(path)
    if im.mode=='RGBA':
        bg=Image.new('RGBA',im.size,(255,255,255,255));bg.alpha_composite(im);im=bg
    return im.convert('RGB')
def border_col(a):
    b=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]);return np.median(b,0)
def squareify(im,mode,box=None):
    if box: im=im.crop(box)
    W,H=im.size
    if mode=='crop':
        s=min(W,H);return im.crop(((W-s)//2,(H-s)//2,(W-s)//2+s,(H-s)//2+s))
    a=np.asarray(im);bc=tuple(int(v) for v in border_col(a))
    s=max(W,H);out=Image.new('RGB',(s,s),bc);out.paste(im,((s-W)//2,(s-H)//2));return out
def kmeans(X,k,seed=0,it=40):
    rng=np.random.default_rng(seed)
    C=[X[rng.integers(len(X))]]
    for _ in range(1,k):
        d=np.min([((X-c)**2).sum(1) for c in C],0);C.append(X[np.argmax(d)])
    C=np.array(C,float)
    for _ in range(it):
        lab=np.argmin(((X[:,None]-C[None])**2).sum(2),1)
        for j in range(k):
            if (lab==j).any(): C[j]=X[lab==j].mean(0)
    return C,lab
def clean(g,n,passes=1):
    for _ in range(passes):
        h=[row[:] for row in g]
        for r in range(n):
            for c in range(n):
                nb=[g[rr][cc] for rr,cc in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)) if 0<=rr<n and 0<=cc<n]
                if g[r][c] not in nb:
                    h[r][c]=max(set(nb),key=nb.count)
        g=h
    return g
def make(path,n,K,mode='crop',box=None,cleanp=1,bgpick=None):
    im=squareify(load_full(S+path),mode,box)
    small=np.asarray(im.resize((n,n),Image.BOX)).astype(float)
    X=small.reshape(-1,3)
    C,lab=kmeans(X,K+1)
    g=lab.reshape(n,n).tolist()
    g=clean(g,n,cleanp)
    # background = cluster closest to border colour of the image
    bc=border_col(np.asarray(im).astype(float)) if bgpick is None else np.array(bgpick,float)
    bgi=int(np.argmin(((C-bc)**2).sum(1)))
    order=[bgi]+[j for j in range(K+1) if j!=bgi]
    remap={old:new for new,old in enumerate(order)}
    g=[[remap[v] for v in row] for row in g]
    pal=['#%02x%02x%02x'%tuple(int(x) for x in C[o]) for o in order]
    # drop unused colours
    used=sorted({v for row in g for v in row}|{0})
    rm={o:i for i,o in enumerate(used)};g=[[rm[v] for v in row] for row in g];pal=[pal[o] for o in used]
    return g,pal
def fix(g,K):
    n=len(g);rc,cc,u,st=analyse(g,K);flips=0
    while u:
        best=None
        for r in range(n):
            for c in range(n):
                if st[r][c]&(st[r][c]-1)==0: continue
                opts={g[rr][cc] for rr,cc in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)) if 0<=rr<n and 0<=cc<n}-{g[r][c]}
                for v in opts:
                    g2=[row[:] for row in g];g2[r][c]=v;u2=analyse(g2,K)[2]
                    if best is None or u2<best[0]: best=(u2,r,c,v)
        if best is None: break
        _,r,c,v=best;g[r][c]=v;flips+=1;rc,cc,u,st=analyse(g,K)
    return g,flips,u
def subject_box(im,t=40,margin=.04):
    a=np.asarray(im).astype(float);bc=border_col(a)
    m=np.sqrt(((a-bc)**2).sum(-1))>t
    H,W=m.shape;m[:int(H*.1),:int(W*.2)]=False  # ignore signatures/dates in the top-left corner
    ys,xs=np.where(m);y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
    my,mx=int(H*margin),int(W*margin)
    return (max(x0-mx,0),max(y0-my,0),min(x1+mx,W),min(y1+my,H))
def make2(path,n,K,mode='pad',subject=False,cleanp=0,sub=8,seed=0):
    im=load_full(S+path)
    if subject: im=im.crop(subject_box(im))
    im=squareify(im,mode)
    big=np.asarray(im.resize((n*sub,n*sub),Image.LANCZOS)).astype(float)
    X=big.reshape(-1,3)
    rng=np.random.default_rng(seed);idx=rng.choice(len(X),min(len(X),6000),replace=False)
    C,_=kmeans(X[idx],K+1,seed)
    lab=np.argmin(((X[:,None]-C[None])**2).sum(2),1).reshape(n*sub,n*sub)
    g=[[int(np.bincount(lab[r*sub:(r+1)*sub,c*sub:(c+1)*sub].ravel(),minlength=K+1).argmax()) for c in range(n)] for r in range(n)]
    if cleanp: g=clean(g,n,cleanp)
    bc=border_col(np.asarray(im).astype(float))
    bgi=int(np.argmin(((C-bc)**2).sum(1)))
    order=[bgi]+[j for j in range(K+1) if j!=bgi]
    remap={old:new for new,old in enumerate(order)};g=[[remap[v] for v in row] for row in g]
    pal=['#%02x%02x%02x'%tuple(int(x) for x in C[o]) for o in order]
    used=sorted({v for row in g for v in row}|{0})
    rm={o:i for i,o in enumerate(used)};g=[[rm[v] for v in row] for row in g];pal=[pal[o] for o in used]
    return g,pal

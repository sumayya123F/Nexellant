import json,sys,numpy as np
from PIL import Image,ImageDraw
from solver import analyse,count,clues

def load(path,maxs=500):
    im=Image.open(path)
    if im.mode=='RGBA':
        bg=Image.new('RGBA',im.size,(255,255,255,255));bg.alpha_composite(im);im=bg
    im=im.convert('RGB');im.thumbnail((maxs,maxs),Image.LANCZOS)
    return np.asarray(im).astype(float)

def lum(a): return a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def dist(a,c): return np.sqrt(((a-np.array(c,float))**2).sum(-1))
def border_bg(a):
    b=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]);return np.median(b,0)

def grid_from_mask(a,mask,n,cov=0.5,crop=True,pad=0):
    H,W=mask.shape
    if crop:
        ys,xs=np.where(mask);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    else: y0,y1,x0,x1=0,H,0,W
    h,w=y1-y0,x1-x0;s=max(h,w)*(1+pad)
    cy,cx=(y0+y1)/2,(x0+x1)/2
    g=[[0]*n for _ in range(n)];col=[[None]*n for _ in range(n)]
    for r in range(n):
        for c in range(n):
            ya=int(round(cy-s/2+r*s/n));yb=int(round(cy-s/2+(r+1)*s/n))
            xa=int(round(cx-s/2+c*s/n));xb=int(round(cx-s/2+(c+1)*s/n))
            ya2,yb2,xa2,xb2=max(ya,0),min(yb,H),max(xa,0),min(xb,W)
            if yb2<=ya2 or xb2<=xa2: continue
            m=mask[ya2:yb2,xa2:xb2];area=(yb-ya)*(xb-xa)
            if m.sum()/area>cov:
                g[r][c]=1;px=a[ya2:yb2,xa2:xb2][m]
                col[r][c]='#%02x%02x%02x'%tuple(int(v) for v in px.mean(0))
    return g,col

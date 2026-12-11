import numpy as np
from convert import *
S='src/'
def m_bg(a,t=45):
    return dist(a,border_bg(a))>t
def no_corner(m,fy,fx):
    m=m.copy();H,W=m.shape;m[:int(H*fy),:int(W*fx)]=False;return m
def ring(a): return m_bg(a,40)
def burger(a): return no_corner(m_bg(a,40),.12,.12)
def feather_hat(a): return m_bg(a,45)
def bow_hat(a): return no_corner(m_bg(a,45),.12,.25)
def ice_cream(a): return no_corner(m_bg(a,45),.08,.25)
def diamond(a):
    return (a[...,2]>150)&(lum(a)>70) | (lum(a)>140)
def mountains(a):
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    inside=(yy-H*.535)**2+(xx-W*.5)**2<(W*.43)**2
    sky=(dist(a,(168,216,236))<35)
    bgc=dist(a,border_bg(a))<20
    return ~sky&~bgc&(inside|(yy<H*.3))
def sunset_lake(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    sun=(r>225)&(g>175)&(b<140)
    dark=lum(a)<120
    return sun|dark
def lighthouse(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    cliff=lum(a)<90
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    tower=(xx>W*.22)&(xx<W*.44)&(yy<H*.72)&(dist(a,border_bg(a))>25)
    return cliff|tower
def snow_cabin(a):
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    bgc=border_bg(a)
    fg=dist(a,(170,220,218))>40
    return fg&(yy<H*.62)|(lum(a)<120)
def beach(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    sea=(g>170)&(b>190)&(r<120)
    island=(g>r+20)&(b<120)
    return sea|island
def meadow_birds(a):
    return lum(a)<95
def desert(a):
    return lum(a)<95
def burger2(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    m=m_bg(a,40)
    tomato=(r>200)&(g<130)&(b<120)&(r-g>90)
    lettuce=(g>r)&(g>140)
    cheese=(r>220)&(g>170)&(b<90)
    return no_corner(m&~tomato&~lettuce,.12,.12)
def burger3(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    m=m_bg(a,40)
    tomato=(r>200)&(g<130)&(b<120)&(r-g>90)
    lettuce=(g>r)&(g>140)
    cheese=(r>220)&(g>170)&(b<90)
    return no_corner(m&~tomato&~lettuce&~cheese,.12,.12)
def diamond2(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    return ((b>190)|(r>190))&(lum(a)>75)
def mountains2(a):
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    inside=(yy-H*.535)**2+(xx-W*.5)**2<(W*.425)**2
    sky=(dist(a,(168,216,236))<35)
    bgc=dist(a,border_bg(a))<14
    return (inside&~sky)|(~inside&~bgc&(yy<H*.25))
def sunset2(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    sun=(r>225)&(g>175)&(b<140)&(g<215)
    mount=(np.maximum(np.maximum(r,g),b)<195)&(r>60)
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    return (sun|mount)&(yy<H*.53)&(yy>H*.15)
def lighthouse2(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    sun=(xx>W*.56)&(xx<W*.84)&(yy>H*.42)&(yy<H*.59)&(r>225)&(g>160)&(b>110)&(b<170)
    return lighthouse(a)|sun
def snow2(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    red=(r>140)&(g<70)&(b<70)
    tree=(g>r)&(lum(a)<90)
    dark=lum(a)<60
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    return (red|tree|dark)&(yy<H*.62)
def beach2(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    sea=(g>170)&(b>190)&(r<120)
    island=(g>r+20)&(b<120)
    cloud=(r>235)&(g>235)&(b>235)
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    return sea|island|(cloud&(yy<H*.4))
def desert2(a): return lum(a)<92
def fill_holes(m):
    from collections import deque
    H,W=m.shape;seen=np.zeros_like(m,bool);q=deque()
    for y in range(H):
        for x in (0,W-1):
            if not m[y,x] and not seen[y,x]: seen[y,x]=True;q.append((y,x))
    for x in range(W):
        for y in (0,H-1):
            if not m[y,x] and not seen[y,x]: seen[y,x]=True;q.append((y,x))
    while q:
        y,x=q.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<H and 0<=nx<W and not m[ny,nx] and not seen[ny,nx]: seen[ny,nx]=True;q.append((ny,nx))
    return m|~seen
def diamond3(a): return fill_holes(diamond2(a))
def sunset3(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    H,W=a.shape[:2];yy,xx=np.mgrid[:H,:W]
    inside=(yy-H*.5)**2+(xx-W*.5)**2<(W*.42)**2
    cloud=(r>225)&(g>215)&(b>195)&inside&(yy<H*.4)
    return sunset2(a)|cloud

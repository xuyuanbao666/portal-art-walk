"""Offline procedural brushwork. Run python src/gardens/paint.py nuit textures leaves with Python 3.11+, NumPy and OpenCV."""
from pathlib import Path
import numpy as np, cv2, random as r, math as m, sys
out=Path(__file__).resolve().parents[2]/'public'/'gardens'
p=np.pi
def init(seed):
    np.random.seed(seed)
    r.seed(seed)
def noise(H,W,h,w):
    x=np.random.randn(h,w).astype('float32')
    return cv2.resize(x,(W,H),interpolation=cv2.INTER_CUBIC)
def palette(x,colors):
    ramp=np.array([[int(c[j:j+2],16) for j in [0,2,4]] for c in colors.split()])
    return np.stack([np.interp(x,np.linspace(0,1,len(ramp)),ch) for ch in ramp.T],axis=-1).astype('float32')
def save(name,arr):
    rgb=np.clip(arr,0,255).astype('uint8')
    if rgb.shape[-1]==4: rgb=rgb[:,:,[2,1,0,3]]
    else: rgb=rgb[:,:,::-1]
    (out/name).write_bytes(cv2.imencode(Path(name).suffix,rgb,[cv2.IMWRITE_JPEG_QUALITY if name.endswith("jpg") else cv2.IMWRITE_WEBP_QUALITY,94])[1].tobytes())
def bristles(im, angle, steps=((8,.27),(5,.45),(2,.26)), jitter=.13, stretch=2.2):
    # Opaque strokes with raised bristle marks.
    h,w=im.shape[:2]
    ref=im.copy()
    for size,density in steps:
        for i in range(int(density*h*w/(size*size))):
            x=r.randrange(w); y=r.randrange(h)
            a=angle[y,x]+r.gauss(0,jitter)
            l=stretch*size*r.uniform(.65,1.5); dx=m.cos(a); dy=m.sin(a)
            d=(r.uniform(.65,1.25))
            tint=r.gauss(0,12)
            rr,g,b=ref[y,x,:3]
            c=(int(d*rr+tint),int(d*g+tint),int(d*b+tint))
            tx=dx*l; ty=dy*l
            x0=int(x-tx); y0=int(y-ty); x1=int(x+tx); y1=int(y+ty)
            cv2.line(im,(x0,y0),(x1,y1),c,size,cv2.LINE_AA)
            if size>=3:
                k=r.uniform(.16,.48)*size
                delta=r.uniform(8,32)
                cv2.line(im,(round(x-tx*.63+dy*k),round(y-ty*.63-dx*k)),(round(x+tx*.92+dy*k),round(y+ty*.92-dx*k)),tuple(int(s+delta) for s in c),1,cv2.LINE_AA)
    return im

def nuit():
    init(39)
    H,W=1536,6144
    y,x=np.indices((H,W),dtype='float32')
    X=(x-W/2)/(W/360)
    Y=(H-y)/(W/360)-4
    xx=x+noise(H,W,36,180)*1.9+noise(H,W,16,90)*1.7
    yy=y+noise(H,W,36,180)*2.5+noise(H,W,16,90)*2.5
    # Deform bands of paint into eddies.
    for cx,cy,s,spin in [(-3,13,13,-7),(14,7,6,6),(-34,16,12,5),(39,19,12,-6),(73,12,11,5),(-84,11,10,-5),(119,27,19,6),(-137,17,16,6),(174,12,14,-7),(22,42,21,-5),(-63,45,18,6)]:
        ix=W/2+cx*W/360; iy=H-(cy+4)*W/360
        ax=xx-ix; ay=yy-iy
        a=spin*np.exp(-(ax*ax*.68+ay*ay)/(s*W/360*.90)**2)
        cs=np.cos(a); sn=np.sin(a)
        xx=ix+ax*cs-ay*sn
        yy=iy+ay*cs+ax*sn
    wave=(yy+19*np.sin(xx/135)+10*np.sin(xx/56)+8*np.cos(xx/89))
    i=.33+.13*np.cos(wave/41)+.036*np.sin(wave/3.1)+.068*np.cos(wave/14)-.12*Y/80
    i+= .42*np.exp(-((wave-H+295)/55)**2)+.22*np.exp(-((wave-H+240)/96)**2)+.42*np.exp(-((wave-H+56)/105)**2)
    i+=noise(H,W,44,128)*.038+noise(H,W,136,420)*.024
    base=palette(i,'071238 0b2059 0f398a 1355a0 226db1 3489c0 63a9d4 9fd3da d0e7c3 fff2a9')
    ang=np.arctan2(-np.gradient(wave,axis=1),np.gradient(wave,axis=0))
    del xx,yy,wave,ax,ay,a,cs,sn
    stars=[(10.5,17.5,3.85),(-17.2,11.0,1.9),(-9,24,2),(-24,24.3,2.7),(23.5,8.6,1.3),(20,28,1.7),(1,5.7,1.27),(-4,35,1.8),(-31,8.5,1.2),(33,22.2,1.6),(2,27.6,1.05),(6.2,10.5,.78),(-13,16.5,1.25),(-.8,19.8,.9)]
    for j in range(340):
        u=r.uniform(-176,176); v=r.uniform(6,77)
        if (abs(u)>36 or v>36) and all((u-tx)**2+(v-ty)**2>100 for tx,ty,_ in stars):
            stars.append((u,v,r.uniform(.81,2.8)))
    for n,(sx,sy,s) in enumerate(stars):
        radius=s*W/360
        ix=W/2+sx*W/360; iy=H-(sy+4)*W/360
        bound=int(radius*3.1)
        sl=np.s_[max(0,int(iy-bound)):int(iy+bound),max(0,int(ix-bound)):int(ix+bound)]
        dx=x[sl]-ix; dy=y[sl]-iy
        theta=np.arctan2(dy,dx)
        R=np.maximum(.01,np.hypot(dx,dy)/radius+.012*np.cos(theta*8)+.02*np.sin(theta*3))
        lum=np.exp(-R*R*.53)
        base[sl]+=lum[:,:,None]*np.array([125,104,16])
        ring=.41+.23*np.cos(R*20+theta)+.06*np.sin(R*33)+.54*np.exp(-R**2*1.94)
        star=palette(ring,'316691 77ad9f edd35e ffac13 ffea51 fff7aa ffffd9')
        if n==0:
            star[np.hypot(dx/radius+.27,dy/radius+.22)<.76]=[255,180,19]
            star[(R<.93)&(np.hypot(dx/radius+.27,dy/radius+.22)>.76)]=[255,255,169]
        else:
            star[R<.42]=[255,255,181]
        blend=np.minimum(1,np.exp(2.2-1.66*R*R))[:,:,None]
        base[sl]=base[sl]*(1-blend)+star*blend
        curve=theta+p*.5
        ang[sl]=np.where(R<1.71,curve,ang[sl])
    im=bristles(np.clip(base,0,255).astype('uint8'),ang,((7,.29),(4,.32),(2,.15)),.095,1.85)
    for n,(sx,sy,s) in enumerate(stars):
        ix=int(W/2+sx*W/360); iy=int(H-(sy+4)*W/360)
        rad=s*W/360
        for _ in range(int(rad*3.5)):
            a=r.uniform(0,6.28)
            rr=rad*r.uniform(.62,1.7)
            st=(int(ix+rr*m.cos(a)),int(iy+rr*m.sin(a)))
            en=(int(ix+rr*m.cos(a+.12)),int(iy+rr*m.sin(a+.12)))
            cv2.line(im,st,en,r.choice([(255,242,112),(254,233,128),(255,253,211)]),r.choice([1,2]),cv2.LINE_AA)
        if n==0:
            for k in range(9):
                cv2.ellipse(im,(ix,iy),(int(rad-k),int(rad-k)),0,-46,141,(255,255,181),3,cv2.LINE_AA)
        else:
            cv2.circle(im,(ix,iy),int(rad*.32),(255,255,209),-1,cv2.LINE_AA)
    for i in range(1200):
        x0=r.randrange(W); y0=r.randrange(H)
        cv2.circle(im,(x0,y0),r.choice([1,1,1,2]),(237,243,198),-1,cv2.LINE_AA)
    glow=cv2.GaussianBlur(np.clip(im.astype('float32')-151,0,255),(0,0),13)
    im=im.astype('float32')+glow*.53
    im+=np.random.randn(H,W,1)*3
    save('nuit.jpg',im)
if __name__=='__main__' and 'nuit' in sys.argv: nuit()



def seamless(im):
    h,w=im.shape[:2]
    # Blend only a small overlap to keep the center crisp.
    for axis,n in enumerate([h,w]):
        s=n//10
        fade=np.linspace(0,1,s).reshape(-1,1,1)
        if axis: im=im.transpose(1,0,2)
        im[:s]=im[:s]*fade+im[-s:]*(1-fade)
        im=im[:-s]
        if axis: im=im.transpose(1,0,2)
    return im
def textures():
    init(114)
    H=W=1024
    y,x=np.indices((H,W),dtype='float32')
    i=.52+noise(H,W,14,8)*.12+noise(H,W,45,19)*.09+noise(H,W,146,45)*.055
    wave=y+10*np.sin(x/44)+13*np.sin(x/110+y/78)+4*np.cos(x/21+y/76)
    i+=.09*np.sin(wave/10)
    im=palette(i,'676977 9a9891 b2beb3 d1c5bb fefcfa')
    ang=-np.arctan(np.gradient(wave,axis=1))
    im=bristles(np.clip(im,0,255).astype('uint8'),ang,((10,.39),(5,.31),(2,.13)),.08,2.5)
    save('paint.jpg',seamless(im.astype('float32')+np.random.randn(H,W,1)*4))
    i=.48+noise(H,W,15,25)*.16+noise(H,W,18,73)*.08+noise(H,W,112,168)*.041
    wave=x+8*np.sin(y/44)+10*np.sin(y/86+x/44)+7*np.cos(y/33+x/50)
    i+=.12*np.sin(wave/6)
    im=palette(i,'060e25 0f1839 102444 173831 3c5838 728040 c3b552')
    ang=p/2+np.arctan(np.gradient(wave,axis=0))
    im=bristles(np.clip(im,0,255).astype('uint8'),ang,((12,.23),(6,.21),(3,.16)),.12,2.55)
    save('cypress.jpg',seamless(im))
    i=.55+noise(H,W,7,14)*.12+noise(H,W,23,23)*.09+noise(H,W,90,55)*.09+noise(H,W,295,150)*.06
    im=palette(i,'1d2322 5a6062 969892 c4c0b4 deddd2 fdfdf7 ffffff')
    save('wash.jpg',seamless(im+np.random.randn(H,W,1)*6))
    i=.76+noise(H,W,68,3)*.06+noise(H,W,181,12)*.06+noise(H,W,459,38)*.07
    i+=np.sin(y*.49+np.sin(x*.012)*4.2+np.sin(.03*x+y*.12)*1.7)*.046
    im=palette(i,'483433 897956 b5b29d f8ede3 fffffd')
    save('wood.jpg',seamless(im+np.random.randn(H,W,1)*7))
    H=768; W=3072
    y,x=np.indices((H,W),dtype='float32')
    n=noise(H,W,8,17)*.62+noise(H,W,15,33)*.19+noise(H,W,34,72)*.16+noise(H,W,75,152)*.11
    t=np.clip(y/H,0,1)
    im=palette(t,'658ac2 719fcb 73b3d7 8bc8dc c0e5db fbf2d2')
    cloud=np.clip((n+.15)*1.11,0,.94)
    im=im*(1-cloud[:,:,None])+palette(n+.49,'7395bc b4c0d7 e6dfe4 fef5de ffffe9')*cloud[:,:,None]
    im=bristles(np.clip(im,0,255).astype('uint8'),noise(H,W,43,154)*.35,((14,.29),(7,.19),(3,.12)),.29,1.17)
    save('giverny.jpg',im)
    im=palette(t,'1a495d 236183 4a91a3 82bec1 bfd6c3 f0dfaf fdebc2')
    q=noise(H,W,18,3)*.013+noise(H,W,53,9)*.009
    im+=q[:,:,None]*130
    for j in range(79):
        ix=r.randrange(W); iy=r.randint(470,746)
        cw=r.randint(86,360); ch=r.randint(3,10)
        c=r.choice([(249,239,208),(250,233,196),(244,214,166)])
        for k in range(3):
            cx=ix+r.randint(-70,40); cy=iy+r.randint(-12,9)
            cv2.ellipse(im,(cx,cy),(cw,ch),0,0,360,c,-1)
    save('print.jpg',im+np.random.randn(H,W,1)*5)
    im=palette(t,'a6bdb9 c8d4c6 dfe2cf eceada f6eed9 f7f1e2')
    im=im+(noise(H,W,6,18)*3+noise(H,W,20,35)*2+noise(H,W,126,360)*1.6)[:,:,None]
    save('paper.jpg',im+np.random.randn(H,W,1)*4)
if __name__=='__main__' and 'textures' in sys.argv: textures()


def blossoms():
    init(16)
    for name in ['leaves','blossom','ink']:
        im=np.zeros((384,384,4),dtype='uint8')
        for k in range(73):
            a=r.random()*6.28
            d=r.random()**.6*146
            x=192+m.cos(a)*d; y=192+m.sin(a)*d
            for j in range(27):
                cx=round(x+r.gauss(0,16)); cy=round(y+r.gauss(0,14))
                v=max(71,min(255,int(203-(cy-192)*.31+r.gauss(0,31))))
                c=(v,min(255,v+r.randint(-8,14)),min(255,v+r.randint(-18,20)),255)
                if name=='leaves':
                    cv2.ellipse(im,(cx,cy),(r.randint(6,19),r.randint(3,10)),r.randint(-86,52),0,360,c,-1,cv2.LINE_AA)
                elif name=='blossom':
                    w=r.randint(5,11)
                    cv2.circle(im,(cx,cy),w+1,(145,126,136,255),-1,cv2.LINE_AA)
                    cv2.circle(im,(cx,cy),w,c,-1,cv2.LINE_AA)
                else:
                    cv2.ellipse(im,(cx,cy),(r.randint(2,11),r.randint(2,6)),r.randint(-45,36),0,360,c,-1,cv2.LINE_AA)
        im=cv2.resize(im,(256,256),interpolation=cv2.INTER_AREA)
        save(name+'.webp',im)
if __name__=='__main__' and 'leaves' in sys.argv: blossoms()

def sakura():
    """Opaque centres, individual bilobed petals and dark curling stamens."""
    init(708)
    im=np.zeros((768,768,4),dtype='uint8')
    for layer in range(3):
        for i in range(43):
            a=r.random()*m.tau
            d=r.random()**.65*(271 if layer<2 else 249)
            x=384+m.cos(a)*d; y=384+m.sin(a)*d
            for j in range(3 if layer==2 else 5):
                cx=round(x+r.gauss(0,39));cy=round(y+r.gauss(0,38))
                if (cx-384)**2+(cy-384)**2>304**2: continue
                v=round(max(108,min(252,182+layer*24+r.gauss(0,22)-(cy-384)*.061)))
                turn=r.uniform(-m.pi,m.pi)
                w=r.uniform(18,35)
                for n in range(5):
                    a=turn+n*m.tau/5
                    f=w*r.uniform(.84,1.15)
                    def pt(u,v):
                        return round(cx+f*(m.cos(a)*u+m.sin(a)*v)),round(cy+f*(m.sin(a)*u-m.cos(a)*v))
                    points=[pt(0,0),pt(.4,.31),pt(.73,.41),pt(.97,.21),pt(1.02,.102),pt(.84,0),pt(1.02,-.102),pt(.97,-.21),pt(.73,-.41),pt(.4,-.31)]
                    arr=np.array(points,dtype='int32')
                    cv2.fillPoly(im,[arr],(v+9,v-8,v-4,255),cv2.LINE_AA)
                    cv2.polylines(im,[arr],True,(126,92,91,255),2,cv2.LINE_AA)
                    cv2.line(im,pt(0,0),pt(.46,.023),(169,111,116,255),2,cv2.LINE_AA)
                    cv2.circle(im,pt(.46,.023),2,(232,195,137,255),-1,cv2.LINE_AA)
                cv2.circle(im,(cx,cy),4,(192,103,81,255),-1,cv2.LINE_AA)
    im=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA)
    save('sakura.webp',im)
if __name__=='__main__' and ('leaves' in sys.argv or 'sakura' in sys.argv): sakura()


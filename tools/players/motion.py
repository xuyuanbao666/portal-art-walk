"""Small independently streamable motion takes for the Portal mobile renderer.
Only reads the archived, validated local character.
"""
from pathlib import Path
import sys,os,json,hashlib,zlib,struct
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
SRC=ROOT.parent/'Portal'
STAGE=SRC/'captures/stage5'
OUT=ROOT/'public/walk/players'
QA=ROOT/'screenshots/players'
TEMP=QA/'tmp'
option=os.environ.get('MOTION','')
if option:OUT=TEMP/option
for folder in (OUT,QA,TEMP):folder.mkdir(parents=True,exist_ok=True)
def read(file):return json.loads(file.read_text(encoding='utf8'))
def save(file,data):file.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
def sha(file):return hashlib.sha256(file.read_bytes()).hexdigest()
def blob(path,magic):
    x=path.read_bytes()
    assert x[:4]==magic
    n=struct.unpack_from('<I',x,4)[0];return json.loads(x[8:8+n]),x,8+n
def glb(name):
    b=(SRC/'public'/'models'/(name+'.glb')).read_bytes()
    return json.loads(b[20:20+int.from_bytes(b[12:16],'little')])
def word_pack(x):
    """Delta-of-delta with separate byte planes for the 16-bit samples."""
    a=x.astype('<i2')
    for _ in range(2):a[1:]=a[1:]-a[:-1]
    u=(a<<1)^(a>>15)
    return np.ascontiguousarray(u.astype('<u2').view('u1').reshape(-1,2).T).tobytes()
class Packet:
    def __init__(self):self.raw=bytearray()
    def add(self,value):
        while len(self.raw)%4:self.raw.append(0)
        n=len(self.raw);self.raw.extend(value.tobytes() if isinstance(value,np.ndarray) else value)
        return n
    def write(self,file,meta):
        head=json.dumps(meta,ensure_ascii=False,separators=(',',':')).encode('utf8')
        while len(head)%4:head+=b' '
        data=struct.pack('<I',len(head))+head+self.raw
        result=b'PLR5'+struct.pack('<I',len(data))+zlib.compress(data,9)
        file.write_bytes(result)
        return len(result)

def studio():
    score=read(STAGE/'score.json')
    for f,stamp in score['streamSHA256'].items():assert sha(STAGE/f)==stamp
    for name in ['public/motion/camellia.prt','public/motion/weave5.bin','public/motion/face5.bin','public/motion/hands5.bin','public/models/groom.glb']:
        assert sha(SRC/name)==score['checksums'][name],name
    archive,x,b=blob(SRC/'public/motion/camellia.prt',b'PRT4')
    n=score['count'];assert n==3847
    pose=np.frombuffer(x,dtype='<i2',offset=b+(b%2)).reshape(n,archive['recordSize'])
    assert archive['scenes']==score['scenes']
    face=read(STAGE/'face.json')
    def facial(frame):
        m=frame['morphs']
        return [*frame['q'],*frame['eyes'][0],*frame['eyes'][1],
                m['Blink']-m['BlinkDelta'],m['Blink']+m['BlinkDelta'],m['Warmth'],m['WarmthDelta'],
                m['Squint'],m['BrowL'],m['BrowR'],m['BrowKnit'],
                m['LookUp'],m['LookDown'],m['LipPress'],m['LipRound'],m['Breath'],frame['pupil']*.5]
    faces=np.array([facial(frame)for frame in face])
    q=np.rint(np.clip(faces,-1.,1.)*32767).astype('<i2')
    physical=np.concatenate([pose[:,:79],q],axis=1)
    assert len(physical[0])==105
    meta,w,b=blob(SRC/'public/motion/weave5.bin',b'WVE5')
    assert meta['frames']==2*n and meta['motion']==sha(SRC/'public/motion/camellia.prt')
    assert all(sha(SRC/'public/models'/key)==value for key,value in meta['meshes'].items())
    parts=np.frombuffer(zlib.decompress(w[b:]),'u1').reshape(2,n*2,meta['width'])
    x=parts[0].astype('<u2')+(parts[1].astype('<u2')<<8)
    field=(x>>1).astype('<i2')^-((x&1).astype('<i2'))
    for _ in range(2):np.cumsum(field,axis=0,dtype='<i2',out=field)
    table=field[::2].astype('f')
    offsets=table[:,:1872].reshape(n,624,3)/meta['shift']
    basis=table[:,1872:].reshape(n,98,4,3).copy()
    basis[:,:,:3]*=.144/meta['basis'];basis[:,:,3]/=meta['origin']
    digits,raw,b=blob(SRC/'atelier/hands5/digits-v5.bin',b'DIG4')
    assert sha(SRC/'atelier/hands5/digits-v5.bin')==meta['digitCache'] and digits['motion']==meta['motion']
    palm=np.frombuffer(raw,dtype='<f4',offset=b).reshape(n,30,8)
    assert np.min(palm[:,:,3])>.95
    fingers=palm[:,:,:3].copy()
    strand=np.fromfile(STAGE/'hair.f32','<f4').reshape(n,1260)
    guide=next(o for o in glb('groom')['nodes'] if o.get('name')=='Waves')['extras']
    at=np.array([2,6,11])
    rest=np.array(guide['hair_rest']).reshape(15,12,3)[:,at,:].reshape(45,3)
    h=guide['hair_kinds'].split(',')
    xyz=strand[:,:540].reshape(n,15,12,3)[:,:,at,:].reshape(n,45,3).copy()
    rotations=strand[:,540:].reshape(n,15,12,4)[:,:,at,:].reshape(n,45,4).copy()
    # Express head-following guide translation around the head joint. Avoid
    # fitting absolute motions and preserve full-body turns without drift.
    def turn(q,p):
        v=q[...,:3];w=q[...,3:4]
        return p+2*np.cross(v,np.cross(v,p)+p*w)
    def multiply(q,a):
        v=q[...,:3];w=q[...,3:4]
        z=a[...,:3];r=a[...,3:4]
        return np.concatenate([z*w+v*r+np.cross(v,z),w*r-np.sum(v*z,axis=-1,keepdims=True)],axis=-1)
    eyes=faces[:,None,:4].copy()
    eyes[:,:,:3]*=-1
    pivot=np.array([f['pivot'] for f in face])[:,None,:]
    relative=turn(eyes,xyz-pivot)-(rest[None,:,:]-np.asarray(score['bind']['head']))
    rq=multiply(eyes,rotations)
    rq*=np.where(rq[:,:,3:]<0.,-1.,1.)
    hair=np.concatenate((relative,rq*.074),axis=2).reshape(n,-1)
    poses=[]
    for a,b in score['pairs']:poses.append([score['bind'][a],score['bind'][b]])
    constants=dict(pairs=poses,starts=[s['start']for s in score['scenes']],
          pivots=[b['head']for b in digits['bones']],eyeCenters=[[-.0322986916,1.6301100254,.0467569157],[.0322986916,1.6301100254,.0467569157]],
          nib=score['nib'],rest=rest.tolist(),knots=at.tolist(),kinds=h)
    save(TEMP/'rig.json',constants)
    return score,physical,fingers,hair,offsets,basis

def principal(pack,a,tol,count,stat,label):
    """Per-take principal components, signed amplitudes at the original 30 Hz.
    Reserve sub-millimetre accuracy by keeping a per-feature residual scale.
    """
    n=len(a);x=np.asarray(a,dtype='d').reshape(n,-1)
    mean=x.mean(0);z=x-mean
    if np.max(abs(x))<1.e-9:return None
    covariance=z@z.T
    values,vectors=np.linalg.eigh(covariance)
    mags=np.maximum(0.,values[::-1])
    rem=np.maximum(0.,mags.sum()-mags.cumsum())/(n*x.shape[1])
    k=min(int(np.searchsorted(-rem,-tol**2))+1,count)
    u=np.ascontiguousarray(vectors[:,::-1][:,:k])
    size=np.maximum(1.e-12,abs(u).max(0))
    coeff=np.rint(32767*u/size).astype('<i2')
    unit=(u.T@z)*size[:,None]
    scales=np.maximum(1.e-9,abs(unit).max(1)/127.)
    w=np.clip(np.rint(unit/scales[:,None]),-127,127).astype('i1')
    # Chunk by basis, keeping nearby controls adjacent on disk.
    fields=dict(width=x.shape[1],rank=k,origin=pack.add(mean.astype('<f4')),
        scales=pack.add((scales/32767.).astype('<f4')),weights=pack.add(w),coeff=pack.add(word_pack(coeff)))
    pred=mean+(coeff.astype('d')/32767*scales)@w
    diff=x-pred
    err=abs(diff)
    # Preserve isolated contacts without carrying a dense 60 Hz cache.
    selected=np.zeros_like(x,dtype=bool)
    if label=='train':
        selected[:,:288]=err[:,:288]>.00135
        selected|=err>.004
    elif label=='cuff':
        selected|=err>.0026
        for side in (0,1):
            h=(156*side+12*10)*3
            selected[:,h:h+108]=err[:,h:h+108]>.00069
    elif label=='hair':
        selected|=err>.0046
        for base in (0,3):
            sl=slice(21*base,21*(base+1))
            selected[:,sl]=err[:,sl]>.0021
    elif label in ('left','right'):
        selected|=err>.0025
        selected[:,43*12:]=False
    if selected.any():
        ticks=np.zeros(n+1,'<u4')
        ticks[1:]=np.cumsum(selected.sum(axis=1),dtype=np.uint32)
        rows,cols=np.nonzero(selected)
        amount=np.rint(diff[rows,cols]*32000).astype('<i2')
        fields['fix']=[int(len(cols)),pack.add(ticks),pack.add(cols.astype('<u2')),pack.add(amount)]
        pred[rows,cols]+=amount.astype('d')/32000
        err=abs(pred-x)
    if label in ('left','right'):err=err[:,:43*12]
    stat[label]={'rank':k,'corrections':int(selected.sum()),'rms':float(np.mean(err**2)**.5),'max':float(err.max()),
                  'p99':float(np.quantile(err,.99)),'estimatedBytes':len(zlib.compress(w.tobytes()+word_pack(coeff),7))}
    return fields

def run():
    score,p,fingers,hair,offsets,basis=studio()
    report=[]
    for s in score['scenes']:
        i,n,r=s['first'],s['count'],s['room']
        sl=slice(i,i+n);pack=Packet()
        desc={'room':r,'frames':n,'start':s['start'],'hz':30,'width':105}
        row={'room':r,'frames':n,'act':s['title']}
        desc['body']=pack.add(word_pack(p[sl]))
        desc['hair']=principal(pack,hair[sl],.00090,24,row,'hair')
        desc['fingers']=principal(pack,fingers[sl],.0011,16,row,'fingers')
        desc['train']=principal(pack,offsets[sl,:312],.00055,30,row,'train')
        desc['cuff']=principal(pack,offsets[sl,312:],.00048,24,row,'cuff')
        desc['left']=principal(pack,basis[sl,:49],.00044,20,row,'left')
        desc['right']=principal(pack,basis[sl,49:],.00044,20,row,'right')
        if r==8:
            solar=np.array(score['solar'])
            assert len(solar)==n
            desc['sun']=pack.add(np.rint(solar*10000).astype('<i2'))
        name='act%02d.bin'%(r+1)
        row['bytes']=pack.write(OUT/name,desc)
        row['sha256']=sha(OUT/name)
        print(name,row['bytes'],[(k,v['rank'],round(v['rms']*1000,3),round(v['max']*1000,2))for k,v in row.items()if isinstance(v,dict)],flush=True)
        report.append(row)
    save((OUT if option else QA)/'motion.json',dict(rooms=report,bytes=sum(a['bytes']for a in report),
         master=score['streamSHA256'],source={k:v for k,v in score['checksums'].items() if k.startswith('public/')}))
if __name__=='__main__':run()

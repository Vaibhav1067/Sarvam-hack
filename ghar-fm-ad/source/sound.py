"""Music, sounds and voices, all timed by plan.json. python sound.py -> mix.wav"""
import json, wave, numpy as np
from scipy.signal import lfilter, fftconvolve, butter, sosfilt
sr=44100; P=json.load(open('plan.json',encoding='utf8')); N=int(P['total']*sr); rng=np.random.default_rng(11); pi=np.pi
def raw(n): return np.fromfile(f'snd/{n}.raw',dtype=np.float32).astype(float)
def bp(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'high',fs=sr,output='sos'),x)
    if hi: x=sosfilt(butter(o,hi,'low',fs=sr,output='sos'),x)
    return x
def fade(x,a=.012,b=None):
    x=x.copy(); n=int(a*sr); m=int((b or a)*sr); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
hz=lambda n:440*2**((n-69)/12)
class Bus:
    def __init__(s): s.L=np.zeros(N+sr*6); s.R=np.zeros(N+sr*6)
    def put(s,x,t,g=1,pan=0):
        i=int(t*sr); x=x[:max(0,len(s.L)-i)]
        if i<0: x=x[-i:]; i=0
        s.L[i:i+len(x)]+=x*g*np.sqrt((1-pan)/2)*1.414; s.R[i:i+len(x)]+=x*g*np.sqrt((1+pan)/2)*1.414
    def verb(s,d=2.4,wet=.3,lo=250,hi=5200):
        n=int(d*sr); e=np.exp(-np.arange(n)/sr*6.9/d); o=[]
        for c in (s.L,s.R): ir=bp(rng.standard_normal(n)*e,lo,hi); ir/=np.sqrt((ir**2).sum()); o.append(fftconvolve(c,ir)[:len(c)]*wet)
        s.L+=o[0]; s.R+=o[1]; return s
# ---- instruments
def pluck(n,d=2.6,soft=.5,g=.9965):
    f=hz(n); k=int(np.ceil(sr/f-.5)); x=np.zeros(int(d*sr)); b=rng.uniform(-1,1,k); b=bp(b,None,900+5200*(1-soft)); x[:k]=b-b.mean(); a=np.zeros(k+2); a[0]=1; a[k]=a[k+1]=-.5*g; y=lfilter([1],a,x); y=np.interp(np.arange(len(y))*f/(sr/(k+.5)),np.arange(len(y)),y,right=0); return fade(y/np.abs(y).max()*.22,.002,.3)
def flute(notes,beat,vib=.006,breath=.05):
    """notes: (midi, beats). Slides from one note to the next, as a bansuri does."""
    f=[];a=[]
    for n,b in notes:
        m=int(b*beat*sr); f.append(np.full(m,hz(n) if n else 0.)); e=np.ones(m) if n else np.zeros(m); q=int(.09*sr); e[:q]*=np.linspace(.35,1,q); r=int(min(.22,b*beat*.4)*sr); e[-r:]*=np.linspace(1,.4,r); a.append(e)
    f=np.concatenate(f); a=np.concatenate(a); z=np.where(f>0)[0]; f=np.interp(np.arange(len(f)),z,f[z]); f=np.convolve(np.pad(f,2205,'edge'),np.hanning(4411)/np.hanning(4411).sum(),'valid')[:len(a)]; t=np.arange(len(a))/sr; v=1+vib*np.sin(2*pi*5.1*t)*np.clip((t%beat)*1.4,0,1); p=2*pi*np.cumsum(f*v)/sr; a=bp(a,None,14); x=np.sin(p)+.32*np.sin(2*p)+.13*np.sin(3*p)+.04*np.sin(4*p); br=bp(rng.standard_normal(len(a)),1500,6000)*breath*2; return fade((x+br)*a*.085,.05,.4)
def strings(ns,d,bright=1500,att=1.1):
    t=np.arange(int(d*sr))/sr; o=[np.zeros(len(t)),np.zeros(len(t))]
    for n in ns:
        for c in (0,1):
            for det in (-.0032,.0021,.0045): 
                f=hz(n)*(1+det+(.0012 if c else 0)); w=2*pi*f*t+rng.random()*6+.05*np.sin(2*pi*(4.6+rng.random())*t); o[c]+=sum(np.sin(k*w)/k for k in range(1,9))
    a=int(min(att,d/2.2)*sr); e=np.ones(len(t)); e[:a]=np.sin(np.linspace(0,pi/2,a))**2; e[-a:]*=np.cos(np.linspace(0,pi/2,a))**2
    return [bp(x,70,bright)*e*.011 for x in o]
def piano(n,d=4.0,v=1):
    t=np.arange(int(d*sr))/sr; f=hz(n); x=sum(a*np.sin(2*pi*f*k*np.sqrt(1+.0004*k*k)*t+k)*np.exp(-t*(.8+.5*k)) for k,a in enumerate((1,.5*v,.24*v,.13*v,.07*v),1)); return fade(x*np.minimum(1,t/.004)*.1,.001,.4)
def bass(n,d=.6):
    t=np.arange(int(d*sr))/sr; p=2*pi*hz(n)*t; return fade((np.sin(p)+.35*np.sin(2*p)+.1*np.sin(3*p))*np.exp(-t*2.4)*np.minimum(1,t/.008)*.2,.002,.06)
def kick():
    t=np.arange(int(.32*sr))/sr; return np.sin(2*pi*(48*t+5.2*(1-np.exp(-t*34))))*np.exp(-t*13)*.42
def tabla(f,d=.3,g=1):
    t=np.arange(int(d*sr))/sr; return (np.sin(2*pi*f*t*(1+.06*np.exp(-t*30)))*np.exp(-t*14)+.4*np.sin(2*pi*f*1.98*t)*np.exp(-t*22)+bp(rng.standard_normal(len(t)),900,5000)*np.exp(-t*160)*.5)*.17*g
def shaker(g=1): t=np.arange(int(.09*sr))/sr; return bp(rng.standard_normal(len(t)),5200,12500)*np.sin(pi*np.minimum(1,t/.09))**2*.06*g
def clap(): t=np.arange(int(.2*sr))/sr; return bp(rng.standard_normal(len(t)),900,6000)*(np.exp(-t*34)+.5*np.exp(-np.abs(t-.012)*300))*.11
def low(d=3.2): t=np.arange(int(d*sr))/sr; return np.sin(2*pi*(36*t+8*(1-np.exp(-t*5))))*np.exp(-t*1.6)*np.minimum(1,t/.02)*.4
M=Bus(); FL=Bus(); DR=Bus()
def chordpad(b,ns,t,d,g=1,bright=1500,att=1.1):
    l,r=strings(ns,d,bright,att); i=int(t*sr); m=min(len(l),len(b.L)-i); b.L[i:i+m]+=l[:m]*g; b.R[i:i+m]+=r[:m]*g
# chords: bass, then notes
D=(38,[62,66,69,74]); G=(43,[59,62,67,74]); Bm=(35,[59,62,66,71]); A=(45,[61,64,69,73]); Em=(40,[59,64,67,71]); Gm7=(43,[59,62,66,69])
# 1. the old days: plucked strings and a flute
bt=.93; t0=.9
for i,(b,c) in enumerate([D,G,Bm,A,D,G,Em,A]):
    t=t0+i*4*bt; M.put(pluck(b,3.4,.75),t,.95); chordpad(M,[c[0]-12,c[1],c[2]],t,4*bt+1.3,.42 if i else .3,900)
    for q,k in enumerate((0,1,2,3,2,1,2,1)): M.put(pluck(c[k],2.4,.5+.2*rng.random()),t+(q+(1 if q==0 else 0)*.0)*bt/2+.02+rng.random()*.012,.52 if q%2 else .62,(-.3,.3)[q%2])
TH=[[(69,1.5),(71,.5),(74,2)],[(76,1),(74,1),(71,2)],[(69,1.5),(66,.5),(69,2)],[(71,1),(69,1),(64,2)],[(74,1.5),(76,.5),(78,2)],[(76,1),(74,1),(71,2)],[(71,1),(74,1),(69,1),(66,1)],[(64,3),(0,1)]]
FL.put(flute(sum(TH,[]),bt),t0,.62,.08)
# 2. today: one long low chord and single notes, further and further apart
chordpad(M,[35,47,54],31.0,7.6,1.0,520,2.4); chordpad(M,[31,43,50,57],37.0,7.6,1.0,520,2.0); chordpad(M,[35,47,54,61],43.2,7.0,.9,620,2.2)
for t,n in ((31.3,78),(33.2,73),(35.1,71),(37.3,74),(39.0,73),(40.9,66),(43.0,71),(44.9,69),(46.7,66),(48.7,62)): M.put(piano(n,5,.55),t,.62,.1)
M.put(low(),31.05,.6); M.put(low(),41.5,.4)
# 3. the cassette is back: a light beat
bar=2.5; q=bar/8; quiet=lambda t:(59.8<t<65.2) or (70.6<t<75.2)
for i,(b,c) in enumerate([D,G,Bm,A,D,G,Bm,A,D,G]):
    t=53.35+i*bar
    if t>77: break
    s=.5 if quiet(t+.2) else 1; chordpad(M,[c[0],c[1],c[2]],t,bar+.8,.62*(.75 if s<1 else 1),1700,.5)
    for k in range(8):
        tt=t+k*q
        if tt>77.2: break
        h=.45 if quiet(tt) else 1; DR.put(shaker(1 if k%2 else .55),tt,h*.9,.25)
        if k in (0,3,4): M.put(bass(b+(0 if k!=3 else 12),.7),tt,.8*h)
        if k in (0,4) and h==1: DR.put(kick(),tt,.72)
        if k in (2,6): DR.put(clap() if h==1 else tabla(310,.2,.6),tt,.62*h)
        if k in (1,3,5,7) and rng.random()>.25: DR.put(tabla((196,262,233)[int(rng.random()*3)],.26),tt+.004,.36*h,-.3)
        M.put(pluck(c[(0,2,1,3,2,3,1,2)[k]]+(12 if k in(3,5) else 0),1.5,.35),tt,.5*h,(-.4,.4)[k%2])
chordpad(M,[62,66,69,74,78],50.7,3.4,.55,2600,1.6); 
for k,n in enumerate((62,66,69,74,78,81,86)): M.put(pluck(n,2.4,.2),51.15+k*.085,.42,(k-3)*.12)
FL.put(flute([(69,1),(71,1),(74,2)],.625),55.85,.5); FL.put(flute([(76,1),(78,1),(81,2),(78,.5),(76,.5),(74,2)],.625),65.85,.45,-.1); FL.put(flute([(74,1),(76,1),(78,2)],.625),75.4,.42)
# 4. private: the old tune on plucked strings, close and small
bt2=.86
for i,(b,c) in enumerate([Bm,G,D]):
    t=77.6+i*4*bt2; chordpad(M,[c[0]-12,c[1],c[2]],t,4*bt2+1.2,.62,1000); M.put(pluck(b,3,.7),t,.8)
    for k in range(8): M.put(pluck(c[(0,2,1,3,2,1,3,2)[k]],2,.55),t+k*bt2/2,.36,(-.35,.35)[k%2])
chordpad(M,[57,61,64,69],87.8,4.9,.85,1900,1.8)
for k,n in enumerate((69,73,76,81)): M.put(pluck(n,2,.3),88.0+k*1.0,.45,.2); 
for k in range(4): M.put(bass(45,.5),88.0+k,.4)
# 5. the call, and the old tune again, now whole
b5=3.83; seq=[(D,1),(G,1),(Bm,1),(Gm7,.5),(A,.5)]; t=95.3
for i,((b,c),w) in enumerate(seq):
    d=b5*w; big=1 if t>102 else .6; chordpad(M,[b+12,c[0],c[1],c[2]]+([c[3]] if big==1 else []),t,d+1.2,big*1.05,1300+900*(big==1),.8 if big==1 else 1.0); M.put(pluck(b,3.6,.7),t,.85); M.put(bass(b,1.6),t,.4*big)
    for k in range(int(8*w)): M.put(pluck(c[(0,1,2,3,2,1,2,3)[k]]+(12 if big==1 and k%4==3 else 0),2.4,.42),t+k*b5/8,.44*(.8 if big<1 else 1.05),(-.35,.35)[k%2])
    if big==1: M.put(piano(c[3]+0,4.5,.8),t,.5,.15)
    t+=d
FL.put(flute([(74,1.5),(76,.5),(78,2),(76,1),(74,1),(71,1),(73,1)],b5/4,.007),102.95,.72,.06)
chordpad(M,[38,50,57,62,66,69,74],110.6,6.6,1.15,2300,.5); M.put(low(),110.6,.5); M.put(bass(38,2.4),110.6,.6)
FL.put(flute([(74,5)],b5/4),110.6,.6,.06)
for k,n in enumerate((62,66,69,74,78,81,86)): M.put(pluck(n,3.4,.3),110.62+k*.1,.55,(k-3)*.12)
for tt,n in ((112.9,81),(113.6,78),(114.3,74)): M.put(piano(n,4,.6),tt,.42,.2)
M.verb(2.6,.34); FL.verb(3.2,.55); DR.verb(.9,.12)
# ---- sounds
S=Bus(); X=Bus()
def loop(n,a,b,g,pan=0,lo=None,hi=None,fi=.8,fo=.8):
    x=raw(n); m=int((b-a)*sr); 
    while len(x)<m: x=np.concatenate([x[:-sr//4],x[-sr//4:]*np.linspace(1,0,sr//4)+x[:sr//4]*np.linspace(0,1,sr//4),x[sr//4:]])
    x=bp(x[:m],lo,hi); x=x/np.sqrt((x**2).mean()+1e-9)*.1; S.put(fade(x,min(fi,(b-a)/3),min(fo,(b-a)/3)),a,g,pan)
hiss=lambda d:bp(rng.standard_normal(int(d*sr)),900,9000)
S.put(fade(hiss(30.6),1.2,.5),0,.0105); cr=np.zeros(int(30.6*sr)); ix=rng.integers(0,len(cr)-60,260)
for i in ix: cr[i:i+40]+=np.exp(-np.arange(40)/7)*rng.uniform(-1,1)*rng.random()**3
S.put(bp(cr,600,8000),0,.12)
loop('233256',0,5.4,.22,-.3,fi=1.2,fo=.15); loop('233507',0,5.4,.17,.4,fi=1.2,fo=.15)
loop('129678',5.3,15.4,.12,.3,fi=.15,fo=.15); S.put(fade(np.sin(2*pi*50*np.arange(int(10*sr))/sr)+.4*np.sin(2*pi*100*np.arange(int(10*sr))/sr),.2),5.35,.006)
loop('129678',15.4,25.7,.07,-.4,fi=.15,fo=.2); loop('129678',25.7,31.0,.2,.2,fi=.2,fo=.4); loop('54545',26.0,30.5,.07,-.7,hi=2200)
loop('138277',31.0,37.2,.34,0,fi=.5,fo=.2); loop('138277',37.15,41.6,.12,0,hi=500,fi=.1,fo=.5); loop('180328',41.3,44.3,.34,0,fi=.5,fo=.3); loop('129678',43.6,49.8,.2,.25,fi=.7,fo=1.4)
loop('233507',57.6,58.2,.2,0,fi=.05,fo=.05); loop('233507',59.9,65.3,.14,-.3,fi=.2,fo=.2); loop('180328',65.2,67.8,.26,0,fi=.2,fo=.2); loop('233256',77.35,81.0,.12,.3,fi=.2,fo=.2); loop('233507',92.3,95.25,.2,-.2,fi=.1,fo=.1); loop('233507',98.0,101.5,.14,-.2,fi=.1,fo=.1); loop('129678',102.9,106.9,.09,.2,fi=.3,fo=.3); loop('233256',106.9,111.2,.26,-.3,fi=.4,fo=.8); loop('233507',106.9,111.2,.18,.4,fi=.4,fo=.8)
key,door=raw('key'),raw('door')
for t,g in ((7.62,.8),(9.3,1.25),(27.55,.9),(50.6,1.5),(54.72,.7),(56.14,.8),(59.95,.5),(70.66,.6),(82.12,.55),(89.29,.6),(91.9,.75)): X.put(key,t,g)
for t,g in ((7.95,.8),(55.92,1.0),(68.7,.55),(70.38,.65)): X.put(door,t,g)
def bell(f,d=1.1,g=1): t=np.arange(int(d*sr))/sr; return sum(a*np.sin(2*pi*f*r*t)*np.exp(-t*(3+2*i)) for i,(r,a) in enumerate(((1,1),(2.76,.5),(5.4,.25))))*np.minimum(1,t/.001)*.05*g
for t in (.55,.68,.81,1.35,1.48): S.put(bell(2350,.7),t,.4,.5)                       # the cycle bell
for i in range(8): 
    n=bp(rng.standard_normal(int(.09*sr)),180,1600)*np.exp(-np.arange(int(.09*sr))/sr*45); S.put(n,.45+i*.425,.09,.2)
def rustle(d): m=int(d*sr); e=np.abs(np.interp(np.arange(m),np.linspace(0,m,24),rng.random(24)))**2; return fade(bp(rng.standard_normal(m),1800,8000)*e,.02)*.09
S.put(rustle(.8),3.5,.8); S.put(rustle(.5),4.5,.5)
def whoosh(d=.9,lo=180,hi=2600): m=int(d*sr); x=bp(rng.standard_normal(m),lo,hi); return x*np.sin(pi*np.linspace(0,1,m)**.8)**2*.16
for t,d,g in ((31.0,1.6,.6),(38.1,.8,.45),(39.35,.8,.45),(41.45,2.4,.9),(50.62,.8,.9),(53.35,.8,.7),(59.95,.6,.5),(65.2,1.9,.7),(67.7,.6,.5),(81.05,.6,.5),(87.75,.6,.5),(110.2,1.0,.8)): X.put(whoosh(d),t,g)
X.put(kick(),51.12,.8); X.put(kick(),54.02,.4)
def ping(n,d=.5): t=np.arange(int(d*sr))/sr; return (np.sin(2*pi*hz(n)*t)+.4*np.sin(2*pi*hz(n+12)*t))*np.exp(-t*11)*np.minimum(1,t/.003)*.09
for t,n in ((34.5,81),(35.0,76),(35.5,81),(35.95,76),(36.4,81),(36.8,76)): X.put(ping(n),t,.62,.2 if n==76 else -.2)
def tick(f=2400): t=np.arange(int(.03*sr))/sr; return bp(rng.standard_normal(len(t)),900,f*2)*np.exp(-t*170)*.16
for i in range(13): X.put(tick(),38.5+i*.085+rng.random()*.03,.4+rng.random()*.3)
tv=bp(rng.standard_normal(int(1.7*sr)),300,2300)*(.35+.65*np.abs(np.sin(np.arange(int(1.7*sr))/sr*2*pi*2.3))*np.abs(np.sin(np.arange(int(1.7*sr))/sr*2*pi*3.7))); X.put(fade(tv,.15,.3),37.1,.024)
for i in range(9): X.put(shaker(1.4),39.75+i*.19,.75 if i%2==0 else .4,.1); X.put(bass(45 if i%4 else 41,.16),39.75+i*.19,.12 if i%2==0 else 0)
m=int(1.5*sr); u=np.arange(m)/sr; pour=bp(rng.standard_normal(m),500,3600)*(.5+.5*np.sin(2*pi*(13*u+2.2*np.sin(2*pi*3*u))))*np.interp(u,[0,.12,1.2,1.5],[0,1,.8,0]); X.put(pour,44.45,.045)
drip=lambda f:np.sin(2*pi*np.cumsum(f*(1+1.6*np.linspace(0,1,int(.05*sr))))/sr)*np.sin(pi*np.linspace(0,1,int(.05*sr)))*.05
for i in range(22): X.put(drip(420+i*22+rng.random()*160),44.5+i*.058+rng.random()*.02,.42)
S.put(rustle(.35),48.1,.5); X.put(tick(900),48.7,.6)
def shimmer(d,up=1): t=np.arange(int(d*sr))/sr; return sum(np.sin(2*pi*hz(n)*t+i)*np.sin(pi*t/d)**2*(.5+.5*np.sin(2*pi*(5+i*.7)*t)) for i,n in enumerate((86,90,93,98)))*.011
X.put(shimmer(2.4),65.3,.9); X.put(shimmer(1.5),107.2,.7)
def lock(): t=np.arange(int(.35*sr))/sr; return (np.sin(2*pi*620*t)*np.exp(-t*40)+.7*np.sin(2*pi*1480*t)*np.exp(-t*55)+np.sin(2*pi*130*t)*np.exp(-t*26)+bp(rng.standard_normal(len(t)),1500,7000)*np.exp(-t*130))*.13
X.put(lock(),82.72,1.1); X.put(lock(),82.86,.5)
for i in range(9): X.put(lock()*np.exp(-np.arange(int(.35*sr))/sr*18),84.8+i*.105+rng.random()*.02,.34+.1*rng.random(),(-.2,.2)[i%2])
X.put(ping(69,.4),86.05,.5); X.put(ping(66,.5),86.2,.5)
S.put(fade(bp(rng.standard_normal(int(6.7*sr)),40,140),.4),81.05,.08)
def ring(d): t=np.arange(int(d*sr))/sr; h=np.abs(np.sin(2*pi*11*t))**.5; x=sum(a*np.sin(2*pi*f*t+f) for f,a in ((1410,1),(1760,.9),(2890,.4),(3630,.3),(5100,.15)))*(.55+.45*h); return fade(bp(x,700,9000),.006,.35)*.05
X.put(ring(1.15),92.45,1.0,.12); X.put(ring(1.1),93.75,1.0,.12); X.put(key,94.95,.7)
X.verb(1.0,.12); S.verb(1.2,.08)
# ---- voices
VO=Bus(); v=np.fromfile('v.raw',dtype=np.float32).astype(float); v=bp(v,70); act=np.zeros(N+sr*6)
def loud(x): y=np.abs(x); return np.sqrt((x[y>.02]**2).mean())
ref=loud(v)
def mark(t,d,k=1): i=int(t*sr); act[i:i+int(d*sr)]=np.maximum(act[i:i+int(d*sr)],k)
for l in P['lines']: x=fade(v[int(l['a']*sr):int(l['b']*sr)],.02,.05); VO.put(x,l['at'],1/1.0); mark(l['at'],len(x)/sr)
def say(n,t,g=1,f=None,pan=0,cut=None):
    x=raw(n); x=x[int(cut[0]*sr):int(cut[1]*sr)] if cut else x; x=fade(x*ref/loud(x),.02,.06); x=f(x) if f else bp(x,90); VO.put(x,t,g,pan); mark(t,len(x)/sr,.9 if g>.5 else 0)
def oldtape(x):
    n=len(x); t=np.arange(n)/sr; p=np.arange(n)+sr*.0011*np.sin(2*pi*.7*t)+sr*.00016*np.sin(2*pi*7.3*t); x=np.interp(p,np.arange(n),x); x=bp(x,320,3100,3); return np.tanh(x*2.4)*.62+bp(rng.standard_normal(n),500,5000)*.006
V=P['voices']; dj=raw('dadaji'); print('dadaji',len(dj)/sr)
say('dadaji',V['dadaji'],1.0,oldtape); say('dadaji',V['dadaji2'],.36,oldtape,.15,(len(dj)/sr-1.95,len(dj)/sr)); say('dadi-own',V['dadiown'],.98); say('dadi-en',V['dadien'],.95); say('meera',V['meera'],.98,lambda x:bp(x,110)); say('dadi',V['dadi'],1.02)
VO.verb(.7,.05,300,4500)
# ---- mix: the music steps back whenever someone speaks
w=np.hanning(int(.36*sr)); duck=np.clip(fftconvolve(act,w/w.sum(),'same'),0,1); mg=1-.46*duck
def lane(b,g): return b.L*g, b.R*g
out=[]
for c in ('L','R'):
    m=getattr(M,c)*.98+getattr(FL,c)*.9+getattr(DR,c)*.95; s=getattr(S,c)*.95+getattr(X,c)*1.0; o=getattr(VO,c)*1.12+m*mg*1.3+s*(1-.2*duck); out.append(o[:N])
o=np.stack(out,1); o=np.tanh(o*1.02)/1.0; n=int(.9*sr); o[-n:]*=np.linspace(1,0,n)[:,None]; pk=np.abs(o).max(); print('peak',pk.round(3)); o*=.93/pk if pk>.93 else 1
with wave.open('mix.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr); f.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
def lev(a,b,x): q=x[int(a*sr):int(b*sr)]; return round(20*np.log10(np.sqrt((q**2).mean())+1e-9),1)
mm=(M.L*.98+FL.L*.9+DR.L*.95)*mg*1.3; sf=S.L*.95+X.L
for a,b,t in ((1.5,4.7,'past'),(20.8,25,'dadaji'),(31.1,37,'city'),(46,49,'dusk'),(55,57,'title'),(60,65,'dadi'),(65.5,67.5,'sarvam'),(77.7,81,'private'),(92.4,94.6,'ring'),(98,102,'call'),(103,106,'miss'),(111,116,'end')): print(f"{t:8} voice {lev(a,b,VO.L*1.12):6} music {lev(a,b,mm):6} sounds {lev(a,b,sf):6}")

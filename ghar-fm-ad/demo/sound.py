"""Music, sounds and voices of the new film, timed by plan.json. python sound.py -> mix.wav"""
import json, wave, re, subprocess, numpy as np
from scipy.signal import sosfiltfilt, lfilter, fftconvolve, butter, sosfilt, resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d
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
def pizz(n,g=1,t=0,pan=0): M.put(pluck(n,.7,.35,.985),t,g,pan)
# chords: bass, then notes
D=(38,[62,66,69,74]); G=(43,[59,62,67,74]); Bm=(35,[59,62,66,71]); A=(45,[61,64,69,73]); Em=(40,[59,64,67,71]); Gm=(43,[58,62,67,70])
beat=.6; bar=2.4
# 1. 0 - 5.2: playful and sparse, plucked, with a beat of nothing before "And she never will"
for t,n,g in ((.15,62,.8),(.45,66,.6),(.75,69,.7),(1.35,74,.45),(1.95,69,.4),(2.25,71,.45),(2.55,69,.4),(2.85,66,.45)): pizz(n,g,t,.25*np.sin(t*5))
for t,n in ((.15,38),(1.35,45),(2.55,43)): M.put(bass(n,.6),t,.55)
for t,n,g in ((3.72,66,.5),(4.02,62,.45),(4.62,57,.9),(4.84,50,1.0)): pizz(n,g,t)        # the shrug: two small notes, then the plonk
FL.put(flute([(81,.5),(78,.5),(81,1)],.42),.55,.38,.2)
# 2. 5.2 - 9.6: thin and lonely
chordpad(M,[47,54],5.15,4.8,.5,800,1.4)
for t,n,g in ((5.35,78,.55),(6.55,73,.42),(7.75,71,.45),(8.6,66,.38)): M.put(piano(n,3.6,.5),t,g,.1)
chordpad(M,[57,64,69],8.4,1.5,.55,2400,1.3)
# 3. 9.6 - 15.2: the lift. The title, with rhythm
def groove(t0,t1,chords,drums=1.0,plk=.5,pad=.55,bright=1800,lead=0):
    i=0; t=t0
    while t<t1-.05:
        b,c=chords[i%len(chords)]; d=min(bar,t1-t); chordpad(M,[c[0],c[1],c[2]],t,d+.9,pad,bright,.45)
        for k in range(8):
            tt=t+k*beat/2
            if tt>=t1-.02: break
            if drums:
                DR.put(shaker(1 if k%2 else .55),tt,drums*.85,.25)
                if k in (0,4): DR.put(kick(),tt,.7*drums)
                if k in (2,6): DR.put(clap() if drums>.8 else tabla(310,.2,.6),tt,.6*drums)
                if k in (3,7): DR.put(tabla((196,262)[k//4],.26),tt+.004,.45*drums,-.3)
            if k in (0,3,4): M.put(bass(b+(12 if k==3 else 0),.7),tt,.75*max(drums,.5))
            M.put(pluck(c[(0,2,1,3,2,3,1,2)[k]]+(12 if lead and k in (3,7) else 0),1.5,.35),tt,plk,(-.4,.4)[k%2])
        t+=bar; i+=1
groove(9.6,15.2,[D,G,A],drums=1.0,plk=.62,pad=.8,bright=2600,lead=1)
M.put(low(),9.6,.55); 
for k,n in enumerate((62,66,69,74,78,81,86)): M.put(pluck(n,2.2,.2),9.62+k*.07,.45,(k-3)*.12)
FL.put(flute([(69,1),(74,1),(78,1.5),(76,.5),(74,1),(71,1),(74,2)],beat),10.2,.5,.08)
# 4. 15.2 - 36.6: light groove, stepping back for the question and for her answer
groove(15.2,22.8,[D,Bm,G,A],drums=.62,plk=.46,pad=.5)
chordpad(M,[50,57,62],22.8,7.4,.75,1100,.8)
for k in range(10): 
    tt=22.8+k*beat*1.2; M.put(pluck((62,69,66,71,59,66,62,69,64,69)[k],2.4,.65),tt,.42,(-.3,.3)[k%2])
chordpad(M,[47,54,59],30.0,3.4,.62,1000,.9); chordpad(M,[43,55,62],32.8,2.2,.62,1000,.8); chordpad(M,[45,57,64,69],34.4,2.6,.7,1600,.8)
for t,n in ((30.0,71),(31.2,66),(32.8,67),(34.45,69),(35.05,73),(35.65,76)): M.put(piano(n,3.6,.45),t,.34,.15)
for k,n in enumerate((69,73,76,81)): M.put(pluck(n,1.8,.25),36.05+k*.13,.36,(k-1.5)*.2)
# 5. 36.6 - 44: wide open, over the land
chordpad(M,[38,50,57,62,66,69],36.6,2.7,1.0,2600,.5); chordpad(M,[43,55,59,62,67,71],39.0,2.7,1.0,2600,.5); chordpad(M,[47,54,59,62,66,74],41.4,3.0,1.0,2600,.5)
M.put(low(),36.6,.5)
FL.put(flute([(74,2),(78,1),(81,2),(83,1),(81,1),(78,1),(76,1),(74,2)],beat),36.6,.55,-.1)
for i,(b,c) in enumerate((D,G,Bm)):
    t=36.6+i*2.4; M.put(bass(b,2.2),t,.7); DR.put(kick(),t,.55)
    for k in range(8): M.put(pluck(c[(0,1,2,3,2,3,1,2)[k]]+12,2.2,.3),t+k*.3,.3,(-.6,.6)[k%2]); DR.put(shaker(.8),t+k*.3+.15,.55,.3)
# 6. 44 - 55.6: warm
groove(44.0,50.0,[D,G,Em],drums=.45,plk=.5,pad=.62,bright=1700)
chordpad(M,[50,57,62,66],50.0,2.6,.8,1500,.6); chordpad(M,[43,55,59,62,67],52.2,3.6,.8,1700,.7)
for t,n in ((50.0,74),(50.6,78),(51.2,81),(52.3,79),(53.5,74),(54.7,71)): M.put(piano(n,3.4,.6),t,.45,.12)
for k,n in enumerate((62,66,69,74)): M.put(pluck(n,2.2,.4),55.0+k*.11,.4,(k-1.5)*.2)
# 7. 55.6 - 65.8: hold back. One low worried note, then tender
chordpad(M,[47,54],55.6,4.4,.42,650,1.6)
def lownote(t,d): 
    x=strings([35],d,520,1.6); i=int(t*sr); m=len(x[0]); M.L[i:i+m]+=x[0]*2.6; M.R[i:i+m]+=x[1]*2.6
lownote(57.9,3.4)
chordpad(M,[43,50,58,62],60.5,2.9,.55,900,1.0); chordpad(M,[45,52,57,61,64],63.2,3.0,.55,1000,1.0)
for t,n in ((56.0,73),(58.0,71),(60.6,70),(62.2,74),(63.9,69),(65.0,73)): M.put(piano(n,4,.45),t,.5,.1)
# 8. 65.8 - 68.4: the telephone has the stage; then joy comes back
chordpad(M,[45,57,64,69],66.6,1.9,.55,2600,1.6)
for k,n in enumerate((69,73,76,81,85)): M.put(pluck(n,1.6,.25),67.75+k*.11,.4,(k-2)*.15)
groove(68.4,75.6,[D,G,A],drums=.85,plk=.55,pad=.7,bright=2200,lead=1)
FL.put(flute([(78,1),(81,1),(86,2),(83,1),(81,1),(78,2)],beat),68.45,.36,-.15)
# 9. 76 - 81: everything, the biggest moment
chordpad(M,[45,57,61,64,69,73],75.5,1.7,1.7,3200,.7); FL.put(flute([(69,.5),(71,.5),(73,.5),(76,1)],.5),75.85,.7,.1); M.put(bass(45,1.6),75.9,.9); DR.put(kick(),75.9,.8); DR.put(kick(),76.5,.8)
for k in range(8): DR.put(tabla(196+k*18,.2),75.9+k*.15,.35+k*.09,(-.3,.3)[k%2])
for t,(b,c),d in ((77.1,D,1.2),(78.3,Bm,1.2),(79.5,G,.9),(80.4,A,.8)):
    chordpad(M,[b,b+12,c[0],c[1],c[2],c[3],c[2]+12],t-.1,d+.7,1.15,3400,.25); M.put(bass(b,d+.4),t,1.0); M.put(piano(c[3],3.5,.9),t,.62,.15); M.put(piano(c[0]-12,3.5,.9),t,.55,-.15); DR.put(kick(),t,.9)
for k in range(16):
    tt=77.1+k*.3
    if tt>80.9: break
    DR.put(shaker(1.2),tt,.9,.25); M.put(pluck((74,78,81,86,83,81,78,74,79,83,86,83,81,85,88,85)[k],1.8,.3),tt,.42,(-.5,.5)[k%2])
    if k%4==2: DR.put(clap(),tt,.8)
FL.put(flute([(74,1),(78,1),(81,2),(83,1.5),(81,.5),(86,2)],.5),77.0,.75,.05)
# 10. 81 - 86.5: the last chord
chordpad(M,[38,50,57,62,66,69,74,78],80.95,5.6,1.2,2800,.12); M.put(low(),81.0,.7); M.put(bass(38,3.2),81.0,.9); DR.put(kick(),81.0,.8)
for k,n in enumerate((50,57,62,66,69,74,78,81,86)): M.put(pluck(n,4.5,.25),81.0+k*.075,.55,(k-4)*.1)
for t,n in ((83.9,81),(84.3,86),(84.7,90)): M.put(piano(n,3.5,.5),t,.4,.2)
M.verb(2.4,.3); FL.verb(2.8,.5); DR.verb(.9,.12)
# ---- sounds
S=Bus(); X=Bus()
def loop(n,a,b,g,pan=0,lo=None,hi=None,fi=.4,fo=.4):
    x=raw(n); m=int((b-a)*sr)
    while len(x)<m: x=np.concatenate([x[:-sr//4],x[-sr//4:]*np.linspace(1,0,sr//4)+x[:sr//4]*np.linspace(0,1,sr//4),x[sr//4:]])
    x=bp(x[:m],lo,hi); x=x/np.sqrt((x**2).mean()+1e-9)*.1; x=np.tanh(x/.3)*.3; S.put(fade(x,min(fi,(b-a)/3),min(fo,(b-a)/3)),a,g,pan)
# home: birds, and the tea
for a,b,g in ((0,5.2,.13),(21.6,30.0,.09),(30.0,36.6,.04),(55.6,60.5,.05),(65.8,68.4,.07),(72.2,77.0,.07),(76.9,81.0,.05)):
    loop('233256',a,b,g,-.3,lo=300); loop('233507',a,b,g*.6,.4,lo=300)
def steam(d): m=int(d*sr); u=np.arange(m)/sr; return fade(bp(rng.standard_normal(m),2500,7000)*(.6+.4*np.sin(2*pi*.7*u)*np.sin(2*pi*1.9*u)),.6)
S.put(steam(5.2),0,.006,-.2); S.put(steam(4.0),21.6,.003,-.2); S.put(steam(4.6),55.7,.004,-.2)
def bell(f,d=.5,g=1): t=np.arange(int(d*sr))/sr; return sum(a*np.sin(2*pi*f*r*t)*np.exp(-t*(9+5*i)) for i,(r,a) in enumerate(((1,1),(2.76,.5),(5.4,.25))))*np.minimum(1,t/.001)*.05*g
X.put(bell(2650),.55,.55,-.35); X.put(bell(3100,.3),.68,.3,-.35)                           # cup on its saucer
# Meera's flat: room and far traffic; the city again while the voice crosses the land
loop('138277',5.2,9.6,.13,0,hi=1800); loop('129678',5.2,9.6,.025,.4)
loop('180328',36.6,44.0,.14,0,lo=150,fi=.6,fo=.8)
loop('129678',60.5,65.8,.02,.3); loop('129678',55.6,60.5,.035,-.4)
def whoosh(d=.9,lo=180,hi=2600): m=int(d*sr); x=bp(rng.standard_normal(m),lo,hi); return x*np.sin(pi*np.linspace(0,1,m)**.8)**2*.16
def click(g=1): k=raw('key'); return k/np.abs(k).max()*.3*g
X.put(whoosh(.5,700,5000),3.86,.6,.2); X.put(click(.5),3.88,.7,.1); X.put(click(.45),4.52,.6,.2); X.put(click(.4),4.8,.5,.2)                                                      # the phone is pushed away
X.put(whoosh(1.1),9.1,.8)                                                                  # the tape drops in
X.put(click(),10.0,1.0); X.put(click(.6),10.09,1.0)                                         # cassette
X.put(whoosh(.75,400,5200),20.45,1.0,.3); X.put(whoosh(.7,900,7000),20.95,.7,-.5)           # the message flies off
def buzz(d=.32): t=np.arange(int(d*sr))/sr; x=np.tanh(3*np.sin(2*pi*165*t))*(.6+.4*np.sin(2*pi*31*t))+.25*bp(rng.standard_normal(len(t)),300,1500); return fade(bp(x,90,1400),.012,.03)*.11
X.put(buzz(),21.9,1,.15); X.put(buzz(),22.34,.9,.15)
for t,n in ((21.9,86),(22.02,93)): X.put(bell(hz(n),.7),t,.7,.15)
def ping(n,d=.6): t=np.arange(int(d*sr))/sr; return (np.sin(2*pi*hz(n)*t)+.4*np.sin(2*pi*hz(n+12)*t))*np.exp(-t*9)*np.minimum(1,t/.003)*.09
# button presses inside the clips of the app
def J(n): return json.load(open(f'clips/{n}.json'))['taps'][0][0]
AT_CLIP=dict(link=15.2,bolo=22.72-J('bolo'),speak=29.3-J('speak'),group=44.0,prism=60.5); TAPS={}
for name,at in AT_CLIP.items():
    try: TAPS[name]=[round(at+q[0],3) for q in json.load(open(f'clips/{name}.json'))['taps']]
    except FileNotFoundError: TAPS[name]=[]
    for t in TAPS[name]: X.put(click(.8),t,1); X.put(ping(93,.12),t,.45)
def shimmer(d): t=np.arange(int(d*sr))/sr; return sum(np.sin(2*pi*hz(n)*t+i)*(.5+.5*np.sin(2*pi*(5+i*.7)*t)) for i,n in enumerate((86,90,93,98)))*np.sin(pi*t/d)**.7*.011
X.put(shimmer(3.4),36.7,.7,-.3); X.put(shimmer(3.6),39.6,.7,.3)                             # the wave
X.put(whoosh(1.6,250,3500),36.0,.8)
for t,n in ((37.6,81),(39.5,83),(41.4,86),(42.4,90)): X.put(ping(n,.9),t,.55,.2)            # the four names light up
for t,n in ((62.6,79),(62.76,74)): X.put(ping(n,.8),t,.5)
X.put(buzz(),61.0,.45,.1); X.put(buzz(),63.6,.6,.1)                                    # Prism notices
def ring(d): t=np.arange(int(d*sr))/sr; h=np.abs(np.sin(2*pi*11*t))**.5; x=sum(a*np.sin(2*pi*f*t+f) for f,a in ((1410,1),(1760,.9),(2890,.4),(3630,.3),(5100,.15)))*(.55+.45*h); return fade(bp(x,700,9000),.006,.2)*.05
X.put(ring(.7),66.1,2.4,.12); X.put(ring(.65),66.95,2.4,.12)
X.put(click(1.1),67.62,1); X.put(click(.6),67.71,1)                                          # the receiver
X.put(whoosh(1.4,300,4000),76.0,.8); X.put(shimmer(2.6),77.2,.6,.2); X.put(shimmer(3.0),81.0,.6,-.2)
X.put(click(.9),81.05,1)
# small pops: the phone lights up, the languages, the tape on its mast, the pills over the family, the web address
def pop(n,d=.16): t=np.arange(int(d*sr))/sr; return np.sin(2*pi*hz(n)*t*(1+.25*np.exp(-t*60)))*np.exp(-t*34)*np.minimum(1,t/.002)*.12
for t,n in ((2.45,88),(2.57,93)): X.put(ping(n,.5),t,.45,.15)
for i in range(11): X.put(pop(74+(0,2,4,7,9,12,14,16,19,21,24)[i]),12.95+i*.085,.55,(-.3,.3)[i%2])
for t,n,g in ((41.38,76,.8),(44.95,81,.8),(45.07,86,.7),(46.55,79,.7),(48.35,84,.7),(82.75,81,.6)): X.put(pop(n,.3),t,g,-.1)
X.verb(1.0,.1); S.verb(1.0,.05)
# ---- voices: every line at the same loudness, on top
def kweight(x):
    for b,a in (([1.53084123,-2.65097961,1.16906661],[1,-1.66365545,.71259054]),([1,-2,1],[1,-1.98916967,.98919576])): x=lfilter(b,a,x)   # BS.1770, for 44.1 kHz
    return x
def loud(x):
    k=kweight(x); h=int(.1*sr); p=np.array([(k[i:i+4*h]**2).mean() for i in range(0,max(1,len(k)-4*h),h)]); p=p[p>p.max()*.02]; p=p[p>p.mean()*.1]; return -.691+10*np.log10(p.mean())
def voice(i):
    n,a,b=('d1',4.6,6.4) if i=='d1t' else (i,0,None)
    w=wave.open(f'voices/{n}.wav'); r=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768
    x=x[int(a*r):int(b*r) if b else None]; x=resample_poly(x,sr//100,r//100); return fade(bp(x,80),.015,.06)
def limit(x,ceil):
    g=np.minimum(1,ceil/(np.abs(x)+1e-9)); n=int(.004*sr); return x*uniform_filter1d(minimum_filter1d(g,2*n+1),n)
VLOUD=-17.0; VO=Bus(); LINES={}
for l in P['lines']:
    x=voice(l['id'])
    for _ in range(6): x=limit(x*10**((VLOUD-loud(x))/20),.62)
    VO.put(x,l['at']); LINES[l['id']]=(l['at'],l['at']+len(x)/sr,x)
room=Bus(); room.L+=VO.L; room.R+=VO.R; room.verb(.6,1.0,300,4500); VO.L+=(room.L-VO.L)*.05; VO.R+=(room.R-VO.R)*.05
# ---- mix
bed=np.stack([M.L*.98,M.R*.98],1)[:N]*1.25; tune=np.stack([FL.L*.9+DR.L*.95,FL.R*.9+DR.R*.95],1)[:N]*1.25   # the tune and the drums are what words have to fight with
sounds=np.stack([S.L+X.L, S.R+X.R],1)[:N]
vo=np.stack([VO.L,VO.R],1)[:N]
def db(q): return 10*np.log10((q**2).mean()+1e-12)
def speaking(x):   # where the words are, in 50 ms steps
    h=int(.05*sr); e=np.array([db(x[i:i+h]) for i in range(0,len(x),h)]); return np.repeat(e>e.max()-25,h)[:len(x)]
T=np.arange(N)/sr
# the music's level over time, before the voices push it down (dB)
ride=np.interp(T,[0,5.0,5.3,9.3,9.7,15.0,15.4,22.6,22.9,36.4,36.8,43.8,44.2,55.4,55.9,65.6,65.9,68.2,68.6,75.4,76.2,76.9,80.9,81.2,83.8,84.6,86.5],
                 [0,0,  -3, -3,  2,  2,   0,   0,   -4,  -4,  3,   3,   0,   0,   -3,  -3,  -5,  -5,  0,   0,   3,   6,   6,  1,   2,   5,   3])
bed*=10**(ride[:,None]/20); tune*=10**(ride[:,None]/20)
# While somebody speaks, and in the short breaths between two lines, the tune and the drums nearly leave, and what stays is
# hollowed out where speech lives (300 to 4000 Hz). The music only comes back where nobody speaks for a while.
talk=np.zeros(N); spans=sorted((a,b) for a,b,_ in LINES.values()); joined=[list(spans[0])]
for a,b in spans[1:]:
    if a-joined[-1][1]<1.25: joined[-1][1]=b
    else: joined.append([a,b])
for a,b in joined: talk=np.maximum(talk,np.interp(T,[a-.45,a-.08,b+.15,b+.95],[0,1,1,0]))
def pocket(x): return x-.6*sosfiltfilt(butter(2,[300,4000],'band',fs=sr,output='sos'),x,axis=0)
k=talk[:,None]; music=(bed*(1-k)+pocket(bed)*k)+tune*10**(-14*k/20)
# each line gets as much room as it needs: 20 dB between voice and music (18 in the big moment)
duck=np.zeros(N)   # dB
for i,(a,b,x) in LINES.items():
    s=int(a*sr); e=min(N,s+len(x)); on=speaking(x)[:e-s]; need,floor=(18.0,16.5) if i=='n8' else (20.0,18.0)
    both=(music+sounds)[s:e]; cut=max(4.0, need-(db(vo[s:e][on])-db(both[on]))); h=sr
    for k in range(0,max(1,len(on)-h),sr//10):   # and no single second where the words get crowded
        q=on[k:k+h]
        if q.mean()>.5: cut=max(cut,floor-(db(vo[s:e][k:k+h][q])-db(both[k:k+h][q])))
    pre=int(.4*sr); post=int(.7*sr); lo=max(0,s-pre); hi=min(N,e+post); c=np.full(hi-lo,cut); c[:s-lo]*=np.linspace(0,1,s-lo); c[e-lo:]*=np.linspace(1,0,hi-e)
    duck[lo:hi]=np.maximum(duck[lo:hi],c)
for (_,b,_),(a,_,_) in zip(sorted(LINES.values(),key=lambda q:q[0]),sorted(LINES.values(),key=lambda q:q[0])[1:]):   # no swelling up in a short breath
    if a-b<1.25: p,q=int((b-.05)*sr),int((a+.05)*sr); duck[p:q]=np.maximum(duck[p:q],np.linspace(duck[p],duck[q],q-p))
duck=uniform_filter1d(duck,int(.3*sr))
music*=10**(-duck[:,None]/20); sounds*=10**(-duck[:,None]*.6/20)
# the comic beat of nothing
hush=np.interp(T,[0,3.2,3.28,3.62,3.72,86.5],[1,1,0,0,1,1]); music*=hush[:,None]; sounds*=hush[:,None]
o=vo+music+sounds
end=np.interp(T,[0,.02,85.2,86.5],[0,1,1,0]); o*=end[:,None]
def limiter(y,ceil=.89):
    g=np.minimum(1,ceil/(np.abs(y).max(1)+1e-9)); n=int(.006*sr); g=uniform_filter1d(minimum_filter1d(g,2*n+1),n); g=np.minimum(g,uniform_filter1d(minimum_filter1d(g,int(.08*sr)),int(.04*sr))); return y*g[:,None]
def write(path,y):
    with wave.open(path,'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr); f.writeframes(np.round(np.clip(y,-1,1)*32767).astype('<i2').tobytes())
FF=subprocess.run(['node','-e',"process.stdout.write(require('ffmpeg-static'))"],capture_output=True,text=True,check=True).stdout
def ebu(path):
    r=subprocess.run([FF,'-hide_banner','-nostats','-i',path,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    t=r[r.rindex('Summary:'):]; return float(re.search(r'I:\s+(-?[\d.]+) LUFS',t)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS',t)[1]), float(re.search(r'LRA:\s+(-?[\d.]+) LU',t)[1])
gain=1.0
for _ in range(5):
    y=limiter(o*gain); write('mix.wav',y); I,TP,LRA=ebu('mix.wav')
    if abs(I+15)<.15: break
    gain*=10**((-15-I)/20)
# ---- the numbers
print(f'mix.wav {len(y)/sr:.2f} s  integrated {I} LUFS  true peak {TP} dBFS  sample peak {np.abs(y).max():.3f}  range {LRA} LU  clipped samples {(np.abs(y)>=.999).sum()}  gain {20*np.log10(gain):+.1f} dB')
others=(music+sounds)*end[:,None]; V=vo*end[:,None]
print('line    at     voice LUFS | voice over music+sounds: whole line, worst second (dB)')
for i,(a,b,x) in LINES.items():
    s=int(a*sr); e=min(N,s+len(x)); on=speaking(x)[:e-s]; v=V[s:e]; m=others[s:e]; h=int(1.0*sr); worst=99
    for k in range(0,max(1,len(on)-h),sr//10):
        q=on[k:k+h]
        if q.mean()>.5: worst=min(worst,db(v[k:k+h][q])-db(m[k:k+h][q]))
    print(f"{i:4} {a:6.1f}  {loud(x):6.1f}  {db(v[on])-db(m[on]):8.1f} {worst:8.1f}")
def shortterm(a,b): q=y[int(a*sr):int(b*sr)]; return round(-.691+10*np.log10(sum((kweight(q[:,c])**2).mean() for c in (0,1))+1e-12),1)
for n,a,b in (('home',0,5.2),('lonely',5.2,9.6),('title',9.6,15.2),('link',15.2,21.6),('question',22.8,29),('answer',29.9,36.4),('land',36.6,44),('sunday',44,55.6),('fall',55.6,65.8),('ring',65.8,68.4),('call',68.4,76),('biggest',76,81),('end',81,86.5)): print(f'  {n:8} {shortterm(a,b):6} LUFS')
h=int(.1*sr); e=np.array([db(y[i:i+h]) for i in range(0,N-h,h)]); d=np.diff(e); 
print('jumps over 14 dB in 0.1 s, whole mix:',len(np.where(np.abs(d)>14)[0]))
bed=(music+sounds)*end[:,None]*gain; e=np.array([db(bed[i:i+h]) for i in range(0,N-h,h)]); d=np.diff(e)
print('jumps over 12 dB in 0.1 s, music and sounds alone (time, dB, level after):',[(round((k+1)*.1,1),round(float(d[k])),round(float(e[k+1]))) for k in np.where((np.abs(d)>12)&(np.maximum(e[:-1],e[1:])>-45))[0]])
for n,a,b in (('swell 75.8-77.2',75.8,77.2),('after n8 80.5-81.8',80.5,81.8),('last chord 84-85',84,85),('open land 36.6-37.2',36.6,37.2),('title gap 14.7-15.2',14.7,15.2)): print(f'  {n}: {shortterm(a,b)} LUFS')
# the bed alone is only measured, not written
print('taps',TAPS)

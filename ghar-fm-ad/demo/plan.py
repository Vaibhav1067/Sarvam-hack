"""Where every line of the film sits. Pictures, captions and sound all follow plan.json."""
import json,wave,numpy as np
AT=dict(n1=1.3,n2=5.7,n3=10.2,n4=15.7,h1=22.8,d1=29.9,n5=37.2,n6=44.4,d1t=50.2,e1=52.3,d2=56.2,n7=60.7,m1=68.6,d3=72.3,n8=77.2,n9=81.8)
CUT={'d1t':('d1',4.6,6.4)}
def load(i):
    n,a,b=CUT.get(i,(i,0,99)); w=wave.open(f'voices/{n}.wav'); r=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768; return x[int(a*r):int(b*r)],r
def env(x,r,f=30):
    e=np.array([np.sqrt((x[int(i*r/f):int((i+1)*r/f)]**2).mean()+1e-12) for i in range(int(len(x)/r*f))]); return [round(float(q),3) for q in np.clip(e/np.percentile(e,92),0,1.2)]
V={i:load(i) for i in AT}; lines=[dict(id=i,at=AT[i],end=round(AT[i]+len(V[i][0])/V[i][1],2)) for i in AT]
for a,b in zip(lines,lines[1:]):
    if b['at']<a['end']: print('!! overlap',a,b)
# n: the narrator. v: somebody in the film, so the words are in quotes.
C=[(1.3,3.35,'My Dadi has never installed an app.'),(3.5,4.9,'And she never will.'),(5.7,9.3,'So every Sunday, I told myself... I’ll call her tomorrow.'),(10.2,12.0,'Then we built Ghar FM.'),(12.1,14.7,'A radio station, just for our family.'),
(15.7,18.0,'I ask her one question, and send her a link.'),(18.1,20.0,'No sign up. No typing.'),(22.8,26.6,'“Hello Dadi! Meera asks: what was your first job?”'),(26.7,28.9,'“Press the big button and speak.”'),
(29.9,32.3,'“I sorted letters at the post office.”'),(32.4,34.3,'“And your grandfather’s letters...”'),(34.45,36.5,'“I always read them first!”'),(37.2,39.4,'Sarvam AI writes down her Hindi,'),(39.5,41.4,'puts it in everyone’s language,'),(41.5,43.6,'and a host turns it into a show.'),
(44.4,46.5,'On Sunday, it lands in our family group.'),(46.6,48.3,'Her real voice first.'),(48.4,50.1,'Then, the same words in mine.'),(50.2,52.0,'“सबसे पहले मैं ही पढ़ती थी!”'),(52.3,55.3,'“I always read your grandfather’s letters first!”'),
(56.2,60.3,'“Oh, don’t worry... I just slipped a little in the bathroom.”'),(60.7,63.9,'And when she tries to hide a fall, Sarvam Prism notices.'),(64.0,65.7,'We are asked to call her first.'),
(68.6,72.1,'“Dadi! You read ALL his letters?”'),(72.3,73.7,'“Every single one!”'),(73.8,75.9,'“Come, child. I’ll put the tea on.”'),(77.2,78.7,'She never installed the app.'),(78.8,80.7,'She’s just the star of the show.')]
json.dump(dict(total=86.5,lines=lines,voices={i:AT[i] for i in AT},caps=[dict(a=a,b=b,t=t) for a,b,t in C],env={i:env(*V[i]) for i in AT}),open('plan.json','w',encoding='utf8'),ensure_ascii=False)
for l in lines: print(l['id'],l['at'],l['end'])

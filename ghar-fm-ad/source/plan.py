"""Where every line sits in the film. Change a number here and pictures, captions and sound all follow."""
import json, numpy as np
sr=44100; v=np.fromfile('v.raw',dtype=np.float32)
def quiet(a,b):  # the quietest moment between two source times, a safe place to cut
    s=v[int(a*sr):int(b*sr)]; w=int(.03*sr); e=np.convolve(s*s,np.ones(w)/w,'same'); return a+(np.argmin(e[w:-w])+w)/sr
c1=quiet(42.9,44.4); c2=quiet(47.2,48.1); c3=quiet(60.8,61.9); c4=quiet(49.75,50.6); c5=quiet(52.1,53.1); c6=quiet(54.1,54.6); c7=quiet(55.55,56.15)
print('cuts',[round(x,2) for x in (c1,c2,c3,c4,c5,c6,c7)])
L=[('l1',0,3.34,1.5),('l2',3.64,13.22,5.5),('l3',13.64,18.52,15.6),('l4',18.87,22.46,25.8),('l5',23.58,29.5,31.1),('l6',29.7,33.6,37.2),('l7',34.02,38.23,41.6),('l8',38.55,41.37,46.2),
('l9a',41.81,c1,51.0),('l9b',c1,c2,53.9),('l10a',c2,c4,57.7),('l10b',c4,c5,65.4),('l10c',c5,c6,67.7),('l10d',c6,c7,69.2),('l10e',c7,57.6,75.4),
('l11a',57.81,c3,77.6),('l11b',c3,64.3,81.1),('l11c',64.6,67.33,84.6),('l12',67.54,71.13,87.9),('l13',71.48,75.13,103.0),('l14',75.47,78.55,107.0),('l15',79.1,81.87,110.7)]
def trim(a,b):
    w=int(.01*sr); x=v[int(a*sr):int(b*sr)]; r=np.array([np.sqrt((x[i:i+w]**2).mean()) for i in range(0,len(x)-w,w)]); k=np.where(r>10**(-36/20))[0]; k=[i for i in k if (r[max(0,i-6):i+7]>10**(-36/20)).sum()>=6]; return max(0,a+k[0]*.01-.05), a+k[-1]*.01+.09
L=[(i,*trim(a,b),t) for i,a,b,t in L]; W=json.load(open('words.json')); lines=[]
for i,(id,a,b,at) in enumerate(L):
    lines.append(dict(id=id,a=round(a,3),b=round(b,3),at=at,end=round(at+b-a,3)))
    if i and at<lines[i-1]['end']-.02: print('!! overlap',id,lines[i-1]['end'])
voices=dict(dadaji=20.75,dadaji2=29.35,dadiown=60.0,dadien=70.75,meera=95.4,dadi=98.0)
caps=[(1.5,4.9,'There was a time when voices came home by post.'),(5.5,8.7,'When Dadaji worked far away, he’d put in a cassette,'),(8.95,10.9,'press record... and just talk.'),(11.0,15.2,'About the food, the weather, how much he missed home.'),
(15.6,20.6,'Two weeks later, the whole family would sit around one tape player and listen.'),(20.75,25.4,'“Listen... all is well here. I just miss home so much.”','v'),(25.8,29.5,'And when everyone slept, Dadi would play it again.'),
(31.1,34.4,'Today, we can call anyone in one second.'),(34.5,37.0,'And we keep saying “tomorrow”.'),(37.2,38.6,'Dad has the news.'),(38.6,39.7,'Mum has work.'),(39.7,41.2,'Meera has her headphones.'),(41.6,45.9,'And six hundred kilometres away, Dadi makes tea for one.'),(46.2,49.2,'She keeps the phone close. Just in case.'),
(51.0,52.9,'So we brought the cassette back.'),(53.9,57.4,'This is Ghar FM, your family’s own radio station.'),(57.7,59.6,'Everyone sends one short voice note.'),(60.0,65.1,'“I made carrot pickle today, just the way your Dadaji liked it.”','v'),(65.4,67.4,'Sarvam AI turns them into one show.'),(67.7,69.1,'Dadi speaks in Hindi.'),(69.2,70.6,'Meera hears it in English,'),(70.75,75.3,'“Today I made carrot pickle, just the way your grandfather liked it.”','v'),(75.4,77.2,'and nobody misses a word.'),
(77.6,80.9,'And like those old tapes, it belongs only to your family.'),(81.1,84.4,'Every saved recording is locked with your own key.'),(84.6,87.5,'We can’t open it. Nobody at Ghar FM can.'),(87.9,91.6,'And when the show ends, it tells you who to call, and why.'),(95.4,97.8,'“Hello, Dadi? Had your tea?”','v'),(98.0,102.2,'“Oh, my child! Come, the tea is on.”','v'),(103.0,106.8,'One day, these voices will be what you miss the most.'),(107.0,110.2,'So save them. And call them, while you can.')]
def env(name,fps=30):
    x=np.fromfile(f'snd/{name}.raw',dtype=np.float32); n=int(np.ceil(len(x)/sr*fps)); e=np.array([np.sqrt((x[int(i*sr/fps):int((i+1)*sr/fps)]**2).mean()+1e-12) for i in range(n)]); return [round(float(q),3) for q in np.clip(e/np.percentile(e,92),0,1.2)]
E={k:env(f) for k,f in dict(dadaji='dadaji',dadiown='dadi-own',dadien='dadi-en',meera='meera',dadi='dadi').items()}
json.dump(dict(total=117.0,lines=lines,voices=voices,caps=[dict(a=c[0],b=c[1],t=c[2],v=len(c)>3) for c in caps],env=E),open('plan.json','w',encoding='utf8'),ensure_ascii=False)
for l in lines: print(l['id'],l['at'],'->',l['end'])

import json, numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('base.en',device='cpu',compute_type='int8',cpu_threads=8,local_files_only=True)
segs,_=m.transcribe(np.fromfile('v16.raw',dtype=np.float32),word_timestamps=True,initial_prompt="Ghar F M. Sarvam A.I. Dadi, Dadaji, Meera, Mum, Dad. Cassette.")
W=[[round(w.start,2),round(w.end,2),w.word.strip()] for s in segs for w in s.words]
json.dump(W,open('words.json','w')); print(' '.join(f"{a}:{w}" for a,b,w in W))

"""Cuts the fonts into one small file for each script, for the web. Run in ghar-fm: python scripts/make-fonts.py (needs: pip install fonttools brotli)"""
import os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
A='node_modules/@expo-google-fonts/'; OUT='public/fonts/'; os.makedirs(OUT,exist_ok=True)
F={'GoogleSans_400Regular':'google-sans/400Regular/','GoogleSans_500Medium':'google-sans/500Medium/','GoogleSans_600SemiBold':'google-sans/600SemiBold/','GoogleSans_700Bold':'google-sans/700Bold/','Kalam_700Bold':'kalam/700Bold/'}
C='U+200C-200D,U+25CC'; D='U+0951-0952,U+0964-0965'
R={'latin':'U+0000-024F,U+02BB-02DC,U+1E00-1EFF,U+2000-200B,U+200E-206F,U+20A0-20CF,U+2100-2199,U+2212,U+2215,U+2248,U+2260-2265',
 'deva':'U+0900-097F,U+1CD0-1CFF,U+A8E0-A8FF','beng':'U+0980-09FF','guru':'U+0A00-0A7F,U+A830-A839','gujr':'U+0A80-0AFF','orya':'U+0B00-0B7F','taml':'U+0B80-0BFF','telu':'U+0C00-0C7F','knda':'U+0C80-0CFF','mlym':'U+0D00-0D7F'}
def one(job):
    n,s=job; u=R[s]+('' if s=='latin' else ','+C+','+D+',U+0020-0040,U+20B9')
    o=f'{OUT}{n}-{s}.woff2'; subprocess.run([sys.executable,'-m','fontTools.subset',A+F[n]+n+'.ttf','--unicodes='+u,'--layout-features=*','--flavor=woff2','--output-file='+o],check=True,capture_output=True); return n,s,os.path.getsize(o)//1024
J=[(n,s) for n in F for s in R if not (n.startswith('Kalam') and s not in('latin','deva'))]
with ThreadPoolExecutor(6) as e: r=list(e.map(one,J))
for s in R: print(s,[k for n,t,k in r if t==s])

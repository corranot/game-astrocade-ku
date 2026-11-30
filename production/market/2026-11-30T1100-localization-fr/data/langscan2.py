import re,sys,os,json
base=sys.argv[1]
games=[l.rstrip('\n').split('\t') for l in open(base+'/games.tsv')]
CODES='en id es ar fr pt hi vi de ja ko zh ru tr th it bn ur fa ms tl pl nl'.split()
out={}
for g,t,p in games:
    f=f'{base}/cap/{g}/srcdoc.html'
    if not os.path.exists(f): print(f'{t[:24]:24} | NO CAPTURE'); continue
    s=open(f,encoding='utf-8',errors='ignore').read()
    m=f.replace('srcdoc.html','msgs.json')
    if os.path.exists(m): s+=open(m,encoding='utf-8',errors='ignore').read()
    s=re.sub(r'data:[^"\'\s)]{200,}','',s)
    s2=re.sub(r'\\u([0-9a-fA-F]{4})',lambda x:chr(int(x.group(1),16)),s)
    keys=set()
    for c in CODES:
        if re.search(r'(?<![\w.$-])\\?["\']?'+c+r'\\?["\']?\s*:\s*\\?["\'\[{`]',s): keys.add(c)
    lists=set()
    for lm in re.finditer(r'\[\s*\\?["\'](?:[a-z]{2}(?:-[A-Za-z]+)?)\\?["\'](?:\s*,\s*\\?["\'][a-z]{2}(?:-[A-Za-z]+)?\\?["\']){3,}\s*\]',s):
        lists|=set(re.findall(r'[a-z]{2}',lm.group(0)))
    ar=len(re.findall(r'[\u0600-\u06ff]',s2))
    fr=len(re.findall(r"\b(Rejouer|Jouer|Suivant|Niveau|Touche|Bravo|Continuer|Démarrer|Réessayer|Appuie|Termin)",s2))
    es=len(re.findall(r"\b(Jugar|Siguiente|Nivel|Toca|Reintentar|Continuar|¡)",s2))
    idw=len(re.findall(r"\b(Main|Lanjut|Ketuk|Tingkat|Coba lagi|Selesai|Hebat)",s2))
    have=sorted(keys|lists)
    print(f'{t[:24]:24} {p:>6} ar#={ar:5} frW={fr:3} esW={es:3} idW={idw:3} | {" ".join(have)}')

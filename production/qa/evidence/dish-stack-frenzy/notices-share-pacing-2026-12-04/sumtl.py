import sys,re
w=None; rows={}
for line in open(sys.argv[1]):
    m=re.match(r'\[(\d+)-',line)
    if m: w=int(m.group(1)); rows[w]=[]; continue
    if w is None or not line.startswith('  '): 
        if line.startswith('taps'): print(line.strip())
        continue
    t,ev=line.strip().split(' ',1); rows[w].append(ev)
for w in sorted(rows):
    ev=rows[w]; tags=[]
    loads=sum(e.startswith('newLoad') for e in ev); cl=sum(e=='end:clear' for e in ev); wr=sum(e=='end:wrap' for e in ev)
    combos=[int(re.search(r' n(\d+)',e).group(1)) for e in ev if e.startswith('combo')]
    if combos: tags.append(f"{len(combos)} shelves (max {max(combos)})")
    if cl: tags.append(f"{cl} clear")
    if wr: tags.append(f"{wr} out of trips")
    for k in ['fever','goalDone','kitchen','ftue','ftueEnd']:
        n=sum(e.split(':')[0]==k for e in ev)
        if n: tags.append(f"{k}x{n}" if n>1 else k)
    toasts=sorted(set(e.split(':',1)[1] for e in ev if e.startswith('toast:')))
    modals=sorted(set(e.split(':',1)[1] for e in ev if e.startswith('modal:')))
    if modals: tags.append('sheet '+'/'.join(modals))
    print(f"{w//60}:{w%60:02d} | "+', '.join(tags)+(' | '+'; '.join(t[:28] for t in toasts) if toasts else ''))

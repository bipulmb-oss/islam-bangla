"""Excel file theke docs/data.js banay:
  python tools/build-data.py "path/to/8. ইসলাম.xlsx"
"""
import zipfile,sys,json,re,os
import xml.etree.ElementTree as E
N={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
R='{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'
M='{%s}'%N['m']
z=zipfile.ZipFile(sys.argv[1])
def runs(si):
    rs=si.findall('m:r',N)
    if not rs: return [[''.join(t.text or '' for t in si.findall('m:t',N)),'',False]]
    o=[]
    for r in rs:
        p=r.find('m:rPr',N);c='';b=False
        if p is not None:
            k=p.find('m:color',N); c=(k.get('rgb') or '') if k is not None else ''; b=p.find('m:b',N) is not None
        o.append([''.join(t.text or '' for t in r.findall('m:t',N)),c[-6:],b])
    return o
ss=[runs(s) for s in E.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si',N)]
st=E.fromstring(z.read('xl/styles.xml'))
fonts=[]
for f in st.find('m:fonts',N):
    k=f.find('m:color',N);s=f.find('m:sz',N)
    fonts.append(((k.get('rgb') or '')[-6:] if k is not None else '',f.find('m:b',N) is not None,s.get('val') if s is not None else ''))
xf=[int(x.get('fontId',0)) for x in st.find('m:cellXfs',N)]
rel={r.get('Id'):r.get('Target') for r in E.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
out=[]
for sh in E.fromstring(z.read('xl/workbook.xml')).find('m:sheets',N):
    x=E.fromstring(z.read('xl/'+rel[sh.get(R)].lstrip('/').replace('xl/','')))
    cells=[]
    for c in x.iter(M+'c'):
        v=c.find('m:v',N);t=c.get('t')
        if t=='s' and v is not None: r=ss[int(v.text)]
        elif t=='inlineStr': r=runs(c.find('m:is',N))
        elif v is not None: r=[[v.text,'',False]]
        else: continue
        if not ''.join(a[0] for a in r).strip(): continue
        f=fonts[xf[int(c.get('s',0))]]
        cells.append({'ref':c.get('r'),'runs':r,'font':f})
    out.append({'name':sh.get('name'),'state':sh.get('state','visible'),'cells':cells,'merges':[m.get('ref') for m in x.iter(M+'mergeCell')],'drawing':x.find('m:drawing',N) is not None})
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALAT=ROOT+'/tools/salat.json'   # sajano bole hate lekha
OUT=ROOT+'/docs/data.js'
sys.stdout.reconfigure(encoding='utf-8')

# ---- app data ----
def num(r): return int(re.sub(r'\D','',r))
class Sheet:
    def __init__(s,o):
        s.c={c['ref']:c for c in o['cells']}; s.used=set()
        s.last=max(num(r) for r in s.c)
    def t(s,ref,mark=True):
        c=s.c.get(ref)
        if not c: return ''
        s.used.add(ref); rs=c['runs']; out=''
        for txt,col,_ in rs:
            on=mark and len(rs)>1 and col not in('','000000','212529','FFFF00') and txt.strip(' ।.,')
            out+='**'+txt+'**' if on else txt
        out=re.sub(r'\s{5,}[A-Z]$','',out.replace('****',''))
        return re.sub(r'[ \t\n_]+',' ',out).strip()
    def font(s,ref): return s.c[ref]['font'] if ref in s.c else ['',False,'']
def col(sh,c,a,b): return [x for x in (sh.t(f'{c}{r}') for r in range(a,b+1)) if x]
def sec(title,kind,items): return {'title':re.sub(r'[।:\s]+$','',re.sub(r'^\d+\.\s*','',title.replace('**',''))),'kind':kind,'items':items}
def clean(n): return str(int(float(n))) if re.fullmatch(r'\d+(\.0)?',n) else n
def prose(sh,c,a,b):
    """Lomba line porer row-te chole gele abar jora lagay."""
    out=[];prev=None
    for r in range(a,b+1):
        x=sh.t(f'{c}{r}')
        if not x: prev=None; continue
        if prev and len(prev)>110 and not re.search(r'[।.?!:)’]$',prev): out[-1]+=' '+x
        elif x.endswith(':') and len(x)<45: out.append({'h':x.rstrip(': ')})
        else: out.append(x)
        prev=x
    return out

HELD={}   # public version theke baire rakha ghor
def hold(name,sh,refs,why):
    HELD.setdefault(name,[]).append(why)
    sh.used.update(r for r in refs if r in sh.c)

def itihas(s):
    hold('ইতিহাস',s,['B43']+[f'B{r}' for r in range(260,276)],'B43, B260-B275')
    o=[sec('নবীদের স্থান ও বয়স','table',[re.split(r'\s{2,}',re.sub('_',' ',''.join(x[0] for x in s.c[f'B{r}']['runs'])).strip()) for r in range(2,22)])]
    s.used.update(f'B{r}' for r in range(2,22))
    o.append(sec('নবীদের তালিকা','notes',prose(s,'B',23,36)))
    o.append(sec('শেষ যুগ ও ইতিহাস','notes',prose(s,'B',38,42)+prose(s,'B',44,47)))
    heads=[r for r in range(48,260) if s.font(f'B{r}')[0]=='0000FF' or r in(227,240)]
    for i,r in enumerate(heads):
        o.append(sec(s.t(f'B{r}'),'notes',prose(s,'B',r+1,(heads+[260])[i+1]-1)))
    return o
def khalifa(s):
    o=[];cur=None
    for r in range(1,s.last+1):
        b,c,d=(s.t(f'{x}{r}') for x in 'BCD')
        if b:
            if c and not d and "খলিফা" in b: b,c=f'{c}{")" if c.count("(")>c.count(")") else ""}: {b}',''
            cur=sec(b,'facts',[]);o.append(cur)
        if c and d: cur['items'].append({'k':c.rstrip(': '),'v':[d]})
        elif d:
            if cur['items']: cur['items'][-1]['v'].append(d)
            else: cur['items'].append({'k':'','v':[d]})
    return o
def tasbih(s):
    o=[];r=1
    while r<=s.last:
        f=s.font(f'B{r}')
        if r==153:
            o.append(sec(s.t('B153'),'notes',[]))
            for c,z in(('B',161),('C',159)):
                o[-1]['items']+=[{'h':re.sub(r'^\d\.\s*','',s.t(f'{c}154'))},' '.join(col(s,c,155,156)),' '.join(col(s,c,157,z))]
            o[-1]['items'].append(s.t('B162')); r=163; continue
        b,c=s.t(f'B{r}'),s.t(f'C{r}')
        if b and f[1] and f[2] in('12.0','12') : o.append(sec(b,'verse',[]))
        elif b and f[0]=='0000FF':
            o[-1]['items'].append({'h':b}); 
            if c: o[-1]['items'].append({'t':c})
        elif b or c: o[-1]['items'].append({'t':b or c,**({'m':c} if b and c else {})})
        r+=1
    return o
def munajat(s):
    def rows(a,b): return [{'t':t,**({'m':m} if m else {})} for t,m in((s.t(f'C{r}'),s.t(f'D{r}')) for r in range(a,b+1)) if t]
    t=s.t('B14')
    return [sec('রমজান ও কবুলের দোয়া','verse',rows(2,12)),sec(t+' ও দোয়া','verse',rows(14,22)),sec('মুনাজাতের শুরু','verse',rows(26,29)),
            sec('বাংলায় মুনাজাত','notes',prose(s,'C',31,51)),sec('ক্ষমা ও জানাজার দোয়া','verse',rows(54,55)),sec('হাসবুনাল্লাহু ওয়া নি’মাল ওয়াকিল','verse',rows(58,65))]
def oboshyoi(s):
    hold('অবশ্যই',s,[c+str(r) for c in 'BCDEFGH' for r in range(1,13)],'B1:H12')
    o=[sec(s.t(f'{c}{h}'),'notes',col(s,c,h+1,z)) for c,h,z in(('B',14,20),('C',14,22),('D',14,21),('G',14,18),('B',24,29),('C',24,30),('D',24,28),('E',24,31),('B',32,39),('C',32,39),('D',32,39))]
    o.insert(3,sec(s.t('E14'),'facts',[{'k':s.t(f'E{r}'),'v':[s.t(f'F{r}')]} for r in range(15,24)]))
    o.insert(4,sec('আসমান ও আরশ','notes',col(s,'H',15,17)))
    return o
def jibon(s):
    o=[sec('রুহের যাত্রা','steps',[x.strip() for x in s.t('C2').split('=')])]
    o.append(sec('দশটি পর্ব','facts',[{'k':s.t(f'B{r}').rstrip(': '),'v':[x for x in(s.t(f'{c}{r}') for c in 'CDEF') if x]} for r in range(4,14)]))
    for r in range(15,19): s.t(f'B{r}')
    o.append(sec('আরশ ও আসমান','notes',col(s,'C',15,18)))
    o.append(sec('জাহান্নাম','notes',col(s,'C',20,43)));o.append(sec('জান্নাত','notes',col(s,'E',20,39)))
    return o
def sura(s):
    hold('সূরা',s,[c+str(r) for c in 'BC' for r in range(498,513)]+['B21','C21','C22'],'B498:C512 (mukhostho note), khali 21-22')
    o=[];benefit=False
    for r in range(1,498):
        b,c,d=(s.t(f'{x}{r}') for x in 'BCD')
        if c and s.font(f'C{r}')[1] and s.font(f'C{r}')[2] in('12.0','12') and not d:
            o.append(sec(re.sub(r'^(\d+)\.\s*',r'\1 ',c),'sura',[]));o[-1]['virtue']=[];benefit=r in(23,32);continue
        if f'C{r}' in('C21','C22'): continue
        if d and (benefit or r==280): o[-1]['virtue'].append(d);d=''
        if c: o[-1]['items'].append({**({'n':clean(b)} if b else {}),'t':c,**({'m':d} if d else {})})
    return o
def shifa(s):
    return [sec(s.t('C2'),'verse',[{'n':clean(s.t(f'B{r}')),'t':s.t(f'C{r}'),'m':s.t(f'E{r}'),'r':re.sub(r'[()\s]','',s.t(f'D{r}'))} for r in range(3,9)])]
def names(s):
    L=[s.t(f'{c}{r}') for r in range(3,29) for c in 'CDEFGHIJKL']
    s.used.update(r for r in s.c if r[0]=='B' or num(r) in(2,30))
    return [sec('আল্লাহর গুণবাচক নাম','chips',[x for x in L if x])]
def arbi(s):
    for r in range(2,13): s.t(f'B{r}')
    return [sec('আরবি পড়ার নিয়ম','facts',[{'k':s.t(f'C{r}'),'v':[x for x in(s.t(f'D{r}'),s.t(f'E{r}')) if x]} for r in range(2,13)])]

PLAN=[('itihas',itihas),('khalifa',khalifa),('namaz',tasbih),('munajat',munajat),('salat',None),('oboshyoi',oboshyoi),('jibon',jibon),('sura',sura),('shifa',shifa),('nam',names),('arbi',arbi)]
salat=json.loads(open(SALAT,encoding='utf-8').read())
tabs=[]
for (tid,fn),o in zip(PLAN,out,strict=True):
    s=Sheet(o);title=re.sub(r'\s+',' ',o['name']).strip()
    ss=salat if fn is None else [x for x in fn(s) if x['items']]
    for i,x in enumerate(ss): x['id']=f'{tid}-{i+1}'
    tabs.append({'id':tid,'title':title,'sections':ss})
    if fn:
        miss=[r for r in s.c if r not in s.used]
        print(tid,len(ss),'sections',sum(len(x['items']) for x in ss),'items; UNUSED',miss)
# ---- শুরুর লেখা: প্রতিটা পাতা/অংশ/লেখা আলাদা node ----
nodes=[]
def add(i,parent,typ,n,data): nodes.append({'id':i,'parent':parent,'type':typ,'pos':(n+1)*1000,'data':data})
for a,t in enumerate(tabs):
    add(t['id'],'','tab',a,{'title':t['title']})
    for b,x in enumerate(t['sections']):
        add(x['id'],t['id'],'section',b,{k:x[k] for k in('title','kind','virtue') if x.get(k)})
        for c,it in enumerate(x['items']):
            if 'miss' in it: it={'name':it['name'],'pairs':[['নামাজ না পরলে',it['miss']],['নামাজের পর পড়ুন',it['sura']],['ফজিলত',it['gain']]]}
            add(f"{x['id']}-{c+1}",x['id'],'item',c,it)
J=json.dumps(nodes,ensure_ascii=False,separators=(',',':')).replace('},{"id"','},\n{"id"')
open(OUT,'w',encoding='utf-8',newline='\n').write('// শুরুর লেখা (ইন্টারনেট ছাড়া প্রথমবার খুললে এটাই দেখায়)। পরের সব বদল GitHub-এর data শাখায়।\nconst SEED = '+J+';\n')
print(len(nodes),'nodes; held',HELD)

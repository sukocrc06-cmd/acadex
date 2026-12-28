# tests/analiz-nitel.js referansı: python3 nitel-ref.py (scikit-learn)
import json,random
from sklearn.metrics import cohen_kappa_score
random.seed(11)
out=[]
kel='iş ev okul zaman yorgun mutlu ekip kapı masa çocuk ışık öğretmen'.split()
for t in range(6):
    B=[]
    for b in range(3):
        ps=[' '.join(random.choice(kel) for _ in range(random.randint(3,14)))+'.' for _ in range(random.randint(3,7))]
        B.append('\n'.join(ps))
    K=['A','B','C']; A=[]
    for kim in (1,2):
        for _ in range(random.randint(5,11)):
            b=random.randrange(3);n=len(B[b]);a=random.randrange(n-6);z=min(n,a+random.randint(4,60));
            while a<z and B[b][a].isspace():a+=1
            while z>a and B[b][z-1].isspace():z-=1
            A.append([b,random.choice(K),a,z,kim])
    # ikinci kodlayıcı birincinin bir kısmını tekrarlar
    for x in [x for x in A if x[4]==1][:4]:
        z=min(len(B[x[0]]),x[3]+random.choice([0,0,2,9]))
        while B[x[0]][z-1].isspace():z-=1
        A.append([x[0],x[1],x[2],z,2])
    S=[];seen=set()
    for x in A:
        if tuple(x) not in seen: seen.add(tuple(x));S.append(x)
    A=S
    r={'belgeler':B,'alinti':A,'kar':{},'par':{}}
    allk={'kar':([],[]),'par':([],[])}
    for k in K:
        v1=[];v2=[];p1=[];p2=[]
        for b,m in enumerate(B):
            def vec(kim):
                v=[0]*len(m)
                for x in A:
                    if x[0]==b and x[1]==k and x[4]==kim:
                        for i in range(x[2],x[3]):v[i]=1
                return v
            a1,a2=vec(1),vec(2);v1+=a1;v2+=a2
            o=0
            for p in m.split('\n'):
                p1.append(int(any(a1[o:o+len(p)])));p2.append(int(any(a2[o:o+len(p)])));o+=len(p)+1
        if not any(v1) and not any(v2): continue
        def h(x,y):
            po=sum(i==j for i,j in zip(x,y))/len(x); kp=cohen_kappa_score(x,y); return [po,None if kp!=kp else kp]
        r['kar'][k]=h(v1,v2);r['par'][k]=h(p1,p2)
        for n,(x,y) in (('kar',(v1,v2)),('par',(p1,p2))): allk[n][0].extend(x);allk[n][1].extend(y)
    for n in allk: r[n]['*']=[sum(i==j for i,j in zip(*allk[n]))/len(allk[n][0]),cohen_kappa_score(*allk[n])]
    # alıntı düzeyi
    for es in (90,50):
        uy=ay=0
        for x in A:
            best=0
            for y in A:
                if y[4]!=x[4] and y[0]==x[0] and y[1]==x[1]:
                    i=min(x[3],y[3])-max(x[2],y[2])
                    if i>0: best=max(best,i/(max(x[3],y[3])-min(x[2],y[2])))
            if best>=es/100-1e-12:uy+=1
            else:ay+=1
        po=uy/(uy+ay);r['al%d'%es]=[po,(po-1/3)/(1-1/3)]
    out.append(r)
json.dump(out,open('nitel-ref.json','w'),ensure_ascii=False)

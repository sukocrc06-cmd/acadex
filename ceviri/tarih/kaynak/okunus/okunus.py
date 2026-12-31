# Acadex · Osmanlıca okunuş modeli: Arap harfli satır -> Latin harf (CTC kodlayıcı). Cihazda çalışacak kadar küçük.
# kullanım: python okunus.py <dakika> [--buyuk]
import json,random,math,time,sys,os,torch,torch.nn as nn,torch.nn.functional as F
DK=float(sys.argv[1]);BUYUK='--buyuk' in sys.argv;CIH='cuda' if torch.cuda.is_available() else 'cpu'
yer=next(p for p in ['veri.json']+[os.path.join(r,'veri.json') for r,_,f in os.walk('/kaggle/input') if 'veri.json' in f] if os.path.exists(p))
V=json.load(open(yer,encoding='utf8'));C,H,S,CIFT=V['C'],V['H'],V['S'],V['cift']
AR=[' ']+list('ابتثجحخدذرزسشصضطظعغفقكلمنهوىآپچژ');LA=[' ']+list('abcçdefgğhıijklmnoöprsştuüvyzâîû')
AI={c:i+1 for i,c in enumerate(AR)};LI={c:i+1 for i,c in enumerate(LA)}
R=random.Random(7);BENZ=['بپتثنى','جچحخ','دذ','رزژ','سش','صض','طظ','عغ','فق','كل','هم','رو']
BEN={c:[x for g in BENZ if c in g for x in g if x!=c] for c in AR}
S1=[s for s in S if ' ' not in s[0]];ST=[s for s in S if s[2]]
def boz(w,p):
    o=''
    for c in w:
        q=R.random()
        if q<p*.7 and BEN.get(c):o+=R.choice(BEN[c])
        elif q<p*.85:continue
        elif q<p:o+=c+R.choice(AR[1:])
        else:o+=c
    return o or w
def ornek():
    q=R.random()
    if q<.12:c=[(a,b) for a,b in R.choice(CIFT)]
    elif q<.2:c=[(s[0],s[1]) for s in R.sample(S,R.randint(3,8))]
    else:
        c=[]
        for w in R.choice(C).split():
            h=H.get(w)
            if not h:continue
            c.append((w,h[0] if R.random()<.8 else R.choice(h)))
        # Osmanlı söz varlığı: rastgele yerlere sözlükten sözcük
        k=.18 if R.random()<.6 else 0
        c=[(lambda s:(s[0],s[1]))(R.choice(ST) if R.random()<.12 else R.choice(S)) if k and R.random()<k else x for x in c]
    if len(c)>16:i=R.randint(0,len(c)-16);c=c[i:i+R.randint(8,16)]
    p=R.choice([0,0,0,.03,.07]);bs=R.choice([0,0,0,.15,.6]);x='';y=''
    for l,a in c:
        a=boz(a,p) if p else a
        x+=('' if not x or R.random()<bs else ' ')+a;y+=(' ' if y else '')+l
    return x,y
def yigin(a):
    # işçi: bir öbek örnek üretir
    t,n=a;R.seed(t);return sorted([ornek() for _ in range(n)],key=lambda z:len(z[0]))
class Blok(nn.Module):
    def __init__(s,d,h,k):
        super().__init__();s.n1=nn.LayerNorm(d);s.n2=nn.LayerNorm(d);s.n3=nn.LayerNorm(d);s.q=nn.Linear(d,3*d);s.o=nn.Linear(d,d);s.h=h;s.c=nn.Conv1d(d,d,k,padding=k//2,groups=d);s.cp=nn.Linear(d,d);s.f1=nn.Linear(d,4*d);s.f2=nn.Linear(4*d,d);s.dr=nn.Dropout(.1)
    def forward(s,x,m):
        B,T,D=x.shape;q,k,v=s.q(s.n1(x)).view(B,T,3,s.h,D//s.h).permute(2,0,3,1,4);a=(q@k.transpose(-1,-2))*(D//s.h)**-.5;a=a.masked_fill(~m[:,None,None,:],-1e4).softmax(-1);x=x+s.dr(s.o((a@v).transpose(1,2).reshape(B,T,D)))
        z=s.n2(x)*m[...,None];x=x+s.dr(s.cp(F.gelu(s.c(z.transpose(1,2)).transpose(1,2))));return x+s.dr(s.f2(F.gelu(s.f1(s.n3(x)))))
class Model(nn.Module):
    def __init__(s,d=192,n=4,h=6):
        super().__init__();s.e=nn.Embedding(len(AR)+1,d);s.p=nn.Embedding(256,d);s.b=nn.ModuleList([Blok(d,h,7) for _ in range(n)]);s.n=nn.LayerNorm(d);s.u=nn.Linear(d,3*d);s.o=nn.Linear(d,len(LA)+1);s.d=d
    def forward(s,x):
        m=x>0;h=s.e(x)+s.p(torch.arange(x.shape[1],device=x.device))[None]
        for b in s.b:h=b(h,m)
        h=s.u(s.n(h)).view(x.shape[0],-1,s.d);return s.o(F.gelu(h)).log_softmax(-1)
def kod(x):return [AI[c] for c in x if c in AI][:255]
def cozum(ids):
    o='';z=0
    for c in ids:
        if c!=z and c:o+=LA[c-1]
        z=c
    return o
def ed(a,b):
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,y in enumerate(b,1):q.append(min(p[j]+1,q[-1]+1,p[j-1]+(x!=y)))
        p=q
    return p[-1]
import re
def kat(s):
    s=s.replace('â','a').replace('î','i').replace('û','u').replace('iyy','iy');s=re.sub(r'([bcçdfgğhjklmnprsştvyz])\1',r'\1',s)
    for a,b in ('bp','dt','cç','gk','ğk'):s=s.replace(a,b)
    return s.replace(' ','')
def ctcp(lp,y):  # lp: T x V, y -> -log P
    t=[LI[c] for c in y if c in LI]
    if not t or len(t)>lp.shape[0]:return 60.
    return min(60.,F.ctc_loss(lp[:,None].float(),torch.tensor([t]),torch.tensor([lp.shape[0]]),torch.tensor([len(t)]),reduction='sum').item())
@torch.no_grad()
def olc(m,D,al=(0,.5,1,2)):
    m.eval();n=e=ilk=ust=0;ok={a:0 for a in al}
    for c in D:
        x=' '.join(a for _,a,_ in c)[:255];lp=m(torch.tensor([kod(x)],device=CIH))[0].cpu();h=cozum(lp.argmax(-1).tolist()).split();r=[kat(l) for l,_,_ in c];n+=len(r);e+=ed(r,[kat(w) for w in h]);i=0
        for (l,a,K),g in zip(c,r):
            j=i+len(a);P=lp[max(0,i*3-1):j*3+1];i=j+1;ilk+=kat(K[0][0])==g if K else 0;ust+=any(kat(k[0])==g for k in K)
            if not K:continue
            # aday + modelin kendi okuması yarışır
            s=[(k[0],k[1],ctcp(P,k[0]) if len(P) else 9) for k in K]
            for al_ in al:ok[al_]+=kat(min(s,key=lambda z:z[1]*al_+z[2])[0])==g
    m.train();return dict(cumle=100*e/n,motor=100-100*ilk/n,sinir=100-100*ust/n,**{f'birlikte{a}':100-100*k/n for a,k in ok.items()})
if __name__=='__main__':
    torch.manual_seed(1);m=Model(*((256,6,8) if BUYUK else (160,3,5))).to(CIH);print('parametre',sum(p.numel() for p in m.parameters())/1e6,CIH,flush=True)
    LR=1.2e-3;op=torch.optim.AdamW(m.parameters(),lr=LR,weight_decay=.01,betas=(.9,.98));t0=time.time();SN=DK*60;ad=0;top=0;BT=256 if CIH=='cuda' else 32;en=99;sonol=t0;sc=torch.amp.GradScaler(enabled=False)
    from multiprocessing import get_context
    hv=get_context('fork').Pool(max(1,os.cpu_count()-1)) if CIH=='cuda' or '--havuz' in sys.argv else None
    import collections;sira=collections.deque()
    def sonraki():
        if hv is None:return sorted([ornek() for _ in range(BT*8)],key=lambda z:len(z[0]))
        while len(sira)<os.cpu_count()*2:
            sira.append(hv.apply_async(yigin,((random.randrange(1<<60),BT*8),)))
        return sira.popleft().get()
    while time.time()-t0<SN:
        L=sonraki();K=[L[i:i+BT] for i in range(0,len(L),BT)];R.shuffle(K)
        for b in K:
            X=[(kod(x),[LI[c] for c in y if c in LI]) for x,y in b];X=[z for z in X if z[0] and z[1] and len(z[1])<=len(z[0])*3];W=max(len(z[0]) for z in X);x=torch.zeros(len(X),W,dtype=torch.long)
            for i,z in enumerate(X):x[i,:len(z[0])]=torch.tensor(z[0])
            u=min(1,(time.time()-t0)/SN);lr=LR*min(1,(ad+1)/300)*(.5+.5*math.cos(math.pi*u))
            for g in op.param_groups:g['lr']=lr+1e-6
            lp=m(x.to(CIH));l=F.ctc_loss(lp.transpose(0,1).float(),torch.tensor(sum((z[1] for z in X),[])),torch.tensor([len(z[0])*3 for z in X]),torch.tensor([len(z[1]) for z in X]),zero_infinity=True)
            op.zero_grad();l.backward();nn.utils.clip_grad_norm_(m.parameters(),1.);op.step();ad+=1;top+=l.item()
            if ad%200==0:print(ad,int(time.time()-t0),'kayıp',round(top/200,3),flush=True);top=0
        if time.time()-sonol>(120 if CIH=='cuda' else 240):
            sonol=time.time();v=olc(m,V['dev']);print('  sınama',{k:round(z,1) for k,z in v.items()},flush=True)
            if v['cumle']<en:en=v['cumle'];torch.save(m.state_dict(),'okunus.pt')
    v=olc(m,V['dev']);
    if v['cumle']<en or not os.path.exists('okunus.pt'):torch.save(m.state_dict(),'okunus.pt')
    m.load_state_dict(torch.load('okunus.pt'));print('SINAMA',{k:round(z,1) for k,z in olc(m,V['dev']).items()});print('AYRI SINAV',{k:round(z,1) for k,z in olc(m,V['test']).items()},flush=True)
    if hv:hv.terminate()
    # ---- tarayıcı biçimi: ONNX + 8 bit ----
    m=m.cpu().eval();d=torch.randint(1,len(AR),(1,40));torch.onnx.export(m,(d,),'okunus.onnx',input_names=['x'],output_names=['p'],dynamic_axes={'x':{0:'b',1:'n'},'p':{0:'b',1:'t'}},opset_version=17,**({'dynamo':False} if 'dynamo' in torch.onnx.export.__code__.co_varnames else {}))
    import onnxruntime as ort
    from onnxruntime.quantization import quantize_dynamic,QuantType
    quantize_dynamic('okunus.onnx','okunus8.onnx',weight_type=QuantType.QInt8,op_types_to_quantize=['MatMul','Gemm','Gather'])
    s=ort.InferenceSession('okunus8.onnx',providers=['CPUExecutionProvider']);n=e=0
    for c in V['test']:
        x=' '.join(a for _,a,_ in c)[:255];o=s.run(None,{'x':[kod(x)]})[0][0];h=cozum(o.argmax(-1).tolist()).split();r=[kat(l) for l,_,_ in c];n+=len(r);e+=ed(r,[kat(w) for w in h])
    json.dump(dict(ar=AR,la=LA),open('okunus-harf.json','w'),ensure_ascii=False)
    print('8 bit cümle hatası %',round(100*e/n,1),'boy MB',round(os.path.getsize('okunus8.onnx')/1e6,1))

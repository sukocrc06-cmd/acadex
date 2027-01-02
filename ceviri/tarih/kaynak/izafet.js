/* node ceviri/tarih/kaynak/izafet.js <ham klasörü> [yaz | sina] → tamlama (izafet) ağırlıkları, kaynak/izafet.json; derle.js onu sozluk.js'e koyar.
   Öğrenme: UD Ottoman Turkish-BOUN ve -DUDU (CC BY-SA 4.0) + hazır sayfalar (sayfalar.js) + ders metinleri + tamlama.txt ipuçları.
   sina: her hazır sayfa kendi sözcükleri dışarıda bırakılarak ölçülür (02.01.2027: Cevdet kesinlik %81, bulma %84; Neşrî %66/%51). BOUN'un son 247 cümlesi öğrenmeye girmez. */
'use strict';
const fs=require('fs'),path=require('path'),K=path.join(__dirname, '..') + '/',O=require(K+'motor.js'),V=require(K+'sozluk.js'),E=require(K+'eski.js')(O),SY=require(K+'sayfalar.js'),MT=require(K+'metinler.js'),TN=require(K+'tani.js')(O,SY),HAM=process.argv[2];
{const L=fs.readFileSync(K+'kaynak/tamlama.txt','utf8').split('\n').filter(x=>x[0]!=='#'),i=L.indexOf('[son]');V.tambas=L.slice(1,i).join(' ');V.tamson=L.slice(i+1).join(' ');}const M=O.Motor(V),M1=O.Motor(E.kur(V,require(K+'eski-sozluk.js'))),oku=f=>fs.readFileSync(path.join(HAM,f),'utf8').replace(/\r/g,'');
const EK=/-(y|n)?[ıiuü]['’]?$/,kok=l=>l.replace(EK,'');
const cift=(M,K)=>{const R=[];K.forEach((k,i)=>{const y=K[i+1];if(!y||k.nok||y.nok||!k.aday||!k.aday[0]||!y.aday||!y.aday[0]||k.atla||k.ob)return;const q=M.izOz(k,y,K[i+2],K[i-1]);if(q)R.push({q,A:k,B:y,y:EK.test(k.l)?1:0,a:M.izAnahtar(kok(k.l),0),b:M.izAnahtar(kok(y.l),1),s:k.l+' '+y.l});});return R;};
const ud=f=>oku(f).split('\n\n').map(b=>b.split('\n').filter(l=>/^\d+(-\d+)?\t/.test(l)).map(l=>l.split('\t')).map(p=>[p[1],((p[9]||'').match(/[\u0621-\u06D5][\u0600-\u06FF\s\u200c]*/)||[''])[0].trim()]).filter(p=>p[1]&&/\p{L}/u.test(p[0]))).filter(x=>x.length>1);
const veri=X=>X.flatMap(c=>cift(M,c.map(([l,a])=>{const n=O.norm(a).replace(/[\s\u200c]/g,'');return{l,n,tur:'s',aday:M.sozcuk(n)};})));
const T=ud('u1/ota_boun-ud-test.conllu'),d=veri([...ud('u1/ota_boun-ud-train.conllu'),...T.slice(0,150)]),s=veri(T.slice(150));
const CEV={ā:'â',ī:'î',ū:'û',ō:'o',ḳ:'k',q:'k',ḥ:'h',ṣ:'s',ṭ:'t',ẓ:'z',ż:'z',ġ:'ğ',ḫ:'h',ñ:'n',ẕ:'z',é:'e'},bel=new Map(),dudu=[];
for(const f of fs.readdirSync(path.join(HAM,'dudu')).filter(x=>/conllu$/.test(x)))for(const m of oku('dudu/'+f).matchAll(/^# text = (.*)$/gm)){const t=[...m[1].normalize('NFC').toLocaleLowerCase('tr')].map(c=>CEV[c]??c).join('');if((t.match(/[^a-zçğıöşüâîû\s.,;:!?'’ʿʾ()"-]/g)||[]).length>3)continue;const W=t.replace(/[ʿʾ]/g,'').match(/[a-zçğıöşüâîû'’-]+/g)||[];if(W.length<3)continue;dudu.push(...cift(M,W.map(l=>{const b=kok(l).replace(/[-’']/g,'');let v=bel.get(b);if(!v){const y=M.yaz(b),n=O.norm(y.ar).replace(/[\s\u200c]/g,'');v={n,tur:'s',aday:n?M.sozcuk(n):[],atla:y.g<2};bel.set(b,v);}return{l,...v};})));}
const hk=x=>O.kat(x.replace(/[’'-]/g,''));
const sat=(M,ar,la)=>{const L=M.satir(ar),P=TN.dagit(L,la,hk);return cift(M,L.map((t,j)=>({...t,l:P[j]||'',nok:t.tur!=='s'||!P[j]})));};
const sayfa={};for(const e of SY)sayfa[e.k]=e.s.map(p=>p.l.flatMap(l=>sat(e.dil?M1:M,l[0],l[1])));
const ders=MT.filter(m=>m.b==='tarih'||m.b==='belge'||m.b==='edebiyat').flatMap(m=>m.s.flatMap(x=>sat(M,x[0],x[1])));
console.error('dudu',dudu.length,'boun',d.length,'sınav',s.length,'ders',ders.length,Object.entries(sayfa).map(([k,v])=>k+' '+v.flat().length+'/'+v.flat().filter(r=>r.y).length).join(' '));
module.exports={dudu,d,s,ders,sayfa,M,M1,O,V,K};
const lo=(p,v)=>Math.log((p+.5)/(v-p+4.5))+2.2;
const say=(R,k)=>{const m=new Map();for(const r of R){const v=m.get(r[k])||[0,0];v[0]++;v[1]+=r.y;m.set(r[k],v);}return m;};
const oncul=(R,mA,mB,ic)=>R.forEach(r=>[['a',mA,'pa'],['b',mB,'pb']].forEach(([k,m,f])=>{let[v,p]=m.get(r[k])||[0,0];if(ic){v--;p-=r.y;}r.q[f]=lo(p,v);r.q[f+'n']=Math.min(1,v/5);}));
// ağırlıklı lojistik: X: [[küme, ağırlık]]
function egit(X,l2=2,tur=500){const F=Object.keys(X[0][0][0].q).filter(f=>f!=='yv_'),n=F.length,R=[];for(const[S,a]of X)for(const r of S)R.push([Float64Array.from(F,f=>+r.q[f]||0),r.y,a]);const w=new Float64Array(n),g2=new Float64Array(n).fill(1e-6);for(let t=0;t<tur;t++){const g=Float64Array.from(w,(v,i)=>F[i]==='sbt'?0:l2*v);for(const[x,y,a]of R){let z=0;for(let i=0;i<n;i++)z+=w[i]*x[i];const h=a*(1/(1+Math.exp(-z))-y);for(let i=0;i<n;i++)g[i]+=h*x[i];}for(let i=0;i<n;i++){g2[i]+=g[i]*g[i];w[i]-=.5*g[i]/Math.sqrt(g2[i]);}}return Object.fromEntries(F.map((f,i)=>[f,+w[i].toFixed(3)]));}
const P=(w,q)=>{let z=0;for(const k in w)z+=w[k]*(q[k]||0);return 1/(1+Math.exp(-z));};
module.exports.lo=lo;module.exports.say=say;module.exports.oncul=oncul;module.exports.egit=egit;module.exports.P=P;
if(process.argv[3]==='sina'){const olc=(L,e)=>{let a=0,b=0,c=0;for(const[p,y]of L){if(p>=e&&y)a++;else if(p>=e)b++;else if(y)c++;}return`k%${(100*a/(a+b)).toFixed(0)} b%${(100*a/(a+c)).toFixed(0)} f${(200*a/(2*a+b+c)).toFixed(0)}`;};
const hazir=[...dudu,...d];const eski=Object.keys(require(K+'kaynak/izafet.json').w);
for(const ag of JSON.parse('[[0.3,1,4,6]]')){const[ad,ab,as,an]=ag;const sonuc={cevdet2:[],nesri:[]};let sb=[];
for(const[k,K2,ks]of[['cevdet2',10,1],['nesri',18,3]])for(let f=0;f<K2;f+=ks){const E1=[],E2=[],S=[];sayfa[k].forEach((p,i)=>(i>=f&&i<f+ks?S:k==='cevdet2'?E1:E2).push(...p));const o=k==='cevdet2'?sayfa.nesri.flat():sayfa.cevdet2.flat();const CV=k==='cevdet2'?E1:o,NE=k==='cevdet2'?o:E2;const X=k==='nesri'?[[dudu,ad],[d,ab],[CV,as],[ders,as],[NE,an||.0001]]:[[dudu,ad],[d,ab],[CV,as||.0001],[ders,as||.0001],[NE,.0001]];const H=[...hazir,...(as?[...CV,...ders]:[]),...(an&&k==='nesri'?NE:[])];const A=say(H,'a'),B=say(H,'b');oncul(H,A,B,true);if(!as)oncul([...CV,...ders],A,B,false);if(!(an&&k==='nesri'))oncul(NE,A,B,false);oncul(S,A,B,false);const w=egit(X,2,250);S.forEach(r=>sonuc[k].push([P(w,r.q),r.y]));if(k==='cevdet2'&&!f){oncul(s,A,B,false);sb=s.map(r=>[P(w,r.q),r.y]);}}
console.log(JSON.stringify(ag));for(const k in sonuc)console.log('  ',k,[.3,.4,.5,.6].map(e=>e+': '+olc(sonuc[k],e)).join(' | '));console.log('   boun',[.3,.4,.5,.6].map(e=>e+': '+olc(sb,e)).join(' | '));}}

if(process.argv[3]==='yaz'){const C=sayfa.cevdet2.flat(),N=sayfa.nesri.flat(),H=[...dudu,...d,...ders,...C,...N],A=say(H,'a'),B=say(H,'b');oncul(H,A,B,true);const w=egit([[dudu,.3],[d,1],[C,4],[ders,4],[N,6]],2,900),yz=m=>[...m].filter(([,[v,p]])=>v>2||p).map(([k,[v,p]])=>k+'='+lo(p,v).toFixed(2)+'='+Math.min(1,v/5)).join(';');fs.writeFileSync(path.join(__dirname,'izafet.json'),JSON.stringify({esik:.45,esikE:.6,w,a:yz(A),b:yz(B)}));console.log('yazıldı',fs.statSync(path.join(__dirname,'izafet.json')).size);}

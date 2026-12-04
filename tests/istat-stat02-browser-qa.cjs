'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{spawnSync,execFileSync}=require('node:child_process');
const dir='/tmp/stat02-audit/';fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const startedAt=new Date().toISOString();
 for(const name of ['rc-missing.json','rc-visible-en.json','rc-scenes-en.json','rc-roundtrip-debug.json','rc-observer.json','rc-dynamic.json','rc-question-corpus.json','rc-semantic-flags.json','rc-conditional-question.json','rc-confidence-interval-tr.pdf','rc-confidence-interval-en.pdf','rc-formulas-tr.pdf','rc-formulas-en.pdf','rc-pdf-audit.json','rc-browser.json','week7-before-head.png','week7-after-en.png','week7-workshop.json','week7-bayes.json','week7-guided.json','week7-question-sets.json']){
  try{fs.unlinkSync(dir+name)}catch(e){if(e.code!=='ENOENT')throw e}
 }
 const b=await require('./istat-stat02-browser-driver.cjs')();
 try{
  await b.cmd('Page.enable');
  await b.cmd('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.jsErrors=[];addEventListener('error',e=>{if(e.message)jsErrors.push(e.message)});
    window.moStats={instances:0,callbacks:0,records:0};
    const NativeMO=window.MutationObserver;
    window.MutationObserver=function(callback){moStats.instances++;return new NativeMO((records,observer)=>{moStats.callbacks++;moStats.records+=records.length;callback(records,observer)})};
    window.MutationObserver.prototype=NativeMO.prototype;
  `});
  const ev=s=>b.ev(s), settle=()=>ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  const choose=async lang=>{const x=await ev(`(()=>{const el=document.querySelector('[data-stat-language]');el.value='${lang}';el.dispatchEvent(new Event('change',{bubbles:true}));return document.documentElement.lang})()`);assert.equal(x,lang);await settle()};
  await b.cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,mobile:false,deviceScaleFactor:1});
  // The before image is reconstructed from HEAD locally. It is not a live capture.
  const baseline=dir+'before-head';fs.rmSync(baseline,{recursive:true,force:true});fs.cpSync('labs/istat',baseline,{recursive:true});
  for(const file of ['ist-en.js','ist-language.js','ist-h2.js','ist-olasilik.js'])fs.writeFileSync(baseline+'/'+file,execFileSync('git',['show','HEAD:labs/istat/'+file]));
  await b.nav(baseline+'/index.html');await choose('en');await ev("IST.go('g7','a');document.querySelector('[data-sj=\"7\"]').click()");await settle();
  const oldShot=await b.cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(dir+'week7-before-head.png',Buffer.from(oldShot.data,'base64'));
  await b.nav('labs/istat/index.html');
  await choose('tr');await ev('StatLanguage.missing.clear()');
  const ids=await ev('IST.H.map(h=>h.id)');assert.equal(ids.length,27);
  const scans=[],visible=[],sceneVisible=[],roundTrip=[];
  for(const id of ids)for(const step of ['a','g','s','o']){
   await choose('tr');await ev(`IST.go('${id}','${step}');window.panel=document.querySelector('[data-body]')`);
   if(step==='s')await ev('new Promise((resolve,reject)=>{const start=performance.now();const check=()=>{const count=panel.querySelectorAll(".q").length;if(count&&panel.querySelectorAll(".q .kr").length===count)resolve();else if(performance.now()-start>1000)reject(Error("Scratchpads did not settle"));else setTimeout(check,20)};check()})');
   await settle();await ev("window.before=panel.innerHTML;window.graph=Array.from(panel.querySelectorAll('svg [d]'),n=>n.getAttribute('d')).join('|')");
   await choose('en');
   assert.ok(await ev("panel===document.querySelector('[data-body]') && graph===Array.from(panel.querySelectorAll('svg [d]'),n=>n.getAttribute('d')).join('|')"));
   scans.push({week:id,step,missing:await ev('Array.from(StatLanguage.missing)')});
   visible.push({week:id,step,text:await ev('panel.innerText'),svgText:await ev("[...panel.querySelectorAll('svg text')].map(n=>n.textContent)"),accessibility:await ev("[...panel.querySelectorAll('[aria-label],[title]')].flatMap(n=>['aria-label','title'].map(a=>n.getAttribute(a)).filter(Boolean))")});
   if(step==='a'){
    await ev('StatLanguage.missing.clear()');
    const count=await ev("panel.querySelectorAll('[data-sj]').length");
    for(let scene=0;scene<count;scene++){
     await ev("panel.querySelector('[data-sj=\""+scene+"\"]').click()");await settle();
     const text=await ev("panel.querySelector('.is-metin').innerText");
     sceneVisible.push({week:id,scene:scene+1,text,svgText:await ev("[...panel.querySelectorAll('.is-gor svg text')].map(n=>n.textContent)"),missing:await ev('Array.from(StatLanguage.missing)')});await ev('StatLanguage.missing.clear()');
    }
    if(count) { await ev("panel.querySelector('[data-sj=\"0\"]').click()"); await settle(); }
   }
   await ev('StatLanguage.missing.clear()');
   await choose('tr');
   const mismatch=await ev(`(()=>{const after=panel.innerHTML;if(before===after)return null;let start=0;while(start<before.length&&start<after.length&&before[start]===after[start])start++;let endBefore=before.length,endAfter=after.length;while(endBefore>start&&endAfter>start&&before[endBefore-1]===after[endAfter-1]){endBefore--;endAfter--}return{first:start,beforeLength:before.length,afterLength:after.length,before:before.slice(Math.max(0,start-140),Math.min(before.length,endBefore+140)),after:after.slice(Math.max(0,start-140),Math.min(after.length,endAfter+140)),textEqual:before.replace(/<[^>]+>/g,'')===after.replace(/<[^>]+>/g,'')}})()`);
   if(mismatch)roundTrip.push({week:id,step,...mismatch});
  }
  assert.equal(scans.length,108);
  const expectedScenes=await ev('IST.H.reduce((n,h)=>n+h.sahneler.length,0)');assert.equal(sceneVisible.length,expectedScenes);
  const visibleCorpus=visible.map(row=>row.text).concat(sceneVisible.map(row=>row.text)).join('\n');
  fs.writeFileSync(dir+'rc-visible-en.json',JSON.stringify(visible,null,2));
  fs.writeFileSync(dir+'rc-scenes-en.json',JSON.stringify(sceneVisible,null,2));
  fs.writeFileSync(dir+'rc-roundtrip-debug.json',JSON.stringify(roundTrip,null,2));
  const missingDistinct=[...new Set(scans.flatMap(x=>x.missing))];
  fs.writeFileSync(dir+'rc-missing.json',JSON.stringify(scans,null,2));
  assert.deepEqual(roundTrip,[],`TR/EN/TR DOM differences (full details: ${dir}rc-roundtrip-debug.json): ${JSON.stringify(roundTrip.map(({week,step,first,before,after,textEqual})=>({week,step,first,before:before.slice(0,350),after:after.slice(0,350),textEqual})))}`);
  for(const phrase of ['Credit rating (AAA, AA, A, BBB)','How many data values are there in this dataset?','Pie chart','Midpoint','σ unknown, n = 12: which test?','σ unknown (t)','t (σ unknown)','If needed, open the hint and then','Z is a standard normal random variable','Homework','monitor variability','binomial approximation is poor','Across six decision criteria','df = 3'])
   assert.ok(visibleCorpus.includes(phrase),'required English phrase missing: '+phrase);
  // This optional question family is sampled randomly, so render new sets until
  // the family appears. Keep a browser assertion instead of relying on luck in
  // the initial 108-view snapshot.
  await choose('tr');await ev("IST.go('g7','s')");await choose('en');
  let conditionalQuestion='';
  for(let attempt=0;attempt<30&&!conditionalQuestion;attempt++){
    conditionalQuestion=await ev("[...document.querySelectorAll('[data-body] .q-q')].map(n=>n.innerText).find(t=>t.includes('The table shows one month of customer data'))||''");
    if(!conditionalQuestion){await ev("document.querySelector('[data-yeni]').click()");await settle()}
  }
  assert.ok(conditionalQuestion,'conditional-probability question did not render in 30 generated sets');
  assert.ok(conditionalQuestion.includes('Given that a customer'),'conditional-probability question is not complete English');
  fs.writeFileSync(dir+'rc-conditional-question.json',JSON.stringify({text:conditionalQuestion},null,2));
  fs.writeFileSync(dir+'rc-visible-en.json',JSON.stringify(visible,null,2));
  fs.writeFileSync(dir+'rc-scenes-en.json',JSON.stringify(sceneVisible,null,2));
  const academicPattern=/\b(?:pinecutle|maincutle|pineapple|masterpiece|Korean|tenacity|onions|fourteens|non-moneymetric|serpation|serpilme|parametrik|nitel|nicel|denir|birim|kriter|firma|cinsiyet|alan|saat|ya da)\b|cake graph|Nitel mi|senin SSE|cari fiyat|getiriler \(TL\)|Rastgele deney|aritmetik x̄|Parametrik olmayan testler ne zaman|Hintand|Client crashed ise|1 months/i;
  const academicFlags=[...visible.flatMap(row=>row.text.split('\n').filter(line=>academicPattern.test(line)).map(line=>({week:row.week,step:row.step,text:line}))),...sceneVisible.flatMap(row=>row.text.split('\n').filter(line=>academicPattern.test(line)).map(line=>({week:row.week,scene:row.scene,text:line})))];
  fs.writeFileSync(dir+'rc-academic-flags.json',JSON.stringify(academicFlags,null,2));
  assert.deepEqual(academicFlags,[]);
  const sceneMissing=[...new Set(sceneVisible.flatMap(row=>row.missing))];assert.deepEqual(sceneMissing,[],'all lecture scenes must be translated');
  const forbidden=/cake graph|continuous smooth|endless master|point prediction|no backup|marking test|marked sequence|ki-care|compatibility goodness|three money|three tenacity|A\s*=\s*["“]?double["”]?\s*=|\bserpilme\b/i;
  const badSceneText=sceneVisible.flatMap(row=>row.text.split('\n').filter(line=>forbidden.test(line)).map(text=>({week:row.week,scene:row.scene,text})));assert.deepEqual(badSceneText,[],'all-scene academic content check');
  // Existing numeric input, selected question, chart and slider survive in-place language changes.
  await ev("IST.go('g3','s');window.statePanel=document.querySelector('[data-body]');window.stateInput=statePanel.querySelector('.q-n input');stateInput.value='1,25';window.stateCards=statePanel.querySelectorAll('.q').length;window.stateGraph=Array.from(statePanel.querySelectorAll('svg [d]'),n=>n.getAttribute('d')).join('|')");
  await choose('en');await choose('tr');
  assert.ok(await ev("stateInput.isConnected && stateInput.value==='1,25' && statePanel.querySelectorAll('.q').length===stateCards && Array.from(statePanel.querySelectorAll('svg [d]'),n=>n.getAttribute('d')).join('|')===stateGraph"));
  await ev("IST.go('b5','g');window.slider=document.querySelector('[data-at] input[type=range]');slider.value=slider.max;slider.dispatchEvent(new Event('input',{bubbles:true}));window.last=slider.value");
  await choose('en');assert.ok(await ev('slider.isConnected && slider.value===last'));
  // One appended batch is translated by the MutationObserver without creating observers or losing nodes.
  const observer=await ev(`(async()=>{const initial={...moStats};const box=document.createElement('div');box.id='stat-observer-fixture';const nodes=Array.from({length:100},()=>{const s=document.createElement('span');s.textContent='Ortalama';return s});const start=performance.now();box.append(...nodes);document.body.append(box);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));const result={instancesBefore:initial.instances,instancesAfter:moStats.instances,callbacks:moStats.callbacks-initial.callbacks,records:moStats.records-initial.records,elapsedMs:performance.now()-start,translated:nodes.filter(n=>n.textContent==='Mean').length,connected:nodes.filter(n=>n.isConnected).length};box.remove();return result})()`);
  assert.equal(observer.translated,100);assert.equal(observer.connected,100);assert.equal(observer.instancesAfter,observer.instancesBefore);assert.ok(observer.callbacks<=10,JSON.stringify(observer));
  fs.writeFileSync(dir+'rc-observer.json',JSON.stringify(observer,null,2));
  // Exercise the product's question, hint, solution and incorrect-answer UI.
  await choose('tr');await ev("IST.go('g3','s')");await choose('en');
  const dynamic=await ev(`(async()=>{const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));const card=[...document.querySelectorAll('[data-body] .q')].find(x=>x.querySelector('.q-n input'));if(!card)throw Error('No numeric question');const input=card.querySelector('.q-n input');const question=card.querySelector('.q-q').innerText;card.querySelector('[data-ip]').click();await wait();const hint=card.querySelector('[data-ipb]').innerText;card.querySelector('[data-cz]').click();await wait();const solution=card.querySelector('[data-czb]').innerText;input.value='999999';card.querySelector('[data-ck]').click();await wait();return{question,hint,solution,wrongFeedback:card.querySelector('[data-fb]').innerText}})()`);
  assert.ok(dynamic.question&&dynamic.hint&&dynamic.solution&&dynamic.wrongFeedback);
  assert.match(dynamic.hint,/Percentage =/);
  assert.match(dynamic.wrongFeedback,/Not quite\./);
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(dynamic.question+' '+dynamic.hint+' '+dynamic.solution+' '+dynamic.wrongFeedback));
  dynamic.missing=await ev('Array.from(StatLanguage.missing)');assert.deepEqual(dynamic.missing,[]);
  fs.writeFileSync(dir+'rc-dynamic.json',JSON.stringify(dynamic,null,2));
  // Audit multiple independent product question sets in every week. Capture
  // both question text and opened explanations for source-to-English review.
  const questionCorpus=[];
  for(const id of ids){
   await choose('tr');await ev(`IST.go('${id}','s')`);await choose('en');
   for(let set=0;set<3;set++){
    if(set){await ev("document.querySelector('[data-yeni]').click()");await settle()}
    const row=await ev(`(async()=>{const cards=[...document.querySelectorAll('[data-body] .q')];const questions=cards.map(card=>({question:card.querySelector('.q-q')?.innerText||'',options:[...card.querySelectorAll('.q-o button')].map(n=>n.innerText)}));const first=cards[0];first.querySelector('[data-ip]')?.click();first.querySelector('[data-cz]')?.click();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return{questions,firstHint:first.querySelector('[data-ipb]')?.innerText||'',firstSolution:first.querySelector('[data-czb]')?.innerText||'',missing:[...StatLanguage.missing]}})()`);
    questionCorpus.push({week:id,set,...row});
    await ev('StatLanguage.missing.clear()');
   }
  }
  assert.equal(questionCorpus.length,81);
  fs.writeFileSync(dir+'rc-question-corpus.json',JSON.stringify(questionCorpus,null,2));
  const semanticFailures=questionCorpus.flatMap(row=>row.questions.flatMap((question,index)=>{
    const text=[question.question,...question.options].join(' ');
    return /Client’s payment method \(order|On a gym|Sampling entering|A sd in a sd|post-education points|before the endra|spending pens|upper hand distribution|e-state|three digits numbers|\bPlate\b|non-condensing|the number of conflicts/i.test(text)
      ? [{week:row.week,set:row.set,question:index+1,text}]:[];
  }));
  fs.writeFileSync(dir+'rc-semantic-flags.json',JSON.stringify(semanticFailures,null,2));
  assert.deepEqual(semanticFailures,[],'confirmed academic-English regressions in generated questions');
  // STAT-02: exercise the probability lesson's complete sentences, chart labels,
  // workshop redraw, guided practice and several independently generated sets.
  await choose('tr');await ev("IST.go('g7','a')");await choose('en');
  for(const scene of [2,6,7,8]){
   await ev(`document.querySelector('[data-sj="${scene-1}"]').click()`);await settle();
   const sentence=await ev("document.querySelector('.is-sahne .tx').innerText");
   assert.ok(!/throw the dart|the maintenance required|combined probability|a disease from|\\bB’den\\b/i.test(sentence),JSON.stringify({scene,sentence}));
   if(scene===8){const shot=await b.cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(dir+'week7-after-en.png',Buffer.from(shot.data,'base64'))}
  }
  await choose('tr');await ev("IST.go('g7','g')");await choose('en');
  const workshop=await ev(`(async()=>{const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const root=document.querySelector('[data-at]');root.querySelector('[data-ek] [data-k="ilk"]').click();root.querySelector('[data-ekb] [data-m] [data-k="zar"]').click();root.querySelector('[data-z="100"]').click();await wait();return{labels:[...root.querySelectorAll('svg text')].map(n=>n.textContent),visible:root.innerText,missing:[...StatLanguage.missing]}})()`);
  assert.ok(workshop.visible.includes('Roll 100 times'));assert.match(workshop.visible,/Total rolls[\s\S]*law of large numbers/);assert.deepEqual(workshop.missing,[]);fs.writeFileSync(dir+'week7-workshop.json',JSON.stringify(workshop,null,2));
  const bayes=await ev(`(async()=>{const root=document.querySelector('[data-at]');root.querySelector('[data-ek] [data-k="bayes"]').click();const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));const steps=[];for(let i=0;i<5;i++){if(i)root.querySelector('[data-a="ileri"]').click();await wait();steps.push(root.querySelector('[data-adim]').innerText)}const labels=[...root.querySelectorAll('svg text')].map(n=>n.textContent);root.querySelector('[data-gor] [data-k="kare"]').click();await wait();const squareLabels=[...root.querySelectorAll('svg text')].map(n=>n.textContent);root.querySelector('[data-a="iki"]').click();await wait();return{steps,labels,squareLabels,secondTest:root.querySelector('[data-adim]').innerText,missing:[...StatLanguage.missing]}})()`);
  fs.writeFileSync(dir+'week7-bayes.json',JSON.stringify(bayes,null,2));assert.equal(bayes.steps.length,5);assert.ok(bayes.steps[1].includes('Base rate'));assert.ok(bayes.steps[4].includes('Result'));assert.ok(bayes.squareLabels.some(x=>x.includes('Healthy:')));assert.ok(bayes.secondTest.includes('second test'));assert.deepEqual(bayes.missing,[]);
  await choose('tr');await ev("IST.go('g7','s')");await choose('en');
  const guided=await ev(`(async()=>{const root=document.querySelector('[data-rehber]');const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));root.querySelector('summary').click();await wait();const worked=root.innerText;root.querySelector('[data-ileri]').click();await wait();const partial=root.innerText;const field=root.querySelector('.rh-g input');field.value='-999999';const check=field.parentElement.querySelector('[data-k]');check.click();await wait();const feedback=field.closest('li').querySelector('.rh-fb').innerText;return{worked,partial,feedback,missing:[...StatLanguage.missing]}})()`);
  assert.ok(guided.worked.includes('Guided practice series'));assert.match(guided.partial,/2nd step|Step 2/);assert.ok(guided.feedback);assert.deepEqual(guided.missing,[]);fs.writeFileSync(dir+'week7-guided.json',JSON.stringify(guided,null,2));
  assert.match(guided.partial,/Card[\s\S]*Check/);
  const week7Sets=[];for(let i=0;i<4;i++){
   if(i){await ev("document.querySelector('[data-yeni]').click()");await settle()}
   week7Sets.push(await ev("[...document.querySelectorAll('[data-body] .q .q-q')].map(x=>x.innerText)"));
  }
  assert.ok(week7Sets.flat().length>=20);assert.ok(!/probability of delay for each order is independent of each other|throw the dart/i.test(week7Sets.flat().join('\n')));
  fs.writeFileSync(dir+'week7-question-sets.json',JSON.stringify(week7Sets,null,2));
  // Product print controls set the print mode; CDP captures that mode as a real PDF.
  async function productPdf(view,step,lang,name,button){await ev(`IST.go(${JSON.stringify(view)}${step?','+JSON.stringify(step):''})`);await choose(lang);await ev(`window.print=()=>{};document.querySelector('${button}').click()`);await settle();const {data}=await b.cmd('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});fs.writeFileSync(dir+name,Buffer.from(data,'base64'));await ev("dispatchEvent(new Event('afterprint'))")}
  for(const lang of ['tr','en'])await productPdf('b3','o',lang,'rc-confidence-interval-'+lang+'.pdf','[data-yaz]');
  for(const lang of ['tr','en'])await productPdf('formul',null,lang,'rc-formulas-'+lang+'.pdf','[data-fyaz]');
  const pdfText={};for(const name of ['rc-confidence-interval-tr.pdf','rc-confidence-interval-en.pdf','rc-formulas-tr.pdf','rc-formulas-en.pdf']){const p=spawnSync('pdftotext',['-layout',dir+name,'-'],{encoding:'utf8'});assert.equal(p.status,0,name+' pdftotext');pdfText[name]=p.stdout;assert.ok(p.stdout.length>100,name+' text')}
  const info=spawnSync('pdfinfo',[dir+'rc-formulas-tr.pdf'],{encoding:'utf8'});assert.equal(info.status,0);const pages=Number(info.stdout.match(/^Pages:\s*(\d+)/m)?.[1]);assert.ok(pages>0);const last=spawnSync('pdftotext',['-f',String(pages),'-l',String(pages),dir+'rc-formulas-tr.pdf','-'],{encoding:'utf8'});assert.equal(last.status,0);assert.ok(last.stdout.trim().length>0,'TR formula PDF ends with a blank page');
  const english=pdfText['rc-formulas-en.pdf']+'\n'+pdfText['rc-confidence-interval-en.pdf'];
  const bad=english.split('\n').filter(line=>/\bhafta\b|\bmaks\b|battery total|column sum|\bsd\s*=|%95|1,96|0,5/i.test(line)||/^\s*average\s+μ\s*=/.test(line));
  const checks={bad,trFormulaPages:pages,trFinalPageTextChars:last.stdout.trim().length,week:/Week 3/.test(english),mean:/\bMean\b/.test(english),expectedValue:/Expected value\s+μ = nK\/N/.test(english)&&/Expected value\s+μ = ∫ x f\(x\) dx/.test(english),rowTotal:/row total\s*×\s*column total/.test(english),pairedSd:/sd\/√n/.test(english),confidence95:/95%: 1\.96/.test(english)};
  fs.writeFileSync(dir+'rc-pdf-audit.json',JSON.stringify({checks,pdfs:Object.fromEntries(Object.entries(pdfText).map(([n,t])=>[n,{bytes:fs.statSync(dir+n).size,textChars:t.length}]))},null,2));
  assert.deepEqual(bad,[]);for(const [name,value] of Object.entries(checks))if(name!=='bad'&&name!=='trFormulaPages'&&name!=='trFinalPageTextChars')assert.equal(value,true,name);
  const errors=await ev('jsErrors');assert.deepEqual(errors,[]);assert.deepEqual(missingDistinct,[]);
  fs.writeFileSync(dir+'rc-browser.json',JSON.stringify({startedAt,completedAt:new Date().toISOString(),browser:await b.cmd('Browser.getVersion'),views:scans.length,lectureScenes:sceneVisible.length,expectedLectureScenes:expectedScenes,questionSets:questionCorpus.length,missingDistinct,sceneMissingDistinct:sceneMissing,academicFlags:academicFlags.length,roundTrip,errors,statePreserved:true,dynamicCaptured:true,observer,pdfChecks:checks},null,2));
  console.log('STAT-02 browser QA passed: 108 views, 108 views + all lecture scenes, 0 missing; four product PDFs; state and observer verified');
 }finally{b.close()}
})().catch(e=>{console.error(e);process.exit(1)});

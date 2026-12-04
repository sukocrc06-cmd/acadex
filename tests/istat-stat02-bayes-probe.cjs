'use strict';
const assert=require('node:assert/strict');
(async()=>{
  const browser=await require('./istat-stat02-browser-driver.cjs')();
  try {
    await browser.nav('labs/istat/index.html');
    const ev=expression=>browser.ev(expression);
    await ev("(()=>{const select=document.querySelector('[data-stat-language]');select.value='en';select.dispatchEvent(new Event('change',{bubbles:true}));IST.go('g7','g')})()");
    const result=await ev(`(async()=>{
      const wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await wait();
      const root=document.querySelector('[data-at]');root.querySelector('[data-ek] [data-k="bayes"]').click();
      const steps=[];
      for(let i=0;i<5;i++){
        if(i)root.querySelector('[data-a="ileri"]').click();
        await wait();
        steps.push({text:root.querySelector('[data-adim]').innerText,html:root.querySelector('[data-adim]').innerHTML});
      }
      root.querySelector('[data-gor] [data-k="kare"]').click();await wait();
      const squareLabels=[...root.querySelectorAll('svg text')].map(node=>node.textContent);
      root.querySelector('[data-a="iki"]').click();await wait();
      return {steps,squareLabels,secondTest:root.querySelector('[data-adim]').innerText,missing:[...StatLanguage.missing]};
    })()`);
    assert.equal(result.steps.length,5);
    assert.match(result.steps[1].text,/Base rate/);
    assert.match(result.steps[4].text,/Result/);
    assert.ok(result.squareLabels.some(label=>label.includes('Healthy:')));
    assert.match(result.secondTest,/second test/);
    assert.deepEqual(result.missing,[]);
    console.log(JSON.stringify(result,null,2));
  } finally { browser.close() }
})().catch(error=>{console.error(error);process.exit(1)});

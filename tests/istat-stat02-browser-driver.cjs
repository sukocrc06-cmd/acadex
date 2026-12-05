const { spawn } = require('child_process'), fs=require('fs'), path=require('path'), {pathToFileURL}=require('url');
async function open(){
 const profile=fs.mkdtempSync('/tmp/stat01-chrome-');
 const p=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--remote-debugging-pipe','--allow-file-access-from-files','--user-data-dir='+profile],{stdio:['ignore','ignore','ignore','pipe','pipe']});
 let buf='',i=0, pending=new Map(), sid;
 p.stdio[4].setEncoding('utf8').on('data',d=>{buf+=d;let j;while((j=buf.indexOf('\0'))>=0){let m=JSON.parse(buf.slice(0,j));buf=buf.slice(j+1);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}}});
 function cmd(method,params={},s=sid){return new Promise((resolve,reject)=>{let id=++i;pending.set(id,m=>m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result));p.stdio[3].write(JSON.stringify({method,params,id,sessionId:s})+'\0')})}
 let {targetId}=await cmd('Target.createTarget',{url:'about:blank'});sid=(await cmd('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 await cmd('Network.enable');await cmd('Network.setBlockedURLs',{urls:['https://*','http://*']});
 async function ev(expression){let x=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description||x.exceptionDetails.text);return x.result.value}
 async function nav(f){await cmd('Page.navigate',{url:pathToFileURL(path.resolve(f)).href});for(let j=0;j<100;j++){if(await ev('document.readyState==="complete" && !!document.querySelector("main")'))return;await new Promise(r=>setTimeout(r,60))}throw Error('navigation timeout')}
 return {cmd,ev,nav,close:()=>p.kill()};
}
module.exports=open;

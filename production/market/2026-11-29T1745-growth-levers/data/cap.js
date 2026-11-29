const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const out=process.argv[2]; const url=process.argv[3]||'https://www.astrocade.com/';
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36'});
const reqs=[]; let n=0;
p.on('response',async r=>{const u=r.url(); const ct=r.headers()['content-type']||''; reqs.push(r.request().method()+' '+r.status()+' '+u.slice(0,300));
 try{ if(/json/.test(ct)||/initialize|exp-vardata/.test(u)){const t=await r.text(); fs.writeFileSync(`${out}/r${String(n++).padStart(3,'0')}.json`, JSON.stringify({url:u,method:r.request().method(),post:r.request().postData()?.slice(0,2000),body:t}));}
  if(/\.js(\?|$)/.test(u)&&/astrocade/.test(u)){const t=await r.text(); fs.writeFileSync(`${out}/js_${n++}.js`,t);} }catch(e){}});
await p.goto(url,{waitUntil:'networkidle',timeout:90000}).catch(e=>console.log('nav',e.message));
await p.waitForTimeout(6000); for(let i=0;i<6;i++){await p.mouse.wheel(0,1500);await p.waitForTimeout(1200);}
fs.writeFileSync(out+'/reqs.txt',reqs.join('\n')); await b.close();})();

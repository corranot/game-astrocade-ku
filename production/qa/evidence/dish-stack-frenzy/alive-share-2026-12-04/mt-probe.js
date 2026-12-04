const { chromium } = require('playwright'); const http = require('http');
const child = `<!doctype html><script>(async()=>{const R={};
R.coi=self.crossOriginIsolated; R.sab=typeof SharedArrayBuffer; R.origin=self.origin;
try{const u=URL.createObjectURL(new Blob(['onmessage=e=>postMessage(e.data*2)'],{type:'text/javascript'}));const w=new Worker(u);R.blobWorker=await new Promise(r=>{w.onmessage=e=>r('ok '+e.data);w.onerror=e=>r('err '+(e.message||'blocked'));setTimeout(()=>r('timeout'),2000);w.postMessage(21);});}catch(e){R.blobWorker='throw '+e.message}
try{const w=new Worker('data:text/javascript,onmessage=e=>postMessage(e.data+1)');R.dataWorker=await new Promise(r=>{w.onmessage=e=>r('ok '+e.data);w.onerror=e=>r('err');setTimeout(()=>r('timeout'),2000);w.postMessage(1);});}catch(e){R.dataWorker='throw '+e.message}
R.offscreen=typeof OffscreenCanvas; try{const c=document.createElement('canvas');R.transfer=typeof c.transferControlToOffscreen; const o=new OffscreenCanvas(4,4);R.offGL=!!o.getContext('webgl2');}catch(e){R.offErr=e.message}
try{const u=URL.createObjectURL(new Blob(['const o=new OffscreenCanvas(8,8);postMessage(!!o.getContext("webgl2"))'],{type:'text/javascript'}));const w=new Worker(u);R.workerGL=await new Promise(r=>{w.onmessage=e=>r(e.data);setTimeout(()=>r('timeout'),3000);});}catch(e){R.workerGL='throw '+e.message}
R.wasmThreads=(()=>{try{new WebAssembly.Memory({initial:1,maximum:1,shared:true});return 'ok'}catch(e){return 'no: '+e.message}})();
R.cores=navigator.hardwareConcurrency;
parent.postMessage(JSON.stringify(R),'*');})()</script>`;
const page = (sb) => `<!doctype html><body><script>window.onmessage=e=>{document.title='R'+e.data};const f=document.createElement('iframe');f.sandbox='${sb}';f.srcdoc=${JSON.stringify(child).replace(/<\//g,"<\\/")};document.body.appendChild(f)</script>`;
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(page(q.url.includes('feed') ? 'allow-scripts allow-pointer-lock' : 'allow-scripts allow-same-origin allow-pointer-lock allow-popups')); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const k of ['feed', 'game']) { await p.goto(`http://127.0.0.1:${srv.address().port}/${k}`); await p.waitForFunction(() => document.title.startsWith('R'), null, { timeout: 10000 }); console.log(k, (await p.title()).slice(1)); }
  await b.close(); srv.close();
});

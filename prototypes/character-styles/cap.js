// PROTOTYPE - NOT FOR PRODUCTION. Render: node cap.js <outDir> (serve root must be prototypes/; see README).
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const root=require('path').join(__dirname,'..'),out=process.argv[2];fs.mkdirSync(out,{recursive:true});const REC=process.env.REC||'-1';
const types={'.js':'text/javascript','.html':'text/html'};
const server=http.createServer((q,s)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end();}s.writeHead(200,{'content-type':types[path.extname(f)]||'text/plain'});s.end(d);});}).listen(0);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const only=process.env.ONLY?process.env.ONLY.split(',').map(Number):null;const info=[];
for(let i=0;i<18;i++){if(only&&!only.includes(i))continue;const p=await b.newPage({viewport:{width:600,height:720},deviceScaleFactor:2});
p.on('pageerror',e=>console.error(i,e.message));p.on('console',m=>m.type()==='error'&&console.error(i,m.text()));
await p.goto(`http://localhost:${server.address().port}/character-styles/index.html?s=${i}&rec=${REC}`);await p.waitForFunction(()=>window.__ready,null,{timeout:90000});
const inf=await p.evaluate(()=>window.__info);info.push([i,inf]);await p.locator('#tile').screenshot({path:path.join(out,`${String(i+1).padStart(2,'0')}.jpg`),type:'jpeg',quality:88});console.log(i,JSON.stringify(inf));await p.close();}
await b.close();server.close();})();

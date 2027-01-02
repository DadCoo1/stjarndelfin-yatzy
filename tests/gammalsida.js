// Ny version medan startsidan laddas långsamt: gammal index.html med nya skript ska läka sig själv. Kräver ingen server.
//   node tests/gammalsida.js
const http=require('http'), fs=require('fs'), path=require('path'), {chromium,devices}=require('playwright'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ROOT=path.join(__dirname,'..'), TYPE={'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
let old=true; const V=/APP_VERSION='([^']+)'/.exec(fs.readFileSync(ROOT+'/dev/app.js','utf8'))[1];
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u.endsWith('/')) u+='index.html';
  fs.readFile(path.join(ROOT,path.normalize(u)),(e,d)=>{ if(e){ r.writeHead(404); return r.end(); }
    if(old && u==='/dev/index.html') d=d.toString().split(V).join('2000.01.01.1-dev').replace(/<script src="quickster\.js[^\n]*\n/,'');   // som före Quickster
    r.writeHead(200,{'content-type':TYPE[path.extname(u)]||'application/octet-stream'}); r.end(d); }); });
(async()=>{ let fails=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fails++; }; await new Promise(r=>srv.listen(0,r)); const url=`http://127.0.0.1:${srv.address().port}/dev/`, b=await chromium.launch();
  const mk=async()=>{ const c=await b.newContext({...devices['Pixel 7'],serviceWorkers:'block'}); await c.addInitScript(`window.__NET_SERVER=''; localStorage.setItem('dev:onboarded','1');`); const p=await c.newPage(); p.loads=0; p.on('load',()=>p.loads++); await p.goto(url); return p; };
  let p=await mk(); ok(await p.evaluate(()=>typeof QUICK)==='undefined','gammal startsida: Quickster saknas'); old=false; await sleep(4000);
  ok(p.loads===2 && await p.evaluate(()=>typeof QUICK)==='object','appen laddar om sig själv en gång'); await p.click('[data-act=openquick]'); ok(await p.evaluate(()=>view)==='quick','knappen öppnar Quickster');
  old=true; p=await mk(); await sleep(6000); ok(p.loads===2,'fortfarande gammal sida: ingen omladdning i all evighet'); old=false; await p.click('[data-act=openquick]'); await sleep(3000); ok(p.loads===3 && await p.evaluate(()=>typeof QUICK)==='object','ett tryck på knappen hämtar den nya versionen');
  p=await mk(); await sleep(2500); ok(p.loads===1,'rätt version: ingen omladdning');
  console.log(fails?fails+' FEL':'alla tester ok'); await b.close(); srv.close(); process.exit(fails?1:0); })();

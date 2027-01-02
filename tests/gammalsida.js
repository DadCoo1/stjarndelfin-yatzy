// Ny version medan startsidan laddas långsamt: gammal index.html med nya skript ska läka sig själv. Kräver ingen server.
//   node tests/gammalsida.js
const http=require('http'), fs=require('fs'), path=require('path'), {chromium,devices}=require('playwright'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const INV={user:'Test',secret:'ABCDEFGH',uri:'otpauth://totp/Test?secret=ABCDEFGH'};   // påhittad inbjudan
const ROOT=path.join(__dirname,'..'), TYPE={'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
let old=true, crash=false; const V=/APP_VERSION='([^']+)'/.exec(fs.readFileSync(ROOT+'/dev/app.js','utf8'))[1];
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u.endsWith('/')) u+='index.html';
  fs.readFile(path.join(ROOT,path.normalize(u)),(e,d)=>{ if(e){ r.writeHead(404); return r.end(); }
    if(old && u==='/dev/index.html') d=d.toString().split(V).join('2000.01.01.1-dev').replace(/<script src="quickster\.js[^\n]*\n/,'');   // som före Quickster
    if(crash && u==='/dev/quickster.js') d='const QUICK=(()=>{ throw new Error("krasch"); })();';
    r.writeHead(200,{'cache-control':'no-store','content-type':TYPE[path.extname(u)]||'application/octet-stream'}); r.end(d); }); });
(async()=>{ let fails=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fails++; }; await new Promise(r=>srv.listen(0,r)); const url=`http://127.0.0.1:${srv.address().port}/dev/`, b=await chromium.launch();
  let c=null; const mk=async(hash='',pre='',route)=>{ if(c) await c.close(); c=await b.newContext({...devices['Pixel 7'],serviceWorkers:'block'}); await c.addInitScript(`window.__NET_SERVER=''; localStorage.setItem('dev:onboarded','1');${pre}`); if(route) await route(c); const p=await c.newPage(); p.loads=0; p.on('load',()=>p.loads++); await p.goto(url+hash); return p; };
  let p=await mk(); ok(await p.evaluate(()=>typeof QUICK)==='undefined','gammal startsida: Quickster saknas'); old=false; await sleep(4000);
  ok(p.loads===2 && await p.evaluate(()=>typeof QUICK)==='object','appen laddar om sig själv en gång'); await p.click('[data-act=openquick]'); ok(await p.evaluate(()=>view)==='quick','knappen öppnar Quickster');
  old=true; p=await mk(); await sleep(6000); ok(p.loads===2,'fortfarande gammal sida: ingen omladdning i all evighet'); old=false; await p.click('[data-act=openquick]'); await sleep(3000); ok(p.loads===3 && await p.evaluate(()=>typeof QUICK)==='object','ett tryck på knappen hämtar den nya versionen');
  p=await mk(); await sleep(2500); ok(p.loads===1,'rätt version: ingen omladdning');
  old=true; p=await mk('',`addEventListener('DOMContentLoaded',()=>{ const t=toast; toast=function(m){ t.apply(null,arguments); if(/nya versionen/.test(m)){ window.__seen=1; showSettings(); } }; });`); await sleep(4000); ok(p.loads===1 && await p.evaluate(()=>window.__seen===1),'en ruta som öppnas precis före omladdningen avbryts inte');
  p=await mk('#ABCD'); await sleep(3000); ok(p.loads===1,'spelkod i länken: ingen omladdning');
  p=await mk('#invite='+'a'.repeat(32),"window.__NET_SERVER='127.0.0.1:9001';",c=>c.route(/:9001/,async r=>{ const h={'access-control-allow-origin':'*','access-control-allow-headers':'*'}; if(/invite\/start/.test(r.request().url())&&r.request().method()==='POST'){ await sleep(3500); return r.fulfill({status:200,headers:h,contentType:'application/json',body:JSON.stringify(INV)}); } return r.fulfill({status:200,headers:h,contentType:'application/json',body:'{}'}); }));
  await sleep(7000); ok(p.loads===1 && await p.evaluate(()=>document.body.classList.contains('mdl')),'kontoinbjudan på långsamt nät visas och tappas inte bort');
  old=false; crash=true; p=await mk(); ok(await p.evaluate(()=>{ try{ goLobby(); return view==='lobby'; }catch(e){ return false; } }),'kraschar quickster.js fungerar startsidan ändå'); crash=false; await p.click('[data-act=openquick]'); await sleep(3000);
  ok(p.loads===2 && await p.evaluate(()=>{ try{ return !!QUICK; }catch(e){ return false; } }),'och ett tryck på knappen hämtar en hel fil');
  console.log(fails?fails+' FEL':'alla tester ok'); await b.close(); srv.close(); process.exit(fails?1:0); })();

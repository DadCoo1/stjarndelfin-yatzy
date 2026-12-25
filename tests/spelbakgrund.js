// Bakgrunden i spelen: dämpad (standard), spelbord eller hela världen – läsbar text, allt får plats och brädet ligger still.
const {chromium}=require('playwright'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const b=await chromium.launch(); let fails=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fails++; }; const errs=[];
  const open=async(w,h,style)=>{ const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true}); await c.addInitScript(`window.__NET_SERVER=''; localStorage.setItem('dev:onboarded','1'); localStorage.setItem('dev:sfx','0'); localStorage.setItem('dev:ry_name','Test'); if(!localStorage.getItem('dev:style')) localStorage.setItem('dev:style',${JSON.stringify(JSON.stringify(Object.assign({world:'rymd',bg3d:'av'},style||{})))}); `);
    const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('http://127.0.0.1:8811/dev/'); await sleep(1300); await p.evaluate(w=>STYLE.set('world',w),(style&&style.world)||'rymd'); await sleep(300); return p; };   // säsongen kan ha bytt värld
  const start=(p,k)=>p.evaluate(k=>{ if(['wordle','sudoku','matte'].includes(k)) KIT.startSolo(k,'Test'); else startGameLocal(k,'Test','medium',k==='kina'||k==='hjarter'?3:1); },k);
  const sky=p=>p.evaluate(()=>{ const s=getComputedStyle(document.getElementById('sky')), a=getComputedStyle(document.body,'::after'); return {f:s.filter,v:s.visibility,o:+s.opacity,bord:a.content!=='none'&&a.display!=='none'&&/feTurbulence/.test(a.backgroundImage)}; });
  // ljusstyrka hos textfärgen 0–1
  const lum=(p,sel)=>p.evaluate(sel=>{ const e=document.querySelector(sel); if(!e) return null; const [r,g,b]=getComputedStyle(e).color.match(/[\d.]+/g).map(Number); return (.2126*r+.7152*g+.0722*b)/255; },sel);

  // 1. de tre lägena
  let p=await open(390,844); let s=await sky(p);
  ok(!/blur/.test(s.f)&&s.v==='visible'&&!s.bord,'lobbyn visar världen som vanligt');
  await start(p,'othello'); await sleep(500); s=await sky(p);
  ok(await p.evaluate(()=>document.body.classList.contains('bs-damp')),'dämpad är standard');
  ok((/blur/.test(s.f)&&/brightness/.test(s.f))||s.o<.5,'i spel: världen suddig och mörkare');
  await p.evaluate(()=>STYLE.show()); await sleep(300); ok(await p.evaluate(()=>document.querySelectorAll('[data-act=styset][data-k=bgsp]').length===3),'tre val i Utseende');
  await p.click('[data-act=styset][data-k=bgsp][data-v=bord]'); await sleep(1300); s=await sky(p); ok(s.v==='hidden'&&s.bord,'spelbord: eget bord i stället för världen');
  await p.click('[data-act=styset][data-k=bgsp][data-v=full]'); await sleep(1300); s=await sky(p); ok(!/blur/.test(s.f)&&s.v==='visible'&&!s.bord,'hela världen: som i lobbyn');
  await p.click('[data-act=styset][data-k=bgsp][data-v=bord]'); await p.reload(); await sleep(1300); ok(await p.evaluate(()=>STYLE.get().bgsp==='bord'&&document.body.classList.contains('bs-bord')),'valet sparas');
  console.log('  efter omladdning: '+await p.evaluate(()=>view)); await p.evaluate(()=>{ view='lobby'; render(); }); await sleep(900); s=await sky(p); ok(!s.bord&&s.v==='visible','spelbordet syns bara i spelen');
  await p.evaluate(()=>{ document.body.classList.add('ingame'); document.body.dataset.game='race'; }); s=await sky(p); ok(!s.bord,'Sommarvägen har kvar sin egen värld'); await p.context().close();

  // 2. den ljusa världen: ljus text på mörk bakgrund i spelen, mörk text i lobbyn
  for(const bg of ['damp','bord','full']){ p=await open(390,844,{world:'ljus',bgsp:bg}); const l0=await p.evaluate(()=>document.body.classList.contains('w-light')); await start(p,'hang'); await sleep(500); const t=await lum(p,'.gsub'), n=await lum(p,'.gp b, .gp');
    ok(l0&&(bg==='full'?t<.45&&n<.45:t>.7&&n>.7),`Molnljus, ${bg}: läsbar text (${t.toFixed(2)}, ${n.toFixed(2)})`);
    await p.evaluate(()=>{ STYLE.gameCtx(null); }); ok(await p.evaluate(()=>document.body.classList.contains('w-light')&&!document.body.classList.contains('bs-lw')),'  … och ljus lobby igen'); await p.context().close(); }

  // 3. allt får plats, och emojiknappen finns bara när någon kan ta emot
  for(const [w,h] of [[360,640],[390,844],[820,1180],[1280,800]]){ p=await open(w,h); const bad=[], emo=[];
    for(const k of ['fia','sista','vandtia','fisk','hjarter','kina','othello','c4','gomoku','ships','mm','ordfajt','wordle','hang','sudoku','memory','matte']){ await start(p,k); await sleep(260);
      const r=await p.evaluate(()=>{ const W=innerWidth, out=[...document.querySelectorAll('#app .hand .pc,#app .skhand .skc,#app .gp,#app .ht-table,#app .fk-lake,#app .vt-slot,#app .wd-c,#app .wd-k,#app .fb,#app .c4b,#app .ob,#app .gmb,#app .kwrap,#app .sboard,#app .sd-b,#app .mg')].filter(e=>{ const q=e.getBoundingClientRect(); return q.width&&(q.left<-2||q.right>W+2); }).length;
        const cs=[...document.querySelectorAll('#app .hand .pc')].map(e=>e.getBoundingClientRect()); let strip=99; for(let i=1;i<cs.length;i++) strip=Math.min(strip,cs[i].left-cs[i-1].left);
        const wide=document.scrollingElement.scrollWidth>W+2; return {out,strip,wide,cw:cs[0]&&cs[0].width,n:cs.length,emo:!!document.querySelector('.reactbtn')}; });
      if(r.out||r.wide) bad.push(k+(r.wide?' bredare än skärmen':' '+r.out+' utanför')); if(r.n>1&&(r.strip<17||r.cw<44)) bad.push(`${k} ${r.n} kort, synlig remsa ${r.strip.toFixed(0)} px, bredd ${r.cw.toFixed(0)}`); if(r.emo) emo.push(k); }
    ok(!bad.length,`${w}×${h}: alla bräden och kort får plats`+(bad.length?' – '+bad.join('; '):'')); ok(!emo.length,'  ingen emojiknapp mot datorn'+(emo.length?' – '+emo.join():'')); await p.context().close(); }

  // 4. brädet ligger still under partiet
  p=await open(390,844); for(const [k,sel] of [['othello','.ob'],['c4','.c4b'],['fia','.fb'],['gomoku','.gmb']]){ await start(p,k); await sleep(500);
    const ys=await p.evaluate(async([k,sel])=>{ const sl=ms=>new Promise(r=>setTimeout(r,ms)), y=[]; for(let i=0;i<8&&!G.over;i++){ y.push(document.querySelector(sel).getBoundingClientRect().top+scrollY); const K=KIND[k]; let a=null; try{ if((K.waitingFor?K.waitingFor(G)===0:G.cur===0)) a=K.ai(G,0); }catch(e){} if(a) applyAndPublish(a,0); await sl(500); } return y; },[k,sel]);
    const d=Math.max(...ys)-Math.min(...ys); ok(ys.length>3&&d<=24,`${k}: brädet ligger still (${d.toFixed(0)} px på ${ys.length} mätningar)`); }
  ok(!errs.length,'inga fel'+(errs.length?' '+errs.slice(0,3).join(' | '):'')); console.log(fails?fails+' FEL':'alla bakgrundstester ok'); await b.close(); process.exit(fails?1:0); })();

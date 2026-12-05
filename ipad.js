const {webkit,devices}=require('playwright'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const b=await webkit.launch(); console.log('WebKit', b.version());
  for(const [name,dev] of [['portratt',devices['iPad (gen 7)']],['liggande',devices['iPad (gen 7) landscape']]]){
    const c=await b.newContext({...dev}); await c.addInitScript("window.__NET_SERVER=''; localStorage.setItem('onboarded','1'); localStorage.setItem('sfx','0')");
    const p=await c.newPage(); const errs=[]; p.on('pageerror',e=>errs.push('fel: '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('konsol: '+m.text().slice(0,200)); });
    await p.goto('http://127.0.0.1:8811/'); await sleep(3500);
    const info=await p.evaluate(()=>({version:APP_VERSION, varld:STYLE.world&&STYLE.world(), webgl:typeof WGL!=='undefined'&&WGL.supported(), webglAktiv:typeof WGL!=='undefined'&&WGL.active(), bredd:innerWidth, hojd:innerHeight}));
    console.log(`\n== ${name}: ${JSON.stringify(info)}`);
    await p.screenshot({path:`lobby-${name}.png`});
    if(name==='portratt'){
      const kinds=await p.evaluate(()=>Object.keys(KIND).filter(k=>GINFO[k]));
      for(const k of kinds){ let r; try{ await p.evaluate(k=>{ startGameLocal(k,'Test','easy',1); },k); await sleep(1300); r=await p.evaluate(()=>({kind:G&&G.kind, synligt:!!document.querySelector('#app')&&document.querySelector('#app').innerText.length>20}));
          if(['rack','kina','memory','mahjong','fia','hjarter','othello'].includes(k)) await p.screenshot({path:`spel-${k}.png`}); await p.evaluate(()=>{ try{ clearTimeout(aiTimer); }catch(e){} }); }
        catch(e){ r='FEL '+e.message.slice(0,120); } console.log(`spel ${k}: ${JSON.stringify(r)}`); }
      // Rackarberg: några turer med tryck, sedan 3D-vyn
      await p.evaluate(()=>startGameLocal('rack','Test','easy',2)); await sleep(800);
      for(let i=0;i<16;i++){ const w=await p.evaluate(()=>KIND.rack.waitingFor(G)); if(w===0){ const bt=await p.$('.rbbtns button:not([disabled])'); if(bt) await bt.tap(); await sleep(1500);} else await sleep(1000); }
      console.log('rackarberg efter turer:', JSON.stringify(await p.evaluate(()=>({runda:G.round, agt:G.own.filter(x=>x>=0).length, pengar:G.cash}))));
      await p.screenshot({path:'rack-2d.png'});
      await p.evaluate(()=>RBFLY.open()); await sleep(7000); console.log('3D-vyn:', await p.evaluate(()=>WGL.active())); await p.screenshot({path:'rack-3d.png'});
      await p.evaluate(()=>RBFLY._seek(70)); await sleep(1500); await p.screenshot({path:'rack-3d-oversikt.png'});
      await p.evaluate(()=>RBFLY.close()); await sleep(1500); console.log('efter stängning, bakgrund:', await p.evaluate(()=>WGL.active()));
    }
    console.log('fel/varningar:', errs.length?'\n  '+errs.slice(0,20).join('\n  '):'inga');
    await c.close(); }
  await b.close(); })().catch(e=>{ console.log('TESTET KRASCHADE:', e.stack); });

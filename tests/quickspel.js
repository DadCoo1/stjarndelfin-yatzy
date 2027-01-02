// Quickster digitalt: reglerna (tidslinje, samma årtal, poletter), dolda kort, samma enhet och online med flera enheter.
//   node tests/quickspel.js          regler och samma enhet
//   node tests/quickspel.js online 3 online (kräver PeerJS-server på port 9001)
const {chromium}=require('playwright'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ID=i=>'A'+String(i).padStart(21,'0'), N=+(process.argv[3]||3), ONLINE=process.argv[2]==='online';
const THEMES=JSON.stringify([{id:'t1',name:'Test',col:'hav',cards:Array.from({length:40},(_,i)=>({id:ID(i),t:'Hemlig titel '+i,a:'Artist '+i,y:1950+i}))}]);
(async()=>{ let fails=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fails++; }; const errs=[], b=await chromium.launch();
  const mk=async(i,w)=>{ const c=await b.newContext({viewport:{width:w||390,height:844},deviceScaleFactor:w?1:2}); await c.addInitScript(`window.__NET_SERVER=''; window.__PEER_OPTS={host:'127.0.0.1',port:9001,path:'/',secure:false,config:{iceServers:[]}}; if(!localStorage.getItem('dev:onboarded')){ localStorage.setItem('dev:onboarded','1'); ${i===0?`localStorage.setItem('dev:qk_themes',${JSON.stringify(THEMES)});`:''} }`);
    const p=await c.newPage(); p.on('pageerror',e=>errs.push('P'+i+' '+e.message)); await p.goto('http://127.0.0.1:8811/dev/'); await sleep(900); return p; };
  const p=await mk(0);
  if(!ONLINE){
    const r=await p.evaluate(()=>{ const K=KIND.quick, c=(y,i)=>({id:'B'+String(i).padStart(21,'0'),t:'t'+i,a:'a',y});
      const mk=(y,line,n=3)=>{ const g=gNewState('quick',['A','B','C'].slice(0,n),0,null); K.start(g); g.lines[0]=line.map((v,i)=>c(v,i)); g.card=c(y,99); return g; }, A=(g,t,s,o)=>K.apply(g,Object.assign({type:t,turn:g.turn},o||{}),s), R={};
      let g=mk(1980,[1970,1990]); A(g,'lock',0,{gap:1}); A(g,'pass',1); R.wait=g.phase==='bid'; A(g,'pass',2); R.choose=g.phase==='guess'&&!A(g,'flip',1); A(g,'flip',0); R.ok=g.tok[0]===3&&g.res.to===0&&g.lines[0].map(x=>x.y).join()==='1970,1980,1990';
      g=mk(1980,[1970,1990]); A(g,'lock',0,{gap:0}); R.sameGap=!A(g,'bid',1,{gap:0}); const t0=g.tok[1]; A(g,'bid',1,{gap:1}); R.taken=!A(g,'bid',2,{gap:1}); A(g,'pass',2); A(g,'flip',0); R.steal=g.res.to===1&&g.lines[1].length===2&&g.lines[0].length===2&&g.tok[1]===t0-1;
      g=mk(1980,[1970,1990]); A(g,'lock',0,{gap:0}); A(g,'bid',1,{gap:2}); A(g,'pass',2); A(g,'flip',0); R.lost=g.res.to===-1&&g.lines[0].length===2&&g.tok[1]===t0-1; A(g,'next',0); R.next=g.cur===1&&g.phase==='place';
      g=mk(1970,[1970,1990]); A(g,'lock',0,{gap:2}); A(g,'bid',1,{gap:0}); A(g,'pass',2); A(g,'flip',0); R.same=g.res.to===0&&g.res.same&&g.lines[0].length===3;
      g=mk(1980,[1970]); R.notTurn=!A(g,'lock',1,{gap:0}); R.badGap=!A(g,'lock',0,{gap:5})&&!A(g,'lock',0,{gap:'0'}); R.late=!K.apply(g,{type:'lock',gap:0,turn:g.turn-1},0); A(g,'lock',0,{gap:1}); R.early=!A(g,'skip',0)&&!A(g,'flip',0); g.bidAt=0; R.skip=A(g,'skip',0)&&A(g,'flip',0)&&g.res.to===0;
      g=mk(1980,[1970]); g.tok=[5,0,0]; A(g,'lock',0,{gap:1}); R.noTok=g.phase==='guess';
      g=mk(1980,[1970]); A(g,'lock',0,{gap:1}); A(g,'bid',1,{gap:0}); R.full=g.phase==='guess';
      g=mk(1980,[1970]); A(g,'lock',0,{gap:0}); A(g,'resign',0); R.resign=g.cur===1&&g.phase==='place'&&!g.over&&K.valid(g);
      g=mk(1980,[1950,1951,1952,1953,1954,1955,1956,1957,1958]); A(g,'lock',0,{gap:9}); A(g,'pass',1); A(g,'pass',2); A(g,'flip',0); R.win=g.over&&g.winner===0&&K.valid(g);
      g=mk(1980,[1970]); g.deck=[]; g.lines[2].push(c(1999,5)); A(g,'lock',0,{gap:0}); A(g,'pass',1); A(g,'pass',2); A(g,'flip',0); A(g,'next',0); R.empty=g.over&&g.winner===2&&K.valid(g);
      g=mk(1980,[1970]); const h=gRedact(g,1), hs=JSON.stringify(h); R.hidden=!('y' in h.card)&&!('t' in h.card)&&h.deck.length===0&&h.deckN>0&&K.valid(h); const bad=clone(h); bad.card.id='"><img>'; R.badId=!K.valid(bad); const b2=clone(h); b2.lines[0][0].t={}; R.badTxt=!K.valid(b2); const b3=clone(g); A(b3,'lock',0,{gap:1}); A(b3,'pass',1); A(b3,'pass',2); A(b3,'flip',0); R.showOk=K.valid(b3); b3.over=true; b3.winner=0; b3.card=null; R.showNoCard=!K.valid(b3); b3.card={id:c(1,1).id}; R.showHalfCard=!K.valid(b3);
      const gu=(gap,t,a)=>{ const g=mk(1980,[1970,1990]); g.card.t='Dancing Queen - Remastered 2009'; g.card.a='ABBA'; A(g,'lock',0,{gap}); A(g,'pass',1); A(g,'pass',2); A(g,'guess',0,{t,a}); return g; };
      g=gu(1,'dansing queen','Abba'); R.bonus=g.tok[0]===4&&g.lines[0].length===3&&g.res.gs.won&&K.valid(gRedact(g,1)); g=gu(1,'Waterloo','ABBA'); R.onlyArtist=g.tok[0]===3&&g.lines[0].length===3; g=gu(0,'Dancing Queen','ABBA'); R.rightSongWrongPlace=g.tok[0]===3&&g.res.to===-1&&g.res.gs.ok;
      g=gu(1,'','ABBA'); R.emptyGuess=g.phase==='guess'&&!A(g,'guess',0,{t:{},a:'x'})&&!A(g,'guess',0,{t:'x'.repeat(81),a:'x'});
      const T=QUICK.digital.__test; R.match=T.okArtist('Beatles','The Beatles')&&T.okArtist('Queen','Queen & David Bowie')&&T.okArtist('Roxette feat. X','Roxette feat. X')&&T.okTitle('Halo','Halo (feat. Y) [Live]')&&T.okTitle('Det gor ont','Det gör ont'); R.noMatch=!T.okArtist('Kiss','Kent')&&!T.okTitle('Help','Hello')&&!T.okTitle('Yesterday','Yellow Submarine')&&!T.okArtist('a','ABBA');
      return R; });
    Object.keys(r).forEach(k=>ok(r[k],'regel: '+k));
    await p.click('[data-act=openquick]'); await p.click('[data-qk=digital]'); await p.screenshot({path:'/tmp/qd_meny.png'}); 
    const goal=()=>p.evaluate(()=>QUICK.pick().goal); ok(await p.inputValue('#qkGoal')==='10','10 kort är förvalt'); await p.click('[data-qk=pgoal][data-d="1"]'); ok(await goal()===11,'plus ger 11 kort');
    for(const [v,w] of [['7',7],['999',50],['1',2],['0',2],['',10]]){ await p.fill('#qkGoal',v); await p.locator('#qkGoal').blur(); ok(await goal()===w && await p.inputValue('#qkGoal')===String(w),`"${v}" blir ${w} kort`); }
    await p.fill('#qkGoal','7'); await p.click('[data-qk=ptheme]'); await p.click('[data-qk=ptheme]'); ok(await goal()===7,'målet finns kvar när teman väljs'); await p.screenshot({path:'/tmp/qd_meny.png',fullPage:true});
    await p.fill('#qkGoal','5'); await p.click('[data-qk=dhot]'); await p.fill('[data-hotn="0"]','Ida'); await p.fill('[data-hotn="1"]','Pappa'); await p.click('[data-hot=start]'); await sleep(400);
    ok(await p.evaluate(()=>G.goal===5&&G.hot===1&&!document.querySelector('.hotc')),'samma enhet: startar utan ridå, målet är 5 kort');
    ok(!/Hemlig titel/.test(await p.textContent('.qd-play')) && !(await p.evaluate(()=>document.getElementById('app').innerHTML.includes(G.card.t+'<'))),'kortets titel syns inte innan det vänds');
    let shot=0, gs=0, steps=0; for(;steps<120;steps++){ const s=await p.evaluate(()=>({o:G.over,f:G.phase,y:G.card&&G.card.y,l:G.lines[G.cur].map(c=>c.y)})); if(s.o) break;
      if(s.f==='place'){ let g=s.l.filter(y=>y<s.y).length; if(steps%5===0) g=(g+1)%(s.l.length+1); await p.click(`.qd-g[data-i="${g}"]`); if(steps>8&&!shot){ shot=1; await p.screenshot({path:'/tmp/qd_valj.png'}); } await p.click('[data-qk=lock]'); }
      else if(s.f==='bid'){ if(steps%2){ await p.click('.qd-g:not([disabled])'); await p.click('[data-qk=bid]'); } else await p.click('[data-qk=pass]'); }
      else if(s.f==='guess'){ if(steps%3===0) await p.click('[data-qk=flip]'); else { const k=await p.evaluate(()=>[G.card.a,G.card.t]); await p.fill('#qdA',k[0]); await p.fill('#qdT',k[1]); if(!gs){ gs=1; await p.focus('#qdT'); await p.evaluate(()=>{ const e=document.getElementById('qdT'); e.setSelectionRange(2,2); window.__f=e; render(); }); ok(await p.evaluate(()=>document.activeElement===window.__f&&window.__f.isConnected),'fältet byts inte ut medan man skriver'); await p.evaluate(()=>{ G.names[1]='Pappa!'; render(); }); await p.keyboard.type('X'); ok((await p.inputValue('#qdT')).indexOf('X')===2,'fokus och markör finns kvar när spelplanen ritas om'); await p.evaluate(()=>{ G.names[1]='Pappa'; render(); }); await p.fill('#qdT',k[1]); await p.screenshot({path:'/tmp/qd_gissa.png'}); } await p.click('[data-qk=guess]'); } }
      else { if(shot===1){ shot=2; await p.screenshot({path:'/tmp/qd_svar.png'}); } await p.click('[data-qk=next]'); } }
    ok(await p.evaluate(()=>G.over&&G.winner>=0&&G.lines[G.winner].length>=5),'ett helt parti går att spela med knapparna ('+steps+' drag)');
    await sleep(2500); await p.screenshot({path:'/tmp/qd_slut.png'}); ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'inget sticker ut i sidled');
  } else {
    const P=[p]; await p.evaluate(()=>{ closeModal(); hostGame('Värd','free','quick'); }); await sleep(1500); const code=await p.evaluate(()=>gameId);
    for(let i=1;i<N;i++){ const q=await mk(i,390); P.push(q); await q.evaluate(([c,i])=>joinGame(c,'Gäst'+i),[code,i]); await q.waitForFunction(()=>mySeat!==null&&G,null,{timeout:15000}); }
    await p.click('[data-act=startgame]'); await sleep(900); ok(await p.evaluate(()=>G.names.length)===N,N+' spelare är med');
    let hidden=true, back=false, steps=0;
    for(;steps<400;steps++){ let over=true;
      for(const q of P){ const o=await q.evaluate(()=>{ if(G.over) return {over:1}; const leak=role==='guest'&&(G.deck.length>0||(G.phase!=='show'&&'y' in G.card)), me=mySeat, turn=G.turn;
          if(G.phase==='show'){ if(G.cur===me) doAct({type:'next',turn}); } else if(G.phase==='guess'){ if(G.cur===me) doAct(G.turn%3?{type:'flip',turn}:{type:'guess',turn,a:'x',t:'y'}); } else if(G.phase==='place'){ if(G.cur===me) doAct({type:'lock',turn,gap:rint(G.lines[me].length+1)}); }
          else if(KIND.quick.waitingFor(G)===me&&me!==G.cur){ const gs=[...Array(G.lines[G.cur].length+1).keys()].filter(i=>i!==G.spot&&!G.bids.some(b=>b.gap===i)); doAct(G.turn%2?{type:'pass',turn}:{type:'bid',turn,gap:gs[0]}); }
          return {leak}; }); if(!o.over) over=false; if(o.leak) hidden=false; }
      if(over) break; await sleep(60);
      if(steps===12&&!back){ back=true; const q=P[N-1]; await q.reload(); await q.waitForFunction(()=>G&&mode==='online'&&net==='connected'&&view==='game',null,{timeout:20000}); ok(await q.evaluate(()=>G.kind==='quick'),'en gäst som startar om appen kommer tillbaka'); } }
    await sleep(700); const v=new Set(); for(const q of P) v.add(await q.evaluate(()=>JSON.stringify([G.over,G.winner,G.lines,G.tok]))); ok(steps<400&&v.size===1,'partiet tar slut och alla ser samma resultat ('+steps+' rundor)'); ok(hidden,'titel, år och kortleken skickas aldrig till gästerna i förväg');
  }
  console.log('errs',errs); if(errs.length) fails++; console.log(fails?fails+' FEL':'alla tester ok'); await b.close(); process.exit(fails?1:0); })();

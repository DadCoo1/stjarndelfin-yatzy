// slalom: gamla spår och blå bågar går genom varje port åt rätt håll, zickzackar i hårnålar och vertikaler och rör aldrig en käpp
const {chromium}=require('playwright'); const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fail=0; const ok=(c,m)=>{ console.log((c?'✓ ':'✗ ')+m); if(!c) fail++; };
(async()=>{ const b=await chromium.launch(); const errs=[], c=await b.newContext({viewport:{width:360,height:640}}); await c.addInitScript(`window.__NET_SERVER=''; localStorage.setItem('dev:onboarded','1'); localStorage.setItem('dev:sfx','0');`);
  const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message)); await p.goto('http://127.0.0.1:8811/dev/'); await sleep(1300);
  for(const disc of ['sl','gs']) for(const par of [false,true]){ const r=await p.evaluate(([disc,par])=>{ const T=SLALOM.__test, o={lines:0,miss:0,near:9,kink:0,closed:0,wrong:0,arcs:0};
      for(const venue of Object.keys(MOUNTAIN.VENUES)) for(let sd=1;sd<=12;sd++){ const C=T.setCourse({id:'t',disc,par,venue,run:1,std:false,seeds:[sd*7919,sd*104729]});
        C.gates.forEach((gs,k)=>{ for(const u of [()=>0,()=>1,Math.random]){ const Q=T.apexes(C,k,u), P=T.linePts(Q,0,C.L+5,.2); o.lines++; let gi=0; for(let i=1;i<P.length&&gi<gs.length;i++){ const g=gs[gi], v=T.crossed(g,P[i-1][0],P[i-1][1],P[i][0],P[i][1]); if(v===null||v<0&&g.type==="closed") continue; if(v<0||T.loc(g,P[i][0],P[i][1])[1]>g.len+1){ o.miss++; gi++; continue; }
              if(g.type==='closed'){ o.closed++; if(Math.sign(T.loc(g,P[i][0],P[i][1])[0]-T.loc(g,P[i-1][0],P[i-1][1])[0])!==-(g.from||1)) o.wrong++; } gi++; } o.miss+=gs.length-gi;
            for(const g of gs) for(const q of [g.a,g.b]) for(const s of P) if(Math.abs(s[1]-q.z)<2) o.near=Math.min(o.near,Math.hypot(s[0]-q.x,s[1]-q.z));
            for(let i=1;i<P.length;i++) o.kink=Math.max(o.kink,Math.abs(Math.atan(P[i][2])-Math.atan(P[i-1][2]))); }
          o.arcs+=T.dyeArcs(C,k).length; }); } return o; },[disc,par]);
    const n=`${disc}${par?' parallell':''}`; ok(r.miss===0,`${n}: ${r.lines} linjer tar alla portar`); ok(r.wrong===0&&(disc==='gs'||par||r.closed>50),`${n}: ${r.closed} stängda portar korsas åt pilens håll`);
    ok(r.near>.35,`${n}: närmast en käpp ${r.near.toFixed(2)} m`); ok(r.kink<.35,`${n}: rundade svängar, inga hörn (störst ${(r.kink*57.3).toFixed(1)}° på 20 cm)`); ok(r.arcs>0,`${n}: ${r.arcs} blå bågar`); }
  ok(!errs.length,'inga fel '+errs.slice(0,3).join(' | ')); await b.close(); process.exit(fail?1:0); })();

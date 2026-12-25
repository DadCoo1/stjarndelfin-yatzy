/* =====================================================================
   cards.js – kortspel: Vändtia, Finns i sjön och Hjärter
   Kort: id 0–51, färg = floor(id/13) (♠ ♥ ♦ ♣), valör = id%13 + 2 (2–14, ess = 14)
   Online: motståndarnas händer, högen och dolda kort plockas bort (redact).
   ===================================================================== */
'use strict';
(function(){
  const now=()=>Date.now();
  const isInt=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
  const S=['♠','♥','♦','♣'], SN=['spader','hjärter','ruter','klöver'];
  const rk=id=>id%13+2, su=id=>Math.floor(id/13)%4;
  const RN=r=>({11:'J',12:'Q',13:'K',14:'A'})[r]||String(r);
  const RNAME=r=>({2:'tvåor',3:'treor',4:'fyror',5:'femmor',6:'sexor',7:'sjuor',8:'åttor',9:'nior',10:'tior',11:'knektar',12:'damer',13:'kungar',14:'ess'})[r];
  const deck=()=>KIT.shuffle([...Array(52).keys()]);
  const okCards=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(x=>isInt(x,-1,51));
  const sortHand=h=>h.slice().sort((a,b)=>rk(a)-rk(b)||su(a)-su(b));
  const BOTS=['Blixt 🤖','Stjärna 🤖','Komet 🤖'];
  const st=document.createElement('style'); document.head.appendChild(st); const DVH=!!(window.CSS&&CSS.supports&&CSS.supports('height','1dvh')); const css=s=>{ st.textContent+=DVH?s:s.replace(/dvh/g,'vh'); };
  // ett kort: valör och färg i hörnen, prickar eller figur i mitten (kortlek.js). o.k = kortets identitet på bordet
  function card(id,o={}){
    const k=o.k===undefined?(id>=0?'c'+id:''):o.k, a=`${k?`data-k="${k}" `:''}${o.attr||''}`;
    if(id<0||id==null||o.down) return `<div class="pc back ${o.cls||''}" ${a}></div>`;
    const r=rk(id), s=su(id), ix=`<b${r===10?' class="t"':''}>${RN(r)}</b><i class="s${s}"></i>`;
    return `<div class="pc k${s}_${r} ${s===1||s===2?'red':''} ${o.cls||''}" ${a} role="img" aria-label="${SN[s]} ${RN(r)}">${ix}<em>${ix}</em></div>`;
  }
  BORD.card(id=>card(id,{k:''}));
  css(`.pc{--w:var(--cw,54px);width:var(--w);height:calc(var(--w)*1.42);border-radius:calc(var(--w)*.09);background-color:#fffefa;background-size:100% 100%;background-repeat:no-repeat;color:#1a2138;position:relative;flex:none;box-shadow:0 0 0 .6px rgba(30,30,60,.45),0 2px 5px rgba(0,0,0,.32);-webkit-user-select:none;user-select:none}
.pc.red{color:#c8142f}
.pc b{position:absolute;left:4%;top:3.5%;width:23%;text-align:center;font-size:calc(var(--w)*.3);font-weight:700;line-height:1;white-space:nowrap}.pc b.t{letter-spacing:-.09em;left:2.5%;font-size:calc(var(--w)*.256)}
.pc i{position:absolute;left:7%;top:26%;width:17%;height:12.6%;background-size:contain;background-position:center;background-repeat:no-repeat}
.pc em{position:absolute;top:0;right:0;bottom:0;left:0;transform:rotate(180deg);font-style:normal}.pc em b{font-size:calc(var(--w)*.2);left:2%;width:19%}.pc em b.t{font-size:calc(var(--w)*.18)}.pc em i{left:5.5%;top:18.5%;width:12%;height:9%}
.pc.back{box-shadow:0 0 0 .6px rgba(20,20,50,.5),0 2px 5px rgba(0,0,0,.32)}
:is(.mini,.vt-ups,.kb-fly.mi) .pc:not(.back){background-image:none}:is(.mini,.vt-ups,.kb-fly.mi) .pc:not(.back) em{display:none}:is(.mini,.vt-ups,.kb-fly.mi) .pc b{left:0;width:100%;top:7%;font-size:calc(var(--w)*.56)}:is(.mini,.vt-ups,.kb-fly.mi) .pc i{left:20%;width:60%;top:51%;height:42%}
.hand{display:flex;justify-content:center;align-items:flex-end;padding:20px 6px 8px;min-height:calc(min(88px,20vw,10.5vh)*1.42 + 30px);--cw:min(88px,20vw,10.5vh)}
.hand .pc{margin-left:calc(var(--cw)*var(--ov,-.45));transform-origin:50% 100%;transform:translateY(var(--y,0px)) rotate(var(--a,0deg));transition:transform .16s cubic-bezier(.3,.9,.4,1),filter .2s}.hand .pc:first-child{margin-left:0}
.hand .pc.can{cursor:pointer;touch-action:manipulation}.hand .pc.can:active{transform:translateY(calc(var(--y,0px) - 9px)) rotate(var(--a,0deg))}
.hand .pc.sel{transform:translateY(calc(var(--y,0px) - 17px)) rotate(var(--a,0deg));box-shadow:0 0 0 2.500px #f4c64e,0 8px 16px rgba(0,0,0,.42)}
.hand .pc.no{filter:brightness(.7) saturate(.8)}
.opps{display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin:4px 0}.opps .opp{flex:1 1 98px;max-width:210px}
.opp{position:relative;background:rgba(9,15,34,.5);border:1px solid var(--line);border-radius:14px;padding:6px 8px;min-width:96px;text-align:center;font-size:13.5px}
body.w-light .opp{background:rgba(255,255,255,.72)}
.opp.on{border-color:var(--gold);box-shadow:0 0 0 2px rgba(250,204,21,.35)}
.opp>b,.opp>small{white-space:nowrap}.opp small{opacity:.8;font-size:12px}
.opp .mini{display:flex;justify-content:center;margin:5px 0 1px;--cw:24px;min-height:34px}.opp .mini .pc{margin-left:-14px}.opp .mini .pc:first-child{margin-left:0}
.table{display:flex;justify-content:center;align-items:center;gap:14px;min-height:min(120px,16vh);margin:6px 0;--cw:min(88px,21vw,11vh)}
@media (max-height:700px){.opp .mini{--cw:19px;min-height:27px;margin:3px 0 0}.opp{padding:4px 6px;min-width:0;font-size:12.5px}.opp small{font-size:11px;line-height:1.25}.gsub{margin:2px 0 4px}}
.cbtns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px 0}
@media (min-height:780px){.kb .cbtns{min-height:46px}}
.cbtns button{padding:11px 16px;border-radius:14px;background:var(--glass2);border:1px solid var(--line);font-weight:700}
.cbtns button.pri{background:linear-gradient(135deg,#22c55e,#0ea5e9);border:0}
.cbtns button:disabled{opacity:.35}
#kbAir{position:fixed;top:0;left:0;width:0;height:0;z-index:20;pointer-events:none}#kbAir>i{position:absolute;top:0;left:0;width:100px;height:1px;visibility:hidden}
.kb-fly{position:absolute;top:0;left:0;will-change:transform}.kb-fly .pc{position:absolute;top:0;left:0;margin:0;box-shadow:0 0 0 .6px rgba(30,30,60,.45),0 9px 18px rgba(0,0,0,.38)}.kb-fly.q .pc{box-shadow:0 0 0 .6px rgba(20,20,50,.5),0 1px 2px rgba(0,0,0,.3)}
.kb-l,.kb-f{position:absolute;top:0;right:0;bottom:0;left:0}.kb-f.two{-webkit-transform-style:preserve-3d;transform-style:preserve-3d}.kb-f.two .pc{-webkit-backface-visibility:hidden;backface-visibility:hidden}.kb-f.two .pc.back{transform:rotateY(180deg)}
.kb-nt,.kb-nt *{transition:none!important}
.kb-say{position:absolute;left:50%;bottom:calc(100% - 12px);transform:translateX(-50%);z-index:6;background:#fffdf6;color:#1a2138;font-weight:600;font-size:14px;line-height:1.2;padding:7px 12px;border-radius:14px;box-shadow:0 5px 14px rgba(0,0,0,.4);width:max-content;max-width:190px;animation:kbsay .22s cubic-bezier(.3,1.4,.5,1)}
.kb-say::after{content:'';position:absolute;left:50%;top:100%;margin-left:-7px;border:7px solid transparent;border-top-color:#fffdf6;border-bottom:0}
.kb-say.dn{bottom:auto;top:31px}.kb-say.dn::after{top:auto;bottom:100%;border:7px solid transparent;border-bottom-color:#fffdf6;border-top:0}
@keyframes kbsay{from{transform:translateX(-50%) scale(.6);opacity:0}}
.kb-me{position:relative;text-align:center;font-size:14px;opacity:.92;margin:2px 0}`);
  // överlapp så att hela handen får plats i bredd
  const wideLow=()=>innerHeight<=520&&innerWidth>=640;   // liggande telefon: bordet till vänster, handen till höger
  const handOv=n=>{ if(n<=1) return -.3; const app=document.getElementById('app'), ls=wideLow(), aw=app&&app.clientWidth||innerWidth, W=Math.min((ls?aw/2-8:aw)-36,664), big=innerWidth>=700&&innerHeight>=900&&!document.body.classList.contains('desk'), w=Math.min(big?112:88,innerWidth*.2,innerHeight*(ls?.2:.105),Math.max(54,W/(1+(n-1)*.42))); return Math.max(-.8,Math.min(n<4?-.1:-.3,(W-w)/((n-1)*w)-1)).toFixed(3)+`;--cw:${w.toFixed(1)}px`; };
  // handen hålls som en liten solfjäder
  const fan=(i,n)=>{ if(n<2) return ''; const t=(i-(n-1)/2)/((n-1)/2), m=Math.min(4.5,n*.8); return `style="--a:${(t*m).toFixed(2)}deg;--y:${(t*t*Math.min(7,n*.9)).toFixed(1)}px"`; };
  const backs=(s,n,max=13)=>Array.from({length:Math.min(n,max)},(_,i)=>card(-1,{k:`b${s}_${i}`})).join('');
  const say=(D,s,cls='')=>D.$say&&D.$say.s===s?`<div class="kb-say ${cls}" data-m="say">${D.$say.t}</div>`:'';
  const clone1=(g,o)=>Object.assign(JSON.parse(JSON.stringify(g)),o);
  // en motspelares plats: namn, pratbubbla, kort på hand och det spelet lägger till
  const opp=(g,s,o={})=>`<div class="opp ${o.on?'on':''} ${o.cls||''}" data-m="o${s}" ${o.attr||''}><b>${isAI(s)?'🤖 ':''}${esc(bare(g.names[s]))}</b> <small>${o.info||''}</small>${o.fan===false?'':`<div class="mini" data-z="h${s}">${backs(s,g.hands[s].length,o.max||10)}</div>`}${o.html||''}${say(g,s,'dn')}</div>`;
  const nextIdx=(g,s)=>{ let c=s; do{ c=(c+1)%g.names.length; }while((g.out||[]).includes(c)&&c!==s); return c; };

  /* =================================================================
     1) VÄNDTIA – regler enligt Svenska Bridgeförbundets beskrivning
     • 2–8 spelare (två kortlekar från 6 spelare)
     • tre dolda bordskort, tre uppvända ovanpå, tre på hand
     • före start: byt handkort mot egna uppvända, lägg sedan handkort på
       valfri spelares uppvända kort med samma valör
     • den som har lägst kort (trea, 2 och 10 är specialkort) börjar
     • lika eller högre; flera av samma valör på en gång
     • 2 går på allt och börjar om, 10 bränner högen, fyra lika i rad bränner
     • efter bränning lägger samma spelare igen; fyll på till tre från talongen
     • kan man inte lägga: chansa från talongen eller ta upp högen
     • tom hand och talong: uppvända kort, sist de dolda (blint)
     ================================================================= */
  const VT={
    cp(r,pile){ if(r===2||r===10||!pile.length) return true; return r>=rk(pile[pile.length-1]); },
    zone(g,s){ return g.hands[s].length ? 'hand' : g.up[s].some(st=>st.length) ? 'up' : g.down[s].some(c=>c!==null) ? 'down' : null; },
    // kort som får spelas nu (hand eller uppvända), grupperade per valör
    groups(g,s){ const z=VT.zone(g,s); let src=[]; if(z==='hand') src=g.hands[s]; else if(z==='up') src=g.up[s].flat(); else return [];
      const by={}; for(const c of src) (by[rk(c)]=by[rk(c)]||[]).push(c);
      let gs=Object.entries(by).map(([r,cs])=>({r:+r,cs})).filter(x=>VT.cp(x.r,g.pile));
      if(g.first!=null) gs=gs.filter(x=>x.r===g.first);            // första draget: den lägsta valören
      return gs; },
    low(c){ const r=rk(c); return r===2||r===10 ? 99 : r; },          // 3 lägst, 2 och 10 räknas inte
    out(g,s){ return !g.hands[s].length && !g.up[s].some(st=>st.length) && !g.down[s].some(c=>c!==null); },
    refill(g,s){ while(g.hands[s].length<3 && g.deck.length) g.hands[s].push(g.deck.pop()); g.deckN=g.deck.length; },
    burnCheck(g){ const top=g.pile.slice(-4), r=g.pile.length?rk(g.pile[g.pile.length-1]):0; return r===10 || (top.length===4 && top.every(c=>rk(c)===rk(top[0]))); },
    allReady(g){ return g.ready.every((r,s)=>r||(g.out||[]).includes(s)); },
    startPlay(g){ g.phase='play'; let best=99, who=g.names.findIndex((_,s)=>!(g.out||[]).includes(s)); for(let s=0;s<g.names.length;s++){ if((g.out||[]).includes(s)) continue; for(const c of g.hands[s]){ const v=VT.low(c); if(v<best){ best=v; who=s; } } }
      g.cur=who; g.first = best<99 ? best : null; g.last={t:now(),type:'start',seat:who,rank:best<99?best:null}; }
  };
  const okIds=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(x=>isInt(x,-1,103));
  GINFO.vandtia={name:'Vändtia', icon:'🔟', ai:BOTS[0], bots:[...BOTS,'Nova 🤖','Luna 🤖','Orion 🤖','Vega 🤖'], max:8, desc:'Bli av med korten först · 2–8 spelare', grad:'linear-gradient(135deg,#dc2626,#7c3aed)'};
  KIND.vandtia={
    init(){ return {phase:'setup',hands:[],up:[],down:[],pile:[],deck:[],ready:[],burnt:0}; },
    start(g){ const n=g.names.length, ids=[...Array(n>5?104:52).keys()], d=KIT.shuffle(ids); g.hands=[]; g.up=[]; g.down=[];
      for(let s=0;s<n;s++){ g.down.push(d.splice(0,3)); g.up.push(d.splice(0,3).map(c=>[c])); g.hands.push(d.splice(0,3)); }
      g.deck=d; g.deckN=d.length; g.pile=[]; g.burnt=0; g.out=[]; g.phase='setup'; g.ready=g.names.map(()=>false); g.first=null; g.cur=0; },
    redact(g,seat){ g.hands=g.hands.map((h,s)=>s===seat?h:h.map(()=>-1)); g.down=g.down.map(h=>h.map(c=>c===null?null:-1)); g.deckN=g.deck.length; g.deck=[];
      if(g.last&&g.last.drew!=null&&g.last.seat!==seat&&!g.last.ok) delete g.last.drew; },
    valid(g){ const n=g.names.length; if(n<1||n>8) return false; if(g.started===false) return true;
      return n>=2 && (g.phase==='setup'||g.phase==='play') && Array.isArray(g.hands)&&g.hands.length===n&&g.hands.every(h=>okIds(h,104))
        && Array.isArray(g.up)&&g.up.length===n&&g.up.every(u=>Array.isArray(u)&&u.length===3&&u.every(st=>okIds(st,8)))
        && Array.isArray(g.down)&&g.down.length===n&&g.down.every(d=>Array.isArray(d)&&d.length===3&&d.every(c=>c===null||isInt(c,-1,103)))
        && okIds(g.pile,104) && okIds(g.deck,104) && Array.isArray(g.ready); },
    waitingFor(g){ if(g.phase==='setup'){ const me=meSeat(); if(g.ready[me]===false&&!(g.out||[]).includes(me)) return me; return g.ready.findIndex((r,s)=>!r&&!(g.out||[]).includes(s)); } return g.cur; },
    scoreOf(g,i){ const n=g.hands[i].length+g.up[i].flat().length+g.down[i].filter(c=>c!==null).length; return g.phase==='setup'?(g.ready[i]?'✅ klar':'🔄 byter'):`${n} kort`; },
    apply(g,a,seat){
      if(a.type==='resign'){ const ok=KIT.resign(g,seat); if(ok&&!g.over&&g.phase==='setup'&&VT.allReady(g)) VT.startPlay(g); return ok; }
      if(g.over||(g.out||[]).includes(seat)) return false;
      // ---------- förberedelse (alla samtidigt)
      if(g.phase==='setup'){
        if(g.ready[seat]) return false;
        if(a.type==='swap'){ if(!isInt(a.u,0,2)) return false; const h=g.hands[seat], st=g.up[seat][a.u]; if(!h.includes(a.c)||st.length!==1) return false;
          h[h.indexOf(a.c)]=st[0]; g.up[seat][a.u]=[a.c]; g.last={t:now(),type:'swap',seat}; return true; }
        if(a.type==='stack'){ if(!isInt(a.to,0,g.names.length-1)||!isInt(a.u,0,2)) return false; const h=g.hands[seat], st=g.up[a.to][a.u];
          if(!h.includes(a.c)||!st.length||rk(st[0])!==rk(a.c)) return false;
          h.splice(h.indexOf(a.c),1); st.push(a.c); VT.refill(g,seat); g.last={t:now(),type:'stack',seat,to:a.to,c:a.c}; return true; }
        if(a.type==='ready'){ g.ready[seat]=true; g.last={t:now(),type:'ready',seat}; if(VT.allReady(g)) VT.startPlay(g); return true; }
        return false; }
      // ---------- spelet
      if(seat!==g.cur) return false;
      const z=VT.zone(g,seat); let played=null;
      if(a.type==='take'){ if(!g.pile.length) return false; g.hands[seat].push(...g.pile); g.pile=[]; g.first=null; g.last={seat,t:now(),type:'take'}; g.cur=nextIdx(g,seat); return true; }
      if(a.type==='chance'){ if(!g.deck.length||VT.groups(g,seat).length||z==='down') return false;
        const c=g.deck.pop(); g.deckN=g.deck.length;
        if(VT.cp(rk(c),g.pile)){ g.pile.push(c); const burn=VT.burnCheck(g); if(burn){ g.burnt+=g.pile.length; g.pile=[]; } g.first=null; g.last={seat,t:now(),type:'chance',drew:c,ok:true,burn}; }
        else { g.hands[seat].push(...g.pile,c); g.pile=[]; g.first=null; g.last={seat,t:now(),type:'chance',drew:c,ok:false}; }
        g.cur=nextIdx(g,seat); return true; }
      if(a.type==='play'){ if(z!=='hand'&&z!=='up') return false;
        if(!Array.isArray(a.cards)||!a.cards.length||a.cards.length>8||new Set(a.cards).size!==a.cards.length) return false;
        const r=rk(a.cards[0]); if(!a.cards.every(c=>rk(c)===r)||!VT.cp(r,g.pile)) return false;
        if(g.first!=null && r!==g.first) return false;
        if(z==='hand'){ if(!a.cards.every(c=>g.hands[seat].includes(c))) return false; a.cards.forEach(c=>g.hands[seat].splice(g.hands[seat].indexOf(c),1)); }
        else { const all=g.up[seat].flat(); if(!a.cards.every(c=>all.includes(c))) return false; g.up[seat]=g.up[seat].map(st=>st.filter(c=>!a.cards.includes(c))); }
        g.pile.push(...a.cards); played=a.cards; }
      else if(a.type==='blind'){ if(z!=='down'||!isInt(a.i,0,2)||g.down[seat][a.i]===null) return false;
        const c=g.down[seat][a.i]; g.down[seat][a.i]=null;
        if(!VT.cp(rk(c),g.pile)){ g.hands[seat].push(...g.pile,c); g.pile=[]; g.first=null; g.last={seat,t:now(),type:'blindfail',c}; g.cur=nextIdx(g,seat); return true; }
        g.pile.push(c); played=[c]; }
      else return false;
      g.first=null; VT.refill(g,seat);
      const burn=VT.burnCheck(g);
      g.last={seat,t:now(),type:a.type,cards:played,burn};
      if(burn){ g.burnt+=g.pile.length; g.pile=[]; }
      if(VT.out(g,seat)){ g.over=true; g.winner=seat; return true; }
      if(!burn) g.cur=nextIdx(g,seat);
      return true; },
    aiSeat(g){ if(g.over) return null; if(g.phase==='setup'){ const i=g.ready.findIndex((r,s)=>!r&&isAI(s)&&!(g.out||[]).includes(s)); return i>=0?i:null; } return isAI(g.cur)?g.cur:null; },
    aiDelay(g){ return BORD.wait('vandtia',g.phase==='setup'?450:950); },
    ai(g,seat){ const lv=g.ai[seat];
      const str=c=>{ const r=rk(c); return r===10?20: r===2?19: r; };       // hur stark ett kort är
      if(g.phase==='setup'){ const h=g.hands[seat];
        if(lv!=='easy'){ // starka kort upp på bordet, svaga på hand
          for(let u=0;u<3;u++){ const st=g.up[seat][u]; if(st.length!==1) continue; const best=h.slice().sort((a,b)=>str(b)-str(a))[0]; if(best!=null&&str(best)>str(st[0])) return {type:'swap',c:best,u}; }
          // svaga kort på motståndarnas uppvända, starka på egna
          for(const c of h){ for(let s=0;s<g.names.length;s++){ if(s!==seat && str(c)<=7) for(let u=0;u<3;u++){ const st=g.up[s][u]; if(st.length&&rk(st[0])===rk(c)) return {type:'stack',c,to:s,u}; } }
            if(str(c)>=11) for(let u=0;u<3;u++){ const st=g.up[seat][u]; if(st.length&&rk(st[0])===rk(c)) return {type:'stack',c,to:seat,u}; } } }
        return {type:'ready'}; }
      const z=VT.zone(g,seat);
      if(z==='down'){ const free=[0,1,2].filter(i=>g.down[seat][i]!==null); return {type:'blind', i:free[rint(free.length)]}; }
      const gs=VT.groups(g,seat);
      if(!gs.length){ if(g.deck.length && (lv!=='easy' || Math.random()<.5)) return {type:'chance'}; return {type:'take'}; }
      if(lv==='easy'){ const p=gs[rint(gs.length)]; return {type:'play', cards:Math.random()<.5?p.cs:[p.cs[0]]}; }
      const normal=gs.filter(x=>x.r!==2&&x.r!==10).sort((a,b)=>a.r-b.r);
      let p = normal[0];
      if(lv==='hard'){ const nx=nextIdx(g,seat), left=g.hands[nx].length+g.up[nx].flat().length+g.down[nx].filter(c=>c!==null).length;
        if(left<=3 && normal.length) p=normal[normal.length-1];
        if(!p && g.pile.length>=6) p=gs.find(x=>x.r===10); }
      if(!p) p=gs.find(x=>x.r===2)||gs.find(x=>x.r===10)||gs[0];
      return {type:'play', cards:p.cs}; }
  };
  const tilt=c=>((c*47)%23)-11;   // varje kort ligger lite snett på sitt eget sätt i högen
  BORD.add('vandtia',{
    fresh:g=>!g.over&&g.phase==='setup'&&(!g.last||g.last.type!=='stack'&&g.last.type!=='swap')&&!g.ready[meSeat()], dealTime:g=>300+g.names.length*9*30+400,
    view(g,me){
      const sel=vtSel.get(), setup=g.phase==='setup', deckN=g.deckN??g.deck.length, n=g.names.length, act=!g.$mid&&!g.over&&canActG(me), prep=setup&&g.ready[me]===false&&act, pick=prep?vtPick.get():null, hc=pick!=null?rk(pick):null;
      const my=!setup&&act&&g.cur===me, z=VT.zone(g,me), groups=my?VT.groups(g,me):[], ok=new Set(groups.flatMap(x=>x.cs)), gold=t=>`<b style="color:var(--gold)">${t}</b>`;
      // en plats på bordet: dolt kort underst, uppvänt ovanpå
      const slot=(s,u,o)=>{ const st=g.up[s][u]||[], dn=g.down[s][u], top=st[st.length-1]; return `<div class="${o.cls}" data-m="t${s}_${u}" data-z="t${s}_${u}" data-box ${o.attr||''}>${dn!=null?card(-1,{k:`d${s}_${u}`,cls:o.dcls||'',attr:o.dattr||''}):'<div class="pc empty" data-m="e"></div>'}${top!=null?`<div class="vt-st" data-m="st">${card(top,{cls:o.ucls||'',attr:o.uattr||''})}</div>`:''}${st.length>1?`<b class="vt-n" data-m="n">×${st.length}</b>`:''}</div>`; };
      const compact=n>4&&!setup;
      const seats=`<div class="opps ${n>4?'many':n===2?'one':''}" data-m="opps">${g.names.map((_,s)=>{ if(s===me) return ''; const out=(g.out||[]).includes(s);
        const tb=compact?`<small class="vt-i">${g.up[s].map(st=>st.length?RN(rk(st[0]))+(st.length>1?'×'+st.length:''):'').filter(Boolean).join(' ')||'–'} · ${g.down[s].filter(c=>c!==null).length} dolda</small>`:`<div class="vt-ups">${[0,1,2].map(u=>{ const st=g.up[s][u], t=prep&&hc!=null&&st.length&&rk(st[0])===hc; return slot(s,u,{cls:`vt-mini ${t?'tgt':''}`,attr:t?`data-vt="stack" data-to="${s}" data-u="${u}"`:''}); }).join('')}</div>`;
        return opp(g,s,{on:setup?!g.ready[s]&&!g.$mid:!g.over&&!g.$mid&&g.cur===s,info:out?'gav upp':setup?(g.ready[s]?'klar':n>2?'byter':'byter kort'):`${g.hands[s].length} ${n>2?'kort':'på hand'}`,fan:n>4?false:undefined,max:12,html:tb,attr:n>4?`data-z="h${s}" data-box`:''}); }).join('')}</div>`;
      const top=g.pile.slice(-5), pile=`<div class="vt-pile ${g.$burn?'burn':''} ${g.$fail?'fail':''}" data-m="pile" data-z="pile" data-box><div class="pc empty" data-m="e"></div>${top.map((c,i)=>`<div class="vt-p" data-m="p${c}" style="--r:${tilt(c)}deg;--x:${((c*31)%9)-4}px;z-index:${i+1}">${card(c)}</div>`).join('')}${g.$burn?`<div class="vt-fire" data-m="fire">${Array.from({length:14},(_,i)=>`<i style="--x:${(i*37%90)-45}px;--d:${(i*53%40)/100}s;--s:${3+i*7%4}px"></i>`).join('')}</div>`:''}<small>${g.pile.length?`${g.pile.length} i högen`:g.burnt?'Bränd hög':'Tom hög'}</small></div>`;
      const deckH=`<div class="vt-deck" data-m="deck" data-z="deck" data-box style="--n:${Math.min(5,Math.ceil(deckN/8))}">${deckN?card(-1,{k:''}):'<div class="pc empty"></div>'}<small>${deckN} i talongen</small></div>`;
      const table=`<div class="vt-felt ${setup&&n>4?'sm':''}" data-m="felt">${deckH}${pile}</div>`;
      const mine=`<div class="vt-mine" data-m="mine">${[0,1,2].map(u=>{ const st=g.up[me][u]||[], can=prep&&hc!=null&&(st.length===1||st.length&&rk(st[0])===hc), upz=z==='up'&&my, blind=my&&z==='down';
        return slot(me,u,{cls:`vt-slot ${upz&&st.some(c=>sel.includes(c))?'selst':''}`,dcls:blind?'can':'',dattr:blind?`data-vt="blind" data-i="${u}"`:'',ucls:`upc ${can||upz&&ok.has(st[0])?'can':upz?'no':''}`,uattr:prep?`data-vt="mine" data-u="${u}"`:st.length?`data-vt="c" data-c="${st[0]}"`:''}); }).join('')}</div>`;
      const h=sortHand(g.hands[me]), hand=`<div class="hand" data-m="hand" data-z="h${me}" style="--ov:${handOv(h.length)}">${h.map((c,i)=>card(c,{cls:`${prep||my&&z==='hand'?(prep||ok.has(c)?'can':'no'):''} ${pick===c||sel.includes(c)?'sel':''}`,attr:`${setup?'data-vt="pick"':'data-vt="c"'} data-c="${c}" ${fan(i,h.length)}`})).join('')}</div>`;
      const canPlay=my&&sel.length&&(z==='hand'||z==='up'), canChance=my&&!groups.length&&deckN>0&&z!=='down';
      let sub; if(g.over&&!g.$mid) sub=''; else if(g.$txt) sub=g.$txt;
      else if(setup) sub=!prep?(g.ready[me]?'Väntar på att de andra blir klara…':'&nbsp;'):pick==null?gold('Förbered')+' – tryck på ett handkort':'<b>Byt</b> mot ett uppvänt – eller <b>lägg på</b> samma valör';
      else if(my) sub=gold('Din tur')+' – '+(z==='down'?'vänd ett av dina dolda kort':g.first!=null?`du har lägst kort, börja med ${RNAME(g.first)}`:groups.length?'välj kort av samma valör':deckN?'inget passar: chansa eller ta upp högen':'inget passar: ta upp högen');
      else sub=`${isAI(g.cur)?'🤖 ':''}<b>${esc(pname(g.cur))}</b> funderar…`;
      return seats+`<div class="gsub" data-m="sub">${sub||'&nbsp;'}</div>`+table+mine+`<div class="kb-me" data-m="me">${say(g,me)}</div>`+hand+(g.over&&!g.$mid?gOverHTML('Först av med alla kort!'):`<div class="cbtns" data-m="btn">${setup?(prep?'<button class="pri" data-vt="ready">Klar – börja spela</button>':''):`<button class="pri" data-vt="play" ${canPlay?'':'disabled'}>Lägg${sel.length>1?` ${sel.length} kort`:''}</button>${canChance?'<button data-vt="chance">🍀 Chansa</button>':''}<button data-vt="take" ${my&&g.pile.length?'':'disabled'}>Ta upp högen</button>`}</div>
        <div class="ghint" data-m="hint">${setup?'Lägg gärna starka kort (10, 2, ess) bland dina uppvända och svaga kort på motspelarnas.':'Lika eller högre · 2 går på allt och börjar om · 10 bränner högen · fyra lika i rad bränner · efter bränning lägger du igen.'} ${KIT.resignHTML()}</div>`); },
    steps(p,d,me){ const L=d.last||{}, s=L.seat, out=[], who=s===me?'Du':s>=0?`<b>${esc(bare(pname(s)))}</b>`:'', num=(r,k)=>k>1?`${['','','två','tre','fyra'][k]||k} ${RNAME(r)}`:RONE(r);
      if(L.type==='start'){ return [{s:clone1(d,{$mid:1,$txt:L.rank?`${who} har lägst kort och börjar`:`${who} börjar`}),hold:1500,fx:()=>KSND.turn()}]; }
      if(p.phase==='setup'||d.phase==='setup') return out;
      const burn=(cur)=>{ out.push({s:clone1(cur,{$burn:1,$say:null,$txt:`🔥 ${who} bränner högen!`}),hold:950,fx:()=>{ KSND.fire(); buzz(30); }}); };
      if(L.type==='play'||L.type==='blind'){ const cs=L.cards||[], fromHand=L.type==='play'&&p.hands[s].length>0, kept=fromHand?(s===me?p.hands[s].filter(c=>!cs.includes(c)):p.hands[s].slice(cs.length)):p.hands[s];
        const cur=clone1(d,{$mid:1,over:false,pile:p.pile.concat(cs),burnt:p.burnt,hands:d.hands.map((h,i)=>i===s?kept:h),deckN:p.deckN,cur:-1,$txt:`${who} lägger ${num(rk(cs[0]),cs.length)}`});
        out.push({s:cur,hold:L.burn?620:d.hands[s].length>kept.length?430:s===me?250:380}); if(L.burn) burn(cur); return out; }
      if(L.type==='chance'){ const c=L.drew, seen=c!=null&&c>=0, cur=clone1(p,{$mid:1,cur:-1,deckN:p.deckN-1,pile:seen?p.pile.concat(c):p.pile,$fail:L.ok||!seen?0:1,$say:{s,t:'Jag chansar!'},$txt:`${who} chansar…`});
        out.push({s:clone1(p,{$mid:1,cur:-1,$say:{s,t:'Jag chansar!'},$txt:`${who} chansar…`}),hold:650,fx:()=>KSND.turn()});
        if(seen) out.push({s:cur,hold:1000,fx:()=>{ setTimeout(()=>L.ok?KSND.good(3):KSND.low(),380); }}); if(L.burn) burn(cur);
        else if(!L.ok) out.push({s:clone1(d,{$mid:1,cur:-1,$txt:`Det gick inte – ${who==='Du'?'du':who} tar upp högen`}),hold:900,fx:()=>KSND.gather()}); else out.push({s:clone1(cur,{$say:null,$txt:`Det gick! 🍀`}),hold:500}); return out; }
      if(L.type==='blindfail'){ const cur=clone1(p,{$mid:1,cur:-1,pile:p.pile.concat(L.c),down:d.down,$fail:1,$txt:`${who} vände ${RONE(rk(L.c))} – den passar inte`}); out.push({s:cur,hold:1300,fx:()=>setTimeout(()=>KSND.low(),380)},{s:clone1(d,{$mid:1,cur:-1,$txt:`${who} tar upp högen`}),hold:800,fx:()=>KSND.gather()}); return out; }
      if(L.type==='take') out.push({s:clone1(d,{$mid:1,cur:-1,$txt:`${who} tar upp högen`}),hold:s===me?450:850,fx:()=>KSND.gather()});
      return out; },
    from(k,p,d,me){ if(!p) return 'deck'; const L=d.last||{}, c=k[0]==='c'?+k.slice(1):-1, s=L.seat;
      if(c>=0&&d.pile.includes(c)){ if((L.type==='chance')&&L.drew===c) return 'deck'; if(L.type==='blind'||L.type==='blindfail') for(let u=0;u<3;u++) if(p.down[s][u]!==null&&d.down[s][u]===null) return {k:`d${s}_${u}`,z:`t${s}_${u}`,alt:'h'+s};
        for(let u=0;u<3;u++) if(p.up[s][u].includes(c)) return {z:`t${s}_${u}`,alt:'h'+s,up:true}; return 'h'+s; }
      if(c>=0&&d.hands[me].includes(c)) return p.pile.includes(c)?{z:'pile',up:true}:c===L.drew||p.pile.length&&!d.pile.length&&(L.type==='take'||L.type==='blindfail')?'pile':'deck';
      if(c>=0) return L.type==='swap'||L.type==='stack'?'h'+s:null;
      if(k[0]==='b') return p.deckN>d.deckN&&d.hands[+k[1]].length>p.hands[+k[1]].length&&!(p.pile.length&&!d.pile.length)?'deck':null; return null; },
    to(k,p,d,me){ if(k[0]!=='c') return null; const c=+k.slice(1), L=d.last||{};
      if(p.pile.includes(c)&&!p.$burn&&!d.pile.length&&d.hands[L.seat]&&d.hands[L.seat].length>p.hands[L.seat].length) return L.seat===me?null:{z:'h'+L.seat};
      if(L.type==='swap'&&L.seat!==me) return 'h'+L.seat; return null; },
    delay(k,p,d,me){ if(!p){ const n=d.names.length; let s, r, i; if(k[0]==='d'){ s=+k[1]; r=0; i=+k.split('_')[1]; } else if(k[0]==='b'){ s=+k[1]; r=2; i=+k.split('_')[1]; } else { const c=+k.slice(1); s=d.up.findIndex(u=>u.some(st=>st.includes(c))); if(s>=0){ r=1; i=d.up[s].findIndex(st=>st.includes(c)); } else { s=me; r=2; i=sortHand(d.hands[me]).indexOf(c); } } return 250+((r*3+i)*n+(s-me+n-1)%n)*30; }
      const L=d.last||{}, c=+k.slice(1); if(k[0]==='c'&&L.cards&&d.pile.includes(c)) return Math.max(0,L.cards.indexOf(c))*90; if(k[0]==='c'&&d.hands[me].includes(c)&&p.pile.includes(c)) return p.pile.indexOf(c)%6*22; return 0; },
    land(k,p,d){ if(!p) KSND.tick(); else KSND.snap(k[0]==='c'&&d.pile.includes(+k.slice(1))?.6:.32); }
  });
  const vtSel={ ids:[], gid:null, get(){ if(this.gid!==G.id+':'+G.seq){ this.ids=[]; this.gid=G.id+':'+G.seq; } return this.ids; } };
  const vtPick={ c:null, gid:null, get(){ const k=G.id+':'+(G.hands[meSeat()]||[]).join(); if(this.gid!==k){ this.c=null; this.gid=k; } return this.c; } };
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-vt]'); if(!b||!G||G.kind!=='vandtia'||BORD.busy('vandtia')) return; const me=meSeat(); if(G.over||!canActG(me)) return;
    const a=b.dataset.vt;
    if(G.phase==='setup'){ if(G.ready[me]) return;
      if(a==='pick'){ const c=+b.dataset.c; vtPick.get(); vtPick.c = vtPick.c===c ? null : c; KSND.flip(.3); render(); return; }
      if(a==='ready'){ vtPick.c=null; doAct({type:'ready'}); return; }
      const c=vtPick.get(); if(c==null){ toast('Välj ett handkort först'); return; }
      if(a==='stack'){ doAct({type:'stack',c,to:+b.dataset.to,u:+b.dataset.u}); vtPick.c=null; return; }
      if(a==='mine'){ const u=+b.dataset.u, st=G.up[me][u]; if(st.length&&rk(st[0])===rk(c)) doAct({type:'stack',c,to:me,u}); else if(st.length===1) doAct({type:'swap',c,u}); else toast('Högar med flera kort kan inte bytas'); vtPick.c=null; return; }
      return; }
    if(G.cur!==me) return;
    const sel=vtSel.get(), z=VT.zone(G,me);
    if(a==='c'){ const c=+b.dataset.c; const src=z==='hand'?G.hands[me]:z==='up'?G.up[me].flat():[]; if(!src.includes(c)) return;
      // uppvända högar väljs hela på en gång
      const pick = z==='up' ? (G.up[me].find(st=>st.includes(c))||[c]) : [c];
      if(pick.every(x=>sel.includes(x))) pick.forEach(x=>sel.splice(sel.indexOf(x),1));
      else { if(sel.length && rk(sel[0])!==rk(c)) sel.length=0; if(!VT.cp(rk(c),G.pile)){ toast('Den passar inte – lägg lika eller högre'); return; } if(G.first!=null&&rk(c)!==G.first){ toast(`Börja med ${RNAME(G.first)}`); return; } pick.forEach(x=>{ if(!sel.includes(x)) sel.push(x); }); }
      KSND.flip(.3); render(); return; }
    if(a==='play'&&sel.length){ doAct({type:'play',cards:sel.slice()}); return; }
    if(a==='take'){ doAct({type:'take'}); return; }
    if(a==='chance'){ doAct({type:'chance'}); return; }
    if(a==='blind'&&z==='down'){ doAct({type:'blind',i:+b.dataset.i}); return; } });
  css(`.pc.empty{background:rgba(0,0,0,.12);border:1.5px dashed rgba(255,255,255,.28);box-shadow:none}
.vt-felt{position:relative;isolation:isolate;display:flex;justify-content:center;align-items:flex-start;gap:min(46px,10vw);width:min(310px,82vw);margin:14px auto 18px;padding:16px 10px 30px;border-radius:26px;--cw:min(88px,19vw,9.6vh)}
.vt-felt.sm{--cw:min(48px,6vh);padding:10px 10px 25px;width:min(230px,70vw)}.vt-felt.sm .vt-deck small,.vt-felt.sm .vt-pile>small{top:calc(100% + 4px);font-size:11px}
.vt-felt::before{content:'';position:absolute;top:-8px;right:-8px;bottom:-8px;left:-8px;z-index:-2;border-radius:33px;background:linear-gradient(170deg,#a8693a,#6d3c1c 45%,#8a5229 70%,#4e2a13);box-shadow:inset 0 1.5px 1px rgba(255,225,180,.55),inset 0 -2px 3px rgba(0,0,0,.45),0 9px 20px rgba(0,0,0,.45)}
.vt-felt::after{content:'';position:absolute;top:0;right:0;bottom:0;left:0;z-index:-1;border-radius:inherit;background:radial-gradient(ellipse at 50% 38%,rgba(255,255,255,.14),transparent 60%,rgba(25,0,6,.42)),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .34 -.07'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E"),#7c1f34;box-shadow:inset 0 0 0 1px rgba(0,0,0,.5),inset 0 4px 12px rgba(0,0,0,.5),inset 0 0 0 6px rgba(70,8,22,.45),inset 0 0 0 7.5px rgba(244,198,78,.5)}
.vt-deck,.vt-pile{position:relative;width:var(--cw);height:calc(var(--cw)*1.42)}.vt-deck small,.vt-pile>small{position:absolute;left:50%;top:calc(100% + 6px);transform:translateX(-50%);font-size:12px;color:#fff;opacity:.85;white-space:nowrap}
.vt-deck .pc.back{box-shadow:0 0 0 .6px rgba(20,20,50,.5),1px 1px 0 #f3efe2,calc(var(--n)*.7px) calc(var(--n)*.7px) 0 #d9d3c0,calc(var(--n)*1.200px) calc(var(--n)*1.200px) 0 #b9b19a,calc(var(--n)*1.600px) calc(var(--n)*1.900px) 8px rgba(0,0,0,.5)}
.vt-pile .pc.empty{position:absolute;top:0;left:0}.vt-p{position:absolute;top:0;left:0;transform:translate(var(--x),0) rotate(var(--r))}
.vt-pile.fail .vt-p:last-of-type .pc{animation:vtfail .45s ease-in-out .42s}@keyframes vtfail{20%,60%{transform:translateX(-7px) rotate(-3deg)}40%,80%{transform:translateX(7px) rotate(3deg)}}
.vt-pile.burn .vt-p .pc{animation:vtburn .85s ease-in both}@keyframes vtburn{0%{filter:none}25%{filter:brightness(1.5) sepia(.9) saturate(3) hue-rotate(-14deg);box-shadow:0 0 26px 6px rgba(255,140,30,.85)}100%{filter:brightness(.18) sepia(1) saturate(2);transform:scale(.5) rotate(9deg);opacity:0;box-shadow:0 0 30px 10px rgba(255,90,10,.2)}}
.vt-fire{position:absolute;left:50%;top:55%;z-index:9;pointer-events:none}.vt-fire i{position:absolute;width:var(--s);height:var(--s);border-radius:50%;background:#ffd166;box-shadow:0 0 8px 2px #ff8c2b;opacity:0;animation:vtember .75s ease-out var(--d) both}@keyframes vtember{0%{transform:translate(var(--x),20px);opacity:0}15%{opacity:1}100%{transform:translate(calc(var(--x)*1.500),-110px) scale(.3);opacity:0}}
.vt-mine{display:flex;justify-content:center;gap:20px;--cw:min(74px,17vw,8.8vh);margin:20px 0 2px}.vt-slot{position:relative;width:var(--cw);height:calc(var(--cw)*1.42)}.vt-slot>.pc.back,.vt-slot>.pc.empty{position:absolute;top:0;left:0}.vt-st{position:absolute;top:-10px;left:8px;z-index:1}
.vt-slot .pc{transition:transform .16s cubic-bezier(.3,.9,.4,1)}.vt-slot .pc.can{cursor:pointer;touch-action:manipulation;box-shadow:0 0 0 2.500px #f4c64e,0 3px 8px rgba(0,0,0,.4)}.vt-slot .pc.can:active,.vt-slot.selst .upc{transform:translateY(-11px)}.vt-slot .pc.no{filter:brightness(.7) saturate(.8)}
.vt-n{position:absolute;right:-12px;top:-16px;z-index:3;background:#7a1a30;color:#fff;font-size:12px;border-radius:999px;padding:1px 7px;box-shadow:0 0 0 1.5px #f4c64e,0 2px 4px rgba(0,0,0,.4)}
.vt-i{display:block}
.vt-ups{display:flex;gap:9px;justify-content:center;margin:5px 4px 2px 0;--cw:27px}.opps.one .opp{max-width:300px}.opps.one .vt-ups{--cw:38px;gap:14px}.opps.one .mini{--cw:28px;min-height:40px}.vt-mini{position:relative;width:var(--cw);height:calc(var(--cw)*1.42)}.vt-mini>.pc{position:absolute;top:0;left:0}.vt-mini .vt-st{top:-3px;left:4px}.vt-mini .vt-n{right:-11px;top:-8px;font-size:10.5px;padding:0 5px}
.vt-mini.tgt{cursor:pointer;z-index:2;animation:vttgt .6s ease-in-out infinite alternate}.vt-mini.tgt .vt-st .pc{box-shadow:0 0 0 2.500px #f4c64e,0 3px 8px rgba(0,0,0,.4)}@keyframes vttgt{to{transform:scale(1.12)}}
@media (max-height:700px){.vt-felt{padding:11px 10px 25px;margin:12px auto 15px}.opps.one .vt-ups{--cw:30px}.opps.one .mini{--cw:22px;min-height:31px}.vt-mine{margin-top:16px}}
@media (max-height:520px){.vt-ups,.opps.one .vt-ups{--cw:22px}.opp .mini,.opps.one .mini{--cw:17px;min-height:25px}.vt-felt{padding:9px 10px 24px}}`);
  GINFO.vandtia.menu=()=>KIT.menu('vandtia',{rules:'Alla får tre dolda kort, tre uppvända ovanpå och tre på hand. Före start får du byta handkort mot dina uppvända och lägga handkort på vems uppvända kort som helst med samma valör. Lägg lika eller högre – 2 går på allt, 10 bränner högen, fyra lika bränner. Kan du inte lägga chansar du från talongen eller tar upp högen. Först av med alla kort vinner! (Från 6 spelare används två kortlekar.)', bots:[1,7]});

  /* =================================================================
     2) FINNS I SJÖN
     ================================================================= */
  const RONE=r=>({2:'en tvåa',3:'en trea',4:'en fyra',5:'en femma',6:'en sexa',7:'en sjua',8:'en åtta',9:'en nia',10:'en tia',11:'en knekt',12:'en dam',13:'en kung',14:'ett ess'})[r];
  // näckrosor och vass vid sjökanten
  const LILY=(()=>{ const pad=(x,y,r,a)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M0 0L${r} ${-r*.22}A${r} ${r*.62} 0 1 1 ${r} ${r*.22}Z" fill="#2f8f57" stroke="#1f6b40" stroke-width="1"/>`, fl=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M0-7C3-4 3-1 0 1-3-1-3-4 0-7ZM-7-3C-3-4-1-2 0 1-4 2-6 0-7-3ZM7-3C3-4 1-2 0 1 4 2 6 0 7-3Z" fill="#fbd3e4" stroke="#e58fb4" stroke-width=".6"/><circle r="1.6" fill="#f8d24a"/></g>`, reed=(x,h,b)=>`<path d="M${x} 100Q${x+b*.3} ${100-h*.6} ${x+b} ${100-h}" fill="none" stroke="#2c7d4d" stroke-width="2.2" stroke-linecap="round"/>${h>34?`<path d="M${x+b} ${100-h}l${(b*.06).toFixed(1)} -11" stroke="#7a4a22" stroke-width="4.5" stroke-linecap="round"/>`:''}`;
    return `<svg class="fk-l1" data-m="l1" viewBox="0 0 90 100" aria-hidden="true">${reed(14,62,-4)}${reed(21,48,3)}${reed(9,40,-6)}${reed(28,30,6)}${reed(17,74,2)}</svg><svg class="fk-l2" data-m="l2" viewBox="0 0 90 60" aria-hidden="true">${pad(30,32,19,200)}${pad(62,24,14,-30)}${pad(58,46,11,120)}${fl(33,26)}</svg>`; })();
  GINFO.fisk={name:'Finns i sjön', icon:'🐟', ai:BOTS[0], bots:BOTS, max:4, desc:'Samla fyrtal · 2–4 spelare', grad:'linear-gradient(135deg,#0ea5e9,#14b8a6)'};
  const FK={ books(g,s){ const by={}; g.hands[s].forEach(c=>(by[rk(c)]=by[rk(c)]||[]).push(c)); let got=[];
      for(const r in by) if(by[r].length===4){ g.hands[s]=g.hands[s].filter(c=>rk(c)!==+r); g.books[s].push(+r); got.push(+r); } return got; },
    take(g,i){ const c=g.deck.splice(i,1)[0]; g.lake.splice(i,1); g.deckN=g.deck.length; return c; },
    spread(g){ const r=Math.random; g.lake=g.deck.map(()=>{ const a=r()*Math.PI*2, d=Math.sqrt(r()); return [Math.round(500+Math.cos(a)*d*400), Math.round(500+Math.sin(a)*d*330), Math.round(r()*180-90)]; }); },
    refill(g,s){ if(!g.hands[s].length && g.deck.length) g.hands[s].push(FK.take(g,Math.floor(Math.random()*g.deck.length))); g.deckN=g.deck.length; },
    canPlay(g,s){ return g.hands[s].length>0; },
    done(g){ return g.books.reduce((a,b)=>a+b.length,0)===13; },
    end(g){ g.over=true; g.fish=null; const b=g.books.map(x=>x.length), mx=Math.max(...b); g.winner=b.filter(x=>x===mx).length>1?-1:b.indexOf(mx); },
    after(g,seat,L,again){
      L.books=FK.books(g,seat);
      g.names.forEach((_,s2)=>{ if(!(g.out||[]).includes(s2)) FK.refill(g,s2); });   // den som blivit utan kort drar ett ur sjön direkt
      g.deckN=g.deck.length; g.last=L;
      if(FK.done(g)){ FK.end(g); return true; }
      if(again){ FK.refill(g,seat); if(g.hands[seat].length) return true; }
      const nx=FK.advance(g,seat); if(nx<0) FK.end(g); else g.cur=nx;
      return true; },
    advance(g,s){ let c=s; for(let k=0;k<g.names.length;k++){ c=(c+1)%g.names.length; if((g.out||[]).includes(c)) continue; FK.refill(g,c); if(g.hands[c].length) return c; } return -1; } };
  KIND.fisk={
    init(){ return {hands:[],books:[],deck:[],lake:[],asks:[],fish:null}; },
    start(g){ const d=deck(), n=g.names.length, k=n===2?7:5; g.hands=[]; for(let s=0;s<n;s++) g.hands.push(d.splice(0,k)); g.deck=d; g.deckN=d.length; FK.spread(g); g.fish=null; g.books=g.names.map(()=>[]); g.asks=[]; g.cur=g.starter%n; g.out=[];
      g.names.forEach((_,s)=>FK.books(g,s)); },
    redact(g,seat){ g.hands=g.hands.map((h,s)=>s===seat?h:h.map(()=>-1)); g.deckN=g.deck.length; g.deck=g.deck.map(()=>-1); if(g.last&&g.last.seat!==seat) delete g.last.drew; },
    valid(g){ const n=g.names.length; if(n<1||n>4) return false; if(g.started===false) return true;
      return n>=2 && Array.isArray(g.hands)&&g.hands.length===n&&g.hands.every(h=>okCards(h,52)) && okCards(g.deck,52) && Array.isArray(g.books)&&g.books.every(b=>Array.isArray(b)&&b.every(r=>isInt(r,2,14))) && Array.isArray(g.asks)&&g.asks.length<=80
        && (g.lake==null || Array.isArray(g.lake)&&g.lake.length<=52&&g.lake.every(p=>Array.isArray(p)&&p.length===3&&isInt(p[0],0,1000)&&isInt(p[1],0,1000)&&isInt(p[2],-90,90)))
        && (g.fish==null || (typeof g.fish==='object'&&isInt(g.fish.seat,0,n-1)&&isInt(g.fish.rank,2,14))); },
    waitingFor(g){ return g.cur; },
    scoreOf(g,i){ return `${g.books[i].length} fyrtal`; },
    apply(g,a,seat){
      if(a.type==='resign') return KIT.resign(g,seat);
      if(!Array.isArray(g.lake)||g.lake.length!==g.deck.length) FK.spread(g);   // äldre sparade partier
      if(a.type==='fish'){ if(g.over||!g.fish||g.fish.seat!==seat||seat!==g.cur||!isInt(a.i,0,g.deck.length-1)) return false;
        const rank=g.fish.rank, c=FK.take(g,a.i); g.fish=null; g.hands[seat].push(c);
        const L={...(g.last||{}), seat, t:now(), drew:c, fish:true, picked:true, lucky:rk(c)===rank}; delete L.books;
        return FK.after(g,seat,L,L.lucky); }
      if(g.over||g.fish||seat!==g.cur||a.type!=='ask'||!isInt(a.to,0,g.names.length-1)||a.to===seat||!isInt(a.rank,2,14)) return false;
      if(!g.hands[seat].some(c=>rk(c)===a.rank)||!g.hands[a.to].length||(g.out||[]).includes(a.to)) return false;
      const got=g.hands[a.to].filter(c=>rk(c)===a.rank);
      const L={seat,t:now(),to:a.to,rank:a.rank,got:got.length}; g.asks.push({a:seat,to:a.to,r:a.rank,got:got.length}); if(g.asks.length>80) g.asks.shift();
      let again=false;
      if(got.length){ g.hands[a.to]=g.hands[a.to].filter(c=>rk(c)!==a.rank); g.hands[seat].push(...got); again=true; }
      else if(g.deck.length){ L.fish=true; g.fish={seat, rank:a.rank}; g.last=L; return true; }   // nu väljer man ett kort i sjön
      else L.fish=true;
      return FK.after(g,seat,L,again); },
    aiSeat(g){ return !g.over&&isAI(g.cur)?g.cur:null; },
    aiDelay(g){ return BORD.wait('fisk',g.fish?750:900); },
    ai(g,seat){ if(g.fish){ return g.fish.seat===seat&&g.deck.length ? {type:'fish', i:rint(g.deck.length)} : null; }
      const lv=g.ai[seat], mine=[...new Set(g.hands[seat].map(rk))], opp=g.names.map((_,i)=>i).filter(i=>i!==seat&&g.hands[i].length&&!(g.out||[]).includes(i));
      if(!mine.length||!opp.length) return null;
      // vem har frågat efter vad (och inte blivit av med det sedan)?
      const knows = lv==='hard'?1: lv==='medium'?.6:.15; const hint=[];
      for(let k=g.asks.length-1;k>=0;k--){ const q=g.asks[k]; if(q.a===seat||!mine.includes(q.r)||!opp.includes(q.a)) continue;
        const later=g.asks.slice(k+1).some(x=>x.to===q.a&&x.r===q.r&&x.got) || g.books.some(b=>b.includes(q.r)); if(!later) hint.push(q); }
      if(hint.length && Math.random()<knows){ const q=hint[0]; return {type:'ask', to:q.a, rank:q.r}; }
      const cnt={}; g.hands[seat].forEach(c=>cnt[rk(c)]=(cnt[rk(c)]||0)+1);
      const r = lv==='easy' ? mine[rint(mine.length)] : mine.sort((a,b)=>cnt[b]-cnt[a])[0];
      return {type:'ask', to:opp[rint(opp.length)], rank:r}; }
  };
  const ids4=r=>[1,0,2,3].map(s=>s*13+r-2);     // de fyra korten av en valör
  const fkBook=(r,cls='')=>`<div class="fk-bk ${cls}" data-m="bk${r}" data-z="bk${r}" data-box><b>${RN(r)}</b>${[0,1,3,2].map(s=>`<i class="s${s}"></i>`).join('')}</div>`;
  const lk=p=>`l${p[0]}_${p[1]}`;
  BORD.add('fisk',{
    fresh:g=>!g.over&&!g.asks.length&&!g.fish, dealTime:g=>420+g.names.length*(g.names.length===2?7:5)*46+380,
    view(g,me){
      const my=!g.over&&!g.$mid&&g.cur===me&&canActG(me), sel=fkSel;
      if(sel.gid!==g.id) { sel.gid=g.id; sel.r=null; sel.to=null; }
      const mineR=[...new Set(g.hands[me].map(rk))]; if(!mineR.includes(sel.r)&&!g.$mid) sel.r=null;
      const targets=g.names.map((_,i)=>i).filter(i=>i!==me&&g.hands[i].length&&!(g.out||[]).includes(i)); if(!targets.includes(sel.to)&&!g.$mid) sel.to=targets.length===1?targets[0]:null;
      const fishing=!g.over&&g.fish&&g.fish.seat===g.cur, myFish=my&&fishing, many=targets.length>1, ask=my&&!fishing;
      const seats=`<div class="opps ${g.names.length===2?'one':''}" data-m="opps">${g.names.map((_,i)=>i===me?'':opp(g,i,{on:!g.over&&!g.$mid&&g.cur===i, info:`${g.hands[i].length} kort`, cls:`${ask&&many&&sel.r&&targets.includes(i)?'tgt':''} ${ask&&many&&sel.to===i?'pick':''}`, attr:ask&&many&&targets.includes(i)?`data-fk="to" data-to="${i}"`:'', html:`<div class="fk-books">${g.books[i].map(r=>fkBook(r)).join('')}</div>`})).join('')}</div>`;
      const show=g.$show?`<div class="fk-show" data-m="show">${ids4(g.$show.r).map((c,i)=>card(c,{attr:`style="--a:${(i-1.5)*9}deg;--y:${Math.abs(i-1.5)*4}px"`})).join('')}<strong>Fyrtal!</strong></div>`:'';
      const lake=`<div class="fk-lake ${myFish?'go':''}" data-m="lake"><div class="fk-w"></div><div class="fk-w b"></div><div class="fk-mid" data-z="lake" data-box></div>${LILY}${(g.lake||[]).map((p,i)=>`<div class="fk-lc" data-m="w${lk(p)}" style="left:${p[0]/10}%;top:${p[1]/10}%;--rot:${p[2]}deg" ${myFish?`data-fk="fish" data-i="${i}"`:''}>${card(-1,{k:lk(p)})}</div>`).join('')}${show}<small>${(g.lake||[]).length?`${g.lake.length} kort i sjön`:'Sjön är tom'}</small></div>`;
      const gold=t=>`<b style="color:var(--gold)">${t}</b>`; let sub;
      if(g.over) sub=''; else if(g.$txt) sub=g.$txt; else if(myFish) sub=gold('Finns i sjön!')+' Peka på ett kort i sjön'; else if(fishing) sub=`${isAI(g.cur)?'🤖 ':''}<b>${esc(pname(g.cur))}</b> fiskar i sjön…`; else if(my) sub=!sel.r?gold('Din tur')+' – välj ett kort du vill ha fler av':many&&sel.to==null?'Vem vill du fråga?':gold('Din tur')+` – fråga ${esc(bare(pname(sel.to)))}`;
      else sub=`${isAI(g.cur)?'🤖 ':''}<b>${esc(pname(g.cur))}</b> funderar…`;
      const h=sortHand(g.hands[me]), hand=`<div class="hand" data-m="hand" data-z="h${me}" style="--ov:${handOv(h.length)}">${h.map((c,i)=>card(c,{cls:`${ask?'can':''} ${sel.r===rk(c)&&(ask||g.$ask)?'sel':''} ${g.$new===c?'got':''}`,attr:`data-fk="r" data-r="${rk(c)}" ${fan(i,h.length)}`})).join('')}</div>`;
      const mine=`<div class="kb-me fk-me" data-m="me">${say(g,me)}${g.books[me].length?'':'<small>Dina fyrtal hamnar här</small>'}<div class="fk-books">${g.books[me].map(r=>fkBook(r)).join('')}</div></div>`;
      return seats+`<div class="gsub" data-m="sub">${sub||'&nbsp;'}</div>`+lake+mine+hand+(g.over&&!g.$mid?gOverHTML(g.books.map((b,i)=>`${esc(bare(g.names[i]))} ${b.length}`).join(' · ')):`<div class="cbtns" data-m="btn"><button class="pri" data-fk="ask" ${ask&&sel.r&&sel.to!=null?'':'disabled'}>${ask&&sel.r?`Har du några ${RNAME(sel.r)}?`:'Välj ett kort'}</button></div>
        <div class="ghint" data-m="hint">Fråga efter en valör du själv har. Får du kort fortsätter du, annars tar du ett kort ur sjön. Fyra lika blir ett fyrtal – flest fyrtal vinner. ${KIT.resignHTML()}</div>`); },
    steps(p,d,me){ const L=d.last||{}, out=[]; if(L.rank==null||L.type==='resign') return out;
      const s=L.seat, to=L.to, nm=i=>i===me?'Du':`<b>${esc(bare(pname(i)))}</b>`, whom=i=>i===me?'dig':`<b>${esc(bare(pname(i)))}</b>`, name=RNAME(L.rank), one=RONE(L.rank), books=(L.books||[]).filter(r=>!p.books[s].includes(r));
      const add=(hs,x)=>p.hands.map((h,i)=>i===s?h.concat(x):i===hs?h.filter((_,j)=>j<h.length):h);
      let cur;
      if(!L.picked){ // en fråga
        const ask=clone1(p,{$mid:1,$ask:s===me?1:0,$say:{s,t:`Har du några ${name}?`},$txt:s===me?`Du frågar ${whom(to)}…`:`${nm(s)} frågar ${whom(to)}…`});
        out.push({s:ask,hold:s===me?800:to===me?1250:1050,fx:()=>KSND.turn()});
        if(L.got){ const give=p.hands[to].filter(c=>rk(c)===L.rank), hands=p.hands.map((h,i)=>i===to?(h[0]>=0&&give.length?h.filter(c=>rk(c)!==L.rank):h.slice(L.got)):i===s?(s===me?h.concat(d.hands[me].concat(ids4(L.rank)).filter((c,k,a)=>rk(c)===L.rank&&!h.includes(c)&&a.indexOf(c)===k).slice(0,L.got)):h.concat(Array(L.got).fill(-1))):h);
          if(s===me&&books.includes(L.rank)) hands[me]=p.hands[me].concat(ids4(L.rank).filter(c=>!p.hands[me].includes(c)));
          cur=clone1(p,{hands,$mid:1,$say:{s:to,t:L.got===1?'Ja, varsågod!':`Ja, ${['','en','två','tre'][L.got]} stycken!`},$txt:`${nm(s)} får ${L.got===1?one:`${['','','två','tre'][L.got]} ${name}`} av ${whom(to)}`});
          out.push({s:cur,hold:950,air:s!==me&&to!==me?[{from:'h'+to,to:'h'+s,n:L.got}]:null,fx:()=>KSND.slide(.3)}); }
        else { cur=clone1(p,{$mid:1,$say:{s:to,t:'Finns i sjön!'},$txt:`${whom(to)==='dig'?'Du':nm(to)} har inga ${name}`}); out.push({s:cur,hold:s===me?700:1000,fx:()=>KSND.plop(.3)}); if(d.fish) return out; }
      } else { // ett kort ur sjön
        const n=p.hands[s].length, mineNew=L.drew>=0?L.drew:null;
        cur=clone1(p,{$mid:1,fish:null,lake:d.lake.length===p.lake.length-1?d.lake:p.lake.filter(x=>d.lake.some(y=>lk(y)===lk(x))||false),hands:p.hands.map((h,i)=>i===s?h.concat(s===me&&mineNew!=null?mineNew:-1):h),$new:s===me?mineNew:null,$from:1,
          $say:L.lucky?{s,t:s===me?`${one[0].toUpperCase()+one.slice(1)}!`:`Jag fick upp ${one}!`}:null,$txt:L.lucky?`${nm(s)} fick upp ${one} och får fortsätta! 🎣`:s===me&&mineNew!=null?`Du fick upp ${SN[su(mineNew)]} ${RN(rk(mineNew))}`:`${nm(s)} tog upp ett kort`});
        if(p.lake.length-d.lake.length>1){ const gone=p.lake.filter(x=>!d.lake.some(y=>lk(y)===lk(x))); cur.lake=p.lake.filter(x=>x!==gone[0]&&lk(x)!==lk(gone[0])); }
        out.push({s:cur,hold:L.lucky?1300:s===me?1050:700,fx:()=>{ KSND.plop(.5); if(L.lucky) KSND.good(2); }}); }
      for(const r of books){ // fyra lika visas upp och läggs vid spelarens plats
        const rest=cur.hands.map((h,i)=>i!==s?h:s===me?h.filter(c=>rk(c)!==r):h.slice(4)), bk=cur.books.map((b,i)=>i===s?b.concat(r):b);
        out.push({s:clone1(cur,{hands:rest,$say:null,$new:null,$show:{s,r},$txt:`${nm(s)} ${s===me?'har':'har'} fyra ${name===RNAME(r)?name:RNAME(r)}!`}),hold:1350,fx:()=>{ KSND.good(4); if(s===me) sparkles(16); }});
        cur=clone1(cur,{hands:rest,books:bk,$say:null,$new:null,$show:null,$txt:null}); }
      return out; },
    from(k,p,d,me){ if(!p) return 'lake'; const L=d.last||{}, gone=(p.lake||[]).find(x=>!(d.lake||[]).some(y=>lk(y)===lk(x)));
      if(k[0]==='c'){ const c=+k.slice(1); if(d.$show&&rk(c)===d.$show.r) return 'h'+d.$show.s; if(gone) return {k:lk(gone)}; const say=d.$say; if(say&&say.s!==me) return 'h'+say.s; return 'lake'; }
      if(k[0]==='b'&&gone) return +k[1]===fkWho(p,d)?{k:lk(gone)}:null; return null; },
    to(k,p,d,me){ if(k[0]!=='c') return null; const c=+k.slice(1); if(p.$show&&rk(c)===p.$show.r) return {z:'bk'+p.$show.r,up:true,fade:1,snd:()=>KSND.snap(.35)}; if(d.$say&&d.$say.s===me&&d.$txt) { const q=d.hands.findIndex((h,i)=>i!==me&&h.length>p.hands[i].length); if(q>=0) return {z:'h'+q}; } return null; },
    delay(k,p,d,me){ if(!p){ const s=k[0]==='b'?+k[1]:me, i=k[0]==='b'?+k.split('_')[1]:sortHand(d.hands[me]).indexOf(+k.slice(1)); return 250+(i*d.names.length+(s-me+d.names.length-1)%d.names.length)*46; }
      if(d.$show||p.$show) return ids4((d.$show||p.$show).r).indexOf(+k.slice(1))*70; return 0; },
    land(k,p){ p?KSND.snap(.4):KSND.tick(); }
  });
  const fkWho=(p,d)=>d.hands.findIndex((h,i)=>h.length>p.hands[i].length);
  const fkSel={gid:null,r:null,to:null};
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-fk]'); if(!b||!G||G.kind!=='fisk'||BORD.busy('fisk')) return; const me=meSeat(); if(G.over||G.cur!==me||!canActG(me)) return;
    const a=b.dataset.fk; if(a==='fish'){ if(G.fish&&G.fish.seat===me) doAct({type:'fish', i:+b.dataset.i}); return; }
    if(G.fish) return;
    if(a==='r'){ fkSel.r=+b.dataset.r; KSND.flip(.3); render(); return; } if(a==='to'){ fkSel.to=+b.dataset.to; KSND.flip(.3); render(); return; }
    if(a==='ask'&&fkSel.r&&fkSel.to!=null){ doAct({type:'ask',to:fkSel.to,rank:fkSel.r}); } });
  css(`.fk-books{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.opp .fk-books{margin-top:4px;min-height:0}
.fk-bk{width:27px;height:37px;border-radius:4px;background:#fffefa;color:#1a2138;box-shadow:0 0 0 .6px rgba(30,30,60,.45),1px 1px 0 #e9e4d4,2px 2px 0 #fffefa,2.500px 2.500px 0 #cfc8b4,2px 4px 6px rgba(0,0,0,.35);display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:1px 2px;animation:fkbk .35s ease-out .32s both}@keyframes fkbk{from{transform:scale(.7);opacity:0}}
.fk-bk b{width:100%;font-size:15px;line-height:17px;text-align:center}.fk-bk i{width:8px;height:8px;background-size:contain;background-repeat:no-repeat;background-position:center}
${[0,1,2,3].map(s=>`.fk-bk .s${s}{background-image:${KORT.suit(s)}}`).join('')}
.fk-me{min-height:40px;display:flex;flex-direction:column;align-items:center;justify-content:center}.fk-me small{opacity:.55;font-size:12.5px}
.opp.tgt{border-color:rgba(244,198,78,.75);cursor:pointer;animation:fktgt 1s ease-in-out infinite alternate}@keyframes fktgt{to{box-shadow:0 0 0 3px rgba(244,198,78,.35)}}.opp.pick{border-color:#f4c64e;box-shadow:0 0 0 2px #f4c64e;background:rgba(244,198,78,.22);animation:none}
.fk-lake{position:relative;isolation:isolate;height:min(290px,30vh);max-width:min(700px,74vh);margin:12px 14px 20px;border-radius:52% 48% 50% 50%/46% 50% 50% 54%;background:radial-gradient(ellipse at 44% 34%,#5cc4e6,#1f83b8 46%,#0f5488 78%,#0b4170);box-shadow:inset 0 7px 16px rgba(4,26,52,.6),inset 0 0 0 3px rgba(214,240,255,.18),0 0 0 7px #cdb583,0 0 0 9px #a98f5f,0 10px 22px 6px rgba(0,0,0,.35);--cw:min(46px,11vw,5.8vh)}@media (min-width:730px){.fk-lake{margin-left:auto;margin-right:auto}}
.fk-w{position:absolute;top:0;right:0;bottom:0;left:0;border-radius:inherit;overflow:hidden;opacity:.5}.fk-w::before{content:'';position:absolute;top:-30%;right:-30%;bottom:-30%;left:-30%;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='90'%3E%3Cg fill='none' stroke='%23e6f8ff' stroke-width='1.6' stroke-linecap='round' opacity='.55'%3E%3Cpath d='M10 18q12-6 24 0t24 0M96 34q10-5 20 0t20 0M34 58q14-7 28 0t28 0M128 76q9-5 18 0t18 0M4 80q8-4 16 0'/%3E%3C/g%3E%3C/svg%3E");animation:fkw 14s ease-in-out infinite alternate}.fk-w.b{opacity:.32}.fk-w.b::before{background-size:260px 130px;animation-duration:19s;animation-direction:alternate-reverse}@keyframes fkw{to{transform:translate(9%,5%)}}
.fk-l1,.fk-l2{position:absolute;pointer-events:none;z-index:2}.fk-l1{left:2%;bottom:5%;width:18%;filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))}.fk-l2{right:8%;top:11%;width:19%;filter:drop-shadow(0 2px 2px rgba(0,20,40,.4))}
.fk-lake.go{animation:fklake 1.2s ease-in-out infinite alternate}@keyframes fklake{to{box-shadow:inset 0 7px 16px rgba(4,26,52,.6),inset 0 0 0 3px rgba(214,240,255,.3),0 0 0 7px #cdb583,0 0 0 11px #f4c64e,0 10px 22px 6px rgba(0,0,0,.35)}}
.fk-lake>small{position:absolute;left:50%;bottom:-25px;transform:translateX(-50%);font-size:12.5px;opacity:.85;white-space:nowrap}
.fk-mid{position:absolute;left:50%;top:50%;width:var(--cw);height:calc(var(--cw)*1.42);margin:calc(var(--cw)*-.71) 0 0 calc(var(--cw)*-.5)}
.fk-lc{position:absolute;transform:translate(-50%,-50%) rotate(var(--rot));transition:transform .16s;z-index:1}
.fk-lc .pc{box-shadow:0 0 0 .6px rgba(10,20,50,.5),0 3px 5px rgba(2,22,48,.5)}
.fk-lake.go .fk-lc{cursor:pointer;z-index:3}.fk-lake.go .fk-lc:hover,.fk-lake.go .fk-lc:active{transform:translate(-50%,-50%) rotate(var(--rot)) scale(1.22);z-index:5}
.fk-show{position:absolute;left:0;right:0;top:50%;z-index:7;display:flex;justify-content:center;transform:translateY(-56%);--cw:min(76px,17vw,10vh)}.fk-show .pc{margin-left:calc(var(--cw)*-.34);transform:translateY(var(--y)) rotate(var(--a));transform-origin:50% 110%;box-shadow:0 0 0 .6px rgba(30,30,60,.45),0 9px 18px rgba(0,0,0,.45)}.fk-show .pc:first-child{margin-left:0}
.fk-show strong{position:absolute;left:50%;top:100%;transform:translate(-50%,-4px);font-size:24px;color:#ffe08a;text-shadow:0 2px 5px rgba(0,20,40,.8);animation:kbsay .3s cubic-bezier(.3,1.5,.5,1) .5s both}`);
  GINFO.fisk.menu=()=>KIT.menu('fisk',{rules:'Fråga en motspelare efter en valör du själv har, t.ex. ”Har du några åttor?”. Får du dem fortsätter du – annars säger de ”finns i sjön!” och du väljer ett kort ur sjön, där korten ligger utspridda med baksidan upp. Samla fyra lika – flest fyrtal vinner!', bots:[1,3]});

  /* =================================================================
     3) HJÄRTER – fyra spelare (tomma platser fylls med datorspelare)
     ================================================================= */
  const QS=10, C2=39, TARGET=50;     // spader dam, klöver 2
  const pts=c=>su(c)===1?1:c===QS?13:0;
  const PASSDIR=[1,3,2,0], PASSNAME=['till vänster','till höger','rakt över','– ingen byter den här rundan'];
  function hLegal(g,s){ const h=g.hands[s]; if(g.phase!=='play') return [];
    const first=g.tricksDone===0;
    if(!g.trick.length){ if(first) return h.includes(C2)?[C2]:[];
      const nonH=h.filter(c=>su(c)!==1); return g.broken||!nonH.length ? h.slice() : nonH; }
    const ls=su(g.trick[0].c), f=h.filter(c=>su(c)===ls); if(f.length) return f;
    if(first){ const safe=h.filter(c=>!pts(c)); if(safe.length) return safe; }
    return h.slice(); }
  function deal(g){ const d=deck(); g.hands=[0,1,2,3].map(s=>sortHand(d.slice(s*13,s*13+13))); g.trick=[]; g.taken=[0,0,0,0]; g.won=[0,0,0,0]; g.tricksDone=0; g.broken=false;
    g.phase = PASSDIR[g.round%4] ? 'pass' : 'play'; g.passes=[null,null,null,null]; if(g.phase==='play') g.cur=g.hands.findIndex(h=>h.includes(C2)); }
  GINFO.hjarter={name:'Hjärter', icon:'♥️', ai:BOTS[0], bots:BOTS, max:4, desc:'Undvik hjärter och spaderdam · 4 spelare', grad:'linear-gradient(135deg,#be123c,#1e293b)'};
  KIND.hjarter={
    init(){ return {hands:[],trick:[],taken:[0,0,0,0],scores:[0,0,0,0],round:0,phase:'pass',passes:[null,null,null,null],tricksDone:0,broken:false}; },
    start(g){ if(g.names.length<4){ const used=new Set(g.names); const add=BOTS.filter(b=>!used.has(b)); g.ai=g.ai||g.names.map(()=>false);
        while(g.names.length<4){ g.names.push(add.shift()||('Robot '+g.names.length+' 🤖')); g.ai.push('medium'); } }
      g.scores=[0,0,0,0]; g.hist=[]; g.round=0; deal(g); },
    redact(g,seat){ g.hands=g.hands.map((h,s)=>s===seat?h:h.map(()=>-1)); g.passes=g.passes.map((p,s)=>s===seat||!p?p:p.map(()=>-1)); if(Array.isArray(g.got)) g.got=g.got.map((x,s)=>s===seat?x:null); },
    valid(g){ const n=g.names.length; if(n<1||n>4) return false; if(g.started===false) return true;
      return n===4 && Array.isArray(g.hands)&&g.hands.length===4&&g.hands.every(h=>okCards(h,13)) && Array.isArray(g.trick)&&g.trick.length<=4&&g.trick.every(t=>t&&isInt(t.s,0,3)&&isInt(t.c,0,51))
        && Array.isArray(g.scores)&&g.scores.every(x=>Number.isInteger(x)) && (g.phase==='pass'||g.phase==='play')
        && (g.won==null||Array.isArray(g.won)&&g.won.length===4&&g.won.every(x=>isInt(x,0,13))) && (g.hist==null||Array.isArray(g.hist)&&g.hist.length<=60&&g.hist.every(r=>Array.isArray(r)&&r.length===4&&r.every(x=>isInt(x,0,26)))); },
    waitingFor(g){ if(g.phase==='pass'){ const me=meSeat(); if(g.passes[me]===null) return me; const i=g.passes.findIndex(p=>p===null); return i; } return g.cur; },
    scoreOf(g,i){ return `${g.scores[i]} p`; },
    apply(g,a,seat){
      if(a.type==='resign'){ if(g.over) return false; g.over=true; const others=[0,1,2,3].filter(s=>s!==seat), mn=Math.min(...others.map(s=>g.scores[s]));
        const w=others.filter(s=>g.scores[s]===mn); g.winner=w.length>1?-1:w[0]; g.last={seat,t:now(),type:'resign'}; return true; }
      if(g.over) return false;
      if(a.type==='pass'){ if(g.phase!=='pass'||g.passes[seat]!==null||!Array.isArray(a.cards)||a.cards.length!==3||new Set(a.cards).size!==3||!a.cards.every(c=>g.hands[seat].includes(c))) return false;
        g.passes[seat]=a.cards.slice(); g.last={seat,t:now(),type:'pass'};
        if(g.passes.every(p=>p)){ const dir=PASSDIR[g.round%4];
          for(let s=0;s<4;s++) g.hands[s]=g.hands[s].filter(c=>!g.passes[s].includes(c));
          for(let s=0;s<4;s++) g.hands[(s+dir)%4].push(...g.passes[s]);
          g.hands=g.hands.map(sortHand); g.got=g.passes.map((_,s)=>g.passes[(s-dir+4)%4]); g.passes=[null,null,null,null]; g.phase='play'; g.cur=g.hands.findIndex(h=>h.includes(C2)); g.last={t:now(),type:'passed'}; }
        return true; }
      if(a.type!=='card'||g.phase!=='play'||seat!==g.cur||!hLegal(g,seat).includes(a.c)) return false;
      g.hands[seat].splice(g.hands[seat].indexOf(a.c),1); g.trick.push({s:seat,c:a.c}); if(su(a.c)===1) g.broken=true; g.got=null;
      g.last={seat,t:now(),type:'card',c:a.c};
      if(g.trick.length<4){ g.cur=(seat+1)%4; return true; }
      const ls=su(g.trick[0].c); let w=g.trick[0]; for(const t of g.trick) if(su(t.c)===ls&&rk(t.c)>rk(w.c)) w=t;
      const p=g.trick.reduce((a,t)=>a+pts(t.c),0); g.taken[w.s]+=p; g.lastTrick={cards:g.trick.slice(),w:w.s,p}; if(g.won) g.won[w.s]++; g.trick=[]; g.tricksDone++; g.cur=w.s; g.last.trick=w.s;
      if(g.tricksDone===13){ const moon=g.taken.findIndex(x=>x===26);
        const got=g.taken.map((x,s)=>moon<0?x:s===moon?0:26); got.forEach((x,s)=>{ g.scores[s]+=x; }); (g.hist=g.hist||[]).push(got);
        g.lastRound={taken:g.taken.slice(),moon}; g.round++;
        if(Math.max(...g.scores)>=TARGET){ g.over=true; const mn=Math.min(...g.scores); g.winner=g.scores.filter(x=>x===mn).length>1?-1:g.scores.indexOf(mn); }
        else deal(g); }
      return true; },
    aiSeat(g){ if(g.over) return null; if(g.phase==='pass'){ const i=g.passes.findIndex((p,s)=>p===null&&isAI(s)); return i>=0?i:null; } return isAI(g.cur)?g.cur:null; },
    aiDelay(g){ return BORD.wait('hjarter',g.phase==='pass'?500:850); },
    ai(g,s){ const lv=g.ai[s], h=g.hands[s];
      if(g.phase==='pass'){ const v=c=>c===QS?100: c===QS+2?60: c===QS+1?55: su(c)===1?rk(c)+20: rk(c); return {type:'pass', cards:h.slice().sort((a,b)=>v(b)-v(a)).slice(0,3)}; }
      const L=hLegal(g,s); if(!L.length) return null; if(lv==='easy') return {type:'card', c:L[rint(L.length)]};
      if(!g.trick.length){ // spela ut lågt, helst inte hjärter; hard undviker att spela ut spader när damen är kvar
        const sorted=L.slice().sort((a,b)=>rk(a)-rk(b)); const safe=sorted.filter(c=>su(c)!==1 && !(lv==='hard'&&su(c)===0&&rk(c)>=12)); return {type:'card', c:(safe[0]??sorted[0])}; }
      const ls=su(g.trick[0].c), win=Math.max(...g.trick.filter(t=>su(t.c)===ls).map(t=>rk(t.c))), trickPts=g.trick.reduce((a,t)=>a+pts(t.c),0);
      const follow=L.filter(c=>su(c)===ls);
      if(follow.length){ const under=follow.filter(c=>rk(c)<win).sort((a,b)=>rk(b)-rk(a));
        if(under.length) return {type:'card', c:under[0]};
        if(g.trick.length===3 && !trickPts) return {type:'card', c:follow.sort((a,b)=>rk(b)-rk(a)).filter(c=>c!==QS)[0]??follow[0]};
        return {type:'card', c:follow.sort((a,b)=>rk(a)-rk(b))[0]}; }
      // kan inte följa: släng spader dam, höga hjärter, höga kort
      const v=c=>c===QS?100: su(c)===1?40+rk(c): rk(c); return {type:'card', c:L.slice().sort((a,b)=>v(b)-v(a))[0]}; }
  };
  const HO=[2,3,1,0], bySuit=h=>h.slice().sort((a,b)=>HO[su(a)]-HO[su(b)]||rk(a)-rk(b));   // klöver, ruter, spader, hjärter
  const seatPos=(s,me)=>['me','left','top','right'][(s-me+4)%4];
  const plus=g=>g.taken.map((x,s)=>x?`<em class="ht-pl" title="Poäng den här rundan">♥ ${x}</em>`:'');
  // protokollet: poängen runda för runda
  function scoreHTML(g,me,next){ const h=(g.hist||[]).slice(-7), off=(g.hist||[]).length-h.length, best=Math.min(...g.scores), moon=g.lastRound&&g.lastRound.moon>=0?g.lastRound.moon:-1;
    return `<div class="ht-score" data-m="score" ${next?'data-ht="next"':''}><h4>Protokoll</h4><table><tr><td></td>${g.names.map((n,i)=>`<th class="${i===me?'me':''}">${i===me&&!g.hot?'Du':esc(bare(n))}</th>`).join('')}</tr>
      ${h.map((r,k)=>`<tr class="${k===h.length-1?'nw':''}"><td>${off+k+1}</td>${r.map(x=>`<td>${x||'–'}</td>`).join('')}</tr>`).join('')}<tr class="sum"><td></td>${g.scores.map(x=>`<td class="${x===best?'b':''}">${x}</td>`).join('')}</tr></table>
      ${next&&moon>=0?`<p>🌙 ${moon===me?'Du':esc(bare(g.names[moon]))} tog alla poäng – de andra får 26!</p>`:''}${next?`<button class="pri" data-ht="next">${g.over?'Visa resultatet':'Dela ut nästa runda'}</button>`:'<button data-ht="paper">Stäng</button>'}</div>`; }
  let hPaper=null;
  BORD.add('hjarter',{
    fresh:g=>!g.over&&g.phase==='pass'&&g.round===0&&g.passes.every((p,i)=>!p||isAI(i)), dealTime:()=>1750,
    view(g,me){
      const my=!g.$mid&&canActG(me)&&!g.over, myTurn=my&&g.phase==='play'&&g.cur===me, L=new Set(myTurn?hLegal(g,me):[]), sel=hSel.get(), pass=g.phase==='pass', passed=s=>pass&&g.passes[s], got=(g.got&&g.got[me])||[];
      const wait=g.over||g.$mid?-1:pass?-2:g.cur, on=s=>wait===s||wait===-2&&!g.passes[s], pl=plus(g), won=g.won||[0,0,0,0];
      const pile=s=>`<div class="ht-w ${seatPos(s,me)}" data-z="w${s}" data-box data-m="w${s}">${won[s]?`<span style="--n:${Math.min(4,Math.ceil(won[s]/2))}"></span><small>${won[s]}</small>`:''}${g.$plus&&g.$plus.s===s?`<strong class="ht-up" data-m="up${g.$plus.t}">+${g.$plus.p}</strong>`:''}</div>`;
      const seat=k=>{ const s=(me+k)%4, n=g.hands[s].length-(passed(s)?3:0); return `<div class="ht-s ${seatPos(s,me)}" data-m="s${s}"><div class="ht-fan" data-z="h${s}">${backs(s,Math.max(0,n))}</div><div class="ht-n ${on(s)?'on':''}">${isAI(s)?'🤖 ':''}${esc(bare(g.names[s]))}<small>${g.scores[s]} p ${pl[s]}</small></div></div>`; };
      const packet=s=>{ if(!pass||!g.passes[s]) return `<div class="ht-pk ${seatPos(s,me)}" data-m="pk${s}" data-z="p${s}" data-box></div>`; return `<div class="ht-pk ${seatPos(s,me)}" data-m="pk${s}" data-z="p${s}" data-box>${[0,1,2].map(i=>{ const c=g.passes[s][i]; return s===me&&c>=0?card(c,{down:1}):card(-1,{k:`q${s}_${i}`}); }).join('')}</div>`; };
      const trick=g.trick.map(t=>`<div class="ht-c ${seatPos(t.s,me)} ${g.$win===t.s?'win':''}" data-m="t${t.s}">${card(t.c)}</div>`).join('');
      const tbl=`<div class="ht-table" data-m="table"><div class="ht-mid" data-z="mid" data-box data-m="mid"></div>${[1,2,3].map(seat).join('')}${[0,1,2,3].map(packet).join('')}${trick}${[0,1,2,3].map(pile).join('')}${g.$score?scoreHTML(g,me,true):hPaper===g.id&&(g.hist||[]).length?scoreHTML(g,me,false):''}</div>`;
      const passing=pass&&!g.passes[me]&&my, hd=bySuit(passed(me)?g.hands[me].filter(c=>!g.passes[me].includes(c)):g.hands[me]);
      const hand=`<div class="hand" data-m="hand" data-z="h${me}" style="--ov:${handOv(hd.length)}">${hd.map((c,i)=>card(c,{cls:`${passing||myTurn?(passing||L.has(c)?'can':'no'):''} ${sel.includes(c)?'sel':''} ${got.includes(c)?'got':''}`,attr:`data-ht="${c}" ${fan(i,hd.length)}`})).join('')}</div>`;
      const gold=t=>`<b style="color:var(--gold)">${t}</b>`; let sub;
      if(g.over) sub=''; else if(g.$score) sub='Rundan är slut'; else if(g.$win!=null) sub=`${g.$win===me?gold('Du'):`<b>${esc(bare(g.names[g.$win]))}</b>`} tar sticket`;
      else if(pass) sub=!g.passes[me]?`Välj tre kort att ge bort ${PASSNAME[g.round%4]}`:'Väntar på att de andra väljer kort…';
      else if(myTurn) sub=g.trick.length?gold('Din tur')+' – följ färg om du kan':g.tricksDone===0?gold('Din tur')+' – spela ut klöver 2':gold('Din tur')+' – spela ut';
      else sub=g.cur>=0?`${isAI(g.cur)?'🤖 ':''}<b>${esc(pname(g.cur))}</b> funderar…`:'&nbsp;';
      return `<div class="gsub" data-m="sub">${sub||'&nbsp;'}</div>${tbl}<div class="ht-me" data-m="me">Du: <b>${g.scores[me]} p</b> ${pl[me]} · runda ${g.round+1}${(g.hist||[]).length?` · <button class="of-link" data-ht="paper">📝 Protokoll</button>`:''}</div>${hand}`
        + (g.over&&!g.$mid? gOverHTML(`Lägst poäng vinner: ${g.scores.map((s,i)=>esc(bare(g.names[i]))+' '+s).join(' · ')}`) : `<div class="cbtns" data-m="btn">${passing?`<button class="pri" data-ht="pass" ${sel.length===3?'':'disabled'}>${sel.length===3?'Ge bort korten':`Välj ${3-sel.length} kort till`}</button>`:''}</div>
        <div class="ghint" data-m="hint">Varje hjärter = 1 poäng, spader dam = 13. Undvik dem! Tar någon alla får de andra 26. Lägst poäng när någon når ${TARGET} vinner. ${KIT.resignHTML()}</div>`); },
    steps(p,d,me){ const L=d.last||{}, out=[];
      if(L.type!=='card'||L.trick==null) return out;
      const hands=p.hands.map((h,s)=>s===L.seat?(h.includes(L.c)?h.filter(c=>c!==L.c):h.slice(1)):h), full=clone1(p,{hands,trick:d.lastTrick.cards,$mid:1,last:L,got:null}), w=L.trick, pp=d.lastTrick.p;
      out.push({s:full,hold:560},{s:clone1(full,{$win:w}),hold:pp?820:620,fx:()=>{ if(pp>=13) KSND.low(); }});
      const taken=p.taken.slice(), won=(p.won||[0,0,0,0]).slice(); taken[w]+=pp; won[w]++;
      const sum=pp?{s:w,p:pp,t:L.t}:null;
      if(d.round===p.round) out.push({s:clone1(d,{$plus:sum}),fin:1,fx:()=>KSND.gather()});
      else { const end=clone1(full,{trick:[],taken,won,hands:[[],[],[],[]],$plus:sum}); out.push({s:end,hold:900,fx:()=>KSND.gather()},{s:clone1(end,{$score:1,over:d.over,scores:d.scores,hist:d.hist,lastRound:d.lastRound}),hold:d.over?6000:12000,fx:()=>{ KSND.slide(.35); if(d.lastRound&&d.lastRound.moon>=0) KSND.good(5); }}); if(!d.over) out.push({s:d,hold:1750,fin:1,fx:()=>KSND.riffle()}); }
      return out; },
    from(k,p,d,me){ const deal=!p||p.round!==d.round, giver=s=>(s-PASSDIR[d.round%4]+4)%4, passed=p&&p.phase==='pass'&&d.phase==='play'&&!deal;
      if(k[0]==='q') return 'h'+k[1]; if(k[0]==='b') return deal?'mid':passed?'p'+giver(+k[1]):null;
      const c=+k.slice(1), t=d.trick.find(x=>x.c===c); if(t) return 'h'+t.s; return deal?'mid':passed?'p'+giver(me):null; },
    to(k,p,d){ if(k[0]!=='c'||!p.trick.length||d.trick.length) return null; const w=d.lastTrick&&d.last&&d.last.trick!=null?d.last.trick:p.$win; return w==null?null:{z:'w'+w,fade:1}; },
    delay(k,p,d,me){ const deal=!p||p.round!==d.round; if(deal){ const s=k[0]==='b'?+k[1]:me, i=k[0]==='b'?+k.split('_')[1]:bySuit(d.hands[me]).indexOf(+k.slice(1)); return 120+(i*4+(s-me+3)%4)*25; }
      return k[0]==='q'?+k.split('_')[1]*50:0; },
    land(k,p,d,me){ if(!p||p.round!==d.round) KSND.tick(); else if(d.trick.length){ KSND.snap(.55); if(+k.slice(1)===QS) KSND.low(); } else KSND.snap(.3); }
  });
  const hSel={ ids:[], gid:null, get(){ const k=G.id+':'+G.round+':'+G.phase; if(this.gid!==k){ this.ids=[]; this.gid=k; } return this.ids; } };
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-ht]'); if(!b||!G||G.kind!=='hjarter') return; const me=meSeat(); if(b.dataset.ht==='paper'){ hPaper=hPaper===G.id?null:G.id; KSND.slide(.25); render(); return; } if(G.over||!canActG(me)) return;
    const v=b.dataset.ht, sel=hSel.get(); if(v==='next'){ KSND.slide(.25); BORD.skip(); return; } if(v==='paper'||BORD.busy('hjarter')) return;
    if(v==='pass'){ if(sel.length===3) doAct({type:'pass',cards:sel.slice()}); return; }
    const c=+v; if(G.phase==='pass'){ if(G.passes[me]!==null) return; if(sel.includes(c)) sel.splice(sel.indexOf(c),1); else if(sel.length<3) sel.push(c); KSND.flip(.3); render(); return; }
    if(G.cur!==me) return; if(!hLegal(G,me).includes(c)){ toast(G.trick.length?'Du måste följa färg':'Det kortet får du inte spela ut än',1600); return; } doAct({type:'card',c}); });
  css(`.ht-table{position:relative;isolation:isolate;height:min(440px,46vh);max-width:560px;margin:16px 12px 8px;border-radius:min(120px,14vh);--cw:min(76px,17vw,8.6vh);--fw:min(27px,6.6vw,3.4vh);}
@media (min-width:590px){.ht-table{margin-left:auto;margin-right:auto}}
.ht-table::before{content:'';position:absolute;top:-11px;right:-11px;bottom:-11px;left:-11px;z-index:-2;border-radius:calc(min(120px,14vh) + 11px);background:linear-gradient(170deg,#a8693a,#6d3c1c 45%,#8a5229 70%,#4e2a13);box-shadow:inset 0 1.5px 1px rgba(255,225,180,.55),inset 0 -2px 3px rgba(0,0,0,.45),0 10px 24px rgba(0,0,0,.45)}
.ht-table::after{content:'';position:absolute;top:0;right:0;bottom:0;left:0;z-index:-1;border-radius:inherit;background:radial-gradient(ellipse at 50% 42%,rgba(255,255,255,.13),transparent 58%,rgba(0,20,8,.42)),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .34 -.07'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E"),#1c6b43;box-shadow:inset 0 0 0 1px rgba(0,0,0,.5),inset 0 4px 14px rgba(0,0,0,.55),inset 0 0 0 8px rgba(8,52,30,.5),inset 0 0 0 9.5px rgba(244,198,78,.5)}
.ht-mid{position:absolute;left:50%;top:52%;width:var(--cw);height:calc(var(--cw)*1.42);margin:calc(var(--cw)*-.71) 0 0 calc(var(--cw)*-.5)}
.ht-s,.ht-c,.ht-pk,.ht-w{position:absolute}.ht-s{z-index:1}.ht-c{z-index:2}
.ht-fan{display:flex;justify-content:center;--cw:var(--fw);height:calc(var(--fw)*1.42);min-width:var(--fw)}.ht-fan .pc{margin-left:calc(var(--fw)*-.68)}.ht-fan .pc:first-child{margin-left:0}
.ht-s.top{left:50%;top:-9px;transform:translateX(-50%)}.ht-s.top .ht-n{margin-top:4px}
.ht-s.left{left:0;top:50%}.ht-s.right{right:0;top:50%}
.ht-s.left .ht-fan,.ht-s.right .ht-fan{position:absolute;top:0;width:0;min-width:0}.ht-s.left .ht-fan{left:7px;transform:rotate(90deg)}.ht-s.right .ht-fan{right:7px;transform:rotate(-90deg)}
.ht-s.left .ht-n,.ht-s.right .ht-n{position:absolute;bottom:calc(var(--fw)*2.9 + 6px)}.ht-s.left .ht-n{left:-6px}.ht-s.right .ht-n{right:-6px}
.ht-c.me,.ht-pk.me{left:50%;bottom:6%;transform:translateX(-50%)}.ht-c.top,.ht-pk.top{left:50%;top:19.5%;transform:translateX(-50%)}
.ht-c.left,.ht-pk.left{left:15.5%;top:54%;transform:translateY(-50%) rotate(-5deg)}.ht-c.right,.ht-pk.right{right:15.5%;top:54%;transform:translateY(-50%) rotate(5deg)}
.ht-pk{width:calc(var(--cw)*.86);height:calc(var(--cw)*1.2);z-index:2}.ht-pk .pc{--w:calc(var(--cw)*.72);position:absolute;left:0;top:0}.ht-pk .pc:nth-child(2){left:9%;top:3%;transform:rotate(5deg)}.ht-pk .pc:nth-child(3){left:18%;top:6%;transform:rotate(10deg)}
.ht-c.win .pc{animation:htwin .5s ease-out both}@keyframes htwin{to{box-shadow:0 0 0 3px #f4c64e,0 0 22px rgba(244,198,78,.65)}}
.ht-n{position:relative;font-size:13px;font-weight:600;text-align:center;background:rgba(5,20,14,.72);color:#fff;padding:3px 9px;border-radius:10px;line-height:1.25;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.35)}.ht-n small{display:block;font-weight:400;font-size:12px;opacity:.95}
.ht-n.on{box-shadow:0 0 0 2px var(--gold),0 0 14px rgba(250,204,21,.45)}.ht-pl{font-style:normal;color:#ff9aa8;font-weight:600}
.ht-w{width:calc(var(--fw)*1.42);height:var(--fw);z-index:1}.ht-w span{position:absolute;top:0;right:0;bottom:0;left:0;border-radius:3px;background:var(--cardback) center/100% 100%;box-shadow:0 0 0 .6px rgba(0,0,0,.5),1px 1px 0 #f3efe2,calc(var(--n)*1px) calc(var(--n)*1px) 0 #d9d3c0,2px 4px 6px rgba(0,0,0,.4)}
.ht-w small{position:absolute;right:-7px;top:-7px;min-width:17px;height:17px;line-height:17px;border-radius:9px;background:#0b1f16;color:#fff;font-size:11px;text-align:center;padding:0 4px}
.ht-w.me{right:17%;bottom:7%}.ht-w.top{left:17%;top:8%}.ht-w.left{left:9%;bottom:13%}.ht-w.right{right:9%;top:13%;top:auto;bottom:29%;display:block}.ht-w.right{right:4%}
.ht-up{position:absolute;left:50%;top:-6px;color:#ff8c9d;font-size:24px;text-shadow:0 2px 4px rgba(0,0,0,.7);animation:htup 1.5s ease-out .35s both;pointer-events:none;white-space:nowrap}@keyframes htup{0%{transform:translate(-50%,8px) scale(.5);opacity:0}20%{transform:translate(-50%,-6px) scale(1.15);opacity:1}70%{opacity:1}100%{transform:translate(-50%,-34px);opacity:0}}
.ht-me{text-align:center;font-size:14.5px;opacity:.95;margin-top:16px}.ht-me .ht-pl{color:#fb7185}
.hand .pc.got{animation:htgot 2.6s ease-out .3s both}@keyframes htgot{0%,70%{box-shadow:0 0 0 2.500px #f4c64e,0 4px 10px rgba(0,0,0,.4)}}
.ht-score{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-.6deg);z-index:8;min-width:min(300px,82%);padding:12px 14px 14px;color:#243056;background:repeating-linear-gradient(#fffdf4 0 25px,#dfe6f2 25px 26px);border-radius:4px;box-shadow:0 14px 34px rgba(0,0,0,.5);text-align:center;animation:htpaper .3s cubic-bezier(.3,1.2,.5,1)}@keyframes htpaper{from{transform:translate(-50%,-30%) rotate(3deg);opacity:0}}
.ht-score h4{margin:0 0 4px;font-size:18px;line-height:26px}.ht-score table{border-collapse:collapse;margin:0 auto;font-size:15px}.ht-score td,.ht-score th{padding:0 9px;height:26px;border-left:1px solid #e7a9ab;font-weight:500;min-width:44px}.ht-score td:first-child{border-left:0;min-width:20px;opacity:.5;font-size:12px}
.ht-score th{font-size:13px;font-weight:600;max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ht-score th.me{color:#c8142f}.ht-score .nw td{font-weight:700}.ht-score .sum td{border-top:2px solid #243056;border-bottom:3px double #243056;font-weight:700}.ht-score .b{color:#137a47}.ht-score .sum td:first-child{border-bottom:0}
.ht-score p{margin:6px 0 0;font-size:14px}.ht-score button{margin-top:12px;padding:10px 18px;border-radius:12px;border:0;font-weight:700;background:#dfe6f2;color:#243056}.ht-score button.pri{background:linear-gradient(135deg,#16a34a,#0e8f6e);color:#fff}`);
  GINFO.hjarter.menu=()=>KIT.menu('hjarter',{rules:'Fyra spelare. Följ färg om du kan och försök slippa sticken med hjärter (1 poäng) och spader dam (13). Varje runda ger ni bort tre kort först. Lägst poäng när någon når 50 vinner. Online fylls tomma platser med datorspelare.', bots:[3,3]});

  css(`@media (max-height:520px) and (min-width:640px){body.ingame:is([data-game=hjarter],[data-game=fisk],[data-game=vandtia]) #app{max-width:860px}.kb{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:16px;align-content:start}.kb>*{grid-column:2}.kb>.opps{grid-column:1;grid-row:1/span 2}.kb>.fk-lake,.kb>.vt-felt{grid-column:1;grid-row:3/span 5;align-self:start}.kb>.ht-table{grid-column:1;grid-row:1/span 6}
.ht-table{height:calc(100vh - 96px);max-width:none;margin:12px 12px 6px;--cw:min(64px,16vh);--fw:min(25px,6.6vh)}.opps .opp{flex-basis:80px}.fk-lake{height:calc(100vh - 206px);max-width:none;margin:8px 14px 20px;--cw:min(40px,10vh)}.fk-show{--cw:min(64px,17vh)}
.vt-felt,.vt-felt.sm{--cw:min(70px,17vh);margin:12px auto}.vt-felt.sm{--cw:min(50px,11vh)}.vt-mine{--cw:min(58px,14.5vh);margin:12px 0 0}.kb .hand{padding-top:14px;min-height:calc(20vh*1.42 + 22px)}.kb .cbtns{min-height:0;margin:2px 0}.kb .cbtns button{padding:8px 14px}.fk-me{min-height:0}.fk-me>small{display:none}.ht-me{margin-top:4px}.kb .ghint{font-size:11.5px}}`);
  window.__cardsTest=(typeof DEV!=='undefined'&&DEV)?{hLegal,VT,FK,rk,su}:undefined;
})();

/* =====================================================================
   rackarberg.js – Rackarberg, ett fastighetsspel (2–6 spelare)
   Egen spelplan och egna kort. Första staden är Uppsala; fler städer
   läggs till som nya poster i THEMES (samma 40 rutor, egna namn,
   egen bild i mitten och egna kort).
   Regler: köp, auktion, hyra, hus och hotell (jämn utbyggnad),
   belåning, häktet, byteshandel och konkurs. Valbart: begränsat
   antal varv (rikast vinner) och husregler (pott på Fri parkering,
   dubbel lön på Start, utan auktion).
   ===================================================================== */
'use strict';
(function(){
  const KEY='rack';
  const isInt=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
  const kr=n=>Math.round(n).toLocaleString('sv-SE').replace(/ /g,' ')+' kr';
  const cl=o=>JSON.parse(JSON.stringify(o));

  /* ---------- städer ---------- */
  const GROUPS={brun:'#8b5a2b',ljbl:'#38bdf8',rosa:'#ec4899',oran:'#f97316',rod:'#dc2626',gul:'#eab308',gron:'#16a34a',mbl:'#1d4ed8'};
  const HC={brun:500,ljbl:500,rosa:1000,oran:1000,rod:1500,gul:1500,gron:2000,mbl:2000};
  const P=(n,s,g,price,rent)=>({t:'prop',n,s,g,price,rent});
  const STN=(n,s,ic)=>({t:'stn',n,s,ic,price:2000});
  const UT=(n,s,ic)=>({t:'util',n,s,ic,price:1500});
  const THEMES={
    uppsala:{
      name:'Uppsala', sub:'Domkyrkan · Slottet · Universitetet · Fyrisån',
      start:15000, salary:2000, bail:500, chName:'Chans', cmName:'Nationskassan',
      stnName:'Landmärke', stnFee:'Entré',
      sp:[
        {t:'go',n:'Start',s:['START']},
        P('Flogstavägen',['Flogsta-','vägen'],'brun',600,[20,100,300,900,1600,2500]),
        {t:'cm',n:'Nationskassan',s:['Nations-','kassan']},
        P('Råbyvägen',['Råby-','vägen'],'brun',600,[40,200,600,1800,3200,4500]),
        {t:'tax',n:'Inkomstskatt',s:['Inkomst-','skatt'],amt:2000},
        STN('Domkyrkan',['Dom-','kyrkan'],'dom'),
        P('Rackarbergsgatan',['Rackar-','bergsg.'],'ljbl',1000,[60,300,900,2700,4000,5500]),
        {t:'ch',n:'Chans',s:['Chans']},
        P('Luthagsesplanaden',['Luthags-','espl.'],'ljbl',1000,[60,300,900,2700,4000,5500]),
        P('Sysslomansgatan',['Sysslo-','mansg.'],'ljbl',1200,[80,400,1000,3000,4500,6000]),
        {t:'jail',n:'Häktet',s:['Häktet']},
        P('Svartbäcksgatan',['Svart-','bäcksg.'],'rosa',1400,[100,500,1500,4500,6250,7500]),
        UT('Elverket',['El-','verket'],'el'),
        P('Vaksalagatan',['Vaksala-','gatan'],'rosa',1400,[100,500,1500,4500,6250,7500]),
        P('Kungsgatan',['Kungs-','gatan'],'rosa',1600,[120,600,1800,5000,7000,9000]),
        STN('Uppsala slott',['Uppsala','slott'],'slott'),
        P('Dragarbrunnsgatan',['Dragar-','brunnsg.'],'oran',1800,[140,700,2000,5500,7500,9500]),
        {t:'cm',n:'Nationskassan',s:['Nations-','kassan']},
        P('Drottninggatan',['Drottning-','gatan'],'oran',1800,[140,700,2000,5500,7500,9500]),
        P('Stora torget',['Stora','torget'],'oran',2000,[160,800,2200,6000,8000,10000]),
        {t:'park',n:'Fri parkering',s:['Fri','parkering']},
        P('Västra Ågatan',['Västra','Ågatan'],'rod',2200,[180,900,2500,7000,8750,10500]),
        {t:'ch',n:'Chans',s:['Chans']},
        P('Östra Ågatan',['Östra','Ågatan'],'rod',2200,[180,900,2500,7000,8750,10500]),
        P('Fyristorg',['Fyris-','torg'],'rod',2400,[200,1000,3000,7500,9250,11000]),
        STN('Universitetshuset',['Universi-','tetshuset'],'uni'),
        P('S:t Olofsgatan',['S:t Olofs-','gatan'],'gul',2600,[220,1100,3300,8000,9750,11500]),
        P('Trädgårdsgatan',['Trädgårds-','gatan'],'gul',2600,[220,1100,3300,8000,9750,11500]),
        UT('Vattenverket',['Vatten-','verket'],'vatten'),
        P('Övre Slottsgatan',['Övre','Slottsg.'],'gul',2800,[240,1200,3600,8500,10250,12000]),
        {t:'gojail',n:'Gå till häktet',s:['Gå till','häktet']},
        P('Odinslund',['Odins-','lund'],'gron',3000,[260,1300,3900,9000,11000,12750]),
        P('Domkyrkoplan',['Domkyrko-','plan'],'gron',3000,[260,1300,3900,9000,11000,12750]),
        {t:'cm',n:'Nationskassan',s:['Nations-','kassan']},
        P('Akademigatan',['Akademi-','gatan'],'gron',3200,[280,1500,4500,10000,12000,14000]),
        STN('Fyrisån',['Fyris-','ån'],'fyris'),
        {t:'ch',n:'Chans',s:['Chans']},
        P('Sankt Eriks torg',['S:t Eriks','torg'],'mbl',3500,[350,1750,5000,11000,13000,15000]),
        {t:'tax',n:'Lyxskatt',s:['Lyx-','skatt'],amt:1000},
        P('Gamla torget',['Gamla','torget'],'mbl',4000,[500,2000,6000,14000,17000,20000])
      ],
      ch:[
        {t:'Gå till Start. Lyft 2 000 kr.', a:'to', v:0},
        {t:'Du har ärvt en flygel och flyttar till {39}.', a:'to', v:39},
        {t:'Fika på Fyristorg. Passerar du Start får du lönen.', a:'to', v:24},
        {t:'Gå till Svartbäcksgatan. Passerar du Start får du lönen.', a:'to', v:11},
        {t:'Gå till närmaste landmärke. Är det ägt betalar du dubbel entré.', a:'near', k:'stn'},
        {t:'Guidad tur! Gå till närmaste landmärke. Är det ägt betalar du dubbel entré.', a:'near', k:'stn'},
        {t:'Gå till närmaste verk. Är det ägt betalar du 10 gånger tärningarna × 10 kr.', a:'near', k:'util'},
        {t:'Banken delar ut vinst. Få 500 kr.', a:'money', v:500},
        {t:'Frikort från häktet. Spara kortet tills du behöver det.', a:'free'},
        {t:'Du cyklade fel vid Resecentrum. Gå tillbaka tre steg.', a:'back', v:3},
        {t:'Du parkerade cykeln mitt på Stora torget. Gå direkt till häktet, utan att passera Start.', a:'jail'},
        {t:'Dags att renovera! Betala 250 kr per hus och 1 000 kr per hotell.', a:'rep', h:250, o:1000},
        {t:'Du cyklade utan lyse på Kungsgatan. Böter 150 kr.', a:'money', v:-150},
        {t:'Kvällskonsert i Domkyrkan. Gå dit. Passerar du Start får du lönen.', a:'to', v:5},
        {t:'Du har valts till kurator på nationen. Betala 500 kr till varje spelare.', a:'each', v:500},
        {t:'Din fond har vuxit. Få 1 500 kr.', a:'money', v:1500}
      ],
      cm:[
        {t:'Gå till Start. Lyft 2 000 kr.', a:'to', v:0},
        {t:'Fel på banken till din fördel. Få 2 000 kr.', a:'money', v:2000},
        {t:'Tandläkarbesök. Betala 500 kr.', a:'money', v:-500},
        {t:'Du sålde gammal kurslitteratur. Få 500 kr.', a:'money', v:500},
        {t:'Frikort från häktet. Spara kortet tills du behöver det.', a:'free'},
        {t:'Gasquen spårade ur. Gå direkt till häktet, utan att passera Start.', a:'jail'},
        {t:'Valborg i Ekonomikumparken: alla bjuder dig. Få 100 kr av varje spelare.', a:'from', v:100},
        {t:'Semesterersättningen kom. Få 1 000 kr.', a:'money', v:1000},
        {t:'Skatteåterbäring. Få 200 kr.', a:'money', v:200},
        {t:'Det är din födelsedag! Få 100 kr av varje spelare.', a:'from', v:100},
        {t:'Försäkringen betalar ut. Få 1 000 kr.', a:'money', v:1000},
        {t:'Räkning från vårdcentralen. Betala 1 000 kr.', a:'money', v:-1000},
        {t:'Terminsavgift till nationen. Betala 500 kr.', a:'money', v:-500},
        {t:'Du hjälpte en doktorand med statistiken. Få 250 kr.', a:'money', v:250},
        {t:'Gatuarbeten utanför dina hus. Betala 400 kr per hus och 1 150 kr per hotell.', a:'rep', h:400, o:1150},
        {t:'Tvåa i forsränningen på Fyrisån. Få 100 kr.', a:'money', v:100}
      ]
    }
  };
  const THEME_ORDER=['uppsala'];
  const TOK=[{e:'🎓',c:'#e11d48',n:'Röd'},{e:'🚲',c:'#2563eb',n:'Blå'},{e:'🐬',c:'#0d9488',n:'Turkos'},{e:'🦉',c:'#b45309',n:'Bärnsten'},{e:'⛵',c:'#16a34a',n:'Grön'},{e:'🔔',c:'#9333ea',n:'Lila'}];
  // vald pjäs per plats (g.tk); äldre partier utan g.tk använder platsens nummer
  const NOTOK={e:'❔',c:'#64748b',n:'Ingen'};
  const tokIdx=(g,s)=>!g||!Array.isArray(g.tk) ? s : (isInt(g.tk[s],0,TOK.length-1) ? g.tk[s] : -1);
  const tokOf=(g,s)=>{ const k=tokIdx(g,s); return k>=0&&TOK[k] ? TOK[k] : NOTOK; };
  const TOKNAME=['Studentmössan','Cykeln','Delfinen','Ugglan','Segelbåten','Klockan'];
  const BOTS=['Blixt 🤖','Pixel 🤖','Nova 🤖','Robban 🤖','Komet 🤖'];
  const HOUSES=32, HOTELS=12;

  const TH=g=>THEMES[g.theme]||THEMES.uppsala;
  const CUSTOM=[39,37];                 // rutorna som spelstartaren kan döpa: dyraste och näst dyraste gatan
  const cleanName=v=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,22);
  function splitName(n){ if(n.length<=9) return [n]; const sp=[...n.matchAll(/ /g)].map(m=>m.index); if(sp.length){ const mid=n.length/2, k=sp.reduce((a,b)=>Math.abs(b-mid)<Math.abs(a-mid)?b:a); return [n.slice(0,k),n.slice(k+1)]; } const k=Math.ceil(n.length/2); return [n.slice(0,k)+'-',n.slice(k)]; }
  let spCache={key:null,arr:null};
  function SP(g){ const base=TH(g).sp; if(!g||!g.cn) return base; const key=(g.theme||'')+'|'+(g.cn[39]||'')+'|'+(g.cn[37]||''); if(spCache.key===key) return spCache.arr;
    const arr=base.map((s,i)=>{ const n=CUSTOM.includes(i)&&g.cn[i]?cleanName(g.cn[i]):''; return n?Object.assign({},s,{n,s:splitName(n)}):s; }); spCache={key,arr}; return arr; }
  const cardText=(g,c)=>c.t.replace(/\{(\d+)\}/g,(m,i)=>SP(g)[+i]?SP(g)[+i].n:'');
  const OWNABLE=t=>t==='prop'||t==='stn'||t==='util';
  const grpIdx=(g,grp)=>SP(g).map((s,i)=>s.g===grp?i:-1).filter(i=>i>=0);
  const ofType=(g,t)=>SP(g).map((s,i)=>s.t===t?i:-1).filter(i=>i>=0);
  const active=g=>g.names.map((_,i)=>i).filter(i=>!g.out[i]);
  const ownsAll=(g,s,grp)=>grpIdx(g,grp).every(i=>g.own[i]===s);
  const housesUsed=g=>g.hs.reduce((a,h)=>a+(h>0&&h<5?h:0),0);
  const hotelsUsed=g=>g.hs.filter(h=>h===5).length;
  const mortVal=(g,i)=>SP(g)[i].price/2;
  const unmortCost=(g,i)=>Math.round(SP(g)[i].price/2*1.1/10)*10;
  const hcOf=(g,i)=>HC[SP(g)[i].g]||0;

  /* ---------- inställningar ---------- */
  const DEF_OPTS={theme:'uppsala', rounds:0, pot:false, dbl:false, noauc:false};
  function readOpts(){ try{ return Object.assign({},DEF_OPTS,JSON.parse(lsGet('rb_opts'))||{}); }catch(e){ return Object.assign({},DEF_OPTS); } }
  function saveOpts(o){ lsSet('rb_opts',JSON.stringify(o)); }
  function readNames(){ try{ const o=JSON.parse(lsGet('rb_names'))||{}; return {39:cleanName(o[39]),37:cleanName(o[37])}; }catch(e){ return {39:'',37:''}; } }
  const houseRules=o=>!!(o&&(o.pot||o.dbl||o.noauc));

  /* ---------- logg ---------- */
  function log(g,m){ g.log.unshift(m); if(g.log.length>14) g.log.length=14; }
  const nm=(g,s)=>bare(g.names[s]);

  /* ---------- pengar ---------- */
  // to: spelare (≥0), -1 = banken, -2 = banken (eller potten med husregeln)
  function credit(g,to,amt){ if(to>=0) g.cash[to]+=amt; else if(to===-2 && g.opts.pot) g.pot+=amt; }
  function liquid(g,s){ let v=g.cash[s]; SP(g).forEach((sp,i)=>{ if(g.own[i]!==s) return; if(g.hs[i]) v+=g.hs[i]*hcOf(g,i)/2; if(!g.mort[i]) v+=mortVal(g,i); }); return v; }
  function worth(g,s){ let v=g.cash[s]; SP(g).forEach((sp,i)=>{ if(g.own[i]!==s) return; v+=g.mort[i]?sp.price/2:sp.price; v+=g.hs[i]*hcOf(g,i); }); return v; }
  // betala en eller flera; räcker inte kontanterna blir det skuld eller konkurs
  function pay(g,s,pays){
    const tot=pays.reduce((a,p)=>a+p[1],0); if(tot<=0) return true;
    if(g.cash[s]>=tot){ g.cash[s]-=tot; pays.forEach(([to,a])=>credit(g,to,a)); return true; }
    if(liquid(g,s)>=tot){ g.debt={s, pays}; g.ph='debt'; return false; }
    const cr = pays.length===1 && pays[0][0]>=0 ? pays[0][0] : -1;
    bankrupt(g,s,cr); return false;
  }
  function bankrupt(g,s,cr){
    if(g.out[s]) return;
    log(g, cr>=0 ? `💥 ${nm(g,s)} gick i konkurs – ${nm(g,cr)} tar över allt` : `💥 ${nm(g,s)} gick i konkurs`);
    // husen säljs tillbaka till banken för halva priset
    let cash=Math.max(0,g.cash[s]);
    SP(g).forEach((sp,i)=>{ if(g.own[i]!==s) return; cash+=g.hs[i]*hcOf(g,i)/2; g.hs[i]=0;
      if(cr>=0){ g.own[i]=cr; } else { g.own[i]=-1; g.mort[i]=0; } });
    if(cr>=0){ g.cash[cr]+=cash; g.jc[cr]=g.jc[cr].concat(g.jc[s]).slice(0,2); }
    g.jc[s].forEach(d=>{ if(cr<0){ g.jfree[d]=-1; } else g.jfree[d]=cr; });
    g.jc[s]=[]; g.cash[s]=0; g.out[s]=true; g.jail[s]=-1;
    if(g.debt && g.debt.s===s) g.debt=null;
    if(g.trade && (g.trade.from===s||g.trade.to===s)) g.trade=null;
    if(g.auc){ g.auc.live=g.auc.live.filter(x=>x!==s); if(g.auc.by===s){ g.auc.by=-1; g.auc.bid=0; } }
    const left=active(g);
    if(left.length<=1){ g.over=true; g.winner=left.length?left[0]:-1; g.ph='over'; return; }
    if(g.cur===s){ g.again=false; if(g.ph==='auction') endAuction(g); g.ph='end'; nextPlayer(g); }
    else if(g.ph==='auction') aucAdvance(g);
  }

  /* ---------- förflyttning ---------- */
  function salary(g,s,exact){ const sal=TH(g).salary*(exact&&g.opts.dbl?2:1); g.cash[s]+=sal; log(g,`💸 ${nm(g,s)} passerade Start och fick ${kr(sal)}`); }
  function moveSteps(g,s,n){ const from=g.pos[s], to=(from+n)%40; g.pos[s]=to; g.mv={s,from,to,n,t:Date.now()+Math.random()};
    if(from+n>=40) salary(g,s,to===0); return to; }
  function moveTo(g,s,to){ const from=g.pos[s], n=(to-from+40)%40; return moveSteps(g,s,n||40); }
  function goJail(g,s){ const from=g.pos[s]; g.pos[s]=10; g.jail[s]=0; g.again=false; g.dbl=0; g.mv={s,from,to:10,jump:1,t:Date.now()+Math.random()}; log(g,`🚔 ${nm(g,s)} åkte till häktet`); }

  /* ---------- hyra ---------- */
  function rentOf(g,i,sum,ctx){
    const sp=SP(g)[i], o=g.own[i]; if(o<0||g.mort[i]) return 0;
    if(sp.t==='prop'){ if(g.hs[i]) return sp.rent[g.hs[i]]; return sp.rent[0]*(ownsAll(g,o,sp.g)?2:1); }
    if(sp.t==='stn'){ const n=ofType(g,'stn').filter(k=>g.own[k]===o).length; return [250,500,1000,2000][n-1]*(ctx&&ctx.dbl?2:1); }
    if(sp.t==='util'){ const n=ofType(g,'util').filter(k=>g.own[k]===o).length; return sum*((ctx&&ctx.ten)||n===2?100:40); }
    return 0;
  }

  /* ---------- landa på en ruta ---------- */
  function land(g,s,ctx){
    const i=g.pos[s], sp=SP(g)[i], sum=g.roll?g.roll.d[0]+g.roll.d[1]:7;
    if(OWNABLE(sp.t)){
      const o=g.own[i];
      if(o<0){ g.ph='buy'; return; }
      if(o===s){ return; }
      if(g.mort[i]){ log(g,`🏚️ ${sp.n} är belånad – ingen hyra`); return; }
      const r=rentOf(g,i,sum,ctx);
      log(g,`🏠 ${nm(g,s)} betalade ${kr(r)} i ${sp.t==='stn'?'entré':'hyra'} till ${nm(g,o)}`);
      pay(g,s,[[o,r]]); return;
    }
    if(sp.t==='tax'){ log(g,`🧾 ${nm(g,s)} betalade ${sp.n.toLowerCase()} ${kr(sp.amt)}`); pay(g,s,[[-2,sp.amt]]); return; }
    if(sp.t==='gojail'){ goJail(g,s); return; }
    if(sp.t==='park'){ if(g.opts.pot && g.pot>0){ log(g,`🅿️ ${nm(g,s)} tog potten: ${kr(g.pot)}`); g.cash[s]+=g.pot; g.pot=0; } return; }
    if(sp.t==='go'){ return; }
    if(sp.t==='ch'||sp.t==='cm'){ drawCard(g,s,sp.t); return; }
  }
  function drawCard(g,s,deck){
    const D=g.decks[deck]; if(!D.length) return;
    const k=D.shift(), c=TH(g)[deck][k];
    if(c.a==='free'){ g.jfree[deck]=s; g.jc[s].push(deck); } else D.push(k);
    // kortet dras men vänds och används först när spelaren trycker (fas 'card')
    g.card={deck,k,s,t:Date.now()+Math.random(),open:false}; g.ph='card';
    log(g,`${deck==='ch'?'❓':'🛡️'} ${nm(g,s)} drog ett ${deck==='ch'?'chanskort':'kort från '+TH(g).cmName}`);
  }
  function useCard(g){
    const C=g.card, s=C.s, deck=C.deck, c=TH(g)[deck][C.k];
    log(g,`${deck==='ch'?'❓':'🛡️'} ${nm(g,s)}: ${cardText(g,c)}`);
    C.done=true; g.ph='x';
    switch(c.a){
      case 'money': if(c.v>0) g.cash[s]+=c.v; else pay(g,s,[[-2,-c.v]]); break;
      case 'to': moveTo(g,s,c.v); land(g,s); break;
      case 'back': { const from=g.pos[s], to=(from-c.v+40)%40; g.pos[s]=to; g.mv={s,from,to,n:-c.v,t:Date.now()+Math.random()}; land(g,s); break; }
      case 'jail': goJail(g,s); break;
      case 'each': { const o=active(g).filter(x=>x!==s); pay(g,s,o.map(x=>[x,c.v])); break; }
      case 'from': active(g).filter(x=>x!==s).forEach(x=>{ const a=Math.min(c.v,Math.max(0,g.cash[x])); g.cash[x]-=a; g.cash[s]+=a; }); break;
      case 'rep': { let h=0,o=0; g.own.forEach((ow,i)=>{ if(ow!==s) return; if(g.hs[i]===5) o++; else h+=g.hs[i]; }); const amt=h*c.h+o*c.o; if(amt) pay(g,s,[[-2,amt]]); break; }
      case 'near': { const list=ofType(g,c.k), p=g.pos[s]; const to=list.find(i=>i>p) ?? list[0]; moveTo(g,s,to); land(g,s, c.k==='stn'?{dbl:1}:{ten:1}); break; }
    }
  }

  /* ---------- turen ---------- */
  function cont(g){ if(g.over||['buy','auction','debt','card'].includes(g.ph)) return; g.ph = (g.again && g.jail[g.cur]<0) ? 'roll' : 'end'; }
  function nextPlayer(g){
    const n=g.names.length; let s=g.cur;
    for(let k=1;k<=n;k++){ const c=(g.cur+k)%n; if(!g.out[c]){ s=c; break; } }
    if(s<=g.cur) g.round++;
    g.cur=s; g.ph='roll'; g.again=false; g.dbl=0; g.card=null;
    if(g.opts.rounds && g.round>g.opts.rounds) finishByWorth(g);
  }
  function finishByWorth(g){
    const a=active(g), w=a.map(s=>worth(g,s)), mx=Math.max(...w);
    g.over=true; g.ph='over'; g.winner = w.filter(v=>v===mx).length>1 ? -1 : a[w.indexOf(mx)];
    log(g,`🏁 ${g.opts.rounds} varv är spelade – ${g.winner>=0?`${nm(g,g.winner)} är rikast`:'oavgjort'}`);
  }
  function rollDice(g){ const d=[1+rint(6),1+rint(6)]; g.roll={d,t:Date.now()+Math.random(),s:g.cur}; return d; }

  /* ---------- auktion ---------- */
  function startAuction(g,i){
    const a=active(g), st=a.indexOf(g.cur); const order=a.slice(st).concat(a.slice(0,st));
    g.auc={sp:i, bid:0, by:-1, live:order, i:0}; g.ph='auction';
    log(g,`🔨 Auktion på ${SP(g)[i].n}`);
  }
  function aucAdvance(g){
    const A=g.auc; if(!A) return;
    if(!A.live.length || (A.live.length===1 && A.by===A.live[0])){ endAuction(g); return; }
    A.i=A.i % A.live.length;
    if(A.live[A.i]===A.by){ A.i=(A.i+1)%A.live.length; }
  }
  function endAuction(g){
    const A=g.auc; g.auc=null; g.ph='x';
    if(A && A.by>=0 && !g.out[A.by]){ g.cash[A.by]-=A.bid; g.own[A.sp]=A.by; log(g,`🔨 ${nm(g,A.by)} vann auktionen på ${SP(g)[A.sp].n} för ${kr(A.bid)}`); }
    else if(A) log(g,`🔨 Ingen köpte ${SP(g)[A.sp].n}`);
    cont(g);
  }

  /* ---------- bygga och belåna ---------- */
  function canBuild(g,s,i){
    const sp=SP(g)[i]; if(sp.t!=='prop'||g.own[i]!==s||!ownsAll(g,s,sp.g)) return false;
    const G2=grpIdx(g,sp.g); if(G2.some(k=>g.mort[k])) return false;
    const h=g.hs[i]; if(h>=5) return false; if(h>Math.min(...G2.map(k=>g.hs[k]))) return false;
    if(g.cash[s]<hcOf(g,i)) return false;
    if(h===4) return hotelsUsed(g)<HOTELS; return housesUsed(g)<HOUSES;
  }
  function canSell(g,s,i){ const sp=SP(g)[i]; if(sp.t!=='prop'||g.own[i]!==s||!g.hs[i]) return false; const G2=grpIdx(g,sp.g); return g.hs[i]>=Math.max(...G2.map(k=>g.hs[k])); }
  function canMort(g,s,i){ const sp=SP(g)[i]; if(!OWNABLE(sp.t)||g.own[i]!==s||g.mort[i]) return false; return sp.t!=='prop' || grpIdx(g,sp.g).every(k=>!g.hs[k]); }
  const canUnmort=(g,s,i)=>g.own[i]===s && !!g.mort[i] && g.cash[s]>=unmortCost(g,i);
  const tradeable=(g,s,i)=>g.own[i]===s && OWNABLE(SP(g)[i].t) && (SP(g)[i].t!=='prop' || grpIdx(g,SP(g)[i].g).every(k=>!g.hs[k]));

  /* ---------- kontroll av byte ---------- */
  function okSide(g,s,x){
    if(!x||typeof x!=='object'||!Array.isArray(x.p)||x.p.length>28||!isInt(x.c,0,1e7)||!isInt(x.j,0,2)) return false;
    if(new Set(x.p).size!==x.p.length||!x.p.every(i=>isInt(i,0,39)&&tradeable(g,s,i))) return false;
    return x.c<=g.cash[s] && x.j<=g.jc[s].length;
  }
  function moveJC(g,from,to,n){ for(let k=0;k<n;k++){ const d=g.jc[from].shift(); if(d){ g.jc[to].push(d); g.jfree[d]=to; } } }

  /* ---------- regelmotorn ---------- */
  function nextPicker(g){
    const n=g.names.length; for(let k=1;k<=n;k++){ const s=(g.cur+k)%n; if(!g.out[s]&&g.tk[s]<0){ g.cur=s; return; } }
    // alla har valt: spelet börjar med den som skulle börja
    g.ph='roll'; let c=(g.starter||0)%n; while(g.out[c]) c=(c+1)%n; g.cur=c; log(g,`🎲 ${nm(g,c)} börjar!`);
  }
  function apply(g,a,seat){
    if(g.over) return false;
    const T=TH(g), sp=SP(g);
    if(g.ph==='tok'){
      if(a.type==='quit'){ if(!isInt(seat,0,g.names.length-1)||g.out[seat]) return false; g.out[seat]=true; log(g,`🏳️ ${nm(g,seat)} gav upp`); if(g.out.filter(x=>!x).length<=1){ g.over=true; g.winner=g.out.findIndex(x=>!x); g.ph='over'; return true; } if(g.cur===seat) nextPicker(g); return true; }
      if(a.type!=='tok'||seat!==g.cur||!isInt(a.t,0,TOK.length-1)||g.tk.includes(a.t)) return false;
      g.tk[seat]=a.t; log(g,`${TOK[a.t].e} ${nm(g,seat)} valde ${TOKNAME[a.t].toLowerCase()}`); g.last={t:Date.now(),seat,type:'tok'}; nextPicker(g); return true;
    }
    if(a.type==='quit'){ if(!isInt(seat,0,g.names.length-1)||g.out[seat]) return false; log(g,`🏳️ ${nm(g,seat)} gav upp`); bankrupt(g,seat,-1); return true; }
    // byteshandel
    if(a.type==='accept'||a.type==='reject'){
      const t=g.trade; if(!t||seat!==t.to) return false;
      g.trade=null;
      if(a.type==='reject'){ log(g,`🤝 ${nm(g,seat)} tackade nej till bytet`); return true; }
      if(!okSide(g,t.from,t.give)||!okSide(g,t.to,t.get)){ log(g,'🤝 Bytet gick inte längre att göra'); return true; }
      t.give.p.forEach(i=>g.own[i]=t.to); t.get.p.forEach(i=>g.own[i]=t.from);
      g.cash[t.from]+=t.get.c-t.give.c; g.cash[t.to]+=t.give.c-t.get.c;
      moveJC(g,t.from,t.to,t.give.j); moveJC(g,t.to,t.from,t.get.j);
      log(g,`🤝 ${nm(g,t.from)} och ${nm(g,t.to)} gjorde ett byte`); g.lastTrade={t:Date.now()+Math.random()}; return true;
    }
    if(a.type==='cancel'){ if(!g.trade||seat!==g.trade.from) return false; g.trade=null; return true; }
    if(g.trade) return false;
    // auktion
    if(g.ph==='auction'){
      const A=g.auc; if(!A||seat!==A.live[A.i]) return false;
      if(a.type==='bid'){ if(!isInt(a.amt,A.bid+10,1e7)||a.amt>g.cash[seat]) return false; A.bid=a.amt; A.by=seat; A.i=(A.i+1)%A.live.length; aucAdvance(g); return true; }
      if(a.type==='apass'){ A.live.splice(A.i,1); if(A.live.length) A.i=A.i%A.live.length; aucAdvance(g); return true; }
      return false;
    }
    // skuld
    if(g.ph==='debt'){
      const D=g.debt; if(!D||seat!==D.s) return false;
      if(a.type==='sell'||a.type==='mort') return manage(g,a,seat);
      if(a.type==='paydebt'){ const tot=D.pays.reduce((x,p)=>x+p[1],0); if(g.cash[seat]<tot) return false; g.cash[seat]-=tot; D.pays.forEach(([to,amt])=>credit(g,to,amt)); g.debt=null; g.ph='x'; cont(g); return true; }
      if(a.type==='bankrupt'){ const cr=D.pays.length===1&&D.pays[0][0]>=0?D.pays[0][0]:-1; g.debt=null; g.ph='x'; bankrupt(g,seat,cr); if(!g.over && !g.out[g.cur] && g.ph==='x') cont(g); return true; }
      return false;
    }
    if(seat!==g.cur) return false;
    if(['build','sell','mort','unmort'].includes(a.type)){ if(g.ph!=='roll'&&g.ph!=='end') return false; return manage(g,a,seat); }
    if(a.type==='offer'){
      if(g.ph!=='roll'&&g.ph!=='end') return false;
      if(!isInt(a.to,0,g.names.length-1)||a.to===seat||g.out[a.to]||!okSide(g,seat,a.give)||!okSide(g,a.to,a.get)) return false;
      if(!a.give.p.length&&!a.get.p.length&&!a.give.j&&!a.get.j) return false;
      g.trade={from:seat,to:a.to,give:{p:a.give.p.slice(),c:a.give.c,j:a.give.j},get:{p:a.get.p.slice(),c:a.get.c,j:a.get.j},t:Date.now()+Math.random()};
      log(g,`🤝 ${nm(g,seat)} föreslog ett byte med ${nm(g,a.to)}`); return true;
    }
    if(g.ph==='card'){
      if(!g.card||seat!==g.card.s) return false;
      if(a.type==='flip'){ if(g.card.open) return false; g.card.open=true; g.card.t=Date.now()+Math.random(); return true; }
      if(a.type==='cardok'){ if(!g.card.open) return false; useCard(g); cont(g); return true; }
      return false;
    }
    if(g.ph==='roll'){
      const jailed=g.jail[seat]>=0;
      if(a.type==='bail'){ if(!jailed||g.cash[seat]<T.bail) return false; g.cash[seat]-=T.bail; credit(g,-2,T.bail); g.jail[seat]=-1; log(g,`🔓 ${nm(g,seat)} betalade ${kr(T.bail)} och är fri`); return true; }
      if(a.type==='jcard'){ if(!jailed||!g.jc[seat].length) return false; const d=g.jc[seat].shift(); g.jfree[d]=-1; g.decks[d].push(T[d].findIndex(c=>c.a==='free')); g.jail[seat]=-1; log(g,`🎟️ ${nm(g,seat)} använde frikortet`); return true; }
      if(a.type!=='roll') return false;
      const d=rollDice(g), dbl=d[0]===d[1]; g.card=null;
      if(jailed){
        if(dbl){ g.jail[seat]=-1; g.again=false; log(g,`🎲 ${nm(g,seat)} slog dubbelt och är fri`); moveSteps(g,seat,d[0]+d[1]); land(g,seat); cont(g); return true; }
        g.jail[seat]++;
        if(g.jail[seat]>=3){ g.jail[seat]=-1; g.again=false; log(g,`🔓 ${nm(g,seat)} måste betala ${kr(T.bail)} efter tre försök`);
          if(!pay(g,seat,[[-2,T.bail]])){ if(g.out[seat]) return true; g.debt.after={move:d[0]+d[1]}; return true; }
          moveSteps(g,seat,d[0]+d[1]); land(g,seat); cont(g); return true; }
        log(g,`🎲 ${nm(g,seat)} slog inte dubbelt och sitter kvar`); g.again=false; g.ph='end'; return true;
      }
      if(dbl){ g.dbl++; if(g.dbl>=3){ log(g,`🎲 Tre dubbla i rad!`); goJail(g,seat); g.ph='end'; return true; } }
      g.again=dbl;
      moveSteps(g,seat,d[0]+d[1]); land(g,seat); cont(g); return true;
    }
    if(g.ph==='buy'){
      const i=g.pos[seat]; if(!OWNABLE(sp[i].t)||g.own[i]>=0) return false;
      if(a.type==='buy'){ if(g.cash[seat]<sp[i].price) return false; g.cash[seat]-=sp[i].price; g.own[i]=seat; log(g,`🏡 ${nm(g,seat)} köpte ${sp[i].n} för ${kr(sp[i].price)}`); g.ph='x'; cont(g); return true; }
      if(a.type==='decline'){ if(g.opts.noauc){ log(g,`${nm(g,seat)} avstod från ${sp[i].n}`); g.ph='x'; cont(g); } else startAuction(g,i); return true; }
      return false;
    }
    if(g.ph==='end'){ if(a.type!=='end') return false; nextPlayer(g); return true; }
    return false;
  }
  function manage(g,a,seat){
    const i=a.sp; if(!isInt(i,0,39)) return false; const sp=SP(g)[i];
    if(a.type==='build'){ if(!canBuild(g,seat,i)) return false; g.cash[seat]-=hcOf(g,i); g.hs[i]++; g.built={i,t:Date.now()+Math.random()}; log(g,`🔨 ${nm(g,seat)} byggde ${g.hs[i]===5?'hotell':'hus'} på ${sp.n}`); return true; }
    if(a.type==='sell'){ if(!canSell(g,seat,i)) return false; g.hs[i]--; g.cash[seat]+=hcOf(g,i)/2; log(g,`🪚 ${nm(g,seat)} sålde ${g.hs[i]===4?'hotell':'hus'} på ${sp.n}`); return true; }
    if(a.type==='mort'){ if(!canMort(g,seat,i)) return false; g.mort[i]=1; g.cash[seat]+=mortVal(g,i); log(g,`🏦 ${nm(g,seat)} belånade ${sp.n}`); return true; }
    if(a.type==='unmort'){ if(!canUnmort(g,seat,i)) return false; g.cash[seat]-=unmortCost(g,i); g.mort[i]=0; log(g,`🏦 ${nm(g,seat)} löste lånet på ${sp.n}`); return true; }
    return false;
  }
  function waitingFor(g){ if(g.over) return -1; if(g.trade) return g.trade.to; if(g.ph==='auction'&&g.auc) return g.auc.live[g.auc.i]; if(g.ph==='debt'&&g.debt) return g.debt.s; return g.cur; }

  /* ---------- datorspelaren ---------- */
  function aiVal(g,s,i,taking){
    // vad en tomt är värd för s: priset, mer om den gör en färg komplett
    const sp=SP(g)[i]; let v=sp.price*(g.mort[i]?0.55:1);
    if(sp.t==='prop'){ const G2=grpIdx(g,sp.g), mine=G2.filter(k=>g.own[k]===s||(taking&&k===i)).length; if(mine===G2.length) v*=2.6; else if(mine===G2.length-1) v*=1.3; }
    if(sp.t==='stn'){ const n=ofType(g,'stn').filter(k=>g.own[k]===s).length+(taking?1:0); v*=1+0.15*n; }
    return v;
  }
  function blocks(g,s,i){ const sp=SP(g)[i]; if(sp.t!=='prop') return false; const G2=grpIdx(g,sp.g); return active(g).some(o=>o!==s && G2.filter(k=>k!==i).every(k=>g.own[k]===o)); }
  const lateOf=g=>Math.min(1,Math.max(0,(g.round-15)/25));
  function aiReserve(g,s){ const hard=g.ai[s]==='hard', late=lateOf(g); const danger=SP(g).reduce((m,sp,i)=>g.own[i]>=0&&g.own[i]!==s?Math.max(m,rentOf(g,i,7)):m,0); return (Math.max(hard?600:900, Math.min(danger*0.8, 6000)) + (g.round<4?0:400))*(1-.5*late); }
  function aiManage(g,s,stage){
    const hard=g.ai[s]==='hard', res=aiReserve(g,s);
    // lös lån när det finns gott om pengar
    for(let i=0;i<40;i++) if(canUnmort(g,s,i) && g.cash[s]-unmortCost(g,i)>res*2.2) return {type:'unmort',sp:i};
    // bygg: jämnt, billigast först, upp till tre hus innan hotell
    const opts=[]; for(let i=0;i<40;i++) if(canBuild(g,s,i) && g.cash[s]-hcOf(g,i)>=res*(hard?1:1.5)) opts.push(i);
    if(opts.length && (hard || rint(3))){ opts.sort((a,b)=>(g.hs[a]>=3?10:0)+g.hs[a]-((g.hs[b]>=3?10:0)+g.hs[b]) || hcOf(g,a)-hcOf(g,b)); return {type:'build',sp:opts[0]}; }
    return null;
  }
  function aiRaise(g,s){
    // sälj hus i den färg som har flest, belåna sedan de tomter som betyder minst
    let best=-1; for(let i=0;i<40;i++) if(canSell(g,s,i) && (best<0||g.hs[i]>g.hs[best]||(g.hs[i]===g.hs[best]&&hcOf(g,i)<hcOf(g,best)))) best=i;
    const mortable=[]; for(let i=0;i<40;i++) if(canMort(g,s,i)) mortable.push(i);
    mortable.sort((a,b)=>aiVal(g,s,a)-aiVal(g,s,b));
    if(mortable.length && (best<0 || aiVal(g,s,mortable[0])<SP(g)[mortable[0]].price*1.2)) return {type:'mort',sp:mortable[0]};
    if(best>=0) return {type:'sell',sp:best};
    if(mortable.length) return {type:'mort',sp:mortable[0]};
    return null;
  }
  // föreslå ett byte som gör en färg komplett: köp det som fattas, gärna mot en tomt som hjälper den andra
  function aiPropose(g,s){
    const hard=g.ai[s]==='hard', sp=SP(g); g.tried=g.tried||{};
    const late=lateOf(g); if(!hard && !late && rint(3)) return null;
    const groups=[...new Set(sp.filter(x=>x.t==='prop').map(x=>x.g))];
    let best=null;
    for(const grp of groups){
      const ids=grpIdx(g,grp), miss=ids.filter(i=>g.own[i]!==s);
      if(!miss.length||miss.length>=ids.length||miss.length>2) continue;
      const o=g.own[miss[0]]; if(o<0||o===s||g.out[o]||!miss.every(i=>g.own[i]===o&&tradeable(g,o,i))) continue;
      const key=s+':'+grp+':'+o; if(g.tried[key] && g.round-g.tried[key]<(hard?4:6)*(1-.6*late)) continue;
      // en egen tomt som gör en färg hel för den andra (men inte en dyrare färg än den vi vill ha)
      const sweet=sp.map((x,i)=>i).find(i=>tradeable(g,s,i)&&sp[i].t==='prop'&&sp[i].g!==grp&&HC[sp[i].g]<=HC[grp]&&grpIdx(g,sp[i].g).every(k=>k===i||g.own[k]===o));
      const val=miss.reduce((a,i)=>a+sp[i].price,0);
      const cash=Math.round((val*(sweet!==undefined?0.6:hard?2.9:2.6))/100)*100;
      if(cash>g.cash[s]-(hard?800:1500)) continue;
      const pri=HC[grp]*(ids.length===2?1.3:1);
      if(!best||pri>best.pri) best={pri,key,o,give:{p:sweet!==undefined?[sweet]:[],c:cash,j:0},get:{p:miss,c:0,j:0}};
    }
    if(!best) return null;
    g.tried[best.key]=g.round;
    return {type:'offer',to:best.o,give:best.give,get:best.get};
  }
  function aiAct(g,s){
    if(g.ph==='card') return {type: g.card&&g.card.open ? 'cardok' : 'flip'};
    if(g.ph==='tok'){ const free=TOK.map((_,i)=>i).filter(i=>!g.tk.includes(i)); return {type:'tok', t:free[Math.floor(Math.random()*free.length)]}; }
    const hard=g.ai[s]==='hard', sp=SP(g);
    if(g.trade && g.trade.to===s){
      const t=g.trade; let gain=t.give.c+t.give.j*500, loss=t.get.c+t.get.j*500;
      t.give.p.forEach(i=>gain+=aiVal(g,s,i,true));
      t.get.p.forEach(i=>{ loss+=aiVal(g,s,i); const o=t.from; const G2=sp[i].t==='prop'?grpIdx(g,sp[i].g):[];
        if(G2.length && G2.every(k=>t.get.p.includes(k)||(g.own[k]===o&&!t.give.p.includes(k)))) loss+=sp[i].price*(hard?2.2:1.4); });
      const late=lateOf(g); return {type: gain>=loss*((hard?1.15:1)-.35*late)+(hard?200:0)*(1-late) ? 'accept':'reject'};
    }
    if(g.ph==='auction'){
      const A=g.auc, i=A.sp; let v=aiVal(g,s,i,true)*(hard?1.05:0.75+Math.random()*0.4); if(hard&&blocks(g,s,i)) v*=1.25;
      v=Math.min(v, g.cash[s]-(hard?300:600));
      const step=A.bid<1000?100:A.bid<4000?200:500, nb=Math.max(A.bid+step, 100);
      return nb<=v ? {type:'bid',amt:Math.round(nb/10)*10} : {type:'apass'};
    }
    if(g.ph==='debt'){ const tot=g.debt.pays.reduce((x,p)=>x+p[1],0); if(g.cash[s]>=tot) return {type:'paydebt'}; return aiRaise(g,s)||{type:'bankrupt'}; }
    if(g.ph==='buy'){ const i=g.pos[s], pr=sp[i].price, v=aiVal(g,s,i,true); const res=aiReserve(g,s)*(v>pr*1.5?0.4:1);
      if(g.cash[s]-pr>=res*(hard?0.8:1) && (hard||rint(10))) return {type:'buy'}; return {type:'decline'}; }
    if(g.ph==='roll'){
      if(g.jail[s]>=0){ const late=g.round>12; if(g.jc[s].length && !late) return {type:'jcard'}; if(!late && g.cash[s]>aiReserve(g,s)+600 && (hard||rint(2))) return {type:'bail'}; return {type:'roll'}; }
      const m=aiManage(g,s); if(m) return m; const t=aiPropose(g,s); if(t) return t; return {type:'roll'};
    }
    if(g.ph==='end'){ const m=aiManage(g,s); if(m) return m; return {type:'end'}; }
    return null;
  }

  /* ---------- spelet i motorn ---------- */
  GINFO[KEY]={name:'Rackarberg', icon:'🏘️', ai:BOTS[0], bots:BOTS, max:6, grad:'linear-gradient(135deg,#7c2d12,#b45309 40%,#1d4ed8)', desc:'Fastighetsspel i Uppsala · 2–6 spelare', menu:()=>showMenu()};
  KIND[KEY]={
    init(){ return {theme:'uppsala', opts:Object.assign({},DEF_OPTS), cash:[], pos:[], jail:[], jc:[], out:[], own:new Array(40).fill(-1), hs:new Array(40).fill(0), mort:new Array(40).fill(0),
      ph:'roll', again:false, dbl:0, roll:null, mv:null, auc:null, debt:null, trade:null, card:null, built:null, log:[], pot:0, round:1, decks:{ch:[],cm:[]}, jfree:{ch:-1,cm:-1}}; },
    start(g){
      const o=readOpts(); g.opts={rounds:isInt(o.rounds,0,99)?o.rounds:0, pot:!!o.pot, dbl:!!o.dbl, noauc:!!o.noauc}; g.theme=THEMES[o.theme]?o.theme:'uppsala';
      const nmz=readNames(); g.cn=(nmz[39]||nmz[37])?{39:nmz[39]||'',37:nmz[37]||''}:null;
      const n=g.names.length, T=TH(g);
      g.cash=new Array(n).fill(T.start); g.pos=new Array(n).fill(0); g.jail=new Array(n).fill(-1); g.jc=g.names.map(()=>[]); g.out=new Array(n).fill(false);
      g.own=new Array(40).fill(-1); g.hs=new Array(40).fill(0); g.mort=new Array(40).fill(0);
      const sh=a=>{ for(let i=a.length-1;i>0;i--){ const j=rint(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; };
      g.decks={ch:sh(T.ch.map((_,i)=>i)), cm:sh(T.cm.map((_,i)=>i))}; g.jfree={ch:-1,cm:-1};
      g.ph='roll'; g.again=false; g.dbl=0; g.roll=null; g.mv=null; g.auc=null; g.debt=null; g.trade=null; g.card=null; g.built=null; g.pot=0; g.round=1;
      g.cur=g.starter%n; g.log=[`🏘️ Välkomna till ${T.name}! Alla börjar med ${kr(T.start)}.`];
      // först väljer alla sin pjäs, den som bjöd in (plats 0) först
      g.tk=new Array(n).fill(-1); g.ph='tok'; g.cur=0; g.log.unshift('🎲 Välj spelpjäs – den som bjöd in väljer först');
    },
    valid(g){
      const n=g.names.length; if(n<1||n>6||!THEMES[g.theme]) return false;
      const okA=(a,len,f)=>Array.isArray(a)&&a.length===len&&a.every(f);
      if(!okA(g.own,40,v=>isInt(v,-1,5))||!okA(g.hs,40,v=>isInt(v,0,5))||!okA(g.mort,40,v=>v===0||v===1)) return false;
      if(g.cn!=null && (typeof g.cn!=='object'||Array.isArray(g.cn)||Object.keys(g.cn).some(k=>k!=='37'&&k!=='39')||Object.values(g.cn).some(v=>typeof v!=='string'||v.length>22||/[<>\u0000-\u001f]/.test(v)))) return false;
      if(!g.opts||typeof g.opts!=='object'||!Array.isArray(g.log)||g.log.length>20||!g.log.every(m=>typeof m==='string'&&m.length<300)) return false;
      if(g.started===false) return true;
      if(n<2) return false;
      if(!okA(g.cash,n,v=>Number.isFinite(v)&&Math.abs(v)<1e9)||!okA(g.pos,n,v=>isInt(v,0,39))||!okA(g.jail,n,v=>isInt(v,-1,2))||!okA(g.out,n,v=>typeof v==='boolean')) return false;
      if(!okA(g.jc,n,a=>Array.isArray(a)&&a.length<=2&&a.every(d=>d==='ch'||d==='cm'))) return false;
      if(g.ph==='card' && (!g.card || !isInt(g.card.s,0,n-1) || !['ch','cm'].includes(g.card.deck))) return false;
      if(g.tk!=null && (!okA(g.tk,n,v=>isInt(v,-1,TOK.length-1)) || new Set(g.tk.filter(v=>v>=0)).size!==g.tk.filter(v=>v>=0).length || (g.ph!=='tok' && g.tk.some((v,i)=>v<0&&!g.out[i])))) return false;
      if(!g.own.every(v=>v<n)||!isInt(g.cur,0,n-1)||!['tok','card','roll','buy','auction','debt','end','over','x'].includes(g.ph)) return false;
      if(!g.decks||!Array.isArray(g.decks.ch)||!Array.isArray(g.decks.cm)||g.decks.ch.length>16||g.decks.cm.length>16) return false;
      if(g.auc && (!Array.isArray(g.auc.live)||!g.auc.live.every(s=>isInt(s,0,n-1))||!isInt(g.auc.sp,0,39))) return false;
      if(g.trade && (!isInt(g.trade.from,0,n-1)||!isInt(g.trade.to,0,n-1)||!g.trade.give||!g.trade.get||!Array.isArray(g.trade.give.p)||!Array.isArray(g.trade.get.p))) return false;
      if(g.debt && (!isInt(g.debt.s,0,n-1)||!Array.isArray(g.debt.pays))) return false;
      return true;
    },
    waitingFor,
    scoreOf(g,i){ return g.cash&&g.cash[i]!=null ? kr(g.cash[i]) : ''; },
    apply(g,a,seat){
      const ok=apply(g,a,seat);
      // tredje försöket i häktet: när skulden är betald går man vidare
      if(ok && g.debt===null && g.ph!=='debt' && g._pend){ const p=g._pend; delete g._pend; if(!g.out[p.s]){ moveSteps(g,p.s,p.n); land(g,p.s); cont(g); } }
      if(ok && g.ph==='debt' && g.debt && g.debt.after && !g._pend){ g._pend={s:g.debt.s,n:g.debt.after.move}; delete g.debt.after; }
      return ok;
    },
    aiSeat(g){ const w=waitingFor(g); return w>=0 && isAI(w) ? w : null; },
    aiDelay(g){ const fresh=g.mv && Date.now()-g.mv.t<2500; if(g.ph==='card') return g.card&&g.card.open ? 2600 : (fresh?2200:900); return (fresh?1500:650)+rint(400); },
    ai(g,seat){ return aiAct(g,seat) || (g.ph==='end'&&seat===g.cur?{type:'end'}:g.ph==='roll'&&seat===g.cur?{type:'roll'}:null); },
    effects(prev,d){
      try{
        if(d.roll && (!prev.roll||prev.roll.t!==d.roll.t)) { sfx.roll(); buzz(20); }
        const moving = d.mv && (!prev.mv || prev.mv.t!==d.mv.t);
        d.cash.forEach((c,s)=>{ const p=prev.cash?prev.cash[s]:c; if(p!==undefined && c!==p) FLOATS.push({s,v:c-p,t:Date.now(),pend:moving}); });
        if(!prev.own||!prev.cash) return;
        const newOwn=d.own.some((o,i)=>o>=0&&prev.own[i]!==o);
        if(newOwn) setTimeout(()=>sfx.pick(),900);
        if(d.built && (!prev.built||prev.built.t!==d.built.t)){ [0,.09,.18].forEach(t=>tone(180,.06,'square',.06,t)); setTimeout(()=>{ tone(660,.1,'triangle',.07); tone(880,.14,'triangle',.06,.1); },300); }
        { const me2=meSeat(); const nb=d.hs.map((h,i)=>h>(prev.hs?prev.hs[i]:0)?i:-1).filter(i=>i>=0);
          if(nb.length && d.own[nb[0]]!==me2) toast(`🔨 ${nm(d,d.own[nb[0]])} byggde ${d.hs[nb[0]]===5?'hotell':nb.length>1?nb.length+' hus':'hus'} på ${SP(d)[nb[0]].n}${nb.length>1&&d.hs[nb[0]]!==5?' m.fl.':''}`); }
        if(d.card && (!prev.card||prev.card.t!==d.card.t)) setTimeout(()=>{ tone(880,.08,'sine',.08); tone(1320,.12,'sine',.06,.08); },900);
        if(d.out.some((o,s)=>o&&!prev.out[s])) setTimeout(()=>{ tone(330,.3,'triangle',.1); tone(220,.5,'triangle',.1,.25); },300);
        const me=meSeat(), w=waitingFor(d), pw=waitingFor(prev);
        if(w===me && pw!==me && !d.over && w!==d.cur){ sfx.turn(); toast(d.trade?'Du har fått ett bytesförslag 🤝':d.ph==='auction'?'Din tur att buda 🔨':'Din tur'); }
        if(prev.trade && !d.trade && prev.trade.from===me && d.lastTrade && (!prev.lastTrade||d.lastTrade.t!==prev.lastTrade.t)) { toast('Bytet är klart 🤝'); sfx.pick(); }
        else if(prev.trade && !d.trade && prev.trade.from===me) toast(`${nm(d,prev.trade.to)} tackade nej 🙅`);
      }catch(e){}
    },
    html(){ return rbHTML(); },
    mounted(){ rbMounted(); }
  };
  const FLOATS=[];
  /* ---------- byggen syns: nya hus/hotell studsar ner, rutan lyser och en etikett svävar upp ---------- */
  const BUILT=[]; let lastHs=null, lastGid=null;
  function detectBuilds(g){
    if(!g||!Array.isArray(g.hs)) return;
    if(!lastHs||lastGid!==g.id){ lastHs=g.hs.slice(); lastGid=g.id; return; }
    for(let i=0;i<40;i++) if(g.hs[i]>lastHs[i]) BUILT.push({i, k:g.hs[i]===5?5:g.hs[i]-1, hotel:g.hs[i]===5, t:0, o:g.own[i]});
    lastHs=g.hs.slice();
    for(let k=BUILT.length-1;k>=0;k--) if(BUILT[k].t && Date.now()-BUILT[k].t>2200) BUILT.splice(k,1);
    // animationen startar först när dialogen (t.ex. Förvalta) är stängd, så att man ser den
    if(BUILT.some(b=>!b.t)){ if(M().classList.contains('show')) waitFx(); else { const now=Date.now(); BUILT.forEach((b,j)=>{ if(!b.t) b.t=now+j*160; }); } }
  }
  let fxT=0; function waitFx(){ clearTimeout(fxT); fxT=setTimeout(()=>{ if(!G||G.kind!==KEY||view!=='game') return; if(M().classList.contains('show')) waitFx(); else render(); },350); }
  function buildFx(){
    let h=''; const now=Date.now();
    BUILT.forEach(b=>{ if(!b.t||now<b.t) return; const age=now-b.t; if(age>1900) return; const bx=cellBox(b.i), c=tokOf(G,b.o).c, d=`animation-delay:-${age}ms`;
      h+=`<rect x="${bx.x+2}" y="${bx.y+2}" width="${bx.w-4}" height="${bx.h-4}" rx="8" class="rbbring" style="stroke:${c};${d}"/>`;
      const cx=bx.x+bx.w/2, cy=bx.y+bx.h/2;
      h+=`<g class="rbblab" style="${d}"><g transform="translate(${cx},${cy})"><rect x="-58" y="-20" width="116" height="38" rx="19" fill="${b.hotel?'#dc2626':'#16a34a'}" stroke="#fff" stroke-width="3"/><text y="7" text-anchor="middle" class="rbn" font-size="19" style="fill:#fff">${b.hotel?'🏨 Hotell!':'🏠 Hus!'}</text></g></g>`; });
    if(BUILT.some(b=>b.t&&now-b.t<1900)){ clearTimeout(fxR); fxR=setTimeout(()=>{ if(G&&G.kind===KEY&&view==='game'&&!M().classList.contains('show')) render(); },1950); }
    return h; }
  let fxR=0;

  /* =====================================================================
     UTSEENDE
     ===================================================================== */
  // rutornas läge på en spelplan 0–1000: hörn 140, vanliga rutor 80 breda
  function cellBox(i){
    if(i===0) return {x:860,y:860,w:140,h:140,side:'c'};
    if(i===10) return {x:0,y:860,w:140,h:140,side:'c'};
    if(i===20) return {x:0,y:0,w:140,h:140,side:'c'};
    if(i===30) return {x:860,y:0,w:140,h:140,side:'c'};
    if(i<10) return {x:860-80*i,y:860,w:80,h:140,side:'b'};
    if(i<20) return {x:0,y:860-80*(i-10),w:140,h:80,side:'l'};
    if(i<30) return {x:140+80*(i-21),y:0,w:80,h:140,side:'t'};
    return {x:860,y:140+80*(i-31),w:140,h:80,side:'r'};
  }
  const cellCenter=i=>{ const b=cellBox(i); return {x:b.x+b.w/2, y:b.y+b.h/2}; };
  // platsen för spelpjäsen: mot spelplanens mitt så att färgbandet syns
  function tokPos(g,s,i){
    const b=cellBox(i), jailed=g.jail[s]>=0;
    const list=g.names.map((_,k)=>k).filter(k=>!g.out[k]&&g.pos[k]===i&&(i!==10||(g.jail[k]>=0)===jailed));
    const k=Math.max(0,list.indexOf(s)), n=Math.max(1,list.length);
    let {x:cx,y:cy}=cellCenterBand(i);
    if(i===10){ if(jailed){ cx=b.x+92; cy=b.y+48; } else { cx=b.x+34; cy=b.y+104; } }
    const wide=b.side==='l'||b.side==='r';
    const cols=n<2?1:(b.side==='c'||wide?3:2), rows=Math.ceil(n/cols);
    const col=k%cols, row=Math.floor(k/cols), gx=wide?34:34, gy=wide?30:34;
    let dx=(col-(cols-1)/2)*gx, dy=(row-(rows-1)/2)*gy;
    if(i===10&&!jailed&&n>1){ dx=(k-(n-1)/2)*20; dy=-dx*0.2; }
    return {x:cx+dx, y:cy+dy, sc:n>2?0.8:1};
  }
  // små ritade ikoner (koordinater runt 0,0, ungefär 50 enheter höga)
  const ICO={
    dom:`<g><path d="M-26 22h52V4h-52z" fill="#b4502f"/><path d="M-22 4V-16h12V4M10 4V-16h12V4" fill="#c0582f"/><path d="M-22-6h12M10-6h12" stroke="#e3d3b3" stroke-width="1.4"/><path d="M-22-16l6-36 6 36zM10-16l6-36 6 36z" fill="#26312e"/><circle cx="0" cy="11" r="5.5" fill="#3a2a46" stroke="#efe4cc" stroke-width="1.6"/><path d="M-16-55v-5M16-55v-5" stroke="#333" stroke-width="1.5"/><path d="M-26 22h52" stroke="#5b2117" stroke-width="2"/></g>`,
    slott:`<g><path d="M-26 22V0h52v22z" fill="#eca88c"/><path d="M-27 0h54l-4-6h-46z" fill="#8f949b"/>${[-12,-4,4,12].map(x=>`<rect x="${x-1}" y="-10" width="2.5" height="5" fill="#7a3b2e"/>`).join('')}<rect x="-32" y="-12" width="13" height="34" rx="3" fill="#f0b196"/><rect x="19" y="-12" width="13" height="34" rx="3" fill="#f0b196"/><path d="M-32-12q6.5-13 13 0zM19-12q6.5-13 13 0z" fill="#4e4446"/>${[-8,0,8].map(x=>`<rect x="${x-1.6}" y="6" width="3.2" height="5" fill="#ffd89a"/>`).join('')}</g>`,
    uni:`<g><path d="M-30 22h60v-4h-60z" fill="#e7dcc2"/><rect x="-26" y="-4" width="52" height="22" fill="#f4ead2"/><path d="M-30-4h60L0-20z" fill="#e7dcc2"/><path d="M-30-4h60" stroke="#a8977a" stroke-width="2"/>${[-18,-9,0,9,18].map(x=>`<rect x="${x-2.2}" y="0" width="4.4" height="17" fill="#d6c7a6"/>`).join('')}<circle cx="0" cy="-10" r="3" fill="#c9a227"/></g>`,
    fyris:`<g><path d="M-30 6q7-6 15 0t15 0 15 0 15 0V22h-60z" fill="#2b6cb0"/><path d="M-30 12q7-6 15 0t15 0 15 0 15 0" fill="none" stroke="#bfdbfe" stroke-width="2" opacity=".7"/><path d="M-14 4h28l-5 7h-18z" fill="#92400e"/><path d="M0 4v-24l14 18z" fill="#fff7ed"/><path d="M0 4v-24" stroke="#78350f" stroke-width="2"/></g>`,
    el:`<g><path d="M6-26L-14 4h12l-6 24 22-32H2z" fill="#facc15" stroke="#a16207" stroke-width="2" stroke-linejoin="round"/></g>`,
    vatten:`<g><path d="M0-26C-10-10-16-2-16 8a16 16 0 0 0 32 0C16-2 10-10 0-26z" fill="#38bdf8" stroke="#0369a1" stroke-width="2"/><path d="M-7 6a8 8 0 0 0 6 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`,
    ch:`<g><text x="0" y="16" text-anchor="middle" font-size="50" font-weight="700" fill="#f59e0b" stroke="#7c2d12" stroke-width="1.5" font-family="Fredoka,system-ui">?</text></g>`,
    cm:`<g><path d="M-16-20h32v14c0 14-8 22-16 26-8-4-16-12-16-26z" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="2"/><path d="M-16-12h32" stroke="#facc15" stroke-width="4"/><path d="M0-6l3 6h6l-5 4 2 6-6-4-6 4 2-6-5-4h6z" fill="#facc15"/></g>`,
    tax:`<g><rect x="-20" y="-16" width="40" height="32" rx="6" fill="#fde68a" stroke="#a16207" stroke-width="2"/><text x="0" y="8" text-anchor="middle" font-size="22" font-weight="700" fill="#92400e" font-family="Fredoka,system-ui">kr</text></g>`
  };
  function cellSVG(g,i){
    const sp=SP(g)[i], b=cellBox(i), o=g.own[i];
    let h=`<g class="rbc" data-rbc="${i}"><rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" class="rbcell ${g.mort[i]?'mort':''}"/>`;
    const own=o>=0?tokOf(g,o).c:null;
    if(b.side==='c') return h+cornerSVG(g,i,b)+'</g>';
    const vert=b.side==='b'||b.side==='t', BAND=26;
    // färgbandet mot spelplanens mitt
    let band=null;
    if(sp.t==='prop'){ band = b.side==='b'?{x:b.x,y:b.y,w:b.w,h:BAND}: b.side==='t'?{x:b.x,y:b.y+b.h-BAND,w:b.w,h:BAND}: b.side==='l'?{x:b.x+b.w-BAND,y:b.y,w:BAND,h:b.h}:{x:b.x,y:b.y,w:BAND,h:b.h};
      h+=`<rect x="${band.x}" y="${band.y}" width="${band.w}" height="${band.h}" fill="${GROUPS[sp.g]}"/><rect x="${band.x}" y="${band.y}" width="${band.w}" height="${vert?band.h/2:band.h}" fill="url(#rbgl)"/>`;
      // hus och hotell
      const hs=g.hs[i];
      if(hs){ const bc={x:band.x+band.w/2,y:band.y+band.h/2};
        const pop=k=>{ const a=BUILT.find(b=>b.i===i&&b.t&&b.k===k&&Date.now()-b.t<1300); return a?` class="rbpop" style="animation-delay:-${Date.now()-a.t}ms"`:''; };
        if(hs===5) h+=`<g transform="translate(${bc.x},${bc.y})${vert?'':' rotate(90)'} scale(.8)"><g${pop(5)}><path d="M-15-8h30v15h-30z" fill="#dc2626" stroke="#450a0a" stroke-width="1.5"/><path d="M-17-8L0-15 17-8z" fill="#991b1b" stroke="#450a0a" stroke-width="1.5"/></g></g>`;
        else for(let k=0;k<hs;k++){ const off=(k-(hs-1)/2)*17; const x=bc.x+(vert?off:0), y=bc.y+(vert?0:off);
          h+=`<g transform="translate(${x},${y})"><g${pop(k)}><path d="M-6-2h12v9h-12z" fill="#22c55e" stroke="#052e16" stroke-width="1.3"/><path d="M-8-2L0-9 8-2z" fill="#15803d" stroke="#052e16" stroke-width="1.3"/></g></g>`; } }
    }
    // innehållets yta (utan band)
    const area={x:b.x,y:b.y,w:b.w,h:b.h};
    if(band){ if(b.side==='b'){ area.y+=BAND; area.h-=BAND; } else if(b.side==='t'){ area.h-=BAND; } else if(b.side==='l'){ area.w-=BAND; } else { area.x+=BAND; area.w-=BAND; } }
    const cx=area.x+area.w/2;
    const lines=sp.s||[sp.n], fs=lines.some(l=>l.length>9)?12.5:14;
    const priceTxt = OWNABLE(sp.t) ? kr(sp.price).replace(' kr','') : sp.t==='tax' ? kr(sp.amt).replace(' kr','') : '';
    if(vert){
      const inward=b.side==='b', hasIco=!!ICO[sp.ic||sp.t], L=lines.length;
      const ny = inward ? area.y+17 : area.y+area.h-12-(L-1)*(fs+1);
      const iy = inward ? area.y+17+L*(fs+1)+(area.h-17-L*(fs+1)-18)/2 : area.y+18+(area.h-30-L*(fs+1))/2;
      if(hasIco) h+=`<g transform="translate(${cx},${iy}) scale(.6)">${ICO[sp.ic||sp.t]}</g>`;
      h+=`<text x="${cx}" y="${ny}" class="rbn" font-size="${fs}">${lines.map((l,k)=>`<tspan x="${cx}" dy="${k?fs+1:0}">${esc(l)}</tspan>`).join('')}</text>`;
      if(priceTxt) h+=`<text x="${cx}" y="${inward?area.y+area.h-9:area.y+17}" class="rbp">${priceTxt}</text>`;
    } else {
      const inwardRight=b.side==='l';
      const icx = inwardRight ? area.x+area.w-24 : area.x+24;
      if(ICO[sp.ic||sp.t]) h+=`<g transform="translate(${icx},${area.y+area.h/2}) scale(.5)">${ICO[sp.ic||sp.t]}</g>`;
      const tx = ICO[sp.ic||sp.t] ? (inwardRight?area.x+46:area.x+area.w-46) : cx;
      h+=`<text x="${tx}" y="${area.y+30}" class="rbn" font-size="${fs}">${lines.map((l,k)=>`<tspan x="${tx}" dy="${k?fs+1:0}">${esc(l)}</tspan>`).join('')}</text>`;
      if(priceTxt) h+=`<text x="${tx}" y="${area.y+area.h-9}" class="rbp">${priceTxt}</text>`;
    }
    if(own){ const p = b.side==='b'?{x:b.x+b.w-12,y:b.y+b.h-12}: b.side==='t'?{x:b.x+12,y:b.y+12}: b.side==='l'?{x:b.x+12,y:b.y+b.h-12}:{x:b.x+b.w-12,y:b.y+12};
      h+=`<circle cx="${p.x}" cy="${p.y}" r="8" fill="${own}" stroke="#fff" stroke-width="2.5"/>`; }
    if(g.mort[i]) h+=`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="url(#rbhatch)"/>`;
    return h+'</g>';
  }
  function cornerSVG(g,i,b){
    const cx=b.x+70, cy=b.y+70;
    if(i===0) return `<text x="${cx}" y="${cy-18}" class="rbcorner" font-size="26">START</text><text x="${cx}" y="${cy+8}" class="rbn" font-size="14">Lyft ${kr(TH(g).salary)}</text>
      <path d="M${cx+42} ${cy+40}h-78l14-12m-14 12l14 12" fill="none" stroke="#dc2626" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    if(i===10) return `<rect x="${b.x+44}" y="${b.y}" width="96" height="96" fill="#fb923c" opacity=".9"/><g stroke="#1f2937" stroke-width="5">${[0,1,2,3].map(k=>`<line x1="${b.x+58+k*22}" y1="${b.y+6}" x2="${b.x+58+k*22}" y2="${b.y+90}"/>`).join('')}</g>
      <text x="${b.x+92}" y="${b.y+86}" class="rbn" font-size="13" fill="#fff" style="fill:#fff">HÄKTET</text>
      <text x="${b.x+22}" y="${b.y+60}" class="rbn" font-size="12" transform="rotate(-90 ${b.x+22} ${b.y+60})">BARA PÅ</text><text x="${b.x+70}" y="${b.y+128}" class="rbn" font-size="12">BESÖK</text>`;
    if(i===20) return `<g transform="translate(${cx},${cy-6})"><circle cx="-18" cy="10" r="13" fill="none" stroke="#1f2937" stroke-width="4"/><circle cx="18" cy="10" r="13" fill="none" stroke="#1f2937" stroke-width="4"/><path d="M-18 10l10-20h18l8 20M-8-10l-4-8h-6M10-10l3-8h6" fill="none" stroke="#dc2626" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></g>
      <text x="${cx}" y="${cy-34}" class="rbcorner" font-size="17">FRI</text><text x="${cx}" y="${cy+44}" class="rbcorner" font-size="15">PARKERING</text>${g.opts&&g.opts.pot&&g.pot?`<text x="${cx}" y="${cy+62}" class="rbp" style="fill:#15803d">${kr(g.pot)}</text>`:''}`;
    if(i===30) return `<g transform="translate(${cx},${cy+2})"><circle r="24" fill="#1e3a8a"/><path d="M-12-6h24l-3 18h-18z" fill="#1d4ed8"/><circle cy="-6" r="10" fill="#fcd34d"/><path d="M-14-14h28l-4-8h-20z" fill="#0f172a"/><circle cx="0" cy="-18" r="3" fill="#facc15"/></g>
      <text x="${cx}" y="${cy-36}" class="rbcorner" font-size="15">GÅ TILL</text><text x="${cx}" y="${cy+46}" class="rbcorner" font-size="15">HÄKTET</text>`;
    return '';
  }
  // bilden i mitten: Uppsala en vårkväll, som på fotona – slottet på Kasåsen, Domkyrkan med mörka spiror, Gustavianum, Fyrisån
  function midArt(g){
    const star=(x,y,r)=>`<path d="M${x} ${y-r}l${r*.3} ${r*.7} ${r*.7} ${r*.3}-${r*.7} ${r*.3}-${r*.3} ${r*.7}-${r*.3}-${r*.7}-${r*.7}-${r*.3} ${r*.7}-${r*.3}z" fill="#f3d27a"/>`;
    const spireD=(x,base,top,w)=>{   // mörk spira med gavlar vid foten, små tinnar, guldstjärnor och kors
      let h=`<path d="M${x-w} ${base}L${x} ${top}L${x+w} ${base}z" fill="url(#rbspire)"/><path d="M${x} ${top}L${x+w} ${base}H${x+w*.15}z" fill="#000" opacity=".22"/>`;
      h+=`<path d="M${x-w-3} ${base+2}l${w*.55} -${w*1.5} ${w*.55} ${w*1.5}zM${x-w*.35} ${base+2}l${w*.35} -${w*1.6} ${w*.35} ${w*1.6}zM${x+w*.25} ${base+2}l${w*.55} -${w*1.5} ${w*.55} ${w*1.5}z" fill="#2a3532"/>`;
      h+=`<path d="M${x-w-4} ${base+3}v-${w*1.1}l2-6 2 6v${w*1.1}zM${x+w} ${base+3}v-${w*1.1}l2-6 2 6v${w*1.1}z" fill="#232d2a"/>`;
      for(let k=0;k<6;k++){ const yy=base-(base-top)*(.12+k*.13), ww=w*(1-(.12+k*.13)); for(const f of [-.45,.1]) if(ww>3) h+=star(x+ww*f,yy,1.6); }
      h+=`<path d="M${x} ${top}v-16M${x-5} ${top-11}h10" stroke="#3b3b3b" stroke-width="2"/><circle cx="${x}" cy="${top-11}" r="1.6" fill="#f3d27a"/>`;
      return h; };
    const brickTower=(x,w,top)=>{ let h=`<rect x="${x}" y="${top}" width="${w}" height="${560-top}" fill="url(#rbbrick)"/>`;
      [top+40,top+92,top+130].forEach(y=>h+=`<rect x="${x-1}" y="${y}" width="${w+2}" height="3" fill="#e3d3b3"/>`);
      h+=`<rect x="${x-2}" y="${top}" width="5" height="${560-top}" fill="#8f3a24" opacity=".55"/><rect x="${x+w-3}" y="${top}" width="5" height="${560-top}" fill="#8f3a24" opacity=".55"/>`;
      h+=[w*.3,w*.62].map(dx=>`<path d="M${x+dx-3.5} ${top+34}v-20q3.5-7 7 0v20z" fill="#2a1712"/>`).join('');
      h+=`<path d="M${x+w/2-4} ${top+84}v-24q4-8 8 0v24z" fill="#3a2a46"/>`;
      return h; };
    const sky=`<g id="rbsky">
      <path d="M140 560 Q 200 488 300 470 Q 400 466 470 520 L 490 560z" fill="url(#rbhill)"/>
      ${[[170,520,16],[205,505,14],[250,492,15],[305,486,13],[360,490,15],[410,500,14],[450,520,13],[465,540,12]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#5f6b3a"/><circle cx="${x-r*.3}" cy="${y-r*.35}" r="${r*.55}" fill="#7d8a49"/>`).join('')}
      <g>
        <rect x="215" y="420" width="170" height="48" fill="url(#rbpink)"/><path d="M211 420h178l-12-13H223z" fill="#8f949b"/><rect x="215" y="465" width="170" height="5" fill="#f3e8dc"/>
        ${[0,1,2,3,4,5,6].map(k=>`<rect x="${232+k*23}" y="401" width="5" height="10" fill="#7a3b2e"/>`).join('')}
        ${[0,1,2,3,4,5,6,7,8,9,10].map(k=>[0,1,2].map(r=>`<rect x="${223+k*15}" y="${427+r*12}" width="5" height="7" rx="1" fill="#ffd89a" opacity="${(k*7+r*3)%5?'.95':'.4'}"/>`).join('')).join('')}
        ${[200,400].map((x,i)=>`<rect x="${x-17}" y="398" width="34" height="72" rx="3" fill="url(#rbpink)"/><path d="M${x-19} 400q19-26 38 0z" fill="#4e4446"/><circle cx="${x}" cy="377" r="3.4" fill="#3f3739"/><rect x="${x-18}" y="466" width="36" height="5" fill="#f3e8dc"/>${[0,1,2,3].map(r=>`<rect x="${x-3}" y="${408+r*14}" width="5" height="7" rx="1" fill="#ffd89a" opacity=".9"/>`).join('')}`).join('')}
        <path d="M300 401v-18" stroke="#e5e7eb" stroke-width="1.5"/>
      </g>
      <g>
        <path d="M600 560V452h150v108z" fill="url(#rbbrick)"/><path d="M596 452h158l-16-26H612z" fill="#3a3e45"/>
        ${[0,1,2,3,4,5].map(k=>`<path d="M${612+k*24} 560v-82l7-10 7 10v82z" fill="#9c4128"/><path d="M${612+k*24} 470l7-10 7 10z" fill="#5fa894"/><path d="M${626+k*24} 520v-26q4-8 8 0v26z" fill="#3a2a46" opacity=".9"/>`).join('')}
        <path d="M715 426v-24h10v24z" fill="#26312e"/>${spireD(720,402,300,6)}
        ${brickTower(486,46,330)}${brickTower(560,46,330)}
        <rect x="532" y="372" width="28" height="188" fill="url(#rbbrick)"/>
        <path d="M532 372l14-22 14 22z" fill="#ab4a2d"/><circle cx="546" cy="363" r="3.6" fill="none" stroke="#e3d3b3" stroke-width="1.6"/>
        ${[0,1,2,3].map(k=>`<path d="M${535+k*6.3} 398v-12q2.6-5 5.2 0v12z" fill="#e8dcc0"/>`).join('')}
        <circle cx="546" cy="430" r="13.5" fill="#3a2a46"/><circle cx="546" cy="430" r="13.5" fill="none" stroke="#efe4cc" stroke-width="2.4"/>
        ${[0,1,2,3,4,5,6,7,8,9,10,11].map(k=>{ const a=k*Math.PI/6; return `<path d="M546 430L${(546+Math.cos(a)*13).toFixed(1)} ${(430+Math.sin(a)*13).toFixed(1)}" stroke="#efe4cc" stroke-width="1.1"/>`; }).join('')}<circle cx="546" cy="430" r="3.5" fill="#efe4cc"/>
        <path d="M534 560v-34q12-22 24 0v34z" fill="#2a1712"/><path d="M530 528l16-24 16 24z" fill="none" stroke="#efe4cc" stroke-width="2.2"/>
        <circle cx="509" cy="345" r="5.5" fill="#f3d27a"/><circle cx="509" cy="345" r="3.6" fill="#1b2a3a"/>
        ${spireD(509,330,170,23)}${spireD(583,330,170,23)}
      </g>
      <g>
        <rect x="768" y="500" width="78" height="60" fill="#efe5cf"/><path d="M762 500h90l-10-14h-70z" fill="#2f3237"/>
        ${[0,1,2,3,4].map(k=>`<rect x="${776+k*14}" y="510" width="6" height="9" fill="#ffd89a" opacity=".85"/><rect x="${776+k*14}" y="530" width="6" height="9" fill="#ffd89a" opacity=".6"/>`).join('')}
        <rect x="796" y="476" width="22" height="12" fill="#2f3237"/><path d="M793 477q14-30 28 0z" fill="#5fa894"/><path d="M800 452h14v-3h-14z" fill="#549a86"/><path d="M803 449q4-12 8 0z" fill="#5fa894"/><circle cx="807" cy="438" r="2" fill="#f3d27a"/>
      </g>
      ${[[470,548,16],[655,552,14],[748,548,15],[855,552,18]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#3d4a2c"/><circle cx="${x-r*.3}" cy="${y-r*.3}" r="${r*.55}" fill="#5a6b3a"/>`).join('')}
    </g>`;
    const clouds=[[230,250,150],[560,292,210],[760,236,120],[360,322,170]].map(([x,y,w],k)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${7+k%2*3}" fill="#6e5c78" opacity=".55"/><ellipse cx="${x+w*.1}" cy="${y-3}" rx="${w*.7}" ry="4" fill="#f2b7a0" opacity=".45"/>`).join('');
    return `<defs>
      <linearGradient id="rbskyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f8fc4"/><stop offset=".42" stop-color="#b6b4cf"/><stop offset=".7" stop-color="#f3c39b"/><stop offset="1" stop-color="#ffd6a0"/></linearGradient>
      <linearGradient id="rbriver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d86a6"/><stop offset=".25" stop-color="#3f4d70"/><stop offset="1" stop-color="#1a2440"/></linearGradient>
      <linearGradient id="rbspire" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a4a45"/><stop offset=".5" stop-color="#1f2a27"/><stop offset="1" stop-color="#151c1a"/></linearGradient>
      <linearGradient id="rbbrick" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d06a40"/><stop offset=".6" stop-color="#b4502f"/><stop offset="1" stop-color="#8f3d26"/></linearGradient>
      <linearGradient id="rbpink" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6b99d"/><stop offset="1" stop-color="#e39a7f"/></linearGradient>
      <linearGradient id="rbhill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b7a3e"/><stop offset="1" stop-color="#3f4a28"/></linearGradient>
      <radialGradient id="rbsun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff3cf" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd09a" stop-opacity=".45"/><stop offset="1" stop-color="#ffb38a" stop-opacity="0"/></radialGradient>
      <linearGradient id="rbgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c4"/><stop offset=".5" stop-color="#f5c451"/><stop offset="1" stop-color="#b7791f"/></linearGradient>
      <clipPath id="rbmidclip"><rect x="146" y="146" width="708" height="708" rx="18"/></clipPath>
      <clipPath id="rbwater"><rect x="140" y="560" width="720" height="300"/></clipPath>
    </defs>
    <g clip-path="url(#rbmidclip)">
      <rect x="140" y="140" width="720" height="420" fill="url(#rbskyg)"/>
      <circle cx="210" cy="520" r="170" fill="url(#rbsun)"/>${clouds}
      ${sky}
      <rect x="140" y="560" width="720" height="300" fill="url(#rbriver)"/>
      <g clip-path="url(#rbwater)" opacity=".38"><use href="#rbsky" transform="translate(0,1120) scale(1,-1)"/></g>
      ${[0,1,2,3,4,5,6,7,8].map(k=>`<path d="M${170+(k*83)%640} ${580+k*30}h${40+(k*37)%70}" stroke="#ffe2b8" stroke-opacity="${.4-k*.035}" stroke-width="3" stroke-linecap="round"/>`).join('')}
      <path d="M140 560h720" stroke="#ffe2b8" stroke-opacity=".55" stroke-width="2"/>
    </g>
    <text x="500" y="232" text-anchor="middle" class="rblogo">RACKARBERG</text>
    <text x="500" y="266" text-anchor="middle" class="rblogo2">${esc(TH(g).name.toUpperCase())}</text>`;
  }
  function tokenSVG(g,s){
    if(g.out[s]||tokIdx(g,s)<0) return '';
    const p=(anim&&anim.s===s&&anim.cur)?Object.assign({sc:1},anim.cur):tokPos(g,s,g.pos[s]), t=tokOf(g,s);
    return `<g class="rbtok ${g.cur===s&&!g.over?'cur':''}" id="rbt${s}" transform="translate(${p.x},${p.y}) scale(${p.sc})"><ellipse cx="0" cy="17" rx="18" ry="6" fill="#000" opacity=".35"/>
      <circle r="21" fill="${t.c}" stroke="#fff" stroke-width="3.5"/><circle r="21" fill="url(#rbtokgl)"/><text y="9" text-anchor="middle" font-size="24">${t.e}</text></g>`;
  }
  function boardSVG(g){
    let cells=''; for(let i=0;i<40;i++) cells+=cellSVG(g,i);
    let toks=''; g.names.forEach((_,s)=>toks+=tokenSVG(g,s));
    const lastI = g.mv ? g.mv.to : -1;
    const hl = lastI>=0 ? (()=>{ const b=cellBox(lastI); return `<rect x="${b.x+3}" y="${b.y+3}" width="${b.w-6}" height="${b.h-6}" rx="6" class="rbhl" stroke="${tokOf(g,g.mv.s).c}"/>`; })() : '';
    return `<svg class="rbsvg" viewBox="-14 -14 1028 1028" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="rbgl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <radialGradient id="rbtokgl" cx="35%" cy="28%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".4" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>
        <linearGradient id="rbwood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c4a1e"/><stop offset=".5" stop-color="#a0652c"/><stop offset="1" stop-color="#5b3412"/></linearGradient>
        <pattern id="rbhatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="10" fill="#475569" opacity=".28"/></pattern>
      </defs>
      <rect x="-14" y="-14" width="1028" height="1028" rx="26" fill="url(#rbwood)"/>
      <rect x="-4" y="-4" width="1008" height="1008" rx="14" fill="#f6f0df"/>
      ${midArt(g)}
      ${cells}
      <rect x="0" y="0" width="1000" height="1000" fill="none" stroke="#3b2a17" stroke-width="3"/>
      <rect x="140" y="140" width="720" height="720" fill="none" stroke="#3b2a17" stroke-width="3"/>
      ${hl}${buildFx()}${toks}
    </svg>`;
  }

  /* ---------- tärningarna ---------- */
  const PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[26,26],[50,50],[74,74]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[26,26],[74,26],[50,50],[26,74],[74,74]],6:[[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]};
  const FACE_ROT={1:'rotateX(0deg) rotateY(0deg)',6:'rotateY(180deg)',2:'rotateY(-90deg)',5:'rotateY(90deg)',3:'rotateX(-90deg)',4:'rotateX(90deg)'};
  const faceHTML=(v,cls)=>`<div class="rbf ${cls}">${PIPS[v].map(([x,y])=>`<i style="left:${x}%;top:${y}%"></i>`).join('')}</div>`;
  function diceHTML(g){
    if(!g.roll) return `<div class="rbdice"></div>`;
    const d=g.roll.d, fresh=g.roll && g.roll.t!==diceSeenT;
    return `<div class="rbdice">${d.map((v,k)=>`<div class="rbdie ${fresh?'spin':''}" style="--fin:${FACE_ROT[v]};--d:${k?'.08s':'0s'}"><div class="rbcube">${faceHTML(1,'f1')}${faceHTML(6,'f6')}${faceHTML(2,'f2')}${faceHTML(5,'f5')}${faceHTML(3,'f3')}${faceHTML(4,'f4')}</div></div>`).join('')}</div>`;
  }

  /* ---------- panelen i mitten ---------- */
  let diceSeenT=null, mvSeenT=null, cardSeenT=null, mgOpen=false, viewOverride=null;
  const viewSeat=()=>{ const m=meSeat(); return m>=0?m:(G?G.cur:0); };
  function canDo(g,s){ return s>=0 && canActG(s) && waitingFor(g)===s; }
  function deedMini(g,i){
    const sp=SP(g)[i], col=sp.t==='prop'?GROUPS[sp.g]:sp.t==='stn'?'#334155':'#475569';
    return `<div class="rbdeed" data-rbdeed="${i}"><div class="rbdh" style="background:${col}">${sp.t==='prop'?'Lagfart':sp.t==='stn'?TH(g).stnName:'Verk'}<b>${esc(sp.n)}</b></div><div class="rbdb">${sp.t==='prop'?`Hyra ${kr(sp.rent[0])} · hel färg ${kr(sp.rent[0]*2)}<br>Med hotell ${kr(sp.rent[5])}`:sp.t==='stn'?'Entré 250–2 000 kr beroende på hur många landmärken ägaren har':'Hyra 40× eller 100× tärningarna'}<div class="rbprice">${kr(sp.price)}</div></div></div>`;
  }
  function cardBackHTML(g){
    const c=g.card, T=TH(g); if(!c) return '';
    return `<div class="rbcard back ${c.deck}"><div class="rbcb"><span>${c.deck==='ch'?'❓':'🛡️'}</span><b>${esc(c.deck==='ch'?T.chName:T.cmName)}</b></div></div>`;
  }
  function cardHTML(g){
    const c=g.card; if(!c) return ''; const T=TH(g), card=T[c.deck][c.k]; if(!card) return '';
    if(c.open===false) return cardBackHTML(g);
    return `<div class="rbcard ${c.deck} ${c.t!==cardSeenT?'flip':''}"><div class="rbch">${c.deck==='ch'?'❓ '+esc(T.chName):'🛡️ '+esc(T.cmName)}</div><p>${esc(cardText(g,card))}</p></div>`;
  }
  function midHTML(g,o){
    const T=TH(g), me=viewSeat(), w=waitingFor(g), my=canDo(g,me), cur=g.cur, sp=SP(g);
    let main='', btns='';
    const who=s=>`<span class="rbwho"><i style="background:${tokOf(g,s).c}"></i>${esc(nm(g,s))}</span>`;
    if(g.over){ main=''; }
    else if(g.ph==='card'&&g.card){
      const C=g.card, mine=my&&me===C.s;
      main=cardHTML(g);
      if(mine) btns = C.open ? `<button class="pri" data-rb="cardok">OK ✔</button>` : `<button class="pri rbroll" data-rb="flip">🃏 Vänd kortet</button>`;
      else main+=`<div class="rbwait">${isAI(C.s)?'🤖 ':''}${esc(nm(g,C.s))} ${C.open?'läser kortet…':'drar ett kort…'}</div>`;
    }
    else if(g.ph==='tok'){
      const picking=my&&me===cur;
      main=`<div class="rbmsg">${picking?'<b>Välj din spelpjäs</b>':`${isAI(cur)?'🤖 ':''}${esc(nm(g,cur))} väljer spelpjäs…`}</div>
        <div class="rbtokpick">${TOK.map((t,i)=>{ const by=g.tk.indexOf(i); return `<button data-rb="tok" data-t="${i}" style="--c:${t.c}" class="${by>=0?'taken':''}" ${picking&&by<0?'':'disabled'}><span>${t.e}</span><small>${by>=0?esc(bare(nm(g,by))):TOKNAME[i]}</small></button>`; }).join('')}</div>`;
    }
    else if(g.trade){
      const t=g.trade, side=(x,s)=>[...x.p.map(i=>`<span class="rbtag" style="--c:${sp[i].t==='prop'?GROUPS[sp[i].g]:'#64748b'}">${esc(sp[i].n)}</span>`), x.c?`<span class="rbtag">${kr(x.c)}</span>`:'', x.j?`<span class="rbtag">🎟️ frikort ×${x.j}</span>`:''].join('')||'<em>ingenting</em>';
      main=`<div class="rbmsg">🤝 ${who(t.from)} föreslår ett byte med ${who(t.to)}</div><div class="rbtrade"><div><small>${esc(nm(g,t.from))} ger</small>${side(t.give)}</div><div><small>${esc(nm(g,t.to))} ger</small>${side(t.get)}</div></div>`;
      if(canDo(g,t.to)&&me===t.to) btns=`<button class="pri" data-rb="accept">✅ Ja tack</button><button data-rb="reject">Nej tack</button>`;
      else if(me===t.from && canActG(me)) btns=`<button data-rb="cancel">Ångra förslaget</button>`;
      else main+=`<div class="rbwait">Väntar på ${esc(nm(g,t.to))}…</div>`;
    }
    else if(g.ph==='auction'&&g.auc){
      const A=g.auc, s=A.live[A.i];
      main=`<div class="rbmsg">🔨 Auktion: <b>${esc(sp[A.sp].n)}</b> (värde ${kr(sp[A.sp].price)})</div><div class="rbbid">${A.by>=0?`${kr(A.bid)} <small>${esc(nm(g,A.by))} leder</small>`:'Inget bud än'}</div><div class="rblive">${A.live.map(x=>`<span class="${x===s?'on':''}" style="--c:${tokOf(g,x).c}">${tokOf(g,x).e} ${esc(nm(g,x))}</span>`).join('')}</div>`;
      if(my&&me===s){ const base=Math.max(A.bid,0); btns=[100,500,1000].map(st=>{ const v=Math.max(base+st, 10); return `<button class="pri" data-rb="bid" data-v="${v}" ${v>g.cash[me]?'disabled':''}>+${st}</button>`; }).join('')+`<button data-rb="apass">Stå över</button>`; }
      else main+=`<div class="rbwait">${isAI(s)?'🤖 ':''}${esc(nm(g,s))} funderar…</div>`;
    }
    else if(g.ph==='debt'&&g.debt){
      const tot=g.debt.pays.reduce((x,p)=>x+p[1],0), s=g.debt.s;
      main=`<div class="rbmsg">💸 ${who(s)} ska betala <b>${kr(tot)}</b> men har ${kr(g.cash[s])}</div>`;
      if(my&&me===s) btns=`<button class="pri" data-rb="paydebt" ${g.cash[s]<tot?'disabled':''}>Betala ${kr(tot)}</button><button data-rb="manage">🏘️ Sälj hus eller belåna</button><button data-rb="bankrupt" class="rbdanger">Gå i konkurs</button>`;
      else main+=`<div class="rbwait">${esc(nm(g,s))} skaffar pengar…</div>`;
    }
    else if(g.ph==='buy'){
      const i=g.pos[cur];
      main=`${cardHTML(g)}${deedMini(g,i)}`;
      if(my&&me===cur) btns=`<button class="pri" data-rb="buy" ${g.cash[cur]<sp[i].price?'disabled':''}>Köp för ${kr(sp[i].price)}</button><button data-rb="decline">${g.opts.noauc?'Avstå':'Auktion 🔨'}</button>`;
      else main+=`<div class="rbwait">${isAI(cur)?'🤖 ':''}${esc(nm(g,cur))} funderar på att köpa…</div>`;
    }
    else {
      const jailed=g.jail[cur]>=0;
      main = g.card ? cardHTML(g) : `<div class="rbmsg">${g.log[0]?esc(g.log[0]):''}</div>`;
      if(my&&me===cur){
        if(g.ph==='roll'){
          if(jailed) btns=`<button class="pri" data-rb="roll">🎲 Försök slå dubbelt (${3-g.jail[cur]} kvar)</button><button data-rb="bail" ${g.cash[cur]<T.bail?'disabled':''}>Betala ${kr(T.bail)}</button>${g.jc[cur].length?'<button data-rb="jcard">🎟️ Frikort</button>':''}`;
          else btns=`<button class="pri rbroll" data-rb="roll">🎲 ${mode==='online'?'':esc(bare(nm(g,cur)))+', '}${g.again?(mode==='online'?'Kasta igen':'kasta igen'):(mode==='online'?'Kasta':'kasta')}</button>`;
        } else if(g.ph==='end') btns=`<button class="pri" data-rb="end">Klar ✔</button>`;
      } else if(!g.over) main+=`<div class="rbwait">${isAI(cur)?'🤖 ':''}${esc(nm(g,cur))}${jailed?' sitter i häktet och':''} ${g.ph==='end'?'avslutar turen…':'ska kasta…'}</div>`;
    }
    const hold = !(o&&o.noHold) && (anim || (g.mv && g.mv.t!==mvSeenT));
    // vems tur: tydlig rad överst i panelen med spelarens pjäs och färg
    const turn = g.over ? '' : `<div class="rbturn ${my&&me===cur?'me':''}" style="--c:${tokOf(g,cur).c}"><span>${tokOf(g,cur).e}</span>${my&&me===cur&&mode==='online'?'Din tur':`${esc(gen(nm(g,cur)))} tur`}${isAI(cur)?' 🤖':''}</div>`;
    return `${o&&o.noDice?'':diceHTML(g)}<div class="rbpwrap">${turn}<div class="rbpanel ${hold?'rbhold':''} ${turn?'hasturn':''}">${main}${btns?`<div class="rbbtns">${btns}</div>`:''}</div></div>`;
  }
  // pengarna i listan visar läget före draget tills pjäsen har gått klart
  let cashShown=null;
  function shownCash(g){ const moving = !!anim || !!(g.mv && g.mv.t!==mvSeenT);
    if(!cashShown || cashShown.id!==g.id || cashShown.cash.length!==g.cash.length || !moving) cashShown={id:g.id, cash:g.cash.slice()};
    return cashShown.cash; }
  function headHTML(g){
    const me=viewSeat(), CS=shownCash(g);
    return `<div class="rbhead ${g.names.length>3?'many':''}">${g.names.map((n,s)=>{ const t=tokOf(g,s), w=worth(g,s), nP=g.own.filter(o=>o===s).length;
      for(let k=FLOATS.length-1;k>=0;k--) if(!FLOATS[k].pend&&Date.now()-FLOATS[k].t>1600) FLOATS.splice(k,1);
    const fl=FLOATS.filter(f=>f.s===s&&!f.pend&&Date.now()-f.t<1600).map(f=>`<em class="rbfl ${f.v>0?'up':'dn'}">${f.v>0?'+':'−'}${Math.abs(f.v).toLocaleString('sv-SE')}</em>`).join('');
      return `<button class="rbpl ${g.cur===s&&!g.over?'on':''} ${g.out[s]?'out':''} ${g.over&&g.winner===s?'win':''}" data-rb="who" data-s="${s}" style="--c:${t.c}"><span class="rbtk">${t.e}</span><span class="rbnm">${g.over&&g.winner===s?'👑 ':''}${esc(bare(n))}${isAI(s)?' 🤖':''}${mode==='online'&&s===mySeat?' <em>du</em>':''}${g.jail[s]>=0?' 🔒':''}</span><b>${g.out[s]?'konkurs':kr(CS[s])}</b><small>${nP} tomter</small>${fl}</button>`; }).join('')}</div>`;
  }
  function rbHTML(){
    detectBuilds(G);
    const g=G, me=viewSeat(), myTurn=canActG(me)&&g.cur===me&&!g.trade&&(g.ph==='roll'||g.ph==='end');
    const info=`${g.opts.rounds?`Varv ${Math.min(g.round,g.opts.rounds)} av ${g.opts.rounds}`:`Varv ${g.round}`}${g.opts.pot?` · Pott ${kr(g.pot)}`:''}`;
    return headHTML(g)+`<div class="rbwrap"><div class="rbboard">${boardSVG(g)}<div class="rbmid">${midHTML(g)}</div></div></div>
      <div class="rbbar"><button data-rb="manage" ${myTurn||(g.ph==='debt'&&g.debt&&g.debt.s===me&&canActG(me))?'':'disabled'}>🏘️ Förvalta</button><button data-rb="trade" ${myTurn&&active(g).length>1?'':'disabled'}>🤝 Byt</button><button data-rb="log">📜 Händelser</button>${typeof RBFLY!=='undefined'&&RBFLY.ok()?'<button data-rb="fly">🎬 3D</button>':''}<span class="rbinfo">${info}</span></div>
      ${g.over?gOverHTML(g.winner>=0?`${esc(nm(g,g.winner))} äger ${esc(TH(g).name)} – förmögenhet ${kr(worth(g,g.winner))} 🏘️`:'Lika rika – oavgjort!'):''}
      <div class="ghint">Tryck på en ruta för att se lagfarten. Bygg hus när du äger en hel färg – jämnt över färgen.</div>`;
  }

  /* ---------- animationer ---------- */
  function rbMounted(){
    const g=G; if(!g) return;
    // tärningarna rullar en gång per kast
    const rollNew = g.roll && g.roll.t!==diceSeenT; diceSeenT=g.roll?g.roll.t:null;
    if(g.card) setTimeout(()=>{ cardSeenT=g.card&&g.card.t; },50);
    // pjäsen går ruta för ruta
    if(g.mv && g.mv.t!==mvSeenT){
      mvSeenT=g.mv.t; const mv=g.mv;
      if(!g.out[mv.s]){
        const end=tokPos(g,mv.s,mv.to), path=[];
        if(mv.jump||!mv.n) path.push(end);
        else { const dir=mv.n>0?1:-1, N=Math.abs(mv.n); for(let k=1;k<=N;k++){ const i=(mv.from+dir*k+40)%40; path.push(k===N?end:cellCenterBand(i)); } }
        const from = anim&&anim.cur ? anim.cur : cellCenterBand(mv.from);
        anim={s:mv.s, path, k:0, from, cur:from, t0:null, per:path.length>12?95:140, jump:!!mv.jump, start:performance.now()+(rollNew?720:120), end};
        const el=document.getElementById('rbt'+mv.s); if(el) el.setAttribute('transform',`translate(${from.x},${from.y})`);
        const pn=document.querySelector('.rbpanel'); if(pn) pn.classList.add('rbhold');
        if(!animRun){ animRun=true; requestAnimationFrame(animStep); }
      }
    }
    if(typeof RBFLY!=='undefined' && RBFLY.sync) RBFLY.sync();
    if(mgOpen && M().classList.contains('show')){ const sh=M().querySelector('.sheet'); if(sh&&sh.dataset.kind==='rbmanage') openModal(manageHTML(),'rbmanage'); }
  }
  let anim=null, animRun=false;
  function animStep(ts){
    const A=anim; if(!A){ animRun=false; return; }
    if(ts<A.start){ requestAnimationFrame(animStep); return; }
    if(A.t0===null) A.t0=ts;
    const dur=A.jump?420:A.per, f=Math.min(1,(ts-A.t0)/dur), to=A.path[A.k];
    const x=A.from.x+(to.x-A.from.x)*f, y=A.from.y+(to.y-A.from.y)*f-Math.sin(Math.PI*f)*(A.jump?60:22);
    A.cur={x,y};
    const el=document.getElementById('rbt'+A.s); if(el) el.setAttribute('transform',`translate(${x},${y}) scale(${1+Math.sin(Math.PI*f)*.15})`);
    if(f>=1){ A.from=to; A.k++; A.t0=null; tone(640+A.k*12,.035,'sine',.045);
      if(A.k>=A.path.length){ anim=null; animRun=false; const e2=document.getElementById('rbt'+A.s); if(e2) e2.setAttribute('transform',`translate(${A.end.x},${A.end.y}) scale(${A.end.sc||1})`);
        const pn=document.querySelector('.rbpanel'); if(pn) pn.classList.remove('rbhold');
        // pjäsen har gått klart: nu syns pengarna och +/− -siffrorna
        FLOATS.forEach(f=>{ if(f.pend){ f.pend=false; f.t=Date.now(); } }); cashShown=null;
        if(G&&G.kind===KEY&&view==='game') render(); return; } }
    requestAnimationFrame(animStep);
  }
  const cellCenterBand=i=>{ const b=cellBox(i); let x=b.x+b.w/2, y=b.y+b.h/2; if(b.side==='b') y=b.y+b.h*0.62; if(b.side==='t') y=b.y+b.h*0.38; if(b.side==='l') x=b.x+b.w*0.38; if(b.side==='r') x=b.x+b.w*0.62; return {x,y}; };

  /* ---------- lagfarten (tryck på en ruta) ---------- */
  function deedHTML(i){
    const g=G, sp=SP(g)[i], me=viewSeat(), o=g.own[i], T=TH(g);
    const col=sp.t==='prop'?GROUPS[sp.g]:'#334155';
    let body='';
    if(sp.t==='prop') body=`<table class="rbrt"><tr><td>Hyra</td><td>${kr(sp.rent[0])}</td></tr><tr><td>Hel färg (utan hus)</td><td>${kr(sp.rent[0]*2)}</td></tr>${[1,2,3,4].map(k=>`<tr class="${g.hs[i]===k?'on':''}"><td>Med ${k} hus</td><td>${kr(sp.rent[k])}</td></tr>`).join('')}<tr class="${g.hs[i]===5?'on':''}"><td>Med hotell</td><td>${kr(sp.rent[5])}</td></tr></table><p class="rbsmall">Hus kostar ${kr(HC[sp.g])} · hotell ${kr(HC[sp.g])} + 4 hus · belåning ${kr(sp.price/2)}</p>`;
    else if(sp.t==='stn') body=`<table class="rbrt"><tr><td>Ett ${T.stnName.toLowerCase()}</td><td>250 kr</td></tr><tr><td>Två</td><td>500 kr</td></tr><tr><td>Tre</td><td>1 000 kr</td></tr><tr><td>Fyra</td><td>2 000 kr</td></tr></table><p class="rbsmall">Belåning ${kr(sp.price/2)}</p>`;
    else if(sp.t==='util') body=`<p>Äger man ett verk är hyran 40 gånger tärningarnas summa. Äger man båda: 100 gånger.</p><p class="rbsmall">Belåning ${kr(sp.price/2)}</p>`;
    else if(sp.t==='tax') body=`<p>Betala ${kr(sp.amt)}${g.opts.pot?' till potten på Fri parkering':''}.</p>`;
    else if(sp.t==='ch'||sp.t==='cm') body=`<p>Dra ett kort från högen ${esc(sp.t==='ch'?T.chName:T.cmName)}.</p>`;
    else if(sp.t==='go') body=`<p>Varje gång du passerar Start får du ${kr(T.salary)}${g.opts.dbl?', och dubbelt om du landar precis på Start':''}.</p>`;
    else if(sp.t==='jail') body=`<p>Hamnar du här på vanligt sätt är du bara på besök. Sitter du i häktet kan du betala ${kr(T.bail)}, använda ett frikort eller försöka slå dubbelt i tre turer.</p>`;
    else if(sp.t==='park') body=`<p>${g.opts.pot?`Här samlas skatter och böter. Den som landar här tar potten: ${kr(g.pot)}.`:'Vila benen. Här händer ingenting.'}</p>`;
    else if(sp.t==='gojail') body=`<p>Gå direkt till häktet. Du passerar inte Start.</p>`;
    const owner = OWNABLE(sp.t) ? `<p class="rbown">${o>=0?`Ägs av <b style="color:${tokOf(g,o).c}">${tokOf(g,o).e} ${esc(nm(g,o))}</b>${g.mort[i]?' · <b>belånad</b>':''}${g.hs[i]?` · ${g.hs[i]===5?'hotell':g.hs[i]+' hus'}`:''}`:'Ingen äger den än'}</p>` : '';
    const mine = o===me && canActG(me) && (g.cur===me && (g.ph==='roll'||g.ph==='end') && !g.trade || g.ph==='debt'&&g.debt&&g.debt.s===me);
    const act = mine ? `<div class="btns">${rowBtns(g,me,i)}</div>` : '';
    return `<div class="rbdeedbig"><div class="rbdh" style="background:${col}">${sp.t==='prop'?'Lagfart':esc(sp.t==='stn'?T.stnName:'')}<b>${esc(sp.n)}</b>${OWNABLE(sp.t)?`<span>${kr(sp.price)}</span>`:''}</div>${body}${owner}${act}</div><div class="btns"><button data-act="close">Stäng</button></div>`;
  }
  function rowBtns(g,s,i){
    const sp=SP(g)[i], debt=g.ph==='debt'; let h='';
    if(sp.t==='prop' && !debt) h+=`<button data-rbm="build" data-i="${i}" ${canBuild(g,s,i)?'':'disabled'}>＋ ${g.hs[i]===4?'Hotell':'Hus'}</button>`;
    if(sp.t==='prop') h+=`<button data-rbm="sell" data-i="${i}" ${canSell(g,s,i)?'':'disabled'}>－ Sälj</button>`;
    if(g.mort[i]){ if(!debt) h+=`<button data-rbm="unmort" data-i="${i}" ${canUnmort(g,s,i)?'':'disabled'}>Lös lån ${kr(unmortCost(g,i))}</button>`; }
    else h+=`<button data-rbm="mort" data-i="${i}" ${canMort(g,s,i)?'':'disabled'}>Belåna +${kr(mortVal(g,i))}</button>`;
    return h;
  }
  /* ---------- förvalta ---------- */
  function manageHTML(){
    const g=G, me=viewSeat(), sp=SP(g);
    const mine=sp.map((s,i)=>i).filter(i=>g.own[i]===me);
    const debt=g.ph==='debt'&&g.debt&&g.debt.s===me;
    let h=`<h3>🏘️ Förvalta</h3><p class="rbsmall">Kontanter <b>${kr(g.cash[me])}</b>${debt?` · skuld <b>${kr(g.debt.pays.reduce((x,p)=>x+p[1],0))}</b>`:''} · hus kvar i banken ${HOUSES-housesUsed(g)} · hotell ${HOTELS-hotelsUsed(g)}</p>`;
    if(!mine.length) h+='<p>Du äger inga tomter än.</p>';
    const groups={}; mine.forEach(i=>{ const k=sp[i].t==='prop'?sp[i].g:sp[i].t; (groups[k]=groups[k]||[]).push(i); });
    Object.entries(groups).forEach(([k,list])=>{ const full = GROUPS[k] && ownsAll(g,me,k);
      h+=`<div class="rbgrp" style="--c:${GROUPS[k]||'#64748b'}"><div class="rbgh">${GROUPS[k]?(full?'Hel färg ✨':`${list.length} av ${grpIdx(g,k).length}`):k==='stn'?TH(g).stnName+'n':'Verk'}</div>`+
        list.map(i=>`<div class="rbrow"><div><b>${esc(sp[i].n)}</b><small>${g.mort[i]?'belånad':sp[i].t==='prop'?(g.hs[i]===5?'🏨 hotell':g.hs[i]?'🏠'.repeat(g.hs[i]):'inga hus'):''}</small></div><div class="rbrb">${rowBtns(g,me,i)}</div></div>`).join('')+'</div>'; });
    h+=`<div class="btns"><button data-act="close">Klar</button>${debt?'':`<button class="rbdanger" data-rb="quit">🏳️ Ge upp</button>`}</div>`;
    return h;
  }
  /* ---------- byteshandel ---------- */
  let TD=null;
  function tradeHTML(){
    const g=G, me=viewSeat(), sp=SP(g), others=active(g).filter(s=>s!==me);
    if(!TD||!others.includes(TD.to)) TD={to:others[0], give:{p:[],c:0,j:0}, get:{p:[],c:0,j:0}};
    const list=(s,side)=>sp.map((x,i)=>i).filter(i=>tradeable(g,s,i)).map(i=>`<button class="rbpick ${TD[side].p.includes(i)?'sel':''}" data-rbt="p" data-side="${side}" data-i="${i}" style="--c:${sp[i].t==='prop'?GROUPS[sp[i].g]:'#64748b'}">${esc(sp[i].n)}${g.mort[i]?' <small>belånad</small>':''}</button>`).join('')||'<p class="rbsmall">Inga tomter att byta</p>';
    const jc=(s,side)=>g.jc[s].length?`<label class="rbchk"><input type="checkbox" data-rbt="j" data-side="${side}" ${TD[side].j?'checked':''}> 🎟️ Frikort</label>`:'';
    return `<h3>🤝 Föreslå ett byte</h3>
      <div class="seg">${others.map(s=>`<button data-rbt="to" data-s="${s}" class="${TD.to===s?'sel':''}">${tokOf(g,s).e} ${esc(nm(g,s))}</button>`).join('')}</div>
      <div class="rbtcols"><div><h4>Du ger</h4>${list(me,'give')}<label>Pengar (du har ${kr(g.cash[me])})</label><input type="number" inputmode="numeric" min="0" step="100" data-rbt="c" data-side="give" value="${TD.give.c||''}" placeholder="0">${jc(me,'give')}</div>
      <div><h4>Du får</h4>${list(TD.to,'get')}<label>Pengar (har ${kr(g.cash[TD.to])})</label><input type="number" inputmode="numeric" min="0" step="100" data-rbt="c" data-side="get" value="${TD.get.c||''}" placeholder="0">${jc(TD.to,'get')}</div></div>
      <div class="btns"><button class="pri" data-rbt="send">Skicka förslaget</button><button data-act="close">Avbryt</button></div>`;
  }
  function whoHTML(s){
    const g=G, sp=SP(g), mine=sp.map((x,i)=>i).filter(i=>g.own[i]===s), t=tokOf(g,s);
    return `<h3>${t.e} ${esc(nm(g,s))}</h3><p>Kontanter <b>${kr(g.cash[s])}</b> · förmögenhet <b>${kr(worth(g,s))}</b>${g.jc[s].length?` · 🎟️ ${g.jc[s].length} frikort`:''}${g.jail[s]>=0?' · 🔒 i häktet':''}</p>
      ${mine.length?`<div class="rbtaglist">${mine.map(i=>`<span class="rbtag" style="--c:${sp[i].t==='prop'?GROUPS[sp[i].g]:'#64748b'}">${esc(sp[i].n)}${g.hs[i]?(g.hs[i]===5?' 🏨':' '+'🏠'.repeat(g.hs[i])):''}${g.mort[i]?' (belånad)':''}</span>`).join('')}</div>`:'<p>Inga tomter än.</p>'}
      <div class="btns"><button data-act="close">Stäng</button></div>`;
  }

  /* ---------- klick ---------- */
  document.addEventListener('click',e=>{
    if(!G || G.kind!==KEY || view!=='game') return;
    const me=viewSeat();
    const c=e.target.closest('[data-rbc]'); if(c && !e.target.closest('.rbmid')){ sfx.bubble(); openModal(deedHTML(+c.dataset.rbc),'rbdeed'); return; }
    const b=e.target.closest('[data-rb]'); if(!b) return;
    const a=b.dataset.rb; if(b.disabled) return;
    if(a==='manage'){ mgOpen=true; openModal(manageHTML(),'rbmanage'); return; }
    if(a==='trade'){ TD=null; openModal(tradeHTML(),'rbtrade'); return; }
    if(a==='fly'){ RBFLY.open(); return; }
    if(a==='log'){ openModal(`<h3>📜 Händelser</h3><div class="rblog">${G.log.map(m=>`<p>${esc(m)}</p>`).join('')}</div><div class="btns"><button data-act="close">Stäng</button></div>`,'rblog'); return; }
    if(a==='who'){ openModal(whoHTML(+b.dataset.s),'rbwho'); return; }
    if(a==='quit'){ if(!confirmQuit) { confirmQuit=true; b.textContent='Säker? Tryck igen'; setTimeout(()=>confirmQuit=false,3000); return; } confirmQuit=false; closeModal(); doAct({type:'quit', seat:me}); return; }
    if(a==='bid'){ doAct({type:'bid', amt:+b.dataset.v, seat:me}); return; }
    if(a==='tok'){ doAct({type:'tok', t:+b.dataset.t, seat:me}); sfx.bubble(); return; }
    if(a==='bankrupt'){ if(!confirmQuit){ confirmQuit=true; b.textContent='Säker? Tryck igen'; setTimeout(()=>confirmQuit=false,3000); return; } confirmQuit=false; }
    if(a==='flip'||a==='cardok'){ doAct({type:a, seat:me}); if(a==='flip') sfx.pick&&sfx.pick(); return; }
    if(['roll','bail','jcard','buy','decline','end','apass','paydebt','bankrupt','accept','reject','cancel'].includes(a)){ doAct({type:a, seat:me}); }
  });
  let confirmQuit=false;
  document.addEventListener('click',e=>{
    if(!G || G.kind!==KEY) return;
    const b=e.target.closest('[data-rbm]'); if(!b||b.disabled) return;
    doAct({type:b.dataset.rbm, sp:+b.dataset.i, seat:viewSeat()});
    const sh=M().querySelector('.sheet');
    setTimeout(()=>{ if(!M().classList.contains('show')) return; const k=sh&&sh.dataset.kind; if(k==='rbmanage') openModal(manageHTML(),'rbmanage'); else if(k==='rbdeed') openModal(deedHTML(+b.dataset.i),'rbdeed'); },30);
  });
  document.addEventListener('click',e=>{
    if(!G || G.kind!==KEY) return;
    const b=e.target.closest('[data-rbt]'); if(!b||!TD) return;
    const k=b.dataset.rbt;
    if(k==='to'){ TD={to:+b.dataset.s, give:{p:[],c:TD.give.c,j:0}, get:{p:[],c:0,j:0}}; openModal(tradeHTML(),'rbtrade'); return; }
    if(k==='p'){ const L=TD[b.dataset.side].p, i=+b.dataset.i, x=L.indexOf(i); if(x>=0) L.splice(x,1); else L.push(i); sfx.bubble(); openModal(tradeHTML(),'rbtrade'); return; }
    if(k==='send'){
      const g=G, me=viewSeat(); readTD();
      if(!TD.give.p.length&&!TD.get.p.length&&!TD.give.j&&!TD.get.j){ toast('Välj minst en tomt eller ett frikort 🏘️'); return; }
      if(TD.give.c>g.cash[me]){ toast('Du har inte så mycket pengar'); return; }
      if(TD.get.c>g.cash[TD.to]){ toast(`${nm(g,TD.to)} har inte så mycket pengar`); return; }
      closeModal(); doAct({type:'offer', to:TD.to, give:cl(TD.give), get:cl(TD.get), seat:me}); TD=null;
    }
  });
  document.addEventListener('change',e=>{ if(!G||G.kind!==KEY||!TD) return; const b=e.target.closest('[data-rbt]'); if(!b) return; if(b.dataset.rbt==='j') TD[b.dataset.side].j=b.checked?1:0; if(b.dataset.rbt==='c') readTD(); });
  function readTD(){ document.querySelectorAll('#modal input[data-rbt="c"]').forEach(inp=>{ const v=Math.max(0,Math.round((+inp.value||0)/10)*10); TD[inp.dataset.side].c=Math.min(v,1e7); }); }

  /* ---------- meny ---------- */
  let botN=2;
  function showMenu(){
    const o=readOpts();
    const len=[[0,'Hela vägen'],[15,'15 varv'],[25,'25 varv']];
    openModal(`<div class="rbmenu"><div class="rbmlogo">RACKARBERG</div><p>Köp gator i ${esc(THEMES[o.theme].name)}, bygg hus och hotell och ta ut hyra. Byt tomter med varandra och se till att inte gå i konkurs. Dyrast av allt: ${esc(readNames()[39]||THEMES[o.theme].sp[39].n)}.</p>
      <label>Ditt namn</label><input id="nm" maxlength="14" value="${esc(lsGet('ry_name')||'')}" placeholder="Ditt namn">
      <label>Stad</label><div class="seg">${THEME_ORDER.map(k=>`<button data-rbo="theme" data-v="${k}" class="${o.theme===k?'sel':''}">${esc(THEMES[k].name)}</button>`).join('')}<button disabled>Fler kommer</button></div>
      <label>Hur långt?</label><div class="seg">${len.map(([v,t])=>`<button data-rbo="rounds" data-v="${v}" class="${o.rounds===v?'sel':''}">${t}</button>`).join('')}</div>
      <p class="rbsmall">${o.rounds?`Efter ${o.rounds} varv vinner den som har störst förmögenhet (pengar + tomter + hus).`:'Spelet pågår tills alla utom en har gått i konkurs.'}</p>
      <label>Egna namn på de två dyraste gatorna <small>(valfritt – sparas bara här och följer med partiet)</small></label>
      <div class="rbnames"><input id="rbn39" maxlength="22" placeholder="${esc(THEMES[o.theme].sp[39].n)} (dyrast)" value="${esc(readNames()[39])}"><input id="rbn37" maxlength="22" placeholder="${esc(THEMES[o.theme].sp[37].n)}" value="${esc(readNames()[37])}"></div>
      <label>Husregler</label>
      <label class="rbchk"><input type="checkbox" data-rbo="pot" ${o.pot?'checked':''}> 🅿️ Skatter och böter i en pott på Fri parkering</label>
      <label class="rbchk"><input type="checkbox" data-rbo="dbl" ${o.dbl?'checked':''}> 💰 Dubbel lön när man landar precis på Start</label>
      <label class="rbchk"><input type="checkbox" data-rbo="noauc" ${o.noauc?'checked':''}> 🚫 Ingen auktion när någon avstår</label>
      <label>Hur många datorspelare?</label><div class="seg">${[1,2,3,4,5].map(n=>`<button data-rbo="bots" data-v="${n}" class="${botN===n?'sel':''}">${n}</button>`).join('')}</div>
      <label>Hur bra är de?</label><div class="seg" id="segg">${gLevelHTML()}</div>
      <div class="btns" style="flex-direction:column"><button class="pri" data-rbmenu="ai">🤖 Spela mot datorn</button>${HOT.btn('data-rbmenu="hot"')}
        <button class="pri" data-rbmenu="host" style="background:linear-gradient(135deg,#f472b6,#a855f7)">🚀 Bjud in kompisar (2–6 spelare)</button>
        <button data-act="close">Avbryt</button></div></div>`,'rbmenu');
  }
  document.addEventListener('click',e=>{
    const ob=e.target.closest('button[data-rbo]'); if(ob){ const k=ob.dataset.rbo, v=ob.dataset.v; if(k==='bots') botN=+v; else { const o=readOpts(); o[k]= k==='rounds'?+v:v; saveOpts(o); } sfx.bubble(); keepName(); showMenu(); return; }
    const b=e.target.closest('[data-rbmenu]'); if(!b) return; keepStreets();
    const n=(document.getElementById('nm')?.value||'').trim();
    if(b.dataset.rbmenu==='hot'){ HOT.names(KEY, n); return; }
    if(b.dataset.rbmenu==='ai'){ const nmv=n||'Du'; lsSet('ry_name',nmv); unlockAudio(); startGameLocal(KEY, nmv, gLevel, botN); }
    if(b.dataset.rbmenu==='host'){ if(!n){ toast('Skriv ditt namn 🐬'); return; } lsSet('ry_name',n); unlockAudio(); closeModal(); hostGame(n,'free',KEY); }
  });
  document.addEventListener('change',e=>{ const c=e.target.closest('input[data-rbo]'); if(!c) return; const o=readOpts(); o[c.dataset.rbo]=c.checked; saveOpts(o); sfx.bubble(); });
  function keepStreets(){ const a=document.getElementById('rbn39'), b=document.getElementById('rbn37'); if(!a||!b) return; lsSet('rb_names',JSON.stringify({39:cleanName(a.value),37:cleanName(b.value)})); }
  document.addEventListener('input',e=>{ if(e.target&&(e.target.id==='rbn39'||e.target.id==='rbn37')) keepStreets(); });
  function keepName(){ const v=document.getElementById('nm'); if(v&&v.value.trim()) lsSet('ry_name',v.value.trim()); }

  /* ---------- stil ---------- */
  const st=document.createElement('style'); st.textContent=`
.rbhead{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:5px;margin:2px 0 8px}
.rbhead.many .rbtk{width:24px;height:24px;font-size:14px}.rbhead.many .rbpl b{font-size:12.5px}.rbhead.many .rbnm{font-size:12px}
.rbpl{position:relative;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto auto;column-gap:7px;text-align:left;padding:6px 9px 6px 7px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(8,13,32,.78);color:inherit;font:inherit;cursor:pointer;overflow:visible;min-width:0}
.rbpl.on{border-color:var(--c);box-shadow:0 0 0 2px var(--c),0 0 18px -4px var(--c)}
.rbpl.out{opacity:.45;filter:grayscale(.7)}
.rbpl.win{box-shadow:0 0 0 2px #facc15,0 0 22px -2px #facc15}
.rbtk{grid-row:1/4;align-self:center;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:17px;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),transparent 45%),var(--c);border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.rbnm{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rbnm em{font-style:normal;opacity:.6;font-size:11px}
.rbpl b{font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap}.rbpl small{font-size:10.5px;opacity:.65}
.rbfl{position:absolute;right:8px;top:-4px;font-style:normal;font-weight:700;font-size:13px;pointer-events:none;animation:rbfl 1.6s ease-out forwards;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.rbfl.up{color:#4ade80}.rbfl.dn{color:#f87171}
@keyframes rbfl{0%{opacity:0;transform:translateY(8px)}15%{opacity:1;transform:translateY(0)}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
.rbwrap{width:100%;max-width:min(720px,100%,calc(100vh - 300px));max-width:min(720px,100%,calc(100dvh - 300px));margin:0 auto}
.rbboard{position:relative;width:100%;aspect-ratio:1/1;filter:drop-shadow(0 14px 28px rgba(0,0,0,.5))}
.rbsvg{width:100%;height:100%;display:block;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.rbcell{fill:#f6f0df;stroke:#3b2a17;stroke-width:1.6}
.rbc{cursor:pointer}.rbc:hover .rbcell{fill:#fff8e6}
.rbn{font-family:Fredoka,system-ui,sans-serif;font-weight:600;fill:#2b1d0e;text-anchor:middle}
.rbp{font-family:Fredoka,system-ui,sans-serif;font-weight:500;font-size:13px;fill:#5b4630;text-anchor:middle}
.rbcorner{font-family:Fredoka,system-ui,sans-serif;font-weight:700;fill:#2b1d0e;text-anchor:middle;letter-spacing:.5px}
.rblogo{font-family:Fredoka,system-ui,sans-serif;font-weight:700;font-size:66px;letter-spacing:4px;fill:url(#rbgold);stroke:#5b2a0a;stroke-width:2.2;paint-order:stroke;filter:drop-shadow(0 3px 3px rgba(0,0,0,.5))}
.rblogo2{font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:20px;letter-spacing:12px;fill:#fde7c7;opacity:.9}
.rbhl{fill:none;stroke-width:5;stroke-dasharray:10 7;animation:rbhl 1.2s linear infinite;pointer-events:none}
@keyframes rbhl{to{stroke-dashoffset:-34}}
.rbpop{transform-box:fill-box;transform-origin:50% 100%;animation:rbpop2 1.1s cubic-bezier(.2,.8,.3,1.25) both}
@keyframes rbpop2{0%{transform:translateY(-60px) scale(2.2);opacity:0}35%{opacity:1}55%{transform:translateY(0) scale(1.35,.7)}75%{transform:translateY(-6px) scale(.92,1.12)}100%{transform:none}}
.rbbring{fill:rgba(250,204,21,.18);stroke-width:6;pointer-events:none;animation:rbbring 1.9s ease-out both}
@keyframes rbbring{0%{opacity:0;stroke-width:14}15%{opacity:1}70%{opacity:.9}100%{opacity:0;stroke-width:4}}
.rbblab{pointer-events:none;transform-box:fill-box;transform-origin:50% 50%;animation:rbblab 1.9s ease-out both}
@keyframes rbblab{0%{opacity:0;transform:translateY(10px) scale(.6)}15%{opacity:1;transform:translateY(-10px) scale(1.08)}30%{transform:translateY(-16px) scale(1)}80%{opacity:1;transform:translateY(-34px)}100%{opacity:0;transform:translateY(-46px)}}
.rbblab > g{transform-box:fill-box}
.rbtok{pointer-events:none;filter:drop-shadow(0 3px 3px rgba(0,0,0,.45))}
.rbtok.cur circle:first-of-type{animation:rbpulse 1.4s ease-in-out infinite}
@keyframes rbpulse{50%{stroke-width:6}}
.rbmid{position:absolute;left:16.4%;right:16.4%;top:28%;bottom:15.4%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;pointer-events:none}
.rbmid > *{pointer-events:auto}
.rbtokpick{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:4px 0 0}
.rbtokpick button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px 3px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.07);color:#fff;font:inherit}
.rbtokpick span{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--c);border:2.5px solid #fff;font-size:17px;box-shadow:0 3px 8px rgba(0,0,0,.4)}
.rbtokpick small{font-size:10.5px;line-height:1.1;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.rbtokpick button:not(:disabled):hover,.rbtokpick button:not(:disabled):active{border-color:var(--c);background:rgba(255,255,255,.16)}
.rbtokpick button.taken{opacity:.45}.rbtokpick button:disabled:not(.taken){opacity:.8}
.rbpwrap{position:relative;width:100%;min-height:0;max-height:100%;flex:0 1 auto;display:flex;flex-direction:column}
.rbpwrap>.rbpanel{max-height:none;min-height:0;flex:0 1 auto}
.rbturn{position:absolute;z-index:2;left:50%;top:0;transform:translate(-50%,-55%);white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:5px;margin:0;padding:2px 10px 2px 3px;width:max-content;max-width:100%;border-radius:99px;font-weight:700;font-size:13px;line-height:1.2;background:var(--c);color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45);box-shadow:0 2px 8px rgba(0,0,0,.35)}
.rbturn span{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,.9);font-size:12px;text-shadow:none}
.rbpanel.hasturn{padding-top:13px}
.rbturn.me{animation:rbturnp 1.6s ease-in-out infinite}@keyframes rbturnp{50%{box-shadow:0 0 0 4px rgba(255,255,255,.35),0 2px 12px var(--c)}}
.rbpanel{width:100%;max-height:100%;overflow:auto;padding:8px 10px;border-radius:16px;background:rgba(10,16,36,.72);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#f1f5f9;text-align:center;font-size:13px;transition:opacity .25s}
body.w-gl .rbpanel{backdrop-filter:none;background:rgba(10,16,36,.86)}
.rbpanel.rbhold .rbbtns,.rbpanel.rbhold .rbdeed,.rbpanel.rbhold .rbcard{opacity:0;pointer-events:none}
.rbmsg{line-height:1.3}
.rbwait{opacity:.75;margin-top:4px;font-size:12.5px}
.rbwho i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px}
.rbbtns{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:7px;transition:opacity .3s}
.rbbtns button{flex:1 1 auto;min-width:0;padding:9px 12px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.1);color:#fff;font:inherit;font-weight:600;font-size:14px;cursor:pointer}
.rbbtns button.pri{background:linear-gradient(135deg,#f59e0b,#d97706);border-color:#fbbf24;color:#1c1003}
.rbbtns button:disabled{opacity:.4}
.rbroll{font-size:16px!important;padding:11px 18px!important}
.rbdanger{background:rgba(220,38,38,.25)!important;border-color:#ef4444!important}
.rbdeed{width:min(220px,100%);margin:2px auto 0;border-radius:10px;overflow:hidden;background:#fbf7ea;color:#2b1d0e;box-shadow:0 6px 18px rgba(0,0,0,.45);transition:opacity .3s;animation:rbpop .35s ease-out}
.rbdh{padding:5px 8px 6px;color:#fff;font-size:10px;text-transform:uppercase;letter-spacing:1px;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.rbdh b{display:block;font-size:15px;text-transform:none;letter-spacing:0}
.rbdb{padding:5px 8px 7px;font-size:11.5px;line-height:1.35}
.rbprice{font-weight:700;font-size:15px;margin-top:3px}
.rbcard{width:min(240px,100%);margin:0 auto 4px;padding:8px 10px;border-radius:12px;background:linear-gradient(160deg,#fff7e6,#fde9c4);color:#3b2a17;box-shadow:0 6px 18px rgba(0,0,0,.45);transition:opacity .3s}
.rbcard.cm{background:linear-gradient(160deg,#eef4ff,#c7d8ff)}
.rbcard.flip{animation:rbflip .6s ease-out}
.rbcard.back{background:repeating-linear-gradient(45deg,#e11d48 0 8px,#be123c 8px 16px);color:#fff;padding:5px}
.rbcard.back.cm{background:repeating-linear-gradient(45deg,#2563eb 0 8px,#1d4ed8 8px 16px)}
.rbcb{border:2px solid rgba(255,255,255,.85);border-radius:9px;padding:12px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;background:rgba(0,0,0,.12)}
.rbcb span{font-size:30px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))}.rbcb b{font-size:14px;letter-spacing:.5px;text-transform:uppercase;text-shadow:0 1px 2px rgba(0,0,0,.4)}
.rbcard.back{animation:rbdeal .5s cubic-bezier(.3,1.4,.6,1)}@keyframes rbdeal{from{transform:translateY(-40px) rotate(-12deg) scale(.7);opacity:0}}
.rbch{font-weight:700;font-size:12px;letter-spacing:.5px;text-transform:uppercase;opacity:.8}
.rbcard p{margin:4px 0 0;font-size:13px;line-height:1.3}
@keyframes rbflip{0%{transform:perspective(600px) rotateY(90deg) scale(.8);opacity:0}100%{transform:none;opacity:1}}
@keyframes rbpop{0%{transform:scale(.85);opacity:0}100%{transform:none;opacity:1}}
.rbbid{font-size:20px;font-weight:700;margin:4px 0}.rbbid small{display:block;font-size:12px;font-weight:500;opacity:.8}
.rblive{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}
.rblive span{font-size:11.5px;padding:2px 7px;border-radius:999px;border:1px solid var(--c);opacity:.7}.rblive span.on{opacity:1;background:var(--c)}
.rbtrade{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;text-align:left}
.rbtrade small{display:block;opacity:.7;margin-bottom:2px}
.rbtag{display:inline-block;margin:2px 3px 0 0;padding:2px 7px;border-radius:7px;font-size:11.5px;background:rgba(255,255,255,.1);border-left:4px solid var(--c,#94a3b8)}
.rbtaglist{display:flex;flex-wrap:wrap;gap:4px}
.rbdice{display:flex;gap:14px;justify-content:center;perspective:500px;height:42px;flex:none}
.rbdie{width:38px;height:38px}
.rbcube{width:100%;height:100%;position:relative;transform-style:preserve-3d;transform:var(--fin)}
.rbdie.spin .rbcube{animation:rbspin .75s cubic-bezier(.2,.7,.25,1) both;animation-delay:var(--d)}
@keyframes rbspin{0%{transform:translateY(-40px) rotateX(560deg) rotateY(380deg) rotateZ(120deg)}60%{transform:translateY(4px) rotateX(20deg) rotateY(-12deg)}100%{transform:var(--fin)}}
.rbf{position:absolute;inset:0;border-radius:8px;background:radial-gradient(circle at 30% 25%,#fff,#f1ece0 70%,#ddd3bd);box-shadow:inset 0 0 6px rgba(0,0,0,.18);backface-visibility:hidden}
.rbf i{position:absolute;width:20%;height:20%;margin:-10% 0 0 -10%;border-radius:50%;background:radial-gradient(circle at 40% 35%,#5b1d1d,#1c0707)}
.rbf.f1 i{background:radial-gradient(circle at 40% 35%,#ef4444,#7f1d1d);width:26%;height:26%;margin:-13% 0 0 -13%}
.f1{transform:translateZ(19px)}.f6{transform:rotateY(180deg) translateZ(19px)}.f2{transform:rotateY(90deg) translateZ(19px)}.f5{transform:rotateY(-90deg) translateZ(19px)}.f3{transform:rotateX(90deg) translateZ(19px)}.f4{transform:rotateX(-90deg) translateZ(19px)}
.rbbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;margin:10px auto 4px;max-width:720px}
.rbbar button{padding:8px 13px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(8,13,32,.72);color:inherit;font:inherit;font-size:14px;cursor:pointer}
.rbbar button:disabled{opacity:.4}
.rbinfo{font-size:12px;opacity:.7;margin-left:4px}
.rbdeedbig{border-radius:14px;overflow:hidden;background:#fbf7ea;color:#2b1d0e;margin-bottom:8px}
.rbdeedbig .rbdh{padding:10px 14px}.rbdeedbig .rbdh b{font-size:21px}.rbdeedbig .rbdh span{float:right;font-size:15px;font-weight:700;margin-top:-26px;text-transform:none}
.rbdeedbig p{margin:8px 14px}.rbdeedbig .btns{padding:0 10px 10px;flex-wrap:wrap}
.rbdeedbig .btns button{color:#2b1d0e;background:#efe6cc;border-color:#d9c9a0}
.rbrt{width:calc(100% - 28px);margin:8px 14px 0;border-collapse:collapse;font-size:14px}
.rbrt td{padding:3px 0;border-bottom:1px dashed #d8ccaa}.rbrt td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
.rbrt tr.on td{color:#15803d}
.rbsmall{font-size:12.5px;opacity:.75}
.rbown{font-size:14px}
.rbgrp{border-left:5px solid var(--c);border-radius:10px;background:var(--glass);margin:8px 0;padding:6px 8px}
.rbgh{font-size:12px;opacity:.75;margin-bottom:2px}
.rbrow{display:flex;gap:6px;align-items:center;justify-content:space-between;padding:5px 0;border-top:1px solid var(--line)}
.rbrow:first-of-type{border-top:0}
.rbrow b{display:block;font-size:14px}.rbrow small{font-size:12px;opacity:.75}
.rbrb{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end}
.rbrb button{padding:6px 8px;border-radius:9px;border:1px solid var(--line);background:rgba(255,255,255,.08);color:inherit;font:inherit;font-size:12px;cursor:pointer}
.rbrb button:disabled{opacity:.35}
.rbtcols{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.rbtcols h4{margin:8px 0 4px}
.rbpick{display:block;width:100%;text-align:left;margin:3px 0;padding:6px 8px;border-radius:9px;border:1px solid var(--line);border-left:5px solid var(--c);background:rgba(255,255,255,.05);color:inherit;font:inherit;font-size:13px;cursor:pointer}
.rbpick.sel{background:rgba(250,204,21,.22);border-color:#facc15}
.rbnames{display:grid;grid-template-columns:1fr 1fr;gap:6px}.rbnames input{min-width:0}
.rbchk{display:flex!important;gap:10px;align-items:center;font-size:14px;margin:8px 0;line-height:1.3}
.rbchk input{width:22px!important;height:22px;flex:none;margin:0;padding:0;accent-color:#f59e0b}
.rblog p{margin:5px 0;font-size:14px;border-bottom:1px solid var(--line);padding-bottom:5px}
.rbmlogo{font-family:Fredoka,system-ui;font-weight:700;font-size:34px;letter-spacing:3px;text-align:center;background:linear-gradient(#fff4c4,#f5c451 55%,#b7791f);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}
body.desk .rbwrap{max-width:min(860px,100%,calc(100vh - 330px))}
@media (max-width:420px){ .rbpanel{font-size:12px;padding:6px 7px} .rbbtns button{padding:7px 8px;font-size:13px} .rbdice{height:32px;gap:10px} .rbdie{width:30px;height:30px} .f1{transform:translateZ(15px)}.f6{transform:rotateY(180deg) translateZ(15px)}.f2{transform:rotateY(90deg) translateZ(15px)}.f5{transform:rotateY(-90deg) translateZ(15px)}.f3{transform:rotateX(90deg) translateZ(15px)}.f4{transform:rotateX(-90deg) translateZ(15px)} .rbdeed .rbdb{font-size:10.5px} .rbcard p{font-size:12px} }
`; document.head.appendChild(st);

  // spelplanens rutor som en fristående bild (texturen i 3D-vyn): utan ägare, hus och pjäser, med egen stil och typsnitt
  function boardTexSVG(g, font){
    const c=Object.assign({},g,{own:new Array(40).fill(-1),hs:new Array(40).fill(0),mort:new Array(40).fill(0)});
    let cells=''; for(let i=0;i<40;i++) cells+=cellSVG(c,i);
    const css=`${font?`@font-face{font-family:'Fredoka';font-weight:600;src:url(${font}) format('woff2')}`:''}
      .rbcell{fill:#f6f0df;stroke:#3b2a17;stroke-width:1.6}.rbn{font-family:Fredoka,system-ui,sans-serif;font-weight:600;fill:#2b1d0e;text-anchor:middle}
      .rbp{font-family:Fredoka,system-ui,sans-serif;font-weight:600;font-size:13px;fill:#5b4630;text-anchor:middle}.rbcorner{font-family:Fredoka,system-ui,sans-serif;font-weight:700;fill:#2b1d0e;text-anchor:middle}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 1000 1000"><style>${css}</style>
      <defs><linearGradient id="rbgl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <rect width="1000" height="1000" fill="#f6f0df"/>${cells}<rect x="0" y="0" width="1000" height="1000" fill="none" stroke="#3b2a17" stroke-width="4"/><rect x="140" y="140" width="720" height="720" fill="none" stroke="#3b2a17" stroke-width="3"/></svg>`;
  }
  // för tester och 3D-vyn
  // spelets panel i 3D-vyn: spelarna, det som händer och knapparna (utan 2D-tärningar)
  function uiHTML(){ const g=G; if(!g||g.kind!==KEY) return ''; const me=viewSeat(), myTurn=canActG(me)&&g.cur===me&&!g.trade&&(g.ph==='roll'||g.ph==='end');
    const tagD = g.roll ? `<span class="rbfd">🎲 ${g.roll.d[0]} + ${g.roll.d[1]}</span>` : '';
    return headHTML(g)+`<div class="rbfbot">${midHTML(g,{noDice:1,noHold:1})}<div class="rbbar">${tagD}<button data-rb="manage" ${myTurn||(g.ph==='debt'&&g.debt&&g.debt.s===me&&canActG(me))?'':'disabled'}>🏘️ Förvalta</button><button data-rb="trade" ${myTurn&&active(g).length>1?'':'disabled'}>🤝 Byt</button><button data-rb="log">📜</button></div>${g.over?gOverHTML(g.winner>=0?`${esc(nm(g,g.winner))} vann`:'Oavgjort'):''}</div>`; }
  window.RACK={ui:uiHTML, THEMES, apply, waitingFor, aiAct, worth, rentOf, liquid, boardTexSVG, cellBox, TOK, GROUPS, SP, TH, tokIdx};
})();

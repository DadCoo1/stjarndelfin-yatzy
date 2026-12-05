/* =====================================================================
   sista.js – Sista kortet: färg- och sifferkortspel för 2–6 spelare
   Egen design och eget namn. Grundregler: lägg samma färg eller samma
   symbol, Hoppa över, Byt håll, Ta två, Välj färg och Ta fyra (bara
   när man saknar kortets färg). Den som får ett kort kvar ropar
   "Sista!" – glömmer man och någon hinner påpeka det drar man två.
   Valbara regler: stapla +2/+4, dra tills det passar, hoppa in med
   exakt samma kort och sjuan/nollan (byt hand / skicka runt händerna).
   Online: de andras kort och högen skickas aldrig (redact).
   ===================================================================== */
'use strict';
(function(){
  const KEY='sista', now=()=>Date.now();
  const isInt=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
  const COL=[{n:'röd',c:'#e5383b',d:'#8f1d20'},{n:'gul',c:'#f4b400',d:'#9a6a00'},{n:'grön',c:'#2b9d55',d:'#135c30'},{n:'blå',c:'#1f7ae0',d:'#173f8f'}];
  // kortleken: 108 kort. v = 0–9, 'S' (hoppa över), 'R' (byt håll), 'D' (ta två), 'W' (välj färg), 'W4' (ta fyra)
  const CARDS=[]; for(let c=0;c<4;c++){ CARDS.push({c,v:0}); for(let v=1;v<=9;v++){ CARDS.push({c,v}); CARDS.push({c,v}); } for(const v of ['S','R','D']){ CARDS.push({c,v}); CARDS.push({c,v}); } }
  for(let k=0;k<4;k++) CARDS.push({c:4,v:'W'}); for(let k=0;k<4;k++) CARDS.push({c:4,v:'W4'});
  const N=CARDS.length, cd=id=>CARDS[id], wild=id=>CARDS[id].c===4;
  const pts=id=>{ const v=CARDS[id].v; return typeof v==='number'?v:(v==='W'||v==='W4')?50:20; };
  const vName=v=>({S:'Hoppa över',R:'Byt håll',D:'Ta två',W:'Välj färg',W4:'Ta fyra'})[v]??String(v);
  const cName=id=>{ const k=cd(id); return k.c===4?vName(k.v):`${COL[k.c].n} ${vName(k.v)}`; };
  const BOTS=['Blixt 🤖','Stjärna 🤖','Komet 🤖','Nova 🤖','Luna 🤖'];
  const DEF={stack:false, till:false, jump:false, sz:false};
  function readOpts(){ try{ return Object.assign({},DEF,JSON.parse(lsGet('sk_opts'))||{}); }catch(e){ return Object.assign({},DEF); } }
  const saveOpts=o=>lsSet('sk_opts',JSON.stringify(o));

  /* ---------- regler ---------- */
  const alive=(g,s)=>!(g.out||[]).includes(s);
  const top=g=>g.pile[g.pile.length-1];
  function nextSeat(g,from,steps){ const n=g.names.length; let c=from; for(let k=0;k<steps;k++){ let guard=0; do{ c=(c+g.dir+n)%n; }while(!alive(g,c)&&++guard<n); } return c; }
  function refill(g){ if(g.deck.length) return; if(g.pile.length<2) return; const t=g.pile.pop(); g.deck=KIT.shuffle(g.pile); g.pile=[t]; g.reshuf=(g.reshuf||0)+1; }
  function draw(g,s,n){ const got=[]; for(let k=0;k<n;k++){ refill(g); if(!g.deck.length) break; const id=g.deck.pop(); g.hands[s].push(id); got.push(id); } return got; }
  // får kortet läggas just nu?
  function legal(g,s,id){
    const k=cd(id), t=cd(top(g));
    if(g.pend>0){ if(!g.opts.stack) return false; return k.v==='W4' || (k.v==='D' && g.pendT==='D'); }
    if(k.v==='W') return true;
    if(k.v==='W4') return !g.hands[s].some(x=>x!==id && cd(x).c===g.col);       // grundregeln: bara när man saknar färgen
    return k.c===g.col || (t.c!==4 && k.v===t.v);
  }
  const playable=(g,s)=>g.hands[s].filter(id=>legal(g,s,id));
  const same=(a,b)=>{ const x=cd(a), y=cd(b); return x.c!==4 && x.c===y.c && x.v===y.v; };
  function log(g,m){ g.log.unshift(m); if(g.log.length>12) g.log.length=12; }
  const nm=(g,s)=>bare(g.names[s]);

  // effekten av kortet som just lagts (efter ev. färgval eller byte)
  function finish(g,id,seat){
    const k=cd(id), n=g.names.length, live=g.names.filter((_,i)=>alive(g,i)).length;
    g.ph='play'; g.drew=-1; g.wild=null;
    if(!g.hands[seat].length){ endGame(g,seat); return; }
    if(k.v==='S'){ const sk=nextSeat(g,seat,1); g.last.skip=sk; g.cur=nextSeat(g,seat,2); return; }
    if(k.v==='R'){ g.dir*=-1; g.last.rev=1; if(live===2){ g.cur=seat; g.last.skip=nextSeat(g,seat,1); } else g.cur=nextSeat(g,seat,1); return; }
    if(k.v==='D'||k.v==='W4'){ const add=k.v==='D'?2:4;
      if(g.opts.stack){ g.pend+=add; g.pendT=k.v; g.cur=nextSeat(g,seat,1); return; }
      const v=nextSeat(g,seat,1), got=draw(g,v,add); g.last.hit={s:v,n:got.length}; g.cur=nextSeat(g,seat,2); return; }
    g.cur=nextSeat(g,seat,1);
  }
  function endGame(g,s){ g.over=true; g.winner=s; g.ph='over';
    g.points=g.hands.reduce((a,h,i)=>i===s?a:a+h.reduce((b,id)=>b+pts(id),0),0);
    log(g,`🏆 ${nm(g,s)} blev av med sista kortet!`); }
  function rotate(g){ const n=g.names.length, idx=[...Array(n).keys()].filter(i=>alive(g,i)), H=idx.map(i=>g.hands[i]);
    idx.forEach((i,k)=>{ const from=idx[(k-g.dir+idx.length)%idx.length]; g.hands[i]=H[idx.indexOf(from)]; }); }
  function unoCheck(g,s){ if(g.hands[s].length===1){ if(!g.uno||g.uno.s!==s) g.uno={s,called:false,t:now(),rr:Math.random()}; } else if(g.uno&&g.uno.s===s) g.uno=null; }

  function apply(g,a,seat){
    if(a.type==='resign'){ const ok=KIT.resign(g,seat); if(ok&&!g.over){ g.ph='play'; g.drew=-1; g.pend=g.pend||0; } return ok; }
    if(g.over) return false;
    const n=g.names.length; if(!isInt(seat,0,n-1)||!alive(g,seat)) return false;
    // ropa "Sista!" och påpeka
    if(a.type==='call'){ if(!g.uno||g.uno.s!==seat||g.uno.called||g.hands[seat].length!==1) return false; g.uno.called=true; g.last={t:now(),seat,type:'call'}; log(g,`📣 ${nm(g,seat)}: Sista!`); return true; }
    if(a.type==='catch'){ const u=g.uno; if(!u||u.called||u.s===seat||g.hands[u.s].length!==1) return false;
      const got=draw(g,u.s,2); g.uno=null; g.last={t:now(),seat,type:'catch',v:u.s,n:got.length}; log(g,`☝️ ${nm(g,seat)} påpekade att ${nm(g,u.s)} glömde ropa – drar ${got.length}`); return true; }
    // färgval och sjuans byte
    if(a.type==='color'){ if(g.ph!=='color'||seat!==g.cur||!isInt(a.c,0,3)) return false; g.col=a.c; g.last.col=a.c; log(g,`🎨 ${nm(g,seat)} valde ${COL[a.c].n}`); finish(g,g.wild,seat); return true; }
    if(a.type==='swap'){ if(g.ph!=='swap'||seat!==g.cur||!isInt(a.to,0,n-1)||a.to===seat||!alive(g,a.to)) return false;
      [g.hands[seat],g.hands[a.to]]=[g.hands[a.to],g.hands[seat]]; g.last.swap=a.to; log(g,`🔄 ${nm(g,seat)} bytte hand med ${nm(g,a.to)}`);
      unoCheck(g,seat); unoCheck(g,a.to); if(g.uno&&g.uno.s===seat) g.uno.called=true; finish(g,top(g),seat); return true; }
    if(g.ph!=='play') return false;
    if(a.type==='play'){
      const id=a.id; if(!isInt(id,0,N-1)||!g.hands[seat].includes(id)) return false;
      const jumping=!!a.jump && seat!==g.cur;
      if(jumping){ if(!g.opts.jump||g.pend>0||g.drew>=0||!same(id,top(g))) return false; }
      else { if(seat!==g.cur) return false; if(g.drew>=0&&id!==g.drew) return false; if(!legal(g,seat,id)) return false; }
      if(g.uno&&g.uno.s!==seat) g.uno=null;                                   // nästa drag stänger fönstret för att påpeka
      g.hands[seat].splice(g.hands[seat].indexOf(id),1); g.pile.push(id); const k=cd(id);
      if(k.c!==4) g.col=k.c;
      g.last={t:now(),seat,type:'play',id,jump:jumping||undefined}; g.cur=seat;
      log(g,`${jumping?'⚡ ':''}${nm(g,seat)} lade ${cName(id)}${jumping?' (hoppade in)':''}`);
      unoCheck(g,seat); if(g.uno&&g.uno.s===seat&&a.call) g.uno.called=true;
      if(!g.hands[seat].length){ if(k.v==='D'||k.v==='W4'){ const v=nextSeat(g,seat,1), add=(k.v==='D'?2:4)+(g.pend||0); const got=draw(g,v,add); g.last.hit={s:v,n:got.length}; g.pend=0; } endGame(g,seat); return true; }
      if(k.c===4){ g.ph='color'; g.wild=id; return true; }
      if(g.opts.sz&&k.v===7&&g.names.some((_,i)=>i!==seat&&alive(g,i))){ g.ph='swap'; return true; }
      if(g.opts.sz&&k.v===0){ rotate(g); g.last.rot=1; log(g,`🔁 Alla händer skickades vidare`); g.names.forEach((_,i)=>unoCheck(g,i)); if(g.uno) g.uno.called=true; }
      finish(g,id,seat); return true;
    }
    if(seat!==g.cur) return false;
    if(a.type==='draw'){
      if(g.drew>=0) return false;
      if(g.uno&&g.uno.s!==seat) g.uno=null;
      if(g.pend>0){ const got=draw(g,seat,g.pend); g.last={t:now(),seat,type:'take',n:got.length}; log(g,`😬 ${nm(g,seat)} drog ${got.length} kort`); g.pend=0; g.pendT=null; unoCheck(g,seat); g.cur=nextSeat(g,seat,1); return true; }
      let got=[], ok=-1;
      do{ const one=draw(g,seat,1); if(!one.length) break; got.push(one[0]); if(legal(g,seat,one[0])){ ok=one[0]; break; } }while(g.opts.till);
      g.last={t:now(),seat,type:'draw',n:got.length}; unoCheck(g,seat);
      if(ok>=0){ g.drew=ok; return true; }
      log(g,`🂠 ${nm(g,seat)} drog ${got.length>1?got.length+' kort':'ett kort'}`); g.cur=nextSeat(g,seat,1); return true;
    }
    if(a.type==='pass'){ if(g.drew<0) return false; g.drew=-1; log(g,`🂠 ${nm(g,seat)} drog ett kort och stod över`); g.cur=nextSeat(g,seat,1); return true; }
    return false;
  }

  /* ---------- datorspelaren ---------- */
  function bestColor(g,s,rand){ if(rand) return rint(4); const cnt=[0,0,0,0]; g.hands[s].forEach(id=>{ const c=cd(id).c; if(c<4) cnt[c]+=1+(typeof cd(id).v==='number'?0:.4); }); return cnt.indexOf(Math.max(...cnt)); }
  function aiMove(g,s){
    const lv=g.ai[s]||'medium', H=g.hands[s];
    if(g.ph==='color') return {type:'color', c:bestColor(g,s,lv==='easy'&&Math.random()<.5)};
    if(g.ph==='swap'){ const o=g.names.map((_,i)=>i).filter(i=>i!==s&&alive(g,i)); o.sort((a,b)=>g.hands[a].length-g.hands[b].length); return {type:'swap', to: lv==='easy'?o[rint(o.length)]:o[0]}; }
    if(g.drew>=0) return legal(g,s,g.drew)&&(lv!=='easy'||Math.random()<.8) ? {type:'play', id:g.drew, call:callOdds(lv,H.length===2)} : {type:'pass'};
    const L=playable(g,s); if(!L.length) return {type:'draw'};
    let pick;
    if(lv==='easy') pick=L.filter(id=>!wild(id))[0] ?? L[rint(L.length)];
    else {
      const nx=nextSeat(g,s,1), danger=g.hands[nx].length<=2, cnt=[0,0,0,0]; H.forEach(id=>{ const c=cd(id).c; if(c<4) cnt[c]++; });
      const score=id=>{ const k=cd(id); let v=0;
        if(k.v==='W4') v-=40; else if(k.v==='W') v-=25;
        if(k.c<4) v+=cnt[k.c]*3;
        if(['S','R','D'].includes(k.v)) v+= danger?30:(lv==='hard'?-4:2);
        if(k.v==='W4'&&danger) v+=45;
        if(typeof k.v==='number') v+=k.v*.3;
        return v; };
      pick=L.slice().sort((a,b)=>score(b)-score(a))[0];
    }
    return {type:'play', id:pick, call:callOdds(lv,H.length===2)};
  }
  const callOdds=(lv,two)=>two&&Math.random()<({easy:.6,medium:.85,hard:1})[lv];
  // datorspelare som kan påpeka att någon glömt ropa
  function catcher(g){ const u=g.uno; if(!u||u.called||g.hands[u.s].length!==1) return null;
    const c=g.names.map((_,i)=>i).find(i=>i!==u.s&&alive(g,i)&&isAI(i)); if(c==null) return null;
    const odds=({easy:.35,medium:.65,hard:.95})[g.ai[c]||'medium']; return u.rr<odds ? c : null; }
  // datorspelare som hoppar in med exakt samma kort
  function jumper(g){ if(!g.opts.jump||g.ph!=='play'||g.pend>0||g.drew>=0) return null; const t=top(g);
    for(let i=0;i<g.names.length;i++){ if(i===g.cur||!alive(g,i)||!isAI(i)) continue; const id=g.hands[i].find(x=>same(x,t)); if(id!=null&&((g.last&&g.last.t)||0)%7<((g.ai[i]==='hard')?4:2)) return i; } return null; }

  /* ---------- i motorn ---------- */
  GINFO[KEY]={name:'Sista kortet', icon:'🎴', ai:BOTS[0], bots:BOTS, max:6, desc:'Färg- och sifferkort · 2–6 spelare', grad:'linear-gradient(135deg,#e5383b,#f4b400 35%,#2b9d55 65%,#1f7ae0)'};
  KIND[KEY]={
    init(){ return {hands:[],deck:[],pile:[],col:0,dir:1,pend:0,pendT:null,ph:'play',drew:-1,wild:null,uno:null,opts:Object.assign({},DEF),last:null,log:[],points:0}; },
    start(g){
      const o=readOpts(); g.opts={stack:!!o.stack,till:!!o.till,jump:!!o.jump,sz:!!o.sz};
      const d=KIT.shuffle([...Array(N).keys()]), n=g.names.length; g.hands=[]; for(let s=0;s<n;s++) g.hands.push(d.splice(0,7));
      let t; do{ t=d.pop(); if(typeof cd(t).v!=='number'){ d.unshift(t); t=null; } }while(t==null);   // startkortet är alltid ett sifferkort
      g.pile=[t]; g.deck=d; g.col=cd(t).c; g.dir=1; g.pend=0; g.pendT=null; g.ph='play'; g.drew=-1; g.wild=null; g.uno=null; g.out=[]; g.points=0;
      g.cur=g.starter%n; g.last={t:now(),type:'start'}; g.log=[`🎴 Ny giv! Första kortet: ${cName(t)}`];
    },
    redact(g,seat){ g.hands=g.hands.map((h,s)=>s===seat?h:h.map(()=>-1)); g.deck=g.deck.map(()=>-1); if(g.drew>=0&&g.cur!==seat) g.drew=-2; },
    valid(g){
      const n=g.names.length; if(n<1||n>6) return false;
      if(!g.opts||typeof g.opts!=='object'||!Array.isArray(g.log)||g.log.length>14||!g.log.every(m=>typeof m==='string'&&m.length<200)) return false;
      if(g.started===false) return true;
      const ok=a=>Array.isArray(a)&&a.every(x=>isInt(x,-1,N-1));
      if(n<2||!Array.isArray(g.hands)||g.hands.length!==n||!g.hands.every(h=>ok(h)&&h.length<=N)||!ok(g.deck)||!ok(g.pile)||!g.pile.length) return false;
      if(g.hands.reduce((a,h)=>a+h.length,0)+g.deck.length+g.pile.length>N) return false;
      if(!isInt(g.col,0,3)||(g.dir!==1&&g.dir!==-1)||!isInt(g.pend,0,60)||!isInt(g.cur,0,n-1)||!['play','color','swap','over'].includes(g.ph)||!isInt(g.drew,-2,N-1)) return false;
      if(g.uno&&(typeof g.uno!=='object'||!isInt(g.uno.s,0,n-1))) return false;
      return true;
    },
    waitingFor(g){ return g.over?-1:g.cur; },
    scoreOf(g,i){ return g.hands&&g.hands[i]?`${g.hands[i].length} kort`:''; },
    apply,
    aiSeat(g){ if(g.over) return null; const c=catcher(g); if(c!=null) return c; if(isAI(g.cur)) return g.cur; const j=jumper(g); return j; },
    aiDelay(g){ const u=g.uno; if(u&&!u.called) return 1400+rint(900); return 850+rint(500); },
    ai(g,seat){
      if(catcher(g)===seat) return {type:'catch'};
      if(seat!==g.cur){ const id=g.hands[seat].find(x=>same(x,top(g))); return id!=null?{type:'play',id,jump:true,call:g.hands[seat].length===2}:null; }
      return aiMove(g,seat);
    },
    effects(prev,d){
      try{ const L=d.last; if(!L||(prev.last&&prev.last.t===L.t&&prev.last.type===L.type)) return; const me=meSeat();
        if(L.type==='play'){ sfx.pick(); const k=CARDS[L.id]; if(k){ if(k.v==='R') [0,.08].forEach(t=>tone(520-t*800,.12,'triangle',.06,t)); if(k.v==='S') tone(300,.18,'square',.05); if(k.v==='D'||k.v==='W4') [0,.1,.2].forEach(t=>tone(180-t*200,.1,'sawtooth',.05,t)); if(L.jump) toast(`⚡ ${nm(d,L.seat)} hoppade in!`); } }
        if(L.type==='draw'||L.type==='take') tone(700,.05,'sine',.05);
        if(L.type==='call'){ [0,.1,.2].forEach((t,i)=>tone([660,880,1100][i],.12,'triangle',.07,t)); burst=`📣 ${L.seat===me?'Du':nm(d,L.seat)}: Sista!`; burstT=now(); }
        if(L.type==='catch'){ tone(150,.35,'sawtooth',.07); toast(`☝️ ${L.seat===me?'Du':nm(d,L.seat)} påpekade – ${L.v===me?'du':nm(d,L.v)} drar ${L.n}!`,2400); }
        if(d.over&&!prev.over){ setTimeout(()=>{ sfx.win(); sparkles(d.winner===me?50:20); },300); }
        if(d.cur===me&&prev.cur!==me&&!d.over&&mode==='online') sfx.turn();
      }catch(e){}
    },
    html(){ return skHTML(); },
    mounted(){ skMounted(); }
  };
  let burst='', burstT=0;

  /* =====================================================================
     UTSEENDE: egna kort – färgad platta, ljus ram, stor symbol i en bubbla
     ===================================================================== */
  const SYM={
    S:`<svg viewBox="-12 -12 24 24"><circle r="8.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M-6 6L6-6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
    R:`<svg viewBox="-12 -12 24 24"><path d="M-7 1V-3q0-4 4-4h8M2-10l4 3-4 3M7-1v4q0 4-4 4h-8M-2 10l-4-3 4-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    W:`<svg viewBox="-12 -12 24 24"><path d="M0 0L0-10Q7-7 10 0z" fill="#e5383b"/><path d="M0 0L10 0Q7 7 0 10z" fill="#f4b400"/><path d="M0 0L0 10Q-7 7-10 0z" fill="#2b9d55"/><path d="M0 0L-10 0Q-7-7 0-10z" fill="#1f7ae0"/><circle r="3" fill="#fff"/></svg>`
  };
  function face(v){ if(v==='S'||v==='R') return SYM[v]; if(v==='D') return '<b>+2</b>'; if(v==='W') return SYM.W; if(v==='W4') return `<span class="skw4">${SYM.W}<b>+4</b></span>`; return `<b>${v}</b>`; }
  function corner(v){ if(v==='S'||v==='R') return SYM[v]; if(v==='D') return '+2'; if(v==='W') return '★'; if(v==='W4') return '+4'; return String(v); }
  function cardHTML(id,o={}){
    if(id==null||id<0) return `<div class="skc back ${o.cls||''}" ${o.attr||''}><span>🐬</span></div>`;
    const k=cd(id), w=k.c===4, col=w?null:COL[k.c];
    return `<div class="skc ${w?'wild':''} ${o.cls||''}" style="${w?'':`--c:${col.c};--d:${col.d}`};${o.style||''}" ${o.attr||''}>
      <i class="tl">${corner(k.v)}</i><div class="mid${k.v===6||k.v===9?' u':''}">${face(k.v)}</div><i class="br">${corner(k.v)}</i></div>`;
  }
  const viewSeat=()=>{ const m=meSeat(); return m>=0?m:(G?G.cur:0); };
  let callArm=false, lastPlayT=0;
  function skHTML(){
    const g=G, me=viewSeat(), n=g.names.length, my=canActG(me)&&!g.over, myTurn=my&&g.cur===me;
    const order=[]; for(let k=1;k<n;k++) order.push((me+k)%n);
    const age=g.last?now()-g.last.t:9999;
    // motståndarna
    const opp=order.map(s=>{ const h=g.hands[s]||[], u=g.uno&&g.uno.s===s, out=!alive(g,s), cur=g.cur===s&&!g.over;
      const hit=g.last&&g.last.hit&&g.last.hit.s===s&&age<2500, skip=g.last&&g.last.skip===s&&age<2500;
      const backs=Math.min(h.length,8);
      return `<div class="sko ${cur?'on':''} ${out?'out':''}"><div class="skon">${isAI(s)?'🤖 ':''}${esc(nm(g,s))}</div>
        <div class="skfan">${Array.from({length:backs},(_,k)=>`<div class="skmini" style="--k:${k-(backs-1)/2}"></div>`).join('')}</div>
        <div class="skoc">${out?'ute':h.length+' kort'}${u&&g.uno.called?' <em class="skuno">Sista!</em>':''}</div>
        ${u&&!g.uno.called&&my&&me!==s?`<button class="skcatch" data-sk="catch">☝️ Påpeka!</button>`:''}
        ${hit?`<div class="skpop">+${g.last.hit.n}</div>`:''}${skip?`<div class="skpop sk2">⊘</div>`:''}</div>`; }).join('');
    // bordet
    const t=top(g), under=g.pile.slice(-3,-1), fresh=g.last&&g.last.type==='play'&&age<700;
    const fromMe=g.last&&g.last.seat===me;
    const pileH=under.map((id,i)=>cardHTML(id,{cls:'skp under',style:`--r:${(id*37%30)-15}deg`})).join('')+cardHTML(t,{cls:`skp top ${fresh?(fromMe?'flyu':'flyd'):''}`,style:`--r:${(t*53%16)-8}deg;${fresh?`animation-delay:-${age}ms`:''}`});
    const colTxt=COL[g.col];
    const canDraw=myTurn&&g.ph==='play'&&g.drew<0;
    const msg = g.over ? '' : g.ph==='color' ? (g.cur===me&&my?'Välj färg':`${esc(nm(g,g.cur))} väljer färg…`) : g.ph==='swap' ? (g.cur===me&&my?'Byt hand med vem?':`${esc(nm(g,g.cur))} väljer vem att byta med…`)
      : g.pend>0 ? (g.cur===me&&my?`Lägg ${g.pendT==='D'?'Ta två':'Ta fyra'} eller ta ${g.pend} kort`:`${esc(nm(g,g.cur))} ska ta ${g.pend} kort eller lägga på`) : g.drew>=0&&g.cur===me&&my ? 'Lägg kortet du drog – eller stå över' : g.cur===me&&my ? 'Din tur' : `${esc(nm(g,g.cur))}s tur`;
    const table=`<div class="sktable" style="--cc:${colTxt.c}">
      <div class="skdir ${g.dir<0?'ccw':''}"></div>
      <button class="skdeck ${canDraw?'go':''}" data-sk="draw" ${canDraw?'':'disabled'} aria-label="Dra kort">${cardHTML(-1,{cls:'d3'})}${cardHTML(-1,{cls:'d2'})}${cardHTML(-1,{cls:'d1'})}<span class="skdn">${g.deck.length}</span></button>
      <div class="skpile">${pileH}</div>
      <div class="skcol"><i></i>${colTxt.n}${g.pend>0?` <b class="skpend">+${g.pend}</b>`:''}</div>
    </div><div class="skmsg">${msg}</div><div class="sklog">${g.log[0]?esc(g.log[0]):''}</div>`;
    // väljare
    let pick='';
    if(my&&g.cur===me&&g.ph==='color') pick=`<div class="skpick">${COL.map((c,i)=>`<button data-sk="color" data-c="${i}" style="--c:${c.c};--d:${c.d}">${c.n}</button>`).join('')}</div>`;
    if(my&&g.cur===me&&g.ph==='swap') pick=`<div class="skpick sw">${order.filter(s=>alive(g,s)).map(s=>`<button data-sk="swap" data-to="${s}">${esc(nm(g,s))} · ${g.hands[s].length} kort</button>`).join('')}</div>`;
    // min hand
    const H=(g.hands[me]||[]).slice();
    const sorted=H.map((id,i)=>({id,i})).sort((a,b)=>{ const A=cd(a.id), B=cd(b.id); return (A.c-B.c)||(String(A.v).localeCompare(String(B.v),'sv',{numeric:true})); });
    const jumpOk=my&&g.opts.jump&&g.cur!==me&&g.ph==='play'&&!g.pend&&g.drew<0;
    const hand=sorted.map(({id},k)=>{ const can=my&&g.ph==='play'&&((g.cur===me&&(g.drew<0||g.drew===id)&&legal(g,me,id))||(jumpOk&&same(id,t)));
      const newT=g.last&&g.last.seat===me&&(g.last.type==='draw'||g.last.type==='take'||g.last.type==='catch')&&age<900;
      return cardHTML(id,{cls:`skh ${can?'can':''} ${!can&&myTurn&&g.ph==='play'?'dim':''}`,attr:`data-sk="play" data-id="${id}" ${can&&g.cur!==me?'data-jump="1"':''}`,style:`--k:${k}`}); }).join('');
    const two=H.length===2&&myTurn&&g.ph==='play';
    const showCall=my&&((two&&playable(g,me).length)||(g.uno&&g.uno.s===me&&!g.uno.called));
    const bar=`<div class="skbar">${g.drew>=0&&g.cur===me&&my?'<button data-sk="pass">Stå över</button>':''}${g.pend>0&&g.cur===me&&my&&g.ph==='play'?`<button class="pri" data-sk="draw">Ta ${g.pend} kort</button>`:''}${showCall?`<button class="skcall ${callArm||(g.uno&&g.uno.s===me&&g.uno.called)?'on':''}" data-sk="call">📣 Sista!</button>`:''}</div>`;
    const bb = burst&&now()-burstT<1600 ? `<div class="skburst" style="animation-delay:-${now()-burstT}ms">${esc(burst)}</div>` : '';
    return `<div class="skwrap"><div class="skopps n${order.length}">${opp}</div>${table}${pick}<div class="skhand" style="--n:${sorted.length}">${hand}</div>${bar}${bb}
      ${g.over?gOverHTML(`${esc(nm(g,g.winner))} blev av med alla kort 🎴${g.points?` · ${g.points} poäng i de andras händer`:''}`):''}
      <div class="ghint">${g.opts.stack||g.opts.till||g.opts.jump||g.opts.sz?'Extraregler: '+[g.opts.stack&&'stapla +2/+4',g.opts.till&&'dra tills det passar',g.opts.jump&&'hoppa in',g.opts.sz&&'sjuan och nollan'].filter(Boolean).join(', ')+'. ':''}Lägg samma färg eller symbol. Ropa Sista! när du lägger näst sista kortet.</div>${KIT.resignHTML()}</div>`;
  }
  function skMounted(){
    const g=G; if(!g) return;
    if(burst&&now()-burstT<1700){ clearTimeout(skT); skT=setTimeout(()=>{ if(G&&G.kind===KEY&&view==='game') render(); },1700-(now()-burstT)); }
    if(g.uno&&g.uno.s===viewSeat()&&g.uno.called) callArm=false;
  }
  let skT=0;

  /* ---------- klick ---------- */
  document.addEventListener('click',e=>{
    if(!G||G.kind!==KEY||view!=='game') return;
    const b=e.target.closest('[data-sk]'); if(!b||b.disabled) return;
    const a=b.dataset.sk, me=viewSeat();
    if(a==='play'){ const id=+b.dataset.id; if(!b.classList.contains('can')){ if(G.cur===me&&canActG(me)){ b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); buzz(15); } return; }
      doAct({type:'play', id, jump:!!b.dataset.jump, call:callArm, seat:me}); callArm=false; return; }
    if(a==='call'){ if(G.uno&&G.uno.s===me&&!G.uno.called) doAct({type:'call',seat:me}); else { callArm=!callArm; sfx.bubble(); render(); } return; }
    if(a==='color'){ doAct({type:'color', c:+b.dataset.c, seat:me}); return; }
    if(a==='swap'){ doAct({type:'swap', to:+b.dataset.to, seat:me}); return; }
    if(['draw','pass','catch'].includes(a)) doAct({type:a, seat:me});
  });

  /* ---------- meny ---------- */
  const OPTS=[['stack','Stapla +2 och +4','Den som får Ta två eller Ta fyra kan lägga en egen och skicka vidare, så att summan växer.'],
    ['till','Dra tills det passar','Man drar kort tills man får ett som går att lägga.'],
    ['jump','Hoppa in','Har man exakt samma kort som det som ligger överst får man lägga det direkt, även när det inte är ens tur.'],
    ['sz','Sjuan och nollan','En sjua byter hand med valfri spelare. En nolla skickar alla händer ett steg runt.']];
  GINFO[KEY].menu=()=>KIT.menu(KEY,{rules:'Bli först av med alla kort! Lägg samma färg eller samma siffra/symbol. Hoppa över, Byt håll och Ta två riktar sig mot nästa spelare. Välj färg går på allt, Ta fyra bara när du saknar färgen. Tryck 📣 Sista! när du lägger ditt näst sista kort – glömmer du och någon påpekar det drar du två.',
    bots:[1,5],
    extra:()=>{ const o=readOpts(); return `<label>Extraregler <small>(UNO:s grundregler gäller annars)</small></label>${OPTS.map(([k,t,d])=>`<label class="skopt"><input type="checkbox" data-skopt="${k}" ${o[k]?'checked':''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}`; }});
  document.addEventListener('change',e=>{ const c=e.target.closest('input[data-skopt]'); if(!c) return; const o=readOpts(); o[c.dataset.skopt]=c.checked; saveOpts(o); sfx.bubble(); });

  /* ---------- stil ---------- */
  const st=document.createElement('style'); st.textContent=`
.skwrap{position:relative;max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
.skopps{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px}
.sko{position:relative;text-align:center;padding:8px 6px 6px;border-radius:16px;background:rgba(8,13,32,.72);border:1px solid rgba(255,255,255,.14)}
.sko.on{box-shadow:0 0 0 2px #fbbf24,0 0 22px -4px #fbbf24}
.sko.out{opacity:.4}
.skon{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.skfan{position:relative;height:34px;margin:4px auto 2px;width:70px}
.skmini{position:absolute;left:50%;top:2px;width:20px;height:29px;margin-left:-10px;border-radius:4px;background:linear-gradient(150deg,#26336b,#0f1840);border:1.5px solid #fff;transform:translateX(calc(var(--k)*7px)) rotate(calc(var(--k)*7deg));transform-origin:50% 120%;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.skoc{font-size:12px;opacity:.85}
.skuno{font-style:normal;font-weight:700;color:#fbbf24}
.skcatch{margin-top:5px;padding:5px 9px;border-radius:10px;border:0;background:linear-gradient(135deg,#f43f5e,#be123c);color:#fff;font:inherit;font-weight:700;font-size:13px;cursor:pointer;animation:skwob .6s ease-in-out infinite alternate}
@keyframes skwob{to{transform:scale(1.08) rotate(-3deg)}}
.skpop{position:absolute;right:6px;top:-8px;font-weight:800;font-size:20px;color:#f87171;text-shadow:0 2px 6px rgba(0,0,0,.6);animation:skpop 2.4s ease-out both}
.skpop.sk2{color:#fde047;left:6px;right:auto}
@keyframes skpop{0%{opacity:0;transform:scale(.4)}12%{opacity:1;transform:scale(1.3)}25%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
.sktable{position:relative;display:flex;align-items:center;justify-content:center;gap:30px;padding:22px 10px;border-radius:26px;background:radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.08),rgba(0,0,0,.25)),rgba(8,13,32,.55);border:1px solid rgba(255,255,255,.12);min-height:190px;overflow:hidden}
.sktable::before{content:'';position:absolute;inset:-30%;background:radial-gradient(circle at 60% 50%,var(--cc),transparent 45%);opacity:.32;transition:background .5s;pointer-events:none}
.skdir{position:absolute;width:250px;height:250px;left:50%;top:50%;margin:-125px 0 0 -125px;border-radius:50%;border:2px dashed rgba(255,255,255,.18);animation:skspin 14s linear infinite;pointer-events:none}
.skdir::after{content:'➤';position:absolute;top:-12px;left:50%;margin-left:-8px;color:rgba(255,255,255,.5);font-size:16px}
.skdir.ccw{animation-direction:reverse}.skdir.ccw::after{transform:scaleX(-1)}
@keyframes skspin{to{transform:rotate(360deg)}}
.skdeck{position:relative;width:86px;height:124px;border:0;background:none;padding:0;cursor:pointer}
.skdeck .skc{position:absolute;left:0;top:0}.skdeck .d2{transform:translate(3px,-3px)}.skdeck .d3{transform:translate(6px,-6px)}
.skdeck.go .d1{box-shadow:0 0 0 3px #fbbf24,0 6px 16px rgba(0,0,0,.5);animation:skglow 1.2s ease-in-out infinite alternate}
@keyframes skglow{to{transform:translateY(-4px)}}
.skdeck:disabled{cursor:default}
.skdn{position:absolute;right:-8px;bottom:-8px;background:#0b1229;border:1px solid rgba(255,255,255,.3);border-radius:10px;padding:1px 6px;font-size:11px}
.skpile{position:relative;width:86px;height:124px}
.skpile .skc{position:absolute;left:0;top:0;transform:rotate(var(--r))}
.skpile .under{filter:brightness(.8)}
.skpile .top{box-shadow:0 10px 26px rgba(0,0,0,.55)}
.skp.flyu{animation:skflyu .55s cubic-bezier(.2,.8,.3,1) both}
.skp.flyd{animation:skflyd .55s cubic-bezier(.2,.8,.3,1) both}
@keyframes skflyu{0%{transform:translate(0,220px) rotate(25deg) scale(.8);opacity:.3}100%{transform:rotate(var(--r))}}
@keyframes skflyd{0%{transform:translate(0,-200px) rotate(-25deg) scale(.7);opacity:.3}100%{transform:rotate(var(--r))}}
.skcol{position:absolute;left:12px;bottom:10px;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;text-transform:capitalize}
.skcol i{width:16px;height:16px;border-radius:50%;background:var(--cc);box-shadow:0 0 10px var(--cc);border:2px solid #fff}
.skpend{font-size:18px;color:#f87171;margin-left:6px}
.skmsg{text-align:center;font-weight:700;font-size:16px;min-height:20px}
.sklog{text-align:center;font-size:12.5px;opacity:.75;min-height:16px;margin-top:-6px}
.skpick{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.skpick button{padding:14px 4px;border-radius:14px;border:2px solid #fff;background:linear-gradient(160deg,var(--c),var(--d));color:#fff;font:inherit;font-weight:700;font-size:15px;text-transform:capitalize;cursor:pointer;text-shadow:0 1px 3px rgba(0,0,0,.5)}
.skpick.sw{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}.skpick.sw button{background:rgba(255,255,255,.1)}
.skhand{display:flex;justify-content:center;flex-wrap:nowrap;padding:18px 8px 4px;overflow-x:auto;overflow-y:visible;scrollbar-width:none;--hw:min(74px,17vw);container-type:inline-size}
.skhand .skc{margin-left:min(calc(var(--hw)*-.12),calc((min(100vw - 40px,720px) - var(--hw)) / max(var(--n) - 1,1) - var(--hw)));transition:transform .18s}
.skhand .skc{margin-left:min(calc(var(--hw)*-.12),calc((100cqw - 16px - var(--hw)) / max(var(--n) - 1,1) - var(--hw)))}
.skhand .skc:first-child{margin-left:0}
.skhand .skc.can{transform:translateY(-12px);box-shadow:0 0 0 3px #fbbf24,0 8px 18px rgba(0,0,0,.5);cursor:pointer}
.skhand .skc.dim{filter:brightness(.62) saturate(.7)}
.skhand .skc.shake{animation:skshake .35s}
@keyframes skshake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.skbar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;min-height:6px}
.skbar button{padding:10px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(8,13,32,.72);color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer}
.skbar button.pri{background:linear-gradient(135deg,#f43f5e,#be123c)}
.skcall{background:linear-gradient(135deg,#f59e0b,#d97706)!important;color:#1c1003!important;animation:skwob .7s ease-in-out infinite alternate}
.skcall.on{background:linear-gradient(135deg,#22c55e,#15803d)!important;color:#fff!important;animation:none}
.skburst{position:fixed;left:50%;top:40%;z-index:50;transform:translate(-50%,-50%);font-family:Fredoka,system-ui;font-weight:700;font-size:44px;color:#fde047;text-shadow:0 4px 0 #b45309,0 10px 30px rgba(0,0,0,.6);white-space:nowrap;pointer-events:none;animation:skburst 1.6s ease-out both}
@keyframes skburst{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-12deg)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(4deg)}30%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-70%)}}
.skopt{display:flex!important;gap:10px;align-items:flex-start;margin:8px 0;font-size:14px}
.skopt input{width:22px!important;height:22px;flex:none;margin:2px 0 0;accent-color:#f59e0b}
.skopt small{display:block;opacity:.7;font-size:12.5px;margin-top:2px}
/* korten */
.skc{--w:86px;width:var(--w);height:calc(var(--w)*1.44);flex:none;position:relative;border-radius:calc(var(--w)*.13);background:linear-gradient(155deg,var(--c),var(--d));border:calc(var(--w)*.05) solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.45);color:#fff;font-family:Fredoka,system-ui,sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none}
.skhand .skc{--w:var(--hw)}
.skc::before{content:'';position:absolute;inset:8%;border-radius:calc(var(--w)*.09);background:radial-gradient(circle at 30% 20%,rgba(255,255,255,.35),transparent 55%)}
.skc .mid{position:absolute;left:50%;top:50%;width:68%;aspect-ratio:1;transform:translate(-50%,-50%) rotate(-8deg);border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),rgba(255,255,255,.15) 60%,rgba(0,0,0,.08));box-shadow:inset 0 0 0 calc(var(--w)*.025) rgba(255,255,255,.7);display:grid;place-items:center}
.skc .mid b{font-size:calc(var(--w)*.46);font-weight:700;line-height:1;text-shadow:0 2px 0 var(--d),0 0 6px rgba(0,0,0,.35);-webkit-text-stroke:calc(var(--w)*.012) var(--d)}
.skc .mid.u b{text-decoration:underline;text-decoration-thickness:calc(var(--w)*.03)}
.skc .mid svg{width:62%;height:62%;filter:drop-shadow(0 2px 0 var(--d))}
.skc i{position:absolute;font-style:normal;font-weight:700;font-size:calc(var(--w)*.17);line-height:1;text-shadow:0 1px 2px rgba(0,0,0,.4)}
.skc i svg{width:calc(var(--w)*.18);height:calc(var(--w)*.18)}
.skc .tl{left:9%;top:6%}.skc .br{right:9%;bottom:6%;transform:rotate(180deg)}
.skc.wild{background:radial-gradient(circle at 50% 40%,#2a2a3a,#0b0b12);--d:#000}
.skc.wild .mid{background:radial-gradient(circle,rgba(255,255,255,.12),rgba(255,255,255,0) 70%);box-shadow:none}
.skc.wild .mid svg{width:78%;height:78%;filter:drop-shadow(0 0 6px rgba(255,255,255,.35))}
.skw4{position:relative;display:grid;place-items:center;width:100%;height:100%}.skw4 svg{position:absolute;opacity:.85}.skw4 b{position:relative;font-size:calc(var(--w)*.36)!important;-webkit-text-stroke:calc(var(--w)*.014) #000!important;text-shadow:0 2px 0 #000!important}
.skc.back{background:repeating-linear-gradient(45deg,#1d2a6b 0 7px,#22337f 7px 14px);display:grid;place-items:center}
.skc.back::before{inset:10%;border:2px solid rgba(255,255,255,.35);background:radial-gradient(circle,rgba(250,204,21,.25),transparent 60%)}
.skc.back span{position:relative;font-size:calc(var(--w)*.4)}
@media (max-width:420px){ .sktable{gap:20px;padding:16px 6px;min-height:160px} .skdeck,.skpile{width:72px;height:104px} .skdeck .skc,.skpile .skc{--w:72px} .skdir{width:210px;height:210px;margin:-105px 0 0 -105px} .skburst{font-size:34px} }
`; document.head.appendChild(st);

  window.SISTA={apply, legal, CARDS, aiMove};
})();

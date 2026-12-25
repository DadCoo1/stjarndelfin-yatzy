/* =====================================================================
   kortbord.js – det gemensamma kortbordet för Vändtia, Finns i sjön och Hjärter
   Spelets läge ritas som html, men bara det som ändrats byts ut. Kort som byter plats
   flyger dit på riktigt: från en hand, leken, högen eller sjön, och vänds på vägen.
   Varje drag kan visas i flera steg (t.ex. sticket ligger kvar en stund innan det tas hem).
   Element:  data-k = ett kort (c12 känt kort, b1_3 baksida …)   data-m = annat med fast identitet   data-z = en plats
   ===================================================================== */
'use strict';
const BORD=(()=>{
  const DEF={}; let V=null, air=null, cal={f:1,x:0,y:0}, owe=null, speed=1; const log=typeof DEV!=='undefined'&&DEV?[]:null;   // speed och log: bara för testerna
  const has=c=>document.body.classList.contains(c), still=()=>has('mo-av')||document.hidden||!Element.prototype.animate;
  const sigOf=g=>g.id+':'+(g.seq||0)+':'+(g.last?g.last.t:0)+':'+(g.over?1:0);

  /* ---------- byt bara ut det som ändrats ---------- */
  const keyOf=e=>e.nodeType===1?(e.getAttribute('data-k')||e.getAttribute('data-m')):null;
  function morph(a,b){
    if(a.isEqualNode(b)) return;
    for(const t of [...a.attributes]) if(!b.hasAttribute(t.name)) a.removeAttribute(t.name);
    for(const t of [...b.attributes]) if(a.getAttribute(t.name)!==t.value) a.setAttribute(t.name,t.value);
    const keys=new Map(); for(const c of a.children){ const k=keyOf(c); if(k) keys.set(k,c); }
    let cur=a.firstChild;
    for(const n of [...b.childNodes]){ const k=keyOf(n); let m=null;
      if(k){ m=keys.get(k)||null; keys.delete(k); if(m&&m.tagName!==n.tagName) m=null; }
      else { let x=cur; while(x&&keyOf(x)) x=x.nextSibling; if(x&&x.nodeType===n.nodeType&&x.nodeName===n.nodeName) m=x; }
      if(!m){ a.insertBefore(n,cur); continue; }
      if(m===cur) cur=cur.nextSibling; else a.insertBefore(m,cur);
      if(m.nodeType===1) morph(m,n); else if(m.nodeValue!==n.nodeValue) m.nodeValue=n.nodeValue; }
    while(cur){ const x=cur.nextSibling; cur.remove(); cur=x; } }

  /* ---------- var ligger allt på skärmen? ---------- */
  function layer(){ if(!air||!air.isConnected){ air=document.createElement('div'); air.id='kbAir'; air.innerHTML='<i></i>'; document.body.appendChild(air); }
    const q=air.firstChild.getBoundingClientRect(); cal={f:q.width/100||1,x:q.left,y:q.top}; return air; }
  const ang=e=>{ const t=getComputedStyle(e).transform; if(!t||t==='none') return 0; const m=t.match(/matrix\(([^,]+),([^,]+)/); return m?Math.atan2(+m[2],+m[1]):0; };
  function geo(e){ const q=e.getBoundingClientRect(); if(!q.width&&!q.height) return null; let pa=0; for(let x=e.parentElement,i=0;x&&x!==V.root&&i<3;x=x.parentElement,i++) pa+=ang(x);
    return {x:q.left+q.width/2,y:q.top+q.height/2,w:(e.offsetWidth||40)*cal.f,a:pa+ang(e),pa}; }
  function zone(e){ const c=e.querySelectorAll('.pc'); return geo(c.length&&!e.hasAttribute('data-box')?c[c.length>>1]:e); }
  function capture(){ layer(); const k=new Map(), z=new Map();
    V.root.querySelectorAll('[data-k]').forEach(e=>{ const f=V.air.get(e.dataset.k), g=f?f.where():geo(e); if(g){ g.up=!e.classList.contains('back'); g.par=e.parentNode; g.air=!!f; k.set(e.dataset.k,g); } });
    V.root.querySelectorAll('[data-z]').forEach(e=>{ const g=zone(e); if(g) z.set(e.dataset.z,g); }); return {k,z}; }

  /* ---------- ett kort i luften ---------- */
  const EASE='cubic-bezier(.3,.05,.2,1)';
  function fly(o){ const L=layer(), W=Math.max(16,o.to.w/cal.f), H=W*1.42, d=document.createElement('div'); d.className='kb-fly'+(o.delay>150?' q':'')+(W<44?' mi':''); d.style.cssText=`z-index:${o.delay?Math.max(1,3000-Math.round(o.delay)):3001};width:${W}px;height:${H}px;margin:${-H/2}px 0 0 ${-W/2}px;--cw:${W}px`;
    const flip=o.up0!==o.up1&&o.id>=0, face=o.id>=0?DEF.card(o.id):'', back=DEF.card(-1);
    d.innerHTML=`<div class="kb-l"><div class="kb-f ${flip?'two':''}">${flip?face+back:(o.up1&&face)||back}</div></div>`; L.appendChild(d);
    const pos=g=>`translate(${((g.x-cal.x)/cal.f).toFixed(1)}px,${((g.y-cal.y)/cal.f).toFixed(1)}px)`, s0=Math.max(.2,Math.min(3,o.from.w/o.to.w)), dist=Math.hypot(o.to.x-o.from.x,o.to.y-o.from.y);
    const dur=(o.dur||Math.max(230,Math.min(440,210+dist*.42)))*speed, T={duration:dur,delay:(o.delay||0)*speed,fill:'both'}, l=d.firstChild, f=l.firstChild;
    let a0=o.from.a, a1=o.to.a; while(a0-a1>Math.PI/2) a0-=Math.PI; while(a1-a0>Math.PI/2) a0+=Math.PI;   // ett kort ser likadant ut ett halvt varv runt
    const up=has('mo-lugn')?1:1.07+Math.min(.07,dist/6000);
    const an=d.animate([{transform:pos(o.from)},{transform:pos(o.to)}],{...T,easing:EASE});
    l.animate([{transform:`rotate(${a0}rad) scale(${s0})`,easing:'ease-out'},{transform:`rotate(${(a0+a1*2)/3}rad) scale(${(s0+2)/3*up})`,offset:.55,easing:'ease-in'},{transform:`rotate(${a1}rad) scale(1)`}],T);
    if(flip) f.animate([{transform:`perspective(${W*9}px) rotateY(${o.up0?0:180}deg)`},{transform:`perspective(${W*9}px) rotateY(${o.up1?0:180}deg)`}],{...T,easing:'cubic-bezier(.45,.05,.4,1)'});
    if(o.fade) d.animate([{opacity:1},{opacity:1,offset:.75},{opacity:0}],T);
    let hide=null, live=true; if(o.el) hide=o.el.animate([{opacity:0},{opacity:0}],{duration:1,fill:'both'});
    const me={where(){ const q=d.getBoundingClientRect(); return {x:q.left+q.width/2,y:q.top+q.height/2,w:W*cal.f,a:a1,pa:0}; }, to:o.to,
      end(land){ if(!live) return; live=false; d.remove(); if(hide) hide.cancel(); if(o.k&&V&&V.air.get(o.k)===me) V.air.delete(o.k); if(land&&o.snd) o.snd(); }};
    an.onfinish=()=>me.end(true); if(o.k&&V) V.air.set(o.k,me); return dur+(o.delay||0); }

  /* ---------- rita ett läge och låt korten röra sig dit ---------- */
  function draw(D,it={}){
    const P=V.shown, move=D!==P&&!still(), snap=move?capture():null, box=document.createElement('div');
    box.innerHTML=V.def.view(D,V.me); const nw=document.createElement('div'); for(const t of V.root.attributes) nw.setAttribute(t.name,t.value); while(box.firstChild) nw.appendChild(box.firstChild);
    if(move) V.root.classList.add('kb-nt'), nw.classList.add('kb-nt');
    morph(V.root,nw); V.shown=D;
    if(move){ travel(snap,P,D,it); V.root.classList.remove('kb-nt'); }
    if(typeof fitDock==='function') fitDock(); }
  function travel(snap,P,D,it){ const def=V.def, me=V.me, z1=new Map(), root=V.root; layer();
    const Z=n=>{ if(snap.z.has(n)&&P) return snap.z.get(n); return Zn(n); }, Zn=n=>{ if(!z1.has(n)){ const e=root.querySelector(`[data-z="${n}"]`); z1.set(n,e?zone(e):null); } return z1.get(n)||snap.z.get(n)||null; };
    const src=r=>typeof r==='string'?{z:r}:r||null, now=new Map(); root.querySelectorAll('[data-k]').forEach(e=>now.set(e.dataset.k,e));
    const plan=[];
    now.forEach((e,k)=>{ const g=geo(e); if(!g) return; const old=snap.k.get(k), up1=!e.classList.contains('back'), id=k[0]==='c'?+k.slice(1):-1;
      if(old&&old.par===e.parentNode&&!old.air){ const dx=old.x-g.x, dy=old.y-g.y; if(Math.hypot(dx,dy)>1.5&&Math.hypot(dx,dy)<900){ const c=Math.cos(-g.pa), s=Math.sin(-g.pa), x=(dx*c-dy*s)/cal.f, y=(dx*s+dy*c)/cal.f, t=getComputedStyle(e).transform, b=t==='none'?'':t;
            plan.push(()=>e.animate([{transform:`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) ${b}`},{transform:b||'none'}],{duration:280,easing:'cubic-bezier(.25,.8,.3,1)'})); } return; }
      if(old&&old.air){ const f=V.air.get(k); if(f&&Math.hypot(f.to.x-g.x,f.to.y-g.y)<2&&old.par===e.parentNode) return; if(f) f.end(false); }
      let o=null, from=null; if(old) from=old, o={}; else { o=src(def.from&&def.from(k,P,D,me)); if(!o){ if(log&&k[0]==='c') log.push(`${V.k} ${k} dök upp (${D.last&&D.last.type||''})`); return; } from=(o.k&&snap.k.get(o.k))||Z(o.z||'mid')||(o.alt?Z(o.alt):null); }
      if(!P&&k[0]==='b'&&+k.split('_')[1]>3&&has('bs-weak')){ plan.push(()=>e.animate([{opacity:0},{opacity:1}],{duration:130*speed,delay:(def.delay(k,P,D,me)+260)*speed,fill:'backwards'})); return; }   // svag enhet: färre kort i luften
      if(!from){ if(log) log.push(`${V.k} ${k} saknar startplats`); return; } plan.push(()=>fly({k,el:e,id:id>=0?id:-1,from,to:g,up0:old?old.up:!!o.up,up1,delay:(it.delay||0)+(def.delay?def.delay(k,P,D,me)||0:0),dur:it.dur,snd:()=>def.land?def.land(k,P,D,me):KSND.snap(.5)})); });
    snap.k.forEach((old,k)=>{ if(now.has(k)) return; const f=V.air.get(k); if(f) f.end(false); const o=src(def.to&&def.to(k,P,D,me)); if(!o) return; const to=Zn(o.z); if(!to) return;
      plan.push(()=>fly({id:k[0]==='c'?+k.slice(1):-1,from:old,to,up0:old.up,up1:!!o.up,delay:(o.delay||0)+(def.delay?def.delay(k,P,D,me)||0:0),fade:o.fade,snd:o.snd})); });
    (it.air||[]).forEach(o=>{ const a=Z(o.from), b=Zn(o.to); if(a&&b) for(let i=0;i<(o.n||1);i++) plan.push(()=>fly({id:-1,from:a,to:b,up0:false,up1:false,delay:i*70,snd:()=>KSND.snap(.35)})); });
    plan.forEach(f=>f()); }

  /* ---------- drag för drag ---------- */
  function run(){ clearTimeout(V.t); V.t=0; const v=V;
    if(!v.root.isConnected){ v.q=[]; idle(); return; }
    const it=v.q.shift(); if(!it){ idle(); return; }
    v.busy=true; draw(it.s,it); if(it.fx) it.fx();
    const hold=(still()?Math.min(it.hold||0,900):it.hold||0)*(v.q.length>5?.45:1)*speed;
    if(!hold&&!v.q.length){ idle(); return; } v.t=setTimeout(()=>{ if(V===v) run(); },hold); }
  function idle(){ const was=V.busy; V.busy=false; pay(); if(!was) return; if(G&&G.hot&&V.root.isConnected&&V.id===G.id){ setTimeout(()=>{ if(view==='game') render(); },0); } if(typeof gMaybeAI==='function'&&G&&!G.over) gMaybeAI(); }
  function pay(){ if(owe&&G&&owe===G.id&&G.over){ owe=null; gFinish(G); } }
  function take(){ const prev=V.real, cur=clone(G); V.real=cur; V.sig=sigOf(G);
    if(V.busy&&cur.last&&cur.last.seat===V.me){ clearTimeout(V.t); V.q=[]; draw(prev); }           // jag hann före: hoppa över resten av visningen
    const st=V.def.steps(prev,cur,V.me), z=st[st.length-1]; if(!z||!z.fin) st.push({s:cur}); if(G.hot&&!still()) st[st.length-1].hold=Math.max(900,st[st.length-1].hold||0);
    if(V.q.length>10) V.q=[{s:prev}]; V.q.push(...st); if(!V.t) run(); }
  const alive=k=>!!(V&&G&&V.k===k&&V.id===G.id&&V.root.isConnected);
  return {
    // ett spel anmäler sig: view(läge, plats) → html, steps(före, efter, plats) → [{s, hold, fx, air}], from/to/delay/land för korten
    add(k,def){ DEF[k]=def; const K=KIND[k];
      K.html=()=>`<div id="kbRoot" class="kb kb-${k}">${def.view(G,meSeat())}</div>`;
      K.mounted=()=>{ if(V){ clearTimeout(V.t); V.air.forEach(f=>f.end(false)); } KORT.css(); const root=document.getElementById('kbRoot'); if(!root){ V=null; return; }
        V={k,def,root,id:G.id,me:meSeat(),real:clone(G),shown:null,q:[],t:0,busy:false,air:new Map(),sig:sigOf(G)}; V.shown=V.real; pay();
        if(def.fresh(G)&&!still()&&V.id!==K._dealt){ K._dealt=V.id; travel({k:new Map(),z:new Map()},null,V.shown,{}); KSND.riffle(); V.busy=true; V.t=setTimeout(run,def.dealTime(G)*speed); }
        else setTimeout(()=>{ if(G&&!G.over&&view==='game') gMaybeAI(); },0); };
      K.patch=()=>{ if(!alive(k)||V.me!==meSeat()) return false; if(V.sig!==sigOf(G)) take(); else if(!V.busy) draw(V.shown); return true; };
      // samma enhet: visa draget färdigt innan ridån kommer
      K.lag=()=>{ if(!G.hot||!alive(k)) return false; if(V.sig!==sigOf(G)) take(); return V.busy; };
      K.pause=d=>{ if(!alive(k)||view!=='game') return false; owe=d.id; return true; };
      K.effects=()=>{}; },
    card(f){ DEF.card=f; },
    busy:k=>alive(k)&&V.busy, wait:(k,ms)=>alive(k)&&V.busy&&view==='game'?120000:ms,     // datorn väntar tills draget visats klart
    skip(){ if(V&&V.busy) run(); }, still, get V(){ return V; }, log, fast(x){ if(log) speed=x; } };
})();

/* ---------- kortljud: räknas ut en gång som korta ljud i minnet ---------- */
const KSND=(()=>{ let ac=null, B={}; const ok=()=>{ if(typeof AC==='undefined'||!AC||sfxOff()) return false; if(ac!==AC){ ac=AC; make(); } return true; };
  function mk(sec,fn){ const n=Math.floor(ac.sampleRate*sec), b=ac.createBuffer(1,n,ac.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=fn(i/ac.sampleRate,i); return b; }
  function make(){ const T=6.28318; let a=0, b=0; const nz=(lo,hi)=>{ const x=Math.random()*2-1; a+=(x-a)*hi; b+=(a-b)*lo; return a-b; };   // brus mellan två gränser
    // kort mot filt: en kort torr smäll av papp och en dov duns
    B.snap=[0,1,2,3].map(v=>{ a=b=0; return mk(.11,t=>1.5*nz(.10,.52+v*.04)*Math.exp(-t*(95+v*9))+.42*Math.sin(T*(128+v*11)*t)*Math.exp(-t*58)*Math.min(1,t*900)); });
    B.slide=[0,1].map(v=>{ a=b=0; return mk(.24,t=>{ const u=t/.24; return 1.05*nz(.10,.27)*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.05)),1.4)*(1-.5*u); }); });
    a=b=0; B.flip=mk(.09,t=>1.7*nz(.14,.40)*(Math.exp(-t*170)+(t>.035?.8*Math.exp(-(t-.035)*150):0)));
    B.plop=mk(.32,t=>.46*Math.sin(T*(420*t+900*t*t))*Math.exp(-t*15)*Math.min(1,t*160)+(t>.09?.27*Math.sin(T*(760*(t-.09)+1500*(t-.09)*(t-.09)))*Math.exp(-(t-.09)*24):0));
    let lp=0; B.fire=mk(.95,t=>{ a=a; const x=Math.random()*2-1; lp+=(x-lp)*.09; const u=t/.95; return (2.1*lp*Math.sin(Math.PI*Math.pow(u,.45))+(Math.random()<.004?(Math.random()*2-1)*.9:0))*(1-u); });
    B.note=mk(1.2,t=>(.6*Math.sin(T*523.25*t)*Math.exp(-t*4.2)+.18*Math.sin(T*1046.5*t)*Math.exp(-t*6.5)+.1*Math.sin(T*2056*t)*Math.exp(-t*20))*Math.min(1,t*600)); }
  function play(b,vol,rate=1,when=0){ if(!ok()) return; try{ const x=typeof b==='string'?B[b]:b, s=ac.createBufferSource(), g=ac.createGain(); s.buffer=Array.isArray(x)?x[Math.floor(Math.random()*x.length)]:x; s.playbackRate.value=rate; g.gain.value=vol; s.connect(g); g.connect(ac.destination); s.start(ac.currentTime+when); }catch(e){} }
  const r=(a,b)=>a+Math.random()*(b-a), nt=n=>Math.pow(2,([0,2,4,7,9][((n%5)+5)%5]+12*Math.floor(n/5))/12);
  return { snap(v=.5){ play('snap',v,r(.92,1.12)); }, slide(v=.3){ play('slide',v,r(.9,1.15)); }, flip(v=.4){ play('flip',v,r(.95,1.1)); }, plop(v=.4){ play('plop',v,r(.92,1.1)); }, fire(){ play('fire',.55); },
    tick(){ play('snap',r(.10,.17),r(1.15,1.45)); }, gather(){ play('slide',.3,.9); play('snap',.34,.85,.24); },
    riffle(){ for(let i=0;i<22;i++) play('flip',r(.05,.12),r(1.2,1.7),i*.021+r(0,.006)); },
    good(n=3){ for(let i=0;i<n;i++) play('note',.2,nt(2+i*2),i*.085); }, low(){ play('note',.2,nt(0)*.75); play('note',.16,nt(-2)*.75,.12); }, turn(){ play('note',.12,nt(3)); } }; })();

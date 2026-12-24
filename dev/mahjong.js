/* =====================================================================
   mahjong.js – Vittangi: mahjong-patiens. Para ihop två lika, fria brickor tills bordet är tomt.
   Egen design: sju symbolteman (klassiska ritade brickor + djur, frukt & godis, hav, fjäll & vinter,
   rymd, sport), sju brickfärger och nio bord att välja mellan. Allt utom grunden låses upp med stjärnor.
   1–3 stjärnor per nivå, nivåkarta, 15 bordsformer + oändliga nivåer, dagens bricka med svit.
   Varje giv går alltid att lösa (brickorna läggs ut baklänges från en lösning) – även efter blandning.
   ===================================================================== */
'use strict';
(function(){
  const now=()=>Date.now();
  const st=document.createElement('style'); document.head.appendChild(st);
  const dayNo=(t)=>{ const d=new Date(new Date(t||Date.now()).toLocaleString('en-US',{timeZone:'Europe/Stockholm'})); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5); };
  function rng(seed){ let a=seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  const J=(k,d)=>{ try{ return JSON.parse(lsGet(k)||'')||d; }catch(e){ return d; } };

  /* ---------- borden: positioner i halva brickbredder (x, y) och lager (z) ---------- */
  const M=(rows,dx=0,dy=0,z=0)=>{ const o=[]; rows.forEach((s,j)=>[...s].forEach((ch,i)=>{ if(ch==='#') o.push([dx+i*2,dy+j*2,z]); })); return o; };
  const R=(c,r,dx,dy,z)=>M(Array(r).fill('#'.repeat(c)),dx,dy,z);
  const P=(x,y,z0,h)=>[...Array(h)].map((_,k)=>[x,y,z0+k]);   // hög: h brickor rakt ovanpå varandra
  const C=(lens,m,dy,z)=>{ const o=[]; lens.forEach((n,j)=>{ for(let i=0;i<n;i++) o.push([(m-n)+i*2,dy+j*2,z]); }); return o; };
  // jämnt antal brickor: blir det udda läggs en "krona" överst i mitten
  function L(...parts){ const seen=new Set(), o=[]; for(const p of parts.flat()){ const k=p.join(); if(!seen.has(k)){ seen.add(k); o.push(p); } }
    if(o.length%2){ const mz=Math.max(...o.map(p=>p[2])), top=o.filter(p=>p[2]===mz), cx=(Math.min(...o.map(p=>p[0]))+Math.max(...o.map(p=>p[0])))/2, cy=(Math.min(...o.map(p=>p[1]))+Math.max(...o.map(p=>p[1])))/2;
      top.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy)); o.push([top[0][0],top[0][1],mz+1]); }
    return o; }
  const LAYS=[
    {id:'torn',   name:'Lilla tornet',   p:()=>L(R(4,5,0,0,0),R(2,2,2,3,1),P(3,4,2,2))},
    {id:'diamant',name:'Diamanten',      p:()=>L(C([2,3,4,5,4,3,2],5,0,0),P(5,6,1,3),P(3,2,1,2),P(7,10,1,2))},
    {id:'mane',   name:'Månen',          p:()=>L(M(['..#####','.###...','###....','##.....','###....','.###...','..#####']),M(['.##..','##...','#....','##...','.##..'],1,1,1),M(['#','#','#'],1,3,2),P(12,0,1,3),P(12,12,1,3),P(1,5,3,2))},
    {id:'hjarta', name:'Hjärtat',        p:()=>L(M(['.##.##.','#######','#######','.#####.','..###..','...#...']),M(['######'],1,2,1),M(['####'],3,5,1),M(['###'],4,3,2),P(6,4,3,3),P(2,0,1,2),P(10,0,1,2))},
    {id:'gran',   name:'Granen',         p:()=>L(C([1,2,3,4,5,6,1,1],6,0,0),C([2,3,4],6,6,1),C([1,2],6,8,2),P(6,0,1,3),P(6,8,3,3),P(1,10,1,2),P(11,10,1,2))},
    {id:'kors',   name:'Snöflingan',     p:()=>L(M(['#..#..#','.#.#.#.','..###..','#######','..###..','.#.#.#.','#..#..#']),[[6,4,1],[4,6,1],[8,6,1],[6,8,1]],P(6,6,1,4),P(0,0,1,3),P(12,0,1,3),P(0,12,1,3),P(12,12,1,3))},
    {id:'stjarna',name:'Stjärnan',       p:()=>L(M(['...#...','..###..','#######','.#####.','..###..','.##.##.','##...##']),M(['.#.','###','.#.'],4,4,1),P(6,6,2,3),P(6,0,1,3),P(0,4,1,2),P(12,4,1,2),P(0,12,1,2),P(12,12,1,2))},
    {id:'fisk',   name:'Fisken',         p:()=>L(M(['#..####.','##.#####','########','##.#####','#..####.']),R(3,3,7,1,1),M(['##'],8,2,2))},
    {id:'pyramid',name:'Pyramiden',      p:()=>L(R(6,6,0,0,0),R(4,4,2,2,1),R(2,2,4,4,2),P(5,5,3,3),P(0,0,1,2),P(10,0,1,2),P(0,10,1,2),P(10,10,1,2))},
    {id:'fjaril', name:'Fjärilen',       p:()=>L(M(['##..##','######','######','.####.','######','######','##..##']),R(4,2,2,2,1),R(4,2,2,8,1),R(2,2,4,5,2),P(5,6,3,3),P(0,0,1,3),P(10,0,1,3),P(0,12,1,3),P(10,12,1,3))},
    {id:'bro',    name:'Bron',           p:()=>L(M(['########','########','##....##','##....##','##....##']),M(['#######'],1,1,1),M(['#','#'],1,5,1),M(['#','#'],13,5,1),M(['######'],2,1,2),M(['#####'],3,1,3))},
    {id:'kyrka',  name:'Kyrkan',         p:()=>L(M(['...#...','..###..','..###..','#######','#######','#######','#######']),M(['#','#'],6,2,1),R(5,3,2,8,1),R(3,2,4,9,2),M(['##'],5,10,3))},
    {id:'borg',   name:'Borgen',         p:()=>L(R(6,8,0,0,0),R(4,6,2,2,1),P(0,0,1,4),P(10,0,1,4),P(0,14,1,4),P(10,14,1,4),P(5,7,2,3))},
    {id:'stor',   name:'Stora pyramiden',p:()=>L(R(7,8,0,0,0),R(5,6,2,2,1),R(3,4,4,4,2),R(1,2,6,6,3))},
    {id:'trappan',name:'Trappan',        p:()=>L(R(7,6,0,0,0),R(6,5,1,1,1),R(5,4,2,2,2),R(4,3,3,3,3))},
    // högar och torn: det mesta ligger dolt under andra brickor
    {id:'hogar',  name:'Högarna',        p:()=>L(...[[0,0],[5,0],[10,0],[0,6],[5,6],[10,6],[0,12],[5,12],[10,12]].map(([x,y])=>P(x,y,0,6)))},
    {id:'tornen', name:'Tornen',         p:()=>L(R(6,6,0,0,0),P(2,2,1,3),P(8,2,1,3),P(2,8,1,3),P(8,8,1,3),P(5,5,1,5))},
    {id:'skorsten',name:'Skorstenarna',  p:()=>L(R(7,5,0,0,0),P(0,0,1,4),P(4,0,1,6),P(8,0,1,6),P(12,0,1,4),P(6,6,1,3),P(2,8,1,2),P(10,8,1,2))},
    {id:'fjallet',name:'Fjället',        p:()=>L([1,2,3,5,3,2,1].flatMap((h,i)=>[0,1,2,3,4].flatMap(j=>P(i*2,j*2,0,h))))},
    {id:'pagod',  name:'Pagoden',        p:()=>L(R(7,7,0,0,0),R(5,5,2,2,1),R(3,3,4,4,2),P(6,6,3,4))},
    {id:'mur',    name:'Muren',          p:()=>L(R(7,4,0,0,0),R(6,4,1,0,1),R(5,4,2,0,2),R(4,4,3,0,3))}
  ].map(l=>(l.n=l.p().length,l));
  // ordning efter uppmätt svårighet (simulerad spelare med listen), små bord först
  const ORDER=['torn','diamant','stjarna','kors','gran','mane','hjarta','fisk','tornen','stor','pagod','pyramid','fjallet','skorsten','fjaril','kyrka','borg','bro','hogar','mur','trappan'];
  LAYS.sort((a,b)=>ORDER.indexOf(a.id)-ORDER.indexOf(b.id));
  // nivå → bord, antal olika symboler och måltid för tre stjärnor
  const NLV=LAYS.length*2;
  const hidLv=n=>n>=10&&n%5===0;      // var femte nivå: brickorna ligger med baksidan upp tills de blir fria
  function levelDef(n){ n=Math.max(1,n|0);
    // svårare för varje nivå: fler olika symboler och paren delas ut längre isär (ena högt upp, andra djupt ner)
    // open = hur många brickor lösningen låter vänta på listen, close = hur gärna ett par stängs direkt (lägre = svårare)
    const open=n<=2?1:n<=6?2:3, close=Math.max(.15,.75-n*.022);
    if(n<=NLV){ const li=Math.floor((n-1)/2), Pn=LAYS[li].n/2; return {lay:li, kinds:Math.max(5,Math.min(42,Math.round(Pn*(n<=2?.7:1)))), par:LAYS[li].n*3, open:hidLv(n)?Math.min(2,open):open, close:hidLv(n)?Math.max(.5,close):close, hid:hidLv(n)}; }
    const r=rng(n*131), li=Math.min(LAYS.length-1,Math.floor(LAYS.length/2)+Math.floor(r()*Math.ceil(LAYS.length/2))); return {lay:li, kinds:42, par:LAYS[li].n*3, open:hidLv(n)?2:3, close:hidLv(n)?.5:.15, hid:hidLv(n)}; }
  const dailyDef=d=>{ const big=LAYS.map((l,i)=>i).filter(i=>LAYS[i].n>=44), li=big[d%big.length]; return {lay:li, kinds:Math.round(LAYS[li].n/2*.85), par:LAYS[li].n*3, open:3, close:.45}; };

  /* ---------- regler ---------- */
  // 0–33: 34 olika symboler. 34–37 och 38–41: två grupper där alla fyra passar ihop med varandra.
  const key=k=>k;   // bara exakt likadana brickor passar ihop (tidigare grupper av blommor/årstider togs bort – de såg olika ut)
  function blocked(pos,alive,i){ const [x,y,z]=pos[i]; let Lf=false, Rt=false;
    for(let j=0;j<pos.length;j++){ if(j===i||!alive[j]) continue; const [a,b,c]=pos[j];
      if(c===z+1 && Math.abs(a-x)<2 && Math.abs(b-y)<2) return true;
      if(c===z && Math.abs(b-y)<2){ if(a===x-2) Lf=true; else if(a===x+2) Rt=true; } }
    return Lf&&Rt; }
  // ligger något rakt ovanpå? (då syns bara kanten – den mörkas inte extra)
  const covered=(g,i)=>{ const [x,y,z]=g.pos[i]; return g.pos.some((q,j)=>j!==i&&g.alive[j]&&q[2]===z+1&&Math.abs(q[0]-x)<2&&Math.abs(q[1]-y)<2); };
  const freeList=(pos,alive)=>pos.map((_,i)=>i).filter(i=>alive[i]&&!blocked(pos,alive,i));
  const TRAY=4;
  // drag som tömmer något: fria brickor som matchar en bricka på listen, och fria par på brädet
  function moves(g){ const f=freeList(g.pos,g.alive), tk=new Set((g.tray||[]).map(j=>key(g.tk[j]))); return {single:f.filter(i=>tk.has(key(g.tk[i]))), pairs:pairs(g)}; }
  const nMoves=g=>{ const m=moves(g); return m.single.length+m.pairs.length; };
  function pairs(g){ const f=freeList(g.pos,g.alive), by={}; for(const i of f){ const k=key(g.tk[i]); (by[k]=by[k]||[]).push(i); } const o=[]; for(const k in by){ const a=by[k]; for(let x=0;x<a.length;x++) for(let y=x+1;y<a.length;y++) o.push([a[x],a[y]]); } return o; }
  // lägg ut baklänges från en lösning: plocka två fria platser i taget och ge dem ett par. Ordningen sparas (= en lösning).
  function deal(pos, pairList, r, alive0, spread){ const n=pos.length; spread=spread||0;
    for(let tries=0;tries<80;tries++){ const alive=alive0?alive0.slice():pos.map(()=>true), kind=new Array(n).fill(-1), pl=pairList.slice(), ord=[]; for(let i=pl.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [pl[i],pl[j]]=[pl[j],pl[i]]; }
      let ok=true; for(const pr of pl){ const f=freeList(pos,alive); if(f.length<pr.length){ ok=false; break; }
        if(pr.length===1){ const a=f[Math.floor(r()*f.length)%f.length]; kind[a]=pr[0]; alive[a]=false; ord.push([a]); continue; }
        const ia=Math.floor(r()*f.length)%f.length, a=f[ia]; let b=f[(ia+1+Math.floor(r()*(f.length-1)))%f.length];
        if(r()<spread){ // välj partner långt bort, helst i ett annat lager – svårare att hitta
          const [ax,ay,az]=pos[a], c=f.filter(x=>x!==a).map(x=>[x,Math.abs(pos[x][2]-az)*4+Math.abs(pos[x][0]-ax)+Math.abs(pos[x][1]-ay)+r()*3]).sort((p,q)=>q[1]-p[1]); b=c[Math.floor(r()*Math.min(3,c.length))][0]; }
        kind[a]=pr[0]; kind[b]=pr[1]; alive[a]=false; alive[b]=false; ord.push([a,b]); }
      if(ok){ deal.order=ord; return kind; } }
    return null; }
  // utdelning för listen: en lösning byggs tryck för tryck. Upp till maxOpen brickor får vänta på listen innan partnern
  // blir åtkomlig – då måste man gräva och planera, men det går alltid att lösa (listen har en plats mer än lösningen behöver).
  function dealTray(pos, pairList, r, maxOpen, pClose){ const n=pos.length;
    for(let tries=0;tries<60;tries++){ const alive=pos.map(()=>true), open=[], pairsAt=[], seq=[]; let left=n, ok=true;
      while(left>0){ const f=freeList(pos,alive); if(!f.length){ ok=false; break; }
        // gräv gärna uppifrån i höga högar, så att partnern hamnar djupt ner
        const t=f[Math.floor(r()*f.length)]; alive[t]=false; left--; seq.push([t]);
        const mustClose=open.length>=maxOpen||left<open.length+1;
        if(open.length&&(mustClose||r()<pClose)){ const k=Math.floor(r()*open.length), a=open.splice(k,1)[0]; pairsAt.push([a,t]); }
        else open.push(t); }
      if(!ok||open.length) continue;
      const pl=pairList.slice(); for(let i=pl.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [pl[i],pl[j]]=[pl[j],pl[i]]; }
      const kind=new Array(n).fill(-1); pairsAt.forEach(([a,b],i)=>{ kind[a]=pl[i][0]; kind[b]=pl[i][1]; });
      deal.order=seq; return kind; }
    return deal(pos,pairList,r); }
  // välj slumpvis vilka symboler som är med, så att varje giv ser olika ut
  function makePairs(nPairs, nKinds, r){ const all=[...Array(42).keys()]; for(let i=all.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [all[i],all[j]]=[all[j],all[i]]; }
    const ks=all.slice(0,Math.max(3,Math.min(42,nKinds))), o=[];
    for(let p=0;p<nPairs;p++){ const k=ks[p%ks.length]; o.push([k,k]); }
    return o; }

  /* ---------- symbolteman ---------- */
  const CN=['一','二','三','四','五','六','七','八','九'], WIND=[['東','Ö'],['南','S'],['西','V'],['北','N']];
  // klassiska brickor, ritade stort och tydligt: siffran i hörnet, motivet fyller resten
  const SUIT=['#1d4ed8','#15803d','#b91c1c'], SERIF="'Kaiti SC','STKaiti','Songti SC','Noto Serif CJK SC','Noto Serif SC',serif";
  function dotSVG(x,y,r,c){ let p=''; if(r>=14) for(let i=0;i<8;i++){ const a=i/8*6.283; p+=`<circle cx="${(x+Math.cos(a)*r*.52).toFixed(1)}" cy="${(y+Math.sin(a)*r*.52).toFixed(1)}" r="${(r*.13).toFixed(1)}" fill="${c}"/>`; }
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r*.76}" fill="#fffdf6"/>${p}<circle cx="${x}" cy="${y}" r="${r*(r>=14?.3:.46)}" fill="${c}"/><circle cx="${x-r*.1}" cy="${y-r*.12}" r="${r*.12}" fill="#fff" opacity=".8"/>`; }
  function stick(x,y,h,c,d,rot){ const w=h>34?15:13, y0=y-h/2; return `<g${rot?` transform="rotate(${rot} ${x} ${y})"`:''}><rect x="${x-w/2}" y="${y0}" width="${w}" height="${h}" rx="${w*.42}" fill="${c}"/><rect x="${x-w/2+2.6}" y="${y0+4}" width="3.4" height="${h-8}" rx="1.7" fill="#fff" opacity=".45"/>${[0,.5,1].map(f=>`<rect x="${x-w/2-1.8}" y="${y0+f*(h-5)}" width="${w+3.6}" height="5" rx="2.5" fill="${d}"/>`).join('')}</g>`; }
  function classic(k){ let s='', idx='', ic='#334155';
    if(k<9){ const n=k+1; idx=n; ic=SUIT[0]; if(n===1){ s=`<circle cx="50" cy="62" r="39" fill="#1d4ed8"/><circle cx="50" cy="62" r="33" fill="#fffdf6"/>${[...Array(12)].map((_,i)=>`<ellipse cx="50" cy="38" rx="5.5" ry="8.5" fill="${i%2?'#15803d':'#1d4ed8'}" transform="rotate(${i*30} 50 62)"/>`).join('')}<circle cx="50" cy="62" r="15" fill="#dc2626"/><circle cx="50" cy="62" r="8" fill="#fffdf6"/><circle cx="50" cy="62" r="4.5" fill="#dc2626"/>`; idx=''; }
      else { const D=[0,0,[[50,34,20],[50,86,20]],[[25,33,16],[50,62,16],[75,91,16]],[[30,38,18],[72,38,18],[30,86,18],[72,86,18]],[[27,36,15.5],[73,36,15.5],[50,62,15.5],[27,89,15.5],[73,89,15.5]],[[33,31,14.5],[69,31,14.5],[33,63,14.5],[69,63,14.5],[33,95,14.5],[69,95,14.5]],[[33,24,12],[56,35,12],[79,46,12],[34,71,13],[68,71,13],[34,99,13],[68,99,13]],[[35,23,12],[69,23,12],[35,49,12],[69,49,12],[35,75,12],[69,75,12],[35,101,12],[69,101,12]],[[24,38,12],[51,38,12],[78,38,12],[24,68,12],[51,68,12],[78,68,12],[24,98,12],[51,98,12],[78,98,12]]][n];
        s=D.map(([x,y,r],i)=>{ const c=n===2?SUIT[i]:n===3?SUIT[i]:n===4?SUIT[(i===1||i===2)?1:0]:n===5?(i===2?SUIT[2]:SUIT[i===0||i===4?0:1]):n===6?(i<2?SUIT[1]:SUIT[2]):n===7?(i<3?SUIT[1]:SUIT[2]):n===8?SUIT[0]:SUIT[[0,2,1][Math.floor(i/3)]]; return dotSVG(x,y,r,c); }).join(''); } }
    else if(k<18){ const n=k-8, G2=['#15803d','#0b5a2a'], R2=['#dc2626','#8f1414'], B2=['#1d4ed8','#12318a']; idx=n; ic=SUIT[1];
      if(n===1){ idx=''; s=`<path d="M58 84c8 10 9 20 6 31-9-5-14-14-15-26zM48 86c2 11-1 20-8 28-5-9-4-19 1-29zM38 82c-3 10-10 16-20 19 0-11 5-19 13-25z" fill="#0f766e"/><path d="M57 94c2 5 3 9 2 13M45 95c0 5-1 8-3 12M31 88c-3 3-5 6-8 8" stroke="#fde047" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M34 82c-10-16-3-36 17-39 17-2 28 12 23 28-5 15-28 25-40 11z" fill="#16a34a"/><path d="M38 76c-2-14 7-23 21-22-1 14-8 23-21 22z" fill="#1d4ed8"/><path d="M42 72c1-7 5-11 12-13M46 74c3-3 6-6 8-10" stroke="#93c5fd" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M56 45c-4-14 4-25 16-24 10 1 14 11 9 19-5 9-14 12-25 5z" fill="#16a34a"/><path d="M82 27l14 5-13 6z" fill="#f59e0b"/><circle cx="74" cy="30" r="4.6" fill="#fff"/><circle cx="75" cy="30" r="2.5" fill="#111"/><path d="M66 22c-5-6-4-13 1-17 1 5 3 7 6 9 0-5 3-9 7-10 0 7-2 13-6 17z" fill="#dc2626"/><path d="M56 86l2 9M47 88l-1 9" stroke="#b45309" stroke-width="3.4" stroke-linecap="round"/>`; }
      else { const P=[0,0,[[50,35,44],[50,86,44]],[[50,34,40],[31,87,42],[69,87,42]],[[32,35,42],[70,35,42],[32,87,42],[70,87,42]],[[28,37,40],[74,37,40],[51,62,42],[28,89,40],[74,89,40]],[[29,38,40],[51,38,40],[73,38,40],[29,88,40],[51,88,40],[73,88,40]],[[51,25,30],[29,61,30],[51,61,30],[73,61,30],[29,96,30],[51,96,30],[73,96,30]],0,[[29,30,30],[51,30,30],[73,30,30],[29,63,30],[51,63,30],[73,63,30],[29,96,30],[51,96,30],[73,96,30]]][n];
        if(n===8) s=[[25,38,0],[42,40,-28],[60,40,28],[77,38,0],[25,89,0],[42,87,28],[60,87,-28],[77,89,0]].map(([x,y,r],i)=>stick(x,y,38,...(i<4?G2:B2),r)).join('');
        else s=P.map(([x,y,h],i)=>{ const c=n===5&&i===2||n===7&&i===0||n===9&&i%3===1?R2:(n===6&&i>2||n===4&&(i===1||i===2)||n===9&&i%3===2)?B2:G2; return stick(x,y,h,...c); }).join(''); } }
    else if(k<27){ const n=k-17; s=`<text x="52" y="57" font-size="50" text-anchor="middle" fill="#14213d" stroke="#14213d" stroke-width="1.6" font-family="${SERIF}" font-weight="900">${CN[n-1]}</text><text x="52" y="110" font-size="50" text-anchor="middle" fill="#c81e1e" stroke="#c81e1e" stroke-width="1.4" font-family="${SERIF}" font-weight="900">萬</text>`; idx=n; ic=SUIT[2]; }
    else if(k<31){ const [c,l]=WIND[k-27]; s=`<text x="52" y="91" font-size="76" text-anchor="middle" fill="#14213d" stroke="#14213d" stroke-width="2" font-family="${SERIF}" font-weight="900">${c}</text>`; idx=l; }
    else if(k===31||k===32){ const c=k===31?'#d11a1a':'#0f7a37'; s=`<text x="50" y="90" font-size="80" text-anchor="middle" fill="${c}" stroke="${c}" stroke-width="2.4" font-family="${SERIF}" font-weight="900">${k===31?'中':'發'}</text>`; }
    else if(k===33) s=`<rect x="15" y="17" width="70" height="88" rx="9" fill="none" stroke="#1d4ed8" stroke-width="9"/><rect x="29" y="31" width="42" height="60" rx="5" fill="none" stroke="#1d4ed8" stroke-width="4"/>${[[15,17],[85,17],[15,105],[85,105]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7.5" fill="#1d4ed8"/><circle cx="${x}" cy="${y}" r="3" fill="#fffdf6"/>`).join('')}`;
    else if(k<38){ const n=k-34, [a,b,c,q]=[['#db2777','#f9a8d4','#fde047',5],['#6d28d9','#c4b5fd','#fde047',6],['#ea580c','#fdba74','#7c2d12',10],['#0369a1','#7dd3fc','#ffffff',5]][n]; const pet=(r,w,h,col,o)=>[...Array(q)].map((_,i)=>`<ellipse cx="50" cy="${50-r}" rx="${w}" ry="${h}" fill="${col}" transform="rotate(${(i+o)*360/q} 50 50)"/>`).join('');
      s=`<path d="M50 70q-4 24 3 42" stroke="#15803d" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M50 98c-16 2-26-4-31-16 15-2 27 3 31 16zM53 92c3-13 13-20 28-20-1 14-11 22-28 20z" fill="#16a34a"/>${q===10?pet(24,7.5,16,a,0)+pet(18,5,11,b,.5):pet(20,q===6?12:14.5,19,a,0)+pet(17,q===6?6:8,12,b,0)}<circle cx="50" cy="50" r="${q===10?13:9}" fill="${c}"/><circle cx="50" cy="50" r="${q===10?7:4}" fill="${q===10?'#b45309':'#f59e0b'}"/>`; }
    else s=[()=>`${[...Array(12)].map((_,i)=>`<path d="M${i%2?46:44} 27L50 ${i%2?14:7}l${i%2?4:6} ${i%2?13:20}z" fill="${i%2?'#fbbf24':'#f97316'}" transform="rotate(${i*30} 50 60)"/>`).join('')}<circle cx="50" cy="60" r="27" fill="#facc15"/><circle cx="50" cy="60" r="21" fill="#fde68a"/><circle cx="42" cy="57" r="3.4" fill="#92400e"/><circle cx="58" cy="57" r="3.4" fill="#92400e"/><path d="M41 66c5 6 13 6 18 0" stroke="#92400e" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
        ()=>`<path d="M50 8l9 18 14-8-3 22 20-3-10 18 13 9-23 8 5 14-20-5-2 0-3 0-2 0-20 5 5-14-23-8 13-9-10-18 20 3-3-22 14 8z" fill="#ea580c"/><path d="M50 26v88M50 74L26 48M50 74l24-26M50 84l-20-9M50 84l20-9" stroke="#9a3412" stroke-width="4" fill="none" stroke-linecap="round"/>`,
        ()=>[...Array(6)].map((_,i)=>`<g transform="rotate(${i*60} 50 60)" stroke="${i%2?'#0284c7':'#0369a1'}" stroke-width="6.5" fill="none" stroke-linecap="round"><path d="M50 60V16M38 24l12 11 12-11M41 41l9 8 9-8"/></g>`).join('')+'<circle cx="50" cy="60" r="7" fill="#7dd3fc"/>',
        ()=>`<path d="M14 104C34 92 40 74 58 62s26-22 30-42" stroke="#7c4a21" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M42 82l-14-14" stroke="#7c4a21" stroke-width="4" stroke-linecap="round"/>${[[30,60,15],[62,54,17],[80,24,13],[52,90,12]].map(([x,y,r])=>[...Array(5)].map((_,i)=>{ const a=i/5*6.283-1.57; return `<circle cx="${(x+Math.cos(a)*r*.62).toFixed(1)}" cy="${(y+Math.sin(a)*r*.62).toFixed(1)}" r="${r*.5}" fill="${i%2?'#f472b6':'#ec4899'}"/>`; }).join('')+`<circle cx="${x}" cy="${y}" r="${r*.3}" fill="#fef3c7"/>`).join('')}`][k-38]();
    const ix=idx!==''?`<text x="3" y="21" font-size="24" font-weight="800" font-family="Fredoka,sans-serif" fill="${ic}">${idx}</text>`:'';
    return `<svg viewBox="0 0 100 120" aria-hidden="true">${s}${ix}</svg>`; }
  const E=s=>[...s.matchAll(/\p{Extended_Pictographic}️?/gu)].map(m=>m[0]);
  const SETS=[
    {id:'djur',    name:'Djur',          cost:0,  sym:E('🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🦘🐧🐴🦄🐝🐢🐍🦖🐙🦀🐬🐳🦒🦓🐘🦔🦥🦦🦩'), F:E('🐦🦜🦉🦆'), S:E('🦋🐞🐌🐛'), fn:'fåglar', sn:'småkryp'},
    {id:'klassisk',name:'Klassiska',     cost:0,  fn:'blommor', sn:'årstider'},
    {id:'frukt',   name:'Frukt & godis', cost:3,  sym:E('🍎🍐🍊🍋🍌🍉🍇🍓🍒🍑🥭🍍🥥🥝🍅🥑🥕🌽🥨🧀🍕🍔🌭🍟🍿🍩🍪🎂🥞🍫🍬🍭🍦🍯'), F:E('☕🧃🥤🍵'), S:E('🥐🥯🥖🧇'), fn:'drycker', sn:'bröd'},
    {id:'hav',     name:'Hav & strand',  cost:8,  sym:E('🐬🐳🦈🐙🦑🦀🦞🦐🐠🐟🐡🐢🐚⚓🌊🏄🤿🦩🐧🦦🐊🌴🧭🎣🏊🦆🧜🏝️🌅🦢🍉🍦👙🕶️'), F:E('🛶🚤⛵🚢'), S:E('☀️⛅🌧️🌈'), fn:'båtar', sn:'väder'},
    {id:'fjall',   name:'Fjäll & vinter',cost:14, sym:E('⛷️🏂🎿⛸️🛷🥌🏔️🌲🎄❄️⛄🦌🐺🦊🦉🐻🐇🦅🐟🎅🔥⛺🏠🕯️🔦🧭☕🍫🥕🍪🎁🔔🌨️🐕'), F:E('🧤🧣🧢🥾'), S:E('🌙⭐🌌🌅'), fn:'kläder', sn:'himlen'},
    {id:'rymd',    name:'Rymden',        cost:20, sym:E('🚀🛸🛰️👽🤖👾🔭☄️🌌🌠🌍🪐☀️🌈⚡🔮💎🧪🧲📡💡🔋🕹️🎆🌋🗿🧊🔥💧🌪️⏰🧭🎈🦄'), F:E('🌑🌓🌕🌗'), S:E('⭐🌟💫✨'), fn:'månen', sn:'stjärnor'},
    {id:'sport',   name:'Sport',         cost:27, sym:E('⚽🏀🏈⚾🎾🏐🏉🥏🎱🏓🏸🏒🥍🏏⛳🏹🥊🥋🎽🛹🎿⛷️🏂🚴🏇🤸🧗🏆🎯🪀🪁🛷⛸️🥌'), F:E('🥇🥈🥉🏅'), S:E('🏊🚣🏄🤽'), fn:'medaljer', sn:'vatten'}
  ];
  const SKINS=[
    {id:'elfenben', name:'Elfenben',    cost:0,  f:['#fffef9','#fbf5e4','#f0e6cb'], e:['#e6d8b2','#2f8a5a']},
    {id:'jade',     name:'Jade',        cost:5,  f:['#f7fffb','#e3f6ed','#cdeadc'], e:['#43a87f','#1d6a4e']},
    {id:'rosen',    name:'Rosenkvarts', cost:10, f:['#fff9fc','#fce8f0','#f4d3e2'], e:['#e693b3','#b0537a']},
    {id:'is',       name:'Is',          cost:17, f:['#fbfeff','#e5f5fc','#cde8f6'], e:['#7cc6e6','#3986ad']},
    {id:'valnot',   name:'Valnöt',      cost:24, f:['#fffaf1','#f6e9d1','#ebd7b4'], e:['#a6743f','#6a4322']},
    {id:'natt',     name:'Midnatt',     cost:33, f:['#fdfcff','#eeedf8','#dddbf1'], e:['#5155a6','#24265f']},
    {id:'guld',     name:'Guld',        cost:45, f:['#fffdf2','#fbf1c8','#f1dd9c'], e:['#e2b53a','#9c7410']}
  ];
  const TABLES=[
    {id:'bambu',     name:'Bambulund',    cost:0},
    {id:'norrsken',  name:'Norrsken',     cost:0},
    {id:'filt',      name:'Grön filt',    cost:0},
    {id:'rymd',      name:'Stjärnhimmel', cost:0},
    {id:'solnedgang',name:'Solnedgång',   cost:6},
    {id:'fjallsjo',  name:'Fjällsjö',     cost:12},
    {id:'korall',    name:'Korallrev',    cost:19},
    {id:'lavendel',  name:'Lavendel',     cost:28},
    {id:'tra',       name:'Ekbord',       cost:38}
  ];
  const pick=(list,k,def)=>{ const id=lsGet(k)||def, it=list.find(x=>x.id===id); return it&&it.cost<=totalStars()?it:list.find(x=>x.id===def); };
  const curSet=()=>pick(SETS,'mj_set','djur'), curSkin=()=>pick(SKINS,'mj_skin','elfenben'), curTable=()=>pick(TABLES,'mj_table','bambu');
  function face(k,set){ set=set||curSet(); if(set.id==='klassisk') return classic(k);
    const ch=k<34?set.sym[k]:k<38?set.F[k-34]:set.S[k-38]; return `<span class="mj-e">${ch}</span>`; }
  const grp=()=>'';
  function kname(k,set){ set=set||curSet(); if(set.id==='klassisk') return k<9?`${k+1} cirklar`:k<18?`${k-8} bambu`:k<27?`${k-17} tecken`:k<31?`vind ${WIND[k-27][1]}`:k<34?['röd drake','grön drake','vit drake'][k-31]:k<38?'blomma':'årstid';
    return k<34?set.sym[k]:k<38?`${set.F[k-34]} (${set.fn})`:`${set.S[k-38]} (${set.sn})`; }
  const skinVars=s=>`--f1:${s.f[0]};--f2:${s.f[1]};--f3:${s.f[2]};--e1:${s.e[0]};--e2:${s.e[1]}`;

  /* ---------- stjärnor och belöningar ---------- */
  const lvl=()=>Math.max(1,+lsGet('mj_lvl')||1);
  const starsMap=()=>J('mj_stars',{});
  function totalStars(){ const S=starsMap(); let t=0; for(const k in S) t+=S[k]; return t+Object.keys(J('mj_daily',{})).length; }
  function streak(){ const D=J('mj_daily',{}); let d=dayNo(); if(!D[d]) d--; let n=0; while(D[d]){ n++; d--; } return n; }
  const unlockables=()=>[...SETS.map(x=>({t:'set',x,lab:'brickor'})),...SKINS.map(x=>({t:'skin',x,lab:'brickfärg'})),...TABLES.map(x=>({t:'table',x,lab:'bord'}))].filter(u=>u.x.cost>0);
  const starsFor=(g,par)=>{ const help=(g.hints||0)+(g.shuf||0)+(g.saves||0); return help===0&&g.time<=par?3:help<=2&&g.time<=par*2?2:1; };

  /* ---------- spelet ---------- */
  let mjDaily=false, mjPick=0, mjHint=null, mjHintT=0, mjTick=0, mjLockMsg=0;
  const COMBO=8000;   // så här länge lever en kombo efter senaste paret (ms)
  const showDim=()=>lsGet('mj_free')!=='0';
  GINFO.mahjong={name:'Vittangi', icon:'🀄', ai:'', max:1, desc:'Para ihop lika brickor', grad:'linear-gradient(135deg,#0f766e,#7c3aed)'};
  KIND.mahjong={
    init(){ const o={daily:mjDaily, level:mjPick||lvl()}; mjPick=0; return o; },
    start(g){ const daily=!!g.daily, n=dayNo(); g.day=daily?n:null; const seed=daily?n*7919+13:Math.floor(Math.random()*1e9), r=rng(seed);
      const d=daily?dailyDef(n):levelDef(g.level||1); g.lay=d.lay; g.par=d.par; g.pos=LAYS[d.lay].p();
      g.spread=.6; g.tk=dealTray(g.pos, makePairs(g.pos.length/2, d.kinds, r), r, d.open, d.close)||[]; g.alive=g.pos.map(()=>true); g.tray=[]; g.hist=[]; g.hints=0; g.shuf=0; g.saves=0; g.mix=0; g.score=0; g.combo=0; g.best=0; g.ct=0; g.hid=!!d.hid; g.gold=(daily||(g.level||1)>=4)&&g.tk.length?g.tk[Math.floor(r()*g.tk.length)]:-1; g.t0=now(); g.time=0; g.cur=0; g.left=g.pos.length; },
    valid(g){ return g.names.length===1 && Array.isArray(g.pos) && Array.isArray(g.tk) && g.tk.length===g.pos.length && (!g.tray||Array.isArray(g.tray)&&g.tray.length<=TRAY); },
    waitingFor(){ return 0; }, scoreOf(g){ return fmt(g); },
    apply(g,a){
      if(a.type==='resign'){ if(g.over) return false; g.over=true; g.winner=-2; g.time=Math.round((now()-g.t0)/1000); return true; }
      if(a.type==='cont'&&g.over&&g.lost!==undefined){ for(const j of g.tray) g.alive[j]=true; g.tray=[]; g.hist=[]; g.over=false; delete g.winner; delete g.lost; g.saves=(g.saves||0)+1; g.last={t:now(),type:'cont'}; return true; }   // fortsätt efter förlust
      if(g.over) return false;
      if(!g.tray) g.tray=[];
      if(a.type==='tap') return tap(g,a.i);
      if(a.type==='pair'){ const {i,j}=a; if(!Number.isInteger(i)||!Number.isInteger(j)||i===j||!g.alive[i]||!g.alive[j]) return false;   // två tryck i rad
        if(key(g.tk[i])!==key(g.tk[j])||blocked(g.pos,g.alive,i)||blocked(g.pos,g.alive,j)) return false;
        return tap(g,i) && (g.over || tap(g,j)); }
      if(a.type==='undo'){
        const h=g.hist.pop(); if(!h) return false; g.alive[h.i]=true; if(h.p){ g.left+=2; g.score=Math.max(0,(g.score||0)-(h.s||0)); g.combo=0; } g.tray=h.prev; g.last={t:now(),type:'undo',i:h.i}; return true; }
      if(a.type==='hint'){ g.hints++; g.last={t:now(),type:'hint'}; return true; }
      if(a.type==='shuffle'){ // blanda kvarvarande brickor så att det fortfarande går att lösa – gratis när det inte finns några par
        const stuck=!nMoves(g), left=g.pos.map((_,i)=>i).filter(i=>g.alive[i]); const by={}; for(const i of left){ const k=key(g.tk[i]); (by[k]=by[k]||[]).push(g.tk[i]); }
        // brickor vars partner redan ligger på listen läggs ut ensamma, resten parvis – då går det fortfarande att lösa
        const pl=[]; for(const k in by){ const a2=by[k]; let x=0; if(a2.length%2){ pl.push([a2[0]]); x=1; } for(;x+1<a2.length;x+=2) pl.push([a2[x],a2[x+1]]); }
        const r=rng(Math.floor(Math.random()*1e9)), sub=deal(g.pos, pl, r, g.alive.slice(), g.spread||0);
        if(sub){ for(const i of left) g.tk[i]=sub[i]; } else { const ks=left.map(i=>g.tk[i]); for(let x=ks.length-1;x>0;x--){ const y=Math.floor(r()*(x+1)); [ks[x],ks[y]]=[ks[y],ks[x]]; } left.forEach((i,x)=>{ g.tk[i]=ks[x]; }); }
        if(!stuck) g.shuf++; g.mix=(g.mix||0)+1; g.hist=[]; g.last={t:now(),type:'shuffle',free:stuck}; return true; }
      return false; },
    pause:d=>d.lost!==undefined,         // full lista är ingen avslutning – man kan fortsätta
    overFx(){},                          // egen avslutning, se ending()
    effects(prev,d){ if(d.last&&(!prev.last||prev.last.t!==d.last.t)&&d.last.type==='undo') SND.undo(); },
    html(){ const g=G, L=layout(g), set=curSet(), skin=curSkin(), tab=curTable();
      return `<div class="mj-scene t-${tab.id}" id="mjRoot"><div class="mj-head"><div class="mj-hl"><span class="mj-lv">${g.daily?'Dagens':g.duel?'Turas om':`Nivå ${g.level||1}`}</span><small>${LAYS[g.lay].name}</small></div>
          <div class="mj-hs"><b id="mjScore">${g.score||0}</b><small>poäng</small></div><div class="mj-hr"><b id="mjTime">${fmt(g)}</b><small id="mjLeft"></small></div></div><div class="mj-prog"><i id="mjBar"></i></div>
        <div class="mj-trw"><div class="mj-tray set-${set.id}" id="mjTray" style="${skinVars(skin)}">${[...Array(TRAY)].map((_,s)=>`<div class="mj-slot" data-s="${s}" style="--s:${s}"></div>`).join('')}</div><div class="mj-combo" id="mjCombo"></div></div>
        <div class="mj-wrap" id="mjWrap"><div class="mj-b set-${set.id}" id="mjB" style="--mx:${L.mx};--my:${L.my};--mz:${L.mz};${skinVars(skin)}"></div><div class="mj-bans" id="mjBan"></div><div class="mj-stuck" id="mjStuck">Inga par just nu. Blanda gratis!</div></div>
        <div id="mjEnd"></div>
        <div class="mj-tools"><button data-mj="undo"><span>↶</span><small>Ångra</small></button><button data-mj="hint"><span>💡</span><small>Ledtråd</small></button><button data-mj="shuffle"><span>🔀</span><small>Blanda</small></button><button data-mj="look"><span>🎨</span><small>Utseende</small></button></div>
        <div class="ghint">${(g.level||1)<3&&!g.daily?`Tryck på en fri bricka så hamnar den på listen. Två lika försvinner. Högst ${TRAY-1} utan par! `:''}${KIT.resignHTML()}</div></div>`; },
    mounted(){ build(); /* typsnitt och listens höjd kan ändras strax efter */ requestAnimationFrame(()=>fit()); clearInterval(mjTick); if(!G.over) mjTick=setInterval(()=>{ const el=document.getElementById('mjTime'); if(!el||!G||G.kind!=='mahjong'){ clearInterval(mjTick); return; } if(!G.over||G.lost===undefined) el.textContent=fmt(G); },1000); },
    // ändra bara det som har hänt; falskt = bygg om allt
    patch(){ if(!V||!V.root.isConnected||V.key!==viewKey(G)||V.id!==G.id) return false; sync(); if(G.over&&G.lost===undefined) document.getElementById('mjTime').textContent=fmt(G); return true; }
  };
  function tap(g,i){ if(!Number.isInteger(i)||!g.alive[i]||blocked(g.pos,g.alive,i)) return false;
    const m=g.tray.find(j=>key(g.tk[j])===key(g.tk[i]));
    const prev=g.tray.slice(); g.alive[i]=false;
    if(m!==undefined){ g.tray=g.tray.filter(j=>j!==m); g.left-=2; const t=now(); g.combo=g.combo&&t-(g.ct||0)<COMBO?g.combo+1:1; g.ct=t; g.best=Math.max(g.best||0,g.combo); const gain=10*Math.min(10,g.combo)+(g.gold===g.tk[i]?100:0); g.score=(g.score||0)+gain; g.hist.push({i,prev,p:1,s:gain}); g.last={t,type:'pair',i,j:m,combo:g.combo,gain}; if(!g.left) win(g); }
    else { g.tray=g.tray.concat(i); g.hist.push({i,prev}); g.last={t:now(),type:'put',i};
      if(g.tray.length>=TRAY){ g.over=true; g.winner=-1; g.lost=1; g.time=Math.round((now()-g.t0)/1000); g.last={t:now(),type:'full',i}; } }
    return true; }
  function win(g){ g.over=true; g.winner=0; g.time=Math.round((now()-g.t0)/1000);
    const T=J('mj_stats',{}); T.won=(T.won||0)+1; T.combo=Math.max(T.combo||0,g.best||0); lsSet('mj_stats',JSON.stringify(T));
    if(g.duel) return;
    { const B=J('mj_best',{}), k=g.daily?'d':String(g.level||1); g.old=g.daily?0:B[k]||0; g.rec=!g.daily&&g.old>0&&g.score>g.old; if(!g.daily&&g.score>g.old){ B[k]=g.score; lsSet('mj_best',JSON.stringify(B)); } }
    const before=totalStars();
    if(g.daily){ const D=J('mj_daily',{}); if(!D[g.day]||D[g.day]>g.time) D[g.day]=g.time; lsSet('mj_daily',JSON.stringify(D)); g.stars=0; }
    else { const S=starsMap(), n=g.level||1; g.stars=starsFor(g,g.par); if(!S[n]||S[n]<g.stars) S[n]=g.stars; lsSet('mj_stars',JSON.stringify(S)); if(n>=lvl()) lsSet('mj_lvl',String(n+1)); }
    const after=totalStars(); g.unl=unlockables().filter(u=>u.x.cost>before&&u.x.cost<=after).map(u=>({t:u.t,id:u.x.id,name:u.x.name,lab:u.lab})); }
  const fmt=g=>{ const s=g.over?g.time:Math.round((now()-g.t0)/1000); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; };
  const LAND='(orientation:landscape) and (min-width:760px)';     // liggande skärm: listen till vänster och knapparna till höger om brädet
  // brädet skalas så att brickorna blir så stora som möjligt på skärmen
  function fit(){ const w=document.getElementById('mjWrap'), b=document.getElementById('mjB'); if(!w||!b) return;
    const mx=+b.style.getPropertyValue('--mx'), my=+b.style.getPropertyValue('--my'), mz=+b.style.getPropertyValue('--mz'), W=w.clientWidth, top=w.getBoundingClientRect().top+scrollY;
    const side=matchMedia(LAND).matches, below=side?0:[...document.querySelectorAll('.mj-tools,.mj-scene>.ghint')].reduce((s,e)=>s+e.offsetHeight+8,0);
    const H=Math.max(240, innerHeight-top-below-16), AR=1.3, dz=.115;
    const tw=Math.min(innerWidth>700?132:104, (W-4)/(mx/2+mz*dz+.12), H/((my/2)*AR+mz*dz+.16)), th=tw*AR;
    b.style.setProperty('--tw',tw+'px'); b.style.setProperty('--th',th+'px'); b.style.setProperty('--dz',(tw*dz)+'px');
    b.style.width=(mx/2*tw+mz*tw*dz+tw*.12)+'px'; const bh=my/2*th+mz*tw*dz+tw*.16; b.style.height=bh+'px'; w.style.marginTop=Math.max(2,Math.min(80,(H-bh)/2))+'px'; w.style.marginBottom=Math.max(6,Math.min(80,(H-bh)/2))+'px'; }
  addEventListener('resize',()=>{ if(G&&G.kind==='mahjong'&&view==='game') fit(); });

  /* ---------- brädet på skärmen ----------
     Brickorna byggs en gång och ligger sedan kvar. Varje drag ändrar bara det som ändrats, så att allt svarar direkt
     och flera brickor kan vara i luften samtidigt. */
  let V=null;                                                   // det som visas just nu
  const still=()=>document.body.classList.contains('mo-av');     // rörelser avstängda
  const A=(el,kf,o)=>{ if(!el.animate||still()) return null; try{ return el.animate(kf,o); }catch(e){ return null; } };
  const viewKey=g=>[g.t0,curSet().id,curSkin().id,curTable().id,showDim()?1:0].join('|');
  function lockInfo(g){ const n=g.pos.length, fr=new Set(), cov=new Set(); for(let i=0;i<n;i++){ if(!g.alive[i]) continue; if(covered(g,i)) cov.add(i); else if(!blocked(g.pos,g.alive,i)) fr.add(i); } return {fr,cov}; }
  const isHid=(g,i,fr)=>!!g.hid&&!g.over&&!fr.has(i);
  function setFace(el,k,gold,hid){ const s=k+(gold?'g':'')+(hid?'h':''); if(el._s===s) return; el._s=s; el.innerHTML=hid?BACK:`<span class="mj-f">${face(k)}</span>`; el.classList.toggle('gold',!!gold&&!hid); el.classList.toggle('hid',!!hid); }
  const BACK=`<span class="mj-f mj-bk"><svg viewBox="0 0 100 120" aria-hidden="true"><rect x="10" y="10" width="80" height="100" rx="12" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/><g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M50 32v56M26 46l48 28M74 46L26 74"/><path d="M42 38l8 7 8-7M42 82l8-7 8 7M27 57l10-4-2-11M73 63l-10 4 2 11M73 57l-10-4 2-11M27 63l10 4-2 11"/></g></svg></span>`;
  function mkTile(g,i,mz){ const [x,y,z]=g.pos[i], el=document.createElement('button'); el.className='mj-t'; el.dataset.mj='t'; el.dataset.i=i; el.style.cssText=`--x:${x};--y:${y};--z:${z};--ls:${((mz-z)*Math.min(.035,.16/Math.max(1,mz))).toFixed(3)};z-index:${z*2000+y*40+x}`; V.els.set(i,el); V.board.appendChild(el); return el; }
  function build(){ const g=G, root=document.getElementById('mjRoot'); if(!root) return; const L=layout(g), again=V&&V.t0===g.t0&&V.id===g.id;
    V={root,key:viewKey(g),t0:g.t0,id:g.id,board:document.getElementById('mjB'),tray:document.getElementById('mjTray'),els:new Map(),tr:new Map(),lt:g.last&&g.last.t,score:g.score||0,over:null,lock:0,fr:null};
    g.pos.forEach((p,i)=>{ if(g.alive[i]) mkTile(g,i,L.mz); }); states(g,false); trayPos(g); hud(g,false); ending(g,false); fit();
    if(!again&&!g.over&&!g.hist.length) intro(g); idle(); }
  const layout=g=>{ let mx=0,my=0,mz=0; for(const [x,y,z] of g.pos){ mx=Math.max(mx,x+2); my=Math.max(my,y+2); mz=Math.max(mz,z); } return {mx,my,mz}; };
  // brickorna landar lager för lager
  function intro(g){ const T=g.t0, ord=[...V.els.keys()].sort((a,b)=>g.pos[a][2]-g.pos[b][2]||(g.pos[a][0]+g.pos[a][1])-(g.pos[b][0]+g.pos[b][1])), step=Math.min(20,760/ord.length);
    ord.forEach((i,n)=>A(V.els.get(i),[{transform:'translateY(-70px) scale(1.12) rotate(-5deg)',opacity:0},{transform:'translateY(3px) scale(.985)',opacity:1,offset:.72},{transform:'none',opacity:1}],{duration:360,delay:n*step,easing:'cubic-bezier(.3,.7,.4,1)',fill:'backwards'}));
    if(!still()) for(let k=0;k<Math.min(26,ord.length/2);k++) SND.clack(.10+Math.random()*.06,.9+Math.random()*.35,.2+k*step*2/1000*Math.max(1,ord.length/52)); else SND.clack(.3,1);
    if((g.hid||g.gold>=0)&&!g.duel) setTimeout(()=>{ if(V&&V.t0===T&&!V.over) banner(g.hid?'Dolda brickor':'Guldbrickor',g.hid?'De vänds när de blir fria':'Hitta guldparet: +100'); },still()?50:950); }
  // vilka brickor som är fria, låsta eller vända
  function states(g,live){ const {fr,cov}=lockInfo(g), was=V.fr;
    V.els.forEach((el,i)=>{ const f=fr.has(i), h=isHid(g,i,fr), wasH=el.classList.contains('hid'), c='mj-t '+(f?'fr':'bl')+(cov.has(i)?' cov':'')+(!f&&showDim()?' dim':'')+(el.classList.contains('hint')?' hint':'')+(el.classList.contains('gold')?' gold':'')+(wasH?' hid':'');
      if(el.className!==c) el.className=c; el.setAttribute('aria-label',(h?'dold bricka':kname(g.tk[i]))+(f?'':' (låst)')+(g.gold===g.tk[i]&&!h?' (guld)':''));
      if(live&&wasH&&!h){ const k=g.tk[i]; if(A(el,[{transform:'scaleX(1)'},{transform:'scaleX(.04) scaleY(1.05)'}],{duration:120,easing:'ease-in'})) setTimeout(()=>{ if(V&&V.els.get(i)===el){ setFace(el,G.tk[i],G.gold===G.tk[i],false); A(el,[{transform:'scaleX(.04) scaleY(1.05)'},{transform:'scaleX(1.05)',offset:.7},{transform:'none'}],{duration:190,easing:'ease-out'}); SND.clack(.12,1.5); } },115); else setFace(el,k,g.gold===k,false); }
      else { setFace(el,g.tk[i],g.gold===g.tk[i],h); if(live&&was&&f&&!was.has(i)) glint(el,60); } });
    V.fr=fr; }
  // ljus som sveper över en bricka
  function glint(el,delay){ if(still()) return; const s=document.createElement('i'); s.className='mj-gl'; s.innerHTML='<b></b>'; s.firstChild.style.animationDelay=(delay||0)+'ms'; el.appendChild(s); setTimeout(()=>s.remove(),900+(delay||0)); }
  // listen: varje bricka har en plats, och de andra glider ihop när ett par försvinner
  function trayTile(g,i){ const el=document.createElement('span'); el.className='mj-t fr'; el.dataset.ti=i; setFace(el,g.tk[i],g.gold===g.tk[i],false); V.tray.appendChild(el); V.tr.set(i,el); return el; }
  function trayPos(g){ const t=g.tray||[]; t.forEach((i,s)=>{ (V.tr.get(i)||trayTile(g,i)).style.setProperty('--s',s); }); V.tr.forEach((el,i)=>{ if(!t.includes(i)){ V.tr.delete(i); if(!el._go) el.remove(); } });
    V.tray.classList.toggle('warn',t.length>=TRAY-1); V.tray.classList.toggle('full',t.length>=TRAY); }
  const slotRect=s=>V.tray.querySelector(`.mj-slot[data-s="${s}"]`).getBoundingClientRect();
  const from=(a,b)=>`translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width})`;      // från plats a till vilolaget b
  function flyIn(el,r,q){ const d=Math.hypot(r.left-q.left,r.top-q.top), k=r.width/q.width, ms=Math.min(300,190+d*.16), side=r.left<q.left?-1:1;
    el.style.zIndex=20; el.classList.add('air'); const an=A(el,[{transform:from(r,q)},{transform:`translate(${(r.left-q.left)*.42}px,${(r.top-q.top)*.42-20}px) scale(${1+(k-1)*.55+.1}) rotate(${side*5}deg)`,offset:.5},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.35,.55,.35,1)'});
    const land=()=>{ el.style.zIndex=''; el.classList.remove('air'); SND.clack(.34,.92+Math.random()*.1); A(el,[{transform:'scale(1.09,.90)'},{transform:'scale(.97,1.04)',offset:.5},{transform:'none'}],{duration:170,easing:'ease-out'}); };
    if(an) an.onfinish=land; else land(); }
  // två lika möts ovanför listen, krockar och går i bitar
  function smash(g,L,r1,elA,elB,r2,q){ const w=q.width, h=q.height, cx=Math.max(w*1.9,Math.min(innerWidth-w*1.9,q.left+w/2)), cy=q.top+h*.5, gold=g.gold===g.tk[L.i], sA=r1.left+r1.width/2<r2.left+r2.width/2||r1.top>r2.top+h&&r1.left<cx?-1:1, S=1.2;
    const at=(sd,d,b)=>`translate(${cx+sd*w*S*d-w/2-b.left}px,${cy-h/2-b.top-h*.08}px) scale(${S})`; elA._go=elB._go=1; elA.style.zIndex=31; elB.style.zIndex=30; elA.classList.add('air'); elB.classList.add('air');
    const bA=elA._b||q, bB=elB._b||q, o={duration:390,easing:'linear',fill:'forwards'}, e1='cubic-bezier(.25,.6,.35,1)', e2='cubic-bezier(.6,0,.9,.5)';
    const an=A(elA,[{transform:from(r1,bA),easing:e1},{transform:at(sA,1.02,bA)+` rotate(${sA*7}deg)`,offset:.70,easing:e2},{transform:at(sA,.5,bA)}],o); A(elB,[{transform:from(r2,bB),easing:e1},{transform:at(-sA,.86,bB)+` rotate(${-sA*7}deg)`,offset:.70,easing:e2},{transform:at(-sA,.5,bB)}],o);
    const boom=()=>{ elA.remove(); elB.remove(); SND.crash(L.combo||1,gold); buzz(gold?[20,30,40]:14); if(!V) return;
      FX.shards(cx,cy-h*.08,w,h,skinCols(),gold); FX.ring(cx,cy-h*.08,w*(gold?2.1:1.5),gold?'#fde047':'#ffffff'); float(cx,cy+h*.75,'+'+(L.gain||10),gold?'g':'');
      A(V.tray,[{transform:'scale(1)'},{transform:'scale(1.025,.97)',offset:.35},{transform:'none'}],{duration:190}); const p=PRAISE.filter(x=>x[0]===L.combo)[0]; if(p&&!G.over) banner(p[1],`Kombo ×${L.combo}`,1); else if(gold) banner('Guld!','+100 poäng',1); };
    if(an) an.onfinish=boom; else boom(); }
  const PRAISE=[[3,'Fint!'],[5,'Snyggt!'],[8,'Toppen!'],[12,'Strålande!'],[16,'Magiskt!'],[20,'Otroligt!'],[26,'Mästerligt!'],[34,'Legendariskt!']];
  function sync(){ const g=G, L=g.last||{}, act=L.t!==V.lt?L.type:null; V.lt=L.t; const lay=layout(g);
    // mät först, ändra sedan
    const gone=[]; V.els.forEach((el,i)=>{ if(!g.alive[i]) gone.push([i,el,el.getBoundingClientRect()]); }); const inTray=new Map(); V.tr.forEach((el,i)=>inTray.set(i,[el,el.getBoundingClientRect(),+el.style.getPropertyValue('--s')]));
    gone.forEach(([i,el])=>{ el.remove(); V.els.delete(i); }); const backs=[]; g.pos.forEach((p,i)=>{ if(g.alive[i]&&!V.els.has(i)) backs.push([i,mkTile(g,i,lay.mz)]); });
    if(act==='pair'){ const a=gone.find(x=>x[0]===L.i), b=inTray.get(L.j)||gone.find(x=>x[0]===L.j);
      if(a&&b){ const onTray=inTray.has(L.j), s=onTray?b[2]:Math.min(TRAY-1,(g.tray||[]).length), q=slotRect(s), elA=trayTile(g,L.i), elB=onTray?b[0]:trayTile(g,L.j); elA.style.setProperty('--s',s); elB.style.setProperty('--s',s);
        if(elB.getAnimations) elB.getAnimations().forEach(x=>{ x.onfinish=null; x.cancel(); }); elB.style.transition='none'; const base=el=>{ const r=el.getBoundingClientRect(); el._b=r; }; base(elA); base(elB); V.tr.delete(L.i); V.tr.delete(L.j); elA._go=elB._go=1; trayPos(g); smash(g,L,a[2],elA,elB,onTray?b[1]:b[2],q); } }
    trayPos(g);
    if(act==='put'||act==='full'){ const a=gone.find(x=>x[0]===L.i), el=V.tr.get(L.i); if(a&&el) flyIn(el,a[2],el.getBoundingClientRect()); }
    if(act==='shuffle') shuffleFx(g); else states(g,!!act);
    backs.forEach(([i,el],n)=>{ const t=inTray.get(i), q=el.getBoundingClientRect(); el.classList.add('air'); const an=t?A(el,[{transform:from(t[1],q)},{transform:'none'}],{duration:260,delay:n*45,easing:'cubic-bezier(.3,.7,.3,1)',fill:'backwards'}):A(el,[{transform:'scale(.3)',opacity:0},{transform:'scale(1.08)',opacity:1,offset:.7},{transform:'none'}],{duration:260}); const z=el.style.zIndex; el.style.zIndex=90000+n; const dn=()=>{ el.style.zIndex=z; el.classList.remove('air'); SND.clack(.25,1.05); }; if(an) an.onfinish=dn; else dn(); });
    hud(g,!!act); ending(g,true); idle(); }
  // blanda: allt sveps ihop mot mitten, får nya bilder och delas ut igen
  function shuffleFx(g){ const r=V.board.getBoundingClientRect(), mx=r.left+r.width/2, my=r.top+r.height/2, L=[...V.els.values()], me=V; SND.shuffle();
    if(still()||!L[0]||!L[0].animate){ states(g,false); return; } V.lock=now()+640;
    const pos=L.map(el=>{ const q=el.getBoundingClientRect(); return [mx-q.left-q.width/2,my-q.top-q.height/2]; });
    L.forEach((el,n)=>{ const [x,y]=pos[n], a=(Math.random()-.5)*150, d=Math.random()*50, t=`translate(${x*.86+(Math.random()-.5)*46}px,${y*.86+(Math.random()-.5)*46}px) rotate(${a}deg) scale(.82)`;
      A(el,[{transform:'none',easing:'cubic-bezier(.5,0,.6,1)'},{transform:t,offset:.46,easing:'cubic-bezier(.3,.6,.3,1)'},{transform:'none'}],{duration:560,delay:d}); });
    setTimeout(()=>{ if(V===me) states(G,false); },300); }
  /* ---------- poäng, kombo och beröm ---------- */
  function hud(g,live){ const $=q=>V.root.querySelector(q), s=g.score||0, pct=Math.round((1-g.left/g.pos.length)*100), sc=$('#mjScore'); $('#mjLeft').textContent=g.left+' kvar'; $('#mjBar').style.width=pct+'%';
    if(live&&s!==V.score&&!still()){ const a=V.score, t0=performance.now(), me=V; const roll=()=>{ if(V!==me||V.rs!==s) return; const f=Math.min(1,(performance.now()-t0)/420); sc.textContent=Math.round(a+(s-a)*f*(2-f)); if(f<1) requestAnimationFrame(roll); }; V.rs=s; setTimeout(roll,360); setTimeout(()=>{ A(sc,[{transform:'scale(1)'},{transform:'scale(1.22)',offset:.4},{transform:'none'}],{duration:260}); },370); } else sc.textContent=s; V.score=s;
    const cb=$('#mjCombo'), left=COMBO-(now()-(g.ct||0)), on=!g.over&&(g.combo||0)>=2&&left>200; clearTimeout(V.ct); if(!on) cb.classList.remove('on');
    else { if(!live||cb._c!==g.ct){ cb._c=g.ct; cb.innerHTML=`<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="t" cx="22" cy="22" r="19" style="animation-duration:${COMBO}ms;animation-delay:-${COMBO-left}ms"/></svg><b>×${g.combo}</b>`; cb.classList.add('on'); A(cb,[{transform:'scale(.7)'},{transform:'scale(1.2)',offset:.5},{transform:'none'}],{duration:240}); } V.ct=setTimeout(()=>cb.classList.remove('on'),left); }
    const u=$('[data-mj=undo]'), stuck=!g.over&&!nMoves(g), h=$('[data-mj=hint]'); u.disabled=!g.hist.length||g.over; h.disabled=stuck||g.over; $('[data-mj=shuffle]').classList.toggle('puls',stuck); $('#mjStuck').classList.toggle('on',stuck); }
  function banner(t,sub,small){ const o=V&&V.root.querySelector('#mjBan'); if(!o) return; const d=document.createElement('div'); d.className='mj-ban'+(small?' s':''); d.innerHTML=`<b>${t}</b>${sub?`<small>${sub}</small>`:''}`; o.textContent=''; o.appendChild(d); setTimeout(()=>d.remove(),small?1250:1800); }
  function float(x,y,t,c){ const s=document.createElement('div'); s.className='mj-float '+(c||''); s.textContent=t; s.style.left=x+'px'; s.style.top=y+'px'; document.body.appendChild(s); setTimeout(()=>s.remove(),900); }
  // efter en stunds paus glimmar de fria brickorna – ingen ledtråd om vilka som hör ihop
  function idle(){ clearTimeout(V.it); const me=V; if(G.over||still()) return; V.it=setTimeout(function go(){ if(V!==me||!me.root.isConnected||!G||G.over) return; if(!document.hidden) [...me.fr].sort((a,b)=>G.pos[a][0]+G.pos[a][1]-G.pos[b][0]-G.pos[b][1]).forEach((i,n)=>{ const e=me.els.get(i); if(e) glint(e,n*45); }); me.it=setTimeout(go,9000); },10000); }
  /* ---------- slutet ---------- */
  function ending(g,live){ const o=V.root.querySelector('#mjEnd'), kind=!g.over?'':g.lost!==undefined?'lost':g.winner===0?'won':'quit'; if(V.over===kind) return; V.over=kind; V.root.classList.toggle('isover',!!kind); V.root.classList.toggle('iswon',kind==='won'||kind==='quit'); o.innerHTML=kind?endHTML(g,live):''; if(!kind) return; clearTimeout(V.it);
    if(!live){ o.firstElementChild.classList.add('now'); return; }
    if(kind==='lost'){ buzz([40,60,80]); setTimeout(()=>{ if(V){ flash(V.tray,'no'); SND.lose(); } },300); }
    if(kind==='won'){ const me=V, S=g.stars||0; setTimeout(()=>{ if(V!==me) return; SND.win(); buzz([30,40,30,40,80]); FX.confetti(); },still()?0:620); for(let i=0;i<S;i++) setTimeout(()=>{ if(V===me) SND.star(i); },1250+i*330);
      const sc=o.querySelector('.mj-tot'); if(sc&&!still()){ const v=+sc.dataset.v, t0=performance.now()+1000; sc.textContent=0; (function r(){ if(V!==me) return; const f=Math.max(0,Math.min(1,(performance.now()-t0)/900)); sc.textContent=Math.round(v*(1-Math.pow(1-f,3))); if(f<1) requestAnimationFrame(r); })(); } } }
  function endHTML(g,fresh){
    if(g.lost!==undefined) return `<div class="mj-end lost"><h3>Listen är full!</h3><p>Fyra brickor utan par. Lägg tillbaka dem och fortsätt där du var.</p>
        <div class="cbtns"><button class="pri" data-mj="cont">↩️ Fortsätt</button>${g.duel?'':`<button data-mj="again">🔁 Börja om</button>`}<button data-act="lobby">🏠 Lobby</button></div><small>Att fortsätta räknas som hjälp${g.duel?' (+30 s)':''}.</small></div>`;
    const won=g.winner===0, S=g.stars||0, plain=g.duel||g.daily;
    return `<div class="mj-end ${won?'won':''} ${fresh?'fresh':''}"><h3>${won?(plain?'Bordet är tomt!':['','Bra jobbat!','Snyggt!','Perfekt!'][S]):'Avslutat'}</h3>
        ${won&&!plain?`<div class="mj-stars">${[0,1,2].map(i=>`<span class="${i<S?'on':''}" style="animation-delay:${1.2+i*.33}s">★</span>`).join('')}</div>`:''}
        ${won?`<div class="mj-tot" data-v="${g.score||0}">${g.score||0}</div><div class="mj-totl">poäng${g.rec?' · <b>nytt rekord!</b>':g.old?` · rekord ${g.old}`:''}</div>
        <div class="mj-facts"><span><small>Tid</small><b>${fmt(g)}</b></span><span><small>Bästa kombo</small><b>×${g.best||1}</b></span><span><small>Hjälp</small><b>${(g.hints||0)+(g.shuf||0)+(g.saves||0)||'ingen'}</b></span></div>
        ${!plain&&S<3?`<p class="mj-how3">Tre stjärnor: utan hjälp och under ${Math.floor(g.par/60)}:${String(g.par%60).padStart(2,'0')}</p>`:''}${g.daily?`<p>+1 ⭐ · 🔥 ${streak()} ${streak()===1?'dag':'dagar'} i rad</p>`:''}`:''}
        ${(g.unl||[]).map(u=>`<div class="mj-new">🔓 Nytt: <b>${u.name}</b> (${u.lab}) <button data-mj="use" data-t="${u.t}" data-id="${u.id}">Använd</button></div>`).join('')}
        <div class="cbtns">${plain?'':`<button class="pri" data-mj="next">▶️ ${won?`Nivå ${(g.level||1)+1}`:'Försök igen'}</button>`}${won&&!plain?`<button data-mj="again">🔁 Spela igen</button>`:''}<button data-act="lobby">🏠 Lobby</button></div></div>`; }

  /* ---------- ljud: riktiga brickklack ----------
     Klackarna räknas ut en gång som korta ljudfiler i minnet och spelas sedan med lite olika tonhöjd. */
  const SND=(()=>{ let ac=null, buf={}, bus=null; const ok=()=>{ if(sfxOff()||typeof AC==='undefined'||!AC) return false; if(ac!==AC){ ac=AC; make(); } return true; };
    function mk(sec,fn){ const n=Math.floor(ac.sampleRate*sec), b=ac.createBuffer(1,n,ac.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=fn(i/ac.sampleRate); return b; }
    function make(){ const T=6.28318; let lp=0; bus=ac.createGain(); bus.connect(ac.destination);
      const conv=ac.createConvolver(), wet=ac.createGain(), ir=ac.createBuffer(2,Math.floor(ac.sampleRate*.9),ac.sampleRate); for(let c=0;c<2;c++){ const d=ir.getChannelData(c); let y=0; for(let i=0;i<d.length;i++){ y+=((Math.random()*2-1)-y)*.35; d[i]=y*Math.pow(1-i/d.length,3.2); } } conv.buffer=ir; wet.gain.value=.16; bus.connect(conv); conv.connect(wet); wet.connect(ac.destination);
      // bricka mot bricka: några korta egentoner och ett anslag av brus
      buf.clack=[0,1,2].map(v=>{ const f=[1480,2310,3720,5450].map(x=>x*(1+(v-1)*.045)); lp=0; return mk(.13,t=>{ lp+=((Math.random()*2-1)-lp)*.6; return .5*Math.sin(T*f[0]*t)*Math.exp(-t*62)+.36*Math.sin(T*f[1]*t)*Math.exp(-t*85)+.22*Math.sin(T*f[2]*t)*Math.exp(-t*130)+.12*Math.sin(T*f[3]*t)*Math.exp(-t*190)+.5*lp*Math.exp(-t*420)+.35*Math.sin(T*310*t)*Math.exp(-t*70); }); });
      buf.note=mk(1.1,t=>(.62*Math.sin(T*523.25*t)*Math.exp(-t*4.6)+.2*Math.sin(T*1046.5*t)*Math.exp(-t*7)+.13*Math.sin(T*523.25*3.93*t)*Math.exp(-t*24))*Math.min(1,t*700));
      lp=0; buf.crumb=mk(.34,t=>{ lp+=((Math.random()*2-1)-lp)*.8; return lp*Math.exp(-t*15)*(Math.random()<.10?1:.10); }); }
    function play(b,vol,rate,when,dry){ try{ const s=ac.createBufferSource(), g=ac.createGain(); s.buffer=b; s.playbackRate.value=rate; g.gain.value=vol; s.connect(g); g.connect(dry?ac.destination:bus); s.start(ac.currentTime+(when||0)); }catch(e){} }
    const PEN=[0,2,4,7,9], nt=n=>Math.pow(2,(PEN[n%5]+12*Math.floor(n/5))/12);
    return { clack(v,r,w){ if(ok()) play(buf.clack[Math.floor(Math.random()*3)],v,r||1,w); },
      crash(c,gold){ if(!ok()) return; play(buf.clack[1],.5,1.02); play(buf.clack[2],.42,.86,.022); play(buf.crumb,.34,1,.02); const n=Math.min(13,c-1); play(buf.note,.26,nt(n),.03); if(c>=4) play(buf.note,.13,nt(n+2),.09); if(c>=8) play(buf.note,.10,nt(n+4),.15); if(gold) [5,7,9,10,12].forEach((k,i)=>play(buf.note,.15,nt(k),.12+i*.06)); },
      dull(){ if(ok()) play(buf.clack[0],.32,.42,0,1); }, shuffle(){ if(ok()) for(let i=0;i<26;i++) play(buf.clack[i%3],.10+Math.random()*.14,.8+Math.random()*.55,Math.random()*.5+(i>18?.1:0)); },
      hint(){ if(ok()){ play(buf.note,.2,nt(7)); play(buf.note,.16,nt(9),.1); } }, undo(){ if(ok()){ play(buf.note,.14,nt(4)); play(buf.note,.12,nt(2),.08); } },
      star(i){ if(ok()){ play(buf.note,.3,nt(5+i*2)); play(buf.note,.16,nt(7+i*2),.05); } }, win(){ if(ok()) [0,2,3,5,7,8,10].forEach((k,i)=>play(buf.note,.22,nt(k),i*.085)); }, lose(){ if(ok()){ play(buf.note,.22,nt(3)*.5); play(buf.note,.22,nt(1)*.5,.2); play(buf.note,.24,nt(0)*.5,.42); } } }; })();

  /* ---------- skärvor, gnistor och konfetti på en egen rityta (går bara när något rör sig) ---------- */
  const FX=(()=>{ let cv=null, c=null, P=[], raf=0, last=0, glow=null, D=1;
    function init(){ if(!cv||!cv.isConnected){ cv=document.createElement('canvas'); cv.className='mj-fx'; document.body.appendChild(cv); c=cv.getContext('2d'); } D=Math.min(2,devicePixelRatio||1); if(cv.width!==Math.round(innerWidth*D)||cv.height!==Math.round(innerHeight*D)){ cv.width=Math.round(innerWidth*D); cv.height=Math.round(innerHeight*D); }
      if(!glow){ glow=document.createElement('canvas'); glow.width=glow.height=64; const g=glow.getContext('2d'), r=g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.25,'rgba(255,240,190,.7)'); r.addColorStop(1,'rgba(255,220,140,0)'); g.fillStyle=r; g.fillRect(0,0,64,64); } if(!raf){ last=performance.now(); raf=requestAnimationFrame(step); } }
    function step(t){ const dt=Math.min(.034,(t-last)/1000); last=t; c.setTransform(D,0,0,D,0,0); c.clearRect(0,0,innerWidth,innerHeight); let n=0;
      for(const p of P){ p.l-=dt; if(p.l<=0||p.y>innerHeight+60) continue; P[n++]=p; if(p.d>0){ p.d-=dt; p.l+=dt; continue; } const f=p.l/p.L;
        if(p.k==='r'){ const e=1-f; c.globalAlpha=f*.8; c.lineWidth=1+7*f; c.strokeStyle=p.c; c.beginPath(); c.arc(p.x,p.y,p.r*(.35+.65*(1-Math.pow(1-e,3))),0,7); c.stroke(); continue; }
        const dr=Math.exp(-p.q*dt); p.vx*=dr; p.vy=p.vy*dr+p.g*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.a+=p.w*dt; c.globalAlpha=Math.min(1,f*2.4);
        if(p.k==='s'){ const s=p.r*(.4+.6*f); c.globalCompositeOperation='lighter'; c.drawImage(glow,p.x-s,p.y-s,s*2,s*2); c.globalCompositeOperation='source-over'; continue; }
        c.save(); c.translate(p.x,p.y); c.rotate(p.a); if(p.k==='c'){ c.scale(1,Math.cos(p.a*1.7+p.r)); c.fillStyle=p.c; c.fillRect(-p.r*.5,-p.r*.8,p.r,p.r*1.6); } else { c.fillStyle=p.e; c.beginPath(); p.s.forEach(([x,y],i)=>i?c.lineTo(x+2,y+3):c.moveTo(x+2,y+3)); c.closePath(); c.fill(); c.fillStyle=p.c; c.beginPath(); p.s.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath(); c.fill(); } c.restore(); }
      P.length=n; c.globalAlpha=1; if(n) raf=requestAnimationFrame(step); else { c.clearRect(0,0,innerWidth,innerHeight); raf=0; } }
    const R=(a,b)=>a+Math.random()*(b-a);
    return { n:()=>P.length,
      // brickorna spricker i kantiga bitar som sprids utåt och faller
      shards(x,y,w,h,col,gold){ if(still()) return; init(); for(const sd of [-1,1]) for(let j=0;j<4;j++) for(let i=0;i<3;i++){ const px=x+sd*w*.55+(i-1)*w*.3, py=y+(j-1.5)*h*.25, a=Math.atan2(py-y,px-x)+R(-.4,.4), v=R(90,330), r=w*R(.10,.19), n=3+Math.floor(Math.random()*3), s=[]; for(let q=0;q<n;q++){ const b=q/n*6.283+R(0,.7); s.push([Math.cos(b)*r*R(.7,1.2),Math.sin(b)*r*R(.7,1.2)]); }
            P.push({k:'t',x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v-R(60,190),g:900,q:1.2,a:R(0,6),w:R(-9,9),s,c:gold?['#fff3b0','#fde047','#f5b81c'][i]:Math.random()<.18?['#1d4ed8','#15803d','#dc2626'][i]:col[0],e:gold?'#a16207':col[1],L:.62,l:R(.4,.62)}); }
        for(let i=0;i<(gold?34:16);i++){ const a=R(0,6.283), v=R(80,gold?420:300); P.push({k:'s',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:60,q:3.2,a:0,w:0,r:R(5,13),L:.7,l:R(.35,.7)}); } },
      ring(x,y,r,col){ if(still()) return; init(); P.push({k:'r',x,y,r,c:col,L:.36,l:.36,vx:0,vy:0}); },
      confetti(){ if(still()) return; init(); const C=['#fde047','#f472b6','#38bdf8','#34d399','#a78bfa','#fb923c','#ffffff']; for(const sd of [0,1]) for(let i=0;i<70;i++){ const a=sd?R(3.6,4.5):R(4.92,5.82), v=R(520,1250); P.push({k:'c',x:sd?innerWidth+8:-8,y:innerHeight*.72,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:520,q:1.5,a:R(0,6),w:R(-7,7),r:R(7,12),c:C[i%7],d:R(0,.35),L:3.2,l:R(2.2,3.2)}); } },
      clear(){ P.length=0; } }; })();
  const skinCols=()=>{ const s=curSkin(); return [s.f[1],s.e[1]]; };

  function flash(el,cls){ if(!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(()=>el.classList.remove(cls),450); }
  function setHint(p){ document.querySelectorAll('.mj-t.hint').forEach(e=>e.classList.remove('hint')); mjHint=p; if(p) p.forEach(i=>{ const e=V&&(V.els.get(i)||V.tr.get(i)); if(e) e.classList.add('hint'); }); }
  // en träff alldeles bredvid en fri bricka räknas som den brickan
  function nearFree(x,y){ if(!V||!V.fr||(!x&&!y)) return -1; let best=-1, bd=1e9; V.fr.forEach(i=>{ const e=V.els.get(i); if(!e) return; const r=e.getBoundingClientRect(), dx=Math.max(r.left-x,0,x-r.right), dy=Math.max(r.top-y,0,y-r.bottom), d=Math.hypot(dx,dy); if(d<r.width*.15&&d<bd){ bd=d; best=i; } }); return best; }
  function tapTile(i,ev){ if(!G||G.over||!V||now()<V.lock) return; let el=V.els.get(i);
    if(i<0||!el||!V.fr.has(i)){ const j=ev?nearFree(ev.clientX,ev.clientY):-1; if(j>=0){ i=j; el=V.els.get(j); } else { if(el){ flash(el,'no'); buzz(20); SND.dull(); if(mjLockMsg++<2) toast('Låst – en bricka är fri när inget ligger ovanpå och vänster eller höger sida är fri'); } return; } }
    unlockAudio(); SND.clack(.22,1.22+Math.random()*.1); setHint(null); doAct({type:'tap',i}); }
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-mj]'); if(!b){ if(V&&G&&G.kind==='mahjong'&&view==='game'&&e.target.closest('#mjWrap')) tapTile(-1,e); return; } const a=b.dataset.mj;
    if(a==='daily'||a==='play'){ mjDaily=a==='daily'; if(a==='play') mjPick=+b.dataset.lv||0; mjHint=null; unlockAudio(); KIT.startSolo('mahjong',lsGet('ry_name')||'Du'); return; }
    if(a==='free'){ lsSet('mj_free',showDim()?'0':'1'); if(G&&G.kind==='mahjong'&&view==='game') render(); return; }
    if(a==='look'){ showLook(); return; }
    if(a==='menu'){ showMahjongMenu(); return; }
    if(a==='pickl'){ const u=unlockables().find(x=>x.t===b.dataset.t&&x.x.id===b.dataset.id); if(u&&u.x.cost>totalStars()){ toast(`Låses upp vid ${u.x.cost} ⭐ – du har ${totalStars()}`); buzz(20); return; }
      lsSet('mj_'+b.dataset.t,b.dataset.id); sfx.pick(); if(G&&G.kind==='mahjong'&&view==='game') render(); showLook(); return; }
    if(a==='use'){ lsSet('mj_'+b.dataset.t,b.dataset.id); sfx.pick(); b.textContent='✓ Vald'; b.disabled=true; if(G&&G.kind==='mahjong') setTimeout(()=>render(),250); return; }
    if(!G||G.kind!=='mahjong') return;
    if(a==='next'){ mjDaily=false; mjHint=null; mjPick=G.winner===0?(G.level||1)+1:(G.level||1); KIT.startSolo('mahjong',G.names[0]); return; }
    if(a==='again'){ mjDaily=!!G.daily; mjPick=G.level||1; mjHint=null; KIT.startSolo('mahjong',G.names[0]); return; }
    if(a==='cont'){ setHint(null); SND.undo(); doAct({type:'cont'}); return; }
    if(a==='undo'){ setHint(null); if(!G.over) doAct({type:'undo'}); return; }
    if(a==='shuffle'){ if(G.over||V&&now()<V.lock) return; setHint(null); doAct({type:'shuffle'}); return; }
    if(a==='hint'){ const m=moves(G); const p=m.single.length?[m.single[Math.floor(Math.random()*m.single.length)]]:m.pairs.length?m.pairs[Math.floor(Math.random()*m.pairs.length)]:null; if(!p) return; if(p.length===1) p.push((G.tray||[]).find(j=>key(G.tk[j])===key(G.tk[p[0]]))); clearTimeout(mjHintT); mjHintT=setTimeout(()=>setHint(null),3500); SND.hint(); doAct({type:'hint'}); setHint(p); return; }
    if(a==='t') tapTile(+b.dataset.i,e); });

  /* ---------- menyer ---------- */
  function calendar(){ const D=J('mj_daily',{}), t=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Stockholm'})), y=t.getFullYear(), m=t.getMonth(), days=new Date(y,m+1,0).getDate(), off=(new Date(y,m,1).getDay()+6)%7, d0=Math.floor(Date.UTC(y,m,1)/864e5);
    const mon=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'][m], done=Object.keys(D).filter(k=>+k>=d0&&+k<d0+days).length;
    let h=`<div class="mj-cal"><div class="mj-calh">📅 ${mon} · ${done} av ${days} dagar</div>${['M','T','O','T','F','L','S'].map(x=>`<b>${x}</b>`).join('')}${'<i></i>'.repeat(off)}`;
    for(let d=1;d<=days;d++){ const n=d0+d-1; h+=`<i class="${D[n]?'ok':''} ${n===dayNo()?'td':''}">${D[n]?'★':d}</i>`; } return h+'</div>'; }
  window.showMahjongMenu=function(){ const n=lvl(), S=starsMap(), tot=totalStars(), D=J('mj_daily',{}), today=D[dayNo()], d=levelDef(n), sk=streak();
    const next=unlockables().filter(u=>u.x.cost>tot).sort((a,b)=>a.x.cost-b.x.cost)[0];
    const maxShow=Math.max(n+3,12); let map='';
    for(let l=1;l<=maxShow;l++){ const s=S[l]||0, open=l<=n; map+=`<button class="mj-lvb ${open?'':'lk'} ${l===n?'cur':''}" ${open?`data-mj="play" data-lv="${l}"`:'disabled'}><b>${open?l:'🔒'}</b>${hidLv(l)?'<i>dold</i>':''}<small>${open?'★'.repeat(s)+'☆'.repeat(3-s):l}</small></button>`; }
    openModal(`<div class="mj-menu"><h3>🀄 Vittangi</h3>
      <div class="mj-sum"><span>⭐ <b>${tot}</b> stjärnor</span>${(J('mj_stats',{}).combo||0)>1?`<span>⚡ bästa kombo <b>×${J('mj_stats',{}).combo}</b></span>`:''}${sk?`<span>🔥 <b>${sk}</b> ${sk===1?'dag':'dagar'} i rad</span>`:''}</div>
      ${next?`<div class="mj-nextu">Nästa belöning: <b>${next.x.name}</b> (${next.lab}) vid ${next.x.cost} ⭐<i style="width:${Math.round(tot/next.x.cost*100)}%"></i></div>`:''}
      <div class="btns" style="flex-direction:column"><button class="pri" data-mj="play">▶️ Spela nivå ${n} · ${LAYS[d.lay].name}</button>
      <button class="pri mj-dbtn" data-mj="daily">📅 Dagens bricka ${today?'✅':'· ny!'}</button></div>
      <div class="mj-map">${map}</div>
      ${calendar()}
      <div class="btns" style="flex-direction:column"><button data-mj="look">🎨 Utseende – brickor, färger och bord</button>${typeof DUEL!=='undefined'?DUEL.btn('mahjong'):''}<button data-act="close">Stäng</button></div>
      <details class="mj-how"><summary>Hur spelar man?</summary><p>Para ihop två likadana brickor som är <b>fria</b>. En bricka är fri när inget ligger ovanpå den och den är fri på vänster eller höger sida. Brickan hamnar på listen ovanför brädet, och två likadana på listen försvinner. Får listen fyra brickor utan par är den full, men du kan alltid fortsätta. Töm hela bordet!</p><p>Tar du flera par i följd inom åtta sekunder växer <b>komboen</b> och varje par ger mer poäng. <b>Guldbrickor</b> (från nivå 4) ger 100 poäng extra. På var femte nivå från nivå 10 ligger brickorna med <b>baksidan upp</b> tills de blir fria.</p><p>⭐⭐⭐ får du utan ledtrådar och blandningar och under måltiden. Är det stopp kostar det inget att blanda. Varje dagens bricka ger en extra stjärna. Stjärnorna låser upp nya brickor, färger och bord.</p>
      <label class="mj-opt"><input type="checkbox" data-mj="free" ${showDim()?'checked':''}> Visa låsta brickor lite mörkare</label></details></div>`,'mjmenu');
    const cur=document.querySelector('.mj-lvb.cur'); if(cur&&cur.scrollIntoView) cur.scrollIntoView({block:'nearest',inline:'center'}); };
  function showLook(){ const tot=totalStars(), set=curSet(), skin=curSkin(), tab=curTable(), inGame=G&&G.kind==='mahjong'&&view==='game';
    const opt=(t,x,sel,prev)=>{ const lk=x.cost>tot; return `<button class="mj-lo ${sel?'on':''} ${lk?'lk':''}" data-mj="pickl" data-t="${t}" data-id="${x.id}">${prev}<span>${x.name}</span><small>${lk?`🔒 ${x.cost} ⭐`:sel?'✓ vald':''}</small></button>`; };
    const sample=(s,sk,ks)=>`<div class="mj-pv set-${s.id}" style="${skinVars(sk)}">${ks.map(k=>`<span class="mj-t fr">${face(k,s)}</span>`).join('')}</div>`;
    openModal(`<div class="mj-menu"><h3>🎨 Utseende</h3><div class="mj-sum"><span>⭐ <b>${tot}</b> stjärnor</span></div>
      <h4>Brickor</h4><div class="mj-looks">${SETS.map(s=>opt('set',s,s.id===set.id,sample(s,skin,s.id==='klassisk'?[0,31]:[0,25]))).join('')}</div>
      <h4>Brickfärg</h4><div class="mj-looks">${SKINS.map(s=>opt('skin',s,s.id===skin.id,sample(set,s,[set.id==='klassisk'?4:2]))).join('')}</div>
      <h4>Bord</h4><div class="mj-looks">${TABLES.map(t=>opt('table',t,t.id===tab.id,`<div class="mj-tb t-${t.id}"></div>`)).join('')}</div>
      <div class="btns" style="flex-direction:column">${inGame?'<button class="pri" data-act="close">▶️ Tillbaka till spelet</button>':'<button class="pri" data-mj="menu">← Tillbaka</button>'}</div></div>`,'mjlook'); }
  GINFO.mahjong.menu=()=>showMahjongMenu();
  GINFO.mahjong.duel=n=>{ mjDaily=false; mjPick=lvl(); mjHint=null; KIT.startSolo('mahjong',n); };
  window.MJ={view:()=>V, fx:FX, dealTray, LAYS, SETS, SKINS, TABLES, blocked, pairs, deal, makePairs, levelDef, face, totalStars, starsFor};

  /* ---------- utseende ---------- */
  st.textContent=`
.mj-scene::before,.mj-scene::after{content:'';position:fixed;top:0;right:0;bottom:0;left:0;z-index:-1;pointer-events:none}
.mj-scene::after{background:radial-gradient(ellipse at 50% 45%,transparent 45%,rgba(0,0,0,.34))}
.t-bambu::before,.mj-tb.t-bambu{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect x='321' y='-20' width='18' height='78' rx='7' fill='%230f4a33' opacity='.55'/%3E%3Crect x='321' y='64' width='18' height='78' rx='7' fill='%230f4a33' opacity='.55'/%3E%3Crect x='321' y='148' width='18' height='78' rx='7' fill='%230f4a33' opacity='.55'/%3E%3Crect x='321' y='232' width='18' height='78' rx='7' fill='%230f4a33' opacity='.55'/%3E%3Crect x='321' y='316' width='18' height='78' rx='7' fill='%230f4a33' opacity='.55'/%3E%3Crect x='373' y='-20' width='18' height='78' rx='7' fill='%23134f38' opacity='.55'/%3E%3Crect x='373' y='64' width='18' height='78' rx='7' fill='%23134f38' opacity='.55'/%3E%3Crect x='373' y='148' width='18' height='78' rx='7' fill='%23134f38' opacity='.55'/%3E%3Crect x='373' y='232' width='18' height='78' rx='7' fill='%23134f38' opacity='.55'/%3E%3Crect x='373' y='316' width='18' height='78' rx='7' fill='%23134f38' opacity='.55'/%3E%3Cpath transform='translate(350 151) rotate(146)' d='M0 0C26 -13 72 -10 103 0C72 9 26 13 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(350 151) rotate(166)' d='M0 0C30 -9 83 -7 118 0C83 6 30 9 0 0z' fill='%231c6b49' opacity='.38'/%3E%3Cpath transform='translate(350 151) rotate(193)' d='M0 0C23 -14 64 -11 92 0C64 10 23 14 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(350 151) rotate(223)' d='M0 0C26 -14 74 -11 105 0C74 10 26 14 0 0z' fill='%230d4630' opacity='.30'/%3E%3Cpath transform='translate(299 38) rotate(158)' d='M0 0C26 -14 73 -11 104 0C73 10 26 14 0 0z' fill='%230d4630' opacity='.22'/%3E%3Cpath transform='translate(299 38) rotate(166)' d='M0 0C22 -13 63 -10 90 0C63 9 22 13 0 0z' fill='%230d4630' opacity='.38'/%3E%3Cpath transform='translate(299 38) rotate(186)' d='M0 0C33 -11 92 -9 132 0C92 8 33 11 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(299 38) rotate(220)' d='M0 0C31 -12 88 -10 125 0C88 8 31 12 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(307 113) rotate(146)' d='M0 0C26 -9 72 -7 103 0C72 6 26 9 0 0z' fill='%230d4630' opacity='.30'/%3E%3Cpath transform='translate(307 113) rotate(179)' d='M0 0C23 -11 65 -9 93 0C65 8 23 11 0 0z' fill='%238fd0a4' opacity='.38'/%3E%3Cpath transform='translate(307 113) rotate(195)' d='M0 0C26 -13 74 -10 106 0C74 9 26 13 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(307 113) rotate(219)' d='M0 0C28 -13 80 -10 114 0C80 9 28 13 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(351 86) rotate(142)' d='M0 0C34 -11 94 -9 134 0C94 8 34 11 0 0z' fill='%238fd0a4' opacity='.22'/%3E%3Cpath transform='translate(351 86) rotate(169)' d='M0 0C31 -11 87 -9 124 0C87 8 31 11 0 0z' fill='%238fd0a4' opacity='.22'/%3E%3Cpath transform='translate(351 86) rotate(189)' d='M0 0C31 -14 88 -11 125 0C88 10 31 14 0 0z' fill='%230d4630' opacity='.22'/%3E%3Cpath transform='translate(351 86) rotate(216)' d='M0 0C24 -9 69 -7 98 0C69 6 24 9 0 0z' fill='%230d4630' opacity='.38'/%3E%3Cpath transform='translate(299 123) rotate(144)' d='M0 0C26 -9 71 -7 102 0C71 6 26 9 0 0z' fill='%231c6b49' opacity='.30'/%3E%3Cpath transform='translate(299 123) rotate(164)' d='M0 0C24 -12 69 -10 98 0C69 8 24 12 0 0z' fill='%231c6b49' opacity='.30'/%3E%3Cpath transform='translate(299 123) rotate(187)' d='M0 0C30 -13 83 -10 118 0C83 9 30 13 0 0z' fill='%230d4630' opacity='.38'/%3E%3Cpath transform='translate(299 123) rotate(218)' d='M0 0C29 -11 80 -9 115 0C80 8 29 11 0 0z' fill='%238fd0a4' opacity='.30'/%3E%3Cpath transform='translate(376 79) rotate(142)' d='M0 0C21 -9 59 -7 84 0C59 6 21 9 0 0z' fill='%238fd0a4' opacity='.22'/%3E%3Cpath transform='translate(376 79) rotate(165)' d='M0 0C23 -12 64 -10 92 0C64 8 23 12 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(376 79) rotate(194)' d='M0 0C22 -14 62 -11 89 0C62 10 22 14 0 0z' fill='%230d4630' opacity='.38'/%3E%3Cpath transform='translate(376 79) rotate(218)' d='M0 0C26 -10 72 -8 103 0C72 7 26 10 0 0z' fill='%231c6b49' opacity='.38'/%3E%3C/svg%3E") 100% 0/min(78vw,430px) no-repeat,url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect x='17' y='-20' width='18' height='78' rx='7' fill='%230c3b29' opacity='.55'/%3E%3Crect x='17' y='64' width='18' height='78' rx='7' fill='%230c3b29' opacity='.55'/%3E%3Crect x='17' y='148' width='18' height='78' rx='7' fill='%230c3b29' opacity='.55'/%3E%3Crect x='17' y='232' width='18' height='78' rx='7' fill='%230c3b29' opacity='.55'/%3E%3Crect x='17' y='316' width='18' height='78' rx='7' fill='%230c3b29' opacity='.55'/%3E%3Crect x='67' y='-20' width='18' height='78' rx='7' fill='%230f4430' opacity='.55'/%3E%3Crect x='67' y='64' width='18' height='78' rx='7' fill='%230f4430' opacity='.55'/%3E%3Crect x='67' y='148' width='18' height='78' rx='7' fill='%230f4430' opacity='.55'/%3E%3Crect x='67' y='232' width='18' height='78' rx='7' fill='%230f4430' opacity='.55'/%3E%3Crect x='67' y='316' width='18' height='78' rx='7' fill='%230f4430' opacity='.55'/%3E%3Cpath transform='translate(39 244) rotate(-56)' d='M0 0C22 -10 62 -8 88 0C62 7 22 10 0 0z' fill='%238fd0a4' opacity='.30'/%3E%3Cpath transform='translate(39 244) rotate(-42)' d='M0 0C22 -10 62 -8 88 0C62 7 22 10 0 0z' fill='%238fd0a4' opacity='.30'/%3E%3Cpath transform='translate(39 244) rotate(-8)' d='M0 0C30 -9 85 -7 121 0C85 6 30 9 0 0z' fill='%231c6b49' opacity='.38'/%3E%3Cpath transform='translate(39 244) rotate(18)' d='M0 0C26 -12 73 -10 104 0C73 8 26 12 0 0z' fill='%238fd0a4' opacity='.30'/%3E%3Cpath transform='translate(116 253) rotate(-66)' d='M0 0C28 -10 78 -8 111 0C78 7 28 10 0 0z' fill='%230d4630' opacity='.22'/%3E%3Cpath transform='translate(116 253) rotate(-36)' d='M0 0C28 -12 79 -10 113 0C79 8 28 12 0 0z' fill='%231c6b49' opacity='.38'/%3E%3Cpath transform='translate(116 253) rotate(-17)' d='M0 0C30 -11 85 -9 122 0C85 8 30 11 0 0z' fill='%230d4630' opacity='.30'/%3E%3Cpath transform='translate(116 253) rotate(16)' d='M0 0C30 -12 83 -10 119 0C83 8 30 12 0 0z' fill='%230d4630' opacity='.22'/%3E%3Cpath transform='translate(17 236) rotate(-61)' d='M0 0C31 -9 87 -7 124 0C87 6 31 9 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(17 236) rotate(-28)' d='M0 0C23 -13 65 -10 93 0C65 9 23 13 0 0z' fill='%230d4630' opacity='.22'/%3E%3Cpath transform='translate(17 236) rotate(-18)' d='M0 0C28 -9 80 -7 114 0C80 6 28 9 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(17 236) rotate(10)' d='M0 0C22 -13 62 -10 89 0C62 9 22 13 0 0z' fill='%231c6b49' opacity='.22'/%3E%3Cpath transform='translate(84 375) rotate(-54)' d='M0 0C24 -13 69 -10 98 0C69 9 24 13 0 0z' fill='%231c6b49' opacity='.38'/%3E%3Cpath transform='translate(84 375) rotate(-40)' d='M0 0C22 -13 63 -10 90 0C63 9 22 13 0 0z' fill='%230d4630' opacity='.22'/%3E%3Cpath transform='translate(84 375) rotate(-10)' d='M0 0C31 -11 87 -9 124 0C87 8 31 11 0 0z' fill='%238fd0a4' opacity='.38'/%3E%3Cpath transform='translate(84 375) rotate(20)' d='M0 0C30 -10 83 -8 119 0C83 7 30 10 0 0z' fill='%231c6b49' opacity='.30'/%3E%3Cpath transform='translate(55 285) rotate(-59)' d='M0 0C28 -14 78 -11 112 0C78 10 28 14 0 0z' fill='%230d4630' opacity='.22'/%3E%3Cpath transform='translate(55 285) rotate(-37)' d='M0 0C26 -10 71 -8 102 0C71 7 26 10 0 0z' fill='%230d4630' opacity='.38'/%3E%3Cpath transform='translate(55 285) rotate(-10)' d='M0 0C24 -11 66 -9 94 0C66 8 24 11 0 0z' fill='%230d4630' opacity='.38'/%3E%3Cpath transform='translate(55 285) rotate(12)' d='M0 0C26 -11 73 -9 104 0C73 8 26 11 0 0z' fill='%238fd0a4' opacity='.38'/%3E%3Cpath transform='translate(32 318) rotate(-56)' d='M0 0C22 -10 61 -8 87 0C61 7 22 10 0 0z' fill='%238fd0a4' opacity='.30'/%3E%3Cpath transform='translate(32 318) rotate(-38)' d='M0 0C32 -10 90 -8 129 0C90 7 32 10 0 0z' fill='%231c6b49' opacity='.30'/%3E%3Cpath transform='translate(32 318) rotate(-20)' d='M0 0C32 -12 91 -10 130 0C91 8 32 12 0 0z' fill='%231c6b49' opacity='.30'/%3E%3Cpath transform='translate(32 318) rotate(17)' d='M0 0C24 -10 66 -8 94 0C66 7 24 10 0 0z' fill='%231c6b49' opacity='.22'/%3E%3C/svg%3E") 0 100%/min(74vw,400px) no-repeat,radial-gradient(ellipse at 50% 38%,#4f9f78,#23694c 58%,#114031)}.mj-tb.t-bambu{background-size:40px,36px,auto}
.t-norrsken::before,.mj-tb.t-norrsken{background:radial-gradient(60% 35% at 30% 18%,rgba(52,211,153,.55),transparent 70%),radial-gradient(50% 30% at 75% 10%,rgba(167,139,250,.45),transparent 70%),radial-gradient(70% 30% at 60% 30%,rgba(45,212,191,.35),transparent 70%),radial-gradient(1px 1px at 12% 40%,#fff,transparent),radial-gradient(1px 1px at 82% 55%,#fff,transparent),radial-gradient(1.5px 1.5px at 45% 70%,#fff,transparent),radial-gradient(1px 1px at 68% 85%,#fff,transparent),linear-gradient(180deg,#071028,#0b1c3a 55%,#0d2440)}
.t-filt::before,.mj-tb.t-filt{background:radial-gradient(ellipse at 50% 40%,#1f7a4d,#0f4d2f 60%,#06291a)}
.mj-tb.t-rymd{background:radial-gradient(1px 1px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 60%,#fff,transparent),radial-gradient(circle at 80% 20%,#3b2a7a,transparent 50%),#0a1030}
.t-solnedgang::before,.mj-tb.t-solnedgang{background:radial-gradient(circle at 50% 75%,rgba(253,224,71,.55),transparent 35%),linear-gradient(180deg,#2e1065,#7c2d72 35%,#db5f3c 70%,#f59e0b)}
.t-fjallsjo::before,.mj-tb.t-fjallsjo{background:linear-gradient(170deg,transparent 52%,rgba(255,255,255,.08) 52%),linear-gradient(195deg,transparent 58%,rgba(255,255,255,.06) 58%),linear-gradient(180deg,#5b9cc4,#3b7fab 45%,#1f5d85 62%,#123c5a)}
.t-korall::before,.mj-tb.t-korall{background:radial-gradient(40% 25% at 20% 100%,rgba(251,113,133,.5),transparent),radial-gradient(35% 22% at 85% 100%,rgba(251,146,60,.45),transparent),radial-gradient(120% 60% at 50% -10%,rgba(125,211,252,.55),transparent 60%),linear-gradient(180deg,#0e7490,#0c4a6e 70%,#082f49)}
.t-lavendel::before,.mj-tb.t-lavendel{background:radial-gradient(circle at 30% 20%,rgba(255,255,255,.2),transparent 40%),linear-gradient(160deg,#8b6fd6,#6d43c9 50%,#3f1a8a)}
.t-tra::before,.mj-tb.t-tra{background:repeating-linear-gradient(92deg,rgba(0,0,0,.07) 0 3px,transparent 3px 19px),repeating-linear-gradient(88deg,rgba(255,255,255,.05) 0 2px,transparent 2px 33px),linear-gradient(180deg,#7a4e2a,#5e381d 60%,#40240f)}
body[data-game=mahjong] #app{padding-bottom:12px!important}
.mj-scene{position:relative}
.mj-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 2px 6px;text-shadow:0 1px 3px rgba(0,0,0,.45);color:#fff}
.mj-head>div{flex:1;display:flex;flex-direction:column;line-height:1.15}.mj-head small{font-size:12px;opacity:.88;font-weight:500}
.mj-hl{align-items:flex-start;gap:2px}.mj-hs{align-items:center}.mj-hr{align-items:flex-end;font-variant-numeric:tabular-nums}.mj-hr b{font-size:17px}
.mj-hs b{font-size:30px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;display:inline-block}
.mj-lv{padding:2px 11px;border-radius:999px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.3);font-weight:700;font-size:15px;white-space:nowrap}
.mj-prog{height:6px;border-radius:9px;background:rgba(0,0,0,.26);overflow:hidden;margin:0 2px 8px}
.mj-prog i{display:block;height:100%;width:0;border-radius:9px;background:linear-gradient(90deg,#86efac,#fde047);transition:width .5s cubic-bezier(.2,.8,.3,1)}
.mj-trw{position:relative;z-index:3;width:max-content;margin:0 auto 4px}
.mj-tray{--tw:min(15.6vw,66px);--th:calc(var(--tw)*1.3);--gap:7px;position:relative;display:flex;gap:var(--gap);padding:8px 13px 13px 9px;border-radius:20px;background:linear-gradient(180deg,rgba(6,28,20,.62),rgba(6,28,20,.42));border:1.5px solid rgba(255,255,255,.26);box-shadow:inset 0 3px 10px rgba(0,0,0,.4),0 4px 14px rgba(0,0,0,.18);transition:box-shadow .25s,border-color .25s}
.mj-tray.warn{border-color:#fbbf24;box-shadow:inset 0 3px 10px rgba(0,0,0,.4),0 0 16px rgba(251,191,36,.6)}
.mj-tray.full{border-color:#ef4444;background:rgba(127,29,29,.62);box-shadow:inset 0 3px 10px rgba(0,0,0,.4),0 0 24px rgba(239,68,68,.75)}
.mj-slot{width:var(--tw);height:var(--th);border-radius:calc(var(--tw)*.14);background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14)}
.mj-tray.warn .mj-slot:nth-child(4){animation:mjwarn 1.1s ease-in-out infinite}@keyframes mjwarn{50%{background:rgba(251,191,36,.4)}}
.mj-combo{position:absolute;right:-16px;top:-14px;width:46px;height:46px;border-radius:50%;background:linear-gradient(160deg,#fb923c,#db2777);box-shadow:0 3px 10px rgba(0,0,0,.4);opacity:0;transform:scale(.4);transition:opacity .2s,transform .2s;pointer-events:none;z-index:4}
.mj-combo.on{opacity:1;transform:none}.mj-combo svg{position:absolute;top:1px;left:1px;width:44px;height:44px;transform:rotate(-90deg)}
.mj-combo circle{fill:none;stroke:rgba(255,255,255,.28);stroke-width:4}.mj-combo .t{stroke:#fff;stroke-dasharray:119.4;stroke-linecap:round;animation:mjring linear both}@keyframes mjring{to{stroke-dashoffset:119.4}}
.mj-combo b{position:absolute;top:0;left:0;width:46px;line-height:46px;text-align:center;font-size:17px;font-weight:700;color:#fff}
.mj-wrap{position:relative;z-index:1;display:flex;justify-content:center;margin:2px 0 6px;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.mj-b{position:relative;z-index:0;isolation:isolate}
.mj-t{position:absolute;left:calc(var(--x)*var(--tw)/2 + (var(--mz) - var(--z))*var(--dz));top:calc(var(--y)*var(--th)/2 + (var(--mz) - var(--z))*var(--dz));width:var(--tw);height:var(--th);margin:0;padding:0;border:0;overflow:visible;
  border-radius:calc(var(--tw)*.14);color:#111;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;
  background:radial-gradient(130% 90% at 22% 6%,#fff,transparent 58%),linear-gradient(155deg,var(--f1),var(--f2) 62%,var(--f3));
  box-shadow:inset 0 0 0 1px rgba(70,50,20,.20),inset calc(var(--tw)*.025) calc(var(--tw)*.03) 0 rgba(255,255,255,.95),inset calc(var(--tw)*-.02) calc(var(--tw)*-.03) calc(var(--tw)*.03) rgba(90,70,30,.20),
    calc(var(--tw)*.018) calc(var(--tw)*.02) 0 var(--e1),calc(var(--tw)*.036) calc(var(--tw)*.04) 0 var(--e1),calc(var(--tw)*.054) calc(var(--tw)*.06) 0 var(--e1),calc(var(--tw)*.072) calc(var(--tw)*.08) 0 var(--e2),calc(var(--tw)*.09) calc(var(--tw)*.10) 0 var(--e2),calc(var(--tw)*.108) calc(var(--tw)*.12) 0 var(--e2),
    calc(var(--tw)*.15) calc(var(--tw)*.2) calc(var(--tw)*.15) rgba(0,0,0,.42)}
.mj-t::after{content:'';position:absolute;top:0;right:0;bottom:0;left:0;border-radius:inherit;background:#17283a;opacity:var(--ls,0);transition:opacity .28s;pointer-events:none}
.mj-b .mj-t.bl{cursor:default}.mj-b .mj-t.dim::after{opacity:calc(.30 + var(--ls,0))}.mj-b .mj-t.cov.dim::after{opacity:calc(.36 + var(--ls,0))}
.mj-b .mj-t.fr:active{transform:translate(-2%,-5%) scale(1.05)}
.mj-tray .mj-t{left:calc(9px + var(--s)*(var(--tw) + var(--gap)));top:8px;cursor:default;transition:left .2s cubic-bezier(.3,.7,.3,1)}
.mj-t.air{box-shadow:inset 0 0 0 1px rgba(70,50,20,.2),inset calc(var(--tw)*.025) calc(var(--tw)*.03) 0 rgba(255,255,255,.95),calc(var(--tw)*.036) calc(var(--tw)*.04) 0 var(--e1),calc(var(--tw)*.072) calc(var(--tw)*.08) 0 var(--e2),calc(var(--tw)*.108) calc(var(--tw)*.12) 0 var(--e2),calc(var(--tw)*.2) calc(var(--tw)*.42) calc(var(--tw)*.32) rgba(0,0,0,.38)}
.mj-f{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none}.mj-f svg{position:absolute;top:3%;left:4%;width:92%;height:94%}
.mj-e{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--tw)*.74);line-height:1;font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif}
.mj-t.hid{background:linear-gradient(150deg,#3fa372,#1f7a4d 60%,#17623d)}.mj-bk svg{opacity:.8}
.mj-t.gold{background:radial-gradient(120% 80% at 22% 6%,#fffef0,transparent 55%),linear-gradient(150deg,#fff6c8,#fde047 55%,#f0b429);--e1:#f3cf5e;--e2:#a86a0a}
.mj-gl{position:absolute;top:0;right:0;bottom:0;left:0;border-radius:inherit;overflow:hidden;pointer-events:none}.mj-gl b{position:absolute;top:-20%;bottom:-20%;left:-60%;width:45%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.95),transparent);transform:rotate(18deg);opacity:0;animation:mjgl .7s ease-out}@keyframes mjgl{0%{opacity:1;transform:translateX(0) rotate(18deg)}100%{opacity:1;transform:translateX(520%) rotate(18deg)}}
.mj-t.hint{animation:mjh 1s ease-in-out infinite}.mj-t.hint::before{content:'';position:absolute;top:-4px;right:-4px;bottom:-4px;left:-4px;border-radius:calc(var(--tw)*.18);border:4px solid #22c55e;box-shadow:0 0 18px 5px rgba(74,222,128,.85);pointer-events:none}@keyframes mjh{50%{transform:translateY(-6%) scale(1.05)}}
.mj-t.no,.mj-tray.no{animation:mjn .36s}@keyframes mjn{20%{transform:translateX(-5px) rotate(-2deg)}55%{transform:translateX(5px) rotate(2deg)}80%{transform:translateX(-2px)}}
.mj-fx{position:fixed;top:0;left:0;width:100%;height:100%;z-index:60;pointer-events:none}
.mj-float{position:fixed;z-index:61;transform:translate(-50%,-50%);pointer-events:none;font:700 24px 'Fredoka',system-ui,sans-serif;color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.45),0 0 10px rgba(0,0,0,.4);animation:mjfl .9s ease-out forwards;white-space:nowrap}.mj-float.g{color:#fde047;font-size:32px}
@keyframes mjfl{0%{transform:translate(-50%,-20%) scale(.6);opacity:0}20%{transform:translate(-50%,-50%) scale(1.15);opacity:1}70%{opacity:1}100%{transform:translate(-50%,-130%);opacity:0}}
.mj-bans{position:absolute;left:0;right:0;top:30%;z-index:2;pointer-events:none;text-align:center}
.mj-ban{display:inline-block;animation:mjban 1.8s both;color:#fff}.mj-ban.s{animation-duration:1.25s}
.mj-ban b{display:block;font-size:46px;line-height:1.05;font-weight:700;color:#fff;text-shadow:0 3px 0 #b4530a,0 5px 16px rgba(0,0,0,.6),0 0 2px #b4530a}.mj-ban small{display:inline-block;margin-top:5px;padding:3px 13px;border-radius:99px;background:rgba(0,0,0,.6);font-size:15px;font-weight:600}
@keyframes mjban{0%{transform:scale(.4);opacity:0}14%{transform:scale(1.12);opacity:1}22%{transform:scale(1)}78%{transform:scale(1);opacity:1}100%{transform:translateY(-26px) scale(.97);opacity:0}}
.mj-stuck{position:absolute;bottom:4px;left:50%;transform:translate(-50%,12px);z-index:2;padding:9px 18px;border-radius:99px;background:rgba(20,20,20,.86);color:#fff;font-size:15px;font-weight:600;white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}.mj-stuck.on{opacity:1;transform:translate(-50%,0)}
.mj-tools{position:relative;z-index:1;display:flex;gap:9px;justify-content:center;margin:6px 0 2px}
.mj-scene>.ghint{color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7)}
.mj-tools button{display:flex;flex-direction:column;align-items:center;gap:1px;min-width:76px;padding:8px 8px 7px;border-radius:18px;background:rgba(6,28,20,.45);color:#fff!important;border:1px solid rgba(255,255,255,.26);transition:transform .12s,opacity .2s}.mj-tools button:active{transform:scale(.93)}
.mj-tools button span{font-size:25px;line-height:1.1}.mj-tools button small{font-size:12.5px;font-weight:600}.mj-tools button:disabled{opacity:.4}
.mj-tools .puls{background:#f59e0b;animation:mjpuls 1s ease-in-out infinite}@keyframes mjpuls{50%{transform:scale(1.07)}}
@media (min-width:700px){body[data-game=mahjong]:not(.desk) #app{max-width:800px}.mj-tray{--tw:84px;--gap:9px}.mj-tools button{min-width:96px}}
@media (orientation:landscape) and (min-width:760px){body[data-game=mahjong] #app{max-width:1280px}
.mj-scene{display:grid;grid-template-columns:max-content 1fr max-content;column-gap:26px;max-width:1040px;margin:0 auto}.mj-head,.mj-prog{grid-column:1/-1}
.mj-trw{align-self:center;grid-column:1;grid-row:3}.mj-tray{--tw:min(84px,11vh);flex-direction:column}.mj-tray .mj-t{left:9px;top:calc(8px + var(--s)*(var(--th) + var(--gap)));transition:top .2s cubic-bezier(.3,.7,.3,1)}
.mj-wrap{grid-column:2;grid-row:3}.mj-tools{grid-column:3;grid-row:3;flex-direction:column;align-self:center}.mj-scene>.ghint{grid-column:3;grid-row:3;align-self:end;max-width:120px}}
#mjEnd{position:relative;z-index:5}.isover .mj-wrap{pointer-events:none}.isover .mj-tools,.isover>.ghint{visibility:hidden}
.iswon .mj-trw,.iswon .mj-wrap{animation:mjhide .35s .5s both}body.mo-av .iswon .mj-trw,body.mo-av .iswon .mj-wrap{visibility:hidden}@keyframes mjhide{to{opacity:0;visibility:hidden}}
.mj-end{position:fixed;left:50%;width:min(92vw,430px);box-sizing:border-box;text-align:center;padding:20px 16px 16px;border-radius:28px;background:rgba(10,40,30,.94);border:1.5px solid rgba(255,255,255,.26);box-shadow:0 16px 50px rgba(0,0,0,.5);color:#fff;transform:translate(-50%,-50%);top:52%;animation:mjend .45s .75s cubic-bezier(.2,.9,.3,1.25) both}
.mj-end.lost{top:auto;bottom:max(16px,env(safe-area-inset-bottom));transform:translate(-50%,0);background:rgba(64,16,22,.95);animation-name:mjend2;animation-delay:.45s}.mj-end.now{animation:none}.mj-end p{margin:6px 0}.mj-end small{opacity:.85}
@keyframes mjend{from{opacity:0;transform:translate(-50%,-40%) scale(.8)}}@keyframes mjend2{from{opacity:0;transform:translate(-50%,40%)}}
.mj-end h3{margin:0 0 4px;font-size:34px;line-height:1.1}
.mj-stars{font-size:62px;letter-spacing:4px;line-height:1.05}.mj-stars span{display:inline-block;color:rgba(255,255,255,.16)}.mj-stars span:nth-child(2){transform:translateY(-8px) scale(1.12)}.fresh .mj-stars span.on{animation:mjst .5s cubic-bezier(.2,.9,.3,1.5) both}
.mj-stars span.on{color:#fde047;text-shadow:0 0 18px rgba(253,224,71,.7),0 3px 0 #b45309}@keyframes mjst{from{transform:scale(2.4) rotate(-50deg);opacity:0}}
.mj-tot{font-size:50px;font-weight:700;line-height:1.05;font-variant-numeric:tabular-nums}.mj-totl{font-size:14px;opacity:.95}.mj-totl b{color:#fde047}
.mj-facts{display:flex;gap:8px;margin:12px 0 8px}.mj-facts span{flex:1;padding:8px 4px;border-radius:15px;background:rgba(255,255,255,.1)}.mj-facts small{display:block;font-size:12px}.mj-facts b{font-size:19px}
.mj-how3{font-size:13.5px;opacity:.9}.mj-end .cbtns .pri{font-size:19px;padding:13px 26px}
.mj-new{margin:8px auto;padding:8px 10px;border-radius:14px;background:linear-gradient(135deg,rgba(124,58,237,.5),rgba(15,118,110,.5));border:1px solid rgba(255,255,255,.25)}.fresh .mj-new{animation:mjnw .5s 1.6s both}@keyframes mjnw{from{transform:scale(.6);opacity:0}}
.mj-new button{margin-left:6px;padding:5px 12px;border-radius:12px}
.mj-menu h3{margin:0 0 6px}.mj-menu h4{margin:12px 0 6px;font-size:14px;opacity:.85}
.mj-sum{display:flex;gap:14px;justify-content:center;font-size:15px;margin-bottom:6px}
.mj-nextu{position:relative;font-size:12.5px;text-align:center;padding:6px 8px 9px;border-radius:12px;background:rgba(255,255,255,.08);margin-bottom:8px;overflow:hidden}
.mj-nextu i{position:absolute;left:0;bottom:0;height:3px;background:linear-gradient(90deg,#34d399,#fde047)}
.mj-dbtn{background:linear-gradient(135deg,#f59e0b,#b45309)!important}
.mj-map{display:flex;gap:6px;overflow-x:auto;padding:8px 2px 6px;scroll-snap-type:x mandatory}
.mj-lvb{flex:0 0 52px;scroll-snap-align:center;display:flex;flex-direction:column;align-items:center;padding:6px 0 4px;border-radius:14px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);color:inherit}
.mj-lvb{position:relative}.mj-lvb i{position:absolute;top:-5px;right:-3px;font:700 9.5px Fredoka,sans-serif;padding:1px 5px;border-radius:9px;background:#1f7a4d;color:#fff}.mj-lvb b{font-size:17px}.mj-lvb small{font-size:10px;color:#fde047;letter-spacing:-1px}.mj-lvb.cur{background:linear-gradient(135deg,#0f766e,#7c3aed);box-shadow:0 0 0 2px #fde047}.mj-lvb.lk{opacity:.45}.mj-lvb.lk small{color:inherit}
.mj-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;font-size:11px;text-align:center;margin:6px 0 4px}
.mj-calh{grid-column:1/-1;font-weight:700;font-size:12.5px;margin-bottom:2px}.mj-cal b{opacity:.6}.mj-cal i{font-style:normal;padding:3px 0;border-radius:7px;background:rgba(255,255,255,.06)}
.mj-cal i.ok{background:rgba(253,224,71,.25);color:#fde047}.mj-cal i.td{box-shadow:inset 0 0 0 1.5px #34d399}.mj-cal i:empty{background:none}
.mj-how{margin-top:8px;font-size:13px}.mj-how summary{cursor:pointer;font-weight:700}
.mj-opt{display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0}
.mj-looks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.mj-lo{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 4px 6px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:inherit}
.mj-lo span{font-size:12px;font-weight:600}.mj-lo small{font-size:10.5px;opacity:.85;min-height:13px}.mj-lo.on{box-shadow:0 0 0 2px #fde047;background:rgba(253,224,71,.12)}.mj-lo.lk>div{filter:grayscale(.7) brightness(.7)}
.mj-pv{display:flex;gap:4px;justify-content:center;height:50px;--tw:34px;--th:44px;--dz:2px;--mz:0;--z:0;--x:0;--y:0}
.mj-pv .mj-t{overflow:hidden;position:relative;left:auto;top:auto;display:inline-block;flex:0 0 auto}
.mj-tb{width:78px;height:44px;border-radius:10px;border:1px solid rgba(255,255,255,.25)}`;
})();

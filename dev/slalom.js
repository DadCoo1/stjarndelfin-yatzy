/* =====================================================================
   slalom.js – Slalom och storslalom i Björnrike och Åre
   • backarna kommer från 3D-modellerna i mountain.js: Storslalombacken i
     Björnrike (Blästerfjället), Störtloppet och Gästrappet i Åre (Åreskutan).
     Backprofil, bredd, skog, omgivande fjäll, sjö och by är samma modell
     i åkarvyn, i drönarvyn och i menyns förhandsvisning.
   • bansättning enligt Svenska Skidförbundets tävlingsregler (ungdom, U14),
     sammanfattade i "Nu sätter vi bana!":
     SL (613): portbredd 4–6 m, 6–13 m mellan vändkäpparna, antal riktnings-
         ändringar 32–38 % av fallhöjden (±3), högst 4 hårnålar (2 portar)
         och 2 vertikaler (3–4 portar), öppna portar först och sist,
         fartkontroll före kombinationer, inga kombinationer i början/slutet
     GS (614): portbredd 4–8 m, minst 10 och högst 27 m till nästa port,
         riktningsändringar 13–17 % av fallhöjden, rytmisk bana med svängar
         av olika radie, inga tvära svängar, sista portarna leder mot målets mitt
     Varje bana sätts av en egen bansättare med egen stil (rytm, teknik,
     fart eller lek) – regler först, sedan personlig kreativitet.
   • åkaren är en ledad 3D-figur (skidor, ben, höft, rygg, armar, stavar,
     hjälm) som ritas från vilken kameravinkel som helst
   • ensam, parallellslalom mot datorn eller online mot en kompis
   ===================================================================== */
'use strict';
const SLALOM = (()=>{
  const DISC={
    gs:{name:'Storslalom', drag:.0046, turn:1.75, maxHead:1.0, fric:.10, panel:true,  vcap:27,   grip:30, ski:1.82},
    sl:{name:'Slalom',     drag:.0085, turn:3.2,  maxHead:1.1, fric:.07, panel:false, vcap:17.5, grip:34, ski:1.55}
  };
  function rng(seed){ let a=seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), smooth=t=>t*t*(3-2*t);
  const venueOf=g=>MOUNTAIN.VENUES[g&&g.venue]?g.venue:'bj';

  /* ---------- terrängen: tabeller per meter, tagna ur fjällmodellen ---------- */
  let T=null;   // {N, pitch[], y[], mid[], half[], th[], len[], kind[], trees[], crowd[], net[], M, z0, H0, Lr, drop}
  function terrain(g){
    const M=MOUNTAIN.get(venueOf(g)), par=!!g.par, drop=M.p.race[g.disc+(par?'p':'')], z0=M.zOfDrop(drop), Lr=M.zFin-z0, N=Math.ceil(Lr)+260, H0=M.elev(z0);
    const pitch=new Float32Array(N), half=new Float32Array(N), y=new Float32Array(N), mid=new Float32Array(N), th=new Float32Array(N), len=new Float32Array(N), trees=new Float32Array(N), kind=new Array(N), crowd=new Uint8Array(N), net=new Uint8Array(N);
    for(let k=0;k<N;k++){ const zw=z0+k; mid[k]=M.mid(zw); y[k]=M.elev(zw)-H0; half[k]=M.half(zw)+(par?7:0); }
    // pistens riktning (vinkeln mot z-axeln, + = åt höger) och längden längs mittlinjen
    for(let k=0;k<N;k++){ const a=Math.max(0,k-1), b=Math.min(N-1,k+1); th[k]=Math.atan((mid[b]-mid[a])/(b-a)); len[k]=k?len[k-1]+Math.hypot(1,mid[k]-mid[k-1]):0; }
    for(let k=0;k<N;k++){ pitch[k]=Math.max(0, k<N-1 ? y[k]-y[k+1] : pitch[k-1]);
      trees[k]=Math.max(M.forest(mid[k]+half[k]+14,z0+k), M.forest(mid[k]-half[k]-14,z0+k));
      crowd[k]= k<24 || (k>Lr-140 && k<Lr+70) ? 1 : 0; }
    for(let k=0;k<N;k++){ kind[k]= pitch[k]>.40 ? 'steep' : trees[k]>.6 ? 'forest' : 'open'; net[k]= crowd[k] || pitch[k]>.36 ? 1 : 0; }
    // liftens stolpar och husen intill backen står där de står på riktigt
    const lifts=[], houses=[], D=M.D, by=x=>Math.abs(x)<300;
    for(const l of D.lifts){ if(l.t==='kabin') continue; const L=Math.hypot(l.b[0]-l.a[0],l.b[1]-l.a[1]), n=Math.max(2,Math.round(L/44)), pt=q=>[l.a[0]+(l.b[0]-l.a[0])*q/n, l.a[1]+(l.b[1]-l.a[1])*q/n-z0], ok=([x,z])=>z>-110&&z<N-4&&by(x-mid[clamp(Math.round(z),0,N-1)]);
      for(let q=0;q<n;q++){ const a=pt(q), b=pt(q+1); if(!ok(a)||!ok(b)) continue; const k=clamp(Math.round(a[1]),0,N-1); lifts.push({t:'lift',x:a[0],z:a[1],x2:b[0],z2:b[1],stol:l.t!=='ankar',bas:q===0,n:l.n,fri:Math.abs(a[0]-mid[k])<half[k]+2.5}); } }
    for(const [x,z,s,ry] of D.houses){ const zl=z-z0; if(zl>-100&&zl<N-8&&by(x-mid[clamp(Math.round(zl),0,N-1)])&&Math.abs(x-mid[clamp(Math.round(zl),0,N-1)])>half[clamp(Math.round(zl),0,N-1)]*(zl>Lr+30?0:1)+s*2) houses.push({t:'house',x,z:zl,w:clamp(s*3.4,6,26),dp:clamp(s*2.1,5,15),h:s>4?5.4:3.4,ry:-ry,col:['#8f2a1e','#9b2c20','#5b4636','#c9b48a'][Math.floor(Math.abs(x*7+z))%4]}); }
    if(M.p.idet){ const st=lifts.find(l=>l.bas&&/Björnliften/.test(l.n)), o=st&&houses.slice().sort((a,b)=>Math.hypot(a.x-st.x,a.z-st.z)-Math.hypot(b.x-st.x,b.z-st.z))[0]; if(o){ o.sign='BJÖRNIDET'; o.tower=1; o.col='#8f2a1e'; } }
    return {N,pitch,y,mid,half,th,len,kind,trees,crowd,net,M,z0,H0,Lr,drop,lifts,houses,rows:new Map()};
  }
  const at=(arr,z)=>{ const n=T.N-1; if(z<=0) return arr[0]; if(z>=n) return arr[n]; const i=Math.floor(z), f=z-i; return arr[i]+(arr[i+1]-arr[i])*f; };
  const mid=z=>at(T.mid,z), elev=z=>at(T.y,z), pitchAt=z=>at(T.pitch,z), halfAt=z=>at(T.half,z), dirAt=z=>at(T.th,z);
  /* Pistens egna koordinater: s = meter längs mittlinjen, n = meter åt höger om den, vinkelrätt mot pistens riktning.
     Banan sätts och åklinjen räknas där, så att portarna står tvärs över pisten även när den svänger. */
  const lenAt=z=>z<=0?z*Math.hypot(1,T.mid[1]-T.mid[0]):at(T.len,z);
  function zAt(s){ const A=T.len, n=T.N-1; if(s<=0) return s/(A[1]||1); if(s>=A[n]) return n; let a=0, b=n; while(b-a>1){ const m=(a+b)>>1; if(A[m]<=s) a=m; else b=m; } return a+(s-A[a])/(A[b]-A[a]); }
  function pt(n,s){ const z=zAt(s), t=dirAt(z); return {x:mid(z)+n*Math.cos(t), z:z-n*Math.sin(t)}; }
  // markens höjd var som helst: den uppmätta snöytan i backen, fjället utanför
  const gy=(x,z)=>T.M.H(x,z+T.z0)-T.H0;

  /* ---------- bansättning ---------- */
  // bansättarna och deras stilar: pct = var i regelns spann antalet riktningsändringar hamnar, sw = sidled, vary = hur mycket rytmen varierar
  const SETTERS=['Maja','Olle','Stina','Jonte','Ebba','Viggo','Tuva','Sixten','Alva','Nils','Signe','Melker'];
  const STYLES=[{k:'rytm',name:'jämn rytm',pct:.5,sw:1,vary:.3,combo:.45,chg:.06},{k:'teknisk',name:'teknisk och svängig',pct:.9,sw:1.13,vary:.65,combo:1,chg:.2},
    {k:'fart',name:'fartfylld och flytande',pct:.1,sw:.87,vary:.45,combo:.25,chg:.1},{k:'lekfull',name:'lekfull med rytmbyten',pct:.55,sw:1,vary:1,combo:.8,chg:.32}];
  const RULES={ gs:{lo:.13,hi:.17,dmin:10,dmax:27,wmin:4,wmax:8}, sl:{lo:.32,hi:.38,tol:3,dmin:6,dmax:13,wmin:4,wmax:6,hair:4,vert:2} };
  // en port: a,b = stängernas fötter {x,z}; aim = idealt passage-ställe
  // o: samma port i pistens koordinater (x = n, z = s), th: portens vridning. zmin/zmax är portens läge nedför backen
  function mkGate(a,b,col,type,aim){ return {a,b,col,type,aim, pass:null, hit:0}; }
  function place(g){ const P=q=>pt(q.x,q.z), o={a:g.a,b:g.b,aim:g.aim,turn:g.turn}, a=P(o.a), b=P(o.b), t=P(o.turn); g.o=o; g.a=a; g.b=b; g.turn=t; g.aim=P(o.aim); g.th=g.type==='closed'?Math.atan2(b.x-a.x,b.z-a.z):dirAt(zAt(o.turn.z)); g.len=g.type==='closed'?Math.hypot(b.x-a.x,b.z-a.z):0; g.wid=g.type==='closed'?0:Math.hypot(b.x-a.x,b.z-a.z);
    g.sn=Math.sin(g.th); g.cs=Math.cos(g.th); g.zmin=Math.min(t.z,g.type==='closed'?a.z:t.z); g.zmax=Math.max(t.z,g.type==='closed'?b.z:t.z); return g; }
  // punkten sedd från porten: [åt höger om käppen a, nedför från den]
  const loc=(g,x,z)=>[(x-g.a.x)*g.cs-(z-g.a.z)*g.sn, (x-g.a.x)*g.sn+(z-g.a.z)*g.cs], glob=(g,u,v)=>({x:g.a.x+u*g.cs+v*g.sn, z:g.a.z-u*g.sn+v*g.cs});
  function setCourse(g){
    T=terrain(g);
    const seed=runSeed(g), d=DISC[g.disc], par=!!g.par, Lr=T.Lr, drop=T.drop, RU=RULES[g.disc], GS=g.disc==='gs';
    const r0=rng(seed^0x51ed), st=STYLES[Math.floor(r0()*STYLES.length)], setter=SETTERS[Math.floor(r0()*SETTERS.length)];
    const lanes = par ? [-8.5, 8.5] : [0], fx=(s,L)=>L, pS=s=>{ const z=zAt(s); return pitchAt(z)*Math.cos(dirAt(z)); }, hS=s=>{ const z=zAt(s); return halfAt(z)*Math.cos(dirAt(z)); };
    const MD = par?25.6:26.4, lead = GS?30:26, tail = GS?34:22, avail=lenAt(Lr)-lead-tail;
    // antal riktningsändringar ur fallhöjden, inom regelns spann; stilen avgör var i spannet
    let n=Math.round(drop*lerp(RU.lo,RU.hi,par?.15:clamp(st.pct+(r0()-.5)*.25,0,1)));
    n=clamp(n,Math.ceil(drop*RU.lo),Math.floor(drop*RU.hi));
    if(GS) while(avail/n>24.5 && n<Math.floor(drop*RU.hi)) n++;
    else while(avail/n>10.3 && n<Math.floor(drop*RU.hi)+RU.tol) n++;
    const zOf=i=>lead+i*avail/n, pit=i=>pS(zOf(i)), crest=i=>pS(zOf(i)+10)-pS(zOf(i)-10);
    /* Banan sätts i "fraser" på några portar, som en riktig bansättare tänker: jämn rytm, öppna upp (längre och rakare),
       dra ihop (tätare och tvärare, för att ta ned farten före ett brant parti eller ett krön), runda svängar tvärs backen i branten,
       rakt och fort på flacken, och ojämn rytm där varannan sväng är tvär och varannan rak. Terrängen och stilen väger valet. */
    const FIG={rytm:'jämn rytm',accel:'öppnar upp',tight:'drar ihop',cross:'runda svängar',straight:'rakt och fort',asym:'ojämn rytm'}, spec=[], used={};
    for(let i=0;i<n;){ const steep=clamp((pit(i)-.18)/.3,0,1), ahead=Math.max(crest(i+2),crest(i+3),pit(i+4)-pit(i));
      const w={rytm:1.6*(1.25-st.vary), accel:.5+(1-steep)*1.1+(ahead<-.06?1:0), tight:.3+steep*1.2+(ahead>.06?2:0), cross:steep*1.5*st.sw, straight:(1-steep)*(st.k==='fart'?2:1), asym:st.vary*1.3+(st.k==='teknisk'?.6:0)};
      if(par){ w.asym=0; w.cross*=.4; }
      let tot=0; for(const k in w) tot+=w[k]; let u=r0()*tot, fig='rytm'; for(const k in w){ u-=w[k]; if(u<=0){ fig=k; break; } }
      const len=fig==='asym'?4+2*Math.floor(r0()*2):3+Math.floor(r0()*4); used[fig]=1; const tempo=.84+r0()*.34;      // varje rytmparti har sitt eget tempo
      for(let j=0;j<len&&i<n;j++,i++){ const t=len>1?j/(len-1):0; let dd=1, oo=1;
        if(fig==='accel'){ dd=lerp(.74,1.36,t); oo=lerp(1.2,.66,t); } else if(fig==='tight'){ dd=lerp(1.26,.68,t); oo=lerp(.8,1.36,t); }
        else if(fig==='cross'){ dd=.9; oo=1.5; } else if(fig==='straight'){ dd=1.22; oo=.55; } else if(fig==='asym'){ oo=j%2?1.36:.62; dd=j%2?1.06:.94; } else { dd=tempo; oo=1.1-(tempo-1)*.8; }
        if(i<2||i>=n-3){ dd=lerp(dd,1,.7); oo=Math.min(oo,.85); }
        spec.push({d:dd,o:oo,fig}); } }
    let plan=null, hair=0, vert=0, longs=0, dels=0;
    if(!GS){
      // kombinationer: aldrig bland de första/sista fem portarna, helst inte i det brantaste eller på ett krön
      plan=new Array(n).fill('o');
      if(!par){
        const bad=i=>pit(i)>.38 || Math.abs(crest(i))>.09 || Math.abs(dirAt(zAt(zOf(i)+12))-dirAt(zAt(zOf(i)-12)))>.13;     // inte i brant, på krön eller där backen svänger
        const put=(type,len)=>{ let best=-1, bs=9; for(let t=0;t<24;t++){ const i=5+Math.floor(r0()*(n-10-len)); if(!plan.slice(i-2,i+len+2).every(x=>x==='o')) continue; const sc=(bad(i)?1:0)+(bad(i+len)?1:0)+r0()*.5; if(sc<bs){ bs=sc; best=i; } } if(best<0) return 0; for(let k=0;k<len;k++) plan[best+k]=type; return 1; };
        const nv=clamp(Math.round(.6+st.combo*1.2+(r0()-.5)),1,RU.vert), nh=clamp(Math.round(1.2+st.combo*2.4+(r0()-.5)),1,RU.hair), nl=1+Math.floor(r0()*2.6);
        for(let k=0;k<nv;k++) vert+=put('v',3+Math.floor(r0()*2));      // vertikal: 3–4 stängda portar
        for(let k=0;k<nl;k++) longs+=put('L',1);                        // "banan": lång sväng (dubbelkäpp)
        for(let k=0;k<nh;k++) hair+=put('h',2);                         // hårnål: 2 stängda portar
      }
    } else if(!par){
      // "banan" i storslalom: en lång sväng runt två portar på samma sida – den andra längre ned och längre ut
      const nd=Math.round(st.chg*5+r0()*1.4); for(let k=0;k<nd;k++){ const i=4+Math.floor(r0()*(n-9)); if(!spec[i].delay&&!spec[i-1].delay&&!spec[i+1].delay&&pit(i)<.4){ spec[i].delay=true; dels++; } }
    }
    const info={min:99,max:0};
    const note=(a,b)=>{ if(a&&b){ const q=Math.hypot(a.x-b.x,a.z-b.z); info.min=Math.min(info.min,q); info.max=Math.max(info.max,q); } };
    // k skalar avstånden så att banan fyller backen från start till mål; slumpen är densamma varje varv
    function build(k,measure){
      const r=rng(seed), out=lanes.map(()=>[]); let z=lead, side=r()<.5?1:-1, col=r()<.5?'r':'b', prevTurn=null, i=0;
      const gsGate=(zz,off,w)=>{ lanes.forEach((L,q)=>{ const s=q===1?-side:side, turn=fx(zz,L)+s*off, a={x:turn,z:zz}, b={x:turn+s*w,z:zz};
          const gt=mkGate(s>0?a:b, s>0?b:a, par?(q===0?'r':'b'):col, 'gs', {x:turn+s*1.1,z:zz}); gt.turn={x:turn,z:zz}; gt.side=s; out[q].push(gt); });
        const t={x:fx(zz,0)+side*off,z:zz}; if(measure) note(prevTurn,t); prevTurn=t; col=col==='r'?'b':'r'; };
      if(GS){
        for(;i<n;i++){
          const p=pS(z+12), steep=clamp((p-.18)/.3,0,1), sp=spec[i];
          // i brant terräng: mer i sidled och kortare mellan portarna (så hålls farten nere); på flacken rakare och längre
          let dist=22*lerp(1.07,.92,steep)*sp.d*(1+(r()-.5)*.1), off=(lerp(2.7,4.5,steep)+(r()-.5)*.8)*sp.o*st.sw*(par?.85:1);
          dist=clamp(dist*k,12,26);
          if(i===0) off=Math.min(off,3);
          off=clamp(off,1.2,Math.min(dist*.27+.4, hS(z+dist)-6));          // inga tvära svängar, och aldrig ut mot pistkanten
          let zn=z+dist; if(pS(zn+3)-pS(zn-9)>.09) zn-=Math.min(5,dist-12);        // porten sätts på krönet, inte gömd bakom det
          const lat=prevTurn?Math.abs(fx(zn,0)+side*off-prevTurn.x):0; if(prevTurn&&Math.hypot(zn-prevTurn.z,lat)>MD) zn=prevTurn.z+Math.sqrt(MD*MD-lat*lat);
          z=zn; gsGate(z,off,4.2+r()*3.6);
          if(sp.delay){ const dz2=clamp(12.5*k,11.5,14), off2=Math.min(off+2.4+r()*.8, hS(z+dz2)-5); z+=dz2; gsGate(z,off2,4.2+r()*3); }
          side=-side;
        }
      } else {
        while(i<n){
          const p=pS(z+6), steep=clamp((p-.18)/.3,0,1), sp=spec[i];
          if(plan[i]==='o'||plan[i]==='L'){
            const long=plan[i]==='L';
            let off=(lerp(1.35,2.35,steep)+(r()-.5)*.5)*sp.o*st.sw;
            if(plan[i+1]&&plan[i+1]!=='o'&&plan[i+1]!=='L') off=lerp(2.7,3.3,steep);     // fartkontroll före kombination
            if(i>=n-2) off=1.5; if(par) off*=.85;
            let dz=lerp(10,8.7,steep)*sp.d*(1+(r()-.5)*.12)*k;
            if(long){ dz=Math.max(dz,11.6)+r()*.6; off+=1.1; }
            off=clamp(off,.9,3.4); dz=clamp(dz,6.6,12.2);
            const lat = prevTurn ? Math.abs((fx(z+dz,0)+side*off)-prevTurn.x) : off*2, pz=prevTurn?prevTurn.z:z;
            if(Math.hypot(z+dz-pz,lat)>12.8) dz=pz+Math.sqrt(Math.max(1,12.8*12.8-lat*lat))-z;   // vändkäpp–vändkäpp högst 13 m
            if(Math.hypot(z+dz-pz,lat)<6.3) dz=pz+Math.sqrt(Math.max(0,6.3*6.3-Math.min(39,lat*lat)))-z+.01;   // och minst 6 m
            z+=dz;
            // enkelkäpp i vanliga portar; dubbelkäpp i första/sista porten och i långsvängar (regel 613.4)
            const dbl = long || i===0 || i>=n-1, w = dbl ? 4.2+r()*1.6 : 14;
            lanes.forEach((L,q)=>{ const s=q===1?-side:side, turn=fx(z,L)+s*off, a={x:turn,z}, b={x:turn+s*w,z};
              const gt=mkGate(s>0?a:b, s>0?b:a, par?(q===0?'r':'b'):col, dbl?'open':'single', {x:turn+s*.75,z}); gt.turn={x:turn,z}; gt.side=s; out[q].push(gt); });
            const t={x:fx(z,0)+side*off,z}; if(measure) note(prevTurn,t); prevTurn=t;
            side=-side; col=col==='r'?'b':'r'; i++;
          } else {
            // stängda portar längs fallinjen: åkaren korsar linjen fram och tillbaka
            const type=plan[i]; let m=0; while(plan[i+m]===type) m++;
            const Lg=5.25+r()*.6, gap=.85+r()*.15, in0=clamp(8.6*k,7.2,9.2);
            let in1=in0; if(prevTurn){ const lat=Math.abs(fx(z+in0,0)-prevTurn.x), mx=Math.sqrt(Math.max(9,12.7*12.7-lat*lat))-Lg/2-(z-prevTurn.z); in1=clamp(Math.min(in0,mx),3.6,9.2); }
            z+=in1; const cx=fx(z,0); let from=prevTurn ? -(Math.sign(prevTurn.x-cx)||1) : side;
            for(let q=0;q<m;q++){ const za=z+q*(Lg+gap), zb=za+Lg;
              const gt=mkGate({x:cx,z:za},{x:cx,z:zb},col,'closed',{x:cx,z:(za+zb)/2}); gt.turn={x:cx,z:(za+zb)/2}; gt.from=from; gt.combo=type; from=-from; out[0].push(gt);
              if(measure) note(prevTurn,gt.turn); prevTurn=gt.turn; col=col==='r'?'b':'r'; }
            z+=m*(Lg+gap)-gap;
            side = (m%2===0) ? -side : side;     // man går ut ur kombinationen på den sida man gick in
            i+=m;
          }
        }
      }
      return {out,end:z};
    }
    let k=1, res=null; for(let it=0;it<8;it++){ res=build(k,false); const e=res.end-lead; if(Math.abs(e-avail)<3) break; k=clamp(k*avail/e,.55,1.6); }
    res=build(k,true);
    const L=Math.max(Lr, zAt(res.end+12)); for(const l of res.out) l.forEach(place);
    info.min=99; info.max=0; for(let i=1;i<res.out[0].length;i++) note(res.out[0][i-1].turn,res.out[0][i].turn);
    const figs=Object.keys(used).map(f=>FIG[f]); if(dels||longs) figs.push('banan'); if(hair) figs.push('hårnål'); if(vert) figs.push('vertikal');
    return {d, gates:res.out, lanes, L, info:{n, gates:res.out[0].length, drop:Math.round(drop), pct:Math.round(n/drop*1000)/10, setter, style:st.name, figs, hair, vert, longs, dels, min:info.min, max:info.max, len:Math.round(L), venue:venueOf(g)}};
  }
  /* ---------- åklinjen ---------- */
  // Svängarnas ytterlägen: strax utanför vändkäppen. I hårnålar och vertikaler ligger de vid käpparna, varannan på var sida,
  // så att linjen korsar käppraden mitt i varje stängd port. u() ger avståndet från käppen: 0 = tätt intill, 1 = långt ut.
  // Allt räknas i pistens koordinater (x = n, z = s); linePts ger punkter i världen.
  function apexes(C,k,u){ const gs=C.gates[k], gsl=C.d.panel, L0=C.lanes[k]||0, E=lenAt(C.L)+14, Q=[{z:-4,x:L0}], off=c=>(gsl?.75:.45)+u()*(c?.35:gsl?1.5:.6), add=(x,z,sd,c)=>Q.push({x:x+sd*off(c),z,side:sd});
    gs.forEach((g,i)=>{ const o=g.o; if(g.type!=='closed'){ add(o.turn.x,o.turn.z,g.side||1); return; } const f=g.from||1, pv=gs[i-1], nx=gs[i+1], row=q=>q&&q.type==='closed'&&q.o.a.x===o.a.x&&Math.abs(q.o.turn.z-o.turn.z)<9;
      if(!row(pv)) add(o.a.x,o.a.z,f,1); add(o.a.x,row(nx)?(o.b.z+nx.o.a.z)/2:o.b.z,-f,1); });
    Q.push({z:E,x:L0}); const n=Q.length, D=[]; for(let i=0;i<n-1;i++) D.push((Q[i+1].x-Q[i].x)/(Q[i+1].z-Q[i].z));
    for(let i=0;i<n;i++) Q[i].m=i&&i<n-1&&D[i-1]*D[i]>0?2*D[i-1]*D[i]/(D[i-1]+D[i]):0;      // längs pisten i ytterläget, aldrig förbi det: linjen kan inte hamna på fel sida om käppen
    return Q; }
  // punkter längs linjen mellan s0 och s1 (meter längs pisten): [x, z, lutning i sidled dx/dz, s]
  function lineS(Q,s0,s1,step){ const o=[]; s0=Math.max(s0,Q[0].z); s1=Math.min(s1,Q[Q.length-1].z); const n=Math.max(1,Math.ceil((s1-s0)/step)); let i=0;
    for(let k=0;k<=n;k++){ const s=s0+(s1-s0)*k/n; while(i<Q.length-2&&s>Q[i+1].z) i++; const a=Q[i], b=Q[i+1], h=b.z-a.z, t=(s-a.z)/h, t2=t*t, t3=t2*t, p=pt(a.x*(2*t3-3*t2+1)+b.x*(3*t2-2*t3)+h*(a.m*(t3-2*t2+t)+b.m*(t3-t2)),s);
      o.push([p.x,p.z,Math.tan(dirAt(p.z)+Math.atan((b.x-a.x)*6*(t-t2)/h+a.m*(3*t2-4*t+1)+b.m*(3*t2-2*t))),s]); } return o; }
  const linePts=(Q,z0,z1,step)=>lineS(Q,lenAt(z0),lenAt(z1),step);
  // blå färg i snön: en mjuk båge genom varje sväng, bredast vid käppen och smal i ändarna. Ger listor med [vänsterkant, högerkant, längs 0–1]
  function dyeArcs(C,k){ const Q=apexes(C,k,()=>0), gsl=C.d.panel, out=[]; for(let i=1;i<Q.length-1;i++){ const q=Q[i], A=Math.min(gsl?8.5:3.8,(q.z-Q[i-1].z)*.37), B=Math.min(gsl?7.5:3.4,(Q[i+1].z-q.z)*.37), P=lineS(Q,q.z-A,q.z+B,gsl?.55:.32);
      out.push({z:zAt(q.z),z0:zAt(q.z-A),z1:zAt(q.z+B),q:P.map(([x,z,m,s])=>{ const e=s<q.z?(q.z-s)/A:(s-q.z)/B, w=(gsl?.17:.105)*(1-.72*e*e), l=Math.hypot(m,1); return {x,z,nx:w/l,nz:-w*m/l,e}; })}); } return out; }
  const lineCache=C=>C.line||(C.line=C.gates.map((gs,k)=>{ const r=rng(77+k*13); return {rut:[0,1,2].map(()=>apexes(C,k,()=>{ const v=r(); return v*v; })), dye:dyeArcs(C,k)}; }));
  // regelkontroll (används av testerna): returnerar en lista med avvikelser
  function checkCourse(C,g){ const RU=RULES[g.disc], I=C.info, bad=[], gs=C.gates[0];
    if(!g.par){ const lo=I.drop*RU.lo-(RU.tol||0)-.5, hi=I.drop*RU.hi+(RU.tol||0)+.5; if(I.n<lo||I.n>hi) bad.push(`antal ${I.n} utanför ${lo.toFixed(0)}–${hi.toFixed(0)}`); }
    if(I.min<RU.dmin-.01) bad.push('för tätt '+I.min.toFixed(2)); if(I.max>RU.dmax+.01) bad.push('för glest '+I.max.toFixed(2));
    gs.forEach((q,i)=>{ if(q.type==='closed'){ const w=q.len; if(w<4||w>6) bad.push('stängd port '+w.toFixed(2)); if(i<5||i>gs.length-6) bad.push('kombination i början/slutet'); }
      else if(q.type!=='single'){ const w=q.wid; if(w<RU.wmin-.05||w>RU.wmax+.05) bad.push('portbredd '+w.toFixed(2)); } });
    if(g.disc==='sl'){ if(I.hair>RU.hair) bad.push('för många hårnålar'); if(I.vert>RU.vert) bad.push('för många vertikaler'); if(gs[0].type==='closed'||gs[gs.length-1].type==='closed') bad.push('stängd port först/sist'); }
    const last=gs[gs.length-1]; if(Math.abs(last.aim.x-mid(last.aim.z))>halfAt(last.aim.z)*.45) bad.push('sista porten leder inte mot målets mitt');
    if(C.gates.some(l=>l.some(q=>Math.abs(q.turn.x-mid(q.turn.z))>halfAt(q.turn.z)-2.5))) bad.push('port för nära pistkanten');
    const dz=[]; for(let i=1;i<gs.length;i++) if(gs[i].type!=='closed'&&gs[i-1].type!=='closed') dz.push(gs[i].o.turn.z-gs[i-1].o.turn.z); const mean=dz.reduce((a,b)=>a+b,0)/dz.length; I.spread=Math.sqrt(dz.reduce((a,b)=>a+(b-mean)*(b-mean),0)/dz.length)/mean; I.dzMin=Math.min(...dz); I.dzMax=Math.max(...dz);
    return bad; }

  // fröet för aktuellt åk: standardbanan är alltid densamma, annars nya frön per parti
  const runSeed=g=> g.std ? (g.disc==='gs'?[51101,51202]:[52101,52202])[(g.run||1)-1] + (g.par?7:0) + ({bj:0,st:3100,ga:6200})[venueOf(g)] : g.seeds[(g.run||1)-1];

  /* ---------- åket ---------- */
  let R=null, cv=null, ctx=null, raf=0, lastT=0, W=360, H=640, sendT=0, pend={disc:'gs',par:false,pen:true,venue:'bj'}, fresh=false;
  const keys={}; let steer=0, drag=null;
  // fjället runt omkring hämtas när slalom öppnas; kommer det efter starten byggs bara utsikten om, aldrig banan
  function hamta(v){ const M=MOUNTAIN.get(v); if(!M.ready()) M.load().then(()=>{ if(T&&R&&G&&G.kind==='slalom'&&T.M===M){ T=terrain(G); GLW=null; } }).catch(()=>{}); }
  function newRun(){
    hamta(venueOf(G)); const C=setCourse(G), me=meSeat();
    const lane=k=> G.par ? ((G.run||1)===2 ? 1-k : k) : 0;     // i parallell byter man bana till åk 2
    const p0=k=>pt(C.lanes[lane(k)]||0,2), mkSk=(k,isAIsk)=>({k, lane:lane(k), x:p0(k).x, z:p0(k).z, v:0, th:dirAt(2), om:0, t:0, done:false, dsq:false, missed:0, pen:0, gi:0, ai:isAIsk, lean:0, tuck:0, straight:0, plant:0, lastSign:0, trail:[], vd:null, air:0, vyr:0, flex:0, slip:0, block:0});
    const sk = G.par ? [mkSk(0,isAI(0)&&mode==='local'), mkSk(1,isAI(1)&&mode==='local')] : [mkSk(0,false)];
    R={gid:G.id+':'+(G.go||0), wx:WEATHER.pick(runSeed(G),true), wxs:WEATHER.mkState(), C, sk, me: G.par?me:0, cd:3.2, started:false, parts:[], shake:0, finishT:0, sent:false, cheer:1.5, beeped:-1, remote:null, split:null}; BDsize='';
  }
  const meSk = () => R.sk[R.me];
  // efter målgång: jubel eller deppighet beroende på hur det gick
  function moodOf(s){ if(s.dsq) return null;                              // diskad: varken jubel eller depp
    return s.missed>3 ? 'sad' : 'cheer'; }                                // fler än tre missade portar: hänger med huvudet

  /* ---------- inspelning, repris och höjdpunkter ---------- */
  function recEv(s,g,pass,hit){ if(R&&R.rec&&!R.play) R.rec.ev.push({t:R.rec.t, lane:s.lane, i:R.C.gates[s.lane].indexOf(g), pass, hit}); }
  function recStep(dt){
    if(!R.rec) R.rec={fr:[],ev:[],acc:0,t:0,end:null};
    const r=R.rec; r.t+=dt; if(r.end!=null && r.t>r.end) return;
    if(r.end==null && R.sk.every(k=>k.done)) r.end=r.t+3.6;
    r.acc+=dt; if(r.acc<1/20) return; r.acc=0;
    r.fr.push({t:r.t, s:R.sk.map(k=>[k.x,k.z,k.th,k.lean,k.tuck||0,k.v,k.plant||0,k.om||0,k.done?1:0,k.mood==='cheer'?1:k.mood==='sad'?2:0,k.done?(k.finish??k.t):k.t+k.pen,k.gi,k.missed,k.finish??-1,k.dsq?1:0,k.air||0,k.slip||0,k.flex||0,k.block||0])});
  }
  function applyFrame(t){
    const fr=R.rec.fr, i=REPLAY.find(fr,t), a=fr[i], b=fr[Math.min(fr.length-1,i+1)], u=b.t>a.t?clamp((t-a.t)/(b.t-a.t),0,1):0;
    R.sk.forEach((k,j)=>{ const A=a.s[j], B=b.s[j]; if(!A) return; const L=n=>A[n]+(B[n]-A[n])*u;
      k.x=L(0); k.z=L(1); k.th=L(2); k.lean=L(3); k.tuck=L(4); k.v=L(5); k.plant=A[6]; k.om=L(7); k.done=!!A[8]; k.mood=A[9]===1?'cheer':A[9]===2?'sad':null; k.t=L(10); k.pen=0; k.gi=A[11]; k.missed=A[12]; k.finish=A[13]>=0?A[13]:null; k.dsq=!!A[14]; k.air=A[15]!=null?L(15):0; k.slip=A[16]!=null?L(16):0; k.flex=A[17]!=null?L(17):0; k.block=A[18]||0; });
    for(const gs of R.C.gates) for(const g of gs){ g.pass=undefined; g.hit=0; }
    for(const e of R.rec.ev){ if(e.t>t) break; const g=R.C.gates[e.lane][e.i]; if(!g) continue; g.pass=e.pass; if(e.hit){ g.hit=1; g.hitT=performance.now()-(t-e.t)*1000; } }
  }
  function buildClips(){
    const fr=R.rec.fr, me=R.me, sk=R.sk[me], T=fr[fr.length-1].t, st=(fr.find(f=>f.s[me][5]>.6)||fr[0]).t, fin=(fr.find(f=>f.s[me][8])||fr[fr.length-1]).t;
    let vm=0, tv=st+2; for(const f of fr) if(f.t<fin && f.s[me][5]>vm){ vm=f.s[me][5]; tv=f.t; }
    const ev=R.rec.ev.filter(e=>e.lane===sk.lane), gate=e=>R.C.gates[e.lane][e.i]||{};
    const comb=ev.find(e=>e.pass&&gate(e).type==='closed'), hitE=ev.find(e=>e.hit&&e.t>st+3), missE=ev.find(e=>!e.pass);
    const out=[]; const add=c=>{ c.t0=clamp(c.t0,0,T); c.t1=clamp(c.t1,c.t0+.3,T); out.push(c); };
    add({t0:st-.4, t1:st+2.6, view:'fly', z0:.2, z1:.16, rate:1, cap:`${G.disc==='gs'?'Storslalom':'Slalom'} · ${bare(pname(sk.k))} · ${R.wx.icon} ${R.wx.name}`});
    if(comb) add({t0:comb.t-1.7, t1:comb.t+1.1, view:'close', z0:.13, z1:.03, a0:.3, a1:1.3, rate:.45, cap:'Rakt genom vertikalen!', slow:1});
    else if(hitE) add({t0:hitE.t-1.3, t1:hitE.t+.7, view:'close', z0:.11, z1:.02, a0:-.6, a1:.5, rate:.35, cap:'Käppen viker sig!', slow:1});
    add({t0:tv-1.6, t1:tv+1.3, view:'low', z0:.06, z1:.06, a0:-.4, a1:.4, rate:.55, cap:`Toppfart ${Math.round(vm*3.6)} km/h`, slow:1});
    const tm=(st+fin)/2; add({t0:tm-1.4, t1:tm+1.6, view:'orbit', z0:.24, z1:.12, a0:-2.7, a1:-1.0, rate:.75});
    if(missE) add({t0:missE.t-1.3, t1:missE.t+.9, view:'top', z0:.28, z1:.2, rate:.6, cap:'Oj – missad port…'});
    add({t0:fin-1.9, t1:fin+.35, view:'front', z0:.22, z1:.05, rate:.5, slow:1, cap:sk.dsq?'Ur…':`I mål: ${fmt(sk.finish??0)}`});
    add({t0:fin+.35, t1:Math.min(T,fin+3.3), view:'close', z0:.05, z1:.03, a0:-.7, a1:1.7, rate:.85, cap:sk.mood==='cheer'?'🎉 Jubel!':'Nästa gång! 💪'});
    out.sort((a,b)=>a.t0-b.t0); const res=[]; for(const c of out){ const p=res[res.length-1]; if(p && c.t0<p.t1){ if(c.t1-p.t1<.8) continue; c.t0=p.t1; } res.push(c); }
    return res;
  }
  function startPlay(mode){
    if(!R||!R.rec||R.rec.fr.length<10){ toast('Ingen inspelning ännu'); return; }
    const T0=R.rec.fr[R.rec.fr.length-1].t, clips=mode==='hl'?buildClips():null;
    R.play={mode, t:clips?clips[0].t0:0, T:T0, speed:1, playing:true, clips, ci:mode==='hl'?0:-1, rt:0, flash:0}; R.camO=mode==='hl'; if(clips) DSO.cut=true;
    sndOff(); render();
  }
  function stopPlay(){ if(!R||!R.play) return; R.play=null; R.camO=false; applyFrame(R.rec.fr[R.rec.fr.length-1].t); render(); }
  function playStep(dt){
    const p=R.play; let rate=1; p.rt+=dt; p.flash=Math.max(0,p.flash-dt*3);
    const INTRO=PHOTO?2.6:0; if(p.mode==='hl' && p.rt<INTRO){ applyFrame(p.t); return; }
    if(p.mode==='hl' && p.done){ p.outro=(p.outro||0)+dt; }
    if(p.mode==='hl' && p.playing){ let c=p.clips[p.ci];
      if(!c || p.t>=c.t1-1e-3){ p.ci++; c=p.clips[p.ci]; if(!c){ p.playing=false; p.done=true; p.ci=p.clips.length-1; c=p.clips[p.ci]; REPLAY.refresh('sl',p); } else { p.t=c.t0; p.flash=.9; DSO.cut=true; tone(880,.06,'sine',.05); } }
      if(c){ const u=clamp((p.t-c.t0)/Math.max(.01,c.t1-c.t0),0,1); rate=c.rate; DSO.view=c.view; DSO.zoom=lerp(c.z0,c.z1,smooth(u)); DSO.ang=lerp(c.a0||0,c.a1||0,u); DSO.k=u; DSO.fast=6; p.cap=c.cap; p.capA=Math.min(u*5,(1-u)*5,1); p.slow=!!c.slow; } }
    p.simDt=0; if(p.playing){ const t0=p.t; p.t=Math.min(p.T,p.t+dt*p.speed*rate); p.simDt=p.t-t0; if(p.mode==='replay'&&p.t>=p.T){ p.playing=false; REPLAY.refresh('sl',p); } }
    applyFrame(p.t);
    const s=meSk(); if(p.playing && !s.done && Math.abs(s.om)>.45 && s.v>5){ R.parts.push({x:s.x-Math.sign(s.om)*.5, z:s.z+.3, y:.05, vx:-Math.sign(s.om)*(2+Math.random()*4)*Math.min(1,s.v/14), vz:s.v*.25, vy:1+Math.random()*2.6, t:.55, r:.7+Math.random()*.8}); }
    if(R.parts.length>180) R.parts.splice(0,R.parts.length-180);
    if((p.syncT=(p.syncT||0)+dt)>.25){ p.syncT=0; REPLAY.sync('sl',p); }
  }
  REPLAY.register('sl',(a,v)=>{ if(!R||!R.play) return; const p=R.play;
    if(a==='close'){ stopPlay(); return; }
    if(a==='play'){ if(p.done){ p.done=false; p.ci=0; p.t=p.clips[0].t0; p.rt=0; p.outro=0; DSO.cut=true; } else if(p.mode==='replay'&&p.t>=p.T-.01) p.t=0; p.playing=!p.playing||p.ci===0&&p.rt===0; }
    if(a==='speed') p.speed={1:.5,.5:.25,.25:2,2:1}[p.speed]||1;
    if(a==='seek'){ p.t=v*p.T; }
    REPLAY.refresh('sl',p); });

  /* ---------- fysik ---------- */
  function crossed(g,px,pz,x,z){
    const [u0,v0]=loc(g,px,pz), [u,v]=loc(g,x,z);
    if(g.type==='closed'){ if(u0*u>0) return null; const f=-u0/((u-u0)||1e-6), vc=v0+(v-v0)*f; return (vc>=-.35&&vc<=g.len+.35) ? Math.min(Math.abs(vc),Math.abs(vc-g.len)) : -1; }
    if(v0>0||v<0) return null; const f=-v0/((v-v0)||1e-6), uc=u0+(u-u0)*f, ub=loc(g,g.b.x,g.b.z)[0], lo=Math.min(0,ub), hi=Math.max(0,ub);
    return (uc>=lo-.35&&uc<=hi+.35) ? Math.min(Math.abs(uc-lo),Math.abs(uc-hi)) : -1;
  }
  function physics(s,dt,input){
    const d=R.C.d, G0=9.81;
    if(s.done){ s.v=Math.max(0,s.v-12*dt); s.th*=Math.pow(.15,dt); s.vd=s.th; s.z+=s.v*Math.cos(s.th)*dt; s.x+=s.v*Math.sin(s.th)*dt; s.lean*=Math.pow(.1,dt); s.tuck=Math.max(0,s.tuck-dt*2);
      s.air=Math.max(0,(s.air||0)-dt*3); s.slip=0; s.flex=(s.flex||0)*Math.pow(.05,dt); return; }
    if(s.vd==null){ s.vd=s.th; s.air=0; s.vyr=0; s.flex=0; s.slip=0; s.block=0; }
    const air=s.air>.015;
    const dir=dirAt(s.z), target = clamp(dir+input*d.maxHead,-1.4,1.4);      // rakt fram = längs pisten, även när den svänger
    // skidorna vrids dit man styr; i luften går det trögt
    const om = clamp((target-s.th)*7, -d.turn, d.turn)*(air?.3:1);
    s.th += om*dt; s.om=om;
    const p=pitchAt(s.z), cosP=1/Math.sqrt(1+p*p);
    // backens krökning: över ett krön blir åkaren lätt (mindre grepp) eller lättar helt från snön
    const dth=(Math.atan(pitchAt(s.z+Math.max(1.5,s.v*.1)))-Math.atan(p))/Math.max(1.5,s.v*.1)*s.v;      // rad/s, + = brantare
    const nrm=G0*cosP - s.v*dth;                                                                       // normalkraft per kg
    if(!air && nrm<-.4 && s.v>9){ s.air=.02; s.vyr=Math.min(2.2,-nrm*.1); }
    if(s.air>0){ s.vyr+=(s.v*dth-G0*cosP)*dt; s.air+=s.vyr*dt;
      if(s.air<=0){ const imp=Math.abs(s.vyr); s.air=0; s.vyr=0; s.flex=Math.min(1,(s.flex||0)+imp*.3); s.v*=1-Math.min(.05,imp*.012); s.land=imp;
        if(s===meSk()&&imp>1){ burst(.14,'lowpass',500,Math.min(.2,imp*.05),.8); buzz(12); } } }
    const load=air?0:clamp(nrm/G0,0,2.2);
    // fartriktningen följer skidorna så fort kanterna greppar: skär man för hårt för farten sladdar skidorna
    const grip=d.grip*Math.min(1,.35+load*.7), slip0=s.th-s.vd, rate=grip/Math.max(s.v,4);
    const dvd=clamp(om+slip0*14,-rate,rate); s.vd+=dvd*dt; s.slip=s.th-s.vd;
    if(!air){ const cs=(gy(s.x+.6,s.z)-gy(s.x-.6,s.z))/1.2; s.vd+=-G0*cs*Math.cos(s.vd)/Math.max(s.v,5)*dt*.8; }
    // fartställning: i storslalom på raka partier, i båda grenarna mot mål
    s.straight = Math.abs(om)<.25 ? s.straight+dt : 0;
    const wantTuck = (s.straight>.35 && s.v>8 && (d.panel || s.z>R.C.L-45)) ? 1 : 0;
    s.tuck += (wantTuck-s.tuck)*Math.min(1,dt*4);
    const upright=(1-s.tuck)*Math.min(1,Math.abs(om)/d.turn), sk=Math.min(1,Math.abs(s.slip)*2.4);
    // lutningen just dit skidorna bär: brant rakt nedför, flackare när man åker på skrå
    const sx=Math.sin(s.vd), sz=Math.cos(s.vd), sl=(gy(s.x-sx,s.z-sz)-gy(s.x+sx,s.z+sz))/2, dive=sl/Math.sqrt(1+sl*sl);
    const a = G0*dive - d.drag*(1-.4*s.tuck+.15*upright)*s.v*s.v - (air?0:d.fric*Math.abs(dvd)*s.v + sk*sk*s.v*.55) - (s.dragExtra||0);
    s.v = Math.max(0, s.v + a*dt);
    if(s.v<1.5) s.v=Math.min(1.5,s.v+dt*2);
    const pz=s.z, px=s.x;
    s.z += s.v*Math.cos(s.vd)*dt; s.x += s.v*Math.sin(s.vd)*dt; s.t += dt;
    // kantning/inklination följer centripetalkraften (v·ω), med lite tröghet; benen fjädrar med belastningen
    const want=air?0:clamp(s.v*dvd/(G0*.9), -1.25, 1.25);
    s.lean += (want - s.lean)*Math.min(1,dt*9);
    const gl=Math.hypot(load,s.v*dvd/G0);
    s.flex += (clamp((gl-1)*.55,0,1)-s.flex)*Math.min(1,dt*(gl>1.3?10:5));
    const sg=Math.sign(om); if(sg && sg!==s.lastSign && Math.abs(om)>.5){ s.lastSign=sg; s.plant=1; if(s===meSk()) edgeSfx(s.v); }
    s.plant=Math.max(0,s.plant-dt*3); s.block=Math.max(0,(s.block||0)-dt*3.2);
    // utanför pisten: djupsnö bromsar, skogen stoppar
    const off=Math.abs(s.x-mid(s.z))-halfAt(s.z);
    if(off>0) s.v*=Math.pow(.45,dt);
    if(off>4){ s.x=mid(s.z)+Math.sign(s.x-mid(s.z))*(halfAt(s.z)+4); s.th*=.4; s.vd=s.th; }
    // portar i tur och ordning
    const gs=R.C.gates[s.lane];
    let g=gs[s.gi];
    // slalom: handen går fram för att blocka käppen strax innan åkaren är framme
    if(g && !d.panel && g.zmin-s.z<s.v*.16 && g.zmin>s.z && Math.abs((s.x-g.turn.x)*g.cs-(s.z-g.turn.z)*g.sn)<1.5) s.block=Math.max(s.block||0,.85);
    while(g){
      const c=crossed(g,px,pz,s.x,s.z);
      if(c!==null && c>=0){ g.pass=true; recEv(s,g,true,c<.5); if(c<.5){ g.hit=1; g.hitT=performance.now(); s.v*=.975; s.block=1; if(s===meSk()) poleSfx(); } else if(c<1.05 && !d.panel && g.type!=='closed'){ g.hit=1; g.hitT=performance.now(); s.block=1; if(s===meSk()) poleSfx(); } s.gi++; }
      else if(c===-1 && g.type!=='closed' || loc(g,s.x,s.z)[1]>g.len+(g.type==='closed'?1.5:3)){ miss(s,g); s.gi++; }
      else break;
      if(s===meSk() && s.gi===Math.floor(gs.length/2) && !R.split) R.split=s.t;
      g=gs[s.gi];
    }
    if(!s.done && s.z>=R.C.L){ s.done=true; s.finish=s.t+s.pen; s.mood=moodOf(s); if(s===meSk()) finishSfx(s.mood); }
    s.trail.push(s.x, s.z); if(s.trail.length>400) s.trail.splice(0,2);
  }
  function miss(s,g){ g.pass=false; s.missed++; recEv(s,g,false,false);
    if(G.pen){ s.pen+=3; if(s===meSk()){ toast('Missad port +3 s',1300); sfx.unbubble(); } }
    else if(!s.dsq){ s.dsq=true; s.done=true; s.mood=null; if(s===meSk()){ toast('Ur! Missad port 😬',2200); sfx.unbubble(); } } }

  // datorn: siktar på nästa ports idealpassage och glider mot nästa i tid
  const AILV={easy:{gain:1.5,late:.5,slow:.45,cap:.78}, medium:{gain:1.55,late:.46,slow:.2,cap:.88}, hard:{gain:1.6,late:.43,slow:0,cap:1}};
  function aiInput(s,lv,dt){
    const P=AILV[lv]||AILV.medium, gs=R.C.gates[s.lane], d=R.C.d;
    const dir=dirAt(s.z), g=gs[s.gi]; if(!g) return clamp((Math.atan2(mid(s.z+20)-s.x,20)-dir)*1.6,-.5,.5);
    const [u,v]=loc(g,s.x,s.z); let [tu,tv]=loc(g,g.aim.x,g.aim.z);
    const nx=gs[s.gi+1], lead=s.v*(P.late+(d.panel?0:.07));
    if(g.type==='closed'){ tu=(Math.sign(-u)||1)*1.15; tv=clamp(v+3,.8,g.len-.8); }
    else if(nx && -v < lead){ const f=1+v/lead, ub=loc(g,g.b.x,g.b.z)[0]; tu+=(nx.o.aim.x-g.o.aim.x)*f*.5; tu=clamp(tu,Math.min(0,ub)+.6,Math.max(0,ub)-.6); }
    const want=g.th+Math.atan2(tu-u, Math.max(1.2,tv-v))-dir;
    // farten anpassas efter hur tvär nästa sväng är: v² / radie får inte överstiga kantgreppet (annars sladdar skidorna)
    let vlim=d.vcap*P.cap; if(nx){ const lat=Math.max(.6,Math.abs(nx.o.aim.x-g.o.aim.x)), dzz=Math.max(3,nx.o.aim.z-g.o.aim.z), Rr=2*dzz*dzz/(9.87*lat); vlim=Math.min(vlim,Math.sqrt(d.grip*1.2*Rr)*(.9+.1*P.cap)); }
    s.dragExtra=(s.v>vlim?3.2:0)+P.slow;
    return clamp(want*P.gain/d.maxHead,-1,1);
  }

  /* ---------- ljud ---------- */
  let snd=null;
  function sndInit(){ if(snd||sfxOff()||!AC) return; try{
      const mk=(sec,type,freq,q)=>{ const s=AC.createBufferSource(); s.buffer=noiseBuf(sec); s.loop=true; const f=AC.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q; const g=AC.createGain(); g.gain.value=0; s.connect(f).connect(g).connect(AC.destination); s.start(); return {f,g}; };
      snd={ wind:mk(2,'lowpass',600,.7), carve:mk(1.5,'bandpass',1400,1.4), skid:mk(1.3,'highpass',3200,.5), glide:mk(1.7,'bandpass',420,.8) };
    }catch(e){ snd=null; } }
  function sndUpdate(s){ if(!snd) return; const t=AC.currentTime, v=s.done?0:s.v, om=Math.abs(s.om||0), d=R.C.d;
    const carve=clamp(om*v/22,0,1), skid=clamp((om/d.turn-.55)*2.2,0,1)*clamp(v/10,0,1);
    snd.wind.g.gain.setTargetAtTime(Math.min(.08,v*v*.00011*(1+s.tuck*.6)),t,.15);
    snd.carve.g.gain.setTargetAtTime(carve*.16,t,.05); snd.carve.f.frequency.setTargetAtTime(900+v*45+carve*500,t,.05);
    snd.skid.g.gain.setTargetAtTime(skid*.11,t,.04);
    snd.glide.g.gain.setTargetAtTime(clamp(v/25,0,1)*.035,t,.2); }
  function sndOff(){ if(!snd) return; const t=AC.currentTime; for(const k in snd) snd[k].g.gain.setTargetAtTime(0,t,.1); }
  function burst(sec,type,freq,vol,q=1){ if(sfxOff()||!AC) return; try{ const t=AC.currentTime, s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain();
    s.buffer=noiseBuf(sec); f.type=type; f.frequency.value=freq; f.Q.value=q; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+sec);
    s.connect(f).connect(g).connect(AC.destination); s.start(t); s.stop(t+sec+.05); }catch(e){} }
  function edgeSfx(v){ burst(.16,'bandpass',1800+v*30,Math.min(.14,.04+v*.004),1.2); }        // "schh" i kantbytet
  function poleSfx(){ tone(1300,.05,'square',.05); hit(0,2400,.22,.03); buzz(10); }
  function cheer(vol){ burst(1.3,'bandpass',950,vol,.5); burst(1.1,'bandpass',1900,vol*.5,.7); if(Math.random()<.6) [0,.18,.42].forEach(w=>tone(1180+Math.random()*80,.35,'triangle',vol*.35,w));
    // koskällor: oharmoniska deltoner som klingar kort, flera klockor i otakt
    const nb=1+Math.floor(Math.random()*3); for(let b=0;b<nb;b++){ const f=620+Math.random()*420; for(let k=0;k<4+Math.floor(Math.random()*4);k++){ const w=b*.07+k*(.11+Math.random()*.05); tone(f,.22,'sine',vol*.32,w); tone(f*2.76,.12,'sine',vol*.16,w); tone(f*5.4,.06,'sine',vol*.08,w); } } }
  function finishSfx(md){ if(md==='sad'){ [440,392,330].forEach((f,i)=>tone(f,.38,'triangle',.07,i*.24)); cheer(.05); return; } [523,659,784,1047].forEach((f,i)=>tone(f,.25,'triangle',.09,i*.1)); cheer(.3); }

  /* ---------- förritade bilder (fjäll, dal, träd, publik) ---------- */
  const SPR={};
  function off(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
  function makeTree(kind){
    const [c,x]=off(80,150); const cx=40;
    if(kind==='birch'){ x.strokeStyle='#e8e2d6'; x.lineWidth=5; x.beginPath(); x.moveTo(cx,150); x.lineTo(cx-3,40); x.stroke(); x.strokeStyle='#3b3a37'; x.lineWidth=1.5; for(let y=60;y<145;y+=13){ x.beginPath(); x.moveTo(cx-4,y); x.lineTo(cx+1,y+2); x.stroke(); }
      x.strokeStyle='#6b5b52'; x.lineWidth=1.3; for(let k=0;k<14;k++){ const y=40+k*6, s=k%2?1:-1; x.beginPath(); x.moveTo(cx-2,y); x.quadraticCurveTo(cx+s*12,y-4,cx+s*(16+k%3*4),y+10); x.stroke(); }
      x.fillStyle='rgba(255,255,255,.85)'; for(let k=0;k<10;k++){ x.beginPath(); x.ellipse(cx+(k%2?10:-10)+(k*3%7-3),48+k*8,6,2.4,0,0,7); x.fill(); }
      return c; }
    // gran med snö – mörka lager, ljusa snökanter
    x.fillStyle='#3d2b1f'; x.fillRect(cx-3,128,6,22);
    const layers=7;
    for(let i=0;i<layers;i++){ const t=i/(layers-1), y=10+t*112, w=8+t*30;
      x.fillStyle=i%2?'#1f4d3a':'#245a43'; x.beginPath(); x.moveTo(cx,y-14); x.lineTo(cx-w,y+12); x.quadraticCurveTo(cx,y+4,cx+w,y+12); x.closePath(); x.fill();
      x.fillStyle='#163a2c'; x.beginPath(); x.moveTo(cx,y-14); x.lineTo(cx+w,y+12); x.quadraticCurveTo(cx+w*.5,y+8,cx+2,y+6); x.closePath(); x.fill();
      x.fillStyle='rgba(248,252,255,.95)'; x.beginPath(); x.moveTo(cx-w*.9,y+9); x.quadraticCurveTo(cx-w*.3,y+1,cx+w*.15,y+5); x.quadraticCurveTo(cx-w*.3,y+7,cx-w*.9,y+11); x.fill();
      x.fillStyle='rgba(205,225,245,.9)'; x.beginPath(); x.moveTo(cx+w*.2,y+5); x.quadraticCurveTo(cx+w*.6,y+3,cx+w*.85,y+10); x.quadraticCurveTo(cx+w*.5,y+8,cx+w*.2,y+7); x.fill(); }
    x.fillStyle='#fff'; x.beginPath(); x.ellipse(cx,4,3.5,6,0,0,7); x.fill();
    return c;
  }
  const JACKETS=['#e11d48','#2563eb','#f59e0b','#16a34a','#7c3aed','#0891b2','#f97316','#db2777','#facc15','#334155'];
  function makeFan(i){
    const [c,x]=off(26,56); const col=JACKETS[i%JACKETS.length], hat=JACKETS[(i*3+2)%JACKETS.length];
    x.fillStyle='#1e293b'; x.fillRect(8,40,4,14); x.fillRect(14,40,4,14);
    x.fillStyle=col; x.beginPath(); x.roundRect(5,20,16,23,5); x.fill();
    x.fillStyle='rgba(0,0,0,.18)'; x.fillRect(13,20,8,23);
    const up=i%3===0; x.strokeStyle=col; x.lineWidth=4; x.lineCap='round'; x.beginPath();
    if(up){ x.moveTo(6,23); x.lineTo(1,8); x.moveTo(20,23); x.lineTo(25,8); } else { x.moveTo(6,24); x.lineTo(3,36); x.moveTo(20,24); x.lineTo(23,36); } x.stroke();
    x.fillStyle='#f5d0b5'; x.beginPath(); x.arc(13,14,6,0,7); x.fill();
    x.fillStyle=hat; x.beginPath(); x.arc(13,12,6.3,Math.PI,0); x.fill(); x.beginPath(); x.arc(13,4.5,2.6,0,7); x.fill();
    if(i%5===1){ x.fillStyle='#fff'; x.fillRect(1,0,1.5,9); }   // liten flagga
    return c;
  }
  // bakgrunden: himmel, rundade fjäll, dalen med byn och kyrkan
  function makeBackdrop(w,h){
    const hz=Math.round(h*HZ), vb=Math.round(h*VB);
    const [c,x]=off(w*2, hz+vb+4);
    const g=x.createLinearGradient(0,0,0,hz); g.addColorStop(0,'#5b8fd6'); g.addColorStop(.55,'#a9c7ee'); g.addColorStop(.85,'#f6d5d9'); g.addColorStop(1,'#ffe3c4');
    x.fillStyle=g; x.fillRect(0,0,c.width,hz+vb+4);
    // låg vintersol
    const sx=c.width*.62, sy=hz*.82; const sg=x.createRadialGradient(sx,sy,2,sx,sy,hz*.6); sg.addColorStop(0,'rgba(255,240,200,.95)'); sg.addColorStop(.12,'rgba(255,214,170,.6)'); sg.addColorStop(1,'rgba(255,214,170,0)'); x.fillStyle=sg; x.fillRect(0,0,c.width,hz+vb);
    // moln i animestil
    const cl=(cx,cy,s)=>{ x.fillStyle='rgba(255,255,255,.85)'; [[0,0,1],[.9,-.25,.8],[1.7,.05,.7],[-.8,.1,.7]].forEach(([dx,dy,r])=>{ x.beginPath(); x.arc(cx+dx*s,cy+dy*s,r*s*.7,0,7); x.fill(); }); x.fillStyle='rgba(214,224,245,.55)'; x.fillRect(cx-s*1.2,cy+s*.25,s*3.1,s*.2); };
    cl(c.width*.18,hz*.22,26); cl(c.width*.47,hz*.12,18); cl(c.width*.8,hz*.3,22); cl(c.width*1.15,hz*.18,24); cl(c.width*1.6,hz*.26,20);
    // fjäll: tre lager mjuka rundade toppar (Vemdalsfjällen – kalfjäll ovan trädgränsen)
    const fell=(base,amp,seed,colTop,colShade,tree)=>{ const r=rng(seed); const pts=[]; let p=0; const N=9;
      for(let i=0;i<=N;i++){ const xx=i/N*c.width; const top=base-amp*(.45+.55*Math.abs(Math.sin(i*1.1+seed)))*(.8+r()*.4); pts.push([xx,top]); }
      x.beginPath(); x.moveTo(0,hz+2); x.lineTo(pts[0][0],pts[0][1]);
      for(let i=1;i<pts.length;i++){ const [a,b]=pts[i-1], [cxx,cy]=pts[i]; x.bezierCurveTo(a+(cxx-a)*.45,b,a+(cxx-a)*.55,cy,cxx,cy); }
      x.lineTo(c.width,hz+2); x.closePath();
      const gg=x.createLinearGradient(0,base-amp,0,hz); gg.addColorStop(0,colTop); gg.addColorStop(1,colShade); x.fillStyle=gg; x.fill();
      // skuggsida med cel-skuggning
      x.save(); x.clip();
      for(let i=0;i<pts.length;i++){ const [px,py]=pts[i]; const sg=x.createRadialGradient(px+c.width/N*.35,py+(hz-py)*.55,4,px+c.width/N*.35,py+(hz-py)*.55,c.width/N*.55);
        sg.addColorStop(0,'rgba(120,128,205,.30)'); sg.addColorStop(1,'rgba(120,128,205,0)'); x.fillStyle=sg; x.fillRect(px-c.width/N,py,c.width/N*2,hz-py); }
      if(tree){ // skog nedanför trädgränsen
        x.fillStyle=tree; const tl=base-amp*.15; for(let xx=0;xx<c.width;xx+=3){ const y=tl+Math.sin(xx*.05+seed)*4+r()*3; x.fillRect(xx,y,3,hz-y+2); }
        x.fillStyle='rgba(255,255,255,.35)'; for(let xx=0;xx<c.width;xx+=7){ const y=tl+Math.sin(xx*.05+seed)*4+r()*14; x.fillRect(xx,y,2,1.5); } }
      x.restore();
      x.strokeStyle='rgba(90,110,160,.25)'; x.lineWidth=1.2; x.stroke();
    };
    fell(hz*.8,hz*.16,3,'#eef1fb','#c3c9e6',null); fell(hz*.94,hz*.1,11,'#dfe7f5','#b3c1de',null);
    // det nära landskapet (dal, sjö, by, fjället man åker på) ritas i 3D ur fjällmodellen – här bara himlen och de fjärran fjällen
    const vg=x.createLinearGradient(0,hz,0,hz+vb); vg.addColorStop(0,'#c4d2e6'); vg.addColorStop(1,'#d5e0f0'); x.fillStyle=vg; x.fillRect(0,hz,c.width,vb+4);
    // ljusare dis närmast
    const hz2=x.createLinearGradient(0,hz-6,0,hz+vb); hz2.addColorStop(0,'rgba(255,236,226,.45)'); hz2.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=hz2; x.fillRect(0,hz-6,c.width,vb+10);
    return c;
  }
  function sprites(){ if(SPR.ok) return; SPR.tree=[makeTree('spruce'),makeTree('spruce2'),makeTree('birch')]; SPR.fan=Array.from({length:12},(_,i)=>makeFan(i)); SPR.ok=1; }


  /* ---------- projektion med höjd ---------- */
  const HZ=.30, VB=.09, CAMH=2.9, BACK=5.2, ZMAX=200;
  let cam={x:0,z:0,y:0,yaw:0,roll:0,pitch:.3}, F=500, YA=400, back=5.2, camD=0, camMode=lsGet('sl_cam')||'rider';
  const DS=DRONE.make('sl_dr'), DSO=DRONE.make('sl_dro',true); DS.rail=k=>{ const z=k*150+95, sd=k%2?1:-1, x=mid(z)+sd*(halfAt(z)+9); return [x,gy(x,z)+5.5,z]; }; let DCUR=DS; let DM=false, DZA=0, DZB=0, VIEWK='back', FLIP=false;
  function P3(x,y,z){ if(DM) return DRONE.proj(DCUR.C,x,y,z); const dz=z-cam.z; if(dz<.3) return null; const xs=x-cam.x-dz*Math.tan(cam.yaw);
    return [W/2 + xs*F/dz, YA + F*((cam.y-y)/dz - Math.tan(cam.pitch)), F/dz, dz]; }
  function P(x,z,h=0){ return P3(x,gy(x,z)+h,z); }
  // fjället i 3D bakom och runt backen
  const weakDev=()=>{ try{ return document.body.classList.contains('weak') || (navigator.hardwareConcurrency||8)<=2; }catch(e){ return false; } };
  try{ MOUNTAIN.setLow((navigator.hardwareConcurrency||8)<=2 || (navigator.deviceMemory||8)<=2); }catch(e){}
  // projektion utan att skapa minne (fjällets alla hörn räknas om varje bildruta)
  function drawMountain(){ const z0=T.z0;
    if(DM){ const C=DCUR.C, cy=Math.cos(C.yaw), sy=Math.sin(C.yaw), cp=Math.cos(C.pitch), sp=Math.sin(C.pitch), f=C.f, w2=C.W/2, h2=C.H/2, cx=C.x, cyy=C.y, cz=C.z+z0;
      MOUNTAIN.draw(ctx,T.M.F,(x,y,z,o)=>{ const dx=x-cx, dy=y-cyy, dz=z-cz, X=dx*cy-dz*sy, Z0=dx*sy+dz*cy, Z=-dy*sp+Z0*cp; if(Z<1) return -1; o[0]=w2+X*f/Z; o[1]=h2-(dy*cp+Z0*sp)*f/Z; return Z; },W,H,T.H0,false,cx,cz,Math.min(140,60*f/(Math.min(W,H)*1.08))); }
    else { const cx=cam.x, cz=cam.z+z0, ty=Math.tan(cam.yaw), tp=Math.tan(cam.pitch), cyy=cam.y;
      MOUNTAIN.draw(ctx,T.M.F,(x,y,z,o)=>{ const dz=z-cz; if(dz<1) return -1; o[0]=W/2+(x-cx-dz*ty)*F/dz; o[1]=YA+F*((cyy-y)/dz-tp); return dz; },W,H,T.H0,false,cx,cz,130); } }
  const OUT=[0,14,45,130,260];

  /* ---------- ritning ---------- */
  let BD=null, BDsize='', lastYH=0;
  const now=()=>performance.now()/1000;
  function drawScene(dt){
    const DD = R.camO ? DSO : DS.on ? DS : null; if(DD){ drawDrone(dt,DD); return; }
    const s=meSk(), C=R.C;
    // drönarvyn: kameran glider upp och bakåt, tittar ned över åkaren och svävar mjukt i sidled
    camD = 0; const D=smooth(clamp(camD,0,1)), tt=now();
    back=lerp(BACK,13,D); const camh=lerp(CAMH,11.5+Math.sin(tt*.31)*1.5*D,D);
    // kameran ligger bakom åkaren längs pistens riktning, så att den ser nedför backen även när pisten svänger
    const dr=dirAt(s.z+5), tn=s.x-mid(s.z)-Math.sin(s.th-dr)*1.8*(1-D)+D*Math.sin(tt*.21)*5.5, tz=s.z-back; if(cam.gid!==R.gid){ cam.gid=R.gid; cam.n=tn; cam.yaw=dr; }
    cam.n += (tn-cam.n)*Math.min(1,dt*(6-3.5*D)); cam.z=tz; cam.x=mid(s.z)+cam.n-Math.tan(cam.yaw)*back;
    cam.yaw += (dr+(s.th-dr)*.4*(1-D*.7)+D*Math.sin(tt*.21)*-.12-cam.yaw)*Math.min(1,dt*(4-2*D)); cam.roll += (-s.lean*.06*(1-D)-cam.roll)*Math.min(1,dt*5);
    const ahead=Math.atan(pitchAt(s.z+6))+D*.36; cam.pitch += (ahead-cam.pitch)*Math.min(1,dt*2.2);
    cam.y = elev(cam.z)+camh;
    F=Math.min(W,H)*1.05*(1+D*.15);
    // åkaren på 80 % av höjden (lite högre upp i drönarvyn)
    YA = H*lerp(.80,.62,D) - F*((cam.y-elev(s.z))/back - Math.tan(cam.pitch));
    const sh=R.shake>0?(Math.random()-.5)*R.shake*8:0;
    ctx.translate(W/2+sh,H*.6); ctx.rotate(cam.roll); ctx.translate(-W/2,-H*.6);
    // himmel, fjäll och dal: den sanna horisonten flyttar sig med kamerans lutning
    const key=W+'x'+H+':'+R.wx.kind+R.wx.seed; if(BDsize!==key){ BD=makeBackdrop(W,H); WEATHER.tintBackdrop(BD,Math.round(H*HZ),R.wx); BDsize=key; }
    const yH = YA - F*Math.tan(cam.pitch), hz=Math.round(H*HZ); lastYH=yH;
    ctx.fillStyle=WEATHER.sky(R.wx)||'#5b8fd6'; ctx.fillRect(-W,-H,W*3,H*3);
    // varannan kopia spegelvänd: kanterna möts alltid, ingen skarv i fjällen
    const bw=BD.width, per=bw*2, top=yH-hz; let x0=-(((cam.x*1.2 + cam.yaw*W*.9)%per+per)%per)-bw*.25;
    for(let k=0;k<4&&x0<W;k++,x0+=bw){ if(x0+bw<0) continue; if(k%2===0) ctx.drawImage(BD,x0,top); else { ctx.save(); ctx.translate(x0+bw,top); ctx.scale(-1,1); ctx.drawImage(BD,0,0); ctx.restore(); } }
    ctx.fillStyle='#d5e0f0'; ctx.fillRect(-W,top+BD.height-1,W*3,H*2);
    drawMountain();
    // föremål, sorterade bakifrån
    const objs=collect(C,s); let oi=0;
    // marken: remsor bakifrån och fram, föremålen ritas in mellan remsorna (krön skymmer det bakom)
    const zs=[]; for(let dz=ZMAX; dz>.6; dz-=Math.max(.7,dz*.065)) zs.push(cam.z+dz);
    let prev=null;
    for(const z of zs){
      const m=mid(z), hw=halfAt(z), pL=P(m-hw,z), pR=P(m+hw,z);
      if(!pL) continue;
      const seg=z-cam.z<74?[pL,P(m-hw*.5,z),P(m,z),P(m+hw*.5,z),pR]:null; if(seg&&seg.some(v=>!v)) continue;
      const nb=z-cam.z>90?3:5, oL=[], oR=[]; for(let b=1;b<nb;b++){ oL.push(P(m-hw-OUT[b],z)); oR.push(P(m+hw+OUT[b],z)); }
      if(prev){ const far=Math.min(1,(z-cam.z)/ZMAX), sl=pitchAt(z);
        // terrängen utanför pisten följer fjället
        const fo=T.trees[Math.round(z)|0]||0;
        for(let b=0;b<Math.min(oL.length,prev.oL.length);b++){ const sh=b*3+fo*(8+b*5);
          ctx.fillStyle=`rgb(${228-far*14-sh},${236-far*10-sh*.7},${247-far*5-sh*.3})`;
          quad(b?prev.oL[b-1]:prev.pL,prev.oL[b],oL[b],b?oL[b-1]:pL); quad(b?prev.oR[b-1]:prev.pR,prev.oR[b],oR[b],b?oR[b-1]:pR); }
        // pisten: branter lite skuggigare, flacken ljusare
        const sh2=clamp((sl-.25)*40,-6,10), band=(Math.floor(z/5)%2)*3;
        if(z-cam.z<70 && prev.seg && seg){ for(let q=0;q<4;q++){ const cs2=(gy(m+(q-1.5)*hw*.5+2,z)-gy(m+(q-1.5)*hw*.5-2,z))*2.2;
            ctx.fillStyle=`rgb(${246-far*16-sh2-band+cs2*22|0},${250-far*12-sh2*.7-band+cs2*18|0},${255-far*6})`; quad(prev.seg[q],prev.seg[q+1],seg[q+1],seg[q]); } }
        else { ctx.fillStyle=`rgb(${246-far*16-sh2-band},${250-far*12-sh2*.7-band},${255-far*6})`; quad(prev.pL,prev.pR,pR,pL); }
        if(z>C.L && z<C.L+4){ ctx.fillStyle='rgba(239,68,68,.8)'; quad(prev.pL,prev.pR,pR,pL); }
        // preparerade ränder närmast
        if(z-cam.z<55){ ctx.strokeStyle='rgba(160,180,212,.3)'; ctx.lineWidth=1; ctx.beginPath(); const pm=mid(prev.z), ph=halfAt(prev.z);
          for(let lx=-1+.5;lx<1;lx+=.075){ const a=P(pm+lx*ph,prev.z), b=P(m+lx*hw,z); if(a&&b){ ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); } } ctx.stroke(); }
      }
      while(oi<objs.length && objs[oi].z>=z){ drawObj(objs[oi]); oi++; }
      prev={pL,pR,oL,oR,z,seg};
    }
    while(oi<objs.length){ drawObj(objs[oi]); oi++; }
    // snöstänk
    R.parts=R.parts.filter(p=>(p.t-=dt)>0);
    for(const p of R.parts){ p.x+=p.vx*dt; p.z+=p.vz*dt; p.y+=p.vy*dt; p.vy-=9*dt; const q=P(p.x,p.z,Math.max(0,p.y)); if(!q) continue; ctx.globalAlpha=Math.min(1,p.t*2.2); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(q[0],q[1],Math.max(1,q[2]*.05*p.r),0,7); ctx.fill(); }
    ctx.globalAlpha=1;
    drawSkier(s);
  }
  // drönaren: äkta 3D-kamera; marken först (utanför pisten, pisten, färg och spår), sedan allt upprätt sorterat på djup
  function drawDrone(dt,D){ DCUR=D;
    const s=meSk(), C=R.C, fx=(mid(s.z+6)-mid(s.z-6))/12, Cc=DRONE.solve(D,{x:s.x,y:elev(s.z)+1,z:s.z},fx,1,dt,W,H,z=>elev(z));
    DM=true; VIEWK=DRONE.facing(Cc,fx,1); FLIP = Math.cos(Cc.yaw-Math.atan2(fx,1))<0 && Cc.pitch<1.2;
    const key=W+'x'+H+':'+R.wx.kind+R.wx.seed; if(BDsize!==key){ BD=makeBackdrop(W,H); WEATHER.tintBackdrop(BD,Math.round(H*HZ),R.wx); BDsize=key; }
    const yH=H/2-Cc.f*Math.tan(Cc.pitch), hz=Math.round(H*HZ); lastYH=yH;
    ctx.fillStyle=WEATHER.sky(R.wx)||'#5b8fd6'; ctx.fillRect(0,0,W,H);
    if(yH>0){ const bw=BD.width, per=bw*2, top=yH-hz; let x0=-(((Cc.yaw*Cc.f*.9)%per+per)%per)-bw*.25;
      for(let k=0;k<4&&x0<W;k++,x0+=bw){ if(x0+bw<0) continue; if(k%2===0) ctx.drawImage(BD,x0,top); else { ctx.save(); ctx.translate(x0+bw,top); ctx.scale(-1,1); ctx.drawImage(BD,0,0); ctx.restore(); } }
      ctx.fillStyle='#d5e0f0'; ctx.fillRect(0,top+BD.height-1,W,H); }
    else { ctx.fillStyle='#d5e0f0'; ctx.fillRect(0,0,W,H); }
    drawMountain();
    DZA=Math.max(-20,s.z-130); DZB=s.z+240;
    // allt (mark i remsor och band, färg på snön, käppar, träd, åkare) sorteras på djup tillsammans,
    // så att ett krön skymmer det som ligger bakom – annars ser käpparna ut att sväva
    const L=[], BANDS=[[0,14],[14,45],[45,130],[130,260]];
    let prev=null;
    for(let z=DZA; z<=DZB; z+=Math.max(.8,Math.abs(z-D.C.z)*.03)){
      const m=mid(z), hw=halfAt(z), e={z, m, hw};
      if(prev){ const zc=(z+prev.z)/2, fo=T.trees[Math.round(zc)|0]||.3, band=(Math.floor(z/5)%2)*3, sl=pitchAt(z), sh2=clamp((sl-.25)*40,-6,10), fin=z>C.L&&z<C.L+4;
        const pc=P(mid(zc),zc), q=[P(prev.m-prev.hw,prev.z),P(prev.m+prev.hw,prev.z),P(m+hw,z),P(m-hw,z)];
        if(pc&&q.every(v=>v&&v[3]>1.5)){ const col=fin?'rgba(239,68,68,.85)':`rgb(${246-sh2-band},${250-sh2*.7-band},255)`; L.push({Z:pc[3]+.8, d:()=>{ ctx.fillStyle=col; quad(...q); }}); }
        for(const sd of [-1,1]) for(const [b0,b1] of BANDS){ const shb=b0*.06+fo*(8+b0*.2), oc=`rgb(${228-shb},${236-shb*.7},${247-shb*.3})`; const cc=P(mid(zc)+sd*(halfAt(zc)+(b0+b1)/2),zc), qq=[P(prev.m+sd*(prev.hw+b0),prev.z),P(prev.m+sd*(prev.hw+b1),prev.z),P(m+sd*(hw+b1),z),P(m+sd*(hw+b0),z)];
          if(cc&&qq.every(v=>v&&v[3]>1.5)) L.push({Z:cc[3]+.8, d:()=>{ ctx.fillStyle=oc; quad(...qq); }}); } }
      prev=e; }
    for(const o of collect(C,s)){ const x=o.x!=null?o.x : o.sk? o.sk.x : o.g? (o.g.a.x+o.g.b.x)/2 : mid(o.z), p=P(x,o.z); if(!p) continue;
      const flat=o.t==='rut'||o.t==='dye'||o.t==='arrow'; if(!flat&&p[3]<4) continue; L.push({Z:p[3]+(flat?.4:0), d:()=>drawObj(o)}); }
    const pm=P(s.x,s.z); if(pm) L.push({Z:pm[3]-.05, d:()=>drawSkier(s)});
    // skidspåren i snön efter åkaren
    for(const o of R.sk){ const tr=o.trail; for(let i=Math.max(0,tr.length-240);i+8<tr.length;i+=8){ const a=P(tr[i],tr[i+1],.02), b=P(tr[i+8],tr[i+9],.02); if(a&&b&&a[3]>1&&b[3]>1) L.push({Z:Math.max(a[3],b[3])+.5, d:()=>{ ctx.strokeStyle='rgba(120,145,185,.3)'; ctx.lineWidth=Math.max(.8,a[2]*.12); ctx.lineCap='butt'; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); }}); } }
    L.sort((a,b)=>b.Z-a.Z); for(const it of L) it.d();
    R.parts=R.parts.filter(p=>(p.t-=dt)>0);
    for(const p of R.parts){ p.x+=p.vx*dt; p.z+=p.vz*dt; p.y+=p.vy*dt; p.vy-=9*dt; const q=P(p.x,p.z,Math.max(0,p.y)); if(!q) continue; ctx.globalAlpha=Math.min(1,p.t*2.2); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(q[0],q[1],Math.max(1,q[2]*.05*p.r),0,7); ctx.fill(); }
    ctx.globalAlpha=1; DM=false;
  }
  function collect(C,s){
    const objs=[], zA=DM?DZA:cam.z+.8, zB=DM?DZB:cam.z+ZMAX;
    for(let z=Math.ceil(zA/5)*5; z<zB; z+=5){ let row=T.rows.get(z); if(row){ for(const o of row) objs.push(o); continue; } const n0=objs.length; const zi=Math.round(z), m=mid(z), hw=halfAt(z), r=rng(zi*7+1), dens=T.trees[zi]||.3, cr=T.crowd[zi], nt=T.net[zi];
      for(const sd of [-1,1]){
        if(nt||cr) objs.push({z, t:'fence', x:m+sd*(hw+1.2), sd});
        // skogen: i skogsdalar tätt inpå pisten, på öppna ytor glest och längre bort
        const n=Math.round(dens*5+r()*1.2);
        for(let k=0;k<n;k++){ const dist = 3+r()*7+k*(dens>.8?6:11), tx=m+sd*(hw+dist), tz=z+r()*5, fo=T.M.forest(tx,tz+T.z0), v=r(), sz=.8+r()*.7; if(fo<.25+v*.4) continue; const hh=((Math.sin(tx*12.9898+tz*78.233)*43758.5453)%1+1)%1, vv=v<(fo>.8?.08:.3)?2:(v<.6?0:1); objs.push({z:tz, t:'tree', x:tx, v:vv, k: vv===2 ? (hh<.22?'asp':'') : (hh<.3?'pine':''), s:sz*(.7+.3*fo)}); }
        if(cr){ for(let k=0;k<3;k++) objs.push({z:z+k*1.6, t:'fan', x:m+sd*(hw+2.4+r()*2.6), v:Math.floor(r()*12), ph:r()*6}); }
        if(nt && zi%45===0) objs.push({z, t:'banner', x:m+sd*(hw+1.25), sd});
      }
      T.rows.set(z,objs.slice(n0));
    }
    C.gates.forEach((gs,k)=>gs.forEach((g,i)=>{ if(!(g.zmax>zA-1&&g.zmin<zB)) return;
      if(g.type==='closed'){ objs.push({z:g.zmin, t:'gate', g, i, k, pole:'a'}, {z:g.zmax, t:'gate', g, i, k, pole:'b'});
        const me=meSk(); if(k===me.lane && i===me.gi) objs.push({z:(g.zmin+g.zmax)/2-.02, t:'arrow', g}); }
      else objs.push({z:g.zmax, t:'gate', g, i, k}); }));
    // spår från tidigare åkare och blå färg i svängarna (3D-grafiken ritar dem själv, se glBuild)
    if(!DM||!glActive()) lineCache(C).forEach(l=>{ for(const Q of l.rut) for(let i=1;i<Q.length;i++){ const a=zAt(Q[i-1].z), b=zAt(Q[i].z); if(b>zA&&a<zB) objs.push({z:b, t:'rut', Q, z0:Math.max(a,zA), z1:Math.min(b,zB)}); }
      for(const d of l.dye) if(d.z1>zA&&d.z0<zB) objs.push({z:d.z+.01, t:'dye', q:d.q}); });
    objs.push({z:C.L, t:'finish'});
    for(const l of T.lifts) if(l.z>zA&&l.z<zB) objs.push(l);
    for(const h of T.houses) if(h.z>zA&&h.z<zB) objs.push(h);
    R.sk.forEach(o=>{ if(o!==s && o.z>zA && o.z<zB) objs.push({z:o.z, t:'skier', sk:o}); });
    objs.sort((a,b)=>b.z-a.z);
    return objs;
  }
  function quad(a,b,c,d){ if(!a||!b||!c||!d) return; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(c[0],c[1]); ctx.lineTo(d[0],d[1]); ctx.closePath(); ctx.fill(); }
  function drawObj(o){
    const C=R.C, t=now();
    if(o.t==='rut'){ ctx.strokeStyle='rgba(140,162,196,.26)'; ctx.lineJoin='round'; ctx.beginPath(); let on=0, w=.6; for(const [x,z] of linePts(o.Q,o.z0,o.z1,.8)){ const p=P(x,z); if(!p){ on=0; continue; } if(on) ctx.lineTo(p[0],p[1]); else ctx.moveTo(p[0],p[1]); on=1; w=p[2]*.05; } ctx.lineWidth=clamp(w,.6,6); ctx.stroke(); return; }
    if(o.t==='dye'){ const l=[], r=[]; for(const q of o.q){ const a=P(q.x-q.nx,q.z-q.nz), b=P(q.x+q.nx,q.z+q.nz); if(a&&b){ l.push(a); r.push(b); } } if(l.length<2) return; ctx.fillStyle='rgba(30,150,225,.62)'; ctx.beginPath(); l.concat(r.reverse()).forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); ctx.fill(); return; }
    if(o.t==='tree'&&DM&&VIEWK==='top'){ const p=P(o.x,o.z); if(!p) return; const r=p[2]*(o.v===2?1.6:2.3)*o.s; if(r<.8) return; ctx.fillStyle=o.v===2?'rgba(120,110,100,.7)':'#1f4d3a'; ctx.beginPath(); ctx.arc(p[0],p[1],r,0,7); ctx.fill(); ctx.fillStyle='rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(p[0]-r*.25,p[1]-r*.25,r*.5,0,7); ctx.fill(); return; }
    if(o.t==='fan'&&DM&&VIEWK==='top'){ const p=P(o.x,o.z); if(!p) return; ctx.fillStyle=['#e11d48','#2563eb','#f59e0b','#16a34a'][o.v%4]; ctx.beginPath(); ctx.arc(p[0],p[1],Math.max(1,p[2]*.28),0,7); ctx.fill(); return; }
    if(o.t==='tree'){ const p=P(o.x,o.z); if(!p||p[3]<3) return; const img=SPR.tree[o.v]; const h=p[2]*8*o.s, w=h*img.width/img.height; if(p[0]+w<0||p[0]-w>W||h<1) return; ctx.drawImage(img,p[0]-w/2,p[1]-h,w,h); return; }
    if(o.t==='fan'){ const p=P(o.x,o.z); if(!p||p[3]<1.5) return; const img=SPR.fan[o.v]; const h=p[2]*1.75, w=h*img.width/img.height; if(h<1.5) return; const near=Math.abs(o.z-meSk().z)<35, jump=Math.max(0,Math.sin(t*6+o.ph))*h*.12*(near?1:.25);
      ctx.drawImage(img,p[0]-w/2,p[1]-h-jump,w,h);
      if(o.v%4===2 && h>8){ ctx.fillStyle=o.v%8===2?'#006aa7':'#e11d48'; const fx=p[0]+w*.45, fy=p[1]-h*1.15-jump; ctx.fillRect(fx,fy,1,h*.5); ctx.beginPath(); ctx.moveTo(fx,fy); ctx.quadraticCurveTo(fx+h*.25,fy+h*.08+Math.sin(t*8+o.ph)*h*.05,fx+h*.42,fy+h*.05); ctx.lineTo(fx+h*.42,fy+h*.25); ctx.quadraticCurveTo(fx+h*.2,fy+h*.3,fx,fy+h*.22); ctx.fill();
        if(o.v%8===2){ ctx.fillStyle='#fecc00'; ctx.fillRect(fx+h*.1,fy+h*.04,h*.06,h*.22); ctx.fillRect(fx,fy+h*.11,h*.42,h*.05); } }
      return; }
    if(o.t==='fence'){ const z2=o.z+5, x2=mid(z2)+o.sd*(halfAt(z2)+1.2), a=P(o.x,o.z), b=P(x2,z2); if(!a||!b) return;
      const at=DM?P(o.x,o.z,1.1):[a[0],a[1]-a[2]*1.1], bt=DM?P(x2,z2,1.1):[b[0],b[1]-b[2]*1.1]; if(!at||!bt) return;
      ctx.fillStyle='rgba(37,99,235,.55)'; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.lineTo(bt[0],bt[1]); ctx.lineTo(at[0],at[1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(30,64,175,.8)'; ctx.lineWidth=Math.max(.5,a[2]*.05); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(at[0],at[1]); ctx.stroke(); return; }
    if(o.t==='banner'){ const z2=o.z+4, x2=mid(z2)+o.sd*(halfAt(z2)+1.25), a1=P(o.x,o.z,.15), b1=P(x2,z2,.15), b2=P(x2,z2,.95), a2=P(o.x,o.z,.95); if(!a1||!b1||!b2||!a2) return;
      ctx.fillStyle='#fff'; quad(a1,b1,b2,a2); const ha=Math.hypot(a2[0]-a1[0],a2[1]-a1[1]);
      if(ha>6){ ctx.save(); ctx.fillStyle='#e11d48'; ctx.font=`800 ${Math.max(6,ha*.6)}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='middle'; const txt=T.M.p.banner[Math.floor(o.z/45)%4];
        ctx.translate((a1[0]+b1[0]+a2[0]+b2[0])/4,(a1[1]+b1[1]+a2[1]+b2[1])/4); ctx.rotate(Math.atan2(b1[1]-a1[1],b1[0]-a1[0])); ctx.fillText(txt,0,0); ctx.restore(); } return; }
    if(o.t==='lift'){ const p=P(o.x,o.z), q=P(o.x,o.z,10.5); if(!p||!q) return; const w=Math.max(1,p[2]*.35);
      if(!o.fri){ ctx.fillStyle='#64748b'; ctx.fillRect(p[0]-w/2,q[1],w,p[1]-q[1]); ctx.fillRect(p[0]-p[2]*1.4,q[1],p[2]*2.8,Math.max(1,p[2]*.25)); }
      const n=P(o.x2,o.z2,10.5), at=(f,h)=>P(o.x+(o.x2-o.x)*f,o.z+(o.z2-o.z)*f,h); if(n){ ctx.strokeStyle='rgba(51,65,85,.8)'; ctx.lineWidth=Math.max(.5,p[2]*.04); [-1.2,1.2].forEach(dx=>{ ctx.beginPath(); ctx.moveTo(q[0]+dx*p[2],q[1]); ctx.quadraticCurveTo((q[0]+n[0])/2+dx*(p[2]+n[2])/2,(q[1]+n[1])/2+p[2]*.6,n[0]+dx*n[2],n[1]); ctx.stroke(); });
        if(!o.stol){ for(let q=0;q<3;q++){ const f=(t*.09+q/3)%1, c=at(f,10.2), b=at(f,6.4); if(c&&b){ ctx.strokeStyle='#334155'; ctx.lineWidth=Math.max(.6,b[2]*.05); ctx.beginPath(); ctx.moveTo(c[0],c[1]); ctx.lineTo(b[0],b[1]); ctx.moveTo(b[0]-b[2]*.55,b[1]); ctx.lineTo(b[0]+b[2]*.55,b[1]); ctx.stroke(); } } }
        else { const c=at((t*.12)%1,9.2); if(c){ ctx.fillStyle='#ef4444'; ctx.fillRect(c[0]-c[2]*.5+c[2]*1.2,c[1],c[2],c[2]*.6); ctx.fillStyle='#334155'; ctx.fillRect(c[0]-.5+c[2]*1.2,c[1]-c[2]*1.1,1,c[2]*1.1); } } }
      return; }
    if(o.t==='finish'){ // målportalen räknas i 3D: stolpar från snön och upp, banderollen mellan topparna
      const m=mid(o.z), hw=halfAt(o.z), x1=m-hw-1, x2=m+hw+1, a=P(x1,o.z), b=P(x2,o.z), at=P(x1,o.z,4.4), bt=P(x2,o.z,4.4), al=P(x1,o.z,3.2), bl=P(x2,o.z,3.2); if(!a||!b||!at||!bt||!al||!bl) return;
      ctx.strokeStyle='#1e3a8a'; ctx.lineCap='butt'; ctx.lineWidth=Math.max(1.5,a[2]*.5); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(at[0],at[1]); ctx.stroke(); ctx.lineWidth=Math.max(1.5,b[2]*.5); ctx.beginPath(); ctx.moveTo(b[0],b[1]); ctx.lineTo(bt[0],bt[1]); ctx.stroke();
      const g=ctx.createLinearGradient(0,Math.min(at[1],bt[1]),0,Math.max(al[1],bl[1])); g.addColorStop(0,'#ef4444'); g.addColorStop(1,'#b91c1c'); ctx.fillStyle=g; quad(at,bt,bl,al);
      const hh=Math.hypot(at[0]-al[0],at[1]-al[1]); if(hh>8){ ctx.save(); ctx.translate((at[0]+bt[0]+al[0]+bl[0])/4,(at[1]+bt[1]+al[1]+bl[1])/4); ctx.rotate(Math.atan2(bt[1]-at[1],bt[0]-at[0])); ctx.fillStyle='#fff'; ctx.font=`900 ${hh*.62}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(T.M.p.fin,0,0); ctx.restore(); } return; }
    if(o.t==='house'){ drawHouse(o); return; }
    if(o.t==='gate'){ drawGate(o.g,o.i,o.pole); return; }
    if(o.t==='arrow'){ const g=o.g, f=g.from||1, A=glob(g,f*1.6,g.len/2), B=glob(g,-f*1.6,g.len/2), p0=P(A.x,A.z), p1=P(B.x,B.z); if(!p0||!p1) return;   // pil på snön: åt vilket håll man korsar nästa stängda port
      const sz=clamp(p0[2]*.5,3,18), d=Math.sign(p1[0]-p0[0])||-f; ctx.fillStyle=`rgba(250,204,21,${.8+.2*Math.sin(t*6)})`; ctx.strokeStyle='rgba(30,58,138,.85)'; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(p0[0],p0[1]-sz*.38); ctx.lineTo(p1[0]-d*sz,p1[1]-sz*.38); ctx.lineTo(p1[0]-d*sz,p1[1]-sz*.95); ctx.lineTo(p1[0],p1[1]); ctx.lineTo(p1[0]-d*sz,p1[1]+sz*.95); ctx.lineTo(p1[0]-d*sz,p1[1]+sz*.38); ctx.lineTo(p0[0],p0[1]+sz*.38); ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
    if(o.t==='skier'){ drawSkier(o.sk); return; }
  }
  // hus i 3D: väggar, sadeltak med snö, vita knutar; Björnidet har dessutom ett torn med speakerbås
  function drawHouse(o){ const pc=P3(o.x,gy(o.x,o.z)+2,o.z); if(!pc||pc[3]<o.w*.8+4) return; const cx=DM?DCUR.C.x:cam.x, cz=DM?DCUR.C.z:cam.z, {x,z,w,dp,h,col}=o, x0=x-w/2, x1=x+w/2, z0=z-dp/2, z1=z+dp/2, y0=Math.min(gy(x0,z0),gy(x1,z0),gy(x0,z1),gy(x1,z1));
    const Q=(a,b,c,d,f)=>{ const p=[a,b,c,d].map(v=>P3(v[0],v[1],v[2])); if(p.some(v=>!v||v[3]<3)) return;   /* aldrig ytor alldeles intill kameran – de blir jättelika och flimrar */ ctx.fillStyle=f; quad(p[0],p[1],p[2],p[3]); };
    const box=(X0,X1,Z0,Z1,Y0,Y1,c1,c2,roof)=>{ const zf=cz<(Z0+Z1)/2?Z0:Z1, xf=cx<(X0+X1)/2?X0:X1;
      Q([xf,Y0,Z0],[xf,Y0,Z1],[xf,Y1,Z1],[xf,Y1,Z0],c2); Q([X0,Y0,zf],[X1,Y0,zf],[X1,Y1,zf],[X0,Y1,zf],c1);
      if(roof){ const zm=(Z0+Z1)/2, yr=Y1+roof, e=.6, za=zf===Z0?Z1:Z0; Q([X0-e,Y1,za+(za>zm?e:-e)],[X1+e,Y1,za+(za>zm?e:-e)],[X1+e,yr,zm],[X0-e,yr,zm],'#dfe7f2'); const g1=P3(xf,Y1,Z0), g2=P3(xf,Y1,Z1), g3=P3(xf,yr,zm); if(g1&&g2&&g3){ ctx.fillStyle=c2; ctx.beginPath(); ctx.moveTo(g1[0],g1[1]); ctx.lineTo(g2[0],g2[1]); ctx.lineTo(g3[0],g3[1]); ctx.fill(); }
        Q([X0-e,Y1,zf+(zf>zm?e:-e)],[X1+e,Y1,zf+(zf>zm?e:-e)],[X1+e,yr,zm],[X0-e,yr,zm],'#f8fafc'); }
      // vita knutar och fönster med varmt ljus
      for(const xx of [X0,X1]){ const a=P3(xx,Y0,zf), b=P3(xx,Y1,zf); if(a&&b){ ctx.strokeStyle='#f8fafc'; ctx.lineWidth=Math.max(.6,a[2]*.18); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); } }
      const nwin=Math.max(1,Math.round((X1-X0)/4)); for(let q=0;q<nwin;q++){ const wx=X0+(q+.5)*(X1-X0)/nwin; Q([wx-.6,Y0+1.3,zf],[wx+.6,Y0+1.3,zf],[wx+.6,Y0+2.5,zf],[wx-.6,Y0+2.5,zf],'#ffe08a'); } };
    box(x0,x1,z0,z1,y0,y0+h,col||'#9b2c20','#7a2219',h*.55);
    if(o.tower){ const tx=x0-2.2; box(tx-2,tx+2,z-2,z+2,y0,y0+h+5.5,'#9b2c20','#7a2219',2.2); const zf=cz<z?z-2:z+2; Q([tx-1.7,y0+h+3,zf],[tx+1.7,y0+h+3,zf],[tx+1.7,y0+h+4.8,zf],[tx-1.7,y0+h+4.8,zf],'#bfe3ff'); }
    if(o.sign){ const zf=cz<z?z0:z1, a=P3(x,y0+h*.78,zf); if(a&&a[2]>3){ ctx.fillStyle='#fff'; ctx.font=`800 ${a[2]*1.1}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(o.sign,a[0],a[1]); } } }
  /* ---------- käpparna: fjädrande leder i snön ----------
     Varje käpp har en lutning (qx,qz) och en fart. Kroppen (ben, bål, armar – med åkarens lutning) trycker undan den käpp den når,
     käppen fälls framför åkaren, glider under och fjädrar sedan upp, svänger förbi lodrätt och dämpas. I storslalom sitter två
     käppar ihop med en duk och rör sig tillsammans. Räknas ur åkarnas lägen, så det blir likadant i repriser och mot andra. */
  function polesOf(g){ if(g.po) return g.po; const m=(x,z,pr)=>({x,z,pr:pr==null?-1:pr,qx:0,qz:0,wx:0,wz:0,c:null});
    return g.po = g.type==='gs' ? [m(g.a.x-.75*g.cs,g.a.z+.75*g.sn,1),m(g.a.x,g.a.z,0),m(g.b.x,g.b.z,3),m(g.b.x+.75*g.cs,g.b.z-.75*g.sn,2)] : g.type==='single' ? [m(g.turn.x,g.turn.z)] : [m(g.a.x,g.a.z),m(g.b.x,g.b.z)]; }
  const POLEL=1.72;
  function polesStep(dt){
    const gs3=R.C.d.panel, K=gs3?95:150, D=gs3?3.0:3.4;
    for(const sk of R.sk){ const px=sk.pz0; sk.jump = px==null || Math.abs(sk.z-px)>3 || sk.z<px-.2; sk.pz0=sk.z; }
    for(const gs of R.C.gates) for(const g of gs){ let near=false; for(const sk of R.sk) if(g.zmin-sk.z<4&&sk.z-g.zmax<6){ near=true; if(sk.jump&&g.po) for(const p of g.po){ p.qx=p.qz=p.wx=p.wz=0; p.c=null; } } if(!near&&!(g.po&&g.po.live)) continue;
      const P=polesOf(g); if(!(dt>0)) continue;
      if(near) for(const sk of R.sk){ if(sk.jump||(sk.air||0)>1.2) continue; const th=sk.vd!=null&&!R.play?sk.vd:sk.th, dx=Math.sin(th), dz=Math.cos(th), E=clamp(sk.lean||0,-1.25,1.25), inc=Math.sign(E)*Math.min(1,Math.atan(Math.abs(E)*1.5)), hr=Math.sin(inc)*.95, hu=Math.cos(inc)*.95, tk=sk.tuck||0;
        // kroppens mitt i sidled på höjden h, och halva bredden där
        const cen=h=>h<hu?hr*h/hu:hr+(h-hu)*Math.tan(inc*.28), wid=h=>(h<.5?.30:h<.95?.33:h<1.3?(tk>.5?.30:.42):.30), top=1.72-.55*tk-.25*Math.abs(inc);
        P.forEach((p,i)=>{ const ox=p.x-sk.x, oz=p.z-sk.z, r=ox*dz-oz*dx, adv=.34-(ox*dx+oz*dz);
          if(p.c&&p.c.sk===sk){ if(adv>1.55||adv<-.3){ p.c=null; p.wx*=.15; p.wz*=.15; } }
          else if(!p.c&&adv>0&&adv<.34+Math.max(.5,sk.v*dt*1.6)){ let hc=0; for(const h of [.3,.55,.8,1.05,1.3,1.55]) if(h<top&&Math.abs(r-cen(h))<wid(h)){ hc=h; break; }
            let k=1, dk=0, sg=0; if(!hc&&p.pr>=0){ const q=P[p.pr], r2=(q.x-sk.x)*dz-(q.z-sk.z)*dx, lo=Math.min(r,r2), hi=Math.max(r,r2), c=cen(1.2); if(c+.36>lo&&c-.36<hi){ hc=.72; dk=1; sg=c<lo?.5:c>hi?-.5:clamp(((lo+hi)/2-c)*.9,-.3,.3); k=1-.2*clamp(Math.abs(r-c)/.75,0,1); } }   // rakt in i duken: båda käpparna dras med
            if(hc){ p.c={sk,hc,k,sd:dk?sg:clamp((r-cen(hc))*1.1,-.45,.45)}; P.live=1; if(sk===meSk()&&!(g.sfxT&&performance.now()-g.sfxT<260)&&!R.play){ g.sfxT=performance.now(); if(performance.now()-(g.hitT||0)>120) poleSfx(); }
              if(GP&&!R.play) for(let n=0;n<5;n++) GP.add(p.x,gy(p.x,p.z)+.06,p.z,(Math.random()-.5)*2+dx*sk.v*.25,.6+Math.random()*1.4,dz*sk.v*.3,.05,.5,.4,[1,1,1],.35,0,2,3); }
            else if(Math.abs(r-cen(1))<1.0){ const w=sk.v*.030*dt*60*(1.05-Math.abs(r-cen(1))); p.wx+=(dx*.5+Math.sign(r-cen(1))*dz)*w; p.wz+=dz*.5*w; P.live=1; } }   // luftdraget från åkaren
          if(p.c&&p.c.sk===sk){ const a=Math.min(1.42+Math.atan(pitchAt(p.z))*.5,Math.atan2(Math.max(0,adv),p.c.hc*.92))*p.c.k, sd=p.c.sd*Math.min(1,adv*1.4), tx=dx*a+dz*sd, tz=dz*a-dx*sd, al=p.qx*dx+p.qz*dz; if(al<a){ p.wx=clamp((tx-p.qx)/dt,-26,26)*.5; p.wz=clamp((tz-p.qz)/dt,-26,26)*.5; p.qx=tx; p.qz=tz; } p.hold=1; } }); }
      if(!P.live) continue;
      const n=Math.max(1,Math.ceil(dt*240)), h=dt/n; let e=0; for(let i=0;i<n;i++){ for(const p of P){ if(p.c&&p.hold){ p.ax=p.az=0; continue; } const o=p.pr>=0?P[p.pr]:null, kc=o?210:0; p.ax=-K*p.qx-D*p.wx+(o?kc*(o.qx-p.qx)+9*(o.wx-p.wx):0); p.az=-K*p.qz-D*p.wz+(o?kc*(o.qz-p.qz)+9*(o.wz-p.wz):0); } for(const p of P){ if(p.c&&p.hold) continue; p.wx+=p.ax*h; p.wz+=p.az*h; p.qx+=p.wx*h; p.qz+=p.wz*h; const m=Math.hypot(p.qx,p.qz); if(m>1.5){ p.qx*=1.5/m; p.qz*=1.5/m; p.wx*=-.2; p.wz*=-.2; } } }
      for(const p of P){ p.hold=0; e+=Math.abs(p.qx)+Math.abs(p.qz)+(Math.abs(p.wx)+Math.abs(p.wz))*.1+(p.c?1:0); } if(e<.004){ P.live=0; for(const p of P) p.qx=p.qz=p.wx=p.wz=0; } } }
  // punkt på käppen, f = 0 vid snön … 1 i toppen: leden viker sig vid marken och skaftet böjs efter
  function polePt(p,f){ const m=Math.hypot(p.qx,p.qz), y=gy(p.x,p.z)+.10; if(m<.002) return [p.x,y+POLEL*f,p.z]; const wh=clamp((p.wx*p.qx+p.wz*p.qz)/m*-.022,-.35,.35), ux=p.qx/m, uz=p.qz/m; let X=0, Y=0; const N=6; for(let i=0;i<N;i++){ const t=(i+.5)/N; if(t>f) break; const a=clamp(m*(.86+.20*t)+wh*t,-1.62,1.62), l=POLEL/N; X+=Math.sin(a)*l; Y+=Math.cos(a)*l; } const px=p.x+ux*X, pz=p.z+uz*X; return [px,Math.max(y+Y,gy(px,pz)+.04),pz]; }
  function drawGate(g,i){
    const C=R.C, a=P(g.a.x,g.a.z), b=P(g.b.x,g.b.z), only=arguments[2];
    if(g.type==='closed'){ if(only==='a'&&!a || only==='b'&&!b) return; } else if(!a||!b) return;
    const col = g.col==='r' ? '#ef4444' : '#2563eb', dark = g.col==='r' ? '#991b1b' : '#1e3a8a', t=now();
    const PO=polesOf(g), poleOf=(wx,wz)=>PO.find(q=>Math.abs(q.x-wx)<.02&&Math.abs(q.z-wz)<.02), bend=0;
    // käppen står lodrätt i världen: i drönarvyn räknas toppen ut i 3D, annars rakt upp i bild
    const up=(p,wx,wz)=>{ const q=DM&&wx!=null?P(wx,wz,1.8):null; return q?[q[0]-p[0],q[1]-p[1]]:[0,-p[2]*1.8]; };
    const pole=(p,bnd,wx,wz)=>{ const pq=poleOf(wx,wz); if(pq&&Math.hypot(pq.qx,pq.qz)>.03){ ctx.strokeStyle=col; ctx.lineWidth=Math.max(2,p[2]*.09); ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(p[0],p[1]); for(let k=1;k<=6;k++){ const w=polePt(pq,k/6), q=P3(w[0],w[1],w[2]); if(q) ctx.lineTo(q[0],q[1]); } ctx.stroke(); return; }
      const v=up(p,wx,wz), h=Math.hypot(v[0],v[1]), pw=Math.max(1,p[2]*.045); ctx.strokeStyle=col; ctx.lineWidth=pw*2; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.quadraticCurveTo(p[0]+v[0]*.5+bnd*h*.3,p[1]+v[1]*.5,p[0]+v[0]*.95+bnd*h*.6,p[1]+v[1]*.95); ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,.6)'; ctx.lineWidth=pw*.6; ctx.beginPath(); ctx.moveTo(p[0]-pw*.4+v[0]*.1,p[1]+v[1]*.1); ctx.lineTo(p[0]-pw*.4+v[0]*.85+bnd*h*.5,p[1]+v[1]*.85); ctx.stroke();
      ctx.fillStyle='rgba(80,110,160,.18)'; ctx.beginPath(); ctx.ellipse(p[0]+p[2]*.4,p[1]+1,p[2]*.35,p[2]*.08,0,0,7); ctx.fill(); };
    if(g.type==='gs'){ // ett stångpar med flagga på var sida om porten
      const wv=Math.sin(t*3+i)*a[2]*.05;
      [[PO[0],PO[1]],[PO[2],PO[3]].sort((q,r)=>q.x-r.x)].forEach(([qa,qb])=>{ const pa0=P(qa.x,qa.z), pb0=P(qb.x,qb.z); if(!pa0||!pb0) return;
        pole(pa0,0,qa.x,qa.z); pole(pb0,0,qb.x,qb.z);
        if(Math.hypot(qa.qx,qa.qz)+Math.hypot(qb.qx,qb.qz)>.05){ const c4=[polePt(qa,.95),polePt(qb,.95),polePt(qb,.5),polePt(qa,.5)].map(w=>P3(w[0],w[1],w[2])); if(c4.every(Boolean)){ ctx.fillStyle=col; ctx.beginPath(); c4.forEach((q,k)=>k?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); ctx.fill(); } return; }
        // flaggan mellan käpparna: i drönarvyn följer den käpparnas riktning, annars som förut
        const va=up(pa0,qa.x,qa.z), vb=up(pb0,qb.x,qb.z), h=Math.hypot(va[0],va[1]), k=-va[1]/(h||1);
        const pa=[pa0[0]+va[0]-0,pa0[1]+va[1]+h,pa0[2]], pb=[pb0[0]+vb[0],pb0[1]+vb[1]+Math.hypot(vb[0],vb[1]),pb0[2]];
        if(DM && h<pa0[2]*.6) return;      // rakt ovanifrån syns flaggan inte
        ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(pa[0],pa[1]-h*.95); ctx.quadraticCurveTo((pa[0]+pb[0])/2,pa[1]-h*.95+wv,pb[0],pb[1]-h*.95); ctx.lineTo(pb[0],pb[1]-h*.5); ctx.quadraticCurveTo((pa[0]+pb[0])/2,pa[1]-h*.5+wv,pa[0],pa[1]-h*.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc((pa[0]+pb[0])/2,pa[1]-h*.72+wv*.5,Math.max(.8,(pb[0]-pa[0])*.22),0,7); ctx.fill();
        ctx.fillStyle=dark; ctx.fillRect(pa[0],pa[1]-h*.52,pb[0]-pa[0],Math.max(.5,h*.02)); });
    } else {
      // slalom: ledade käppar utan flagga; vändstången viker sig vid träff
      const tp=P(g.turn.x,g.turn.z); const away = g.type==='closed' ? (g.aim.x>g.a.x?-1:1) : (g.side||1)*-1;
      if(g.type==='single'){ if(tp) pole(tp, bend*away, g.turn.x, g.turn.z); }
      else if(g.type==='closed'){ if(only==='b') pole(b,0,g.b.x,g.b.z); else pole(a,bend*(g.aim.x>g.a.x?-1:1),g.a.x,g.a.z); }
      else { const tA = Math.abs(g.a.x-g.turn.x)<.01; pole(a,tA?bend*away:0,g.a.x,g.a.z); pole(b,!tA?bend*away:0,g.b.x,g.b.z); }
    }
    if(g.pass===false && only!=='b'){ const q=P(g.aim.x,g.aim.z)||a||b; if(!q) return; ctx.fillStyle='rgba(239,68,68,.9)'; ctx.font=`900 ${Math.max(10,q[2]*.9)}px system-ui`; ctx.textAlign='center'; ctx.fillText('✕',q[0],q[1]-q[2]*.6); }
  }

  // åkaren bakifrån – en sammanhängande figur: skidor → bindning → pjäxor → ben → höft → rygg → armar → stavar → hjälm
  const SUITS={ swe:{base:'#0b2e7a', mid:'#1d4ed8', acc:'#facc15', boot:'#f8fafc', bootAcc:'#1d4ed8', helm:'#facc15', helmAcc:'#1d4ed8', ski:'#f8fafc', skiAcc:'#1d4ed8', glove:'#0f172a', bib:'#ffffff', bibTxt:'#0b2e7a'},
                own:{base:'#0b0f17', mid:'#1f2937', acc:'#93c5fd', boot:'#f8fafc', bootAcc:'#111827', helm:'#2dd4bf', helmAcc:'#0f766e', ski:'#111827', skiAcc:'#a3e635', glove:'#0b0f17', bib:'#7cb8f7', bibTxt:'#0b0f17', vest:true},
                red:{base:'#991b1b', mid:'#dc2626', acc:'#f8fafc', boot:'#111827', bootAcc:'#dc2626', helm:'#f8fafc', helmAcc:'#dc2626', ski:'#111827', skiAcc:'#dc2626', glove:'#111827', bib:'#facc15', bibTxt:'#111827'} };
  // min åkare får den dräkt jag valt; motståndaren får en som skiljer sig
  function suitOf(s){ const mine=lsGet('sl_suit')||'swe', meK=R?R.sk[R.me].k:0; if(s.k===meK) return SUITS[mine]||SUITS.swe; return mine==='red'?SUITS.swe:SUITS.red; }
  /* ---------- åkaren: en ledad 3D-figur ----------
     Lederna räknas ut i meter i åkarens eget system (höger, upp, framåt) och projiceras genom den kamera som gäller,
     så figuren stämmer bakifrån, framifrån, från sidan och uppifrån. Hållningen följer åkningen: kroppen lutar in i
     svängen (inklination), överkroppen hålls upprätt och vänd utför (vinkling), innerbenet böjs mer och innerskidan
     ligger lite före, benen fjädrar med belastningen, stavisättning i kantbytet, blockning av käppen i slalom,
     ihopkrupen fartställning – och i luften över ett krön dras benen upp. */
  const V3={ add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], len:a=>Math.hypot(a[0],a[1],a[2]),
    nrm:a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }, dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t] };
  // tvåledad lem: mellanleden (knä/armbåge) hamnar åt hållet "pref"
  function ik(a,b,l1,l2,pref){ const d=V3.sub(b,a), L=Math.min(V3.len(d),l1+l2-.001)||.001, dn=V3.nrm(d), x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x));
    const pp=V3.nrm(V3.add(pref,dn,-V3.dot(pref,dn))); return V3.add(V3.add(a,dn,x),pp,h); }
  function drawSkier(s){
    const S=suitOf(s), d=R.C.d, t=now(), md = s.done && s.mood ? s.mood : null;
    const E=md?0:clamp(s.lean||0,-1.25,1.25), tk=md?0:(s.tuck||0), air=s.air||0, fl=md?0:clamp((s.flex||0)+Math.min(.5,air*1.2),0,1), slip=clamp(s.slip||0,-.6,.6);
    const dir=Math.sign(E)||1, aE=Math.abs(E), inc=d.panel?dir*Math.min(1.0,Math.atan(aE*1.45)):dir*Math.min(1.1,Math.atan(aE*1.55)), pa=Math.atan(pitchAt(s.z)*Math.cos(s.th));
    // åkarens system i världen: framåt längs skidorna och backens lutning, höger vågrätt, upp vinkelrätt mot snön
    const sT=Math.sin(s.th), cT=Math.cos(s.th), fw=[sT*Math.cos(pa),-Math.sin(pa),cT*Math.cos(pa)], rt=[cT,0,-sT], up=[fw[1]*rt[2]-fw[2]*rt[1], fw[2]*rt[0]-fw[0]*rt[2], fw[0]*rt[1]-fw[1]*rt[0]];
    const sd01=md==='sad'?clamp((s.z-R.C.L)/7,0,1):0, sag=sd01*sd01*(3-2*sd01), shk=sag*Math.sin(t*2.1)*.16;   // deppig: sjunker ihop efter mållinjen och skakar sakta på huvudet
    const hop = md==='cheer' ? Math.abs(Math.sin(t*6.5))*.14 : 0, org=[s.x, gy(s.x,s.z)+air+hop, s.z];
    const Wd=(r,u,f)=>[org[0]+rt[0]*r+up[0]*u+fw[0]*f, org[1]+rt[1]*r+up[1]*u+fw[1]*f, org[2]+rt[2]*r+up[2]*u+fw[2]*f];
    // överkroppen är lugn och vänd utför medan benen och skidorna svänger under den (separation)
    const sep=md?0:clamp(-s.th*.72,-.7,.7)*(1-tk*.6), cS=Math.cos(sep), sS=Math.sin(sep), fwT=[fw[0]*cS+rt[0]*sS,fw[1]*cS+rt[1]*sS,fw[2]*cS+rt[2]*sS], rtT=[rt[0]*cS-fw[0]*sS,rt[1]*cS-fw[1]*sS,rt[2]*cS-fw[2]*sS];
    // i kantbytet är kroppen ihopdragen och låg (benen pendlar under kroppen); mitt i svängen är ytterbenet långt och starkt
    const trans=md?0:(1-Math.min(1,aE/.55))*Math.min(1,s.v/9)*(1-tk);
    const prims=[], PJ=w=>CAP?CAPP:P3(w[0],w[1],w[2]);
    const limb=(a,b,w1,w2,col,stripe)=>{ if(CAP){ CAP.push(['c',a,b,w1/2,w2/2,col]); return; } const pa2=PJ(a), pb=PJ(b); if(!pa2||!pb) return; prims.push({z:(pa2[3]+pb[3])/2, f:()=>{ capsule(pa2[0],pa2[1],pb[0],pb[1],w1*pa2[2],w2*pb[2],col);
      if(stripe){ ctx.strokeStyle=stripe; ctx.lineWidth=Math.max(.6,pa2[2]*.022); ctx.beginPath(); ctx.moveTo(pa2[0],pa2[1]); ctx.lineTo(pb[0],pb[1]); ctx.stroke(); } }}); };
    const line=(a,b,w,col)=>{ if(CAP){ CAP.push(['c',a,b,w/2,w/2,col]); return; } const pa2=PJ(a), pb=PJ(b); if(!pa2||!pb) return; prims.push({z:(pa2[3]+pb[3])/2, f:()=>{ ctx.strokeStyle=col; ctx.lineCap='round'; ctx.lineWidth=Math.max(.7,w*(pa2[2]+pb[2])/2); ctx.beginPath(); ctx.moveTo(pa2[0],pa2[1]); ctx.lineTo(pb[0],pb[1]); ctx.stroke(); }}); };
    const ball=(c,rad,col,after)=>{ if(CAP){ CAP.push(['s',c,rad,col]); return CAPP; } const p=PJ(c); if(!p) return; prims.push({z:p[3]-(after||0), f:()=>{ ctx.fillStyle=col; ctx.beginPath(); ctx.arc(p[0],p[1],Math.max(.6,rad*p[2]),0,7); ctx.fill(); }}); return p; };
    // skugga på snön (lossnar från åkaren i luften)
    if(!CAP){ const g0=PJ([s.x,gy(s.x,s.z)+.02,s.z]); if(g0){ const pts=[]; for(let i=0;i<16;i++){ const a=i/16*Math.PI*2, r=Math.cos(a)*.3+(R.wx.kind==='sun'?.16:0)+Math.sin(inc)*.3, f=Math.sin(a)*.72-.05, x=s.x+rt[0]*r+fw[0]*f, z=s.z+rt[2]*r+fw[2]*f, q=PJ([x,gy(x,z)+.02,z]); if(q) pts.push(q); }
        if(pts.length>8){ ctx.fillStyle=WEATHER.shadow(R.wx,.2/(1+air*1.5)); ctx.beginPath(); pts.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath(); ctx.fill(); } } }
    // fötter: bredare ställning i lutning, innerskidan lite före; i luften dras fötterna upp
    const stance=.3+Math.abs(E)*(d.panel?.16:.1)+tk*.06+(d.panel?.04:0), lead=.13*Math.abs(E), tuckA=air>0?Math.min(.18,air*.5):0;
    const feet=[-1,1].map(sd=>{ const inner=sd===dir&&Math.abs(E)>.05; return {sd, inner, r:sd*stance/2-Math.sin(inc)*.06, u:tuckA+(inner?Math.abs(E)*.03:0), f:(inner?lead:-lead)*.5}; });
    // höft, överkropp, axlar och huvud
    const leg=1.06*(1-.34*tk-.13*fl-(d.panel?.2:.26)*trans-(d.panel?.04:.11))-sag*.1, hipR=Math.sin(inc)*leg*.98, hipU=Math.cos(inc)*leg+tuckA*.6, hipF=-.1-tk*.12-fl*.05-(d.panel?.05:.08)*trans;
    const hip=Wd(hipR,hipU,hipF);
    const tf=md==='cheer'?.05:md==='sad'?.3+sag*.42:.4+tk*.78+fl*.12+trans*(d.panel?.22:.3)+(d.panel?.08:.2), ang=inc*(d.panel?.27:.3), tl=.52;
    const sh=Wd(hipR+Math.sin(ang)*tl*.9, hipU+Math.cos(ang)*Math.cos(tf)*tl, hipF+Math.sin(tf)*tl);
    const hd=md==='sad'?V3.add(V3.add(sh,up,.2-sag*.09),fw,.05+sag*.13):V3.add(sh, V3.nrm(V3.sub(Wd(hipR+Math.sin(ang)*(tl+.3), hipU+Math.cos(ang)*Math.cos(tf*.55)*(tl+.3), hipF+Math.sin(tf*.75)*(tl+.3)),sh)), .2);
    // skidor och pjäxor
    const skiL=d.ski, edge=inc*1.12;
    const JF=[], JA=[]; feet.forEach(f=>{ const base=Wd(f.r,f.u,f.f), lat=V3.add(V3.add([0,0,0],rt,Math.cos(edge)),up,-Math.sin(edge)), fwS=fw;   // skidans tväraxel kantad
      const c0=V3.add(base,up,Math.abs(Math.sin(edge))*.045+.012), tail=V3.add(c0,fwS,-skiL*.46), nose=V3.add(c0,fwS,skiL*.5), tip=V3.add(V3.add(c0,fwS,skiL*.56),up,.05);
      f.an=V3.add(V3.add(c0,up,.27),rt,Math.sin(inc)*.2);
      if(CAP){ f.c=c0; f.lat=lat; return; }
      const q=[V3.add(tail,lat,-.048),V3.add(tail,lat,.048),V3.add(nose,lat,.048),tip,V3.add(nose,lat,-.048)].map(PJ); if(q.some(v=>!v)) return;
      const pz=q.reduce((m,v)=>m+v[3],0)/5;
      prims.push({z:pz+.06, f:()=>{ ctx.fillStyle='#0f172a'; ctx.beginPath(); q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]+Math.max(.8,v[2]*.018)):ctx.moveTo(v[0],v[1]+Math.max(.8,v[2]*.018))); ctx.closePath(); ctx.fill();
        ctx.fillStyle=S.ski; ctx.beginPath(); q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1])); ctx.closePath(); ctx.fill();
        const m0=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2], m1=[(q[2][0]+q[4][0])/2,(q[2][1]+q[4][1])/2]; ctx.strokeStyle=S.skiAcc; ctx.lineWidth=Math.max(.6,q[0][2]*.03); ctx.beginPath(); ctx.moveTo(m0[0],m0[1]); ctx.lineTo(m1[0],m1[1]); ctx.stroke(); }});
      const an=f.an, toe=V3.add(c0,fwS,.13), heel=V3.add(c0,fwS,-.1);
      limb(V3.add(heel,up,.05),V3.add(toe,up,.05),.11,.1,'#1f2937'); limb(V3.add(c0,up,.06),an,.115,.105,S.boot); line(V3.mix(c0,an,.55),V3.mix(V3.add(toe,up,.05),an,.5),.03,S.bootAcc); });
    // ben: innerbenet böjs mer, knäna pekar framåt och in i svängen
    const rtH=V3.nrm(V3.add(rt,rtT)); feet.forEach(f=>{ const hj=V3.add(hip,rtH,f.sd*.1), kn=ik(hj,f.an,.45,.44,V3.add(V3.add(fw,rt,dir*aE*.95-f.sd*.12*(1-tk)+f.sd*tk*.25),up,.1)); if(CAP){ JF.push({sd:f.sd,hj,kn,an:f.an,c:f.c,lat:f.lat,fw}); return; }
      limb(f.an,kn,.105,.125,S.base,S.acc); limb(kn,hj,.13,.165,S.base,S.acc); if(!d.panel) limb(V3.mix(f.an,kn,.12),V3.mix(f.an,kn,.82),.125,.135,'#e2e8f0'); });
    // bål
    limb(hip,V3.mix(hip,sh,.55),.33,.36,S.base); limb(V3.mix(hip,sh,.45),sh,.36,.38,S.vest?S.bib:S.mid);
    ball(hip,.17,S.base); if(CAP&&!S.vest) CAP.push(['c',V3.mix(hip,sh,.4),V3.mix(hip,sh,.82),.19,.2,S.bib]);
    { const pm=PJ(V3.mix(hip,sh,.6)), ph=PJ(hip), ps=PJ(sh); if(pm&&ph&&ps){ const hgt=Math.hypot(ps[0]-ph[0],ps[1]-ph[1]); if(hgt>16) prims.push({z:pm[3]-.3, f:()=>{ const w=pm[2]*.2, h=hgt*.42;
        ctx.save(); ctx.translate(pm[0],pm[1]); ctx.rotate(Math.atan2(ps[0]-ph[0],-(ps[1]-ph[1]))); ctx.fillStyle=S.vest?'#e0f2fe':S.bib; ctx.beginPath(); ctx.roundRect(-w,-h/2,w*2,h,w*.25); ctx.fill();
        ctx.fillStyle=S.bibTxt; ctx.font=`900 ${Math.max(7,h*.7)}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(String(s.k+1),0,h*.04); ctx.restore(); }}); } }
    // armar och stavar
    [-1,1].forEach(sd=>{ const sj=V3.add(V3.add(sh,rtT,sd*.2),up,-.04); let hr,hu,hf,tip, inner=sd===dir, blk=0;
      const loc=(r,u,f)=>V3.add(V3.add(V3.add(sh,rtT,r),up,u),fwT,f);
      if(md==='cheer'){ const w=Math.sin(t*9+sd)*.05; hr=sd*.34+w; hu=.5; hf=.05; tip=loc(hr+sd*.35,hu+1.05,-.1); }
      else if(md==='sad'){ hr=sd*.26; hu=-.52; hf=.02; tip=loc(hr+sd*.08,hu-.5,-.6); }
      else if(tk>.5){ hr=sd*.1; hu=-.02-tk*.08; hf=.4; tip=loc(sd*.26,.12,-.75); }
      else { const plant=inner?s.plant:0, sw=Math.sin(t*2.2+sd)*.015; blk=!inner&&!d.panel&&aE>.12?(s.block||0):0;
        if(d.panel){ // storslalom (efter träningsfilm): båda händerna fram; innerhanden lågt och fram mot snön, ytterhanden fram i midjehöjd,
                     // i kantbytet breda händer framför kroppen
          const ap=Math.min(1,aE/.9);
          hr=sd*(.36+trans*.1+aE*.06)+sw; hu=inner?-.12-ap*.3:-.1+ap*.04; hf=(inner?.34:.44)+plant*.06+trans*.05; }
        else { // slalom (efter film från världscupen): mitt i svängen går innerhanden ned mot snön och ytterhanden hålls fram;
               // i kantbytet är händerna breda och framför kroppen
          const ap=Math.min(1,aE/.9);
          hr=sd*(.32+trans*.12+(inner?ap*.08:0))+sw; hu=inner?-.08-ap*.36:-.02+ap*.04; hf=(inner?.36:.5)+plant*.08+trans*.04; }
        // blockning: ytterhanden slås fram tvärs över kroppen och fäller käppen med stavskyddet
        if(blk>0){ const b2=Math.min(1,blk*1.3); hr=lerp(hr,-sd*.04,b2); hu=lerp(hu,.02,b2); hf=lerp(hf,.5,b2); }
        tip=null; }
      const hand=loc(hr,hu,hf); if(!tip){ const pl=inner?s.plant:0;
        // stavarna: i slalom och storslalom hålls de bakåt och utåt nästan vågrätt (som i filmen), utom vid stavisättning och blockning
        const slBack=pl<=0&&blk<=.2, back=V3.add(V3.add(V3.add(hand,fwT,d.panel?-1.02:-.95),rtT,sd*(d.panel?.32:.42)),up,(d.panel?-.34:-.42)-(inner?Math.min(1,aE)*.25:0));
        const base=blk>.2?V3.add(V3.add(V3.add(hand,fwT,-.7),rtT,sd*.6),up,.05):slBack?back:Wd(hipR+hr*.9+sd*.12, .03, pl>0?.6:-.55); const dl=V3.len(V3.sub(base,hand)); tip=dl>1.2?V3.add(hand,V3.nrm(V3.sub(base,hand)),1.2):base; }
      const el=ik(sj,hand,.3,.27,[rt[0]*sd*.7-fw[0]*.5-up[0]*.6, rt[1]*sd*.7-fw[1]*.5-up[1]*.6, rt[2]*sd*.7-fw[2]*.5-up[2]*.6]);
      if(CAP){ JA.push({sd,sj,el,hand,tip}); return; }
      line(hand,tip,.022,'#cbd5e1'); ball(V3.mix(tip,hand,.08),.04,'#334155');
      limb(sj,el,.115,.1,S.base,S.acc); limb(el,hand,.1,.085,S.mid); ball(hand,.055,S.glove,.02); if(!d.panel) ball(V3.add(hand,fwT,.045),.048,'#e2e8f0',.03); });
    ball(sh,.17,S.vest?S.bib:S.mid);
    // nacke, hjälm, glasögon
    limb(sh,hd,.11,.1,S.base);
    if(CAP){ CAP.J={hip,sh,head:hd,fw:V3.nrm(V3.add(V3.add([0,0,0],fwT,Math.cos(tf)),up,-Math.sin(tf))),rt:rtT,rtH,hf:V3.nrm(V3.add(V3.add(V3.add([0,0,0],fwT,1),rtT,shk),up,md==='sad'?-.12-sag*1.5:-.12-tk*.05)),up,feet:JF,arms:JA}; CAP.S=S; CAP.flex=aE*(1-trans); return; }
    { const p=PJ(hd), pf=PJ(V3.add(hd,V3.nrm(md==='sad'?V3.add(V3.add(V3.add([0,0,0],fwT,1),rtT,shk),up,-.12-sag*1.5):V3.add(V3.add([0,0,0],fwT,Math.cos(tf*.5)),up,-Math.sin(tf*.5)*.6)),.13)); if(p&&pf) prims.push({z:p[3]-.12, f:()=>{ const r=Math.max(1.5,.128*p[2]);
        ctx.fillStyle=S.helm; ctx.beginPath(); ctx.arc(p[0],p[1],r,0,7); ctx.fill();
        const fx=pf[0]-p[0], fy=pf[1]-p[1], fl2=Math.hypot(fx,fy)/(.13*p[2]+1e-6), toward=pf[3]<p[3], a=Math.atan2(fy,fx);
        ctx.save(); ctx.translate(p[0],p[1]); ctx.rotate(a); ctx.beginPath(); ctx.arc(0,0,r,0,7); ctx.clip();
        ctx.fillStyle=S.helmAcc; ctx.fillRect(-r,-r*.16,r*2,r*.32);                                        // rand över hjässan
        if(toward){ const gg=ctx.createLinearGradient(0,-r*.7,0,r*.7); gg.addColorStop(0,'#f97316'); gg.addColorStop(.5,'#facc15'); gg.addColorStop(1,'#a855f7'); const o=fl2*r*.55;
          ctx.fillStyle='#111827'; ctx.beginPath(); ctx.ellipse(o,0,r*.5*(1.05-fl2*.5)+r*.12,r*.78,0,0,7); ctx.fill(); ctx.fillStyle=gg; ctx.beginPath(); ctx.ellipse(o,0,r*.42*(1.05-fl2*.5)+r*.06,r*.66,0,0,7); ctx.fill(); }
        else { ctx.fillStyle='#111827'; ctx.fillRect(-r*.2+fl2*r*.3,-r,r*.3,r*2); }                         // glasögonbandet bakifrån
        ctx.restore(); ctx.fillStyle='rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(p[0]-r*.35,p[1]-r*.45,r*.3,r*.2,-.5,0,7); ctx.fill(); }}); }
    prims.sort((a,b)=>b.z-a.z); for(const q of prims) q.f();
  }
  /* ---------- 3D-grafik: samma åk, ritat med grafikkortet (slalomgl.js); enkel grafik som reserv ---------- */
  let GLON=lsGet('sl_gl')!=='0', glcv=null, GLW=null, CAP=null, GLDYN=[]; const CAPP=[0,0,1,1], GC={x:0,y:0,ly:0,init:0};
  function glFree(){ if(!glcv) return; try{ SLGL.dispose(); }catch(e){} glcv.remove(); glcv=null; GLW=null; }   // grafikminnet tillbaka när man lämnar slalom
  setInterval(()=>{ if(glcv && (!G||G.kind!=='slalom'||view!=='game')) glFree(); }, 1000);
  const glActive=()=>GLON && typeof SLGL!=='undefined' && !!glcv && SLGL.ok();
  const glLabel=()=>GLON?'🖼️ Enkel grafik':'✨ 3D-grafik';
  function glSync(explicit){ if(!glcv) return; if(GLON && (typeof SLGL==='undefined' || !SLGL.init(glcv))){ GLON=false; if(explicit){ lsSet('sl_gl','0'); try{ toast('3D-grafiken går inte att starta på den här enheten'); }catch(e){} } }
    glcv.style.display=GLON?'block':'none'; const b=document.querySelector('.sl-glb'); if(b) b.textContent=glLabel(); }
  const JK3=[[.80,.10,.22],[.12,.30,.78],[.88,.52,.04],[.08,.50,.24],[.40,.20,.76],[.03,.46,.58],[.86,.34,.07],[.74,.13,.38],[.92,.92,.94],[.16,.17,.22]];
  let GLWX='', GA=null, GP=null, GTR=null, GLT={}, GLAMPS=[], GSMOKE=[], GLIFT=null, GROLL=0, GSTAT=null;
  // textbilden: nummerlappar, banderoller, målportal
  function glAtlas(){ const key=T.M.vid+'|'+R.sk.map(s=>s.k+(lsGet('sl_suit')||'')).join(); if(GA&&GA.key===key) return GA; const A=GFXKIT.atlas(1024); A.key=key; A.bib={}; for(const s of R.sk){ const S=suitOf(s); A.bib[s.k]=A.put('bib'+s.k,240,260,(g,w,h)=>GFXKIT.bib(g,w,h,s.k+1,S.bib,S.bibTxt,S.mid)); }
    A.ban=T.M.p.banner.map((t,i)=>A.put('ban'+i,500,92,(g,w,h)=>GFXKIT.board(g,w,h,t.replace('🐬','').trim(),['#f8fafc','#0b2e7a','#f8fafc','#b91c1c'][i%4],['#0b2e7a','#ffffff','#b91c1c','#ffffff'][i%4],['#1d4ed8','#facc15','#0b2e7a','#f8fafc'][i%4])));
    A.fin=A.put('fin',1000,120,(g,w,h)=>GFXKIT.board(g,w,h,T.M.p.fin,'#b91c1c','#ffffff','#7f1212')); A.start=A.put('start',500,92,(g,w,h)=>GFXKIT.board(g,w,h,'START','#0b2e7a','#ffffff','#facc15')); A.sign=A.put('sign',500,92,(g,w,h)=>GFXKIT.board(g,w,h,T.M.vid==='bj'?'BJÖRNIDET':'MÅLARENAN','#3b2415','#f7e7c4')); return GA=A; }
  function glModels(){ const M=SLGL.MODELS; for(let v=0;v<3;v++) for(let l=0;l<3;l++) SLGL.model('sp'+v+l,B=>M.spruce(B,l,true,v)); for(let v=0;v<2;v++) for(let l=0;l<3;l++){ SLGL.model('pi'+v+l,B=>M.pine(B,l,true,v)); SLGL.model('bi'+v+l,B=>M.birch(B,l,8,v)); }
    for(let p=0;p<3;p++) for(let l=0;l<2;l++) SLGL.model('fan'+p+l,B=>M.fan(B,p,l)); }
  function glBuild(){ const tb=performance.now();
    SLGL.clear(); GLW=R.C; GLWX=R.wx.kind; GC.init=0; GLDYN=[]; GLAMPS=[]; GSMOKE=[]; GLIFT=[]; const M=T.M, z0=T.z0, H0=T.H0, dusk=R.wx.kind==='dusk', Bd=SLGL.Builder; glModels(); const A=glAtlas(); SLGL.atlas(A.c); GP=GFXKIT.parts(420); GTR={};
    // pisten och terrängen närmast: tätt rutnät som följer backens mittlinje, med upplogad kant
    const OUT=[.7,1.6,3,5,8,12,17,24,33,45,60,80,110,145,185,235,300], IN=[-1,-.86,-.7,-.5,-.25,0,.25,.5,.7,.86,1], NO=OUT.length, NX=NO*2+IN.length, ZA=-120, DZ=2.5, NZ=Math.floor((T.N-1-ZA)/DZ)+1;
    const offs=(i,hw)=> i<NO ? -hw-OUT[NO-1-i] : i<NO+IN.length ? IN[i-NO]*hw : hw+OUT[i-NO-IN.length], nz2=(x,z)=>Math.sin(x*.31+z*.17)*Math.sin(z*.23-x*.11);
    const tint=(o,x,zw,k)=>{  if(M.isLake(x,zw)){ o.r=.86; o.g=.90; o.b=.95; } else { const f=M.forest(x,zw)*(k>.3?.80+.40*TERR.noise(x/70+5,zw/70):1); o.r=.95-k*.72*f; o.g=.96-k*.62*f; o.b=.985-k*.68*f; } o.m=2; };
    SLGL.addGrid(NX,NZ,(i,j,o)=>{ const z=ZA+j*DZ, m=mid(z), hw=halfAt(z), dx=offs(i,hw), x=m+dx, e=Math.abs(dx)-hw; o.x=x; o.z=z; o.y=gy(x,z)+(e>.2&&e<40?(e<2.2?.30+nz2(x,z)*.12:.16+nz2(x,z)*.22):0);
      if(e<=.01){ o.r=.965; o.g=.972; o.b=.985; o.m=1; } else tint(o,x,z+z0,.25*clamp((e-30)/80,0,1)+.75*clamp((e-90)/170,0,1)); },null,{band:20});
    // fjället runt omkring: glest rutnät över hela berget, och ett ännu glesare ända bort till horisonten
    const FS=60, X0=Math.round(mid(T.Lr/2)/FS)*FS-3000, ZW=-1800, FNX=101, FNZ=Math.ceil((T.N+5400)/FS)+1, X1=X0+(FNX-1)*FS, Z1=ZW+(FNZ-1)*FS;
    const inNear=(x,z)=> z>ZA+FS && z<T.N-1-FS && Math.abs(x-mid(z))<halfAt(z)+300-FS*1.2;
    SLGL.addGrid(FNX,FNZ,(i,j,o)=>{ const x=X0+i*FS, z=ZW+j*FS; o.x=x; o.z=z; o.y=M.H(x,z+z0)-H0-(inNear(x,z)?7:0); tint(o,x,z+z0,1); },
      (i,j)=>{ const x=X0+i*FS, z=ZW+j*FS; return inNear(x,z)&&inNear(x+FS,z)&&inNear(x,z+FS)&&inNear(x+FS,z+FS); },{band:16});
    const VS=360, VX=-50*VS, VZ=-16*VS, VNX=101, VNZ=82, inFar=(x,z)=>x>X0+VS*.2&&x<X1-VS*.2&&z>ZW+VS*.2&&z<Z1-VS*.2;
    SLGL.addGrid(VNX,VNZ,(i,j,o)=>{ const x=VX+i*VS, z=VZ+j*VS; o.x=x; o.z=z; o.y=M.H(x,z+z0)-H0-(inFar(x,z)?45:0); tint(o,x,z+z0,1); },
      (i,j)=>{ const x=VX+i*VS, z=VZ+j*VS; return inFar(x,z)&&inFar(x+VS,z)&&inFar(x,z+VS)&&inFar(x+VS,z+VS); },{band:12});
    // allt som står i och kring backen
    const B=new Bd(90000), B2=new Bd(6000), rr=rng(991), I={}, put=(k,x,y,z,s,ry,c)=>{ (I[k]||(I[k]=[])).push(x,y,z,s,ry==null?rr()*6.283:ry,c?c[0]:1,c?c[1]:1,c?c[2]:1); };
    const sDM=DM, sA=DZA, sB=DZB; let objs=[]; DM=true; DZA=-6; DZB=T.N-2; try{ objs=collect(R.C,meSk()); } finally { DM=sDM; DZA=sA; DZB=sB; }
    const tone=()=>{ const v=.82+rr()*.36; return [v*(.94+rr()*.1),v,v*(.92+rr()*.12)]; };
    const tree=(x,z,s,k)=>{ const y=gy(x,z)-.1; if(k==='pine') put('pi'+(rr()<.5?0:1),x,y,z,s*.95,null,tone()); else if(k==='birch') put('bi'+(rr()<.5?0:1),x,y,z,s*.92,null,[1,1,1]); else put('sp'+Math.floor(rr()*3),x,y,z,s*(.92+rr()*.2),null,tone()); };
    const fan=(x,y,z,v,face)=>put('fan'+(v%7===3?2:v%3===1?1:0),x,y,z,.93+((v*37)%10)*.015,face,JK3[v%JK3.length].map((c,i,a)=>(c*.75+(a[0]+a[1]+a[2])/3*.25)*.9));
    for(const o of objs){
      if(o.t==='tree') tree(o.x,o.z,o.s*1.08,o.k==='pine'?'pine':o.k==='asp'||o.v===2?'birch':'');
      else if(o.t==='fan') fan(o.x,gy(o.x,o.z),o.z,o.v,(o.x<mid(o.z)?1.3:-1.3)+(rr()-.5)*.7+Math.PI*(rr()<.0?1:0));
      else if(o.t==='fence'){ const z2=o.z+5, x2=mid(z2)+o.sd*(halfAt(z2)+1.2), y1=gy(o.x,o.z), y2=gy(x2,z2); for(let k=0;k<2;k++){ const f0=k/2, f1=(k+1)/2, X=f=>o.x+(x2-o.x)*f, Z=f=>o.z+5*f, Y=f=>gy(X(f),Z(f)), n=[-o.sd,0,0]; B.wall([X(f0),Y(f0)+.05,Z(f0)],[X(f1),Y(f1)+.05,Z(f1)],[X(f1),Y(f1)+1.75,Z(f1)],[X(f0),Y(f0)+1.75,Z(f0)],n,[.86,.12,.10],24); B.wall([X(f0),Y(f0)+1.72,Z(f0)],[X(f1),Y(f1)+1.72,Z(f1)],[X(f1),Y(f1)+1.80,Z(f1)],[X(f0),Y(f0)+1.80,Z(f0)],n,[.75,.08,.08],4); } B.cone([o.x,y1-.3,o.z],[o.x+o.sd*.12,y1+1.95,o.z],.028,.022,[.95,.72,.10],19,6); void y2; }
      else if(o.t==='banner'){ GLDYN.push({...o,uv:A.ban[Math.abs(Math.round(o.z/45)+(o.sd>0?1:0))%A.ban.length]}); }
      else if(o.t==='lift'){ GLIFT.push(o); const y=gy(o.x,o.z), yn=gy(o.x2,o.z2), L=Math.hypot(o.x2-o.x,o.z2-o.z), ux=(o.x2-o.x)/L, uz=(o.z2-o.z)/L, S=(u,v,h)=>[o.x+ux*u-uz*v,y+h,o.z+uz*u+ux*v], w=o.stol?2.1:1.3;   // u längs linan, v tvärs
        if(!o.fri){ B.cone([o.x,y-.5,o.z],[o.x,y+9.6,o.z],o.stol?.34:.26,o.stol?.24:.17,[.42,.47,.54],0,10); B.box(o.x-.7,o.x+.7,y-.4,y+.35,o.z-.7,o.z+.7,[.6,.6,.62],0); B.capsule(S(0,-w-.3,9.55),S(0,w+.3,9.55),.15,.15,[.42,.47,.54],0,6); B.capsule(S(0,-w-.4,9.78),S(0,w+.4,9.78),.13,.13,[.95,.97,1],2,6); }
        for(const v of [-w,w]){ if(!o.fri) for(let q=-2;q<=2;q++) B.cone(S(q*.22,v-.05,9.25),S(q*.22,v+.05,9.25),.10,.10,[.1,.1,.12],0,8); const n=6; let p=null; for(let q=0;q<=n;q++){ const f=q/n, c=[o.x+(o.x2-o.x)*f-uz*v,y+9.35+(yn-y)*f-Math.sin(f*Math.PI)*.75,o.z+(o.z2-o.z)*f+ux*v]; if(p) B.cone(p,c,.022,.022,[.10,.11,.13],0,4); p=c; } }
        if(o.bas){ const h=[o.x-ux*7,o.z-uz*7]; GFXKIT.house(B,{x:h[0],y:gy(h[0],h[1])+.1,z:h[1],w:o.stol?9:5,d:o.stol?12:6,h:o.stol?5.2:3.4,ry:Math.atan2(-ux,-uz),col:'#475569',snow:1,night:dusk}); } }
      else if(o.t==='finish'){ GLDYN.push({t:'flags', z:o.z+6}); const m=mid(o.z), hw=Math.min(halfAt(o.z),17), x1=m-hw, x2=m+hw, y1=gy(x1,o.z), y2=gy(x2,o.z), yt=Math.max(y1,y2)+4.6; for(const [x,y] of [[x1,y1],[x2,y2]]){ B.capsule([x,y-.4,o.z],[x,yt+.6,o.z],.62,.55,[.80,.09,.10],4,14); B.cone([x,y+.8,o.z],[x,y+1.5,o.z],.63,.62,[.95,.95,.96],4,14); }   // uppblåst målbåge
        B.capsule([x1,yt+.6,o.z],[x2,yt+.6,o.z],.55,.55,[.80,.09,.10],4,14); const f=A.fin; for(const s of [-1,1]) B.card([x1+1.4,yt+1.0,o.z+s*.62],[x2-1.4,yt+1.0,o.z+s*.62],[x2-1.4,yt-.55,o.z+s*.62],[x1+1.4,yt-.55,o.z+s*.62],[0,0,s],s<0?f[0]:f[2],f[1],s<0?f[2]:f[0],f[3],0,22);
        for(let k=0;k<26;k++){ const X=m-hw+.7+k*(2*hw-1.4)/26, X2=X+(2*hw-1.4)/26; B2.quad([X,gy(X,o.z-.25)+.02,o.z-.25],[X2,gy(X2,o.z-.25)+.02,o.z-.25],[X2,gy(X2,o.z+.25)+.02,o.z+.25],[X,gy(X,o.z+.25)+.02,o.z+.25],[.86,.05,.08],3); }
        // publik i båge runt målområdet
        for(let r=0;r<5;r++) for(let k=0;k<70;k++){ const a=(k/69-.5)*2.5, rad=halfAt(o.z)*.92+16+r*1.15, x=m+Math.sin(a)*rad, z=o.z+22+Math.cos(a)*rad*.55; if(z>T.N-3||rr()<.12) continue; fan(x+rr()*.4,gy(x,z)+r*.32,z+rr()*.4,Math.floor(rr()*60),Math.PI+a*.8); } }
      else if(o.t==='house'){ const {x,z,w,dp,h}=o, y0=Math.min(gy(x-w/2,z-dp/2),gy(x+w/2,z-dp/2),gy(x-w/2,z+dp/2),gy(x+w/2,z+dp/2)); GFXKIT.house(B,{x,y:y0+.1,z,w,d:dp,h:h+.6,ry:o.ry||0,col:o.col||'#8f2a1e',snow:1,night:dusk,mat:15}); GSMOKE.push([x+w*.175,y0+h*1.6+2.2,z]);
        if(o.tower){ GFXKIT.house(B,{x:x-w/2-2.4,y:y0+.1,z,w:4,d:4,h:h+6.4,roof:2.4,col:'#8f2a1e',snow:1,night:dusk,chim:0,door:0}); const f=A.sign; B.card([x-3.4,y0+h+1.9,z-dp/2-.75],[x+3.4,y0+h+1.9,z-dp/2-.75],[x+3.4,y0+h+.65,z-dp/2-.75],[x-3.4,y0+h+.65,z-dp/2-.75],[0,0,-1],f[0],f[1],f[2],f[3],dusk?.5:0,22); } }
    }
    // djup skog bortom backen, på berget runt omkring
    for(let z=-110;z<T.N+620;z+=7.5) for(const sd of [-1,1]) for(let d=18;d<520;d+=d<90?9:d<220?15:24){ const zz=z+rr()*7, hw=z<T.N-1?halfAt(Math.max(0,zz)):40, m=mid(clamp(zz,0,T.N-1)), x=m+sd*(hw+d+rr()*d*.12+rr()*6), zw=zz+z0, f=M.forest(x,zw); if(rr()>f*1.05) continue; const near=zz>-115&&zz<T.N-3&&d<285, y=near?gy(x,zz):M.H(x,zw)-H0; if(M.isLake(x,zw)) continue; const s=(.85+rr()*.65)*(d>220?1.2:1), u=rr(), kd=u<.10?'bi':u<.24?'pi':'sp'; put(d>70||!near?'F'+kd:kd+Math.floor(rr()*(kd==='sp'?3:2)),x,y-.15,zz,s,null,tone()); }
    // starthus bakom starten (syns från drönaren och i repriserna)
    { const f=A.start, ry=dirAt(1), cd=Math.cos(ry), sd=Math.sin(ry), S=(u,v)=>[mid(0)+u*cd+v*sd, -u*sd+v*cd], [mx,mz]=S(0,-13), y=gy(mx,mz), [hx,hz]=S(0,-19), C=(u,v,h)=>{ const q=S(u,v); return [q[0],y+h,q[1]]; };      // vridet dit banan går
      for(const u of [-4,4]){ const [x,z]=S(u,-13); B.box(x-.12,x+.12,y-.9,y+4.2,z-.12,z+.12,[.36,.25,.17],15); } GFXKIT.house(B,{x:hx,y:gy(hx,hz)+.1,z:hz,w:8.6,d:4.2,h:3.1,roof:1.5,ry,col:'#3b4a63',snow:1,night:dusk,door:1,chim:0});
      for(const s of [-1,1]) B.card(C(-4,-13+s*.14,4.3),C(4,-13+s*.14,4.3),C(4,-13+s*.14,3.3),C(-4,-13+s*.14,3.3),[sd*s,0,cd*s],s<0?f[0]:f[2],f[1],s<0?f[2]:f[0],f[3],0,22); }
    // skogen på berget mitt emot, i glesare steg
    { const a=[]; for(let z=T.N+620;z<T.N+3300;z+=26+(z-T.N)*.012) for(let x=-1500;x<1500;x+=24+(z-T.N)*.012){ const X=x+rr()*22, Z=z+rr()*22, f=M.forest(X,Z+z0); if(rr()>f*.95||M.isLake(X,Z+z0)) continue; const v=.40+rr()*.22; a.push(X,M.H(X,Z+z0)-H0-1,Z,1.3+rr()*.8,rr()*6.28,v*.92,v*1.04,v); } SLGL.addInst(['sp02'],[],a,{split:260,splitX:500}); }
    /* ---------- detaljer ---------- */
    R.C.gates.forEach((gs,lane)=>{ if(gs.length<2) return;
      // spår efter tidigare åkare: varje åkare har sin egen linje, lite närmare eller längre från käpparna men alltid på rätt sida
      const DB=GLT.db=lane?GLT.db:new Bd(20000), v=(x,z,h,a,b,c)=>DB.v(x,gy(x,z)+h,z,0,1,0,[a,b,c],25);
      for(let q=0;q<13;q++){ const a=.30+rr()*.35, pts=linePts(apexes(R.C,lane,()=>{ const u=rr(); return u*u; }),0,R.C.L+10,.8); for(const f of [-.16,.16]){ let l=null; for(const [px,pz,m] of pts){ const k=1/Math.hypot(m,1), nx=k, nz=-m*k, c=[px+nx*f,pz+nz*f,nx*.05,nz*.05]; if(l){ DB.need(6); const e=(p,s)=>v(p[0]+p[2]*s,p[1]+p[3]*s,.012,s,a,0); e(l,-1); e(l,1); e(c,1); e(l,-1); e(c,1); e(c,-1); } l=c; } } }
      // blå färg: mjuka bågar genom svängarna
      for(const d of lineCache(R.C)[lane].dye){ let l=null; for(const c of d.q){ if(l){ DB.need(6); const e=(p,s)=>v(p.x+p.nx*1.5*s,p.z+p.nz*1.5*s,.02,s,.95*(1-Math.pow(p.e,3)*.85),2); e(l,-1); e(l,1); e(c,1); e(l,-1); e(c,1); e(c,-1); } l=c; } }
      gs.forEach((g,i)=>{ if(!g.aim) return; const side=(i%2?1:-1), zz=g.aim.z, ex=mid(zz)+side*(halfAt(zz)+3.2)+(lane?2:-2)*0; if(i%7===3) put('fan0',ex,gy(ex,zz),zz,1,side>0?-1.5:1.5,[.96,.36,.06]); else if(i%11===6) put('fan1',ex,gy(ex,zz),zz+1.5,1,side>0?-1.5:1.5,[.12,.17,.32]); }); });
    GSTAT=SLGL.mesh(GLT.db);
    for(const o of GLDYN) if(o.t==='flags'){ const m=mid(o.z), hw=Math.min(halfAt(o.z),17); o.poles=[]; for(const k of [-2.5,-1.5,1.5,2.5]){ const x=m+Math.sign(k)*(hw+4)+k*1.6, y=gy(x,o.z); B.cone([x,y-.3,o.z],[x,y+7.4,o.z],.055,.035,[.85,.87,.9],7,8); B.sphere([x,y+7.45,o.z],.075,[.95,.75,.2],7,8,5); o.poles.push([x,y+7.3,o.z]); } }
    // kvällsåkning: strålkastare längs backen
    if(R.wx.lamps) for(let z=8,n=0;z<T.N-4;z+=34,n++){ const sd=n%2?1:-1, hw=halfAt(z), lx=mid(z)+sd*(hw+3.5), ly=gy(lx,z); B.cone([lx,ly-.3,z],[lx,ly+11,z],.13,.09,[.32,.35,.4],0,8); B.cone([lx,ly+10.9,z],[lx-sd*1.1,ly+11.1,z],.05,.05,[.32,.35,.4],0,5); for(const q of [-.32,.32]) B.box(lx-sd*1.1-.3,lx-sd*1.1+.3,ly+10.75,ly+11.05,z+q-.24,z+q+.24,[1.5,1.38,1.12],8); GLAMPS.push([lx-sd*3,ly+10.8,z,2.6]); }
    // resten av byn: enkla hus där de står på riktigt, och kyrkan i Åre
    { const Q=new Bd(9000), hut=(x,z,w,d,h,rf,ry,c)=>{ const y=M.H(x,z+z0)-H0-1.2, cr=Math.cos(ry), sr=Math.sin(ry), P=(a,b,e)=>[x+a*cr+e*sr,y+b,z-a*sr+e*cr], n=(a,b,e)=>[a*cr+e*sr,b,-a*sr+e*cr], sn=[.95,.97,1]; w/=2; d/=2;
        for(const e of [-1,1]){ Q.wall(P(-w,0,e*d),P(w,0,e*d),P(w,h,e*d),P(-w,h,e*d),n(0,0,e),c,15); Q.wall(P(e*w,0,-d),P(e*w,0,d),P(e*w,h,d),P(e*w,h,-d),n(e,0,0),c,15); const g=n(e,0,0); Q.need(3); for(const q of [P(e*w,h,-d),P(e*w,h,d),P(e*w,h+rf,0)]) Q.v(q[0],q[1],q[2],g[0],g[1],g[2],c,15); const l=Math.hypot(d,rf); Q.wall(P(-w-.8,h-.4,e*(d+.8)),P(w+.8,h-.4,e*(d+.8)),P(w+.8,h+rf+.3,0),P(-w-.8,h+rf+.3,0),n(0,d/l,e*rf/l),sn,2); } };
      const near=new Set(T.houses.map(h=>Math.round(h.x)+','+Math.round(h.z))); for(const [x,zw,s,ry] of M.D.houses){ const z=zw-z0; if(near.has(Math.round(x)+','+Math.round(z))||M.isLake(x,zw)||z<ZW||Math.abs(x)>3600) continue; const k=Math.max(0,Math.min(T.N-1,Math.round(z))); if(z>-20&&z<T.N&&Math.abs(x-T.mid[k])<T.half[k]+s*2) continue; hut(x,z,clamp(s*3.6,7,34),clamp(s*2.4,6,18),s>4?7.5:4,s>4?4:2.6,-ry,[[.30,.035,.025],[.33,.04,.03],[.12,.075,.045],[.55,.42,.22]][Math.floor(Math.abs(x*7+zw))%4]); }
      const ch=M.D.church; if(ch){ const x=ch[0], z=ch[1]-z0; hut(x,z,26,12,8,7,.4,[.80,.78,.72]); hut(x-14,z,7,7,20,10,.4,[.80,.78,.72]); }
      SLGL.addMesh(Q,false,{split:0}); }
    const far=k=>({cast:true,castLod:1,split:44,splitX:56,far:k}); for(const k in I){ const a=I[k], q=k.slice(0,3); if(k[0]==='F') SLGL.addInst([k.slice(1)+'02'],[],a,{split:130,splitX:260}); else if(q==='fan') SLGL.addInst([k+'0',k+'1'],[26],a,{cast:true,castLod:1,split:26,splitX:30,far:240,crowd:true}); else SLGL.addInst([k+'0',k+'1',k+'2'],[22,70],a,far(1400)); }
    SLGL.addMesh(B,true,{split:40}); SLGL.addMesh(B2,false,{split:80}); GLT.build=Math.round(performance.now()-tb); GLT.n=(GLT.n||0)+1; GLT.db=null;
  }
  function glGate(B,g){ const c=g.col==='r'?[.86,.05,.06]:[.04,.16,.80], PO=polesOf(g), tw=performance.now()/1000, wd=(R.wx.wind||0);
    for(const p of PO){ const y=gy(p.x,p.z), mv=Math.hypot(p.qx,p.qz)>.01; B.cone([p.x,y,p.z],[p.x,y+.02,p.z],.10,.07,[.55,.62,.75],3,8); const b0=polePt(p,0); B.cone([p.x,y-.05,p.z],b0,.024,.024,[.06,.06,.07],0,8); let a=b0; const n=mv?6:1; for(let k=1;k<=n;k++){ const q=polePt(p,k/n); B.cone(a,q,.0155,.0155,c,19,8); a=q; } B.sphere(a,.0175,c,19,6,4); }
    if(g.type==='gs') for(const [i,k] of [[0,1],[2,3]]){ // duken spänns mellan käpparna, följer med när de fälls, buktar i vinden och fladdrar av farten
      const a=PO[i], b=PO[k], w=Math.min(1,(Math.abs(a.wx)+Math.abs(a.wz)+Math.abs(b.wx)+Math.abs(b.wz))*.05), fx=(a.wx+b.wx)*.5, fz=(a.wz+b.wz)*.5, G=[], N=8; for(let j=0;j<=4;j++){ const v=j/4, f=.52+v*.31, pa=polePt(a,f), pb=polePt(b,f), row=[]; for(let q=0;q<=N;q++){ const u=q/N, sg=Math.sin(u*Math.PI), bow=sg*((.05+Math.abs(wd)*.07)*Math.sign(wd||1)*(1.2-v*.4)+Math.sin(tw*8+u*6+v*2+g.a.z)*.022*(.4+Math.abs(wd))+Math.sin(tw*34+u*9+v*5)*.05*w); row.push([pa[0]+(pb[0]-pa[0])*u-fx*.018*sg,pa[1]+(pb[1]-pa[1])*u+(v>.9?-.05:v<.1?.03:0)*sg+Math.abs(bow)*w*.4,pa[2]+(pb[2]-pa[2])*u+bow-fz*.018*sg]); } G.push(row); } B.loft(G,()=>c,()=>4); } }
  // det som rör sig: banderoller och flaggor i vinden, liftbyglar, rök ur skorstenar, snödrev längs marken
  function glDyn(B,s,zA,zB,dt){ const t=performance.now()/1000, wd=R.wx.wind||0, aw=Math.abs(wd);
    for(const o of GLDYN){
      if(o.t==='banner'){ if(o.z<zA||o.z>zB) continue; const z2=o.z+4.4, x1=o.x-o.sd*.10, x2=mid(z2)+o.sd*(halfAt(z2)+1.15), K=8, u=o.uv, X=f=>x1+(x2-x1)*f, Z=f=>o.z+(z2-o.z)*f, Y=f=>gy(X(f),Z(f)), wv=f=>o.sd*(Math.sin(t*3.2+f*7+o.z)*.05*(.5+aw)+Math.sin(f*Math.PI)*.05*wd), us=f=>o.sd>0?u[0]+(u[2]-u[0])*(1-f):u[0]+(u[2]-u[0])*f;
        for(let k=0;k<K;k++){ const f0=k/K, f1=(k+1)/K; B.card([X(f0)+wv(f0)*1.3,Y(f0)+1.15,Z(f0)],[X(f1)+wv(f1)*1.3,Y(f1)+1.15,Z(f1)],[X(f1)+wv(f1),Y(f1)+.30,Z(f1)],[X(f0)+wv(f0),Y(f0)+.30,Z(f0)],[-o.sd,.05,0],us(f0),u[1],us(f1),u[3],0,22); } }
      else if(o.t==='flags' && o.poles && o.z>zA-30 && o.z<zB+30){ o.poles.forEach((p,pi)=>{ const dir=wd>=0?1:-1, Kx=10, Ky=5, Lf=1.9, Hf=1.18, k2=Math.min(1,.25+aw), P=[];
          for(let j=0;j<=Ky;j++){ const row=[]; for(let i=0;i<=Kx;i++){ const u=i/Kx, v=j/Ky; row.push([p[0]+dir*u*Lf*(.72+.28*k2),p[1]-v*Hf-u*u*(.55-.5*k2),p[2]+Math.sin(t*(5+aw*3)+u*6+pi)*u*.20*(.5+aw*.5)]); } P.push(row); }
          const sw=pi%2===0; B.loft(P,(j,i)=>sw?((j===2||i===3)?[.98,.76,.03]:[.02,.26,.58]):(j===2?[.95,.95,.95]:[.80,.09,.18]),()=>4); }); } }
    for(const o of GLIFT){ if(o.z<zA||o.z>zB) continue; const y=gy(o.x,o.z), yn=gy(o.x2,o.z2), L=Math.hypot(o.x2-o.x,o.z2-o.z), ux=(o.x2-o.x)/L, uz=(o.z2-o.z)/L, w=o.stol?2.1:1.3;
      for(const dr of [1,-1]) for(let q=0;q<(o.stol?2:3);q++){ const f=(((q/(o.stol?2:3)+dr*t*(o.stol?.075:.055))%1)+1)%1, X=o.x+(o.x2-o.x)*f+uz*w*dr, Z=o.z+(o.z2-o.z)*f-ux*w*dr, Yc=y+9.3+(yn-y)*f-Math.sin(f*Math.PI)*.75;
        if(o.stol){ B.cone([X,Yc,Z],[X,Yc-2.5,Z],.035,.035,[.2,.21,.24],0,5); const A=(v,h,u)=>[X-uz*v+ux*u,Yc-h,Z+ux*v+uz*u]; B.capsule(A(-1.1,2.75,0),A(1.1,2.75,0),.10,.10,[.12,.13,.16],19,6); B.capsule(A(-1.1,2.2,dr*-.25),A(1.1,2.2,dr*-.25),.07,.07,[.70,.09,.08],19,6); B.cone(A(-1.1,2.75,0),A(-1.1,2.2,dr*-.25),.05,.05,[.12,.13,.16],19,5); B.cone(A(1.1,2.75,0),A(1.1,2.2,dr*-.25),.05,.05,[.12,.13,.16],19,5); }
        else { const G0=gy(X,Z), Lk=dr<0?2.6:Math.max(3,Yc-G0-.95); B.cone([X,Yc,Z],[X,Yc-Lk,Z],.02,.02,[.16,.17,.2],0,4); B.cone([X+uz*.42,Yc-Lk-.05,Z-ux*.42],[X-uz*.42,Yc-Lk-.05,Z+ux*.42],.03,.03,[.85,.12,.1],19,6); } } }
    for(const q of GSMOKE) if(Math.random()<dt*5&&Math.abs(q[2]-s.z)<330) GP.add(q[0],q[1],q[2],wd*.4,.9+Math.random()*.4,0,.35,.42,4.5,[.86,.87,.9],.16,0,.3,0);
    // snödrev: slöjor som sveper längs marken
    if(aw>.35&&Math.random()<dt*(4+aw*14)){ const z=s.z+5+Math.random()*60, x=mid(z)+(Math.random()*2-1)*(halfAt(z)+6); GP.add(x,gy(x,z)+.08,z,wd*(3+Math.random()*3),.05,(Math.random()-.5)*1.5,.35+Math.random()*.5,.7,1.5+Math.random(),[1,1,1],.10+aw*.05,0,.1,0); }
  }
  // snö från skidorna: puder som sprutar från ytterskidans kant och små korn
  function glSpray(sk,J,dt){ const om=sk.om||0, v=sk.v, sl=Math.abs(sk.slip||0), k=Math.min(1,Math.abs(om)/(R.C.d.turn*.8))*clamp((v-4)/9,0,1)+sl*1.2; if(k<.08||(sk.air||0)>.03||sk.done&&v<1) return; const out=-Math.sign(om)||1, n=k*dt*150; for(let i=0;i<n||(i===0&&Math.random()<n);i++){ const f=J.feet[Math.random()<.68?(out<0?0:1):(out<0?1:0)], q=Math.random()*1.1-.65, p=GFXKIT.V.add(f.c,f.fw,q), sp=Math.random(); GP.add(p[0],p[1]+.03,p[2],out*(1.5+sp*4.2)*Math.min(1.2,v/13)+Math.sin(sk.vd||0)*v*.38,.8+Math.random()*2.6*k,Math.cos(sk.vd||0)*v*.42,.05+Math.random()*.10,.5+k*.65,.35+Math.random()*.6,[1,1,1],.16+.24*k,0,2.0,2.6); if(Math.random()<.45) GP.add(p[0],p[1]+.05,p[2],out*(2.5+sp*5),1.6+Math.random()*3,v*.5,.012+Math.random()*.016,0,.6+Math.random()*.4,[1,1,1],.95,1,.5,9.8); }
  }
  function glTracks(sk,J){ const T2=GTR[sk.k]||(GTR[sk.k]=[GFXKIT.trail(320,.28),GFXKIT.trail(320,.28)]); J.feet.forEach((f,i)=>{ const air=(sk.air||0)>.02, w=.045+Math.min(.42,Math.abs(sk.slip||0)*.9); T2[i].push(f.c[0],gy(f.c[0],f.c[2]),f.c[2],w,air?0:.85,Math.cos(sk.vd||0),-Math.sin(sk.vd||0)); }); }
  const GDEC={b:null}; let GSNOW=null, GDUST=null, GOLDY=0;
  function glFrame(dt){
    if(GLW!==R.C || GLWX!==R.wx.kind) glBuild();
    const s=meSk(), DD=R.camO?DSO:DS.on?DS:null, tn=now(); let C;
    if(DD){ DCUR=DD; const fx=(mid(s.z+6)-mid(s.z-6))/12; C=DRONE.solve(DD,{x:s.x,y:elev(s.z)+1,z:s.z},fx,1,dt,W,H,z=>elev(z)); C={...C}; GC.init=0; }
    else { // åkarvyn: kameran följer lågt bakom som en följebil, dras isär med farten, lutar med i svängen och skakar lätt på ojämn is
      // n = i sidled mot pistens riktning: kameran vrider sig med backen och släpar bara efter åkarens egna svängar
      const k=GC.init?1:0, e=(r)=>k?1-Math.exp(-dt*r):1, vk=clamp((s.v-6)/16,0,1), back=5.5+vk*.9, dr=dirAt(s.z+7); GC.d=k?GC.d+(dr-GC.d)*e(4):dr;
      const cd=Math.cos(GC.d), sd=Math.sin(GC.d), sn=(s.x-mid(s.z))*Math.cos(dirAt(s.z)), tl=sn-Math.sin((s.vd||s.th)-GC.d)*1.9-(s.lean||0)*.25; GC.n=k?GC.n+(tl-GC.n)*e(6.5):tl;
      const at=(f,n)=>[s.x+sd*f+cd*(n-sn), s.z+cd*f-sd*(n-sn)], [ex,ez]=at(-back,GC.n), af=at(8,sn);
      const ey=Math.max(gy(ex,ez)+1.75, gy(s.x,s.z)+2.55+back*pitchAt(s.z)*.42), ly=gy(af[0],af[1])-.35+(s.air||0)*.6; GC.y=k?GC.y+(ey-GC.y)*e(8):ey; GC.ly=k?GC.ly+(ly-GC.ly)*e(5):ly; GC.f=k?GC.f+((1.34-.24*vk)-GC.f)*e(3):1.34; GROLL=k?GROLL+((s.lean||0)*.055-GROLL)*e(5):0; GC.lx=k?GC.lx+(Math.sin(s.th-GC.d)*2.3-GC.lx)*e(5):0; GC.init=1;
      const dx=(sn-GC.n)*.86+GC.lx, dy=GC.ly-GC.y, dz=back+8, q=vk*.010+(R.shake||0)*.05+Math.min(.05,Math.abs(s.slip||0)*.05);
      C={x:ex+Math.sin(tn*31)*q,y:GC.y+Math.sin(tn*37+1)*q,z:ez,yaw:GC.d+Math.atan2(dx,dz),pitch:Math.atan2(-dy,Math.hypot(dx,dz)),f:Math.min(W,H)*GC.f,roll:GROLL,W,H}; }
    lastYH=H/2-C.f*Math.tan(C.pitch);
    const B=SLGL.dyn().reset(), zA=s.z-200, zB=s.z+420, dec=GDEC.b||(GDEC.b=new SLGL.Builder(8000)); dec.reset();
    for(const gs of R.C.gates) for(const g of gs) if(g.zmax>zA&&g.zmin<zB) glGate(B,g);
    for(const o of R.sk){ if(o.z<zA||o.z>zB) continue; let L; CAP=[]; try{ drawSkier(o); } finally { L=CAP; CAP=null; } if(!L.J) continue; const dist=Math.hypot(o.x-C.x,o.z-C.z);
      GFXKIT.athlete(B,L.J,L.S,{num:GA.bib[o.k],guards:!R.C.d.panel,len:R.C.d.ski||1.7,flex:L.flex,lod:dist>45?1:0}); glSpray(o,L.J,dt); glTracks(o,L.J); for(const q of GTR[o.k]) q.build(dec,0,C.z-60,C.z+140); }
    glDyn(B,s,zA,zB,dt);
    // landning efter ett hopp: snömoln
    if(s.land&&s.land!==GOLDY){ GOLDY=s.land; const k=Math.min(1,s.land*.4); for(let i=0;i<22*k;i++) GP.add(s.x+(Math.random()-.5)*.8,gy(s.x,s.z)+.05,s.z,(Math.random()-.5)*4,Math.random()*1.6*k,s.v*.5,.12,1.2,.8,[1,1,1],.35,0,2,2); }
    const cv3=[Math.sin(s.vd||0)*s.v,-pitchAt(s.z)*s.v,Math.cos(s.vd||0)*s.v]; cv3.pos=[C.x,C.y,C.z]; GP.step(dt,gy,[(R.wx.wind||0)*.8,0],DD?Object.assign([0,0,0],{pos:cv3.pos}):cv3);
    const sn0=T.M.D.sun, lowS=R.wx.kind==='cold'?.5:R.wx.kind==='dusk'?.16:.86, sn=[sn0[0],sn0[1]*lowS,sn0[2]], sl=Math.hypot(sn[0],sn[1],sn[2])||1;   // låg sol en kall dag och i skymningen
    const vfog=R.wx.vfog?[T.M.D.dis-T.H0,120,.95]:null, wx=R.wx, vel=DD?[0,0,0]:cv3;
    if(wx.snow>0){ GSNOW=GSNOW||{kind:0,box:[30,18,30]}; Object.assign(GSNOW,{n:Math.round(2600*wx.snow),size:.021,fall:1.15,wind:wx.wind,vel}); } if(wx.dust){ GDUST=GDUST||{kind:4,box:[16,10,16]}; Object.assign(GDUST,{n:700,size:.012,fall:.08,wind:wx.wind*.2,vel}); }
    const pl=GLAMPS.length?{p:GLAMPS.slice().sort((a,b)=>Math.abs(a[2]-s.z-12)-Math.abs(b[2]-s.z-12)).slice(0,6),c:[1,.93,.80]}:null;
    GSTAT.n&&(dec.va=undefined);
    SLGL.render({C,W,H,sun:[sn[0]/sl,sn[1]/sl,sn[2]/sl],wx,vfog,focus:[s.x,gy(s.x,s.z),s.z+(DD?0:7)],focus2:[s.x,gy(s.x,s.z+45),s.z+(DD?0:50)],shadowR:DD?26:14,shadowR2:DD?120:95,time:tn,dt,snowy:1,wind:[wx.wind*.9||.3,.25],crowd:s.done?1:.55,parts:GP,decals:[GSTAT,dec],weather:[wx.snow>0?GSNOW:null,wx.dust?GDUST:null],pl,mb:R.play&&R.play.slow?.4:1});
    // missad port: rött kryss ovanpå 3D-bilden, som i den enkla grafiken
    for(const gs of R.C.gates) for(const g of gs){ if(g.pass!==false||g.zmax<zA||g.zmin>zB) continue; const q=SLGL.project(C,W,H,[g.aim.x,gy(g.aim.x,g.aim.z),g.aim.z]); if(!q||q[0]<-40||q[0]>W+40) continue;
      ctx.fillStyle='rgba(239,68,68,.9)'; ctx.font=`900 ${Math.max(10,q[2]*.9)}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='alphabetic'; ctx.fillText('✕',q[0],q[1]-q[2]*.6); }
  }
  function capsule(x1,y1,x2,y2,w1,w2,col){ const dx=x2-x1, dy=y2-y1, L=Math.hypot(dx,dy)||1, nx=-dy/L, ny=dx/L; w1=Math.max(1,w1); w2=Math.max(1,w2);
    ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(x1+nx*w1/2,y1+ny*w1/2); ctx.lineTo(x2+nx*w2/2,y2+ny*w2/2); ctx.lineTo(x2-nx*w2/2,y2-ny*w2/2); ctx.lineTo(x1-nx*w1/2,y1-ny*w1/2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x1,y1,w1/2,0,7); ctx.fill(); ctx.beginPath(); ctx.arc(x2,y2,w2/2,0,7); ctx.fill(); }
  // liten karta (banan uppifrån) och höjdprofil, ritas en gång per åk och storlek
  const rpBtns=()=> R&&R.rec&&R.rec.fr.length>10 ? `<div class="rp-btns"><button data-sl="rp">⏪ Repris</button><button data-sl="hl">🎬 Höjdpunkter</button></div>` : '';
  function maps(){
    const C=R.C, key=W+'x'+H+':'+R.gid; if(R.mapKey===key) return; R.mapKey=key;
    const L=C.L+10, mw=46, mh=Math.round(Math.min(170,H*.24)), pw=Math.round(W-24), ph=30;
    let xmin=1e9,xmax=-1e9; for(let z=0;z<L;z+=4){ const m=mid(z), h=halfAt(z); xmin=Math.min(xmin,m-h); xmax=Math.max(xmax,m+h); }
    const zs=(mh-8)/L, xs=Math.min((mw-8)/(xmax-xmin), zs*2.2), xc=(xmin+xmax)/2;
    const mx=x=>mw/2+(x-xc)*xs, my=z=>4+z*zs;
    const [mc,m]=off(mw*2,mh*2); m.scale(2,2);
    m.fillStyle='rgba(15,23,42,.55)'; m.beginPath(); m.roundRect(0,0,mw,mh,8); m.fill();
    m.fillStyle='rgba(240,248,255,.9)'; m.beginPath(); for(let z=0;z<=L;z+=3) m.lineTo(mx(mid(z)-halfAt(z)),my(z)); for(let z=L;z>=0;z-=3) m.lineTo(mx(mid(z)+halfAt(z)),my(z)); m.closePath(); m.fill();
    m.fillStyle='rgba(22,101,52,.55)'; for(let z=0;z<L;z+=6){ if((T.trees[z]||0)>.8){ m.fillRect(mx(mid(z)-halfAt(z))-3,my(z),2.5,6*zs+.5); m.fillRect(mx(mid(z)+halfAt(z))+.5,my(z),2.5,6*zs+.5); } }
    C.gates.forEach(gs=>gs.forEach(g=>{ m.fillStyle=g.col==='r'?'#ef4444':'#2563eb'; m.fillRect(mx(g.turn.x)-1,my(g.turn.z)-.8,2,1.6); }));
    m.fillStyle='#ef4444'; m.fillRect(mx(mid(C.L)-halfAt(C.L)),my(C.L)-1,(halfAt(C.L)*2)*xs,2);
    const [pc,q]=off(pw*2,ph*2); q.scale(2,2);
    q.fillStyle='rgba(15,23,42,.55)'; q.beginPath(); q.roundRect(0,0,pw,ph,8); q.fill();
    const y0=T.y[0], y1=at(T.y,L), px=z=>6+z/L*(pw-12), py=y=>5+(y0-y)/(y0-y1)*(ph-10);
    q.beginPath(); q.moveTo(px(0),ph-3); for(let z=0;z<=L;z+=2) q.lineTo(px(z),py(at(T.y,z))); q.lineTo(px(L),ph-3); q.closePath();
    const gg=q.createLinearGradient(0,0,0,ph); gg.addColorStop(0,'rgba(240,248,255,.95)'); gg.addColorStop(1,'rgba(148,180,220,.6)'); q.fillStyle=gg; q.fill();
    // branta partier markeras
    q.strokeStyle='#f97316'; q.lineWidth=2; q.beginPath(); let on=false; for(let z=0;z<=L;z+=2){ const st=at(T.pitch,z)>.42; if(st){ on?q.lineTo(px(z),py(at(T.y,z))):q.moveTo(px(z),py(at(T.y,z))); on=true; } else on=false; } q.stroke();
    q.fillStyle='#ef4444'; q.fillRect(px(C.L)-1,3,2,ph-6);
    R.map={mc,mw,mh,mx,my,pc,pw,ph,px,py};
  }
  function minimap(){
    maps(); const M=R.map, x0=W-M.mw-10, y0=R.sk.length>1?58:12, s=meSk();
    ctx.drawImage(M.mc,x0,y0,M.mw,M.mh);
    R.sk.forEach(o=>{ if(o!==s){ ctx.fillStyle=o.k===0?'#facc15':'#f87171'; ctx.beginPath(); ctx.arc(x0+M.mx(o.x),y0+M.my(Math.min(o.z,R.C.L)),2.6,0,7); ctx.fill(); } });
    ctx.fillStyle='#fff'; ctx.strokeStyle='#0b2e7a'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(x0+M.mx(s.x),y0+M.my(Math.min(s.z,R.C.L)),3.3,0,7); ctx.fill(); ctx.stroke();
    const px0=12, py0=H-M.ph-8; ctx.drawImage(M.pc,px0,py0,M.pw,M.ph);
    R.sk.forEach(o=>{ const z=Math.min(o.z,R.C.L); ctx.fillStyle=o===s?'#fff':(o.k===0?'#facc15':'#f87171'); ctx.beginPath(); ctx.arc(px0+M.px(z),py0+M.py(elev(z)),o===s?3.6:2.8,0,7); ctx.fill(); if(o===s){ ctx.strokeStyle='#0b2e7a'; ctx.lineWidth=1.5; ctx.stroke(); } });
    ctx.fillStyle='rgba(255,255,255,.85)'; ctx.font='700 10px system-ui'; ctx.textAlign='right'; ctx.textBaseline='top'; ctx.fillText(`${Math.round(at(T.pitch,s.z)*100)} %`,px0+M.pw-6,py0+3);
  }
  function hud(){
    minimap();
    const s=meSk(), C=R.C, t=R.started? (s.done? (s.finish??s.t) : s.t+s.pen) : 0, n=C.gates[s.lane].length;
    ctx.fillStyle='rgba(15,23,42,.55)'; ctx.beginPath(); ctx.roundRect(10,10,160,58,14); ctx.fill();
    ctx.fillStyle='#fff'; ctx.font='800 26px ui-monospace,monospace'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(fmt(t),20,16);
    ctx.font='600 12px system-ui'; ctx.fillStyle='#cbd5e1'; ctx.fillText(`Port ${Math.min(s.gi,n)}/${n} · ${Math.round(s.v*3.6)} km/h`,20,48);
    const best=bestOf(), half=Math.floor(n/2); if(R.split && s.gi>=half && s.gi<half+5 && best.split){ const d=R.split-best.split; ctx.fillStyle=d<=0?'#22c55e':'#ef4444'; ctx.font='800 20px system-ui'; ctx.fillText((d<=0?'−':'+')+Math.abs(d).toFixed(2),180,22); }
    if(R.sk.length>1){ const o=R.sk[1-R.me], dz=o.z-s.z; ctx.fillStyle='rgba(15,23,42,.55)'; ctx.beginPath(); ctx.roundRect(W-150,10,140,40,12); ctx.fill();
      ctx.fillStyle=o.k===0?'#fda4af':'#93c5fd'; ctx.font='700 13px system-ui'; ctx.textAlign='right'; ctx.fillText(`${bare(pname(o.k))}: ${o.done?(o.dsq?'ur':fmt(o.finish)):(dz>=0?'+':'')+dz.toFixed(0)+' m'}`,W-20,24); }
    const kind=T.kind[Math.round(s.z)|0];
    if(R.started && !s.done && kind==='steep' && (R.steepShown||0)<s.z-200){ R.steepShown=s.z; R.banner={txt:'⚠️ Brant!',t:1.6}; }
    if(R.banner&&R.banner.t>0){ ctx.globalAlpha=Math.min(1,R.banner.t*2); ctx.textAlign='center'; ctx.font='900 30px system-ui'; ctx.fillStyle='#fde047'; ctx.fillText(R.banner.txt,W/2,82); ctx.globalAlpha=1; }
    if(!R.started && R.cd>0){ const n2=Math.ceil(R.cd); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='900 90px system-ui'; ctx.fillStyle='#fff'; ctx.save(); ctx.shadowColor='#ef4444'; ctx.shadowBlur=25; ctx.fillText(n2>3?'':String(n2),W/2,H*.42); ctx.restore(); ctx.font='800 16px system-ui'; ctx.fillStyle='#fff'; ctx.fillText(`${R.wx.icon} ${R.wx.name}`,W/2,H*.42+66); const I=C.info, V=T.M.V; ctx.font='800 15px system-ui'; ctx.fillText(`${V.icon} ${V.name} · ${V.title}`,W/2,H*.42+92); ctx.font='600 13px system-ui'; ctx.fillStyle='#e2e8f0'; ctx.fillText(`${I.gates} portar · fallhöjd ${I.drop} m · ${I.len} m`,W/2,H*.42+112); ctx.fillText(`Bansättare ${I.setter}: ${I.style}`,W/2,H*.42+130); ctx.font='500 12px system-ui'; ctx.fillText(I.figs.slice(0,5).join(' · '),W/2,H*.42+147); }
    else if(R.started && s.t<.8){ ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='900 72px system-ui'; ctx.fillStyle='#22c55e'; ctx.fillText('KÖR!',W/2,H*.42); }
  }
  const fmt=t=>{ const m=Math.floor(t/60), s=t-m*60; return (m?m+':':'')+(m?String(s.toFixed(2)).padStart(5,'0'):s.toFixed(2)); };
  const bestKey=k=>`sl_best5_${venueOf(G)}_${G.disc}${G.par?'p':''}_r${k}`;
  function bestOf(k){ if(!G.std) return {}; try{ return JSON.parse(lsGet(bestKey(k==null?(G.run||1):k)))||{}; }catch(e){ return {}; } }

  /* ---------- slingan ---------- */
  /* ---------- drönarflygningen över 3D-pistkartan före tävlingen (fjallkarta.js) ---------- */
  let wantIntro=false, INTRO=null; const introOn=()=>lsGet('sl_intro')!=='0';
  // bara när en ny tävling startas från menyn på den egna enheten, och bara om rörelser är på (testerna slår på den med __fkIntro)
  function introMay(){ if(!wantIntro||!introOn()||mode==='online'||(G.run||1)!==1||typeof FKARTA==='undefined'||!FKARTA.can()||!GLON) return false; if(FKARTA.calm()) return false; return !(DEV&&navigator.webdriver&&!window.__fkIntro); }
  function introStart(){ const id=G.id, M=T.M, g0=R.C.gates[meSk().lane||0]||[], hs=M.elev(T.z0), hf=M.elev(M.zFin); INTRO={id};
    FKARTA.intro({venue:M.vid, wx:R.wx.kind, kick:`${DISC[G.disc].name}${G.par?' · parallellt':''} · åk 1`, title:M.V.name, sub:`${M.V.title} · ${R.wx.name.toLowerCase()}`, drop:T.drop, z0:T.z0, top:hs, bottom:hf,
      facts:[['Start',Math.round(hs)+' m'],['Mål',Math.round(hf)+' m'],['Fallhöjd',T.drop+' m'],['Portar',String(g0.filter(g=>g.aim).length)]],
      gates:g0.filter(g=>g.aim).map(g=>[clamp(zAt(g.o.aim.z)/T.Lr,0,1), g.o.aim.x, g.col==='r'?0:1]),
      prep:()=>{ if(R&&G&&G.id===id) draw(0); }, alive:()=>!!G&&G.id===id&&view==='game'&&!document.hidden, onEnd:()=>{ INTRO=null; if(R) R.cd=Math.max(R.cd,3.2); lastT=0; } }); }
  function loop(nowMs){
    raf=0; if(!G||G.kind!=='slalom'||view!=='game'||!cv||!cv.isConnected){ sndOff(); if(!G||G.kind!=='slalom'||view!=='game') glFree(); return; }
    raf=requestAnimationFrame(loop);
    const dt=Math.min(.05,(nowMs-(lastT||nowMs))/1000); lastT=nowMs;
    const runId=G.id+':'+(G.go||0); if(!R||R.gid!==runId){ newRun(); if(introMay()) introStart(); wantIntro=false; }
    if(INTRO&&INTRO.id!==G.id) INTRO=null;
    if(INTRO){ if(FKARTA.active()) return; draw(0); return; }
    if(R.play){ playStep(dt); draw(dt); return; }
    const s=meSk();
    let inp=0; if(drag) inp=clamp((drag.x-drag.x0)/(W*.22),-1,1);
    const kx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0); if(kx) steer+=(kx-steer)*Math.min(1,dt*6); else steer*=Math.pow(.02,dt); if(!drag) inp=steer;
    if(DS.on && FLIP) inp=-inp;   // kameran tittar mot åkaren: styr efter skärmen, inte efter åkarens höger/vänster
    if(!R.started){ R.cd-=dt; const n=Math.ceil(R.cd); if(n!==R.beeped && n>=1 && n<=3){ R.beeped=n; tone(660,.12,'sine',.12); } if(R.cd<=0){ R.started=true; tone(1320,.35,'sine',.13); sndInit(); cheer(.12); } }
    else {
      const lv=G.ai||[];
      for(const sk of R.sk){
        if(sk===s) physics(sk,dt, DEV&&window.__slAuto ? aiInput(sk,'hard',dt) : inp);   // autopilot bara för tester i dev
        else if(sk.ai) physics(sk,dt,aiInput(sk,lv[sk.k],dt));
        else if(R.remote){ const r=R.remote; sk.x+=(r.x-sk.x)*Math.min(1,dt*10); sk.z+=(r.z+(r.v||0)*Math.min(.15,(nowMs-r.at)/1000)-sk.z)*Math.min(1,dt*10); sk.th=r.th; sk.lean=r.l||0; sk.tuck=r.k||0; sk.v=r.v; sk.done=!!r.d; sk.dsq=!!r.q; sk.finish=r.f; sk.gi=r.gi||sk.gi; }
      }
      // snöstänk från ytterskidans kant i svängarna
      if(!s.done && Math.abs(s.om)>.45 && s.v>5){ const n=Math.abs(s.om)>R.C.d.turn*.7?3:1; for(let i=0;i<n;i++) R.parts.push({x:s.x-Math.sign(s.om)*.5+(Math.random()-.5)*.4, z:s.z+.3, y:.05, vx:-Math.sign(s.om)*(2+Math.random()*4)*Math.min(1,s.v/14), vz:s.v*.25, vy:1+Math.random()*2.6, t:.55, r:.7+Math.random()*.8}); }
      if(R.parts.length>180) R.parts.splice(0,R.parts.length-180);
      recStep(dt);
      if(s.done && !s.dsq){ if(!R.camO){ R.camO=true; DSO.cut=true; DSO.view='close'; DSO.zoom=.04; DSO.fast=2.5; R.celebT=0; } R.celebT+=dt; DSO.ang=-.8+R.celebT*.35; }
      R.shake=Math.max(0,R.shake-dt*3); if(R.banner) R.banner.t-=dt;
      sndUpdate(s);
      // publiken jublar ibland när man åker förbi
      R.cheer-=dt; const zi=Math.round(s.z)|0; if(R.cheer<=0){ R.cheer=2+Math.random()*4; if(T.crowd[zi] && Math.random()<.65 && !s.done) cheer(.05+Math.random()*.06); }
      if(mode==='online' && nowMs-sendT>66){ sendT=nowMs; send({t:'sl', g:G.id, n:G.go||0, x:+s.x.toFixed(2), z:+s.z.toFixed(2), th:+s.th.toFixed(3), l:+s.lean.toFixed(2), k:+(s.tuck||0).toFixed(2), v:+s.v.toFixed(2), gi:s.gi, d:s.done?1:0, q:s.dsq?1:0, f:s.finish!=null?+s.finish.toFixed(3):null}); }
      if(s.done && !R.sent && performance.now()-(R.finishT||(R.finishT=performance.now()))>(s.dsq?1500:3600)){ R.sent=true; sndOff(); finishRun(s); }
      for(const sk of R.sk) if(sk.ai && sk.done && !sk.sentAI){ sk.sentAI=true; applyAndPublish({type:'finish', run:G.run, ms:sk.dsq?null:Math.round(sk.finish*1000)}, sk.k); }
    }
    draw(dt);
  }
  function finishRun(s){
    const ms = s.dsq ? null : Math.round((s.finish)*1000);
    if(ms && G.std){ const B=bestOf(); if(!B.t||ms<B.t){ lsSet(bestKey(G.run),JSON.stringify({...B,t:ms,split:R.split,d:Date.now()})); if(B.t) setTimeout(()=>{ toast(`🏆 Rekord i åk ${G.run}!`,2500); sparkles(24); },400); }
      if(G.run===2){ const r1=G.res[G.par?meSeat():0][0]; if(r1>0){ const tot=r1+ms, B0=bestOf(0); if(!B0.total||tot<B0.total){ lsSet(bestKey(0),JSON.stringify({total:tot,d:Date.now()})); if(B0.total) setTimeout(()=>{ toast('🏆 Nytt rekord totalt!',2600); sparkles(40); },1400); } } } }
    doAct({type:'finish', run:G.run, ms});
  }
  let scaleDpr=1;
  function draw(dt){ polesStep(R.play?(R.play.simDt||0):dt); ctx.setTransform(scaleDpr,0,0,scaleDpr,0,0); ctx.save(); let g3=false; if(glActive()){ try{ ctx.clearRect(0,0,W,H); glFrame(dt); g3=true; }catch(e){ GLON=false; glSync(); try{ console.warn('3D-provet stängdes av:',e); }catch(_){} } } if(!g3) drawScene(dt); ctx.restore(); WEATHER.post(ctx,W,H,lastYH,g3?{...R.wx,fog:0,flat:0,snow:0,dust:0,kind:'gl'}:R.wx,R.wxs,dt,meSk().v); const p=R.play; if(!p||p.mode!=='hl') hud();
    if(p&&p.mode==='hl'&&PHOTO){ const sk=meSk(), who=bare(pname(sk.k));
      if(p.rt<2.6){ drawPhoto(p.rt/2.6,'🎬 Höjdpunkter',`${who} · ${G.disc==='gs'?'storslalom':'slalom'} · ${R.wx.icon} ${R.wx.name}`,Math.min(1,(2.6-p.rt)*3)); return; }
      if(p.done&&p.outro>.6){ drawPhoto(Math.min(1,(p.outro-.6)/4),sk.dsq?'Nästa gång! 💪':`${sk.mood==='cheer'?'🏆 ':''}${fmt(sk.finish??0)}`,`${who} · åk ${G.run||1} · ${sk.missed?sk.missed+' missad'+(sk.missed>1?'e':'')+' port':'alla portar'}`,Math.min(1,(p.outro-.6)*2)); return; } }
    if(p) REPLAY.overlay(ctx,W,H,{mode:p.mode, speed:p.speed, flash:p.flash, title:p.mode==='hl'&&!PHOTO?Math.max(0,1.8-p.rt):0, sub:`${G.disc==='gs'?'Storslalom':'Slalom'} · åk ${G.run||1}`, cap:p.cap, capA:p.capA, slow:p.slow&&p.playing}); }
  function fit(){ if(!cv) return; const host=cv.parentElement; const r=host.getBoundingClientRect(); const w=Math.round(Math.min(host.clientWidth, 700)), h=Math.round(Math.max(320, Math.min(window.innerHeight - r.top - 10, w*1.9)));
    const dpr=Math.min(weakDev()?1.5:3, window.devicePixelRatio||1, Math.sqrt(2.8e6/(w*h))); cv.style.width=w+'px'; cv.style.height=h+'px'; cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr); W=w; H=h; BDsize=''; scaleDpr=dpr;
    if(glcv){ const d2=Math.min(dpr,weakDev()?1.25:2.5,Math.sqrt(2.3e6/(w*h))); glcv.width=Math.round(w*d2); glcv.height=Math.round(h*d2); glcv.style.width=w+'px'; glcv.style.height=h+'px'; glcv.style.left=cv.offsetLeft+'px'; glcv.style.top=cv.offsetTop+'px'; } }
  window.addEventListener('resize',()=>{ if(G&&G.kind==='slalom'&&view==='game') fit(); });
  function mount(){
    const host=document.getElementById('slHost'); if(!host) return; sprites();
    if(!cv){ cv=document.createElement('canvas'); cv.className='sl-cv'; ctx=cv.getContext('2d');
      cv.addEventListener('pointerdown',e=>{ e.preventDefault(); unlockAudio(); sndInit(); drag={x0:e.clientX, x:e.clientX, id:e.pointerId}; try{ cv.setPointerCapture(e.pointerId); }catch(er){} });
      window.addEventListener('pointermove',e=>{ if(drag&&e.pointerId===drag.id) drag.x=e.clientX; },{passive:true});
      const up=e=>{ if(drag&&e.pointerId===drag.id) drag=null; }; window.addEventListener('pointerup',up); window.addEventListener('pointercancel',up);
      cv.addEventListener('contextmenu',e=>e.preventDefault()); }
    if(!glcv){ glcv=document.createElement('canvas'); glcv.className='sl-glc'; }
    host.appendChild(glcv); host.appendChild(cv); glSync(); fit();
    if(!raf){ lastT=0; raf=requestAnimationFrame(loop); }
  }
  document.addEventListener('keydown',e=>{ if(G&&G.kind==='slalom'&&view==='game'&&['ArrowLeft','ArrowRight'].includes(e.code)){ keys[e.code]=true; e.preventDefault(); } });
  document.addEventListener('keyup',e=>{ keys[e.code]=false; });
  document.addEventListener('keydown',e=>{ if(G&&G.kind==='slalom'&&view==='game'&&e.code==='KeyC') DRONE.setOn(DS,!DS.on); });
  function toggleCam(){ camMode=camMode==='drone'?'rider':'drone'; lsSet('sl_cam',camMode); const b=document.querySelector('.sl-cam'); if(b) b.textContent=camMode==='drone'?'⛷️ Åkarvy':'🚁 Drönarvy'; sfx.bubble(); }
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) sndOff(); });

  /* ---------- nätet ---------- */
  function onNet(m){
    if(!G||G.kind!=='slalom'||m.g!==G.id||!R||(m.n||0)!==(G.go||0)) return;
    if(!['x','z','th','v'].every(k=>Number.isFinite(m[k]))) return;
    R.remote={x:m.x,z:m.z,th:m.th,l:+m.l||0,k:+m.k||0,v:m.v,gi:+m.gi||0,d:m.d,q:m.q,f:Number.isFinite(m.f)?m.f:null,at:performance.now()};
  }

  /* ---------- spelmotorn ---------- */
  GINFO.slalom={name:'Slalom', icon:'⛷️', ai:'Blixt 🤖', max:2, desc:'Storslalom och slalom i Björnrike och Åre', grad:'linear-gradient(135deg,#60a5fa,#e0f2fe 55%,#ef4444)'};
  // tider: res[spelare] = [åk 1, åk 2] i ms, null = ur; undefined = ej åkt
  const okMs=x=>x===null||(Number.isInteger(x)&&x>3000&&x<900000);
  const total=r=>!r||r.length<2||r.some(x=>x===undefined)?undefined: r.some(x=>x===null)?null: r[0]+r[1];
  const runDone=(g,k)=>g.res.every(r=>r[k]!==undefined && r[k]!==-1);
  KIND.slalom={
    init(){ const base=!fresh&&G&&G.kind==='slalom'?G:null; fresh=false; wantIntro=!base; const o=base?{disc:base.disc,par:base.par,pen:base.pen,std:base.std,venue:base.venue}:pend;
      return {disc:o.disc, par:o.par, pen:o.pen, std:!!o.std, venue:MOUNTAIN.VENUES[o.venue]?o.venue:'bj', seeds:[0,0], run:1, res:[], go:0, cur:0}; },
    start(g){ g.seeds=[Math.floor(Math.random()*1e9),Math.floor(Math.random()*1e9)]; g.run=1; g.res=g.names.map(()=>[-1,-1]); g.go=(g.go||0)+1; g.cur=0; if(g.names.length>1) g.par=true; },
    valid(g){ return g.names.length>=1&&g.names.length<=2 && (g.disc==='gs'||g.disc==='sl') && (g.venue===undefined||!!MOUNTAIN.VENUES[g.venue]) && typeof g.par==='boolean' && typeof g.pen==='boolean'
      && Array.isArray(g.seeds)&&g.seeds.length===2&&g.seeds.every(Number.isInteger) && (g.run===1||g.run===2)
      && Array.isArray(g.res) && g.res.every(r=>Array.isArray(r)&&r.length===2&&r.every(x=>x===-1||okMs(x))); },
    waitingFor(){ return -1; },
    scoreOf(g,i){ const r=g.res&&g.res[i]; if(!r) return ''; const f=x=>x===-1?'–':x===null?'ur':fmt(x/1000); return g.run===1? f(r[0]) : `${f(r[0])} + ${f(r[1])}`; },
    apply(g,a,seat){
      const k=(g.run||1)-1;
      if(a.type==='resign'){ if(g.over) return false; g.res[seat]=[g.res[seat][0]===-1?null:g.res[seat][0], null]; }
      else if(a.type==='finish'){ if(g.over||g.res[seat][k]!==-1||(a.run&&a.run!==g.run)||!okMs(a.ms)) return false; g.res[seat][k]=a.ms; g.last={t:Date.now(),seat,ms:a.ms,run:g.run}; }
      else if(a.type==='next'){ if(g.over||g.run!==1||!runDone(g,0)) return false; g.run=2; g.go=(g.go||0)+1; g.last={t:Date.now(),type:'next'}; return true; }
      else return false;
      if(g.res.every(r=>r[0]!==-1&&r[1]!==-1)){
        g.over=true; const t=g.res.map(r=>{ const v=total(r); return v==null?Infinity:v; }); const mn=Math.min(...t);
        g.winner = g.names.length===1 ? (mn<Infinity?0:-2) : mn===Infinity ? -1 : t.filter(x=>x===mn).length>1 ? -1 : t.indexOf(mn); }
      return true; },
    aiSeat(){ return null; },
    effects(prev,d){ if(d.last&&(!prev.last||prev.last.t!==d.last.t)&&d.last.seat!=null&&d.last.seat!==meSeat()&&d.names.length>1) toast(`${bare(pname(d.last.seat))} i mål: ${d.last.ms===null?'ur 😬':fmt(d.last.ms/1000)}`,2000); },
    html(){
      const g=G, me=meSeat(), f=x=>x===-1||x===undefined?'–':x===null?'ur':fmt(x/1000);
      let over='';
      const table=()=>g.names.map((n,i)=>{ const r=g.res[i]; return `<div class="sl-res ${g.over&&g.winner===i?'win':''}"><b>${esc(bare(n))}</b><span>${f(r[0])}${g.run===2||g.over?` · ${f(r[1])}`:''}${g.over?` = <b>${f(total(r))}</b>`:''}</span></div>`; }).join('');
      if(g.over){ const solo=g.names.length===1, tt=total(g.res[0]);
        const B=bestOf(0);
        over=`<div class="sl-over"><div class="gover ${solo?(tt!=null?'won':'lost'):g.winner===me?'won':g.winner===-1?'tie':'lost'}"><div class="gi">${solo?(tt!=null?'⛷️':'😬'):g.winner===me?'🏆':g.winner===-1?'🤝':'🎿'}</div>
          <h3>${solo?(tt!=null?'Båda åken klara!':'Ur!'):g.winner===me?'Du vann!':g.winner===-1?'Oavgjort':esc(bare(pname(g.winner)))+' vann'}</h3><p class="sl-pb">Åk 1 · åk 2 = totalt</p>${table()}
          ${g.std&&B.total?`<p class="sl-pb">Ditt rekord på standardsättningen här: <b>${fmt(B.total/1000)}</b></p>`:''}
          ${rpBtns()}<div class="gbtns"><button class="pri" data-g="rematch">🔄 Ny tävling</button><button data-act="lobby">🏠 Lobby</button></div></div></div>`; }
      else if(g.run===1 && runDone(g,0)){ const can = mode!=='online' || role==='host';
        over=`<div class="sl-over"><div class="gover tie"><div class="gi">⏱️</div><h3>Åk 1 klart</h3>${table()}
          <p class="sl-pb">Åk 2 har en ny bansättning${g.par?' och ni byter bana':''}.</p>
          ${rpBtns()}<div class="gbtns">${can?`<button class="pri" data-sl="next">▶️ Starta åk 2</button>`:'<p>Väntar på att värden startar åk 2…</p>'}</div></div></div>`; }
      return `<div class="sl-wrap ${R&&R.play?'rp-on'+(R.play.mode==='hl'?' rp-hl':''):''}"><div id="slHost" class="sl-host"></div>${DRONE.panel(DS)}<button class="sl-glb" data-sl="gl">${glLabel()}</button>${R&&R.play?REPLAY.bar('sl',R.play):''}${over}</div>
        <div class="ghint">${MOUNTAIN.VENUES[venueOf(g)].name}, ${MOUNTAIN.VENUES[venueOf(g)].title} · ${DISC[g.disc].name}${g.par?' · parallell':''} · ${g.std?'standardsättning':'ny bansättning'} · åk ${g.run} av 2 · Dra fingret åt sidan (eller ← →) för att svänga, släpp för att åka rakt – då går du ned i fartställning. ${g.pen?'Missad port +3 s.':'Missad port = ur.'} ${g.over?'':KIT.resignHTML()}</div>`; },
    mounted(){ mount(); }
  };

  /* ---------- meny ---------- */
  let mDisc=lsGet('sl_disc')||'gs', mPen=lsGet('sl_pen')!=='0';
  const segD=()=>Object.entries(DISC).map(([k,d])=>`<button data-sl="disc" data-v="${k}" class="${mDisc===k?'sel':''}">${k==='gs'?'🚩':'🎌'} ${d.name}</button>`).join('');
  const segP=()=>`<button data-sl="pen" data-v="1" class="${mPen?'sel':''}">+3 s straff</button><button data-sl="pen" data-v="0" class="${!mPen?'sel':''}">Riktiga regler: ur</button>`;
  let mStd=lsGet('sl_std')!=='0', mVen=MOUNTAIN.VENUES[lsGet('sl_ven')]?lsGet('sl_ven'):'bj', mtRaf=0;
  const segV=()=>Object.entries(MOUNTAIN.VENUES).map(([k,v])=>`<button data-sl="ven" data-v="${k}" class="${mVen===k?'sel':''}">${v.icon} ${v.name}<small>${v.title}</small></button>`).join('');
  function venInfo(){ const m=MOUNTAIN.get(mVen), dr=m.p.race[mDisc], z0=m.zOfDrop(dr); return `${m.D.fjall} · start ${Math.round(m.elev(z0))} m ö.h. · mål ${Math.round(m.elev(m.zFin))} m ö.h. · fallhöjd ${dr} m · ${m.zFin-z0} m lång`; }
  function mtLoop(){ cancelAnimationFrame(mtRaf); hamta(mVen); const tick=t=>{ const c=document.getElementById('slMt'); if(!c) return; let k3=false; try{ k3=typeof FKARTA!=='undefined'&&lsGet('sl_gl')!=='0'&&FKARTA.card(c,mVen,t/1000); }catch(e){} if(!k3) try{ MOUNTAIN.preview(c,mVen,t/1000); }catch(e){} mtRaf=requestAnimationFrame(tick); }; mtRaf=requestAnimationFrame(tick); }
  const segI=()=>`<button data-sl="intro" data-v="1" class="${introOn()?'sel':''}">🚁 På</button><button data-sl="intro" data-v="0" class="${!introOn()?'sel':''}">Av</button>`;
  // flygturen från menyn: samma tur som före tävlingen, men utan portar
  function flyMenu(){ const m=MOUNTAIN.get(mVen), dr=m.p.race[mDisc], z0=m.zOfDrop(dr), hs=m.elev(z0), hf=m.elev(m.zFin); FKARTA.intro({venue:mVen, wx:'sun', kick:DISC[mDisc].name, title:m.V.name, sub:m.V.title, drop:dr, z0, top:hs, bottom:hf, facts:[['Start',Math.round(hs)+' m'],['Mål',Math.round(hf)+' m'],['Fallhöjd',dr+' m'],['Längd',(m.zFin-z0)+' m']], alive:()=>!!document.getElementById('slMt')}); }
  const segS=()=>`<button data-sl="std" data-v="1" class="${mStd?'sel':''}">📌 Standardsättning</button><button data-sl="std" data-v="0" class="${!mStd?'sel':''}">🎲 Helt ny bana</button>`;
  /* ---------- egen bild till höjdpunkterna – sparas bara i den här enheten ---------- */
  let PHOTO=null; const loadPhoto=()=>{ const d=lsGet('sl_photo'); if(!d){ PHOTO=null; return; } const im=new Image(); im.onload=()=>{ PHOTO=im; }; im.src=d; }; loadPhoto();
  function pickPhoto(){ const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
    inp.onchange=()=>{ const f=inp.files&&inp.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>{ const im=new Image(); im.onload=()=>{
        const k=Math.min(1,1280/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height);
        let q=.85, d=c.toDataURL('image/jpeg',q); while(d.length>900000&&q>.4){ q-=.1; d=c.toDataURL('image/jpeg',q); }
        try{ lsSet('sl_photo',d); loadPhoto(); toast('📷 Bilden sparad i den här enheten'); }catch(e){ toast('Bilden var för stor att spara'); }
        const t=document.getElementById('slPh'); if(t) t.innerHTML=photoHTML(); }; im.src=rd.result; }; rd.readAsDataURL(f); };
    inp.click(); }
  const photoHTML=()=>{ const d=lsGet('sl_photo'); return d?`<img src="${d}" alt="" class="sl-ph"><button data-sl="phx">🗑 Ta bort</button><button data-sl="ph">📷 Byt</button>`:`<button data-sl="ph">📷 Välj en bild</button>`; };
  // bilden med långsam inzoomning (Ken Burns), som inledning och avslutning på höjdpunkterna
  function drawPhoto(k,title,sub,a){
    if(!PHOTO) return; const iw=PHOTO.width, ih=PHOTO.height, sc=Math.max(W/iw,H/ih)*(1+k*.08), fx=.45, fy=.5;
    const dw=iw*sc, dh=ih*sc, x=clamp(W/2-fx*dw,W-dw,0), y=clamp(H/2-fy*dh,H-dh,0);
    ctx.save(); ctx.globalAlpha=a; ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H); ctx.drawImage(PHOTO,x,y,dw,dh);
    const bar=H*.06, g=ctx.createLinearGradient(0,bar,0,bar+150); g.addColorStop(0,'rgba(2,6,23,.85)'); g.addColorStop(1,'rgba(2,6,23,0)'); ctx.fillStyle=g; ctx.fillRect(0,bar,W,150);
    ctx.fillStyle='#000'; ctx.fillRect(0,0,W,bar); ctx.fillRect(0,H-bar,W,bar);
    ctx.fillStyle='#facc15'; ctx.fillRect(22,bar+18,52,5); ctx.fillStyle='#fff'; ctx.font='900 26px system-ui'; ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.fillText(title,22,bar+54);
    ctx.font='700 14px system-ui'; ctx.fillStyle='#e2e8f0'; ctx.fillText(sub,22,bar+78); ctx.restore(); }
  const lvlName={easy:'🐣 Lätt',medium:'🙂 Medel',hard:'🧠 Svår'};
  let mLvl=lsGet('sl_lvl')||'medium';
  const segL=()=>Object.entries(lvlName).map(([k,l])=>`<button data-sl="lvl" data-v="${k}" class="${mLvl===k?'sel':''}">${l}</button>`).join('');
  const segU=()=>[['swe','🇸🇪 Team Sweden'],['own','🖤 Svart · turkos hjälm'],['red','❤️ Röd']].map(([k,l])=>`<button data-sl="suit" data-v="${k}" class="${(lsGet('sl_suit')||'swe')===k?'sel':''}">${l}</button>`).join('');
  function bestLine(){ const f=k=>{ try{ const b=JSON.parse(lsGet(k)); return b&&b.total?fmt(b.total/1000):'–'; }catch(e){ return '–'; } }; return `Rekord här med standardsättning (två åk): storslalom ${f(`sl_best5_${mVen}_gs_r0`)} · slalom ${f(`sl_best5_${mVen}_sl_r0`)}`; }
  GINFO.slalom.menu=function(){
    openModal(`<h3>⛷️ Slalom – Björnrike och Åre</h3><p>Två åk med olika bansättning – lägst sammanlagd tid vinner. Dra fingret åt sidan för att svänga; släpp och åk rakt så går du ned i fartställning.</p>
      <label>Backe</label><div class="seg sl-ven" id="slV">${segV()}</div><div class="sl-mtw"><canvas id="slMt" class="sl-mt" width="720" height="${window.innerWidth<560?500:400}"></canvas>${typeof FKARTA!=='undefined'&&FKARTA.can()?'<button data-sl="fly" class="sl-fly">🚁 Flyg över backen</button>':''}</div><div class="setnote" id="slVi">${venInfo()}</div>${typeof FKARTA!=='undefined'?'<div class="setnote sl-src">Höjddata i kartan: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0. Pister och hus: © OpenStreetMap-bidragsgivare, ODbL.</div>':''}
      <label>Ditt namn</label><input id="nm" maxlength="14" value="${esc(lsGet('ry_name')||'')}" placeholder="Ditt namn">
      <label>Gren</label><div class="seg" id="slD">${segD()}</div>
      <label>Bana</label><div class="seg" id="slS">${segS()}</div>
      <label>Flygtur före start</label><div class="seg" id="slI">${segI()}</div>
      <label>Missad port</label><div class="seg" id="slP">${segP()}</div>
      <label>Datorns nivå (parallellslalom)</label><div class="seg" id="slL">${segL()}</div>
      <label>Din dräkt</label><div class="seg" id="slU">${segU()}</div>
      <label>Egen bild till höjdpunkterna</label><div class="sl-phrow" id="slPh">${photoHTML()}</div><div class="setnote">Bilden sparas bara i den här enheten – den laddas aldrig upp eller skickas till någon.</div>
      <div class="setnote" id="slBl">${bestLine()}</div><div class="setnote">Banorna sätts enligt Svenska Skidförbundets regler för ungdom (U14), av olika bansättare med egen stil.</div>
      <div class="btns" style="flex-direction:column"><button class="pri" data-sl="solo">⏱️ Åk ensam mot klockan</button>${DUEL.btn('slalom')}
        <button class="pri" data-sl="ai" style="background:linear-gradient(135deg,#ef4444,#2563eb)">🤖 Parallellslalom mot datorn</button>
        <button class="pri" data-sl="host" style="background:linear-gradient(135deg,#f472b6,#a855f7)">🚀 Parallellslalom mot en kompis</button>
        <button data-act="close">Avbryt</button></div>`,'slmenu'); mtLoop(); };
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-sl]'); if(!b) return; const a=b.dataset.sl, nm=(document.getElementById('nm')?.value||'').trim();
    if(a==='gl'){ GLON=!GLON; lsSet('sl_gl',GLON?'1':'0'); glSync(true); fit(); sfx.bubble(); return; }
    if(a==='suit'){ lsSet('sl_suit',b.dataset.v); document.getElementById('slU').innerHTML=segU(); sfx.bubble(); return; }
    if(a==='ph'){ pickPhoto(); return; }
    if(a==='phx'){ try{ localStorage.removeItem((typeof DEV!=='undefined'&&DEV?'dev:':'')+'sl_photo'); }catch(e){} lsSet('sl_photo',''); loadPhoto(); document.getElementById('slPh').innerHTML=photoHTML(); return; }
    if(a==='ven'){ mVen=b.dataset.v; lsSet('sl_ven',mVen); document.getElementById('slV').innerHTML=segV(); document.getElementById('slVi').textContent=venInfo(); document.getElementById('slBl').textContent=bestLine(); sfx.bubble(); return; }
    if(a==='disc'){ mDisc=b.dataset.v; lsSet('sl_disc',mDisc); document.getElementById('slD').innerHTML=segD(); const vi=document.getElementById('slVi'); if(vi) vi.textContent=venInfo(); sfx.bubble(); return; }
    if(a==='pen'){ mPen=b.dataset.v==='1'; lsSet('sl_pen',mPen?'1':'0'); document.getElementById('slP').innerHTML=segP(); sfx.bubble(); return; }
    if(a==='intro'){ lsSet('sl_intro',b.dataset.v); document.getElementById('slI').innerHTML=segI(); sfx.bubble(); return; }
    if(a==='fly'){ unlockAudio(); flyMenu(); return; }
    if(a==='std'){ mStd=b.dataset.v==='1'; lsSet('sl_std',mStd?'1':'0'); document.getElementById('slS').innerHTML=segS(); sfx.bubble(); return; }
    if(a==='next'){ unlockAudio(); if(R) { R.play=null; R.camO=false; } doAct({type:'next'}); return; }
    if(a==='rp'||a==='hl'){ unlockAudio(); startPlay(a==='rp'?'replay':'hl'); return; }
    if(a==='cam'){ toggleCam(); return; }
    if(a==='lvl'){ mLvl=b.dataset.v; lsSet('sl_lvl',mLvl); document.getElementById('slL').innerHTML=segL(); sfx.bubble(); return; }
    const n=nm||'Du'; lsSet('ry_name',n); unlockAudio();
    if(a==='solo'){ pend={disc:mDisc,par:false,pen:mPen,std:mStd,venue:mVen}; fresh=true; KIT.startSolo('slalom',n); return; }
    if(a==='ai'){ pend={disc:mDisc,par:true,pen:mPen,std:mStd,venue:mVen}; fresh=true; startGameLocal('slalom',n,mLvl,1); return; }
    if(a==='host'){ if(!nm){ toast('Skriv ditt namn 🐬'); return; } pend={disc:mDisc,par:true,pen:mPen,std:mStd,venue:mVen}; fresh=true; closeModal(); hostGame(n,'free','slalom'); return; } });
  GINFO.slalom.duel=n=>{ pend={disc:mDisc,par:false,pen:mPen,std:mStd,venue:mVen}; fresh=true; KIT.startSolo('slalom',n); };

  const st=document.createElement('style'); st.textContent=`
.sl-wrap{position:relative;margin:0 auto}
.sl-host{display:flex;justify-content:center;position:relative;z-index:0}
.sl-glc{position:absolute;left:0;top:0;border-radius:16px;display:none}
.sl-cv{position:relative;z-index:1}
.sl-glb{position:absolute;left:8px;bottom:88px;padding:7px 11px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,42,.6);color:#fff;font-size:12.5px;font-weight:700;z-index:3;touch-action:manipulation}
.rp-on .sl-glb{display:none}
.sl-cv{display:block;border-radius:16px;touch-action:none;-webkit-user-select:none;user-select:none;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.sl-over{position:absolute;top:0;right:0;bottom:0;left:0;display:grid;place-items:center;padding:14px;background:rgba(15,23,42,.25)}
.sl-over .gover{max-width:330px;width:100%;background:rgba(11,16,40,.9);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.sl-res{display:flex;justify-content:space-between;padding:6px 12px;border-radius:10px;background:rgba(255,255,255,.06);margin:4px 0;font-variant-numeric:tabular-nums}
.sl-res.win{background:rgba(250,204,21,.2);border:1px solid var(--gold)}
.sl-pb{font-size:13px;opacity:.85}
.sl-phrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.sl-ph{width:64px;height:48px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,255,255,.3)}
.sl-ven button{display:flex;flex-direction:column;align-items:center;line-height:1.15}.sl-ven small{font-size:11px;opacity:.8;font-weight:600}
.sl-mt{display:block;width:100%;height:auto;border-radius:14px;margin:8px 0 2px;background:#4f86d4}
.sl-mtw{position:relative}.sl-src{font-size:11px;opacity:.75;margin-top:2px}.sl-fly{position:absolute;left:10px;bottom:10px;min-height:44px;padding:9px 15px;border-radius:22px;border:0;background:rgba(10,20,52,.74);color:#fff;font-weight:600;font-size:15px}
.sl-cam{position:absolute;right:12px;bottom:48px;padding:7px 11px;border-radius:12px;border:1px solid rgba(255,255,255,.35);background:rgba(15,23,42,.6);color:#fff;font-size:12.5px;font-weight:700;z-index:2}`; document.head.appendChild(st);

  return { net:onNet, __test:(typeof DEV!=='undefined'&&DEV)?{glt:()=>GLT,apexes,linePts,lineS,dyeArcs,crossed,loc,pt,zAt,lenAt,dirAt,setCourse,checkCourse,physics,aiInput,DISC,RULES,run:()=>R,newRun,mid,AILV,terrain:()=>T,gy,polesOf}:undefined };
})();

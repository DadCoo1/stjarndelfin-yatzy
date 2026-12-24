/* RACE3D – Sommarvägen som riktig 3D-värld. Spelets väg (segment, kurvor, backar, trafik, krockar) är densamma som förut;
   här byggs landskapet runt den. Allt läggs ut i "vägens mått" – meter i sidled, höjd, meter längs vägen – och grafikkortet
   böjer det efter vägens mittlinje. Världen byggs i bitar framför bilen och städas bort bakom.
   1 segment = 1 meter, halva vägen = 6 meter. */
const RACE3D=(()=>{
  const SEG=200, HW=6, YS=.0018, KC=1/333, CH=48, AHEAD=560, BACK=36, WN=640, PZL=839/200, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sm=(a,b,v)=>{ const t=clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
  let G=null, cv=null, dead=false, T=null, chunks=new Map(), at=null, GP=null, cars={}, back=[], pcar=null, cam=null, skid=null, dec=null, clock=0, lastS=0, lastH=0, sceneId=0, wst={}, queue=[];
  const rng=s=>SLGL.rng(s);
  const hh=(i,j)=>{ let h=(i*374761393+j*668265263)|0; h=(h^(h>>>13))*1274126177|0; return ((h^(h>>>16))>>>0)/4294967296; };
  const ns=(x,y)=>{ const i=Math.floor(x), j=Math.floor(y), a=x-i, b=y-j, u=a*a*(3-2*a), v=b*b*(3-2*b), p=hh(i,j), q=hh(i,j+1); return lerp(p+(hh(i+1,j)-p)*u,q+(hh(i+1,j+1)-q)*u,v); };

  /* ---------- ljuset i varje etapp ---------- */
  const LOOK=[
    {zen:[.20,.48,.88],hor:[.80,.91,.98],sunC:[1,.95,.85],sunI:4.2,ambI:1.15,exp:.74,cloud:.50,gnd:[.50,.49,.40],glow:.14,shaft:.45,sat:1.16,con:1.08,vig:.32,az:-.62,el:.70,fog:.0013},
    {zen:[.24,.51,.88],hor:[.90,.95,.95],sunC:[1,.91,.72],sunI:4.2,ambI:1.1,exp:.76,cloud:.52,gnd:[.36,.42,.20],glow:.16,shaft:.60,sat:1.17,con:1.08,vig:.34,az:.70,el:.58,fog:.0015},
    {zen:[.34,.38,.62],hor:[.98,.80,.62],sunC:[1,.72,.42],sunI:4.6,ambI:1.0,exp:.74,cloud:.52,gnd:[.40,.30,.18],glow:.15,shaft:.95,sat:1.12,con:1.08,vig:.42,tint:[1.01,1,.99],az:.24,el:.26,fog:.0018},
    {zen:[.22,.45,.82],hor:[.82,.90,.97],sunC:[1,.94,.84],sunI:4.0,ambI:1.0,exp:.60,cloud:.44,gnd:[.84,.88,.95],glow:.14,shaft:.55,sat:1.10,con:1.08,vig:.24,az:-.62,el:.50,fog:.0017},
    {zen:[.05,.055,.17],hor:[.40,.19,.40],sunC:[.60,.70,1],sunI:.45,ambI:1.35,exp:1.35,cloud:.45,gnd:[.14,.13,.20],glow:.3,shaft:0,sat:1.18,con:1.10,vig:.42,bloom:.12,tint:[1.0,.99,1.04],star:.7,moon:1,az:.42,el:.42,fog:.0024} ];
  const WET=[0,0,.0,.12,1], SNOW=[0,0,0,1,0];

  /* ---------- vägens form ---------- */
  let HD=null, YY=null, sea=0, N=0;
  function build(segs,stageStart,TT){ T={segs,stageStart,names:TT}; N=segs.length; HD=new Float64Array(N+1); YY=new Float32Array(N+1); for(let i=0;i<N;i++){ HD[i+1]=HD[i]+segs[i].curve*KC; YY[i]=segs[i].p1.w.y*YS; } YY[N]=YY[N-1]; sea=1e9; const e0=stageStart[1]||N; for(let i=0;i<e0+60&&i<N;i++) sea=Math.min(sea,YY[i]); sea-=3.4; if(G) flush(); sceneId++; }
  const yAt=s=>{ const i=clamp(Math.floor(s),0,N-1); return lerp(YY[i],YY[i+1],clamp(s-i,0,1)); }, hAt=s=>{ const i=clamp(Math.floor(s),0,N-1); return lerp(HD[i],HD[i+1],clamp(s-i,0,1)); };
  const RD=new Float32Array(WN*4); let rb=0, HR=0;
  function roadData(s0){ rb=Math.floor(s0)-BACK; HR=hAt(s0); const Y0=yAt(s0), th=i=>1.2*Math.tanh((HD[clamp(i,0,N)]+(i>N?0:0)-HR)/1.2), i0=Math.floor(s0), fr=s0-i0; let x=0,z=0; const a0=th(i0), a1=th(i0+1); x=-Math.sin((a0)/2)*fr; z=-fr*Math.cos(a0/2);
    let X=x, Z=z; for(let i=i0;i<rb+WN;i++){ const o=(i-rb)*4, a=th(i), b=th(i+1); RD[o]=X; RD[o+1]=(i<=N?YY[clamp(i,0,N)]:YY[N])-Y0; RD[o+2]=Z; RD[o+3]=a; X+=Math.sin((a+b)/2); Z+=Math.cos((a+b)/2); } X=x; Z=z; for(let i=i0-1;i>=rb;i--){ const o=(i-rb)*4, a=th(i), b=th(i+1); X-=Math.sin((a+b)/2); Z-=Math.cos((a+b)/2); RD[o]=X; RD[o+1]=YY[clamp(i,0,N)]-Y0; RD[o+2]=Z; RD[o+3]=a; } void a1; G.setRoad(RD,WN); }
  // punkt i vägens mått → världen (samma räkning som i grafikkortet)
  function W3(lat,h,s,o){ const f=clamp(s-rb,0,WN-1.01), i=Math.floor(f), t=f-i, a=i*4, b=a+4, x=lerp(RD[a],RD[b],t), y=lerp(RD[a+1],RD[b+1],t), z=lerp(RD[a+2],RD[b+2],t), th=lerp(RD[a+3],RD[b+3],t), nl=clamp(lat,-13,13); o=o||[]; o[0]=x+Math.cos(th)*nl+lat-nl; o[1]=y+h; o[2]=z-Math.sin(th)*nl; o[3]=th; o[4]=RD[b+1]-RD[a+1]; return o; }

  /* ---------- landskapet: höjd och färg ---------- */
  const seg=i=>T.segs[clamp(Math.floor(i),0,N-1)];
  function hOf(t,lat,s){ const d=Math.abs(lat)-7.2, R=lat>0; if(d<=0) return -.04; const dk=-.42*Math.sin(clamp(d/4.2,0,1)*Math.PI);
    if(t===0){ if(!R){ const k=sm(9,40,d), hs=sea-yAt(s); return lerp(dk+(ns(lat*.12,s*.12)-.4)*1.5*sm(3,12,d),hs-2.6,k)+(ns(lat*.21+9,s*.17)-.42)*4.4*sm(6,16,d)*(1-sm(34,60,d)); } return dk+sm(5,26,d)*(ns(lat*.055,s*.045)*10-2.2)+sm(40,220,d)*(ns(lat*.012+3,s*.011)*42-6); }
    if(t===1) return dk+(ns(lat*.05,s*.04)-.42)*2.6*sm(4,22,d)+sm(50,300,d)*(ns(lat*.010+7,s*.009)*40-7);
    if(t===2) return dk+sm(4,30,d)*(ns(lat*.05+5,s*.045)*6.5-1.8)+sm(40,260,d)*(ns(lat*.012+1,s*.012)*62-10);
    if(t===3){ const w=(ns(s*.09,R?3:8)-.5)*.5; return .95*Math.exp(-Math.pow((d-1.5-w)/1.05,2))*(.7+.6*ns(s*.3,R?1:2))+sm(5,30,d)*(ns(lat*.06,s*.05)*4.2-1.2)+sm(36,330,d)*(Math.pow(ns(lat*.011+4,s*.010),1.5)*190+ns(lat*.03,s*.03)*16-8); }
    return d<.25?-.04:.16; }
  const COL=[(d,R,n)=>R||d<20?[.44+n*.10,.43+n*.06,.25+n*.04]:[.60,.55,.44],(d,R,n)=>[.31+n*.08,.42+n*.05,.13+n*.03],(d,R,n)=>[.45+n*.10,.31+n*.05,.12],()=>[.95,.965,.985],()=>[.27,.27,.29]], MAT=[12,12,12,2,0];
  const LAT=[7.2,8.1,9.2,10.6,12.4,14.6,17.4,21,25.5,31,38,47,58,73,93,120,158,210,290,400];
  function height(lat,s){ const q=seg(s), a=hOf(q.t,lat,s); return q.k<1?lerp(hOf(q.t-1,lat,s),a,q.k):a; }

  /* ---------- modeller och textbild ---------- */
  function models(){ const M=SLGL.MODELS, m=(k,f)=>G.model(k,f); for(let v=0;v<2;v++) for(let l=0;l<3;l++){ m('sp'+v+l,B=>M.spruce(B,l,false,v)); m('ss'+v+l,B=>M.spruce(B,l,true,v)); m('pi'+v+l,B=>M.pine(B,l,false,v)); m('ps'+v+l,B=>M.pine(B,l,true,v)); m('bi'+v+l,B=>M.birch(B,l,2,v)); m('ba'+v+l,B=>M.birch(B,l,3,v)); m('bf'+v+l,B=>M.birch(B,l,8,v)); m('tc'+v+l,B=>M.birch(B,l,4,v)); }
    m('gr0',B=>M.tuft(B,5,.42,.62,3)); m('gr1',B=>M.tuft(B,5,.60,.85,2)); m('fl0',B=>M.tuft(B,6,.45,.72,3)); m('dr0',B=>M.tuft(B,7,.42,.66,3)); m('bu0',B=>{ const r=rng(4); for(let k=0;k<6;k++) M.puff(B,[(r()-.5)*1.1,.45+r()*.4,(r()-.5)*1.1],.62,4,.85,r,3); }); m('bg0',B=>{ const r=rng(6); for(let k=0;k<6;k++) M.puff(B,[(r()-.5)*1.1,.45+r()*.4,(r()-.5)*1.1],.62,2,.85,r,3); });
    for(let v=0;v<3;v++) m('ro'+v,B=>{ const r=rng(60+v), P=[], nj=9, ni=14, ax=.5, ph=r()*9; for(let j=0;j<=nj;j++){ const t=j/nj*Math.PI*.62, row=[]; for(let i=0;i<=ni;i++){ const a=(i%ni)/ni*6.2832, c=Math.cos(a), s=Math.sin(a), k=(.78+.44*ns(c*1.5+ph+3,s*1.5+t*1.6+ph))*(1-.10*Math.cos(a*2+ph)); row.push([c*Math.sin(t)*ax*k*1.02,Math.max(-.12,(Math.cos(t)*.44+.02)*k*(v===2?.62:1)),s*Math.sin(t)*ax*k*.86]); } P.push(row); } B.loft(P,()=>[.60,.54,.50],()=>13); });
    for(let p=0;p<3;p++) for(let l=0;l<2;l++) m('fan'+p+l,B=>M.fan(B,p,l));
    m('post',B=>{ B.box(-.055,.055,-.2,.98,-.03,.03,[.93,.93,.93],0); B.box(-.058,.058,.72,.86,-.033,.033,[.03,.03,.03],0); B.box(-.03,.03,.75,.83,-.037,-.034,[.55,.42,.20],8); });
    m('pole',B=>{ for(let k=0;k<6;k++) B.cone([0,k*.4-.2,0],[0,k*.4+.2,0],.035,.035,k%2?[.05,.05,.05]:[.95,.32,.04],19,7); });
    m('lamp',B=>{ B.cone([0,-.2,0],[0,.6,0],.13,.11,[.13,.14,.16],19,10); B.cone([0,.6,0],[0,7.4,0],.075,.05,[.16,.17,.19],19,8); let p=[0,7.4,0]; for(let k=1;k<=6;k++){ const a=k/6*1.5, q=[Math.sin(a)*1.3,7.4+(1-Math.cos(a))*.35,0]; B.cone(p,q,.045,.04,[.16,.17,.19],19,6); p=q; } B.ellip([1.6,7.70,0],[.42,.09,.17],[.14,.15,.17],19,10,5); B.box(1.28,1.92,7.60,7.63,-.13,.13,[1.35,1.05,.62],8); }); }
  function atlas(){ if(at) return at; const A=GFXKIT.atlas(1024), F='Fredoka, system-ui, sans-serif'; const gate=(k,txt,c1,c2,ck)=>A[k]=A.put(k,840,104,(g,w,h)=>{ const q=g.createLinearGradient(0,0,0,h); q.addColorStop(0,c1); q.addColorStop(1,c2); g.fillStyle=q; g.fillRect(0,0,w,h); if(ck) for(let x=0;x<w;x+=14) for(const y of [0,14,h-28,h-14]){ g.fillStyle=((x/14+y/14)|0)%2?'#0b0b0f':'#ffffff'; g.fillRect(x,y,14,14); } g.fillStyle='#fff'; g.font=`700 62px ${F}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,w/2,h/2+3); });
    gate('start','START','#16a34a','#0d6b32'); gate('check','CHECKPOINT','#2563eb','#152f7a',1); gate('goal','MÅL','#e11d48','#8b1033',1);
    const neon=(k,t,c)=>A[k]=A.put(k,300,120,(g,w,h)=>{ g.fillStyle='#07060f'; g.fillRect(0,0,w,h); g.strokeStyle=c; g.lineWidth=5; g.shadowColor=c; g.shadowBlur=16; g.beginPath(); g.roundRect(12,12,w-24,h-24,16); g.stroke(); g.font=`700 60px ${F}`; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=c; g.fillText(t,w/2,h/2+3); g.shadowBlur=5; g.fillStyle='#ffffff'; g.globalAlpha=.65; g.fillText(t,w/2,h/2+3); });
    [['PIZZA','#ff4fa3'],['BIO','#22e3ff'],['KIOSK','#b2ff3a'],['HOTELL','#ffc928'],['GLASS','#ff8a5c'],['ARKAD','#9b7bff'],['DELFIN','#38b6ff'],['CAFÉ','#ffd166']].forEach(([t,c],i)=>neon('neon'+i,t,c));
    A.moose=A.put('moose',150,136,(g,w,h)=>{ g.fillStyle='#c81e1e'; g.beginPath(); g.moveTo(w/2,2); g.lineTo(w-3,h-4); g.lineTo(3,h-4); g.fill(); g.fillStyle='#f7c520'; g.beginPath(); g.moveTo(w/2,26); g.lineTo(w-24,h-16); g.lineTo(24,h-16); g.fill(); g.fillStyle='#111'; g.beginPath(); g.ellipse(w/2+6,h*.66,21,10,0,0,7); g.fill(); for(const x of [-10,-3,17,24]) g.fillRect(w/2+x,h*.68,4,20); g.beginPath(); g.ellipse(w/2-20,h*.55,10,6,.5,0,7); g.fill(); g.fillRect(w/2-17,h*.55,9,12); g.fillRect(w/2-28,h*.42,3,10); g.fillRect(w/2-18,h*.40,3,11); g.fillRect(w/2-31,h*.42,17,3); });
    const sg=(k,t,s2)=>A[k]=A.put(k,300,150,(g,w,h)=>{ g.fillStyle='#0b4ea2'; g.beginPath(); g.roundRect(0,0,w,h,14); g.fill(); g.strokeStyle='#fff'; g.lineWidth=6; g.beginPath(); g.roundRect(7,7,w-14,h-14,10); g.stroke(); g.fillStyle='#fff'; g.font=`700 44px ${F}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,w/2,h*.36); g.font=`600 30px ${F}`; g.fillText(s2,w/2,h*.72); }); sg('sg0','Midsommar','↑ 2 km'); sg('sg1','Höstskogen','↑ 2 km'); sg('sg2','Fjällen','↑ 2 km'); sg('sg3','Storstan','↑ 2 km');
    return at=A; }

  /* ---------- en bit av världen ---------- */
  function chunk(c){ const s0=c*CH, s1=Math.min(N-2,s0+CH), r=rng(c*7919+13), A=atlas(), items=[], I={}, B=new SLGL.Builder(9000), Rf=new SLGL.Builder(3000), q0=seg(s0+CH/2), t=q0.t, put=(k,x,h,s,z,ry,cl)=>{ (I[k]||(I[k]=[])).push(x,h,s,z,ry==null?r()*6.283:ry,cl?cl[0]:1,cl?cl[1]:1,cl?cl[2]:1); }, own=(l,o)=>{ for(const m of l){ Object.assign(m,o||{}); items.push(m); } }, rows=Math.max(2,Math.round((s1-s0)/2)+1), ds=(s1-s0)/(rows-1);
    if(s1<=s0) return items;
    // vägbanan och marken på båda sidor
    { const X=[-7.7,-6,-3,0,3,6,7.7]; own(G.addGrid(X.length,rows,(i,j,o)=>{ o.x=X[i]; o.z=s0+j*ds; o.y=.0; o.r=o.g=o.b=1; o.m=11; o.nx=0; o.ny=1; o.nz=0; },null,{normals:1,bend:1,band:999}),{road:1}); }
    for(const sd of [-1,1]){ const n=LAT.length; own(G.addGrid(n,rows,(i,j,o)=>{ const l=LAT[i]*sd, s=s0+j*ds, h=height(l,s), e=Math.max(.6,LAT[i]*.06), dx=(height(l+e,s)-height(l-e,s))/(2*e), dz=(height(l,s+1.5)-height(l,s-1.5))/3, L=Math.hypot(dx,1,dz), q=seg(s), v=ns(l*.08+20,s*.08), d=LAT[i]-7.2, a=COL[q.t](d,sd>0,v), k=q.k; o.x=l; o.y=h; o.z=s; o.nx=-dx/L; o.ny=1/L; o.nz=-dz/L; if(k<1){ const b=COL[q.t-1](d,sd>0,v); o.r=lerp(b[0],a[0],k); o.g=lerp(b[1],a[1],k); o.b=lerp(b[2],a[2],k); } else { o.r=a[0]; o.g=a[1]; o.b=a[2]; } o.m=k>.5||q.t===0?MAT[q.t]:MAT[q.t-1]; },null,{normals:1,bend:1,band:999,cast:t===0})); }
    // havet på vänster sida längs kusten
    if(t===0||(t===1&&q0.k<1)){ const X=[-19,-24,-30,-40,-60,-100,-180,-320,-520]; own(G.addGrid(X.length,rows,(i,j,o)=>{ o.x=X[i]; o.z=s0+j*ds; o.y=sea-yAt(o.z); const k=sm(22,70,-X[i]); o.r=lerp(.16,.03,k); o.g=lerp(.46,.20,k); o.b=lerp(.46,.30,k); o.m=14; o.nx=0; o.ny=1; o.nz=0; },null,{normals:1,bend:1,band:999})); }
    const H=(l,s)=>height(l,s), tone=(a,b)=>{ const v=a+r()*(b-a); return [v*(.94+r()*.12),v,v*(.92+r()*.12)]; }, busy=[];
    // spelets föremål (samma lägen som krockarna räknar med)
    for(let i=Math.floor(s0);i<s1;i++) for(const sp of T.segs[i].sprites){ const k=sp.s.name||'', w=sp.s.ww/2000*HW, S=Math.sign(sp.off), l=(sp.off+S*sp.s.ww/4000)*HW, s=i+.5, h=H(l,s)-.05; if(k[0]==='g'&&/^g[A-Z]/.test(k)){ gate(B,A,k,s); if(k!=='gStart'||1) crowd(put,s,r); continue; } busy.push([l,s,w]); thing(B,Rf,A,put,k,l,h,s,w,S,r,H); }
    const free=(l,s,m)=>!busy.some(b=>Math.abs(b[0]-l)<b[2]*.5+m&&Math.abs(b[1]-s)<b[2]*.5+m), side=()=>r()<.5?-1:1;
    const sc=(n,f)=>{ for(let i=0;i<n;i++){ const s=s0+r()*(s1-s0), q=seg(s); f(s,q.k<1&&r()>q.k?q.t-1:q.t,side()); } };
    // växter nära vägen
    sc(1050,(s,t,S)=>{ if(t===4||t===3) return; const d=.9+Math.pow(r(),1.35)*(t===1?30:22), l=S*(7.2+d); if(t===0&&S<0&&d>13) return; const h=H(l,s)-.03, z=.75+r()*.75; if(t===1) put(r()<.16?'fl0':'gr0',l,h,s,z*1.05,null,tone(.85,1.25)); else if(t===0) put(r()<.62?'dr0':'gr0',l,h,s,z,null,tone(.75,1.1)); else put(r()<.55?'dr0':'gr0',l,h,s,z*.95,null,[1.0+r()*.35,.72+r()*.25,.45]); });
    // träd och buskar
    sc(t===2?120:t===1?84:t===3?56:t===0?60:0,(s,t,S)=>{ if(t===4) return; const far=r()<.55, d=far?34+r()*170:(t===2?8:t===1?10:13)+Math.pow(r(),1.2)*40, l=S*(7.2+d); if(t===0&&S<0) return; if(t===1&&!far&&r()<.45) return; if(!free(l,s,3)) return; const h=H(l,s)-.15, z=.8+r()*.65, v=r()<.5?0:1, u=r();
      if(t===0){ if(u<.45) put('ro'+(u*7|0)%3,l,h-.2,s,2+r()*6,null,[.95+r()*.2,.93,.9]); else if(u<.75) put('pi'+v,l,h,s,z*.62,null,tone(.85,1.1)); else put('bg0',l,h,s,.9+r()*.9,null,tone(.7,1)); }
      else if(t===1) u<.62||far&&u<.5?put('bi'+v,l,h,s,z*(far?1.1:.95),null,tone(.85,1.15)):u<.9?put('sp'+v,l,h,s,z*1.15,null,tone(.75,1.05)):put('bg0',l,h,s,1+r(),null,tone(.8,1.1));
      else if(t===2) u<.52?put('ba'+v,l,h,s,z,null,[1+r()*.25,.80+r()*.35,.8]):u<.84?put('sp'+v,l,h,s,z*1.25,null,tone(.7,1)):put('pi'+v,l,h,s,z*1.05,null,tone(.75,1));
      else { if(d>150&&r()<.7) return; u<.64?put('ss'+v,l,h,s,z*.95,null,tone(.85,1.1)):u<.84?put('bf'+v,l,h,s,z*.72,null):put('ro'+(u*9|0)%3,l,h-.2,s,1.5+r()*4,null,[.75,.77,.82]); } });
    if(t===0) sc(26,(s,t,S)=>{ const d=8+r()*30, l=-(7.2+d); if(t===0&&free(l,s,2)) put('ro'+Math.floor(r()*3),l,H(l,s)-.35,s,1.6+Math.pow(r(),2)*8,null,[1.08,.98,.93]); });
    // kantstolpar, räcken och staket
    for(let s=Math.ceil(s0/25)*25;s<s1;s+=25){ const q=seg(s); for(const S of [-1,1]) if(q.t!==4) put(q.t===3?'pole':'post',S*7.0,q.t===3?0:-.03,s,q.t===3?1:.95,0); }
    const rail=(l,a,b)=>{ for(let s=a;s<b;s+=4){ const e=Math.min(b,s+4), h0=.0,h1=.0; B.box(l-.05,l+.05,-.3,.62,s-.06,s+.06,[.55,.57,.6],7); const x=l+.07; const P=(y,ss,dx)=>[x+dx,y,ss]; for(const [y0,y1,d0,d1] of [[.36,.44,.0,.05],[.44,.52,.05,.0],[.52,.60,.0,.05],[.60,.68,.05,.0]]) B.quad(P(y0+h0,s,d0),P(y0+h1,e,d0),P(y1+h1,e,d1),P(y1+h0,s,d1),[.62,.64,.67],7); } };
    if(t===0&&q0.k>=1) rail(-7.75,s0,s1);
    if(t===1&&c%3!==0){ const S=c%2?1:-1; for(let s=s0;s<s1-3;s+=3){ const l=S*13.2; if(!free(l,s,1.6)) continue; const h=H(l,s), g=H(l,s+3); B.cone([l,h-.3,s],[l,h+1.15,s],.05,.04,[.45,.40,.35],26,5); for(const y of [.45,.85]) B.cone([l,h+y,s],[l,g+y+.05,s+3],.032,.028,[.52,.47,.41],26,4); } }
    if(t===4) city(B,Rf,A,put,s0,s1,r,free,c);
    // skylt mot nästa etapp
    for(let k=1;k<5;k++){ const s=T.stageStart[k]-420; if(s>=s0&&s<s1){ const u=A['sg'+(k-1)]; for(const x of [7.9,10.1]) B.cone([x,-.5,s],[x,4.0,s],.05,.05,[.6,.62,.65],7,8); B.card([7.5,4.1,s-.06],[10.5,4.1,s-.06],[10.5,2.5,s-.06],[7.5,2.5,s-.06],[0,0,-1],...u,k===4?.0:0,22); } }
    if(B.n) own(G.addMesh(B,true,{split:0,bend:1}),{refl:t===4}); if(Rf.n) own(G.addMesh(Rf,false,{split:0,bend:1}),{refl:1});
    for(const k in I){ const a=I[k], k2=k.slice(0,2); if(k==='gr0'||k==='fl0'||k==='dr0') own(G.addInst([k],[],a,{split:0,bend:1,far:78})); else if(k2==='fa') own(G.addInst([k+'0',k+'1'],[22],a,{split:0,bend:1,crowd:true,far:220})); else if(k==='lamp') own(G.addInst([k],[],a,{split:0,bend:1,refl:1,cast:true})); else if(/^(sp|ss|pi|ps|bi|ba|bf|tc)/.test(k)) own(G.addInst([k+'0',k+'1',k+'2'],[34,120],a,{split:0,bend:1,cast:true,castLod:1})); else own(G.addInst([k],[],a,{split:0,bend:1,cast:k2==='ro'||k2==='bu'||k2==='bg',far:k==='post'?170:1e9})); }
    return items; }

  function gate(B,A,k,s){ const u=A[k==='gStart'?'start':k==='gCheck'?'check':'goal'], w=8.4, c=k==='gStart'?[.05,.45,.18]:k==='gCheck'?[.07,.18,.62]:[.70,.05,.16]; for(const S of [-1,1]){ const x=S*w; for(const [a,b] of [[-.32,-.32],[.32,-.32],[-.32,.32],[.32,.32]]) B.cone([x+a,-.3,s+b],[x+a,7.6,s+b],.05,.05,[.82,.84,.87],7,6); for(let q=0;q<9;q++) for(const e of [-.32,.32]){ B.cone([x-.32,q*.85,s+e],[x+.32,q*.85+.85,s+e],.024,.024,[.82,.84,.87],7,4); B.cone([x+e,q*.85,s-.32],[x+e,q*.85+.85,s+.32],.024,.024,[.82,.84,.87],7,4); } B.box(x-.6,x+.6,-.3,.5,s-.6,s+.6,c,19); }
    B.box(-w-.4,w+.4,5.4,7.6,s-.28,s+.28,c,19); for(const S of [-1,1]) B.card([-w,7.5,s+S*.30],[w,7.5,s+S*.30],[w,5.5,s+S*.30],[-w,5.5,s+S*.30],[0,0,S],S<0?u[0]:u[2],u[1],S<0?u[2]:u[0],u[3],.35,22); for(let q=0;q<12;q++) B.box(-w+q*1.5-.12,-w+q*1.5+.12,5.24,5.36,s-.36,s-.16,[1.3,1.15,.85],8); }
  // publik på läktare en bra bit från vägen
  function crowd(put,s,r){ for(const S of [-1,1]) for(let row=0;row<4;row++) for(let k=0;k<26;k++){ if(r()<.2) continue; const l=S*(20.5+row*1.05), ss=s-13+k+r()*.4; put('fan'+(r()<.2?2:r()<.55?1:0),l,height(l,ss)+row*.38,ss,.95+r()*.1,-S*1.5+(r()-.5)*.5,[[.80,.12,.2],[.12,.3,.76],[.9,.62,.1],[.1,.5,.28],[.9,.9,.92],[.14,.15,.2],[.45,.2,.6]][Math.floor(r()*7)]); } }

  function thing(B,Rf,A,put,k,l,h,s,w,S,r,H){ const y0=(a,b)=>Math.min(H(l-a,s-b),H(l+a,s-b),H(l-a,s+b),H(l+a,s+b)), ry=S>0?Math.PI/2:-Math.PI/2;
    if(k==='rock'||k==='rock2') put('ro'+Math.floor(r()*3),l,h-.15,s,w*1.08,null,[1.05+r()*.12,.97,.92]);
    else if(k==='birch') put('bi'+(r()<.5?0:1),l,h-.1,s,.95+r()*.2,null,[1+r()*.15,1.05,.95]); else if(k==='birchA') put('ba'+(r()<.5?0:1),l,h-.1,s,.95+r()*.2,null,[1.1,.9+r()*.3,.8]); else if(k==='pine') put('sp'+(r()<.5?0:1),l,h-.1,s,1.05+r()*.25,null,[.9,.95,.9]); else if(k==='pineS') put('ss'+(r()<.5?0:1),l,h-.1,s,1+r()*.25); else if(k==='treeC') put('tc'+(r()<.5?0:1),l,h,s,.78,null,[1,1,1]);
    else if(k==='stuga') GFXKIT.house(B,{x:l,y:y0(3.4,4)+.05,z:s,w:7.6,d:Math.min(w*.72,6.2),h:3.2,roof:2.6,ry,col:'#8f2418',tile:'#6e3222',mat:15});
    else if(k==='barn') GFXKIT.house(B,{x:l,y:y0(3,4)+.05,z:s,w:9,d:Math.min(w*.74,6.4),h:3.8,roof:3.1,ry,col:'#6b5f52',trim:'#574c42',tile:'#3a3734',mat:15,chim:0,dcol:'#3b332c'});
    else if(k==='cabin') GFXKIT.house(B,{x:l,y:y0(3,4)+.05,z:s,w:7,d:Math.min(w*.74,5.6),h:3,roof:2.4,ry,col:'#5b371d',trim:'#c9b28a',snow:1,mat:15});
    else if(k==='hut'){ const c=[['#2f86c4','#f4f6f8'],['#d1495b','#f4f6f8'],['#e6b93a','#f4f6f8']][Math.floor(r()*3)]; GFXKIT.house(B,{x:l,y:y0(1.2,1.2)+.05,z:s,w:2.6,d:2.4,h:2.3,roof:1.1,ry,col:c[0],trim:c[1],tile:'#3b4654',mat:15,chim:0}); }
    else if(k==='lighthouse'){ const y=h-.4, P=(a,b,c1,c2,cl)=>B.cone([l,y+a,s],[l,y+b,s],c1,c2,cl,0,20); P(-1,.8,1.75,1.65,[.45,.42,.4]); const R=v=>1.45-v*.055; for(let q=0;q<5;q++) P(.8+q*2.1,.8+q*2.1+2.1,R(q*2.1),R(q*2.1+2.1),q%2?[.78,.07,.07]:[.93,.93,.92]); P(11.3,11.5,1.35,1.35,[.12,.13,.15]); P(11.5,13,.72,.72,[.9,.75,.35]); B.cone([l,y+11.55,s],[l,y+12.95,s],.62,.62,[1.1,.85,.4],8,12); P(13,14.1,1.0,.05,[.72,.06,.06]); for(let q=0;q<10;q++){ const a=q/10*6.283; B.cone([l+Math.cos(a)*1.28,y+11.5,s+Math.sin(a)*1.28],[l+Math.cos(a)*1.28,y+12.3,s+Math.sin(a)*1.28],.02,.02,[.15,.15,.17],7,4); } }
    else if(k==='boat') sail(B,-(75+r()*230),s,r);
    else if(k==='stang'){ const y=h-.2; B.cone([l,y,s],[l,y+8.6,s],.12,.08,[.16,.34,.12],10?0:0,8); const q=rng(9), pf=(x,yy,sz)=>SLGL.MODELS.puff(B,[l+x,yy,s],sz,2,.9,q,2); for(let i=0;i<20;i++) pf(0,y+.4+i*.42,.30); for(let i=-6;i<=6;i++) pf(i*.36,y+6.3,.30); for(const d of [-1,1]) for(let i=0;i<11;i++){ const a=i/11*6.283; pf(d*1.7+Math.cos(a)*.62,y+5.35+Math.sin(a)*.72,.23); } for(let i=0;i<26;i++){ const a=q(); B.sphere([l+(q()-.5)*.4,y+.5+a*8,s-.22],.07,[[.96,.8,.1],[.94,.4,.65],[.97,.97,.97],[.3,.45,.9]][i%4],0,5,4); } }
    else if(k==='hay'){ for(let i=0;i<2;i++){ const x=l+(i-.5)*1.7, zz=s+(r()-.5)*1.5, y=H(x,zz)+.58; B.cone([x-.62,y,zz],[x+.62,y,zz],.64,.64,[.90,.91,.92],4,16); for(const e of [-1,1]) B.cone([x+e*.62,y,zz],[x+e*.68,y,zz],.64,.0,[.82,.83,.84],4,16); } }
    else if(k==='flag'){ B.cone([l,h-.3,s],[l,h+8.4,s],.075,.045,[.94,.94,.94],19,8); B.sphere([l,h+8.45,s],.11,[.95,.75,.2],7,8,6); flags.push([l,h+8.3,s]); }
    else if(k==='moose'){ B.cone([l,h-.3,s],[l,h+2.5,s],.04,.04,[.6,.62,.65],7,7); const u=A.moose; B.card([l-.62,h+2.75,s-.05],[l+.62,h+2.75,s-.05],[l+.62,h+1.65,s-.05],[l-.62,h+1.65,s-.05],[0,0,-1],...u,0,22); }
    else if(k==='reindeer') deer(B,l,H(l,s),s,r);
    else if(k==='snowbank') B.ellip([l,h-.1,s],[w*.42,.75,1.7],[.95,.965,.985],2,16,8);
    else if(k==='pole') put('pole',S*7.05,0,s,1,0);
    else if(k==='grass'){ for(let i=0;i<7;i++){ const x=l+(r()-.5)*2, z=s+(r()-.5)*2; put('dr0',x,H(x,z)-.03,z,1.2+r()*.6,null,[1,1,1]); } }
    else if(k==='flowers'){ for(let i=0;i<9;i++){ const x=l+(r()-.5)*2.4, z=s+(r()-.5)*2.4; put('fl0',x,H(x,z)-.03,z,1+r()*.6,null,[1.1,1.1,1.1]); } }
    else if(k==='lamp') put('lamp',S*7.7,.14,s,1,S>0?Math.PI:0);
    else if(/^neon/.test(k)){ const i=(+k[4]-1+Math.floor(r()*2)*4)%8, u=A['neon'+i], y=.16; B.cone([l,y,s],[l,y+3.6,s],.09,.08,[.14,.14,.17],19,8); B.box(l-1.55,l+1.55,y+3.5,y+4.95,s-.12,s+.12,[.05,.05,.08],19); Rf.card([l-1.5,y+4.9,s-.14],[l+1.5,y+4.9,s-.14],[l+1.5,y+3.56,s-.14],[l-1.5,y+3.56,s-.14],[0,0,-1],...u,1.15,22); }
    else if(/^bld/.test(k)) tower(B,Rf,A,l,s,Math.min(w*.92,11),10,14+r()*20,r,S); }
  let flags=[];
  function sail(B,l,s,r){ const y=sea-yAt(s), c=[[.93,.94,.95],[.10,.20,.42],[.75,.1,.1]][Math.floor(r()*3)], P=[]; for(let j=0;j<=6;j++){ const t=j/6, z=s-4+t*8, w=1.25*Math.sin(Math.PI*Math.min(1,.18+t*.82)); P.push([[l-w,y+.95,z],[l-w*.7,y-.2,z],[l+w*.7,y-.2,z],[l+w,y+.95,z]]); } B.loft(P,()=>c,()=>19,true); B.quad([l-1,y+.9,s-3],[l+1,y+.9,s-3],[l+.9,y+.9,s+3],[l-.9,y+.9,s+3],[.62,.45,.28],0); B.cone([l,y+.8,s+.5],[l,y+11,s+.5],.07,.05,[.85,.86,.88],7,6); const g=(a,b,c2)=>{ B.need(3); const n=[1,0,0]; for(const p of [a,b,c2]) B.v(p[0],p[1],p[2],...n,[.96,.96,.94],4); }; g([l+.3,y+1.7,s+.3],[l+.6,y+1.7,s-3.6],[l,y+10.8,s+.3]); g([l+.2,y+1.2,s+4],[l+.5,y+1.4,s+.8],[l,y+9.4,s+.7]); }
  function deer(B,l,y,s,r){ const f=[.36,.27,.20], w=[.80,.76,.70], a=r()<.5?-1:1, P=(x,h,z)=>[l+x*a,y+h,s+z]; B.ellip(P(0,1.0,0),[.62,.33,.27],f,0,12,8); B.ellip(P(.48,1.02,0),[.28,.33,.24],w,0,10,7); for(const [x,z] of [[-.45,-.14],[-.45,.14],[.42,-.14],[.42,.14]]){ B.cone(P(x,.95,z),P(x+.03,.5,z),.085,.05,f,0,6); B.cone(P(x+.03,.5,z),P(x,.0,z),.045,.035,[.22,.17,.13],0,6); } B.cone(P(.55,1.1,0),P(.92,1.42,0),.15,.10,w,0,8); B.ellip(P(1.08,1.44,0),[.20,.10,.09],f,0,9,6); B.sphere(P(1.25,1.41,0),.045,[.05,.04,.04],0,6,4); for(const z of [-1,1]){ let p=P(.98,1.52,z*.05); for(const q of [[.86,1.75,.16],[.92,2.0,.26],[1.1,2.18,.30]]){ const n=P(q[0],q[1],q[2]*z); B.cone(p,n,.022,.016,[.55,.46,.36],0,5); p=n; } B.cone(P(.90,1.88,z*.21),P(1.12,1.95,z*.2),.015,.008,[.55,.46,.36],0,4); } }

  /* ---------- storstan ---------- */
  function tower(B,Rf,A,l,s,w,d,h,r,S){ const c=[[.34,.24,.36],[.26,.28,.36],[.42,.32,.28],[.24,.22,.32],[.36,.34,.36]][Math.floor(r()*5)], x0=l-w/2, x1=l+w/2, z0=s-d/2, z1=s+d/2; B.box(x0,x1,0,h,z0,z1,c,17); B.box(x0-.15,x1+.15,h,h+.5,z0-.15,z1+.15,c.map(v=>v*.6),0); B.box(x0-.05,x1+.05,3.05,3.3,z0-.05,z1+.05,c.map(v=>v*.5),0); if(h>18){ B.box(l-w*.28,l+w*.28,h+.5,h+3.2,s-2.4,s+2.4,c.map(v=>v*.8),17); B.cone([l,h+3,s],[l,h+7,s],.06,.03,[.4,.4,.45],7,5); B.sphere([l,h+7,s],.14,[1.3,.05,.05],8,6,4); }
    // butiksfönster mot gatan
    const xf=S>0?x0-.04:x1+.04, n=[-S,0,0], k=Math.floor(d/3.2); for(let i=0;i<k;i++){ const a=z0+.4+i*(d-.4)/k, b=a+(d-.4)/k-.4, wc=[[1.05,.78,.45],[.6,.85,1.0],[1.0,.5,.75],[1.0,.9,.7]][Math.floor(r()*4)]; Rf.wall([xf,.5,a],[xf,.5,b],[xf,2.8,b],[xf,2.8,a],n,wc.map(v=>v*.62),8); B.quad([xf-S*.02,3.0,a],[xf-S*.02,3.0,b],[xf-S*1.1,2.65,b],[xf-S*1.1,2.65,a],[[.7,.1,.15],[.1,.35,.5],[.75,.55,.1]][i%3],4); }
    if(r()<.55){ const u=A['neon'+Math.floor(r()*8)], y=4.2+r()*4, X=xf-S*.05, a=s-1.7, b=s+1.7; Rf.card(S>0?[X-1.4,y+1.35,z0-.05]:[X,y+1.35,z0-.05],S>0?[X,y+1.35,z0-.05]:[X+1.4,y+1.35,z0-.05],S>0?[X,y,z0-.05]:[X+1.4,y,z0-.05],S>0?[X-1.4,y,z0-.05]:[X,y,z0-.05],[0,0,-1],...u,1.2,22); void a; void b; } }
  function city(B,Rf,A,put,s0,s1,r,free,c){ for(const S of [-1,1]){ B.box(Math.min(S*7.3,S*7.5),Math.max(S*7.3,S*7.5),-.1,.17,s0,s1,[.55,.55,.56],0);
      for(let s=s0+2;s<s1;){ const q=seg(s); if(q.t!==4||q.k<.35){ s+=8; continue; } const d=9+r()*7, w=10+r()*6, h=10+Math.pow(r(),2)*46, l=S*(20.5+w/2+r()*1.5); tower(B,Rf,A,l,s+d/2,w,d-.6,h,r,S); if(r()<.8){ const w2=14+r()*12, h2=26+r()*70, l2=S*(50+r()*30); const c2=[.22+r()*.12,.20+r()*.1,.28+r()*.1]; B.box(l2-w2/2,l2+w2/2,0,h2,s,s+d,c2,17); } s+=d; }
      for(let s=Math.ceil(s0/24)*24+12;s<s1;s+=24) if(seg(s).t===4&&free(S*10,s,2)){ if(r()<.6) put('tc'+(r()<.5?0:1),S*10.2,.1,s,.62,null,[1,1,1]); else { B.box(S*9.6-.3,S*9.6+.3,.16,1.1,s-.3,s+.3,[.08,.25,.16],19); } } } }

  /* ---------- horisonten: fjäll, skogsåsar, öar, stadens siluett ---------- */
  function backdrops(){ if(back.length) return; for(let t=0;t<5;t++){ const B=new SLGL.Builder(12000), r=rng(70+t), P=[], ring=(R0,R1,nr,na,hf,cf,m)=>{ const Q=[]; for(let j=0;j<=nr;j++){ const row=[], R=R0+(R1-R0)*j/nr; for(let i=0;i<=na;i++){ const a=(i%na)/na*6.28318, x=Math.sin(a)*R, z=Math.cos(a)*R; row.push([x,hf(x,z,a,j/nr),z]); } Q.push(row); } B.loft(Q,(j,i)=>cf(Q[j][i][1],Q[j][i],j/nr),()=>m); void P; };
      const rg=(x,z,f)=>{ let v=0,a=.5,k=f; for(let o=0;o<5;o++){ const q=1-Math.abs(ns(x*k+o*13+t*31,z*k+o*7)*2-1); v+=q*q*a; a*=.5; k*=2.1; } return v; };
      if(t===3){ ring(620,2600,16,150,(x,z,a,k)=>-14+Math.pow(rg(x,z,.0011),1.7)*820*Math.sin(Math.PI*Math.min(1,k*.78+.06)),(h)=>h>70?[.94,.96,.99]:[.42,.50,.55],9); }
      else if(t===0){ ring(900,2600,8,130,(x,z,a,k)=>-6+(x>-200?1:.30)*(ns(x*.003+9,z*.003)*90-(x>-200?10:46))*Math.sin(Math.PI*Math.min(1,k*.8+.05)),()=>[.34,.42,.34],0); const W=[[-1,0,0]]; void W; B.quad([-7000,-7.5,-7000],[-480,-7.5,-7000],[-480,-7.5,7000],[-7000,-7.5,7000],[.03,.20,.30],14); }
      else if(t===4){ for(let i=0;i<150;i++){ const a=i/150*6.283+r()*.03, R=330+r()*650, w=16+r()*26, h=30+Math.pow(r(),1.8)*170, x=Math.sin(a)*R, z=Math.cos(a)*R; if(Math.abs(x)<60) continue; const c=[.16+r()*.1,.14+r()*.08,.22+r()*.1]; B.box(x-w/2,x+w/2,-12,h,z-w/2,z+w/2,c,17); if(h>110) B.sphere([x,h+3,z],1.1,[1.4,.06,.06],8,6,4); } }
      else ring(420,2400,14,130,(x,z,a,k)=>-10+(ns(x*.0022+t*9,z*.0022)*120+ns(x*.008,z*.008)*22-16)*Math.sin(Math.PI*Math.min(1,k*.8+.05)),()=>t===1?[.20,.33,.17]:[.42,.26,.13],9.0===9?12:12);
      back.push(G.mesh(B)); } }

  /* ---------- bilar ---------- */
  function carMesh(k,S,color,night,mk){ const id=k+'|'+color+'|'+(night?1:0); if(cars[id]) return cars[id]; const q=CARS3D.geo, B=new SLGL.Builder(9000), Gl=new SLGL.Builder(64); q.prep(S); q.body(B,S,SLGL.hex(color),Gl); for(const [t,w] of [[S.wh[0],S.wr],[S.wh[1],S.wf]]) for(const sd of [-1,1]) q.wheel(B,S,sd*(w+.035),q.zOf(S,t),0,.5); if(S.tail!=='none') q.tails(B,S,false,night); if(S.box) S.box(B,SLGL.hex(color)); return cars[id]={m:G.mesh(B),g:Gl.n?G.mesh(Gl):null,L:S.L}; }
  const TK=n=>/^truck/.test(n)?'truck':/^van/.test(n)?'van':'car', TC={car0:'#c8242b',car1:'#2458b8',car2:'#0f8a5f',car3:'#d98a12',car4:'#cdd3da',car5:'#6a45c8',car6:'#15171c',van:'#eef1f4',van2:'#e9cf7a',truck:'#c0211f',truck2:'#2255b0'};
  const mat=(p,yaw,pitch,roll,sy)=>{ const c=Math.cos(yaw), s=Math.sin(yaw), a=Math.cos(pitch), b=Math.sin(pitch), e=Math.cos(roll), f=Math.sin(roll), X=[c*e+s*b*f,a*f,-s*e+c*b*f], Y=[-c*f+s*b*e,a*e,s*f+c*b*e], Z=[s*a,-b,c*a], k=sy||1; return new Float32Array([X[0],X[1],X[2],0,Y[0]*k,Y[1]*k,Y[2]*k,0,Z[0],Z[1],Z[2],0,p[0],p[1],p[2],1]); };

  /* ---------- in/ut ---------- */
  function init(canvas){ if(dead) return false; if(G&&cv===canvas&&G.ok()) return true; if(typeof SLGL==='undefined'||typeof GFXKIT==='undefined'||typeof CARS3D==='undefined') return false; try{ if(G) free(); cv=canvas; G=SLGL.create(); if(!G.init(cv)){ dead=true; G=null; return false; } models(); G.atlas(atlas().c); backdrops(); GP=GFXKIT.parts(300); skid=[GFXKIT.trail(200,.5),GFXKIT.trail(200,.5)]; dec=new SLGL.Builder(3000); dec.bend=1; return true; }catch(e){ dead=true; G=null; try{ console.warn('RACE3D',e); }catch(_){} return false; } }
  const ok=()=>!!G&&!dead&&G.ok();
  function flush(){ for(const c of chunks.values()) G.remove(c); chunks.clear(); flags=[]; cam=null; if(GP) GP.clear(); if(skid) skid.forEach(s=>s.clear()); G.cut(); }
  function free(){ if(!G) return; try{ G.dispose(); }catch(e){} G=null; cv=null; chunks=new Map(); cars={}; back=[]; pcar=null; flags=[]; cam=null; wst={}; }

  /* o: {pos (interpolerad), x, st, dt, W, H, cfg, col, hair, carsArr, ghost, brake, SP} */
  function draw(o){ const st=o.st, dt=o.dt, s0=o.pos/SEG+PZL-2.2, tn=performance.now()/1000, v=st.speed/SEG; clock+=dt;
    const hop=Math.abs(s0-lastS)>30; if(hop){ cam=null; GP.clear(); skid.forEach(k=>k.clear()); G.cut(); }
    // bygg bitarna framför bilen: närmast först, högst en per bild när spelet rullar
    const c0=Math.floor((s0-BACK)/CH), c1=Math.floor((s0+AHEAD-BACK)/CH); for(const c of [...chunks.keys()]) if(c<c0||c>c1){ G.remove(chunks.get(c)); chunks.delete(c); } flags=flags.filter(f=>f[2]>s0-60); let made=0; const quick=hop||chunks.size<3; for(let c=Math.max(0,c0);c<=c1;c++){ if(chunks.has(c)||c*CH>=N-2) continue; if(made>=(quick?99:1)) break; chunks.set(c,chunk(c)); made++; }
    const ds=s0-lastS; const H1=hAt(s0), Y1=yAt(s0); if(!hop&&GP.L.length){ // partiklarna ligger kvar i världen när bilen (origo) flyttar sig
      const da=H1-lastH, dy=Y1-yAt(lastS), c=Math.cos(da), s=Math.sin(da); for(const p of GP.L){ p.z-=ds; p.y-=dy; const x=p.x*c-p.z*s, z=p.x*s+p.z*c; p.x=x; p.z=z; const vx=p.vx*c-p.vz*s; p.vz=p.vx*s+p.vz*c; p.vx=vx; } }
    lastS=s0; lastH=H1; roadData(s0);
    // etapp och ljus, mjukt över gränsen
    const q=seg(s0+30), t=q.t, k=q.t>0?q.k:1, L=G.mixLook(t>0?LOOK[t-1]:LOOK[0],LOOK[t],t>0?sm(0,1,k):1), mixv=A=>t>0?lerp(A[t-1],A[t],k):A[t]; const az=L.az+.30*Math.sin(H1*.6), el=L.el, sun=[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)], night=t===4?k:0, wet=mixv(WET), snow=mixv(SNOW);
    // bilen
    const sp=v/60, lat=o.x*HW, off=Math.abs(o.x)>1, S=CARS3D.CARS[o.cfg.car]||CARS3D.CARS[0], geo=CARS3D.geo, P=W3(lat,off?Math.max(0,height(lat,s0))*sm(1,1.25,Math.abs(o.x)):0,s0), curv=(HD[clamp(Math.floor(s0)+1,0,N)]-HD[clamp(Math.floor(s0),0,N)]), spin=st.crash>0?st.spin:0;
    cam=cam||{lat,yaw:0,roll:0,f:1,h:0,acc:0,sp,look:0,bob:0,pit:0}; const e=r=>1-Math.exp(-dt*r), acc=(sp-cam.sp)/Math.max(dt,.004); cam.sp=sp; cam.acc+=(clamp(acc,-1.4,.6)-cam.acc)*e(7);
    const yaw=(st.yaw||0)*.42+(st.steer||0)*.05*Math.min(1,sp*3), rough=(off?.045:.006)*Math.min(1,sp*2.4), bnc=(Math.sin(tn*47)+Math.sin(tn*31+1))*.5*rough+(st.bump>0?Math.sin(st.bump*40)*.05:0), pitch=-Math.atan(P[4])-cam.acc*.030+(Math.sin(tn*39))*rough*.25, roll=clamp(-(st.steer||0)*sp*.055+curv*v*.018,-.09,.09)+Math.sin(tn*43)*rough*.3, brake=o.brake;
    const M=mat([P[0],P[1]+bnc+.01,P[2]],P[3]+yaw+spin,pitch,roll), id=S.id+'|'+o.col; if(!pcar||pcar.id!==id){ const B=new SLGL.Builder(9000), Gl=new SLGL.Builder(64); geo.prep(S); geo.body(B,S,SLGL.hex(o.col),Gl); pcar={id,m:G.mesh(B),g:Gl.n?G.mesh(Gl):null}; }
    const D=G.dyn().reset(), Bc=draw.b||(draw.b=new SLGL.Builder(12000)), Bw=draw.w||(draw.w=new SLGL.Builder(3000)); Bc.reset(); Bw.reset(); const steer=clamp(st.steer||0,-1,1), wsp=st.pos*.012; for(const [tt,w,fr] of [[S.wh[0],S.wr,0],[S.wh[1],S.wf,1]]) for(const sd of [-1,1]) geo.wheel(Bc,S,sd*(w+.035),geo.zOf(S,tt),fr?steer*.42:0,wsp*sd);
    const lampsOn=night>.3||t===2, TL=geo.tails(Bc,S,brake,lampsOn); geo.steering(Bc,S,steer); geo.person(Bc,S,-S.sx,{kind:o.cfg.drv==='tjej'?'girl':'short',hair:SLGL.hex(o.hairD),shirt:o.cfg.drv==='tjej'?[.10,.60,.68]:[.90,.91,.93],t:st.hair*.45,sp,lean:st.lean,drv:true,steer,wave:st.fin&&st.cheer>0,wt:st.wave}); if(o.cfg.pas!=='none') geo.person(Bc,S,S.sx,{kind:o.cfg.pas==='dog'?'dog':'long',hair:SLGL.hex(o.hairP),shirt:[.86,.36,.60],t:st.hair*.45,sp,lean:st.lean,wave:o.cfg.pas==='kid'&&st.cheer>0,wt:st.wave});
    const rs=[lat,0,s0], ms=[{mesh:pcar.m,M,rs},{B:Bc,M,rs}], gl=[]; if(pcar.g) gl.push({mesh:pcar.g,M}); const wetN=wet>.3; const mirM=(p,y,pt,rl)=>mat([p[0],p[1]-.01,p[2]],y,-pt,-rl,-1);
    if(wetN) ms.push({mesh:pcar.m,M:mirM(P,P[3]+yaw+spin,pitch,roll),mir:1,rs},{B:Bc,M:mirM(P,P[3]+yaw+spin,pitch,roll),mir:1,rs});
    // trafiken
    for(const c of o.carsArr){ const cs=c.z/SEG, d=cs-s0; if(d<-24||d>430) continue; const kd=TK(c.s.name), Sd=kd==='truck'?CARS3D.TRUCK:CARS3D.TRAFFIC[kd], cm=carMesh(kd,Sd,TC[c.s.name]||'#888888',night>.3||t===2), ss=cs+Sd.L*.5+.2, p=W3(c.off*HW,0,ss), y=p[3]+clamp((c.toff-c.off)*.12,-.1,.1), pt=-Math.atan(p[4]), Mc=mat(p,y,pt,0), r2=[c.off*HW,0,ss]; ms.push({mesh:cm.m,M:Mc,rs:r2,cast:d<90}); if(cm.g&&d<60) gl.push({mesh:cm.g,M:Mc}); if(wetN&&d<110) ms.push({mesh:cm.m,M:mirM(p,y,pt,0),mir:1,rs:r2}); }
    // spökbilen: glasbil
    if(o.ghost){ const gs=o.ghost.pos/SEG+PZL-2.2, d=gs-s0; if(d>-20&&d<300){ const p=W3(o.ghost.x*HW,.02,gs), gm=draw.gh&&draw.gh.id===S.id&&draw.gh.G===G?draw.gh:(draw.gh=(()=>{ const B=new SLGL.Builder(9000), Gl=new SLGL.Builder(64); geo.prep(S); geo.body(B,S,[.45,.75,1],Gl); for(let i=9;i<B.n*10;i+=10) B.f[i]=6; return {id:S.id,G,m:G.mesh(B)}; })()); gl.push({mesh:gm.m,M:mat(p,p[3],-Math.atan(p[4]),0)}); } }
    // horisonten följer med men vrids med vägens riktning
    for(let i=0;i<5;i++){ const w=i===t?sm(0,1,k):i===t-1?1-sm(0,1,k):0; if(w<=.01) continue; const by=i===0?sea-Y1+7.5-0:(i===3?0:-2)+(YY[clamp(Math.floor(s0+200),0,N)]-Y1)*.5, c=Math.cos(-H1*.8), s=Math.sin(-H1*.8); const Mb=new Float32Array([c,0,-s,0,0,w,0,0,s,0,c,0,0,by-(1-w)*8,0,1]); if(i===0){ const cc=1; void cc; Mb.set([1,0,0,0,0,w,0,0,0,0,1,0,0,by-(1-w)*8,0,1]); } ms.push({mesh:back[i],M:Mb,cast:false,mask:1}); }
    // flaggor i vinden
    for(const f of flags){ const d=f[2]-s0; if(d<-10||d>260) continue; const p=W3(f[0],f[1],f[2]), Q=[]; for(let j=0;j<=5;j++){ const row=[]; for(let i=0;i<=10;i++){ const u=i/10; row.push([p[0]+u*2.5,p[1]-j*.31-u*u*.25,p[2]+Math.sin(tn*6+u*6+f[2])*u*.28]); } Q.push(row); } D.loft(Q,(j,i)=>(j===2||i===3)?[.97,.74,.03]:[.02,.24,.56],()=>4); }
    // damm, däckrök, avgaser, löv
    const rear=sd=>{ const y=geo.zOf(S,S.wh[0]), x=sd*S.wr; return [M[0]*x+M[8]*y+M[12],M[1]*x+M[9]*y+M[13]+.05,M[2]*x+M[10]*y+M[14]]; }, slip=Math.abs(curv*v)>.40&&sp>.7&&!off||(brake&&sp>.35)||st.crash>0; if(off&&sp>.06) for(const sd of [-1,1]) for(let i=0;i<dt*46*Math.min(1,sp*2);i++){ const p=rear(sd), c=t===3?[.97,.98,1]:t===4?[.5,.5,.55]:t===2?[.52,.40,.26]:[.62,.55,.42]; GP.add(p[0]+(Math.random()-.5)*.4,p[1],p[2],(Math.random()-.5)*2.4,.8+Math.random()*1.8,v*.35,.22+Math.random()*.2,1.5,.8+Math.random()*.6,c,.40,0,1.6,1.2); if(Math.random()<.3) GP.add(p[0],p[1],p[2],(Math.random()-.5)*5,2+Math.random()*3,v*.55,.03+Math.random()*.03,0,.7,c.map(q=>q*.7),1,1,.4,9.8); }
    if(slip&&!off) for(const sd of [-1,1]) if(Math.random()<dt*34){ const p=rear(sd); GP.add(p[0],p[1],p[2],(Math.random()-.5)*1.2,.4+Math.random()*.6,v*.45,.22,1.9,.9+Math.random()*.6,wet>.4?[.7,.72,.8]:[.92,.92,.94],.22,0,1.3,-.3); }
    if((wet>.3||snow>.5)&&sp>.3&&!off) for(const sd of [-1,1]) if(Math.random()<dt*40*sp){ const p=rear(sd); GP.add(p[0],p[1],p[2],(Math.random()-.5)*1.4,.9+Math.random()*1.0,v*.5,.14,1.1,.5+Math.random()*.3,snow>.5?[1,1,1]:[.62,.60,.75],.20,0,1.5,1.5); }
    skid.forEach((k2,i)=>{ const x=lat+(i?1:-1)*S.wr*.95+yaw*-1.4; k2.push(x,.012,s0-1.3,.12,slip&&!off&&sp>.12?.75:0,1,0); }); dec.reset(); for(const k2 of skid) k2.build(dec,1,s0-34,s0+4);
    // kameran: fjädrande följebil – dras ut med farten, släpar i sidled, lutar in i kurvan och skakar på ojämnt underlag
    cam.lat+=(lat*.86-cam.lat)*e(5.5); cam.yaw+=((yaw*.30+Math.atan2(W3(0,0,s0+16)[0],16)*.55)-cam.yaw)*e(5); cam.roll+=(clamp(-(st.steer||0)*sp*.028-curv*v*.030,-.07,.07)-cam.roll)*e(4.5); cam.f+=((1-.23*Math.pow(sp,1.5)-(st.crash>0?.05:0))-cam.f)*e(3); cam.bob+=(-cam.acc*.75-cam.bob)*e(4); const port=o.H>o.W*1.05, dist=(port?6.9:6.2)+sp*.7+cam.bob*.8, cs2=s0-dist, cp=W3(cam.lat,0,cs2), gh=Math.max(0,height(cam.lat,cs2)), shk=(st.shake||0)*.16+rough*.7+Math.max(0,sp-.75)*.02, up=(port?2.75:2.25)+Math.max(0,P[1]-cp[1])*.65; cam.h+=((up+gh*.6)-cam.h)*(cam.h?e(9):1); const sl=(W3(0,0,s0+14)[1]-W3(0,0,s0)[1])/14; cam.pit+=((port?.165:.155)-Math.atan(sl)*.72-cam.pit)*(cam.pit?e(5):1);
    const f=(port?o.W*1.12:Math.min(o.H*1.22,o.W*.80))*cam.f, C={x:cp[0]+Math.sin(tn*53)*shk*.5,y:cp[1]+cam.h+Math.sin(tn*61+2)*shk*.5,z:cp[2],yaw:cam.yaw+Math.sin(tn*41)*shk*.05,pitch:cam.pit,roll:cam.roll+Math.sin(tn*37)*shk*.06,f,cy:o.H*(port?.50:.47)};
    const ex=1/100, prev={...C,x:C.x-Math.sin(cp[3])*v*ex,y:C.y-(P[4])*v*ex,z:C.z-Math.cos(cp[3])*v*ex,yaw:C.yaw-curv*v*ex};
    const vel=[Math.sin(cp[3])*v,P[4]*v,Math.cos(cp[3])*v]; vel.pos=[C.x,C.y,C.z]; GP.step(dt,(x,z)=>P[1]-.05,[.6,0],vel);
    const wk=(id2,w,o2)=>{ if(w<=.02) return null; const a=wst[id2]||(wst[id2]={}); Object.assign(a,o2,{vel}); a.n=Math.round(o2.n*w); return a; }, wt=i=>i===t?k:i===t-1?1-k:0;
    const weather=[wk('leaf',wt(2),{kind:1,n:420,box:[34,16,40],size:.055,fall:1.0,wind:1.4}),wk('snow',wt(3),{kind:0,n:900,box:[34,18,40],size:.020,fall:1.0,wind:1.6}),wk('pol',wt(1),{kind:2,n:320,box:[26,10,30],size:.016,fall:.05,wind:.4,col:[1,1,.85]}),wk('rain',wt(4),{kind:3,n:700,box:[20,14,26],size:.006,fall:9,wind:.6,col:[.7,.75,.9]})];
    const hd=W3(lat,.75,s0+2.4), fw=[Math.sin(P[3]+yaw),-.055+P[4],Math.cos(P[3]+yaw)], fl=Math.hypot(...fw);
    // föremålens läge i världen för att kunna hoppa över det som inte syns
    const bnd=m=>{ if(m.wf===frameNo) return; m.wf=frameNo; const b=m.b, w=m.w||(m.w={}), c=W3(b.x,b.y,clamp(b.z,rb+1,rb+WN-3)); w.x=c[0]; w.y=c[1]; w.z=c[2]; w.r=b.r*1.12+4; m.hide=b.z+b.r<s0-34; }; frameNo++;
    G.render({C,prev,W:o.W,H:o.H,sun,look:L,focus:[P[0],P[1],P[2]+5],focus2:[W3(0,0,s0+44)[0],W3(0,0,s0+44)[1],P[2]+48],fresh:true,shadowR:14,shadowR2:92,time:tn,dt,real:o.real,models:ms,glass:gl,decals:dec,parts:GP,weather,road:{base:rb,seg:1,n:WN,hw:HW,lanes:3,mark:t===4?[.95,.80,.36]:[.92,.92,.90]},bounds:bnd,wet,snowy:snow,refl:wetN,style:t,wind:[.9,.35],crowd:1,tree:t===4?.0:.8,
      fog:{d:L.fog,h:t===2?45:130,y:-6,max:1},lamp:night>.02?{sp:24,x:6.4,h:7.6,i:4.6*night,c:[1,.80,.52]}:null,head:night>.05||t===2?{p:hd,d:fw.map(q2=>q2/fl),i:night*3.2+(t===2?.35:0)}:null,mb:sp>.1?1:0,ao:t===3?.6:.9});
    draw.C=C; draw.TL=TL; }
  let frameNo=0;
  const project=(p,W,H)=>draw.C?SLGL.project(draw.C,W,H,p):null;
  return {init, ok, build, draw, free, flush, project, W3, stats:()=>G?G.stats():{tris:0}, chunks:()=>chunks.size};
})();

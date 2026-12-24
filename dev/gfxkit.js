/* GFXKIT – byggdelar som sportspelen delar ovanpå 3D-motorn (slalomgl.js):
   • idrottare med kropp av muskelformade rör, tävlingsdräkt, hjälm och skidglasögon eller mössa, pjäxor, skidor och stavar
   • partiklar: snöpuder, sprut, däckrök, damm och gnistor
   • spår efter skidor och däck
   • en gemensam bild med text: nummerlappar, banderoller, skyltar och neon */
const GFXKIT=(()=>{
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nrm=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; };
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, H=c=>typeof c==='string'?SLGL.hex(c):c, dk=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
  // axel vinkelrät mot d, så nära r som möjligt
  const perp=(r,d)=>{ const q=add(r,d,-dot(r,d)); return Math.hypot(q[0],q[1],q[2])<1e-3?nrm(cross(d,[.3,1,.2])):nrm(q); };

  // lem genom tre leder. prof: [t, halv bredd, halvt djup, förskjutning bakåt]; t 0–1 första delen, 1–2 andra. rt = kroppens sidoaxel
  function limb(B,a,k,b,rt,prof,m,colf,sides){ const d1=nrm(sub(k,a)), d2=nrm(sub(b,k)), R=[]; for(const q of prof){ const t=q[0], s=clamp((t-.82)/.36,0,1), w=s*s*(3-2*s), d=nrm(mix(d1,d2,w)); let p=t<=1?mix(a,k,t):mix(k,b,t-1); if(t>.8&&t<1.2){ const u=(t-.8)/.4, A=mix(a,k,.8), C=mix(k,b,.2); p=add(add(mul(A,(1-u)*(1-u)),k,2*u*(1-u)),C,u*u); p=mix(p,t<=1?mix(a,k,t):mix(k,b,t-1),.45); }
      const u=perp(rt,d), v=nrm(cross(u,d)); R.push({p:add(p,v,q[3]||0),u,w:v,a:q[1],b:q[2],t}); }
    B.tube(R,m,sides||9,colf); return R; }

  const LEG=[[0,.098,.118,0],[.12,.100,.120,0],[.35,.090,.106,.004],[.62,.074,.086,.004],[.85,.062,.070,.002],[1,.058,.068,-.006],[1.15,.054,.060,.0],[1.32,.056,.066,.014],[1.5,.052,.062,.014],[1.72,.043,.048,.006],[1.9,.041,.044,0]];
  const ARM=[[0,.062,.064,0],[.18,.060,.062,0],[.5,.049,.053,0],[.85,.041,.044,0],[1,.040,.043,0],[1.2,.044,.046,0],[1.5,.038,.040,0],[1.85,.029,.032,0],[1.97,.028,.030,0]];

  /* J: {hip,sh,head,fw (bröstets framåt),rt (axlarnas höger),rtH (höfternas höger),hf (huvudets framåt),up,
        feet:[{sd,hj,kn,an,c (skidans mitt under foten),fw,lat}], arms:[{sd,sj,el,hand,tip}]}
     S: färger {base,mid,acc,boot,bootAcc,helm,helmAcc,ski,skiAcc,glove,bib}, o: {kind:'alpine'|'xc', num: ruta i textbilden, guards, len (skidlängd), flex, lod, rifle} */
  function athlete(B,J,S,o){ const lod=o.lod||0, sd9=lod?6:10, base=H(S.base), mid=H(S.mid), acc=H(S.acc), alp=o.kind!=='xc', SK=[.88,.66,.53];
    // ben: dräktens panel på låret, rand längs yttersidan
    for(const f of J.feet){ const out=f.sd; limb(B,f.hj,f.kn,f.an,J.rtH,LEG,18,(j,u,q)=>{ const c=Math.cos(u*6.2832)*out; if(c>.80&&q.t<1.75) return acc; if(q.t>1.02&&q.t<1.2&&Math.sin(u*6.2832)>.2) return dk(base,.55); return c>.35&&q.t<.9?mid:base; },sd9);
      if(o.guards&&!lod){ const d=nrm(sub(f.an,f.kn)), u=perp(J.rtH,d), w=nrm(cross(u,d)), R=[]; for(let i=0;i<=5;i++){ const t=.08+i*.15, r=[.05,.064,.066,.060,.055,.05][i]; R.push({p:add(mix(f.kn,f.an,t),w,-.018),u,w,a:r,b:r*1.08}); } B.tube(R,19,10,(j,u2)=>Math.sin(u2*6.2832)<-.05?[.93,.94,.96]:base); }
      foot(B,f,S,alp,lod); ski(B,f,S,o); }
    // bål: bäcken → midja → bröstkorg → axlar → hals
    const ax=nrm(sub(J.sh,J.hip)), T=[[-.20,.120,.095,0],[-.10,.158,.122,-.012],[.04,.160,.124,-.010],[.24,.140,.106,.004],[.46,.158,.118,.016],[.68,.182,.130,.016],[.86,.190,.124,.004],[.97,.165,.106,-.004],[1.06,.105,.080,-.004],[1.14,.062,.060,.004]], L=Math.hypot(...sub(J.sh,J.hip)), R=[];
    for(const q of T){ const t=clamp(q[0],0,1), u=perp(mix(J.rtH,J.rt,t*t*(3-2*t)),ax), w=nrm(cross(u,ax)); const s=dot(w,J.fw)<0?-1:1; R.push({p:add(add(J.hip,ax,q[0]*L),mul(w,s),q[3]),u,w:mul(w,s),a:q[1],b:q[2],t:q[0]}); }
    B.tube(R,18,lod?8:14,(j,u,q)=>{ const c=Math.abs(Math.cos(u*6.2832)); return c>.86&&q.t<.8?acc:q.t>.62&&c>.45?mid:base; });
    // nummerlapp: egen väst med siffror fram och bak
    if(o.num!=null){ const V=[]; for(let i=0;i<=6;i++){ const t=.16+i*.115, k=Math.max(0,Math.min(T.length-2,T.findIndex(x=>x[0]>t)-1)), a=T[k], b=T[k+1], f=(t-a[0])/(b[0]-a[0]), u=perp(mix(J.rtH,J.rt,t),ax), w0=nrm(cross(u,ax)), s=dot(w0,J.fw)<0?-1:1, w=mul(w0,s); V.push({p:add(add(J.hip,ax,t*L),w,a[3]+(b[3]-a[3])*f),u,w,a:a[1]+(b[1]-a[1])*f+.011,b:a[2]+(b[2]-a[2])*f+.012,t}); }
      const [u0,v0,u1,v1]=o.num; B.tube(V,22,lod?8:16,(j,a,q,sg)=>{ const x=sg>=.5?(a-.5)*2:a*2, y=1-(q.t-.16)/.69; return [u0+(u1-u0)*clamp(x,.01,.99),v0+(v1-v0)*clamp(y,.01,.99),0]; }); }
    // armar, handskar och stavar
    for(const a of J.arms){ B.sphere(a.sj,.066,mid,18,sd9,5); limb(B,a.sj,a.el,a.hand,J.rt,ARM,18,(j,u,q)=>Math.cos(u*6.2832)*a.sd>.72?acc:q.t<.7?mid:base,lod?6:8);
      const d=nrm(sub(a.hand,a.el)), gl=H(S.glove), pd=nrm(sub(a.tip,a.hand)); B.cone(add(a.hand,d,-.075),add(a.hand,d,-.01),.040,.046,gl,18,8); B.ellip(add(a.hand,d,.03),[.046,.052,.048],gl,18,8,6); if(!lod){ for(let i=0;i<3;i++) B.sphere(add(add(a.hand,d,.052),pd,.028-i*.028),.022,dk(gl,1.25),18,5,4); }
      B.cone(add(a.hand,pd,-.09),add(a.hand,pd,.06),.017,.015,[.05,.05,.06],0,6); B.cone(a.hand,a.tip,.0105,.0065,[.80,.83,.87],7,lod?4:6); B.cone(add(a.tip,pd,-.06),add(a.tip,pd,-.052),.004,alp?.034:.026,[.12,.13,.16],0,8);
      if(o.guards&&!lod){ const g=add(a.hand,J.fw,.055); B.ellip(g,[.05,.062,.026],[.92,.93,.95],19,8,5); } }
    head(B,J,S,o,alp,lod,SK);
    if(o.rifle) rifle(B,J,ax,L); }

  function head(B,J,S,o,alp,lod,SK){ const f=J.hf, u=perp(J.rt,f), w=nrm(cross(f,u)), up=w[1]<0?mul(w,-1):w, R=[u,up,f], c=J.head, n=lod?8:14, m2=lod?6:9, at=(x,y,z)=>add(add(add(c,u,x),up,y),f,z);
    B.cone(add(J.sh,sub(c,J.sh),.05),at(0,-.05,-.01),.058,.052,alp?H(S.base):SK,alp?18:16,8);
    B.ellip(at(0,-.028,.018),[.074,.098,.086],SK,16,n,m2,R);                                             // ansikte
    if(!lod){ B.ellip(at(0,-.03,.108),[.014,.022,.018],SK,16,6,5,R); B.ellip(at(0,-.078,.088),[.028,.008,.012],[.70,.36,.34],16,6,4,R); }
    if(alp){ const h=H(S.helm), ha=H(S.helmAcc);
      B.ellip(at(0,.028,-.012),[.116,.120,.142],h,19,n+4,m2+2,R); B.ellip(at(0,-.035,-.045),[.112,.080,.098],h,19,n,m2,R);            // skal och öronskydd
      for(const s of [-1,0,1]) if(s||!lod) B.ellip(at(s*.030,.036,-.014),[.013,.1165,.1395],ha,19,6,m2+2,R);                         // ränder över hjässan
      B.ellip(at(0,.004,.070),[.104,.050,.062],[.04,.045,.06],19,n,m2,R); B.ellip(at(0,.004,.080),[.094,.041,.064],[.2,.2,.25],20,n+2,m2,R);   // glasögon: båge och spegelglas
      if(!lod){ let p=null; for(let i=0;i<=14;i++){ const a=i/14*Math.PI*1.12-Math.PI*.06+Math.PI, q=at(Math.cos(a)*.121,.006,Math.sin(a)*.150-.004); if(p){ B.cone(p,q,.017,.017,ha,4,4); } p=q; }
        if(o.guards){ p=null; for(let i=0;i<=8;i++){ const a=i/8*Math.PI, q=at(Math.cos(a)*.098,-.088-Math.sin(a)*.012,.02+Math.sin(a)*.125); if(p) B.capsule(p,q,.0075,.0075,ha,19,5); p=q; } } } }
    else { const b=H(S.base), a=H(S.acc); B.ellip(at(0,.042,-.016),[.092,.086,.104],b,18,n,m2,R); let p=null; for(let i=0;i<=12;i++){ const t=i/12*6.2832, q=at(Math.cos(t)*.090,.016+Math.sin(t)*.014,Math.sin(t)*.102-.012); if(p) B.cone(p,q,.021,.021,a,18,6); p=q; } if(!lod){ for(const s of [-1,1]){ B.ellip(at(s*.028,-.012,.095),[.011,.008,.008],[.06,.07,.10],19,6,4,R); B.ellip(at(s*.076,-.03,.0),[.012,.026,.018],SK,16,6,5,R); } B.ellip(at(0,.012,.094),[.074,.020,.020],[.12,.12,.14],20,10,6,R); } } }

  function foot(B,f,S,alp,lod){ const c=f.c, fw=f.fw, lat=f.lat, up=nrm(cross(fw,lat)), U=up[1]<0?mul(up,-1):up, bt=alp?H(S.boot):[.09,.10,.13], ba=alp?H(S.bootAcc):H(S.acc), R=[lat,U,fw], at=(x,y,z)=>add(add(add(c,lat,x),U,y),fw,z);
    if(alp){ B.ellip(at(0,.068,.035),[.050,.050,.155],bt,19,lod?7:10,6,R); B.wall(at(-.036,.018,-.13),at(.036,.018,-.13),at(.036,.018,.17),at(-.036,.018,.17),U,[.1,.1,.12],0);
      const sh=nrm(sub(f.kn,at(0,.10,-.03))), Q=[[.06,.052,.066],[.12,.054,.070],[.20,.056,.070],[.30,.060,.070],[.335,.057,.066]].map(q=>({p:add(at(0,0,-.03),sh,q[0]+.02),u:perp(lat,sh),w:nrm(cross(perp(lat,sh),sh)),a:q[1],b:q[2],t:q[0]})); B.tube(Q,19,lod?7:10,(j,u,q)=>q.t>.32?[.06,.06,.08]:Math.abs(Math.cos(u*6.2832))>.93?ba:bt);
      if(!lod){ for(const y of [.10,.17,.25]){ const p=add(at(0,0,-.03),sh,y+.02), w=perp(fw,sh); B.capsule(add(add(p,lat,.045),w,.045),add(add(p,lat,-.02),w,.070),.008,.008,ba,7,4); }
        B.box; for(const z of [-.17,.19]) B.ellip(at(0,.026,z),[.036,.022,.046],[.14,.15,.18],19,7,5,R); } }
    else { B.ellip(at(0,.055,.03),[.041,.045,.135],bt,18,lod?7:10,6,R); const sh=nrm(sub(f.kn,at(0,.08,-.03))); B.cone(add(at(0,0,-.03),sh,.05),add(at(0,0,-.03),sh,.19),.048,.050,bt,18,8); B.cone(add(at(0,0,-.03),sh,.17),add(at(0,0,-.03),sh,.195),.052,.052,ba,18,8); if(!lod) B.box; } }

  // skida med midja och uppböjd spets; böjs mitt under foten när den belastas på kant
  function ski(B,f,S,o){ const L=o.len||1.7, n=o.lod?8:16, xc=o.kind==='xc', c=f.c, fw=f.fw, lat=f.lat, U0=cross(fw,lat), U=nrm(U0[1]<0?mul(U0,-1):U0), top=H(S.ski), ac=H(S.skiAcc), fl=(o.flex||0)*.05, P=[], Q=[];
    for(let i=0;i<=n;i++){ const t=i/n, z=(t-.47)*L, w=xc?.022*(1-.15*Math.abs(t-.5)):(.0335+.0165*Math.pow(Math.abs(t-.46)/.5,2)), tip=t>.90?Math.pow((t-.90)/.10,2):0, tl=t<.03?(1-t/.03):0, hw=w*(1-Math.pow(clamp((t-.93)/.07,0,1),2)*.8)*(1-tl*.3), y=.012+tip*(xc?.10:.085)+(Math.pow(z/(L*.5),2)*fl)+(xc?Math.sin(Math.PI*clamp(t,0,1))*.012:0), m=add(add(c,fw,z),U,y); P.push([add(m,lat,-hw),add(m,lat,-hw*.36),add(m,lat,hw*.36),add(m,lat,hw)]); Q.push([add(add(m,lat,-hw),U,-.012),add(add(m,lat,hw),U,-.012)]); }
    for(let i=0;i<n;i++){ for(let k=0;k<3;k++) B.wall(P[i][k],P[i][k+1],P[i+1][k+1],P[i+1][k],U,k===1?(i>n*.62||i<n*.26?ac:dk(top,.92)):top,19); B.wall(Q[i][0],Q[i][1],Q[i+1][1],Q[i+1][0],mul(U,-1),[.08,.08,.10],19); B.wall(P[i][0],Q[i][0],Q[i+1][0],P[i+1][0],mul(lat,-1),[.75,.77,.8],7); B.wall(P[i][3],Q[i][1],Q[i+1][1],P[i+1][3],lat,[.75,.77,.8],7); } }

  function rifle(B,J,ax,L){ const bk=mul(J.fw,-1), q=(t,x,d)=>add(add(add(J.hip,ax,t*L),J.rt,x),bk,d), butt=q(.02,-.10,.20), m=q(.62,.02,.205), z=q(1.42,.14,.17), W=[.34,.19,.10]; const u=perp(J.rt,nrm(sub(m,butt))), w=nrm(cross(u,nrm(sub(m,butt))));
    B.tube([{p:butt,u,w,a:.018,b:.058},{p:mix(butt,m,.25),u,w,a:.020,b:.040},{p:mix(butt,m,.5),u,w,a:.018,b:.026},{p:mix(butt,m,.8),u,w,a:.022,b:.032},{p:m,u,w,a:.018,b:.022}],19,8,()=>W); B.cone(mix(butt,m,.7),z,.012,.0095,[.10,.11,.13],7,8); B.cone(mix(m,z,.75),mix(m,z,.80),.018,.018,[.06,.06,.07],0,8); B.capsule(add(mix(butt,m,.72),bk,.035),add(mix(m,z,.12),bk,.035),.010,.010,[.07,.07,.08],0,6); for(const s of [-1,1]) B.capsule(q(.98,s*.10,-.02),q(.18,s*.085,.135),.013,.013,[.07,.08,.10],4,5); }

  /* ---------- hus med panel, knutar, fönster med karmar, takutsprång och snö. q: {x,y,z,w (x-led),d (z-led),h,roof,ry,col,trim,snow,night,mat,door,chim,base} */
  function house(B,q){ const cr=Math.cos(q.ry||0), sr=Math.sin(q.ry||0), P=(a,b,c)=>[q.x+a*cr+c*sr,q.y+b,q.z-a*sr+c*cr], Nn=(a,b,c)=>[a*cr+c*sr,b,-a*sr+c*cr], w=q.w/2, d=q.d/2, h=q.h, rf=q.roof||q.h*.55, c=H(q.col||'#9b2c20'), tr=H(q.trim||'#f3f1ea'), m=q.mat||15, bs=q.base==null?.5:q.base;
    const bx=(x0,x1,y0,y1,z0,z1,cl,mt)=>{ const v=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]].map(k=>P(...k)); B.wall(v[0],v[1],v[2],v[3],Nn(0,0,-1),cl,mt); B.wall(v[4],v[5],v[6],v[7],Nn(0,0,1),cl,mt); B.wall(v[0],v[4],v[7],v[3],Nn(-1,0,0),cl,mt); B.wall(v[1],v[5],v[6],v[2],Nn(1,0,0),cl,mt); B.wall(v[3],v[2],v[6],v[7],[0,1,0],cl,mt); B.wall(v[0],v[1],v[5],v[4],[0,-1,0],cl,mt); };
    bx(-w-.08,w+.08,-3,bs,-d-.08,d+.08,[.42,.41,.41],13);                                              // stengrund
    for(const [z,n] of [[-d,-1],[d,1]]) B.wall(P(-w,bs,z),P(w,bs,z),P(w,h,z),P(-w,h,z),Nn(0,0,n),c,m);
    for(const [x,n] of [[-w,-1],[w,1]]){ B.wall(P(x,bs,-d),P(x,bs,d),P(x,h,d),P(x,h,-d),Nn(n,0,0),c,m); B.need(3); for(const k of [P(x,h,-d),P(x,h,d),P(x,h+rf,0)]) B.v(k[0],k[1],k[2],...Nn(n,0,0),c,m); }
    for(const x of [-w,w]) for(const z of [-d,d]) bx(x-.11,x+.11,bs,h,z-.11,z+.11,tr,0);                 // vita knutar
    // tak: utsprång, pannor eller tjockt snötäcke, vindskivor
    const e=.55, t=q.snow?.34:.10, sl=rf/d, yo=h-e*sl; for(const s of [-1,1]){ const n=nrm([0,d,s*rf]), nn=Nn(0,n[1],n[2]); B.wall(P(-w-e,yo+t,s*(d+e)),P(w+e,yo+t,s*(d+e)),P(w+e,h+rf+t,0),P(-w-e,h+rf+t,0),nn,q.snow?[.95,.97,1]:H(q.tile||'#7a3b2c'),q.snow?2:21); B.wall(P(-w-e,yo,s*(d+e)),P(w+e,yo,s*(d+e)),P(w+e,yo+t,s*(d+e)),P(-w-e,yo+t,s*(d+e)),Nn(0,0,s),q.snow?[.9,.94,1]:tr,q.snow?2:0); B.wall(P(-w-e,yo-.02,s*(d+e)),P(w+e,yo-.02,s*(d+e)),P(w+e,h+rf-.02,0),P(-w-e,h+rf-.02,0),mul(nn,-1),dk(tr,.5),0);
      for(const x of [-w-e,w+e]){ const N=Nn(Math.sign(x),0,0); B.wall(P(x,yo,s*(d+e)),P(x,h+rf,0),P(x,h+rf+t,0),P(x,yo+t,s*(d+e)),N,q.snow?[.9,.94,1]:tr,q.snow?2:0); B.wall(P(x*.995,yo-.2,s*(d+e)),P(x*.995,h+rf-.2,0),P(x*.995,h+rf,0),P(x*.995,yo,s*(d+e)),N,tr,0); } }
    if(q.chim!==0){ const cx=w*.35; bx(cx-.35,cx+.35,h+rf*.5,h+rf+1.0,-.35,.35,[.45,.22,.16],13); bx(cx-.42,cx+.42,h+rf+1.0,h+rf+(q.snow?1.28:1.08),-.42,.42,q.snow?[.95,.97,1]:[.2,.2,.2],q.snow?2:0); }
    // fönster med karm, post och spröjs; dörr med förstukvist
    const win=(o,u,y,ww,hh,z)=>{ const f=(a0,a1,b0,b1,k)=>o?[k,a0,a1,b0,b1]:[a0,a1,b0,b1,k], S=Math.sign(z), put=(a0,a1,b0,b1,off,cl,mt)=>{ const k=z+S*off; if(o) B.wall(P(k,b0,a0),P(k,b0,a1),P(k,b1,a1),P(k,b1,a0),Nn(S,0,0),cl,mt); else B.wall(P(a0,b0,k),P(a1,b0,k),P(a1,b1,k),P(a0,b1,k),Nn(0,0,S),cl,mt); }; void f;
      put(u-ww/2-.10,u+ww/2+.10,y-hh/2-.10,y+hh/2+.12,.035,tr,0); if(q.night){ put(u-ww/2,u+ww/2,y-hh/2,y+hh/2,.05,[1.0,.70,.36],8); } else put(u-ww/2,u+ww/2,y-hh/2,y+hh/2,.05,[.05,.07,.09],6); put(u-.03,u+.03,y-hh/2,y+hh/2,.07,tr,0); put(u-ww/2,u+ww/2,y+hh*.12-.02,y+hh*.12+.02,.07,tr,0); if(q.snow) put(u-ww/2-.12,u+ww/2+.12,y-hh/2-.16,y-hh/2-.02,.12,[.95,.97,1],2); };
    const fl=Math.max(1,Math.floor((h-bs+.3)/2.7)), dr=q.door==null?1:q.door; for(let f=0;f<fl;f++){ const y=bs+1.45+f*2.7; const n=Math.max(1,Math.round(q.w/2.9)); for(let i=0;i<n;i++){ const u=-w+(i+.5)*q.w/n; for(const z of [-d,d]){ if(dr&&f===0&&z<0&&i===Math.floor(n/2)) continue; win(0,u,y,1.05,1.25,z); } } const k=Math.max(1,Math.round(q.d/3.2)); for(let i=0;i<k;i++) for(const x of [-w,w]) win(1,-d+(i+.5)*q.d/k,y,1.0,1.25,x); }
    if(rf>2) for(const x of [-w,w]) win(1,0,h+rf*.36,.8,.8,x);
    if(dr){ const n=Math.max(1,Math.round(q.w/2.9)), u=-w+(Math.floor(n/2)+.5)*q.w/n, z=-d; B.wall(P(u-.6,bs,z-.05),P(u+.6,bs,z-.05),P(u+.6,bs+2.2,z-.05),P(u-.6,bs+2.2,z-.05),Nn(0,0,-1),tr,0); B.wall(P(u-.48,bs,z-.08),P(u+.48,bs,z-.08),P(u+.48,bs+2.08,z-.08),P(u-.48,bs+2.08,z-.08),Nn(0,0,-1),H(q.dcol||'#1f5a43'),15); bx(u-1.2,u+1.2,-1,bs-.05,z-1.5,z,[.45,.36,.28],0); for(const s of [-1,1]) bx(u+s*1.1-.06,u+s*1.1+.06,bs-.05,bs+2.35,z-1.45,z-1.33,tr,0); bx(u-1.35,u+1.35,bs+2.35,bs+2.5+(q.snow?.22:0),z-1.6,z,q.snow?[.95,.97,1]:tr,q.snow?2:0); }
    return P; }

  /* ---------- partiklar ---------- */
  function parts(max){ const f=new Float32Array(max*12), L=[]; return { f, n:0, L,
      // p: läge, hastighet, storlek, tillväxt, livslängd, färg, täckning, slag (0 moln, 1 korn, 2 gnista), drag, tyngd
      add(x,y,z,vx,vy,vz,s,gr,life,c,a,k,dr,g){ if(L.length>=max) L.shift(); L.push({x,y,z,vx,vy,vz,s,gr,t:life,T:life,c,a,k:k||0,dr:dr==null?1.5:dr,g:g==null?0:g}); },
      step(dt,ground,wind,cam){ let n=0; const w=wind||[0,0], cx=cam?cam[0]:0, cy=cam?cam[1]:0, cz=cam?cam[2]:0, sh=1/110; for(let i=L.length-1;i>=0;i--){ const p=L[i]; p.t-=dt; if(p.t<=0){ L[i]=L[L.length-1]; L.pop(); continue; } const k=Math.exp(-p.dr*dt); p.vx=(p.vx-w[0])*k+w[0]; p.vz=(p.vz-w[1])*k+w[1]; p.vy=p.vy*k-p.g*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; p.s+=p.gr*dt; if(ground){ const gy=ground(p.x,p.z)+p.s*.25; if(p.y<gy){ p.y=gy; p.vy=Math.abs(p.vy)*.15; p.vx*=.7; p.vz*=.7; } } }
        L.length>1&&cam&&cam.pos&&L.sort((a,b)=>((b.x-cam.pos[0])**2+(b.y-cam.pos[1])**2+(b.z-cam.pos[2])**2)-((a.x-cam.pos[0])**2+(a.y-cam.pos[1])**2+(a.z-cam.pos[2])**2));
        for(const p of L){ const o=n*12, q=p.t/p.T, a=p.a*Math.min(1,q*2.2)*Math.min(1,(1-q)*9+.25); f[o]=p.x; f[o+1]=p.y; f[o+2]=p.z; f[o+3]=p.s; f[o+4]=p.c[0]; f[o+5]=p.c[1]; f[o+6]=p.c[2]; f[o+7]=a; f[o+8]=(p.vx-cx)*sh; f[o+9]=(p.vy-cy)*sh; f[o+10]=(p.vz-cz)*sh; f[o+11]=p.k; n++; } this.n=n; return this; },
      clear(){ L.length=0; this.n=0; } }; }

  /* ---------- spår: band som följer marken ---------- */
  function trail(max,gap){ const P=[]; return { P, push(x,y,z,w,a,nx,nz){ const l=P[P.length-1]; if(l&&l.a>0&&a>0&&(x-l.x)**2+(z-l.z)**2<gap*gap){ return; } P.push({x,y,z,w,a,nx,nz}); if(P.length>max) P.shift(); }, clear(){ P.length=0; },
      // kind 0 skidspår, 1 bromsspår
      build(B,kind,zmin,zmax){ for(let i=1;i<P.length;i++){ const a=P[i-1], b=P[i]; if(a.a<=0||b.a<=0||b.z<zmin||a.z>zmax) continue; const d=(b.x-a.x)**2+(b.z-a.z)**2; if(d>9) continue; B.need(6); const v=(p,s)=>B.v(p.x+p.nx*p.w*s,p.y+.012,p.z+p.nz*p.w*s,0,1,0,[s,p.a,kind],25); v(a,-1); v(a,1); v(b,1); v(a,-1); v(b,1); v(b,-1); } } }; }

  /* ---------- textbild: rutor läggs ut i rader; ger bildlägen [u0,v0,u1,v1] ---------- */
  function atlas(size){ const c=document.createElement('canvas'); c.width=size; c.height=size; const g=c.getContext('2d'); let x=2, y=2, rh=0; const R={}; return { c, R, put(k,w,h,fn){ if(R[k]) return R[k]; if(x+w+2>size){ x=2; y+=rh+4; rh=0; } g.save(); g.translate(x,y); g.beginPath(); g.rect(0,0,w,h); g.clip(); fn(g,w,h); g.restore(); R[k]=[(x+1)/size,(y+1)/size,(x+w-1)/size,(y+h-1)/size]; x+=w+4; rh=Math.max(rh,h); return R[k]; } }; }
  const FONT='Fredoka, system-ui, sans-serif';
  function bib(g,w,h,num,bg,fg,ac,txt){ g.fillStyle=bg; g.fillRect(0,0,w,h); g.fillStyle=ac; g.fillRect(0,0,w,h*.13); g.fillRect(0,h*.88,w,h*.12); g.fillStyle='#fff'; g.font=`700 ${h*.09}px ${FONT}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt||'FRAULEINS',w/2,h*.07); g.fillStyle=fg; g.font=`800 ${h*.62}px ${FONT}`; g.fillText(String(num),w/2,h*.53,w*.8); }
  function board(g,w,h,txt,bg,fg,stripe){ g.fillStyle=bg; g.fillRect(0,0,w,h); if(stripe){ g.fillStyle=stripe; g.fillRect(0,h*.86,w,h*.14); g.beginPath(); g.moveTo(0,0); g.lineTo(h*.7,0); g.lineTo(h*.2,h); g.lineTo(0,h); g.fill(); } g.fillStyle=fg; g.font=`700 ${h*.56}px ${FONT}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,w/2,h*.47,w*.88); }
  return {athlete, house, parts, trail, atlas, bib, board, limb, ski, V:{add,sub,mix,mul,dot,cross,nrm,perp}};
})();

/* SLGL – 3D-motorn som slalom, skidskytte och Sommarvägen delar (WebGL 2).
   Bilden räknas i verkligt ljus (HDR): sol och himmelsljus, mjuka skuggor i två steg, material med egen yta (pistad snö, puder,
   asfalt, klippa, trä, lack, glas, tyg, hud), skog av grenar med snö, vatten och våta gator som speglar.
   Sedan efterbehandling som i en filmkamera: ljus som blommar ut, solstrålar, rörelseoskärpa, skuggor i vrår och färgton.
   Klarar enheten inte bildfrekvensen sänks upplösning och effekter stegvis av sig själva (se "kvalitet").
   Finns inte WebGL 2 faller spelen tillbaka på den enkla grafiken. */
const SLGL=(()=>{
  /* ---------- gemensamt för alla motorer: färger, brus och bilden med grenar och löv ---------- */
  const HEX={}; const hex=h=>HEX[h]||(HEX[h]=[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]);
  const col=c=>typeof c==='string'?(c[0]==='#'&&c.length===7?hex(c):c[0]==='#'&&c.length===4?hex('#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3]):[.5,.5,.5]):c;
  const lin=c=>[Math.pow(c[0],2.2),Math.pow(c[1],2.2),Math.pow(c[2],2.2)], clamp=(v,a,b)=>v<a?a:v>b?b:v;
  function rng(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  // brusbild som går att lägga kant i kant: RG = ytans lutning, B = höjd, A = finkornigt brus (glitter)
  let NOISE=null; const NS=256;
  function noisePix(){ if(NOISE) return NOISE; const S=NS, r=rng(77), h=new Float32Array(S*S); let amp=.5, tot=0;
    for(let per=4;per<=128;per*=2){ const G=new Float32Array(per*per); for(let i=0;i<G.length;i++) G[i]=r(); const k=per/S, s=t=>t*t*t*(t*(t*6-15)+10);
      for(let y=0;y<S;y++){ const v=y*k, y0=Math.floor(v), fy=s(v-y0), a=(y0%per)*per, b=((y0+1)%per)*per; for(let x=0;x<S;x++){ const u=x*k, x0=Math.floor(u), fx=s(u-x0), i=x0%per, j=(x0+1)%per; const p=G[a+i]+(G[a+j]-G[a+i])*fx, q=G[b+i]+(G[b+j]-G[b+i])*fx; h[y*S+x]+=(p+(q-p)*fy)*amp; } }
      tot+=amp; amp*=.55; }
    let mn=9, mx=-9; for(let i=0;i<h.length;i++){ if(h[i]<mn) mn=h[i]; if(h[i]>mx) mx=h[i]; } for(let i=0;i<h.length;i++) h[i]=(h[i]-mn)/(mx-mn);
    const o=new Uint8Array(S*S*4); for(let y=0;y<S;y++) for(let x=0;x<S;x++){ const i=y*S+x, dx=h[y*S+(x+1)%S]-h[y*S+(x+S-1)%S], dy=h[((y+1)%S)*S+x]-h[((y+S-1)%S)*S+x]; o[i*4]=clamp(127.5-dx*1500,0,255); o[i*4+1]=clamp(127.5-dy*1500,0,255); o[i*4+2]=h[i]*255; o[i*4+3]=r()*255; }
    return NOISE=o; }
  // grenar, löv, gräs och hela träd på håll – ritas en gång. Rutnät 4×4.
  let LEAF=null; const CELL=256;
  const LC=(i,u,v)=>[((i%4)+.012+u*.976)/4,((i>>2)+.012+v*.976)/4];                 // ruta i, u åt höger, v nedåt
  function leafCanvas(){ if(LEAF) return LEAF; const c=document.createElement('canvas'); c.width=c.height=CELL*4; const g=c.getContext('2d'), r=rng(5), P=Math.PI;
    const cell=(i,fn)=>{ g.save(); g.translate((i%4)*CELL,(i>>2)*CELL); g.beginPath(); g.rect(2,2,CELL-4,CELL-4); g.clip(); fn(CELL); g.restore(); };
    const mixc=(a,b,t)=>`rgb(${a.map((v,k)=>Math.round(v+(b[k]-v)*t)).join(',')})`;
    // granris: kvistar ut från en mittgren; snö lägger sig ovanpå i klumpar
    const bough=(S,snow,base,tip)=>{ g.lineCap='round'; const mid=S*.5, L=S*.95; g.strokeStyle='#3a281c'; g.lineWidth=6; g.beginPath(); g.moveTo(0,mid); g.quadraticCurveTo(L*.5,mid-6,L,mid+4); g.stroke();
      for(let pass=0;pass<2;pass++) for(let k=0;k<44;k++){ const t=.03+k/44*.95, x=t*L, w=(1-t*.82)*S*.46*(.72+r()*.4), sd=k%2?1:-1, a=sd*(.72+r()*.35), ex=x+Math.cos(a)*w*.75, ey=mid+Math.sin(a)*w;
          g.strokeStyle='#33261b'; g.lineWidth=2; g.beginPath(); g.moveTo(x,mid); g.lineTo(ex,ey); g.stroke();
          for(let n=0;n<17;n++){ const q=n/17, nx=x+(ex-x)*q, ny=mid+(ey-mid)*q, nl=(15-q*6)*(.8+r()*.5); for(const s2 of [-1,1]){ const b=Math.atan2(ey-mid,ex-x)+s2*(.75+r()*.35); g.strokeStyle=mixc(base,tip,clamp(q*.6+t*.35+r()*.35-.15,0,1)); g.lineWidth=2.3; g.beginPath(); g.moveTo(nx,ny); g.lineTo(nx+Math.cos(b)*nl,ny+Math.sin(b)*nl); g.stroke(); } } }
      if(snow) for(let k=0;k<150;k++){ const t=.02+r()*.93, x=t*L, w=(1-t*.82)*S*.4, y=mid+(r()+r()-1)*w, rr=(5+r()*11)*(1-t*.4); g.fillStyle=mixc([206,220,240],[255,255,255],r()); g.beginPath(); g.ellipse(x+Math.abs(y-mid)*.7,y,rr*1.5,rr*.75,(y>mid?1:-1)*.6,0,P*2); g.fill(); } };
    cell(0,S=>bough(S,true,[26,52,40],[64,98,70])); cell(1,S=>bough(S,false,[20,44,28],[74,112,58]));
    // lövklasar: björk sommar, höst, mörkt lövträd
    const leaves=(S,cols,n,sz)=>{ for(let k=0;k<26;k++){ const a=r()*P*2, l=S*(.2+r()*.25); g.strokeStyle='rgba(60,42,34,.9)'; g.lineWidth=2.2; g.beginPath(); g.moveTo(S/2,S/2); g.lineTo(S/2+Math.cos(a)*l,S/2+Math.sin(a)*l); g.stroke(); }
      for(let k=0;k<n;k++){ const a=r()*P*2, d=Math.pow(r(),.6)*S*.455, x=S/2+Math.cos(a)*d, y=S/2+Math.sin(a)*d, q=r(), c1=cols[Math.floor(r()*cols.length)]; g.save(); g.translate(x,y); g.rotate(r()*P*2); g.fillStyle=mixc(c1,[Math.min(255,c1[0]*1.35+10),Math.min(255,c1[1]*1.3+10),c1[2]*1.05],q*.8*(1-y/S)+.1); g.beginPath(); g.moveTo(-sz,0); g.quadraticCurveTo(0,-sz*.75,sz,0); g.quadraticCurveTo(0,sz*.75,-sz,0); g.fill(); g.strokeStyle='rgba(0,0,0,.12)'; g.lineWidth=1; g.beginPath(); g.moveTo(-sz,0); g.lineTo(sz,0); g.stroke(); g.restore(); } };
    cell(2,S=>leaves(S,[[70,112,36],[92,138,44],[52,92,30]],430,9.5)); cell(3,S=>leaves(S,[[214,120,22],[232,164,34],[190,74,20],[240,196,60]],430,9.5)); cell(4,S=>leaves(S,[[38,72,34],[52,92,40],[30,58,30]],430,11));
    // gräs och ängsblommor (växer från rutans underkant)
    const grass=(S,cols,n,fl)=>{ g.lineCap='round'; for(let k=0;k<n;k++){ const x=S*(.12+r()*.76), h=S*(.45+r()*.5), b=(r()-.5)*S*.4, c1=cols[Math.floor(r()*cols.length)], gr=g.createLinearGradient(0,S,0,S-h); gr.addColorStop(0,mixc(c1,[12,20,8],.55)); gr.addColorStop(1,mixc(c1,[230,232,160],.18)); g.strokeStyle=gr; g.lineWidth=3+r()*3.4; g.beginPath(); g.moveTo(x,S); g.quadraticCurveTo(x+b*.2,S-h*.6,x+b,S-h); g.stroke(); }
      if(fl) for(let k=0;k<fl;k++){ const x=S*(.12+r()*.76), y=S*(.08+r()*.5), q=k%5, R=q===4?7:9; g.strokeStyle='#4c6b2c'; g.lineWidth=2.4; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(r()-.5)*20,S); g.stroke();
        if(q===4){ g.fillStyle='#8a4fd0'; for(let j=0;j<8;j++){ g.beginPath(); g.arc(x+(j%2?3:-3),y+j*7,5.5,0,7); g.fill(); } } else { g.fillStyle=['#ffffff','#f7d038','#5b83ec','#ee6aa4'][q]; for(let j=0;j<8;j++){ const a=j/8*P*2; g.beginPath(); g.ellipse(x+Math.cos(a)*R*.7,y+Math.sin(a)*R*.7,R*.55,R*.3,a,0,7); g.fill(); } g.fillStyle=q===1?'#d98f16':'#f7c51e'; g.beginPath(); g.arc(x,y,R*.38,0,7); g.fill(); } } };
    cell(5,S=>grass(S,[[84,124,42],[104,140,50],[66,104,38]],95,0)); cell(6,S=>grass(S,[[84,124,42],[104,140,50]],60,17)); cell(7,S=>grass(S,[[190,164,98],[168,138,76],[204,184,124]],85,0));
    // kala frostiga björkkvistar
    cell(8,S=>{ const br=(x,y,a,l,w)=>{ if(l<9) return; const ex=x+Math.cos(a)*l, ey=y+Math.sin(a)*l; g.strokeStyle=w>3?'#54443e':'#6d5b55'; g.lineWidth=w; g.beginPath(); g.moveTo(x,y); g.lineTo(ex,ey); g.stroke(); g.strokeStyle='rgba(238,244,252,.9)'; g.lineWidth=w*.55; g.beginPath(); g.moveTo(x,y-w*.4); g.lineTo(ex,ey-w*.4); g.stroke(); const n=2+Math.floor(r()*2); for(let k=0;k<n;k++) br(ex,ey,a+(r()-.5)*1.3,l*(.68+r()*.18),w*.66); }; g.lineCap='round'; for(let k=0;k<5;k++) br(S*.06,S*.5,-.6+k*.3,S*.24,5); });
    // tallbarr i tofsar, med och utan snö
    const pine=(S,snow)=>{ g.strokeStyle='#5a3c28'; g.lineWidth=5; for(let k=0;k<9;k++){ const a=k/9*P*2+r(), l=S*.33; g.beginPath(); g.moveTo(S/2,S/2); g.lineTo(S/2+Math.cos(a)*l,S/2+Math.sin(a)*l); g.stroke(); }
      for(let k=0;k<46;k++){ const a=r()*P*2, d=Math.sqrt(r())*S*.36, x=S/2+Math.cos(a)*d, y=S/2+Math.sin(a)*d; for(let j=0;j<30;j++){ const b=r()*P*2, l=20+r()*15; g.strokeStyle=mixc([24,48,34],[70,100,62],r()*.8); g.lineWidth=2; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(b)*l,y+Math.sin(b)*l); g.stroke(); } if(snow){ g.fillStyle=mixc([214,226,244],[255,255,255],r()); g.beginPath(); g.ellipse(x,y-7,15+r()*8,9+r()*4,0,0,7); g.fill(); } } };
    cell(9,S=>pine(S,true)); cell(10,S=>pine(S,false));
    // hela träd på håll: staplade med samma grenar
    const far=(src,snow)=>S=>{ g.fillStyle='#3a2a1e'; g.fillRect(S/2-3,S*.8,6,S*.2); for(let k=0;k<17;k++){ const t=k/16, y=S*(.985-t*.93)-8, w=S*(.33*(1-t)+.03); for(const sd of [-1,1]) for(let j=0;j<2;j++){ g.save(); g.translate(S/2,y); g.scale(sd,1); g.rotate(.32-j*.2); g.filter='none'; g.drawImage(c,(src%4)*CELL+3,(src>>2)*CELL+3,CELL-6,CELL-6,0,-w*.33,w*(1-.3*j),w*.66); g.restore(); } } const sh=g.createLinearGradient(S*.2,0,S*.8,0); g.globalCompositeOperation='source-atop'; sh.addColorStop(0,'rgba(10,20,30,0)'); sh.addColorStop(1,'rgba(8,16,30,.4)'); g.fillStyle=sh; g.fillRect(0,0,S,S); g.globalCompositeOperation='source-over'; };
    cell(11,far(0,true)); cell(12,far(1,false));
    const farL=(src,n)=>S=>{ g.strokeStyle='#d9d6cf'; g.lineWidth=6; g.beginPath(); g.moveTo(S/2,S); g.lineTo(S/2,S*.3); g.stroke(); const lob=[]; for(let k=0;k<9;k++){ const a=k*2.4; lob.push(k?[S/2+Math.cos(a)*S*(.10+r()*.10),S*(.17+k*.052),S*(.17+r()*.04)]:[S/2,S*.36,S*.27]); } for(let k=0;k<(n||84);k++){ const l=lob[k%9], a=r()*P*2, d=Math.sqrt(r())*l[2]*.75, x=l[0]+Math.cos(a)*d, y=l[1]+Math.sin(a)*d*.8, w=S*(.13+r()*.07); g.drawImage(c,(src%4)*CELL+3,(src>>2)*CELL+3,CELL-6,CELL-6,x-w/2,y-w/2,w,w); } g.globalCompositeOperation='source-atop'; const sh=g.createLinearGradient(S*.2,S*.1,S*.7,S*.8); sh.addColorStop(0,'rgba(255,255,220,.12)'); sh.addColorStop(1,'rgba(10,16,20,.45)'); g.fillStyle=sh; g.fillRect(0,0,S,S*.72); g.globalCompositeOperation='source-over'; };
    cell(13,farL(2)); cell(14,farL(3)); cell(15,S=>{ g.lineCap='round'; const br=(x,y,a,l,w)=>{ if(l<5) return; const ex=x+Math.cos(a)*l, ey=y+Math.sin(a)*l; g.strokeStyle=w>3?'#b9b2ac':'#8b7d78'; g.lineWidth=w; g.beginPath(); g.moveTo(x,y); g.lineTo(ex,ey); g.stroke(); if(w<4){ g.strokeStyle='rgba(240,245,252,.8)'; g.lineWidth=w*.5; g.stroke(); } const n=w>4?3:2; for(let k=0;k<n;k++) br(ex,ey,a+(r()-.5)*1.25,l*(.66+r()*.16),w*.62); }; br(S/2,S,-P/2,S*.27,8); br(S/2,S*.78,-P/2+.35,S*.2,4.5); br(S/2,S*.74,-P/2-.4,S*.2,4.5); });
    // färgen fylls ut under genomskinliga kanter, annars får grenarna mörka eller ljusa konturer på håll
    try{ const im=g.getImageData(0,0,c.width,c.height), d=im.data, avg=[]; for(let i=0;i<16;i++){ let R=0,G=0,B=0,n=0; for(let y=0;y<CELL;y+=3) for(let x=0;x<CELL;x+=3){ const o=(((i>>2)*CELL+y)*c.width+(i%4)*CELL+x)*4; if(d[o+3]>200){ R+=d[o]; G+=d[o+1]; B+=d[o+2]; n++; } } avg.push(n?[R/n,G/n,B/n]:[90,100,90]); }
      LEAF={w:c.width,h:c.height,d}; for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){ const o=(y*c.width+x)*4, a=d[o+3]/255; if(a<.98){ const v=avg[(y/CELL|0)*4+(x/CELL|0)]; for(let k=0;k<3;k++) d[o+k]=d[o+k]*a+v[k]*(1-a); } } }catch(e){ LEAF=null; }
    return LEAF; }

  /* ---------- ljus och stämning. Färger som de ser ut på skärmen; styrkorna är verkliga förhållanden ---------- */
  const LOOK={
    sun:   {zen:[.22,.47,.84],hor:[.74,.85,.96],sunC:[1,.945,.855],sunI:3.7,ambI:.95,exp:.51,cloud:.46,vig:.22,gnd:[.80,.86,.95],fogK:1,shaft:.55,sat:1.10,con:1.07,tint:[1.01,1,1]},
    cloud: {zen:[.56,.62,.70],hor:[.76,.80,.85],sunC:[1,.97,.92],sunI:.8,ambI:1.75,exp:.62,vig:.25,cloud:.95,gnd:[.8,.84,.9],fogK:1.2,shaft:0,sat:1.02,con:1.08,tint:[.99,1,1.02]},
    snow:  {zen:[.70,.74,.79],hor:[.83,.86,.90],sunC:[1,.98,.95],sunI:.45,ambI:1.75,exp:.60,vig:.22,cloud:1,gnd:[.85,.88,.92],fogK:1.5,shaft:0,sat:.98,con:1.06,tint:[.99,1,1.02]},
    cold:  {zen:[.13,.36,.76],hor:[.74,.83,.94],sunC:[1,.87,.70],sunI:3.9,ambI:.8,exp:.6,vig:.25,cloud:.18,gnd:[.76,.84,.96],fogK:.8,shaft:.8,sat:1.12,con:1.09,tint:[1.02,1,.99]},
    valfog:{zen:[.17,.42,.82],hor:[.80,.87,.94],sunC:[1,.93,.82],sunI:3.6,ambI:.95,exp:.55,vig:.22,cloud:.4,gnd:[.82,.87,.95],fogK:1.1,shaft:.85,sat:1.08,con:1.06,tint:[1.01,1,1]},
    dusk:  {zen:[.13,.17,.42],hor:[.74,.50,.55],sunC:[1,.62,.42],sunI:1.0,ambI:.62,exp:.95,vig:.35,glow:.30,cloud:.55,gnd:[.42,.42,.62],fogK:1.1,shaft:.7,sat:1.14,con:1.06,tint:[1.02,.99,1.03],star:.5}
  };

  /* ---------- geometribyggare ---------- */
  const FL=10;                                   // flyttal per hörn: läge 3, normal 3, färg 3, material 1
  // material: 0 föremål · 1 pistad snö · 2 orörd snö · 3 målat på marken · 4 tunt tyg, lyst från båda håll
  //           5 billack · 6 glas · 7 krom · 8 självlysande · 9 fjärran fjäll · 10 grenar och löv (färg = bildens läge + ljushet)
  //           11 asfalt med vägmarkering · 12 mark (gräs, jord, sand) · 13 klippa · 14 vatten · 15 träpanel · 16 hud
  //           17 fasad med fönster · 18 tävlingsdräkt · 19 blank plast (hjälm, skidor) · 20 skidglasögon · 21 tegeltak
  //           22 bild med text (färg = bildens läge + styrka) · 23 människor i publiken · 24 nät · 25 åkspår i snön · 26 bark
  function Builder(cap){ this.f=new Float32Array((cap||4096)*FL); this.n=0; }
  Builder.prototype={
    reset(){ this.n=0; return this; },
    need(k){ if((this.n+k)*FL>this.f.length){ const g=new Float32Array(Math.max(this.f.length*2,(this.n+k)*FL)); g.set(this.f.subarray(0,this.n*FL)); this.f=g; } },
    v(x,y,z,nx,ny,nz,c,m){ const f=this.f, o=this.n*FL; f[o]=x; f[o+1]=y; f[o+2]=z; f[o+3]=nx; f[o+4]=ny; f[o+5]=nz; f[o+6]=c[0]; f[o+7]=c[1]; f[o+8]=c[2]; f[o+9]=m; this.n++; },
    tri(a,b,c,cl,m){ cl=col(cl); this.need(3); let nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]), ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]), nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); const l=Math.hypot(nx,ny,nz)||1; nx/=l; ny/=l; nz/=l;
      if(ny<0&&m!==4){ nx=-nx; ny=-ny; nz=-nz; }
      this.v(a[0],a[1],a[2],nx,ny,nz,cl,m||0); this.v(b[0],b[1],b[2],nx,ny,nz,cl,m||0); this.v(c[0],c[1],c[2],nx,ny,nz,cl,m||0); },
    quad(a,b,c,d,cl,m){ this.tri(a,b,c,cl,m); this.tri(a,c,d,cl,m); },
    // väggyta med given normal (för lådor: normalen pekar ut även när den är vågrät)
    wall(a,b,c,d,n,cl,m){ cl=col(cl); this.need(6); for(const p of [a,b,c,a,c,d]) this.v(p[0],p[1],p[2],n[0],n[1],n[2],cl,m||0); },
    // yta med bild: hörn a,b,c,d med bildlägen (u0,v0) vid a och (u1,v1) vid c; w = styrka eller ljushet
    card(a,b,c,d,n,u0,v0,u1,v1,w,m){ this.need(6); const U=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]], P=[a,b,c,d]; for(const i of [0,1,2,0,2,3]) this.v(P[i][0],P[i][1],P[i][2],n[0],n[1],n[2],[U[i][0],U[i][1],w],m); },
    box(x0,x1,y0,y1,z0,z1,cl,m){ this.wall([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1],cl,m); this.wall([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],cl,m);
      this.wall([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],cl,m); this.wall([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0],cl,m); this.wall([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0],cl,m); },
    // stympad kon mellan a och b med mjuka normaler; c2 ger annan färg i b-änden (t.ex. snö i grantoppen)
    cone(a,b,r1,r2,cl,m,sides,c2,slant){ cl=col(cl); c2=c2?col(c2):cl; sides=sides||6; this.need(sides*6);
      let ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2]; const L=Math.hypot(ax,ay,az)||1; ax/=L; ay/=L; az/=L;
      let ux=Math.abs(ay)>.9?1:0, uy=Math.abs(ay)>.9?0:1, uz=0; let px=uy*az-uz*ay, py=uz*ax-ux*az, pz=ux*ay-uy*ax; const pl=Math.hypot(px,py,pz)||1; px/=pl; py/=pl; pz/=pl;
      const qx=ay*pz-az*py, qy=az*px-ax*pz, qz=ax*py-ay*px, sl=slant==null?(r1-r2)/L:slant;
      let c0=1, s0=0; for(let i=1;i<=sides;i++){ const t=i/sides*6.2831853, c1=Math.cos(t), s1=Math.sin(t);
        const n0x=px*c0+qx*s0+ax*sl, n0y=py*c0+qy*s0+ay*sl, n0z=pz*c0+qz*s0+az*sl, n1x=px*c1+qx*s1+ax*sl, n1y=py*c1+qy*s1+ay*sl, n1z=pz*c1+qz*s1+az*sl;
        const A0=[a[0]+(px*c0+qx*s0)*r1,a[1]+(py*c0+qy*s0)*r1,a[2]+(pz*c0+qz*s0)*r1], A1=[a[0]+(px*c1+qx*s1)*r1,a[1]+(py*c1+qy*s1)*r1,a[2]+(pz*c1+qz*s1)*r1];
        const B0=[b[0]+(px*c0+qx*s0)*r2,b[1]+(py*c0+qy*s0)*r2,b[2]+(pz*c0+qz*s0)*r2], B1=[b[0]+(px*c1+qx*s1)*r2,b[1]+(py*c1+qy*s1)*r2,b[2]+(pz*c1+qz*s1)*r2];
        this.v(A0[0],A0[1],A0[2],n0x,n0y,n0z,cl,m||0); this.v(A1[0],A1[1],A1[2],n1x,n1y,n1z,cl,m||0); this.v(B1[0],B1[1],B1[2],n1x,n1y,n1z,c2,m||0);
        if(r2>1e-4){ this.v(A0[0],A0[1],A0[2],n0x,n0y,n0z,cl,m||0); this.v(B1[0],B1[1],B1[2],n1x,n1y,n1z,c2,m||0); this.v(B0[0],B0[1],B0[2],n0x,n0y,n0z,c2,m||0); }
        c0=c1; s0=s1; } },
    sphere(c,r,cl,m,lon,lat){ this.ellip(c,[r,r,r],cl,m,lon,lat); },
    // ellipsoid; R = tre axlar (valfritt) för lutande former
    ellip(c,r,cl,m,lon,lat,R){ cl=col(cl); lon=lon||6; lat=lat||4; this.need(lon*lat*6);
      const P=(rr,y,cc,ss)=>{ let x=rr*cc*r[0], yy=y*r[1], z=rr*ss*r[2], nx=rr*cc/r[0], ny=y/r[1], nz=rr*ss/r[2]; const l=Math.hypot(nx,ny,nz)||1; nx/=l; ny/=l; nz/=l;
        if(R){ const X=R[0][0]*x+R[1][0]*yy+R[2][0]*z, Y=R[0][1]*x+R[1][1]*yy+R[2][1]*z, Z=R[0][2]*x+R[1][2]*yy+R[2][2]*z, A=R[0][0]*nx+R[1][0]*ny+R[2][0]*nz, B=R[0][1]*nx+R[1][1]*ny+R[2][1]*nz, C=R[0][2]*nx+R[1][2]*ny+R[2][2]*nz; x=X; yy=Y; z=Z; nx=A; ny=B; nz=C; }
        this.v(c[0]+x,c[1]+yy,c[2]+z,nx,ny,nz,cl,m||0); };
      for(let j=0;j<lat;j++){ const t0=j/lat*Math.PI, t1=(j+1)/lat*Math.PI, y0=Math.cos(t0), y1=Math.cos(t1), r0=Math.sin(t0), r1=Math.sin(t1);
        for(let i=0;i<lon;i++){ const p0=i/lon*6.2831853, p1=(i+1)/lon*6.2831853, c0=Math.cos(p0), s0=Math.sin(p0), c1=Math.cos(p1), s1=Math.sin(p1);
          if(j>0){ P(r0,y0,c0,s0); P(r0,y0,c1,s1); P(r1,y1,c1,s1); }
          if(j<lat-1){ P(r0,y0,c0,s0); P(r1,y1,c1,s1); P(r1,y1,c0,s0); } } } },
    // rör genom flera tvärsnitt: rings=[{p:mitt, u:sidoaxel, w:djupaxel, a:halv bredd, b:halvt djup, c:färg}] – kroppar, armar och ben med muskelform
    tube(rings,m,sides,colf){ sides=sides||10; const n=rings.length, V=[], Nn=[]; for(let j=0;j<n;j++){ const q=rings[j], row=[]; for(let i=0;i<=sides;i++){ const t=i/sides*6.2831853, c=Math.cos(t), s=Math.sin(t); row.push([q.p[0]+q.u[0]*c*q.a+q.w[0]*s*q.b,q.p[1]+q.u[1]*c*q.a+q.w[1]*s*q.b,q.p[2]+q.u[2]*c*q.a+q.w[2]*s*q.b]); } V.push(row); }
      for(let j=0;j<n;j++){ const row=[]; for(let i=0;i<=sides;i++){ const a=V[j][(i+sides-1)%sides], b=V[j][(i+1)%sides], c=V[Math.max(0,j-1)][i], d=V[Math.min(n-1,j+1)][i], ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2], bx=d[0]-c[0], by=d[1]-c[1], bz=d[2]-c[2]; let x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx; const l=Math.hypot(x,y,z)||1, q=rings[j].p, s=((V[j][i][0]-q[0])*x+(V[j][i][1]-q[1])*y+(V[j][i][2]-q[2])*z)<0?-1:1; row.push([x/l*s,y/l*s,z/l*s]); } Nn.push(row); }
      this.need((n-1)*sides*6); for(let j=0;j<n-1;j++) for(let i=0;i<sides;i++) for(const [a,b] of [[j,i],[j+1,i],[j+1,i+1],[j,i],[j+1,i+1],[j,i+1]]){ const p=V[a][b], q=Nn[a][b], c=colf?colf(a,b/sides,rings[a],i/sides):rings[a].c; this.v(p[0],p[1],p[2],q[0],q[1],q[2],c,m); } },
    // yta över ett rutnät av punkter P[j][i]=[x,y,z] med mjuka normaler; col(j,i) och mat(j,i) per ruta (j längs, i tvärs); flip vänder normalen
    loft(P,colf,matf,flip){ const nj=P.length, ni=P[0].length, Nn=[]; for(let j=0;j<nj;j++){ Nn.push([]); for(let i=0;i<ni;i++){ const a=P[j][Math.max(0,i-1)], b=P[j][Math.min(ni-1,i+1)], c=P[Math.max(0,j-1)][i], d=P[Math.min(nj-1,j+1)][i];
          const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2], bx=d[0]-c[0], by=d[1]-c[1], bz=d[2]-c[2]; let x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx; const l=(Math.hypot(x,y,z)||1)*(flip?-1:1); Nn[j].push([x/l,y/l,z/l]); } }
      this.need((nj-1)*(ni-1)*6); for(let j=0;j<nj-1;j++) for(let i=0;i<ni-1;i++){ const cl=col(colf(j,i)), m=matf?matf(j,i):0; for(const [a,b] of [[j,i],[j+1,i],[j+1,i+1],[j,i],[j+1,i+1],[j,i+1]]){ const p=P[a][b], n=Nn[a][b]; this.v(p[0],p[1],p[2],n[0],n[1],n[2],cl,m); } } },
    capsule(a,b,r1,r2,cl,m,sides){ this.cone(a,b,r1,r2,cl,m,sides||7); if(r1>.028) this.sphere(a,r1,cl,m,sides||7,4); if(r2>.028) this.sphere(b,r2,cl,m,sides||7,4); }
  };

  /* ---------- modeller som ritas många gånger: träd, gräs, publik. Bygger i enhetsstorlek (höjd 1 m = skala) ---------- */
  const MODELS={
    // gran 8 m: våningar av grenar som hänger. lod 0 nära, 1 mellan, 2 på håll (bild)
    spruce(B,lod,snow,seed){ const r=rng(900+seed*17+lod), cel=snow?0:1, H=8;
      if(lod===2){ const [u0,v0]=LC(snow?11:12,0,0), [u1,v1]=LC(snow?11:12,1,1); for(let k=0;k<3;k++){ const a=k/3*Math.PI, c=Math.cos(a)*2.55, s=Math.sin(a)*2.55; B.card([-c,H*1.02,-s],[c,H*1.02,s],[c,-.1,s],[-c,-.1,-s],[-Math.sin(a)*.25,.75,Math.cos(a)*.25],u0,v0,u1,v1,.9,10); } return; }
      B.cone([0,-.4,0],[0,H*.9,0],.17,.03,[.24,.17,.12],26,lod?4:7); const lev=lod?8:15, per=lod?4:6;
      for(let k=0;k<lev;k++){ const t=k/(lev-1), y=H*(.10+t*.84), L=(1-t)*2.05+.34, off=r()*6.28; for(let j=0;j<per;j++){ const a=off+j/per*6.2832+(r()-.5)*.4, l=L*(.82+r()*.34)*(lod?1.12:1), dr=(.42-.5*t)+(r()-.5)*.16, w=l*(lod?.62:.5), ca=Math.cos(a), sa=Math.sin(a), ex=ca*l*Math.cos(dr), ey=y-Math.sin(dr)*l, ez=sa*l*Math.cos(dr), px=-sa*w, pz=ca*w, sag=w*.42, sh=.5+.5*t+(r()-.5)*.12;
          const [u0,v0]=LC(cel,0,0), [u1,v1]=LC(cel,1,1), vm=(v0+v1)/2, nb=[ca*.42,.86,sa*.42];
          // grenen är vikt som ett tak: syns både från sidan och ovanifrån
          B.need(12); const P=[[0,y,0],[ex,ey,ez],[ex+px,ey-sag,ez+pz],[px*.7,y-sag*.7,pz*.7],[ex-px,ey-sag,ez-pz],[-px*.7,y-sag*.7,-pz*.7]];
          const q=(i,u,v,n,s)=>B.v(P[i][0],P[i][1],P[i][2],n[0],n[1],n[2],[u,v,s],10); const n1=[nb[0]+pz*0+px/w*.35,nb[1],nb[2]+pz/w*.35], n2=[nb[0]-px/w*.35,nb[1],nb[2]-pz/w*.35], si=sh*.55;
          q(0,u0,vm,n1,si); q(1,u1,vm,n1,sh); q(2,u1,v0,n1,sh); q(0,u0,vm,n1,si); q(2,u1,v0,n1,sh); q(3,u0,v0,n1,si*1.1); q(0,u0,vm,n2,si); q(1,u1,vm,n2,sh); q(4,u1,v1,n2,sh); q(0,u0,vm,n2,si); q(4,u1,v1,n2,sh); q(5,u0,v1,n2,si*1.1); } }
      { const [u0,v0]=LC(cel,0,.25), [u1,v1]=LC(cel,1,.75); for(let k=0;k<2;k++){ const a=k*1.57, c=Math.cos(a)*.2, s=Math.sin(a)*.2; B.need(6); const P=[[-c,H*.86,-s],[c,H*.86,s],[c*.3,H*1.03,s*.3],[-c*.3,H*1.03,-s*.3]], U=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]]; for(const i of [0,1,2,0,2,3]) B.v(P[i][0],P[i][1],P[i][2],0,1,0,[U[i][0],U[i][1],1],10); } } },
    // tall 10 m: hög rödbrun stam och krona i tofsar
    pine(B,lod,snow,seed){ const r=rng(300+seed*13), H=10, c=snow?9:10; const bx=(r()-.5)*.5, bz=(r()-.5)*.5; B.cone([0,-.4,0],[bx*.5,H*.5,bz*.5],.21,.16,[.30,.22,.17],26,lod?5:8,[.52,.32,.2]); B.cone([bx*.5,H*.5,bz*.5],[bx,H*.93,bz],.16,.05,[.56,.34,.2],26,lod?4:7);
      const n=lod===2?4:lod?8:15; for(let k=0;k<n;k++){ const t=k/n, a=k*2.4+r(), d=(1-Math.abs(t-.35))*1.5*(.5+r()*.6), x=bx+Math.cos(a)*d, z=bz+Math.sin(a)*d, y=H*(.6+t*.4), s=(lod===2?1.9:lod?1.45:1.15)*(1.12-t*.35)*(.85+r()*.3); if(!lod) B.cone([bx*.9,y-.5,bz*.9],[x,y,z],.05,.02,[.5,.31,.19],26,3); MODELS.puff(B,[x,y,z],s,c,.7+.3*t,r,lod?2:3); } },
    // löv i klasar: korsade bilder
    puff(B,p,s,cell,sh,r,n){ const [u0,v0]=LC(cell,0,0), [u1,v1]=LC(cell,1,1); for(let k=0;k<n;k++){ const a=r()*6.28, e=k===n-1&&n>2?1.2:(r()-.5)*.9, ux=Math.cos(a), uz=Math.sin(a), vx=-uz*Math.sin(e), vy=Math.cos(e), vz=ux*Math.sin(e); const P=(i,j)=>[p[0]+(ux*i+vx*j)*s,p[1]+vy*j*s*.8,p[2]+(uz*i+vz*j)*s];
        B.need(6); const q=[[-1,1,u0,v0],[1,1,u1,v0],[1,-1,u1,v1],[-1,-1,u0,v1]]; for(const i of [0,1,2,0,2,3]){ const [x,y,u,v]=q[i], w=P(x,y); let nx=w[0]-p[0]+p[0]*.35, ny=(w[1]-p[1])+s*.55, nz=w[2]-p[2]+p[2]*.35; const l=Math.hypot(nx,ny,nz)||1; B.v(w[0],w[1],w[2],nx/l,ny/l,nz/l,[u,v,sh*(.78+.22*y)],10); } } },
    // björk/lövträd 8 m. cell: 2 sommar, 3 höst, 4 mörkt, 8 kala frostkvistar
    birch(B,lod,cell,seed){ const r=rng(500+seed*29+cell), H=8.5, dark=cell===4, bark=dark?[.25,.19,.14]:[.86,.85,.82];
      if(lod===2){ const i=cell===8?15:cell===3?14:13, [u0,v0]=LC(i,0,0), [u1,v1]=LC(i,1,1); for(let k=0;k<3;k++){ const a=k/3*Math.PI, c=Math.cos(a)*3.9, s=Math.sin(a)*3.9; B.card([-c,H*1.02,-s],[c,H*1.02,s],[c,-.1,s],[-c,-.1,-s],[-Math.sin(a)*.3,.75,Math.cos(a)*.3],u0,v0,u1,v1,cell===4?.6:.95,10); } return; }
      const bx=(r()-.5)*.8, bz=(r()-.5)*.8; B.cone([0,-.4,0],[bx*.4,H*.45,bz*.4],.17,.12,bark,dark?0:27,lod?5:8); B.cone([bx*.4,H*.45,bz*.4],[bx,H*.92,bz],.12,.03,bark,dark?0:27,lod?4:6);
      const n=lod?9:cell===8?15:19; for(let k=0;k<n;k++){ const t=k/n, a=k*2.4+r()*.8, d=Math.sin((.18+t*.82)*Math.PI)*1.75*(.55+r()*.55), x=bx*t+Math.cos(a)*d, z=bz*t+Math.sin(a)*d, y=H*(.36+t*.62); if(!lod) B.cone([bx*t,y-.7,bz*t],[x,y,z],.04,.012,dark?bark:[.5,.44,.4],0,3); MODELS.puff(B,[x,y,z],(lod?1.35:1.02)*(1.1-t*.35),cell,.62+.38*t,r,lod?2:3); } },
    // grästuva: korsade bilder ur marken
    tuft(B,cell,w,h,n){ const [u0,v0]=LC(cell,0,0), [u1,v1]=LC(cell,1,1); for(let k=0;k<n;k++){ const a=k/n*Math.PI+.3, c=Math.cos(a)*w, s=Math.sin(a)*w; B.need(6); const P=[[-c,h,-s],[c,h,s],[c,-.03,s],[-c,-.03,-s]], U=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]; for(const i of [0,1,2,0,2,3]) B.v(P[i][0],P[i][1],P[i][2],-Math.sin(a)*.2,.95,Math.cos(a)*.2,[U[i][0],U[i][1],i<2?1:.55],10); } },
    // människa i publiken; vit jacka färgas per person. pose 0 armar nere, 1 armar upp, 2 med flagga
    fan(B,pose,lod){ const S=lod?5:8, W=[1,1,1], D=[.10,.12,.18], sk=[.86,.64,.50], up=pose>0; for(const d of [-.1,.1]){ B.cone([d,0,0],[d*.9,.84,0],.075,.095,D,23,S-1); if(!lod) B.ellip([d,.04,.05],[.07,.06,.13],[.06,.06,.07],23,6,4); }
      B.cone([0,.78,0],[0,1.15,0],.19,.22,W,23,S); B.cone([0,1.15,0],[0,1.42,0],.22,.12,W,23,S); if(!lod) B.cone([0,1.38,0],[0,1.5,0],.075,.07,[.75,.18,.2],23,6);
      B.ellip([0,1.6,0],[.105,.125,.115],sk,16,S,lod?4:6); B.ellip([0,1.665,-.012],[.118,.1,.125],W,23,S,4); if(!lod) B.sphere([0,1.78,0],.042,W,23,5,4);
      for(const d of [-1,1]){ const s=[d*.2,1.34,0], e=up?[d*.36,1.55,.04]:[d*.29,1.08,.03], h=up?[d*.3,1.86,.05]:[d*.2,.9,.16]; B.cone(s,e,.062,.052,W,23,S-2); B.cone(e,h,.052,.045,W,23,S-2); if(!lod) B.sphere(h,.05,[.1,.1,.14],23,5,4); if(pose===2&&d>0){ B.cone(h,[h[0],h[1]+.62,h[2]],.01,.01,[.8,.8,.8],0,3); B.quad([h[0],h[1]+.3,h[2]],[h[0]+.44,h[1]+.3,h[2]+.03],[h[0]+.44,h[1]+.6,h[2]+.03],[h[0],h[1]+.6,h[2]],[.02,.3,.62],28); B.quad([h[0],h[1]+.41,h[2]-.004],[h[0]+.44,h[1]+.41,h[2]+.026],[h[0]+.44,h[1]+.49,h[2]+.026],[h[0],h[1]+.49,h[2]-.004],[.98,.78,.04],28); B.quad([h[0]+.13,h[1]+.3,h[2]-.004],[h[0]+.2,h[1]+.3,h[2]],[h[0]+.2,h[1]+.6,h[2]],[h[0]+.13,h[1]+.6,h[2]-.004],[.98,.78,.04],28); } } }
  };

  /* ---------- program för grafikkortet ---------- */
  const HD='#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DShadow;\n';
  const SKYF=`uniform vec3 uL,uZen,uHor,uGlow,uGnd; uniform float uAmbI;
vec3 skyCol(vec3 r){ float t=max(r.y,0.); vec3 c=mix(uHor,uZen,1.-exp(-t*3.4)); float s=max(dot(r,uL),0.); return c+uGlow*(.07*pow(s,4.)+.22*pow(s,28.)); }
vec3 ambient(vec3 n){ vec3 up=mix(uZen,uHor,.42), sd=uHor*.82+uGlow*.03; return uAmbI*(n.y>0.?mix(sd,up,n.y):mix(sd*.7+uGnd*.3,uGnd*.62,-n.y)); }
`;
  const VCOM=`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aM; layout(location=4) in vec4 iA; layout(location=5) in vec4 iB;
uniform mat4 uVP,uMod; uniform float uT,uBend,uMir,uCrowd; uniform vec2 uWind; uniform highp sampler2D uRoad; uniform vec3 uRO; uniform vec3 uRS;
out vec3 vW,vN,vC,vO,vT,vR,vNo; flat out float vM; out float vD;
vec4 road(float s){ float f=clamp(s/uRO.y-uRO.x,0.,uRO.z-1.01), i=floor(f); return mix(texelFetch(uRoad,ivec2(int(i),0),0),texelFetch(uRoad,ivec2(int(i)+1,0),0),f-i); }
void place(out vec3 p,out vec3 n){ float cr=cos(iB.x), sr=sin(iB.x); vec3 l=aP*iA.w; l=vec3(l.x*cr+l.z*sr,l.y,-l.x*sr+l.z*cr); n=vec3(aN.x*cr+aN.z*sr,aN.y,-aN.x*sr+aN.z*cr);
  float ph=iA.x*.37+iA.z*.23;
  if(aM>9.5&&aM<10.5){ float h=max(l.y,0.); float g=.6+.4*sin(uT*.7+ph*.3); l.xz+=uWind*h*(.012+.010*sin(uT*1.7+ph))*g; l+=vec3(.7,.35,.6)*sin(uT*vec3(3.1,3.7,2.8)+aP.zxy*2.3+ph)*.016*length(uWind)*smoothstep(0.,2.,h); }
  if(aM>27.5&&aM<28.5) l.z+=sin(aP.x*7.-uT*9.+ph*5.)*.05*iA.w;
  if(uCrowd>0.&&aM>15.5&&aM<28.5){ float j=fract(ph*7.31), w=max(0.,sin(uT*(5.+j*2.)+ph*9.)); l.y+=w*w*.16*uCrowd*step(.35,j); l.x+=sin(uT*(2.+j)+ph*5.)*.03*l.y; }
  vO=iA.xyz+l; vNo=n;
  if(uBend>.5){ bool inst=iA.w!=1.||dot(abs(iA.xyz),vec3(1.))>0.; vec3 o=inst?iA.xyz:l, q=inst?l:vec3(0.); vec4 c=road(o.z); float cs=cos(c.w), sn=sin(c.w), nl=clamp(o.x,-13.,13.), fl=o.x-nl;
    p=vec3(c.x+cs*nl+fl,c.y+o.y*uMir,c.z-sn*nl)+vec3(q.x*cs+q.z*sn,q.y*uMir,-q.x*sn+q.z*cs); n=vec3(n.x*cs+n.z*sn,n.y*uMir,-n.x*sn+n.z*cs); vR=vO; }
  else { p=(uMod*vec4(vO,1.)).xyz; n=mat3(uMod)*n; vR=uRS+vO; } }
`;
  const VS=HD+VCOM+`void main(){ vec3 p,n; place(p,n); vW=p; vN=n; vC=aC; vT=iB.yzw; vM=aM; vec4 q=uVP*vec4(p,1.); vD=q.w; gl_Position=q; }`;
  const FMAIN=`in vec3 vW,vN,vC,vO,vT,vR,vNo; flat in float vM; in float vD; out vec4 outC;
uniform vec3 uSun,uCam,uFog4,uRd,uMark,uHeadP,uHeadD; uniform vec4 uLamp; uniform vec4 uPL[6]; uniform vec3 uPLc; uniform float uPLn,uFogM,uT,uMask,uOpq,uA2C,uSnowy,uWetO,uTree,uHeadI,uExp,uSty; uniform vec3 uLampC;
uniform sampler2D uN,uLf,uAt; uniform sampler2DShadow uS0,uS1; uniform mat4 uLV0,uLV1; uniform vec4 uShP; // x: antal kaskader, y: 1/storlek, z: styrka, w: texelstorlek nära
${SKYF}
vec3 toLin(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
float pcf(sampler2DShadow s,vec3 c,float r){ float a=0.; vec2 d=vec2(uShP.y*r); a+=texture(s,vec3(c.xy+d*vec2(-1.,-1.),c.z))+texture(s,vec3(c.xy+d*vec2(1.,-1.),c.z))+texture(s,vec3(c.xy+d*vec2(-1.,1.),c.z))+texture(s,vec3(c.xy+d*vec2(1.,1.),c.z));
  a+=(texture(s,vec3(c.xy+d*vec2(0.,-1.),c.z))+texture(s,vec3(c.xy+d*vec2(0.,1.),c.z))+texture(s,vec3(c.xy+d*vec2(-1.,0.),c.z))+texture(s,vec3(c.xy+d*vec2(1.,0.),c.z)))*2.+texture(s,c)*4.; return a/16.; }
float shadow(vec3 N,float bs){ if(uShP.x<.5) return 1.; float ndl=clamp(dot(N,uL),0.,1.); vec3 p=vW+N*(.02+.05*(1.-ndl))*bs; vec3 c=(uLV0*vec4(p,1.)).xyz*.5+.5; vec2 e=abs(c.xy-.5)*2.; float m=max(e.x,e.y); float s=1.;
  if(uShP.x>1.5){ float k=smoothstep(.86,.98,m); if(k<1.&&c.z<1.) s=pcf(uS0,vec3(c.xy,c.z-.0006),1.35); if(k>0.){ vec3 q=(uLV1*vec4(vW+N*.22*bs,1.)).xyz*.5+.5; vec2 f=abs(q.xy-.5)*2.; float mf=max(f.x,f.y), s2=1.; if(mf<1.&&q.z<1.) s2=mix(pcf(uS1,vec3(q.xy,q.z-.0009),1.1),1.,smoothstep(.85,1.,mf)); s=mix(s,s2,k); } }
  else if(m<1.&&c.z<1.) s=mix(pcf(uS0,vec3(c.xy,c.z-.0008),1.1),1.,smoothstep(.85,1.,m));
  return mix(1.,s,uShP.z); }
vec3 env(vec3 r,float ro){ vec3 s=skyCol(vec3(r.x,abs(r.y)*(1.-ro*.5)+ro*.12,r.z)); vec3 g=uGnd*uAmbI*.75; float h=r.y; if(uTree>0.){ float n=texture(uN,vec2(atan(r.z,r.x)*1.9,.37)).b*.13*uTree; s=mix(s*.10+vec3(.004,.010,.006),s,smoothstep(n-.012-ro*.1,n+.02+ro*.1,h)); } return mix(g,s,smoothstep(-.05-ro*.35,.03+ro*.3,h)); }
float ggx(vec3 N,vec3 V,float ro){ vec3 H=normalize(V+uL); float a=ro*ro, nh=max(dot(N,H),0.), d=nh*nh*(a*a-1.)+1.; return a*a/(d*d*12.)*max(dot(N,uL),0.); }
vec3 lamps(vec3 N){ vec3 c=vec3(0.); if(uLamp.w>0.){ float ds=mod(vR.z+uLamp.x*.5,uLamp.x)-uLamp.x*.5; for(int i=0;i<2;i++){ vec3 d=vec3((i==0?-1.:1.)*uLamp.y-vR.x,uLamp.z-vR.y,-ds); float r2=dot(d,d); vec3 l=d/sqrt(r2); c+=uLampC*uLamp.w*(max(dot(N,l),0.)*.85+.15)*smoothstep(.12,.75,l.y)/(1.+r2*.028); } }
  for(int i=0;i<6;i++){ if(float(i)>=uPLn) break; vec3 d=uPL[i].xyz-vW; float r2=dot(d,d); vec3 l=d/sqrt(r2); c+=uPLc*uPL[i].w*(max(dot(N,l),0.)*.9+.1)*smoothstep(.10,.5,l.y)/(1.+r2*.011); }
  if(uHeadI>0.){ vec3 d=vW-uHeadP; float z=length(d); vec3 l=d/z; float k=smoothstep(.86,.985,dot(l,uHeadD))*uHeadI/(1.+z*z*.0028); c+=vec3(1.,.95,.84)*k*(max(dot(N,-l),0.)*.8+.2); } return c; }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 fogIt(vec3 c,out float f){ vec3 d=vW-uCam; float L=length(d); vec3 r=d/L; float hy=max(.5*(vW.y+uCam.y)-uFog4.z,0.), dn=uFog4.x*mix(1.,exp(-hy/uFog4.y),.7); f=min(1.-exp(-L*dn),uFogM); vec3 fc=skyCol(normalize(vec3(r.x,max(r.y,0.)*.6+.03,r.z))); return mix(c,fc,f); }
`;
  const FS=HD+FMAIN+`uniform vec4 uVF; uniform vec3 uVFc;
void main(){ float m=vM; vec3 V=normalize(uCam-vW), N=normalize(vN), c=vC, col; float al=1.;
  if(m>9.5&&m<10.5){ vec4 t=texture(uLf,vC.xy); float a=t.a; a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.); if(uA2C>.5){ if(a<.04) discard; al=a; } else if(a<.5) discard;
    if(dot(N,V)<0.) N=mix(N,-N,.35); vec3 b=toLin(t.rgb)*vT*(.35+.75*vC.z); if(vD>70.) b=mix(b,vec3(dot(b,vec3(.33))),.25); float d=dot(N,uL), s=shadow(N,1.5), bk=pow(max(dot(-V,uL),0.),3.);
    col=b*(ambient(N)*(.45+.6*vC.z)+uSun*s*(max(d*.75+.25,0.)*(.55+.45*vC.z)+bk*.55*vT)+lamps(N)); }
  else if(m>7.5&&m<8.5){ col=toLin(c)*3.2/uExp*.5; }
  else if(m>21.5&&m<22.5){ vec4 t=texture(uAt,vC.xy); if(t.a<.35) discard; if(dot(N,V)<0.) N=-N; vec3 b=toLin(t.rgb); col=b*(ambient(N)+uSun*(max(dot(N,uL),0.)*.85+.06)*shadow(N,1.)+lamps(N))*.85+b*vC.z*3.2/uExp*.5; }
  else if(m>23.5&&m<24.5){ if(dot(N,V)<0.) N=-N; vec3 T=normalize(vec3(-vNo.z,0.,vNo.x)+1e-5); vec2 g=vec2(dot(vO,T),vO.y)*11.; g=vec2(g.x+g.y,g.x-g.y)*.7; vec2 w=fwidth(g)+.02, q=abs(fract(g)-.5); vec2 ln=1.-smoothstep(vec2(.10),vec2(.10)+w,.5-q); float a=max(ln.x,ln.y); a=mix(a,.55,smoothstep(.4,1.4,max(w.x,w.y))); if(uA2C>.5){ if(a<.05) discard; al=a; } else if(a<.5) discard;
    vec3 b=toLin(c); col=b*(ambient(N)+uSun*(abs(dot(N,uL))*.6+.2)*shadow(N,1.)); }
  else if(m>4.5&&m<7.5){ // lack, glas, krom
    if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.), fr=pow(1.-nv,5.), d=max(dot(N,uL),0.), s=shadow(N,1.); vec3 R=reflect(-V,N), b=toLin(c); vec3 lp=lamps(N);
    vec3 H=normalize(V+uL); float nh=max(dot(N,H),0.);
    if(m<5.5){ float fl=texture(uN,vO.xz*9.+vO.yy*7.).a; float F=.10+.78*fr; vec3 dif=b*(ambient(N)+uSun*d*s+lp); float sp=pow(nh,900.)*18.+pow(nh,40.)*.35+pow(nh,140.)*step(.93,fl)*3.; col=dif*(1.-F)+env(R,.04)*F*1.15+b*env(R,.45)*.42+uSun*s*sp*(.25+F)+lp*.12; }
    else if(m<6.5){ float F=.06+.85*fr; col=b*ambient(N)*.25*(1.-F)+env(R,.02)*F+uSun*s*pow(nh,1200.)*12.; al=mix(clamp(.26+.7*F,0.,1.),1.,uOpq); if(uOpq<.5) col*=1.; }
    else { col=env(R,.08)*b*1.05+uSun*s*pow(nh,300.)*8.*b+lp*b*.5; } }
  else if(m>.5&&m<2.5||m>8.5&&m<9.5){ // snö: pistad (manchester), orörd (drivor, vindmönster) och fjärran fjäll
    vec3 b=toLin(c); float lum=dot(b,vec3(.3,.5,.2)); vec2 q=vO.xz; float near=clamp(1.-vD/60.,0.,1.); vec4 n0=texture(uN,q/23.), n1=texture(uN,q/3.1);
    if(m<1.5){ float fr=9.; vec2 dq=vec2(q.x+(texture(uN,q/61.).b-.5)*1.2,q.y); vec4 n8=texture(uN,vec2(q.x/1.3,q.y/9.)); float w=fwidth(dq.x*fr), k=clamp(1.-w*1.6,0.,1.), ph=fract(dq.x*fr), st=(ph<.5?1.:-1.)*smoothstep(0.,.12,abs(ph-.5)*2.)*(1.-smoothstep(.85,1.,abs(ph-.5)*2.)); float br=smoothstep(.30,.62,n0.b*.6+n1.b*.4);   // spåren körs sönder här och där
      N=normalize(N+vec3(st*.34*k*br,0.,0.)+vec3(n8.r-.5,0.,(n8.g-.5)*.4)*.42*clamp(1.-vD/120.,0.,1.)+vec3(n1.r-.5,0.,n1.g-.5)*(.18+.55*(1.-br))*near+vec3(n0.r-.5,0.,n0.g-.5)*.22); b*=(1.-.05*(1.-br))*(.93+.12*n8.b); }
    else if(m<2.5){ vec4 n2=texture(uN,vec2(q.x*.9+q.y*.25,q.y*.35)/5.); float k=clamp(1.-vD/260.,0.,1.); N=normalize(N+vec3(n0.r-.5,0.,n0.g-.5)*.62*k+vec3(n1.r-.5,0.,n1.g-.5)*.34*near+vec3(n2.r-.5,0.,n2.g-.5)*.28*k); }
    else { vec4 f=texture(uN,q/900.), g=texture(uN,q/210.); float rk=smoothstep(.16,.5,(1.-N.y)*1.9+(g.b-.5)*.9); N=normalize(N+vec3(f.r-.5,0.,f.g-.5)*.8+vec3(g.r-.5,0.,g.g-.5)*.5); b=mix(b,vec3(.06,.065,.075),rk*.7*step(.35,lum)); }
    if(m<8.5&&lum<.62&&vD>60.){ vec4 g=texture(uN,q/19.), g2=texture(uN,q.yx/67.+.37), g3=texture(uN,q/263.); b*=.50+.55*g.b+.35*g2.b+.25*g3.b; b=mix(b,vec3(.55,.62,.70),smoothstep(.62,.80,g.b*.5+g2.b*.5)*.55); }                                   // skogsklädda sidor på håll
    float d=dot(N,uL), s=shadow(N,1.), wr=max((d+.22)/1.22,0.); vec3 A=ambient(N); float nv=max(dot(N,V),0.);
    col=b*(A*(.92+.08*n1.b)+uSun*mix(max(d,0.),wr,.6)*s)+b*vec3(.10,.22,.42)*uSun*.10*(1.-s*max(d,0.))+b*lamps(N);     // ljuset tränger ned i snön och blir blått i skuggan
    vec3 H=normalize(V+uL); float nh=max(dot(N,H),0.); col+=uSun*s*(pow(nh,26.)*.10+pow(1.-nv,4.)*.05*max(d,0.));
    if(m<2.5){ vec2 gq=q*34.; float tw=0.; for(int i=0;i<2;i++){ vec2 id=floor(gq); vec3 rn=vec3(hash(id),hash(id+17.3),hash(id+41.7)); vec3 fn=normalize(vec3(rn.x-.5,.55,rn.y-.5)); float g=pow(max(dot(normalize(N*.6+fn),H),0.),340.); vec2 o=fract(gq)-.5-(rn.yz-.5)*.6; tw+=g*smoothstep(.2,.02,dot(o,o)*4.)*step(.55,rn.z); gq=gq*.43+9.; }
      col+=uSun*s*tw*26.*clamp(1.-vD/42.,0.,1.); } }
  else if(m>2.5&&m<3.5||m>24.5&&m<25.5){ vec3 b=toLin(c); N=vec3(0.,1.,0.); if(m>24.5){ float x=vC.x; vec4 n=texture(uN,vO.xz/.7); if(vC.z<.5){ float e=1.-smoothstep(.55,1.,abs(x)); N=normalize(vec3(-x*.9*sign(uL.x+.001),1.,0.)+vec3(n.r-.5,0.,n.g-.5)*.5); b=vec3(.70,.78,.90); al=vC.y*e*(.75+.5*n.b); al=clamp(al,0.,1.); } else if(vC.z>1.5){ vec4 n2=texture(uN,vO.xz/.19); b=vec3(.035,.42,.80)*(.9+.2*n.b); al=clamp(vC.y*(1.-smoothstep(.30,1.,abs(x)+(n2.b-.5)*.45))*(.82+.36*n.b),0.,.92); } else { b=vec3(.012); al=vC.y*(1.-smoothstep(.5,1.,abs(x)))*(.6+.6*n.a); } } else { vec4 n=texture(uN,vO.xz/1.7); al=.55+.75*n.b; al=mix(1.,clamp(al,0.,1.),step(.01,1.-uOpq)); }
    float s=shadow(N,1.); col=b*(ambient(N)+uSun*max(dot(N,uL),0.)*s+lamps(N)); }
  else if(m>10.5&&m<11.5){ // vägen: asfalt med spår, lagningar, sprickor, linjer, våta fläckar, snö och löv
    vec2 q=vO.xz; float x=vO.x, ax=abs(x), s0=vO.z, hw=uRd.x; vec4 n1=texture(uN,q/6.3), n2=texture(uN,q/.83), n3=texture(uN,q/41.), n4=texture(uN,q/.21); float nr=clamp(1.-vD/34.,0.,1.);
    vec3 b=vec3(.060,.060,.064)*(.70+.35*n1.b+.4*n3.b); b*=1.+(n4.a-.5)*.9*nr+(n2.b-.5)*.35*clamp(1.-vD/90.,0.,1.);
    float lw=2.*hw/uRd.y, l=fract((x+hw)/lw), tr=exp(-pow((l-.27)/.085,2.))+exp(-pow((l-.73)/.085,2.)); b*=1.-.26*tr; b*=mix(1.,.72,smoothstep(.62,.66,n3.b)*step(ax,hw));
    float cr=smoothstep(.016,.004,abs(n1.b-.5))*smoothstep(.5,.62,texture(uN,q/29.+.3).b); b=mix(b,vec3(.012),cr*.8*clamp(1.-vD/70.,0.,1.));
    float ro=.82-.18*tr; vec3 P=vec3(n2.r-.5,0.,n2.g-.5)*.22*nr; float wx=fwidth(x)+.004, mk=0.; mk=max(mk,1.-smoothstep(.075,.075+wx,abs(ax-(hw-.32)))); 
    float ln=1e3; for(float i=1.;i<uRd.y;i++) ln=min(ln,abs(x+hw-i*lw)); float dz=mod(s0,11.), wz=fwidth(s0)+.01, dash=smoothstep(0.,wz,dz)*(1.-smoothstep(4.2,4.2+wz,dz)); mk=max(mk,(1.-smoothstep(.07,.07+wx,ln))*dash); mk*=.55+.55*smoothstep(.25,.6,n2.b*.6+n1.b*.4);
    b=mix(b,uMark,clamp(mk,0.,1.)*.92); ro=mix(ro,.55,mk);
    float gv=smoothstep(hw+.02,hw+.35,ax+(n1.b-.5)*.5); vec3 gr=mix(vec3(.17,.15,.13),vec3(.34,.31,.28),n4.a*nr+(1.-nr)*.5)*(.6+.7*n2.b); b=mix(b,gr,gv); ro=mix(ro,.95,gv);
    if(uSnowy>0.){ float sn=smoothstep(hw-2.1,hw+.1,ax+(n1.b-.5)*2.6+(n3.b-.5)*2.)+.45*smoothstep(.60,.80,n3.b)*(1.-tr); sn=clamp(sn*uSnowy,0.,1.); b=mix(b,vec3(.80,.85,.92),sn); ro=mix(ro,.8,sn); }
    if(uSty>1.5&&uSty<2.5){ vec2 lq=q*3.4, id=floor(lq); float h=hash(id), dn=smoothstep(hw-2.6,hw+.4,ax+(n1.b-.5)*3.)*.55+.03; vec2 o=fract(lq)-.5-(vec2(hash(id+3.),hash(id+8.))-.5)*.5; float a=hash(id+5.)*6.28; o=mat2(cos(a),sin(a),-sin(a),cos(a))*o; float lf=smoothstep(.030,.018,o.x*o.x*.4+o.y*o.y*1.6)*step(h,dn); b=mix(b,mix(vec3(.55,.17,.02),vec3(.75,.42,.05),hash(id+1.)),lf*clamp(1.3-vD/70.,0.,1.)); }
    float wet=uRd.z*smoothstep(.36,.60,n3.b*.55+n1.b*.35+tr*.10)*(1.-gv); wet=max(wet,uRd.z*.55*(1.-gv)); b*=1.-.45*wet; ro=mix(ro,.06,wet);
    N=normalize(N+P*(1.-wet*.85)+vec3(n1.r-.5,0.,n1.g-.5)*.05); float nv=max(dot(N,V),.02), F=.03+.97*pow(1.-nv,5.); float sh=shadow(vec3(0.,1.,0.),1.); vec3 R=reflect(-V,N); R.y=abs(R.y);
    col=b*(ambient(N)+uSun*max(dot(N,uL),0.)*sh+lamps(N)); float rf=F*mix(.20,1.,wet)*(1.-gv*.7); vec3 e=env(R,ro*.7); 
    if(uWetO>.5){ al=1.-clamp(rf*1.25+wet*.10,0.,.92); col=col*al; } else col=col*(1.-rf)+e*rf*.8;
    col+=uSun*sh*ggx(N,V,max(ro,.12))*mix(.5,1.6,wet); }
  else if(m>13.5&&m<14.5){ // vatten
    vec2 q=vO.xz; float t=uT; float fd=1./(1.+vD*.012); vec4 a=texture(uN,q/9.+vec2(t*.021,t*.013)), b2=texture(uN,q.yx/4.1+vec2(-t*.034,t*.026)), c3=texture(uN,q/47.+t*.004); vec2 g=(a.rg-.5)*1.3+(b2.rg-.5)*.9+(c3.rg-.5)*.6; N=normalize(vec3(g.x*fd,1.7,g.y*fd)); float nv=max(dot(N,V),.02), F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y);
    vec3 dp=toLin(vC)*(ambient(vec3(0.,1.,0.))+uSun*.45); dp+=vec3(.02,.10,.09)*uSun*max(a.b-.45,0.)*.8; float s=shadow(vec3(0.,1.,0.),1.); col=mix(dp,skyCol(R),F); vec3 H=normalize(V+uL); col+=uSun*s*(pow(max(dot(N,H),0.),420.)*9.+pow(max(dot(N,H),0.),60.)*.18);
    float fo=smoothstep(.62,.86,a.b*.55+b2.b*.35+vT.x*.0+(vNo.x)*.9); col=mix(col,vec3(.85)*(ambient(vec3(0.,1.,0.))+uSun*.6*s),fo*.8); }
  else { // övriga fasta ytor
    vec3 b=toLin(c)*vT; float ro=.75, spk=.04, tr=0., sheen=0.; vec3 A0=vec3(1.); if(dot(N,V)<0.&&(m>3.5&&m<4.5||m>27.5)) N=-N; vec3 em=vec3(0.);
    if(m>22.5&&m<23.5){ b=toLin(vC.r>.98?vT:c); ro=.9; sheen=.25; b*=.8+.4*texture(uN,vO.xy*1.7+vO.z).b; }
    else if(m>3.5&&m<4.5||m>27.5&&m<28.5){ tr=.55; ro=.8; b*=.88+.24*texture(uN,vec2(vO.x+vO.z,vO.y)*.8).b; }
    else if(m>11.5&&m<12.5){ vec2 q=vO.xz; vec4 n0=texture(uN,q/19.), n1=texture(uN,q/2.7), n2=texture(uN,q/71.); float k=clamp(1.-vD/140.,0.,1.); b*=.55+.55*n0.b+.45*n2.b; b*=mix(1.,.55+.9*n1.b,k*.8); b=mix(b,b*vec3(1.35,1.12,.62),smoothstep(.55,.8,n2.b)*.55); float st=smoothstep(.80,.62,N.y+(n0.b-.5)*.25); b=mix(b,vec3(.19,.165,.15)*(.5+n1.b),st); N=normalize(N+vec3(n1.r-.5,0.,n1.g-.5)*1.0*k+vec3(n0.r-.5,0.,n0.g-.5)*.6); ro=.95; sheen=.10; }
    else if(m>12.5&&m<13.5){ vec3 an=abs(vNo); vec2 q=an.y>.6?vO.xz:(an.x>an.z?vO.zy:vO.xy); vec4 n0=texture(uN,q/7.3), n1=texture(uN,q/1.7), n2=texture(uN,vec2(q.x*.25,q.y*1.7)/4.); b*=.45+.6*n0.b+.45*n2.b; b=mix(b,b*vec3(1.2,1.08,.62),smoothstep(.62,.75,n1.b)*.5); float ck=smoothstep(.03,.0,abs(n0.b-.47)); b*=1.-.55*ck; vec3 T=normalize(cross(vec3(.01,1.,.02),N)+1e-4), B2=cross(N,T); N=normalize(N+(T*(n1.r-.5)+B2*(n1.g-.5))*.9+(T*(n0.r-.5)+B2*(n0.g-.5))*1.2); ro=.85; if(uSnowy>0.){ float sn=smoothstep(.45,.75,N.y+(n0.b-.5)*.5)*uSnowy; b=mix(b,vec3(.84,.88,.95),sn); } }
    else if(m>14.5&&m<15.5){ vec3 T=normalize(vec3(-vNo.z,0.,vNo.x)+1e-5); float u=dot(vO,T)*5.2, f=fract(u), w=fwidth(u); float gp=smoothstep(.0,.07+w,f)*smoothstep(1.,.93-w,f); vec4 n=texture(uN,vec2(floor(u)*.37+f*.04,vO.y*.12)); b*=(.62+.6*n.b)*mix(.45,1.,gp); N=normalize(N+T*(f-.5)*.25*(1.-smoothstep(.2,.9,w))); ro=.9; }
    else if(m>15.5&&m<16.5){ ro=.55; tr=.0; A0=vec3(1.); float d=dot(N,uL); em=b*vec3(.55,.12,.05)*uSun*.25*smoothstep(-.35,.25,d)*(1.-smoothstep(.0,.6,d)); }
    else if(m>16.5&&m<17.5){ vec3 T=normalize(vec3(-vNo.z,0.,vNo.x)+1e-5); vec2 g=vec2(dot(vO,T)/2.7,vO.y/3.3); vec2 id=floor(g), f=fract(g), w=fwidth(g)+.004; float sd=hash(vec2(floor(dot(vO,vNo)*.3),3.)); vec2 e=smoothstep(vec2(.17,.22),vec2(.17,.22)+w,f)*(1.-smoothstep(vec2(.83,.86)-w,vec2(.83,.86),f)); float win=e.x*e.y*step(abs(vNo.y),.5)*step(.9,id.y); win*=1.-smoothstep(.8,1.6,max(w.x,w.y)); float av=smoothstep(.8,1.6,max(w.x,w.y))*.42*step(abs(vNo.y),.5); vec4 n=texture(uN,vO.xz*.11+vO.yy*.17); b*=.72+.5*n.b;
      float on=step(hash(id+sd*31.),uRd.z>.0?.52:.08); vec3 wc=mix(vec3(1.,.62,.26),vec3(.75,.88,1.),step(.78,hash(id+7.7))); float inn=.45+.55*smoothstep(.0,.9,f.y)*(.6+.8*hash(floor(f*vec2(5.,3.))+id)); vec3 R=reflect(-V,N); vec3 gl=env(R,.05)*(.08+.8*pow(1.-max(dot(N,V),0.),4.))+vec3(.006,.008,.012); b=mix(b,vec3(.0),win); em=win*(gl+on*wc*inn*1.6/uExp*.5)+av*wc*.35/uExp*.5; float mu=step(.47,f.x)*step(f.x,.53)*win; em*=1.-.8*mu; ro=.8; }
    else if(m>17.5&&m<18.5){ vec4 n=texture(uN,vec2(vO.x+vO.z,vO.y)*2.4); N=normalize(N+(n.rgg-.5)*.16); ro=.46; spk=.022; sheen=.42; }
    else if(m>18.5&&m<19.5){ ro=.14; spk=.05; float fr=.05+.6*pow(1.-max(dot(N,V),0.),5.); em=env(reflect(-V,N),.12)*fr; }
    else if(m>19.5&&m<20.5){ float nv=max(dot(N,V),0.); vec3 ir=.5+.5*cos(6.2832*(nv*.9+vec3(.02,.36,.62))); em=env(reflect(-V,N),.05)*mix(vec3(.55),ir*1.5,.75)*(.55+.45*pow(1.-nv,2.)); b*=.05; ro=.08; spk=.3; }
    else if(m>20.5&&m<21.5){ float u=vO.y*3.4, f=fract(u), w=fwidth(u); b*=(.65+.6*texture(uN,vO.xz/1.9).b)*mix(.55,1.,smoothstep(0.,.25+w,f)); ro=.8; if(uSnowy>0.) b=mix(b,vec3(.86,.9,.96),uSnowy*.95); }
    else if(m>25.5&&m<26.5){ vec4 n=texture(uN,vec2(atan(vNo.z,vNo.x)*.9,vO.y*.35)); b*=.4+1.1*n.b; ro=.95; }
    else if(m>26.5&&m<27.5){ vec4 n=texture(uN,vec2(atan(vNo.z,vNo.x)*.32,vO.y*2.3)); b*=.85+.25*n.b; b=mix(b,vec3(.02,.018,.017),smoothstep(.60,.70,n.b)); ro=.8; }
    float d=dot(N,uL), s=shadow(N,1.), nv=max(dot(N,V),0.), lam=max(d,0.)+tr*max(-d,0.)*.9+tr*.12; vec3 lp=lamps(N); if(m>15.5&&m<16.5) lam=max((d+.25)/1.25,0.);
    col=b*(ambient(N)+uSun*lam*s+lp)+em+uSun*s*ggx(N,V,ro)*spk*14.+sheen*pow(1.-nv,3.)*(b*.6+.03)*(ambient(N)+uSun*s*max(d*.5+.5,0.)); }
  float f; bool pre=uWetO>.5&&m>10.5&&m<11.5; vec3 fc=fogIt(vec3(0.),f); col=col*(1.-f)+fc*(pre?al:1.)*((uOpq<.5&&m>5.5&&m<6.5)?0.:1.);
  if(uVF.z>0.){ float hk=smoothstep(0.,1.,clamp((uVF.x-vW.y)/uVF.y,0.,1.)), k=hk*uVF.z*(.35+.65*clamp(1.-exp(-vD*.004),0.,1.)); col=mix(col,uVFc,k); }
#ifdef DIRECT
  col*=uExp; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14); outC=vec4(pow(clamp(col,0.,1.),vec3(1./2.2))*al,al);
#else
  if(uOpq<.5&&(m>2.5&&m<3.5||m>24.5&&m<25.5)) outC=vec4(col*al,al); else if(uOpq<.5&&m>5.5&&m<6.5) outC=vec4(col,al); else outC=vec4(min(col,vec3(60.)),(uA2C>.5&&al<1.||pre)?al:uMask);
#endif
}`;
  const VSH=HD+VCOM+`out vec3 vUv; void main(){ vec3 p,n; place(p,n); vUv=vec3(aC.xy,aM); vW=p; vN=n; vC=aC; vT=iB.yzw; vM=aM; vD=0.; gl_Position=uVP*vec4(p,1.); }`;
  const FSH=HD+`in vec3 vUv; uniform sampler2D uLf; void main(){ if(vUv.z>9.5&&vUv.z<10.5&&texture(uLf,vUv.xy).a<.4) discard; if(vUv.z>23.5&&vUv.z<24.5||vUv.z>13.5&&vUv.z<14.5) discard; }`;
  const VQ=HD+`layout(location=0) in vec2 aQ; out vec2 uv; void main(){ uv=aQ*.5+.5; gl_Position=vec4(aQ,1.,1.); }`;
  const FSKY=HD+`in vec2 uv; out vec4 outC; uniform vec4 uR; uniform vec2 uK; uniform float uOy,uCloud,uT,uStar,uExp,uMoon; uniform vec3 uSun; uniform sampler2D uN;
${SKYF}
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float den(vec2 p){ float n=texture(uN,p*.021).b*.52+texture(uN,p*.053+.3).b*.27+texture(uN,p*.13+.6).b*.14+texture(uN,p*.31).b*.07; return n; }
void main(){ vec2 vQ=uv*2.-1.; float X=vQ.x*uK.x, Y=(vQ.y-uOy)*uK.y, Z0=Y*uR.z+uR.w, dy=Y*uR.w-uR.z, dx=X*uR.y+Z0*uR.x, dz=-X*uR.x+Z0*uR.y; vec3 r=normalize(vec3(dx,dy,dz)); vec3 c=skyCol(r); float s=max(dot(r,uL),0.);
  if(uStar>0.&&r.y>0.){ vec2 q=vec2(atan(r.z,r.x)*70.,r.y*110.), id=floor(q); float h=hash(id); vec2 o=fract(q)-.5-(vec2(hash(id+3.),hash(id+9.))-.5)*.7; float st=step(.90,h)*smoothstep(.10,.0,length(o))*(.4+.6*sin(uT*(1.+h*3.)+h*90.)); c+=vec3(.8,.88,1.)*st*uStar*1.6/uExp*smoothstep(.02,.3,r.y); }
  if(uMoon>0.){ float a=acos(clamp(dot(r,uL),-1.,1.)); vec2 o=r.xy*30.; float d=smoothstep(.032,.030,a); c+=vec3(1.,.96,.86)*(d*(.7+.5*texture(uN,o*.06).b)*1.5+.10*exp(-a*9.)+.05*exp(-a*3.))*uMoon/uExp; }
  else c+=uSun*(smoothstep(.99985,.99993,s)*60.+pow(s,2600.)*3.5);
  if(r.y>.0){ float h=1./(r.y+.09); vec2 p=r.xz*h*4.2+vec2(uT*.035,uT*.012); float d=den(p), th=mix(.70,.32,uCloud), k=smoothstep(th,th+.17,d)*smoothstep(.0,.13,r.y);
    if(k>.003){ vec2 sd=normalize(uL.xz+1e-4)*(1.1-uL.y*.6); float o=den(p+sd*1.1), o2=den(p+sd*2.6), ab=exp(-(max(o-th,0.)*3.4+max(o2-th,0.)*2.2+max(d-th,0.)*1.6)); vec3 A=mix(uZen,uHor,.6)*uAmbI; vec3 cc=A*(.62+.35*(1.-k))+uSun*(ab*.42+.10*pow(s,6.)*ab); cc+=uSun*pow(s,14.)*(1.-k)*.8; c=mix(c,cc,k*mix(.93,.97,uCloud)*smoothstep(.0,.2,r.y)); } }
  outC=vec4(min(c,vec3(40.)),1.); }`;
  // partiklar: en fyrkant per korn, utdragen längs rörelsen på skärmen
  const VPA=HD+`layout(location=0) in vec2 aQ; layout(location=1) in vec4 pA; layout(location=2) in vec4 pB; layout(location=3) in vec4 pC; uniform mat4 uVP; uniform vec2 uAs; uniform float uFp; out vec2 q; out vec4 cc; out float kd; out vec3 wp;
void main(){ vec4 a=uVP*vec4(pA.xyz,1.), b=uVP*vec4(pA.xyz-pC.xyz,1.); q=aQ; cc=pB; kd=pC.w; wp=pA.xyz; if(a.w<.15){ gl_Position=vec4(2.,2.,2.,1.); return; } b.w=max(b.w,.1); vec2 sa=a.xy/a.w, sb=b.xy/b.w, d=(sa-sb)*uAs; float L=length(d); vec2 u=L>1e-5?d/L:vec2(1.,0.), v=vec2(-u.y,u.x); float r=pA.w*uFp/a.w; vec2 o=(u*aQ.x*(r+min(L,r*12.)*.5)+v*aQ.y*r)/uAs; vec2 c=mix(sa,sa-min(L,r*12.)*u/uAs*.5,1.); gl_Position=vec4((c+o)*a.w,a.z,a.w); }`;
  const FPA=HD+`in vec2 q; in vec4 cc; in float kd; in vec3 wp; out vec4 outC; uniform sampler2D uN; uniform vec3 uSun; uniform float uExp; ${SKYF}
void main(){ float r=dot(q,q); if(r>1.) discard; if(kd>1.5){ float a=exp(-r*3.5)*cc.a; outC=vec4(cc.rgb*a*4./uExp,0.); return; }
  vec2 sd=vec2(fract(kd*0.+cc.r*7.31+cc.g*3.1),.0); float n=texture(uN,q*.17+sd+wp.xz*.013).b*.65+texture(uN,q*.41+sd.yx-wp.xz*.021).b*.35; float a=kd>.5?smoothstep(1.,.2,r):smoothstep(.0,.55,(1.-r)*(.25+1.5*smoothstep(.30,.72,n)))*min(1.,(1.-r)*2.2); a*=cc.a; vec3 l=ambient(vec3(0.,.8,0.))*1.1+uSun*(.62+.3*(q.y*uL.y)); outC=vec4(pow(cc.rgb,vec3(2.2))*l*a,a); }`;
  // väder runt kameran: snöflingor, löv, pollen, regn – kornen ligger still i minnet och flyttas av grafikkortet
  const VWE=HD+`layout(location=0) in vec2 aQ; layout(location=1) in vec4 pA; uniform mat4 uVP; uniform vec2 uAs; uniform float uFp; uniform vec3 uCam,uOff,uBox,uVel; uniform float uSz,uT,uKd; out vec2 q; out float k; out vec4 rn;
void main(){ vec3 p=mod(pA.xyz*uBox+uOff+vec3(sin(uT*1.1+pA.w*40.),0.,cos(uT*.9+pA.w*70.))*.35*step(uKd,2.5),uBox)-uBox*.5; p.y+=uBox.y*.12; vec3 w=uCam+p; vec4 a=uVP*vec4(w,1.), b=uVP*vec4(w-uVel,1.); q=aQ; rn=pA; k=smoothstep(uBox.x*.5,uBox.x*.32,length(p))*smoothstep(.5,1.6,a.w); if(a.w<.3){ gl_Position=vec4(2.,2.,2.,1.); return; } b.w=max(b.w,.2); vec2 sa=a.xy/a.w, sb=b.xy/b.w, d=(sa-sb)*uAs; float L=length(d); vec2 u=L>1e-5?d/L:vec2(1.,0.), v=vec2(-u.y,u.x); float r=uSz*(.5+pA.w)*uFp/a.w; r=max(r,.0011*uAs.y); k*=clamp(r/(r+L*.35),.25,1.); if(uKd>.5&&uKd<1.5){ float g=uT*(2.+pA.w*3.)+pA.x*50.; v*=.35+.65*abs(sin(g)); }
  vec2 o=(u*aQ.x*(r+L*.5)+v*aQ.y*r)/uAs; gl_Position=vec4((sa-u*L*.5/uAs+o)*a.w,a.z,a.w); }`;
  const FWE=HD+`in vec2 q; in float k; in vec4 rn; out vec4 outC; uniform float uKd,uExp,uT; uniform vec3 uSun,uCol; ${SKYF}
void main(){ float r=dot(q,q); if(r>1.) discard; float a=k; vec3 c=uCol; if(uKd<.5) a*=smoothstep(1.,.15,r)*.9; else if(uKd<1.5){ if(q.x*q.x*.9+q.y*q.y*1.5>.8) discard; c=mix(vec3(.62,.19,.02),vec3(.8,.46,.05),rn.x); } else if(uKd<2.5){ a*=smoothstep(1.,.0,r)*.55*(.5+.5*sin(uT*2.+rn.x*50.)); } else { a*=(1.-r)*.35; } vec3 l=ambient(vec3(0.,.7,0.))+uSun*.5; if(uKd>3.5){ a*=pow(max(0.,sin(uT*3.*(.5+rn.w)+rn.y*40.)),16.); outC=vec4(uSun*a*2.2,0.); return; } outC=vec4(c*l*a,a); }`;
  // efterbehandling
  const FBR=HD+`in vec2 uv; out vec4 o; uniform sampler2D uC; uniform vec2 uPx; uniform float uExp; vec3 s(vec2 d){ vec3 c=min(texture(uC,uv+d*uPx).rgb*uExp,vec3(14.)); float l=max(c.r,max(c.g,c.b)); return c*max(0.,l-1.05)/max(l,1e-3)*1./(1.+l*.12); }
void main(){ o=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.); }`;
  const FDN=HD+`in vec2 uv; out vec4 o; uniform sampler2D uC; uniform vec2 uPx; void main(){ vec3 c=texture(uC,uv).rgb*4.; c+=texture(uC,uv+uPx*vec2(-1.,-1.)).rgb+texture(uC,uv+uPx*vec2(1.,-1.)).rgb+texture(uC,uv+uPx*vec2(-1.,1.)).rgb+texture(uC,uv+uPx*vec2(1.,1.)).rgb; o=vec4(c/8.,1.); }`;
  const FUP=HD+`in vec2 uv; out vec4 o; uniform sampler2D uC; uniform vec2 uPx; void main(){ vec3 c=(texture(uC,uv+uPx*vec2(-1.,0.)).rgb+texture(uC,uv+uPx*vec2(1.,0.)).rgb+texture(uC,uv+uPx*vec2(0.,1.)).rgb+texture(uC,uv+uPx*vec2(0.,-1.)).rgb)*2.+texture(uC,uv+uPx*vec2(-1.,-1.)).rgb+texture(uC,uv+uPx*vec2(1.,-1.)).rgb+texture(uC,uv+uPx*vec2(-1.,1.)).rgb+texture(uC,uv+uPx*vec2(1.,1.)).rgb; o=vec4(c/12.,1.); }`;
  const FAO=HD+`in vec2 uv; out vec4 o; uniform sampler2D uZ; uniform vec2 uPx,uAB,uKi; float z(vec2 p){ return uAB.y/(texture(uZ,p).r*2.-1.-uAB.x); } vec3 vp(vec2 p){ float d=z(p); return vec3((p*2.-1.)*uKi*d,d); }
void main(){ vec3 p=vp(uv); if(p.z>90.){ o=vec4(1.); return; } vec3 dx=vp(uv+vec2(uPx.x,0.))-p, dx2=p-vp(uv-vec2(uPx.x,0.)), dy=vp(uv+vec2(0.,uPx.y))-p, dy2=p-vp(uv-vec2(0.,uPx.y)); if(abs(dx2.z)<abs(dx.z)) dx=dx2; if(abs(dy2.z)<abs(dy.z)) dy=dy2; vec3 n=normalize(cross(dy,dx)); if(n.z>0.) n=-n; float R=.55+p.z*.022, a=0., g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283; vec2 k=R/(p.z*uKi)*.5; k=min(k,vec2(.12));
  for(int i=0;i<9;i++){ float t=(float(i)+.5)/9., an=g+float(i)*2.4; vec3 q=vp(uv+vec2(cos(an),sin(an))*k*sqrt(t))-p; float l=length(q); a+=max(dot(n,q)/max(l,.02)-.12,0.)*smoothstep(R*1.6,R*.3,l); } o=vec4(vec3(clamp(1.-a/9.*2.1,0.,1.)),1.); }`;
  const FAB=HD+`in vec2 uv; out vec4 o; uniform sampler2D uC,uZ; uniform vec2 uPx,uAB; float z(vec2 p){ return uAB.y/(texture(uZ,p).r*2.-1.-uAB.x); } void main(){ float c=0.,w=0.,z0=z(uv); for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 p=uv+(vec2(x,y)-.5)*uPx; float k=exp(-abs(z(p)-z0)*4./(1.+z0*.06)); c+=texture(uC,p).r*k; w+=k; } o=vec4(vec3(c/max(w,1e-3)),1.); }`;
  const FSM=HD+`in vec2 uv; out vec4 o; uniform sampler2D uC,uZ; uniform vec2 uS; uniform float uExp,uAr; void main(){ float m=step(.99999,texture(uZ,uv).r); vec2 d=(uv-uS)*vec2(uAr,1.); vec3 c=min(texture(uC,uv).rgb*uExp,vec3(3.)); o=vec4(c*m*exp(-dot(d,d)*5.),1.); }`;
  const FSB=HD+`in vec2 uv; out vec4 o; uniform sampler2D uC; uniform vec2 uS; uniform float uLn; void main(){ vec2 d=(uS-uv)*uLn/12.; vec2 p=uv; vec3 c=vec3(0.); float w=1.,t=0.; for(int i=0;i<12;i++){ c+=texture(uC,p).rgb*w; t+=w; w*=.93; p+=d; } o=vec4(c/t,1.); }`;
  const FFI=HD+`in vec2 uv; out vec4 o; uniform sampler2D uC,uZ,uB,uA,uG; uniform mat4 uIV,uPV; uniform vec2 uPx,uAB,uS; uniform vec4 uGr; uniform vec3 uTi,uSh; uniform float uExp,uMb,uT,uAoK,uFl,uAr,uFlash;
float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 gt(vec3 x){ vec3 L0=smoothstep(vec3(0.),vec3(.22),x), w2=step(vec3(.532),x), w1=L0-w2; return .22*pow(max(x,0.)/.22,vec3(1.33))*(1.-L0)+x*w1+(1.-.468*exp(-2.137*(x-.532)))*w2; }
void main(){ vec4 s=texture(uC,uv); vec3 c=s.rgb; float d=texture(uZ,uv).r; bool bl=false;
  if(uMb>0.&&s.a>.5){ vec4 w=uIV*vec4(uv*2.-1.,d*2.-1.,1.); w/=w.w; vec4 p=uPV*w; vec2 v=(uv-(p.xy/p.w*.5+.5))*uMb; float l=length(v*vec2(uAr,1.)); if(p.w>0.&&l>.0022){ v*=min(1.,.055/l); float t=h(gl_FragCoord.xy), n=1.; bl=true; for(int i=0;i<8;i++){ vec4 q=texture(uC,uv-v*((float(i)+t)/8.-.35)); float k=step(.5,q.a); c+=min(q.rgb,vec3(12.))*k; n+=k; } c/=n; } }
  if(!bl){ vec3 a=texture(uC,uv+vec2(uPx.x,0.)).rgb+texture(uC,uv-vec2(uPx.x,0.)).rgb+texture(uC,uv+vec2(0.,uPx.y)).rgb+texture(uC,uv-vec2(0.,uPx.y)).rgb; a*=.25; vec3 e=(c-a)/(1.+c+a); c=max(c+clamp(e,-.18,.18)*(.5+c)*.55,0.); }
  if(uAoK>0.){ float z=uAB.y/(d*2.-1.-uAB.x), a=texture(uA,uv).r; c*=mix(1.,a,uAoK*exp(-z*.016)); }
  c*=uExp; c+=texture(uB,uv).rgb*uGr.w; if(uSh.x+uSh.y+uSh.z>0.) c+=texture(uG,uv).rgb*uSh;
  if(uFl>0.){ float v=min(1.,texture(uG,clamp(uS,.01,.99)).g*1.4)*uFl; vec2 ax=.5-uS, q; float f=0.; vec3 g=vec3(0.); for(int i=0;i<4;i++){ float k=i==0?.55:i==1?1.25:i==2?1.62:2.1, r=i==0?.035:i==1?.07:i==2?.028:.12; q=(uv-uS-ax*k)*vec2(uAr,1.); f=length(q)/r; g+=smoothstep(1.,.86,f)*(.35+.65*f*f)*(i==1?vec3(.5,.8,1.):i==3?vec3(.6,.5,1.):vec3(1.,.75,.45))*.035; } c+=g*v; }
  c=gt(c*uTi); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,uGr.x),0.); c=mix(c,c*c*(3.-2.*c),(uGr.y-1.)*2.); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  vec2 q=uv-.5; c*=1.-dot(q,q)*uGr.z; c=mix(c,vec3(1.),uFlash); c+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.012; o=vec4(c,1.); }`;

  function mkGL(){
  let gl=null, cv=null, P={}, quadV=null, sets={'':[]}, set=sets[''], dynB=null, bad=false, alpha=false, tex={}, sh=[], T0=0, pool=null, partB=null, partV=null, weV=null, weB=null, roadTex=null, models={}, atlasSrc=null, fbo=null, last=null, frame=0;
  const st=FL*4, I4=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  /* ---------- kvalitet: 3 högst … 0 lägst. Mäter tiden mellan bilderna och byter nivå i lugn takt ---------- */
  const TIERS=[{sc:.55,ms:0,sh:1024,cas:1,ao:0,mb:0,sm:0,bl:3},{sc:.72,ms:2,sh:1536,cas:1,ao:0,mb:1,sm:0,bl:4},{sc:.88,ms:4,sh:2048,cas:2,ao:0,mb:1,sm:1,bl:5},{sc:1,ms:4,sh:2048,cas:2,ao:1,mb:1,sm:1,bl:5}];
  const QK=()=>{ try{ return (typeof lsGet==='function'?lsGet('gfx_q'):null); }catch(e){ return null; } };
  const Q={t:2,max:3,slow:0,fast:0,wait:6,ema:16,lock:false};
  function qInit(){ let weak=false; try{ weak=document.body.classList.contains('weak')||(navigator.hardwareConcurrency||8)<=2; }catch(e){} const s=QK(); Q.lock=s==='hi'||s==='lo'; Q.t=s==='hi'?3:s==='lo'?0:s&&+s>=0&&+s<=3?+s:weak?0:2; Q.max=weak?1:3; Q.slow=Q.fast=0; Q.wait=6; }
  function qStep(ms){ if(Q.lock||!(ms>0)||ms>120) return; Q.ema+=(ms-Q.ema)*.06; if(Q.ema>21){ Q.slow+=ms/1000; Q.fast=0; } else { Q.slow=Math.max(0,Q.slow-ms/500); if(Q.ema<17.6) Q.fast+=ms/1000; else Q.fast=0; }
    if(Q.slow>1.2&&Q.t>0){ Q.t--; Q.slow=0; Q.fast=0; Q.ema=16; Q.wait=Math.min(90,Q.wait*2.2); qSave(); } else if(Q.fast>Q.wait&&Q.t<Q.max){ Q.t++; Q.fast=0; Q.slow=0; Q.ema=16; qSave(); } }
  const qSave=()=>{ try{ if(typeof lsSet==='function') lsSet('gfx_q',String(Q.t)); }catch(e){} };

  function prog(vs,fs){ const mk=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); return o; }; const p=gl.createProgram(), v=mk(gl.VERTEX_SHADER,vs), f=mk(gl.FRAGMENT_SHADER,fs); gl.attachShader(p,v); gl.attachShader(p,f); gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error('shader: '+(gl.getShaderInfoLog(v)||'')+(gl.getShaderInfoLog(f)||'')+(gl.getProgramInfoLog(p)||'')); gl.deleteShader(v); gl.deleteShader(f);
    const u={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){ const nm=gl.getActiveUniform(p,i).name; u[nm]=gl.getUniformLocation(p,nm); } return {p,u}; }
  function mkTex(w,h,ifmt,fmt,type,data,o){ o=o||{}; const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); if(data&&data.nodeName) gl.texImage2D(gl.TEXTURE_2D,0,ifmt,fmt,type,data); else gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,data||null);
    const f=o.near?gl.NEAREST:gl.LINEAR, wr=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:f); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr);
    if(o.mip){ gl.generateMipmap(gl.TEXTURE_2D); const e=gl.getExtension('EXT_texture_filter_anisotropic'); if(e) gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(o.an||8,gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); if(o.maxl!=null) gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,o.maxl); } return t; }
  function use1(k,mk){ return P[k]||(P[k]=mk()); }                    // programmen byggs först när de behövs

  function init(canvas,opts){
    if(gl&&cv===canvas&&!bad) return true; cv=canvas; bad=false; alpha=!!(opts&&opts.alpha);
    try{ gl=canvas.getContext('webgl2',{antialias:alpha,alpha,premultipliedAlpha:true,depth:alpha,stencil:false,powerPreference:'high-performance'}); if(!gl) return false;
      P={}; tex={}; sh=[]; models={}; fbo=null; last=null; frame=0; roadTex=null; partV=null; weV=null; atlasSrc=null; qInit();
      gl.hf=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
      use1('main',()=>prog(VS,alpha?FS.replace('#version 300 es\n','#version 300 es\n#define DIRECT\n'):FS)); use1('shad',()=>prog(VSH,FSH));
      const lf=leafCanvas(); if(!lf) return false; tex.n=mkTex(NS,NS,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,noisePix(),{rep:1,mip:1}); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); tex.lf=mkTex(lf.w,lf.h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(lf.d.buffer),{mip:1,maxl:5,an:4}); tex.at=mkTex(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
      quadV=gl.createVertexArray(); gl.bindVertexArray(quadV); const qb=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,qb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindVertexArray(null);
      dynB=new Builder(16384); sets={'':[]}; set=sets[''];
      if(!canvas._lost){ canvas._lost=1; canvas.addEventListener('webglcontextlost',e=>{ e.preventDefault(); if(canvas===cv) bad=true; },false); }
      return true;
    }catch(e){ bad=true; gl=null; try{ console.warn('SLGL',e); }catch(_){} return false; }
  }
  const ok=()=>!!gl&&!bad&&!gl.isContextLost();

  /* ---------- nät ---------- */
  function attrs(vb,ib){ gl.bindBuffer(gl.ARRAY_BUFFER,vb); for(const [l,n,o] of [[0,3,0],[1,3,12],[2,3,24],[3,1,36]]){ gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,o); } if(ib) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); }
  function bounds(f,n,fl,ix,a,b){ let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9; const go=o=>{ const x=f[o],y=f[o+1],z=f[o+2]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; if(z<z0)z0=z; if(z>z1)z1=z; }; if(ix) for(let i=a;i<b;i++) go(ix[i]*fl); else for(let i=0;i<n;i++) go(i*fl); return {x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,y1-y0,z1-z0)/2}; }
  function freeItem(m){ if(!gl||m.shared) return; gl.deleteVertexArray(m.va); if(m.vb&&!m.keepVb) gl.deleteBuffer(m.vb); if(m.ib&&!m.keepVb) gl.deleteBuffer(m.ib); if(m.inst) gl.deleteBuffer(m.inst); }
  function clear(){ if(!gl) return; for(const m of set) freeItem(m); set.length=0; }
  function remove(list){ for(const m of list){ freeItem(m); const i=set.indexOf(m); if(i>=0) set.splice(i,1); } }
  function vao(vb,ib){ const va=gl.createVertexArray(); gl.bindVertexArray(va); attrs(vb,ib); gl.vertexAttrib4f(4,0,0,0,1); gl.vertexAttrib4f(5,0,1,1,1); gl.bindVertexArray(null); return va; }
  // o: {cast, bend, split (rutstorlek i z för att kunna hoppa över det som inte syns), refl, crowd}
  function addMesh(B,cast,o){ o=o||{}; if(!B.n) return []; const out=[], put=(f,n)=>{ const vb=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,f.subarray(0,n*FL),gl.STATIC_DRAW); const m={vb,va:vao(vb),n,cast:!!cast,b:bounds(f,n,FL),...o}; set.push(m); out.push(m); };
    const sp=o.split===0?0:o.split||60; if(!sp||B.n<3000){ put(B.f,B.n); return out; }
    const bins=new Map(), f=B.f; for(let i=0;i<B.n;i+=3){ const z=(f[i*FL+2]+f[(i+1)*FL+2]+f[(i+2)*FL+2])/3, k=Math.floor(z/sp); let b=bins.get(k); if(!b) bins.set(k,b=[]); b.push(i); }
    for(const b of bins.values()){ const g=new Float32Array(b.length*3*FL); b.forEach((i,j)=>g.set(f.subarray(i*FL,(i+3)*FL),j*3*FL)); put(g,b.length*3); } return out; }
  // rutnät med delade hörn: fn(i,j,o) fyller o.x,o.y,o.z,o.r,o.g,o.b,o.m; skip(i,j) hoppar över en ruta
  function addGrid(nx,nz,fn,skip,op){ op=op||{}; const f=new Float32Array(nx*nz*FL), o={};
    for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ fn(i,j,o); const k=(j*nx+i)*FL; f[k]=o.x; f[k+1]=o.y; f[k+2]=o.z; f[k+6]=o.r; f[k+7]=o.g; f[k+8]=o.b; f[k+9]=o.m; if(op.normals){ f[k+3]=o.nx; f[k+4]=o.ny; f[k+5]=o.nz; } }
    if(!op.normals) for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const k=(j*nx+i)*FL, a=(j*nx+Math.max(0,i-1))*FL, b=(j*nx+Math.min(nx-1,i+1))*FL, c=(Math.max(0,j-1)*nx+i)*FL, d=(Math.min(nz-1,j+1)*nx+i)*FL;
      const ax=f[b]-f[a], ay=f[b+1]-f[a+1], az=f[b+2]-f[a+2], bx=f[d]-f[c], by=f[d+1]-f[c+1], bz=f[d+2]-f[c+2]; let x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx; if(y<0){ x=-x; y=-y; z=-z; } const l=Math.hypot(x,y,z)||1; f[k+3]=x/l; f[k+4]=y/l; f[k+5]=z/l; }
    const ix=[], cut=[0], band=op.band||24; for(let j=0;j<nz-1;j++){ for(let i=0;i<nx-1;i++){ if(skip&&skip(i,j)) continue; const a=j*nx+i, b=a+1, c=a+nx, d=c+1; ix.push(a,c,b,b,c,d); } if((j+1)%band===0||j===nz-2) cut.push(ix.length); }
    const big=nx*nz>65535, A=big?new Uint32Array(ix):new Uint16Array(ix), vb=gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW); const ib=gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,A,gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
    const va=vao(vb,ib), out=[]; for(let q=0;q<cut.length-1;q++){ if(cut[q+1]<=cut[q]) continue; const m={vb,ib,va,ix:big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,o0:cut[q]*(big?4:2),n:cut[q+1]-cut[q],cast:!!op.cast,b:bounds(f,0,FL,A,cut[q],cut[q+1]),keepVb:q>0,...op}; delete m.normals; set.push(m); out.push(m); } return out; }
  // modell som delas av många: key → nät. lods: [nyckel nära, mellan, långt bort], dist: gränser i meter
  function model(key,make){ if(models[key]) return models[key]; const B=new Builder(2048); make(B); const vb=gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,B.f.subarray(0,B.n*FL),gl.STATIC_DRAW); return models[key]={vb,n:B.n,b:bounds(B.f,B.n,FL)}; }
  // arr: 8 tal per föremål: x,y,z,skala,vridning,r,g,b
  function addInst(lods,dist,arr,o){ o=o||{}; const N=arr.length/8; if(!N) return []; const out=[], sp=o.split===0?0:o.split||48, bins=new Map(); for(let i=0;i<N;i++){ const k=sp?Math.floor(arr[i*8+2]/sp)+'|'+(o.splitX?Math.floor(arr[i*8]/o.splitX):0):0; let b=bins.get(k); if(!b) bins.set(k,b=[]); b.push(i); }
    for(const b of bins.values()){ const g=new Float32Array(b.length*8); b.forEach((i,j)=>{ for(let k=0;k<8;k++) g[j*8+k]=arr[i*8+k]; }); const inst=gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,inst); gl.bufferData(gl.ARRAY_BUFFER,g,gl.STATIC_DRAW);
      const L=lods.map(k=>{ const M=models[k]; if(!M) return null; const va=gl.createVertexArray(); gl.bindVertexArray(va); attrs(M.vb); gl.bindBuffer(gl.ARRAY_BUFFER,inst); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,0); gl.vertexAttribDivisor(4,1); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,16); gl.vertexAttribDivisor(5,1); gl.bindVertexArray(null); return {va,n:M.n}; });
      const bb=bounds(g,b.length,8); let ms=0; for(let j=0;j<b.length;j++) ms=Math.max(ms,g[j*8+3]); const M0=models[lods[0]]; bb.r+=(M0.b.r+Math.hypot(M0.b.x,M0.b.y,M0.b.z))*ms; bb.y+=M0.b.y*ms;
      const m={L,inst,cnt:b.length,dist,cast:!!o.cast,b:bb,far:o.far||1e9,bend:o.bend,refl:o.refl,crowd:o.crowd,castLod:o.castLod,shared:false,keepVb:true}; set.push(m); out.push(m); }
    return out; }
  const freeVA=m=>{ if(m.L) for(const l of m.L) if(l) gl.deleteVertexArray(l.va); };
  const _free=freeItem; freeItem=m=>{ if(m.L){ if(gl){ freeVA(m); gl.deleteBuffer(m.inst); } } else _free(m); };
  // text och skyltar: en vanlig canvas som bild
  function atlas(c){ if(!gl||atlasSrc===c) return; atlasSrc=c; gl.deleteTexture(tex.at); gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); tex.at=mkTex(0,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,c,{mip:1,an:8,maxl:5}); }
  // vägens mittlinje: 4 tal per steg (x,y,z,riktning) – allt som ligger "i vägens mått" böjs efter den av grafikkortet
  function setRoad(data,n){ if(!roadTex||roadTex.n!==n){ if(roadTex) gl.deleteTexture(roadTex.t); roadTex={t:mkTex(n,1,gl.RGBA32F,gl.RGBA,gl.FLOAT,data,{near:1}),n}; } else { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,roadTex.t); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,n,1,gl.RGBA,gl.FLOAT,data); } }

  /* ---------- matriser ---------- */
  let NEAR=.3, FAR=16000; const KI=[1,1,0,0];
  // samma kamera som DRONE.proj: gir, lutning, brännvidd i bildpunkter; roll valfritt
  function camMat(C,W,H,out){ const cy=Math.cos(C.yaw), sy=Math.sin(C.yaw), cp=Math.cos(C.pitch), sp=Math.sin(C.pitch), A=(FAR+NEAR)/(FAR-NEAR), Bz=-2*FAR*NEAR/(FAR-NEAR), kx=2*C.f/W, ky=2*C.f/H; let rx=[cy,0,-sy], ry=[sy*sp,cp,cy*sp]; const rz=[sy*cp,-sp,cy*cp];
    if(C.roll){ const c=Math.cos(C.roll), s=Math.sin(C.roll), a=rx.map((v,i)=>v*c+ry[i]*s), b=ry.map((v,i)=>v*c-rx[i]*s); rx=a; ry=b; } const t=r=>-(r[0]*C.x+r[1]*C.y+r[2]*C.z), tz=t(rz);
    out[0]=rx[0]*kx; out[4]=rx[1]*kx; out[8]=rx[2]*kx; out[12]=t(rx)*kx; out[1]=ry[0]*ky; out[5]=ry[1]*ky; out[9]=ry[2]*ky; out[13]=t(ry)*ky; out[2]=rz[0]*A; out[6]=rz[1]*A; out[10]=rz[2]*A; out[14]=tz*A+Bz; out[3]=rz[0]; out[7]=rz[1]; out[11]=rz[2]; out[15]=tz;
    const oy=C.cy==null?0:1-2*C.cy/H; if(oy){ out[1]+=oy*out[3]; out[5]+=oy*out[7]; out[9]+=oy*out[11]; out[13]+=oy*out[15]; } return out; }
  function inv(m,o){ const a=m, b00=a[0]*a[5]-a[1]*a[4], b01=a[0]*a[6]-a[2]*a[4], b02=a[0]*a[7]-a[3]*a[4], b03=a[1]*a[6]-a[2]*a[5], b04=a[1]*a[7]-a[3]*a[5], b05=a[2]*a[7]-a[3]*a[6], b06=a[8]*a[13]-a[9]*a[12], b07=a[8]*a[14]-a[10]*a[12], b08=a[8]*a[15]-a[11]*a[12], b09=a[9]*a[14]-a[10]*a[13], b10=a[9]*a[15]-a[11]*a[13], b11=a[10]*a[15]-a[11]*a[14]; let d=b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06; d=1/d;
    o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d; o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d; o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d; o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d; o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d; o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d; o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d; o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d; o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d; o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d; o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d; o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d; o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d; o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d; o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d; o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d; return o; }
  function lightMat(L,c,S,D,tx,out){ const f=[-L[0],-L[1],-L[2]]; let r=[f[2],0,-f[0]]; const rl=Math.hypot(r[0],r[2])||1; r=[r[0]/rl,0,r[2]/rl]; const u=[f[1]*r[2]-f[2]*r[1], f[2]*r[0]-f[0]*r[2], f[0]*r[1]-f[1]*r[0]];
    const step=2*S/tx, snap=v=>Math.round(v/step)*step, X=-snap(r[0]*c[0]+r[1]*c[1]+r[2]*c[2]), Y=-snap(u[0]*c[0]+u[1]*c[1]+u[2]*c[2]), Z=-(f[0]*c[0]+f[1]*c[1]+f[2]*c[2]);
    out[0]=r[0]/S; out[4]=r[1]/S; out[8]=r[2]/S; out[12]=X/S; out[1]=u[0]/S; out[5]=u[1]/S; out[9]=u[2]/S; out[13]=Y/S; out[2]=f[0]/D; out[6]=f[1]/D; out[10]=f[2]/D; out[14]=Z/D; out[3]=0; out[7]=0; out[11]=0; out[15]=1; return out; }
  const VP=new Float32Array(16), PVP=new Float32Array(16), IVP=new Float32Array(16), L0=new Float32Array(16), L1=new Float32Array(16);

  /* ---------- bildminnen ---------- */
  function rt(w,h,o){ o=o||{}; const f=gl.createFramebuffer(), t=mkTex(w,h,gl.hf?gl.RGBA16F:gl.RGBA8,gl.RGBA,gl.hf?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); let z=null; if(o.depth){ z=mkTex(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,{near:1}); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,z,0); } return {f,t,z,w,h}; }
  const freeRt=r=>{ if(!r) return; gl.deleteFramebuffer(r.f); gl.deleteTexture(r.t); if(r.z) gl.deleteTexture(r.z); };
  function freeFbo(){ if(!fbo||!gl) return; const F=fbo; freeRt(F.main); if(F.ms){ gl.deleteFramebuffer(F.ms.f); gl.deleteRenderbuffer(F.ms.c); gl.deleteRenderbuffer(F.ms.z); } F.bl.forEach(freeRt); [F.ao,F.ao2,F.g1,F.g2].forEach(freeRt); fbo=null; }
  function targets(){ const q=TIERS[Q.t]; let w=cv.width*q.sc, h=cv.height*q.sc; const cap=[.55e6,.85e6,1.35e6,1.9e6][Q.t], k=Math.min(1,Math.sqrt(cap/(w*h))); w=Math.max(16,Math.round(w*k)); h=Math.max(16,Math.round(h*k)); const key=w+'x'+h+':'+Q.t; if(fbo&&fbo.key===key) return fbo; freeFbo(); gl.activeTexture(gl.TEXTURE0);
    const F={key,w,h,q}; F.main=rt(w,h,{depth:1}); if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE&&gl.hf){ gl.hf=null; freeRt(F.main); F.main=rt(w,h,{depth:1}); }
    let ms=q.ms&&!gl.noMs?Math.min(q.ms,gl.getParameter(gl.MAX_SAMPLES)):0; if(ms){ const f=gl.createFramebuffer(), c=gl.createRenderbuffer(), z=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.hf?gl.RGBA16F:gl.RGBA8,w,h); gl.bindRenderbuffer(gl.RENDERBUFFER,z); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.DEPTH_COMPONENT24,w,h); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);
      F.ms={f,c,z}; if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE||!msTest(F)){ gl.noMs=true; gl.deleteFramebuffer(f); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(z); F.ms=null; } }
    F.bl=[]; let bw=w>>1, bh=h>>1; for(let i=0;i<q.bl;i++){ F.bl.push(rt(Math.max(2,bw),Math.max(2,bh))); bw>>=1; bh>>=1; } F.ao=q.ao?rt(w>>1,h>>1):null; F.ao2=q.ao?rt(w>>1,h>>1):null; F.g1=q.sm?rt(w>>2,h>>2):null; F.g2=q.sm?rt(w>>2,h>>2):null; if(!tex.wh) tex.wh=mkTex(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255])); if(!tex.bk) tex.bk=mkTex(1,1,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255])); return fbo=F; }
  // en del äldre enheter säger att kantutjämning i HDR går men ger en svart bild: prova på riktigt en gång
  function msTest(F){ if(gl.msOk) return true; try{ gl.bindFramebuffer(gl.FRAMEBUFFER,F.ms.f); gl.viewport(0,0,F.w,F.h); gl.colorMask(true,true,true,true); gl.clearColor(.5,1,.25,1); gl.clear(gl.COLOR_BUFFER_BIT); resolve(F,false); gl.bindFramebuffer(gl.FRAMEBUFFER,F.main.f); let v; if(gl.hf){ const p=new Float32Array(4); gl.readPixels(2,2,1,1,gl.RGBA,gl.FLOAT,p); v=p[1]; } else { const p=new Uint8Array(4); gl.readPixels(2,2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p); v=p[1]/255; } while(gl.getError()&&!gl.isContextLost()); return gl.msOk=v>.8; }catch(e){ return false; } }
  function resolve(F,depth){ if(!F.ms) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.main.f); gl.blitFramebuffer(0,0,F.w,F.h,0,0,F.w,F.h,gl.COLOR_BUFFER_BIT|(depth?gl.DEPTH_BUFFER_BIT:0),gl.NEAREST); if(depth) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]); }
  function shadowMaps(n,S){ if(sh.length===n&&sh.S===S) return; for(const s of sh){ gl.deleteFramebuffer(s.f); gl.deleteTexture(s.t); } sh=[]; sh.S=S; gl.activeTexture(gl.TEXTURE0); for(let i=0;i<n;i++){ const t=mkTex(S,S,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,{}); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL); const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); sh.push({f,t}); } }

  /* ---------- ritning ---------- */
  let stats={tris:0,draws:0,q:3};
  const pl=[]; function frustum(m){ const g=(a,b,c,d)=>{ const l=Math.hypot(a,b,c)||1; return [a/l,b/l,c/l,d/l]; }; pl.length=0; pl.push(g(m[3]+m[0],m[7]+m[4],m[11]+m[8],m[15]+m[12]),g(m[3]-m[0],m[7]-m[4],m[11]-m[8],m[15]-m[12]),g(m[3]+m[1],m[7]+m[5],m[11]+m[9],m[15]+m[13]),g(m[3]-m[1],m[7]-m[5],m[11]-m[9],m[15]-m[13]),g(m[3]+m[2],m[7]+m[6],m[11]+m[10],m[15]+m[14])); }
  const vis=b=>{ for(const p of pl) if(p[0]*b.x+p[1]*b.y+p[2]*b.z+p[3]<-b.r) return false; return true; };
  function drawItem(m,u,C,shadowPass){ const b=m.w||m.b; if(u.uBend) gl.uniform1f(u.uBend,m.bend?1:0); if(u.uCrowd) gl.uniform1f(u.uCrowd,m.crowd?curCrowd:0);
    if(m.L){ const d=Math.max(0,Math.hypot(b.x-C.x,b.y-C.y,b.z-C.z)-b.r*.5); let k=0; while(k<m.dist.length&&d>m.dist[k]*lodK) k++; if(shadowPass&&m.castLod!=null) k=Math.max(k,m.castLod); k=Math.min(k,m.L.length-1); const l=m.L[k]; if(!l) return; gl.bindVertexArray(l.va); gl.drawArraysInstanced(gl.TRIANGLES,0,l.n,m.cnt); stats.tris+=l.n/3*m.cnt; }
    else { gl.bindVertexArray(m.va); gl.vertexAttrib4f(4,0,0,0,1); gl.vertexAttrib4f(5,0,1,1,1); if(m.ib) gl.drawElements(gl.TRIANGLES,m.n,m.ix,m.o0); else gl.drawArrays(gl.TRIANGLES,0,m.n); stats.tris+=m.n/3; }
    stats.draws++; }
  let curCrowd=0, lodK=1;
  // rörliga nät: laddas upp varje bild i en egen buffert
  const dynV=[]; function dynBuf(i){ if(dynV[i]&&dynV[i].g===gl) return dynV[i]; const vb=gl.createBuffer(); return dynV[i]={g:gl,vb,va:vao(vb)}; }
  function upDyn(i,B){ const d=dynBuf(i); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,d.vb); gl.bufferData(gl.ARRAY_BUFFER,B.f.subarray(0,B.n*FL),gl.DYNAMIC_DRAW); d.n=B.n; return d; }
  function drawVa(va,n){ gl.bindVertexArray(va); gl.vertexAttrib4f(4,0,0,0,1); gl.vertexAttrib4f(5,0,1,1,1); gl.drawArrays(gl.TRIANGLES,0,n); stats.tris+=n/3; stats.draws++; }
  const bindT=(P,name,unit,t)=>{ if(!P.u[name]) return; gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); gl.uniform1i(P.u[name],unit); };
  function skyU(P,E){ const u=P.u; if(u.uL) gl.uniform3fv(u.uL,E.L); if(u.uZen) gl.uniform3fv(u.uZen,E.zen); if(u.uHor) gl.uniform3fv(u.uHor,E.hor); if(u.uGlow) gl.uniform3fv(u.uGlow,E.glow); if(u.uGnd) gl.uniform3fv(u.uGnd,E.gnd); if(u.uAmbI) gl.uniform1f(u.uAmbI,E.ambI); if(u.uSun) gl.uniform3fv(u.uSun,E.sun); if(u.uExp) gl.uniform1f(u.uExp,E.exp); }
  function mixLook(a,b,t){ if(!b||t<=0) return a; if(t>=1) return b; const o={}; for(const k of new Set([...Object.keys(a),...Object.keys(b)])){ const x=a[k], y=b[k]; o[k]=Array.isArray(x)&&Array.isArray(y)?x.map((v,i)=>v+(y[i]-v)*t):(typeof (x||0)==='number'&&typeof (y||0)==='number')?(x||0)+((y||0)-(x||0))*t:(t<.5?x:y); } return o; }
  function envOf(lk,L){ const s=lin(lk.sunC).map(v=>v*lk.sunI), g=lk.glow==null?.16:lk.glow; return {L,zen:lin(lk.zen),hor:lin(lk.hor),sun:s,glow:s.map(v=>v*g),gnd:lin(lk.gnd||[.5,.5,.5]),ambI:lk.ambI,exp:lk.exp}; }

  /* o: {C, W, H, sun, look|wx, focus, shadowR (nära), shadowR2, time, dt, models:[{B|mesh, M, cast, mir}], glass:[{B|mesh,M}]|Builder, decals:Builder, parts:{f,n}, weather:{kind,n,box,size,fall,wind,col},
         road:{base,seg,n,hw,lanes,mark}, wet, snowy, wind:[x,z], crowd, lamp:{sp,x,h,i,c}, head:{p,d,i}, fog:{d,h,y,max}, vfog, mb, prev, flash, tree, style, mirror, refl(m)} */
  function render(o){
    if(!ok()) return false; const lk=o.look||LOOK[o.wx&&o.wx.kind]||LOOK.sun, C=o.C, E=envOf(lk,o.sun), t=o.time||0, dt=o.dt||0, F=alpha?null:targets(), q=alpha?{cas:1,sh:1024}:F.q; frame++; stats.tris=0; stats.draws=0; stats.q=Q.t; curCrowd=o.crowd||0; lodK=[.55,.75,1,1.15][alpha?2:Q.t];
    if(!alpha) qStep(o.real!=null?o.real:dt*1000);
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    const D=[]; let di=0; if(dynB.n) D.push({d:upDyn(di++,dynB),M:I4,cast:true,mask:0}); for(const m of o.models||[]) D.push({d:m.B?(m.B.n?upDyn(di++,m.B):null):m.mesh,M:m.M||I4,cast:m.cast!==false,mir:m.mir,mask:m.mask==null?0:m.mask,rs:m.rs,b:m.b});
    const road=o.road, bindRoad=P=>{ if(road&&roadTex){ bindT(P,'uRoad',7,roadTex.t); if(P.u.uRO) gl.uniform3f(P.u.uRO,road.base,road.seg,road.n); } else { if(!tex.rd) { gl.activeTexture(gl.TEXTURE0); tex.rd=mkTex(2,1,gl.RGBA32F,gl.RGBA,gl.FLOAT,new Float32Array(8),{near:1}); } bindT(P,'uRoad',7,tex.rd); if(P.u.uRO) gl.uniform3f(P.u.uRO,0,1,2); } if(P.u.uT) gl.uniform1f(P.u.uT,t); if(P.u.uWind) gl.uniform2f(P.u.uWind,o.wind?o.wind[0]:.6,o.wind?o.wind[1]:.2); if(P.u.uMir) gl.uniform1f(P.u.uMir,1); if(P.u.uMod) gl.uniformMatrix4fv(P.u.uMod,false,I4); if(P.u.uRS) gl.uniform3f(P.u.uRS,0,0,0); };
    if(o.bounds) for(const m of set) if(m.bend) o.bounds(m);
    // skuggor: en skarp karta nära och en glesare längre bort
    const nc=lk.sunI>.05||alpha?q.cas:0, R1=o.shadowR||(nc>1?20:60), R2=o.shadowR2||95; if(nc){ shadowMaps(nc,q.sh); const S=P.shad; gl.useProgram(S.p); bindRoad(S); bindT(S,'uLf',1,tex.lf); gl.colorMask(false,false,false,false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6,3.);
      for(let c=0;c<nc;c++){ const R=nc>1?(c?R2:R1):(o.shadowR1||Math.max(R1,46)), DD=o.shadowD||R*2.4+40, fc=c&&o.focus2||o.focus, M=lightMat(E.L,fc,R,DD,q.sh,c?L1:L0); if(c&&frame%2&&sh[1].ok&&!o.fresh){ L1.set(sh[1].M); continue; }   // den bortre kartan ritas varannan bild
        gl.bindFramebuffer(gl.FRAMEBUFFER,sh[c].f); gl.viewport(0,0,q.sh,q.sh); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(S.u.uVP,false,M);
        for(const m of set){ if(!m.cast) continue; const b=m.w||m.b, x=M[0]*b.x+M[4]*b.y+M[8]*b.z+M[12], y=M[1]*b.x+M[5]*b.y+M[9]*b.z+M[13]; if(Math.abs(x)>1+b.r/R||Math.abs(y)>1+b.r/R||m.hide) continue; drawItem(m,S.u,C,true); }
        if(S.u.uBend) gl.uniform1f(S.u.uBend,0); if(S.u.uCrowd) gl.uniform1f(S.u.uCrowd,0); for(const m of D){ if(!m.cast||!m.d||m.mir) continue; gl.uniformMatrix4fv(S.u.uMod,false,m.M); drawVa(m.d.va,m.d.n); } gl.uniformMatrix4fv(S.u.uMod,false,I4); if(c){ sh[1].ok=true; sh[1].M=new Float32Array(M); } }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true,true,true,true); }
    // huvudbilden
    camMat(C,o.W,o.H,VP); frustum(VP); const TF=alpha?null:(F.ms?F.ms.f:F.main.f), vw=alpha?cv.width:F.w, vh=alpha?cv.height:F.h; gl.bindFramebuffer(gl.FRAMEBUFFER,TF); gl.viewport(0,0,vw,vh); if(alpha) gl.clearColor(0,0,0,0); else { const h=skyMid(E); gl.clearColor(h[0],h[1],h[2],1); } gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const G=P.main, u=G.u; gl.useProgram(G.p); skyU(G,E); bindRoad(G); gl.uniformMatrix4fv(u.uVP,false,VP); gl.uniform3f(u.uCam,C.x,C.y,C.z);
    bindT(G,'uN',0,tex.n); bindT(G,'uLf',1,tex.lf); bindT(G,'uAt',2,tex.at); if(nc){ bindT(G,'uS0',3,sh[0].t); bindT(G,'uS1',4,(sh[1]||sh[0]).t); } else { shadowMaps(1,q.sh); bindT(G,'uS0',3,sh[0].t); bindT(G,'uS1',4,sh[0].t); } gl.uniformMatrix4fv(u.uLV0,false,L0); gl.uniformMatrix4fv(u.uLV1,false,L1); gl.uniform4f(u.uShP,nc,1/q.sh,lk.shK==null?1:lk.shK,0);
    const fg=o.fog||{d:.00016+Math.pow(o.wx?o.wx.fog||0:.1,2)*.0075,h:160,y:C.y-40,max:1}, set1=(k,v)=>{ if(u[k]) gl.uniform1f(u[k],v); }, set3=(k,v)=>{ if(u[k]) gl.uniform3f(u[k],v[0],v[1],v[2]); };
    set3('uFog4',[fg.d*(lk.fogK||1),fg.h||160,fg.y||0]); set1('uFogM',fg.max==null?1:fg.max); set1('uOpq',1); set1('uSnowy',o.snowy||0); set1('uTree',o.tree||0); set1('uSty',o.style||0); set3('uRd',road?[road.hw,road.lanes,o.wet||0]:[6,3,o.wet||0]); set3('uMark',lin(road&&road.mark||[.9,.9,.88]));
    const lp=o.lamp; if(u.uLamp) gl.uniform4f(u.uLamp,lp?lp.sp:1,lp?lp.x:0,lp?lp.h:0,lp?lp.i:0); set3('uLampC',lp?lin(lp.c):[1,1,1]); const hd=o.head; set1('uHeadI',hd?hd.i:0); if(hd){ set3('uHeadP',hd.p); set3('uHeadD',hd.d); }
    const pp=o.pl; set1('uPLn',pp?Math.min(6,pp.p.length):0); if(pp&&pp.p.length&&u['uPL[0]']){ const a=new Float32Array(24); pp.p.slice(0,6).forEach((q,i)=>a.set(q,i*4)); gl.uniform4fv(u['uPL[0]'],a); set3('uPLc',lin(pp.c)); }
    const vf=o.vfog; if(u.uVF) gl.uniform4f(u.uVF,vf?vf[0]:0,vf?vf[1]:1,vf?vf[2]:0,0); if(u.uVFc){ const m=vf?skyMid(E).map((v,i)=>v*.9+E.sun[i]*.16):[0,0,0]; set3('uVFc',m); }
    const a2c=!alpha&&!!F.ms; set1('uA2C',a2c?1:0);
    // det som syns, närmast först (då slipper kortet räkna på ytor som ändå täcks)
    const S0=[]; for(const m of set){ if(m.hide) continue; const b=m.w||m.b; const d=Math.hypot(b.x-C.x,b.y-C.y,b.z-C.z)-b.r; if(d>m.far*lodK) continue; if(!vis(b)) continue; m._d=d; S0.push(m); } S0.sort((a,b)=>a._d-b._d);
    const wetO=o.wet>.3&&o.refl&&!alpha;
    if(wetO){ // våt gata: världen ritas först upp och ned under vägen, vägen läggs ovanpå och släpper igenom speglingen
      set1('uMir',-1); set1('uMask',1); for(const m of S0) if(m.refl&&m._d<150) drawItem(m,u,C); set1('uMir',1); for(const m of D) if(m.mir&&m.d){ gl.uniformMatrix4fv(u.uMod,false,m.M); if(u.uBend) gl.uniform1f(u.uBend,0); if(m.rs) set3('uRS',m.rs); drawVa(m.d.va,m.d.n); } gl.uniformMatrix4fv(u.uMod,false,I4); set3('uRS',[0,0,0]);
      gl.clear(gl.DEPTH_BUFFER_BIT); set1('uWetO',1); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE); for(const m of S0) if(m.road) drawItem(m,u,C); gl.disable(gl.BLEND); set1('uWetO',0); }
    set1('uMask',0); set1('uCrowd',0); if(u.uBend) gl.uniform1f(u.uBend,0); for(const m of D){ if(m.mir||!m.d) continue; set1('uMask',m.mask); gl.uniformMatrix4fv(u.uMod,false,m.M); if(m.rs) set3('uRS',m.rs); else set3('uRS',[0,0,0]); drawVa(m.d.va,m.d.n); } gl.uniformMatrix4fv(u.uMod,false,I4); set3('uRS',[0,0,0]);
    if(a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); set1('uMask',1); for(const m of S0) if(!(wetO&&m.road)) drawItem(m,u,C); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    // himlen fyller det som är kvar
    if(!alpha){ const K=use1('sky',()=>prog(VQ,FSKY)); gl.useProgram(K.p); skyU(K,E); bindT(K,'uN',0,tex.n); gl.uniform4f(K.u.uR,Math.sin(C.yaw),Math.cos(C.yaw),Math.sin(C.pitch),Math.cos(C.pitch)); gl.uniform2f(K.u.uK,o.W/(2*C.f),o.H/(2*C.f)); gl.uniform1f(K.u.uOy,C.cy==null?0:1-2*C.cy/o.H); gl.uniform1f(K.u.uCloud,lk.cloud); gl.uniform1f(K.u.uT,t); gl.uniform1f(K.u.uStar,lk.star||0); gl.uniform1f(K.u.uMoon,lk.moon||0); gl.depthMask(false); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLES,0,3); }
    // genomskinligt: spår i snön, glas, partiklar, väder
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE); gl.depthMask(false); gl.useProgram(G.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex.n); set1('uOpq',0);
    if(o.decals) for(const B of [].concat(o.decals)){ if(!B.n) continue; gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2.,-4.); const d=B.va?B:upDyn(di++,B); if(u.uBend) gl.uniform1f(u.uBend,B.bend?1:0); drawVa(d.va,d.n); gl.disable(gl.POLYGON_OFFSET_FILL); if(u.uBend) gl.uniform1f(u.uBend,0); }
    if(o.glass){ const Gs=o.glass.f?[{B:o.glass}]:o.glass; for(const g of Gs){ const d=g.B?(g.B.n?upDyn(di++,g.B):null):g.mesh; if(!d) continue; gl.uniformMatrix4fv(u.uMod,false,g.M||I4); drawVa(d.va,d.n); } gl.uniformMatrix4fv(u.uMod,false,I4); }
    if(o.parts&&o.parts.n&&!alpha){ const K=use1('part',()=>prog(VPA,FPA)); gl.useProgram(K.p); skyU(K,E); bindT(K,'uN',0,tex.n); gl.uniformMatrix4fv(K.u.uVP,false,VP); gl.uniform2f(K.u.uAs,vw/2,vh/2); gl.uniform1f(K.u.uFp,C.f*vh/o.H); if(!partV){ partV=instV([[1,4,0],[2,4,16],[3,4,32]],48); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,partV.b); gl.bufferData(gl.ARRAY_BUFFER,o.parts.f.subarray(0,o.parts.n*12),gl.DYNAMIC_DRAW); gl.bindVertexArray(partV.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,o.parts.n); stats.draws++; }
    if(o.weather&&!alpha) for(const w of [].concat(o.weather)){ if(!w||!w.n) continue; const K=use1('wea',()=>prog(VWE,FWE)); if(!weV){ weV=instV([[1,4,0]],16); const r=rng(3), f=new Float32Array(4000*4); for(let i=0;i<f.length;i++) f[i]=r(); gl.bindBuffer(gl.ARRAY_BUFFER,weV.b); gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW); }
        gl.useProgram(K.p); skyU(K,E); gl.uniformMatrix4fv(K.u.uVP,false,VP); gl.uniform2f(K.u.uAs,vw/2,vh/2); gl.uniform3f(K.u.uCam,C.x,C.y,C.z); const b=w.box||[34,20,34], cv2=w.vel||[0,0,0], wx=w.wind||0, md=(v,m)=>((v%m)+m)%m; if(!w.st) w.st=[0,0,0]; w.st[0]=md(w.st[0]+(wx-cv2[0])*dt,b[0]); w.st[1]=md(w.st[1]+(-(w.fall||0)-cv2[1])*dt,b[1]); w.st[2]=md(w.st[2]+(-cv2[2])*dt,b[2]);
        gl.uniform3f(K.u.uOff,w.st[0],w.st[1],w.st[2]); gl.uniform3fv(K.u.uBox,b); const ex=1/85; gl.uniform3f(K.u.uVel,(wx-cv2[0])*ex,(-(w.fall||0)-cv2[1])*ex,-cv2[2]*ex); gl.uniform1f(K.u.uSz,w.size||.03); gl.uniform1f(K.u.uFp,C.f*vh/o.H); gl.uniform1f(K.u.uT,t); gl.uniform1f(K.u.uKd,w.kind||0); gl.uniform3fv(K.u.uCol,lin(w.col||[1,1,1])); gl.bindVertexArray(weV.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.min(4000,Math.round(w.n*[.35,.6,1,1][Q.t]))); stats.draws++; }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); stats.tris=Math.round(stats.tris); stats.shadows=nc;
    if(alpha) return true;
    post(o,F,E,lk,C,t,dt); return true; }
  const skyMid=E=>E.hor.map((v,i)=>v*.85+E.glow[i]*.1);
  function instV(at,stride){ const va=gl.createVertexArray(), qb=gl.createBuffer(), b=gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER,qb); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindBuffer(gl.ARRAY_BUFFER,b); for(const [l,n,o] of at){ gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,stride,o); gl.vertexAttribDivisor(l,1); } gl.bindVertexArray(null); return {va,b}; }

  function pass(K,dst,fn){ gl.useProgram(K.p); gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null); gl.viewport(0,0,dst?dst.w:cv.width,dst?dst.h:cv.height); if(fn) fn(K.u); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLES,0,3); }
  function post(o,F,E,lk,C,t,dt){ gl.disable(gl.DEPTH_TEST); gl.depthMask(false); resolve(F,true); const q=F.q, src=F.main.t, zt=F.main.z, A=(FAR+NEAR)/(FAR-NEAR), Bz=-2*FAR*NEAR/(FAR-NEAR);
    // ljusblomning: ned i halva steg och upp igen
    const br=use1('br',()=>prog(VQ,FBR)), dn=use1('dn',()=>prog(VQ,FDN)), up=use1('up',()=>prog(VQ,FUP)); pass(br,F.bl[0],u=>{ bindT(br,'uC',0,src); gl.uniform2f(u.uPx,.5/F.bl[0].w,.5/F.bl[0].h); gl.uniform1f(u.uExp,E.exp); }); for(let i=1;i<F.bl.length;i++) pass(dn,F.bl[i],u=>{ bindT(dn,'uC',0,F.bl[i-1].t); gl.uniform2f(u.uPx,1/F.bl[i-1].w,1/F.bl[i-1].h); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE); for(let i=F.bl.length-1;i>0;i--) pass(up,F.bl[i-1],u=>{ bindT(up,'uC',0,F.bl[i].t); gl.uniform2f(u.uPx,1/F.bl[i].w,1/F.bl[i].h); }); gl.disable(gl.BLEND);
    if(q.ao){ const a=use1('ao',()=>prog(VQ,FAO)), b=use1('aob',()=>prog(VQ,FAB)); pass(a,F.ao,u=>{ bindT(a,'uZ',0,zt); gl.uniform2f(u.uPx,1/F.w,1/F.h); gl.uniform2f(u.uAB,A,Bz); gl.uniform2f(u.uKi,o.W/(2*C.f),o.H/(2*C.f)); }); pass(b,F.ao2,u=>{ bindT(b,'uC',0,F.ao.t); bindT(b,'uZ',1,zt); gl.uniform2f(u.uPx,1/F.ao.w,1/F.ao.h); gl.uniform2f(u.uAB,A,Bz); }); }
    // solstrålar: ljusa himlen dras ut från solen
    let sx=.5, sy=.5, sk=0; { const L=E.L, w=VP[3]*L[0]+VP[7]*L[1]+VP[11]*L[2]; if(w>.05&&lk.shaft>0&&q.sm){ sx=(VP[0]*L[0]+VP[4]*L[1]+VP[8]*L[2])/w*.5+.5; sy=(VP[1]*L[0]+VP[5]*L[1]+VP[9]*L[2])/w*.5+.5; const d=Math.max(Math.abs(sx-.5),Math.abs(sy-.5)); sk=lk.shaft*clamp((1.35-d)/.6,0,1)*clamp(w*4,0,1); } }
    if(sk>.01){ const a=use1('sm',()=>prog(VQ,FSM)), b=use1('sb',()=>prog(VQ,FSB)); pass(a,F.g1,u=>{ bindT(a,'uC',0,src); bindT(a,'uZ',1,zt); gl.uniform2f(u.uS,sx,sy); gl.uniform1f(u.uExp,E.exp); gl.uniform1f(u.uAr,F.w/F.h); }); pass(b,F.g2,u=>{ bindT(b,'uC',0,F.g1.t); gl.uniform2f(u.uS,sx,sy); gl.uniform1f(u.uLn,.75); }); pass(b,F.g1,u=>{ bindT(b,'uC',0,F.g2.t); gl.uniform2f(u.uS,sx,sy); gl.uniform1f(u.uLn,.18); }); }
    const f=use1('fin',()=>prog(VQ,FFI)); let mb=0; if(q.mb&&o.mb!==0){ let pc=o.prev, k=1; if(!pc&&last&&dt>0){ pc=last; k=Math.min(1.6,(1/115)/dt); const j=Math.hypot(pc.x-C.x,pc.y-C.y,pc.z-C.z); if(j>dt*60+.8||Math.abs(pc.yaw-C.yaw)>.5) pc=null; } if(pc){ camMat(pc,o.W,o.H,PVP); inv(VP,IVP); mb=k*(o.mb||1); } }
    pass(f,null,u=>{ bindT(f,'uC',0,src); bindT(f,'uZ',1,zt); bindT(f,'uB',2,F.bl[0].t); bindT(f,'uA',3,q.ao?F.ao2.t:tex.wh); bindT(f,'uG',4,sk>.01?F.g1.t:tex.bk); gl.uniformMatrix4fv(u.uIV,false,IVP); gl.uniformMatrix4fv(u.uPV,false,PVP); gl.uniform2f(u.uPx,1/F.w,1/F.h); gl.uniform2f(u.uAB,A,Bz); gl.uniform2f(u.uS,sx,sy); gl.uniform4f(u.uGr,lk.sat||1,lk.con||1,lk.vig==null?.42:lk.vig,(lk.bloom==null?.07:lk.bloom)); gl.uniform3fv(u.uTi,lk.tint||[1,1,1]); const sc=E.sun.map(v=>v/Math.max(E.sun[0],E.sun[1],E.sun[2],.01)*sk*.9); gl.uniform3fv(u.uSh,sk>.01?sc:[0,0,0]); gl.uniform1f(u.uExp,E.exp); gl.uniform1f(u.uMb,mb); gl.uniform1f(u.uT,t); gl.uniform1f(u.uAoK,q.ao?(o.ao==null?.85:o.ao):0); gl.uniform1f(u.uFl,sk>.01&&!lk.moon?sk:0); gl.uniform1f(u.uAr,F.w/F.h); gl.uniform1f(u.uFlash,o.flash||0); });
    last={x:C.x,y:C.y,z:C.z,yaw:C.yaw,pitch:C.pitch,f:C.f,cy:C.cy,roll:C.roll}; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(null); }

  // flera uppsättningar fasta nät (t.ex. varvet och straffrundan i skidskyttet)
  function use(k){ set=sets[k]||(sets[k]=[]); return set.length>0; }
  // lämna tillbaka allt grafikminne (när man går ur spelet); nästa init behöver en ny canvas
  function dispose(){ if(!gl) return; const g=gl, c=cv; try{ freeFbo(); for(const k in sets) for(const m of sets[k]) freeItem(m); for(const k in models) g.deleteBuffer(models[k].vb); for(const s of sh){ g.deleteFramebuffer(s.f); g.deleteTexture(s.t); } for(const k in tex) g.deleteTexture(tex[k]); for(const k in P) g.deleteProgram(P[k].p); if(roadTex) g.deleteTexture(roadTex.t);
      const L=g.getExtension('WEBGL_lose_context'); if(c){ c.width=1; c.height=1; } if(L) L.loseContext(); }catch(e){}
    gl=null; cv=null; sets={'':[]}; set=sets['']; models={}; sh=[]; tex={}; P={}; fbo=null; roadTex=null; partV=null; weV=null; atlasSrc=null; bad=false; if(dynB) dynB=new Builder(16384); stats={tris:0,draws:0,q:Q.t}; }
  // punkt i världen → bildpunkt med samma kamera som render (för text och markeringar som ritas ovanpå i 2D)
  function project(C,W,H,p){ const cy=Math.cos(C.yaw), sy=Math.sin(C.yaw), cp=Math.cos(C.pitch), sp=Math.sin(C.pitch), dx=p[0]-C.x, dy=p[1]-C.y, dz=p[2]-C.z;
    let X=cy*dx-sy*dz, Y=sy*sp*dx+cp*dy+cy*sp*dz; const Z=sy*cp*dx-sp*dy+cy*cp*dz; if(Z<.5) return null; if(C.roll){ const c=Math.cos(C.roll), s=Math.sin(C.roll), a=X*c+Y*s; Y=Y*c-X*s; X=a; } return [W/2+C.f*X/Z,(C.cy==null?H/2:C.cy)-C.f*Y/Z,C.f/Z]; }
  // eget nät utanför uppsättningarna (bilar): går att rita med valfri placering
  function mesh(B){ const vb=gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER,vb); gl.bufferData(gl.ARRAY_BUFFER,B.f.subarray(0,B.n*FL),gl.STATIC_DRAW); return {vb,va:vao(vb),n:B.n}; }
  return {init, ok, clear, remove, use, dispose, project, addMesh, addGrid, addInst, model, mesh, atlas, setRoad, render, Builder, dyn:()=>dynB, stats:()=>stats, quality:()=>Q, hex, LOOK, MODELS, mixLook, cut(){ last=null; }};
  }
  const def=mkGL(); def.create=mkGL; def.lin=lin; def.rng=rng; def.LC=LC; def.__leaf=leafCanvas; return def;
})();

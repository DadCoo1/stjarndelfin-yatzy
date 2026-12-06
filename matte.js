/* =====================================================================
   matte.js – Mattefnatte: mattespel för 8–12 år
   • Nio ämnen + Blandat, 15 nivåer per ämne (8 år → 12 år)
   • En nivå = 10 uppgifter. 8 rätt klarar nivån (1★), 9 rätt 2★, 10 rätt 3★
   • Klarad nivå ger 10 bubbelpoäng
   • Dagens matte: samma 10 uppgifter för alla, topplista bland kompisar
   • Duell online: samma uppgifter samtidigt, flest rätt och sedan snabbast vinner
   ===================================================================== */
'use strict';
const MATTE = (() => {
  const now = () => Date.now();
  function rng(seed){ let a=seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  const hash = s => { let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; };
  const dayKey = () => { const d=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Stockholm'})); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const J = (k, def) => { try{ const v=JSON.parse(lsGet(k)); return v==null?def:v; }catch(e){ return def; } };
  const S = (k, v) => lsSet(k, JSON.stringify(v));

  /* ---------- ämnen ---------- */
  const TOPICS = [
    ['add','Addition','➕','#22c55e','#065f46'],
    ['sub','Subtraktion','➖','#f97316','#7c2d12'],
    ['mul','Multiplikation','✖️','#a855f7','#4c1d95'],
    ['div','Division','➗','#06b6d4','#164e63'],
    ['geo','Geometri','📐','#eab308','#713f12'],
    ['frac','Bråk & procent','🍕','#ef4444','#7f1d1d'],
    ['time','Klockan & tid','🕐','#3b82f6','#1e3a8a'],
    ['logic','Mönster & problem','🧩','#ec4899','#831843'],
    ['unit','Enheter','📏','#14b8a6','#134e4a'],
    ['mix','Blandat','🎲','#f59e0b','#78350f']
  ];
  const TP = Object.fromEntries(TOPICS.map(t => [t[0], {k:t[0], n:t[1], i:t[2], c:t[3], d:t[4]}]));
  const LEVELS = 15, QN = 10, PASS = 8;
  const AGE = l => l<=5 ? '8–9 år' : l<=10 ? '10 år' : '11–12 år';

  /* ---------- hjälp för generatorerna ---------- */
  const ri = (R,a,b) => a + Math.floor(R()*(b-a+1));
  const pick = (R,a) => a[Math.floor(R()*a.length)];
  const shuf = (R,a) => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const fx = x => { const r=Math.round(x*1000)/1000; return String(r); };          // kanoniskt svar med punkt
  const sv = x => String(x).replace('.', ',');                                     // visning med komma
  const NAMES = ['Alva','Leo','Maja','Nils','Saga','Otto','Elsa','Ebbe','Wilma','Hugo','Stella','Love'];
  const num = (q, a, extra={}) => Object.assign({q, a:fx(a), t:'num'}, extra);
  function choice(R, q, a, wrong, extra={}){                                       // a och wrong är strängar
    const o = [String(a)]; for(const w of wrong){ const s=String(w); if(!o.includes(s) && o.length<4) o.push(s); }
    return Object.assign({q, a:String(a), t:'ch', o:shuf(R,o)}, extra);
  }
  const near = (R, a, n=3, spread=3) => { const s=new Set(); let k=0; while(s.size<n && k++<50){ const d=ri(R,1,spread)*(R()<.5?-1:1); if(a+d>=0 && a+d!==a) s.add(a+d); } return [...s]; };

  /* ---------- generatorer per ämne (d = 1…15) ---------- */
  const G1 = {
    add(R,d){
      if(d<=1){ const a=ri(R,1,8), b=ri(R,1,10-a); return num(`${a} + ${b}`, a+b); }
      if(d<=2){ const a=ri(R,3,9), b=ri(R,11-a,9); return num(`${a} + ${b}`, a+b); }
      if(d<=3){ const a=ri(R,11,48), b=ri(R,2,9); return num(`${a} + ${b}`, a+b); }
      if(d<=4){ const a=ri(R,10,50), b=ri(R,10,40); return num(`${a} + ${b}`, a+b); }
      if(d<=5){ const a=ri(R,25,89), b=ri(R,15,9+(99-a)); return num(`${a} + ${b}`, a+b); }
      if(d<=6){ const a=ri(R,12,60), b=ri(R,8,39); return num(`${a} + □ = ${a+b}`, b, {fill:1}); }
      if(d<=7){ const a=ri(R,120,480), b=ri(R,15,95); return num(`${a} + ${b}`, a+b); }
      if(d<=8){ const a=ri(R,135,690), b=ri(R,105,299); return num(`${a} + ${b}`, a+b); }
      if(d<=9){ const a=ri(R,12,59), b=ri(R,12,59), c=ri(R,12,59); return num(`${a} + ${b} + ${c}`, a+b+c); }
      if(d<=10){ const a=ri(R,1050,4900), b=ri(R,120,980); return num(`${a} + ${b}`, a+b); }
      if(d<=11){ const a=ri(R,120,520), b=ri(R,150,470); return num(`${a} + □ = ${a+b}`, b, {fill:1}); }
      if(d<=12){ const a=ri(R,12,89)/10, b=ri(R,12,89)/10; return num(`${sv(a)} + ${sv(b)}`, a+b); }
      if(d<=13){ const a=ri(R,1200,5800), b=ri(R,1300,3900); return num(`${a} + ${b}`, a+b); }
      if(d<=14){ const a=ri(R,105,1999)/100, b=ri(R,15,95)/10; return num(`${sv(a)} + ${sv(b)}`, a+b); }
      const a=pick(R,[999,1999,2999,4999,1998]), b=ri(R,1234,3876); return num(`${a} + ${b}`, a+b);
    },
    sub(R,d){
      if(d<=1){ const a=ri(R,3,10), b=ri(R,1,a-1); return num(`${a} − ${b}`, a-b); }
      if(d<=2){ const a=ri(R,11,18), b=ri(R,a-9,9); return num(`${a} − ${b}`, a-b); }
      if(d<=3){ const a=ri(R,21,59), b=ri(R,2,9); return num(`${a} − ${b}`, a-b); }
      if(d<=4){ const a=ri(R,40,99), b=ri(R,10,a-10); return num(`${a} − ${b}`, a-b); }
      if(d<=5){ const a=ri(R,52,98), b=ri(R,13,49); return num(`${a} − ${b}`, a-b); }
      if(d<=6){ const a=ri(R,30,99), b=ri(R,8,a-5); return num(`${a} − □ = ${a-b}`, b, {fill:1}); }
      if(d<=7){ const a=ri(R,210,690), b=ri(R,15,95); return num(`${a} − ${b}`, a-b); }
      if(d<=8){ const a=ri(R,400,999), b=ri(R,105,a-50); return num(`${a} − ${b}`, a-b); }
      if(d<=9){ const a=pick(R,[100,200,300,500,1000]), b=ri(R,11,a-11); return num(`${a} − ${b}`, a-b); }
      if(d<=10){ const a=ri(R,2000,9000), b=ri(R,150,1900); return num(`${a} − ${b}`, a-b); }
      if(d<=11){ const a=ri(R,300,999), b=ri(R,120,a-40); return num(`□ − ${b} = ${a-b}`, a, {fill:1}); }
      if(d<=12){ const a=ri(R,35,99)/10, b=ri(R,11,a*10-2)/10; return num(`${sv(a)} − ${sv(b)}`, a-b); }
      if(d<=13){ const a=ri(R,5000,9999), b=ri(R,1200,4800); return num(`${a} − ${b}`, a-b); }
      if(d<=14){ const a=ri(R,10,30), b=ri(R,105,a*100-100)/100; return num(`${a} − ${sv(b)}`, a-b); }
      const a=ri(R,20,90)*100+ri(R,0,1)*50, b=ri(R,1001,a-500); return num(`${a} − ${b}`, a-b);
    },
    mul(R,d){
      const T = tabs => { const t=pick(R,tabs), b=ri(R,1,10); return R()<.5 ? num(`${t} · ${b}`, t*b) : num(`${b} · ${t}`, t*b); };
      if(d<=1) return T([2,5,10]);
      if(d<=2) return T([1,2,3,4,5,10]);
      if(d<=3) return T([3,4]);
      if(d<=4) return T([6,7]);
      if(d<=5) return T([8,9]);
      if(d<=6) return T([2,3,4,5,6,7,8,9]);
      if(d<=7){ const t=ri(R,3,9), b=ri(R,2,10); return num(`□ · ${t} = ${t*b}`, b, {fill:1}); }
      if(d<=8){ const a=ri(R,12,95), b=pick(R,[10,100]); return num(`${a} · ${b}`, a*b); }
      if(d<=9){ const a=ri(R,11,25), b=ri(R,2,5); return num(`${a} · ${b}`, a*b); }
      if(d<=10){ const a=ri(R,21,99), b=ri(R,3,9); return num(`${a} · ${b}`, a*b); }
      if(d<=11){ const a=ri(R,102,499), b=ri(R,2,8); return num(`${a} · ${b}`, a*b); }
      if(d<=12){ const a=ri(R,11,19), b=ri(R,11,19); return num(`${a} · ${b}`, a*b); }
      if(d<=13){ const a=pick(R,[.5,1.5,2.5,.2,1.2,.3,0.4]), b=ri(R,2,9); return num(`${sv(a)} · ${b}`, a*b); }
      if(d<=14){ const a=ri(R,12,49), b=ri(R,12,39); return num(`${a} · ${b}`, a*b); }
      const k=ri(R,0,2); if(k===0){ const c=ri(R,3,9); return num(`25 · ${c} · 4`, 100*c); } if(k===1){ const c=ri(R,2,9)*10; return num(`0,25 · ${c}`, c/4); } const a=ri(R,11,29), b=pick(R,[0.1,0.5]); return num(`${a} · ${sv(b)}`, a*b);
    },
    div(R,d){
      const T = tabs => { const t=pick(R,tabs), b=ri(R,1,10); return num(`${t*b} / ${t}`, b); };
      if(d<=1) return T([2,5,10]);
      if(d<=2) return T([1,2,3,4,5]);
      if(d<=3) return T([3,4]);
      if(d<=4) return T([6,7]);
      if(d<=5) return T([8,9]);
      if(d<=6) return T([2,3,4,5,6,7,8,9]);
      if(d<=7){ const t=ri(R,3,9), b=ri(R,2,10); return num(`${t*b} / □ = ${b}`, t, {fill:1}); }
      if(d<=8){ const b=pick(R,[10,100]), a=ri(R,2,95)*b; return num(`${a} / ${b}`, a/b); }
      if(d<=9){ const t=ri(R,2,8), b=ri(R,11,24); return num(`${t*b} / ${t}`, b); }
      if(d<=10){ const t=ri(R,3,9), b=ri(R,21,111); return num(`${t*b} / ${t}`, b); }
      if(d<=11){ const t=ri(R,3,9), b=ri(R,3,12), r=ri(R,1,t-1); return num(`${t*b+r} / ${t} = ${b} rest □`, r, {fill:1}); }
      if(d<=12){ const t=ri(R,11,19), b=ri(R,3,15); return num(`${t*b} / ${t}`, b); }
      if(d<=13){ const t=pick(R,[2,4,5]), a=ri(R,3,19); return (a%t===0) ? num(`${a+1} / ${t}`, (a+1)/t) : num(`${a} / ${t}`, a/t); }
      if(d<=14){ const a=ri(R,3,99), b=pick(R,[10,100]); return num(`${a} / ${b}`, a/b); }
      const t=ri(R,4,9), b=ri(R,213,999); return num(`${t*b} / ${t}`, b);
    },
    geo(R,d){
      const POLY=[[3,'triangel'],[4,'kvadrat'],[5,'femhörning'],[6,'sexhörning'],[8,'åttahörning']];
      if(d<=1){ const sh=pick(R,[[3,'triangel',{k:'poly',n:3}],[4,'kvadrat',{k:'poly',n:4}],[4,'rektangel',{k:'rect',w:6,h:3}],[5,'femhörning',{k:'poly',n:5}],[6,'sexhörning',{k:'poly',n:6}]]), w=pick(R,['hörn','sidor']);
        return num(`Hur många ${w} har en ${sh[1]}?`, sh[0], {f:sh[2]}); }
      if(d<=2){ const opts=[['triangel',{k:'poly',n:3}],['kvadrat',{k:'poly',n:4}],['rektangel',{k:'rect',w:6,h:3}],['cirkel',{k:'circ'}],['femhörning',{k:'poly',n:5}],['sexhörning',{k:'poly',n:6}]];
        const [nm,f]=pick(R,opts); return choice(R,'Vad heter formen?', nm, shuf(R,opts.map(o=>o[0]).filter(x=>x!==nm)), {f}); }
      if(d<=3){ const s=ri(R,2,9); return num('Omkretsen av kvadraten?', 4*s, {f:{k:'rect',w:s,h:s,lab:1}, u:'cm'}); }
      if(d<=4){ const w=ri(R,3,12), h=ri(R,2,w-1); return num('Omkretsen av rektangeln?', 2*(w+h), {f:{k:'rect',w,h,lab:1}, u:'cm'}); }
      if(d<=5){ const w=ri(R,3,7), h=ri(R,2,5); return num('Hur många rutor stor är arean?', w*h, {f:{k:'grid',w,h}, u:'rutor'}); }
      if(d<=6){ const w=ri(R,3,12), h=ri(R,2,9); return num('Arean av rektangeln?', w*h, {f:{k:'rect',w,h,lab:1}, u:'cm²'}); }
      if(d<=7){ const t=pick(R,['rät','spetsig','trubbig']), deg=t==='rät'?90:t==='spetsig'?ri(R,25,70):ri(R,110,160);
        return choice(R,'Vilken sorts vinkel?', t==='rät'?'Rät vinkel':t==='spetsig'?'Spetsig vinkel':'Trubbig vinkel', ['Rät vinkel','Spetsig vinkel','Trubbig vinkel'], {f:{k:'ang',deg}}); }
      if(d<=8){ const [nm,f,ans,what]=pick(R,[['kub',{k:'box',l:3,w:3,h:3},6,'sidoytor'],['kub',{k:'box',l:3,w:3,h:3},8,'hörn'],['kub',{k:'box',l:3,w:3,h:3},12,'kanter'],['rätblock',{k:'box',l:5,w:2,h:3},6,'sidoytor'],['rätblock',{k:'box',l:5,w:2,h:3},12,'kanter'],['pyramid (fyrsidig)',{k:'pyr'},5,'hörn'],['pyramid (fyrsidig)',{k:'pyr'},5,'sidoytor']]);
        return num(`Hur många ${what} har en ${nm}?`, ans, {f}); }
      if(d<=9){ const w=ri(R,4,15), h=ri(R,2,w-1); return num(`Rektangelns omkrets är ${2*(w+h)} cm. Ena sidan är ${w} cm. Hur lång är den andra?`, h, {f:{k:'rect',w,h,lab:2}, u:'cm'}); }
      if(d<=10){ const b=ri(R,2,10)*2, h=ri(R,3,10); return num('Arean av triangeln?', b*h/2, {f:{k:'tri',b,h}, u:'cm²'}); }
      if(d<=11){ const W=ri(R,6,10), H=ri(R,6,10), w=ri(R,2,W-3), h=ri(R,2,H-3); return num('Arean av figuren?', W*H-(W-w)*(H-h), {f:{k:'L',W,H,w,h}, u:'cm²'}); }
      if(d<=12){ const a=ri(R,30,80), b=ri(R,30,150-a); return num('Hur stor är vinkeln som saknas?', 180-a-b, {f:{k:'tang',a,b}, u:'°'}); }
      if(d<=13){ const l=ri(R,2,8), w=ri(R,2,6), h=ri(R,2,6); return num('Volymen av rätblocket?', l*w*h, {f:{k:'box',l,w,h,lab:1}, u:'cm³'}); }
      if(d<=14){ const s=pick(R,[100,50,1000]), c=ri(R,2,9); return s===1000 ? num(`Skala 1:1000. ${c} cm på kartan är hur många meter i verkligheten?`, c*10, {u:'m'}) : num(`Skala 1:${s}. ${c} cm på ritningen är hur många meter i verkligheten?`, c*s/100, {u:'m'}); }
      if(R()<.5){ const b=ri(R,4,12), h=ri(R,3,9); return num('Arean av parallellogrammen?', b*h, {f:{k:'para',b,h}, u:'cm²'}); }
      const a=ri(R,40,140); return num('Vinklarna i en fyrhörning blir 360°. Hur stor är vinkeln som saknas?', 360-90-90-a, {f:{k:'quad',a}, u:'°'});
    },
    frac(R,d){
      const F = (k,n) => `${k}/${n}`;
      if(d<=1){ const n=pick(R,[2,3,4,5,6]), k=ri(R,1,n-1); return choice(R,'Hur stor del är färgad?', F(k,n), shuf(R,[F(k,n+1),F(n-k,n),F(k+1,n),F(k,n-1||2),F(1,n)].filter(x=>x!==F(k,n)&&!/\/1$|\/0$|^0/.test(x))), {f:{k:'pie',n,s:k}}); }
      if(d<=2){ const a=ri(R,2,20)*2; return num(`Hälften av ${a}?`, a/2); }
      if(d<=3){ const n=pick(R,[4,5,6,8]), k=ri(R,1,n-1); return choice(R,'Hur stor del är färgad?', F(k,n), [F(k,n+1),F(k+1,n),F(n-k,n),F(k,n*2)].filter(x=>x!==F(k,n)), {f:{k:'pie',n,s:k}}); }
      if(d<=4){ const n=pick(R,[3,4,5]), b=ri(R,2,10)*n; return num(`1/${n} av ${b}?`, b/n); }
      if(d<=5){ const n=pick(R,[3,4,5]), k=ri(R,2,n-1), b=ri(R,2,10)*n; return num(`${k}/${n} av ${b}?`, b/n*k); }
      if(d<=6){ const n=pick(R,[3,4,5,6,8]), a=ri(R,1,n-1); let b=ri(R,1,n-1); if(b===a) b=a===1?2:a-1; const big=Math.max(a,b), sm=Math.min(a,b);
        return choice(R,'Vilket bråk är störst?', F(big,n), [F(sm,n)], {f:{k:'pies',a:[[big,n],[sm,n]]}}); }
      if(d<=7){ const P=[['1/2','0,5'],['1/4','0,25'],['3/4','0,75'],['1/10','0,1'],['1/5','0,2'],['3/10','0,3'],['2/5','0,4'],['7/10','0,7'],['9/10','0,9'],['1/100','0,01'],['3/5','0,6']]; const [fr,dec]=pick(R,P), wr=shuf(R,P.filter(p=>p[0]!==fr));
        return R()<.6 ? choice(R,`${fr} skrivet som decimaltal?`, dec, wr.map(p=>p[1])) : choice(R,`${dec} skrivet som bråk?`, fr, wr.map(p=>p[0])); }
      if(d<=8){ const n=pick(R,[5,7,8,9]), a=ri(R,1,n-3), b=ri(R,1,n-a-1); return choice(R,`${F(a,n)} + ${F(b,n)} = ?`, F(a+b,n), [F(a+b,n*2),F(a+b+1,n),F(a*b,n),F(Math.abs(a+b-1)||2,n)]); }
      if(d<=9){ const p=pick(R,[50,10,25]), b=ri(R,2,20)*(p===25?4:p===10?10:2); return num(`${p} % av ${b}?`, b*p/100); }
      if(d<=10){ const p=pick(R,[20,30,40,75,5]), b=ri(R,1,10)*20; return num(`${p} % av ${b}?`, b*p/100); }
      if(d<=11){ const n=pick(R,[2,3,4,5]), k=ri(R,1,n-1), m=pick(R,[2,3,4]); return num(`${F(k,n)} = □/${n*m}`, k*m, {fill:1}); }
      if(d<=12){ const set=shuf(R,[['0,3',.3],['1/4',.25],['0,35',.35],['2/5',.4],['0,6',.6],['1/2',.5],['0,45',.45]]).slice(0,3); const mn=set.reduce((a,b)=>b[1]<a[1]?b:a);
        return choice(R,'Vilket tal är minst?', mn[0], set.filter(x=>x!==mn).map(x=>x[0])); }
      if(d<=13){ const n=pick(R,[4,5,6,8,10]), k=ri(R,1,n-1); return choice(R,`1 − ${F(k,n)} = ?`, F(n-k,n), [F(k,n),F(n-k+1,n),F(n-k,n*2),F(1,n-k||2)]); }
      if(d<=14){ const p=pick(R,[10,20,25,50]), b=ri(R,2,12)*100; return num(`En jacka kostar ${b} kr. Den sänks med ${p} %. Vad kostar den nu?`, b*(100-p)/100, {u:'kr'}); }
      const [q,a,w]=pick(R,[['1/2 + 1/4','3/4',['2/6','2/4','1/6']],['1/2 + 1/3','5/6',['2/5','2/6','1/6']],['1/2 av 1/2','1/4',['1','1/2','2/4']],['3/4 − 1/2','1/4',['2/2','1/2','2/4']],['1/3 + 1/6','1/2',['2/9','1/9','2/6']]]); return choice(R,`${q} = ?`, a, w);
    },
    time(R,d){
      const word = n => ['tolv','ett','två','tre','fyra','fem','sex','sju','åtta','nio','tio','elva','tolv'][((n%12)+12)%12];
      const say = (h,m) => { const H=word(h), N=word(h+1); return ({0:H, 5:'fem över '+H, 10:'tio över '+H, 15:'kvart över '+H, 20:'tjugo över '+H, 25:'fem i halv '+N, 30:'halv '+N, 35:'fem över halv '+N, 40:'tjugo i '+N, 45:'kvart i '+N, 50:'tio i '+N, 55:'fem i '+N})[m]; };
      const cap = s => s[0].toUpperCase()+s.slice(1);
      const clockQ = mins => { const h=ri(R,1,12), m=pick(R,mins); const ans=cap(say(h,m)); const wr=new Set(); let k=0; while(wr.size<3 && k++<40){ const h2=R()<.5?h:ri(R,1,12), m2=pick(R,mins.length>1?mins:[0,30]); const s=cap(say(h2,m2)); if(s!==ans) wr.add(s); }
        return choice(R,'Vad är klockan?', ans, [...wr], {f:{k:'clock',h,m}}); };
      const hm = t => `${String(Math.floor(t/60)%24).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;
      if(d<=1) return clockQ([0]);
      if(d<=2) return clockQ([0,30]);
      if(d<=3) return clockQ([0,15,30,45]);
      if(d<=4) return clockQ([5,10,20,25,35,40,50,55]);
      if(d<=5){ const h=ri(R,1,3), m=pick(R,[15,30,45,10,20]); return num(`Hur många minuter är ${h} timm${h>1?'ar':'e'} och ${m} minuter?`, h*60+m, {u:'min'}); }
      if(d<=6){ const t=ri(R,13,22)*60+pick(R,[0,15,30,45]); const h12=Math.floor(t/60)-12, m=t%60; return choice(R,`Det är ${t<17*60?'eftermiddag':'kväll'} och klockan är ${say(h12,m)}. Hur skrivs det digitalt?`, hm(t), [hm(t-12*60), hm(t+60), hm(t-30)]); }
      if(d<=7){ const a=ri(R,8,15)*60+pick(R,[0,10,15,20,30,40]), b=a+pick(R,[15,20,25,35,40,45,50]); return num(`Från ${hm(a)} till ${hm(b)}. Hur många minuter?`, b-a, {u:'min'}); }
      if(d<=8){ const m=ri(R,2,9); return R()<.5 ? num(`${m} minuter = ? sekunder`, m*60, {u:'s'}) : num(`${m*60} sekunder = ? minuter`, m, {u:'min'}); }
      if(d<=9){ const a=ri(R,7,20)*60+pick(R,[5,10,20,25,35,40,50]), l=pick(R,[15,20,25,30,35,40,45]); return choice(R,`Bussen går ${hm(a)}. Resan tar ${l} minuter. När är du framme?`, hm(a+l), [hm(a+l+10), hm(a+l-10), hm(a+l+60)]); }
      if(d<=10){ const w=ri(R,2,8); return R()<.5 ? num(`Hur många dagar är ${w} veckor?`, w*7, {u:'dagar'}) : num(`Hur många timmar är ${w} dygn?`, w*24, {u:'h'}); }
      if(d<=11){ const a=ri(R,7,12)*60+pick(R,[5,15,25,45,50]), b=a+ri(R,70,190); return num(`Från ${hm(a)} till ${hm(b)}. Hur många minuter?`, b-a, {u:'min'}); }
      if(d<=12){ const t=ri(R,13,22)*60+pick(R,[15,45,30,5,40]); const h12=Math.floor(t/60)-12, m=t%60; return choice(R,`${cap(say(h12,m))} på ${t<17*60?'eftermiddagen':'kvällen'} skrivs:`, hm(t), [hm(t-12*60), hm(t+30), hm(t-60)]); }
      if(d<=13){ const a=ri(R,14,19)*60+pick(R,[5,10,25,35,40,55]), l=ri(R,75,140); return choice(R,`Filmen börjar ${hm(a)} och är ${Math.floor(l/60)} tim ${l%60} min lång. När slutar den?`, hm(a+l), [hm(a+l+10), hm(a+l-20), hm(a+l+60)]); }
      if(d<=14){ const k=ri(R,0,2); if(k===0){ const dd=pick(R,[1.5,2.5,0.5,3,4,0.25]); return num(`Hur många timmar är ${sv(dd)} dygn?`, dd*24, {u:'h'}); }
        if(k===1){ const h=pick(R,[1.5,2.5,0.25,0.75,3.5,1.25]); return num(`Hur många minuter är ${sv(h)} timmar?`, h*60, {u:'min'}); }
        const m=pick(R,[90,150,45,135,210,75]); return num(`${m} minuter = ? timmar (decimaltal)`, m/60, {u:'h'}); }
      const km=ri(R,3,12)*pick(R,[1,2]), mn=pick(R,[15,20,30]); return num(`Du cyklar ${km} km på ${mn} minuter. Hur många km/h är det?`, km*60/mn, {u:'km/h'});
    },
    logic(R,d){
      const seq = (a,st,n=4) => Array.from({length:n},(_,i)=>a+st*i);
      const nm = pick(R,NAMES);
      if(d<=1){ const st=ri(R,1,2), a=ri(R,1,6), s=seq(a,st); return num(`${s.join(', ')}, ?`, a+st*4); }
      if(d<=2){ const st=ri(R,1,3), a=ri(R,14,24), s=seq(a,-st); return num(`${s.join(', ')}, ?`, a-st*4); }
      if(d<=3){ const st=pick(R,[5,10]), a=ri(R,1,6)*st, s=seq(a,st); return num(`${s.join(', ')}, ?`, a+st*4); }
      if(d<=4){ const a=ri(R,2,9), b=ri(R,3,9); return num(`□ + ${a} = ${a+b}`, b, {fill:1}); }
      if(d<=5){ const a=ri(R,2,9), b=ri(R,3,15); return num(`□ − ${a} = ${b}`, a+b, {fill:1}); }
      if(d<=6){ const a=ri(R,8,25), b=ri(R,5,15); return num(`${nm} har ${a} kulor och får ${b} till. Hur många har ${nm} nu?`, a+b); }
      if(d<=7){ const st=ri(R,3,9), a=ri(R,10,40), s=seq(a,st); return num(`${s.join(', ')}, ?`, a+st*4); }
      if(d<=8){ const a=ri(R,1,6), f=pick(R,[2,2,3]), s=[a,a*f,a*f*f,a*f*f*f]; return num(`${s.join(', ')}, ?`, a*f**4); }
      if(d<=9){ const a=ri(R,3,9), b=ri(R,3,10); return num(`□ · ${a} = ${a*b}`, b, {fill:1}); }
      if(d<=10){ const p=ri(R,3,8), q=ri(R,4,9), thing=pick(R,[['påsar','äpplen'],['askar','pennor'],['lådor','bollar'],['rader','stolar']]); return num(`${p} ${thing[0]} med ${q} ${thing[1]} i varje. Hur många ${thing[1]} totalt?`, p*q); }
      if(d<=11){ const a=ri(R,1,12), c=ri(R,1,3), s=[a,a+c,a+2*c+1,a+3*c+3,a+4*c+6]; return num(`${s.join(', ')}, ?`, a+5*c+10); }
      if(d<=12){ const pr=ri(R,12,25), n=ri(R,2,4), m=pick(R,[100,100,200]); return num(`${nm} har ${m} kr och köper ${n} glassar för ${pr} kr styck. Hur mycket pengar är kvar?`, m-n*pr, {u:'kr'}); }
      if(d<=13){ const k=ri(R,2,6), x=ri(R,2,9), c=ri(R,1,12); return num(`${k} · □ + ${c} = ${k*x+c}`, x, {fill:1}); }
      if(d<=14){ const a=ri(R,1,6); if(R()<.6){ const s=[a,a+1,a+2,a+3].map(x=>x*x); return num(`${s.join(', ')}, ?`, (a+4)*(a+4)); } const b=ri(R,50,90), st=ri(R,3,7), s=[b,b-st,b-2*st-1,b-3*st-3]; return num(`${s.join(', ')}, ?`, b-4*st-6); }
      const n=ri(R,21,38), p=pick(R,[4,5,6]); return num(`${n} elever ska åka bil. Varje bil har plats för ${p} elever. Hur många bilar behövs?`, Math.ceil(n/p), {u:'bilar'});
    },
    unit(R,d){
      const k = ri(R,2,9);
      const T = [
        ()=>{ const m=ri(R,1,9); return R()<.5 ? num(`${m} m = ? cm`, m*100, {u:'cm'}) : num(`${m} dm = ? cm`, m*10, {u:'cm'}); },
        ()=>num(`${k*100} cm = ? m`, k, {u:'m'}),
        ()=>num(`${k} kg = ? g`, k*1000, {u:'g'}),
        ()=>num(`${k} l = ? dl`, k*10, {u:'dl'}),
        ()=>num(`${k} cm = ? mm`, k*10, {u:'mm'}),
        ()=>num(`${k*1000} g = ? kg`, k, {u:'kg'}),
        ()=>num(`${k} km = ? m`, k*1000, {u:'m'}),
        ()=>num(`${k*10} dl = ? l`, k, {u:'l'}),
        ()=>{ const v=k+.5; return num(`${sv(v)} m = ? cm`, v*100, {u:'cm'}); },
        ()=>{ const v=k+.5; return num(`${sv(v)} kg = ? g`, v*1000, {u:'g'}); },
        ()=>{ const v=ri(R,11,49)*10; return num(`${v} cm = ? m`, v/100, {u:'m'}); },
        ()=>R()<.5 ? num(`${k} l = ? cl`, k*100, {u:'cl'}) : num(`${k} l = ? ml`, k*1000, {u:'ml'}),
        ()=>{ const v=pick(R,[.25,.5,.75,1.5,2.25]); return num(`${sv(v)} km = ? m`, v*1000, {u:'m'}); },
        ()=>{ const v=pick(R,[1,2,3,1.5,2.5,0.5]); return num(`${sv(v)} mil = ? km`, v*10, {u:'km'}); },
        ()=>R()<.5 ? num(`${k} m² = ? dm²`, k*100, {u:'dm²'}) : num(`${k} dm³ = ? liter`, k, {u:'l'})
      ];
      return T[Math.max(0,Math.min(14,d-1))]();
    }
  };
  const TOPIC_KEYS = TOPICS.map(t=>t[0]).filter(k=>k!=='mix');
  function genOne(tp, d, R){
    const k = tp==='mix' ? TOPIC_KEYS[Math.floor(R()*TOPIC_KEYS.length)] : tp;
    const q = G1[k](R, Math.max(1,Math.min(15,d)));
    q.tp = k; return q;
  }
  // tio uppgifter utan dubbletter; d varierar lite inom nivån, sista uppgiften är lite svårare
  const qkey = q => q.q+'|'+(q.f ? JSON.stringify(q.f) : q.a+'|'+(q.o?q.o.slice().sort().join(';'):''));
  function genSet(tp, d, seed){
    const R = rng(seed), out = [], seen = new Set();
    for(let i=0;i<QN;i++){
      let q, tries=0;
      do{
        let dd;
        if(tp==='daily') dd = 2+i+(i>5?1:0);
        else if(i===QN-1 && d<15) dd = d+1;                                   // sista uppgiften lite svårare
        else { const r=R(); dd = d - (r<.6 ? 0 : r<.82 ? 1 : 2) - (tries>6 ? Math.floor(tries/7) : 0); }
        q = genOne(tp==='daily'?'mix':tp, Math.max(1,Math.min(15,dd)), R);
      }while(seen.has(qkey(q)) && ++tries<40);
      seen.add(qkey(q)); out.push(q);
    }
    return out;
  }
  const norm = s => String(s==null?'':s).trim().replace(/\s+/g,'').replace(',', '.').replace(/^\+/,'');
  function check(q, v){
    if(q.t==='ch') return String(v)===q.a;
    const a = parseFloat(q.a), x = parseFloat(norm(v));
    return /^-?\d+(\.\d+)?$/.test(norm(v)) && Math.abs(a-x) < 1e-6;
  }

  /* ---------- framsteg ---------- */
  const prog = () => J('mf_prog', {});                        // {tp:{lvl:stjärnor}}
  const starsOf = (tp,l) => (prog()[tp]||{})[l]||0;
  const cleared = tp => Object.keys(prog()[tp]||{}).map(Number).filter(l=>starsOf(tp,l)>0);
  const topLevel = tp => Math.max(0, ...cleared(tp));
  const unlocked = (tp,l) => l===1 || l===6 || l===11 || starsOf(tp,l-1)>0 || starsOf(tp,l)>0;   // varje åldersgrupp går att börja på
  const totalStars = tp => Object.values(prog()[tp]||{}).reduce((a,b)=>a+b,0);
  const allStars = () => TOPICS.reduce((a,t)=>a+totalStars(t[0]),0);
  const starsFor = n => n>=10 ? 3 : n>=9 ? 2 : n>=PASS ? 1 : 0;

  /* ---------- dagens matte ---------- */
  const dLoad = d => J('mf_daily_'+d, null);
  function friendsDaily(d){ try{ return (CHAT.mdaily && CHAT.mdaily(d)) || []; }catch(e){ return []; } }
  function dailyLine(){ const d=dayKey(), s=dLoad(d), fr=friendsDaily(d);
    if(s) return `${s.n} av 10 rätt${fr.length?` · ${fr.length} kompis${fr.length>1?'ar':''} med`:''}`;
    return fr.length ? `${fr.length} kompis${fr.length>1?'ar':''} har räknat idag` : 'Tio nya uppgifter idag'; }

  /* ---------- spelmotor (KIND) ---------- */
  let pending = null;                // {lm:'lvl'|'daily', tp, lv} för nästa start
  const fmtT = ms => { const s=Math.max(0,Math.round(ms/1000)); return s<60 ? s+' s' : Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
  GINFO.matte = {name:'Mattefnatte', icon:'🧮', ai:'', max:4, desc:'Matte för 8–12 år · nivåer, dagens matte och duell', grad:'linear-gradient(135deg,#f59e0b,#ec4899 55%,#6366f1)'};
  KIND.matte = {
    init(){ const p = pending || {lm:'duel', tp:lsGet('mf_dtp')||'mix', lv:+(lsGet('mf_dlv')||6)}; pending=null; return {lm:p.lm, tp:p.tp, lv:p.lv}; },
    start(g){
      const n = g.names.length, d = dayKey();
      g.day = g.lm==='daily' ? d : null;
      if(!TP[g.tp] && g.lm!=='daily') g.tp='mix';
      if(!(g.lv>=1 && g.lv<=15)) g.lv=6;
      const seed = g.lm==='daily' ? hash('mattefnatte|'+d) : Math.floor(Math.random()*4294967295);
      g.qs = genSet(g.lm==='daily'?'daily':g.tp, g.lv, seed);
      g.pos = Array(n).fill(0); g.ans = Array.from({length:n},()=>[]); g.tq = Array(n).fill(now()); g.t0 = now(); g.cur = 0; g.out=[];
    },
    valid(g){
      if(g.started===false) return true;
      const n = g.names.length;
      return Array.isArray(g.qs) && g.qs.length===QN && g.qs.every(q=>q && typeof q.q==='string' && q.q.length<240 && typeof q.a==='string' && (q.t==='num'||(q.t==='ch'&&Array.isArray(q.o)&&q.o.length<=6)))
        && Array.isArray(g.pos) && g.pos.length===n && g.pos.every(p=>Number.isInteger(p)&&p>=0&&p<=QN)
        && Array.isArray(g.ans) && g.ans.length===n && g.ans.every((a,i)=>Array.isArray(a) && a.length===g.pos[i]);
    },
    waitingFor(g){ if(g.over) return null; const me = (typeof meSeat==='function') ? meSeat() : 0; const s = (me==null||me<0) ? 0 : me; return g.pos[s]<QN && !(g.out||[]).includes(s) ? s : null; },
    scoreOf(g,i){ const a=g.ans[i]||[]; const r=a.filter(x=>x.ok).length; return g.names.length>1 ? `${r} rätt · ${g.pos[i]}/${QN}` : ''; },
    noStats(g){ return g.names.length===1; },
    // används bara av testerna (inga datorspelare i Mattefnatte)
    aiSeat(g){ for(let i=0;i<g.names.length;i++) if(Array.isArray(g.ai) && g.ai[i] && g.pos[i]<QN && !(g.out||[]).includes(i)) return i; return null; },
    ai(g,s){ const q=g.qs[g.pos[s]]; return {type:'ans', i:g.pos[s], v: Math.random()<.75 ? q.a : (q.t==='ch' ? q.o[0] : '1')}; },
    apply(g, a, seat){
      if(a.type==='resign'){ if(g.over) return false;
        if(g.names.length===1){ g.over=true; g.winner=-2; g.last={t:now(),seat,type:'resign'}; return true; }
        g.out=g.out||[]; if(!g.out.includes(seat)) g.out.push(seat); g.last={t:now(),seat,type:'resign'}; finishIfDone(g); return true; }
      if(a.type!=='ans' || g.over || !Number.isInteger(seat) || seat<0 || seat>=g.names.length) return false;
      if((g.out||[]).includes(seat)) return false;
      const i = g.pos[seat]; if(i>=QN) return false;
      if(Number.isInteger(a.i) && a.i!==i) return false;                 // dubbeltryck på samma uppgift
      const v = String(a.v==null?'':a.v).slice(0,14); if(!v.trim()) return false;
      const q = g.qs[i], ok = check(q, v), t = now(), ms = Math.max(0, Math.min(600000, t - (g.tq[seat]||t)));
      g.ans[seat].push({v, ok, ms}); g.pos[seat]=i+1; g.tq[seat]=t;
      g.last = {t, seat, type:'ans', i, ok, a:q.a};
      finishIfDone(g);
      return true;
    },
    effects(prev, d){
      if(!d.last || (prev.last && prev.last.t===d.last.t && prev.last.seat===d.last.seat)) return;
      const me = meSeat();
      if(d.last.type==='ans' && d.last.seat===me){
        if(d.last.ok){ const streak = runOf(d.ans[me]); sfx.bubble(); tone(660+Math.min(streak,8)*60,.09,'triangle',.07); if(streak>=3 && streak%3===0){ tone(1047,.12,'sine',.06,.08); sparkles(10); } }
        else { sfx.unbubble(); buzz(25); }
      }
      if(d.over && !prev.over) onOver(d);
    },
    overFx(d){
      if(d.names.length>1){ const me=meSeat(); if(d.winner===me){ celebrate('Du vann! 🏆'); sfx.win(); sparkles(50); } else if(d.winner===-1){ sfx.pick(); sparkles(16); } else { tone(392,.3,'triangle',.1); tone(330,.4,'triangle',.1,.25); } return; }
      const res=lastResult; if(!res) return;
      if(res.stars===3){ celebrate(d.lm==='daily'?'ALLA RÄTT! 🌟':'ALLA RÄTT! ⭐⭐⭐'); sparkles(60); [523,659,784,1047].forEach((f,i)=>tone(f,.2,'triangle',.08,.05+i*.09)); }
      else if(res.stars>0){ sparkles(30); sfx.win(); }
      else { tone(330,.18,'sine',.06); tone(262,.25,'sine',.06,.16); }
    },
    html(){ return playHTML(G); },
    mounted(){ mounted(); }
  };
  function finishIfDone(g){
    const n=g.names.length, live=[...Array(n).keys()].filter(i=>!(g.out||[]).includes(i));
    if(!live.every(i=>g.pos[i]>=QN)) return;
    g.over = true;
    const sc = i => ({r:g.ans[i].filter(x=>x.ok).length, ms:g.ans[i].reduce((a,b)=>a+b.ms,0)});
    if(n===1){ g.winner = (g.out||[]).includes(0) ? -2 : 0; g.res = sc(0); return; }
    if(!live.length){ g.winner=-1; return; }
    const best = live.slice().sort((a,b)=>{ const A=sc(a), B=sc(b); return (B.r-A.r)||(A.ms-B.ms); });
    const A=sc(best[0]), B=best[1]!=null?sc(best[1]):null;
    g.winner = (B && A.r===B.r && A.ms===B.ms) ? -1 : best[0];
  }
  const runOf = a => { let k=0; for(let i=a.length-1;i>=0&&a[i].ok;i--) k++; return k; };

  /* resultat: stjärnor, bubbelpoäng, dagens matte */
  let lastResult = null;
  function onOver(d){
    lastResult = null;
    if(d.names.length!==1 || d.winner===-2) return;
    const r = d.ans[0].filter(x=>x.ok).length, ms = d.ans[0].reduce((a,b)=>a+b.ms,0);
    const res = {r, ms, stars:starsFor(r), pts:0, newBest:false, first:false};
    if(d.lm==='lvl'){
      const P = prog(), T = P[d.tp] = P[d.tp]||{}, before = T[d.lv]||0;
      res.first = before===0 && res.stars>0;
      if(res.stars>before) T[d.lv]=res.stars;
      S('mf_prog', P);
      const B = J('mf_best',{}), k=d.tp+':'+d.lv; if(res.stars>0 && (!B[k] || ms<B[k])){ res.newBest = !!B[k]; B[k]=ms; S('mf_best',B); }
      if(res.stars>0){ res.pts=10; if(typeof awardPops==='function') awardPops(10, `Nivå ${d.lv} klarad! +10 🫧`); }
    } else if(d.lm==='daily'){
      if(!dLoad(d.day)){ S('mf_daily_'+d.day, {n:r, ms}); try{ CHAT.share('mdaily', {day:d.day, n:r, ms}); }catch(e){}
        if(r>=PASS){ res.pts=10; if(typeof awardPops==='function') awardPops(10, 'Dagens matte klar! +10 🫧'); } }
    }
    lastResult = res;
  }

  /* ---------- figurer (SVG) ---------- */
  function fig(f, col){
    if(!f) return '';
    const W=220, H=150, st='stroke="#fff" stroke-width="3" stroke-linejoin="round"', fill=`fill="${col}" fill-opacity=".55"`;
    const lab = (x,y,t,a='middle') => `<text x="${x}" y="${y}" text-anchor="${a}" class="mfx-fl">${t}</text>`;
    let b='';
    if(f.k==='poly'){ const n=f.n, r=60, pts=[...Array(n)].map((_,i)=>{ const a=-Math.PI/2+i*2*Math.PI/n + (n===4?Math.PI/4:0); return `${(110+r*Math.cos(a)).toFixed(1)},${(78+r*Math.sin(a)).toFixed(1)}`; }).join(' ');
      b=`<polygon points="${pts}" ${fill} ${st}/>`; }
    else if(f.k==='circ') b=`<circle cx="110" cy="75" r="58" ${fill} ${st}/>`;
    else if(f.k==='rect'){ const s=Math.min(170/f.w, 110/f.h), w=f.w*s, h=f.h*s, x=(W-w)/2, y=(H-h)/2-4;
      b=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" ${fill} ${st}/>`;
      if(f.lab===1) b+=lab(x+w/2,y+h+17,f.w+' cm')+lab(x+w+8,y+h/2+5,f.h+' cm','start');
      if(f.lab===2) b+=lab(x+w/2,y+h+17,f.w+' cm')+lab(x+w+8,y+h/2+5,'?','start'); }
    else if(f.k==='grid'){ const s=Math.min(180/f.w, 120/f.h), x=(W-f.w*s)/2, y=(H-f.h*s)/2; for(let i=0;i<f.w;i++) for(let j=0;j<f.h;j++) b+=`<rect x="${x+i*s+1.5}" y="${y+j*s+1.5}" width="${s-3}" height="${s-3}" rx="3" fill="${col}" fill-opacity="${.45+((i+j)%2)*.2}" stroke="#fff" stroke-width="1.5"/>`; }
    else if(f.k==='ang'){ const a=f.deg*Math.PI/180, L=110, ox=55, oy=120, ex=ox+L*Math.cos(-a), ey=oy+L*Math.sin(-a), r=28;
      b=`<path d="M${ox+L} ${oy}L${ox} ${oy}L${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" ${st} stroke-linecap="round"/>`+
        (f.deg===90 ? `<path d="M${ox+20} ${oy}V${oy-20}H${ox}" fill="none" stroke="${col}" stroke-width="3"/>` : `<path d="M${ox+r} ${oy}A${r} ${r} 0 0 0 ${(ox+r*Math.cos(-a)).toFixed(1)} ${(oy+r*Math.sin(-a)).toFixed(1)}" fill="none" stroke="${col}" stroke-width="4"/>`); }
    else if(f.k==='tri'){ const s=Math.min(160/f.b, 110/f.h), bw=f.b*s, hh=f.h*s, x=(W-bw)/2, y=H-22, px=x+bw*.35;
      b=`<polygon points="${x},${y} ${x+bw},${y} ${px},${y-hh}" ${fill} ${st}/><path d="M${px} ${y}V${y-hh}" stroke="#fff" stroke-width="2" stroke-dasharray="5 4"/>`+lab(x+bw/2,y+17,f.b+' cm')+lab(px+6,y-hh/2,f.h+' cm','start'); }
    else if(f.k==='L'){ const s=Math.min(170/f.W, 115/f.H), x=(W-f.W*s)/2, y=8, w=f.w*s, h=f.h*s, WW=f.W*s, HH=f.H*s;
      b=`<path d="M${x} ${y}H${x+w}V${y+HH-h}H${x+WW}V${y+HH}H${x}Z" ${fill} ${st}/>`+lab(x+WW/2,y+HH+17,f.W+' cm')+lab(x-6,y+HH/2,f.H+' cm','end')+lab(x+w/2,y+18,f.w+' cm')+lab(x+WW+4,y+HH-h/2+5,f.h+' cm','start'); }
    else if(f.k==='tang'){ const x0=25,y0=125, x1=195, A=f.a*Math.PI/180, B=f.b*Math.PI/180, base=x1-x0, t=base*Math.sin(B)/Math.sin(A+B), px=x0+t*Math.cos(A), py=y0-t*Math.sin(A);
      b=`<polygon points="${x0},${y0} ${x1},${y0} ${px.toFixed(1)},${py.toFixed(1)}" ${fill} ${st}/>`+lab(x0+30,y0-8,f.a+'°','start')+lab(x1-30,y0-8,f.b+'°','end')+lab(px,py+26,'?'); }
    else if(f.k==='box'||f.k==='pyr'){ const iso=(x,y,z)=>[110+(x-z)*0.87*14, 120-y*14+(x+z)*0.5*14-60];
      if(f.k==='pyr'){ const p=[[-2,0,-2],[2,0,-2],[2,0,2],[-2,0,2]].map(v=>iso(...v)), top=iso(0,4.5,0); const P=a=>a.map(v=>v.map(n=>n.toFixed(1)).join(',')).join(' ');
        b=`<polygon points="${P([p[0],p[1],top])}" fill="${col}" fill-opacity=".35" ${st}/><polygon points="${P([p[1],p[2],top])}" fill="${col}" fill-opacity=".6" ${st}/><polygon points="${P([p[2],p[3],top])}" fill="${col}" fill-opacity=".8" ${st}/>`; }
      else { const L=f.l, Wd=f.w, Hh=f.h, sc=Math.min(1, 7/Math.max(L,Wd,Hh)); const q=(x,y,z)=>iso(x*sc-L*sc/2, y*sc, z*sc-Wd*sc/2); const P=a=>a.map(v=>q(...v).map(n=>n.toFixed(1)).join(',')).join(' ');
        b=`<polygon points="${P([[0,Hh,0],[L,Hh,0],[L,Hh,Wd],[0,Hh,Wd]])}" fill="${col}" fill-opacity=".85" ${st}/><polygon points="${P([[0,0,Wd],[L,0,Wd],[L,Hh,Wd],[0,Hh,Wd]])}" fill="${col}" fill-opacity=".55" ${st}/><polygon points="${P([[L,0,0],[L,0,Wd],[L,Hh,Wd],[L,Hh,0]])}" fill="${col}" fill-opacity=".35" ${st}/>`;
        if(f.lab){ const a=q(L/2,0,Wd), c=q(L,0,Wd/2), e=q(L,Hh/2,0); b+=lab(a[0]-6,a[1]+18,L+' cm','end')+lab(c[0]+10,c[1]+14,Wd+' cm','start')+lab(e[0]+10,e[1],Hh+' cm','start'); } } }
    else if(f.k==='pie'||f.k==='pies'){ const one=(cx,cy,r,n,s)=>{ let o=''; for(let i=0;i<n;i++){ const a0=-Math.PI/2+i*2*Math.PI/n, a1=a0+2*Math.PI/n; o+=`<path d="M${cx} ${cy}L${(cx+r*Math.cos(a0)).toFixed(1)} ${(cy+r*Math.sin(a0)).toFixed(1)}A${r} ${r} 0 0 1 ${(cx+r*Math.cos(a1)).toFixed(1)} ${(cy+r*Math.sin(a1)).toFixed(1)}Z" fill="${i<s?col:'#fff'}" fill-opacity="${i<s?.95:.12}" stroke="#fff" stroke-width="2.5"/>`; } return o; };
      if(f.k==='pie') b=one(110,75,62,f.n,f.s); else b=one(60,70,48,f.a[0][1],f.a[0][0])+one(160,70,48,f.a[1][1],f.a[1][0])+lab(60,138,f.a[0][0]+'/'+f.a[0][1])+lab(160,138,f.a[1][0]+'/'+f.a[1][1]); }
    else if(f.k==='clock'){ const cx=110, cy=75, r=64, ma=(f.m/60)*2*Math.PI-Math.PI/2, ha=((f.h%12)+f.m/60)/12*2*Math.PI-Math.PI/2;
      b=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fffdf5" stroke="${col}" stroke-width="6"/>`;
      for(let i=0;i<60;i++){ const a=i/60*2*Math.PI, big=i%5===0, r1=big?r-11:r-6; b+=`<path d="M${(cx+(r-3)*Math.cos(a)).toFixed(1)} ${(cy+(r-3)*Math.sin(a)).toFixed(1)}L${(cx+r1*Math.cos(a)).toFixed(1)} ${(cy+r1*Math.sin(a)).toFixed(1)}" stroke="#334155" stroke-width="${big?2.6:1}"/>`; }
      for(let i=1;i<=12;i++){ const a=i/12*2*Math.PI-Math.PI/2; b+=`<text x="${(cx+(r-21)*Math.cos(a)).toFixed(1)}" y="${(cy+(r-21)*Math.sin(a)+5).toFixed(1)}" text-anchor="middle" class="mfx-cn">${i}</text>`; }
      b+=`<path d="M${cx} ${cy}L${(cx+34*Math.cos(ha)).toFixed(1)} ${(cy+34*Math.sin(ha)).toFixed(1)}" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/><path d="M${cx} ${cy}L${(cx+52*Math.cos(ma)).toFixed(1)} ${(cy+52*Math.sin(ma)).toFixed(1)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="#1e293b"/>`; }
    else if(f.k==='para'){ const s=Math.min(130/f.b, 105/f.h), bw=f.b*s, hh=f.h*s, off=34, x=(W-bw-off)/2, y=H-24;
      b=`<polygon points="${x},${y} ${x+bw},${y} ${x+bw+off},${y-hh} ${x+off},${y-hh}" ${fill} ${st}/><path d="M${x+off} ${y}V${y-hh}" stroke="#fff" stroke-width="2" stroke-dasharray="5 4"/>`+lab(x+bw/2,y+17,f.b+' cm')+lab(x+off+6,y-hh/2+4,f.h+' cm','start'); }
    else if(f.k==='quad'){ b=`<polygon points="40,125 180,125 180,40 75,25" ${fill} ${st}/><path d="M168 125V113H180" fill="none" stroke="#fff" stroke-width="2"/><path d="M40 113H52V125" fill="none" stroke="#fff" stroke-width="2"/>`+lab(160,58,'?')+lab(84,48,f.a+'°','start'); }
    return `<svg class="mfx-fig" viewBox="0 0 ${W} ${H}" role="img">${b}</svg>`;
  }

  /* ---------- maskoten Fnatte (egen figur) ---------- */
  function mascot(mood='happy', col='#f59e0b'){
    const mouth = mood==='sad' ? 'M-7 9Q0 3 7 9' : mood==='wow' ? '' : 'M-8 5Q0 14 8 5';
    return `<svg class="mfx-mascot ${mood}" viewBox="-30 -36 60 70" aria-hidden="true">
      <path d="M0-26V-33" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/><path d="M-5-33H5M0-38V-28" stroke="#fde68a" stroke-width="3.4" stroke-linecap="round"/>
      <ellipse cx="0" cy="2" rx="25" ry="27" fill="${col}"/><ellipse cx="-7" cy="-11" rx="9" ry="6" fill="#fff" opacity=".25"/>
      <circle cx="-9" cy="-4" r="8" fill="#fff"/><circle cx="9" cy="-4" r="8" fill="#fff"/><circle cx="-8" cy="-3" r="3.6" fill="#1e1b4b"/><circle cx="10" cy="-3" r="3.6" fill="#1e1b4b"/><circle cx="-7" cy="-4.5" r="1.2" fill="#fff"/><circle cx="11" cy="-4.5" r="1.2" fill="#fff"/>
      <circle cx="-9" cy="-4" r="9.5" fill="none" stroke="#1e1b4b" stroke-width="2"/><circle cx="9" cy="-4" r="9.5" fill="none" stroke="#1e1b4b" stroke-width="2"/><path d="M-0.5-4H0.5" stroke="#1e1b4b" stroke-width="2"/>
      ${mouth?`<path d="${mouth}" fill="none" stroke="#1e1b4b" stroke-width="2.6" stroke-linecap="round"/>`:'<ellipse cx="0" cy="9" rx="4" ry="5" fill="#1e1b4b"/>'}
      <circle cx="-17" cy="8" r="3.5" fill="#fb7185" opacity=".6"/><circle cx="17" cy="8" r="3.5" fill="#fb7185" opacity=".6"/>
      <path d="M-24 12Q-31 4-27-4" stroke="${col}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M24 12Q31 4 27-4" stroke="${col}" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
  }

  /* ---------- spelvyn ---------- */
  let inp = '', inpKey = '', fbT = 0;
  const PRAISE = ['Snyggt!','Rätt!','Klockrent!','Bra räknat!','Toppen!','Ja!','Perfekt!','Fnattigt bra!'];
  const STREAK = {3:'🔥 3 i rad!',5:'🔥🔥 5 i rad!',7:'⚡ 7 i rad!',10:'🌟 Alla tio!'};
  function playHTML(g){
    const me = Math.max(0, meSeat()||0), T = TP[g.lm==='daily'?'mix':g.tp]||TP.mix, n=g.names.length;
    const title = g.lm==='daily' ? `📅 Dagens matte` : g.lm==='duel' ? `⚔️ Duell · ${T.i} ${T.n}` : `${T.i} ${T.n} · Nivå ${g.lv}`;
    const A = g.ans[me]||[], pos = g.pos[me]||0, done = pos>=QN || g.over;
    const dots = [...Array(QN)].map((_,i)=>`<i class="${i<A.length?(A[i].ok?'ok':'no'):i===pos&&!done?'now':''}"></i>`).join('');
    const right = A.filter(x=>x.ok).length;
    const duelBars = n>1 ? `<div class="mfx-duel">${g.names.map((nm,i)=>{ const r=(g.ans[i]||[]).filter(x=>x.ok).length; return `<div class="${i===me?'me':''} ${(g.out||[]).includes(i)?'out':''}"><span>${esc(nm)}${i===me?' (du)':''}</span><em style="--p:${(g.pos[i]||0)/QN*100}%"><b></b></em><small>${r} ✓</small></div>`; }).join('')}</div>` : '';
    const head = `<div class="mfx-top" style="--c:${T.c};--d:${T.d}"><div class="mfx-title">${title}</div><div class="mfx-dots">${dots}</div></div>${duelBars}`;
    if(done) return `<div class="mfx" style="--c:${T.c};--d:${T.d}">${head}${resultHTML(g, me, T)}</div>`;
    const q = g.qs[pos], key = (g.id||'')+':'+pos; if(key!==inpKey){ inpKey=key; inp=''; }
    const L = g.last && g.last.seat===me && g.last.type==='ans' ? g.last : null, fresh = L && now()-L.t < 1800;
    const streak = runOf(A);
    const fb = fresh ? (L.ok ? `<div class="mfx-fb ok">✅ ${STREAK[streak]||PRAISE[(L.t>>4)%PRAISE.length]}</div>` : `<div class="mfx-fb no">Svaret var <b>${esc(sv(L.a))}</b></div>`) : '';
    const mood = fresh ? (L.ok ? (streak>=3?'wow':'happy') : 'sad') : 'happy';
    const qt = esc(q.q).replace(/□/g,'<span class="mfx-box">□</span>').replace(/ \/ /g,' ÷ ');
    const isExpr = !/[a-zåäö]{3,}/i.test(q.q);
    const answer = q.t==='ch'
      ? `<div class="mfx-ch ${q.o.some(o=>o.length>14)?'long':''}">${q.o.map(o=>`<button data-mf="pick" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`
      : `<div class="mfx-in"><span class="${inp?'':'ph'}">${inp?esc(inp):'?'}</span>${q.u?`<small>${esc(q.u)}</small>`:''}</div>
         <div class="mfx-pad">${['7','8','9','4','5','6','1','2','3',',','0','⌫'].map(k=>`<button data-mf="k" data-v="${k}" class="${k==='⌫'?'del':k===','?'com':''}">${k}</button>`).join('')}</div>
         <button class="mfx-ok" data-mf="ok" ${inp?'':'disabled'}>Svara ✓</button>`;
    return `<div class="mfx" style="--c:${T.c};--d:${T.d}">${head}
      <div class="mfx-stage">${mascot(mood, T.c)}${fb}<div class="mfx-qn">Uppgift ${pos+1} av ${QN}${streak>=2?` · <b>🔥 ${streak}</b>`:''}${n===1?` · ${right} rätt`:''}</div>
      <div class="mfx-card ${isExpr?'expr':''} ${q.f?'hasfig':''}" style="--tc:${(TP[q.tp]||T).c};--td:${(TP[q.tp]||T).d}">${q.f?fig(q.f,(TP[q.tp]||T).c):''}<div class="mfx-q">${qt}${isExpr&&!q.fill&&!/\?/.test(q.q)?' = <span class="mfx-box">?</span>':''}</div></div>
      ${answer}</div><div class="ghint">${KIT.resignHTML()}</div></div>`;
  }
  function resultHTML(g, me, T){
    const A = g.ans[me]||[], r = A.filter(x=>x.ok).length, ms = A.reduce((a,b)=>a+b.ms,0), n=g.names.length;
    if(n>1){
      const waiting = !g.over;
      const rows = g.names.map((nm,i)=>({nm,i,r:(g.ans[i]||[]).filter(x=>x.ok).length, ms:(g.ans[i]||[]).reduce((a,b)=>a+b.ms,0), out:(g.out||[]).includes(i), pos:g.pos[i]}))
        .sort((a,b)=>(a.out-b.out)||(b.r-a.r)||(a.ms-b.ms));
      return `<div class="mfx-res">${mascot(g.over&&g.winner===me?'wow':'happy',T.c)}<h3>${waiting?'Väntar på de andra …':g.winner===me?'Du vann duellen! 🏆':g.winner===-1?'Oavgjort!':`${esc(g.names[g.winner]||'')} vann!`}</h3>
        <div class="mfx-lb">${rows.map((x,k)=>`<div class="${x.i===me?'me':''}"><span>${x.out?'🏳️':k===0&&g.over?'🏆':k+1+'.'}</span><b>${esc(x.nm)}</b><em>${x.r} rätt · ${fmtT(x.ms)}${x.pos<QN&&!x.out?' …':''}</em></div>`).join('')}</div>
        ${review(g,me)}${g.over?`<div class="cbtns"><button class="pri" data-act="rematch">🔁 Ny duell</button><button data-act="lobby">🏠 Lobby</button></div>`:''}</div>`;
    }
    const res = lastResult && g.over ? lastResult : {r, ms, stars:starsFor(r), pts:0};
    const st = [1,2,3].map(i=>`<i class="${i<=res.stars?'on':''}" style="--k:${i}">★</i>`).join('');
    const pass = res.stars>0;
    const head = g.lm==='daily'
      ? `<h3>${r>=PASS?'Dagens matte klar! 🎉':'Bra kämpat!'}</h3><p><b>${r} av ${QN}</b> rätt på ${fmtT(ms)}</p>`
      : `<h3>${res.stars===3?'Alla rätt!':pass?'Nivån klarad!':'Nästan!'}</h3><p><b>${r} av ${QN}</b> rätt på ${fmtT(ms)}${pass?'':` · ${PASS} rätt behövs`}</p>`;
    const daily = g.lm==='daily' ? dailyBoard(g.day) : '';
    const next = g.lm==='lvl' && pass && g.lv<LEVELS ? `<button class="pri" data-mf="go" data-tp="${g.tp}" data-lv="${g.lv+1}">Nästa nivå ▶</button>` : '';
    return `<div class="mfx-res">${mascot(res.stars===3?'wow':pass?'happy':'sad',T.c)}<div class="mfx-stars">${st}</div>${head}
      ${res.pts?`<div class="mfx-pts">+${res.pts} 🫧 bubbelpoäng</div>`:''}${res.newBest?'<div class="mfx-pts best">⏱️ Nytt rekord på nivån!</div>':''}
      ${daily}${review(g,me)}
      <div class="cbtns">${next}${g.lm==='lvl'?`<button ${next?'':'class="pri"'} data-mf="go" data-tp="${g.tp}" data-lv="${g.lv}">🔁 Igen</button>`:''}<button data-mf="map">🗺️ Banan</button><button data-act="lobby">🏠 Lobby</button></div></div>`;
  }
  function review(g, me){
    const A = g.ans[me]||[]; if(!A.length) return '';
    return `<details class="mfx-rev"><summary>Se dina svar</summary>${A.map((x,i)=>{ const q=g.qs[i]; return `<div class="${x.ok?'ok':'no'}"><span>${x.ok?'✅':'❌'}</span><b>${esc(q.q).replace(/ \/ /g,' ÷ ')}</b><em>${x.ok?esc(sv(x.v)):`${esc(sv(x.v))} → <u>${esc(sv(q.a))}</u>`}${q.u&&q.t==='num'?' '+esc(q.u):''}</em></div>`; }).join('')}</details>`;
  }
  function dailyBoard(d){
    const s = dLoad(d), fr = friendsDaily(d).concat(s?[{name:'Du', emoji:'⭐', n:s.n, ms:s.ms, me:true}]:[]).sort((a,b)=>(b.n-a.n)||(a.ms-b.ms));
    if(!fr.length) return '';
    return `<div class="mfx-lb"><div class="mfx-lbh">🏆 Dagens topplista bland kompisar</div>${fr.map((r,i)=>`<div class="${r.me?'me':''}"><span>${i+1}.</span><b>${esc(r.emoji||'')} ${esc(r.name)}</b><em>${r.n} rätt · ${fmtT(r.ms)}</em></div>`).join('')}</div>`;
  }
  let tick = 0;
  function mounted(){
    clearTimeout(tick);
    if(!G || G.kind!=='matte' || G.over) return;
    const L=G.last; if(L && L.seat===meSeat() && L.type==='ans'){ const left=1800-(now()-L.t); if(left>0) tick=setTimeout(()=>{ const el=document.querySelector('.mfx-fb'); if(el) el.classList.add('gone'); }, left); }
  }

  /* ---------- inmatning ---------- */
  function submit(v){ if(!G||G.kind!=='matte'||G.over) return; const me=Math.max(0,meSeat()||0); const i=G.pos[me]; if(i>=QN) return; doAct({type:'ans', i, v, seat:me}); inp=''; }
  function typeKey(k){
    if(k==='⌫'){ inp=inp.slice(0,-1); }
    else if(k===','){ if(!inp.includes(',') && inp.length<10) inp=(inp||'0')+','; }
    else if(/^\d$/.test(k) && inp.replace(',','').length<9){ inp = (inp==='0' ? '' : inp) + k; }
    const el=document.querySelector('.mfx-in span'); if(el){ el.textContent=inp||'?'; el.classList.toggle('ph',!inp); }
    const ok=document.querySelector('.mfx-ok'); if(ok) ok.disabled=!inp;
    buzz(5);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mf]'); if(!b) return; const a = b.dataset.mf;
    if(a==='k'){ typeKey(b.dataset.v); return; }
    if(a==='ok'){ if(inp) submit(inp); return; }
    if(a==='pick'){ b.classList.add('chosen'); submit(b.dataset.v); return; }
    if(a==='tp'){ lsSet('mf_tp', b.dataset.tp); menu(); sfx.bubble(); return; }
    if(a==='go'){ const tp=b.dataset.tp, lv=+b.dataset.lv; if(!unlocked(tp,lv)){ toast('Klara nivån innan först 🔒'); buzz(20); return; } startLevel(tp, lv); return; }
    if(a==='daily'){ if(dLoad(dayKey())){ closeModal(); toast('Du har redan räknat dagens matte – ny imorgon 📅'); return; } pending={lm:'daily', tp:'mix', lv:6}; go(); return; }
    if(a==='map'){ showGameMenu('matte'); return; }
    if(a==='duel'){ document.getElementById('mfDuel')?.classList.toggle('open'); return; }
    if(a==='dlv'){ lsSet('mf_dlv', b.dataset.lv); document.querySelectorAll('[data-mf="dlv"]').forEach(x=>x.classList.toggle('sel', x===b)); sfx.bubble(); return; }
    if(a==='host'){ const n=(document.getElementById('mfnm')?.value||'').trim(); if(!n){ toast('Skriv ditt namn 🐬'); return; } lsSet('ry_name', n); lsSet('mf_dtp', lsGet('mf_tp')||'mix'); unlockAudio(); closeModal(); pending=null; hostGame(n,'free','matte'); return; }
  });
  document.addEventListener('keydown', e => {
    if(!G || G.kind!=='matte' || view!=='game' || G.over) return; if(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const me=Math.max(0,meSeat()||0), q=G.qs[G.pos[me]]; if(!q) return;
    if(q.t==='ch'){ const n=+e.key; if(n>=1 && n<=q.o.length){ submit(q.o[n-1]); e.preventDefault(); } return; }
    if(/^\d$/.test(e.key)) { typeKey(e.key); e.preventDefault(); }
    else if(e.key===','||e.key==='.') { typeKey(','); e.preventDefault(); }
    else if(e.key==='Backspace') { typeKey('⌫'); e.preventDefault(); }
    else if(e.key==='Enter' && inp) { submit(inp); e.preventDefault(); e.stopPropagation(); }
  }, true);
  function go(){ const n=(lsGet('ry_name')||'Du'); unlockAudio(); lastResult=null; inp=''; KIT.startSolo('matte', n); }
  function startLevel(tp, lv){ lsSet('mf_tp', tp); pending={lm:'lvl', tp, lv}; go(); }

  /* ---------- meny och nivåbana ---------- */
  function menu(){
    const tp = TP[lsGet('mf_tp')] ? lsGet('mf_tp') : 'mix', T = TP[tp];
    const chips = TOPICS.map(([k,n,i,c])=>`<button class="mfx-chip ${k===tp?'sel':''}" data-mf="tp" data-tp="${k}" style="--c:${c}"><span>${i}</span><b>${n}</b><small>${totalStars(k)}/${LEVELS*3} ★</small></button>`).join('');
    // nivåbanan: slingrande stig med 15 stopp
    const pts = [...Array(LEVELS)].map((_,i)=>{ const row=Math.floor(i/3), col=i%3, x=row%2 ? 260-col*100 : 60+col*100; return [x, 46+row*78]; });
    const path = pts.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
    const reached = topLevel(tp);
    const nodes = pts.map(([x,y],i)=>{ const l=i+1, s=starsOf(tp,l), un=unlocked(tp,l), cur=un && !s && (l===reached+1 || (!reached && l===1));
      return `<button class="mfx-node ${s?'done':''} ${un?'':'lock'} ${cur?'cur':''}" style="left:${x/320*100}%;top:${y}px" data-mf="go" data-tp="${tp}" data-lv="${l}" aria-label="Nivå ${l}">
        <b>${un?l:'🔒'}</b><span class="mfx-ns">${[1,2,3].map(k=>`<i class="${k<=s?'on':''}">★</i>`).join('')}</span></button>`; }).join('');
    const ages = [[1,'8–9 år'],[6,'10 år'],[11,'11–12 år']].map(([l,t])=>{ const [x,y]=pts[l-1]; return `<div class="mfx-age" style="top:${y-34}px;${x<160?'left:2%':'right:2%'}">${t}</div>`; }).join('');
    const dd = dLoad(dayKey());
    const dlv = +(lsGet('mf_dlv')||6);
    openModal(`<div class="mfx-menu" style="--c:${T.c};--d:${T.d}">
      <div class="mfx-hero">${mascot('happy','#f59e0b')}<div><h3>Mattefnatte</h3><small>⭐ ${allStars()} stjärnor · klarad nivå = +10 🫧</small></div></div>
      <button class="mfx-daily ${dd?'done':''}" data-mf="daily"><span>📅</span><b>Dagens matte</b><small>${dd?`✅ ${dd.n} av 10 rätt · ny imorgon`:esc(dailyLine())}</small></button>
      <div class="mfx-chips">${chips}</div>
      ${(()=>{ const nx=Math.min(LEVELS, topLevel(tp)+1), done=starsOf(tp,nx)>0; return `<button class="mfx-cont" data-mf="go" data-tp="${tp}" data-lv="${nx}">▶ ${topLevel(tp)?(done?'Spela nivå':'Fortsätt på nivå'):'Börja på nivå'} ${nx}</button>`; })()}
      <div class="mfx-map" style="height:${46+Math.ceil(LEVELS/3)*78-20}px"><svg viewBox="0 0 320 ${46+Math.ceil(LEVELS/3)*78-20}" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="var(--c)" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/></svg>${ages}${nodes}</div>
      <div class="setnote" style="text-align:center">10 uppgifter per nivå · 8 rätt ★ · 9 rätt ★★ · alla rätt ★★★<br>Varje åldersgrupp kan påbörjas direkt.</div>
      <button class="mfx-duelbtn" data-mf="duel">⚔️ Duell online</button>
      <div class="mfx-duelbox" id="mfDuel"><div class="setnote">Samma tio uppgifter för alla, samtidigt. Flest rätt vinner – vid lika vinner den snabbaste. Ämne: <b>${T.i} ${T.n}</b></div>
        <label>Svårighet</label><div class="seg">${[[3,'🐣 8 år'],[8,'🙂 10 år'],[13,'🧠 12 år']].map(([l,t])=>`<button data-mf="dlv" data-lv="${l}" class="${Math.abs(dlv-l)<3?'sel':''}">${t}</button>`).join('')}</div>
        <label>Ditt namn</label><input id="mfnm" maxlength="14" value="${esc(lsGet('ry_name')||'')}" placeholder="Ditt namn">
        <div class="btns" style="flex-direction:column"><button class="pri" data-mf="host" style="background:linear-gradient(135deg,#f472b6,#a855f7)">🚀 Bjud in kompisar (2–4)</button></div></div>
      <div class="btns"><button data-act="close">Stäng</button></div></div>`, 'mfmenu');
    setTimeout(()=>{ const c=document.querySelector('.mfx-chip.sel'); if(c&&c.scrollIntoView) c.scrollIntoView({block:'nearest',inline:'center'}); const n=document.querySelector('.mfx-node.cur'); if(n&&n.scrollIntoView) n.scrollIntoView({block:'center'}); }, 30);
  }
  GINFO.matte.menu = menu;
  document.addEventListener('click', e => { if(e.target.closest('[data-act="mfopen"]')) { showGameMenu('matte'); } });

  /* ---------- stil ---------- */
  const st = document.createElement('style'); st.textContent = `
.mfx{max-width:520px;margin:0 auto;padding:0 10px 16px;font-family:Fredoka,system-ui,sans-serif}
.mfx-top{display:flex;flex-direction:column;align-items:center;gap:6px;margin:4px 0 6px}
.mfx-title{font-weight:700;font-size:15px;padding:5px 14px;border-radius:99px;background:linear-gradient(135deg,var(--c),var(--d));box-shadow:0 2px 10px rgba(0,0,0,.3)}
.mfx-dots{display:flex;gap:5px}.mfx-dots i{width:20px;height:8px;border-radius:5px;background:rgba(255,255,255,.18);transition:.3s}
.mfx-dots i.ok{background:#22c55e;box-shadow:0 0 8px #22c55e}.mfx-dots i.no{background:#ef4444}.mfx-dots i.now{background:#fde68a;animation:mfpulse 1s infinite alternate}
@keyframes mfpulse{to{opacity:.45}}
.mfx-duel{display:flex;flex-direction:column;gap:4px;margin:2px auto 6px;max-width:420px}
.mfx-duel div{display:grid;grid-template-columns:96px 1fr 40px;align-items:center;gap:8px;font-size:13px}.mfx-duel div.me{font-weight:700}.mfx-duel div.out{opacity:.45}
.mfx-duel span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mfx-duel em{height:9px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}
.mfx-duel em b{display:block;height:100%;width:var(--p);background:linear-gradient(90deg,var(--c),#fde68a);transition:width .4s}
.mfx-stage{position:relative;display:flex;flex-direction:column;align-items:center}
.mfx-mascot{width:64px;height:74px;margin-bottom:-14px;z-index:2;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35));animation:mfbob 2.6s ease-in-out infinite}
.mfx-mascot.wow{animation:mfjump .6s ease}.mfx-mascot.sad{animation:mfshake .4s ease}
@keyframes mfbob{50%{transform:translateY(-4px)}}@keyframes mfjump{40%{transform:translateY(-14px) rotate(-6deg)}}@keyframes mfshake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.mfx-fb{position:absolute;top:8px;right:4%;padding:6px 12px;border-radius:14px;font-weight:700;font-size:14px;z-index:3;animation:mfpop .35s cubic-bezier(.3,1.6,.6,1);transition:opacity .4s}
.mfx-fb.ok{background:#16a34a;box-shadow:0 4px 14px rgba(22,163,74,.5)}.mfx-fb.no{background:#dc2626;box-shadow:0 4px 14px rgba(220,38,38,.5)}.mfx-fb.gone{opacity:0}
@keyframes mfpop{from{transform:scale(.4);opacity:0}}
.mfx-qn{font-size:13px;margin:2px 0 6px;z-index:1;padding:2px 10px;border-radius:99px;background:rgba(15,23,42,.55)}
.mfx-card{width:100%;border-radius:24px;padding:22px 16px 20px;background:radial-gradient(circle at 20% 0%,rgba(255,255,255,.22),transparent 55%),linear-gradient(160deg,var(--tc),var(--td));box-shadow:0 10px 30px rgba(0,0,0,.4),inset 0 0 0 2px rgba(255,255,255,.18);text-align:center;animation:mfin .35s ease}
@keyframes mfin{from{transform:translateY(10px) scale(.96)}}
.mfx-q{font-size:21px;font-weight:600;line-height:1.35;text-shadow:0 2px 3px rgba(0,0,0,.25)}
.mfx-card.expr .mfx-q{font-size:clamp(30px,10vw,46px);font-weight:700;letter-spacing:.02em}
.mfx-card.hasfig .mfx-q{font-size:19px}
.mfx-box{display:inline-grid;place-items:center;min-width:1.1em;padding:0 .15em;border-radius:.2em;background:rgba(255,255,255,.22);border:2px dashed rgba(255,255,255,.7)}
.mfx-fig{width:min(260px,80%);height:auto;display:block;margin:-4px auto 8px;overflow:visible}
.mfx-fl{fill:#fff;font:600 13px Fredoka,system-ui;paint-order:stroke;stroke:rgba(0,0,0,.45);stroke-width:3px}
.mfx-cn{fill:#1e293b;font:700 12px Fredoka,system-ui}
.mfx-in{margin:12px auto 8px;min-width:170px;max-width:80%;padding:8px 18px;border-radius:18px;background:rgba(255,255,255,.95);color:#1e1b4b;font-size:32px;font-weight:700;text-align:center;box-shadow:inset 0 2px 6px rgba(0,0,0,.2);display:flex;justify-content:center;align-items:baseline;gap:8px}
.mfx-in span.ph{opacity:.25}.mfx-in small{font-size:16px;opacity:.6}
.mfx-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;width:min(100%,330px)}
.mfx-pad button{height:54px;border-radius:16px;border:0;font:700 24px Fredoka,system-ui;color:#fff;background:linear-gradient(170deg,rgba(71,85,105,.92),rgba(30,41,59,.92));box-shadow:inset 0 1px 0 rgba(255,255,255,.18),inset 0 -3px 0 rgba(0,0,0,.3),0 2px 6px rgba(0,0,0,.3);touch-action:manipulation}
.mfx-pad button:active{transform:translateY(2px);box-shadow:inset 0 -1px 0 rgba(0,0,0,.25)}
.mfx-pad button.del{background:linear-gradient(170deg,#be123c,#881337)}.mfx-pad button.com{background:linear-gradient(170deg,rgba(51,65,85,.85),rgba(15,23,42,.85))}
.mfx-ok{margin-top:9px;width:min(100%,330px);height:56px;border:0;border-radius:18px;font:700 21px Fredoka,system-ui;color:#fff;background:linear-gradient(135deg,#22c55e,#15803d);box-shadow:0 6px 16px rgba(34,197,94,.4),inset 0 -3px 0 rgba(0,0,0,.2)}
.mfx-ok:disabled{background:linear-gradient(135deg,#334155,#1e293b);color:rgba(255,255,255,.45);box-shadow:none}
.mfx-ch{display:grid;grid-template-columns:1fr 1fr;gap:9px;width:100%;margin-top:14px}.mfx-ch.long{grid-template-columns:1fr}
.mfx-ch button{min-height:60px;padding:8px 10px;border-radius:18px;border:0;font:700 19px Fredoka,system-ui;color:#1e1b4b;background:linear-gradient(170deg,#fff,#e2e8f0);box-shadow:inset 0 -4px 0 rgba(0,0,0,.12),0 3px 8px rgba(0,0,0,.3)}
.mfx-ch button.chosen{transform:scale(.96);background:#fde68a}
.mfx-res{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding-top:6px}
.mfx-res .mfx-mascot{width:90px;height:104px;margin:0}
.mfx-res h3{margin:4px 0 0;font-size:24px}.mfx-res p{margin:2px 0}
.mfx-stars{display:flex;gap:8px;font-size:46px;line-height:1}.mfx-stars i{font-style:normal;color:rgba(255,255,255,.18);transform:scale(.6);animation:mfstar .5s cubic-bezier(.3,1.7,.6,1) forwards;animation-delay:calc(var(--k)*.25s)}
.mfx-stars i.on{color:#facc15;text-shadow:0 0 14px rgba(250,204,21,.8),0 3px 0 #a16207}
@keyframes mfstar{to{transform:scale(1)}}
.mfx-pts{margin:4px 0;padding:6px 14px;border-radius:99px;background:linear-gradient(135deg,#38bdf8,#a855f7);font-weight:700;animation:mfpop .5s .8s both cubic-bezier(.3,1.6,.6,1)}.mfx-pts.best{background:linear-gradient(135deg,#f59e0b,#ef4444)}
.mfx-rev{width:100%;max-width:440px;margin:8px 0;text-align:left}.mfx-rev summary{cursor:pointer;text-align:center;opacity:.85;padding:6px}
.mfx-rev div{display:grid;grid-template-columns:24px 1fr auto;gap:8px;padding:6px 8px;border-radius:10px;font-size:13.5px}.mfx-rev div:nth-child(odd){background:rgba(255,255,255,.05)}
.mfx-rev b{font-weight:500}.mfx-rev em{font-style:normal;font-weight:700}.mfx-rev u{text-decoration:none;color:#86efac}.mfx-rev .no em{color:#fca5a5}
.mfx-lb{width:100%;max-width:420px;margin:8px 0;border-radius:16px;background:rgba(255,255,255,.06);padding:6px}
.mfx-lbh{font-weight:700;padding:4px 6px 6px}.mfx-lb>div:not(.mfx-lbh){display:grid;grid-template-columns:30px 1fr auto;gap:8px;padding:6px 8px;border-radius:10px;text-align:left}
.mfx-lb .me{background:rgba(250,204,21,.16)}.mfx-lb em{font-style:normal;opacity:.85}
.mfx-menu h3{margin:0}
.mfx-hero{display:flex;align-items:center;gap:12px;margin-bottom:10px}.mfx-hero .mfx-mascot{width:62px;height:72px;margin:0}.mfx-hero small{opacity:.8}
.mfx-daily{width:100%;display:grid;grid-template-columns:40px 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;text-align:left;padding:10px 14px;border-radius:18px;border:0;color:#fff;font:inherit;background:linear-gradient(135deg,#f59e0b,#ec4899);box-shadow:0 6px 18px rgba(236,72,153,.35);margin-bottom:10px}
.mfx-daily span{grid-row:span 2;font-size:28px}.mfx-daily b{font-size:17px}.mfx-daily small{opacity:.9}.mfx-daily.done{background:linear-gradient(135deg,#475569,#334155);box-shadow:none}
.mfx-chips{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:none;margin:0 -4px}
.mfx-chip{flex:none;display:flex;flex-direction:column;align-items:center;gap:1px;width:92px;padding:8px 4px;border-radius:16px;border:2px solid transparent;background:rgba(255,255,255,.07);color:#fff;font:inherit}
.mfx-chip span{font-size:24px}.mfx-chip b{font-size:12.5px;line-height:1.15;text-align:center}.mfx-chip small{font-size:11px;opacity:.75}
.mfx-chip.sel{border-color:var(--c);background:rgba(255,255,255,.16);box-shadow:0 0 14px var(--c)}
.mfx-map{position:relative;margin:4px 0 8px;border-radius:20px;background:radial-gradient(circle at 30% 10%,rgba(255,255,255,.1),transparent 60%),rgba(0,0,0,.28)}
.mfx-map svg{position:absolute;inset:0;width:100%;height:100%}
.mfx-node{position:absolute;transform:translate(-50%,-50%);width:54px;height:54px;border-radius:50%;border:0;padding:0;color:#fff;font:700 20px Fredoka,system-ui;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),transparent 45%),linear-gradient(160deg,var(--c),var(--d));box-shadow:0 5px 0 var(--d),0 8px 14px rgba(0,0,0,.4)}
.mfx-node.lock{background:#475569;box-shadow:0 5px 0 #1e293b;opacity:.75;font-size:18px}
.mfx-node.cur{animation:mfcur 1.2s ease-in-out infinite;outline:3px solid #fde68a;outline-offset:3px}
@keyframes mfcur{50%{transform:translate(-50%,-56%)}}
.mfx-ns{position:absolute;left:50%;bottom:-17px;transform:translateX(-50%);display:flex;gap:1px;font-size:13px}.mfx-ns i{font-style:normal;color:rgba(255,255,255,.22)}.mfx-ns i.on{color:#facc15;text-shadow:0 1px 0 #92400e}
.mfx-age{position:absolute;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.12)}
.mfx-cont{width:100%;margin:0 0 8px;padding:13px;border:0;border-radius:16px;color:#fff;font:700 17px Fredoka,system-ui;background:linear-gradient(135deg,var(--c),var(--d));box-shadow:0 6px 16px rgba(0,0,0,.35),inset 0 -3px 0 rgba(0,0,0,.2)}
.mfx-duelbtn{width:100%;margin-top:6px;padding:12px;border-radius:16px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;font:600 16px Fredoka,system-ui}
.mfx-duelbox{display:none;padding:6px 2px}.mfx-duelbox.open{display:block}
@media (max-height:700px){.mfx-pad button{height:46px}.mfx-ok{height:48px}.mfx-card{padding:16px 12px}.mfx-mascot{width:52px;height:60px}}
`; document.head.appendChild(st);

  return { genSet, genOne, check, G1, TOPICS, dailyLine, dailyDone:()=>!!dLoad(dayKey()), menu, fig, _prog:prog };
})();

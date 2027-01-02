/* =====================================================================
   quickster.js – Quickster: musikspel med riktiga, utskrivna kort
   Spelläge: skanna QR-koden på ett kort och öppna låten i Spotify.
   Admin: teman, låtkort och utskrift av tvåsidiga kort och poletter.
   Använder inte Spotifys utvecklar-API: QR-koden är en vanlig låtlänk.
   Artist, titel och år kan hämtas från den öppna musikdatabasen MusicBrainz.
   ===================================================================== */
'use strict';
const QUICK = (()=>{
  const KEY='qk_themes', MAXT=40, MAXC=300;
  const COLORS={hav:['#0ea5e9','#1e3a8a'], rymd:['#8b5cf6','#312e81'], rosa:['#f472b6','#9d174d'], leopard:['#e3b064','#7c4a12'], skog:['#22c55e','#14532d'], rod:['#f87171','#991b1b']};
  const PCOL=[['#0ea5e9','🐬'],['#ec4899','💖'],['#d99a2b','🐆'],['#8b5cf6','🪐'],['#16a34a','🐢'],['#ef4444','🚀'],['#f97316','🦊'],['#475569','🌙']];
  const TOKENS=5, COLS=3, ROWS=5;
  let scr='home', tid=null, msg='', stream=null, timer=0, det=null, qrP=null, found=null, prt={flip:'long',players:4,what:'cards'};

  /* ---------- data ---------- */
  const str=(s,n)=>String(s==null?'':s).replace(/\s+/g,' ').trim().slice(0,n);
  const year=v=>{ const n=/^\d{4}$/.test(String(v).trim())?+v:0; return n>=1000 && n<=new Date().getFullYear()+1 ? n : 0; };
  const trackId=s=>{ const p=spParse(String(s||'')); return p && p.type==='track' && p.id.length===22 ? p.id : ''; };
  const link=id=>'https://open.spotify.com/track/'+id;
  const cleanCard=c=>({id:/^[A-Za-z0-9]{22}$/.test(c&&c.id)?c.id:'', t:str(c&&c.t,120), a:str(c&&c.a,120), y:year(c&&c.y)});
  function load(){ let l=null; try{ l=JSON.parse(lsGet(KEY)); }catch(e){}
    return (Array.isArray(l)?l:[]).slice(0,MAXT).map(t=>({id:str(t&&t.id,20), name:str(t&&t.name,40)||'Tema', col:COLORS[t&&t.col]?t.col:'hav', cards:(Array.isArray(t&&t.cards)?t.cards:[]).slice(0,MAXC).map(cleanCard)})); }
  let themes=null; const all=()=>themes||(themes=load());
  const save=()=>{ const v=JSON.stringify(all()); lsSet(KEY,v); if(lsGet(KEY)!==v) toast('Det gick inte att spara – lagringen kan vara full',4000); };
  const cur=()=>all().find(t=>t.id===tid)||null;
  const ready=c=>!!(c.id && c.t && c.a && c.y);
  // en rad per låt: titel, artist, år och länk, åtskilda av tabb, semikolon eller |. Bara en länk går också bra.
  function parseRows(txt){
    const out=[]; let bad=0;
    String(txt||'').split(/\r?\n/).forEach(row=>{
      if(!row.trim()) return;
      let id=''; const f=row.split(/[\t;|]/).map(s=>s.trim()).filter(x=>{ const k=trackId(x); if(k) id=id||k; return !k; });   // tomma fält behåller sin plats
      if(!id && !(f[0]&&f[1])){ bad++; return; }
      out.push(cleanCard({id, t:f[0], a:f[1], y:f.slice(2).find(x=>year(x))}));
    });
    return {cards:out, bad};
  }

  /* ---------- skärmar ---------- */
  const head=(title,back)=>`<div class="topbar"><button class="iconbtn" ${back?`data-qk="${back}"`:'data-act="lobby"'} aria-label="Tillbaka">‹</button><div class="tb-title">🎶 <b>${title}</b></div><button class="iconbtn" data-act="settings" aria-label="Inställningar">⚙️</button></div>`;
  function homeHTML(){ return head('Quickster')+`<div class="qk">
      <div class="qk-logo">QUICKSTER</div><p class="qk-lead">Skanna ett kort, lyssna på låten och gissa vilket år den kom.</p>
      <button class="bigbtn" data-qk="scan">📷 Skanna ett utskrivet kort</button>
      <button class="bigbtn" data-qk="digital" style="background:linear-gradient(135deg,#f472b6,#a855f7)">📱 Spela digitalt</button>
      <button class="bigbtn alt" data-qk="admin">🛠️ Skapa och skriv ut kort</button>
      <p class="setnote">Med utskrivna kort: 2–8 spelare. Håll baksidan med årtalet dold när du skannar. Låten öppnas i Spotify och du behöver vara inloggad där.</p></div>`; }
  function scanHTML(){ return head('Skanna kort','home')+`<div class="qk">${found
      ? `<div class="qk-found"><div class="qk-note">🎵</div><h2>Kortet är skannat</h2><p>Titeln kan synas i Spotify. Låt en person starta låten och hålla skärmen vänd bort från de andra.</p></div>
         <a class="bigbtn qk-play" data-qk="played" href="${link(found)}" target="_blank" rel="noopener noreferrer">▶️ Öppna låten i Spotify</a><button class="bigbtn alt" data-qk="scan">📷 Skanna nästa kort</button>`
      : `<div class="qk-scan"><video id="qkVid" playsinline muted></video><i></i></div><p id="qkMsg" class="setnote" role="status">${esc(msg||'Startar kameran…')}</p>`}</div>`; }
  function adminHTML(){ return head('Teman','home')+`<div class="qk"><div class="qk-row"><input id="qkName" maxlength="40" placeholder="Nytt tema, t.ex. Melodifestivalen" aria-label="Namn på nytt tema"><button class="qk-btn pri" data-qk="newtheme">Skapa</button></div>
      ${all().map(t=>{ const ok=t.cards.filter(ready).length; return `<button class="qk-theme" data-qk="open" data-id="${esc(t.id)}" style="--a:${COLORS[t.col][0]};--b:${COLORS[t.col][1]}"><b>${esc(t.name)}</b><span>${t.cards.length} kort${ok<t.cards.length?` · ${t.cards.length-ok} ej klara`:''}</span></button>`; }).join('')||'<p class="setnote">Inga teman än. Skapa ett, till exempel Rockabilly eller Låtar alla kan nynna till.</p>'}
      <button class="bigbtn alt" data-qk="print" data-w="tokens">🪙 Skriv ut poletter</button></div>`; }
  function rowHTML(c,i){ return `<div class="qk-card ${ready(c)?'':'todo'}" data-i="${i}">
      <input data-f="t" maxlength="120" value="${esc(c.t)}" placeholder="Titel" aria-label="Titel"><input data-f="a" maxlength="120" value="${esc(c.a)}" placeholder="Artist" aria-label="Artist">
      <input data-f="y" maxlength="4" inputmode="numeric" value="${c.y||''}" placeholder="År" aria-label="År"><input data-f="id" value="${c.id?esc(link(c.id)):''}" placeholder="Spotify-länk till låten" aria-label="Spotify-länk">
      <span class="qk-act"><a class="qk-btn" data-qk="find" href="https://open.spotify.com/search" target="_blank" rel="noopener noreferrer" aria-label="Sök låten i Spotify">🔍</a><button class="qk-btn" data-qk="del" data-i="${i}" aria-label="Ta bort låten">✕</button></span></div>`; }
  const countTxt=t=>{ const n=t.cards.filter(ready).length; return `${n} av ${t.cards.length} kort är klara att skriva ut`; };
  function themeHTML(){ const t=cur(); if(!t){ scr='admin'; return adminHTML(); }
    return head(esc(t.name),'admin')+`<div class="qk"><input id="qkTName" maxlength="40" value="${esc(t.name)}" aria-label="Temats namn">
      <div class="qk-cols">${Object.keys(COLORS).map(k=>`<button data-qk="col" data-v="${k}" class="${k===t.col?'sel':''}" style="background:linear-gradient(135deg,${COLORS[k]})" aria-label="Färg ${k}"></button>`).join('')}</div>
      <p class="setnote"><b id="qkCount">${countTxt(t)}</b></p>
      <button class="bigbtn" data-qk="print" data-w="cards">🖨️ Skriv ut kort</button>
      <button class="qk-btn" data-qk="fetch">🔎 Hämta titel, artist och år</button><p id="qkMb" class="setnote" role="status">Hämtas från MusicBrainz. Fyll i titel och artist för de låtar som inte känns igen, så hämtas årtalet.</p>
      <div id="qkCards">${t.cards.map(rowHTML).join('')}</div>
      <button class="qk-btn" data-qk="add">＋ Lägg till en låt</button>
      <details class="qk-imp"><summary>Klistra in många låtar</summary><p class="setnote">En låt per rad: <b>titel; artist; år; länk</b>. Det går också att klistra in rader från ett kalkylblad, eller bara låtlänkar. I Spotify på datorn kan du markera flera låtar i en spellista, kopiera dem och klistra in här. Fyll sedan i det som saknas.</p>
        <textarea id="qkTxt" rows="6" aria-label="Låtar att klistra in"></textarea><button class="qk-btn pri" data-qk="import">Lägg till låtarna</button></details>
      <button class="qk-btn danger" data-qk="deltheme">Ta bort temat</button></div>`; }
  function printHTML(){ const t=cur(), tok=prt.what==='tokens', seg=(k,v,l)=>`<button data-qk="opt" data-k="${k}" data-v="${v}" class="${String(prt[k])===String(v)?'sel':''}">${l}</button>`;
    return head(tok?'Skriv ut poletter':'Skriv ut kort',tok?'admin':'open')+`<div class="qk">
      ${tok?`<label>Antal spelare</label><div class="seg">${[2,3,4,5,6,7,8].map(n=>seg('players',n,n)).join('')}</div><p class="setnote">${TOKENS} poletter per spelare, 2,5 cm breda. Alla börjar med 3, resten är den gemensamma potten.</p>`
           :`<p>${t?countTxt(t):''}. De blir 5 × 5 cm, ${COLS*ROWS} per A4-ark.</p>`}
      <label>Hur vänder skrivaren pappret?</label><div class="seg">${seg('flip','long','Längs långsidan')}${seg('flip','short','Längs kortsidan')}</div>
      <p class="setnote">Välj <b>dubbelsidigt</b> och samma vändning i skrivarens ruta. Ställ in <b>A4</b> och <b>100 % skala</b>. Skriv gärna ut ett ark först och kontrollera att sidorna hamnar rätt.</p>
      <button class="bigbtn" data-qk="doprint">🖨️ Öppna utskriften</button></div>`; }
  // digitalt spel: vilka teman och hur många kort som krävs för vinst
  function pick(){ let p={}; try{ p=JSON.parse(lsGet('qk_pick'))||{}; }catch(e){} const ids=Array.isArray(p.ids)?p.ids:null, use=all().filter(t=>!ids||ids.includes(t.id)), seen={}, cards=[];
    use.forEach(t=>t.cards.filter(ready).forEach(c=>{ if(!seen[c.id]){ seen[c.id]=1; cards.push(c); } })); return {ids:use.map(t=>t.id), cards, goal:goalOf(p.goal)}; }
  const goalOf=v=>{ const n=Math.round(Number(v)); return n>=QUICK.digital.MINGOAL ? Math.min(n,QUICK.digital.MAXGOAL) : v===undefined||!Number.isFinite(n)||!n ? 10 : QUICK.digital.MINGOAL; };
  function digitalHTML(){ const p=pick(), D=QUICK.digital, n=p.cards.length, enough=n>=D.MINCARDS;
    return head('Spela digitalt','home')+`<div class="qk"><p>Alla får ett startkort. När det är din tur lyssnar du på låten och låser in kortet på rätt plats i din tidslinje. De andra kan satsa en polett på en annan plats. Har du fel och någon annan rätt, tar hen kortet. Kan du även artist och titel får du en extra polett.</p>
      <label for="qkNm">Ditt namn</label><input id="qkNm" maxlength="14" value="${esc(lsGet('ry_name')||'')}" placeholder="Ditt namn">
      <p class="qk-lab">Teman</p>${all().map(t=>`<button class="qk-theme ${p.ids.includes(t.id)?'':'off'}" data-qk="ptheme" data-id="${esc(t.id)}" aria-pressed="${p.ids.includes(t.id)}" style="--a:${COLORS[t.col][0]};--b:${COLORS[t.col][1]}"><b>${p.ids.includes(t.id)?'✓ ':''}${esc(t.name)}</b><span>${t.cards.filter(ready).length} klara kort</span></button>`).join('')}
      <label class="qk-lab" for="qkGoal">Så många kort krävs för att vinna</label><div class="qk-goal"><button class="qk-btn" data-qk="pgoal" data-d="-1" aria-label="Ett kort färre">−</button><input id="qkGoal" type="number" inputmode="numeric" min="${D.MINGOAL}" max="${D.MAXGOAL}" value="${p.goal}"><button class="qk-btn" data-qk="pgoal" data-d="1" aria-label="Ett kort till">＋</button></div>
      <p class="setnote">Välj mellan ${D.MINGOAL} och ${D.MAXGOAL}. Startkortet räknas. Tar korten slut vinner den som har flest.</p>
      ${enough?`<p class="setnote">${n} kort är med. Alla börjar med ${D.START} poletter.</p>`:`<p class="setnote"><b>Det behövs minst ${D.MINCARDS} klara kort, nu är det ${n}.</b></p><button class="bigbtn alt" data-qk="admin">🛠️ Skapa kort</button>`}
      <button class="bigbtn" data-qk="dhost" ${enough?'':'disabled'}>🚀 Bjud in kompisar (varsin enhet)</button><button class="bigbtn alt" data-qk="dhot" ${enough?'':'disabled'}>👥 Spela på samma enhet</button></div>`; }
  const html=()=>`<div id="qkRoot">${({home:homeHTML,scan:scanHTML,admin:adminHTML,theme:themeHTML,print:printHTML,digital:digitalHTML}[scr]||homeHTML)()}</div>`;
  function show(s){ job++; if(s!=='scan') stopCam(); scr=s; const app=document.getElementById('app'); app.innerHTML=html(); app.style.paddingBottom='40px'; window.scrollTo(0,0); }

  /* ---------- uppgifter från MusicBrainz ----------
     Högst ett anrop i sekunden (deras regel). Servern svarar ofta 503 "upptagen": då väntar vi och försöker igen. */
  let job=0, mbNext=0; const nap=ms=>new Promise(r=>setTimeout(r,ms));
  async function mb(path, q, my){
    const u='https://musicbrainz.org/ws/2/'+path+'?fmt=json'+q.map(([k,v])=>'&'+k+'='+encodeURIComponent(v)).join('');
    for(let k=0;k<8;k++){
      const w=mbNext-Date.now(); if(w>0) await nap(w); if(my!==job) return null; mbNext=Date.now()+1100;
      try{ const r=await fetch(u,{credentials:'omit'}); if(r.ok) return await r.json(); if(r.status===404) return {}; if(r.status!==503 && r.status!==429) return null; }catch(e){ if(navigator.onLine===false) return null; }
      mbNext=Date.now()+Math.min(6,1+k)*1000;
    }
    return null; }
  // jämför titel och artist utan accenter, tecken, parenteser och tillägg som "- Remastered 2011"
  const plain=s=>String(s||'').replace(/\([^)]*\)|\[[^\]]*\]/g,' ').split(/ [-–] /)[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,'');
  // "Gene Vincent" ska också träffa "Gene Vincent & His Blue Caps", men "Queen" inte "Queensrÿche"
  const lead=s=>plain(String(s||'').split(/\s+(?:&|\+|and|och|feat\.?|ft\.?|with|med)\s+|,\s/i)[0]), sameArtist=(x,y)=>!!plain(x)&&(plain(x)===plain(y)||lead(x)===plain(y)||plain(x)===lead(y));
  const yr=r=>year(String((r&&r['first-release-date'])||'').slice(0,4));
  const pirate=r=>Array.isArray(r.releases)&&r.releases.length>0&&r.releases.every(x=>x&&x.status==='Bootleg');   // piratutgåvor har ofta fel årtal
  // äldsta utgåvan av låten med samma artist. Svaret rymmer högst 100 träffar, så vi frågar också efter ännu äldre.
  async function firstYear(c,my){
    const q=s=>s.replace(/\([^)]*\)|\[[^\]]*\]/g,' ').split(/ [-–] /)[0].replace(/["\\]/g,' ').trim(), base=`recording:"${q(c.t)}" AND artist:"${c.a.replace(/["\\]/g,' ')}"`; let hi=0;
    for(let k=0;k<4;k++){
      const j=await mb('recording',[['query',base+(hi?` AND firstreleasedate:[1900 TO ${hi-1}]`:'')],['limit','100']],my); if(!j) return -1;
      const ys=(Array.isArray(j.recordings)?j.recordings:[]).filter(r=>r&&!pirate(r)&&plain(r.title)===plain(c.t)&&Array.isArray(r['artist-credit'])&&r['artist-credit'].some(x=>x&&sameArtist(x.name,c.a))).map(yr).filter(Boolean);
      if(!ys.length) break; hi=Math.min(...ys); if(!(j.count>100)) break; }
    return hi; }
  function fillRow(t,c){ const i=t.cards.indexOf(c), r=document.querySelector(`#qkRoot .qk-card[data-i="${i}"]`); if(!r) return;
    ['t','a','y'].forEach(f=>{ const e=r.querySelector(`[data-f="${f}"]`); if(e!==document.activeElement) e.value=c[f]||''; }); r.classList.toggle('todo',!ready(c)); document.getElementById('qkCount').textContent=countTxt(t); }
  async function lookup(){
    const t=cur(), my=++job, tell=(s,run)=>{ const e=document.getElementById('qkMb'), b=document.querySelector('[data-qk="fetch"]'); if(e) e.textContent=s; if(b) b.textContent=run?'Avbryt':'🔎 Hämta titel, artist och år'; };
    const noName=t.cards.filter(c=>c.id&&(!c.t||!c.a)); let named=0, dated=0, busy=false;
    if(!noName.length && !t.cards.some(c=>c.t&&c.a&&!c.y)){ job++; tell('Inget att hämta. Korten behöver en länk, eller titel och artist.'); return; }
    for(let i=0;i<noName.length;i+=50){ tell('Letar upp låtarna från länkarna…',true);
      const part=noName.slice(i,i+50), j=await mb('url',part.map(c=>['resource',link(c.id)]).concat([['inc','recording-rels']]),my); if(my!==job) return; if(!j){ busy=true; break; }
      const urls=Array.isArray(j.urls)?j.urls:j.resource?[j]:[];
      for(const u of urls){ const c=part.find(x=>link(x.id)===u.resource), rel=c&&(Array.isArray(u.relations)?u.relations:[]).find(x=>x&&x.recording&&/^[0-9a-f-]{36}$/.test(x.recording.id)); if(!rel) continue;
        const r=await mb('recording/'+rel.recording.id,[['inc','artist-credits']],my); if(my!==job) return; if(!r){ busy=true; continue; }
        if(!c.t) c.t=str(r.title,120); if(!c.a) c.a=str((Array.isArray(r['artist-credit'])?r['artist-credit']:[]).map(x=>String((x&&x.name)||'')+String((x&&x.joinphrase)||'')).join(''),120); if(c.t&&c.a) named++; save(); fillRow(t,c); } }
    const todo=t.cards.filter(c=>c.t&&c.a&&!c.y); let n=0;
    for(const c of todo){ tell(`Hämtar årtal ${++n} av ${todo.length}…`,true); const y=await firstYear(c,my); if(my!==job) return; if(y<0){ busy=true; continue; } if(y&&!c.y&&t.cards.includes(c)){ c.y=y; dated++; save(); fillRow(t,c); } }
    job++; const left=t.cards.filter(c=>!ready(c)).length;
    tell(`Klart: ${named} ${named===1?'låt':'låtar'} fick titel och artist, ${dated} fick årtal.${left?` ${left} kort behöver fyllas i för hand.`:''}${busy?' MusicBrainz var upptaget, så prova gärna igen.':''} Kontrollera gärna årtalen innan du skriver ut.`); }

  /* ---------- skanning ---------- */
  function loadQR(){ if(window.qrcode && window.jsQR) return Promise.resolve();
    if(!qrP) qrP=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='qr.js'; s.onload=res; s.onerror=()=>{ qrP=null; rej(new Error('qr')); }; document.head.appendChild(s); });
    return qrP; }
  function stopCam(){ clearTimeout(timer); if(stream){ stream.getTracks().forEach(t=>t.stop()); stream=null; } }
  const say=t=>{ msg=t; const e=document.getElementById('qkMsg'); if(e) e.textContent=t; };
  function onCode(txt){ const id=trackId(txt); if(!id){ say('Det där är inget Quickster-kort. Prova ett annat.'); return false; }
    stopCam(); found=id; try{ tone(660,.08,'sine',.08); tone(990,.12,'sine',.08,.09); }catch(e){} show('scan'); return true; }
  async function startScan(){
    stopCam(); found=null; msg=''; show('scan');
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ say('Den här webbläsaren kan inte använda kameran här.'); return; }
    det=null; try{ if('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det=new BarcodeDetector({formats:['qr_code']}); }catch(e){}
    if(!det){ try{ await loadQR(); }catch(e){ say('Skannern kunde inte laddas. Har du internet?'); return; } }
    let s; try{ s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false}); }
    catch(e){ say('Kameran gick inte att starta. Tillåt kameran för sidan i webbläsarens inställningar och försök igen.'); return; }
    const v=document.getElementById('qkVid'); if(!v || found || view!=='quick'){ s.getTracks().forEach(t=>t.stop()); return; }
    stopCam(); stream=s; v.srcObject=s; try{ await v.play(); }catch(e){} say('Rikta kameran mot QR-koden');
    const cv=document.createElement('canvas'), cx=cv.getContext('2d',{willReadFrequently:true});
    const tick=async()=>{
      if(stream!==s) return; if(!v.isConnected || view!=='quick'){ stopCam(); return; }
      let txt=null;
      if(v.readyState>=2 && v.videoWidth){
        try{ if(det){ const r=await det.detect(v); if(r&&r[0]) txt=r[0].rawValue; }
             else { const w=Math.min(720,v.videoWidth), h=Math.round(v.videoHeight*w/v.videoWidth); cv.width=w; cv.height=h; cx.drawImage(v,0,0,w,h); const r=jsQR(cx.getImageData(0,0,w,h).data,w,h); if(r) txt=r.data; } }
        catch(e){ det=null; try{ await loadQR(); }catch(_){} }
      }
      if(stream!==s || (txt && onCode(txt))) return; timer=setTimeout(tick,160);
    };
    tick();
  }

  /* ---------- utskrift ---------- */
  const qrSVG=id=>{ const q=qrcode(0,'M'); q.addData(link(id),'Byte'); q.make(); return q.createSvgTag({cellSize:4,margin:0,scalable:true}); };
  const fs=(s,big)=>{ const n=s.length; return n<=16?big:n<=32?big*.82:n<=60?big*.66:big*.5; };
  const front=(c,t)=>`<div class="qp-c qp-f" style="--a:${COLORS[t.col][0]};--b:${COLORS[t.col][1]}"><div class="qp-q">${qrSVG(c.id)}</div><b>QUICKSTER</b></div>`;
  const back=(c,t)=>`<div class="qp-c qp-b" style="--a:${COLORS[t.col][0]};--b:${COLORS[t.col][1]}"><span style="font-size:${fs(c.a,4.6)}mm">${esc(c.a)}</span><b>${c.y}</b><span style="font-size:${fs(c.t,4.6)}mm">${esc(c.t)}</span></div>`;
  // baksidans ordning: speglad i sidled (långsida) eller i höjdled (kortsida), så att varje baksida hamnar bakom sin framsida
  function backOrder(list,cols,rows,flip){ const o=[]; for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) o.push(flip==='short' ? list[(rows-1-r)*cols+c] : list[r*cols+(cols-1-c)]); return o; }
  const page=(cls,cells)=>`<section class="qp-page"><div class="${cls}">${cells.join('')}</div></section>`;
  function cardPages(t,flip){ const list=t.cards.filter(ready), n=COLS*ROWS; let h='';
    for(let i=0;i<list.length;i+=n){ const p=Array.from({length:n},(_,k)=>list[i+k]||null), e='<div class="qp-c"></div>';
      h+=page('qp-grid',p.map(c=>c?front(c,t):e))+page('qp-grid',backOrder(p,COLS,ROWS,flip).map(c=>c?back(c,t):e)); }
    return h; }
  function tokenPages(n,flip){ const cells=[]; for(let p=0;p<8;p++) for(let k=0;k<TOKENS;k++) cells.push(p<n?p:-1);
    const f=p=>p<0?'<div class="qp-t"></div>':`<div class="qp-t on" style="--a:${PCOL[p][0]}"><i>${PCOL[p][1]}</i></div>`, b=p=>p<0?'<div class="qp-t"></div>':`<div class="qp-t on" style="--a:${PCOL[p][0]}"><b>Q</b></div>`;
    return page('qp-tok',cells.map(f))+page('qp-tok',backOrder(cells,TOKENS,8,flip).map(b)); }
  function endPrint(){ const r=document.getElementById('qkPrint'), s=document.getElementById('qkPrintCss'); if(r) r.remove(); if(s) s.remove(); }
  async function doPrint(){
    const t=cur(), tok=prt.what==='tokens';
    if(!tok && (!t || !t.cards.some(ready))){ toast('Inga kort är klara än. Varje kort behöver titel, artist, år och länk.',4000); return; }
    try{ await loadQR(); }catch(e){ toast('QR-koderna kunde inte laddas. Har du internet?',3500); return; }
    endPrint(); const r=document.createElement('div'); r.id='qkPrint'; r.innerHTML=tok?tokenPages(prt.players,prt.flip):cardPages(t,prt.flip);
    const s=document.createElement('style'); s.id='qkPrintCss'; s.textContent=PCSS; document.head.appendChild(s); document.body.appendChild(r);
    try{ if(document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('700 20px Fredoka'),document.fonts.load('600 20px Fredoka')]),new Promise(f=>setTimeout(f,2000))]); }catch(e){}
    window.print();      // sidorna ligger kvar tills nästa utskrift eller tills man lämnar: iPad läser dem efter att print() har återvänt
  }

  /* ---------- händelser ---------- */
  function setGoal(v){ let p={}; try{ p=JSON.parse(lsGet('qk_pick'))||{}; }catch(e){} p.goal=goalOf(v); lsSet('qk_pick',JSON.stringify(p)); const e=document.getElementById('qkGoal'); if(e) e.value=p.goal; }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-qk]'); if(!b) return; const a=b.dataset.qk, t=cur();
    if(a==='home'||a==='admin'||a==='digital') show(a);
    else if(a==='pgoal'){ const e=document.getElementById('qkGoal'); setGoal(goalOf(e.value)+(+b.dataset.d)); }
    else if(a==='ptheme'){ setGoal(document.getElementById('qkGoal').value); const nmv=document.getElementById('qkNm').value, p=pick(), goal=p.goal, ids=p.ids.includes(b.dataset.id)?p.ids.filter(x=>x!==b.dataset.id):p.ids.concat(b.dataset.id);
      lsSet('qk_pick',JSON.stringify({ids,goal})); const y=window.scrollY; show('digital'); document.getElementById('qkNm').value=nmv; window.scrollTo(0,y); }
    else if(a==='dhost'||a==='dhot'){ setGoal(document.getElementById('qkGoal').value); const n=str(document.getElementById('qkNm').value,14); if(pick().cards.length<QUICK.digital.MINCARDS) return; if(a==='dhost'&&!n){ toast('Skriv ditt namn 🐬'); return; }
      if(n) lsSet('ry_name',n); unlockAudio(); if(a==='dhost'){ stopCam(); hostGame(n,'free','quick'); } else HOT.names('quick',n); }
    else if(a==='scan') startScan();
    else if(a==='played'){ try{ stopMusic(); }catch(_){} }
    else if(a==='open'){ if(b.dataset.id) tid=b.dataset.id; show('theme'); }
    else if(a==='newtheme'){ const n=str((document.getElementById('qkName')||{}).value,40); if(!n){ toast('Skriv ett namn på temat'); return; } if(all().length>=MAXT){ toast('Du har redan '+MAXT+' teman'); return; }
      tid=Date.now().toString(36)+rint(1e6).toString(36); all().push({id:tid,name:n,col:Object.keys(COLORS)[(all().length)%6],cards:[]}); save(); show('theme'); }
    else if(a==='print'){ prt.what=b.dataset.w; show('print'); }
    else if(a==='opt'){ const k=b.dataset.k; prt[k]=k==='players'?+b.dataset.v:b.dataset.v; show('print'); }
    else if(a==='doprint') doPrint();
    else if(!t) return;
    else if(a==='fetch'){ if(b.textContent==='Avbryt'){ job++; b.textContent='🔎 Hämta titel, artist och år'; document.getElementById('qkMb').textContent='Avbrutet. Det som hann hämtas är sparat.'; } else lookup(); }
    else if(a==='find'){ const c=t.cards[+b.closest('.qk-card').dataset.i]; b.href='https://open.spotify.com/search/'+encodeURIComponent((c.t+' '+c.a).trim()); }
    else if(a==='col'){ t.col=COLORS[b.dataset.v]?b.dataset.v:'hav'; save(); show('theme'); }
    else if(a==='add'){ if(t.cards.length>=MAXC){ toast('Ett tema kan ha högst '+MAXC+' kort'); return; } t.cards.push(cleanCard({})); save(); document.getElementById('qkCards').insertAdjacentHTML('beforeend',rowHTML(t.cards[t.cards.length-1],t.cards.length-1)); document.getElementById('qkCount').textContent=countTxt(t); }
    else if(a==='del'||a==='deltheme'){
      if(!b.dataset.sure){ b.dataset.sure=1; b.textContent=a==='del'?'Ta bort?':'Säker? Tryck igen för att ta bort temat'; return; }
      if(a==='del') t.cards.splice(+b.dataset.i,1); else themes=all().filter(x=>x!==t);
      save(); const y=window.scrollY; show(a==='del'?'theme':'admin'); if(a==='del') window.scrollTo(0,y); }
    else if(a==='import'){ const r=parseRows(document.getElementById('qkTxt').value), have=new Set(t.cards.map(c=>c.id).filter(Boolean)); let n=0, dup=0, full=0;
      r.cards.forEach(c=>{ if(c.id && have.has(c.id)){ dup++; return; } if(t.cards.length>=MAXC){ full++; return; } if(c.id) have.add(c.id); t.cards.push(c); n++; });
      if(!n && !dup && !full){ toast('Hittade inga låtar i texten',3000); return; }
      save(); show('theme'); toast(`${n} ${n===1?"låt tillagd":"låtar tillagda"}${dup?`, ${dup} fanns redan`:''}${r.bad?`, ${r.bad} ${r.bad===1?"rad":"rader"} gick inte att läsa`:''}${full?`, ${full} fick inte plats`:''}`,4500); }
  });
  document.addEventListener('change',e=>{
    const t=cur(), el=e.target; if(el.id==='qkGoal'){ setGoal(el.value); return; } if(!t || !el.closest || !el.closest('#qkRoot')) return;
    if(el.id==='qkTName'){ t.name=str(el.value,40)||t.name; el.value=t.name; save(); return; }
    const r=el.closest('.qk-card'), f=el.dataset.f; if(!r || !f) return; const c=t.cards[+r.dataset.i]; if(!c) return;
    if(f==='id'){ c.id=trackId(el.value); if(el.value.trim() && !c.id) toast('Det ser inte ut som en länk till en låt i Spotify',3500); }
    else if(f==='y'){ c.y=year(el.value); if(el.value.trim() && !c.y) toast('Skriv året med fyra siffror'); }
    else c[f]=str(el.value,120);
    save(); r.classList.toggle('todo',!ready(c)); document.getElementById('qkCount').textContent=countTxt(t);
  });
  document.addEventListener('visibilitychange',()=>{ if(view!=='quick' || scr!=='scan' || found) return; if(document.hidden) stopCam(); else startScan(); });

  const PCSS=`#qkPrint{display:none}
@media print{@page{size:A4 portrait;margin:0}
html,body{background:#fff!important;margin:0!important;padding:0!important;min-height:0!important}
body>*:not(#qkPrint){display:none!important}
#qkPrint{display:block;color:#0b1a3a;font-family:Fredoka,system-ui,sans-serif}
#qkPrint *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.qp-page{width:210mm;height:296mm;display:flex;align-items:center;justify-content:center;overflow:hidden;page-break-after:always;break-after:page}
.qp-page:last-child{page-break-after:auto;break-after:auto}
.qp-grid{display:grid;grid-template-columns:repeat(${COLS},50mm);grid-template-rows:repeat(${ROWS},50mm)}
.qp-c{width:50mm;height:50mm;overflow:hidden;display:flex;flex-direction:column;align-items:center}
.qp-f{outline:.15mm dashed #b6c2d6;outline-offset:-.07mm;justify-content:center;background:#fff}
.qp-q{width:35mm;height:35mm;padding:2.5mm;border:.8mm solid var(--a);border-radius:4mm}
.qp-q svg{display:block;width:100%;height:100%}
.qp-f b{margin-top:2mm;font-size:3.2mm;letter-spacing:.9mm;color:var(--b)}
.qp-b{justify-content:space-between;text-align:center;padding:5mm 4mm;color:#fff;background:linear-gradient(145deg,var(--a),var(--b))}
.qp-b span{font-weight:600;line-height:1.15;max-width:100%;max-height:11mm;overflow:hidden;overflow-wrap:anywhere}
.qp-b b{font-size:17mm;line-height:1;font-weight:700}
.qp-tok{display:grid;grid-template-columns:repeat(${TOKENS},25mm);grid-template-rows:repeat(8,25mm);gap:5mm}
.qp-t{width:25mm;height:25mm;border-radius:50%;display:flex;align-items:center;justify-content:center}
.qp-t.on{background:var(--a);color:#fff;box-shadow:inset 0 0 0 1.2mm var(--a),inset 0 0 0 1.8mm #fff}
.qp-t i{font-style:normal;font-size:11mm}.qp-t b{font-size:13mm;line-height:1}
}`;
  const st=document.createElement('style'); st.textContent=`
.qk{max-width:640px;margin:0 auto;padding:8px 4px}
.qk-logo{font-size:clamp(36px,12vw,64px);font-weight:700;text-align:center;letter-spacing:3px;margin-top:18px;color:#fff;text-shadow:0 0 24px rgba(62,230,255,.55)}
.qk-lead{text-align:center;font-size:18px;margin:6px 0 22px}
.qk .bigbtn{width:100%;margin:10px 0}.qk a.bigbtn{display:block;text-align:center;text-decoration:none;color:#fff}
.qk input,.qk textarea{width:100%;font:inherit;font-size:16px;color:inherit;background:rgba(0,0,0,.28);border:1px solid var(--line);border-radius:12px;padding:10px;min-width:0}
.qk-row{display:flex;gap:8px;margin-bottom:12px}.qk-row input{flex:1}
.qk-btn{padding:10px 14px;border-radius:12px;background:var(--glass2);border:1px solid var(--line);font-size:16px;min-height:44px}
.qk-btn.pri{background:#0e7490;color:#fff}.qk-btn.danger{display:block;margin:28px auto 0;color:#fda4af}
.qk-theme{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;padding:16px;margin:8px 0;border-radius:16px;text-align:left;color:#fff;background:linear-gradient(135deg,var(--a),var(--b))}
.qk-goal{display:flex;gap:8px;max-width:240px}.qk .qk-goal input{flex:1;text-align:center;font-size:20px;font-weight:700}.qk-goal .qk-btn{min-width:52px;font-size:22px}
.qk-theme.off{opacity:.45}.qk-lab{margin:16px 2px 4px}.qk .bigbtn:disabled{opacity:.5}
.qk-theme b{font-size:18px;overflow-wrap:anywhere}.qk-theme span{font-size:14px;flex:none}
.qk-cols{display:flex;gap:10px;margin:12px 0}.qk-cols button{width:44px;height:44px;border-radius:50%;border:3px solid transparent}.qk-cols .sel{border-color:#fff}
.qk-card{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px;margin:8px 0;border-radius:14px;background:var(--glass);border:1px solid var(--line)}
.qk-card.todo{border-color:var(--gold)}.qk-card [data-f=id]{grid-column:1/3}
.qk-card [data-f=y]{grid-row:2}.qk-act{grid-row:2;grid-column:2;display:flex;gap:6px;justify-content:flex-end}.qk-act a{text-decoration:none;display:flex;align-items:center}
.qk-imp{margin:16px 0}.qk-imp summary{cursor:pointer;padding:10px 0;font-size:16px}
.qk-scan{position:relative;border-radius:20px;overflow:hidden;background:#000;height:min(100vw,60vh)}.qk-scan video{width:100%;height:100%;object-fit:cover}
.qk-scan i{position:absolute;top:50%;left:50%;width:200px;height:200px;margin:-100px;border:3px solid var(--aqua);border-radius:22px}
.qk-found{text-align:center;padding:24px 8px}.qk-note{font-size:64px}
`; document.head.appendChild(st);

  const api={ html, pick, open(){ closeModal(); view='quick'; scr='home'; found=null; render(); }, stop(){ job++; stopCam(); endPrint(); found=null; scr='home'; },
    stats(){ return {themes:all().length, cards:all().reduce((s,t)=>s+t.cards.length,0)}; } };
  if(DEV) api.__test={parseRows,backOrder,onCode,trackId,year,cardPages,tokenPages};
  return api;
})();

/* =====================================================================
   Quickster digitalt: 2–8 spelare på varsin enhet eller samma skärm.
   Varje spelare bygger en egen tidslinje. Den som har turen låser in kortet
   i ett mellanrum, de andra får lägga en polett i ett annat, sedan vänds kortet.
   ===================================================================== */
(()=>{
  const K='quick', START=3, MINCARDS=16, MINGOAL=2, MAXGOAL=50;
  GINFO[K]={name:'Quickster', icon:'🎶', max:8, desc:'2–8 spelare · musikspel med tidslinje', grad:'linear-gradient(135deg,#0ea5e9,#7c3aed 60%,#ec4899)', menu:()=>QUICK.open()};
  const isN=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
  const txt=s=>typeof s==='string'&&s.length>0&&s.length<=120;
  const okId=c=>!!c&&typeof c==='object'&&/^[A-Za-z0-9]{22}$/.test(c.id);
  const okCard=c=>okId(c)&&txt(c.t)&&txt(c.a)&&isN(c.y,1000,2200);
  const fits=(line,gap,y)=>(gap===0||line[gap-1].y<=y)&&(gap===line.length||line[gap].y>=y);
  const put=(line,c)=>{ let i=0; while(i<line.length&&line[i].y<=c.y) i++; line.splice(i,0,c); };
  const out=(g,s)=>(g.out||[]).includes(s);
  const pend=g=>g.phase==='bid'?g.names.map((_,i)=>i).filter(i=>i!==g.cur&&!out(g,i)&&g.tok[i]>0&&!g.resp.includes(i)):[];
  const free=(g,gap)=>isN(gap,0,g.lines[g.cur].length)&&gap!==g.spot&&!g.bids.some(b=>b.gap===gap);
  const anyFree=g=>g.lines[g.cur].some((_,i)=>free(g,i))||free(g,g.lines[g.cur].length);
  function finish(g){ const alive=g.names.map((_,i)=>i).filter(i=>!out(g,i)), mx=Math.max(...alive.map(i=>g.lines[i].length)), top=alive.filter(i=>g.lines[i].length===mx);
    g.over=true; g.winner=top.length===1?top[0]:-1; g.deck=[]; }
  function deal(g){ g.turn++; g.spot=null; g.bids=[]; g.resp=[]; g.res=null; g.card=g.deck.pop()||null; g.deckN=g.deck.length; g.phase='place'; if(!g.card) finish(g); }
  // jämför en gissning med facit: små stavfel, accenter, "The", "feat." och tillägg som "(Remastered)" spelar ingen roll
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ø/g,'o').replace(/æ/g,'a').replace(/&/g,' och ').replace(/\band\b/g,'och').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/^ ?(the|a) (?=.)/,'').trim();
  function dist(a,b){ let p=Array.from({length:b.length+1},(_,i)=>i); for(let i=1;i<=a.length;i++){ const q=[i]; for(let j=1;j<=b.length;j++) q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=q; } return p[b.length]; }
  const near=(x,y)=>{ const a=norm(x).replace(/ /g,''), b=norm(y).replace(/ /g,''); return !!a&&!!b&&(a===b||dist(a,b)<=(b.length<4?0:b.length<8?1:b.length<14?2:3)); };
  const okTitle=(x,t)=>[t,t.replace(/\([^)]*\)|\[[^\]]*\]/g,' '),t.split(/ [-–] /)[0],t.replace(/\([^)]*\)|\[[^\]]*\]/g,' ').split(/ [-–] /)[0]].some(v=>near(x,v));
  const okArtist=(x,a)=>[a].concat(a.split(/\s*(?:,|;|\/|&|\+|\bfeat\.?|\bft\.?|\bwith\b|\bmed\b)\s*/i)).some(v=>near(x,v));
  function flip(g,gs){ const c=g.card, line=g.lines[g.cur], same=line.some(x=>x.y===c.y); let to=-1;
    if(same||fits(line,g.spot,c.y)) to=g.cur; else { const b=g.bids.find(x=>fits(line,x.gap,c.y)); if(b) to=b.seat; }
    const ok=!!gs&&okTitle(gs.t,c.t)&&okArtist(gs.a,c.a), won=ok&&to===g.cur; if(won) g.tok[g.cur]++;
    g.res={to, same:same&&!fits(line,g.spot,c.y), line:clone(line), gs:gs?{t:gs.t,a:gs.a,ok,won}:null}; if(to>=0) put(g.lines[to],c); g.phase='show';
    if(to>=0&&g.lines[to].length>=g.goal){ g.over=true; g.winner=to; g.deck=[]; } }
  const settle=g=>{ if(g.phase==='bid'&&(!pend(g).length||!anyFree(g))) g.phase='guess'; };   // den som har turen väljer själv när kortet vänds
  const nextSeat=(g,s)=>{ for(let k=1;k<=g.names.length;k++){ const c=(s+k)%g.names.length; if(!out(g,c)) return c; } return s; };

  KIND[K]={
    init(){ return {lines:[],tok:[],deck:[],deckN:0,card:null,phase:'place',spot:null,bids:[],resp:[],res:null,turn:0,goal:10,out:[]}; },
    start(g){ const p=QUICK.pick(), d=KIT.shuffle(p.cards.slice()); g.goal=p.goal; g.out=[]; g.turn=0; g.cur=g.starter%g.names.length;
      g.lines=g.names.map(()=>d.length?[d.pop()]:[]); g.tok=g.names.map(()=>START); g.deck=d; deal(g); },
    redact(g){ g.deck=[]; if(g.card&&g.phase!=='show') g.card={id:g.card.id}; },
    valid(g){ const n=g.names.length; if(!isN(n,1,8)) return false; if(g.started===false) return true;
      return n>=2 && isN(g.cur,0,n-1) && isN(g.turn,0,9999) && isN(g.goal,1,50) && isN(g.deckN,0,20000) && ['place','bid','guess','show'].includes(g.phase)
        && Array.isArray(g.lines)&&g.lines.length===n&&g.lines.every(l=>Array.isArray(l)&&l.length<=60&&l.every(okCard))
        && Array.isArray(g.tok)&&g.tok.length===n&&g.tok.every(x=>isN(x,0,99)) && Array.isArray(g.deck)&&g.deck.every(okCard)
        && isArrI(g.out,8,0,n-1) && isArrI(g.resp,8,0,n-1) && (g.spot===null||isN(g.spot,0,60))
        && Array.isArray(g.bids)&&g.bids.length<=8&&g.bids.every(b=>b&&isN(b.seat,0,n-1)&&isN(b.gap,0,60))
        && (g.phase==='show'?okCard(g.card):g.card===null?!!g.over:okId(g.card))
        && (g.res===null||(typeof g.res==='object'&&isN(g.res.to,-1,n-1)&&Array.isArray(g.res.line)&&g.res.line.length<=60&&g.res.line.every(okCard)&&(g.res.gs===null||(typeof g.res.gs==='object'&&typeof g.res.gs.t==='string'&&g.res.gs.t.length<=80&&typeof g.res.gs.a==='string'&&g.res.gs.a.length<=80))))
        && (g.phase!=='show'||g.res!==null) && (g.phase==='place'||g.spot!==null) && (!g.over||g.winner===null||isN(g.winner,-1,n-1)); },
    waitingFor(g){ if(g.phase!=='bid') return g.cur; const p=pend(g), me=meSeat(); return p.includes(me)?me:p.length?p[0]:g.cur; },
    scoreOf(g,i){ return g.lines[i]?`${g.lines[i].length} 🎵 ${g.tok[i]} 🪙`:''; },
    apply(g,a,seat){
      if(g.over||!isN(seat,0,g.names.length-1)||out(g,seat)) return false;
      if(a.type==='resign'){ const was=g.cur; if(!KIT.resign(g,seat)) return false; g.bids=g.bids.filter(b=>b.seat!==seat);
        if(g.over){ g.deck=[]; return true; }
        if(was===seat){ if(g.phase==='bid'||g.phase==='guess') g.bids.forEach(b=>g.tok[b.seat]++); deal(g); } else settle(g); return true; }
      if(a.turn!==g.turn) return false;                       // ett sent tryck från förra kortet
      if(a.type==='lock'){ if(g.phase!=='place'||seat!==g.cur||!isN(a.gap,0,g.lines[seat].length)) return false; g.spot=a.gap; g.phase='bid'; g.bidAt=Date.now(); settle(g); return true; }
      if(a.type==='bid'){ if(!pend(g).includes(seat)||!free(g,a.gap)) return false; g.tok[seat]--; g.bids.push({seat,gap:a.gap}); g.resp.push(seat); settle(g); return true; }
      if(a.type==='pass'){ if(!pend(g).includes(seat)) return false; g.resp.push(seat); settle(g); return true; }
      if(a.type==='flip'){ if(g.phase!=='guess'||seat!==g.cur) return false; flip(g,null); return true; }
      if(a.type==='guess'){ if(g.phase!=='guess'||seat!==g.cur||typeof a.t!=='string'||typeof a.a!=='string'||a.t.length>80||a.a.length>80||!norm(a.t)||!norm(a.a)) return false; flip(g,{t:a.t.trim(),a:a.a.trim()}); return true; }
      if(a.type==='skip'){ if(g.phase!=='bid'||seat!==g.cur||Date.now()-(g.bidAt||0)<30000) return false; g.phase='guess'; return true; }   // någon svarar inte: spelet får inte fastna
      if(a.type==='next'){ if(g.phase!=='show') return false; g.cur=nextSeat(g,g.cur); deal(g); return true; }
      return false; },
    effects(prev,d){ if(d.phase==='show'&&prev.phase!=='show'){ if(d.res.to>=0) sfx.pick(); else tone(262,.35,'triangle',.1); }
      else if(d.phase!==prev.phase&&(d.phase==='bid'||(d.phase==='guess'&&d.cur===meSeat()))) sfx.turn();
      if(mode==='online'&&(d.turn!==prev.turn)&&d.cur===meSeat()&&prev.cur===d.cur) sfx.turn(); },
    // medan någon skriver sin gissning byts fälten inte ut i onödan (då stängs tangentbordet på mobilen)
    patch(){ const e=document.activeElement; return !!e&&(e.id==='qdA'||e.id==='qdT')&&shown===sigOf(G); },
    html(){ const e=document.activeElement; focus=e&&(e.id==='qdA'||e.id==='qdT')?[e.id,e.selectionStart,e.selectionEnd]:null; shown=sigOf(G); return gameHTML(); },
    mounted(){ const e=focus&&document.getElementById(focus[0]); if(e){ e.focus({preventScroll:true}); try{ e.setSelectionRange(focus[1],focus[2]); }catch(_){} } focus=null; }
  };

  /* ---------- spelplanen ---------- */
  let shown='', focus=null; const sigOf=g=>JSON.stringify([g.id,g.turn,g.phase,g.over,g.cur,g.names,g.out,g.tok,g.bids,g.resp,g.lines,meSeat()]);
  let sel=null, selKey='', bidSeen=0, bidKey='', gT='', gA='';
  const face=(c,cls='')=>`<div class="qd-c ${cls}"><small>${esc(c.a)}</small><b>${c.y}</b><small>${esc(c.t)}</small></div>`;
  const nm=i=>esc(bare(pname(i)));
  function lineHTML(line,gapFn){ let h=''; for(let i=0;i<=line.length;i++){ h+=gapFn(i); if(i<line.length) h+=face(line[i]); } return `<div class="qd-line">${h}</div>`; }
  const gapName=(line,i)=>!line.length?'':i===0?`före ${line[0].y}`:i===line.length?`efter ${line[i-1].y}`:`mellan ${line[i-1].y} och ${line[i].y}`;
  function gameHTML(){ const g=G, me=meSeat(), mine=g.cur===me, pd=pend(g), bidder=pd.includes(me)&&canActG(me), key=g.id+':'+g.turn+':'+g.phase+':'+me;
    if(selKey!==key){ selKey=key; sel=null; gT=gA=''; } const bk=g.id+':'+g.turn; if(g.phase==='bid'&&bidKey!==bk){ bidKey=bk; bidSeen=Date.now(); }
    const placing=!g.over&&g.phase==='place'&&mine&&canActG(me), show=g.phase==='show'&&g.res, line=show?g.res.line:g.lines[g.cur];
    const gap=i=>{ const b=g.bids.find(x=>x.gap===i), spot=g.spot===i, right=show&&fits(line,i,g.card.y), can=placing||(bidder&&free(g,i)), lab=gapName(line,i);
      const inner=spot?'🎵':b?'🪙':sel===i?(placing?'🎵':'🪙'):can?'＋':'', who=spot?nm(g.cur):b?nm(b.seat):'';
      if(!can&&!spot&&!b&&!right) return '<i class="qd-sp"></i>';
      return `<button class="qd-g ${spot?'spot':''} ${b?'bid':''} ${sel===i?'sel':''} ${right?'right':''}" data-qk="gap" data-i="${i}" ${can?'':'disabled'} aria-label="${esc(lab)}${who?', '+who:''}"><b>${inner||(right?'✓':'')}</b>${who?`<small>${who}</small>`:''}</button>`; };
    let sub='';
    if(!g.over){ if(g.phase==='place') sub=mine?'<b style="color:var(--gold)">Din tur</b> – lyssna och placera kortet':`<b>${nm(g.cur)}</b> lyssnar och placerar kortet`;
      else if(g.phase==='bid') sub=bidder?`<b style="color:var(--gold)">${g.hot?nm(me)+': t':'T'}ror du att ${nm(g.cur)} har fel?</b> Lägg en polett på en annan plats`:`Väntar på ${pd.map(nm).join(', ')}`;
      else if(g.phase==='guess') sub=mine?'<b style="color:var(--gold)">Kan du artist och titel?</b>':`<b>${nm(g.cur)}</b> får gissa artist och titel eller vända kortet`; }
    let h=`<div class="qd">${gHeadHTML(sub)}`;
    if(show){ const r=g.res, t=r.to; h+=`<div class="qd-res ${t===g.cur?'ok':t>=0?'steal':'no'}">${face(g.card,'big')}<div><b>${t===g.cur?(r.same?`Samma årtal! ${nm(t)} får behålla kortet`:`Rätt! ${nm(t)} får kortet`):t>=0?`Fel plats. ${nm(t)} hade rätt och tar kortet`:`Fel plats. Kortet är borta`}</b>${r.gs?`<small>Gissning: ${esc(r.gs.a)} – ${esc(r.gs.t)}. ${r.gs.won?'Rätt artist och titel, en polett till! 🪙':r.gs.ok?'Rätt artist och titel, men kortet låg fel.':'Inte rätt artist och titel.'}</small>`:''}${g.bids.length?'<small>Satsade poletter går till potten.</small>':''}</div></div>`; }
    else if(g.card) h+=`<div class="qd-play"><a class="bigbtn qk-play" data-qk="played" href="https://open.spotify.com/track/${esc(g.card.id)}" target="_blank" rel="noopener noreferrer">▶️ Öppna låten i Spotify</a><small>Titel och år kan synas i Spotify. Tryck på play och titta bort.</small></div>`;
    if(g.over) h+=gOverHTML(g.winner>=0?`${g.lines[g.winner].length} kort i tidslinjen`:'Lika många kort i tidslinjen');
    h+=`<h3 class="qd-h">${nm(g.cur)}: tidslinje</h3>${lineHTML(line,gap)}`;
    if(placing) h+=`<button class="bigbtn" data-qk="lock" ${sel===null?'disabled':''}>${sel===null?'Välj en plats i tidslinjen':`🔒 Lås in ${gapName(line,sel)}`}</button>`;
    if(bidder&&!g.over) h+=`<button class="bigbtn" data-qk="bid" ${sel===null?'disabled':''}>${sel===null?'Välj en annan plats':`🪙 Lägg polett ${gapName(line,sel)}`}</button><button class="bigbtn alt" data-qk="pass">Avstå</button>`;
    if(g.phase==='bid'&&mine&&!bidder&&!g.over) h+=`<button class="qk-btn" data-qk="skip">Gå vidare utan att vänta</button>`;
    if(g.phase==='guess'&&mine&&canActG(me)) h+=`<div class="qd-gs"><p>Rätt plats i tidslinjen och rätt artist och titel ger en extra polett. Du förlorar inget på att gissa fel.</p>
      <label for="qdA">Artist</label><input id="qdA" maxlength="80" autocomplete="off" spellcheck="false" value="${esc(gA)}"><label for="qdT">Titel</label><input id="qdT" maxlength="80" autocomplete="off" spellcheck="false" value="${esc(gT)}">
      <button class="bigbtn" data-qk="guess">🎤 Gissa och vänd kortet</button><button class="bigbtn alt" data-qk="flip">Vänd kortet utan att gissa</button></div>`;
    if(show&&!g.over&&(g.hot||me!==null&&!out(g,me))) h+=`<button class="bigbtn" data-qk="next">${nm(nextSeat(g,g.cur))} är näst på tur ›</button>`;
    h+=g.names.map((_,i)=>i).filter(i=>i!==g.cur||show).sort((a,b)=>(b===me)-(a===me)).map(i=>`<details class="qd-o" ${i===me&&!g.hot?'open':''}><summary>${nm(i)}${i===me&&!g.hot?' (du)':''}: ${g.lines[i].length} kort</summary>${lineHTML(g.lines[i],()=>'')}</details>`).join('');
    return h+`<p class="setnote">Först till ${g.goal} kort vinner · ${g.deckN} kort kvar i högen</p>${(mode==='online'&&me!==null&&!out(g,me))||g.hot?KIT.resignHTML():''}</div>`; }

  document.addEventListener('click',e=>{ const b=e.target.closest('[data-qk]'); if(!b||view!=='game'||!G||G.kind!==K) return; const a=b.dataset.qk, seat=meSeat(), turn=G.turn;
    if(a==='gap'){ sel=+b.dataset.i; sfx.bubble(); render(); }
    else if(a==='lock'&&sel!==null) doAct({type:'lock',gap:sel,turn});
    else if(a==='bid'&&sel!==null) doAct({type:'bid',gap:sel,turn,seat});
    else if(a==='pass') doAct({type:'pass',turn,seat});
    else if(a==='next') doAct({type:'next',turn,seat});
    else if(a==='flip') doAct({type:'flip',turn,seat});
    else if(a==='guess'){ if(!norm(gA)||!norm(gT)){ toast('Skriv både artist och titel, eller vänd kortet utan att gissa',3500); return; } doAct({type:'guess',turn,seat,a:gA,t:gT}); }
    else if(a==='skip'){ if(Date.now()-bidSeen<31000) toast('Ge de andra en halv minut först ⏳'); else doAct({type:'skip',turn,seat}); } });
  document.addEventListener('input',e=>{ if(e.target.id==='qdA') gA=e.target.value; else if(e.target.id==='qdT') gT=e.target.value; });
  QUICK.digital={MINCARDS,MINGOAL,MAXGOAL,START}; if(DEV) QUICK.digital.__test={okTitle,okArtist};
  const st=document.createElement('style'); st.textContent=`
.qd{max-width:760px;margin:0 auto}.qd .bigbtn{width:100%;margin:8px 0}.qd .bigbtn:disabled{opacity:.5}.qd a.bigbtn{display:block;text-align:center;text-decoration:none;color:#fff}
.qd-play{text-align:center;margin:10px 0}.qd-play small{color:var(--dim);font-size:14px}
.qd-h{margin:14px 2px 6px;font-size:16px}
.qd-line{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.qd-c{width:84px;height:84px;border-radius:12px;padding:6px 5px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center;color:#fff;background:linear-gradient(145deg,#0284c7,#1e3a8a)}
.qd-c b{font-size:24px;line-height:1}.qd-c small{font-size:11px;line-height:1.1;max-width:100%;max-height:25px;overflow:hidden;overflow-wrap:anywhere}
.qd-c.big{width:130px;height:130px;flex:none}.qd-c.big b{font-size:42px}.qd-c.big small{font-size:13px;max-height:44px}
.qd-g{width:44px;min-height:84px;border-radius:12px;border:2px dashed var(--aqua);display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(0,0,0,.25);overflow:hidden;padding:0 2px}
.qd-g b{font-size:20px}.qd-g small{font-size:11px;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.qd-g.sel,.qd-g.spot{border-style:solid;border-color:var(--gold);background:rgba(255,211,110,.22)}.qd-g.bid{border-style:solid;border-color:var(--pink)}.qd-g.right{border-style:solid;border-color:#4ade80;background:rgba(74,222,128,.25)}
.qd-gs{margin:12px 0}.qd-gs input{display:block;width:100%;font:inherit;font-size:16px;color:inherit;background:rgba(0,0,0,.28);border:1px solid var(--line);border-radius:12px;padding:10px;margin:4px 0 10px}
.qd-sp{width:0}.qd-o{margin:10px 0}.qd-o summary{cursor:pointer;padding:10px 2px;font-size:16px}
.qd-res{display:flex;gap:14px;align-items:center;margin:12px 0;padding:12px;border-radius:16px;background:var(--glass2);border:2px solid #fb7185;font-size:18px}.qd-res.ok{border-color:#4ade80}.qd-res.steal{border-color:var(--gold)}.qd-res small{display:block;font-size:14px;color:var(--dim);margin-top:4px}
`; document.head.appendChild(st);
})();

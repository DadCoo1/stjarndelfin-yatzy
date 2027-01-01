/* =====================================================================
   quickster.js – Quickster: musikspel med riktiga, utskrivna kort
   Spelläge: skanna QR-koden på ett kort och öppna låten i Spotify.
   Admin: teman, låtkort och utskrift av tvåsidiga kort och poletter.
   Använder inte Spotifys utvecklar-API: QR-koden är en vanlig låtlänk.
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
      const f=row.split(/[\t;|]/).map(s=>s.trim()); let id='', y=0; const rest=[];
      f.forEach(x=>{ if(!x) return; const k=trackId(x); if(k){ id=id||k; return; } if(!y && rest.length>=2 && year(x)){ y=year(x); return; } rest.push(x); });
      if(!id && rest.length<2){ bad++; return; }
      out.push(cleanCard({id, t:rest[0], a:rest[1], y}));
    });
    return {cards:out, bad};
  }

  /* ---------- skärmar ---------- */
  const head=(title,back)=>`<div class="topbar"><button class="iconbtn" ${back?`data-qk="${back}"`:'data-act="lobby"'} aria-label="Tillbaka">‹</button><div class="tb-title">🎶 <b>${title}</b></div><button class="iconbtn" data-act="settings" aria-label="Inställningar">⚙️</button></div>`;
  function homeHTML(){ return head('Quickster')+`<div class="qk">
      <div class="qk-logo">QUICKSTER</div><p class="qk-lead">Skanna ett kort, lyssna på låten och gissa vilket år den kom.</p>
      <button class="bigbtn" data-qk="scan">📷 Skanna ett kort</button>
      <button class="bigbtn alt" data-qk="admin">🛠️ Skapa och skriv ut kort</button>
      <p class="setnote">2–8 spelare. Håll baksidan med årtalet dold när du skannar. Låten öppnas i Spotify och du behöver vara inloggad där.</p></div>`; }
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
      <button class="qk-btn" data-qk="del" data-i="${i}" aria-label="Ta bort låten">✕</button></div>`; }
  const countTxt=t=>{ const n=t.cards.filter(ready).length; return `${n} av ${t.cards.length} kort är klara att skriva ut`; };
  function themeHTML(){ const t=cur(); if(!t){ scr='admin'; return adminHTML(); }
    return head(esc(t.name),'admin')+`<div class="qk"><input id="qkTName" maxlength="40" value="${esc(t.name)}" aria-label="Temats namn">
      <div class="qk-cols">${Object.keys(COLORS).map(k=>`<button data-qk="col" data-v="${k}" class="${k===t.col?'sel':''}" style="background:linear-gradient(135deg,${COLORS[k]})" aria-label="Färg ${k}"></button>`).join('')}</div>
      <p class="setnote"><b id="qkCount">${countTxt(t)}</b></p>
      <button class="bigbtn" data-qk="print" data-w="cards">🖨️ Skriv ut kort</button>
      <div id="qkCards">${t.cards.map(rowHTML).join('')}</div>
      <button class="qk-btn" data-qk="add">＋ Lägg till en låt</button>
      <details class="qk-imp"><summary>Klistra in många låtar</summary><p class="setnote">En låt per rad: <b>titel; artist; år; länk</b>. Det går också att klistra in rader från ett kalkylblad, eller bara låtlänkar. I Spotify på datorn kan du markera flera låtar i en spellista, kopiera dem och klistra in här. Fyll sedan i det som saknas.</p>
        <textarea id="qkTxt" rows="6" aria-label="Låtar att klistra in"></textarea><button class="qk-btn pri" data-qk="import">Lägg till låtarna</button></details>
      <button class="qk-btn danger" data-qk="deltheme">Ta bort temat</button></div>`; }
  function printHTML(){ const t=cur(), tok=prt.what==='tokens', seg=(k,v,l)=>`<button data-qk="opt" data-k="${k}" data-v="${v}" class="${String(prt[k])===String(v)?'sel':''}">${l}</button>`;
    return head(tok?'Skriv ut poletter':'Skriv ut kort',tok?'admin':'open')+`<div class="qk">
      ${tok?`<label>Antal spelare</label><div class="seg">${[2,3,4,5,6,7,8].map(n=>seg('players',n,n)).join('')}</div><p class="setnote">${TOKENS} poletter per spelare, 2,5 cm breda.</p>`
           :`<p>${t?countTxt(t):''}. De blir 5 × 5 cm, ${COLS*ROWS} per A4-ark.</p>`}
      <label>Hur vänder skrivaren pappret?</label><div class="seg">${seg('flip','long','Längs långsidan')}${seg('flip','short','Längs kortsidan')}</div>
      <p class="setnote">Välj <b>dubbelsidigt</b> och samma vändning i skrivarens ruta. Ställ in <b>A4</b> och <b>100 % skala</b>. Skriv gärna ut ett ark först och kontrollera att sidorna hamnar rätt.</p>
      <button class="bigbtn" data-qk="doprint">🖨️ Öppna utskriften</button></div>`; }
  const html=()=>`<div id="qkRoot">${({home:homeHTML,scan:scanHTML,admin:adminHTML,theme:themeHTML,print:printHTML}[scr]||homeHTML)()}</div>`;
  function show(s){ if(s!=='scan') stopCam(); scr=s; const app=document.getElementById('app'); app.innerHTML=html(); app.style.paddingBottom='40px'; window.scrollTo(0,0); }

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
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-qk]'); if(!b) return; const a=b.dataset.qk, t=cur();
    if(a==='home'||a==='admin') show(a);
    else if(a==='scan') startScan();
    else if(a==='played'){ try{ stopMusic(); }catch(_){} }
    else if(a==='open'){ if(b.dataset.id) tid=b.dataset.id; show('theme'); }
    else if(a==='newtheme'){ const n=str((document.getElementById('qkName')||{}).value,40); if(!n){ toast('Skriv ett namn på temat'); return; } if(all().length>=MAXT){ toast('Du har redan '+MAXT+' teman'); return; }
      tid=Date.now().toString(36)+rint(1e6).toString(36); all().push({id:tid,name:n,col:Object.keys(COLORS)[(all().length)%6],cards:[]}); save(); show('theme'); }
    else if(a==='print'){ prt.what=b.dataset.w; show('print'); }
    else if(a==='opt'){ const k=b.dataset.k; prt[k]=k==='players'?+b.dataset.v:b.dataset.v; show('print'); }
    else if(a==='doprint') doPrint();
    else if(!t) return;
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
    const t=cur(), el=e.target; if(!t || !el.closest || !el.closest('#qkRoot')) return;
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
.qk-theme b{font-size:18px;overflow-wrap:anywhere}.qk-theme span{font-size:14px;flex:none}
.qk-cols{display:flex;gap:10px;margin:12px 0}.qk-cols button{width:44px;height:44px;border-radius:50%;border:3px solid transparent}.qk-cols .sel{border-color:#fff}
.qk-card{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px;margin:8px 0;border-radius:14px;background:var(--glass);border:1px solid var(--line)}
.qk-card.todo{border-color:var(--gold)}.qk-card [data-f=id]{grid-column:1/3}.qk-card .qk-btn{justify-self:end}
.qk-card [data-f=y]{grid-row:2}.qk-card .qk-btn{grid-row:2;grid-column:2}
.qk-imp{margin:16px 0}.qk-imp summary{cursor:pointer;padding:10px 0;font-size:16px}
.qk-scan{position:relative;border-radius:20px;overflow:hidden;background:#000;height:min(100vw,60vh)}.qk-scan video{width:100%;height:100%;object-fit:cover}
.qk-scan i{position:absolute;top:50%;left:50%;width:200px;height:200px;margin:-100px;border:3px solid var(--aqua);border-radius:22px}
.qk-found{text-align:center;padding:24px 8px}.qk-note{font-size:64px}
`; document.head.appendChild(st);

  const api={ html, open(){ closeModal(); view='quick'; scr='home'; found=null; render(); }, stop(){ stopCam(); endPrint(); found=null; scr='home'; },
    stats(){ return {themes:all().length, cards:all().reduce((s,t)=>s+t.cards.length,0)}; } };
  if(DEV) api.__test={parseRows,backOrder,onCode,trackId,year,cardPages,tokenPages};
  return api;
})();

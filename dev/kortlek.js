/* =====================================================================
   kortlek.js – den klassiska kortleken: prickmönster, ess och ritade klädda kort
   Allt är egna teckningar (SVG). Används av Vändtia, Finns i sjön, Hjärter och
   av Patiens när kortleken "Klassisk" är vald.
   Färg: 0 ♠  1 ♥  2 ♦  3 ♣   Valör: 2–14 (11 knekt, 12 dam, 13 kung, 14 ess)
   ===================================================================== */
'use strict';
const KORT=(()=>{
  const INK='#1a2138', RED='#c8142f', LINE='#20263f';
  // färgernas former i en ruta från -50 till 50
  const SHAPE=[
    'M0-52C10-34 48-10 48 14 48 30 36 38 25 38 15 38 7 33 3 25 4 38 9 46 17 52L-17 52C-9 46-4 38-3 25-7 33-15 38-25 38-36 38-48 30-48 14-48-10-10-34 0-52Z',
    'M0 50C-9 32-50 8-50-20-50-38-37-48-25-48-13-48-4-41 0-30 4-41 13-48 25-48 37-48 50-38 50-20 50 8 9 32 0 50Z',
    'M0-54C9-34 24-14 41 0 24 14 9 34 0 54-9 34-24 14-41 0-24-14-9-34 0-54Z',
    'M0-50A23.500 23.500 0 0 1 19.500-13.500 23.500 23.500 0 1 1 6 25C7 37 11 45 18 51L-18 51C-11 45-7 37-6 25A23.500 23.500 0 1 1-19.500-13.500 23.500 23.500 0 0 1 0-50Z'];
  const col=s=>s===1||s===2?RED:INK;
  const pip=(s,x,y,h,flip,c)=>`<path d="${SHAPE[s]}" fill="${c||col(s)}" transform="translate(${x} ${y}) scale(${(flip?-h:h)/100} ${(flip?-h:h)/100})"/>`;
  const uri=svg=>`url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g,'%27')}')`;
  const wrap=inner=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 142">${inner}</svg>`;

  /* ---------- 2–10: samma mönster som på en vanlig kortlek ---------- */
  const X=[36,53,70], Y={t:27,b:115,m:71};
  const LAY={2:[[1,27],[1,115]],3:[[1,27],[1,71],[1,115]],4:[[0,27],[2,27],[0,115],[2,115]],5:[[0,27],[2,27],[1,71],[0,115],[2,115]],
    6:[[0,27],[2,27],[0,71],[2,71],[0,115],[2,115]],7:[[0,27],[2,27],[1,49],[0,71],[2,71],[0,115],[2,115]],8:[[0,27],[2,27],[1,49],[0,71],[2,71],[1,93],[0,115],[2,115]],
    9:[[0,25],[2,25],[0,55.700],[2,55.700],[1,71],[0,86.300],[2,86.300],[0,117],[2,117]],10:[[0,25],[2,25],[1,40.300],[0,55.700],[2,55.700],[0,86.300],[2,86.300],[1,101.700],[0,117],[2,117]]};
  const spots=(s,r)=>LAY[r].map(([c,y])=>pip(s,X[c],y,r<=3?24:r<=8?20:18.500,y>71)).join('');

  /* ---------- ess ---------- */
  function ace(s){ const c=col(s), ring=s===0||s===1;
    let o=''; for(let k=0;k<24;k++){ const a=k*Math.PI/12, r=k%2?33:36; o+=`<circle cx="${(53+Math.cos(a)*r).toFixed(1)}" cy="${(71+Math.sin(a)*r).toFixed(1)}" r="${k%2?.8:1.5}"/>`; }
    return `<g fill="${c}" opacity=".5">${o}</g><circle cx="53" cy="71" r="30.500" fill="none" stroke="${c}" stroke-width=".7" opacity=".5"/>`+pip(s,53,71,s===2?46:44)
      +`<path d="${SHAPE[s]}" fill="none" stroke="#fffdf6" stroke-width="2.600" opacity=".85" transform="translate(53 71) scale(${s===2?.36:.345})"/>`
      +`<path d="M53 62.500l2.100 5.700 6 .2-4.700 3.800 1.600 5.800-5-3.400-5 3.400 1.600-5.800-4.700-3.800 6-.2z" fill="#f4c64e" stroke="#fffdf6" stroke-width=".6" ${s===3?'transform="translate(0 1)"':s===1?'transform="translate(0 -2)"':s===0?'transform="translate(0 2.500)"':''}/>`; }

  /* ---------- knekt, dam och kung: en halv figur som speglas ---------- */
  // dräktens färger per färg: [mantel, foder, bård, hud, hår]
  const PAL=[['#23407f','#c8142f','#f1b93a','#f3cfae','#4a2f1c'],['#c0182f','#1f3a78','#f1b93a','#f6d7bb','#c98a2e'],['#d4541f','#17756d','#f7cf5b','#c98f63','#2a1a12'],['#1c6b4a','#7a2456','#f1b93a','#edc39c','#7b3f1d']];
  const P=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`;
  function half(s,r){ const [A,B,G,SK,H]=PAL[s], o=`stroke="${LINE}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round"`; let h='';
    // mantel med foder och bård (går ner till mitten, där bilden speglas)
    h+=P('M28 72V60C30 51 38 47 45 45.500H61C68 47 76 51 78 60V72Z',A,o);
    h+=P('M45 45.500 53 72 61 45.500Z',B,o);
    h+=P('M45 45.500 50 72H45.500L40.500 47Z',G,o)+P('M61 45.500 56 72H60.500L65.500 47Z',G,o);
    for(const y of [52,58.500,65]) h+=`<circle cx="53" cy="${y+1}" r="1.250" fill="${G}" stroke="${LINE}" stroke-width=".5"/>`;
    // mönster på ärmarna
    const dot=(x,y)=>`<path d="M${x} ${y-2.200}l1.500 2.200-1.500 2.200-1.500-2.200z" fill="${G}"/>`;
    h+=dot(33.500,58)+dot(33,66)+dot(38.500,54.500)+dot(38.800,62.500)+dot(72.500,58)+dot(73,66)+dot(67.500,54.500)+dot(67.200,62.500);
    if(r===12){ // dam: långt hår, krona med pärlor, krage, blomma
      h+=P('M41 31C39 41 40 47 37 51.500 42 53 46 51 47 46H59C60 51 64 53 69 51.500 66 47 67 41 65 31 63 20 43 20 41 31Z',H,o);
      h+=P('M49.500 40V46.500C51 49 55 49 56.500 46.500V40Z',SK,o);
      h+=P('M44.500 31C44.500 39 48 44 53 44S61.500 39 61.500 31C61.500 24 58 22.500 53 22.500S44.500 24 44.500 31Z',SK,o);
      h+=P('M44 31C45 25 49 25.500 53 24.500 57 25.500 61 25 62 31 63 21 58 19 53 19S43 21 44 31Z',H,o);
      h+=P('M43.500 21.500 42 13 47 17 50 10.500 53 16 56 10.500 59 17 64 13 62.500 21.500C57 19 49 19 43.500 21.500Z',G,o);
      for(const [x,y] of [[42,12.500],[50,10],[56,10],[64,12.500]]) h+=`<circle cx="${x}" cy="${y}" r="1.300" fill="#fff" stroke="${LINE}" stroke-width=".5"/>`;
      h+=`<circle cx="53" cy="18" r="1.200" fill="${B}"/>`;
      h+=P('M44.500 47C48 51 58 51 61.500 47L63 49.500C58 54.500 48 54.500 43 49.500Z','#fffdf6',o);
      h+=`<g fill="#e2687c" opacity=".55"><circle cx="47.800" cy="36" r="1.700"/><circle cx="58.200" cy="36" r="1.700"/></g>`;
      h+=`<path d="M50.600 39.600C52 41.100 54 41.100 55.400 39.600 54 38.900 52 38.900 50.600 39.600Z" fill="#b3213f"/>`;
      // blomman hon håller i
      h+=`<path d="M70 71C69.500 63 71 57 72.500 50" fill="none" stroke="#2c7a4b" stroke-width="1.500"/>`+[0,72,144,216,288].map(a=>`<circle cx="${(72.700+Math.cos(a/57.3)*2.700).toFixed(1)}" cy="${(46.500+Math.sin(a/57.3)*2.700).toFixed(1)}" r="2.300" fill="${s===1||s===2?'#fff':'#f39ab5'}" stroke="${LINE}" stroke-width=".6"/>`).join('')+`<circle cx="72.700" cy="46.500" r="1.700" fill="${G}"/>`;
    }
    if(r===13){ // kung: krona med kors, helskägg, spira
      h+=P('M42 29C40 36 40.500 42 42 45L46 47H60L64 45C65.500 42 66 36 64 29Z',H,o);
      h+=P('M44.500 30C44.500 38 48 43.500 53 43.500S61.500 38 61.500 30C61.500 25 58 23.500 53 23.500S44.500 25 44.500 30Z',SK,o);
      h+=P('M44.300 34C45 47 49.500 52.500 53 54 56.500 52.500 61 47 61.700 34 60 37.500 57.500 38 53 37.600 48.500 38 46 37.500 44.300 34Z',H,o);
      h+=`<path d="M47.600 38.300C50 36.400 52 36.600 53 37.700 54 36.600 56 36.400 58.400 38.300 56 39.800 54.200 39.600 53 38.900 51.800 39.600 50 39.800 47.600 38.300Z" fill="${H}" stroke="${LINE}" stroke-width=".6"/>`;
      h+=`<path d="M50.800 41.200H55.200" stroke="#b3213f" stroke-width="1.300" stroke-linecap="round"/>`;
      h+=P('M42.500 24.500 40.500 13.500 46.500 17.500 53 11 59.500 17.500 65.500 13.500 63.500 24.500C57 22 49 22 42.500 24.500Z',G,o);
      h+=P('M42.700 24.700C49 22.200 57 22.200 63.300 24.700L62.900 21.500C57 19.200 49 19.200 43.100 21.500Z',B,`stroke="${LINE}" stroke-width=".6"`);
      h+=`<path d="M53 11V5.500M50.800 7.700H55.200" stroke="${LINE}" stroke-width="2.600"/><path d="M53 11V6M51.200 7.700H54.800" stroke="${G}" stroke-width="1.300"/>`;
      for(const x of [47.500,53,58.500]) h+=`<circle cx="${x}" cy="${x===53?21.200:22}" r=".9" fill="#fffdf6"/>`;
      // spiran
      h+=`<path d="M71.500 71 74 42" stroke="${LINE}" stroke-width="3.200"/><path d="M71.500 71 74 42" stroke="${G}" stroke-width="1.700"/><circle cx="74.300" cy="39" r="3.200" fill="${B}" stroke="${LINE}" stroke-width=".9"/><circle cx="73.400" cy="38" r=".9" fill="#fff" opacity=".8"/>`;
    }
    if(r===11){ // knekt: page med barett och fjäder, hillebard
      h+=P('M43 28C40.500 35 41.500 41 43.500 43.500 46 44.500 48 43 48.500 41H57.500C58 43 60 44.500 62.500 43.500 64.500 41 65.500 35 63 28Z',H,o);
      h+=P('M49.800 39V46.500C51 48.500 55 48.500 56.200 46.500V39Z',SK,o);
      h+=P('M45 30C45 38 48.500 43 53 43S61 38 61 30C61 25.500 58 24 53 24S45 25.500 45 30Z',SK,o);
      h+=P('M44.500 30C46 27.500 49 28.500 53 27.700 57 28.500 60 27.500 61.500 30 62.500 23 58 22 53 22S43.500 23 44.500 30Z',H,o);
      h+=P('M40.500 23.500C41 15.500 47 13.500 54 13.500 61 13.500 66.500 16.500 65.500 23.500 58 21.500 48 21.500 40.500 23.500Z',B,o);
      h+=P('M40 24.200C48 21.500 58 21.500 66 24.200L65.600 21C58 18.700 48 18.700 40.600 21Z',G,o);
      h+=P('M61 18C66 14 70 9 75.500 9.500 76.500 14.500 70 19 63 20Z','#fffdf6',o)+`<path d="M63 18.800C67 16 71 12.500 74.500 10.500" fill="none" stroke="${LINE}" stroke-width=".6"/>`;
      h+=`<path d="M51 39.200C52.200 40.300 53.900 40.300 55.100 39.200" fill="none" stroke="#a62a3c" stroke-width="1.100" stroke-linecap="round"/>`;
      h+=P('M45 46.500C49 50.500 57 50.500 61 46.500L62.500 50C57 54 49 54 43.500 50Z','#fffdf6',o);
      h+=`<path d="M33.500 71 32.300 34" stroke="${LINE}" stroke-width="2.800"/><path d="M33.500 71 32.300 34" stroke="#a9743c" stroke-width="1.500"/>`+P('M32.200 26 34.700 34C38 34 38.500 38 37.500 41L32.600 39.500 28.800 40.500C28.500 37 29.500 34.500 31 34Z','#cfd8e6',o);
    }
    // ögon, bryn och näsa
    const ey=r===13?31.800:32; h+=`<g fill="${LINE}"><ellipse cx="49.500" cy="${ey}" rx=".95" ry="1.250"/><ellipse cx="56.500" cy="${ey}" rx=".95" ry="1.250"/></g><path d="M47.700 ${ey-2.900}Q49.500 ${ey-3.900} 51.200 ${ey-2.900}M54.800 ${ey-2.900}Q56.500 ${ey-3.900} 58.300 ${ey-2.900}M53.200 ${ey+.5}Q54.300 ${ey+3.200} 52.600 ${ey+3.500}" fill="none" stroke="${LINE}" stroke-width=".75" stroke-linecap="round"/>`;
    return h; }
  function court(s,r){ const [A,B,G]=PAL[s];
    const f=`<g clip-path="url(#k)"><g transform="translate(0 ${r===13?4:r===12?1.500:0})">${half(s,r)}</g></g>${pip(s,35.200,19,11.500)}`;
    return `<defs><clipPath id="k"><rect x="27" y="8" width="52" height="63.100"/></clipPath><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8e3"/><stop offset=".5" stop-color="#fdeec4"/><stop offset="1" stop-color="#fff8e3"/></linearGradient></defs>
      <rect x="27" y="8" width="52" height="126" rx="3" fill="url(#b)"/>${f}<g transform="rotate(180 53 71)">${f}</g>
      <path d="M27 71H79" stroke="${LINE}" stroke-width=".9"/><rect x="27" y="8" width="52" height="126" rx="3" fill="none" stroke="${A}" stroke-width="1.500"/><rect x="28.600" y="9.600" width="48.800" height="122.800" rx="2" fill="none" stroke="${G}" stroke-width=".7"/>`; }

  const cache={};
  // bildmitten på ett kort (hörnens valör och färg ritas som text i sidan, så att de alltid är skarpa och lätta att läsa)
  function art(s,r){ const k=s+'_'+r; return cache[k]||(cache[k]=uri(wrap(r===14?ace(s):r>10?court(s,r):spots(s,r)))); }
  const suit=s=>cache['s'+s]||(cache['s'+s]=uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-54 -56 108 112"><path d="${SHAPE[s]}" fill="${col(s)}"/></svg>`));

  /* ---------- klassisk baksida: rutmönster med två delfiner i en medaljong ---------- */
  function back(tone){ const [a,b,c]=tone==='rod'?['#a3182f','#7d0f24','#f8d9d3']:['#1f4690','#14306b','#dbe7fb'];
    let l=''; for(let y=0;y<16;y++) for(let x=0;x<11;x++){ const cx=10+x*8, cy=11+y*7.900; l+=(x+y)%2?`<path d="M${cx} ${(cy-3.100).toFixed(1)}l3.100 3.100-3.100 3.100-3.100-3.100z"/>`:`<circle cx="${cx}" cy="${cy.toFixed(1)}" r=".9"/>`; }
    const d=`<path d="M36 74C40 60 53 53 66 59 69 60.500 71.500 63 72.500 65.500 70 65.500 68.500 66.200 66.500 67.300 62 69.500 57 69.300 52.500 69 46.500 69 42 71 39.500 75.500 39.500 77.500 40.500 79.500 41 81.500 38 80.500 36.500 79 35.500 77.500 34 78.500 32 79 29.500 78.500 31.500 77.500 33.500 76.500 36 74ZM52.500 57.200C54 53 57 51 60.500 50.500 59 53 58.700 55 59.300 57.200Z"/>`;
    return `<defs><clipPath id="k"><rect x="6.500" y="6.500" width="87" height="127" rx="5"/></clipPath></defs><rect width="100" height="140" rx="11" fill="#fffdf6"/><rect x="5" y="5" width="90" height="130" rx="6.500" fill="${a}"/>
      <g clip-path="url(#k)" fill="${c}" opacity=".62">${l}</g><rect x="8.500" y="8.500" width="83" height="123" rx="4" fill="none" stroke="${c}" stroke-width="1.100"/>
      <ellipse cx="50" cy="70" rx="29" ry="33" fill="${b}" stroke="${c}" stroke-width="1.600"/><ellipse cx="50" cy="70" rx="25.800" ry="29.800" fill="none" stroke="${c}" stroke-width=".6"/>
      <g fill="${c}"><g transform="translate(9.300 5.600) scale(.76)">${d}</g><g transform="rotate(180 50 70) translate(9.300 5.600) scale(.76)">${d}</g></g>`; }

  // en gång per sida: en regel per kort, så att korten själva är små i html
  let done=false;
  function css(){ if(done) return; done=true; let o='';
    for(let s=0;s<4;s++){ o+=`.pc .s${s}{background-image:${suit(s)}}`; for(let r=2;r<15;r++) o+=`.pc.k${s}_${r}{background-image:${art(s,r)}}`; }
    const st=document.createElement('style'); st.textContent=o; document.head.appendChild(st); }
  return {art,suit,back,css,shape:SHAPE,col};
})();

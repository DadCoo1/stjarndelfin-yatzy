/* =====================================================================
   fjallkarta.js – pistkartan i 3D: drönarflygningen före slalomtävlingen
   och den levande kartan i menyn
   • uppmätta höjder från Lantmäteriet: Björnrike (hojd-bj.bin, 12 m mellan
     punkterna närmast) och Åre (hojd-are.bin, ur 141 m-punkter), med
     fjällen runt omkring ända ut till horisonten.
     Källa: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0.
   • pister, liftar och hus ligger där de ligger på riktigt (pistdata.js).
     Källa: © OpenStreetMap-bidragsgivare, ODbL
   • allt ritas från grunden med egna färger och skyltar: snö, skog, pister i
     svårighetsgradens färg, liftar som går, tävlingsbanan med sina portar
   Koordinater: x = meter öster, z = meter söder, y = meter över havet × E.
   ===================================================================== */
'use strict';
const FKARTA = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ss = (a, b, v) => sm((v - a) / (b - a));
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = sm(x - i), v = sm(z - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

  /* ---------- uppmätta höjder ---------- */
  let LAY = null; const DATA = {}, loading = {};
  function parse(buf) {
    const D = new DataView(buf); if (D.getUint32(0) !== 0x464B310A) throw new Error('fel filformat'); let o = 5; const L = [];
    for (let k = 0; k < D.getUint8(4); k++) {
      const nx = D.getUint16(o, true), nz = D.getUint16(o + 2, true), q0 = D.getUint16(o + 4, true), F = i => D.getFloat32(o + 8 + i * 4, true), x0 = F(0), z0 = F(1), s = F(2), lo = F(3), hs = F(4), wl = D.getUint32(o + 28, true); o += 32;
      const n = nx * nz, q = new Int32Array(n), h = new Float32Array(n), w = new Uint8Array(n), b = new Uint8Array(buf, o, n); o += n;
      for (let j = 0, i = 0; j < nz; j++) for (let c = 0; c < nx; c++, i++) { const p = c && j ? q[i - 1] + q[i - nx] - q[i - nx - 1] : c ? q[i - 1] : j ? q[i - nx] : q0; q[i] = p + b[i] - 128; h[i] = lo + q[i] * hs; }
      let at = 0, on = 0; for (let i = 0; i < wl; i += 2) { const r = D.getUint16(o + i, true); if (on) w.fill(1, at, at + r); at += r; on ^= 1; } o += wl;
      L.push({ nx, nz, x0, z0, s, h, w });
    }
    return L;
  }
  const load = a => loading[a] || (loading[a] = fetch(`hojd-${a}.bin`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => { DATA[a] = parse(b); }).catch(e => { loading[a] = null; throw e; }));
  const samp = (L, x, z) => { const u = clamp((x - L.x0) / L.s, 0, L.nx - 1.001), v = clamp((z - L.z0) / L.s, 0, L.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * L.nx + i, h = L.h; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + L.nx] * (1 - a) + h[k + L.nx + 1] * a) * b; };
  const inset = (L, x, z) => Math.min(x - L.x0, z - L.z0, L.x0 + (L.nx - 1) * L.s - x, L.z0 + (L.nz - 1) * L.s - z);
  function hM(x, z) { const d = inset(LAY[0], x, z); if (d >= 500) return samp(LAY[0], x, z); const f = samp(LAY[1], x, z); return d <= 0 ? f : lerp(f, samp(LAY[0], x, z), sm(d / 500)); }
  function wM(x, z) { const L = inset(LAY[0], x, z) > 0 ? LAY[0] : LAY[1], i = Math.round((x - L.x0) / L.s), j = Math.round((z - L.z0) / L.s); return i >= 0 && j >= 0 && i < L.nx && j < L.nz && !!L.w[j * L.nx + i]; }

  /* ---------- skidområdena ----------
     c: svårighetsgrad (g grön, b blå, r röd, s svart, '' bara pistad yta utan linje), w: bredd i meter */
  const COL = { g: [.13, .68, .36], b: [.12, .45, .93], r: [.90, .16, .20], s: [.10, .12, .17] }, GOLD = [1, .80, .12];
  const TYP = { chair_lift: 'stol', cable_car: 'kabin', gondola: 'gondol' };
  function read(id, races) { // kartans rader blir pister, liftar, ytor och hus
    const D = PISTDATA[id], pts = s => s.split(' ').map(q => q.split(',').map(Number)), runs = [], lifts = [], areas = [], lab = {}, len = p => p.reduce((n, q, i) => i ? n + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
    for (const row of D.karta.split('\n')) { const [k, n, d, s] = row.split('|'), p = pts(s);
      if (k === 'L') { const nm = n.replace(/ \d$/, '').replace('VM 8:an', 'VM8:an'); lifts.push({ n: lab['L' + nm] ? '' : nm, t: TYP[d] || 'ankar', a: p[0], b: p[p.length - 1] }); lab['L' + nm] = 1; }
      else if (k === 'A') areas.push(p);
      else { const l = len(p), r = { n, c: d, p, l, w: !n ? 16 : /vägen|leden|stigen/i.test(n) ? 20 : d === 'g' ? 28 : 42 }, key = n.toLowerCase(); runs.push(r); if (n && (!lab[key] || lab[key].l < l)) lab[key] = r; } }
    for (const r of runs) r.lab = !!r.n && lab[r.n.toLowerCase()] === r;   // en skylt per namn, på den längsta delen
    for (const k in races) { const [p, names] = races[k]; runs.push({ n: '', c: '', w: 44, p, l: len(p), race: k }); for (const r of runs) if (r.n && names.includes(r.n)) r.rk = k; }
    return { runs, lifts, areas, houses: D.hus.split(' ').map(h => h.split(',').map(Number)) }; }
  function away(runs) { // 0 på och intill pisterna, 1 långt ifrån: där får terrängen ha påhittade småformer
    const c = 40, x0 = -3400, z0 = -4200, nx = 150, nz = 125, d = new Float32Array(nx * nz).fill(999); for (const r of runs) for (const p of dense(r.p, 30)) { const i0 = Math.round((p[0] - x0) / c), j0 = Math.round((p[1] - z0) / c); for (let j = Math.max(0, j0 - 5); j <= Math.min(nz - 1, j0 + 5); j++) for (let i = Math.max(0, i0 - 5); i <= Math.min(nx - 1, i0 + 5); i++) { const k = j * nx + i, q = Math.hypot(x0 + i * c - p[0], z0 + j * c - p[1]); if (q < d[k]) d[k] = q; } }
    for (let k = 0; k < d.length; k++) d[k] = ss(75, 190, d[k]); return (x, z) => { const u = (x - x0) / c, v = (z - z0) / c; if (u < 0 || v < 0 || u >= nx - 1 || v >= nz - 1) return 1; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + nx] * (1 - a) + d[k + nx + 1] * a) * b; }; }
  const SRC = 'Höjddata: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0. Pister och hus: © OpenStreetMap-bidragsgivare, ODbL.';
  const SC = {
    bj: () => ({ id: 'bj', ort: 'Björnrike', E: 1.5, H: hM, water: wM, tree: [800, 925], sun: [-.30, .50, .81], mire: 1, near: [800, -1050], s1: 12, s2: 30, far: { x0: -28000, z0: -28000, nx: 226, nz: 178, s: 250 }, main: ['Grizzly Express', 'Björnliften', 'Gråhogna'],
      ...read('bj', { storslalom: [[[1477, -741], [1451, -799], [1402, -873], [1340, -891], [1139, -918], [1006, -958], [824, -1049], [745, -1075], [648, -1096], [473, -1107], [425, -1102], [284, -1061]], ['Storslalom']] }),
      peaks: [{ n: 'Sonfjället', x: -21400, z: 14100 }], src: SRC }),
    are: () => { const M = read('are', { stortloppet: [[[-626, -1529], [-647, -1527], [-664, -1498], [-668, -1402], [-684, -1333], [-765, -1201], [-771, -1160], [-733, -1090], [-790, -993], [-816, -887], [-827, -738], [-899, -563], [-938, -322], [-925, -225], [-885, -170], [-846, -95]], ['Störtloppet Lågzon']], gastrappet: [[[-569, -1465], [-530, -1354], [-517, -1276], [-489, -1206], [-432, -1133], [-425, -1103], [-434, -1078], [-528, -960], [-653, -893], [-691, -851], [-760, -712], [-814, -640], [-924, -244], [-921, -209], [-885, -165], [-846, -95]], ['Gästrappet']] }), aw = away(M.runs);
      const H = (x, z) => { const h = hM(x, z), k = ss(430, 900, h) * aw(x, z); return k > 0 ? h + k * ((noise(x / 240, z / 240) - .5) * 26 + (noise(x / 85 + 5, z / 85) - .5) * 11 - Math.abs(noise(x / 330 + 3, z / 330 + 8) - .5) * 60 * ss(850, 1100, h) + 9) : h; };   // små åsar och raviner som de glesa punkterna inte visar, bara bredvid pisterna
      return { id: 'are', ort: 'Åre', E: 1.35, H, water: (x, z) => Math.abs(x) < 9000 && Math.abs(z) < 6500 ? 1 - ss(373.6, 376.4, hM(x, z)) : +wM(x, z), tree: [780, 900], sun: [-.78, .42, .46], near: [-570, -1800], s1: 20, s2: 46, minLab: 780, far: { x0: -20500, z0: -16000, nx: 243, nz: 220, s: 200 }, main: ['Kabinbanan', 'Gondolen', 'VM8:an', 'VM6:an'],
        ...M,
        peaks: [{ n: 'Åreskutan', sub: '1 420 m', x: 879, z: -3222 }], church: [243, 565], src: SRC }; }
  };
  const areaOf = v => v === 'bj' ? 'bj' : 'are';

  /* ---------- banans linje på kartan ---------- */
  function dense(p, step) { // mjuk kurva genom punkterna, jämnt fördelad
    const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3); o.push([f(0), f(1)]); } }
    o.push(p[p.length - 1].slice()); return o; }
  function raceLine(S, vid) { // från start till mål, på samma höjder som i tävlingen
    const V = MOUNTAIN.VENUES[vid], m = MOUNTAIN.get(vid), P = S.runs.find(r => r.race === V.pist).q, h = p => S.H(p[0], p[1]); return { m, P, h }; }

  /* ---------- WebGL ---------- */
  const HDR = 'precision highp float;\n', NS = `
float hs(vec2 p){ p=fract(p*vec2(.1031,.1103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*1.7+p.y*.37); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),u.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),u.x),u.y); }
float fb(vec2 p){ float f=0.,a=.5; mat2 m=mat2(.8,.6,-.6,.8); for(int i=0;i<4;i++){ f+=a*ns(p); p=m*p*2.03; a*=.5; } return f; }
`, AIR = `
uniform vec3 uCam,uL,uSun,uAmb,uHor,uZen; uniform vec2 uFog;
vec3 air(vec3 c,vec3 p){ vec3 v=p-uCam; float d=length(v); float k=1.-exp(-pow(d*uFog.x,1.35)); float low=exp(-max(p.y-uFog.y,0.)/120.)*(1.-exp(-d/20000.))*.60; float s=pow(max(dot(v/d,uL),0.),5.); return mix(c,uHor+uSun*.22*s,clamp(max(k,low),0.,1.)); }
vec3 tone(vec3 c){ c=pow(1.-exp(-max(c,0.)*1.62),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.55); float g=dot(c,vec3(.3,.59,.11)); return clamp(mix(vec3(g),c,1.16),0.,1.); }
`;
  const T_VS = `attribute vec3 aP; attribute vec4 aN,aM; uniform mat4 uVP; varying vec3 vP,vN; varying vec4 vM; void main(){ vP=aP; vN=aN.xyz; vM=aM; gl_Position=uVP*vec4(aP,1.); }`;
  const T_FS = HDR + NS + AIR + `
varying vec3 vP,vN; varying vec4 vM; uniform sampler2D uMask; uniform vec4 uMO; uniform float uDusk;
void main(){
  float d=length(uCam-vP), nr=1.-smoothstep(500.,3800.,d), nr2=1.-smoothstep(120.,900.,d); vec3 n=normalize(vN);
  vec2 q=(vP.xz-uMO.xy)*uMO.zw; vec4 mk=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?vec4(0.):texture2D(uMask,q);
  float big=fb(vP.xz*.0021), mdl=fb(vP.xz*.017), fin=ns(vP.xz*.23);
  float pi=mk.r, cut=smoothstep(.25,.75,mk.g), f=vM.x*(1.-cut);
  float fa=smoothstep(1200.,5000.,d); float edge=smoothstep(.30-.14*fa,.62+.10*fa,f+(mdl-.5)*mix(.62,.18,fa)+(big-.5)*.35);
  // snön: drivor och vindrännor, slät och räfflad i pisten
  vec2 e=vec2(9.,0.); float w0=ns(vP.xz*.045), wx=ns((vP.xz+e.xy)*.045), wz=ns((vP.xz+e.yx)*.045); n=normalize(n+vec3(w0-wx,0.,w0-wz)*(.30*nr*(1.-pi)));
  float l0=max(dot(n,uL),0.), lam=mix(l0,l0*l0*1.55,.6), sh=vM.z*(1.-mk.b*.62*(1.-edge)), sky=.55+.45*n.y;
  vec3 snow=vec3(.80,.835,.89)*(.94+.09*mdl); snow=mix(snow,vec3(.90,.925,.97),pi); snow*=1.-.05*pi*nr2*step(.5,fract(vP.x*.31+vP.z*.12));
  float rock=smoothstep(.40,.62,1.-n.y+(mdl-.5)*.28)*(1.-pi)*(1.-edge); snow=mix(snow,vec3(.20,.21,.25)*(.7+.6*fin),rock*.85);
  snow=mix(snow,vec3(.80,.87,.95),vM.w*.8);
  // skogen: kronor med ljusa toppar och mörka mellanrum, snö på grenarna
  float a1=1.-smoothstep(900.,3400.,d), a2=1.-smoothstep(300.,1300.,d); float cr=mix(.5,ns(vP.xz*.115),a1), cr2=mix(.5,ns(vP.xz*.29+7.),a2), can=cr*.6+cr2*.4; vec3 wood=mix(vec3(.014,.050,.044),vec3(.075,.165,.125),smoothstep(.22,.80,can)); wood=mix(wood,vec3(.46,.55,.62),smoothstep(.60,.95,can+(mdl-.5)*.35)*.6); wood=mix(wood,vec3(.26,.35,.40),.10+.12*fa+.16*smoothstep(.45,.75,big)); wood*=.70+.60*mdl;
  float fl=clamp(pow(lam,1.35)*1.75+.05,0.,1.5);
  vec3 c=mix(snow*(uSun*lam*sh+uAmb*sky), wood*(uSun*fl*(.30+.70*sh)*1.25+uAmb*sky*1.25), edge);
  float sp=step(.9965,hs(floor(vP.xz*1.7)))*nr2*(1.-edge)*sh; c+=uSun*sp*.8;
  c+=vec3(1.,.72,.40)*mk.a*uDusk*pi*(.75+.25*fin)*snow;
  gl_FragColor=vec4(tone(air(c,vP)),1.);
}`;
  const S_VS = `attribute vec3 aP; attribute vec4 aN,aC; uniform mat4 uVP; varying vec3 vP,vN; varying vec4 vC; void main(){ vP=aP; vN=aN.xyz; vC=aC; gl_Position=uVP*vec4(aP,1.); }`;
  const S_FS = HDR + AIR + `varying vec3 vP,vN; varying vec4 vC; uniform float uDusk; void main(){ vec3 n=normalize(vN); vec3 a=vC.rgb*vC.rgb; float l=max(dot(n,uL),0.); vec3 c=a*(uSun*(l*.9+.10)+uAmb*(.55+.45*n.y)); c=mix(c,a*(1.2+uDusk*2.2),vC.a); gl_FragColor=vec4(tone(air(c,vP)),1.); }`;
  // linjer med bestämd bredd i pixlar: pister, linor, stolpar, portar
  const L_VS = `attribute vec3 aA,aB; attribute vec4 aQ,aC; uniform mat4 uVP; uniform vec2 uRes; uniform vec4 uW; varying float vS,vE; varying vec4 vC; varying float vD;
void main(){ vec4 a=uVP*vec4(aA,1.), b=uVP*vec4(aB,1.); if(a.w<2.&&b.w<2.){ gl_Position=vec4(3.,3.,3.,1.); return; } if(a.w<2.) a=mix(a,b,(2.-a.w)/(b.w-a.w)); if(b.w<2.) b=mix(b,a,(2.-b.w)/(a.w-b.w));
  vec2 d=b.xy/b.w*uRes-a.xy/a.w*uRes; float l=length(d); d=l>.001?d/l:vec2(1.,0.); vec4 p=aQ.y>.5?b:a; float w=clamp(uW.x*uW.w/p.w,uW.y,uW.z)*.5+.6;
  vec2 o=vec2(-d.y,d.x)*aQ.x*w+d*(aQ.y*2.-1.)*min(w*.5,l*.5+.5); p.xy+=o/uRes*p.w; p.z-=.0004*p.w; vS=aQ.y>.5?aQ.w:aQ.z; vE=aQ.x; vC=aC; vD=p.w; gl_Position=p; }`;
  const L_FS = HDR + `varying float vS,vE; varying vec4 vC; varying float vD; uniform vec4 uCol; uniform vec4 uRv; uniform vec3 uHor; uniform float uFogL; void main(){ if(vS>uRv.x) discard; vec3 c=vC.rgb*uCol.rgb; float h=exp(-(uRv.x-vS)/max(uRv.y,1.))*step(uRv.x,uRv.w); float fl=uRv.z>0.?pow(.5+.5*cos((vS-uRv.z)*.0523),14.):0.; c=mix(c,vec3(1.),clamp(h*.85+fl*.55,0.,1.)); float k=1.-exp(-vD*uFogL); c=mix(c,uHor,k*.6); gl_FragColor=vec4(c,vC.a*uCol.a*(1.-smoothstep(.72,1.,abs(vE)))); }`;
  const K_VS = `attribute vec2 aP; varying vec2 vU; void main(){ vU=aP; gl_Position=vec4(aP,.99999,1.); }`;
  const K_FS = HDR + NS + `varying vec2 vU; uniform vec3 uR,uU,uF,uL,uSun,uHor,uZen; uniform vec2 uTn; uniform float uT,uDusk; vec3 tone(vec3 c){ c=pow(1.-exp(-max(c,0.)*1.62),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.55); float g=dot(c,vec3(.3,.59,.11)); return clamp(mix(vec3(g),c,1.16),0.,1.); }
void main(){ vec3 r=normalize(uF+vU.x*uTn.x*uR+vU.y*uTn.y*uU); float h=max(r.y,0.); vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,h),.62)); float s=max(dot(r,uL),0.); c+=uSun*(pow(s,6.)*.12+pow(s,90.)*.35+pow(s,1800.)*3.);
  vec2 p=r.xz/(h+.16)*1.7+vec2(uT*.006,0.); float ci=smoothstep(.50,.86,fb(p*vec2(.55,1.5)))*smoothstep(.02,.22,h); c=mix(c,uHor*1.08+uSun*.12,ci*.42); gl_FragColor=vec4(tone(c),1.); }`;
  const P_VS = `attribute vec3 aP; attribute vec4 aC; uniform mat4 uVP; uniform vec2 uSz; varying vec4 vC; void main(){ vC=aC; gl_Position=uVP*vec4(aP,1.); gl_Position.z-=.0006*gl_Position.w; gl_PointSize=clamp(uSz.x/gl_Position.w,2.5,uSz.y); }`;
  const P_FS = HDR + `varying vec4 vC; uniform float uA; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=exp(-d*d*5.)*.75+smoothstep(.34,.2,d); gl_FragColor=vec4(vC.rgb,1.)*g*vC.a*uA*(1.-smoothstep(.85,1.,d)); }`;

  let cv = null, gl = null, PR = null, W = 0, H = 0, WORLD = null, LOW = false, lost = false, bufs = [];
  function prog(vs, fs, at) { const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('fjallkarta shader: ' + gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('fjallkarta: ' + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; }
  function init() {
    if (gl && !gl.isContextLost()) return true; free(); try { LOW = document.body.classList.contains('bs-weak') || (navigator.hardwareConcurrency || 8) <= 2 || (navigator.deviceMemory || 8) <= 2; } catch (e) {}
    cv = document.createElement('canvas'); cv.className = 'fk-gl'; const o = { alpha: false, antialias: !LOW, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }; gl = cv.getContext('webgl', o) || cv.getContext('experimental-webgl', o); if (!gl) { cv = null; return false; }
    lost = false; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    PR = { t: prog(T_VS, T_FS, ['aP', 'aN', 'aM']), s: prog(S_VS, S_FS, ['aP', 'aN', 'aC']), l: prog(L_VS, L_FS, ['aA', 'aB', 'aQ', 'aC']), k: prog(K_VS, K_FS, ['aP']), p: prog(P_VS, P_FS, ['aP', 'aC']) };
    PR.q = buf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3])); return true; }
  function buf(t, d, dyn) { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); bufs.push(b); return b; }
  function free() { WORLD = null; bufs = []; if (gl) { try { const x = gl.getExtension('WEBGL_lose_context'); if (x && !gl.isContextLost()) x.loseContext(); } catch (e) {} } if (cv) cv.remove(); cv = gl = PR = null; }

  /* ---------- bygg världen ---------- */
  function build(area) {
    if (WORLD && WORLD.id === area) return WORLD; const t0 = performance.now(); if (WORLD) { for (const b of bufs) if (b !== PR.q) gl.deleteBuffer(b); bufs = [PR.q]; gl.deleteTexture(WORLD.tex); WORLD = null; }
    LAY = DATA[area]; const S = SC[area](), E = S.E, H0 = S.H, Y = (x, z) => H0(x, z) * E, sl = Math.hypot(...S.sun), L = S.sun.map(v => v / sl), rr = rng(4711);
    for (const r of S.runs) r.q = dense(r.p, 10);
    for (const l of S.lifts) { l.L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]); }
    /* avstånd till närmaste pist- eller liftgata, i ett rutnät på 10 m */
    const cs = 10, all = [...S.runs.flatMap(r => r.p), ...S.lifts.flatMap(l => [l.a, l.b])], cx0 = Math.min(...all.map(p => p[0])) - 160, cz0 = Math.min(...all.map(p => p[1])) - 160, cnx = Math.ceil((Math.max(...all.map(p => p[0])) + 160 - cx0) / cs) + 1, cnz = Math.ceil((Math.max(...all.map(p => p[1])) + 160 - cz0) / cs) + 1, cd = new Float32Array(cnx * cnz).fill(400);
    const stamp = (x, z, w) => { const i0 = Math.round((x - cx0) / cs), j0 = Math.round((z - cz0) / cs), R = 15; for (let j = Math.max(0, j0 - R); j <= Math.min(cnz - 1, j0 + R); j++) for (let i = Math.max(0, i0 - R); i <= Math.min(cnx - 1, i0 + R); i++) { const d = Math.hypot(cx0 + i * cs - x, cz0 + j * cs - z) - w; const k = j * cnx + i; if (d < cd[k]) cd[k] = d; } };
    for (const r of S.runs) for (const p of r.q) stamp(p[0], p[1], r.w / 2); for (const l of S.lifts) if (l.t !== 'kabin') for (let s = 0; s <= l.L; s += 10) stamp(lerp(l.a[0], l.b[0], s / l.L), lerp(l.a[1], l.b[1], s / l.L), 9);
    const gap = (x, z) => { const i = Math.round((x - cx0) / cs), j = Math.round((z - cz0) / cs); return i < 0 || j < 0 || i >= cnx || j >= cnz ? 400 : cd[j * cnx + i]; };
    const forest = (x, z, h, g) => { let f = 1 - ss(S.tree[0], S.tree[1], h + (noise(x / 170, z / 170) - .5) * 90); if (f <= 0) return 0; if (S.mire) f *= lerp(.12 + .75 * ss(.42, .62, noise(x / 260 + 9, z / 260 + 4)), 1, ss(.012, .05, g)); return f; };
    /* terrängen i tre ringar: tätast kring backarna */
    const T = [], k = LOW ? 1.7 : 1, n1 = 251, s1 = S.s1 * k, s2 = S.s2 * k, c1 = S.near, inner = [c1[0] - 125 * s1, c1[1] - 125 * s1, 250 * s1], outer = [c1[0] - 125 * s2, c1[1] - 125 * s2, 250 * s2], F = S.far;
    const ring = (x0, z0, nx, nz, s, hole) => {
      const n = nx * nz, h = new Float32Array(n), B = new ArrayBuffer(n * 20), f = new Float32Array(B), I8 = new Int8Array(B), U8 = new Uint8Array(B);
      for (let j = 0, i = 0; j < nz; j++) for (let c = 0; c < nx; c++, i++) h[i] = Y(x0 + c * s, z0 + j * s);
      const inH = (x, z, m) => hole && x > hole[0] + m && z > hole[1] + m && x < hole[0] + hole[2] - m && z < hole[1] + hole[2] - m;
      for (let j = 0, i = 0; j < nz; j++) for (let c = 0; c < nx; c++, i++) {
        const x = x0 + c * s, z = z0 + j * s, y = h[i], cl = Math.max(0, c - 1), cr = Math.min(nx - 1, c + 1), ju = Math.max(0, j - 1), jd = Math.min(nz - 1, j + 1), gx = (h[j * nx + cr] - h[j * nx + cl]) / ((cr - cl) * s), gz = (h[jd * nx + c] - h[ju * nx + c]) / ((jd - ju) * s), nl = Math.hypot(gx, 1, gz);
        // slagskugga från fjället självt
        let sh = 1; for (let t = s * 1.5, a = 0; a < 22 && sh > 0; a++) { const d = y + 1 + L[1] * t - Y(x + L[0] * t, z + L[2] * t); sh = Math.min(sh, .5 + d / (t * .10 + 3)); t *= 1.33; if (y + L[1] * t > 1500 * E) break; }
        const wt = +S.water(x, z), fo = wt > .98 ? 0 : (1 - wt) * forest(x, z, y / E, Math.hypot(gx, gz) / E), o = i * 5, b = i * 20;
        f[o] = x; f[o + 1] = y - (inH(x, z, 0) ? (inH(x, z, s * 1.01) ? s * .55 : s * .12) : 0); f[o + 2] = z; I8[b + 12] = -gx / nl * 127; I8[b + 13] = 127 / nl; I8[b + 14] = -gz / nl * 127; U8[b + 16] = fo * 255; U8[b + 17] = 0; U8[b + 18] = clamp(sh, 0, 1) * 255; U8[b + 19] = wt * 255;
      }
      const ix = new Uint16Array((nx - 1) * (nz - 1) * 6); let m = 0; for (let j = 0; j < nz - 1; j++) for (let c = 0; c < nx - 1; c++) { const x = x0 + c * s, z = z0 + j * s; if (inH(x, z, s) && inH(x + s, z + s, s)) continue; const a = j * nx + c; ix[m++] = a; ix[m++] = a + nx; ix[m++] = a + 1; ix[m++] = a + 1; ix[m++] = a + nx; ix[m++] = a + nx + 1; }
      T.push({ v: buf(gl.ARRAY_BUFFER, B), i: buf(gl.ELEMENT_ARRAY_BUFFER, ix.subarray(0, m)), n: m }); };
    ring(F.x0, F.z0, F.nx, F.nz, F.s, outer); ring(outer[0], outer[1], n1, n1, s2, inner); ring(inner[0], inner[1], n1, n1, s1, null);
    /* masken: pistad snö (röd), avverkat (grön), trädens skuggor (blå), strålkastarljus (alfa) */
    const MS = LOW ? 1024 : 2048, mx0 = inner[0], mz0 = inner[1], ms = inner[2] / MS, px = p => [(p[0] - mx0) / ms, (p[1] - mz0) / ms], mk = (col, fn) => { const c = document.createElement('canvas'); c.width = c.height = MS; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; fn(g); return c; };
    const path = (g, q, w, jit) => { g.lineWidth = w / ms; g.beginPath(); q.forEach((p, i) => { const a = px(p); i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]); }); g.stroke(); if (jit) for (const p of q) for (const sd of [-1, 1]) { const a = px([p[0] + (rr() - .5) * 14, p[1] + (rr() - .5) * 14]); void sd; g.beginPath(); g.arc(a[0], a[1], (w / 2 + rr() * 6) / ms, 0, 7); g.fill(); } };
    /* solida föremål: granar, stugor, stolpar */
    const SV = []; let cur = null, cn = 0; const need = n => { if (!cur || cn + n > 60000) { cur = { b: new ArrayBuffer(60000 * 20), n: 0 }; cur.f = new Float32Array(cur.b); cur.i = new Int8Array(cur.b); cur.u = new Uint8Array(cur.b); SV.push(cur); cn = 0; } };
    const V = (x, y, z, nx, ny, nz, r, g, b, em) => { const o = cn * 5, q = cn * 20; cur.f[o] = x; cur.f[o + 1] = y; cur.f[o + 2] = z; cur.i[q + 12] = nx * 127; cur.i[q + 13] = ny * 127; cur.i[q + 14] = nz * 127; cur.u[q + 16] = r * 255; cur.u[q + 17] = g * 255; cur.u[q + 18] = b * 255; cur.u[q + 19] = (em || 0) * 255; cur.n = ++cn; };
    const tri = (a, b, c, col, em) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; need(3); for (const p of [a, b, c]) V(p[0], p[1], p[2], nx, ny, nz, col[0], col[1], col[2], em); };
    const quad = (a, b, c, d, col, em) => { tri(a, b, c, col, em); tri(a, c, d, col, em); };
    const spruce = (x, z, s) => { const y = Y(x, z) - .8, hh = s * (.92 + rr() * .25), R = s * .23, K = 6, a0 = rr() * 6.28, sn = .25 + rr() * .5, dk = .85 + rr() * .3; need(K * 6);
      for (let l = 0; l < 2; l++) { const yb = y + hh * (l ? .42 : .06), yt = y + hh * (l ? 1 : .66), r = R * (l ? .68 : 1); for (let i = 0; i < K; i++) { const A = a0 + i / K * 6.2832, B = a0 + (i + 1) / K * 6.2832, M = (A + B) / 2, n = [Math.cos(M) * .92, .39, Math.sin(M) * .92], c = [.20 * dk, .30 * dk, .27 * dk], t = [lerp(.26, .88, sn), lerp(.37, .92, sn), lerp(.34, .97, sn)]; V(x + Math.cos(B) * r, yb, z + Math.sin(B) * r, ...n, ...c); V(x + Math.cos(A) * r, yb, z + Math.sin(A) * r, ...n, ...c); V(x, yt, z, ...n, ...t); } } };
    const box = (x, y, z, ax, az, w, d, h, col, em) => { const P = (u, v, k) => [x + ax * u * w - az * v * d, y + k, z + az * u * w + ax * v * d], a = P(-1, -1, 0), b = P(1, -1, 0), c = P(1, 1, 0), e = P(-1, 1, 0), A = P(-1, -1, h), B = P(1, -1, h), C = P(1, 1, h), D = P(-1, 1, h); quad(b, a, A, B, col, em); quad(c, b, B, C, col, em); quad(e, c, C, D, col, em); quad(a, e, D, A, col, em); quad(A, D, C, B, col, em); };
    const house = (x, z, s, rot) => { const y = Y(x, z) - 1.5, ax = Math.cos(rot), az = Math.sin(rot), w = 11 * s, d = 7 * s, h = 6.5 * s, col = [[.60, .16, .13], [.60, .16, .13], [.42, .30, .20], [.88, .80, .62]][Math.floor(rr() * 4)]; box(x, y, z, ax, az, w, d, h, col);
      const P = (u, v, k) => [x + ax * u - az * v, y + k, z + az * u + ax * v], r = h + 5.2 * s, o = 1.18, sn = [.97, .98, 1], a = P(-w * o, -d * o, h - .5), b = P(w * o, -d * o, h - .5), c = P(w * o, d * o, h - .5), e = P(-w * o, d * o, h - .5), R1 = P(-w * o, 0, r), R2 = P(w * o, 0, r); quad(b, a, R1, R2, sn); quad(e, c, R2, R1, sn); tri(a, e, R1, col); tri(c, b, R2, col);
      for (const sd of [-1, 1]) for (const u of [-.55, 0, .55]) { const q = (du, k) => P(u * w + du, sd * (d + .15), k), wa = q(-1.3 * s, h * .3), wb = q(1.3 * s, h * .3), wc = q(1.3 * s, h * .72), wd = q(-1.3 * s, h * .72); quad(wa, wb, wc, wd, [1, .84, .50], 1); quad(wb, wa, wd, wc, [1, .84, .50], 1); } };
    const boxA = S.areas.map(p => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]), onA = (x, z) => S.areas.some((p, k) => { const b = boxA[k]; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return false; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; });
    const trees = [], NT = LOW ? 3200 : 9500; { const raceR = S.runs.filter(r => r.race).flatMap(r => r.q); for (let a = 0; a < NT * 14 && trees.length < NT; a++) { const p = raceR[Math.floor(rr() * raceR.length)], o = a % 3 ? all.length ? S.runs[Math.floor(rr() * S.runs.length)].q : null : null, c = o ? o[Math.floor(rr() * o.length)] : p, an = rr() * 6.28, ra = 12 + Math.pow(rr(), 1.6) * 420, x = c[0] + Math.cos(an) * ra, z = c[1] + Math.sin(an) * ra, g = gap(x, z); if (g < 3 || onA(x, z)) continue; const h = H0(x, z); if (rr() > forest(x, z, h, .2) * (g < 60 ? 1 : .55) || S.water(x, z) > .3) continue; trees.push([x, z, (11 + rr() * 8) * (h > S.tree[0] ? .7 : 1)]); } }
    for (const t of trees) spruce(t[0], t[1], t[2]);
    for (const [x, z, s, a] of S.houses) if (S.water(x, z) < .3) house(x, z, clamp(s * .30, .75, 2.1), a * .349);
    if (S.church) { const [x, z] = S.church, y = Y(x, z); box(x, y - 1, z, 1, 0, 15, 7, 9, [.95, .93, .88]); box(x - 15, y - 1, z, 1, 0, 4, 4, 24, [.95, .93, .88]); const t = y + 23; for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) tri([x - 15 + b[0] * 5, t, z + b[1] * 5], [x - 15 + a[0] * 5, t, z + a[1] * 5], [x - 15, t + 17, z], [.24, .25, .28]); }
    /* linjer */
    const LB = () => ({ f: [], c: [] }), add = (B, a, b, sa, sb, col, al) => { for (const [sd, e] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { B.f.push(a[0], a[1], a[2], b[0], b[1], b[2], sd, e, sa, sb); B.c.push(col[0] * 255, col[1] * 255, col[2] * 255, (al == null ? 1 : al) * 255); } };
    const done = (B, dyn) => { const n = B.c.length / 4, b = new ArrayBuffer(n * 44), f = new Float32Array(b), u = new Uint8Array(b); for (let i = 0; i < n; i++) { for (let k = 0; k < 10; k++) f[i * 11 + k] = B.f[i * 10 + k]; for (let k = 0; k < 4; k++) u[i * 44 + 40 + k] = B.c[i * 4 + k]; } return dyn ? { b, n } : { v: buf(gl.ARRAY_BUFFER, b), n }; };
    const WHT = [1, 1, 1];
    for (const r of S.runs) { let s = 0; r.S = [0]; const B = LB(); for (let i = 1; i < r.q.length; i++) { const a = r.q[i - 1], b = r.q[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); add(B, [a[0], Y(a[0], a[1]) + 7, a[1]], [b[0], Y(b[0], b[1]) + 7, b[1]], s, s + d, WHT); s += d; r.S.push(s); } r.len = s; if (r.c) r.g = done(B); }
    for (const l of S.lifts) { // stolpar på jämna avstånd, linan hänger mellan dem
      const cab = l.t === 'kabin', gapP = cab ? l.L / 5 : l.t === 'gondol' ? 150 : l.t === 'stol' ? 115 : 95, n = Math.max(2, Math.round(l.L / gapP)), hT = cab ? 40 : l.t === 'gondol' ? 19 : l.t === 'stol' ? 15 : 10, ux = (l.b[0] - l.a[0]) / l.L, uz = (l.b[1] - l.a[1]) / l.L; l.u = [ux, uz]; l.sp = cab ? 3 : l.t === 'ankar' ? 1.6 : 3.4; l.P = [];
      for (let i = 0; i <= n; i++) { const x = lerp(l.a[0], l.b[0], i / n), z = lerp(l.a[1], l.b[1], i / n), y = Y(x, z); l.P.push([x, y + hT, z]); box(x, y - 2, z, ux, uz, .55 * (cab ? 2 : 1), .55 * (cab ? 2 : 1), hT + 2.5, [.42, .46, .52]); box(x, y + hT, z, ux, uz, .5, l.sp + .8, .7, [.30, .33, .38]); }
      l.pos = (s, sd) => { const t = clamp(s / l.L, 0, 1) * n, i = Math.min(n - 1, t | 0), f = t - i, a = l.P[i], b = l.P[i + 1]; return [lerp(a[0], b[0], f) - uz * l.sp * sd, lerp(a[1], b[1], f) - Math.sin(f * Math.PI) * (cab ? 9 : 2.2), lerp(a[2], b[2], f) + ux * l.sp * sd]; };
      const B = LB(); for (const sd of [-1, 1]) { let p = null; const m = n * 5; for (let i = 0; i <= m; i++) { const s = i / m * l.L, q = l.pos(s, sd); if (p) add(B, p, q, s - l.L / m, s, WHT); p = q; } } l.g = done(B);
      for (const [q, k] of [[l.a, 1], [l.b, .8]]) house(q[0] - ux * 9 * (k === 1 ? 1 : -1), q[1] - uz * 9 * (k === 1 ? 1 : -1), 1.25 * k, Math.atan2(uz, ux)); }
    const fillA = (g, w) => { for (const p of S.areas) { g.beginPath(); p.forEach((q, i) => { const a = px(q); i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]); }); g.closePath(); g.fill(); if (w) { g.lineWidth = w / ms; g.stroke(); } } };
    const mr = mk(0, g => { g.strokeStyle = g.fillStyle = '#fff'; for (const r of S.runs) path(g, r.q, r.w); fillA(g, 0); }), mg = mk(0, g => { g.strokeStyle = g.fillStyle = '#fff'; for (const r of S.runs) path(g, r.q, r.w + 7, 1); fillA(g, 9); for (const l of S.lifts) if (l.t !== 'kabin') path(g, [l.a, l.b], 18); }),
      mb = mk(0, g => { g.strokeStyle = '#fff'; g.lineCap = 'round'; const dx = -L[0] / L[1], dz = -L[2] / L[1]; for (const t of trees) { const a = px(t), l = t[2] * .62 / ms; g.lineWidth = t[2] * .30 / ms; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + dx * l, a[1] + dz * l); g.stroke(); } }),
      ml = mk(0, g => { for (const r of S.runs) if (r.race) for (let i = 3; i < r.q.length; i += 6) { const a = px(r.q[i]), R = 52 / ms, G = g.createRadialGradient(a[0], a[1], 0, a[0], a[1], R); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(a[0] - R, a[1] - R, R * 2, R * 2); } });
    // fyra gråbilder blir en färgbild: varje kanal för sig, så att ingen bild behöver läsas tillbaka
    const tex = (() => { const t4 = [mr, mg, mb, ml].map(c => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; });
      const o = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, MS, MS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o, 0);
      if (!PR.m) PR.m = prog(K_VS, HDR + 'varying vec2 vU; uniform sampler2D a,b,c,d; void main(){ vec2 u=vU*.5+.5; gl_FragColor=vec4(texture2D(a,u).a,texture2D(b,u).a,texture2D(c,u).a,texture2D(d,u).a); }', ['aP']); gl.useProgram(PR.m.p); ['a', 'b', 'c', 'd'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t4[i]); gl.uniform1i(PR.m.u[n], i); });
      gl.viewport(0, 0, MS, MS); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, PR.q); attr([[0, 2, gl.FLOAT, false, 0]], 8); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); t4.forEach(t => gl.deleteTexture(t)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return o; })();
    const sol = SV.map(c => ({ v: buf(gl.ARRAY_BUFFER, new Uint8Array(c.b, 0, c.n * 20)), n: c.n }));
    WORLD = { id: area, S, Y, L, T, sol, tex, mo: [mx0, mz0, 1 / inner[2], 1 / inner[2]], add, LB, done, races: {}, dyn: gl.createBuffer(), pts: gl.createBuffer(), trees: trees.length, tris: T.reduce((n, t) => n + t.n / 3, 0) + sol.reduce((n, s) => n + s.n / 3, 0), ms: 0 };
    WORLD.ms = Math.round(performance.now() - t0); return WORLD;
  }
  /* tävlingsbanan: linjen mellan start- och målhöjden, med portarna från den riktiga bansättningen */
  function race(vid, o) {
    const w = WORLD, S = w.S, m = MOUNTAIN.get(vid), V = MOUNTAIN.VENUES[vid], r = S.runs.find(x => x.race === V.pist), zs = o.z0 != null ? o.z0 : m.zOfDrop(o.drop || m.p.race.gs), hs = o.top || m.elev(zs), hf = o.bottom || m.elev(m.zFin), key = vid + '|' + Math.round(hs) + '|' + (o.gates ? o.gates.length + ':' + (o.gates[0] ? o.gates[0][0].toFixed(4) : '') : 0); if (w.races[key]) return w.races[key];
    // de närmaste punkterna på samma höjder
    const q = r.q, cross = h => { for (let i = 1; i < q.length; i++) { const a = S.H(q[i - 1][0], q[i - 1][1]), b = S.H(q[i][0], q[i][1]); if (a >= h && b < h) return i - 1 + (a - h) / (a - b); } return h > S.H(q[0][0], q[0][1]) ? 0 : q.length - 1; };
    const i0 = cross(hs), i1 = Math.max(i0 + 5, cross(hf)), n = 90, P = []; for (let k = 0; k <= n; k++) { const t = lerp(i0, i1, k / n), i = Math.min(q.length - 2, t | 0), f = t - i, x = lerp(q[i][0], q[i + 1][0], f), z = lerp(q[i][1], q[i + 1][1], f); P.push([x, w.Y(x, z), z]); }
    const at = f => { const t = clamp(f, 0, 1) * n, i = Math.min(n - 1, t | 0), u = t - i, a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return { x: lerp(a[0], b[0], u), z: lerp(a[2], b[2], u), dx: dx / l, dz: dz / l }; };
    // åkarens höger är x i tävlingen; på kartan är det vinkelrätt mot banans riktning
    const X = 1.5, side = (p, d) => { const x = p.x - p.dz * d * X, z = p.z + p.dx * d * X; return [x, w.Y(x, z), z]; }, R = { run: r, P, pos: at, a: P[0], b: P[n], len: 0, hs, hf, gates: 0 };
    const B = w.LB(), G = w.LB(); let s = 0; const pts = []; if (o.gates && o.gates.length > 4) { let prev = null; const ks = [[0, 0], ...o.gates.map(g => [g[0], g[1]]), [1, 0]]; for (let i = 0; i < ks.length - 1; i++) for (let k = 0; k < 7; k++) { const t = k / 7, f = lerp(ks[i][0], ks[i + 1][0], t), d = lerp(ks[i][1], ks[i + 1][1], .5 - .5 * Math.cos(t * Math.PI)); pts.push(side(at(f), d)); } pts.push(side(at(1), 0)); void prev;
        for (const g of o.gates) { const p = side(at(g[0]), g[1]), c = g[2] ? [.10, .30, .95] : [.95, .12, .14]; w.add(G, p, [p[0], p[1] + 11, p[2]], g[0], g[0], c); const h = side(at(g[0]), g[1] + (g[1] > 0 ? 2.2 : -2.2)); w.add(G, [(p[0] + h[0]) / 2, p[1] + 10.4, (p[2] + h[2]) / 2], [(p[0] + h[0]) / 2, p[1] + 5.6, (p[2] + h[2]) / 2], g[0], g[0], c); w.add(G, h, [h[0], p[1] + 11, h[2]], g[0], g[0], c); R.gates++; } }
    else pts.push(...P.map(p => p.slice()));
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[2] - a[2]); w.add(B, [a[0], a[1] + 5, a[2]], [b[0], b[1] + 5, b[2]], s, s + d, [1, 1, 1]); s += d; } R.len = s; R.g = w.done(B); if (R.gates) R.gg = w.done(G);
    const lp = []; for (let i = 0; i <= 26; i++) for (const sd of [-1, 1]) { const p = at(i / 26), d = r.w / 2 / X + 1, c = side(p, sd * d); lp.push(c[0], c[1] + 11, c[2]); } R.lamps = lp;
    return w.races[key] = R;
  }

  /* ---------- kameran ---------- */
  // naturlig kubisk spline genom nycklarna: mjuk fart och mjuk acceleration
  function spline(T, Yv) { const n = T.length - 1, a = Yv, h = [], al = [], l = [1], mu = [0], z = [0], c = new Array(n + 1).fill(0), b = [], d = []; for (let i = 0; i < n; i++) h[i] = T[i + 1] - T[i]; for (let i = 1; i < n; i++) { al[i] = 3 / h[i] * (a[i + 1] - a[i]) - 3 / h[i - 1] * (a[i] - a[i - 1]); l[i] = 2 * (T[i + 1] - T[i - 1]) - h[i - 1] * mu[i - 1]; mu[i] = h[i] / l[i]; z[i] = (al[i] - h[i - 1] * z[i - 1]) / l[i]; }
    for (let j = n - 1; j >= 0; j--) { c[j] = z[j] - mu[j] * c[j + 1]; b[j] = (a[j + 1] - a[j]) / h[j] - h[j] * (c[j + 1] + 2 * c[j]) / 3; d[j] = (c[j + 1] - c[j]) / (3 * h[j]); }
    return t => { t = clamp(t, T[0], T[n]); let i = 0; while (i < n - 1 && t > T[i + 1]) i++; const q = t - T[i]; return a[i] + b[i] * q + c[i] * q * q + d[i] * q * q * q; }; }
  const DUR = 16.4, T_RACE = 8.5;   // sekunder; banan tänds när alla pister är ritade
  function flight(R) { // allt mäts från banan: u = nedför, v = åt höger när man tittar nedför
    const asp = Math.max(1, (W || 1) / (H || 1)), key = asp.toFixed(1); if (R.fl && R.flk === key) return R.fl; const S = WORLD.S, E = S.E, a = R.a, b = R.b, l = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l, vx = -uz, vz = ux, ox = (a[0] + b[0]) / 2, oz = (a[2] + b[2]) / 2, y0 = b[1], top = Math.max(...S.lifts.map(q => q.P[q.P.length - 1][1]), a[1]), hh = top - y0, st = R.pos(0), s1 = R.pos(.12), big = WORLD.id === 'are';
    const K = (u, v, y) => [ox + ux * u + vx * v, y, oz + uz * u + vz * v], pv = p => (p[0] - ox) * vx + (p[1] - oz) * vz, pu = p => (p[0] - ox) * ux + (p[1] - oz) * uz;
    // hela området ska synas först, sedan sveper kameran från ena sidan till den andra medan pisterna ritas i samma ordning
    const all = [...S.runs.flatMap(r => r.p), ...S.lifts.flatMap(q => [q.a, q.b])], vs = all.map(pv), us = all.map(pu), v0 = Math.min(...vs), v1 = Math.max(...vs), cv0 = (v0 + v1) / 2, cu = (Math.min(...us) + Math.max(...us)) / 2, hw = (v1 - v0) / 2, th = Math.tan(.36) * asp, D0 = Math.max(2900, hw * 1.04 / th), D1 = Math.min(D0, Math.max(big ? 3300 : 2500, D0 * .62)), pan = Math.max(0, hw - D1 * th * .80), sg = v1 > -v0 ? 1 : -1, yc = y0 + hh * (big ? .40 : .34), tl = big ? .30 : .44;
    R.t0 = S.runs.map(r => { const m = pv(r.p[r.p.length >> 1]); return 1.3 + (sg > 0 ? v1 - m : m - v0) / (v1 - v0) * 5.1; }); R.td = S.runs.map(r => .8 + Math.min(1, r.l / 2600) * .8); R.l0 = S.lifts.map(q => { const m = pv([(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2]); return .5 + (sg > 0 ? v1 - m : m - v0) / (v1 - v0) * 4.4; });
    const over = (x, y, z, m) => [x, Math.max(y, WORLD.Y(x, z) + m), z], e = [st.dx, st.dz], sd = -sg, keys = [ // tid, kamera, blick
      [0, K(cu + D0 * 1.10, cv0 + sg * D0 * .22, yc + D0 * tl), K(cu, cv0, yc - 40)],
      [3.3, K(cu + D1, cv0 + sg * (pan + D1 * .14), yc + D1 * tl), K(cu, cv0 + sg * pan, yc)],
      [6.5, K(cu + D1 * .94, cv0 - sg * (pan * .9 + D1 * .08), yc + D1 * tl), K(cu, cv0 - sg * pan * .9, yc)],
      [9.4, K(big ? 1700 : 1350, sd * (big ? 1150 : 900), y0 + hh * .5 + (big ? 420 : 660)), K(big ? -160 : -60, 0, y0 + hh * .18)],
      [11.7, K(-120, sd * 880, a[1] + 440), K(20, 0, lerp(y0, a[1], .42))],
      [13.6, [a[0] - e[0] * 560 - e[1] * 330 * sd, a[1] + 400, a[2] - e[1] * 560 + e[0] * 330 * sd], [a[0] + e[0] * 190, a[1] - 60, a[2] + e[1] * 190]],
      [15.2, over(a[0] - e[0] * 175 - e[1] * 40 * sd, a[1] + 95, a[2] - e[1] * 175 + e[0] * 40 * sd, 62), [s1.x, WORLD.Y(s1.x, s1.z) + 4, s1.z]],
      [DUR, over(a[0] - e[0] * 34, a[1] + 15, a[2] - e[1] * 34, 13), [s1.x, WORLD.Y(s1.x, s1.z) + 1, s1.z]]];
    const T = keys.map(k => k[0]), ch = []; for (let i = 0; i < 3; i++) { ch.push(spline(T, keys.map(k => k[1][i]))); ch.push(spline(T, keys.map(k => k[2][i]))); }
    // aldrig för nära marken: lyftet räknas ut i förväg och jämnas ut
    const N = 160, up = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { const t = i / N * DUR, x = ch[0](t), y = ch[2](t), z = ch[4](t); let g = -1e9; for (const [p, q] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]]) g = Math.max(g, WORLD.Y(x + p, z + q)); up[i] = Math.max(0, g + lerp(70, 9, ss(DUR - 2.4, DUR, t)) - y); }
    const wd = 16, mx = up.map((_, i) => { let m = 0; for (let k = -wd; k <= wd; k++) m = Math.max(m, up[clamp(i + k, 0, N)]); return m; });   // högsta lyftet i närheten …
    for (let r = 0; r < 3; r++) { const q = mx.slice(); for (let i = 0; i <= N; i++) { let a = 0, n = 0; for (let k = -5; k <= 5; k++) { a += q[clamp(i + k, 0, N)]; n++; } mx[i] = a / n; } }   // … utjämnat i tid
    const lift = spline(Array.from(mx, (_, i) => i).filter(i => i % 8 === 0).map(i => i / N * DUR), Array.from(mx).filter((_, i) => i % 8 === 0));
    const eye = t => [ch[0](t), ch[2](t) + lift(t) * (1 - ss(DUR - 1.8, DUR, t)), ch[4](t)]; R.up = Math.max(...up);
    R.flk = key; return R.fl = { eye, look: t => [ch[1](t), ch[3](t), ch[5](t)], E };
  }
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function camera(eye, look, w, h, fov) { const f = nrm([look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]]), r = nrm(crs(f, [0, 1, 0])), u = crs(r, f), fl = 1 / Math.tan(fov / 2), mn = Math.min(w, h), sx = fl * mn / w, sy = fl * mn / h, n = 3, F = 70000, A = -(F + n) / (F - n), B = -2 * F * n / (F - n), tx = -dot(r, eye), ty = -dot(u, eye), tz = dot(f, eye);
    const m = new Float32Array([r[0] * sx, u[0] * sy, -f[0] * A, f[0], r[1] * sx, u[1] * sy, -f[1] * A, f[1], r[2] * sx, u[2] * sy, -f[2] * A, f[2], tx * sx, ty * sy, tz * A + B, -tz]); return { m, eye, f, r, u, tn: [1 / sx, 1 / sy], px: fl * mn / 2, w, h }; }
  const project = (C, p) => { const m = C.m, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w < 4) return null; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * C.w, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * C.h, w]; };
  const hidden = (C, p) => { const e = C.eye, n = 22; for (let i = 2; i < n; i++) { const t = i / n, x = lerp(e[0], p[0], t), z = lerp(e[2], p[2], t); if (WORLD.Y(x, z) > lerp(e[1], p[1], t) + 6) return true; } return false; };

  /* ---------- rita ---------- */
  function attr(L, st) { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); for (const [i, n, t, nm, o] of L) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nm, st, o); } }
  const LOOK = { // solen, himmelsljuset, horisonten, zenit, dis
    dag: { sun: [1.62, 1.38, 1.08], amb: [.24, .36, .62], hor: [.44, .64, .98], zen: [.030, .13, .52], fog: 1 / 46000, dusk: 0 },
    mulet: { sun: [.74, .74, .76], amb: [.46, .51, .60], hor: [.56, .62, .72], zen: [.28, .35, .47], fog: 1 / 17000, dusk: 0 },
    kvall: { sun: [.66, .32, .28], amb: [.12, .16, .36], hor: [.44, .20, .25], zen: [.028, .04, .13], fog: 1 / 26000, dusk: 1 } };
  const lookOf = k => LOOK[k === 'dusk' ? 'kvall' : k === 'cloud' || k === 'snow' ? 'mulet' : 'dag'];
  function render(st) { // st: {eye, look, R, lk, t, lifts, runs, race, gates, fov}
    const w = WORLD, S = w.S, lk = st.lk, C = camera(st.eye, st.look, W, H, st.fov || .72); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    const lakeY = S.H(w.S.lifts[0].a[0], w.S.lifts[0].a[1]) * S.E, com = u => { gl.uniformMatrix4fv(u.uVP, false, C.m); if (u.uCam) gl.uniform3fv(u.uCam, C.eye); if (u.uL) gl.uniform3fv(u.uL, w.L); if (u.uSun) gl.uniform3fv(u.uSun, lk.sun); if (u.uAmb) gl.uniform3fv(u.uAmb, lk.amb); if (u.uHor) gl.uniform3fv(u.uHor, lk.hor); if (u.uZen) gl.uniform3fv(u.uZen, lk.zen); if (u.uFog) gl.uniform2f(u.uFog, lk.fog, lakeY); if (u.uDusk) gl.uniform1f(u.uDusk, lk.dusk); };
    // himlen
    gl.disable(gl.DEPTH_TEST); let P = PR.k, u = P.u; gl.useProgram(P.p); gl.uniform3fv(u.uR, C.r); gl.uniform3fv(u.uU, C.u); gl.uniform3fv(u.uF, C.f); gl.uniform3fv(u.uL, w.L); gl.uniform3fv(u.uSun, lk.sun); gl.uniform3fv(u.uHor, lk.hor); gl.uniform3fv(u.uZen, lk.zen); gl.uniform2fv(u.uTn, C.tn); gl.uniform1f(u.uT, st.t); gl.bindBuffer(gl.ARRAY_BUFFER, PR.q); attr([[0, 2, gl.FLOAT, false, 0]], 8); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // föremål först, sedan terrängen: närmaste ytan först sparar arbete
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); P = PR.s; gl.useProgram(P.p); com(P.u); for (const s of w.sol) { gl.bindBuffer(gl.ARRAY_BUFFER, s.v); attr([[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16]], 20); gl.drawArrays(gl.TRIANGLES, 0, s.n); }
    P = PR.t; gl.useProgram(P.p); com(P.u); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, w.tex); gl.uniform1i(P.u.uMask, 0); gl.uniform4fv(P.u.uMO, w.mo); for (let i = w.T.length - 1; i >= 0; i--) { const r = w.T[i]; gl.bindBuffer(gl.ARRAY_BUFFER, r.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, r.i); attr([[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16]], 20); gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_SHORT, 0); }
    // linjer ovanpå
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); P = PR.l; u = P.u; gl.useProgram(P.p); com(u); gl.uniform2f(u.uRes, W / 2, H / 2); gl.uniform1f(u.uFogL, lk.fog * .9); const dp = Math.min(W, H) / 400;
    const line = (g, wd, mn, mx, col, rv) => { gl.uniform4f(u.uW, wd, mn * dp, mx * dp, C.px); gl.uniform4fv(u.uCol, col); gl.uniform4fv(u.uRv, rv); gl.drawArrays(gl.TRIANGLES, 0, g.n); }, bind = v => { gl.bindBuffer(gl.ARRAY_BUFFER, v); attr([[0, 3, gl.FLOAT, false, 0], [1, 3, gl.FLOAT, false, 12], [2, 4, gl.FLOAT, false, 24], [3, 4, gl.UNSIGNED_BYTE, true, 40]], 44); };
    const ra = st.race || 0; S.runs.forEach((r, i) => { if (!r.g) return; const k = st.runs(i), a = (r.rk && st.rr && r.rk === st.rr.race ? 1 - ra : 1 - ra * .35) * (st.lines == null ? 1 : st.lines), tk = r.n ? 1 : .62; if (k <= 0) return; const hd = k >= 1 ? 1e6 : r.len * sm(k); bind(r.g.v); line(r.g, 15 * tk, 3.4 * tk, 13 * tk, [1, 1, 1, .92 * a], [hd, 40, 0, 1e5]); line(r.g, 9.5 * tk, 2.1 * tk, 9 * tk, [...COL[r.c], a], [hd, 60, 0, 1e5]); });
    S.lifts.forEach((l, i) => { const k = st.lifts(i); if (k <= 0) return; const hd = k >= 1 ? 1e6 : l.L * sm(k); bind(l.g.v); line(l.g, 1.2, 1, 4, lk.dusk ? [.75, .80, .92, .95] : [.27, .24, .42, .95], [hd, 50, 0, 1e5]); });
    if (st.R && ra > 0) { const R = st.R, hd = ra >= 1 ? 1e6 : R.len * sm(ra); bind(R.g.v); const al = st.lines == null ? 1 : st.lines; line(R.g, 6, 4.4, 8, [.10, .08, .02, .5 * al], [hd, 60, 0, 1e5]); line(R.g, 3.4, 2.6, 5, [...GOLD, al], [hd, 70, (st.t * 150) % 1e5, 1e5]); if (R.gg && st.gates > 0) { gl.depthMask(true); bind(R.gg.v); line(R.gg, 1.1, 1.5, 6, [1, 1, 1, 1], [st.gates, .02, 0, 1]); gl.depthMask(false); } }
    // stolar, byglar och kabiner som går runt
    const B = w.LB(); S.lifts.forEach((l, i) => { const k = st.lifts(i); if (k < 1) return; const cab = l.t === 'kabin', sp = cab ? l.L : l.t === 'gondol' ? 95 : l.t === 'stol' ? 42 : 30, v = cab ? 14 : 8, n = Math.floor(l.L / sp), dc = lk.dusk ? [.95, .82, .55] : [.12, .15, .24]; if (cab) { const f = .5 - .5 * Math.cos(st.t * .22 + 1); for (const [q, sd] of [[f, 1], [1 - f, -1]]) { const p = l.pos(q * l.L, sd); w.add(B, p, [p[0], p[1] - 7, p[2]], 0, 0, [.2, .22, .28]); w.add(B, [p[0] - l.u[0] * 5, p[1] - 12, p[2] - l.u[1] * 5], [p[0] + l.u[0] * 5, p[1] - 12, p[2] + l.u[1] * 5], 0, 0, [.85, .14, .12]); w.add(B, [p[0] - l.u[0] * 5, p[1] - 9, p[2] - l.u[1] * 5], [p[0] + l.u[0] * 5, p[1] - 9, p[2] + l.u[1] * 5], 0, 0, [.95, .95, .98]); } return; }
      for (const sd of [-1, 1]) for (let j = 0; j < n; j++) { const s = (((j * sp + sd * st.t * v) % (n * sp)) + n * sp) % (n * sp), p = l.pos(s, sd), d = Math.hypot(p[0] - C.eye[0], p[2] - C.eye[2]); if (d > 5200) continue; if (l.t === 'gondol') { w.add(B, p, [p[0], p[1] - 4, p[2]], 0, 0, dc); for (const k of [5, 6.6]) w.add(B, [p[0] - l.u[0] * 1.8, p[1] - k, p[2] - l.u[1] * 1.8], [p[0] + l.u[0] * 1.8, p[1] - k, p[2] + l.u[1] * 1.8], 0, 0, k > 6 ? [.82, .13, .12] : [.93, .95, .98]); continue; } const L2 = l.t === 'stol' ? 6 : 5; w.add(B, p, [p[0], p[1] - L2, p[2]], 0, 0, dc, .9); if (l.t === 'stol') w.add(B, [p[0] - l.u[1] * 1.6, p[1] - L2, p[2] + l.u[0] * 1.6], [p[0] + l.u[1] * 1.6, p[1] - L2, p[2] - l.u[0] * 1.6], 0, 0, dc); } });
    if (B.c.length) { const d = w.done(B, true); gl.bindBuffer(gl.ARRAY_BUFFER, w.dyn); gl.bufferData(gl.ARRAY_BUFFER, d.b, gl.DYNAMIC_DRAW); bind(w.dyn); line(d, 1.5, 1.25, 7, [1, 1, 1, 1], [1e6, 1, 0, -1]); }
    // ljuspunkter: linjernas spets, strålkastarna på kvällen
    const Q = [], pt = (p, c, a) => Q.push(p[0], p[1], p[2], c[0], c[1], c[2], a); S.runs.forEach((r, i) => { const k = st.runs(i); if (!r.g || k <= 0 || k >= 1) return; const s = r.len * sm(k); let j = 1; while (j < r.S.length - 1 && r.S[j] < s) j++; const p = r.q[j]; pt([p[0], w.Y(p[0], p[1]) + 9, p[1]], COL[r.c].map(v => v * .6 + .4), 1); }); S.lifts.forEach((l, i) => { const k = st.lifts(i); if (k > 0 && k < 1) pt(l.pos(l.L * sm(k), 0), [1, .95, .8], 1); });
    if (st.R && ra > 0 && ra < 1) { const p = st.R.pos(sm(ra)); pt([p.x, w.Y(p.x, p.z) + 9, p.z], [1, .88, .4], 1.3); } if (lk.dusk && st.R) for (let i = 0; i < st.R.lamps.length; i += 3) pt([st.R.lamps[i], st.R.lamps[i + 1], st.R.lamps[i + 2]], [1, .86, .58], .75);
    if (Q.length) { P = PR.p; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, C.m); gl.uniform2f(P.u.uSz, 46 * C.px, 44 * dp); gl.uniform1f(P.u.uA, 1); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, w.pts); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Q), gl.DYNAMIC_DRAW); attr([[0, 3, gl.FLOAT, false, 0], [1, 4, gl.FLOAT, false, 12]], 28); gl.drawArrays(gl.POINTS, 0, Q.length / 7); }
    gl.depthMask(true); gl.disable(gl.BLEND); return C;
  }
  /* skyltarna: ritas på en egen duk ovanpå, med stolpe ned till platsen */
  const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const css = c => `rgb(${c.map(v => Math.round(v * 255)).join()})`;
  function signs(st) { const w = WORLD, S = w.S, L = [], at = (x, z, up) => [x, w.Y(x, z), z, up], ra = st.race > 0; S.lifts.forEach((l, i) => { if (!l.n) return; const m = S.main.includes(l.n), n = l.P.length - 1, p = l.P[Math.round(n * .62)]; L.push({ k: 'l' + i, p: [p[0], p[1], p[2], 85], t: l.n, i: l.t, c: [.16, .20, .30], a: st.lifts(i) >= .7 && (m || (!ra && (!st.lage || st.lage(i) < 2))) ? 1 : 0, o: (m ? 2.2 : 1) + (st.lage ? 1.5 * clamp(1 - st.lage(i) / 1.6, 0, 1) : 0), z: m ? .95 : .85 }); });
    S.runs.forEach((r, i) => { if (!r.lab || r.l < (S.minLab || 0)) return; const q = r.q[Math.round(r.q.length * .45)], age = st.age ? st.age(i) : 0, own = r.rk && st.rr && r.rk === st.rr.race; L.push({ k: 'r' + i, p: at(q[0], q[1], 62), t: r.n, z: .9, dot: COL[r.c], a: st.runs(i) >= .5 && !(ra && own) && (age < 1.9 || r.l > (ra ? 1300 : 1400)) ? 1 : 0, o: st.age ? 1.5 + 2.4 * clamp(1 - age / 1.6, 0, 1) + Math.min(.7, r.l / 4000) : 1 + r.l / 4000 }); });
    S.peaks.forEach((p, i) => L.push({ k: 'p' + i, p: at(p.x, p.z, p.x < -9000 ? 500 : 150), t: p.n, sub: p.sub || '', c: null, a: 1, o: 1, z: 1 }));
    if (st.R && st.race > 0) { const R = st.R; L.push({ k: 'st', p: [...R.a, 75], t: 'Start', sub: Math.round(R.hs) + ' m', c: [.05, .42, .22], a: 1, o: 6, z: 1.08 }, { k: 'ma', p: [...R.b, 75], t: 'Mål', sub: Math.round(R.hf) + ' m', c: [.72, .10, .12], a: st.race > .85 ? 1 : 0, o: 5, z: 1.08 }); }
    return L; }
  function labels(g, C, st, A, scale, fade) { const dt = clamp(st.t - (A.$t == null ? st.t - .016 : A.$t), 0, .1); A.$t = st.t; const kf = v => 1 - Math.exp(-dt * v), w = C.w / scale, h = C.h / scale, box = [], L = signs(st).map(l => { const m = A[l.k]; if (m && m.on) l.o += 1.1; return l; }).sort((a, b) => b.o - a.o), max = Math.round(clamp(w * h / (st.race > 0 && st.age ? 60000 : 44000), 4, 14)), late = []; let shown = 0; g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, w, h); g.textBaseline = 'middle'; if (fade != null) { box.push([w - 66, 38, 140, 56]); box.push([w / 2, h - 66, w, 132 + 30]); if (st.t < 4.2) box.push([w * .3, h - 130, w * .6, 150]); }   // skyltar läggs aldrig under Hoppa över
    for (const l of L) { const foot = project(C, l.p), head = project(C, [l.p[0], l.p[1] + l.p[3], l.p[2]]); let on = l.a * (fade == null ? 1 : fade); if (!foot || !head) on = 0; let x = 0, y = 0, fx = 0, fy = 0, bw = 0, bh = 0; const fs = Math.round(13.5 * (l.z || 1) * clamp(w / 380, .85, 1.25));
      if (on) { fx = foot[0] / scale; fy = foot[1] / scale; x = head[0] / scale; y = Math.min(head[1] / scale, fy - 26); y = Math.max(y, fy - 62); if (fx < -20 || fx > w + 20 || fy < 10 || fy > h + 40 || foot[2] < 90) on = 0; else if (hidden(C, [l.p[0], l.p[1] + 14, l.p[2]])) on = 0; }
      g.font = `700 ${fs}px Fredoka, system-ui, sans-serif`; const tw = g.measureText(l.t).width, sw = l.sub ? g.measureText(' ' + l.sub).width : 0, ic = l.i || l.dot ? fs + 5 : 0; bw = tw + sw + ic + 18; bh = fs + 12;
      if (on) { x = clamp(x, bw / 2 + 6, w - bw / 2 - 6); let ok = false; if (shown < max) for (let k = 0; k < 4 && !ok; k++) { const yy = y - k * (bh + 5); if (yy < bh) break; if (!box.some(b => Math.abs(b[0] - x) < (b[2] + bw) / 2 + 4 && Math.abs(b[1] - yy) < (b[3] + bh) / 2 + 3)) { y = yy; ok = true; } } if (!ok) on = 0; else { shown++; box.push([x, y, bw, bh]); } }
      const m = A[l.k] || (A[l.k] = { a: 0, x, y }); m.on = on > 0; m.a += ((on > 0 ? on : 0) - m.a) * (st.still ? 1 : kf(on > 0 ? 9 : 20)); if (on) { if (m.a < .2 || Math.hypot(m.x - x, m.y - y) > 160) { m.x = x; m.y = y; } const mv = st.still ? 1 : kf(26); m.x += (x - m.x) * mv; m.y += (y - m.y) * mv; m.fx = fx; m.fy = fy; } if (m.a < .02 || m.fx == null) continue; late.push([l, m, fs, tw, ic, bw, bh]); }
    for (const [l, m, , , , , bh] of late) { const s = .82 + .18 * m.a; g.globalAlpha = m.a; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(m.fx, m.fy); g.lineTo(m.x, m.y + bh / 2 * s); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(m.fx, m.fy, 2.6, 0, 7); g.fill(); }
    for (const [l, m, fs, tw, ic, bw, bh] of late) { g.font = `700 ${fs}px Fredoka, system-ui, sans-serif`;
      g.globalAlpha = m.a; const s = .82 + .18 * m.a;
      g.save(); g.translate(m.x, m.y); g.scale(s, s); g.shadowColor = 'rgba(8,15,40,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.fillStyle = l.c ? css(l.c) : 'rgba(255,255,255,.96)'; rrect(g, -bw / 2, -bh / 2, bw, bh, bh / 2); g.fill(); g.shadowColor = 'transparent'; let tx = -bw / 2 + 9; g.textAlign = 'left';
      if (l.dot) { g.fillStyle = css(l.dot); g.beginPath(); g.arc(tx + fs / 2 - 1, 0, fs * .42, 0, 7); g.fill(); tx += ic; } else if (l.i) { const m2 = tx + fs / 2; g.strokeStyle = g.fillStyle = '#ffd34d'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(m2 - fs * .5, -fs * .42); g.lineTo(m2 + fs * .5, -fs * .58); g.moveTo(m2, -fs * .5); g.lineTo(m2, fs * .22); if (l.i === 'ankar') { g.moveTo(m2 - fs * .4, fs * .16); g.quadraticCurveTo(m2, fs * .62, m2 + fs * .4, fs * .16); } else if (l.i === 'stol') { g.moveTo(m2 - fs * .42, fs * .02); g.lineTo(m2 - fs * .42, fs * .34); g.lineTo(m2 + fs * .42, fs * .34); g.moveTo(m2 - fs * .42, fs * .02); g.lineTo(m2 + fs * .42, fs * .02); } g.stroke(); if (l.i === 'kabin' || l.i === 'gondol') { rrect(g, m2 - fs * .42, -fs * .12, fs * .84, fs * .62, 3); g.fill(); } tx += ic; }
      g.fillStyle = l.c ? '#fff' : '#14213d'; g.fillText(l.t, tx, 1); if (l.sub) { g.globalAlpha = m.a * .82; g.fillText(' ' + l.sub, tx + tw, 1); } g.restore(); }
    g.globalAlpha = 1; }

  /* ---------- drönarflygningen ---------- */
  let UI = null;
  const can = () => typeof MOUNTAIN !== 'undefined' && !!window.WebGLRenderingContext;
  // lugna rörelser: valt i inställningarna eller i telefonen (svaga enheter har lugnt som standard men klarar flygturen i lägre upplösning)
  const calm = () => { let m = ''; try { m = JSON.parse(lsGet('style') || '{}').motion || ''; } catch (e) {} const weak = document.body.classList.contains('bs-weak'); return m === 'av' || (m === 'lugn' && !weak) || (m !== 'full' && !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  // o: {venue, title, sub, facts:[…], gates, drop, z0, wx, prep(), onEnd(), alive()}
  async function intro(o) {
    if (UI) close(true); const u = UI = { o, t: 0, last: 0, raf: 0, A: {}, ema: 14, q: 1, done: false, state: 'laddar' }, el = u.el = document.createElement('div'); el.className = 'fk' + (o.wx === 'dusk' ? ' fk-n' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Flygtur över ' + o.title);
    el.innerHTML = `<div class="fk-c"></div><canvas class="fk-o"></canvas><div class="fk-v"></div><div class="fk-t"><small>${esc(o.kick || '')}</small><b>${esc(o.title)}</b><span>${esc(o.sub || '')}</span></div><div class="fk-f">${(o.facts || []).map(f => `<div><b>${esc(f[1])}</b><small>${esc(f[0])}</small></div>`).join('')}</div><button class="fk-s" type="button">Hoppa över ›</button><div class="fk-k"></div><div class="fk-w"></div>`;
    document.body.appendChild(el); el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { unlockAudio(); } catch (er) {} skip(); }); el.addEventListener('click', e => e.stopPropagation()); u.key = e => { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); skip(); } }; document.addEventListener('keydown', u.key);
    const wait = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
    try { const ar = areaOf(o.venue), ld = DATA[ar] ? null : load(ar); await wait(); if (o.prep) o.prep(); await wait(); if (ld) await Promise.race([ld, new Promise((_, n) => setTimeout(() => n(new Error('höjddata dröjer')), 6000))]); if (UI !== u || u.done) return; if (!init()) throw new Error('ingen WebGL'); build(ar); u.R = race(o.venue, o); u.fl = flight(u.R); el.querySelector('.fk-c').appendChild(cv); el.querySelector('.fk-k').textContent = WORLD.S.src; u.ov = el.querySelector('.fk-o'); u.og = u.ov.getContext('2d'); size(u); await wait(); }
    catch (e) { try { console.warn('fjallkarta:', e && e.message); } catch (_) {} if (UI === u) close(true); return; }
    if (UI !== u || u.done) return; u.state = 'flyger'; el.classList.add('fk-on'); wind(u); u.last = performance.now(); u.raf = requestAnimationFrame(step); }
  function size(u) { const r = u.el.getBoundingClientRect(), w = Math.max(200, r.width), h = Math.max(200, r.height), d = Math.min(window.devicePixelRatio || 1, LOW ? 1.25 : 2, Math.sqrt((LOW ? .8e6 : 1.9e6) / (w * h))) * u.q; W = cv.width = Math.round(w * d); H = cv.height = Math.round(h * d); const o = Math.min(window.devicePixelRatio || 1, 2.5); u.ov.width = Math.round(w * o); u.ov.height = Math.round(h * o); u.os = o; u.w = w; u.h = h; }
  const stateAt = (u, t) => ({ eye: u.fl.eye(t), look: u.fl.look(t), R: u.R, lk: lookOf(u.o.wx), t, lifts: i => (t - u.R.l0[i]) / 1.2, runs: i => (t - u.R.t0[i]) / u.R.td[i], age: i => t - u.R.t0[i] - u.R.td[i] * .5, lage: i => t - u.R.l0[i] - .85, race: clamp((t - T_RACE) / 2.1, 0, 1), gates: (t - T_RACE - .4) / 2.3, lines: 1 - ss(DUR - 2.7, DUR - 1.2, t), rr: u.R.run });
  function step(now) { const u = UI; if (!u || u.done) return; u.raf = requestAnimationFrame(step); const ms = now - u.last; u.last = now; if (u.o.alive && !u.o.alive()) { close(true); return; } if (lost || gl.isContextLost()) { close(true); return; }
    u.t += Math.min(.05, Math.max(0, ms) / 1000); frame(u); if (ms > 0 && ms < 200) { u.ema += (ms - u.ema) * .08; if (u.ema > 27 && u.q > .5 && u.t > .6) { u.q *= .8; u.ema = 16; size(u); } }
    if (u.t >= DUR - .45 && !u.wh) { u.wh = 1; u.el.classList.add('fk-end'); } if (u.t >= DUR) finish(); }
  function frame(u) { const t = u.t, r = u.el.getBoundingClientRect(); if (Math.abs(r.width - u.w) > 2 || Math.abs(r.height - u.h) > 2) size(u); const st = stateAt(u, t), C = render(st), C2 = { ...C, w: u.ov.width, h: u.ov.height }; labels(u.og, C2, st, u.A, u.os, 1 - ss(DUR - 2.5, DUR - 1.4, t)); const c = u.el.classList; c.toggle('fk-a', t > .25 && t < 4.2); c.toggle('fk-b', t > T_RACE && t < DUR - 1.9); u.fr = (u.fr || 0) + 1; }
  function wind(u) { try { if (sfxOff() || !AC || AC.state !== 'running') return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = noiseBuf(2); s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(420, t + DUR - 4.4); f.frequency.exponentialRampToValueAtTime(1500, t + DUR - 1); f.frequency.exponentialRampToValueAtTime(400, t + DUR + .5); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.045, t + 1.5); g.gain.linearRampToValueAtTime(.05, t + DUR - 3.9); g.gain.linearRampToValueAtTime(.13, t + DUR - 1.2); g.gain.linearRampToValueAtTime(.0001, t + DUR + .7); s.connect(f).connect(g).connect(AC.destination); s.start(t); s.stop(t + DUR + .8); u.snd = { s, g }; } catch (e) {} }
  function skip() { const u = UI; if (!u || u.done) return; if (u.state !== 'flyger') { finish(); return; } finish(); }
  function finish() { const u = UI; if (!u || u.done) return; u.done = true; cancelAnimationFrame(u.raf); u.el.classList.add('fk-out'); try { if (u.snd) { const t = AC.currentTime; u.snd.g.gain.cancelScheduledValues(t); u.snd.g.gain.setTargetAtTime(0, t, .12); u.snd.s.stop(t + .6); } } catch (e) {} const cb = u.o.onEnd; if (cb) { try { cb(); } catch (e) {} } setTimeout(() => { if (UI === u) close(); else u.el.remove(); }, 420); }
  function close(cbk) { const u = UI; if (!u) return; UI = null; cancelAnimationFrame(u.raf); document.removeEventListener('keydown', u.key); u.el.remove(); try { if (u.snd) u.snd.s.stop(); } catch (e) {} if (cbk && !u.done) { u.done = true; if (u.o.onEnd) try { u.o.onEnd(); } catch (e) {} } if (!cardOn()) free(); }

  /* ---------- den levande kartan i menyn ---------- */
  let CARD = null; const cardOn = () => !!(CARD && CARD.c.isConnected);
  function card(c, venue, t) { // ritar på menyns duk; false = inte redo (då ritas den enkla förhandsvisningen)
    if (!can() || UI) return !!UI; const ar = areaOf(venue); if (!DATA[ar]) { load(ar).catch(() => { if (CARD) CARD.bad = 1; }); return false; } if (!CARD || CARD.c !== c) CARD = { c, A: {}, n: 0, o: document.createElement('canvas') }; if (CARD.bad) return false; if (++CARD.n < 3) return false;
    try { if (!init()) { CARD.bad = 1; return false; } if (lost || gl.isContextLost()) { CARD.bad = 1; free(); return false; } build(ar); const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(Math.max(200, r.width) * d), h = Math.round(w * c.height / c.width), g = c.getContext('2d'); if (CARD.v !== venue) { CARD.v = venue; CARD.A = {}; } if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } W = w; H = h;
      const R = race(venue, {}), still = calm(), a = still ? .25 : Math.sin(t * .20) * .62, S = WORLD.S, mt = [...S.runs.flatMap(q => q.p), ...S.lifts.flatMap(q => [q.a, q.b])], mx = mt.map(p => p[0]), mz = mt.map(p => p[1]), cx = (Math.min(...mx) + Math.max(...mx)) / 2, cz = (Math.min(...mz) + Math.max(...mz)) / 2, hw = Math.hypot(Math.max(...mx) - cx, Math.max(...mz) - cz) * .86, ux = R.b[0] - R.a[0], uz = R.b[2] - R.a[2], b = Math.atan2(uz, ux) + a, D = hw / (Math.tan(.36) * Math.max(1, w / h)), cy = WORLD.Y(cx, cz);
      const st = { eye: [cx + Math.cos(b) * D, cy + D * .46, cz + Math.sin(b) * D], look: [cx, cy - 20, cz], R, lk: LOOK.dag, t, lifts: () => 1, runs: () => 1, race: 1, gates: 0, rr: R.run, still: CARD.n < 6 }, C = render(st), o = CARD.o; if (o.width !== w || o.height !== h) { o.width = w; o.height = h; } labels(o.getContext('2d'), C, st, CARD.A, d); if (c.dataset.fk !== '1') { c.dataset.fk = '1'; c.height = Math.round(c.width = w) * 0 + h; } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0, c.width, c.height); g.drawImage(o, 0, 0, c.width, c.height); return true; }
    catch (e) { try { console.warn('fjallkarta:', e && e.message); } catch (_) {} CARD.bad = 1; free(); return false; } }
  setInterval(() => { if (CARD && !CARD.c.isConnected) { CARD = null; if (!UI) free(); } }, 1500);   // grafikminnet tillbaka när menyn stängs

  const s = document.createElement('style'); s.textContent = `
.fk{position:fixed;top:0;right:0;bottom:0;left:0;z-index:8800;background:linear-gradient(#2b5fae,#a9c8ee 62%,#eef4fb);overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;color:#fff;cursor:pointer}
.fk-n{background:linear-gradient(#141a3a,#8a4a5c 68%,#3a3350)}
.fk-c,.fk-c canvas,.fk-o,.fk-v,.fk-w{position:absolute;top:0;left:0;width:100%;height:100%}
.fk-c{opacity:0;transition:opacity .7s}.fk-on .fk-c{opacity:1}
.fk-v{background:linear-gradient(rgba(8,18,48,.16),rgba(8,18,48,0) 18%,rgba(8,18,48,0) 60%,rgba(8,18,48,.60));pointer-events:none}
.fk-t{position:absolute;left:22px;right:22px;bottom:calc(74px + env(safe-area-inset-bottom));transform:translateY(14px);opacity:0;transition:opacity .6s,transform .6s;text-shadow:0 2px 14px rgba(5,12,36,.55)}
.fk-t small{display:block;font-size:14px;font-weight:600;letter-spacing:.04em;opacity:.95}.fk-t b{display:block;font-size:clamp(40px,12vw,68px);line-height:1.12;font-weight:700;margin:11px 0 4px}.fk-t span{font-size:18px;font-weight:500}
.fk:not(.fk-on) .fk-t,.fk-a .fk-t{opacity:1;transform:none}
.fk-f{position:absolute;left:16px;right:16px;bottom:calc(66px + env(safe-area-inset-bottom));display:flex;justify-content:center;flex-wrap:wrap;gap:8px;opacity:0;transform:translateY(14px);transition:opacity .5s,transform .5s}
.fk-f div{min-width:74px;padding:9px 13px;border-radius:14px;background:rgba(10,20,52,.66);text-align:center}.fk-f b{display:block;font-size:19px;font-weight:700;line-height:1.15;font-variant-numeric:tabular-nums}.fk-f small{font-size:12.5px;opacity:.88}
.fk-b .fk-f{opacity:1;transform:none}
.fk-s{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top));padding:10px 16px;min-height:44px;border-radius:22px;border:0;background:rgba(10,20,52,.6);color:#fff;font:600 15px Fredoka,system-ui,sans-serif}
.fk-k{position:absolute;left:14px;right:14px;bottom:calc(12px + env(safe-area-inset-bottom));font-size:11px;line-height:1.35;opacity:.86;text-align:center;text-shadow:0 1px 4px rgba(5,12,36,.7)}
.fk-w{background:#fff;opacity:0;pointer-events:none;transition:opacity .42s ease-in}.fk-end .fk-w{opacity:1}
.fk-out{opacity:0;transition:opacity .4s ease-out;pointer-events:none}`; document.head.appendChild(s);

  return { can, calm, intro, skip, card, load, close: () => close(true), active: () => !!UI && !UI.done, DUR,
    __test: (typeof DEV !== 'undefined' && DEV) ? { ui: () => UI, step: t => { cancelAnimationFrame(UI.raf); UI.t = t; frame(UI); }, world: () => WORLD, build, race, flight, init, H: hM, at: t => { UI.t = t; UI.A = {}; cancelAnimationFrame(UI.raf); for (let i = 0; i < 4; i++) { const st = stateAt(UI, t); st.still = 1; if (i < 3) { labels(UI.og, { ...camera(st.eye, st.look, W, H, .72), w: UI.ov.width, h: UI.ov.height }, st, UI.A, UI.os, 1 - ss(DUR - 2.5, DUR - 1.4, t)); } } frame(UI); }, gl: () => gl, stat: () => WORLD && ({ ms: WORLD.ms, tris: WORLD.tris, trees: WORLD.trees }) } : undefined };
})();

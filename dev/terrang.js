/* =====================================================================
   terrang.js – den uppmätta terrängen i Björnrike och Åre, gemensam för
   tävlingen (mountain.js) och 3D-pistkartan (fjallkarta.js)
   • höjder: hojd-bj.bin och hojd-are.bin (12 m mellan punkterna närmast,
     glesare ut till horisonten). Hämtas när slalom öppnas.
     Källa: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0.
   • pister, liftar och hus: pistdata.js, © OpenStreetMap-bidragsgivare, ODbL
   Koordinater: x = meter öster, z = meter söder om dalstationen, höjd i m ö.h.
   ===================================================================== */
'use strict';
const TERR = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const DATA = {}, loading = {}, KART = {}, GAP = {};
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
  function H(a, x, z) { const Y = DATA[a], d = inset(Y[0], x, z); if (d >= 500) return samp(Y[0], x, z); const f = samp(Y[1], x, z); return d <= 0 ? f : f + (samp(Y[0], x, z) - f) * sm(d / 500); }
  function water(a, x, z) { const Y = DATA[a], L = inset(Y[0], x, z) > 0 ? Y[0] : Y[1], i = Math.round((x - L.x0) / L.s), j = Math.round((z - L.z0) / L.s); return i >= 0 && j >= 0 && i < L.nx && j < L.nz && !!L.w[j * L.nx + i]; }

  /* ---------- kartan: raderna i pistdata.js blir pister, liftar, ytor och hus ---------- */
  const TYP = { chair_lift: 'stol', cable_car: 'kabin', gondola: 'gondol' }, plen = p => p.reduce((n, q, i) => i ? n + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
  function karta(id) {
    if (KART[id]) return KART[id]; const D = PISTDATA[id], pts = s => s.split(' ').map(q => q.split(',').map(Number)), runs = [], lifts = [], areas = [], lab = {};
    for (const row of D.karta.split('\n')) { const [k, n, d, s] = row.split('|'), p = pts(s);
      if (k === 'L') { const nm = n.replace(/ \d$/, '').replace('VM 8:an', 'VM8:an'); lifts.push({ n: lab['L' + nm] ? '' : nm, namn: nm, t: TYP[d] || 'ankar', a: p[0], b: p[p.length - 1] }); lab['L' + nm] = 1; }
      else if (k === 'A') areas.push(p);
      else { const l = plen(p), r = { n, c: d, p, l, w: !n ? 16 : /vägen|leden|stigen/i.test(n) ? 20 : d === 'g' ? 28 : 42 }, key = n.toLowerCase(); runs.push(r); if (n && (!lab[key] || lab[key].l < l)) lab[key] = r; } }
    for (const r of runs) r.lab = !!r.n && lab[r.n.toLowerCase()] === r;   // en skylt per namn, på den längsta delen
    return KART[id] = { runs, lifts, areas, houses: D.hus.split(' ').map(h => h.split(',').map(Number)) };
  }
  const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  // avstånd i meter till närmaste pistkant, liftgata eller hus (negativt = inne i den), i ett rutnät på 8 m
  function gap(id) {
    if (GAP[id]) return GAP[id]; const K = karta(id), c = 8, R = 8, P = [...K.runs.flatMap(r => r.p), ...K.lifts.flatMap(l => [l.a, l.b])], x0 = Math.min(...P.map(p => p[0])) - 90, z0 = Math.min(...P.map(p => p[1])) - 90, nx = Math.ceil((Math.max(...P.map(p => p[0])) + 90 - x0) / c) + 1, nz = Math.ceil((Math.max(...P.map(p => p[1])) + 90 - z0) / c) + 1, d = new Float32Array(nx * nz).fill(60);
    const stamp = (x, z, w) => { const i0 = Math.round((x - x0) / c), j0 = Math.round((z - z0) / c); for (let j = Math.max(0, j0 - R); j <= Math.min(nz - 1, j0 + R); j++) for (let i = Math.max(0, i0 - R); i <= Math.min(nx - 1, i0 + R); i++) { const q = Math.hypot(x0 + i * c - x, z0 + j * c - z) - w, k = j * nx + i; if (q < d[k]) d[k] = q; } };
    const line = (a, b, w) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)); for (let k = 0; k <= n; k++) stamp(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, w); };
    for (const r of K.runs) for (let i = 1; i < r.p.length; i++) line(r.p[i - 1], r.p[i], r.w / 2); for (const l of K.lifts) if (l.t !== 'kabin') line(l.a, l.b, 8); for (const [x, z, s] of K.houses) stamp(x, z, s * 2.6 + 3);
    for (const p of K.areas) { for (let i = 0; i < p.length; i++) line(p[i], p[(i + 1) % p.length], 0); const X = p.map(q => q[0]), Z = p.map(q => q[1]); for (let j = Math.floor((Math.min(...Z) - z0) / c); j <= (Math.max(...Z) - z0) / c; j++) for (let i = Math.floor((Math.min(...X) - x0) / c); i <= (Math.max(...X) - x0) / c; i++) if (i >= 0 && j >= 0 && i < nx && j < nz && inside(p, x0 + i * c, z0 + j * c)) d[j * nx + i] = Math.min(d[j * nx + i], -4); }
    return GAP[id] = (x, z) => { const u = (x - x0) / c, v = (z - z0) / c; if (u < 0 || v < 0 || u >= nx - 1 || v >= nz - 1) return 60; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i; return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + nx] * (1 - a) + d[k + nx + 1] * a) * b; };
  }
  /* ---------- skogen: tät nere, glesnar mot trädgränsen; på Björnrikes platta marker ligger öppna myrar ---------- */
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = sm(x - i), v = sm(z - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
  const OMR = { bj: { tree: [800, 925], sun: [-.30, .50, .81], myr: 1 }, are: { tree: [780, 900], sun: [-.78, .42, .46], myr: 0 } };
  // h = höjd i m ö.h., g = markens lutning
  function wood(a, x, z, h, g) { const O = OMR[a]; let f = 1 - sm((h + (noise(x / 170, z / 170) - .5) * 90 - O.tree[0]) / (O.tree[1] - O.tree[0])); if (f <= 0) return 0; if (O.myr) { const w = .12 + .75 * sm((noise(x / 260 + 9, z / 260 + 4) - .42) / .2); f *= w + (1 - w) * sm((g - .012) / .038); } return f; }
  return { load, ready: a => !!DATA[a], H, water, karta, gap, wood, OMR, noise, KALLA: 'Höjddata: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad. CC BY 4.0. Pister och hus: © OpenStreetMap-bidragsgivare, ODbL.' };
})();

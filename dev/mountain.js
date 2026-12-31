/* =====================================================================
   mountain.js – fjällen och backarna som slalomspelet åker på
   • Björnrike (Vemdalen): Storslalombacken bredvid Björnliften
   • Åre (Åreskutan, Åresjön): Störtloppet och Gästrappet ned till målarenan
   Backarna är de riktiga: snöytans höjd, svängarna och bredden kommer ur
   backdata.js (uppmätt med 1 m mellan punkterna), fjället runt omkring ur
   terrang.js. Samma höjder ger åket, terrängen runt pisten, panoramat och
   pistkartan. Är höjdfilen för fjället inte hämtad än finns ändå marken
   närmast backen, så åket är alltid likadant.
   Källor: Markhöjdmodell Nedladdning ©Lantmäteriet, bearbetad, CC BY 4.0;
   © OpenStreetMap-bidragsgivare, ODbL.
   Koordinater: z = meter nedför från backens topp (vågrätt), x = meter
   åt höger när man tittar nedför, y = meter över havet.
   ===================================================================== */
'use strict';
const MOUNTAIN = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* ---------- fjällen och backarna ---------- */
  const OMR = {   // dis: hit upp når dimman i dalen
    bj: { fjall: 'Blästerfjället', ort: 'Björnrike', omr: 'Vemdalen', topp: [3204, -1996, 1010], dis: 640 },
    are: { fjall: 'Åreskutan', ort: 'Åre', omr: 'Åre', topp: [879, -3222, 1420], sub: '1 420 m', dis: 467, sjo: 373.9, church: [243, 565] }
  };
  const PIST = {
    bj: { race: { gs: 204, sl: 106, gsp: 128, slp: 70 }, fin: 'MÅL · BJÖRNIDET', banner: ['BJÖRNRIKE', 'VEMDALEN', 'HEJA! 🐬', 'STORSLALOM'], idet: 1 },
    st: { race: { gs: 208, sl: 108, gsp: 130, slp: 72 }, fin: 'MÅL · ÅRE', banner: ['ÅRE', 'STÖRTLOPPET', 'HEJA! 🐬', 'VM-ARENAN'] },
    ga: { race: { gs: 206, sl: 106, gsp: 128, slp: 70 }, fin: 'MÅL · ÅRE', banner: ['ÅRE', 'GÄSTRAPPET', 'HEJA! 🐬', 'VM-ARENAN'] }
  };
  // tävlingsbackar som går att välja i spelet
  const VENUES = {
    bj: { pist: 'storslalom', name: 'Björnrike', title: 'Storslalombacken', icon: '🐻' },
    st: { pist: 'stortloppet', name: 'Åre', title: 'Störtloppet', icon: '🏔️' },
    ga: { pist: 'gastrappet', name: 'Åre', title: 'Gästrappet', icon: '🌙' }
  };

  const cache = {}; let LOW = false;   // LOW: glesare nät på svaga enheter
  // snöytan i och kring backen: packas upp till ett rutnät med 2 m mellan punkterna
  function snow(B) {
    const b = atob(B.yta), nx = B.nx, nz = B.nz, n = nx * nz, q = new Int32Array(n); let h = new Float32Array(n);
    for (let j = 0, i = 0; j < nz; j++) for (let c = 0; c < nx; c++, i++) { q[i] = (c && j ? q[i - 1] + q[i - nx] - q[i - nx - 1] : c ? q[i - 1] : j ? q[i - nx] : B.q0) + b.charCodeAt(i) - 128; h[i] = q[i] * .05; }
    for (const [st, m, len] of [[1, nz, nx], [nx, nx, nz]]) { const o = new Float32Array(h); for (let r = 0; r < m; r++) for (let k = 1; k < len - 1; k++) { const i = r * (st === 1 ? nx : 1) + k * st; o[i] = (h[i - st] + 2 * h[i] + h[i + st]) / 4; } h = o; }   // stegen på 5 cm jämnas ut
    const MX = nx * 2 - 1, MZ = nz * 2 - 1, H = new Float32Array(MX * MZ), cu = (a, b, c, d) => (-a + 9 * b + 9 * c - d) / 16, at = (c, j) => h[clamp(j, 0, nz - 1) * nx + clamp(c, 0, nx - 1)];
    for (let j = 0; j < nz; j++) for (let c = 0; c < MX; c++) { const k = c >> 1; H[j * 2 * MX + c] = c & 1 ? cu(at(k - 1, j), at(k, j), at(k + 1, j), at(k + 2, j)) : at(k, j); }
    for (let j = 1; j < MZ; j += 2) for (let c = 0; c < MX; c++) { const g = k => H[clamp(k, 0, MZ - 1) * MX + c]; H[j * MX + c] = j < 2 || j > MZ - 4 ? (g(j - 1) + g(j + 1)) / 2 : cu(g(j - 3), g(j - 1), g(j + 1), g(j + 3)); }
    const s = B.steg / 2, x1 = B.x0 + (MX - 1) * s, z1 = B.z0 + (MZ - 1) * s;
    return { ins: (x, z) => Math.min(x - B.x0, z - B.z0, x1 - x, z1 - z), yta(x, z) { const u = clamp((x - B.x0) / s, 0, MX - 1.001), v = clamp((z - B.z0) / s, 0, MZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * MX + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + MX] * (1 - a) + H[k + MX + 1] * a) * b; } };
  }
  // mjuk kurva (kubisk b-spline) genom värden med jämna mellanrum
  const bspl = (A, z0, st) => z => { const t = clamp((z - z0) / st, 0, A.length - 1), i = Math.min(A.length - 1, t | 0), f = t - i, g = k => A[clamp(i + k, 0, A.length - 1)], f2 = f * f, f3 = f2 * f; return (g(-1) * (1 - 3 * f + 3 * f2 - f3) + g(0) * (4 - 6 * f2 + 3 * f3) + g(1) * (1 + 3 * f + 3 * f2 - 3 * f3) + g(2) * f3) / 6; };
  function get(vid) {
    if (!VENUES[vid]) vid = 'bj'; if (cache[vid]) return cache[vid];
    const B = BACKDATA[vid], a = B.omr, O = OMR[a], p = PIST[vid], [fx, fz] = B.mal, [dx, dz] = B.d, rx = -dz, rz = dx, zFin = B.zFin, S = snow(B), mid = bspl(B.mitt, B.z[0], B.z[1]), half = bspl(B.halv, B.z[0], B.z[1]);
    // mellan backens koordinater och kartans (meter öster och söder om dalstationen)
    const mapX = (x, z) => fx + rx * x + dx * (z - zFin), mapZ = (x, z) => fz + rz * x + dz * (z - zFin), game = (X, Z) => [(X - fx) * rx + (Z - fz) * rz, (X - fx) * dx + (Z - fz) * dz + zFin];
    function H(x, z) { const d = S.ins(x, z); if (d >= 24) return S.yta(x, z); if (!TERR.ready(a)) return S.yta(x, z); const f = TERR.H(a, mapX(x, z), mapZ(x, z)); return d <= 0 ? f : f + (S.yta(x, z) - f) * sm(d / 24); }
    const isLake = (x, z) => O.sjo && Math.abs(x) < 9000 && z < 9000 ? H(x, z) < O.sjo : TERR.ready(a) && TERR.water(a, mapX(x, z), mapZ(x, z));
    const gap = TERR.gap(a);
    // skog: enligt höjden, borta i nedfarter, liftgator, på sjön och kring husen
    function forest(x, z, h) {
      if (z > -120 && z < zFin + 330) { const d = Math.abs(x - mid(z)) - half(z) - 3; if (d <= 0) return 0; }
      const X = mapX(x, z), Z = mapZ(x, z), g = gap(X, Z); if (g < 3) return 0; if (h == null) h = H(x, z); if (isLake(x, z)) return 0;
      let f = TERR.wood(a, X, Z, h, a === 'bj' ? Math.hypot(H(x + 12, z) - h, H(x, z + 12) - h) / 12 : .2) * Math.min(1, (g - 2) / 10); if (z > -120 && z < zFin + 330) f = Math.min(f, (Math.abs(x - mid(z)) - half(z) - 3) / 10); return clamp(f, 0, 1);
    }
    const K = TERR.karta(a), su = TERR.OMR[a].sun, tp = game(O.topp[0], O.topp[1]), D = { ...O, top: O.topp[2], tp, tree: TERR.OMR[a].tree, sun: [su[0] * rx + su[2] * rz, su[1], su[0] * dx + su[2] * dz], xlim: [-3900, 3900], zlim: [-3000, 8700], church: O.church ? game(...O.church) : null,
      houses: K.houses.map(([X, Z, s, q]) => { const [x, z] = game(X, Z), v = q * .349, ax = Math.cos(v), az = Math.sin(v); return [x, z, s, Math.atan2(ax * dx + az * dz, ax * rx + az * rz)]; }),   // x, z, storlek, vridning
      lifts: K.lifts.map(l => ({ n: l.namn, t: l.t, a: game(...l.a), b: game(...l.b) })) };
    const elev = z => H(mid(z), z), M = { vid, V: VENUES[vid], area: a, D, p, H, forest, isLake, mid, half, elev, zFin, toMap: (x, z) => [mapX(x, z), mapZ(x, z)], toGame: game, ready: () => TERR.ready(a), load: () => TERR.load(a),
      // var starten ligger för en given fallhöjd ned till mållinjen
      zOfDrop(drop) { const e = elev(zFin) + drop; let z = zFin; while (z > -60 && elev(z) < e) z -= 1; return z; } };
    M.F = { id: a, D, H, isLake, forest, mesh: null, ready: M.ready };
    return cache[vid] = M;
  }

  /* ---------- nät av ytor (grovt över hela fjället, finare runt backarna) ---------- */
  function buildMesh(F) {
    if (F.mesh && F.mesh.full === F.ready()) return F.mesh;
    const D = F.D, sun = D.sun, grids = [];
    const mk = (x0, x1, z0, z1, step, skip) => {
      const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, X = new Float32Array(nx * nz), Y = new Float32Array(nx * nz), Z = new Float32Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; X[k] = x0 + i * step; Z[k] = z0 + j * step; Y[k] = F.H(X[k], Z[k]); }
      const cells = [];
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const cx = x0 + (i + .5) * step, cz = z0 + (j + .5) * step; if (skip && skip(cx, cz)) continue;
        const k = j * nx + i, h = (Y[k] + Y[k + 1] + Y[k + nx] + Y[k + nx + 1]) / 4;
        const gx = (Y[k + 1] + Y[k + nx + 1] - Y[k] - Y[k + nx]) / (2 * step), gz = (Y[k + nx] + Y[k + nx + 1] - Y[k] - Y[k + 1]) / (2 * step), nl = Math.hypot(gx, 1, gz);
        const lam = clamp((-gx * sun[0] + sun[1] - gz * sun[2]) / nl, 0, 1), sh = .58 + .42 * lam;
        let lake = 0, fo = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const px = cx + (a - 1) * step * .33, pz = cz + (b - 1) * step * .33; if (F.isLake(px, pz)) lake++; else fo += F.forest(px, pz); }
        lake /= 9; fo /= 9;
        let r = lerp(168, 248, lam), g = lerp(184, 251, lam), b2 = lerp(216, 255, lam);
        const steep = Math.hypot(gx, gz); if (steep > .62 && h > D.tree[0]) { const t = clamp((steep - .62) * 2.2, 0, .6); r = lerp(r, 128 * sh, t); g = lerp(g, 138 * sh, t); b2 = lerp(b2, 160 * sh, t); }
        const fr = .5 + .5 * hash(i * 3 + 1, j * 5 + 2);
        r = lerp(r, (34 + 26 * fr) * (.7 + .5 * lam), fo * .9); g = lerp(g, (66 + 30 * fr) * (.7 + .5 * lam), fo * .9); b2 = lerp(b2, (62 + 26 * fr) * (.7 + .5 * lam), fo * .9);
        if (lake > 0) { r = lerp(r, 204, lake); g = lerp(g, 222, lake); b2 = lerp(b2, 240, lake); }
        const dist = Math.hypot(cx, cz - 800), hz = clamp((dist - 1200) / 8000, 0, 1) * .62;     // dis på avstånd
        r = lerp(r, 205, hz); g = lerp(g, 217, hz); b2 = lerp(b2, 238, hz);
        cells.push(k, `rgb(${r | 0},${g | 0},${b2 | 0})`);
      }
      const nc = cells.length / 2, CX = new Float32Array(nc), CZ = new Float32Array(nc); for (let c = 0; c < nc; c++) { const k = cells[c * 2]; CX[c] = X[k] + step / 2; CZ[c] = Z[k] + step / 2; }
      return { nx, nz, X, Y, Z, cells, nc, CX, CZ, step, S: new Float32Array(nx * nz * 3), ord: new Int32Array(nc), key: new Float32Array(nc), ox: 1e9, oz: 1e9 };
    };
    const fine = { x0: -1000, x1: 1100, z0: -700, z1: 2500 };
    grids.push(mk(D.xlim[0], D.xlim[1], D.zlim[0], D.zlim[1], LOW ? 420 : 300, (x, z) => x > fine.x0 && x < fine.x1 && z > fine.z0 && z < fine.z1));
    grids.push(mk(fine.x0 - 100, fine.x1 + 100, fine.z0 - 100, fine.z1 + 100, LOW ? 200 : 100, null));
    // hus, kyrka och kabinbana
    const spots = [];
    for (const [x, z, s] of D.houses) if (z > -200) spots.push({ t: 'house', x, z, y: F.H(x, z), s: s * 2.2, c: hash(x | 0, z | 0) });
    if (D.church) spots.push({ t: 'church', x: D.church[0], z: D.church[1], y: F.H(D.church[0], D.church[1]), s: 9 });
    let cable = null;
    const kb = D.lifts.find(l => l.t === 'kabin'); if (kb) { const { a, b } = kb; cable = []; for (let i = 0; i <= 8; i++) { const x = lerp(a[0], b[0], i / 8), z = lerp(a[1], b[1], i / 8); cable.push([x, F.H(x, z) + 14 + Math.sin(i / 8 * Math.PI) * 30, z, F.H(x, z)]); } }
    return F.mesh = { grids, spots, cable, full: F.ready() };
  }
  // ritar fjället. proj(x, y, z, out) skriver skärmläget i out[0..1] och returnerar djupet (≤ 0 = bakom kameran); y0 dras av från alla höjder.
  // Ytor närmare än "near" hoppas över – annars blir de jättelika spetsiga fält som flimrar över bilden (spelet ritar själv marken nära kameran).
  // Ordningen bakifrån och fram räknas bara om när kameran har flyttat sig en bit, och inget minne skapas per bildruta.
  const TMP = [0, 0];
  function draw(ctx, F, proj, W, H, y0, lite, camX, camZ, near) {
    const M = buildMesh(F); near = near || 1;
    for (let gi = 0; gi < M.grids.length; gi++) {
      const G = M.grids[gi], S = G.S, n = G.nx * G.nz;
      for (let k = 0; k < n; k++) { const d = proj(G.X[k], G.Y[k] - y0, G.Z[k], TMP); if (d > near) { S[k * 3] = TMP[0]; S[k * 3 + 1] = TMP[1]; S[k * 3 + 2] = d; } else S[k * 3 + 2] = -1; }
      if (Math.abs(camX - G.ox) + Math.abs(camZ - G.oz) > G.step * .35) { G.ox = camX; G.oz = camZ; const key = G.key;
        for (let c = 0; c < G.nc; c++) { const dx = G.CX[c] - camX, dz = G.CZ[c] - camZ; key[c] = dx * dx + dz * dz; G.ord[c] = c; }
        G.ord.sort((a, b) => key[b] - key[a]); }
    }
    // det grova nätet först (det ligger alltid längre bort eller under det fina), sedan det fina
    for (let gi = 0; gi < M.grids.length; gi++) {
      const G = M.grids[gi], S = G.S, C = G.cells, nx = G.nx, ord = G.ord;
      for (let o = 0; o < G.nc; o++) {
        const c = ord[o] * 2, k = C[c], a = k * 3, b = a + 3, e = (k + nx) * 3, d = e + 3;
        if (S[a + 2] < 0 || S[b + 2] < 0 || S[d + 2] < 0 || S[e + 2] < 0) continue;
        const xa = S[a], xb = S[b], xd = S[d], xe = S[e]; if ((xa < 0 && xb < 0 && xd < 0 && xe < 0) || (xa > W && xb > W && xd > W && xe > W)) continue;
        const ya = S[a + 1], yb = S[b + 1], yd = S[d + 1], ye = S[e + 1]; if ((ya < 0 && yb < 0 && yd < 0 && ye < 0) || (ya > H && yb > H && yd > H && ye > H)) continue;
        // ytan görs en aning större så att inga hårfina springor syns mellan ytorna
        const mx = (xa + xb + xd + xe) / 4, my = (ya + yb + yd + ye) / 4, g = 1.04;
        ctx.fillStyle = C[c + 1]; ctx.beginPath(); ctx.moveTo(mx + (xa - mx) * g, my + (ya - my) * g); ctx.lineTo(mx + (xb - mx) * g, my + (yb - my) * g); ctx.lineTo(mx + (xd - mx) * g, my + (yd - my) * g); ctx.lineTo(mx + (xe - mx) * g, my + (ye - my) * g); ctx.fill();
      }
    }
    const P = (x, y, z) => { const d = proj(x, y, z, TMP); return d > near ? [TMP[0], TMP[1], 0, d] : null; }, sc = (p, x, y, z) => { const d = proj(x, y + 1, z, TMP); return d > 0 ? Math.hypot(TMP[0] - p[0], TMP[1] - p[1]) : 0; };
    if (lite) return;
    // kabinbanan upp mot toppstationen
    if (M.cable) { ctx.strokeStyle = 'rgba(51,65,85,.7)'; ctx.lineWidth = 1; ctx.beginPath(); let on = false;
      for (const c of M.cable) { const p = P(c[0], c[1] - y0, c[2]); if (!p) { on = false; continue; } on ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); on = true; } ctx.stroke();
      for (let i = 1; i < M.cable.length; i += 2) { const c = M.cable[i], p = P(c[0], c[1] - y0, c[2]), q = P(c[0], c[3] - y0, c[2]); if (p && q && Math.abs(q[1] - p[1]) > 2) { ctx.strokeStyle = 'rgba(71,85,105,.8)'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } } }
    // byn: röda hus med snö på taken och varmt ljus i fönstren, kyrkan
    for (const s of M.spots) { const p = P(s.x, s.y - y0, s.z); if (!p) continue; const u = sc(p, s.x, s.y - y0, s.z) * s.s; if (u < 1.2 || p[0] < -20 || p[0] > W + 20) continue;
      if (s.t === 'church') { ctx.fillStyle = '#f5f1e8'; ctx.fillRect(p[0] - u * .6, p[1] - u * .7, u * 1.2, u * .7); ctx.fillStyle = '#3f3f46'; ctx.beginPath(); ctx.moveTo(p[0] - u * .7, p[1] - u * .7); ctx.lineTo(p[0], p[1] - u * 1.3); ctx.lineTo(p[0] + u * .7, p[1] - u * .7); ctx.fill(); continue; }
      ctx.fillStyle = s.c < .7 ? '#a3271f' : s.c < .85 ? '#e8dcc0' : '#4b5563'; ctx.fillRect(p[0] - u, p[1] - u * .75, u * 2, u * .75);
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(p[0] - u * 1.15, p[1] - u * .75); ctx.lineTo(p[0], p[1] - u * 1.35); ctx.lineTo(p[0] + u * 1.15, p[1] - u * .75); ctx.fill();
      if (u > 2.5) { ctx.fillStyle = '#ffe08a'; ctx.fillRect(p[0] - u * .5, p[1] - u * .5, u * .3, u * .25); ctx.fillRect(p[0] + u * .2, p[1] - u * .5, u * .3, u * .25); } }
  }
  // kamera som tittar från en punkt mot en annan
  function camera(px, py, pz, lx, ly, lz, f, W, H) {
    const dx = lx - px, dy = ly - py, dz = lz - pz, yaw = Math.atan2(dx, dz), pitch = Math.atan2(-dy, Math.hypot(dx, dz)), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (x, y, z, out) => { const ax = x - px, ay = y - py, az = z - pz, X = ax * cy - az * sy, Z0 = ax * sy + az * cy, Y = ay * cp + Z0 * sp, Z = -ay * sp + Z0 * cp; if (Z < 40) return -1; out[0] = W / 2 + X * f / Z; out[1] = H / 2 - Y * f / Z; return Z; };
  }
  // förhandsvisning i menyn: fjället snurrar långsamt, tävlingsbacken är markerad
  function preview(cv, vid, t) {
    const m = get(vid), F = m.F, D = F.D, W = cv.width, Hh = cv.height, g = cv.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, Hh); sky.addColorStop(0, '#4f86d4'); sky.addColorStop(.6, '#b9d2f0'); sky.addColorStop(1, '#fde7d3'); g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
    const a = Math.sin(t * .22) * .7, R = F.id === 'are' ? 7200 : 5200, cz = F.id === 'are' ? -300 : 200, y1 = m.elev(m.zFin), ty = lerp(y1, D.top, .3);
    const pr = camera(Math.sin(a) * R, ty + R * .3, cz + Math.cos(a) * R, 0, ty, cz, W * 1.7, W, Hh), po = [0, 0], proj = (x, y, z) => pr(x, y, z, po) > 0 ? [po[0], po[1]] : null;
    draw(g, F, pr, W, Hh, 0, false, Math.sin(a) * R, cz + Math.cos(a) * R, 40);
    // tävlingsbacken
    const z0 = m.zOfDrop(m.p.race.gs), line = (x, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); let on = false; for (let z = z0; z <= m.zFin; z += 20) { const p = proj(m.mid(z) + x(z), m.H(m.mid(z), z) + 4, z); if (!p) { on = false; continue; } on ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); on = true; } g.stroke(); };
    line(() => 0, 'rgba(15,23,42,.55)', Math.max(3, W * .012)); line(() => 0, '#facc15', Math.max(1.6, W * .006));
    const lab = (x, y, z, txt, col) => { const p = proj(x, y, z); if (!p) return; g.font = `700 ${Math.max(10, W * .032)}px system-ui`; g.textAlign = 'center'; const w = g.measureText(txt).width + 10; g.fillStyle = 'rgba(15,23,42,.72)'; g.beginPath(); g.roundRect(p[0] - w / 2, p[1] - W * .07, w, W * .048, 6); g.fill(); g.fillStyle = col || '#fff'; g.textBaseline = 'middle'; g.fillText(txt, p[0], p[1] - W * .045); g.fillStyle = col || '#fff'; g.beginPath(); g.arc(p[0], p[1], 2.5, 0, 7); g.fill(); };
    lab(D.tp[0], D.top, D.tp[1], D.fjall + (D.sub ? ' ' + D.sub : ''));
    lab(m.mid(z0), m.elev(z0), z0, `Start ${Math.round(m.elev(z0))} m`, '#fde047');
    lab(m.mid(m.zFin), m.elev(m.zFin), m.zFin, `Mål ${Math.round(m.elev(m.zFin))} m`, '#fca5a5');
  }
  return { VENUES, get, draw, camera, preview, setLow: v => { LOW = !!v; }, buildMesh: vid => buildMesh(get(vid).F), reset() { for (const k in cache) delete cache[k]; } };
})();
